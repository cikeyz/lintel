// Lintel Upkeep maintenance writes (FR-014, FR-024; FR-008 scope; BR-MNT-02;
// UC-07; SR-27, SR-28; ADR0028; migration 010 lintel_guard_task).
//
// Staff only (admin on any property, a landlord on a current grant of the
// property of the asset's unit, ADR0028 D2), each a domain mutation under the
// Idempotency-Key replay store with Origin and CSRF. Every public code
// resolves under staff scope inside the replay transaction (unknown or out of
// scope is the same 404), then ancestry (400), then state (422), then unique
// keys (409); a refusal throws inside the transaction, so nothing is written
// (D3). Database guard refusals the service did not catch first answer 422 with
// the rule the trigger names (D10).
//
// POST /v1/maintenance-tasks (D7): an ad-hoc task (no scheduleCode) or one
// linked to a schedule of the same asset; it starts pending with the sent due
// date and does not change the schedule. A taken taskCode is 409 naming
// taskCode, a schedule due date that already has a task 409 naming dueDate.
//
// POST /v1/maintenance-tasks/{taskCode}/complete (D8): no body. The task is
// locked FOR UPDATE; a done task is 422 rule FR-014. The task becomes done
// with completed_at now(). For a scheduled task the schedule is then locked
// FOR NO KEY UPDATE and, when the task's due date is on or after the
// schedule's next due date, the next due date becomes due date + interval
// ("record completion and advance next due"); an advance past 9999-12-31 is
// 422 rule FR-014 (four-digit years in the contract date pattern). Completing
// never creates the next task.
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { iso, pathCode } from '../rent/common.ts';
import { guarded } from './asset-writes.ts';
import { disagree, guardProblem, scopedAsset } from './care-common.ts';

interface CreateMaintenanceTask { taskCode: string; scheduleCode?: string | null; assetCode: string; dueDate: string }

export function mountMaintenanceWriteRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/maintenance-tasks', async c => {
    const body = await readBody<CreateMaintenanceTask>(c);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedAsset(deps.database.db, actor, body.assetCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const asset = await scopedAsset(tx, actor, body.assetCode);
        let scheduleId: string | null = null;
        if (body.scheduleCode != null) {
          const found = await tx.execute<{ schedule_id: string; asset_id: string }>(sql`
            SELECT s.schedule_id::text AS schedule_id, s.asset_id::text AS asset_id
            FROM maintenance_schedule s JOIN property_asset a ON a.asset_id = s.asset_id JOIN rental_unit u ON u.unit_id = a.unit_id
            WHERE s.schedule_code = ${body.scheduleCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
          if (!found.rows[0]) throw problems.notFound();
          if (found.rows[0].asset_id !== asset.asset_id) throw disagree('scheduleCode', 'The schedule belongs to another asset');
          scheduleId = found.rows[0].schedule_id;
        }
        const inserted = await tx.execute(sql`
          INSERT INTO maintenance_task (task_code, schedule_id, asset_id, due_date)
          VALUES (${body.taskCode}, ${scheduleId}, ${asset.asset_id}, ${body.dueDate}::date)
          ON CONFLICT DO NOTHING RETURNING task_id`);
        if (!inserted.rows[0]) {
          const taken = await tx.execute(sql`SELECT 1 FROM maintenance_task WHERE task_code = ${body.taskCode}`);
          if (taken.rows.length) throw problems.duplicate('taskCode', 'A maintenance task with this code already exists.');
          throw problems.duplicate('dueDate', 'The schedule already has a task due on this date.');
        }
        return {
          result: { resultId: body.taskCode, resource: 'maintenance_task', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'TASK_CREATE', targetType: 'maintenance_task', targetId: body.taskCode, propertyId: BigInt(asset.property_id), before: null,
            after: { taskCode: body.taskCode, scheduleCode: body.scheduleCode ?? null, assetCode: body.assetCode, dueDate: body.dueDate, status: 'pending' },
          },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-tasks/{taskCode}/complete', async c => {
    const taskCode = pathCode(c, 'taskCode');
    const actor = c.get('actor');
    const scopedTask = async (executor: Executor) => {
      const found = await executor.execute<{ task_id: string; schedule_id: string | null; property_id: string }>(sql`
        SELECT x.task_id::text AS task_id, x.schedule_id::text AS schedule_id, u.property_id::text AS property_id
        FROM maintenance_task x JOIN property_asset a ON a.asset_id = x.asset_id JOIN rental_unit u ON u.unit_id = a.unit_id
        WHERE x.task_code = ${taskCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
      if (!found.rows[0]) throw problems.notFound();
      return found.rows[0];
    };
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedTask(deps.database.db);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body: null,
      execute: async tx => {
        const task = await scopedTask(tx);
        // Serialize completes of this task; re-read the state under the lock (ADR0028 D9).
        const locked = await tx.execute<{ status: 'pending' | 'done'; due_date: string }>(sql`
          SELECT status, due_date::text AS due_date FROM maintenance_task WHERE task_id = ${task.task_id} FOR UPDATE`);
        if (locked.rows[0].status === 'done') throw guardProblem('FR-014', 'The task is already done.');
        const dueDate = locked.rows[0].due_date;

        const done = await tx.execute<{ completed_at: string }>(sql`
          UPDATE maintenance_task SET status = 'done', completed_at = now() WHERE task_id = ${task.task_id}
          RETURNING ${iso(sql`completed_at`)} AS completed_at`);
        const completedAt = done.rows[0].completed_at;

        let before: Record<string, unknown> = { status: 'pending', scheduleCode: null };
        let after: Record<string, unknown> = { status: 'done', completedAt, scheduleCode: null };
        if (task.schedule_id !== null) {
          const s = (await tx.execute<{ schedule_code: string; next_due_date: string; advanced: string | null; applies: boolean }>(sql`
            SELECT schedule_code, next_due_date::text AS next_due_date, ${dueDate}::date >= next_due_date AS applies,
                   CASE WHEN interval_days <= DATE '9999-12-31' - ${dueDate}::date THEN (${dueDate}::date + interval_days)::text END AS advanced
            FROM maintenance_schedule WHERE schedule_id = ${task.schedule_id} FOR NO KEY UPDATE`)).rows[0];
          let next = s.next_due_date;
          if (s.applies) {
            if (s.advanced === null) throw guardProblem('FR-014', 'The next due date would be after 9999-12-31.');
            await tx.execute(sql`UPDATE maintenance_schedule SET next_due_date = ${s.advanced}::date, updated_at = now() WHERE schedule_id = ${task.schedule_id}`);
            next = s.advanced;
          }
          before = { status: 'pending', scheduleCode: s.schedule_code, nextDueDate: s.next_due_date };
          after = { status: 'done', completedAt, scheduleCode: s.schedule_code, nextDueDate: next };
        }
        return {
          result: { resultId: taskCode, resource: 'maintenance_task', code: 'UPDATED' },
          status: 200,
          audit: { action: 'TASK_COMPLETE', targetType: 'maintenance_task', targetId: taskCode, propertyId: BigInt(task.property_id), before, after },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });
}

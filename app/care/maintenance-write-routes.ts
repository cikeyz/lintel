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
// POST /v1/maintenance-schedules (D4): a schedule of a scoped asset with the
// sent interval and next due date, active; no task is generated on create. A
// taken scheduleCode is 409 naming scheduleCode.
//
// PATCH /v1/maintenance-schedules/{scheduleCode} (D5): intervalDays,
// nextDueDate and isActive under a FOR NO KEY UPDATE lock; a patch that
// changes nothing is 400; existing tasks are never re-dated.
//
// POST /v1/maintenance-schedules/{scheduleCode}/generate (D6): no body. Under
// the schedule lock, one pending task at the schedule's next due date coded
// TASK-<scheduleCode>-<YYYY-MM-DD>; the schedule is not changed. An inactive
// schedule is 422 rule FR-014; a task already on that date, or the generated
// code already taken, is 409 naming scheduleCode. 200 CREATED.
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
// never creates the next task. A cancelled task is 422 rule FR-014 (ADR0031 D6).
//
// PATCH /v1/maintenance-tasks/{taskCode} (ADR0031 D4): dueDate only, pending
// only (422 otherwise); a no-change patch is 400; a schedule date that already
// has a task is 409 naming dueDate; the schedule never changes.
//
// POST /v1/maintenance-tasks/{taskCode}/cancel (ADR0031 D5, D6): pending only,
// a non-blank reason (400 on reason); status cancelled with cancelled_at now()
// and cancel_reason; the schedule never changes, and the cancelled task keeps
// its (schedule, due date) key.
//
// POST /v1/maintenance-tasks/{taskCode}/reopen (ADR0031 D7, D8): a done or
// cancelled task returns to pending (completed_at, cancelled_at and
// cancel_reason cleared; the reason goes to the audit row); a pending task is
// 422; the schedule never changes, so an advance already made stays.
//
// Every task write locks the task row FOR UPDATE and nothing else, except
// complete, which then locks the schedule (ADR0028 D9, ADR0031 D11).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pathCode } from '../rent/common.ts';
import { guarded } from './asset-writes.ts';
import { disagree, guardProblem, pgState, scopedAsset } from './care-common.ts';

interface CreateMaintenanceSchedule { scheduleCode: string; assetCode: string; intervalDays: number; nextDueDate: string }
interface PatchMaintenanceSchedule { intervalDays?: number; nextDueDate?: string; isActive?: boolean }
interface CreateMaintenanceTask { taskCode: string; scheduleCode?: string | null; assetCode: string; dueDate: string }
interface PatchMaintenanceTask { dueDate?: string }
interface TaskReason { reason: string }
type TaskStatus = 'pending' | 'done' | 'cancelled';

type ScheduleRow = { schedule_id: string; asset_id: string; asset_code: string; property_id: string; unit_id: string; room_id: string | null; bed_space_id: string | null };

/** A schedule resolved under staff scope through its asset's unit (unknown or out of scope: 404). */
async function scopedSchedule(executor: Executor, actor: Actor, code: string): Promise<ScheduleRow> {
  const found = await executor.execute<ScheduleRow>(sql`
    SELECT s.schedule_id::text AS schedule_id, s.asset_id::text AS asset_id, a.asset_code, u.property_id::text AS property_id,
           a.unit_id::text AS unit_id, a.room_id::text AS room_id, a.bed_space_id::text AS bed_space_id
    FROM maintenance_schedule s JOIN property_asset a ON a.asset_id = s.asset_id JOIN rental_unit u ON u.unit_id = a.unit_id
    WHERE s.schedule_code = ${code} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  if (!found.rows[0]) throw problems.notFound();
  return found.rows[0];
}

export function mountMaintenanceWriteRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/maintenance-schedules', async c => {
    const body = await readBody<CreateMaintenanceSchedule>(c);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedAsset(deps.database.db, actor, body.assetCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const asset = await scopedAsset(tx, actor, body.assetCode);
        const inserted = await tx.execute(sql`
          INSERT INTO maintenance_schedule (schedule_code, asset_id, interval_days, next_due_date)
          VALUES (${body.scheduleCode}, ${asset.asset_id}, ${body.intervalDays}, ${body.nextDueDate}::date)
          ON CONFLICT DO NOTHING RETURNING schedule_id`);
        if (!inserted.rows[0]) throw problems.duplicate('scheduleCode', 'A maintenance schedule with this code already exists.');
        return {
          result: { resultId: body.scheduleCode, resource: 'maintenance_schedule', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'SCHEDULE_CREATE', targetType: 'maintenance_schedule', targetId: body.scheduleCode, propertyId: BigInt(asset.property_id), before: null,
            after: { scheduleCode: body.scheduleCode, assetCode: body.assetCode, intervalDays: body.intervalDays, nextDueDate: body.nextDueDate, isActive: true },
          },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/maintenance-schedules/{scheduleCode}', async c => {
    const code = pathCode(c, 'scheduleCode');
    const body = await readBody<PatchMaintenanceSchedule>(c);
    if (body.intervalDays === undefined && body.nextDueDate === undefined && body.isActive === undefined) throw problems.invalidInput('The patch changes nothing.');
    const actor = c.get('actor');
    await scopedSchedule(deps.database.db, actor, code);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const schedule = await scopedSchedule(tx, actor, code);
        const cur = (await tx.execute<{ interval_days: number; next_due_date: string; is_active: boolean }>(sql`
          SELECT interval_days, next_due_date::text AS next_due_date, is_active FROM maintenance_schedule
          WHERE schedule_id = ${schedule.schedule_id} FOR NO KEY UPDATE`)).rows[0];
        const next = {
          intervalDays: body.intervalDays ?? cur.interval_days,
          nextDueDate: body.nextDueDate ?? cur.next_due_date,
          isActive: body.isActive ?? cur.is_active,
        };
        const before = { intervalDays: cur.interval_days, nextDueDate: cur.next_due_date, isActive: cur.is_active };
        if (next.intervalDays === before.intervalDays && next.nextDueDate === before.nextDueDate && next.isActive === before.isActive) {
          throw problems.invalidInput('The patch changes nothing.');
        }
        await tx.execute(sql`
          UPDATE maintenance_schedule SET interval_days = ${next.intervalDays}, next_due_date = ${next.nextDueDate}::date, is_active = ${next.isActive}, updated_at = now()
          WHERE schedule_id = ${schedule.schedule_id}`);
        return {
          result: { resultId: code, resource: 'maintenance_schedule', code: 'UPDATED' },
          status: 200,
          audit: { action: 'SCHEDULE_UPDATE', targetType: 'maintenance_schedule', targetId: code, propertyId: BigInt(schedule.property_id), before, after: next },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-schedules/{scheduleCode}/generate', async c => {
    const code = pathCode(c, 'scheduleCode');
    const actor = c.get('actor');
    await scopedSchedule(deps.database.db, actor, code);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body: null,
      execute: async tx => {
        const schedule = await scopedSchedule(tx, actor, code);
        // Serialize generates of this schedule; read the next due date under the lock (ADR0028 D9).
        const cur = (await tx.execute<{ next_due_date: string; is_active: boolean }>(sql`
          SELECT next_due_date::text AS next_due_date, is_active FROM maintenance_schedule
          WHERE schedule_id = ${schedule.schedule_id} FOR NO KEY UPDATE`)).rows[0];
        if (!cur.is_active) throw guardProblem('FR-014', 'The schedule is inactive.');
        const existing = await tx.execute(sql`SELECT 1 FROM upkeep_task WHERE schedule_id = ${schedule.schedule_id} AND due_date = ${cur.next_due_date}::date`);
        const dueTaken = () => new HttpProblem(409, 'DUPLICATE_RESOURCE', "A task for the schedule's next due date already exists.", { details: [{ path: 'scheduleCode', message: 'Already exists' }] });
        if (existing.rows.length) throw dueTaken();
        const taskCode = `TASK-${code}-${cur.next_due_date}`;
        const inserted = await tx.execute(sql`
          INSERT INTO upkeep_task (task_type, task_code, schedule_id, asset_id, unit_id, room_id, bed_space_id, due_date, action_description, status, recorded_by)
          VALUES ('routine_maintenance', ${taskCode}, ${schedule.schedule_id}, ${schedule.asset_id}, ${schedule.unit_id}, ${schedule.room_id}, ${schedule.bed_space_id}, ${cur.next_due_date}::date, ${'Routine Maintenance: ' + schedule.asset_code}, 'pending', ${actor.userId})
          ON CONFLICT DO NOTHING RETURNING task_id`);
        if (!inserted.rows[0]) {
          const codeTaken = await tx.execute(sql`SELECT 1 FROM upkeep_task WHERE task_code = ${taskCode} AND NOT (schedule_id IS NOT DISTINCT FROM ${schedule.schedule_id} AND due_date = ${cur.next_due_date}::date)`);
          if (codeTaken.rows.length) throw new HttpProblem(409, 'DUPLICATE_RESOURCE', 'The generated task code is already taken.', { details: [{ path: 'scheduleCode', message: 'Already exists' }] });
          throw dueTaken();
        }
        return {
          result: { resultId: taskCode, resource: 'maintenance_task', code: 'CREATED' },
          status: 200,
          audit: {
            action: 'TASK_GENERATE', targetType: 'maintenance_task', targetId: taskCode, propertyId: BigInt(schedule.property_id), before: null,
            after: { taskCode, scheduleCode: code, assetCode: schedule.asset_code, dueDate: cur.next_due_date, status: 'pending' },
          },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-tasks', async c => {
    const body = await readBody<CreateMaintenanceTask>(c);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedAsset(deps.database.db, actor, body.assetCode);
    if (body.scheduleCode != null) await scopedSchedule(deps.database.db, actor, body.scheduleCode);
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
          INSERT INTO upkeep_task (task_type, task_code, schedule_id, asset_id, unit_id, room_id, bed_space_id, due_date, action_description, status, recorded_by)
          VALUES ('routine_maintenance', ${body.taskCode}, ${scheduleId}, ${asset.asset_id}, ${asset.unit_id}, ${asset.room_id}, ${asset.bed_space_id}, ${body.dueDate}::date, ${'Routine Maintenance: ' + body.assetCode}, 'pending', ${actor.userId})
          ON CONFLICT DO NOTHING RETURNING task_id`);
        if (!inserted.rows[0]) {
          const taken = await tx.execute(sql`SELECT 1 FROM upkeep_task WHERE task_code = ${body.taskCode}`);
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

  // ADR0031 D3: the task under staff scope through its asset's unit (unknown or out of scope: 404).
  const scopedTask = async (executor: Executor, actor: Actor, taskCode: string) => {
    const found = await executor.execute<{ task_id: string; schedule_id: string | null; property_id: string }>(sql`
      SELECT x.task_id::text AS task_id, x.schedule_id::text AS schedule_id, u.property_id::text AS property_id
      FROM upkeep_task x JOIN property_asset a ON a.asset_id = x.asset_id JOIN rental_unit u ON u.unit_id = a.unit_id
      WHERE x.task_code = ${taskCode} AND x.task_type = 'routine_maintenance' AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
    if (!found.rows[0]) throw problems.notFound();
    return found.rows[0];
  };
  type LockedTask = { status: TaskStatus; due_date: string; completed_at: string | null; cancelled_at: string | null; cancel_reason: string | null };
  /** The task row under FOR UPDATE: every task write serializes on it (ADR0031 D11). */
  const lockTask = async (tx: Executor, taskId: string): Promise<LockedTask> => (await tx.execute<LockedTask>(sql`
    SELECT status, due_date::text AS due_date, ${iso(sql`completed_at`)} AS completed_at, ${iso(sql`cancelled_at`)} AS cancelled_at, cancel_reason
    FROM upkeep_task WHERE task_id = ${taskId} FOR UPDATE`)).rows[0];
  const blankReason = (reason: string) => {
    if (reason.trim() === '') throw problems.invalidInput('The reason is blank.', [{ path: 'reason', message: 'Must not be blank' }]);
  };
  const dueTaken = () => problems.duplicate('dueDate', 'The schedule already has a task due on this date.');

  mount(app, deps, 'PATCH', '/v1/maintenance-tasks/{taskCode}', async c => {
    const taskCode = pathCode(c, 'taskCode');
    const body = await readBody<PatchMaintenanceTask>(c);
    if (body.dueDate === undefined) throw problems.invalidInput('The patch changes nothing.');
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedTask(deps.database.db, actor, taskCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const task = await scopedTask(tx, actor, taskCode);
        const cur = await lockTask(tx, task.task_id);
        if (cur.status !== 'pending') throw guardProblem('FR-014', 'Only a pending task can be edited.');
        if (body.dueDate === cur.due_date) throw problems.invalidInput('The patch changes nothing.');
        if (task.schedule_id !== null) {
          const clash = await tx.execute(sql`SELECT 1 FROM upkeep_task WHERE schedule_id = ${task.schedule_id} AND due_date = ${body.dueDate}::date AND task_id <> ${task.task_id}`);
          if (clash.rows.length) throw dueTaken();
        }
        try {
          await tx.execute(sql`UPDATE upkeep_task SET due_date = ${body.dueDate}::date WHERE task_id = ${task.task_id}`);
        } catch (error) {
          // D12: a concurrent create or generate took the date after the check above.
          if (pgState(error) === '23505') throw dueTaken();
          throw error;
        }
        return {
          result: { resultId: taskCode, resource: 'maintenance_task', code: 'UPDATED' },
          status: 200,
          audit: { action: 'TASK_UPDATE', targetType: 'maintenance_task', targetId: taskCode, propertyId: BigInt(task.property_id), before: { dueDate: cur.due_date }, after: { dueDate: body.dueDate } },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-tasks/{taskCode}/cancel', async c => {
    const taskCode = pathCode(c, 'taskCode');
    const body = await readBody<TaskReason>(c);
    blankReason(body.reason);
    const actor = c.get('actor');
    await scopedTask(deps.database.db, actor, taskCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const task = await scopedTask(tx, actor, taskCode);
        const cur = await lockTask(tx, task.task_id);
        if (cur.status === 'cancelled') throw guardProblem('FR-014', 'The task is already cancelled.');
        if (cur.status === 'done') throw guardProblem('FR-014', 'A done task cannot be cancelled.');
        const done = await tx.execute<{ cancelled_at: string }>(sql`
          UPDATE upkeep_task SET status = 'cancelled', cancelled_at = now(), cancel_reason = ${body.reason} WHERE task_id = ${task.task_id}
          RETURNING ${iso(sql`cancelled_at`)} AS cancelled_at`);
        return {
          result: { resultId: taskCode, resource: 'maintenance_task', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'TASK_CANCEL', targetType: 'maintenance_task', targetId: taskCode, propertyId: BigInt(task.property_id),
            before: { status: 'pending' }, after: { status: 'cancelled', cancelledAt: done.rows[0].cancelled_at, cancelReason: body.reason },
          },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-tasks/{taskCode}/reopen', async c => {
    const taskCode = pathCode(c, 'taskCode');
    const body = await readBody<TaskReason>(c);
    blankReason(body.reason);
    const actor = c.get('actor');
    await scopedTask(deps.database.db, actor, taskCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const task = await scopedTask(tx, actor, taskCode);
        const cur = await lockTask(tx, task.task_id);
        if (cur.status === 'pending') throw guardProblem('FR-014', 'The task is already pending.');
        // D7/D8: the row returns to pending; the schedule is never touched.
        await tx.execute(sql`UPDATE upkeep_task SET status = 'pending', completed_at = NULL, cancelled_at = NULL, cancel_reason = NULL WHERE task_id = ${task.task_id}`);
        const before = cur.status === 'done'
          ? { status: 'done', completedAt: cur.completed_at }
          : { status: 'cancelled', cancelledAt: cur.cancelled_at, cancelReason: cur.cancel_reason };
        return {
          result: { resultId: taskCode, resource: 'maintenance_task', code: 'UPDATED' },
          status: 200,
          audit: { action: 'TASK_REOPEN', targetType: 'maintenance_task', targetId: taskCode, propertyId: BigInt(task.property_id), before, after: { status: 'pending', reason: body.reason } },
        } satisfies MutationOutcome;
      },
    }));
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/maintenance-tasks/{taskCode}/complete', async c => {
    const taskCode = pathCode(c, 'taskCode');
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before a replay (D3).
    await scopedTask(deps.database.db, actor, taskCode);
    const out = await guarded('FR-014', () => runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body: null,
      execute: async tx => {
        const task = await scopedTask(tx, actor, taskCode);
        // Serialize completes of this task; re-read the state under the lock (ADR0028 D9).
        const locked = await lockTask(tx, task.task_id);
        if (locked.status === 'done') throw guardProblem('FR-014', 'The task is already done.');
        if (locked.status === 'cancelled') throw guardProblem('FR-014', 'The task is cancelled.'); // ADR0031 D6
        const dueDate = locked.due_date;

        const done = await tx.execute<{ completed_at: string }>(sql`
          UPDATE upkeep_task SET status = 'done', completed_at = now() WHERE task_id = ${task.task_id}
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

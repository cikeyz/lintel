// Lintel Upkeep space restriction and clearance writes (POST /v1/care/restrictions
// and POST /v1/care/clearances; FR-019, FR-022, FR-023, FR-008 scope, FR-024
// Idempotency-Key replay; UC-06; SR-05, SR-10; BR-RES-01..07; migration 028
// lintel_care_state).
//
// Staff only (admin on any property, a landlord on a current grant of the
// property of the target room or bed space), with Origin, CSRF and the domain
// replay store. Both the target space and reportCode resolve under staff scope
// before any replay (unknown or out of scope is the same 404 with no fields),
// then space/report ancestry (400 INVALID_INPUT naming reportCode), then SR-10
// lock order (unit -> rooms -> beds -> report) and domain guards (422
// UNPROCESSABLE with rule FR-019 or FR-023). The update sets lintel.actor_id
// and lintel.care_report_id so lintel_care_state writes the typed
// occupancy_history snapshot (event restrict or clear) and trigger audit row in
// the same transaction as the space triple and domain replay audit row.
//
// Occupied spaces may be restricted (BR-RES-06; db/seeds/003_move_out.sql),
// while new assignments and transfers onto a restricted space fail with 409
// SPACE_RESTRICTED (FR-022). Clearance requires the exact damage report that
// placed the current restriction (audit_log action RESTRICT meta.report_id),
// so an unrelated or previously resolved report cannot lift an active
// restriction (FR-023).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso } from '../rent/common.ts';
import { disagree, guardProblem, pgRule, pgState } from './care-common.ts';

type RestrictionTarget = { kind: 'room'; roomCode: string } | { kind: 'bed'; spaceCode: string };
interface SpaceCareBody { space: RestrictionTarget; reportCode: string; reason: string }

type ResolvedTarget = {
  kind: 'room' | 'bed';
  code: string;
  property_id: string;
  unit_id: string;
  room_id: string;
  bed_space_id: string | null;
};

type ResolvedReport = {
  report_id: string;
  unit_id: string;
  room_id: string | null;
  bed_space_id: string | null;
};

type LockedSpaceState = {
  restriction_state: 'clear' | 'restricted';
  restricted_at: string | null;
  restriction_reason: string | null;
};

type LockedReportState = {
  verified_by: string | null;
  resolution_note: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
};

function checkNonBlankReason(reason: string): void {
  if (reason.trim() === '') {
    throw problems.invalidInput('The reason is blank.', [{ path: 'reason', message: 'Must not be blank' }]);
  }
}

async function resolveTarget(executor: Executor, actor: Actor, target: RestrictionTarget): Promise<ResolvedTarget> {
  if (target.kind === 'room') {
    const rows = await executor.execute<{ property_id: string; unit_id: string; room_id: string }>(sql`
      SELECT u.property_id::text AS property_id, u.unit_id::text AS unit_id, r.room_id::text AS room_id
      FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE r.room_code = ${target.roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
    const row = rows.rows[0];
    if (!row) throw problems.notFound();
    return { kind: 'room', code: target.roomCode, property_id: row.property_id, unit_id: row.unit_id, room_id: row.room_id, bed_space_id: null };
  }
  const rows = await executor.execute<{ property_id: string; unit_id: string; room_id: string; bed_space_id: string }>(sql`
    SELECT u.property_id::text AS property_id, u.unit_id::text AS unit_id, r.room_id::text AS room_id, b.bed_space_id::text AS bed_space_id
    FROM bed_space b JOIN room r ON r.room_id = b.room_id JOIN rental_unit u ON u.unit_id = r.unit_id
    WHERE b.space_code = ${target.spaceCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  const row = rows.rows[0];
  if (!row) throw problems.notFound();
  return { kind: 'bed', code: target.spaceCode, property_id: row.property_id, unit_id: row.unit_id, room_id: row.room_id, bed_space_id: row.bed_space_id };
}

async function resolveReport(executor: Executor, actor: Actor, reportCode: string): Promise<ResolvedReport> {
  const rows = await executor.execute<ResolvedReport>(sql`
    SELECT d.report_id::text AS report_id, d.unit_id::text AS unit_id, d.room_id::text AS room_id, d.bed_space_id::text AS bed_space_id
    FROM damage_report d JOIN rental_unit u ON u.unit_id = d.unit_id
    WHERE d.report_code = ${reportCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  const row = rows.rows[0];
  if (!row) throw problems.notFound();
  return row;
}

function checkAncestry(target: ResolvedTarget, report: ResolvedReport): void {
  if (report.unit_id !== target.unit_id) throw disagree('reportCode', 'The damage report is not in the target space unit');
  if (report.room_id !== null && report.room_id !== target.room_id) throw disagree('reportCode', 'The damage report is not in the target room');
  if (target.bed_space_id !== null && report.bed_space_id !== null && report.bed_space_id !== target.bed_space_id) {
    throw disagree('reportCode', 'The damage report is for another bed space');
  }
}

/** SR-10 lock order: unit -> rooms ascending -> beds ascending -> damage report. */
async function lockSpaceAndReport(tx: Executor, target: ResolvedTarget, reportId: string): Promise<{ cur: LockedSpaceState; report: LockedReportState }> {
  await tx.execute(sql`SELECT 1 FROM rental_unit WHERE unit_id = ${target.unit_id} FOR UPDATE`);
  await tx.execute(sql`SELECT 1 FROM room WHERE unit_id = ${target.unit_id} ORDER BY room_id FOR UPDATE`);
  await tx.execute(sql`SELECT 1 FROM bed_space WHERE room_id IN (SELECT room_id FROM room WHERE unit_id = ${target.unit_id}) ORDER BY bed_space_id FOR UPDATE`);
  const reportRows = await tx.execute<LockedReportState>(sql`
    SELECT verified_by::text AS verified_by, resolution_note, resolved_by::text AS resolved_by, ${iso(sql`resolved_at`)} AS resolved_at
    FROM damage_report WHERE report_id = ${reportId} FOR UPDATE`);
  const curRows = target.kind === 'room'
    ? await tx.execute<LockedSpaceState>(sql`
        SELECT restriction_state, ${iso(sql`restricted_at`)} AS restricted_at, restriction_reason
        FROM room WHERE room_id = ${target.room_id}`)
    : await tx.execute<LockedSpaceState>(sql`
        SELECT restriction_state, ${iso(sql`restricted_at`)} AS restricted_at, restriction_reason
        FROM bed_space WHERE bed_space_id = ${target.bed_space_id}`);
  return { cur: curRows.rows[0], report: reportRows.rows[0] };
}

export function mountRestrictionRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/care/restrictions', async c => {
    const body = await readBody<SpaceCareBody>(c);
    checkNonBlankReason(body.reason);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before any replay.
    await resolveTarget(deps.database.db, actor, body.space);
    await resolveReport(deps.database.db, actor, body.reportCode);

    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const target = await resolveTarget(tx, actor, body.space);
        const report = await resolveReport(tx, actor, body.reportCode);
        checkAncestry(target, report);
        const locked = await lockSpaceAndReport(tx, target, report.report_id);
        if (locked.report.verified_by === null) {
          throw guardProblem('FR-019', 'The damage report must be verified before restricting a space.');
        }
        if (locked.cur.restriction_state === 'restricted') {
          throw guardProblem('FR-019', 'The space is already restricted.');
        }

        let restrictedAt: string;
        try {
          restrictedAt = await tx.transaction(async sp => {
            await sp.execute(sql`
              SELECT set_config('lintel.actor_id', ${actor.userId}, true),
                     set_config('lintel.care_report_id', ${report.report_id}, true)`);
            const updated = target.kind === 'room'
              ? await sp.execute<{ restricted_at: string }>(sql`
                  UPDATE room
                  SET restriction_state = 'restricted', restricted_at = now(), restriction_reason = ${body.reason}, updated_at = now()
                  WHERE room_id = ${target.room_id}
                  RETURNING ${iso(sql`restricted_at`)} AS restricted_at`)
              : await sp.execute<{ restricted_at: string }>(sql`
                  UPDATE bed_space
                  SET restriction_state = 'restricted', restricted_at = now(), restriction_reason = ${body.reason}, updated_at = now()
                  WHERE bed_space_id = ${target.bed_space_id}
                  RETURNING ${iso(sql`restricted_at`)} AS restricted_at`);
            await sp.execute(sql`SELECT set_config('lintel.care_report_id', '', true)`);
            return updated.rows[0].restricted_at;
          });
        } catch (error) {
          const state = pgState(error);
          if (state === '23514' || state === '55000') {
            throw guardProblem(pgRule(error) ?? 'FR-019', 'The database refused the space restriction.');
          }
          throw error;
        }

        const targetType = target.kind === 'room' ? 'room' : 'bed_space';
        return {
          result: { resultId: target.code, resource: targetType, code: 'CREATED' },
          status: 201,
          audit: {
            action: 'SPACE_RESTRICT',
            targetType,
            targetId: target.code,
            propertyId: BigInt(target.property_id),
            before: { restrictionState: 'clear', restrictedAt: null, restrictionReason: null },
            after: { restrictionState: 'restricted', restrictedAt, restrictionReason: body.reason, reportCode: body.reportCode },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/care/clearances', async c => {
    const body = await readBody<SpaceCareBody>(c);
    checkNonBlankReason(body.reason);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before any replay.
    await resolveTarget(deps.database.db, actor, body.space);
    await resolveReport(deps.database.db, actor, body.reportCode);

    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const target = await resolveTarget(tx, actor, body.space);
        const report = await resolveReport(tx, actor, body.reportCode);
        checkAncestry(target, report);

        const locked = await lockSpaceAndReport(tx, target, report.report_id);
        if (locked.report.verified_by === null) {
          throw guardProblem('FR-019', 'The damage report must be verified before clearing a space.');
        }
        if (locked.cur.restriction_state === 'clear') {
          throw guardProblem('FR-023', 'The space is already clear.');
        }
        const targetTable = target.kind === 'room' ? 'room' : 'bed_space';
        const targetPk = target.kind === 'room' ? target.room_id : (target.bed_space_id ?? '');
        const activeRestrict = (await tx.execute<{ report_id: string | null }>(sql`
          SELECT meta->>'report_id' AS report_id FROM audit_log
          WHERE target_type = ${targetTable} AND target_id = ${targetPk} AND action = 'RESTRICT'
          ORDER BY id DESC LIMIT 1`)).rows[0];
        if (!activeRestrict || activeRestrict.report_id !== report.report_id) {
          throw guardProblem('FR-023', 'Clearance must reference the damage report of the active restriction.');
        }
        const repaired = Number((await tx.execute<{ n: number }>(sql`
          SELECT count(*)::int AS n FROM upkeep_task
          WHERE report_id = ${report.report_id} AND task_type = 'damage_repair' AND completed_at IS NOT NULL`)).rows[0].n) > 0;
        const resolved = locked.report.resolution_note !== null && locked.report.resolved_by !== null && locked.report.resolved_at !== null;
        if (!repaired && !resolved) {
          throw guardProblem('FR-023', 'Clearance requires a completed repair or an authorized resolution on the damage report.');
        }

        try {
          await tx.transaction(async sp => {
            await sp.execute(sql`
              SELECT set_config('lintel.actor_id', ${actor.userId}, true),
                     set_config('lintel.care_report_id', ${report.report_id}, true)`);
            if (target.kind === 'room') {
              await sp.execute(sql`
                UPDATE room
                SET restriction_state = 'clear', restricted_at = NULL, restriction_reason = NULL, updated_at = now()
                WHERE room_id = ${target.room_id}`);
            } else {
              await sp.execute(sql`
                UPDATE bed_space
                SET restriction_state = 'clear', restricted_at = NULL, restriction_reason = NULL, updated_at = now()
                WHERE bed_space_id = ${target.bed_space_id}`);
            }
            await sp.execute(sql`SELECT set_config('lintel.care_report_id', '', true)`);
          });
        } catch (error) {
          const state = pgState(error);
          if (state === '23514' || state === '55000') {
            throw guardProblem(pgRule(error) ?? 'FR-023', 'The database refused the space clearance.');
          }
          throw error;
        }

        const targetType = target.kind === 'room' ? 'room' : 'bed_space';
        return {
          result: { resultId: target.code, resource: targetType, code: 'CREATED' },
          status: 201,
          audit: {
            action: 'SPACE_CLEAR',
            targetType,
            targetId: target.code,
            propertyId: BigInt(target.property_id),
            before: {
              restrictionState: 'restricted',
              restrictedAt: locked.cur.restricted_at,
              restrictionReason: locked.cur.restriction_reason,
            },
            after: { restrictionState: 'clear', restrictedAt: null, restrictionReason: null, reportCode: body.reportCode, reason: body.reason },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

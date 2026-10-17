// Lintel Upkeep inspection perform write (POST /v1/inspections/{inspectionCode}/complete;
// FR-012, FR-020, FR-024; FR-008 scope; BR-INSP-01, BR-INSP-02, BR-COND-03;
// SR-14, SR-28; ADR0024; contract 1.7.0 wire-rules.md "Rulings applied in
// 1.7.0"; migration 008 lintel_guard_inspection).
//
// Staff mark a pending inspection performed once its checklist is complete:
// admin on any property, a landlord on a current grant of the inspection's
// property. A domain mutation under the Idempotency-Key replay store with
// Origin and CSRF, as POST /v1/payments. The write records no condition: the
// records are entered first through POST /v1/condition-records, and
// conditionCodes names them (ADR0024 D3).
//
// Order of answers (ADR0024 D7): role, Origin, CSRF and body 400 (core
// guards), a code sent twice in conditionCodes 400; then, inside the
// transaction, the inspection resolved under staff scope through tenancy ->
// space leg (unknown or out of scope is the same 404) and locked FOR UPDATE;
// already performed 422 rule FR-012 (D6); a move-out inspection whose tenancy
// has not ended 422 rule FR-020 (D5); each sent code in sent order that is not
// a condition record of this inspection and its tenancy 422 rule FR-012 naming
// conditionCodes.<index>; a record of the inspection that was not sent; an
// asset with two records; the applicable assets without a record, one details
// entry each (the lintel_guard_inspection rule: the stay's space, registered
// at or before requested_at and not retired by then). Any refusal throws
// inside the transaction, so nothing is written (no update, audit or replay).
//
// The update sets status performed, performed_by the caller and performed_at
// the database now(); lintel_guard_inspection rechecks the staff grant and the
// checklist and stays the arbiter of last resort (55000 immutable maps to the
// already-performed 422, 23514 to 422 with the rule it names). resultId is the
// inspectionCode, resource inspection, code UPDATED, status 200 (the contract
// lists only 200 for this path, D8). Audit INSPECTION_PERFORM on target
// inspection with the inspection code as target id (D9).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { pathCode } from '../rent/common.ts';
import { TENANCY_SPACE } from '../rent/tenancy-routes.ts';
import { guardProblem, pgRule, pgState } from './care-common.ts';

interface CompleteInspection { conditionCodes: string[] }

type InspectionRow = { inspection_id: string; kind: 'move_in' | 'move_out'; status: 'pending' | 'performed'; tenancy_id: string; tenancy_code: string; tenancy_status: string; property_id: string };
type RecordRow = { condition_code: string; asset_code: string; inspection_id: string | null; tenancy_id: string | null };

const alreadyPerformed = () => guardProblem('FR-012', 'The inspection is already performed.');
const refuseCode = (index: number, detail: string) => new HttpProblem(422, 'UNPROCESSABLE', detail, { rule: 'FR-012', details: [{ path: `conditionCodes.${index}`, message: detail }] });
const refuseChecklist = (detail: string, details: { path: string; message: string }[] = [{ path: 'conditionCodes', message: detail }]) =>
  new HttpProblem(422, 'UNPROCESSABLE', detail, { rule: 'FR-012', details });

export function mountInspectionPerformRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/inspections/{inspectionCode}/complete', async c => {
    const inspectionCode = pathCode(c, 'inspectionCode');
    const body = await readBody<CompleteInspection>(c);
    const repeated = body.conditionCodes.find((code, i) => body.conditionCodes.indexOf(code) !== i);
    if (repeated !== undefined) throw problems.invalidInput('A condition code is sent more than once.', [{ path: 'conditionCodes', message: `${repeated} is sent more than once` }]);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<InspectionRow>(sql`
          SELECT i.inspection_id::text AS inspection_id, i.kind, i.status, t.tenancy_id::text AS tenancy_id, t.tenancy_code,
                 t.status AS tenancy_status, p.property_id::text AS property_id
          FROM inspection i JOIN tenancy t ON t.tenancy_id = i.tenancy_id ${TENANCY_SPACE}
          WHERE i.inspection_code = ${inspectionCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const insp0 = found.rows[0];
        if (!insp0) throw problems.notFound();
        // Serialize writers on this inspection (the condition record create takes the same lock); re-read the state under the lock.
        const locked = await tx.execute<{ status: 'pending' | 'performed' }>(sql`SELECT status FROM inspection WHERE inspection_id = ${insp0.inspection_id} FOR UPDATE`);
        const insp = { ...insp0, status: locked.rows[0].status };
        if (insp.status === 'performed') throw alreadyPerformed();
        if (insp.kind === 'move_out' && insp.tenancy_status !== 'ended') throw guardProblem('FR-020', 'The tenancy has not ended.');

        // Every sent code, in order: a condition record of this inspection and its tenancy (ADR0024 D3).
        const sent = await tx.execute<RecordRow>(sql`
          SELECT c.condition_code, a.asset_code, c.inspection_id::text AS inspection_id, c.tenancy_id::text AS tenancy_id
          FROM condition_record c JOIN property_asset a ON a.asset_id = c.asset_id
          WHERE c.condition_code IN (SELECT jsonb_array_elements_text(${JSON.stringify(body.conditionCodes)}::jsonb))`);
        const byCode = new Map(sent.rows.map(r => [r.condition_code, r]));
        body.conditionCodes.forEach((code, i) => {
          const r = byCode.get(code);
          if (!r || r.inspection_id !== insp.inspection_id || r.tenancy_id !== insp.tenancy_id) throw refuseCode(i, `${code} is not a condition record of this inspection.`);
        });

        // The checklist as recorded: every record of the inspection is sent, and no asset has two.
        const recorded = await tx.execute<RecordRow>(sql`
          SELECT c.condition_code, a.asset_code, c.inspection_id::text AS inspection_id, c.tenancy_id::text AS tenancy_id
          FROM condition_record c JOIN property_asset a ON a.asset_id = c.asset_id
          WHERE c.inspection_id = ${insp.inspection_id} ORDER BY c.recorded_at, c.condition_id`);
        const unsent = recorded.rows.find(r => !body.conditionCodes.includes(r.condition_code));
        if (unsent) throw refuseChecklist(`${unsent.condition_code} is recorded on this inspection but not in conditionCodes.`);
        const seen = new Set<string>();
        for (const r of recorded.rows) {
          if (seen.has(r.asset_code)) throw refuseChecklist(`${r.asset_code} has more than one condition record on this inspection.`);
          seen.add(r.asset_code);
        }

        // Applicable assets without a record: the lintel_guard_inspection rule (migration 008), at the request time.
        const missing = await tx.execute<{ asset_code: string }>(sql`
          SELECT a.asset_code
          FROM inspection i JOIN tenancy t ON t.tenancy_id = i.tenancy_id
          CROSS JOIN LATERAL lintel_space_context(t.unit_id, t.room_id, t.bed_space_id) s
          JOIN property_asset a ON a.unit_id = s.unit_id AND a.created_at <= i.requested_at AND (a.retired_at IS NULL OR a.retired_at > i.requested_at)
            AND (t.unit_id IS NOT NULL OR a.room_id IS NULL OR a.room_id = s.room_id AND (t.room_id IS NOT NULL OR a.bed_space_id IS NULL OR a.bed_space_id = t.bed_space_id))
          WHERE i.inspection_id = ${insp.inspection_id}
            AND NOT EXISTS (SELECT 1 FROM condition_record c WHERE c.inspection_id = i.inspection_id AND c.tenancy_id = i.tenancy_id AND c.asset_id = a.asset_id)
          ORDER BY a.created_at, a.asset_id`);
        if (missing.rows.length) {
          const n = missing.rows.length;
          throw refuseChecklist(`The checklist is incomplete: ${n} applicable asset${n === 1 ? ' has' : 's have'} no condition record.`,
            missing.rows.map(r => ({ path: 'conditionCodes', message: r.asset_code })));
        }

        let performedAt: string;
        try {
          performedAt = await tx.transaction(async sp => {
            const updated = await sp.execute<{ performed_at: string }>(sql`
              UPDATE inspection SET status = 'performed', performed_at = now(), performed_by = ${actor.userId}
              WHERE inspection_id = ${insp.inspection_id}
              RETURNING to_char(performed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS performed_at`);
            return updated.rows[0].performed_at;
          });
        } catch (error) {
          const state = pgState(error);
          if (state === '55000') throw alreadyPerformed();
          if (state === '23514' || state === '42501') throw guardProblem(pgRule(error) ?? 'FR-012', 'The database refused to mark this inspection performed.');
          throw error;
        }
        return {
          result: { resultId: inspectionCode, resource: 'inspection', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'INSPECTION_PERFORM', targetType: 'inspection', targetId: inspectionCode, propertyId: BigInt(insp.property_id),
            before: { status: 'pending' },
            after: { status: 'performed', performedAt, kind: insp.kind, tenancyCode: insp.tenancy_code, conditionCodes: body.conditionCodes },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

// Lintel Ledger tenancy assign and close (FR-002, FR-007, FR-012, FR-020,
// FR-024; UC-01, UC-04; BR-OCC-03..06/12, BR-TEN-01..03, BR-RES-01,
// BR-INT-03, BR-INSP-01; SR-02/10/33; wire-rules.md). Both are domain
// mutations under the Idempotency-Key store: admin on any property, a
// landlord on a current grant.
//
// Assign (POST /v1/tenancies): the tenant (SR-33 staff scope), the rate and the
// space resolve under scope first; an unknown or out-of-scope code is the same
// 404 before any capacity, overlap or restriction answer. A rate that resolves
// but is inactive or pinned to another space is 400 on rateCode (guard_tenancy
// treats both as "rate must match selected space"). The insert fires
// guard_tenancy (unit/room/bed locks in SR-10 order, rate, tenant overlap,
// restriction, cross-grain overlap, room capacity) and lintel_tenancy_effects
// (assign history snapshot, pending move-in inspection INSP-IN-<code> and the
// ASSIGN audit row) in the same transaction. Guard failures map to the 409
// domain codes: overlapping stay (SQLSTATE 23P01) OVERLAP_REJECTED (NFR-CONC-002),
// capacity CAPACITY_EXCEEDED (BR-OCC-03, NFR-CONC-003), restriction
// SPACE_RESTRICTED (BR-RES-01); every row of the attempt rolls back. A
// duplicate tenancyCode is 409 DUPLICATE_RESOURCE (checked before the insert
// and arbitrated by uq_tenancy_code).
//
// Close (POST /v1/tenancies/{id}/close): the tenancy and the billing cycle
// resolve under scope (404); the cycle must belong to the tenancy's property
// (400 on billingCycleCode); a tenancy that is not active is 409
// ALREADY_ENDED; moveOut must be after the move-in day (400). The update ends
// the stay at moveOut (half-open, BR-OCC-12) with closed_at, and
// lintel_tenancy_effects writes the move_out history, the unique move-out
// inspection INSP-OUT-<code> and the final bill header
// FINAL-<cycle>-<tenancy> if absent, in the same transaction (BR-INT-03,
// BR-INSP-01). The regular bill is not edited.
//
// Transfer (POST /v1/tenancies/{id}/transfer; ADR0025, contract 1.8.0
// wire-rules.md "Rulings applied in 1.8.0"; BR-OCC-10, BR-TEN-06, SR-10): the
// old stay, the billing cycle, the rate and the target space resolve under
// scope (404); the cycle, the space and the rate must sit in the old stay's
// property, the space must differ from the old one and the rate must be
// active and pinned to it (400). Both units are locked in key order (tenant,
// units, rooms, beds, then the old stay); a stay that is not active is 409
// ALREADY_ENDED; transferDate must be after the move-in day (400); a taken
// tenancyCode is 409. One savepoint then closes the old stay at transferDate
// and inserts the new one with lintel.transfer_from_tenancy_id set, so
// lintel_tenancy_effects (migration 018) records transfer_out/transfer_in
// instead of move_out/assign, the move-out inspection and final header of
// the old stay and the move-in inspection of the new one; a booking guard
// refusal rolls both back and maps to the assign 409 codes, leaving the old
// stay open. Deposit and credit stay with the old tenancy (ADR0025 D7/D8).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { pathCode } from './common.ts';
import { money, resolveSpace, type SpaceRef } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';
import { tenantScope } from './tenant-routes.ts';

interface CreateTenancy {
  tenancyCode: string; tenantCode: string; rateCode: string; space: SpaceRef;
  moveIn: string; expectedMoveOut?: string | null; depositAmountCentavos: number; currency: 'PHP';
}
interface CloseTenancy { moveOut: string; billingCycleCode: string }
interface TransferTenancy {
  tenancyCode: string; rateCode: string; space: SpaceRef; transferDate: string; expectedMoveOut?: string | null;
  depositAmountCentavos: number; currency: 'PHP'; billingCycleCode: string;
}

/** The public space reference of a stay's one leg, for audit snapshots. */
const spaceLabel = (ref: SpaceRef) => ref.kind === 'unit' ? { kind: 'unit', unitCode: ref.unitCode }
  : ref.kind === 'room' ? { kind: 'room', roomCode: ref.roomCode } : { kind: 'bed', spaceCode: ref.spaceCode };

const conflict = (code: 'CAPACITY_EXCEEDED' | 'OVERLAP_REJECTED' | 'SPACE_RESTRICTED' | 'ALREADY_ENDED', detail: string) =>
  new HttpProblem(409, code, detail);

/** Map a guard_tenancy rejection to its 409 domain code; anything else is rethrown. */
function guardProblem(error: unknown): HttpProblem | null {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; message?: string };
    if (pg.code === '23P01') return conflict('OVERLAP_REJECTED', 'The stay overlaps an existing stay of this space or tenant.');
    if (pg.code === '23514' && typeof pg.message === 'string') {
      if (pg.message.startsWith('FR-001 room capacity exceeded') || pg.message.startsWith('FR-001 unit has no derived capacity')) {
        return conflict('CAPACITY_EXCEEDED', 'The space has no free capacity for this stay.');
      }
      if (pg.message.startsWith('FR-019 space is restricted')) return conflict('SPACE_RESTRICTED', 'The space is restricted and cannot be assigned.');
    }
  }
  return null;
}

async function setActor(tx: Executor, actor: Actor): Promise<void> {
  // lintel_tenancy_effects attributes its ASSIGN/MOVE_OUT/TRANSFER_* audit row to this actor.
  await tx.execute(sql`SELECT set_config('lintel.actor_id', ${actor.userId}, true)`);
}

export function mountTenancyWriteRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/tenancies', async c => {
    const body = await readBody<CreateTenancy>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const tenant = await tx.execute<{ tenant_id: string }>(sql`
          SELECT tn.tenant_id::text AS tenant_id FROM tenant tn WHERE tn.tenant_code = ${body.tenantCode} AND ${tenantScope(actor)}`);
        if (!tenant.rows[0]) throw problems.notFound();
        const rate = await tx.execute<{ rate_id: string; property_id: string; unit_id: string | null; room_id: string | null; bed_space_id: string | null; is_active: boolean }>(sql`
          SELECT rr.rate_id::text AS rate_id, rr.property_id::text AS property_id, rr.unit_id::text AS unit_id, rr.room_id::text AS room_id,
                 rr.bed_space_id::text AS bed_space_id, rr.is_active
          FROM rental_rate rr WHERE rr.rate_code = ${body.rateCode} AND ${staffPropertyPredicate(actor, sql`rr.property_id`)}`);
        if (!rate.rows[0]) throw problems.notFound();
        const space = await resolveSpace(tx, actor, body.space);
        const r = rate.rows[0];
        if (r.property_id !== space.propertyId || r.unit_id !== space.unitLeg || r.room_id !== space.roomLeg || r.bed_space_id !== space.bedLeg) {
          throw problems.invalidInput('The rate is not pinned to the selected space.', [{ path: 'rateCode', message: 'Rate does not match the selected space' }]);
        }
        if (!r.is_active) throw problems.invalidInput('The rate is not active.', [{ path: 'rateCode', message: 'Rate is not active' }]);
        const taken = await tx.execute(sql`SELECT 1 FROM tenancy WHERE tenancy_code = ${body.tenancyCode}`);
        if (taken.rows.length) throw problems.duplicate('tenancyCode', 'A tenancy with this code already exists.');
        await setActor(tx, actor);
        let inserted;
        try {
          // A savepoint keeps the replay transaction usable when the guard rejects.
          inserted = await tx.transaction(async sp => sp.execute<{ tenancy_id: string }>(sql`
            INSERT INTO tenancy (tenancy_code, tenant_id, rate_id, unit_id, room_id, bed_space_id, stay, deposit_amount, expected_move_out)
            VALUES (${body.tenancyCode}, ${tenant.rows[0].tenant_id}, ${r.rate_id}, ${space.unitLeg}, ${space.roomLeg}, ${space.bedLeg},
                    daterange(${body.moveIn}::date, NULL, '[)'), ${money(body.depositAmountCentavos)}, ${body.expectedMoveOut ?? null})
            ON CONFLICT (tenancy_code) DO NOTHING RETURNING tenancy_id::text AS tenancy_id`));
        } catch (error) {
          const mapped = guardProblem(error);
          if (mapped) throw mapped;
          throw error;
        }
        if (!inserted.rows[0]) throw problems.duplicate('tenancyCode', 'A tenancy with this code already exists.');
        return {
          result: { resultId: body.tenancyCode, resource: 'tenancy', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'TENANCY_CREATE', targetType: 'tenancy', targetId: body.tenancyCode, propertyId: BigInt(space.propertyId),
            before: null,
            after: { ...body, expectedMoveOut: body.expectedMoveOut ?? null, status: 'active', moveInInspectionCode: `INSP-IN-${body.tenancyCode}` },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/tenancies/{id}/close', async c => {
    const code = pathCode(c, 'id');
    const body = await readBody<CloseTenancy>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ tenancy_id: string; tenant_id: string; property_id: string; unit_id: string; status: string; move_in: string }>(sql`
          SELECT t.tenancy_id::text AS tenancy_id, t.tenant_id::text AS tenant_id, p.property_id::text AS property_id,
                 u.unit_id::text AS unit_id, t.status, lower(t.stay)::text AS move_in
          FROM tenancy t ${TENANCY_SPACE}
          WHERE t.tenancy_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const t = found.rows[0];
        if (!t) throw problems.notFound();
        const cycle = await tx.execute<{ cycle_id: string; property_id: string }>(sql`
          SELECT bc.cycle_id::text AS cycle_id, bc.property_id::text AS property_id FROM billing_cycle bc
          WHERE bc.cycle_code = ${body.billingCycleCode} AND ${staffPropertyPredicate(actor, sql`bc.property_id`)}`);
        if (!cycle.rows[0]) throw problems.notFound();
        if (cycle.rows[0].property_id !== t.property_id) {
          throw problems.invalidInput('The billing cycle is not in the tenancy property.', [{ path: 'billingCycleCode', message: 'Cycle is outside the tenancy property' }]);
        }
        // SR-10 lock order (tenant, unit, rooms, beds, then the stay), as the booking guard takes it.
        await tx.execute(sql`SELECT 1 FROM tenant WHERE tenant_id = ${t.tenant_id} FOR UPDATE`);
        await tx.execute(sql`SELECT 1 FROM rental_unit WHERE unit_id = ${t.unit_id} FOR UPDATE`);
        await tx.execute(sql`SELECT 1 FROM room WHERE unit_id = ${t.unit_id} ORDER BY room_id FOR UPDATE`);
        await tx.execute(sql`SELECT 1 FROM bed_space WHERE room_id IN (SELECT room_id FROM room WHERE unit_id = ${t.unit_id}) ORDER BY bed_space_id FOR UPDATE`);
        const locked = await tx.execute<{ status: string }>(sql`SELECT status FROM tenancy WHERE tenancy_id = ${t.tenancy_id} FOR UPDATE`);
        if (locked.rows[0].status !== 'active') throw conflict('ALREADY_ENDED', 'The tenancy is not active.');
        if (!(body.moveOut > t.move_in)) {
          throw problems.invalidInput('moveOut must be after the move-in day (the stay is half-open).', [{ path: 'moveOut', message: 'moveOut must be after moveIn' }]);
        }
        await setActor(tx, actor);
        await tx.execute(sql`SELECT set_config('lintel.billing_cycle_id', ${cycle.rows[0].cycle_id}, true)`);
        await tx.execute(sql`
          UPDATE tenancy SET status = 'ended', stay = daterange(lower(stay), ${body.moveOut}::date, '[)'), closed_at = now()
          WHERE tenancy_id = ${t.tenancy_id} AND status = 'active'`);
        return {
          result: { resultId: code, resource: 'tenancy', code: 'CLOSED' },
          status: 200,
          audit: {
            action: 'TENANCY_CLOSE', targetType: 'tenancy', targetId: code, propertyId: BigInt(t.property_id),
            before: { status: 'active' },
            after: { status: 'ended', moveOut: body.moveOut, billingCycleCode: body.billingCycleCode, moveOutInspectionCode: `INSP-OUT-${code}`, finalBillNumber: `FINAL-${body.billingCycleCode}-${code}` },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/tenancies/{id}/transfer', async c => {
    const code = pathCode(c, 'id');
    const body = await readBody<TransferTenancy>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        // ADR0025 D12: every code resolves under staff scope (the same 404) before any other answer.
        const found = await tx.execute<{
          tenancy_id: string; tenant_id: string; property_id: string; unit_id: string; status: string; move_in: string;
          unit_leg: string | null; room_leg: string | null; bed_leg: string | null; unit_code: string; room_code: string | null; space_code: string | null;
        }>(sql`
          SELECT t.tenancy_id::text AS tenancy_id, t.tenant_id::text AS tenant_id, p.property_id::text AS property_id,
                 u.unit_id::text AS unit_id, t.status, lower(t.stay)::text AS move_in,
                 t.unit_id::text AS unit_leg, t.room_id::text AS room_leg, t.bed_space_id::text AS bed_leg,
                 u.unit_code, r.room_code, b.space_code
          FROM tenancy t ${TENANCY_SPACE}
          WHERE t.tenancy_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const old = found.rows[0];
        if (!old) throw problems.notFound();
        const cycle = await tx.execute<{ cycle_id: string; property_id: string }>(sql`
          SELECT bc.cycle_id::text AS cycle_id, bc.property_id::text AS property_id FROM billing_cycle bc
          WHERE bc.cycle_code = ${body.billingCycleCode} AND ${staffPropertyPredicate(actor, sql`bc.property_id`)}`);
        if (!cycle.rows[0]) throw problems.notFound();
        const rate = await tx.execute<{ rate_id: string; property_id: string; unit_id: string | null; room_id: string | null; bed_space_id: string | null; is_active: boolean }>(sql`
          SELECT rr.rate_id::text AS rate_id, rr.property_id::text AS property_id, rr.unit_id::text AS unit_id, rr.room_id::text AS room_id,
                 rr.bed_space_id::text AS bed_space_id, rr.is_active
          FROM rental_rate rr WHERE rr.rate_code = ${body.rateCode} AND ${staffPropertyPredicate(actor, sql`rr.property_id`)}`);
        if (!rate.rows[0]) throw problems.notFound();
        const target = await resolveSpace(tx, actor, body.space);
        // ADR0025 D9/D10: same property, another space, a matching active rate.
        if (cycle.rows[0].property_id !== old.property_id) {
          throw problems.invalidInput('The billing cycle is not in the tenancy property.', [{ path: 'billingCycleCode', message: 'Cycle is outside the tenancy property' }]);
        }
        if (target.propertyId !== old.property_id) {
          throw problems.invalidInput('A transfer stays inside the tenancy property.', [{ path: 'space', message: 'Space is outside the tenancy property' }]);
        }
        if (target.unitLeg === old.unit_leg && target.roomLeg === old.room_leg && target.bedLeg === old.bed_leg) {
          throw problems.invalidInput('A transfer moves the tenant to another space.', [{ path: 'space', message: 'Space is the current space of the tenancy' }]);
        }
        const r = rate.rows[0];
        if (r.property_id !== target.propertyId || r.unit_id !== target.unitLeg || r.room_id !== target.roomLeg || r.bed_space_id !== target.bedLeg) {
          throw problems.invalidInput('The rate is not pinned to the selected space.', [{ path: 'rateCode', message: 'Rate does not match the selected space' }]);
        }
        if (!r.is_active) throw problems.invalidInput('The rate is not active.', [{ path: 'rateCode', message: 'Rate is not active' }]);
        // ADR0025 D14 (SR-10): tenant, both units in key order, their rooms, their beds, then the old stay.
        const units = [...new Set([old.unit_id, target.unitId])].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0));
        await tx.execute(sql`SELECT 1 FROM tenant WHERE tenant_id = ${old.tenant_id} FOR UPDATE`);
        for (const unit of units) await tx.execute(sql`SELECT 1 FROM rental_unit WHERE unit_id = ${unit} FOR UPDATE`);
        const unitList = sql.join(units.map(u => sql`${u}::bigint`), sql`, `);
        await tx.execute(sql`SELECT 1 FROM room WHERE unit_id IN (${unitList}) ORDER BY room_id FOR UPDATE`);
        await tx.execute(sql`SELECT 1 FROM bed_space WHERE room_id IN (SELECT room_id FROM room WHERE unit_id IN (${unitList})) ORDER BY bed_space_id FOR UPDATE`);
        const locked = await tx.execute<{ status: string }>(sql`SELECT status FROM tenancy WHERE tenancy_id = ${old.tenancy_id} FOR UPDATE`);
        if (locked.rows[0].status !== 'active') throw conflict('ALREADY_ENDED', 'The tenancy is not active.');
        if (!(body.transferDate > old.move_in)) {
          throw problems.invalidInput('transferDate must be after the move-in day (the stay is half-open).', [{ path: 'transferDate', message: 'transferDate must be after moveIn' }]);
        }
        const taken = await tx.execute(sql`SELECT 1 FROM tenancy WHERE tenancy_code = ${body.tenancyCode}`);
        if (taken.rows.length) throw problems.duplicate('tenancyCode', 'A tenancy with this code already exists.');
        await setActor(tx, actor);
        let inserted;
        try {
          // One savepoint for both legs: a guard refusal on the new stay leaves the old stay open (BR-TEN-06).
          inserted = await tx.transaction(async sp => {
            await sp.execute(sql`SELECT set_config('lintel.billing_cycle_id', ${cycle.rows[0].cycle_id}, true),
                                        set_config('lintel.transfer_from_tenancy_id', ${old.tenancy_id}, true)`);
            await sp.execute(sql`
              UPDATE tenancy SET status = 'ended', stay = daterange(lower(stay), ${body.transferDate}::date, '[)'), closed_at = now()
              WHERE tenancy_id = ${old.tenancy_id} AND status = 'active'`);
            const row = await sp.execute<{ tenancy_id: string }>(sql`
              INSERT INTO tenancy (tenancy_code, tenant_id, rate_id, unit_id, room_id, bed_space_id, stay, deposit_amount, expected_move_out)
              VALUES (${body.tenancyCode}, ${old.tenant_id}, ${r.rate_id}, ${target.unitLeg}, ${target.roomLeg}, ${target.bedLeg},
                      daterange(${body.transferDate}::date, NULL, '[)'), ${money(body.depositAmountCentavos)}, ${body.expectedMoveOut ?? null})
              ON CONFLICT (tenancy_code) DO NOTHING RETURNING tenancy_id::text AS tenancy_id`);
            await sp.execute(sql`SELECT set_config('lintel.transfer_from_tenancy_id', '', true)`);
            return row;
          });
        } catch (error) {
          const mapped = guardProblem(error);
          if (mapped) throw mapped;
          throw error;
        }
        if (!inserted.rows[0]) throw problems.duplicate('tenancyCode', 'A tenancy with this code already exists.');
        const from = old.bed_leg ? { kind: 'bed', spaceCode: old.space_code } : old.room_leg ? { kind: 'room', roomCode: old.room_code } : { kind: 'unit', unitCode: old.unit_code };
        return {
          result: { resultId: body.tenancyCode, resource: 'tenancy', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'TENANCY_TRANSFER', targetType: 'tenancy', targetId: body.tenancyCode, propertyId: BigInt(old.property_id),
            before: { fromTenancyCode: code, status: 'active', space: from },
            after: {
              ...body, space: spaceLabel(body.space), expectedMoveOut: body.expectedMoveOut ?? null, status: 'active', fromTenancyCode: code,
              fromStatus: 'ended', moveOut: body.transferDate, moveOutInspectionCode: `INSP-OUT-${code}`,
              finalBillNumber: `FINAL-${body.billingCycleCode}-${code}`, moveInInspectionCode: `INSP-IN-${body.tenancyCode}`,
            },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

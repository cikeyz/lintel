// Lintel Ledger tenant registration and utility charge create (FR-002 tenants,
// FR-004 charges, FR-024; ADR0016; wire-rules.md "Tenant registration is
// scoped by registrationPropertyCode before its first tenancy" and "Space/
// rate/charge ... IDs must share the actual permitted ancestry"). Both are
// domain mutations under the Idempotency-Key store: admin on any property, a
// landlord on a current grant.
//
// POST /v1/tenants: registrationPropertyCode resolves under staff scope (404
// before any other answer). The insert runs in a savepoint; uq_tenant_code and
// uq_tenant_email (partial, contact_email not null) are the arbiters for 409
// DUPLICATE_RESOURCE naming tenantCode or contactEmail (contract 1.1.0 general
// sentence; app/README.md Gaps: the enumerated list does not name tenants).
//
// POST /v1/utility-charges: billingCycleCode, target.unitCode and, by scope,
// target.roomCode or target.tenancyCode each resolve under staff scope (404
// first). Codes that resolve but disagree are 400 INVALID_INPUT naming the
// field: a unit outside the cycle's property, a room outside the unit, a
// tenancy outside the unit or whose stay does not overlap the cycle period
// (guard_charge "FR-004 individual recipient mismatch"). A posted cycle is 422
// UNPROCESSABLE with rule FR-004 before the insert (guard_charge 55000 "FR-004
// posted charge is immutable"; the consumed-rule precedent, app/README.md). A
// duplicate chargeCode is 409 DUPLICATE_RESOURCE (uq_utility_charge_code).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { money } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

interface CreateTenant { tenantCode: string; registrationPropertyCode: string; fullName: string; contactPhone?: string | null; contactEmail?: string | null }
type ChargeTarget =
  | { scope: 'unit'; unitCode: string }
  | { scope: 'room'; unitCode: string; roomCode: string }
  | { scope: 'individual'; unitCode: string; tenancyCode: string };
interface CreateUtilityCharge {
  chargeCode: string; billingCycleCode: string; target: ChargeTarget;
  utilityType: 'electricity' | 'water' | 'internet' | 'aircon' | 'other'; description: string; amountCentavos: number; currency: 'PHP';
}

function pgError(error: unknown): { code?: string; constraint?: string; message?: string } | null {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; constraint?: string; message?: string };
    if (typeof pg.code === 'string' && /^[0-9A-Z]{5}$/.test(pg.code)) return pg;
  }
  return null;
}

const disagree = (path: string, message: string) => problems.invalidInput('The supplied references do not share one ancestry.', [{ path, message }]);

export function mountTenantChargeWriteRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/tenants', async c => {
    const body = await readBody<CreateTenant>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const property = await tx.execute<{ property_id: string }>(sql`
          SELECT p.property_id::text AS property_id FROM property p
          WHERE p.property_code = ${body.registrationPropertyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        if (!property.rows[0]) throw problems.notFound();
        try {
          await tx.transaction(async sp => sp.execute(sql`
            INSERT INTO tenant (registration_property_id, tenant_code, full_name, contact_phone, contact_email)
            VALUES (${property.rows[0].property_id}, ${body.tenantCode}, ${body.fullName}, ${body.contactPhone ?? null}, ${body.contactEmail ?? null})`));
        } catch (error) {
          const pg = pgError(error);
          if (pg?.code === '23505' && pg.constraint === 'uq_tenant_code') throw problems.duplicate('tenantCode', 'A tenant with this code already exists.');
          if (pg?.code === '23505' && pg.constraint === 'uq_tenant_email') throw problems.duplicate('contactEmail', 'A tenant with this contact email already exists.');
          throw error;
        }
        return {
          result: { resultId: body.tenantCode, resource: 'tenant', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'TENANT_CREATE', targetType: 'tenant', targetId: body.tenantCode, propertyId: BigInt(property.rows[0].property_id),
            before: null,
            // fullName, contactPhone and contactEmail are personal fields; the audit writer redacts them.
            after: { ...body, contactPhone: body.contactPhone ?? null, contactEmail: body.contactEmail ?? null },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/utility-charges', async c => {
    const body = await readBody<CreateUtilityCharge>(c);
    const actor = c.get('actor');
    const target = body.target;
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const cycle = await tx.execute<{ cycle_id: string; property_id: string; status: string }>(sql`
          SELECT bc.cycle_id::text AS cycle_id, bc.property_id::text AS property_id, bc.status FROM billing_cycle bc
          WHERE bc.cycle_code = ${body.billingCycleCode} AND ${staffPropertyPredicate(actor, sql`bc.property_id`)}`);
        if (!cycle.rows[0]) throw problems.notFound();
        const unit = await tx.execute<{ unit_id: string; property_id: string }>(sql`
          SELECT u.unit_id::text AS unit_id, u.property_id::text AS property_id FROM rental_unit u
          WHERE u.unit_code = ${target.unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
        if (!unit.rows[0]) throw problems.notFound();
        let roomId: string | null = null;
        let tenancyId: string | null = null;
        if (target.scope === 'room') {
          const room = await tx.execute<{ room_id: string; unit_id: string }>(sql`
            SELECT r.room_id::text AS room_id, r.unit_id::text AS unit_id FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
            WHERE r.room_code = ${target.roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
          if (!room.rows[0]) throw problems.notFound();
          roomId = room.rows[0].room_id;
          if (room.rows[0].unit_id !== unit.rows[0].unit_id) throw disagree('target.roomCode', 'The room is not in the unit');
        }
        if (target.scope === 'individual') {
          const tenancy = await tx.execute<{ tenancy_id: string; unit_id: string }>(sql`
            SELECT t.tenancy_id::text AS tenancy_id, u.unit_id::text AS unit_id FROM tenancy t ${TENANCY_SPACE}
            WHERE t.tenancy_code = ${target.tenancyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
          if (!tenancy.rows[0]) throw problems.notFound();
          tenancyId = tenancy.rows[0].tenancy_id;
          if (tenancy.rows[0].unit_id !== unit.rows[0].unit_id) throw disagree('target.tenancyCode', 'The tenancy is not in the unit');
        }
        if (unit.rows[0].property_id !== cycle.rows[0].property_id) throw disagree('target.unitCode', 'The unit is not in the cycle property');
        // Lock the cycle as guard_charge does, then refuse a posted cycle before the trigger raises 55000.
        const locked = await tx.execute<{ status: string }>(sql`SELECT status FROM billing_cycle WHERE cycle_id = ${cycle.rows[0].cycle_id} FOR UPDATE`);
        if (locked.rows[0].status === 'posted') {
          throw new HttpProblem(422, 'UNPROCESSABLE', 'The billing cycle is posted; its charges are immutable.', { rule: 'FR-004' });
        }
        let inserted;
        try {
          inserted = await tx.transaction(async sp => sp.execute<{ charge_id: string }>(sql`
            INSERT INTO utility_charge (charge_code, cycle_id, unit_id, room_id, tenancy_id, scope, utility_type, description, amount, created_by)
            VALUES (${body.chargeCode}, ${cycle.rows[0].cycle_id}, ${unit.rows[0].unit_id}, ${roomId}, ${tenancyId}, ${target.scope},
                    ${body.utilityType}, ${body.description}, ${money(body.amountCentavos)}, ${actor.userId})
            ON CONFLICT (charge_code) DO NOTHING RETURNING charge_id::text AS charge_id`));
        } catch (error) {
          const pg = pgError(error);
          if (pg?.code === '23514' && pg.message?.startsWith('FR-004 individual recipient mismatch')) {
            throw disagree('target.tenancyCode', 'The tenancy stay does not overlap the cycle period');
          }
          throw error;
        }
        if (!inserted.rows[0]) throw problems.duplicate('chargeCode', 'A utility charge with this code already exists.');
        return {
          result: { resultId: body.chargeCode, resource: 'utility_charge', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'CHARGE_CREATE', targetType: 'utility_charge', targetId: body.chargeCode, propertyId: BigInt(cycle.rows[0].property_id),
            before: null, after: { ...body },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

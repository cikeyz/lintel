// Lintel Ledger rental rate and allocation rule writes (FR-002 rates,
// BR-TEN-04; FR-004 rules, BR-UTIL-01/02/15; BR-AUTH-02/03/05; SR-10;
// wire-rules.md). Every write is a domain mutation under the Idempotency-Key
// store: admin on any property, a landlord on a current grant. The body
// propertyCode and every secondary code (space, unitCode, fixed-share
// tenancyCode) resolve under staff scope in the same statement; an unknown or
// out-of-scope code is the same 404 before any other answer. Codes that resolve
// but belong to another property than the named one are 400 INVALID_INPUT on
// that field (wire-rules.md: supplied refs must agree; the occupancy read uses
// the same answer).
//
// A duplicate rateCode or ruleCode is 409 DUPLICATE_RESOURCE naming the field
// (wire-rules.md 1.1.0: a create that would collide with an existing unique
// business key; uq_rental_rate_code and uq_allocation_rule_code are the
// arbiters through ON CONFLICT DO NOTHING).
//
// A rate change follows BR-TEN-04: POST inserts a new rate and PATCH toggles
// isActive; a pinned rate keeps its terms (guard_rate) and PatchRate carries
// only isActive. ck_allocation_rule_room_based (room_based needs room scope) is
// answered as 400 on method. A rule consumed by a posted cycle cannot change
// (guard_rule, BR-BILL-10/BR-UTIL-17); the patch answers 422 UNPROCESSABLE
// with rule FR-004 before the write (app/README.md records the choice).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { canonicalJson } from '../core/crypto.ts';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { pathCode } from './common.ts';
import { money, resolveSpace, type SpaceRef } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

type FixedShare = { tenancyCode: string; amountCentavos: number } | { tenancyCode: string; pctBasisPoints: number };
interface RuleParams { fixedShares?: FixedShare[] }
interface CreateRate { rateCode: string; propertyCode: string; space: SpaceRef; monthlyRentCentavos: number; currency: 'PHP' }
interface CreateRule {
  ruleCode: string; ruleName: string; propertyCode: string; unitCode?: string | null;
  scope: 'unit' | 'room' | 'individual'; method: 'included' | 'equal' | 'room_based' | 'occupancy_day' | 'fixed';
  utilityType?: string | null; params: RuleParams;
}
interface PatchRule { ruleName?: string; method?: CreateRule['method']; params?: RuleParams; isActive?: boolean }

async function scopedPropertyId(tx: Executor, actor: Actor, code: string): Promise<string> {
  const rows = await tx.execute<{ property_id: string }>(sql`
    SELECT p.property_id::text AS property_id FROM property p
    WHERE p.property_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0].property_id;
}

/** ck_allocation_rule_room_based as a field error before the write. */
function checkRoomBased(scope: string, method: string): void {
  if (method === 'room_based' && scope !== 'room') {
    throw problems.invalidInput('The room_based method needs room scope.', [{ path: 'method', message: 'room_based requires scope room' }]);
  }
}

/** Fixed-share tenancy codes are secondary body ids: scoped (404), then they must sit in the rule's property and unit (400). */
async function checkFixedShares(tx: Executor, actor: Actor, params: RuleParams, propertyId: string, unitId: string | null): Promise<void> {
  const shares = params.fixedShares ?? [];
  for (const [i, share] of shares.entries()) {
    const rows = await tx.execute<{ property_id: string; unit_id: string }>(sql`
      SELECT p.property_id::text AS property_id, u.unit_id::text AS unit_id FROM tenancy t ${TENANCY_SPACE}
      WHERE t.tenancy_code = ${share.tenancyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
    const row = rows.rows[0];
    if (!row) throw problems.notFound();
    if (row.property_id !== propertyId || (unitId !== null && row.unit_id !== unitId)) {
      throw problems.invalidInput('A fixed-share tenancy is outside the rule property or unit.',
        [{ path: `params.fixedShares.${i}.tenancyCode`, message: 'Tenancy is outside the rule property or unit' }]);
    }
  }
}

function unprocessable(detail: string, rule: string): HttpProblem {
  return new HttpProblem(422, 'UNPROCESSABLE', detail, { rule });
}

export function mountRateRuleRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/rental-rates', async c => {
    const body = await readBody<CreateRate>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const propertyId = await scopedPropertyId(tx, actor, body.propertyCode);
        const space = await resolveSpace(tx, actor, body.space);
        if (space.propertyId !== propertyId) {
          throw problems.invalidInput('The space is not in the named property.', [{ path: 'space', message: 'Space is outside propertyCode' }]);
        }
        const inserted = await tx.execute<{ rate_id: string }>(sql`
          INSERT INTO rental_rate (rate_code, property_id, unit_id, room_id, bed_space_id, monthly_rent)
          VALUES (${body.rateCode}, ${propertyId}, ${space.unitLeg}, ${space.roomLeg}, ${space.bedLeg}, ${money(body.monthlyRentCentavos)})
          ON CONFLICT (rate_code) DO NOTHING RETURNING rate_id::text AS rate_id`);
        if (!inserted.rows[0]) throw problems.duplicate('rateCode', 'A rental rate with this code already exists.');
        return {
          result: { resultId: body.rateCode, resource: 'rental_rate', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'RATE_CREATE', targetType: 'rental_rate', targetId: body.rateCode, propertyId: BigInt(propertyId),
            before: null, after: { ...body, isActive: true },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/rental-rates/{rateCode}', async c => {
    const code = pathCode(c, 'rateCode');
    const body = await readBody<{ isActive: boolean }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ rate_id: string; property_id: string; is_active: boolean }>(sql`
          SELECT rr.rate_id::text AS rate_id, rr.property_id::text AS property_id, rr.is_active FROM rental_rate rr
          WHERE rr.rate_code = ${code} AND ${staffPropertyPredicate(actor, sql`rr.property_id`)} FOR UPDATE`);
        const current = found.rows[0];
        if (!current) throw problems.notFound();
        // wire-rules.md: a patch with no meaningful change fails validation.
        if (current.is_active === body.isActive) throw problems.invalidInput('The patch does not change the rate.');
        await tx.execute(sql`UPDATE rental_rate SET is_active = ${body.isActive}, updated_at = now() WHERE rate_id = ${current.rate_id}`);
        return {
          result: { resultId: code, resource: 'rental_rate', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'RATE_UPDATE', targetType: 'rental_rate', targetId: code, propertyId: BigInt(current.property_id),
            before: { isActive: current.is_active }, after: { isActive: body.isActive },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/allocation-rules', async c => {
    const body = await readBody<CreateRule>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const propertyId = await scopedPropertyId(tx, actor, body.propertyCode);
        let unitId: string | null = null;
        if (body.unitCode !== undefined && body.unitCode !== null) {
          const unit = await resolveSpace(tx, actor, { kind: 'unit', unitCode: body.unitCode });
          if (unit.propertyId !== propertyId) {
            throw problems.invalidInput('The unit is not in the named property.', [{ path: 'unitCode', message: 'Unit is outside propertyCode' }]);
          }
          unitId = unit.unitId;
        }
        await checkFixedShares(tx, actor, body.params, propertyId, unitId);
        checkRoomBased(body.scope, body.method);
        // ADR0039: serialize changes to the matching set with a billing plan.
        await tx.execute(sql`SELECT lintel_lock_allocation_configuration(${propertyId}, true)`);
        const inserted = await tx.execute<{ rule_id: string }>(sql`
          INSERT INTO allocation_rule (rule_code, rule_name, property_id, unit_id, scope, method, utility_type, params)
          VALUES (${body.ruleCode}, ${body.ruleName}, ${propertyId}, ${unitId}, ${body.scope}, ${body.method}, ${body.utilityType ?? null},
                  ${JSON.stringify(body.params)}::jsonb)
          ON CONFLICT (rule_code) DO NOTHING RETURNING rule_id::text AS rule_id`);
        if (!inserted.rows[0]) throw problems.duplicate('ruleCode', 'An allocation rule with this code already exists.');
        return {
          result: { resultId: body.ruleCode, resource: 'allocation_rule', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'RULE_CREATE', targetType: 'allocation_rule', targetId: body.ruleCode, propertyId: BigInt(propertyId),
            before: null, after: { ...body, unitCode: body.unitCode ?? null, utilityType: body.utilityType ?? null, isActive: true },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/allocation-rules/{ruleCode}', async c => {
    const code = pathCode(c, 'ruleCode');
    const body = await readBody<PatchRule>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        // Resolve scope first, then take the configuration lock BEFORE any
        // rule row lock. Read current terms again after a possible wait.
        const scope = await tx.execute<{ property_id: string }>(sql`
          SELECT ar.property_id::text AS property_id FROM allocation_rule ar
          WHERE ar.rule_code = ${code} AND ${staffPropertyPredicate(actor, sql`ar.property_id`)}`);
        if (!scope.rows[0]) throw problems.notFound();
        await tx.execute(sql`SELECT lintel_lock_allocation_configuration(${scope.rows[0].property_id}, true)`);
        const found = await tx.execute<{ rule_id: string; property_id: string; unit_id: string | null; scope: string; rule_name: string; method: CreateRule['method']; params: RuleParams; is_active: boolean }>(sql`
          SELECT ar.rule_id::text AS rule_id, ar.property_id::text AS property_id, ar.unit_id::text AS unit_id, ar.scope,
                 ar.rule_name, ar.method, ar.params, ar.is_active
          FROM allocation_rule ar
          WHERE ar.rule_code = ${code} AND ${staffPropertyPredicate(actor, sql`ar.property_id`)} FOR UPDATE`);
        const current = found.rows[0];
        if (!current) throw problems.notFound();
        const before = { ruleName: current.rule_name, method: current.method, params: current.params, isActive: current.is_active };
        const next = {
          ruleName: body.ruleName ?? current.rule_name,
          method: body.method ?? current.method,
          params: body.params ?? current.params,
          isActive: body.isActive ?? current.is_active,
        };
        if (canonicalJson(next) === canonicalJson(before)) throw problems.invalidInput('The patch does not change the rule.');
        if (body.params !== undefined) await checkFixedShares(tx, actor, body.params, current.property_id, current.unit_id);
        checkRoomBased(current.scope, next.method);
        // guard_rule: a rule consumed by a posted cycle is immutable (BR-BILL-10, BR-UTIL-17).
        const consumed = await tx.execute(sql`
          SELECT 1 FROM utility_allocation a JOIN utility_charge uc ON uc.charge_id = a.charge_id
          JOIN billing_cycle bc ON bc.cycle_id = uc.cycle_id
          WHERE a.allocation_rule_id = ${current.rule_id} AND bc.status = 'posted' LIMIT 1`);
        if (consumed.rows.length) throw unprocessable('The rule was consumed by a posted billing cycle and cannot change.', 'FR-004');
        await tx.execute(sql`
          UPDATE allocation_rule SET rule_name = ${next.ruleName}, method = ${next.method}, params = ${JSON.stringify(next.params)}::jsonb,
                 is_active = ${next.isActive}, updated_at = now()
          WHERE rule_id = ${current.rule_id}`);
        return {
          result: { resultId: code, resource: 'allocation_rule', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'RULE_UPDATE', targetType: 'allocation_rule', targetId: code, propertyId: BigInt(current.property_id),
            before, after: next,
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

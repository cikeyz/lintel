// Lintel Ledger rate, rule, cycle, charge, allocation and payment reads
// (FR-002 rates; FR-003 cycles and payments; FR-004/FR-005 charges, rules and
// allocations; BR-AUTH-02/03; SR-10; wire-rules.md). Each row is scoped by the
// property it belongs to (rate, rule and cycle carry property_id; a charge
// through its cycle; a payment through bill -> tenancy -> space leg), with the
// staff predicate in the same statement as the read. Legacy parameter names
// (billingCycleId, billId, tenancyId, {id}) carry public codes. An
// out-of-scope or unknown code is the same 404 with no fields.
// GET /v1/payments also admits a tenant-role account (contract 1.14.0,
// ADR0034): only the payments on bills of its own tenant record.
//
// Billing cycle create (POST /v1/billing/cycles, FR-003, BR-BILL-08) is a
// domain mutation under the Idempotency-Key store, scoped by the body
// propertyCode (404 before any other answer). A duplicate cycle code or a
// second cycle for the same property and period start is 409
// DUPLICATE_RESOURCE naming cycleCode or periodStart (contract 1.1.0;
// uq_billing_cycle_code and uq_billing_cycle_property_period are the
// arbiters). The ck_billing_cycle_period and ck_billing_cycle_due checks are
// answered as 400 INVALID_INPUT field errors before the write.
//
// Billing run reads and the history reads live in history-routes.ts (ADR0020
// D2/D3), the statement and bill reads in statement-routes.ts (D4) and the
// billing run itself in billing-run-routes.ts (ADR0027); all mount from here.
import { sql, type SQL } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readBody, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import type { FieldError } from '../core/problem.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';
import { centavos, TENANCY_SPACE } from './tenancy-routes.ts';
import { mountHistoryRoutes } from './history-routes.ts';
import { mountStatementRoutes } from './statement-routes.ts';
import { mountBillingRunRoutes } from './billing-run-routes.ts';

type ScopedQuery = PageQuery & { propertyCode?: string };
type CycleQuery = ScopedQuery & { status?: 'open' | 'posted' };
type ChargeQuery = PageQuery & { billingCycleId?: string };
type PaymentQuery = PageQuery & { billId?: string; tenancyId?: string };

type Legs = { unit_leg: string | null; room_leg: string | null; bed_leg: string | null };
function spaceRef(r: Legs) {
  if (r.bed_leg !== null) return { kind: 'bed' as const, spaceCode: r.bed_leg };
  if (r.room_leg !== null) return { kind: 'room' as const, roomCode: r.room_leg };
  return { kind: 'unit' as const, unitCode: r.unit_leg as string };
}

const num = (v: string | null) => (v === null ? null : Number(v));

async function count(deps: Deps, from: SQL, where: SQL): Promise<number> {
  return Number((await deps.database.db.execute<{ n: number }>(sql`SELECT count(*)::int AS n ${from} WHERE ${where}`)).rows[0].n);
}

function filters(base: SQL, extra: (SQL | null)[]): SQL {
  return sql.join([base, ...extra.filter((x): x is SQL => x !== null)], sql` AND `);
}

/**
 * Payment visibility (ADR0034 D3, contract 1.14.0): staff through the bill's
 * property under current grants (BR-AUTH-03); a tenant through its own tenant
 * record (BR-STMT-04), as the statement reads. Expects the tenancy alias t and
 * the property alias p of TENANCY_SPACE in the same statement.
 */
export function paymentScope(actor: Actor): SQL {
  if (actor.role === 'tenant') return actor.tenantId === null ? sql`FALSE` : sql`t.tenant_id = ${String(actor.tenantId)}`;
  return staffPropertyPredicate(actor, sql`p.property_id`);
}

/** Resolve a billing cycle code under staff scope; unknown and out-of-scope are the same 404. */
async function scopedCycleId(deps: Deps, actor: Actor, code: string): Promise<string> {
  const rows = await deps.database.db.execute<{ cycle_id: string }>(sql`
    SELECT cycle_id::text AS cycle_id FROM billing_cycle WHERE cycle_code = ${code} AND ${staffPropertyPredicate(actor, sql`property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0].cycle_id;
}

// ---- rental rates (FR-002, BR-TEN-04) ----
type RateRow = Legs & { rate_code: string; property_code: string; rent_centavos: string; is_active: boolean; created_at: string };
const rateFrom = sql`FROM rental_rate rr JOIN property p ON p.property_id = rr.property_id
  LEFT JOIN rental_unit ru ON ru.unit_id = rr.unit_id LEFT JOIN room ro ON ro.room_id = rr.room_id LEFT JOIN bed_space bs ON bs.bed_space_id = rr.bed_space_id`;
const rateSelect = sql`SELECT rr.rate_code, p.property_code, ru.unit_code AS unit_leg, ro.room_code AS room_leg, bs.space_code AS bed_leg,
  ${centavos(sql`rr.monthly_rent`)} AS rent_centavos, rr.is_active, ${iso(sql`rr.created_at`)} AS created_at ${rateFrom}`;
const rateDto = (r: RateRow) => ({ rateCode: r.rate_code, propertyCode: r.property_code, space: spaceRef(r), monthlyRentCentavos: Number(r.rent_centavos), currency: 'PHP', isActive: r.is_active, createdAt: r.created_at });

// ---- allocation rules (FR-004) ----
type RuleRow = { rule_code: string; rule_name: string; property_code: string; unit_code: string | null; scope: string; method: string; utility_type: string | null; params: unknown; is_active: boolean; created_at: string };
const ruleFrom = sql`FROM allocation_rule ar JOIN property p ON p.property_id = ar.property_id LEFT JOIN rental_unit ru ON ru.unit_id = ar.unit_id`;
const ruleSelect = sql`SELECT ar.rule_code, ar.rule_name, p.property_code, ru.unit_code, ar.scope, ar.method, ar.utility_type, ar.params, ar.is_active,
  ${iso(sql`ar.created_at`)} AS created_at ${ruleFrom}`;
const ruleDto = (r: RuleRow) => ({ ruleCode: r.rule_code, ruleName: r.rule_name, propertyCode: r.property_code, unitCode: r.unit_code, scope: r.scope, method: r.method, utilityType: r.utility_type, params: r.params, isActive: r.is_active, createdAt: r.created_at });

export function mountBillingRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  mountHistoryRoutes(app, deps);
  mountStatementRoutes(app, deps);
  mountBillingRunRoutes(app, deps);

  mount(app, deps, 'GET', '/v1/rental-rates', async c => {
    const q = readQuery<ScopedQuery>(c);
    const where = filters(staffPropertyPredicate(c.get('actor'), sql`rr.property_id`), [q.propertyCode === undefined ? null : sql`p.property_code = ${q.propertyCode}`]);
    const rows = await db.execute<RateRow>(sql`${rateSelect} WHERE ${where} ORDER BY rr.created_at, rr.rate_id ${pageSql(q)}`);
    const total = await count(deps, rateFrom, where);
    return respond(c, { items: rows.rows.map(rateDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode }));
  });

  mount(app, deps, 'GET', '/v1/rental-rates/{rateCode}', async c => {
    const code = pathCode(c, 'rateCode');
    const rows = await db.execute<RateRow>(sql`${rateSelect} WHERE rr.rate_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`rr.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, rateDto(rows.rows[0]));
  });

  mount(app, deps, 'GET', '/v1/allocation-rules', async c => {
    const q = readQuery<ScopedQuery>(c);
    const where = filters(staffPropertyPredicate(c.get('actor'), sql`ar.property_id`), [q.propertyCode === undefined ? null : sql`p.property_code = ${q.propertyCode}`]);
    const rows = await db.execute<RuleRow>(sql`${ruleSelect} WHERE ${where} ORDER BY ar.created_at, ar.rule_id ${pageSql(q)}`);
    const total = await count(deps, ruleFrom, where);
    return respond(c, { items: rows.rows.map(ruleDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode }));
  });

  mount(app, deps, 'GET', '/v1/allocation-rules/{ruleCode}', async c => {
    const code = pathCode(c, 'ruleCode');
    const rows = await db.execute<RuleRow>(sql`${ruleSelect} WHERE ar.rule_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`ar.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, ruleDto(rows.rows[0]));
  });

  mount(app, deps, 'GET', '/v1/billing/cycles', async c => {
    const q = readQuery<CycleQuery>(c);
    const from = sql`FROM billing_cycle bc JOIN property p ON p.property_id = bc.property_id`;
    const where = filters(staffPropertyPredicate(c.get('actor'), sql`bc.property_id`), [
      q.propertyCode === undefined ? null : sql`p.property_code = ${q.propertyCode}`,
      q.status === undefined ? null : q.status === 'posted' ? sql`bc.status IN ('posted', 'reversed')` : sql`bc.status = ${q.status}`,
    ]);
    const rows = await db.execute<{ cycle_code: string; property_code: string; period_start: string; period_end: string; billing_date: string; due_date: string; status: string; created_at: string; reversed_at: string | null }>(sql`
      SELECT bc.cycle_code, p.property_code, bc.period_start::text AS period_start, bc.period_end::text AS period_end,
             bc.billing_date::text AS billing_date, bc.due_date::text AS due_date, bc.status, ${iso(sql`bc.created_at`)} AS created_at,
             ${iso(sql`bc.reversed_at`)} AS reversed_at
      ${from} WHERE ${where} ORDER BY bc.created_at, bc.cycle_id ${pageSql(q)}`);
    const total = await count(deps, from, where);
    const items = rows.rows.map(r => ({
      cycleCode: r.cycle_code,
      propertyCode: r.property_code,
      periodStart: r.period_start,
      periodEnd: r.period_end,
      billingDate: r.billing_date,
      dueDate: r.due_date,
      status: (r.status === 'reversed' ? 'posted' : r.status) as 'open' | 'posted',
      createdAt: r.created_at,
      reversedAt: r.reversed_at,
    }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode, status: q.status }));
  });

  mount(app, deps, 'GET', '/v1/utility-charges', async c => {
    const q = readQuery<ChargeQuery>(c);
    const actor = c.get('actor');
    // A named cycle resolves under scope first: unknown and out-of-scope are 404.
    const cycleId = q.billingCycleId === undefined ? null : await scopedCycleId(deps, actor, q.billingCycleId);
    const from = sql`FROM utility_charge uc JOIN billing_cycle bc ON bc.cycle_id = uc.cycle_id JOIN rental_unit ru ON ru.unit_id = uc.unit_id
      LEFT JOIN room ro ON ro.room_id = uc.room_id LEFT JOIN tenancy t ON t.tenancy_id = uc.tenancy_id`;
    const where = filters(staffPropertyPredicate(actor, sql`bc.property_id`), [cycleId === null ? null : sql`uc.cycle_id = ${cycleId}`]);
    const rows = await db.execute<{ charge_code: string; cycle_code: string; scope: 'unit' | 'room' | 'individual'; unit_code: string; room_code: string | null; tenancy_code: string | null; utility_type: string; description: string; amount_centavos: string; created_at: string }>(sql`
      SELECT uc.charge_code, bc.cycle_code, uc.scope, ru.unit_code, ro.room_code, t.tenancy_code, uc.utility_type, uc.description,
             ${centavos(sql`uc.amount`)} AS amount_centavos, ${iso(sql`uc.created_at`)} AS created_at
      ${from} WHERE ${where} ORDER BY uc.created_at, uc.charge_id ${pageSql(q)}`);
    const total = await count(deps, from, where);
    const items = rows.rows.map(r => ({
      chargeCode: r.charge_code, cycleCode: r.cycle_code,
      target: r.scope === 'unit' ? { scope: 'unit', unitCode: r.unit_code }
        : r.scope === 'room' ? { scope: 'room', unitCode: r.unit_code, roomCode: r.room_code }
          : { scope: 'individual', unitCode: r.unit_code, tenancyCode: r.tenancy_code },
      utilityType: r.utility_type, description: r.description, amountCentavos: Number(r.amount_centavos), currency: 'PHP', createdAt: r.created_at,
    }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { billingCycleId: q.billingCycleId }));
  });

  mount(app, deps, 'GET', '/v1/utility-charges/{id}/allocations', async c => {
    const code = pathCode(c, 'id');
    const q = readQuery<PageQuery>(c);
    const charge = await db.execute<{ charge_id: string }>(sql`
      SELECT uc.charge_id::text AS charge_id FROM utility_charge uc JOIN billing_cycle bc ON bc.cycle_id = uc.cycle_id
      WHERE uc.charge_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`bc.property_id`)}`);
    if (!charge.rows[0]) throw problems.notFound();
    const chargeId = charge.rows[0].charge_id;
    const rows = await db.execute<{ tenancy_code: string; rule_code: string; method: string; amount_centavos: string; occupant_count: number | null; days_present: number | null; days_total: number | null; fixed_centavos: string | null; fixed_bp: string | null }>(sql`
      SELECT t.tenancy_code, ar.rule_code, ar.method, ${centavos(sql`ua.amount`)} AS amount_centavos,
             ua.occupant_count, ua.days_present, ua.days_total,
             CASE WHEN ua.fixed_amount IS NULL THEN NULL ELSE ${centavos(sql`ua.fixed_amount`)} END AS fixed_centavos,
             CASE WHEN ua.fixed_pct IS NULL THEN NULL ELSE ${centavos(sql`ua.fixed_pct`)} END AS fixed_bp
      FROM utility_allocation ua JOIN tenancy t ON t.tenancy_id = ua.tenancy_id JOIN allocation_rule ar ON ar.rule_id = ua.allocation_rule_id
      WHERE ua.charge_id = ${chargeId}
      ORDER BY ua.created_at, ua.allocation_id ${pageSql(q)}`);
    const total = await count(deps, sql`FROM utility_allocation`, sql`charge_id = ${chargeId}`);
    const items = rows.rows.map(r => ({
      chargeCode: code, tenancyCode: r.tenancy_code, ruleCode: r.rule_code, method: r.method, amountCentavos: Number(r.amount_centavos), currency: 'PHP',
      inputs: { occupantCount: r.occupant_count, daysPresent: r.days_present, daysTotal: r.days_total, fixedAmountCentavos: num(r.fixed_centavos), fixedPctBasisPoints: num(r.fixed_bp) },
    }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'GET', '/v1/payments', async c => {
    const q = readQuery<PaymentQuery>(c);
    const actor = c.get('actor');
    // Contract 1.14.0 (ADR0034 D3): staff read through the bill's property under current grants;
    // a tenant-role account reads only payments on bills of its own tenant record. The same
    // predicate resolves the billId and tenancyId filters and filters the rows, in the same SQL.
    const visible = paymentScope(actor);
    // Named bill and tenancy refs resolve under scope first: unknown, another tenant's and out-of-scope are 404.
    let billId: string | null = null;
    if (q.billId !== undefined) {
      const bill = await db.execute<{ bill_id: string }>(sql`
        SELECT bl.bill_id::text AS bill_id FROM bill bl JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}
        WHERE bl.bill_number = ${q.billId} AND ${visible}`);
      if (!bill.rows[0]) throw problems.notFound();
      billId = bill.rows[0].bill_id;
    }
    let tenancyId: string | null = null;
    if (q.tenancyId !== undefined) {
      const tenancy = await db.execute<{ tenancy_id: string }>(sql`
        SELECT t.tenancy_id::text AS tenancy_id FROM tenancy t ${TENANCY_SPACE}
        WHERE t.tenancy_code = ${q.tenancyId} AND ${visible}`);
      if (!tenancy.rows[0]) throw problems.notFound();
      tenancyId = tenancy.rows[0].tenancy_id;
    }
    const from = sql`FROM payment py JOIN bill bl ON bl.bill_id = py.bill_id JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}`;
    const where = filters(visible, [
      billId === null ? null : sql`py.bill_id = ${billId}`,
      tenancyId === null ? null : sql`bl.tenancy_id = ${tenancyId}`,
    ]);
    const rows = await db.execute<{ bill_number: string; transaction_reference: string; amount_centavos: string; credit_centavos: string; paid_at: string; created_at: string; official_receipt_number: string | null; payment_method: string | null }>(sql`
      SELECT bl.bill_number, py.transaction_reference, ${centavos(sql`py.amount`)} AS amount_centavos, ${centavos(sql`py.credit_forwarded_amount`)} AS credit_centavos, py.official_receipt_number, py.payment_method,
             ${iso(sql`py.paid_at`)} AS paid_at, ${iso(sql`py.created_at`)} AS created_at
      ${from} WHERE ${where} ORDER BY py.created_at, py.payment_id ${pageSql(q)}`);
    const total = await count(deps, from, where);
    const items = rows.rows.map(r => ({ billNumber: r.bill_number, transactionReference: r.transaction_reference, amountCentavos: Number(r.amount_centavos), creditForwardedCentavos: Number(r.credit_centavos), currency: 'PHP', paidAt: r.paid_at, createdAt: r.created_at, officialReceiptNumber: r.official_receipt_number, paymentMethod: r.payment_method }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { billId: q.billId, tenancyId: q.tenancyId }));
  });

  mount(app, deps, 'POST', '/v1/billing/cycles', async c => {
    const body = await readBody<{ cycleCode: string; propertyCode: string; periodStart: string; periodEnd: string; billingDate: string; dueDate: string }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const property = await tx.execute<{ property_id: string }>(sql`
          SELECT p.property_id::text AS property_id FROM property p
          WHERE p.property_code = ${body.propertyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        if (!property.rows[0]) throw problems.notFound();
        const propertyId = property.rows[0].property_id;
        // ISO dates compare correctly as strings.
        const errors: FieldError[] = [];
        if (!(body.periodStart < body.periodEnd)) errors.push({ path: 'periodEnd', message: 'periodEnd must be after periodStart (end exclusive)' });
        if (body.dueDate < body.billingDate) errors.push({ path: 'dueDate', message: 'dueDate must be on or after billingDate' });
        if (errors.length) throw problems.invalidInput('The billing cycle dates are inconsistent.', errors);
        const inserted = await tx.execute<{ cycle_id: string }>(sql`
          INSERT INTO billing_cycle (property_id, cycle_code, period_start, period_end, billing_date, due_date)
          VALUES (${propertyId}, ${body.cycleCode}, ${body.periodStart}, ${body.periodEnd}, ${body.billingDate}, ${body.dueDate})
          ON CONFLICT DO NOTHING RETURNING cycle_id::text AS cycle_id`);
        if (!inserted.rows[0]) {
          const code = await tx.execute(sql`SELECT 1 FROM billing_cycle WHERE cycle_code = ${body.cycleCode}`);
          if (code.rows.length) throw problems.duplicate('cycleCode', 'A billing cycle with this code already exists.');
          throw problems.duplicate('periodStart', 'This property already has a billing cycle starting on this date.');
        }
        return {
          result: { resultId: body.cycleCode, resource: 'billing_cycle', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'CYCLE_CREATE', targetType: 'billing_cycle', targetId: body.cycleCode, propertyId: BigInt(propertyId),
            before: null, after: { ...body, status: 'open' },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

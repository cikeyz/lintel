// Lintel Ledger statement and bill reads (FR-005, FR-006, FR-008; BR-PAY-04/05,
// BR-STMT-01/03, BR-BILL-06/07; SR-17, SR-26; ADR0020 D2 and D4; ADR0021; ADR0022; contract 1.4.0
// wire-rules.md). A statement is one bill with its stored lines and derived
// money: billed, paid, deposit_apply, the ADR0021 credit applied and credit
// forwarded, and balance come from v_bill_paid (migration 015; independent
// aggregates, no fanout) and the status is derived on read
// (BR-PAY-05; overdue on the Asia/Manila date of the read since migration 022,
// ADR0035, so it agrees with PAST_DUE below at every hour). previousBalanceCentavos is the summed balance of the same
// tenancy's bills issued earlier (issue_date, then creation order) and
// totalDueCentavos = balanceCentavos + previousBalanceCentavos; neither is
// stored (D4). creditRefundOwedCentavos is the total of the bill's tenancy
// refunds still owed (v_credit_refund status owed, migration 016, ADR0022); it
// is money owed to the tenant and is outside balance and total due. Staff read bills through the tenancy's property under current
// grants; a tenant-role account reads only bills of its own tenant record
// (property_or_self). The legacy {id}, tenancyId and billingCycleId parameters
// carry public codes; an out-of-scope or unknown code is the same 404.
// Statement and bill reads share the published statements bucket (NFR-SEC-005,
// 60 per minute per user). Billing history filters on the bill issue date with
// inclusive bounds (D2). GET /v1/bills also takes the ADR0030 D12 filters
// (contract 1.10.0): pastDue=true keeps the past-due bills (PAST_DUE: balance
// above zero and due_date before the Asia/Manila date of the read, partly
// paid or not; the dashboard's overdue figure uses the same predicate) and
// propertyCode narrows after scope (an ungranted or unknown code is an empty
// page). Contract 1.13.0 (ADR0033): every statement also carries the property
// address (address_line, city) and the space of the bill's own stay by grain,
// read at request time from the same tenancy-space leg as the scope.
// Contract 1.18.0 (ADR0038): creditBalanceCentavos is the unused credit of the
// bill's tenancy at the time of the read (credit not yet applied to a bill or
// turned into a refund); like the refund owed it is outside balance and total due.
import { sql, type SQL } from 'drizzle-orm';
import type { Context, Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { RATE_LIMITS } from '../core/rate-limit.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { pageSql, pathCode, type PageQuery } from './common.ts';
import { historyFilters, historyLinks, manilaDate, type HistoryQuery } from './history-routes.ts';
import { centavos, creditBalance, scopedTenancyId, TENANCY_SPACE } from './tenancy-routes.ts';
import { tenantScope } from './tenant-routes.ts';

type StatementQuery = PageQuery & { tenancyId?: string; from?: string; to?: string };
type BillQuery = PageQuery & { tenancyId?: string; billingCycleId?: string; status?: 'paid' | 'partial' | 'unpaid' | 'overdue'; propertyCode?: string; pastDue?: 'true' };

/**
 * ADR0030 D5, D9 and D12: a bill is past due when its v_bill_paid balance is
 * above zero and its due_date is before the Asia/Manila calendar date of the
 * read, whatever its derived status (a partly paid bill counts). Needs the
 * view aliased v.
 */
export const PAST_DUE = sql`(v.balance > 0 AND v.due_date < ${manilaDate(sql`now()`)})`;

type HeaderRow = {
  bill_id: string; bill_number: string; cycle_code: string; tenancy_code: string; kind: 'regular' | 'final'; issue_date: string; due_date: string;
  billed: string; paid: string; deposit_applied: string; balance: string; credit_applied: string; credit_forwarded: string; previous: string; refund_owed: string; credit_balance: string; status: string;
  property_name: string; tenant_name: string; address_line: string; city: string;
  stay_kind: 'unit' | 'room' | 'bed'; unit_code: string; room_code: string | null; room_label: string | null; space_code: string | null; space_label: string | null;
};
type ItemRow = {
  bill_id: string; item_key: string; kind: 'rent' | 'utility' | 'damage' | 'adjustment'; description: string; amount: string;
  charge_code: string | null; alloc_tenancy: string | null; rule_code: string | null; method: string | null; alloc_amount: string | null;
  occupant_count: number | null; days_present: number | null; days_total: number | null; fixed_centavos: string | null; fixed_bp: string | null;
  inspection_code: string | null; evidence_refs: string[] | null;
};

/** Bills joined to their tenancy ancestry (t, b, r, u, p), cycle (bc) and derived money (v). */
const FROM = sql`FROM bill bl JOIN v_bill_paid v ON v.bill_id = bl.bill_id JOIN billing_cycle bc ON bc.cycle_id = bl.cycle_id
  JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE} JOIN tenant tn ON tn.tenant_id = t.tenant_id`;

const SELECT = sql`
  SELECT bl.bill_id::text AS bill_id, bl.bill_number, bc.cycle_code, t.tenancy_code, bl.kind, bl.issue_date::text AS issue_date, bl.due_date::text AS due_date,
         ${centavos(sql`v.billed`)} AS billed, ${centavos(sql`v.paid`)} AS paid, ${centavos(sql`v.deposit_applied`)} AS deposit_applied,
         ${centavos(sql`v.balance`)} AS balance, ${centavos(sql`v.credit_applied`)} AS credit_applied, ${centavos(sql`v.credit_forwarded`)} AS credit_forwarded,
         ${centavos(sql`coalesce((SELECT sum(pv.balance) FROM v_bill_paid pv WHERE pv.tenancy_id = bl.tenancy_id
           AND (pv.issue_date, pv.bill_id) < (bl.issue_date, bl.bill_id)), 0)`)} AS previous,
         ${centavos(sql`coalesce((SELECT sum(cr.amount) FROM v_credit_refund cr WHERE cr.tenancy_id = bl.tenancy_id AND cr.status = 'owed'), 0)`)} AS refund_owed,
         ${creditBalance(sql`bl.tenancy_id`)} AS credit_balance,
         v.status, p.property_name, tn.full_name AS tenant_name, p.address_line, p.city,
         CASE WHEN t.bed_space_id IS NOT NULL THEN 'bed' WHEN t.room_id IS NOT NULL THEN 'room' ELSE 'unit' END AS stay_kind,
         u.unit_code, r.room_code, r.room_label, b.space_code, b.space_label
  ${FROM}`;

/**
 * ADR0033 D4, D5: the space of the bill's own tenancy (never the tenant's
 * current stay), by the grain of its one leg (ck_tenancy_one_level); the
 * labels are the stored room and bed labels, read at request time (D6).
 */
function stay(h: HeaderRow) {
  if (h.stay_kind === 'unit') return { kind: 'unit' as const, unitCode: h.unit_code };
  const room = { unitCode: h.unit_code, roomCode: h.room_code as string, roomLabel: h.room_label as string };
  if (h.stay_kind === 'room') return { kind: 'room' as const, ...room };
  return { kind: 'bed' as const, ...room, spaceCode: h.space_code as string, spaceLabel: h.space_label as string };
}

/** Bill visibility: staff through the tenancy's property under current grants; a tenant through its own tenant record. */
function billScope(actor: Actor): SQL {
  if (actor.role === 'tenant') return actor.tenantId === null ? sql`FALSE` : sql`t.tenant_id = ${actor.tenantId}`;
  return staffPropertyPredicate(actor, sql`p.property_id`);
}

async function statements(deps: Deps, headers: HeaderRow[]) {
  if (!headers.length) return [];
  const ids = sql.join(headers.map(h => sql`${h.bill_id}::bigint`), sql`, `);
  const items = await deps.database.db.execute<ItemRow>(sql`
    SELECT bi.bill_id::text AS bill_id, bi.item_key, bi.kind, bi.description, ${centavos(sql`bi.amount`)} AS amount,
           uc.charge_code, at.tenancy_code AS alloc_tenancy, ar.rule_code, ar.method, ${centavos(sql`ua.amount`)} AS alloc_amount,
           ua.occupant_count, ua.days_present, ua.days_total,
           CASE WHEN ua.fixed_amount IS NULL THEN NULL ELSE ${centavos(sql`ua.fixed_amount`)} END AS fixed_centavos,
           CASE WHEN ua.fixed_pct IS NULL THEN NULL ELSE ${centavos(sql`ua.fixed_pct`)} END AS fixed_bp,
           ins.inspection_code, vc.evidence_refs
    FROM bill_item bi
    LEFT JOIN utility_allocation ua ON ua.allocation_id = bi.allocation_id
    LEFT JOIN utility_charge uc ON uc.charge_id = ua.charge_id
    LEFT JOIN tenancy at ON at.tenancy_id = ua.tenancy_id
    LEFT JOIN allocation_rule ar ON ar.rule_id = ua.allocation_rule_id
    LEFT JOIN verified_charge vc ON vc.verified_charge_id = bi.verified_charge_id
    LEFT JOIN inspection ins ON ins.inspection_id = vc.inspection_id
    WHERE bi.bill_id IN (${ids})
    ORDER BY bi.created_at, bi.item_id`);
  const num = (v: string | null) => (v === null ? null : Number(v));
  const item = (i: ItemRow) => {
    const base = { kind: i.kind, itemKey: i.item_key, description: i.description, amountCentavos: Number(i.amount), currency: 'PHP' };
    if (i.kind === 'utility') {
      return { ...base, allocation: {
        chargeCode: i.charge_code, tenancyCode: i.alloc_tenancy, ruleCode: i.rule_code, method: i.method, amountCentavos: Number(i.alloc_amount), currency: 'PHP',
        inputs: { occupantCount: i.occupant_count, daysPresent: i.days_present, daysTotal: i.days_total, fixedAmountCentavos: num(i.fixed_centavos), fixedPctBasisPoints: num(i.fixed_bp) },
      } };
    }
    if (i.kind === 'damage') return { ...base, inspectionCode: i.inspection_code, evidenceRefs: i.evidence_refs ?? [] };
    return base;
  };
  return headers.map(h => {
    const balance = Number(h.balance);
    const previous = Number(h.previous);
    return {
      billNumber: h.bill_number, cycleCode: h.cycle_code, tenancyCode: h.tenancy_code, kind: h.kind, issueDate: h.issue_date, dueDate: h.due_date,
      items: items.rows.filter(i => i.bill_id === h.bill_id).map(item),
      billedCentavos: Number(h.billed), paidCentavos: Number(h.paid), depositAppliedCentavos: Number(h.deposit_applied), balanceCentavos: balance,
      creditAppliedCentavos: Number(h.credit_applied), creditForwardedCentavos: Number(h.credit_forwarded),
      creditRefundOwedCentavos: Number(h.refund_owed),
      creditBalanceCentavos: Number(h.credit_balance),
      previousBalanceCentavos: previous, totalDueCentavos: balance + previous, currency: 'PHP', status: h.status,
      propertyName: h.property_name, tenantName: h.tenant_name,
      propertyAddressLine: h.address_line, propertyCity: h.city, stay: stay(h),
    };
  });
}

export function mountStatementRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  /** NFR-SEC-005 statements bucket, keyed by the authenticated user. */
  const limit = (c: Context<Env>) => {
    const decision = deps.limiter.hit('statements', c.get('actor').userId, RATE_LIMITS.statements);
    if (!decision.ok) throw problems.rateLimited(decision.retryAfterSeconds);
  };

  async function page(c: Context<Env>, q: PageQuery, where: SQL, links: Record<string, string | undefined>) {
    const rows = await db.execute<HeaderRow>(sql`${SELECT} WHERE ${where} ORDER BY bl.created_at, bl.bill_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n ${FROM} WHERE ${where}`)).rows[0].n);
    return respond(c, { items: await statements(deps, rows.rows), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, links));
  }

  /** A tenancyId filter: staff resolve it under scope; a tenant only among its own tenancies. Unknown or hidden is 404. */
  async function tenancyFilter(actor: Actor, code: string): Promise<SQL> {
    if (actor.role === 'tenant') {
      const own = await db.execute<{ tenancy_id: string }>(sql`
        SELECT tenancy_id::text AS tenancy_id FROM tenancy WHERE tenancy_code = ${code} AND tenant_id = ${actor.tenantId === null ? null : String(actor.tenantId)}`);
      if (!own.rows[0]) throw problems.notFound();
      return sql`bl.tenancy_id = ${own.rows[0].tenancy_id}`;
    }
    return sql`bl.tenancy_id = ${await scopedTenancyId(deps, actor, code)}`;
  }

  function issueRange(q: { from?: string; to?: string }): SQL[] {
    if (q.from !== undefined && q.to !== undefined && q.from > q.to) {
      throw problems.invalidInput('from must be on or before to.', [{ path: 'to', message: 'to is before from' }]);
    }
    const out: SQL[] = [];
    if (q.from !== undefined) out.push(sql`bl.issue_date >= ${q.from}::date`);
    if (q.to !== undefined) out.push(sql`bl.issue_date <= ${q.to}::date`);
    return out;
  }

  mount(app, deps, 'GET', '/v1/statements', async c => {
    limit(c);
    const q = readQuery<StatementQuery>(c);
    const actor = c.get('actor');
    const parts = [billScope(actor), ...issueRange(q)];
    if (q.tenancyId !== undefined) parts.push(await tenancyFilter(actor, q.tenancyId));
    return page(c, q, sql.join(parts, sql` AND `), { tenancyId: q.tenancyId, from: q.from, to: q.to });
  });

  for (const path of ['/v1/statements/{id}', '/v1/bills/{id}']) {
    mount(app, deps, 'GET', path, async c => {
      limit(c);
      const code = pathCode(c, 'id');
      const rows = await db.execute<HeaderRow>(sql`${SELECT} WHERE bl.bill_number = ${code} AND ${billScope(c.get('actor'))}`);
      if (!rows.rows[0]) throw problems.notFound();
      const [statement] = await statements(deps, rows.rows);
      return respond(c, statement);
    });
  }

  mount(app, deps, 'GET', '/v1/tenants/{id}/statements', async c => {
    limit(c);
    const code = pathCode(c, 'id');
    const q = readQuery<StatementQuery>(c);
    const actor = c.get('actor');
    // The tenant itself must be visible under SR-33 (or be the caller's own record) first.
    const tenant = await db.execute<{ tenant_id: string }>(sql`
      SELECT tn.tenant_id::text AS tenant_id FROM tenant tn WHERE tn.tenant_code = ${code} AND ${tenantScope(actor)}`);
    if (!tenant.rows[0]) throw problems.notFound();
    const parts = [billScope(actor), sql`t.tenant_id = ${tenant.rows[0].tenant_id}`, ...issueRange(q)];
    if (q.tenancyId !== undefined) parts.push(await tenancyFilter(actor, q.tenancyId));
    return page(c, q, sql.join(parts, sql` AND `), { tenancyId: q.tenancyId, from: q.from, to: q.to });
  });

  mount(app, deps, 'GET', '/v1/bills', async c => {
    limit(c);
    const q = readQuery<BillQuery>(c);
    const actor = c.get('actor');
    const parts = [billScope(actor)];
    if (q.tenancyId !== undefined) parts.push(await tenancyFilter(actor, q.tenancyId));
    if (q.billingCycleId !== undefined) {
      const cycle = await db.execute<{ cycle_id: string }>(sql`
        SELECT cycle_id::text AS cycle_id FROM billing_cycle WHERE cycle_code = ${q.billingCycleId} AND ${staffPropertyPredicate(actor, sql`property_id`)}`);
      if (!cycle.rows[0]) throw problems.notFound();
      parts.push(sql`bl.cycle_id = ${cycle.rows[0].cycle_id}`);
    }
    if (q.status !== undefined) parts.push(sql`v.status = ${q.status}`);
    if (q.propertyCode !== undefined) parts.push(sql`p.property_code = ${q.propertyCode}`);
    if (q.pastDue === 'true') parts.push(PAST_DUE);
    return page(c, q, sql.join(parts, sql` AND `),
      { tenancyId: q.tenancyId, billingCycleId: q.billingCycleId, status: q.status, propertyCode: q.propertyCode, pastDue: q.pastDue });
  });

  mount(app, deps, 'GET', '/v1/history/billing', async c => {
    const q = readQuery<HistoryQuery>(c);
    const parts = [billScope(c.get('actor')), ...await historyFilters(c, deps, q, sql`bl.issue_date`, sql`bl.tenancy_id`, sql`p.property_code`)];
    return page(c, q, sql.join(parts, sql` AND `), historyLinks(q));
  });
}

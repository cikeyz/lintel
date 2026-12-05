// Lintel Ledger history and billing run reads (FR-003, FR-006; BR-OCC-11;
// BR-BILL-03/05/09; ADR0020 D2 and D3; contract 1.2.0 wire-rules.md).
//
// History dates (D2): HistoryQuery from and to are inclusive calendar dates in
// Asia/Manila. Occupancy rows filter on the Asia/Manila date of recorded_at and
// payment rows on the Asia/Manila date of paid_at (billing history, on the
// bill issue date, is served with the statement reads). from after to is 400.
// tenancyId resolves under scope first (unknown or out of scope is 404) and
// propertyCode narrows after scope. Occupancy rows are scoped by the property
// in their stored snapshot, so restrict/clear rows without a tenancy are
// included; the public snapshot drops the private ids.
//
// Billing runs (D3): a run is the single posting of a billing cycle
// (run_idempotency_key, posted_at). GET /v1/billing/runs lists posted cycles
// under CycleQuery; GET /v1/billing/runs/{id} takes the cycle code of a posted
// cycle, and an open, unknown or out-of-scope cycle is 404.
import { sql, type SQL } from 'drizzle-orm';
import type { Context, Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';
import { centavos, scopedTenancyId, TENANCY_SPACE } from './tenancy-routes.ts';

export type HistoryQuery = PageQuery & { propertyCode?: string; tenancyId?: string; from?: string; to?: string };
type CycleQuery = PageQuery & { propertyCode?: string; status?: 'open' | 'posted' };

/** Manila calendar date of a timestamptz expression. */
export const manilaDate = (expr: SQL) => sql`((${expr}) AT TIME ZONE 'Asia/Manila')::date`;

/** Shared HistoryQuery handling: date order check and the tenancy ref resolved under scope. */
export async function historyFilters(c: Context<Env>, deps: Deps, q: HistoryQuery, dateExpr: SQL, tenancyCol: SQL, propertyCodeCol: SQL): Promise<SQL[]> {
  if (q.from !== undefined && q.to !== undefined && q.from > q.to) {
    throw problems.invalidInput('from must be on or before to.', [{ path: 'to', message: 'to is before from' }]);
  }
  const out: SQL[] = [];
  if (q.tenancyId !== undefined) out.push(sql`${tenancyCol} = ${await scopedTenancyId(deps, c.get('actor'), q.tenancyId)}`);
  if (q.propertyCode !== undefined) out.push(sql`${propertyCodeCol} = ${q.propertyCode}`);
  if (q.from !== undefined) out.push(sql`${dateExpr} >= ${q.from}::date`);
  if (q.to !== undefined) out.push(sql`${dateExpr} <= ${q.to}::date`);
  return out;
}

export const historyLinks = (q: HistoryQuery) => ({ propertyCode: q.propertyCode, tenancyId: q.tenancyId, from: q.from, to: q.to });

type CycleRow = { cycle_code: string; property_code: string; period_start: string; period_end: string; billing_date: string; due_date: string; status: string; created_at: string; reversed_at: string | null };
const cycleSelect = sql`
  SELECT bc.cycle_code, p.property_code, bc.period_start::text AS period_start, bc.period_end::text AS period_end,
         bc.billing_date::text AS billing_date, bc.due_date::text AS due_date, bc.status, ${iso(sql`bc.created_at`)} AS created_at,
         ${iso(sql`bc.reversed_at`)} AS reversed_at
  FROM billing_cycle bc JOIN property p ON p.property_id = bc.property_id`;
const cycleDto = (r: CycleRow) => ({
  cycleCode: r.cycle_code,
  propertyCode: r.property_code,
  periodStart: r.period_start,
  periodEnd: r.period_end,
  billingDate: r.billing_date,
  dueDate: r.due_date,
  status: r.status === 'reversed' ? 'posted' : r.status,
  createdAt: r.created_at,
  reversedAt: r.reversed_at,
});

type HistoryRow = { tenancy_code: string | null; event: string; snapshot: Record<string, string | null>; restricted_at: string | null; recorded_at: string };

export function mountHistoryRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  const total = async (from: SQL, where: SQL) => Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n ${from} WHERE ${where}`)).rows[0].n);

  mount(app, deps, 'GET', '/v1/billing/runs', async c => {
    const q = readQuery<CycleQuery>(c);
    const parts = [staffPropertyPredicate(c.get('actor'), sql`bc.property_id`), sql`bc.status IN ('posted', 'reversed')`];
    if (q.propertyCode !== undefined) parts.push(sql`p.property_code = ${q.propertyCode}`);
    if (q.status !== undefined) {
      parts.push(q.status === 'posted' ? sql`bc.status IN ('posted', 'reversed')` : sql`bc.status = ${q.status}`);
    }
    const where = sql.join(parts, sql` AND `);
    const rows = await db.execute<CycleRow>(sql`${cycleSelect} WHERE ${where} ORDER BY bc.created_at, bc.cycle_id ${pageSql(q)}`);
    const n = await total(sql`FROM billing_cycle bc JOIN property p ON p.property_id = bc.property_id`, where);
    return respond(c, { items: rows.rows.map(cycleDto), page: q.page, limit: q.limit, total: n }, 200,
      pageHeaders(c.req.path, q, n, { propertyCode: q.propertyCode, status: q.status }));
  });

  mount(app, deps, 'GET', '/v1/billing/runs/{id}', async c => {
    const code = pathCode(c, 'id');
    const rows = await db.execute<CycleRow>(sql`${cycleSelect}
      WHERE bc.cycle_code = ${code} AND bc.status IN ('posted', 'reversed') AND ${staffPropertyPredicate(c.get('actor'), sql`bc.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, cycleDto(rows.rows[0]));
  });

  mount(app, deps, 'GET', '/v1/history/occupancy', async c => {
    const q = readQuery<HistoryQuery>(c);
    const from = sql`FROM occupancy_history h LEFT JOIN tenancy t ON t.tenancy_id = h.tenancy_id
      JOIN property p ON p.property_id = (h.space_snapshot->>'propertyId')::bigint`;
    const where = sql.join([staffPropertyPredicate(c.get('actor'), sql`p.property_id`),
      ...await historyFilters(c, deps, q, manilaDate(sql`h.recorded_at`), sql`h.tenancy_id`, sql`p.property_code`)], sql` AND `);
    const rows = await db.execute<HistoryRow>(sql`
      SELECT t.tenancy_code, h.event, h.space_snapshot AS snapshot,
             ${iso(sql`(h.space_snapshot->>'restrictedAt')::timestamptz`)} AS restricted_at, ${iso(sql`h.recorded_at`)} AS recorded_at
      ${from} WHERE ${where} ORDER BY h.recorded_at, h.history_id ${pageSql(q)}`);
    const n = await total(from, where);
    const items = rows.rows.map(r => ({
      tenancyCode: r.tenancy_code, event: r.event,
      spaceSnapshot: {
        propertyCode: r.snapshot.propertyCode, unitCode: r.snapshot.unitCode, roomCode: r.snapshot.roomCode ?? null, spaceCode: r.snapshot.spaceCode ?? null,
        restrictionState: r.snapshot.restrictionState, restrictedAt: r.restricted_at, restrictionReason: r.snapshot.restrictionReason ?? null,
      },
      recordedAt: r.recorded_at,
    }));
    return respond(c, { items, page: q.page, limit: q.limit, total: n }, 200, pageHeaders(c.req.path, q, n, historyLinks(q)));
  });

  mount(app, deps, 'GET', '/v1/history/payments', async c => {
    const q = readQuery<HistoryQuery>(c);
    const from = sql`FROM payment py JOIN bill bl ON bl.bill_id = py.bill_id JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}`;
    const where = sql.join([staffPropertyPredicate(c.get('actor'), sql`p.property_id`),
      ...await historyFilters(c, deps, q, manilaDate(sql`py.paid_at`), sql`bl.tenancy_id`, sql`p.property_code`)], sql` AND `);
    const rows = await db.execute<{ bill_number: string; transaction_reference: string; amount_centavos: string; credit_centavos: string; paid_at: string; created_at: string; official_receipt_number: string | null; payment_method: string | null }>(sql`
      SELECT bl.bill_number, py.transaction_reference, ${centavos(sql`py.amount`)} AS amount_centavos, ${centavos(sql`py.credit_forwarded_amount`)} AS credit_centavos, py.official_receipt_number, py.payment_method,
             ${iso(sql`py.paid_at`)} AS paid_at, ${iso(sql`py.created_at`)} AS created_at
      ${from} WHERE ${where} ORDER BY py.created_at, py.payment_id ${pageSql(q)}`);
    const n = await total(from, where);
    const items = rows.rows.map(r => ({ billNumber: r.bill_number, transactionReference: r.transaction_reference, amountCentavos: Number(r.amount_centavos), creditForwardedCentavos: Number(r.credit_centavos), currency: 'PHP', paidAt: r.paid_at, createdAt: r.created_at, officialReceiptNumber: r.official_receipt_number, paymentMethod: r.payment_method }));
    return respond(c, { items, page: q.page, limit: q.limit, total: n }, 200, pageHeaders(c.req.path, q, n, historyLinks(q)));
  });
}

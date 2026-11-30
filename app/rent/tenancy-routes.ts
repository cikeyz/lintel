// Lintel Ledger tenancy reads (FR-002, FR-006, FR-007; BR-OCC-01/10/11/12;
// BR-TEN-01/02/05; BR-AUTH-02/03; SR-10; wire-rules.md). A tenancy belongs to
// the property of its one space leg (unit, room or bed, BR-OCC-01); the staff
// predicate runs on that property in the same statement as each read. The
// legacy {id} and tenantId parameters carry public codes. An out-of-scope or
// unknown tenancy is the same 404 with no fields.
//
// moveIn/moveOut are the bounds of the half-open stay (BR-OCC-12: move-in
// inclusive, move-out exclusive, unbounded upper = open-ended); expected
// move-out is the separate planning column (SR-02). Money is converted from
// NUMERIC(12,2) to integer centavos in SQL only. ADR0037 adds the property code,
// the tenant's name and the derived ADR0025 D5 transfer pair to every Tenancy.
// ADR0038 (contract 1.18.0) adds creditBalanceCentavos, the tenancy's unused
// credit read in the same statement (creditBalance below).
import { sql, type SQL } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';

type TenancyQuery = PageQuery & { propertyCode?: string; status?: 'active' | 'ended' | 'cancelled'; unitCode?: string; tenantId?: string };

type TenancyRow = {
  tenancy_code: string; tenant_code: string; rate_code: string; unit_leg: string | null; room_leg: string | null; bed_leg: string | null;
  move_in: string; move_out: string | null; expected_move_out: string | null; deposit_centavos: string; status: 'active' | 'ended' | 'cancelled'; created_at: string;
  property_code: string; tenant_name: string; transferred_from: string | null; transferred_to: string | null; credit_balance: string;
};

/** Space ancestry of tenancy t: b (bed leg), r (room of the room or bed leg), u (unit), p (property). */
export const TENANCY_SPACE = sql`
  LEFT JOIN bed_space b ON b.bed_space_id = t.bed_space_id
  LEFT JOIN room r ON r.room_id = coalesce(t.room_id, b.room_id)
  JOIN rental_unit u ON u.unit_id = coalesce(t.unit_id, r.unit_id)
  JOIN property p ON p.property_id = u.property_id`;

/**
 * ADR0037 D4/D5: the unit of the other stay o of a transfer (cb, cr, cu), so the
 * pair is returned only inside the stay's own property (ADR0025 D9).
 */
const COUNTERPART_PROPERTY = sql`
            LEFT JOIN bed_space cb ON cb.bed_space_id = o.bed_space_id
            LEFT JOIN room cr ON cr.room_id = coalesce(o.room_id, cb.room_id)
            JOIN rental_unit cu ON cu.unit_id = coalesce(o.unit_id, cr.unit_id)`;

export const centavos = (expr: SQL) => sql`((${expr}) * 100)::bigint::text`;

/**
 * ADR0038 D1: the unused credit of a tenancy, the sum over its payment_credit
 * rows of amount minus credit_application minus credit_refund_part
 * (lintel_credit_open, migration 016), in centavos; 0 when it has no credit.
 * Derived on read, never stored; a written refund has already left it.
 */
export const creditBalance = (tenancyId: SQL) =>
  centavos(sql`coalesce((SELECT sum(lintel_credit_open(p.payment_id)) FROM payment p JOIN bill b USING(bill_id) WHERE b.tenancy_id = ${tenancyId} AND p.credit_forwarded_amount > 0), 0)`);

const tenancySelect = sql`
  SELECT t.tenancy_code, tn.tenant_code, rr.rate_code,
         CASE WHEN t.unit_id IS NOT NULL THEN u.unit_code END AS unit_leg,
         CASE WHEN t.room_id IS NOT NULL THEN r.room_code END AS room_leg,
         CASE WHEN t.bed_space_id IS NOT NULL THEN b.space_code END AS bed_leg,
         lower(t.stay)::text AS move_in,
         CASE WHEN upper_inf(t.stay) THEN NULL ELSE upper(t.stay)::text END AS move_out,
         t.expected_move_out::text AS expected_move_out,
         ${centavos(sql`t.deposit_amount`)} AS deposit_centavos, t.status, ${iso(sql`t.created_at`)} AS created_at,
         p.property_code, tn.full_name AS tenant_name,
         (SELECT o.tenancy_code FROM occupancy_history hi
            JOIN occupancy_history ho ON ho.event = 'transfer_out' AND ho.recorded_at = hi.recorded_at
            JOIN tenancy o ON o.tenancy_id = ho.tenancy_id AND o.tenant_id = t.tenant_id AND upper(o.stay) = lower(t.stay)
            ${COUNTERPART_PROPERTY}
          WHERE hi.tenancy_id = t.tenancy_id AND hi.event = 'transfer_in' AND cu.property_id = p.property_id
          ORDER BY ho.history_id LIMIT 1) AS transferred_from,
         (SELECT o.tenancy_code FROM occupancy_history ho
            JOIN occupancy_history hi ON hi.event = 'transfer_in' AND hi.recorded_at = ho.recorded_at
            JOIN tenancy o ON o.tenancy_id = hi.tenancy_id AND o.tenant_id = t.tenant_id AND lower(o.stay) = upper(t.stay)
            ${COUNTERPART_PROPERTY}
          WHERE ho.tenancy_id = t.tenancy_id AND ho.event = 'transfer_out' AND cu.property_id = p.property_id
          ORDER BY hi.history_id LIMIT 1) AS transferred_to,
         ${creditBalance(sql`t.tenancy_id`)} AS credit_balance
  FROM tenancy t
  JOIN tenant tn ON tn.tenant_id = t.tenant_id
  JOIN rental_rate rr ON rr.rate_id = t.rate_id
  ${TENANCY_SPACE}`;

function space(r: Pick<TenancyRow, 'unit_leg' | 'room_leg' | 'bed_leg'>) {
  if (r.bed_leg !== null) return { kind: 'bed' as const, spaceCode: r.bed_leg };
  if (r.room_leg !== null) return { kind: 'room' as const, roomCode: r.room_leg };
  return { kind: 'unit' as const, unitCode: r.unit_leg as string };
}

const tenancyDto = (r: TenancyRow) => ({
  tenancyCode: r.tenancy_code, tenantCode: r.tenant_code, rateCode: r.rate_code, space: space(r),
  moveIn: r.move_in, moveOut: r.move_out, expectedMoveOut: r.expected_move_out,
  depositAmountCentavos: Number(r.deposit_centavos), currency: 'PHP', status: r.status, createdAt: r.created_at,
  // ADR0037 D3 to D5 (contract 1.17.0).
  propertyCode: r.property_code, tenantName: r.tenant_name, transferredFromTenancyCode: r.transferred_from, transferredToTenancyCode: r.transferred_to,
  // ADR0038 D1, D3 (contract 1.18.0).
  creditBalanceCentavos: Number(r.credit_balance),
});

/** Resolve a tenancy code under current staff scope; unknown and out-of-scope are the same 404. */
export async function scopedTenancyId(deps: Deps, actor: Actor, code: string): Promise<string> {
  const rows = await deps.database.db.execute<{ tenancy_id: string }>(sql`
    SELECT t.tenancy_id::text AS tenancy_id FROM tenancy t ${TENANCY_SPACE}
    WHERE t.tenancy_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0].tenancy_id;
}

type HistoryRow = { tenancy_code: string | null; event: string; snapshot: Record<string, unknown>; restricted_at: string | null; recorded_at: string };

const historyDto = (r: HistoryRow) => ({
  tenancyCode: r.tenancy_code,
  event: r.event,
  spaceSnapshot: {
    propertyCode: r.snapshot.propertyCode, unitCode: r.snapshot.unitCode, roomCode: r.snapshot.roomCode ?? null, spaceCode: r.snapshot.spaceCode ?? null,
    restrictionState: r.snapshot.restrictionState, restrictedAt: r.restricted_at, restrictionReason: r.snapshot.restrictionReason ?? null,
  },
  recordedAt: r.recorded_at,
});

export function mountTenancyRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/tenancies', async c => {
    const q = readQuery<TenancyQuery>(c);
    const filters = [staffPropertyPredicate(c.get('actor'), sql`p.property_id`)];
    if (q.propertyCode !== undefined) filters.push(sql`p.property_code = ${q.propertyCode}`);
    if (q.status !== undefined) filters.push(sql`t.status = ${q.status}`);
    if (q.unitCode !== undefined) filters.push(sql`u.unit_code = ${q.unitCode}`);
    if (q.tenantId !== undefined) filters.push(sql`tn.tenant_code = ${q.tenantId}`);
    const where = sql.join(filters, sql` AND `);
    const rows = await db.execute<TenancyRow>(sql`${tenancySelect} WHERE ${where} ORDER BY t.created_at, t.tenancy_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`
      SELECT count(*)::int AS n FROM tenancy t JOIN tenant tn ON tn.tenant_id = t.tenant_id ${TENANCY_SPACE} WHERE ${where}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(tenancyDto), page: q.page, limit: q.limit, total }, 200,
      pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode, status: q.status, unitCode: q.unitCode, tenantId: q.tenantId }));
  });

  mount(app, deps, 'GET', '/v1/tenancies/{id}', async c => {
    const code = pathCode(c, 'id');
    const rows = await db.execute<TenancyRow>(sql`${tenancySelect}
      WHERE t.tenancy_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`p.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, tenancyDto(rows.rows[0]));
  });

  mount(app, deps, 'GET', '/v1/tenancies/{id}/history', async c => {
    const code = pathCode(c, 'id');
    const q = readQuery<PageQuery>(c);
    const tenancyId = await scopedTenancyId(deps, c.get('actor'), code);
    const rows = await db.execute<HistoryRow>(sql`
      SELECT t.tenancy_code, h.event, h.space_snapshot AS snapshot,
             ${iso(sql`(h.space_snapshot->>'restrictedAt')::timestamptz`)} AS restricted_at,
             ${iso(sql`h.recorded_at`)} AS recorded_at
      FROM occupancy_history h JOIN tenancy t ON t.tenancy_id = h.tenancy_id
      WHERE h.tenancy_id = ${tenancyId}
      ORDER BY h.recorded_at, h.history_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM occupancy_history WHERE tenancy_id = ${tenancyId}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(historyDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'GET', '/v1/tenancies/{id}/deposit-settlements', async c => {
    const code = pathCode(c, 'id');
    const q = readQuery<PageQuery>(c);
    const tenancyId = await scopedTenancyId(deps, c.get('actor'), code);
    const rows = await db.execute<{ bill_number: string | null; kind: string; amount_centavos: string; status: string; created_at: string }>(sql`
      SELECT bl.bill_number, d.kind, ${centavos(sql`d.amount`)} AS amount_centavos, d.status, ${iso(sql`d.created_at`)} AS created_at
      FROM deposit_settlement d LEFT JOIN bill bl ON bl.bill_id = d.bill_id
      WHERE d.tenancy_id = ${tenancyId}
      ORDER BY d.created_at, d.settlement_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM deposit_settlement WHERE tenancy_id = ${tenancyId}`)).rows[0].n);
    const items = rows.rows.map(r => ({ tenancyCode: code, billNumber: r.bill_number, kind: r.kind, amountCentavos: Number(r.amount_centavos), currency: 'PHP', status: r.status, createdAt: r.created_at }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });
}

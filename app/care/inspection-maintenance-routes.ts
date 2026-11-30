// Lintel Upkeep inspection, verified-charge, maintenance and recurring reads
// (FR-012 inspections; FR-018/FR-021 verified charge; FR-014 schedules and
// tasks; FR-013 recurring flags; FR-008 scope; ADR0020 D7/D8; wire-rules.md
// 1.2.0 "Care filters"). Staff only (admin any property, landlord on current
// grants), with the staff predicate in the same statement as the read. An
// out-of-scope or unknown code is the same 404 with no fields; the query code
// filters narrow the page after scope, like the other care lists.
//
// Inspections are scoped through tenancy -> space leg -> property and keep
// CareQuery: propertyCode, tenancyCode, and assetCode matching inspections with
// a condition record on that asset (D7). Schedules, tasks and recurring flags
// take MaintenanceQuery (propertyCode, assetCode) and are scoped through the
// asset's unit. The verified charge of an inspection (D8 as superseded in part
// by ADR0023 D11): reportCodes holds every report linked to the charge in
// verified_charge_report position order (position 1 is the stored report_id;
// empty when none is linked); billNumber is the bill whose damage line
// references the charge, else null.
//
// Derived values, never stored: a task is overdue when it is pending and its
// due_date is before the Asia/Manila calendar date of the read,
// (now() AT TIME ZONE 'Asia/Manila')::date, not the database session's
// current_date (FR-014, AC-D5: due_date < now AND status = pending; ADR0036 D1
// and D2, contract 1.16.0), so it turns over on the same day as the bill status
// (ADR0035) at every hour; a task due today is not yet overdue. A recurring flag is an (asset, issue category) pair with 3 or
// more damage reports whose reported_at falls in the trailing six months
// ending at the read time (BR-MNT-01, BR-DMG-13, SR-15; the db/verify Q10
// query); windowStart is asOf minus six months and asOf is the database now().
import { sql, type SQL } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from '../rent/common.ts';
import { manilaDate } from '../rent/history-routes.ts';
import { centavos, TENANCY_SPACE } from '../rent/tenancy-routes.ts';

type CareQuery = PageQuery & { propertyCode?: string; tenancyCode?: string; assetCode?: string };
type MaintenanceQuery = PageQuery & { propertyCode?: string; assetCode?: string };

const and = (parts: (SQL | null)[]) => sql.join(parts.filter((x): x is SQL => x !== null), sql` AND `);

/** Recurring criterion (SR-15: fixed, not configurable). */
export const RECURRING = Object.freeze({ minReports: 3, window: '6 months' });

// ---- inspections (FR-012) ----
type InspectionRow = { inspection_code: string; tenancy_code: string; kind: 'move_in' | 'move_out'; status: 'pending' | 'performed'; requested_at: string; performed_at: string | null; performed_by: string | null; created_at: string };
const inspectionFrom = sql`FROM inspection i JOIN tenancy t ON t.tenancy_id = i.tenancy_id ${TENANCY_SPACE}`;
const inspectionSelect = sql`SELECT i.inspection_code, t.tenancy_code, i.kind, i.status, ${iso(sql`i.requested_at`)} AS requested_at,
  ${iso(sql`i.performed_at`)} AS performed_at, i.performed_by::text AS performed_by, ${iso(sql`i.created_at`)} AS created_at ${inspectionFrom}`;
const inspectionDto = (r: InspectionRow) => ({ inspectionCode: r.inspection_code, tenancyCode: r.tenancy_code, kind: r.kind, status: r.status, requestedAt: r.requested_at, performedAt: r.performed_at, performedBy: r.performed_by, createdAt: r.created_at });

// ---- verified charge (FR-018/FR-021) ----
type ChargeRow = { inspection_code: string; tenancy_code: string; report_codes: string[]; amount_centavos: string; classification_snapshot: 'tenant_caused'; verified_by: string; verified_at: string; evidence_refs: string[]; state: 'ready' | 'billed'; bill_number: string | null; created_at: string };

// ---- maintenance (FR-014) ----
const assetScopeFrom = sql`JOIN property_asset a ON a.asset_id = x.asset_id JOIN rental_unit u ON u.unit_id = a.unit_id JOIN property p ON p.property_id = u.property_id`;
type ScheduleRow = { schedule_code: string; asset_code: string; interval_days: number; next_due_date: string; is_active: boolean; created_at: string };
const scheduleFrom = sql`FROM maintenance_schedule x ${assetScopeFrom}`;
type TaskRow = { task_code: string; schedule_code: string | null; asset_code: string; due_date: string; status: 'pending' | 'done' | 'cancelled'; completed_at: string | null; cancelled_at: string | null; cancel_reason: string | null; overdue: boolean; created_at: string };
const taskFrom = sql`FROM upkeep_task x ${assetScopeFrom} LEFT JOIN maintenance_schedule s ON s.schedule_id = x.schedule_id`;

export function mountInspectionMaintenanceRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  const count = async (from: SQL, where: SQL) => Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n ${from} WHERE ${where}`)).rows[0].n);

  mount(app, deps, 'GET', '/v1/inspections', async c => {
    const q = readQuery<CareQuery>(c);
    const where = and([staffPropertyPredicate(c.get('actor'), sql`p.property_id`),
      q.propertyCode === undefined ? null : sql`p.property_code = ${q.propertyCode}`,
      q.tenancyCode === undefined ? null : sql`t.tenancy_code = ${q.tenancyCode}`,
      q.assetCode === undefined ? null : sql`EXISTS (SELECT 1 FROM condition_record cr JOIN property_asset ca ON ca.asset_id = cr.asset_id
        WHERE cr.inspection_id = i.inspection_id AND ca.asset_code = ${q.assetCode})`]);
    const rows = await db.execute<InspectionRow>(sql`${inspectionSelect} WHERE ${where} ORDER BY i.created_at, i.inspection_id ${pageSql(q)}`);
    const total = await count(inspectionFrom, where);
    return respond(c, { items: rows.rows.map(inspectionDto), page: q.page, limit: q.limit, total }, 200,
      pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode, tenancyCode: q.tenancyCode, assetCode: q.assetCode }));
  });

  mount(app, deps, 'GET', '/v1/inspections/{inspectionCode}', async c => {
    const code = pathCode(c, 'inspectionCode');
    const rows = await db.execute<InspectionRow>(sql`${inspectionSelect} WHERE i.inspection_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`p.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, inspectionDto(rows.rows[0]));
  });

  mount(app, deps, 'GET', '/v1/inspections/{inspectionCode}/verified-charge', async c => {
    const code = pathCode(c, 'inspectionCode');
    // One charge per (inspection, tenancy) (uq_verified_charge_inspection_tenancy); an inspection has one tenancy.
    const rows = await db.execute<ChargeRow>(sql`
      SELECT i.inspection_code, t.tenancy_code,
             ARRAY(SELECT d.report_code FROM verified_charge_report l JOIN damage_report d ON d.report_id = l.report_id
                   WHERE l.verified_charge_id = vc.verified_charge_id ORDER BY l.position) AS report_codes, ${centavos(sql`vc.amount`)} AS amount_centavos, vc.classification_snapshot,
             vc.verified_by::text AS verified_by, ${iso(sql`vc.verified_at`)} AS verified_at, vc.evidence_refs, vc.state,
             (SELECT bl.bill_number FROM bill_item bi JOIN bill bl ON bl.bill_id = bi.bill_id WHERE bi.verified_charge_id = vc.verified_charge_id) AS bill_number,
             ${iso(sql`vc.created_at`)} AS created_at
      FROM verified_charge vc JOIN inspection i ON i.inspection_id = vc.inspection_id JOIN tenancy t ON t.tenancy_id = vc.tenancy_id ${TENANCY_SPACE}
      WHERE i.inspection_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`p.property_id`)}`);
    const r = rows.rows[0];
    if (!r) throw problems.notFound();
    return respond(c, {
      inspectionCode: r.inspection_code, tenancyCode: r.tenancy_code, reportCodes: r.report_codes,
      amountCentavos: Number(r.amount_centavos), currency: 'PHP', classificationSnapshot: r.classification_snapshot, verifiedBy: r.verified_by,
      verifiedAt: r.verified_at, evidenceRefs: r.evidence_refs, state: r.state, billNumber: r.bill_number, createdAt: r.created_at,
    });
  });

  const maintenanceWhere = (q: MaintenanceQuery, actor: Parameters<typeof staffPropertyPredicate>[0]) => and([
    staffPropertyPredicate(actor, sql`u.property_id`),
    q.propertyCode === undefined ? null : sql`p.property_code = ${q.propertyCode}`,
    q.assetCode === undefined ? null : sql`a.asset_code = ${q.assetCode}`]);
  const maintenanceLinks = (q: MaintenanceQuery) => ({ propertyCode: q.propertyCode, assetCode: q.assetCode });

  mount(app, deps, 'GET', '/v1/maintenance-schedules', async c => {
    const q = readQuery<MaintenanceQuery>(c);
    const where = maintenanceWhere(q, c.get('actor'));
    const rows = await db.execute<ScheduleRow>(sql`
      SELECT x.schedule_code, a.asset_code, x.interval_days, x.next_due_date::text AS next_due_date, x.is_active, ${iso(sql`x.created_at`)} AS created_at
      ${scheduleFrom} WHERE ${where} ORDER BY x.created_at, x.schedule_id ${pageSql(q)}`);
    const total = await count(scheduleFrom, where);
    const items = rows.rows.map(r => ({ scheduleCode: r.schedule_code, assetCode: r.asset_code, intervalDays: r.interval_days, nextDueDate: r.next_due_date, isActive: r.is_active, createdAt: r.created_at }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, maintenanceLinks(q)));
  });

  mount(app, deps, 'GET', '/v1/maintenance-tasks', async c => {
    const q = readQuery<MaintenanceQuery>(c);
    const where = and([maintenanceWhere(q, c.get('actor')), sql`x.task_type = 'routine_maintenance'`]);
    const rows = await db.execute<TaskRow>(sql`
      SELECT x.task_code, s.schedule_code, a.asset_code, x.due_date::text AS due_date, x.status, ${iso(sql`x.completed_at`)} AS completed_at,
             ${iso(sql`x.cancelled_at`)} AS cancelled_at, x.cancel_reason,
             (x.status = 'pending' AND x.due_date < ${manilaDate(sql`now()`)}) AS overdue, ${iso(sql`x.created_at`)} AS created_at
      ${taskFrom} WHERE ${where} ORDER BY x.due_date, x.task_id ${pageSql(q)}`);
    const total = await count(taskFrom, where);
    const items = rows.rows.map(r => ({ taskCode: r.task_code, scheduleCode: r.schedule_code, assetCode: r.asset_code, dueDate: r.due_date, status: r.status, completedAt: r.completed_at, cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason, overdue: r.overdue, createdAt: r.created_at }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, maintenanceLinks(q)));
  });

  mount(app, deps, 'GET', '/v1/recurring-maintenance', async c => {
    const q = readQuery<MaintenanceQuery>(c);
    const where = maintenanceWhere(q, c.get('actor'));
    // One snapshot instant for the whole read so the window, the rows and the total agree.
    const flags = sql`
      WITH at AS (SELECT now() AS as_of)
      SELECT a.asset_id, ic.issue_category_id, a.asset_code, ic.category_code, count(*)::int AS report_count,
             ${iso(sql`at.as_of - interval '6 months'`)} AS window_start, ${iso(sql`at.as_of`)} AS as_of
      FROM damage_report x CROSS JOIN at ${assetScopeFrom} JOIN issue_category ic ON ic.issue_category_id = x.issue_category_id
      WHERE ${where} AND x.reported_at >= at.as_of - interval '6 months' AND x.reported_at <= at.as_of
      GROUP BY a.asset_id, ic.issue_category_id, a.asset_code, ic.category_code, at.as_of
      HAVING count(*) >= ${RECURRING.minReports}`;
    const rows = await db.execute<{ asset_code: string; category_code: string; report_count: number; window_start: string; as_of: string }>(sql`
      ${flags} ORDER BY a.asset_id, ic.issue_category_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM (${flags}) f`)).rows[0].n);
    const items = rows.rows.map(r => ({ assetCode: r.asset_code, categoryCode: r.category_code, reportCount: r.report_count, windowStart: r.window_start, asOf: r.as_of }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, maintenanceLinks(q)));
  });
}

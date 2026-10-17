// Property dashboard (GET /v1/dashboard/summary; FR-016 minimum dashboards;
// FR-008 scope; wire-rules.md: propertyCode is required and the caller's
// current grant scope applies to it; ADR0020 D1 current-stay predicate). Admin
// on any property, a landlord on a current grant; an ungranted or unknown code
// is the same 404 with no fields.
//
// occupancy: one row per unit of the property in creation order; capacity is
// the sum of room capacities and occupants count current stays at every grain
// (status active, stay containing the database current_date), the unit
// figures of ADR0020 D1. pendingInspections counts inspections with status
// pending of the property's tenancies (through the tenancy's space leg).
// pendingMaintenanceTasks counts maintenance tasks with status pending on the
// property's assets, overdue or not. restrictedSpaces counts rooms and bed
// spaces whose own restriction_state is restricted; a bed under a restricted
// room is not counted again (reviewable choice, app/README.md).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { TENANCY_SPACE } from '../rent/tenancy-routes.ts';

type DashboardQuery = { propertyCode: string };

export function mountDashboardRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/dashboard/summary', async c => {
    const q = readQuery<DashboardQuery>(c);
    const actor = c.get('actor');
    const found = await db.execute<{ property_id: string; property_code: string }>(sql`
      SELECT p.property_id::text AS property_id, p.property_code FROM property p
      WHERE p.property_code = ${q.propertyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
    const property = found.rows[0];
    if (!property) throw problems.notFound();
    const pid = property.property_id;
    const units = await db.execute<{ unit_code: string; capacity: number; occupants: number }>(sql`
      SELECT u.unit_code,
             coalesce((SELECT sum(rc.capacity) FROM room rc WHERE rc.unit_id = u.unit_id), 0)::int AS capacity,
             (SELECT count(*)::int FROM tenancy t
                LEFT JOIN room tr ON tr.room_id = t.room_id
                LEFT JOIN bed_space tb ON tb.bed_space_id = t.bed_space_id
                LEFT JOIN room tbr ON tbr.room_id = tb.room_id
              WHERE coalesce(t.unit_id, tr.unit_id, tbr.unit_id) = u.unit_id
                AND t.status = 'active' AND t.stay @> current_date) AS occupants
      FROM rental_unit u WHERE u.property_id = ${pid} ORDER BY u.created_at, u.unit_id`);
    const counts = await db.execute<{ inspections: number; tasks: number; restricted: number }>(sql`
      SELECT
        (SELECT count(*)::int FROM inspection i JOIN tenancy t ON t.tenancy_id = i.tenancy_id ${TENANCY_SPACE}
          WHERE p.property_id = ${pid} AND i.status = 'pending') AS inspections,
        (SELECT count(*)::int FROM maintenance_task x JOIN property_asset a ON a.asset_id = x.asset_id
          JOIN rental_unit u ON u.unit_id = a.unit_id WHERE u.property_id = ${pid} AND x.status = 'pending') AS tasks,
        (SELECT count(*)::int FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
          WHERE u.property_id = ${pid} AND r.restriction_state = 'restricted')
        + (SELECT count(*)::int FROM bed_space b JOIN room r ON r.room_id = b.room_id JOIN rental_unit u ON u.unit_id = r.unit_id
          WHERE u.property_id = ${pid} AND b.restriction_state = 'restricted') AS restricted`);
    const n = counts.rows[0];
    return respond(c, {
      propertyCode: property.property_code,
      occupancy: units.rows.map(u => ({ unitCode: u.unit_code, capacity: u.capacity, occupants: u.occupants })),
      pendingInspections: n.inspections, pendingMaintenanceTasks: n.tasks, restrictedSpaces: n.restricted,
    }, 200);
  });
}

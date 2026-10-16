// Lintel Ledger space reads (FR-001, FR-002; BR-OCC-01/02/09; BR-AUTH-02/03;
// SR-10; wire-rules.md). Admin sees every property, a landlord only current
// grants; the staff predicate runs in the same statement as each read. An
// out-of-scope or unknown code is the same 404 with no fields.
//
// Current room occupancy counts the active stays covering the database's
// current date at room or bed grain, the same predicate the room capacity
// guard in migrations 011/012 uses (status 'active' AND stay @> current_date,
// coalesce(t.room_id, b.room_id)). A unit-grain stay belongs to no room.
//
// The unit and bed-space reads (GET /v1/properties/{id}/units,
// GET /v1/units/{unitCode}, GET /v1/rooms/{roomCode},
// GET /v1/rooms/{roomCode}/bed-spaces, GET /v1/bed-spaces/{spaceCode}) are not
// mounted: their derived availability field has no documented derivation for
// a unit or for a bed under a room-grain stay (app/README.md, Gaps).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';

type RoomRow = { room_code: string; unit_code: string; room_label: string; room_kind: 'studio' | 'bedroom'; capacity: number; has_ac: boolean; restriction_state: 'clear' | 'restricted'; created_at: string };
type OccupancyRow = { unit_code: string; room_code: string; capacity: number; occupants: number; restriction_state: 'clear' | 'restricted' };
type OccupancyQuery = PageQuery & { unitCode?: string; roomCode?: string };

const roomDto = (r: RoomRow) => ({
  roomCode: r.room_code, unitCode: r.unit_code, roomLabel: r.room_label, roomKind: r.room_kind,
  capacity: r.capacity, hasAc: r.has_ac, restrictionState: r.restriction_state, createdAt: r.created_at,
});

/** Current active stays at room or bed grain in room r (migration 012 room guard predicate). */
const occupants = sql`(SELECT count(*)::int FROM tenancy t LEFT JOIN bed_space b ON b.bed_space_id = t.bed_space_id
  WHERE coalesce(t.room_id, b.room_id) = r.room_id AND t.status = 'active' AND t.stay @> current_date)`;

async function scopedUnitId(deps: Deps, actor: Actor, unitCode: string): Promise<string> {
  const rows = await deps.database.db.execute<{ unit_id: string }>(sql`
    SELECT u.unit_id::text AS unit_id FROM rental_unit u
    WHERE u.unit_code = ${unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0].unit_id;
}

export function mountSpaceRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/units/{unitCode}/rooms', async c => {
    const unitCode = pathCode(c, 'unitCode');
    const q = readQuery<PageQuery>(c);
    const unitId = await scopedUnitId(deps, c.get('actor'), unitCode);
    const rows = await db.execute<RoomRow>(sql`
      SELECT r.room_code, u.unit_code, r.room_label, r.room_kind, r.capacity::int AS capacity, r.has_ac,
             r.restriction_state, ${iso(sql`r.created_at`)} AS created_at
      FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE r.unit_id = ${unitId}
      ORDER BY r.created_at, r.room_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM room WHERE unit_id = ${unitId}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(roomDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'GET', '/v1/occupancy', async c => {
    const q = readQuery<OccupancyQuery>(c);
    const actor = c.get('actor');
    // Each supplied ref resolves under current scope first (404 before any
    // other answer); refs that both resolve must name the same unit.
    let unitId = q.unitCode === undefined ? null : await scopedUnitId(deps, actor, q.unitCode);
    let roomId: string | null = null;
    if (q.roomCode !== undefined) {
      const room = await db.execute<{ room_id: string; unit_id: string }>(sql`
        SELECT r.room_id::text AS room_id, r.unit_id::text AS unit_id FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
        WHERE r.room_code = ${q.roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
      if (!room.rows[0]) throw problems.notFound();
      if (unitId !== null && unitId !== room.rows[0].unit_id) {
        throw problems.invalidInput('roomCode and unitCode must name the same unit.', [{ path: 'roomCode', message: 'Room is not in the given unit' }]);
      }
      unitId = room.rows[0].unit_id;
      roomId = room.rows[0].room_id;
    }
    const where = roomId === null ? sql`r.unit_id = ${unitId}` : sql`r.room_id = ${roomId}`;
    const rows = await db.execute<OccupancyRow>(sql`
      SELECT u.unit_code, r.room_code, r.capacity::int AS capacity, ${occupants} AS occupants, r.restriction_state
      FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE ${where}
      ORDER BY r.created_at, r.room_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM room r WHERE ${where}`)).rows[0].n);
    const items = rows.rows.map(r => ({ unitCode: r.unit_code, roomCode: r.room_code, capacity: r.capacity, occupants: r.occupants, restrictionState: r.restriction_state }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200,
      pageHeaders(c.req.path, q, total, { unitCode: q.unitCode, roomCode: q.roomCode }));
  });
}

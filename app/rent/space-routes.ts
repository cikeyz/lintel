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
// Unit create (POST /v1/properties/{id}/units) is a domain mutation under the
// Idempotency-Key store: admin on any property, a landlord on a current grant;
// an out-of-scope or unknown property is 404 before any duplicate answer, and
// a duplicate unit code is 409 DUPLICATE_RESOURCE naming unitCode (contract
// 1.1.0); uq_rental_unit_code is the arbiter.
//
// Unit and bed-space reads (ADR0020 D1, contract 1.2.0): availability is
// derived on read from current stays, never stored. A bed space is restricted
// when the bed or its room is restricted (restriction override, BR-OCC-08),
// otherwise occupied when a current stay sits on the bed, on its room (room
// grain) or on its unit (unit grain), otherwise vacant. A unit is restricted
// when any room or bed in it is restricted (guard_tenancy then rejects a
// unit-grain stay), otherwise occupied when it has any current stay at any
// grain, otherwise vacant; a partly filled unit reads occupied and reports its
// counts through occupants and capacity (BR-OCC-09). Unit capacity is the sum
// of room capacities (BR-OCC-02).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readBody, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';
import { mountSpaceWrites } from './space-writes.ts';

type RoomRow = { room_code: string; unit_code: string; room_label: string; room_kind: 'studio' | 'bedroom'; capacity: number; has_ac: boolean; restriction_state: 'clear' | 'restricted'; created_at: string };
type OccupancyRow = { unit_code: string; room_code: string; capacity: number; occupants: number; restriction_state: 'clear' | 'restricted' };
type OccupancyQuery = PageQuery & { unitCode?: string; roomCode?: string };
type Availability = 'vacant' | 'occupied' | 'restricted';
type UnitRow = { unit_id: string; unit_code: string; property_code: string; capacity: number; occupants: number; availability: Availability; created_at: string };
type BedRow = { room_id: string; space_code: string; room_code: string; space_label: string; restriction_state: 'clear' | 'restricted'; availability: Availability; created_at: string };
type RoomFullRow = RoomRow & { room_id: string };

const roomDto = (r: RoomRow) => ({
  roomCode: r.room_code, unitCode: r.unit_code, roomLabel: r.room_label, roomKind: r.room_kind,
  capacity: r.capacity, hasAc: r.has_ac, restrictionState: r.restriction_state, createdAt: r.created_at,
});

/** Current active stays at room or bed grain in room r (migration 012 room guard predicate). */
const occupants = sql`(SELECT count(*)::int FROM tenancy t LEFT JOIN bed_space b ON b.bed_space_id = t.bed_space_id
  WHERE coalesce(t.room_id, b.room_id) = r.room_id AND t.status = 'active' AND t.stay @> current_date)`;

/** Current stay: the migration 011/012 capacity-guard predicate. */
const CURRENT = sql`t.status = 'active' AND t.stay @> current_date`;

const unitDto = (u: UnitRow) => ({
  unitCode: u.unit_code, propertyCode: u.property_code, capacity: u.capacity, occupants: u.occupants,
  availability: u.availability, createdAt: u.created_at,
});
const bedDto = (b: BedRow) => ({
  spaceCode: b.space_code, roomCode: b.room_code, spaceLabel: b.space_label, restrictionState: b.restriction_state,
  availability: b.availability, createdAt: b.created_at,
});

/** Unit row with derived capacity, occupants and availability; u and p are in scope. */
const unitSelect = sql`
  SELECT u.unit_id::text AS unit_id, u.unit_code, p.property_code,
         coalesce((SELECT sum(rc.capacity) FROM room rc WHERE rc.unit_id = u.unit_id), 0)::int AS capacity,
         occ.n AS occupants,
         CASE WHEN EXISTS (SELECT 1 FROM room rr WHERE rr.unit_id = u.unit_id AND rr.restriction_state = 'restricted')
                OR EXISTS (SELECT 1 FROM bed_space br JOIN room rb ON rb.room_id = br.room_id
                           WHERE rb.unit_id = u.unit_id AND br.restriction_state = 'restricted') THEN 'restricted'
              WHEN occ.n > 0 THEN 'occupied' ELSE 'vacant' END AS availability,
         ${iso(sql`u.created_at`)} AS created_at
  FROM rental_unit u JOIN property p ON p.property_id = u.property_id
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS n FROM tenancy t
    LEFT JOIN room tr ON tr.room_id = t.room_id
    LEFT JOIN bed_space tb ON tb.bed_space_id = t.bed_space_id
    LEFT JOIN room tbr ON tbr.room_id = tb.room_id
    WHERE coalesce(t.unit_id, tr.unit_id, tbr.unit_id) = u.unit_id AND ${CURRENT}) occ`;

/** Bed row with derived availability; b and r (its room) are in scope. */
const bedSelect = sql`
  SELECT r.room_id::text AS room_id, b.space_code, r.room_code, b.space_label, b.restriction_state,
         CASE WHEN b.restriction_state = 'restricted' OR r.restriction_state = 'restricted' THEN 'restricted'
              WHEN EXISTS (SELECT 1 FROM tenancy t WHERE ${CURRENT}
                AND (t.bed_space_id = b.bed_space_id OR t.room_id = r.room_id OR t.unit_id = r.unit_id)) THEN 'occupied'
              ELSE 'vacant' END AS availability,
         ${iso(sql`b.created_at`)} AS created_at
  FROM bed_space b JOIN room r ON r.room_id = b.room_id JOIN rental_unit u ON u.unit_id = r.unit_id`;

const roomFullSelect = sql`
  SELECT r.room_id::text AS room_id, r.room_code, u.unit_code, r.room_label, r.room_kind, r.capacity::int AS capacity, r.has_ac,
         r.restriction_state, ${iso(sql`r.created_at`)} AS created_at
  FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id`;

async function roomDetails(deps: Deps, rooms: RoomFullRow[]) {
  if (!rooms.length) return [];
  const ids = sql.join(rooms.map(r => sql`${r.room_id}::bigint`), sql`, `);
  const beds = await deps.database.db.execute<BedRow>(sql`${bedSelect} WHERE b.room_id IN (${ids}) ORDER BY b.created_at, b.bed_space_id`);
  return rooms.map(r => ({ ...roomDto(r), bedSpaces: beds.rows.filter(b => b.room_id === r.room_id).map(bedDto) }));
}

async function scopedUnitId(deps: Deps, actor: Actor, unitCode: string): Promise<string> {
  const rows = await deps.database.db.execute<{ unit_id: string }>(sql`
    SELECT u.unit_id::text AS unit_id FROM rental_unit u
    WHERE u.unit_code = ${unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0].unit_id;
}

export function mountSpaceRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  mountSpaceWrites(app, deps);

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

  mount(app, deps, 'GET', '/v1/properties/{id}/units', async c => {
    const propertyCode = pathCode(c, 'id');
    const q = readQuery<PageQuery>(c);
    const property = await db.execute<{ property_id: string }>(sql`
      SELECT p.property_id::text AS property_id FROM property p
      WHERE p.property_code = ${propertyCode} AND ${staffPropertyPredicate(c.get('actor'), sql`p.property_id`)}`);
    if (!property.rows[0]) throw problems.notFound();
    const propertyId = property.rows[0].property_id;
    const rows = await db.execute<UnitRow>(sql`${unitSelect} WHERE u.property_id = ${propertyId} ORDER BY u.created_at, u.unit_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM rental_unit WHERE property_id = ${propertyId}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(unitDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'GET', '/v1/units/{unitCode}', async c => {
    const unitCode = pathCode(c, 'unitCode');
    const rows = await db.execute<UnitRow>(sql`${unitSelect}
      WHERE u.unit_code = ${unitCode} AND ${staffPropertyPredicate(c.get('actor'), sql`u.property_id`)}`);
    const unit = rows.rows[0];
    if (!unit) throw problems.notFound();
    const rooms = await db.execute<RoomFullRow>(sql`${roomFullSelect} WHERE r.unit_id = ${unit.unit_id} ORDER BY r.created_at, r.room_id`);
    return respond(c, { ...unitDto(unit), rooms: await roomDetails(deps, rooms.rows) });
  });

  mount(app, deps, 'GET', '/v1/rooms/{roomCode}', async c => {
    const roomCode = pathCode(c, 'roomCode');
    const rows = await db.execute<RoomFullRow>(sql`${roomFullSelect}
      WHERE r.room_code = ${roomCode} AND ${staffPropertyPredicate(c.get('actor'), sql`u.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    const [room] = await roomDetails(deps, rows.rows);
    return respond(c, room);
  });

  mount(app, deps, 'GET', '/v1/rooms/{roomCode}/bed-spaces', async c => {
    const roomCode = pathCode(c, 'roomCode');
    const q = readQuery<PageQuery>(c);
    const room = await db.execute<{ room_id: string }>(sql`
      SELECT r.room_id::text AS room_id FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE r.room_code = ${roomCode} AND ${staffPropertyPredicate(c.get('actor'), sql`u.property_id`)}`);
    if (!room.rows[0]) throw problems.notFound();
    const roomId = room.rows[0].room_id;
    const rows = await db.execute<BedRow>(sql`${bedSelect} WHERE b.room_id = ${roomId} ORDER BY b.created_at, b.bed_space_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM bed_space WHERE room_id = ${roomId}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(bedDto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'GET', '/v1/bed-spaces/{spaceCode}', async c => {
    const spaceCode = pathCode(c, 'spaceCode');
    const rows = await db.execute<BedRow>(sql`${bedSelect}
      WHERE b.space_code = ${spaceCode} AND ${staffPropertyPredicate(c.get('actor'), sql`u.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, bedDto(rows.rows[0]));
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

  mount(app, deps, 'POST', '/v1/properties/{id}/units', async c => {
    const propertyCode = pathCode(c, 'id');
    const body = await readBody<{ unitCode: string }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const property = await tx.execute<{ property_id: string }>(sql`
          SELECT p.property_id::text AS property_id FROM property p
          WHERE p.property_code = ${propertyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        if (!property.rows[0]) throw problems.notFound();
        const propertyId = property.rows[0].property_id;
        const inserted = await tx.execute<{ unit_id: string }>(sql`
          INSERT INTO rental_unit (property_id, unit_code) VALUES (${propertyId}, ${body.unitCode})
          ON CONFLICT (unit_code) DO NOTHING RETURNING unit_id::text AS unit_id`);
        if (!inserted.rows[0]) throw problems.duplicate('unitCode', 'A unit with this code already exists.');
        return {
          result: { resultId: body.unitCode, resource: 'unit', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'UNIT_CREATE', targetType: 'rental_unit', targetId: body.unitCode, propertyId: BigInt(propertyId),
            before: null, after: { unitCode: body.unitCode, propertyCode },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

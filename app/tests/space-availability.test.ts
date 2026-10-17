// FR-001 unit and bed-space reads with derived availability on real PostgreSQL 16
// (ADR0020 D1; BR-OCC-02/08/09; FR-008 scope; contract 1.2.0 wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-AV-A only
let tenant: Session;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Unit = { unitCode: string; propertyCode: string; capacity: number; occupants: number; availability: string; createdAt: string };
type Bed = { spaceCode: string; roomCode: string; spaceLabel: string; restrictionState: string; availability: string; createdAt: string };

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

async function unit(property: string, code: string) {
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [property, code]);
}
async function room(unitCode: string, code: string, label: string, capacity: number, restricted = false) {
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,restriction_state,restricted_at,restriction_reason)
    SELECT unit_id,$2,$3,'bedroom',$4,$5,CASE WHEN $5='restricted' THEN now() END,CASE WHEN $5='restricted' THEN 'Synthetic unfit room' END
    FROM rental_unit WHERE unit_code=$1`, [unitCode, code, label, capacity, restricted ? 'restricted' : 'clear']);
}
async function bed(roomCode: string, code: string, label: string, restricted = false) {
  await q(`INSERT INTO bed_space(room_id,space_code,space_label,restriction_state,restricted_at,restriction_reason)
    SELECT room_id,$2,$3,$4,CASE WHEN $4='restricted' THEN now() END,CASE WHEN $4='restricted' THEN 'Synthetic broken frame' END
    FROM room WHERE room_code=$1`, [roomCode, code, label, restricted ? 'restricted' : 'clear']);
}

/** Synthetic tenancy at one space grain; the database guards still run. */
async function stay(code: string, grain: 'unit' | 'room' | 'bed', spaceCode: string, lowerSql: string, upperSql: string | null, status = 'active') {
  const col = grain === 'unit' ? 'unit_id' : grain === 'room' ? 'room_id' : 'bed_space_id';
  const lookup = grain === 'unit' ? `SELECT u.unit_id AS id, u.property_id FROM rental_unit u WHERE u.unit_code=$1`
    : grain === 'room' ? `SELECT r.room_id AS id, u.property_id FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code=$1`
      : `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`;
  const [space] = await q(lookup, [spaceCode]);
  const [t] = await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) VALUES($1,$2,'Synthetic availability tenant') RETURNING tenant_id`, [`T-${code}`, space.property_id]);
  const [r] = await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) VALUES($1,$2,$3,1000) RETURNING rate_id`, [`RATE-${code}`, space.property_id, space.id]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay,status,closed_at)
    VALUES($1,$2,$3,$4,daterange(${lowerSql},${upperSql ?? 'NULL'},'[)'),$5,CASE WHEN $5='ended' THEN now() END)`, [code, t.tenant_id, r.rate_id, space.id, status]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-AV-A', 'PROP-AV-B']) await ensureProperty(h.fixtures, code);
  // U-AV-V: only ended, future and cancelled stays, so nothing is current.
  await unit('PROP-AV-A', 'U-AV-V');
  await room('U-AV-V', 'R-AV-V-1', 'Vacant room', 2);
  await bed('R-AV-V-1', 'B-AV-V-1', 'V1');
  await bed('R-AV-V-1', 'B-AV-V-2', 'V2');
  await stay('TEN-AV-END', 'bed', 'B-AV-V-1', 'current_date - 30', 'current_date - 5', 'ended');
  await stay('TEN-AV-FUT', 'bed', 'B-AV-V-1', 'current_date + 5', null);
  await stay('TEN-AV-CAN', 'bed', 'B-AV-V-2', 'current_date - 3', null, 'cancelled');
  // U-AV-P: two rooms (3 + 2), one current bed stay: partly filled 1/5.
  await unit('PROP-AV-A', 'U-AV-P');
  await room('U-AV-P', 'R-AV-P-1', 'Master', 3);
  await room('U-AV-P', 'R-AV-P-2', 'Second', 2);
  for (const n of [1, 2, 3]) await bed('R-AV-P-1', `B-AV-P-${n}`, `P${n}`);
  await stay('TEN-AV-BED', 'bed', 'B-AV-P-1', 'current_date - 4', null);
  // U-AV-RG: a room-grain stay covers both beds of its room.
  await unit('PROP-AV-A', 'U-AV-RG');
  await room('U-AV-RG', 'R-AV-RG-1', 'Shared', 2);
  await bed('R-AV-RG-1', 'B-AV-RG-1', 'G1');
  await bed('R-AV-RG-1', 'B-AV-RG-2', 'G2');
  await stay('TEN-AV-ROOM', 'room', 'R-AV-RG-1', 'current_date - 1', null);
  // U-AV-UG: a unit-grain stay covers every bed in the unit.
  await unit('PROP-AV-A', 'U-AV-UG');
  await room('U-AV-UG', 'R-AV-UG-1', 'Whole', 2);
  await bed('R-AV-UG-1', 'B-AV-UG-1', 'U1');
  await stay('TEN-AV-UNIT', 'unit', 'U-AV-UG', 'current_date - 1', null);
  // U-AV-R: one restricted room overrides its clear bed; the other room is clear.
  await unit('PROP-AV-A', 'U-AV-R');
  await room('U-AV-R', 'R-AV-R-1', 'Closed', 1, true);
  await room('U-AV-R', 'R-AV-R-2', 'Open', 2);
  await bed('R-AV-R-1', 'B-AV-R-1', 'R1');
  await bed('R-AV-R-2', 'B-AV-R-2', 'R2');
  // U-AV-RB: a current stay on one bed and a restricted second bed: restriction wins.
  await unit('PROP-AV-A', 'U-AV-RB');
  await room('U-AV-RB', 'R-AV-RB-1', 'Mixed', 2);
  await bed('R-AV-RB-1', 'B-AV-RB-1', 'M1');
  await bed('R-AV-RB-1', 'B-AV-RB-2', 'M2', true);
  await stay('TEN-AV-RB', 'bed', 'B-AV-RB-1', 'current_date - 2', null);
  // U-AV-E: no rooms, so capacity 0.
  await unit('PROP-AV-A', 'U-AV-E');
  // Another property for scope.
  await unit('PROP-AV-B', 'U-AV-B');
  await room('U-AV-B', 'R-AV-B-1', 'Other', 1);
  await bed('R-AV-B-1', 'B-AV-B-1', 'O1');

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-AV-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-001 unit reads with derived availability', () => {
  it('TC-FR-001-APP-12 units list in creation order with summed capacity, current occupants at every grain and derived availability', async () => {
    const res = await get(h, '/v1/properties/PROP-AV-A/units', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Unit>;
    expect(schemas.UnitPage.safeParse(body).success).toBe(true);
    expect(body.items.map(u => [u.unitCode, u.capacity, u.occupants, u.availability])).toEqual([
      ['U-AV-V', 2, 0, 'vacant'],
      ['U-AV-P', 5, 1, 'occupied'],
      ['U-AV-RG', 2, 1, 'occupied'],
      ['U-AV-UG', 2, 1, 'occupied'],
      ['U-AV-R', 3, 0, 'restricted'],
      ['U-AV-RB', 2, 1, 'restricted'],
      ['U-AV-E', 0, 0, 'vacant'],
    ]);
    expect(body.items.every(u => u.propertyCode === 'PROP-AV-A')).toBe(true);
    expect(res.headers.get('X-Total-Count')).toBe('7');
    const paged = await get(h, '/v1/properties/PROP-AV-A/units?page=2&limit=3', { Cookie: landlord.cookie });
    expect((await paged.json() as Page<Unit>).items.map(u => u.unitCode)).toEqual(['U-AV-UG', 'U-AV-R', 'U-AV-RB']);
    expect(paged.headers.get('Link')).toContain('</v1/properties/PROP-AV-A/units?page=3&limit=3>; rel="next"');
    // The core fixture: three rooms 4 + 1 + 1, six current stays.
    const core = await (await get(h, '/v1/properties/PROP-001/units', { Cookie: admin.cookie })).json() as Page<Unit>;
    expect(core.items.find(u => u.unitCode === 'U-1205')).toMatchObject({ capacity: 6, occupants: 6, availability: 'occupied' });
  });

  it('TC-FR-001-APP-13 unit detail embeds rooms in creation order and each room its bed spaces with availability', async () => {
    const res = await get(h, '/v1/units/U-AV-P', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Unit & { rooms: { roomCode: string; capacity: number; bedSpaces: Bed[] }[] };
    expect(schemas.UnitDetail.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ unitCode: 'U-AV-P', propertyCode: 'PROP-AV-A', capacity: 5, occupants: 1, availability: 'occupied' });
    expect(body.rooms.map(r => [r.roomCode, r.capacity, r.bedSpaces.map(b => `${b.spaceCode}:${b.availability}`)])).toEqual([
      ['R-AV-P-1', 3, ['B-AV-P-1:occupied', 'B-AV-P-2:vacant', 'B-AV-P-3:vacant']],
      ['R-AV-P-2', 2, []],
    ]);
    const restricted = await (await get(h, '/v1/units/U-AV-R', { Cookie: landlord.cookie })).json() as { availability: string; rooms: { restrictionState: string; bedSpaces: Bed[] }[] };
    expect(restricted.availability).toBe('restricted');
    expect(restricted.rooms.map(r => [r.restrictionState, r.bedSpaces[0].restrictionState, r.bedSpaces[0].availability])).toEqual([
      ['restricted', 'clear', 'restricted'], ['clear', 'clear', 'vacant']]);
    expect(JSON.stringify(restricted)).not.toContain('Synthetic unfit room');
    const empty = await (await get(h, '/v1/units/U-AV-E', { Cookie: admin.cookie })).json() as { rooms: unknown[]; capacity: number };
    expect(empty).toMatchObject({ capacity: 0, rooms: [] });
  });

  it('TC-FR-001-APP-14 unit reads: ungranted or unknown is the same 404; tenant 403; no session 401; malformed code 400', async () => {
    for (const path of ['/v1/properties/PROP-AV-B/units', '/v1/units/U-AV-B']) {
      const hidden = await expectProblem(await get(h, path, { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      const unknown = await expectProblem(await get(h, path.replace('AV-B', 'AV-ZZ'), { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
      expect((await get(h, path, { Cookie: admin.cookie })).status).toBe(200);
      await expectProblem(await get(h, path, { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
      await expectProblem(await get(h, path), 401, 'SESSION_INVALID');
    }
    await expectProblem(await get(h, '/v1/units/bad_code', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/properties/PROP-AV-A/units?limit=0', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/properties/PROP-AV-A/units?status=vacant', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-001 room and bed-space reads with derived availability', () => {
  it('TC-FR-001-APP-15 a bed is occupied by its own, its room-grain or its unit-grain current stay; ended, future and cancelled stays leave it vacant', async () => {
    const get1 = async (code: string) => (await (await get(h, `/v1/bed-spaces/${code}`, { Cookie: landlord.cookie })).json()) as Bed;
    const one = await get1('B-AV-P-1');
    expect(schemas.BedSpace.safeParse(one).success).toBe(true);
    expect(one).toMatchObject({ spaceCode: 'B-AV-P-1', roomCode: 'R-AV-P-1', spaceLabel: 'P1', restrictionState: 'clear', availability: 'occupied' });
    expect((await get1('B-AV-RG-2')).availability).toBe('occupied');
    expect((await get1('B-AV-UG-1')).availability).toBe('occupied');
    expect((await get1('B-AV-V-1')).availability).toBe('vacant');
    expect((await get1('B-AV-V-2')).availability).toBe('vacant');
    // Restriction overrides: the bed's own flag or its room's flag.
    expect(await get1('B-AV-RB-2')).toMatchObject({ restrictionState: 'restricted', availability: 'restricted' });
    expect(await get1('B-AV-R-1')).toMatchObject({ restrictionState: 'clear', availability: 'restricted' });
    expect((await get1('B-AV-RB-1')).availability).toBe('occupied');
  });

  it('TC-FR-001-APP-16 room detail embeds its beds; the bed list pages in creation order; out-of-scope or unknown is the same 404', async () => {
    const res = await get(h, '/v1/rooms/R-AV-RG-1', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const room = await res.json() as { roomCode: string; unitCode: string; capacity: number; bedSpaces: Bed[] };
    expect(schemas.RoomDetail.safeParse(room).success).toBe(true);
    expect(room).toMatchObject({ roomCode: 'R-AV-RG-1', unitCode: 'U-AV-RG', capacity: 2, restrictionState: 'clear' });
    expect(room.bedSpaces.map(b => [b.spaceCode, b.availability])).toEqual([['B-AV-RG-1', 'occupied'], ['B-AV-RG-2', 'occupied']]);
    const list = await get(h, '/v1/rooms/R-AV-P-1/bed-spaces?limit=2', { Cookie: landlord.cookie });
    const page = await list.json() as Page<Bed>;
    expect(schemas.BedSpacePage.safeParse(page).success).toBe(true);
    expect(page.items.map(b => b.spaceCode)).toEqual(['B-AV-P-1', 'B-AV-P-2']);
    expect(page.total).toBe(3);
    expect(list.headers.get('X-Total-Count')).toBe('3');
    expect(list.headers.get('Link')).toContain('</v1/rooms/R-AV-P-1/bed-spaces?page=2&limit=2>; rel="next"');
    const core = await (await get(h, '/v1/rooms/U-1205-BR1/bed-spaces', { Cookie: admin.cookie })).json() as Page<Bed>;
    expect(core.items.length).toBeGreaterThan(0);
    for (const path of ['/v1/rooms/R-AV-B-1', '/v1/rooms/R-AV-B-1/bed-spaces', '/v1/bed-spaces/B-AV-B-1']) {
      const hidden = await expectProblem(await get(h, path, { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      const unknown = await expectProblem(await get(h, path.replace('AV-B', 'AV-ZZ'), { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
      expect((await get(h, path, { Cookie: admin.cookie })).status).toBe(200);
      await expectProblem(await get(h, path, { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    }
    await expectProblem(await get(h, '/v1/bed-spaces/b-lower', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });
});

// FR-001/FR-002 Lintel Ledger room and occupancy reads on real PostgreSQL 16
// (BR-OCC-01/02/09; FR-008 scope; BR-AUTH-02/03/04, SR-10, wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session;
let tenant: Session;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Occ = { unitCode: string; roomCode: string; capacity: number; occupants: number; restrictionState: string };

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

/** Synthetic tenancy at one space grain; the database guards still run. */
async function stay(code: string, grain: 'unit' | 'room' | 'bed', spaceCode: string, lowerSql: string, upperSql: string | null, status = 'active') {
  const col = grain === 'unit' ? 'unit_id' : grain === 'room' ? 'room_id' : 'bed_space_id';
  const lookup = grain === 'unit' ? `SELECT u.unit_id AS id, u.property_id FROM rental_unit u WHERE u.unit_code=$1`
    : grain === 'room' ? `SELECT r.room_id AS id, u.property_id FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code=$1`
      : `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`;
  const [space] = await q(lookup, [spaceCode]);
  const [t] = await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) VALUES($1,$2,'Synthetic space tenant') RETURNING tenant_id`, [`T-${code}`, space.property_id]);
  const [r] = await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) VALUES($1,$2,$3,1000) RETURNING rate_id`, [`RATE-${code}`, space.property_id, space.id]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay,status,closed_at)
    VALUES($1,$2,$3,$4,daterange(${lowerSql},${upperSql ?? 'NULL'},'[)'),$5,CASE WHEN $5='ended' THEN now() END)`, [code, t.tenant_id, r.rate_id, space.id, status]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SP-A', 'PROP-SP-B']) await ensureProperty(h.fixtures, code);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-SP-A1' FROM property WHERE property_code='PROP-SP-A'`);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-SP-A2' FROM property WHERE property_code='PROP-SP-A'`);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-SP-B1' FROM property WHERE property_code='PROP-SP-B'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,has_ac) SELECT unit_id,'R-SP-A1-1','Master','bedroom',3,true FROM rental_unit WHERE unit_code='U-SP-A1'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,restriction_state,restricted_at,restriction_reason)
    SELECT unit_id,'R-SP-A1-2','Studio','studio',1,'restricted',now(),'Synthetic unfit ceiling' FROM rental_unit WHERE unit_code='U-SP-A1'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-SP-A1-3','Second','bedroom',2 FROM rental_unit WHERE unit_code='U-SP-A1'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-SP-A2-1','Whole','studio',2 FROM rental_unit WHERE unit_code='U-SP-A2'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-SP-B1-1','Other','bedroom',1 FROM rental_unit WHERE unit_code='U-SP-B1'`);
  await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,'R-SP-A1-1-B'||n,'B'||n FROM room, generate_series(1,3) n WHERE room_code='R-SP-A1-1'`);
  // Room R-SP-A1-1: one current bed stay, one ended stay, one future stay, one cancelled stay.
  await stay('TEN-SP-CUR', 'bed', 'R-SP-A1-1-B1', 'current_date - 4', null);
  await stay('TEN-SP-END', 'bed', 'R-SP-A1-1-B2', 'current_date - 30', 'current_date - 5', 'ended');
  await stay('TEN-SP-FUT', 'bed', 'R-SP-A1-1-B2', 'current_date + 5', null);
  await stay('TEN-SP-CAN', 'bed', 'R-SP-A1-1-B3', 'current_date - 3', null, 'cancelled');
  // Room R-SP-A1-3: one current room-grain stay. Unit U-SP-A2: one current unit-grain stay.
  await stay('TEN-SP-ROOM', 'room', 'R-SP-A1-3', 'current_date - 1', null);
  await stay('TEN-SP-UNIT', 'unit', 'U-SP-A2', 'current_date - 1', null);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SP-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-001 room reads', () => {
  it('TC-FR-001-APP-05 a unit lists its rooms in creation order with stored capacity, AC and restriction state, paged with headers', async () => {
    const res = await get(h, '/v1/units/U-SP-A1/rooms?limit=2', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Record<string, unknown>>;
    expect(schemas.RoomPage.safeParse(body).success).toBe(true);
    expect(body.total).toBe(3);
    expect(body.items.map(i => i.roomCode)).toEqual(['R-SP-A1-1', 'R-SP-A1-2']);
    expect(body.items[0]).toMatchObject({ unitCode: 'U-SP-A1', roomLabel: 'Master', roomKind: 'bedroom', capacity: 3, hasAc: true, restrictionState: 'clear' });
    expect(body.items[1]).toMatchObject({ roomKind: 'studio', capacity: 1, hasAc: false, restrictionState: 'restricted' });
    expect(JSON.stringify(body)).not.toContain('Synthetic unfit ceiling');
    expect(res.headers.get('X-Total-Count')).toBe('3');
    expect(res.headers.get('Link')).toContain('</v1/units/U-SP-A1/rooms?page=2&limit=2>; rel="next"');
    const p2 = await (await get(h, '/v1/units/U-SP-A1/rooms?page=2&limit=2', { Cookie: landlord.cookie })).json() as Page<Record<string, unknown>>;
    expect(p2.items.map(i => i.roomCode)).toEqual(['R-SP-A1-3']);
    const seeded = await (await get(h, '/v1/units/U-1205/rooms', { Cookie: admin.cookie })).json() as Page<Record<string, unknown>>;
    expect(seeded.items.map(i => [i.roomCode, i.capacity])).toEqual([['U-1205-BR1', 4], ['U-1205-BR2', 1], ['U-1205-BR3', 1]]);
  });

  it('TC-FR-001-APP-06 rooms of an ungranted or unknown unit are the same 404; tenant 403, no session 401, malformed code 400', async () => {
    const hidden = await expectProblem(await get(h, '/v1/units/U-SP-B1/rooms', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/units/U-SP-ZZ/rooms', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect(JSON.stringify(hidden)).not.toContain('R-SP-B1');
    expect((await get(h, '/v1/units/U-SP-B1/rooms', { Cookie: admin.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/units/U-SP-A1/rooms', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/units/U-SP-A1/rooms'), 401, 'SESSION_INVALID');
    await expectProblem(await get(h, '/v1/units/bad_code/rooms', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/units/U-SP-A1/rooms?limit=101', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-001/FR-002 occupancy reads', () => {
  it('TC-FR-002-APP-01 occupancy counts current active stays at room or bed grain against stored room capacity', async () => {
    const res = await get(h, '/v1/occupancy?unitCode=U-SP-A1', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Occ>;
    expect(schemas.OccupancyPage.safeParse(body).success).toBe(true);
    // Ended, future and cancelled stays are not current occupants.
    expect(body.items).toEqual([
      { unitCode: 'U-SP-A1', roomCode: 'R-SP-A1-1', capacity: 3, occupants: 1, restrictionState: 'clear' },
      { unitCode: 'U-SP-A1', roomCode: 'R-SP-A1-2', capacity: 1, occupants: 0, restrictionState: 'restricted' },
      { unitCode: 'U-SP-A1', roomCode: 'R-SP-A1-3', capacity: 2, occupants: 1, restrictionState: 'clear' },
    ]);
    expect(res.headers.get('X-Total-Count')).toBe('3');
    expect(res.headers.get('Link')).toContain('</v1/occupancy?page=1&limit=20&unitCode=U-SP-A1>; rel="first"');
    // A unit-grain stay belongs to no room, matching the room capacity guard.
    const whole = await (await get(h, '/v1/occupancy?unitCode=U-SP-A2', { Cookie: landlord.cookie })).json() as Page<Occ>;
    expect(whole.items).toEqual([{ unitCode: 'U-SP-A2', roomCode: 'R-SP-A2-1', capacity: 2, occupants: 0, restrictionState: 'clear' }]);
    // The core fixture's open September stays are current: BR1 4/4, BR2 1/1, BR3 1/1 (unit 6/6).
    const core = await (await get(h, '/v1/occupancy?unitCode=U-1205', { Cookie: admin.cookie })).json() as Page<Occ>;
    expect(core.items.map(i => `${i.occupants}/${i.capacity}`)).toEqual(['4/4', '1/1', '1/1']);
  });

  it('TC-FR-002-APP-02 occupancy by roomCode returns that room; unitCode and roomCode must agree', async () => {
    const one = await (await get(h, '/v1/occupancy?roomCode=R-SP-A1-3', { Cookie: landlord.cookie })).json() as Page<Occ>;
    expect(one).toEqual({ items: [{ unitCode: 'U-SP-A1', roomCode: 'R-SP-A1-3', capacity: 2, occupants: 1, restrictionState: 'clear' }], page: 1, limit: 20, total: 1 });
    const both = await (await get(h, '/v1/occupancy?unitCode=U-SP-A1&roomCode=R-SP-A1-1', { Cookie: landlord.cookie })).json() as Page<Occ>;
    expect(both.items.map(i => i.roomCode)).toEqual(['R-SP-A1-1']);
    const mismatch = await expectProblem(await get(h, '/v1/occupancy?unitCode=U-SP-A2&roomCode=R-SP-A1-1', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    expect(mismatch.details).toEqual([{ path: 'roomCode', message: 'Room is not in the given unit' }]);
    await expectProblem(await get(h, '/v1/occupancy', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/occupancy?propertyCode=PROP-SP-A', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-002-APP-03 out-of-scope refs are 404 before the agreement check, and scope follows current grants', async () => {
    const hidden = await expectProblem(await get(h, '/v1/occupancy?roomCode=R-SP-B1-1', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/occupancy?roomCode=R-SP-ZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    // An in-scope unit with an out-of-scope room is 404, not the 400 disagreement.
    await expectProblem(await get(h, '/v1/occupancy?unitCode=U-SP-A1&roomCode=R-SP-B1-1', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/occupancy?unitCode=U-SP-B1', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/occupancy?unitCode=U-SP-A1', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');

    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-SP-B'] });
    const s = await login(h, user.email);
    expect((await get(h, '/v1/occupancy?unitCode=U-SP-B1', { Cookie: s.cookie })).status).toBe(200);
    await h.fixtures.query('DELETE FROM user_property_access WHERE user_id=$1', [user.id]);
    await expectProblem(await get(h, '/v1/occupancy?unitCode=U-SP-B1', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/units/U-SP-B1/rooms', { Cookie: s.cookie }), 404, 'NOT_FOUND');
  });
});

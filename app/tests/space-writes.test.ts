// FR-001 room and bed-space create and the unit, room and bed-space patches on
// real PostgreSQL 16 (ADR0020 D6; BR-OCC-01/02; FR-008 scope; FR-024 replay;
// contract 1.2.0 DUPLICATE_RESOURCE and CAPACITY_EXCEEDED).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-SW-A only
let tenant: Session;

let seq = 0;
const key = () => `sw-${process.pid}-${Date.now()}-${(seq += 1)}`;
function send(method: 'POST' | 'PATCH', path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const post = (path: string, s: Session, body: unknown, k?: string | null) => send('POST', path, s, body, k);
const patch = (path: string, s: Session, body: unknown, k?: string | null) => send('PATCH', path, s, body, k);
const audits = (action: string, target: string) => count(h.fixtures, 'SELECT count(*) AS n FROM audit_log WHERE action=$1 AND target_id=$2', [action, target]);
async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}
const room = (over: Record<string, unknown> = {}) => ({ roomCode: 'R-SW-A1-1', roomLabel: 'Master', roomKind: 'bedroom', capacity: 3, ...over });

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SW-A', 'PROP-SW-B']) await ensureProperty(h.fixtures, code);
  for (const [p, u] of [['PROP-SW-A', 'U-SW-A1'], ['PROP-SW-A', 'U-SW-A2'], ['PROP-SW-A', 'U-SW-A3'], ['PROP-SW-A', 'U-SW-A4'], ['PROP-SW-B', 'U-SW-B1']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [p, u]);
  }
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-SW-B1-1','Other','bedroom',1 FROM rental_unit WHERE unit_code='U-SW-B1'`);
  await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,'B-SW-B1-1','O1' FROM room WHERE room_code='R-SW-B1-1'`);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SW-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-001 room and bed-space create', () => {
  it('TC-FR-001-APP-17 a landlord creates a room in a granted unit: 201, stored fields, hasAc default false, one audit row; the same key replays', async () => {
    const k = key();
    const res = await post('/v1/units/U-SW-A1/rooms', landlord, room(), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'R-SW-A1-1', resource: 'room', code: 'CREATED' });
    const [row] = await q(`SELECT u.unit_code, r.room_label, r.room_kind, r.capacity, r.has_ac, r.restriction_state FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code='R-SW-A1-1'`);
    expect(row).toEqual({ unit_code: 'U-SW-A1', room_label: 'Master', room_kind: 'bedroom', capacity: 3, has_ac: false, restriction_state: 'clear' });
    expect(await audits('ROOM_CREATE', 'R-SW-A1-1')).toBe(1);
    const again = await post('/v1/units/U-SW-A1/rooms', landlord, room(), k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'R-SW-A1-1', resource: 'room', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, room({ roomCode: 'R-SW-A1-9' }), k), 422, 'KEY_REUSE');
    expect(await audits('ROOM_CREATE', 'R-SW-A1-1')).toBe(1);
    expect((await post('/v1/units/U-SW-A1/rooms', admin, room({ roomCode: 'R-SW-A1-2', roomLabel: 'Studio', roomKind: 'studio', capacity: 1, hasAc: true }))).status).toBe(201);
    expect((await q(`SELECT has_ac FROM room WHERE room_code='R-SW-A1-2'`))[0].has_ac).toBe(true);
  });

  it('TC-FR-001-APP-18 a duplicate room code or a duplicate label in the same unit is 409 naming the field, after scope 404; bad bodies 400; tenant 403', async () => {
    const byCode = await expectProblem(await post('/v1/units/U-SW-A2/rooms', landlord, room({ roomCode: 'R-SW-B1-1', roomLabel: 'Fresh' })), 409, 'DUPLICATE_RESOURCE');
    expect(byCode.details).toEqual([{ path: 'roomCode', message: 'Already exists' }]);
    expect(JSON.stringify(byCode)).not.toContain('U-SW-B1');
    const byLabel = await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, room({ roomCode: 'R-SW-A1-3' })), 409, 'DUPLICATE_RESOURCE');
    expect(byLabel.details).toEqual([{ path: 'roomLabel', message: 'Already exists' }]);
    // The same label in another unit is a different room.
    expect((await post('/v1/units/U-SW-A2/rooms', landlord, room({ roomCode: 'R-SW-A2-1' }))).status).toBe(201);
    const hidden = await expectProblem(await post('/v1/units/U-SW-B1/rooms', landlord, room({ roomCode: 'R-SW-B1-1' })), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/units/U-SW-ZZ/rooms', landlord, room({ roomCode: 'R-SW-NEW' })), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, room({ roomCode: 'R-SW-X', capacity: 0 })), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, room({ roomCode: 'R-SW-X', roomKind: 'loft' })), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, { ...room({ roomCode: 'R-SW-X' }), restrictionState: 'restricted' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', landlord, room({ roomCode: 'R-SW-X' }), null), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/units/U-SW-A1/rooms', tenant, room({ roomCode: 'R-SW-X' })), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM room WHERE room_code IN ('R-SW-A1-3','R-SW-NEW','R-SW-X')`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='ROOM_CREATE' AND target_id IN ('R-SW-A1-3','R-SW-NEW','R-SW-X','R-SW-B1-1')`)).toBe(0);
  });

  it('TC-FR-001-APP-19 bed-space create: 201 and audit; duplicate code or label in the room 409 naming the field; scope 404; a create race commits one bed', async () => {
    const res = await post('/v1/rooms/R-SW-A1-1/bed-spaces', landlord, { spaceCode: 'B-SW-A1-1', spaceLabel: 'B1' });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'B-SW-A1-1', resource: 'bed_space', code: 'CREATED' });
    expect(await audits('BED_SPACE_CREATE', 'B-SW-A1-1')).toBe(1);
    const byCode = await expectProblem(await post('/v1/rooms/R-SW-A1-1/bed-spaces', landlord, { spaceCode: 'B-SW-B1-1', spaceLabel: 'B2' }), 409, 'DUPLICATE_RESOURCE');
    expect(byCode.details).toEqual([{ path: 'spaceCode', message: 'Already exists' }]);
    const byLabel = await expectProblem(await post('/v1/rooms/R-SW-A1-1/bed-spaces', landlord, { spaceCode: 'B-SW-A1-2', spaceLabel: 'B1' }), 409, 'DUPLICATE_RESOURCE');
    expect(byLabel.details).toEqual([{ path: 'spaceLabel', message: 'Already exists' }]);
    expect((await post('/v1/rooms/R-SW-A2-1/bed-spaces', landlord, { spaceCode: 'B-SW-A2-1', spaceLabel: 'B1' })).status).toBe(201);
    await expectProblem(await post('/v1/rooms/R-SW-B1-1/bed-spaces', landlord, { spaceCode: 'B-SW-H', spaceLabel: 'H' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/rooms/R-SW-A1-1/bed-spaces', tenant, { spaceCode: 'B-SW-T', spaceLabel: 'T' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/rooms/R-SW-A1-1/bed-spaces', landlord, { spaceCode: 'B-SW-E', spaceLabel: '' }), 400, 'INVALID_INPUT');
    const race = await Promise.all([
      post('/v1/rooms/R-SW-A1-1/bed-spaces', landlord, { spaceCode: 'B-SW-RACE', spaceLabel: 'R1' }),
      post('/v1/rooms/R-SW-A1-1/bed-spaces', admin, { spaceCode: 'B-SW-RACE', spaceLabel: 'R2' }),
    ]);
    expect(race.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bed_space WHERE space_code IN ('B-SW-RACE','B-SW-A1-2','B-SW-H','B-SW-T','B-SW-E')`)).toBe(1);
    expect(await audits('BED_SPACE_CREATE', 'B-SW-RACE')).toBe(1);
  });
});

describe('FR-001 unit, room and bed-space patches', () => {
  it('TC-FR-001-APP-20 a unit rename updates the code with a before/after audit; a taken code is 409 unitCode; no change 400; scope 404; a rename race commits one', async () => {
    const res = await patch('/v1/units/U-SW-A3', landlord, { unitCode: 'U-SW-A3X' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'U-SW-A3X', resource: 'unit', code: 'UPDATED' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_unit WHERE unit_code='U-SW-A3'`)).toBe(0);
    const [audit] = await q(`SELECT before_row AS before, after_row AS after FROM audit_log WHERE action='UNIT_UPDATE' AND target_id='U-SW-A3X'`);
    expect(audit).toEqual({ before: { unitCode: 'U-SW-A3' }, after: { unitCode: 'U-SW-A3X' } });
    const taken = await expectProblem(await patch('/v1/units/U-SW-A3X', landlord, { unitCode: 'U-SW-B1' }), 409, 'DUPLICATE_RESOURCE');
    expect(taken.details).toEqual([{ path: 'unitCode', message: 'Already exists' }]);
    await expectProblem(await patch('/v1/units/U-SW-A3X', landlord, { unitCode: 'U-SW-A3X' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/units/U-SW-A3', landlord, { unitCode: 'U-SW-A3Y' }), 404, 'NOT_FOUND');
    await expectProblem(await patch('/v1/units/U-SW-B1', landlord, { unitCode: 'U-SW-B1X' }), 404, 'NOT_FOUND');
    await expectProblem(await patch('/v1/units/U-SW-A3X', landlord, {}), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/units/U-SW-A3X', tenant, { unitCode: 'U-SW-T' }), 403, 'FORBIDDEN_ROLE');
    const race = await Promise.all([
      patch('/v1/units/U-SW-A3X', landlord, { unitCode: 'U-SW-RACE' }),
      patch('/v1/units/U-SW-A4', admin, { unitCode: 'U-SW-RACE' }),
    ]);
    expect(race.map(r => r.status).sort()).toEqual([200, 409]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_unit WHERE unit_code='U-SW-RACE'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='UNIT_UPDATE' AND target_id='U-SW-RACE'`)).toBe(1);
  });

  it('TC-FR-001-APP-21 room and bed patches: fields change with audit; a taken label is 409; a capacity cut below current stays is 409 CAPACITY_EXCEEDED; no change 400', async () => {
    const res = await patch('/v1/rooms/R-SW-A1-1', landlord, { roomLabel: 'Big', hasAc: true, capacity: 4 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'R-SW-A1-1', resource: 'room', code: 'UPDATED' });
    const [row] = await q(`SELECT room_label, room_kind, capacity, has_ac FROM room WHERE room_code='R-SW-A1-1'`);
    expect(row).toEqual({ room_label: 'Big', room_kind: 'bedroom', capacity: 4, has_ac: true });
    const [audit] = await q(`SELECT before_row AS before, after_row AS after FROM audit_log WHERE action='ROOM_UPDATE' AND target_id='R-SW-A1-1'`);
    expect(audit.before).toMatchObject({ roomLabel: 'Master', capacity: 3, hasAc: false });
    expect(audit.after).toMatchObject({ roomLabel: 'Big', capacity: 4, hasAc: true });
    const taken = await expectProblem(await patch('/v1/rooms/R-SW-A1-1', landlord, { roomLabel: 'Studio' }), 409, 'DUPLICATE_RESOURCE');
    expect(taken.details).toEqual([{ path: 'roomLabel', message: 'Already exists' }]);
    await expectProblem(await patch('/v1/rooms/R-SW-A1-1', landlord, { roomLabel: 'Big' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/rooms/R-SW-A1-1', landlord, {}), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/rooms/R-SW-B1-1', landlord, { roomLabel: 'Mine' }), 404, 'NOT_FOUND');
    // Core fixture room BR1 holds four current stays: capacity 3 contradicts them.
    const cut = await expectProblem(await patch('/v1/rooms/U-1205-BR1', admin, { capacity: 3 }), 409, 'CAPACITY_EXCEEDED');
    expect(cut.details).toEqual([{ path: 'capacity', message: 'Below current occupants' }]);
    expect((await q(`SELECT capacity FROM room WHERE room_code='U-1205-BR1'`))[0].capacity).toBe(4);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='ROOM_UPDATE' AND target_id='U-1205-BR1'`)).toBe(0);
    // Beds.
    const bed = await patch('/v1/bed-spaces/B-SW-A1-1', landlord, { spaceLabel: 'Window' });
    expect(bed.status).toBe(200);
    expect(await bed.json()).toEqual({ resultId: 'B-SW-A1-1', resource: 'bed_space', code: 'UPDATED' });
    expect((await q(`SELECT space_label FROM bed_space WHERE space_code='B-SW-A1-1'`))[0].space_label).toBe('Window');
    const bedTaken = await expectProblem(await patch('/v1/bed-spaces/B-SW-A1-1', landlord, { spaceLabel: 'R1' }), 409, 'DUPLICATE_RESOURCE');
    expect(bedTaken.details).toEqual([{ path: 'spaceLabel', message: 'Already exists' }]);
    await expectProblem(await patch('/v1/bed-spaces/B-SW-A1-1', landlord, { spaceLabel: 'Window' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/bed-spaces/B-SW-B1-1', landlord, { spaceLabel: 'Mine' }), 404, 'NOT_FOUND');
    await expectProblem(await patch('/v1/bed-spaces/B-SW-A1-1', tenant, { spaceLabel: 'T' }), 403, 'FORBIDDEN_ROLE');
    expect(await audits('BED_SPACE_UPDATE', 'B-SW-A1-1')).toBe(1);
  });
});

// ADR0037 (contract 1.17.0) Tenancy fields on real PostgreSQL 16: propertyCode,
// tenantName and the derived ADR0025 D5 transfer pair on GET /v1/tenancies and
// GET /v1/tenancies/{id} (wire-rules.md "Rulings applied in 1.17.0"; FR-002;
// BR-OCC-10/11; SR-33; ADR0025 D9 same-property scope of the other stay).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-SF-A and PROP-SF-C only

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Row = Record<string, unknown>;

const q = async (text: string, params: unknown[] = []) => (await h.fixtures.query(text, params)).rows;

/** A whole-unit room, so a unit-grain stay has a derived capacity (migration 003). */
async function studio(unit: string): Promise<void> {
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1||'-S','Whole','studio',1 FROM rental_unit WHERE unit_code=$1`, [unit]);
}

/** A space with an active rate; grain by leg. */
async function space(kind: 'unit' | 'room' | 'bed', parent: string, code: string): Promise<void> {
  if (kind === 'unit') await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [parent, code]);
  if (kind === 'room') await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,$2,'bedroom',3 FROM rental_unit WHERE unit_code=$1`, [parent, code]);
  if (kind === 'bed') await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,$2 FROM room WHERE room_code=$1`, [parent, code]);
  const leg = kind === 'unit' ? `SELECT u.unit_id AS id, u.property_id FROM rental_unit u WHERE u.unit_code=$1`
    : kind === 'room' ? `SELECT r.room_id AS id, u.property_id FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code=$1`
      : `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`;
  const [s] = await q(leg, [code]);
  const col = kind === 'unit' ? 'unit_id' : kind === 'room' ? 'room_id' : 'bed_space_id';
  await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) VALUES($1,$2,$3,4000)`, [`RATE-${code}`, s.property_id, s.id]);
}

async function tenant(property: string, code: string, name: string): Promise<void> {
  await q(`INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,$2,$3 FROM property WHERE property_code=$1`, [property, code, name]);
}

/** Fixture stay written directly (the assign route is covered by tenancy-writes.test.ts). */
async function stay(code: string, tenantCode: string, kind: 'unit' | 'room' | 'bed', spaceCode: string, lower: string, status = 'active'): Promise<void> {
  const col = kind === 'unit' ? 'unit_id' : kind === 'room' ? 'room_id' : 'bed_space_id';
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay,deposit_amount,status)
    SELECT $1,n.tenant_id,r.rate_id,r.${col},daterange($4::date,NULL,'[)'),0,$5 FROM tenant n, rental_rate r WHERE n.tenant_code=$2 AND r.rate_code=$3`,
  [code, tenantCode, `RATE-${spaceCode}`, lower, status]);
}

/** End a stay through the database close flow (move_out history, move-out inspection, final bill header on the cycle). */
async function close(code: string, cycle: string, upper: string): Promise<void> {
  const client = await h.fixtures.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code=$1),true)`, [cycle]);
    await client.query(`UPDATE tenancy SET status='ended',stay=daterange(lower(stay),$2::date,'[)'),closed_at=now() WHERE tenancy_code=$1`, [code, upper]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

let seq = 0;
const key = () => `sf-${process.pid}-${Date.now()}-${(seq += 1)}`;
function transfer(code: string, s: Session, body: Record<string, unknown>): Promise<Response> {
  return Promise.resolve(h.app.request(`/v1/tenancies/${code}/transfer`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), 'Idempotency-Key': key() },
    body: JSON.stringify({ expectedMoveOut: null, depositAmountCentavos: 0, currency: 'PHP', ...body }),
  }));
}
const events = async (code: string) => (await q(`SELECT o.event FROM occupancy_history o JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code=$1 ORDER BY o.history_id`, [code])).map(r => r.event);
async function read(code: string, s: Session): Promise<Row> {
  const res = await get(h, `/v1/tenancies/${code}`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = await res.json() as Row;
  expect(schemas.Tenancy.safeParse(body).success).toBe(true);
  return body;
}
async function list(query: string, s: Session): Promise<Page<Row>> {
  const res = await get(h, `/v1/tenancies?${query}`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = await res.json() as Page<Row>;
  expect(schemas.TenancyPage.safeParse(body).success).toBe(true);
  return body;
}
const pair = (r: Row) => [r.tenancyCode, r.transferredFromTenancyCode, r.transferredToTenancyCode];

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SF-A', 'PROP-SF-B', 'PROP-SF-C']) await ensureProperty(h.fixtures, code);
  await space('unit', 'PROP-SF-A', 'U-SF-A1');
  await space('unit', 'PROP-SF-A', 'U-SF-A2');
  await studio('U-SF-A2');
  await space('room', 'U-SF-A1', 'U-SF-A1-R1');
  await space('room', 'U-SF-A1', 'U-SF-A1-R2');
  await space('room', 'U-SF-A1', 'U-SF-A1-R3');
  for (const b of ['B1', 'B2', 'B3']) await space('bed', 'U-SF-A1-R1', `U-SF-A1-R1-${b}`);
  for (const b of ['B1', 'B2']) await space('bed', 'U-SF-A1-R3', `U-SF-A1-R3-${b}`);
  await space('unit', 'PROP-SF-B', 'U-SF-B1');
  await space('room', 'U-SF-B1', 'U-SF-B1-R1');
  for (const b of ['B1', 'B2']) await space('bed', 'U-SF-B1-R1', `U-SF-B1-R1-${b}`);
  await space('unit', 'PROP-SF-C', 'U-SF-C1');
  await space('room', 'U-SF-C1', 'U-SF-C1-R1');
  for (const b of ['B1', 'B2', 'B3']) await space('bed', 'U-SF-C1-R1', `U-SF-C1-R1-${b}`);
  await space('unit', 'PROP-SF-C', 'U-SF-C2');
  await studio('U-SF-C2');
  for (const [p, c] of [['PROP-SF-A', 'CYC-SF-A'], ['PROP-SF-B', 'CYC-SF-B'], ['PROP-SF-C', 'CYC-SF-C']]) {
    await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
      SELECT property_id,$2,'2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property WHERE property_code=$1`, [p, c]);
  }
  await tenant('PROP-SF-A', 'T-SF-1', 'Synthetic Stay Bed');
  await tenant('PROP-SF-A', 'T-SF-2', 'Synthetic Stay Room');
  await tenant('PROP-SF-A', 'T-SF-3', 'Synthetic Stay Unit');
  await tenant('PROP-SF-B', 'T-SF-B', 'Synthetic Stay Other');
  await tenant('PROP-SF-B', 'T-SF-X', 'Synthetic Stay Cross');
  await tenant('PROP-SF-A', 'T-SF-4', 'Synthetic Stay Reassigned');
  for (const t of ['T-SF-C1', 'T-SF-C2', 'T-SF-C3', 'T-SF-C4']) await tenant('PROP-SF-C', t, `Synthetic Filter ${t.slice(-2)}`);

  await stay('TEN-SF-1', 'T-SF-1', 'bed', 'U-SF-A1-R1-B1', '2026-09-01');
  await stay('TEN-SF-2', 'T-SF-2', 'room', 'U-SF-A1-R2', '2026-09-01');
  await stay('TEN-SF-3', 'T-SF-3', 'unit', 'U-SF-A2', '2026-09-01');
  await stay('TEN-SF-B', 'T-SF-B', 'bed', 'U-SF-B1-R1-B1', '2026-09-01');
  await stay('TEN-SF-X', 'T-SF-X', 'bed', 'U-SF-A1-R1-B2', '2026-09-01');
  await stay('TEN-SF-4', 'T-SF-4', 'bed', 'U-SF-A1-R3-B1', '2026-09-01');
  // PROP-SF-C: one stay per stored status, plus an active stay whose move-in is after today.
  await stay('TEN-SF-C1', 'T-SF-C1', 'bed', 'U-SF-C1-R1-B1', '2026-09-01');
  await stay('TEN-SF-C2', 'T-SF-C2', 'bed', 'U-SF-C1-R1-B2', '2026-09-01');
  await close('TEN-SF-C2', 'CYC-SF-C', '2026-10-05');
  await stay('TEN-SF-C3', 'T-SF-C3', 'bed', 'U-SF-C1-R1-B3', '2026-09-01', 'cancelled');
  const [future] = await q(`SELECT (current_date + 30)::text AS d`);
  await stay('TEN-SF-C4', 'T-SF-C4', 'unit', 'U-SF-C2', future.d);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SF-A', 'PROP-SF-C'] })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-002 Tenancy property, tenant name and transfer pair (ADR0037, contract 1.17.0)', () => {
  it('TC-FR-002-APP-28 every Tenancy on the detail and list reads carries the stay\'s propertyCode and the tenant\'s full name at each grain; an untransferred stay has both transfer codes null', async () => {
    expect(await read('TEN-SF-1', landlord)).toMatchObject({
      tenancyCode: 'TEN-SF-1', tenantCode: 'T-SF-1', space: { kind: 'bed', spaceCode: 'U-SF-A1-R1-B1' },
      propertyCode: 'PROP-SF-A', tenantName: 'Synthetic Stay Bed', transferredFromTenancyCode: null, transferredToTenancyCode: null,
    });
    expect(await read('TEN-SF-2', landlord)).toMatchObject({ space: { kind: 'room', roomCode: 'U-SF-A1-R2' }, propertyCode: 'PROP-SF-A', tenantName: 'Synthetic Stay Room' });
    expect(await read('TEN-SF-3', landlord)).toMatchObject({ space: { kind: 'unit', unitCode: 'U-SF-A2' }, propertyCode: 'PROP-SF-A', tenantName: 'Synthetic Stay Unit' });
    // The property is the stay's own space leg, not the tenant's registration property (T-SF-X is registered at PROP-SF-B).
    expect(await read('TEN-SF-X', landlord)).toMatchObject({ tenantCode: 'T-SF-X', propertyCode: 'PROP-SF-A', tenantName: 'Synthetic Stay Cross' });
    const a = await list('propertyCode=PROP-SF-A&limit=100', landlord);
    expect(a.items.map(i => [i.tenancyCode, i.propertyCode, i.tenantName, i.transferredFromTenancyCode, i.transferredToTenancyCode])).toEqual([
      ['TEN-SF-1', 'PROP-SF-A', 'Synthetic Stay Bed', null, null],
      ['TEN-SF-2', 'PROP-SF-A', 'Synthetic Stay Room', null, null],
      ['TEN-SF-3', 'PROP-SF-A', 'Synthetic Stay Unit', null, null],
      ['TEN-SF-X', 'PROP-SF-A', 'Synthetic Stay Cross', null, null],
      ['TEN-SF-4', 'PROP-SF-A', 'Synthetic Stay Reassigned', null, null],
    ]);
    // No contact field rides along (ADR0037 D3).
    expect(JSON.stringify(a)).not.toMatch(/contactPhone|contactEmail|tenantId|propertyId/);
    // Admin, each property: every item names its own property; the core seed stay keeps its seeded name.
    expect((await list('propertyCode=PROP-SF-B', admin)).items.map(i => [i.tenancyCode, i.propertyCode, i.tenantName])).toEqual([['TEN-SF-B', 'PROP-SF-B', 'Synthetic Stay Other']]);
    expect((await list('propertyCode=PROP-SF-C', admin)).items.every(i => i.propertyCode === 'PROP-SF-C')).toBe(true);
    const [core] = await q(`SELECT p.property_code, n.full_name FROM tenancy t JOIN tenant n ON n.tenant_id=t.tenant_id JOIN bed_space b ON b.bed_space_id=t.bed_space_id
      JOIN room r ON r.room_id=b.room_id JOIN rental_unit u ON u.unit_id=r.unit_id JOIN property p ON p.property_id=u.property_id WHERE t.tenancy_code='TEN-1205-01'`);
    expect(await read('TEN-1205-01', admin)).toMatchObject({ propertyCode: core.property_code, tenantName: core.full_name, transferredFromTenancyCode: null, transferredToTenancyCode: null });
    // Scope is unchanged: PROP-SF-B stays are the same 404 for this landlord.
    await expectProblem(await get(h, '/v1/tenancies/TEN-SF-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-002-APP-29 a transfer posted through the route links both stays: the old stay names the new one as transferredTo, the new one names the old as transferredFrom; a second transfer gives the middle stay both links', async () => {
    const first = await transfer('TEN-SF-1', landlord, { tenancyCode: 'TEN-SF-1-T', rateCode: 'RATE-U-SF-A1-R1-B3', space: { kind: 'bed', spaceCode: 'U-SF-A1-R1-B3' }, transferDate: '2026-10-15', billingCycleCode: 'CYC-SF-A' });
    expect(first.status).toBe(201);
    expect(await events('TEN-SF-1')).toEqual(['assign', 'transfer_out']);
    expect(await events('TEN-SF-1-T')).toEqual(['transfer_in']);
    expect(pair(await read('TEN-SF-1', landlord))).toEqual(['TEN-SF-1', null, 'TEN-SF-1-T']);
    expect(await read('TEN-SF-1-T', landlord)).toMatchObject({
      tenancyCode: 'TEN-SF-1-T', status: 'active', moveIn: '2026-10-15', propertyCode: 'PROP-SF-A', tenantName: 'Synthetic Stay Bed',
      transferredFromTenancyCode: 'TEN-SF-1', transferredToTenancyCode: null,
    });
    // The same pair on the list, under the stored status filters (the old stay is ended, the new one active).
    expect((await list('propertyCode=PROP-SF-A&status=ended', landlord)).items.map(pair)).toEqual([['TEN-SF-1', null, 'TEN-SF-1-T']]);
    expect((await list('propertyCode=PROP-SF-A&status=active&limit=100', landlord)).items.map(pair)).toContainEqual(['TEN-SF-1-T', 'TEN-SF-1', null]);
    // Back to the first bed on a later day: the middle stay is both a transfer_in and a transfer_out.
    const second = await transfer('TEN-SF-1-T', landlord, { tenancyCode: 'TEN-SF-1-T2', rateCode: 'RATE-U-SF-A1-R1-B1', space: { kind: 'bed', spaceCode: 'U-SF-A1-R1-B1' }, transferDate: '2026-10-20', billingCycleCode: 'CYC-SF-A' });
    expect(second.status).toBe(201);
    expect(pair(await read('TEN-SF-1', admin))).toEqual(['TEN-SF-1', null, 'TEN-SF-1-T']);
    expect(pair(await read('TEN-SF-1-T', admin))).toEqual(['TEN-SF-1-T', 'TEN-SF-1', 'TEN-SF-1-T2']);
    expect(pair(await read('TEN-SF-1-T2', admin))).toEqual(['TEN-SF-1-T2', 'TEN-SF-1-T', null]);
    // Stays not involved keep null links.
    expect(pair(await read('TEN-SF-2', landlord))).toEqual(['TEN-SF-2', null, null]);
  });

  it('TC-FR-002-APP-30 not a pair: a close and a same-day assign of the same tenant (move_out and assign rows) leave both links null; a transfer whose other stay is in another property returns no code from that property', async () => {
    // A plain close on 2026-10-10 and a new stay of the same tenant from 2026-10-10: the bounds meet, but the rows are move_out and assign.
    await close('TEN-SF-4', 'CYC-SF-A', '2026-10-10');
    await stay('TEN-SF-4-N', 'T-SF-4', 'bed', 'U-SF-A1-R3-B2', '2026-10-10');
    expect(await events('TEN-SF-4')).toEqual(['assign', 'move_out']);
    expect(await events('TEN-SF-4-N')).toEqual(['assign']);
    expect(pair(await read('TEN-SF-4', landlord))).toEqual(['TEN-SF-4', null, null]);
    expect(pair(await read('TEN-SF-4-N', landlord))).toEqual(['TEN-SF-4-N', null, null]);

    // A transfer pair written in the database across properties (the route refuses it, ADR0025 D9; migration 018 alone does not):
    // TEN-SF-X in PROP-SF-A continues as TEN-SF-X-B in PROP-SF-B.
    const client = await h.fixtures.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code='CYC-SF-A'),true),
        set_config('lintel.transfer_from_tenancy_id',(SELECT tenancy_id::text FROM tenancy WHERE tenancy_code='TEN-SF-X'),true)`);
      await client.query(`UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-10-12','[)'),closed_at=now() WHERE tenancy_code='TEN-SF-X'`);
      await client.query(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
        SELECT 'TEN-SF-X-B',n.tenant_id,r.rate_id,r.bed_space_id,daterange('2026-10-12',NULL,'[)'),0 FROM tenant n, rental_rate r WHERE n.tenant_code='T-SF-X' AND r.rate_code='RATE-U-SF-B1-R1-B2'`);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    expect(await events('TEN-SF-X')).toEqual(['assign', 'transfer_out']);
    expect(await events('TEN-SF-X-B')).toEqual(['transfer_in']);
    // ADR0037 D5: the other stay's code is returned only inside the stay's own property, for every caller.
    expect(await read('TEN-SF-X', landlord)).toMatchObject({ propertyCode: 'PROP-SF-A', transferredFromTenancyCode: null, transferredToTenancyCode: null });
    expect(pair(await read('TEN-SF-X', admin))).toEqual(['TEN-SF-X', null, null]);
    expect(await read('TEN-SF-X-B', admin)).toMatchObject({ propertyCode: 'PROP-SF-B', transferredFromTenancyCode: null, transferredToTenancyCode: null });
    const ended = await list('propertyCode=PROP-SF-A&status=ended&limit=100', landlord);
    expect(JSON.stringify(ended)).not.toContain('TEN-SF-X-B');
    await expectProblem(await get(h, '/v1/tenancies/TEN-SF-X-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-002-APP-31 the Stays filters keep their published meaning with the new fields: status active (including a move-in after today), ended, cancelled, or none for every status, inside the property filter and the caller\'s scope', async () => {
    const codes = async (query: string, s: Session = landlord) => (await list(query, s)).items.map(i => [i.tenancyCode, i.status, i.propertyCode]);
    expect(await codes('propertyCode=PROP-SF-C&status=active')).toEqual([['TEN-SF-C1', 'active', 'PROP-SF-C'], ['TEN-SF-C4', 'active', 'PROP-SF-C']]);
    expect(await codes('propertyCode=PROP-SF-C&status=ended')).toEqual([['TEN-SF-C2', 'ended', 'PROP-SF-C']]);
    expect(await codes('propertyCode=PROP-SF-C&status=cancelled')).toEqual([['TEN-SF-C3', 'cancelled', 'PROP-SF-C']]);
    expect(await codes('propertyCode=PROP-SF-C')).toEqual([
      ['TEN-SF-C1', 'active', 'PROP-SF-C'], ['TEN-SF-C2', 'ended', 'PROP-SF-C'], ['TEN-SF-C3', 'cancelled', 'PROP-SF-C'], ['TEN-SF-C4', 'active', 'PROP-SF-C'],
    ]);
    const [future] = await q(`SELECT (current_date + 30)::text AS d`);
    expect(await read('TEN-SF-C4', landlord)).toMatchObject({ status: 'active', moveIn: future.d, moveOut: null, tenantName: 'Synthetic Filter C4' });
    // Without a property filter the landlord's list spans both granted properties and names each stay's property; no PROP-SF-B row.
    const mine = await list('limit=100', landlord);
    expect([...new Set(mine.items.map(i => i.propertyCode))].sort()).toEqual(['PROP-SF-A', 'PROP-SF-C']);
    // An ungranted property filter is an empty page, not an error; admin reads it.
    expect(await list('propertyCode=PROP-SF-B', landlord)).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    expect((await codes('propertyCode=PROP-SF-B&status=active', admin)).map(r => r[0])).toEqual(['TEN-SF-B', 'TEN-SF-X-B']);
    await expectProblem(await get(h, '/v1/tenancies?status=current', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });
});

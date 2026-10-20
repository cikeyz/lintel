// ADR0033 on real PostgreSQL 16 (contract 1.13.0; no migration): every
// Statement carries the property address and the space of the bill's own stay
// by grain (FR-005, UC-08; D3 to D8), under the unchanged statement scope
// (BR-STMT-04), read at request time (D6); a transferred stay's final bill
// names the old space (ADR0025 D2).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-SA-A only
let landlordB: Session; // PROP-SA-B only
let tenantOne: Session; // tenant T-SA-1 (bed stay TEN-SA-1)
let tenantTwo: Session; // tenant T-SA-2 (room stay TEN-SA-2)

type Stay = { kind: 'unit'; unitCode: string } | { kind: 'room'; unitCode: string; roomCode: string; roomLabel: string }
  | { kind: 'bed'; unitCode: string; roomCode: string; roomLabel: string; spaceCode: string; spaceLabel: string };
type Stmt = { billNumber: string; tenancyCode: string; kind: string; propertyName: string; propertyAddressLine: string; propertyCity: string; stay: Stay };
type Page<T> = { items: T[]; total: number };

const rent = { key: 'rent', kind: 'rent' as const, description: 'Rent', amount: '5000.00' };
const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

const A = { propertyAddressLine: '12 Synthetic Street, Sampaloc', propertyCity: 'Manila' };
const B = { propertyAddressLine: '7 Fixture Road, Loyola Heights', propertyCity: 'Quezon City' };
const BED_ONE: Stay = { kind: 'bed', unitCode: 'U-SA-A1', roomCode: 'U-SA-A1-R1', roomLabel: 'Bedroom 1 (2-share)', spaceCode: 'U-SA-A1-R1-B1', spaceLabel: 'Bed 1' };
const BED_TWO: Stay = { kind: 'bed', unitCode: 'U-SA-A1', roomCode: 'U-SA-A1-R1', roomLabel: 'Bedroom 1 (2-share)', spaceCode: 'U-SA-A1-R1-B2', spaceLabel: 'Bed 2' };
const ROOM: Stay = { kind: 'room', unitCode: 'U-SA-A1', roomCode: 'U-SA-A1-R2', roomLabel: 'Bedroom 2 (solo)' };
const UNIT: Stay = { kind: 'unit', unitCode: 'U-SA-A2' };
const BED_B: Stay = { kind: 'bed', unitCode: 'U-SA-B1', roomCode: 'U-SA-B1-R1', roomLabel: 'Studio B', spaceCode: 'U-SA-B1-R1-B1', spaceLabel: 'Bed B1' };

/** A tenant and an open stay at one grain, with a rate pinned to the same space (guard_tenancy checks the match).
 * The tenant is registered at the stay's property unless registeredAt names another one. */
async function stayAt(code: string, tenantCode: string, grain: 'unit' | 'room' | 'bed', spaceCode: string, registeredAt?: string): Promise<void> {
  const col = { unit: 'unit_id', room: 'room_id', bed: 'bed_space_id' }[grain];
  const lookup = {
    unit: `SELECT u.unit_id AS id, u.property_id FROM rental_unit u WHERE u.unit_code=$1`,
    room: `SELECT r.room_id AS id, u.property_id FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code=$1`,
    bed: `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`,
  }[grain];
  const [s] = await q(lookup, [spaceCode]);
  const registration = registeredAt === undefined ? s.property_id : (await q(`SELECT property_id FROM property WHERE property_code=$1`, [registeredAt]))[0].property_id;
  const [t] = await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) VALUES($1,$2,'Synthetic place tenant') RETURNING tenant_id`, [tenantCode, registration]);
  const [r] = await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) VALUES($1,$2,$3,5000) RETURNING rate_id`, [`RATE-${code}`, s.property_id, s.id]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay,deposit_amount) VALUES($1,$2,$3,$4,daterange('2026-09-01',NULL,'[)'),0)`, [code, t.tenant_id, r.rate_id, s.id]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SA-A', 'PROP-SA-B']) await ensureProperty(h.fixtures, code);
  await q(`UPDATE property SET address_line=$2, city=$3 WHERE property_code=$1`, ['PROP-SA-A', A.propertyAddressLine, A.propertyCity]);
  await q(`UPDATE property SET address_line=$2, city=$3 WHERE property_code=$1`, ['PROP-SA-B', B.propertyAddressLine, B.propertyCity]);
  for (const [p, u] of [['PROP-SA-A', 'U-SA-A1'], ['PROP-SA-A', 'U-SA-A2'], ['PROP-SA-B', 'U-SA-B1']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [p, u]);
  }
  for (const [u, code, label, capacity] of [['U-SA-A1', 'U-SA-A1-R1', 'Bedroom 1 (2-share)', 2], ['U-SA-A1', 'U-SA-A1-R2', 'Bedroom 2 (solo)', 1],
    ['U-SA-A2', 'U-SA-A2-R1', 'Bedroom 1', 2], ['U-SA-B1', 'U-SA-B1-R1', 'Studio B', 1]] as const) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,$3,'bedroom',$4 FROM rental_unit WHERE unit_code=$1`, [u, code, label, capacity]);
  }
  for (const [r, code, label] of [['U-SA-A1-R1', 'U-SA-A1-R1-B1', 'Bed 1'], ['U-SA-A1-R1', 'U-SA-A1-R1-B2', 'Bed 2'], ['U-SA-B1-R1', 'U-SA-B1-R1-B1', 'Bed B1']]) {
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,$3 FROM room WHERE room_code=$1`, [r, code, label]);
  }
  await stayAt('TEN-SA-1', 'T-SA-1', 'bed', 'U-SA-A1-R1-B1');
  await stayAt('TEN-SA-2', 'T-SA-2', 'room', 'U-SA-A1-R2');
  await stayAt('TEN-SA-3', 'T-SA-3', 'unit', 'U-SA-A2');
  // T-SA-4 is registered at PROP-SA-A but stays at PROP-SA-B: the address is the stay's property, not the registration's.
  await stayAt('TEN-SA-4', 'T-SA-4', 'bed', 'U-SA-B1-R1-B1', 'PROP-SA-A');
  // The transfer target bed B2 gets its own rate (ADR0025 D9: an active rate pinned to the target space).
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-SA-B2',u.property_id,b.bed_space_id,5000
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-SA-A1-R1-B2'`);
  await cycle(h.fixtures, 'PROP-SA-A', 'CYC-SA-A', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await cycle(h.fixtures, 'PROP-SA-A', 'CYC-SA-A2', '2026-10-01', '2026-11-01', '2026-11-01', '2026-11-05');
  await cycle(h.fixtures, 'PROP-SA-B', 'CYC-SA-B', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await bill(h.fixtures, 'BILL-SA-1', 'CYC-SA-A', 'TEN-SA-1', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-SA-2', 'CYC-SA-A', 'TEN-SA-2', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-SA-3', 'CYC-SA-A', 'TEN-SA-3', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-SA-4', 'CYC-SA-B', 'TEN-SA-4', '2026-10-01', '2026-10-05', [rent]);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SA-A'] })).email);
  h.ip = nextIp();
  landlordB = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SA-B'] })).email);
  h.ip = nextIp();
  tenantOne = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-SA-1' })).email);
  h.ip = nextIp();
  tenantTwo = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-SA-2' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const read = async <T>(path: string, s: Session) => {
  const res = await get(h, path, { Cookie: s.cookie });
  if (res.status !== 200) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
};
const place = (s: Stmt) => ({ propertyAddressLine: s.propertyAddressLine, propertyCity: s.propertyCity, stay: s.stay });

describe('FR-005 statement address and stay space (ADR0033)', () => {
  it('TC-FR-005-APP-08 a statement carries the property address and the space of its stay at the stay\'s grain: bed, room or whole unit', async () => {
    for (const [number, stay] of [['BILL-SA-1', BED_ONE], ['BILL-SA-2', ROOM], ['BILL-SA-3', UNIT]] as const) {
      const one = await read<Stmt>(`/v1/bills/${number}`, landlord);
      expect(schemas.Statement.safeParse(one).success).toBe(true);
      expect(place(one)).toEqual({ ...A, stay });
      // Exactly the fields of the grain: no null room or bed on a coarser stay.
      expect(Object.keys(one.stay).sort()).toEqual(Object.keys(stay).sort());
    }
    // T-SA-4 is registered at PROP-SA-A; its bill names the property of the stay (PROP-SA-B).
    expect(place(await read<Stmt>('/v1/statements/BILL-SA-4', admin))).toEqual({ ...B, stay: BED_B });
  });

  it('TC-FR-005-APP-09 all six statement reads carry the place under the unchanged scope; a tenant sees only its own stays and another\'s statement is the same 404 with nothing leaked', async () => {
    const expected = { ...A, stay: BED_ONE };
    for (const path of ['/v1/statements/BILL-SA-1', '/v1/bills/BILL-SA-1']) expect(place(await read<Stmt>(path, landlord))).toEqual(expected);
    for (const path of ['/v1/statements?tenancyId=TEN-SA-1', '/v1/tenants/T-SA-1/statements', '/v1/bills?tenancyId=TEN-SA-1', '/v1/history/billing?tenancyId=TEN-SA-1']) {
      const page = await read<Page<Stmt>>(path, landlord);
      expect(schemas.StatementPage.safeParse(page).success).toBe(true);
      expect(page.items.find(s => s.billNumber === 'BILL-SA-1')).toBeDefined();
      for (const s of page.items.filter(s => s.billNumber === 'BILL-SA-1')) expect(place(s)).toEqual(expected);
    }
    const mine = await read<Page<Stmt>>('/v1/statements', tenantOne);
    expect(mine.items.length).toBeGreaterThan(0);
    for (const s of mine.items) expect(s.propertyAddressLine).toBe(A.propertyAddressLine);
    for (const s of mine.items) expect(s.tenancyCode.startsWith('TEN-SA-1')).toBe(true);
    const leak = JSON.stringify(mine);
    for (const other of ['U-SA-A1-R2', 'Bedroom 2 (solo)', 'U-SA-A2', B.propertyAddressLine, 'U-SA-B1']) expect(leak).not.toContain(other);
    expect(place(await read<Stmt>('/v1/statements/BILL-SA-2', tenantTwo))).toEqual({ ...A, stay: ROOM });
    for (const [path, s] of [['/v1/statements/BILL-SA-2', tenantOne], ['/v1/statements/BILL-SA-1', tenantTwo], ['/v1/statements/BILL-SA-1', landlordB], ['/v1/bills/BILL-SA-4', landlord]] as const) {
      const problem = await expectProblem(await get(h, path, { Cookie: s.cookie }), 404, 'NOT_FOUND');
      expect(JSON.stringify(problem)).not.toMatch(/Synthetic Street|Fixture Road|Bed |Bedroom|Studio/);
    }
    // Each bill shows its own stay only; no other tenancy's space rides along.
    const cycleBills = await read<Page<Stmt>>('/v1/bills?billingCycleId=CYC-SA-A', admin);
    expect(Object.fromEntries(cycleBills.items.map(s => [s.billNumber, s.stay]))).toEqual({ 'BILL-SA-1': BED_ONE, 'BILL-SA-2': ROOM, 'BILL-SA-3': UNIT });
  });

  it('TC-FR-005-APP-10 after a transfer the old stay\'s final bill names the old bed and the new stay\'s bill names the new one; the tenant reads both', async () => {
    const res = await Promise.resolve(h.app.request('/v1/tenancies/TEN-SA-1/transfer', {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(landlord), 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ tenancyCode: 'TEN-SA-1-T', rateCode: 'RATE-SA-B2', space: { kind: 'bed', spaceCode: 'U-SA-A1-R1-B2' }, transferDate: '2026-10-15',
        expectedMoveOut: null, depositAmountCentavos: 0, currency: 'PHP', billingCycleCode: 'CYC-SA-A2' }),
    }));
    expect(res.status).toBe(201);
    await bill(h.fixtures, 'BILL-SA-1-T', 'CYC-SA-A2', 'TEN-SA-1-T', '2026-11-01', '2026-11-05', [rent]);
    const final = await read<Stmt>('/v1/bills/FINAL-CYC-SA-A2-TEN-SA-1', landlord);
    expect([final.kind, final.tenancyCode]).toEqual(['final', 'TEN-SA-1']);
    expect(place(final)).toEqual({ ...A, stay: BED_ONE });
    expect(place(await read<Stmt>('/v1/bills/BILL-SA-1-T', landlord))).toEqual({ ...A, stay: BED_TWO });
    // The earlier regular bill keeps the old bed: the space is the bill's own stay, never the current one.
    expect((await read<Stmt>('/v1/bills/BILL-SA-1', landlord)).stay).toEqual(BED_ONE);
    const mine = await read<Page<Stmt>>('/v1/statements', tenantOne);
    expect(Object.fromEntries(mine.items.map(s => [s.billNumber, s.stay]))).toEqual({
      'BILL-SA-1': BED_ONE, 'FINAL-CYC-SA-A2-TEN-SA-1': BED_ONE, 'BILL-SA-1-T': BED_TWO,
    });
  });

  it('TC-FR-005-APP-11 the place is read at request time and never stored: a new address or label shows on the next read, and the read writes nothing', async () => {
    const writes = () => count(h.fixtures, `SELECT (SELECT count(*) FROM bill) + (SELECT count(*) FROM bill_item) + (SELECT count(*) FROM audit_log) AS n`);
    await q(`UPDATE property SET address_line='9 Moved Street, Sampaloc', city='Manila' WHERE property_code='PROP-SA-A'`);
    await q(`UPDATE room SET room_label='Bedroom 2 (renamed)' WHERE room_code='U-SA-A1-R2'`);
    const before = await writes();
    const after = await read<Stmt>('/v1/statements/BILL-SA-2', tenantTwo);
    expect(place(after)).toEqual({ propertyAddressLine: '9 Moved Street, Sampaloc', propertyCity: 'Manila', stay: { ...ROOM, roomLabel: 'Bedroom 2 (renamed)' } });
    expect(await writes()).toBe(before);
    // No address or space column is copied onto bill (D6).
    const cols = (await q(`SELECT column_name FROM information_schema.columns WHERE table_name='bill' ORDER BY ordinal_position`)).map(r => r.column_name);
    for (const c of ['address_line', 'city', 'unit_code', 'room_label', 'space_label']) expect(cols).not.toContain(c);
  });
});

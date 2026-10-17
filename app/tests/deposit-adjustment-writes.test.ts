// FR-007 deposit settlement posting and FR-006 bill adjustments on real
// PostgreSQL 16 (BR-TEN-05, BR-BILL-07/10/11, SR-08; FR-008 scope; FR-024
// replay; ADR0020 D5 for an apply above the remaining due).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-DA-A only
let tenant: Session;

const q = (text: string, params: unknown[] = []) => h.fixtures.query(text, params);

/** One bed stay per tenancy code in its own room, plus a cycle per property. */
async function stay(property: string, n: string): Promise<void> {
  const unit = `U-DA-${n}`; const room = `${unit}-R1`; const bed = `${room}-B1`;
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [property, unit]);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,$2,'bedroom',1 FROM rental_unit WHERE unit_code=$1`, [unit, room]);
  await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,$2 FROM room WHERE room_code=$1`, [room, bed]);
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-'||$2,property_id,(SELECT bed_space_id FROM bed_space WHERE space_code=$2),4000 FROM property WHERE property_code=$1`, [property, bed]);
  await q(`INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,'T-DA-'||$2,'Synthetic Tenant' FROM property WHERE property_code=$1`, [property, n]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
    SELECT 'TEN-DA-'||$1,t.tenant_id,r.rate_id,r.bed_space_id,daterange('2026-09-01',NULL,'[)'),4000 FROM tenant t, rental_rate r
    WHERE t.tenant_code='T-DA-'||$1 AND r.rate_code='RATE-'||$2`, [n, bed]);
}
async function bill(number: string, tenancy: string, cycle: string, kind: 'regular' | 'final', amount: number): Promise<void> {
  await q(`INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
    SELECT $1,c.cycle_id,t.tenancy_id,$4,c.billing_date,c.due_date FROM billing_cycle c, tenancy t WHERE c.cycle_code=$3 AND t.tenancy_code=$2`, [number, tenancy, cycle, kind]);
  await q(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'rent','rent','Synthetic rent',$2 FROM bill WHERE bill_number=$1`, [number, amount]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-DA-A', 'PROP-DA-B']) await ensureProperty(h.fixtures, code);
  await stay('PROP-DA-A', '1');
  await stay('PROP-DA-A', '2');
  await stay('PROP-DA-B', '3');
  // Cycles are posted once their bills exist: corrections are appended, never edits.
  for (const [p, c] of [['PROP-DA-A', 'CYC-DA-A'], ['PROP-DA-B', 'CYC-DA-B']]) {
    await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
      SELECT property_id,$2,'2026-09-01','2026-10-01','2026-10-01','2026-10-05' FROM property WHERE property_code=$1`, [p, c]);
  }
  await bill('REG-DA-1', 'TEN-DA-1', 'CYC-DA-A', 'regular', 4000);
  await bill('FINAL-DA-1', 'TEN-DA-1', 'CYC-DA-A', 'final', 1500);
  await bill('FINAL-DA-2', 'TEN-DA-2', 'CYC-DA-A', 'final', 100);
  await bill('REG-DA-3', 'TEN-DA-3', 'CYC-DA-B', 'regular', 4000);
  await q(`UPDATE billing_cycle SET status='posted',posted_at=now() WHERE cycle_code IN ('CYC-DA-A','CYC-DA-B')`);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-DA-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `da-${process.pid}-${Date.now()}-${(seq += 1)}`;
function post(path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const deposits = (code: string) => count(h.fixtures, `SELECT count(*) AS n FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code=$1`, [code]);
const hold = (amountCentavos: number) => ({ kind: 'deposit_hold', amountCentavos, currency: 'PHP' });
const apply = (billNumber: string, amountCentavos: number) => ({ kind: 'deposit_apply', billNumber, amountCentavos, currency: 'PHP' });
const refund = (amountCentavos: number) => ({ kind: 'refund', amountCentavos, currency: 'PHP' });
const settle = { kind: 'settlement', amountCentavos: 0, currency: 'PHP' };

describe('FR-007 deposit settlement posting', () => {
  it('TC-FR-007-APP-03 hold 4000, apply 1500 to the final bill, refund 2500 and settle: each 201 POSTED; apply above the remaining due is 409 ALREADY_PAID; an outflow above the held balance and any write after settlement are 422 FR-007', async () => {
    const path = '/v1/tenancies/TEN-DA-1/deposit-settlements';
    const k = key();
    const res = await post(path, landlord, hold(400000), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'TEN-DA-1', resource: 'deposit_settlement', code: 'POSTED' });
    const again = await post(path, landlord, hold(400000), k);
    expect(again.status).toBe(200);
    expect((await again.json() as { code: string }).code).toBe('DUPLICATE_IGNORED');
    await expectProblem(await post(path, landlord, hold(1), k), 422, 'KEY_REUSE');
    expect(await deposits('TEN-DA-1')).toBe(1);
    const over = await expectProblem(await post(path, landlord, apply('FINAL-DA-1', 150001)), 409, 'ALREADY_PAID');
    expect(over.details).toEqual([{ path: 'amountCentavos', message: 'Exceeds the remaining due' }]);
    expect((await post(path, landlord, apply('FINAL-DA-1', 150000))).status).toBe(201);
    const [paid] = (await q(`SELECT balance::text AS balance, status FROM v_bill_paid WHERE bill_number='FINAL-DA-1'`)).rows;
    expect(paid).toEqual({ balance: '0.00', status: 'paid' });
    await expectProblem(await post(path, landlord, apply('FINAL-DA-1', 1)), 409, 'ALREADY_PAID');
    const tooMuch = await expectProblem(await post(path, landlord, refund(250001)), 422, 'UNPROCESSABLE');
    expect(tooMuch.rule).toBe('FR-007');
    await expectProblem(await post(path, landlord, settle), 422, 'UNPROCESSABLE');
    expect((await post(path, landlord, refund(250000))).status).toBe(201);
    expect((await post(path, landlord, settle)).status).toBe(201);
    const settled = await expectProblem(await post(path, landlord, hold(100)), 422, 'UNPROCESSABLE');
    expect(settled.rule).toBe('FR-007');
    const read = await Promise.resolve(h.app.request(`${path}?limit=10`, { headers: authed(landlord) }));
    const items = (await read.json() as { items: { kind: string; amountCentavos: number; billNumber: string | null; status: string }[] }).items;
    expect(items.map(i => [i.kind, i.amountCentavos, i.billNumber, i.status])).toEqual([
      ['deposit_hold', 400000, null, 'open'], ['deposit_apply', 150000, 'FINAL-DA-1', 'open'], ['refund', 250000, null, 'open'], ['settlement', 0, null, 'settled']]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='DEPOSIT_SETTLEMENT' AND target_id='TEN-DA-1'`)).toBe(4);
  });

  it('TC-FR-007-APP-04 scope 404 first for the tenancy and the bill; a regular bill or a final bill of another tenancy is 400 on billNumber; zero or wrong-sign amounts 400; tenant 403; nothing written', async () => {
    const before = await count(h.fixtures, 'SELECT count(*) AS n FROM deposit_settlement');
    const hidden = await expectProblem(await post('/v1/tenancies/TEN-DA-3/deposit-settlements', landlord, hold(100)), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/tenancies/TEN-DA-ZZ/deposit-settlements', landlord, hold(100)), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect((await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, hold(5000))).status).toBe(201);
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, apply('REG-DA-3', 100)), 404, 'NOT_FOUND');
    const regular = await expectProblem(await post('/v1/tenancies/TEN-DA-1/deposit-settlements', landlord, apply('REG-DA-1', 100)), 400, 'INVALID_INPUT');
    expect(regular.details).toEqual([{ path: 'billNumber', message: 'Bill is not the final bill of this tenancy' }]);
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, apply('FINAL-DA-1', 100)), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, settle), 422, 'UNPROCESSABLE');
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, hold(0)), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, { ...settle, amountCentavos: 1 }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', landlord, { kind: 'refund', billNumber: 'FINAL-DA-2', amountCentavos: 1, currency: 'PHP' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies/TEN-DA-2/deposit-settlements', tenant, hold(100)), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM deposit_settlement')).toBe(before + 1);
  });
});

describe('FR-006 bill adjustments', () => {
  it('TC-FR-006-APP-06 adjustments append signed adj:<n> lines to a posted bill with audit; the derived balance follows; the same key replays without a second line', async () => {
    const k = key();
    const res = await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: -50000, currency: 'PHP', reason: 'Synthetic goodwill credit' }, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'REG-DA-1/adj:1', resource: 'bill_item', code: 'POSTED' });
    const again = await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: -50000, currency: 'PHP', reason: 'Synthetic goodwill credit' }, k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'REG-DA-1/adj:1', resource: 'bill_item', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: -1, currency: 'PHP', reason: 'x' }, k), 422, 'KEY_REUSE');
    expect((await post('/v1/bills/REG-DA-1/adjustments', admin, { amountCentavos: 25050, currency: 'PHP', reason: 'Synthetic late fee correction' })).status).toBe(201);
    const lines = (await q(`SELECT i.item_key, i.kind, i.description, i.amount::text AS amount FROM bill_item i JOIN bill b USING(bill_id) WHERE b.bill_number='REG-DA-1' ORDER BY i.item_id`)).rows;
    expect(lines).toEqual([
      { item_key: 'rent', kind: 'rent', description: 'Synthetic rent', amount: '4000.00' },
      { item_key: 'adj:1', kind: 'adjustment', description: 'Synthetic goodwill credit', amount: '-500.00' },
      { item_key: 'adj:2', kind: 'adjustment', description: 'Synthetic late fee correction', amount: '250.50' }]);
    const [paid] = (await q(`SELECT billed::text AS billed, balance::text AS balance FROM v_bill_paid WHERE bill_number='REG-DA-1'`)).rows;
    expect(paid).toEqual({ billed: '3750.50', balance: '3750.50' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='BILL_ADJUSTMENT' AND target_id='REG-DA-1'`)).toBe(2);
  });

  it('TC-FR-006-APP-07 adjustment: out-of-scope or unknown bill is the same 404; zero amount, missing reason or another currency 400; tenant 403; nothing written', async () => {
    const before = await count(h.fixtures, `SELECT count(*) AS n FROM bill_item WHERE kind='adjustment'`);
    const hidden = await expectProblem(await post('/v1/bills/REG-DA-3/adjustments', landlord, { amountCentavos: 100, currency: 'PHP', reason: 'x' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/bills/BILL-DA-ZZ/adjustments', landlord, { amountCentavos: 100, currency: 'PHP', reason: 'x' }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: 0, currency: 'PHP', reason: 'x' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: 100, currency: 'PHP', reason: '' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: 100, currency: 'USD', reason: 'x' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', landlord, { amountCentavos: 1.5, currency: 'PHP', reason: 'x' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/bills/REG-DA-1/adjustments', tenant, { amountCentavos: 100, currency: 'PHP', reason: 'x' }), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill_item WHERE kind='adjustment'`)).toBe(before);
  });
});

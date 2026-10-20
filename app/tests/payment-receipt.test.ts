// ADR0029 on real PostgreSQL 16 (contract 1.9.0; migration 019): the payment
// OR number and method on POST /v1/payments (FR-003, UC-03; D3 to D7, D10 to
// D12) and the statement names (FR-005, UC-08, BR-STMT-04; D13, D14).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, payment, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-OR-A only
let landlordB: Session; // PROP-OR-B only
let tenantOne: Session; // tenant T-OR-1 (stay TEN-OR-A1)

type Pay = { billNumber: string; transactionReference: string; officialReceiptNumber: string | null; paymentMethod: string | null };
type Page<T> = { items: T[]; total: number };
type Stmt = { billNumber: string; propertyName: string; tenantName: string };

const rent = { key: 'rent', kind: 'rent' as const, description: 'Rent', amount: '5000.00' };

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-OR-A', 'PROP-OR-B']) await ensureProperty(h.fixtures, code);
  await rows(h.fixtures, `UPDATE property SET property_name = CASE property_code WHEN 'PROP-OR-A' THEN 'Synthetic Sampaloc House' ELSE 'Synthetic Katipunan House' END
    WHERE property_code IN ('PROP-OR-A','PROP-OR-B')`);
  await space(h.fixtures, 'PROP-OR-A', 'U-OR-A');
  await space(h.fixtures, 'PROP-OR-B', 'U-OR-B');
  await tenancy(h.fixtures, 'TEN-OR-A1', 'U-OR-A-R1-B1', `'2026-01-01'::date`, 'T-OR-1');
  await tenancy(h.fixtures, 'TEN-OR-A2', 'U-OR-A-R1-B2', `'2026-01-01'::date`, 'T-OR-2');
  await tenancy(h.fixtures, 'TEN-OR-B1', 'U-OR-B-R1-B1', `'2026-01-01'::date`, 'T-OR-3');
  await rows(h.fixtures, `UPDATE tenant SET full_name = CASE tenant_code WHEN 'T-OR-1' THEN 'Synthetic Ana Reyes' WHEN 'T-OR-2' THEN 'Synthetic Ben Cruz' ELSE 'Synthetic Cora Lim' END
    WHERE tenant_code IN ('T-OR-1','T-OR-2','T-OR-3')`);
  await cycle(h.fixtures, 'PROP-OR-A', 'CYC-OR-A', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await cycle(h.fixtures, 'PROP-OR-B', 'CYC-OR-B', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await cycle(h.fixtures, 'PROP-OR-A', `CYC-OR-A${n}`, `2026-0${n + 1}-01`, `2026-0${n + 2}-01`, `2026-0${n + 2}-01`, `2026-0${n + 2}-05`);
    await bill(h.fixtures, `BILL-OR-A1-${n}`, `CYC-OR-A${n}`, 'TEN-OR-A1', `2026-0${n + 2}-01`, `2026-0${n + 2}-05`, [rent]);
  }
  await bill(h.fixtures, 'BILL-OR-A2', 'CYC-OR-A', 'TEN-OR-A2', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-OR-B1', 'CYC-OR-B', 'TEN-OR-B1', '2026-10-01', '2026-10-05', [rent]);
  // A payment recorded before migration 019's columns were used: no OR number, no method (D10).
  await payment(h.fixtures, 'BILL-OR-A2', 'REF-OR-LEGACY', '100.00', '2026-10-02T10:00:00+08:00');
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-OR-A'] })).email);
  h.ip = nextIp();
  landlordB = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-OR-B'] })).email);
  h.ip = nextIp();
  tenantOne = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-OR-1' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const key = () => randomUUID();
function pay(s: Session, body: Record<string, unknown>, k: string = key()): Promise<Response> {
  return Promise.resolve(h.app.request('/v1/payments', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), 'Idempotency-Key': k },
    body: JSON.stringify(body),
  }));
}
const body = (billNumber: string, transactionReference: string, extra: Record<string, unknown> = {}) =>
  ({ billNumber, transactionReference, amountCentavos: 1000, currency: 'PHP', paymentMethod: 'cash', ...extra });
const paymentRows = () => count(h.fixtures, 'SELECT count(*) AS n FROM payment');
const read = async <T>(path: string, s: Session) => {
  const res = await get(h, path, { Cookie: s.cookie });
  if (res.status !== 200) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
};

describe('FR-003 payment OR number and method (ADR0029)', () => {
  it('TC-FR-003-APP-33 a payment stores its method and OR number as sent; both reads and the audit row return them; a payment without them reads null', async () => {
    const res = await pay(landlord, body('BILL-OR-A1-1', 'GCASH-OR-1', { paymentMethod: 'gcash', officialReceiptNumber: '0001234' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'GCASH-OR-1', resource: 'payment', code: 'CREATED' });
    expect((await pay(landlord, body('BILL-OR-A1-1', 'CASH-NO-OR'))).status).toBe(201);
    expect((await pay(landlord, body('BILL-OR-A1-1', 'CASH-NULL-OR', { officialReceiptNumber: null }))).status).toBe(201);
    const list = await read<Page<Pay>>('/v1/payments?billId=BILL-OR-A1-1', landlord);
    expect(schemas.PaymentPage.safeParse(list).success).toBe(true);
    expect(list.items.map(p => [p.transactionReference, p.officialReceiptNumber, p.paymentMethod])).toEqual([
      ['GCASH-OR-1', '0001234', 'gcash'], ['CASH-NO-OR', null, 'cash'], ['CASH-NULL-OR', null, 'cash']]);
    const history = await read<Page<Pay>>('/v1/history/payments?tenancyId=TEN-OR-A1', admin);
    expect(schemas.PaymentPage.safeParse(history).success).toBe(true);
    expect(history.items.find(p => p.transactionReference === 'GCASH-OR-1')).toMatchObject({ officialReceiptNumber: '0001234', paymentMethod: 'gcash' });
    const legacy = await read<Page<Pay>>('/v1/payments?billId=BILL-OR-A2', admin);
    expect(legacy.items.map(p => [p.transactionReference, p.officialReceiptNumber, p.paymentMethod])).toEqual([['REF-OR-LEGACY', null, null]]);
    const [audit] = await rows(h.fixtures, `SELECT after_row FROM audit_log WHERE action='PAYMENT_CREATE' AND target_id='GCASH-OR-1'`);
    expect(audit.after_row).toMatchObject({ officialReceiptNumber: '0001234', paymentMethod: 'gcash' });
    const [none] = await rows(h.fixtures, `SELECT after_row FROM audit_log WHERE action='PAYMENT_CREATE' AND target_id='CASH-NO-OR'`);
    expect(none.after_row).toMatchObject({ officialReceiptNumber: null, paymentMethod: 'cash' });
    // Contract 1.14.0 (ADR0034 D3): the tenant of the bill reads the same OR numbers and methods.
    const own = await read<Page<Pay>>('/v1/payments?billId=BILL-OR-A1-1', tenantOne);
    expect(own.items.map(p => [p.transactionReference, p.officialReceiptNumber, p.paymentMethod])).toEqual([
      ['GCASH-OR-1', '0001234', 'gcash'], ['CASH-NO-OR', null, 'cash'], ['CASH-NULL-OR', null, 'cash']]);
    await expectProblem(await get(h, '/v1/payments?billId=BILL-OR-A2', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-003-APP-34 a missing or unknown method and a malformed OR number are 400 INVALID_INPUT on the field and write nothing', async () => {
    const before = await paymentRows();
    const { paymentMethod: _, ...noMethod } = body('BILL-OR-A1-2', 'BAD-1');
    const missing = await expectProblem(await pay(landlord, noMethod), 400, 'INVALID_INPUT');
    expect(JSON.stringify(missing.details)).toContain('paymentMethod');
    for (const method of ['card', 'GCash', '']) await expectProblem(await pay(landlord, body('BILL-OR-A1-2', 'BAD-2', { paymentMethod: method })), 400, 'INVALID_INPUT');
    for (const number of ['', 'or-1', '-12', 'OR 1', 'OR/1', 'A'.repeat(21), 1234]) {
      const bad = await expectProblem(await pay(landlord, body('BILL-OR-A1-2', 'BAD-3', { officialReceiptNumber: number })), 400, 'INVALID_INPUT');
      expect(JSON.stringify(bad.details)).toContain('officialReceiptNumber');
    }
    expect(await paymentRows()).toBe(before);
    expect((await pay(admin, body('BILL-OR-A1-2', 'OK-20', { officialReceiptNumber: 'A'.repeat(19) + '9' }))).status).toBe(201);
  });

  it('TC-FR-003-APP-35 an OR number already recorded at the property is 409 DUPLICATE_RESOURCE naming officialReceiptNumber; another property may reuse it; scope 404 and a taken reference come first', async () => {
    expect((await pay(landlord, body('BILL-OR-A1-3', 'REF-DUP-1', { officialReceiptNumber: 'OR-0500' }))).status).toBe(201);
    const before = await paymentRows();
    const dup = await expectProblem(await pay(admin, body('BILL-OR-A2', 'REF-DUP-2', { officialReceiptNumber: 'OR-0500', paymentMethod: 'maya' })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'officialReceiptNumber', message: 'Already exists' }]);
    expect(dup.detail).toBe('A payment with this OR number is already recorded for this property.');
    expect(JSON.stringify(dup)).not.toContain('REF-DUP-1');
    // Order: a taken transactionReference is answered before the OR number.
    const both = await expectProblem(await pay(landlord, body('BILL-OR-A1-3', 'REF-DUP-1', { officialReceiptNumber: 'OR-0500' })), 409, 'DUPLICATE_RESOURCE');
    expect(both.details).toEqual([{ path: 'transactionReference', message: 'Already exists' }]);
    // Scope first: the landlord of PROP-OR-B cannot learn that PROP-OR-A used the number.
    await expectProblem(await pay(landlordB, body('BILL-OR-A2', 'REF-DUP-3', { officialReceiptNumber: 'OR-0500' })), 404, 'NOT_FOUND');
    expect(await paymentRows()).toBe(before);
    // Another property's series may contain the same number (D5).
    expect((await pay(landlordB, body('BILL-OR-B1', 'REF-DUP-4', { officialReceiptNumber: 'OR-0500', paymentMethod: 'bank_transfer' }))).status).toBe(201);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment WHERE official_receipt_number='OR-0500'`)).toBe(2);
  });

  it('TC-FR-003-APP-36 a same-key replay is 200 DUPLICATE_IGNORED; the same key with another OR number or method is 422 KEY_REUSE and writes nothing', async () => {
    const k = key();
    expect((await pay(landlord, body('BILL-OR-A1-4', 'REF-RP-1', { officialReceiptNumber: 'OR-0600' }), k)).status).toBe(201);
    const before = await paymentRows();
    const replay = await pay(landlord, body('BILL-OR-A1-4', 'REF-RP-1', { officialReceiptNumber: 'OR-0600' }), k);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: 'REF-RP-1', resource: 'payment', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await pay(landlord, body('BILL-OR-A1-4', 'REF-RP-1', { officialReceiptNumber: 'OR-0601' }), k), 422, 'KEY_REUSE');
    await expectProblem(await pay(landlord, body('BILL-OR-A1-4', 'REF-RP-1', { officialReceiptNumber: 'OR-0600', paymentMethod: 'check' }), k), 422, 'KEY_REUSE');
    expect(await paymentRows()).toBe(before);
  });

  it('TC-FR-003-APP-37 two concurrent payments with one OR number on two bills of one property commit once; the other is 409 naming officialReceiptNumber, also when the trigger and not the pre-check refuses it', async () => {
    const race = await Promise.all([
      pay(landlord, body('BILL-OR-A1-5', 'REF-RACE-1', { officialReceiptNumber: 'OR-0700' })),
      pay(admin, body('BILL-OR-A2', 'REF-RACE-2', { officialReceiptNumber: 'OR-0700' })),
    ]);
    expect(race.map(r => r.status).sort()).toEqual([201, 409]);
    const loser = await expectProblem(race.find(r => r.status === 409) as Response, 409, 'DUPLICATE_RESOURCE');
    expect(loser.details).toEqual([{ path: 'officialReceiptNumber', message: 'Already exists' }]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment WHERE official_receipt_number='OR-0700'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PAYMENT_CREATE' AND target_id IN ('REF-RACE-1','REF-RACE-2')`)).toBe(1);
    // The pre-check cannot see an uncommitted payment: another transaction holds OR-0800 at the
    // property, the route passes its pre-check and waits in the migration 019 trigger; once the
    // holder commits the trigger raises 23505 uq_payment_official_receipt_property, which the
    // route maps to the same 409 (D5), not a 500.
    const holder = await h.fixtures.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number,payment_method)
        SELECT bill_id,'10.00','REF-HOLD-1','OR-0800','cash' FROM bill WHERE bill_number='BILL-OR-A1-6'`);
      const pending = pay(admin, body('BILL-OR-A2', 'REF-HOLD-2', { officialReceiptNumber: 'OR-0800' }));
      for (let i = 0; i < 200 && await count(h.fixtures, `SELECT count(*) AS n FROM pg_locks WHERE locktype='advisory' AND NOT granted`) === 0; i++) {
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      expect(await count(h.fixtures, `SELECT count(*) AS n FROM pg_locks WHERE locktype='advisory' AND NOT granted`)).toBe(1);
      await holder.query('COMMIT');
      const held = await expectProblem(await pending, 409, 'DUPLICATE_RESOURCE');
      expect(held.details).toEqual([{ path: 'officialReceiptNumber', message: 'Already exists' }]);
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment WHERE official_receipt_number='OR-0800'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE target_id='REF-HOLD-2'`)).toBe(0);
  });
});

describe('FR-005 statement names (ADR0029 D13, D14)', () => {
  it('TC-FR-005-APP-05 every statement read carries the property name and the tenant name under the statement scope; a tenant sees only its own', async () => {
    for (const path of ['/v1/statements/BILL-OR-A1-1', '/v1/bills/BILL-OR-A1-1']) {
      const one = await read<Stmt>(path, landlord);
      expect(schemas.Statement.safeParse(one).success).toBe(true);
      expect([one.propertyName, one.tenantName]).toEqual(['Synthetic Sampaloc House', 'Synthetic Ana Reyes']);
    }
    const mine = await read<Stmt>('/v1/statements/BILL-OR-A1-1', tenantOne);
    expect([mine.propertyName, mine.tenantName]).toEqual(['Synthetic Sampaloc House', 'Synthetic Ana Reyes']);
    const myList = await read<Page<Stmt>>('/v1/statements', tenantOne);
    expect(new Set(myList.items.map(s => s.tenantName))).toEqual(new Set(['Synthetic Ana Reyes']));
    expect(JSON.stringify(myList)).not.toMatch(/Ben Cruz|Cora Lim/);
    // Another tenant's statement is the same 404 as an unknown one; nothing about it leaks.
    const other = await expectProblem(await get(h, '/v1/statements/BILL-OR-A2', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    expect(JSON.stringify(other)).not.toContain('Ben Cruz');
    await expectProblem(await get(h, '/v1/statements/BILL-OR-A1-1', { Cookie: landlordB.cookie }), 404, 'NOT_FOUND');
    const all = await read<Page<Stmt>>('/v1/bills?billingCycleId=CYC-OR-A', admin);
    expect(all.items.find(s => s.billNumber === 'BILL-OR-A2')).toMatchObject({ propertyName: 'Synthetic Sampaloc House', tenantName: 'Synthetic Ben Cruz' });
    const b = await read<Page<Stmt>>('/v1/tenants/T-OR-3/statements', landlordB);
    expect(b.items.map(s => [s.billNumber, s.propertyName, s.tenantName])).toEqual([['BILL-OR-B1', 'Synthetic Katipunan House', 'Synthetic Cora Lim']]);
    const history = await read<Page<Stmt>>('/v1/history/billing?tenancyId=TEN-OR-B1', landlordB);
    expect(history.items.map(s => s.tenantName)).toEqual(['Synthetic Cora Lim']);
    // Names are read at request time (D13): a renamed property reads its new name.
    await rows(h.fixtures, `UPDATE property SET property_name='Synthetic Katipunan Residence' WHERE property_code='PROP-OR-B'`);
    expect((await read<Stmt>('/v1/statements/BILL-OR-B1', landlordB)).propertyName).toBe('Synthetic Katipunan Residence');
  });
});

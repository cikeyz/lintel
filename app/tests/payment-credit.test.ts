// FR-003/FR-005 overpayment credit on real PostgreSQL 16 (BR-PAY-06; ADR0021;
// contract 1.3.0; migration 015): an overpayment is 201 with the excess stored
// as credit of the bill's tenancy, consumed oldest first by the tenancy's later
// bills up to their due, shown on statements and payment reads, and seen by the
// deposit apply remaining-due check.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-PC-A only

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-PC-A', 'PROP-PC-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-PC-A', 'U-PC-A');
  await space(h.fixtures, 'PROP-PC-B', 'U-PC-B');
  await tenancy(h.fixtures, 'TEN-PC-1', 'U-PC-A-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-PC-2', 'U-PC-A-R1-B2', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-PC-3', 'U-PC-A-R1-B3', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-PC-B', 'U-PC-B-R1-B1', `'2026-01-01'::date`);
  for (const [n, start, end] of [[1, '2026-07-01', '2026-08-01'], [2, '2026-08-01', '2026-09-01'], [3, '2026-09-01', '2026-10-01']] as const) {
    await cycle(h.fixtures, 'PROP-PC-A', `CYC-PC-A${n}`, start, end, end, end);
  }
  await cycle(h.fixtures, 'PROP-PC-B', 'CYC-PC-B1', '2026-07-01', '2026-08-01', '2026-08-01', '2026-08-05');
  const rent = (amount: string) => [{ key: 'rent', kind: 'rent' as const, description: 'Rent', amount }];
  // TEN-PC-1: three monthly bills; the second exists when the first is overpaid, the third is issued later.
  await bill(h.fixtures, 'BILL-PC-1A', 'CYC-PC-A1', 'TEN-PC-1', '2026-08-01', '2026-08-05', rent('5000.00'));
  await bill(h.fixtures, 'BILL-PC-1B', 'CYC-PC-A2', 'TEN-PC-1', '2026-09-01', '2026-09-05', rent('1000.00'));
  // TEN-PC-2: a neighbour whose bills must never receive TEN-PC-1 credit.
  await bill(h.fixtures, 'BILL-PC-2A', 'CYC-PC-A2', 'TEN-PC-2', '2026-09-01', '2026-09-05', rent('1000.00'));
  // TEN-PC-3: a regular bill and a later final bill with a deposit held.
  await bill(h.fixtures, 'BILL-PC-3R', 'CYC-PC-A1', 'TEN-PC-3', '2026-08-01', '2026-08-05', rent('1000.00'));
  await bill(h.fixtures, 'BILL-PC-3F', 'CYC-PC-A1', 'TEN-PC-3', '2026-08-20', '2026-08-25', rent('2000.00'), 'final');
  await bill(h.fixtures, 'BILL-PC-B', 'CYC-PC-B1', 'TEN-PC-B', '2026-08-01', '2026-08-05', rent('1000.00'));
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-PC-A'] })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

function send(s: Session, path: string, payload: Record<string, unknown>, k: string = randomUUID()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), 'Idempotency-Key': k },
    body: JSON.stringify(payload),
  }));
}
const pay = (s: Session, billNumber: string, transactionReference: string, amountCentavos: number, k?: string) =>
  send(s, '/v1/payments', { billNumber, transactionReference, amountCentavos, currency: 'PHP', paymentMethod: 'cash' }, k);
type Statement = { billNumber: string; billedCentavos: number; paidCentavos: number; balanceCentavos: number; creditAppliedCentavos: number;
  creditForwardedCentavos: number; previousBalanceCentavos: number; totalDueCentavos: number; status: string };
async function statement(billNumber: string): Promise<Statement> {
  const res = await get(h, `/v1/statements/${billNumber}`, { Cookie: landlord.cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as Statement;
}
const money = (s: Statement) => [s.billedCentavos, s.paidCentavos, s.creditForwardedCentavos, s.creditAppliedCentavos, s.balanceCentavos, s.status];

describe('BR-PAY-06 overpayment credit (ADR0021)', () => {
  it('TC-FR-003-APP-25 an overpayment is 201 CREATED: the payment keeps the full amount, the excess is credit, the bill reads 0 and paid; a payment on a fully paid bill is all credit; replay is zero-write; a duplicate reference stays 409 DUPLICATE_RESOURCE first', async () => {
    const k = randomUUID();
    const res = await pay(landlord, 'BILL-PC-B', 'REF-PC-NONE', 100);
    await expectProblem(res, 404, 'NOT_FOUND'); // PROP-PC-B is outside the landlord's grants
    const first = await pay(admin, 'BILL-PC-B', 'REF-PC-B1', 120000, k);
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ resultId: 'REF-PC-B1', resource: 'payment', code: 'CREATED' });
    const [stored] = await rows(h.fixtures, `SELECT p.amount::text AS amount, p.credit_forwarded_amount::text AS credit FROM payment p
      WHERE p.transaction_reference='REF-PC-B1'`);
    expect(stored).toEqual({ amount: '1200.00', credit: '200.00' });
    const [audit] = await rows(h.fixtures, `SELECT after_row FROM audit_log WHERE action='PAYMENT_CREATE' AND target_id='REF-PC-B1'`);
    expect(audit.after_row).toMatchObject({ amountCentavos: 120000, remainingBeforeCentavos: 100000, remainingAfterCentavos: 0, creditCentavos: 20000 });
    const replay = await pay(admin, 'BILL-PC-B', 'REF-PC-B1', 120000, k);
    expect(replay.status).toBe(200);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment p WHERE p.transaction_reference='REF-PC-B1' AND p.credit_forwarded_amount > 0`)).toBe(1);
    // Fully paid bill: the whole amount is carried forward.
    expect((await pay(admin, 'BILL-PC-B', 'REF-PC-B2', 5000)).status).toBe(201);
    const statementB = (await (await get(h, '/v1/statements/BILL-PC-B', { Cookie: admin.cookie })).json()) as Statement;
    expect(money(statementB)).toEqual([100000, 125000, 25000, 0, 0, 'paid']);
    const list = (await (await get(h, '/v1/payments?billId=BILL-PC-B', { Cookie: admin.cookie })).json()) as { items: { transactionReference: string; amountCentavos: number; creditForwardedCentavos: number }[] };
    expect(list.items.map(i => [i.transactionReference, i.amountCentavos, i.creditForwardedCentavos])).toEqual([['REF-PC-B1', 120000, 20000], ['REF-PC-B2', 5000, 5000]]);
    // A taken reference is 409 DUPLICATE_RESOURCE before any amount handling, with no credit written.
    const credits = await count(h.fixtures, 'SELECT count(*) AS n FROM payment WHERE credit_forwarded_amount > 0');
    const dup = await expectProblem(await pay(admin, 'BILL-PC-B', 'REF-PC-B1', 999999), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'transactionReference', message: 'Already exists' }]);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM payment WHERE credit_forwarded_amount > 0')).toBe(credits);
  });

  it('TC-FR-003-APP-26 the tenancy\'s later bills consume the credit oldest first up to their due: an existing next bill at once, a later bill when an adjustment line posts; statements show credit applied and forwarded and the previous balance counts it once; another tenancy gets nothing', async () => {
    // 5000 due, 6500 paid: 1500 credit; BILL-PC-1B (1000) already exists and takes 1000 at once, 500 stays open.
    expect((await pay(landlord, 'BILL-PC-1A', 'REF-PC-1A', 650000)).status).toBe(201);
    expect(money(await statement('BILL-PC-1A'))).toEqual([500000, 650000, 150000, 0, 0, 'paid']);
    const b = await statement('BILL-PC-1B');
    expect(money(b)).toEqual([100000, 0, 0, 100000, 0, 'paid']);
    expect([b.previousBalanceCentavos, b.totalDueCentavos]).toEqual([0, 0]);
    // A later bill of the tenancy is issued; its adjustment line consumes the open 500.
    await bill(h.fixtures, 'BILL-PC-1C', 'CYC-PC-A3', 'TEN-PC-1', '2026-10-01', '2026-10-05', []);
    expect(money(await statement('BILL-PC-1C'))).toEqual([0, 0, 0, 0, 0, 'paid']);
    const adj = await send(landlord, '/v1/bills/BILL-PC-1C/adjustments', { amountCentavos: 80000, currency: 'PHP', reason: 'Synthetic October charge' });
    expect(adj.status).toBe(201);
    const c = await statement('BILL-PC-1C');
    expect(money(c)).toEqual([80000, 0, 0, 50000, 30000, 'partial']);
    expect([c.previousBalanceCentavos, c.totalDueCentavos]).toEqual([0, 30000]);
    const applied = await rows(h.fixtures, `SELECT b.bill_number, a.amount::text AS amount FROM credit_use a JOIN bill b USING(bill_id)
      JOIN payment p USING(payment_id) WHERE a.use_kind='bill_apply' AND p.transaction_reference='REF-PC-1A' ORDER BY a.use_id`);
    expect(applied).toEqual([{ bill_number: 'BILL-PC-1B', amount: '1000.00' }, { bill_number: 'BILL-PC-1C', amount: '500.00' }]);
    // The neighbour tenancy's bill in the same cycle is untouched.
    expect(money(await statement('BILL-PC-2A'))).toEqual([100000, 0, 0, 0, 100000, 'overdue']);
    // Paying the rest of BILL-PC-1C exactly writes no credit.
    expect((await pay(landlord, 'BILL-PC-1C', 'REF-PC-1C', 30000)).status).toBe(201);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment p WHERE p.transaction_reference='REF-PC-1C' AND p.credit_forwarded_amount > 0`)).toBe(0);
    expect((await statement('BILL-PC-1C')).status).toBe('paid');
  });

  it('TC-FR-007-APP-05 a deposit apply reads the credit-aware remaining due of the final bill: above it is 409 ALREADY_PAID with no write, the exact due is 201 and leaves the bill paid', async () => {
    // 1000 regular bill paid with 1700: 700 credit goes to the later final bill (2000), leaving 1300 due.
    expect((await pay(landlord, 'BILL-PC-3R', 'REF-PC-3R', 170000)).status).toBe(201);
    expect(money(await statement('BILL-PC-3F'))).toEqual([200000, 0, 0, 70000, 130000, 'partial']);
    const hold = await send(landlord, '/v1/tenancies/TEN-PC-3/deposit-settlements', { kind: 'deposit_hold', amountCentavos: 400000, currency: 'PHP' });
    expect(hold.status).toBe(201);
    const before = await count(h.fixtures, `SELECT count(*) AS n FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-PC-3'`);
    const over = await expectProblem(await send(landlord, '/v1/tenancies/TEN-PC-3/deposit-settlements',
      { kind: 'deposit_apply', billNumber: 'BILL-PC-3F', amountCentavos: 130001, currency: 'PHP' }), 409, 'ALREADY_PAID');
    expect(over.details).toEqual([{ path: 'amountCentavos', message: 'Exceeds the remaining due' }]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-PC-3'`)).toBe(before);
    expect((await send(landlord, '/v1/tenancies/TEN-PC-3/deposit-settlements',
      { kind: 'deposit_apply', billNumber: 'BILL-PC-3F', amountCentavos: 130000, currency: 'PHP' })).status).toBe(201);
    const f = await statement('BILL-PC-3F');
    expect(money(f)).toEqual([200000, 0, 0, 70000, 0, 'paid']);
  });
});

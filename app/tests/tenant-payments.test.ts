// ADR0034 on real PostgreSQL 16 (contract 1.14.0): a tenant reads the payments
// of its own bills on GET /v1/payments (FR-003, FR-005, FR-008; UC-08;
// BR-STMT-04), with the OR number and method of ADR0029; another tenant's bill
// or stay is the same 404; recording and the payment history stay staff only.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, payment, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let landlord: Session; // PROP-TP-A only
let landlordB: Session; // PROP-TP-B only
let tenantOne: Session; // T-TP-1: an ended stay TEN-TP-1A and an active stay TEN-TP-1B
let tenantTwo: Session; // T-TP-2: stay TEN-TP-2 at the same property
let tenantThree: Session; // T-TP-3: stay TEN-TP-3 at PROP-TP-B, no payment

type Pay = { billNumber: string; transactionReference: string; amountCentavos: number; officialReceiptNumber: string | null; paymentMethod: string | null };
type Page<T> = { items: T[]; total: number };

const rent = { key: 'rent', kind: 'rent' as const, description: 'Rent', amount: '5000.00' };

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-TP-A', 'PROP-TP-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-TP-A', 'U-TP-A');
  await space(h.fixtures, 'PROP-TP-B', 'U-TP-B');
  await tenancy(h.fixtures, 'TEN-TP-1A', 'U-TP-A-R1-B1', `'2026-01-01'::date`, 'T-TP-1', `'2026-06-01'::date`);
  await tenancy(h.fixtures, 'TEN-TP-1B', 'U-TP-A-R1-B2', `'2026-06-01'::date`, 'T-TP-1');
  await tenancy(h.fixtures, 'TEN-TP-2', 'U-TP-A-R1-B3', `'2026-01-01'::date`, 'T-TP-2');
  await tenancy(h.fixtures, 'TEN-TP-3', 'U-TP-B-R1-B1', `'2026-01-01'::date`, 'T-TP-3');
  await cycle(h.fixtures, 'PROP-TP-A', 'CYC-TP-A3', '2026-03-01', '2026-04-01', '2026-04-01', '2026-04-05');
  await cycle(h.fixtures, 'PROP-TP-A', 'CYC-TP-A9', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await cycle(h.fixtures, 'PROP-TP-B', 'CYC-TP-B9', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await bill(h.fixtures, 'BILL-TP-1A', 'CYC-TP-A3', 'TEN-TP-1A', '2026-04-01', '2026-04-05', [rent]);
  await bill(h.fixtures, 'BILL-TP-1B', 'CYC-TP-A9', 'TEN-TP-1B', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-TP-2', 'CYC-TP-A9', 'TEN-TP-2', '2026-10-01', '2026-10-05', [rent]);
  await bill(h.fixtures, 'BILL-TP-3', 'CYC-TP-B9', 'TEN-TP-3', '2026-10-01', '2026-10-05', [rent]);
  // A payment on the ended stay recorded without an OR number or method (ADR0029 D10).
  await payment(h.fixtures, 'BILL-TP-1A', 'REF-TP-LEGACY', '5000.00', '2026-04-03T10:00:00+08:00');
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-TP-A'] })).email);
  h.ip = nextIp();
  landlordB = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-TP-B'] })).email);
  h.ip = nextIp();
  tenantOne = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TP-1' })).email);
  h.ip = nextIp();
  tenantTwo = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TP-2' })).email);
  h.ip = nextIp();
  tenantThree = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TP-3' })).email);
  // Payments recorded by staff through the route, with the ADR0029 facts.
  for (const [billNumber, reference, extra] of [
    ['BILL-TP-1B', 'GCASH-TP-1', { paymentMethod: 'gcash', officialReceiptNumber: 'OR-TP-0001' }],
    ['BILL-TP-1B', 'CASH-TP-2', { paymentMethod: 'cash' }],
    ['BILL-TP-2', 'MAYA-TP-3', { paymentMethod: 'maya', officialReceiptNumber: 'OR-TP-0002' }],
  ] as const) {
    h.ip = nextIp();
    const res = await pay(landlord, { billNumber, transactionReference: reference, amountCentavos: 100000, currency: 'PHP', ...extra });
    if (res.status !== 201) throw new Error(`setup payment ${reference} ${res.status} ${await res.text()}`);
  }
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

function pay(s: Session, body: Record<string, unknown>): Promise<Response> {
  return Promise.resolve(h.app.request('/v1/payments', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), 'Idempotency-Key': randomUUID() },
    body: JSON.stringify(body),
  }));
}
const read = async <T>(path: string, s: Session) => {
  const res = await get(h, path, { Cookie: s.cookie });
  if (res.status !== 200) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return { body: await res.json() as T, headers: res.headers };
};
const facts = (page: Page<Pay>) => page.items.map(p => [p.billNumber, p.transactionReference, p.officialReceiptNumber, p.paymentMethod]);

describe('FR-003 tenant payment read (ADR0034, contract 1.14.0)', () => {
  it('TC-FR-003-APP-38 a tenant reads every payment of its own stays, ended stays included, with the OR number and method; never another tenant\'s', async () => {
    const own = await read<Page<Pay>>('/v1/payments', tenantOne);
    expect(schemas.PaymentPage.safeParse(own.body).success).toBe(true);
    expect(own.body.total).toBe(3);
    expect(own.headers.get('X-Total-Count')).toBe('3');
    expect(facts(own.body)).toEqual([
      ['BILL-TP-1A', 'REF-TP-LEGACY', null, null],
      ['BILL-TP-1B', 'GCASH-TP-1', 'OR-TP-0001', 'gcash'],
      ['BILL-TP-1B', 'CASH-TP-2', null, 'cash'],
    ]);
    expect(own.body.items[1].amountCentavos).toBe(100000);
    const two = await read<Page<Pay>>('/v1/payments', tenantTwo);
    expect(facts(two.body)).toEqual([['BILL-TP-2', 'MAYA-TP-3', 'OR-TP-0002', 'maya']]);
    const three = await read<Page<Pay>>('/v1/payments', tenantThree);
    expect(three.body).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    // The page bounds apply to the tenant as to staff.
    const second = await read<Page<Pay>>('/v1/payments?limit=2&page=2', tenantOne);
    expect(facts(second.body)).toEqual([['BILL-TP-1B', 'CASH-TP-2', null, 'cash']]);
    expect(second.body.total).toBe(3);
  });

  it('TC-FR-003-APP-39 billId and tenancyId resolve only among the tenant\'s own bills and stays; another tenant\'s, another property\'s and an unknown code are the same 404', async () => {
    const byBill = await read<Page<Pay>>('/v1/payments?billId=BILL-TP-1B', tenantOne);
    expect(facts(byBill.body)).toEqual([['BILL-TP-1B', 'GCASH-TP-1', 'OR-TP-0001', 'gcash'], ['BILL-TP-1B', 'CASH-TP-2', null, 'cash']]);
    expect(byBill.headers.get('Link')).toContain('billId=BILL-TP-1B>; rel="first"');
    const ended = await read<Page<Pay>>('/v1/payments?tenancyId=TEN-TP-1A', tenantOne);
    expect(facts(ended.body)).toEqual([['BILL-TP-1A', 'REF-TP-LEGACY', null, null]]);
    const both = await read<Page<Pay>>('/v1/payments?billId=BILL-TP-1B&tenancyId=TEN-TP-1A', tenantOne);
    expect(both.body.total).toBe(0);
    const otherBill = await expectProblem(await get(h, '/v1/payments?billId=BILL-TP-2', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    const otherProperty = await expectProblem(await get(h, '/v1/payments?billId=BILL-TP-3', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/payments?billId=BILL-TP-ZZZ', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    expect({ ...otherBill, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect({ ...otherProperty, instance: '' }).toEqual({ ...unknown, instance: '' });
    const otherStay = await expectProblem(await get(h, '/v1/payments?tenancyId=TEN-TP-2', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    const unknownStay = await expectProblem(await get(h, '/v1/payments?tenancyId=TEN-TP-ZZZ', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    expect({ ...otherStay, instance: '' }).toEqual({ ...unknownStay, instance: '' });
    await expectProblem(await get(h, '/v1/payments?billId=BILL-TP-1B', { Cookie: tenantTwo.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/payments?tenancyId=TEN-TP-1B', { Cookie: tenantThree.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-008-APP-40 recording a payment and the payment history stay staff only; the staff read is unchanged by the tenant role', async () => {
    const before = await rows(h.fixtures, 'SELECT count(*)::int AS n FROM payment');
    await expectProblem(await pay(tenantOne, { billNumber: 'BILL-TP-1B', transactionReference: 'TENANT-TRY-1', amountCentavos: 1000, currency: 'PHP', paymentMethod: 'cash' }), 403, 'FORBIDDEN_ROLE');
    expect(await rows(h.fixtures, 'SELECT count(*)::int AS n FROM payment')).toEqual(before);
    await expectProblem(await get(h, '/v1/history/payments', { Cookie: tenantOne.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/history/payments?tenancyId=TEN-TP-1B', { Cookie: tenantOne.cookie }), 403, 'FORBIDDEN_ROLE');
    const staff = await read<Page<Pay>>('/v1/payments', landlord);
    expect(facts(staff.body)).toEqual([
      ['BILL-TP-1A', 'REF-TP-LEGACY', null, null],
      ['BILL-TP-1B', 'GCASH-TP-1', 'OR-TP-0001', 'gcash'],
      ['BILL-TP-1B', 'CASH-TP-2', null, 'cash'],
      ['BILL-TP-2', 'MAYA-TP-3', 'OR-TP-0002', 'maya'],
    ]);
    expect((await read<Page<Pay>>('/v1/payments', landlordB)).body.total).toBe(0);
    await expectProblem(await get(h, '/v1/payments?billId=BILL-TP-1B', { Cookie: landlordB.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/payments?tenancyId=TEN-TP-1A', { Cookie: landlordB.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/payments'), 401, 'SESSION_INVALID');
  });
});

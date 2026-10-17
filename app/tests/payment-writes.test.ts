// FR-003 payment create on real PostgreSQL 16 (UC-03; BR-PAY-01/02/03;
// ADR0020 D5; FR-024 replay; NFR-SEC-005 payments bucket): partial and
// multiple payments, overpayment 409 ALREADY_PAID with zero writes, duplicate
// transactionReference 409 DUPLICATE_RESOURCE answered first, scope 404 first,
// and concurrent payments serialized on the bill lock.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RATE_LIMITS, RateLimiter } from '../core/rate-limit.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-PW-A only
let tenant: Session;

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-PW-A', 'PROP-PW-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-PW-A', 'U-PW-A');
  await space(h.fixtures, 'PROP-PW-B', 'U-PW-B');
  await tenancy(h.fixtures, 'TEN-PW-1', 'U-PW-A-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-PW-2', 'U-PW-A-R1-B2', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-PW-B', 'U-PW-B-R1-B1', `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-PW-A', 'CYC-PW-A', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await cycle(h.fixtures, 'PROP-PW-B', 'CYC-PW-B', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await cycle(h.fixtures, 'PROP-PW-A', `CYC-PW-A${n}`, `2026-0${n + 1}-01`, `2026-0${n + 2}-01`, `2026-0${n + 2}-01`, `2026-0${n + 2}-05`);
    await bill(h.fixtures, `BILL-PW-${n}`, `CYC-PW-A${n}`, 'TEN-PW-1', `2026-0${n + 2}-01`, `2026-0${n + 2}-05`, [
      { key: 'rent', kind: 'rent', description: 'Rent', amount: '5000.00' },
      { key: 'util', kind: 'adjustment', description: 'Utilities', amount: '550.00' },
    ]);
  }
  await bill(h.fixtures, 'BILL-PW-B', 'CYC-PW-B', 'TEN-PW-B', '2026-10-01', '2026-10-05', [{ key: 'rent', kind: 'rent', description: 'Rent', amount: '5000.00' }]);
  // A final bill with a deposit_apply credit: billed 1000.00, applied 400.00, remaining 600.00.
  await bill(h.fixtures, 'BILL-PW-FINAL', 'CYC-PW-A', 'TEN-PW-2', '2026-10-01', '2026-10-05',
    [{ key: 'rent', kind: 'rent', description: 'Final rent', amount: '1000.00' }], 'final');
  await rows(h.fixtures, `INSERT INTO deposit_settlement(tenancy_id,amount,kind) SELECT tenancy_id,1000,'deposit_hold' FROM tenancy WHERE tenancy_code='TEN-PW-2'`);
  await rows(h.fixtures, `INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind) SELECT t.tenancy_id,b.bill_id,400,'deposit_apply'
    FROM tenancy t, bill b WHERE t.tenancy_code='TEN-PW-2' AND b.bill_number='BILL-PW-FINAL'`);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-PW-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const key = () => randomUUID();
function pay(s: Session, body: Record<string, unknown>, k: string | null = key(), target = h): Promise<Response> {
  return Promise.resolve(target.app.request('/v1/payments', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const body = (billNumber: string, transactionReference: string, amountCentavos: number) => ({ billNumber, transactionReference, amountCentavos, currency: 'PHP' });
const paid = async (billNumber: string) => Number((await rows(h.fixtures,
  `SELECT coalesce(sum(p.amount),0)::text AS s FROM payment p JOIN bill b USING(bill_id) WHERE b.bill_number=$1`, [billNumber]))[0].s);
const paymentRows = () => count(h.fixtures, 'SELECT count(*) AS n FROM payment');
const paymentAudits = () => count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PAYMENT_CREATE'`);

describe('FR-003 payment create (POST /v1/payments)', () => {
  it('TC-FR-003-APP-21 a landlord records two partial payments that reach the full due; each is 201 with audit; replay is zero-write; a changed body is KEY_REUSE', async () => {
    const k = key();
    const res = await pay(landlord, body('BILL-PW-1', 'REF-PW-1A', 300000), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'REF-PW-1A', resource: 'payment', code: 'CREATED' });
    const [row] = await rows(h.fixtures, `SELECT p.amount::text AS amount, b.bill_number FROM payment p JOIN bill b USING(bill_id) WHERE p.transaction_reference='REF-PW-1A'`);
    expect(row).toEqual({ amount: '3000.00', bill_number: 'BILL-PW-1' });
    const audit = (await rows(h.fixtures, `SELECT a.after_row, p.property_code, a.target_id FROM audit_log a JOIN property p ON p.property_id=a.property_id
      WHERE a.action='PAYMENT_CREATE' AND a.target_id='REF-PW-1A'`));
    expect(audit).toHaveLength(1);
    expect(audit[0].property_code).toBe('PROP-PW-A');
    expect(audit[0].after_row).toMatchObject({ billNumber: 'BILL-PW-1', amountCentavos: 300000, remainingBeforeCentavos: 555000, remainingAfterCentavos: 255000 });

    const before = await paymentRows();
    const replay = await pay(landlord, body('BILL-PW-1', 'REF-PW-1A', 300000), k);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: 'REF-PW-1A', resource: 'payment', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await pay(landlord, body('BILL-PW-1', 'REF-PW-1A', 100), k), 422, 'KEY_REUSE');
    expect(await paymentRows()).toBe(before);

    // A second payment settles the rest exactly (BR-PAY-01: multiple payments per bill).
    expect((await pay(admin, body('BILL-PW-1', 'REF-PW-1B', 255000))).status).toBe(201);
    expect(await paid('BILL-PW-1')).toBe(5550);
    const list = await get(h, '/v1/payments?billId=BILL-PW-1', { Cookie: landlord.cookie });
    const items = ((await list.json()) as { items: { transactionReference: string; amountCentavos: number }[] }).items;
    expect(items.map(i => [i.transactionReference, i.amountCentavos])).toEqual([['REF-PW-1A', 300000], ['REF-PW-1B', 255000]]);
  });

  it('TC-FR-003-APP-22 an amount above the remaining due (billed minus payments minus deposit_apply) is 409 ALREADY_PAID on amountCentavos with zero writes, also on a fully paid bill', async () => {
    expect((await pay(landlord, body('BILL-PW-2', 'REF-PW-2A', 500000))).status).toBe(201);
    const before = { rows: await paymentRows(), audits: await paymentAudits() };
    const k = key();
    const over = await expectProblem(await pay(landlord, body('BILL-PW-2', 'REF-PW-2B', 55001), k), 409, 'ALREADY_PAID');
    expect(over.details).toEqual([{ path: 'amountCentavos', message: 'Exceeds the remaining due' }]);
    expect({ rows: await paymentRows(), audits: await paymentAudits() }).toEqual(before);
    // The refused attempt cached nothing: the same key with the exact remaining due succeeds.
    expect((await pay(landlord, body('BILL-PW-2', 'REF-PW-2B', 55000), k)).status).toBe(201);
    expect(await paid('BILL-PW-2')).toBe(5550);
    await expectProblem(await pay(landlord, body('BILL-PW-2', 'REF-PW-2C', 1)), 409, 'ALREADY_PAID');
    // deposit_apply counts as a credit: 1000.00 billed, 400.00 applied.
    await expectProblem(await pay(landlord, body('BILL-PW-FINAL', 'REF-PW-F1', 60001)), 409, 'ALREADY_PAID');
    expect((await pay(landlord, body('BILL-PW-FINAL', 'REF-PW-F1', 60000))).status).toBe(201);
    await expectProblem(await pay(admin, body('BILL-PW-FINAL', 'REF-PW-F2', 1)), 409, 'ALREADY_PAID');
    expect(await paid('BILL-PW-FINAL')).toBe(600);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PAYMENT_CREATE' AND target_id IN ('REF-PW-2C','REF-PW-F2')`)).toBe(0);
  });

  it('TC-FR-003-APP-23 a duplicate transactionReference is 409 DUPLICATE_RESOURCE before the amount check; out-of-scope and unknown bills are 404 first; role and body errors write nothing', async () => {
    expect((await pay(landlord, body('BILL-PW-3', 'REF-PW-3A', 100000))).status).toBe(201);
    const before = await paymentRows();
    for (const amount of [100, 99999999]) {
      const dup = await expectProblem(await pay(landlord, body('BILL-PW-3', 'REF-PW-3A', amount)), 409, 'DUPLICATE_RESOURCE');
      expect(dup.details).toEqual([{ path: 'transactionReference', message: 'Already exists' }]);
      expect(JSON.stringify(dup)).not.toContain('BILL-PW-3');
    }
    // The reference is unique across bills (BR-PAY-02).
    await expectProblem(await pay(admin, body('BILL-PW-5', 'REF-PW-3A', 100)), 409, 'DUPLICATE_RESOURCE');
    // Scope first: a bill outside the landlord's grants is 404 like an unknown bill, even with a taken reference.
    const hidden = await expectProblem(await pay(landlord, body('BILL-PW-B', 'REF-PW-3A', 100)), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await pay(landlord, body('BILL-PW-NONE', 'REF-PW-3A', 100)), 404, 'NOT_FOUND');
    expect(hidden.detail).toBe(unknown.detail);
    await expectProblem(await pay(tenant, body('BILL-PW-3', 'REF-PW-3T', 100)), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await pay(landlord, { ...body('BILL-PW-3', 'REF-PW-3X', 100), currency: 'USD' }), 400, 'INVALID_INPUT');
    await expectProblem(await pay(landlord, body('BILL-PW-3', 'REF-PW-3X', 0)), 400, 'INVALID_INPUT');
    await expectProblem(await pay(landlord, { ...body('BILL-PW-3', 'REF-PW-3X', 100), paidAt: '2026-10-01T00:00:00Z' }), 400, 'INVALID_INPUT');
    await expectProblem(await pay(landlord, body('BILL-PW-3', 'REF-PW-3X', 100), null), 400, 'INVALID_INPUT');
    expect(await paymentRows()).toBe(before);
    // Admin reaches any property.
    expect((await pay(admin, body('BILL-PW-B', 'REF-PW-B1', 100))).status).toBe(201);
  });

  it('TC-FR-003-APP-24 concurrent payments serialize on the bill lock: 3000 + 2550 both commit to 5550; two 3000 payments on 5550 commit one; a concurrent duplicate reference on two bills commits one', async () => {
    const q5 = await Promise.all([pay(landlord, body('BILL-PW-4', 'REF-PW-4A', 300000)), pay(admin, body('BILL-PW-4', 'REF-PW-4B', 255000))]);
    expect(q5.map(r => r.status)).toEqual([201, 201]);
    expect(await paid('BILL-PW-4')).toBe(5550);

    const race = await Promise.all([pay(landlord, body('BILL-PW-6', 'REF-PW-6A', 300000)), pay(admin, body('BILL-PW-6', 'REF-PW-6B', 300000))]);
    expect(race.map(r => r.status).sort()).toEqual([201, 409]);
    const loser = race.find(r => r.status === 409) as Response;
    await expectProblem(loser, 409, 'ALREADY_PAID');
    expect(await paid('BILL-PW-6')).toBe(3000);

    // Two different bills (no shared bill lock): uq_payment_transaction_reference arbitrates.
    const dup = await Promise.all([pay(landlord, body('BILL-PW-5', 'REF-PW-5A', 1000)), pay(admin, body('BILL-PW-6', 'REF-PW-5A', 2000))]);
    expect(dup.map(r => r.status).sort()).toEqual([201, 409]);
    await expectProblem(dup.find(r => r.status === 409) as Response, 409, 'DUPLICATE_RESOURCE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM payment WHERE transaction_reference='REF-PW-5A'`)).toBe(1);
  });
});

describe('NFR-SEC-005 payments bucket', () => {
  it('TC-NFR-SEC-005-APP-12 POST /v1/payments allows 30 per minute per user, then 429 with Retry-After and no write; another user is unaffected; the window resets', async () => {
    expect(RATE_LIMITS.writes).toEqual({ max: 30, windowMs: 60_000 });
    let now = Date.now();
    const local = harness({ limiter: new RateLimiter(() => now) });
    try {
      const l = await login(local, (await createUser(local.fixtures, 'landlord', { grants: ['PROP-PW-A'] })).email);
      for (let i = 0; i < 30; i += 1) await expectProblem(await pay(l, body('BILL-PW-NONE', `REF-PW-RL-${i}`, 1), key(), local), 404, 'NOT_FOUND');
      const before = await paymentRows();
      const limited = await pay(l, body('BILL-PW-3', 'REF-PW-RL-OK', 100), key(), local);
      await expectProblem(limited, 429, 'RATE_LIMITED');
      expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
      expect(await paymentRows()).toBe(before);
      local.ip = nextIp();
      const other = await login(local, (await createUser(local.fixtures, 'admin')).email);
      await expectProblem(await pay(other, body('BILL-PW-NONE', 'REF-PW-RL-X', 1), key(), local), 404, 'NOT_FOUND');
      now += 60_000;
      expect((await pay(l, body('BILL-PW-3', 'REF-PW-RL-OK', 100), key(), local)).status).toBe(201);
    } finally {
      await local.close();
    }
  });
});

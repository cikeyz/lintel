// FR-007/FR-005 leftover credit at move-out on real PostgreSQL 16 (BR-PAY-06;
// ADR0022; contract 1.4.0; migration 016): the close offsets open credit
// against the tenancy's unpaid bills oldest first, the deposit settlement runs
// against what is still owed, and the credit left at the settlement marker is a
// refund owed to the tenant, listed for staff, shown on statements and paid
// out by staff with a transaction reference.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-CRF-A only
let outsider: Session; // PROP-CRF-B only
let tenant: Session; // tenant record of TEN-CRF-1
let tenant2: Session; // tenant record of TEN-CRF-2, same property

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-CRF-A', 'PROP-CRF-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-CRF-A', 'U-CRF-A');
  await tenancy(h.fixtures, 'TEN-CRF-1', 'U-CRF-A-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-CRF-2', 'U-CRF-A-R1-B2', `'2026-01-01'::date`);
  for (const [n, start, end] of [[1, '2026-07-01', '2026-08-01'], [2, '2026-08-01', '2026-09-01'], [3, '2026-09-01', '2026-10-01']] as const) {
    await cycle(h.fixtures, 'PROP-CRF-A', `CYC-CRF-A${n}`, start, end, end, end);
  }
  const rent = (amount: string) => [{ key: 'rent', kind: 'rent' as const, description: 'Rent', amount }];
  // TEN-CRF-1: an unpaid August bill and a September bill that will be overpaid.
  await bill(h.fixtures, 'BILL-CRF-1A', 'CYC-CRF-A1', 'TEN-CRF-1', '2026-08-01', '2026-08-05', rent('5000.00'));
  await bill(h.fixtures, 'BILL-CRF-1B', 'CYC-CRF-A2', 'TEN-CRF-1', '2026-09-01', '2026-09-05', rent('1000.00'));
  // TEN-CRF-2: one regular bill; its credit meets the final bill's closing line.
  await bill(h.fixtures, 'BILL-CRF-2A', 'CYC-CRF-A2', 'TEN-CRF-2', '2026-09-01', '2026-09-05', rent('1000.00'));
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-CRF-A'] })).email);
  h.ip = nextIp();
  outsider = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-CRF-B'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TEN-CRF-1' })).email);
  h.ip = nextIp();
  tenant2 = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TEN-CRF-2' })).email);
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
const pay = (billNumber: string, transactionReference: string, amountCentavos: number) =>
  send(landlord, '/v1/payments', { billNumber, transactionReference, amountCentavos, currency: 'PHP', paymentMethod: 'cash' });
const deposit = (tenancyCode: string, payload: Record<string, unknown>) =>
  send(landlord, `/v1/tenancies/${tenancyCode}/deposit-settlements`, { currency: 'PHP', ...payload });
const payout = (s: Session, refundCode: string, transactionReference: string, k?: string) =>
  send(s, `/v1/credit-refunds/${refundCode}/payout`, { transactionReference }, k);
type Refund = { refundCode: string; tenancyCode: string; amountCentavos: number; currency: string; status: string; transactionReference: string | null; paidAt: string | null; createdAt: string };
async function refunds(tenancyCode: string, s: Session = landlord): Promise<Refund[]> {
  const res = await get(h, `/v1/tenancies/${tenancyCode}/credit-refunds`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = (await res.json()) as { items: Refund[]; total: number };
  expect(schemas.CreditRefundPage.safeParse(body).success).toBe(true);
  expect(body.total).toBe(body.items.length);
  return body.items;
}
type Statement = { billedCentavos: number; paidCentavos: number; creditForwardedCentavos: number; creditAppliedCentavos: number; balanceCentavos: number; status: string; creditRefundOwedCentavos: number; totalDueCentavos: number };
async function statement(billNumber: string, s: Session = landlord): Promise<Statement> {
  const res = await get(h, `/v1/statements/${billNumber}`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as Statement;
}
const money = (s: Statement) => [s.billedCentavos, s.paidCentavos, s.creditForwardedCentavos, s.creditAppliedCentavos, s.balanceCentavos, s.status];

describe('ADR0022 leftover credit at move-out', () => {
  it('TC-FR-007-APP-06 the close offsets open credit against the unpaid earlier bill; the credit left at the settlement marker is a refund owed, listed for staff and the tenant and shown on statements; out-of-scope 404 on the list', async () => {
    // 1000 due, 7000 paid: 6000 credit with no later bill; the earlier 5000 bill stays unpaid while the stay is active (ADR0021 D3).
    expect((await pay('BILL-CRF-1B', 'REF-CRF-1B', 700000)).status).toBe(201);
    expect(money(await statement('BILL-CRF-1A'))).toEqual([500000, 0, 0, 0, 500000, 'overdue']);
    const close = await send(landlord, '/v1/tenancies/TEN-CRF-1/close', { moveOut: '2026-09-30', billingCycleCode: 'CYC-CRF-A3' });
    expect(close.status).toBe(200);
    // ADR0022 D2: offset oldest first; 1000 stays open, no refund before the settlement marker.
    expect(money(await statement('BILL-CRF-1A'))).toEqual([500000, 0, 0, 500000, 0, 'paid']);
    expect(await refunds('TEN-CRF-1')).toEqual([]);
    expect((await statement('BILL-CRF-1A')).creditRefundOwedCentavos).toBe(0);
    // The deposit pot is separate: hold, full refund of the deposit, then the settlement marker.
    expect((await deposit('TEN-CRF-1', { kind: 'deposit_hold', amountCentavos: 200000 })).status).toBe(201);
    expect((await deposit('TEN-CRF-1', { kind: 'refund', amountCentavos: 200000 })).status).toBe(201);
    expect(await refunds('TEN-CRF-1')).toEqual([]);
    expect((await deposit('TEN-CRF-1', { kind: 'settlement', amountCentavos: 0 })).status).toBe(201);
    const [owed] = await refunds('TEN-CRF-1');
    expect(owed).toMatchObject({ refundCode: 'REFUND-TEN-CRF-1-1', tenancyCode: 'TEN-CRF-1', amountCentavos: 100000, currency: 'PHP', status: 'owed', transactionReference: null, paidAt: null });
    // The statement shows the refund owed, outside the balance and the total due.
    const finalBill = 'FINAL-CYC-CRF-A3-TEN-CRF-1';
    const staffView = await statement(finalBill);
    expect([staffView.creditRefundOwedCentavos, staffView.balanceCentavos, staffView.totalDueCentavos]).toEqual([100000, 0, 0]);
    expect((await statement(finalBill, tenant)).creditRefundOwedCentavos).toBe(100000);
    expect((await statement('BILL-CRF-1B', tenant)).creditRefundOwedCentavos).toBe(100000);
    // Contract 1.5.0: the tenant reads its own stay's refunds, the same rows staff read.
    expect(await refunds('TEN-CRF-1', tenant)).toEqual([owed]);
    await expectProblem(await get(h, '/v1/tenancies/TEN-CRF-1/credit-refunds', { Cookie: outsider.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-NOPE/credit-refunds', { Cookie: admin.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-007-APP-07 payout: 201 POSTED makes the refund paid with its reference; replay is zero-write and a changed body is KEY_REUSE; a taken reference is 409 DUPLICATE_RESOURCE first, a paid refund 409 ALREADY_PAID; unknown or out-of-scope 404; tenant 403; a later overpayment is a further refund', async () => {
    await expectProblem(await payout(tenant, 'REFUND-TEN-CRF-1-1', 'RF-CRF-T'), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await payout(outsider, 'REFUND-TEN-CRF-1-1', 'RF-CRF-O'), 404, 'NOT_FOUND');
    await expectProblem(await payout(admin, 'REFUND-NOPE', 'RF-CRF-N'), 404, 'NOT_FOUND');
    const k = randomUUID();
    const first = await payout(landlord, 'REFUND-TEN-CRF-1-1', 'RF-CRF-1', k);
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ resultId: 'REFUND-TEN-CRF-1-1', resource: 'credit_refund_payout', code: 'POSTED' });
    const [paid] = await refunds('TEN-CRF-1');
    expect(paid).toMatchObject({ refundCode: 'REFUND-TEN-CRF-1-1', status: 'paid', transactionReference: 'RF-CRF-1' });
    expect(paid.paidAt).not.toBeNull();
    const [audit] = await rows(h.fixtures, `SELECT before_row, after_row FROM audit_log WHERE action='CREDIT_REFUND_PAYOUT' AND target_id='REFUND-TEN-CRF-1-1'`);
    expect(audit.before_row).toMatchObject({ amountCentavos: 100000, status: 'owed' });
    expect(audit.after_row).toMatchObject({ amountCentavos: 100000, status: 'paid', transactionReference: 'RF-CRF-1' });
    const replay = await payout(landlord, 'REFUND-TEN-CRF-1-1', 'RF-CRF-1', k);
    expect(replay.status).toBe(200);
    expect(await count(h.fixtures, "SELECT count(*) AS n FROM credit_refund_payout p JOIN credit_refund r USING(refund_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-CRF-1'")).toBe(1);
    await expectProblem(await payout(landlord, 'REFUND-TEN-CRF-1-1', 'RF-CRF-OTHER', k), 422, 'KEY_REUSE');
    await expectProblem(await payout(landlord, 'REFUND-TEN-CRF-1-1', 'RF-CRF-AGAIN'), 409, 'ALREADY_PAID');
    expect((await statement('FINAL-CYC-CRF-A3-TEN-CRF-1')).creditRefundOwedCentavos).toBe(0);
    // A later overpayment of the settled, ended tenancy's bill becomes a further refund at once.
    expect((await pay('FINAL-CYC-CRF-A3-TEN-CRF-1', 'REF-CRF-LATE', 30000)).status).toBe(201);
    expect((await refunds('TEN-CRF-1')).map(r => [r.refundCode, r.amountCentavos, r.status])).toEqual([['REFUND-TEN-CRF-1-1', 100000, 'paid'], ['REFUND-TEN-CRF-1-2', 30000, 'owed']]);
    expect((await statement('FINAL-CYC-CRF-A3-TEN-CRF-1', tenant)).creditRefundOwedCentavos).toBe(30000);
    // The reference check comes first: a taken reference on a paid refund is DUPLICATE_RESOURCE, not ALREADY_PAID.
    const dup = await expectProblem(await payout(landlord, 'REFUND-TEN-CRF-1-2', 'RF-CRF-1'), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'transactionReference', message: 'Already exists' }]);
    await expectProblem(await payout(landlord, 'REFUND-TEN-CRF-1-1', 'RF-CRF-1'), 409, 'DUPLICATE_RESOURCE');
    expect(await count(h.fixtures, "SELECT count(*) AS n FROM credit_refund_payout p JOIN credit_refund r USING(refund_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-CRF-1'")).toBe(1);
    expect((await payout(admin, 'REFUND-TEN-CRF-1-2', 'RF-CRF-2')).status).toBe(201);
    expect((await refunds('TEN-CRF-1', admin)).map(r => r.status)).toEqual(['paid', 'paid']);
    expect((await statement('FINAL-CYC-CRF-A3-TEN-CRF-1')).creditRefundOwedCentavos).toBe(0);
  });

  it('TC-FR-007-APP-08 credit reaches the final bill before the deposit: an apply above the credit-aware due is 409 ALREADY_PAID, the exact due is 201, and a settlement with no credit left writes no refund', async () => {
    // 1000 due, 1700 paid: 700 credit, no later bill yet.
    expect((await pay('BILL-CRF-2A', 'REF-CRF-2A', 170000)).status).toBe(201);
    expect((await send(landlord, '/v1/tenancies/TEN-CRF-2/close', { moveOut: '2026-09-30', billingCycleCode: 'CYC-CRF-A3' })).status).toBe(200);
    const finalBill = 'FINAL-CYC-CRF-A3-TEN-CRF-2';
    expect((await send(landlord, `/v1/bills/${finalBill}/adjustments`, { amountCentavos: 150000, currency: 'PHP', reason: 'Synthetic closing charge' })).status).toBe(201);
    expect(money(await statement(finalBill))).toEqual([150000, 0, 0, 70000, 80000, 'partial']);
    expect((await deposit('TEN-CRF-2', { kind: 'deposit_hold', amountCentavos: 400000 })).status).toBe(201);
    await expectProblem(await deposit('TEN-CRF-2', { kind: 'deposit_apply', billNumber: finalBill, amountCentavos: 80001 }), 409, 'ALREADY_PAID');
    expect((await deposit('TEN-CRF-2', { kind: 'deposit_apply', billNumber: finalBill, amountCentavos: 80000 })).status).toBe(201);
    expect((await deposit('TEN-CRF-2', { kind: 'refund', amountCentavos: 320000 })).status).toBe(201);
    expect((await deposit('TEN-CRF-2', { kind: 'settlement', amountCentavos: 0 })).status).toBe(201);
    expect(money(await statement(finalBill))).toEqual([150000, 0, 0, 70000, 0, 'paid']);
    expect(await refunds('TEN-CRF-2')).toEqual([]);
  });
});

describe('contract 1.5.0 tenant credit refund read', () => {
  it('TC-FR-007-APP-09 a tenant reads every credit refund of its own stay, owed and paid with the payout reference and date, the same rows staff read', async () => {
    // After APP-07 both refunds of TEN-CRF-1 are paid; a further late overpayment adds one owed.
    expect((await pay('FINAL-CYC-CRF-A3-TEN-CRF-1', 'REF-CRF-LATE-2', 20000)).status).toBe(201);
    const res = await get(h, '/v1/tenancies/TEN-CRF-1/credit-refunds', { Cookie: tenant.cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Total-Count')).toBe('3');
    const mine = await refunds('TEN-CRF-1', tenant);
    expect(mine.map(r => [r.refundCode, r.amountCentavos, r.status, r.transactionReference])).toEqual([
      ['REFUND-TEN-CRF-1-1', 100000, 'paid', 'RF-CRF-1'], ['REFUND-TEN-CRF-1-2', 30000, 'paid', 'RF-CRF-2'], ['REFUND-TEN-CRF-1-3', 20000, 'owed', null]]);
    expect(mine[0].paidAt).not.toBeNull();
    expect(mine[1].paidAt).not.toBeNull();
    expect(mine[2].paidAt).toBeNull();
    expect(mine).toEqual(await refunds('TEN-CRF-1', landlord));
    // Only public codes and the contract fields reach the tenant: no private key, recorder or tenant identity.
    for (const r of mine) expect(Object.keys(r).sort()).toEqual(['amountCentavos', 'createdAt', 'currency', 'paidAt', 'refundCode', 'status', 'tenancyCode', 'transactionReference']);
    expect((await statement('FINAL-CYC-CRF-A3-TEN-CRF-1', tenant)).creditRefundOwedCentavos).toBe(20000);
    // Paging keeps creation order for the tenant too.
    const second = await get(h, '/v1/tenancies/TEN-CRF-1/credit-refunds?page=2&limit=2', { Cookie: tenant.cookie });
    expect(((await second.json()) as { items: Refund[] }).items.map(r => r.refundCode)).toEqual(['REFUND-TEN-CRF-1-3']);
    // A stay of the tenant's own with no refund is an empty page, not 404.
    expect(await refunds('TEN-CRF-2', tenant2)).toEqual([]);
  });

  it('TC-FR-007-APP-10 scope denial: another tenant\'s stay, an unknown stay and a staff-only payout stay closed to a tenant', async () => {
    const other = await expectProblem(await get(h, '/v1/tenancies/TEN-CRF-1/credit-refunds', { Cookie: tenant2.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/tenancies/TEN-CRF-NOPE/credit-refunds', { Cookie: tenant2.cookie }), 404, 'NOT_FOUND');
    // The hidden stay and the unknown one answer alike: nothing tells the tenant the other stay exists.
    const strip = (p: Record<string, unknown>) => ({ ...p, instance: undefined });
    expect(strip(other)).toEqual(strip(unknown));
    expect(JSON.stringify(other)).not.toContain('REFUND-TEN-CRF-1');
    await expectProblem(await get(h, '/v1/tenancies/TEN-CRF-2/credit-refunds', { Cookie: tenant.cookie }), 404, 'NOT_FOUND');
    // A tenant cannot reach its refunds through a seeded stay of another property either.
    await expectProblem(await get(h, '/v1/tenancies/TEN-1205-01/credit-refunds', { Cookie: tenant.cookie }), 404, 'NOT_FOUND');
    // Staff scope is unchanged: the out-of-scope landlord still gets 404.
    await expectProblem(await get(h, '/v1/tenancies/TEN-CRF-1/credit-refunds', { Cookie: outsider.cookie }), 404, 'NOT_FOUND');
    // The payout stays staff only, for the tenant's own owed refund too, with no write.
    const before = await count(h.fixtures, 'SELECT count(*) AS n FROM credit_refund_payout');
    await expectProblem(await payout(tenant, 'REFUND-TEN-CRF-1-3', 'RF-CRF-T3'), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM credit_refund_payout')).toBe(before);
    expect((await refunds('TEN-CRF-1', tenant)).map(r => r.status)).toEqual(['paid', 'paid', 'owed']);
  });
});

// ADR0038 (contract 1.18.0) unused credit of a stay on real PostgreSQL 16:
// Tenancy.creditBalanceCentavos on GET /v1/tenancies and GET /v1/tenancies/{id}
// and Statement.creditBalanceCentavos on the statement reads are the tenancy's
// payment credit minus credit applied to bills minus credit turned into a refund
// (lintel_credit_open, migration 016), derived on read, outside balance and total
// due; each stay carries only its own credit (ADR0025 D8); a tenant reads it
// only through its own statements (wire-rules.md "Rulings applied in 1.18.0";
// FR-003, FR-005; BR-PAY-06; BR-STMT-04).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-SC-A only
let outsider: Session; // PROP-SC-B only
let tenant: Session; // tenant record of TEN-SC-1
let tenant2: Session; // tenant record of TEN-SC-2, same property

const rent = (amount: string) => [{ key: 'rent', kind: 'rent' as const, description: 'Rent', amount }];

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SC-A', 'PROP-SC-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-SC-A', 'U-SC-A');
  await tenancy(h.fixtures, 'TEN-SC-1', 'U-SC-A-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-SC-2', 'U-SC-A-R1-B2', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-SC-3', 'U-SC-A-R1-B3', `'2026-01-01'::date`);
  // The bed a transfer of TEN-SC-3 moves to.
  await rows(h.fixtures, `INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
    SELECT 'RATE-U-SC-A-R1-B4',u.property_id,b.bed_space_id,1000 FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-SC-A-R1-B4'`);
  for (const [n, start, end] of [[1, '2026-07-01', '2026-08-01'], [2, '2026-08-01', '2026-09-01'], [3, '2026-09-01', '2026-10-01']] as const) {
    await cycle(h.fixtures, 'PROP-SC-A', `CYC-SC-A${n}`, start, end, end, end);
  }
  await bill(h.fixtures, 'BILL-SC-1A', 'CYC-SC-A1', 'TEN-SC-1', '2026-08-01', '2026-08-05', rent('1000.00'));
  await bill(h.fixtures, 'BILL-SC-2A', 'CYC-SC-A1', 'TEN-SC-2', '2026-08-01', '2026-08-05', rent('1000.00'));
  await bill(h.fixtures, 'BILL-SC-3A', 'CYC-SC-A1', 'TEN-SC-3', '2026-08-01', '2026-08-05', rent('1000.00'));
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SC-A'] })).email);
  h.ip = nextIp();
  outsider = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-SC-B'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TEN-SC-1' })).email);
  h.ip = nextIp();
  tenant2 = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TEN-SC-2' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

function send(s: Session, path: string, payload: Record<string, unknown>): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), 'Idempotency-Key': randomUUID() },
    body: JSON.stringify(payload),
  }));
}
const pay = (billNumber: string, transactionReference: string, amountCentavos: number) =>
  send(landlord, '/v1/payments', { billNumber, transactionReference, amountCentavos, currency: 'PHP', paymentMethod: 'cash' });

type Tenancy = { tenancyCode: string; creditBalanceCentavos: number; status: string; transferredToTenancyCode: string | null; transferredFromTenancyCode: string | null };
async function stay(code: string, s: Session = landlord): Promise<Tenancy> {
  const res = await get(h, `/v1/tenancies/${code}`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(schemas.Tenancy.safeParse(body).success).toBe(true);
  return body as Tenancy;
}
async function listed(s: Session = landlord): Promise<Record<string, number>> {
  const res = await get(h, '/v1/tenancies?propertyCode=PROP-SC-A&limit=100', { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = await res.json() as { items: Tenancy[] };
  expect(schemas.TenancyPage.safeParse(body).success).toBe(true);
  return Object.fromEntries(body.items.map(t => [t.tenancyCode, t.creditBalanceCentavos]));
}
type Statement = { balanceCentavos: number; totalDueCentavos: number; creditAppliedCentavos: number; creditForwardedCentavos: number; creditRefundOwedCentavos: number; creditBalanceCentavos: number; status: string };
async function statement(billNumber: string, s: Session = landlord): Promise<Statement> {
  const res = await get(h, `/v1/statements/${billNumber}`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(schemas.Statement.safeParse(body).success).toBe(true);
  return body as Statement;
}
/** The ADR0038 D1 figure computed in SQL straight from migration 016, in centavos. */
async function openCredit(code: string): Promise<number> {
  const [r] = await rows(h.fixtures, `SELECT (coalesce(sum(lintel_credit_open(p.payment_id)),0)*100)::bigint::text AS c
    FROM payment p JOIN bill b USING(bill_id) JOIN tenancy t USING(tenancy_id) WHERE p.credit_forwarded_amount > 0 AND t.tenancy_code=$1`, [code]);
  return Number(r.c);
}

describe('ADR0038 unused credit of a stay', () => {
  it('TC-FR-003-APP-47 creditBalanceCentavos is 0 without credit, the overpaid part after an overpayment, and drops by what a later bill of the stay consumes; it stays outside balance and total due and each stay carries only its own', async () => {
    expect((await stay('TEN-SC-1')).creditBalanceCentavos).toBe(0);
    expect((await statement('BILL-SC-1A')).creditBalanceCentavos).toBe(0);
    // 1000 due, 1600 paid: 600 becomes credit of TEN-SC-1 (ADR0021 D2).
    expect((await pay('BILL-SC-1A', 'REF-SC-1A', 160000)).status).toBe(201);
    expect((await stay('TEN-SC-1')).creditBalanceCentavos).toBe(60000);
    const overpaid = await statement('BILL-SC-1A');
    expect([overpaid.creditForwardedCentavos, overpaid.balanceCentavos, overpaid.totalDueCentavos, overpaid.creditBalanceCentavos, overpaid.status]).toEqual([60000, 0, 0, 60000, 'paid']);
    expect((await stay('TEN-SC-2')).creditBalanceCentavos).toBe(0);
    expect((await statement('BILL-SC-2A')).creditBalanceCentavos).toBe(0);
    // A later bill of the stay consumes 450 of it (credit_item trigger, ADR0021 D3): 150 is left.
    await bill(h.fixtures, 'BILL-SC-1B', 'CYC-SC-A2', 'TEN-SC-1', '2026-09-01', '2026-09-05', rent('450.00'));
    expect((await stay('TEN-SC-1')).creditBalanceCentavos).toBe(15000);
    const consuming = await statement('BILL-SC-1B');
    expect([consuming.creditAppliedCentavos, consuming.balanceCentavos, consuming.totalDueCentavos, consuming.creditBalanceCentavos]).toEqual([45000, 0, 0, 15000]);
    // Every statement of the stay carries the figure at the time of the read.
    expect((await statement('BILL-SC-1A')).creditBalanceCentavos).toBe(15000);
    expect(await listed()).toMatchObject({ 'TEN-SC-1': 15000, 'TEN-SC-2': 0, 'TEN-SC-3': 0 });
    expect(await openCredit('TEN-SC-1')).toBe(15000);
  });

  it('TC-FR-003-APP-48 a tenant reads the figure only on its own statements (another tenant 404, the Tenancy read 403); staff read it under scope (outsider 404)', async () => {
    expect((await statement('BILL-SC-1B', tenant)).creditBalanceCentavos).toBe(15000);
    expect((await statement('BILL-SC-2A', tenant2)).creditBalanceCentavos).toBe(0);
    await expectProblem(await get(h, '/v1/statements/BILL-SC-1B', { Cookie: tenant2.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-SC-1', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/tenancies/TEN-SC-1', { Cookie: outsider.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/statements/BILL-SC-1B', { Cookie: outsider.cookie }), 404, 'NOT_FOUND');
    expect((await stay('TEN-SC-1', admin)).creditBalanceCentavos).toBe(15000);
    expect((await statement('BILL-SC-1B', admin)).creditBalanceCentavos).toBe(15000);
    // The lists carry the same Statement shape: the tenant's own statement list
    // (GET /v1/statements, property_or_self) and the staff bill list (GET /v1/bills,
    // admin and landlord only).
    for (const [path, s] of [['/v1/statements?tenancyId=TEN-SC-1', tenant], ['/v1/bills?tenancyId=TEN-SC-1', landlord]] as const) {
      const res = await get(h, path, { Cookie: s.cookie });
      expect(res.status).toBe(200);
      const page = await res.json() as { items: Statement[] };
      expect(schemas.StatementPage.safeParse(page).success).toBe(true);
      expect(page.items.map(x => x.creditBalanceCentavos)).toEqual([15000, 15000]);
    }
    await expectProblem(await get(h, '/v1/statements?tenancyId=TEN-SC-1', { Cookie: tenant2.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-003-APP-49 credit turned into a refund at the settlement marker leaves the figure (refund owed shown apart), and stays out after the payout', async () => {
    // Close: no bill of TEN-SC-1 has a remaining due, so the 150 stays open (ADR0022 D2).
    expect((await send(landlord, '/v1/tenancies/TEN-SC-1/close', { moveOut: '2026-09-30', billingCycleCode: 'CYC-SC-A3' })).status).toBe(200);
    expect((await stay('TEN-SC-1')).creditBalanceCentavos).toBe(15000);
    // The zero settlement marker on the empty pool turns it into REFUND-TEN-SC-1-1 (ADR0022 D4).
    expect((await send(landlord, '/v1/tenancies/TEN-SC-1/deposit-settlements', { kind: 'settlement', amountCentavos: 0, currency: 'PHP' })).status).toBe(201);
    expect((await stay('TEN-SC-1')).creditBalanceCentavos).toBe(0);
    const owed = await statement('BILL-SC-1B', tenant);
    expect([owed.creditBalanceCentavos, owed.creditRefundOwedCentavos, owed.balanceCentavos, owed.totalDueCentavos]).toEqual([0, 15000, 0, 0]);
    expect((await send(landlord, '/v1/credit-refunds/REFUND-TEN-SC-1-1/payout', { transactionReference: 'RF-SC-1' })).status).toBe(201);
    const paid = await statement('BILL-SC-1B', tenant);
    expect([paid.creditBalanceCentavos, paid.creditRefundOwedCentavos]).toEqual([0, 0]);
    expect(await openCredit('TEN-SC-1')).toBe(0);
  });

  it('TC-FR-003-APP-50 after a transfer the credit stays with the old stay (ADR0025 D8): the old stay shows it, the new stay shows 0, nothing is summed across the pair', async () => {
    expect((await pay('BILL-SC-3A', 'REF-SC-3A', 130000)).status).toBe(201);
    expect((await stay('TEN-SC-3')).creditBalanceCentavos).toBe(30000);
    const moved = await send(landlord, '/v1/tenancies/TEN-SC-3/transfer', {
      tenancyCode: 'TEN-SC-3-T', rateCode: 'RATE-U-SC-A-R1-B4', space: { kind: 'bed', spaceCode: 'U-SC-A-R1-B4' }, transferDate: '2026-09-30',
      expectedMoveOut: null, depositAmountCentavos: 0, currency: 'PHP', billingCycleCode: 'CYC-SC-A3',
    });
    expect(moved.status).toBe(201);
    const old = await stay('TEN-SC-3');
    expect([old.status, old.transferredToTenancyCode, old.creditBalanceCentavos]).toEqual(['ended', 'TEN-SC-3-T', 30000]);
    const fresh = await stay('TEN-SC-3-T');
    expect([fresh.status, fresh.transferredFromTenancyCode, fresh.creditBalanceCentavos]).toEqual(['active', 'TEN-SC-3', 0]);
    expect(await listed()).toMatchObject({ 'TEN-SC-3': 30000, 'TEN-SC-3-T': 0 });
    expect((await statement('BILL-SC-3A')).creditBalanceCentavos).toBe(30000);
    expect(await openCredit('TEN-SC-3')).toBe(30000);
  });
});

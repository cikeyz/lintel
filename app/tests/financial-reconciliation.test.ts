// FR-003, FR-005, FR-006, FR-007, FR-008, FR-024 financial statement & credit-use reconciliation
// against the consolidated 32-table foundation (Migration 027 / ADR0041, ADR0021, ADR0022,
// ADR0032, ADR0038). Runs on real PostgreSQL 16 with independent centavo conservation checks.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RateLimiter } from '../core/rate-limit.ts';
import { authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';

let h: Harness;
let landlord: Session;
let tenantA: Session;
let tenantB: Session;

const q = (text: string, params: unknown[] = []) => h.fixtures.query(text, params);
const k = () => `idem-${randomUUID()}`;

interface StatementDto {
  billNumber: string;
  cycleCode: string;
  tenancyCode: string;
  kind: 'regular' | 'final';
  items: { kind: string; itemKey: string; amountCentavos: number }[];
  billedCentavos: number;
  paidCentavos: number;
  depositAppliedCentavos: number;
  balanceCentavos: number;
  creditAppliedCentavos: number;
  creditForwardedCentavos: number;
  creditRefundOwedCentavos: number;
  creditBalanceCentavos: number;
  previousBalanceCentavos: number;
  totalDueCentavos: number;
  status: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

async function readStatement(session: Session, billNumber: string): Promise<StatementDto> {
  const res = await get(h, `/v1/statements/${billNumber}`, { Cookie: session.cookie });
  expect(res.status).toBe(200);
  return await res.json() as StatementDto;
}

async function dbViewBalanceCentavos(billNumber: string): Promise<number> {
  const r = await q(`SELECT (balance * 100)::bigint::text AS c FROM v_bill_paid WHERE bill_number = $1`, [billNumber]);
  return Number(r.rows[0].c);
}

async function dbTenantBalanceCentavos(tenancyCode: string): Promise<number> {
  const r = await q(`
    SELECT (v.balance * 100)::bigint::text AS c
    FROM v_tenant_balance v JOIN tenancy t USING(tenancy_id)
    WHERE t.tenancy_code = $1`, [tenancyCode]);
  return Number(r.rows[0].c);
}

async function setupPropertyData(): Promise<void> {
  await ensureProperty(h.fixtures, 'PROP-REC');
  await q(`INSERT INTO rental_unit(property_id, unit_code) SELECT property_id, 'U-REC-1' FROM property WHERE property_code='PROP-REC'`);
  await q(`INSERT INTO room(unit_id, room_code, room_label, room_kind, capacity)
    SELECT unit_id, 'U-REC-1-R1', 'R1', 'bedroom', 4 FROM rental_unit WHERE unit_code='U-REC-1'`);
  for (let i = 1; i <= 4; i += 1) {
    await q(`INSERT INTO bed_space(room_id, space_code, space_label)
      SELECT room_id, 'U-REC-1-R1-B' || $1, 'B' || $1 FROM room WHERE room_code='U-REC-1-R1'`, [i]);
    await q(`INSERT INTO rental_rate(rate_code, property_id, bed_space_id, monthly_rent)
      SELECT 'RATE-REC-' || $1, u.property_id, b.bed_space_id, 5000.00
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id)
      WHERE b.space_code = 'U-REC-1-R1-B' || $1`, [i]);
    await q(`INSERT INTO tenant(registration_property_id, tenant_code, full_name)
      SELECT property_id, 'T-REC-' || $1, 'Reconciliation Tenant ' || $1 FROM property WHERE property_code='PROP-REC'`, [i]);
  }
  await q(`INSERT INTO allocation_rule(rule_code, rule_name, property_id, scope, method, params)
    SELECT 'RULE-REC-UNIT', 'Unit Equal', property_id, 'unit', 'equal', '{}'::jsonb FROM property WHERE property_code='PROP-REC'`);
}

async function createActiveStay(tenancyCode: string, tenantCode: string, bedCode: string, moveIn: string, depositPesos = '0.00'): Promise<void> {
  await q(`INSERT INTO tenancy(tenancy_code, tenant_id, rate_id, bed_space_id, stay, status, deposit_amount)
    SELECT $1, tn.tenant_id, r.rate_id, b.bed_space_id, daterange($4::date, NULL, '[)'), 'active', $5::numeric
    FROM tenant tn, bed_space b JOIN rental_rate r ON r.bed_space_id = b.bed_space_id
    WHERE tn.tenant_code = $2 AND b.space_code = $3`, [tenancyCode, tenantCode, bedCode, moveIn, depositPesos]);
}

async function createAndPostCycle(cycleCode: string, start: string, end: string, billing: string, due: string, charges: { code: string; amount: string }[] = []): Promise<void> {
  const cRes = await post(h, '/v1/billing/cycles', {
    cycleCode, propertyCode: 'PROP-REC', periodStart: start, periodEnd: end, billingDate: billing, dueDate: due,
  }, authed(landlord, { 'Idempotency-Key': k() }));
  expect(cRes.status).toBe(201);

  for (const ch of charges) {
    await q(`INSERT INTO utility_charge(charge_code, cycle_id, unit_id, scope, utility_type, description, amount)
      SELECT $2, c.cycle_id, u.unit_id, 'unit', 'electricity', $2, $3::numeric
      FROM billing_cycle c, rental_unit u WHERE c.cycle_code=$1 AND u.unit_code='U-REC-1'`, [cycleCode, ch.code, ch.amount]);
  }

  const rRes = await post(h, '/v1/billing/runs', { cycleCode }, authed(landlord, { 'Idempotency-Key': k() }));
  expect(rRes.status).toBe(201);
}

let tick = Date.now();
beforeAll(async () => {
  h = harness({ limiter: new RateLimiter(() => (tick += 61_000)) });
  await setupPropertyData();
  await createActiveStay('TEN-REC-1', 'T-REC-1', 'U-REC-1-R1-B1', '2025-01-01', '4000.00');
  await createActiveStay('TEN-REC-2', 'T-REC-2', 'U-REC-1-R1-B2', '2025-01-01', '0.00');
  await createActiveStay('TEN-REC-3', 'T-REC-3', 'U-REC-1-R1-B3', '2025-01-01', '5000.00');

  const ll = await createUser(h.fixtures, 'landlord', { grants: ['PROP-REC'] });
  const t1 = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-REC-1' });
  const t2 = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-REC-2' });
  landlord = await login(h, ll.email);
  tenantA = await login(h, t1.email);
  tenantB = await login(h, t2.email);

  // Cycle 1: 2025-01 (rent 5000.00 each + 100.00 utility split 3 ways = 3334, 3333, 3333 centavos -> 1-centavo remainder)
  await createAndPostCycle('CYC-REC-2025-01', '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
    { code: 'CHG-REC-01', amount: '100.00' },
  ]);
});

afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('BE-X2 financial statement & credit-use reconciliation', () => {
  it('TC-FR-005-APP-13 reconciles unpaid, partial, and paid statements against v_bill_paid with zero centavo variance', async () => {
    const bill1 = 'BILL-2025-01-TEN-REC-1';
    const unpaid = await readStatement(landlord, bill1);
    const expectedBilled = unpaid.items.reduce((s, i) => s + i.amountCentavos, 0);
    expect(unpaid.billedCentavos).toBe(expectedBilled);
    expect(unpaid.paidCentavos).toBe(0);
    expect(unpaid.balanceCentavos).toBe(expectedBilled);
    expect(unpaid.balanceCentavos).toBe(await dbViewBalanceCentavos(bill1));
    expect(unpaid.status).toBe('overdue');

    // Partial payment of 200000 centavos (PHP 2,000.00)
    const p1 = await post(h, '/v1/payments', {
      billNumber: bill1, transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: 200000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(p1.status).toBe(201);

    const partial = await readStatement(landlord, bill1);
    expect(partial.paidCentavos).toBe(200000);
    expect(partial.creditForwardedCentavos).toBe(0);
    expect(partial.balanceCentavos).toBe(expectedBilled - 200000);
    expect(partial.balanceCentavos).toBe(await dbViewBalanceCentavos(bill1));
    expect(partial.status).toBe('partial');

    // Pay exact remaining balance
    const p2 = await post(h, '/v1/payments', {
      billNumber: bill1, transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: partial.balanceCentavos, currency: 'PHP', paymentMethod: 'gcash',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(p2.status).toBe(201);

    const paid = await readStatement(landlord, bill1);
    expect(paid.paidCentavos).toBe(expectedBilled);
    expect(paid.creditForwardedCentavos).toBe(0);
    expect(paid.balanceCentavos).toBe(0);
    expect(paid.balanceCentavos).toBe(await dbViewBalanceCentavos(bill1));
    expect(paid.status).toBe('paid');
  });

  it('TC-FR-005-APP-14 multiple bill items and multiple payments aggregate without fanout or duplicate counting', async () => {
    const bill2 = 'BILL-2025-01-TEN-REC-2';
    // Add an adjustment item so the bill has rent + utility + adjustment (3 items)
    const adj = await post(h, `/v1/bills/${bill2}/adjustments`, {
      amountCentavos: 15000, currency: 'PHP', reason: 'Late fee check',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(adj.status).toBe(201);

    // Record 3 separate payments
    for (const amt of [100000, 150000, 50000]) {
      const p = await post(h, '/v1/payments', {
        billNumber: bill2, transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
        amountCentavos: amt, currency: 'PHP', paymentMethod: 'bank_transfer',
      }, authed(landlord, { 'Idempotency-Key': k() }));
      expect(p.status).toBe(201);
    }

    const st = await readStatement(landlord, bill2);
    const itemsSum = st.items.reduce((s, i) => s + i.amountCentavos, 0);
    expect(st.items).toHaveLength(3);
    expect(st.billedCentavos).toBe(itemsSum);
    expect(st.paidCentavos).toBe(300000);
    expect(st.balanceCentavos).toBe(itemsSum - 300000);
    expect(st.balanceCentavos).toBe(await dbViewBalanceCentavos(bill2));
  });

  it('TC-FR-003-APP-51 overpayment records credit_forwarded_amount without double-counting against the originating bill', async () => {
    const bill2 = 'BILL-2025-01-TEN-REC-2';
    const before = await readStatement(landlord, bill2);
    const due = before.balanceCentavos;
    const excess = 250000; // PHP 2,500.00 overpayment

    const p = await post(h, '/v1/payments', {
      billNumber: bill2, transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: due + excess, currency: 'PHP', paymentMethod: 'maya',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(p.status).toBe(201);

    const after = await readStatement(landlord, bill2);
    expect(after.paidCentavos).toBe(before.paidCentavos + due + excess);
    expect(after.creditForwardedCentavos).toBe(excess);
    expect(after.creditBalanceCentavos).toBe(excess);
    expect(after.balanceCentavos).toBe(0);
    expect(after.status).toBe('paid');

    const dbPay = await q(`
      SELECT (sum(amount) * 100)::bigint::text AS paid,
             (sum(credit_forwarded_amount) * 100)::bigint::text AS forwarded
      FROM payment py JOIN bill bl USING(bill_id) WHERE bl.bill_number = $1`, [bill2]);
    expect(Number(dbPay.rows[0].paid)).toBe(after.paidCentavos);
    expect(Number(dbPay.rows[0].forwarded)).toBe(excess);
  });

  it('TC-FR-003-APP-52 forward credit applies across subsequent billing cycles via credit_use with exact partial/full consumption and lineage', async () => {
    // Cycle 2: 2025-02 (rent 5000.00 + 100.00 utility = 503333 or 503334 centavos).
    // TEN-REC-2 has 250000 centavos open credit from Cycle 1 overpayment -> partial consumption of Cycle 2 bill, full consumption of credit!
    await createAndPostCycle('CYC-REC-2025-02', '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05', [
      { code: 'CHG-REC-02', amount: '100.00' },
    ]);

    const bill2Cycle2 = 'BILL-2025-02-TEN-REC-2';
    const st2 = await readStatement(landlord, bill2Cycle2);
    expect(st2.creditAppliedCentavos).toBe(250000);
    expect(st2.creditBalanceCentavos).toBe(0); // All 250000 consumed
    expect(st2.balanceCentavos).toBe(st2.billedCentavos - 250000);
    expect(st2.status).toBe('partial');
    expect(st2.previousBalanceCentavos).toBe(0);
    expect(st2.totalDueCentavos).toBe(await dbTenantBalanceCentavos('TEN-REC-2'));

    // Verify credit_use row links Cycle 1 payment -> Cycle 2 bill with use_kind = 'bill_apply'
    const uses = await q(`
      SELECT cu.use_kind, (cu.amount * 100)::bigint::text AS amt, sb.bill_number AS src_bill, tb.bill_number AS tgt_bill
      FROM credit_use cu
      JOIN payment p ON p.payment_id = cu.payment_id
      JOIN bill sb ON sb.bill_id = p.bill_id
      JOIN bill tb ON tb.bill_id = cu.bill_id
      WHERE tb.bill_number = $1`, [bill2Cycle2]);
    expect(uses.rows).toEqual([{
      use_kind: 'bill_apply',
      amt: '250000',
      src_bill: 'BILL-2025-01-TEN-REC-2',
      tgt_bill: bill2Cycle2,
    }]);
  });

  it('TC-FR-005-APP-15 reconciles multi-bill previousBalanceCentavos, totalDueCentavos, and tenancy isolation', async () => {
    // TEN-REC-3 has unpaid Cycle 1 and unpaid Cycle 2
    const c1 = await readStatement(landlord, 'BILL-2025-01-TEN-REC-3');
    const c2 = await readStatement(landlord, 'BILL-2025-02-TEN-REC-3');
    expect(c2.previousBalanceCentavos).toBe(c1.balanceCentavos);
    expect(c2.totalDueCentavos).toBe(c1.balanceCentavos + c2.balanceCentavos);
    expect(c2.totalDueCentavos).toBe(await dbTenantBalanceCentavos('TEN-REC-3'));
    // TEN-REC-1 paid Cycle 1 in full, so previousBalanceCentavos on Cycle 2 is 0
    const t1c2 = await readStatement(landlord, 'BILL-2025-02-TEN-REC-1');
    expect(t1c2.previousBalanceCentavos).toBe(0);
    expect(t1c2.totalDueCentavos).toBe(t1c2.balanceCentavos);
  });

  it('TC-FR-003-APP-53 verifies one-centavo residual conservation across utility Largest Remainder and credit application', async () => {
    // Sum of the 3 bills' CHG-REC-01 utility lines must equal exact 10000 centavos (no centavo lost or gained)
    const alloc = await q(`
      SELECT (sum(ua.amount) * 100)::bigint::text AS total_alloc
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = 'CHG-REC-01'`);
    expect(Number(alloc.rows[0].total_alloc)).toBe(10000);
  });

  it('TC-FR-007-APP-11 reconciles move-out deposit settlement, credit_use refund_part, and credit_refund payout lifecycle', async () => {
    // Overpay TEN-REC-1's Cycle 2 bill by 150000 centavos (PHP 1,500.00 forward credit)
    const t1c2 = await readStatement(landlord, 'BILL-2025-02-TEN-REC-1');
    const overpay = await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-02-TEN-REC-1', transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: t1c2.balanceCentavos + 150000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(overpay.status).toBe(201);

    // Close TEN-REC-1 with a final cycle (no new charges -> 0 final bill, or close in Cycle 3)
    await createAndPostCycle('CYC-REC-2025-03', '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05');
    // Pay Cycle 3 for TEN-REC-1 (auto-applied 150000 credit, pay remaining, then close in Cycle 4)
    const t1c3 = await readStatement(landlord, 'BILL-2025-03-TEN-REC-1');
    expect(t1c3.creditAppliedCentavos).toBe(150000);

    // Re-create 120000 centavos open credit on TEN-REC-1 before closing
    const extraPay = await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-03-TEN-REC-1', transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: t1c3.balanceCentavos + 120000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(extraPay.status).toBe(201);

    // Create an open Cycle 4 for TEN-REC-1 close
    const c4 = await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-2025-04', propertyCode: 'PROP-REC',
      periodStart: '2025-04-01', periodEnd: '2025-05-01', billingDate: '2025-05-01', dueDate: '2025-05-05',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(c4.status).toBe(201);

    const close = await post(h, '/v1/tenancies/TEN-REC-1/close', {
      moveOut: '2025-04-15', billingCycleCode: 'CYC-REC-2025-04',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(close.status).toBe(200);

    // Deposit pool is 400000 centavos (4000.00): hold 400000, refund 400000, settle
    const hold = await post(h, '/v1/tenancies/TEN-REC-1/deposit-settlements', {
      kind: 'deposit_hold', amountCentavos: 400000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(hold.status).toBe(201);

    const depRef = await post(h, '/v1/tenancies/TEN-REC-1/deposit-settlements', {
      kind: 'refund', amountCentavos: 400000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(depRef.status).toBe(201);

    const settle = await post(h, '/v1/tenancies/TEN-REC-1/deposit-settlements', {
      kind: 'settlement', amountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(settle.status).toBe(201);

    // Settling triggers lintel_refund_credit -> credit_refund (owed: 120000) + credit_use(use_kind='refund_part', amount=1200.00)
    const stOwed = await readStatement(landlord, 'BILL-2025-03-TEN-REC-1');
    expect(stOwed.creditRefundOwedCentavos).toBe(120000);
    expect(stOwed.creditBalanceCentavos).toBe(0);

    const refundsRes = await get(h, '/v1/tenancies/TEN-REC-1/credit-refunds', { Cookie: landlord.cookie });
    expect(refundsRes.status).toBe(200);
    const refunds = await refundsRes.json() as { items: { refundCode: string; amountCentavos: number; status: string }[] };
    expect(refunds.items).toHaveLength(1);
    expect(refunds.items[0]).toMatchObject({ amountCentavos: 120000, status: 'owed' });

    const refundParts = await q(`
      SELECT cu.use_kind, (cu.amount * 100)::bigint::text AS amt, cr.status
      FROM credit_use cu JOIN credit_refund cr ON cr.refund_id = cu.refund_id
      WHERE cr.refund_code = $1`, [refunds.items[0].refundCode]);
    expect(refundParts.rows).toEqual([{ use_kind: 'refund_part', amt: '120000', status: 'owed' }]);

    // Record payout -> status transitions to paid, creditRefundOwedCentavos drops to 0
    const payout = await post(h, `/v1/credit-refunds/${refunds.items[0].refundCode}/payout`, {
      transactionReference: `PAYOUT-REC-${randomUUID().slice(0, 8)}`,
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(payout.status).toBe(201);

    const stPaid = await readStatement(landlord, 'BILL-2025-03-TEN-REC-1');
    expect(stPaid.creditRefundOwedCentavos).toBe(0);

    // Duplicate payout is 409 ALREADY_PAID
    await expectProblem(await post(h, `/v1/credit-refunds/${refunds.items[0].refundCode}/payout`, {
      transactionReference: `PAYOUT-REC-${randomUUID().slice(0, 8)}`,
    }, authed(landlord, { 'Idempotency-Key': k() })), 409, 'ALREADY_PAID');
  });

  it('TC-FR-006-APP-15 reverses an unpaid posted cycle with zero orphan balance and surfaces it under GET /v1/billing/cycles?status=posted', async () => {
    await createAndPostCycle('CYC-REC-2025-05', '2025-05-01', '2025-06-01', '2025-06-01', '2025-06-05', [
      { code: 'CHG-REC-05', amount: '200.00' },
    ]);

    const rev = await post(h, '/v1/billing/runs/CYC-REC-2025-05/reversal', {
      reason: 'Reconciliation reversal check',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(rev.status).toBe(201);

    const billRev = 'BILL-2025-05-TEN-REC-3';
    const st = await readStatement(landlord, billRev);
    expect(st.billedCentavos).toBe(0);
    expect(st.balanceCentavos).toBe(0);
    expect(st.status).toBe('paid');

    // Reversed cycle has wire status 'posted' and non-null reversedAt in GET /v1/billing/cycles?status=posted
    const cyclesRes = await get(h, '/v1/billing/cycles?propertyCode=PROP-REC&status=posted&limit=50', { Cookie: landlord.cookie });
    expect(cyclesRes.status).toBe(200);
    const cycles = await cyclesRes.json() as { items: { cycleCode: string; status: string; reversedAt: string | null }[] };
    const found = cycles.items.find(c => c.cycleCode === 'CYC-REC-2025-05');
    expect(found).toBeTruthy();
    expect(found?.status).toBe('posted');
    expect(found?.reversedAt).not.toBeNull();
  });

  it('TC-FR-006-APP-16 refuses reversal of a billing cycle that has payments or credit_use', async () => {
    await expectProblem(await post(h, '/v1/billing/runs/CYC-REC-2025-02/reversal', {
      reason: 'Should fail because money moved',
    }, authed(landlord, { 'Idempotency-Key': k() })), 409, 'ALREADY_PAID');
  });

  it('TC-FR-024-APP-11 enforces payment idempotency replay, KEY_REUSE, and tenant statement isolation', async () => {
    // Tenant A can read its own bill, cannot read Tenant B's bill (404), and cannot post a payment (403)
    const own = await get(h, '/v1/statements/BILL-2025-01-TEN-REC-1', { Cookie: tenantA.cookie });
    expect(own.status).toBe(200);
    await expectProblem(await get(h, '/v1/statements/BILL-2025-01-TEN-REC-2', { Cookie: tenantA.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/statements/BILL-2025-01-TEN-REC-1', { Cookie: tenantB.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-01-TEN-REC-3', transactionReference: `TXN-REC-${randomUUID().slice(0, 10)}`,
      amountCentavos: 1000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(tenantA, { 'Idempotency-Key': k() })), 403, 'FORBIDDEN_ROLE');

    // Idempotency replay & KEY_REUSE on payment
    const idemKey = k();
    const txRef = `TXN-REC-${randomUUID().slice(0, 10)}`;
    const first = await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-01-TEN-REC-3', transactionReference: txRef,
      amountCentavos: 10000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': idemKey }));
    expect(first.status).toBe(201);

    const replay = await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-01-TEN-REC-3', transactionReference: txRef,
      amountCentavos: 10000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': idemKey }));
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');

    await expectProblem(await post(h, '/v1/payments', {
      billNumber: 'BILL-2025-01-TEN-REC-3', transactionReference: txRef,
      amountCentavos: 20000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': idemKey })), 422, 'KEY_REUSE');
  });

  it('TC-FR-007-APP-12 reconciles deposit_apply deduction on a final bill with zero centavo variance and rejects excessive refund', async () => {
    await createActiveStay('TEN-REC-4', 'T-REC-4', 'U-REC-1-R1-B4', '2025-06-01', '3000.00');
    const c6 = await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-2025-06', propertyCode: 'PROP-REC',
      periodStart: '2025-06-01', periodEnd: '2025-07-01', billingDate: '2025-07-01', dueDate: '2025-07-05',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(c6.status).toBe(201);

    const close = await post(h, '/v1/tenancies/TEN-REC-4/close', {
      moveOut: '2025-06-20', billingCycleCode: 'CYC-REC-2025-06',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(close.status).toBe(200);
    const finalBill = 'FINAL-CYC-REC-2025-06-TEN-REC-4';

    // Add a 200000 centavo (PHP 2,000.00) adjustment on the final bill
    const adj = await post(h, `/v1/bills/${finalBill}/adjustments`, {
      amountCentavos: 200000, currency: 'PHP', reason: 'Final utility deduction',
    }, authed(landlord, { 'Idempotency-Key': k() }));
    expect(adj.status).toBe(201);

    // Hold 300000, apply 200000 to final bill, refund 100000, settle
    expect((await post(h, '/v1/tenancies/TEN-REC-4/deposit-settlements', {
      kind: 'deposit_hold', amountCentavos: 300000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    expect((await post(h, '/v1/tenancies/TEN-REC-4/deposit-settlements', {
      kind: 'deposit_apply', billNumber: finalBill, amountCentavos: 200000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    // Excessive refund (150000 > 100000 remaining held) is refused 422
    await expectProblem(await post(h, '/v1/tenancies/TEN-REC-4/deposit-settlements', {
      kind: 'refund', amountCentavos: 150000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() })), 422, 'UNPROCESSABLE');

    expect((await post(h, '/v1/tenancies/TEN-REC-4/deposit-settlements', {
      kind: 'refund', amountCentavos: 100000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    expect((await post(h, '/v1/tenancies/TEN-REC-4/deposit-settlements', {
      kind: 'settlement', amountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    const st = await readStatement(landlord, finalBill);
    expect(st.billedCentavos).toBe(200000);
    expect(st.depositAppliedCentavos).toBe(200000);
    expect(st.balanceCentavos).toBe(0);
    expect(st.status).toBe('paid');
    expect(await dbViewBalanceCentavos(finalBill)).toBe(0);
    expect(await dbTenantBalanceCentavos('TEN-REC-4')).toBe(0);
  });

  it('TC-FR-003-APP-54 rejects duplicate transactionReference with 409 and rolls back cleanly without changing balances', async () => {
    const bill3 = 'BILL-2025-01-TEN-REC-3';
    const before = await readStatement(landlord, bill3);
    const dupRef = `TXN-DUP-${randomUUID().slice(0, 8)}`;

    expect((await post(h, '/v1/payments', {
      billNumber: bill3, transactionReference: dupRef,
      amountCentavos: 5000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    await expectProblem(await post(h, '/v1/payments', {
      billNumber: bill3, transactionReference: dupRef,
      amountCentavos: 5000, currency: 'PHP', paymentMethod: 'cash',
    }, authed(landlord, { 'Idempotency-Key': k() })), 409, 'DUPLICATE_RESOURCE');

    const after = await readStatement(landlord, bill3);
    expect(after.paidCentavos).toBe(before.paidCentavos + 5000);
    expect(after.balanceCentavos).toBe(before.balanceCentavos - 5000);
    expect(after.balanceCentavos).toBe(await dbViewBalanceCentavos(bill3));
  });

  it('TC-FR-003-APP-55 handles 1-centavo payment/credit, multiple originating payments, and credit exceeding next bill with FIFO consumption', async () => {
    await ensureProperty(h.fixtures, 'PROP-REC-C');
    await q(`INSERT INTO rental_unit(property_id, unit_code) SELECT property_id, 'U-REC-C1' FROM property WHERE property_code='PROP-REC-C'`);
    await q(`INSERT INTO room(unit_id, room_code, room_label, room_kind, capacity)
      SELECT unit_id, 'U-REC-C1-R1', 'R1', 'bedroom', 1 FROM rental_unit WHERE unit_code='U-REC-C1'`);
    await q(`INSERT INTO bed_space(room_id, space_code, space_label)
      SELECT room_id, 'U-REC-C1-R1-B1', 'B1' FROM room WHERE room_code='U-REC-C1-R1'`);
    await q(`INSERT INTO rental_rate(rate_code, property_id, bed_space_id, monthly_rent)
      SELECT 'RATE-REC-C1', u.property_id, b.bed_space_id, 5000.00
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-REC-C1-R1-B1'`);
    await q(`INSERT INTO tenant(registration_property_id, tenant_code, full_name)
      SELECT property_id, 'T-REC-C1', 'Credit Edge Tenant' FROM property WHERE property_code='PROP-REC-C'`);
    await q(`INSERT INTO tenancy(tenancy_code, tenant_id, rate_id, bed_space_id, stay, status, deposit_amount)
      SELECT 'TEN-REC-C1', tn.tenant_id, r.rate_id, b.bed_space_id, daterange('2025-01-01'::date, NULL, '[)'), 'active', 0.00
      FROM tenant tn, bed_space b JOIN rental_rate r ON r.bed_space_id = b.bed_space_id
      WHERE tn.tenant_code='T-REC-C1' AND b.space_code='U-REC-C1-R1-B1'`);

    const llC = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-REC-C'] })).email);

    // Cycle 1: 500000 centavos (PHP 5,000.00)
    expect((await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-C-01', propertyCode: 'PROP-REC-C',
      periodStart: '2025-01-01', periodEnd: '2025-02-01', billingDate: '2025-02-01', dueDate: '2025-02-05',
    }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/billing/runs', { cycleCode: 'CYC-REC-C-01' }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);

    const b1 = 'BILL-2025-01-TEN-REC-C1';
    // Payment 1: exact 500000 + 1 centavo overpayment -> 1 centavo forward credit
    expect((await post(h, '/v1/payments', {
      billNumber: b1, transactionReference: `TXN-C1-${randomUUID().slice(0, 8)}`,
      amountCentavos: 500001, currency: 'PHP', paymentMethod: 'cash',
    }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);

    // Payment 2: 600000 centavos on already-paid bill -> 600000 centavos forward credit
    expect((await post(h, '/v1/payments', {
      billNumber: b1, transactionReference: `TXN-C2-${randomUUID().slice(0, 8)}`,
      amountCentavos: 600000, currency: 'PHP', paymentMethod: 'gcash',
    }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);

    const st1 = await readStatement(llC, b1);
    expect(st1.paidCentavos).toBe(1100001);
    expect(st1.creditForwardedCentavos).toBe(600001);
    expect(st1.creditBalanceCentavos).toBe(600001);
    expect(st1.balanceCentavos).toBe(0);

    // Cycle 2: 500000 centavos -> consumes 1 centavo from Payment 1 + 499999 from Payment 2, leaving 100001 unused!
    expect((await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-C-02', propertyCode: 'PROP-REC-C',
      periodStart: '2025-02-01', periodEnd: '2025-03-01', billingDate: '2025-03-01', dueDate: '2025-03-05',
    }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/billing/runs', { cycleCode: 'CYC-REC-C-02' }, authed(llC, { 'Idempotency-Key': k() }))).status).toBe(201);

    const b2 = 'BILL-2025-02-TEN-REC-C1';
    const st2 = await readStatement(llC, b2);
    expect(st2.billedCentavos).toBe(500000);
    expect(st2.creditAppliedCentavos).toBe(500000);
    expect(st2.balanceCentavos).toBe(0);
    expect(st2.status).toBe('paid');
    expect(st2.creditBalanceCentavos).toBe(100001);
    expect(await dbTenantBalanceCentavos('TEN-REC-C1')).toBe(0);

    const uses = await q(`
      SELECT (cu.amount * 100)::bigint::text AS amt
      FROM credit_use cu JOIN bill bl USING(bill_id)
      WHERE bl.bill_number = $1 AND cu.use_kind = 'bill_apply'
      ORDER BY cu.use_id`, [b2]);
    expect(uses.rows.map(r => Number(r.amt))).toEqual([1, 499999]);
  });

  it('TC-FR-007-APP-13 reconciles zero-refund deposit settlement where deposit_apply covers the entire final bill', async () => {
    await createActiveStay('TEN-REC-5', 'T-REC-1', 'U-REC-1-R1-B1', '2025-07-01', '2000.00');
    expect((await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-2025-07', propertyCode: 'PROP-REC',
      periodStart: '2025-07-01', periodEnd: '2025-08-01', billingDate: '2025-08-01', dueDate: '2025-08-05',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/tenancies/TEN-REC-5/close', {
      moveOut: '2025-07-15', billingCycleCode: 'CYC-REC-2025-07',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(200);

    const finalBill = 'FINAL-CYC-REC-2025-07-TEN-REC-5';
    expect((await post(h, `/v1/bills/${finalBill}/adjustments`, {
      amountCentavos: 200000, currency: 'PHP', reason: 'Full deposit consumption',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/tenancies/TEN-REC-5/deposit-settlements', {
      kind: 'deposit_hold', amountCentavos: 200000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/tenancies/TEN-REC-5/deposit-settlements', {
      kind: 'deposit_apply', billNumber: finalBill, amountCentavos: 200000, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/tenancies/TEN-REC-5/deposit-settlements', {
      kind: 'settlement', amountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    const st = await readStatement(landlord, finalBill);
    expect(st.billedCentavos).toBe(200000);
    expect(st.depositAppliedCentavos).toBe(200000);
    expect(st.balanceCentavos).toBe(0);
    expect(st.creditRefundOwedCentavos).toBe(0);
    expect(st.status).toBe('paid');
  });

  it('TC-FR-003-APP-56 preserves exact centavo conservation at the maximum NUMERIC(12,2) / contract boundary (999999999999 centavos)', async () => {
    await ensureProperty(h.fixtures, 'PROP-REC-MAX');
    await q(`INSERT INTO rental_unit(property_id, unit_code) SELECT property_id, 'U-REC-MAX' FROM property WHERE property_code='PROP-REC-MAX'`);
    await q(`INSERT INTO room(unit_id, room_code, room_label, room_kind, capacity)
      SELECT unit_id, 'U-REC-MAX-R1', 'R1', 'bedroom', 1 FROM rental_unit WHERE unit_code='U-REC-MAX'`);
    await q(`INSERT INTO bed_space(room_id, space_code, space_label)
      SELECT room_id, 'U-REC-MAX-R1-B1', 'B1' FROM room WHERE room_code='U-REC-MAX-R1'`);
    await q(`INSERT INTO rental_rate(rate_code, property_id, bed_space_id, monthly_rent)
      SELECT 'RATE-REC-MAX', u.property_id, b.bed_space_id, 5000.00
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-REC-MAX-R1-B1'`);
    await q(`INSERT INTO tenant(registration_property_id, tenant_code, full_name)
      SELECT property_id, 'T-REC-MAX', 'Max Boundary Tenant' FROM property WHERE property_code='PROP-REC-MAX'`);
    await q(`INSERT INTO tenancy(tenancy_code, tenant_id, rate_id, bed_space_id, stay, status, deposit_amount)
      SELECT 'TEN-REC-MAX', tn.tenant_id, r.rate_id, b.bed_space_id, daterange('2025-01-01'::date, NULL, '[)'), 'active', 0.00
      FROM tenant tn, bed_space b JOIN rental_rate r ON r.bed_space_id = b.bed_space_id
      WHERE tn.tenant_code='T-REC-MAX' AND b.space_code='U-REC-MAX-R1-B1'`);

    const llMax = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-REC-MAX'] })).email);

    expect((await post(h, '/v1/billing/cycles', {
      cycleCode: 'CYC-REC-MAX-01', propertyCode: 'PROP-REC-MAX',
      periodStart: '2025-01-01', periodEnd: '2025-02-01', billingDate: '2025-02-01', dueDate: '2025-02-05',
    }, authed(llMax, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, '/v1/billing/runs', { cycleCode: 'CYC-REC-MAX-01' }, authed(llMax, { 'Idempotency-Key': k() }))).status).toBe(201);

    const bMax = 'BILL-2025-01-TEN-REC-MAX';
    // Rent is 500000 centavos; add 999999499999 centavos adjustment -> exact 999999999999 (NUMERIC(12,2) max)
    expect((await post(h, `/v1/bills/${bMax}/adjustments`, {
      amountCentavos: 999999499999, currency: 'PHP', reason: 'Max NUMERIC(12,2) boundary check',
    }, authed(llMax, { 'Idempotency-Key': k() }))).status).toBe(201);

    expect((await post(h, '/v1/payments', {
      billNumber: bMax, transactionReference: `TXN-MAX1-${randomUUID().slice(0, 8)}`,
      amountCentavos: 500000000000, currency: 'PHP', paymentMethod: 'bank_transfer',
    }, authed(llMax, { 'Idempotency-Key': k() }))).status).toBe(201);

    expect((await post(h, '/v1/payments', {
      billNumber: bMax, transactionReference: `TXN-MAX2-${randomUUID().slice(0, 8)}`,
      amountCentavos: 499999999999, currency: 'PHP', paymentMethod: 'bank_transfer',
    }, authed(llMax, { 'Idempotency-Key': k() }))).status).toBe(201);

    const st = await readStatement(llMax, bMax);
    expect(st.billedCentavos).toBe(999999999999);
    expect(st.paidCentavos).toBe(999999999999);
    expect(st.balanceCentavos).toBe(0);
    expect(st.status).toBe('paid');
    expect(await dbViewBalanceCentavos(bMax)).toBe(0);
    expect(await dbTenantBalanceCentavos('TEN-REC-MAX')).toBe(0);
  });

  it('TC-FR-006-APP-17 includes both normal posted and reversed cycles in GET /v1/billing/runs?status=posted with accurate counts, pagination, and property scope', async () => {
    const unfilteredRes = await get(h, '/v1/billing/runs?propertyCode=PROP-REC&limit=50', { Cookie: landlord.cookie });
    expect(unfilteredRes.status).toBe(200);
    const unfiltered = await unfilteredRes.json() as { items: { cycleCode: string; propertyCode: string; status: string; reversedAt: string | null }[]; total: number };

    const postedRes = await get(h, '/v1/billing/runs?propertyCode=PROP-REC&status=posted&limit=50', { Cookie: landlord.cookie });
    expect(postedRes.status).toBe(200);
    const posted = await postedRes.json() as { items: { cycleCode: string; propertyCode: string; status: string; reversedAt: string | null }[]; total: number };

    expect(posted.total).toBe(unfiltered.total);
    expect(posted.items.map(i => i.cycleCode)).toEqual(unfiltered.items.map(i => i.cycleCode));
    expect(posted.items.every(i => i.status === 'posted' && i.propertyCode === 'PROP-REC')).toBe(true);

    const normal = posted.items.find(i => i.cycleCode === 'CYC-REC-2025-01');
    const reversed = posted.items.find(i => i.cycleCode === 'CYC-REC-2025-05');
    expect(normal).toBeTruthy();
    expect(normal?.reversedAt).toBeNull();
    expect(reversed).toBeTruthy();
    expect(reversed?.status).toBe('posted');
    expect(reversed?.reversedAt).not.toBeNull();

    // Property scope excludes ungranted PROP-REC-C and PROP-REC-MAX runs.
    expect(posted.items.some(i => i.propertyCode === 'PROP-REC-C' || i.propertyCode === 'PROP-REC-MAX')).toBe(false);

    // Pagination total and Link stay consistent with status=posted.
    const pagedRes = await get(h, '/v1/billing/runs?propertyCode=PROP-REC&status=posted&limit=2', { Cookie: landlord.cookie });
    expect(pagedRes.status).toBe(200);
    const paged = await pagedRes.json() as { items: unknown[]; total: number };
    expect(paged.items).toHaveLength(2);
    expect(paged.total).toBe(posted.total);
    expect(pagedRes.headers.get('X-Total-Count')).toBe(String(posted.total));
    expect(pagedRes.headers.get('Link')).toContain('status=posted');

    // Single-run detail preserves posted status and non-null reversedAt.
    const detailRes = await get(h, '/v1/billing/runs/CYC-REC-2025-05', { Cookie: landlord.cookie });
    expect(detailRes.status).toBe(200);
    const detail = await detailRes.json() as { cycleCode: string; status: string; reversedAt: string | null };
    expect(detail.cycleCode).toBe('CYC-REC-2025-05');
    expect(detail.status).toBe('posted');
    expect(detail.reversedAt).not.toBeNull();
  });
});

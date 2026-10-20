// FR-002/FR-003/FR-004/FR-005 Lintel Ledger rate, rule, cycle, charge,
// allocation and payment reads on real PostgreSQL 16 (FR-008 scope; SR-10,
// wire-rules.md). The core1205 fixture supplies the golden September cycle.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-BL-A only
let core: Session; // PROP-001 only
let tenant: Session;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Row = Record<string, unknown>;

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-BL-A', 'PROP-BL-B']) await ensureProperty(h.fixtures, code);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-BL-A1' FROM property WHERE property_code='PROP-BL-A'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-BL-A1-1','Shared','bedroom',2 FROM rental_unit WHERE unit_code='U-BL-A1'`);
  await q(`INSERT INTO rental_rate(rate_code,property_id,room_id,monthly_rent) SELECT 'RATE-BL-ROOM',u.property_id,r.room_id,3250.75 FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code='R-BL-A1-1'`);
  await q(`INSERT INTO rental_rate(rate_code,property_id,unit_id,monthly_rent,is_active) SELECT 'RATE-BL-UNIT',property_id,unit_id,0,false FROM rental_unit WHERE unit_code='U-BL-A1'`);
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT 'T-BL-1',property_id,'Synthetic billing tenant' FROM property WHERE property_code='PROP-BL-A'`);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,room_id,stay)
    SELECT 'TEN-BL-1',t.tenant_id,rr.rate_id,rr.room_id,daterange(date_trunc('month',current_date)::date,NULL,'[)')
    FROM tenant t, rental_rate rr WHERE t.tenant_code='T-BL-1' AND rr.rate_code='RATE-BL-ROOM'`);
  await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
    SELECT property_id,'CYC-BL-A',date_trunc('month',current_date)::date,(date_trunc('month',current_date)+interval '1 month')::date,current_date,current_date+10
    FROM property WHERE property_code='PROP-BL-A'`);
  await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
    SELECT property_id,'CYC-BL-B','2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property WHERE property_code='PROP-BL-B'`);
  await q(`INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type,params)
    SELECT 'RULE-BL-FIX','Synthetic fixed individual',u.property_id,u.unit_id,'individual','fixed','internet','{"fixedShares":[{"tenancyCode":"TEN-BL-1","pctBasisPoints":6050}]}'::jsonb
    FROM rental_unit u WHERE u.unit_code='U-BL-A1'`);
  await q(`INSERT INTO utility_charge(charge_code,cycle_id,unit_id,tenancy_id,scope,utility_type,description,amount)
    SELECT 'CHG-BL-IND',c.cycle_id,u.unit_id,t.tenancy_id,'individual','internet','Synthetic internet share',414.46
    FROM billing_cycle c, rental_unit u, tenancy t WHERE c.cycle_code='CYC-BL-A' AND u.unit_code='U-BL-A1' AND t.tenancy_code='TEN-BL-1'`);
  await q(`INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,fixed_amount,fixed_pct)
    SELECT c.charge_id,t.tenancy_id,r.rule_id,414.46,414.46,60.50 FROM utility_charge c, tenancy t, allocation_rule r
    WHERE c.charge_code='CHG-BL-IND' AND t.tenancy_code='TEN-BL-1' AND r.rule_code='RULE-BL-FIX'`);
  // Two partial payments on a golden September bill: 4000 + 1366.67 due on BILL-TEN-1205-01.
  await q(`INSERT INTO payment(bill_id,amount,transaction_reference,paid_at) SELECT bill_id,2000.25,'TXN-BL-001','2026-10-02T10:00:00+08:00' FROM bill WHERE bill_number='BILL-TEN-1205-01'`);
  await q(`INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,100,'TXN-BL-002' FROM bill WHERE bill_number='BILL-TEN-1205-01'`);
  await q(`INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,50,'TXN-BL-003' FROM bill WHERE bill_number='BILL-TEN-1205-02'`);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-BL-A'] })).email);
  h.ip = nextIp();
  core = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-001'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-002 rental rate reads', () => {
  it('TC-FR-002-APP-11 rates list by property scope with the pinned space leg, rent in centavos and active flag; detail is 404 out of scope', async () => {
    const res = await get(h, '/v1/rental-rates', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Row>;
    expect(schemas.RatePage.safeParse(body).success).toBe(true);
    expect(body.items.map(({ createdAt, ...r }) => r)).toEqual([
      { rateCode: 'RATE-BL-ROOM', propertyCode: 'PROP-BL-A', space: { kind: 'room', roomCode: 'R-BL-A1-1' }, monthlyRentCentavos: 325075, currency: 'PHP', isActive: true },
      { rateCode: 'RATE-BL-UNIT', propertyCode: 'PROP-BL-A', space: { kind: 'unit', unitCode: 'U-BL-A1' }, monthlyRentCentavos: 0, currency: 'PHP', isActive: false },
    ]);
    const golden = await (await get(h, '/v1/rental-rates?propertyCode=PROP-001&limit=1', { Cookie: core.cookie })).json() as Page<Row>;
    expect(golden.total).toBe(6);
    const [first] = await q(`SELECT rate_code FROM rental_rate r JOIN property p USING(property_id) WHERE p.property_code='PROP-001' ORDER BY r.created_at, r.rate_id LIMIT 1`);
    expect(golden.items[0]).toMatchObject({ rateCode: first.rate_code, space: { kind: 'bed', spaceCode: (first.rate_code as string).slice(5) }, monthlyRentCentavos: 400000 });
    expect((await (await get(h, '/v1/rental-rates?propertyCode=PROP-001', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    const one = await get(h, '/v1/rental-rates/RATE-BL-ROOM', { Cookie: landlord.cookie });
    expect(schemas.Rate.safeParse(await one.json()).success).toBe(true);
    const hidden = await expectProblem(await get(h, '/v1/rental-rates/RATE-U-1205-BR1-B1', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/rental-rates/RATE-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await get(h, '/v1/rental-rates', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-004 allocation rule reads', () => {
  it('TC-FR-004-APP-01 rules list by property scope with scope, method, utility type, stored params and active flag', async () => {
    const res = await get(h, '/v1/allocation-rules', { Cookie: core.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.AllocationRulePage.safeParse(body).success).toBe(true);
    // Seeded in one statement: equal created_at, so the rule_id tiebreak orders them.
    const order = (await q(`SELECT rule_code FROM allocation_rule r JOIN property p USING(property_id) WHERE p.property_code='PROP-001' ORDER BY r.created_at, r.rule_id`)).map(r => r.rule_code);
    expect(body.items.map(r => r.ruleCode)).toEqual(order);
    expect(body.items.map(r => [r.ruleCode, r.scope, r.method, r.unitCode, r.utilityType, r.isActive]).sort()).toEqual([
      ['RULE-INDIVIDUAL', 'individual', 'equal', null, null, true], ['RULE-ROOM', 'room', 'equal', null, null, true], ['RULE-UNIT', 'unit', 'equal', null, null, true]]);
    expect(body.items.every(r => JSON.stringify(r.params) === '{}')).toBe(true);
    const fix = await (await get(h, '/v1/allocation-rules/RULE-BL-FIX', { Cookie: landlord.cookie })).json() as Row;
    expect(schemas.AllocationRule.safeParse(fix).success).toBe(true);
    expect(fix).toMatchObject({ ruleName: 'Synthetic fixed individual', propertyCode: 'PROP-BL-A', unitCode: 'U-BL-A1', scope: 'individual', method: 'fixed', utilityType: 'internet',
      params: { fixedShares: [{ tenancyCode: 'TEN-BL-1', pctBasisPoints: 6050 }] } });
    await expectProblem(await get(h, '/v1/allocation-rules/RULE-UNIT', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/allocation-rules?propertyCode=x', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-003 billing cycle reads', () => {
  it('TC-FR-003-APP-01 cycles list by property scope with period, billing and due dates and status, filtered by propertyCode and status', async () => {
    const res = await get(h, '/v1/billing/cycles', { Cookie: core.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.BillingCyclePage.safeParse(body).success).toBe(true);
    expect(body.items.map(({ createdAt, ...r }) => r)).toEqual([
      { cycleCode: 'CYC-2026-09', propertyCode: 'PROP-001', periodStart: '2026-09-01', periodEnd: '2026-10-01', billingDate: '2026-10-01', dueDate: '2026-10-05', status: 'posted', reversedAt: null }]);
    // Other suites share the clone and may add open cycles; keep this file's own.
    const all = await (await get(h, '/v1/billing/cycles?status=open&limit=100', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(all.items.map(i => i.cycleCode).filter(c => (c as string).startsWith('CYC-BL-'))).toEqual(['CYC-BL-A', 'CYC-BL-B']);
    const mine = await get(h, '/v1/billing/cycles?status=open', { Cookie: landlord.cookie });
    expect(((await mine.json()) as Page<Row>).items.map(i => i.cycleCode)).toEqual(['CYC-BL-A']);
    expect(mine.headers.get('Link')).toContain('status=open>; rel="first"');
    expect((await (await get(h, '/v1/billing/cycles?propertyCode=PROP-BL-B', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    await expectProblem(await get(h, '/v1/billing/cycles?status=locked', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/billing/cycles', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-004/FR-005 utility charge and allocation reads', () => {
  it("TC-FR-004-APP-02 charges list with the unit, room and individual targets and amounts in centavos; billingCycleId resolves under scope and keeps only that cycle's charges on an all-property read", async () => {
    const res = await get(h, '/v1/utility-charges?billingCycleId=CYC-2026-09', { Cookie: core.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.UtilityChargePage.safeParse(body).success).toBe(true);
    const order = (await q(`SELECT charge_code FROM utility_charge c JOIN billing_cycle b USING(cycle_id) WHERE b.cycle_code='CYC-2026-09' ORDER BY c.created_at, c.charge_id`)).map(r => r.charge_code);
    expect(body.items.map(i => i.chargeCode)).toEqual(order);
    expect(Object.fromEntries(body.items.map(i => [i.chargeCode, i.amountCentavos]))).toEqual({
      'CHG-EL-COMMON': 300000, 'CHG-AC-BR1': 240000, 'CHG-AC-BR2': 90000, 'CHG-WA-UNIT': 120000, 'CHG-NET-UNIT': 150000 });
    // Other test files share this clone and run in no fixed order, so other cycles may hold any
    // charges. This file's CHG-BL-IND is always one; the admin read sees every property, so only
    // the cycle filter keeps the list to the five CYC-2026-09 charges.
    const [others] = await q(`SELECT count(*)::int AS n FROM utility_charge c JOIN billing_cycle b USING(cycle_id) WHERE b.cycle_code<>'CYC-2026-09'`);
    expect(others.n).toBeGreaterThan(0);
    const all = await (await get(h, '/v1/utility-charges?billingCycleId=CYC-2026-09&limit=100', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(all.total).toBe(5);
    expect(all.items.map(i => i.chargeCode)).toEqual(order);
    expect(all.items.every(i => i.cycleCode === 'CYC-2026-09')).toBe(true);
    expect(body.items.find(i => i.chargeCode === 'CHG-EL-COMMON')?.target).toEqual({ scope: 'unit', unitCode: 'U-1205' });
    expect(body.items.find(i => i.chargeCode === 'CHG-AC-BR1')?.target).toEqual({ scope: 'room', unitCode: 'U-1205', roomCode: 'U-1205-BR1' });
    const ind = await (await get(h, '/v1/utility-charges', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(ind.items).toHaveLength(1);
    expect(ind.items[0]).toMatchObject({ chargeCode: 'CHG-BL-IND', cycleCode: 'CYC-BL-A', target: { scope: 'individual', unitCode: 'U-BL-A1', tenancyCode: 'TEN-BL-1' }, utilityType: 'internet', amountCentavos: 41446 });
    const hidden = await expectProblem(await get(h, '/v1/utility-charges?billingCycleId=CYC-2026-09', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/utility-charges?billingCycleId=CYC-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
  });

  it('TC-FR-005-APP-01 allocations of a charge carry tenancy, rule, method, centavo amount and the stored rule inputs', async () => {
    const res = await get(h, '/v1/utility-charges/CHG-EL-COMMON/allocations', { Cookie: core.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.AllocationPage.safeParse(body).success).toBe(true);
    expect(body.total).toBe(6);
    expect(body.items.map(i => i.amountCentavos)).toEqual([50000, 50000, 50000, 50000, 50000, 50000]);
    expect(body.items.reduce((s, i) => s + (i.amountCentavos as number), 0)).toBe(300000);
    expect(body.items[0]).toMatchObject({ chargeCode: 'CHG-EL-COMMON', ruleCode: 'RULE-UNIT', method: 'equal', currency: 'PHP',
      inputs: { occupantCount: 6, daysPresent: null, daysTotal: null, fixedAmountCentavos: null, fixedPctBasisPoints: null } });
    const br1 = await (await get(h, '/v1/utility-charges/CHG-AC-BR1/allocations', { Cookie: core.cookie })).json() as Page<Row>;
    expect(br1.items.map(i => [i.tenancyCode, i.amountCentavos]).sort()).toEqual([['TEN-1205-01', 60000], ['TEN-1205-02', 60000], ['TEN-1205-03', 60000], ['TEN-1205-04', 60000]]);
    const fixed = await (await get(h, '/v1/utility-charges/CHG-BL-IND/allocations', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(fixed.items).toEqual([{ chargeCode: 'CHG-BL-IND', tenancyCode: 'TEN-BL-1', ruleCode: 'RULE-BL-FIX', method: 'fixed', amountCentavos: 41446, currency: 'PHP',
      inputs: { occupantCount: null, daysPresent: null, daysTotal: null, fixedAmountCentavos: 41446, fixedPctBasisPoints: 6050 } }]);
    await expectProblem(await get(h, '/v1/utility-charges/CHG-EL-COMMON/allocations', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/utility-charges/CHG-EL-COMMON/allocations', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-003 payment reads', () => {
  it('TC-FR-003-APP-02 payments list by scope with bill number, unique reference, centavo amount and paid time; billId and tenancyId resolve under scope', async () => {
    const res = await get(h, '/v1/payments', { Cookie: core.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.PaymentPage.safeParse(body).success).toBe(true);
    expect(body.items.map(({ createdAt, paidAt, ...r }) => r)).toEqual([
      { billNumber: 'BILL-TEN-1205-01', transactionReference: 'TXN-BL-001', amountCentavos: 200025, creditForwardedCentavos: 0, currency: 'PHP', officialReceiptNumber: null, paymentMethod: null },
      { billNumber: 'BILL-TEN-1205-01', transactionReference: 'TXN-BL-002', amountCentavos: 10000, creditForwardedCentavos: 0, currency: 'PHP', officialReceiptNumber: null, paymentMethod: null },
      { billNumber: 'BILL-TEN-1205-02', transactionReference: 'TXN-BL-003', amountCentavos: 5000, creditForwardedCentavos: 0, currency: 'PHP', officialReceiptNumber: null, paymentMethod: null }]);
    expect(body.items[0].paidAt).toBe('2026-10-02T02:00:00.000Z');
    const byBill = await get(h, '/v1/payments?billId=BILL-TEN-1205-02', { Cookie: core.cookie });
    expect(((await byBill.json()) as Page<Row>).items.map(i => i.transactionReference)).toEqual(['TXN-BL-003']);
    expect(byBill.headers.get('Link')).toContain('billId=BILL-TEN-1205-02>; rel="first"');
    const byTenancy = await (await get(h, '/v1/payments?tenancyId=TEN-1205-01', { Cookie: core.cookie })).json() as Page<Row>;
    expect(byTenancy.total).toBe(2);
    expect((await (await get(h, '/v1/payments', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    const hidden = await expectProblem(await get(h, '/v1/payments?billId=BILL-TEN-1205-01', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/payments?billId=BILL-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await get(h, '/v1/payments?tenancyId=TEN-1205-01', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    // Contract 1.14.0 (ADR0034 D3): a tenant reads only payments of its own bills. The session's tenant is the
    // golden tenant of TEN-1205-01, so it reads exactly that stay's payments.
    const own = await (await get(h, '/v1/payments', { Cookie: tenant.cookie })).json() as Page<Row>;
    expect(own).toEqual(byTenancy);
    await expectProblem(await get(h, '/v1/payments?billId=BILL-TEN-1205-02', { Cookie: tenant.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/payments'), 401, 'SESSION_INVALID');
  });

  it('TC-FR-003-APP-03 a revoked grant removes rates, rules, cycles, charges and payments from the next read on the existing session', async () => {
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-001'] });
    const s = await login(h, user.email);
    expect((await (await get(h, '/v1/payments', { Cookie: s.cookie })).json() as Page<Row>).total).toBe(3);
    await h.fixtures.query('DELETE FROM user_property_access WHERE user_id=$1', [user.id]);
    for (const path of ['/v1/payments', '/v1/rental-rates', '/v1/allocation-rules', '/v1/billing/cycles', '/v1/utility-charges']) {
      expect((await (await get(h, path, { Cookie: s.cookie })).json() as Page<Row>).total).toBe(0);
    }
    await expectProblem(await get(h, '/v1/utility-charges/CHG-EL-COMMON/allocations', { Cookie: s.cookie }), 404, 'NOT_FOUND');
  });
});

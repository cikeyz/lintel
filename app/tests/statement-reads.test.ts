// FR-005 statement and bill reads and FR-006 billing history on real PostgreSQL 16
// (BR-PAY-04/05, BR-STMT-03, SR-26; ADR0020 D2/D4; FR-008 property_or_self
// scope; NFR-SEC-005 statements bucket; contract 1.2.0 wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, payment, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-ST-A only
let tenantOne: Session; // tenant T-ST-1
let landlordB: Session; // PROP-ST-B only

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Stmt = { billNumber: string; tenancyCode: string; kind: string; items: { kind: string; itemKey: string; amountCentavos: number; allocation?: Record<string, unknown> }[];
  billedCentavos: number; paidCentavos: number; depositAppliedCentavos: number; balanceCentavos: number; previousBalanceCentavos: number; totalDueCentavos: number; status: string };

const rent = (amount: string) => ({ key: 'rent', kind: 'rent' as const, description: 'Monthly rent', amount });

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-ST-A', 'PROP-ST-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-ST-A', 'U-ST-A');
  await space(h.fixtures, 'PROP-ST-B', 'U-ST-B');
  // Tenant T-ST-1: an ended stay in PROP-ST-B, then a current stay in PROP-ST-A.
  await tenancy(h.fixtures, 'TEN-ST-B1', 'U-ST-B-R1-B1', `'2026-01-01'`, 'T-ST-1', `'2026-02-28'`);
  await tenancy(h.fixtures, 'TEN-ST-A1', 'U-ST-A-R1-B1', `'2026-03-01'`, 'T-ST-1');
  await tenancy(h.fixtures, 'TEN-ST-A2', 'U-ST-A-R1-B2', `'2026-03-01'`, 'T-ST-2');
  await cycle(h.fixtures, 'PROP-ST-B', 'CYC-ST-B-01', '2026-01-01', '2026-02-01', '2026-02-01', '2026-02-05');
  await cycle(h.fixtures, 'PROP-ST-A', 'CYC-ST-A-03', '2026-03-01', '2026-04-01', '2026-04-01', '2026-04-05');
  await cycle(h.fixtures, 'PROP-ST-A', 'CYC-ST-A-04', '2026-04-01', '2026-05-01', '2026-05-01', '2026-05-05');
  await bill(h.fixtures, 'BILL-ST-B1-01', 'CYC-ST-B-01', 'TEN-ST-B1', '2026-02-01', '2026-02-05', [rent('800.00')]);
  await bill(h.fixtures, 'BILL-ST-A1-03', 'CYC-ST-A-03', 'TEN-ST-A1', '2026-04-01', '2026-04-05',
    [rent('1000.00'), { key: 'adj:1', kind: 'adjustment', description: 'Goodwill credit', amount: '-100.00' }]);
  await bill(h.fixtures, 'BILL-ST-A1-04', 'CYC-ST-A-04', 'TEN-ST-A1', '2026-05-01', '2099-05-05', [rent('1000.00')]);
  await bill(h.fixtures, 'BILL-ST-A2-04', 'CYC-ST-A-04', 'TEN-ST-A2', '2026-05-01', '2026-05-05', [rent('1000.00')]);
  await payment(h.fixtures, 'BILL-ST-A1-03', 'REF-ST-1', '400.00', '2026-04-03T02:00:00Z');
  await payment(h.fixtures, 'BILL-ST-A2-04', 'REF-ST-2', '1000.00', '2026-05-02T02:00:00Z');

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-ST-A'] })).email);
  h.ip = nextIp();
  landlordB = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-ST-B'] })).email);
  h.ip = nextIp();
  tenantOne = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-ST-1' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const read = async <T>(path: string, s: Session) => {
  const res = await get(h, path, { Cookie: s.cookie });
  if (res.status !== 200) throw new Error(`${path} ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
};

describe('FR-005 statements', () => {
  it('TC-FR-005-APP-02 a statement carries its stored lines and SUM-derived money; previous balance is the earlier bills of the same tenancy only', async () => {
    const march = await read<Stmt>('/v1/statements/BILL-ST-A1-03', landlord);
    expect(schemas.Statement.safeParse(march).success).toBe(true);
    expect(march).toMatchObject({ billNumber: 'BILL-ST-A1-03', cycleCode: 'CYC-ST-A-03', tenancyCode: 'TEN-ST-A1', kind: 'regular', issueDate: '2026-04-01', dueDate: '2026-04-05',
      billedCentavos: 90000, paidCentavos: 40000, depositAppliedCentavos: 0, balanceCentavos: 50000, previousBalanceCentavos: 0, totalDueCentavos: 50000, currency: 'PHP', status: 'partial' });
    expect(march.items.map(i => [i.kind, i.itemKey, i.amountCentavos])).toEqual([['rent', 'rent', 100000], ['adjustment', 'adj:1', -10000]]);
    // April: 1000 billed, 500 carried from March. The tenant's PROP-ST-B bill is another tenancy and is not carried.
    const april = await read<Stmt>('/v1/statements/BILL-ST-A1-04', landlord);
    expect(april).toMatchObject({ billedCentavos: 100000, paidCentavos: 0, balanceCentavos: 100000, previousBalanceCentavos: 50000, totalDueCentavos: 150000, status: 'unpaid' });
    const paid = await read<Stmt>('/v1/bills/BILL-ST-A2-04', landlord);
    expect(paid).toMatchObject({ billedCentavos: 100000, paidCentavos: 100000, balanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 0, status: 'paid' });
    const overdue = await read<Stmt>('/v1/bills/BILL-ST-B1-01', admin);
    expect(overdue).toMatchObject({ balanceCentavos: 80000, previousBalanceCentavos: 0, status: 'overdue' });
    // The core September bill: five stored lines summing to 555000 centavos with allocation inputs.
    const core = await read<Stmt>('/v1/statements/BILL-TEN-1205-01', admin);
    expect(schemas.Statement.safeParse(core).success).toBe(true);
    expect(core.items.length).toBe(5);
    expect(core.items.reduce((n, i) => n + i.amountCentavos, 0)).toBe(555000);
    // The whole suite shares one clone and billing-reads.test.ts records payments on this bill, so the paid
    // amount depends on file order; assert the derivation instead of a fixed balance.
    expect(core).toMatchObject({ billedCentavos: 555000, previousBalanceCentavos: 0 });
    expect(core.balanceCentavos).toBe(core.billedCentavos - core.paidCentavos - core.depositAppliedCentavos);
    expect(core.totalDueCentavos).toBe(core.balanceCentavos);
    const utility = core.items.filter(i => i.kind === 'utility');
    expect(utility.length).toBe(4);
    expect(utility.every(i => i.allocation?.tenancyCode === 'TEN-1205-01' && i.allocation?.amountCentavos === i.amountCentavos)).toBe(true);
  });

  it('TC-FR-005-APP-03 statement lists: staff by tenancy property, a tenant only its own bills; tenancyId and issue-date filters; same 404 when hidden', async () => {
    const mine = await read<Page<Stmt>>('/v1/statements', tenantOne);
    expect(schemas.StatementPage.safeParse(mine).success).toBe(true);
    expect(mine.items.map(s => s.billNumber)).toEqual(['BILL-ST-B1-01', 'BILL-ST-A1-03', 'BILL-ST-A1-04']);
    expect((await read<Page<Stmt>>('/v1/statements?tenancyId=TEN-ST-A1&from=2026-05-01', tenantOne)).items.map(s => s.billNumber)).toEqual(['BILL-ST-A1-04']);
    await expectProblem(await get(h, '/v1/statements?tenancyId=TEN-ST-A2', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/statements/BILL-ST-A2-04', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/bills/BILL-ST-A2-04', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    const staff = await read<Page<Stmt>>('/v1/statements?from=2026-04-01&to=2026-05-01', landlord);
    expect(staff.items.map(s => s.billNumber)).toEqual(['BILL-ST-A1-03', 'BILL-ST-A1-04', 'BILL-ST-A2-04']);
    const hidden = await expectProblem(await get(h, '/v1/statements/BILL-ST-B1-01', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/statements/BILL-ST-ZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    const bad = await expectProblem(await get(h, '/v1/statements?from=2026-05-02&to=2026-05-01', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    expect(bad.details).toEqual([{ path: 'to', message: 'to is before from' }]);
    // Tenant statements: the tenant must be visible first; staff then see only bills in scope.
    expect((await read<Page<Stmt>>('/v1/tenants/T-ST-1/statements', landlord)).items.map(s => s.billNumber)).toEqual(['BILL-ST-A1-03', 'BILL-ST-A1-04']);
    expect((await read<Page<Stmt>>('/v1/tenants/T-ST-1/statements', landlordB)).items.map(s => s.billNumber)).toEqual(['BILL-ST-B1-01']);
    expect((await read<Page<Stmt>>('/v1/tenants/T-ST-1/statements', tenantOne)).total).toBe(3);
    await expectProblem(await get(h, '/v1/tenants/T-ST-2/statements', { Cookie: tenantOne.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenants/T-ST-2/statements', { Cookie: landlordB.cookie }), 404, 'NOT_FOUND');
  });

  it('TC-FR-005-APP-04 bill list: staff only, billingCycleId resolves under scope, status is the derived status', async () => {
    const page = await get(h, '/v1/bills?billingCycleId=CYC-ST-A-04', { Cookie: landlord.cookie });
    const body = await page.json() as Page<Stmt>;
    expect(body.items.map(s => s.billNumber)).toEqual(['BILL-ST-A1-04', 'BILL-ST-A2-04']);
    expect(page.headers.get('X-Total-Count')).toBe('2');
    expect((await read<Page<Stmt>>('/v1/bills?status=paid', landlord)).items.map(s => s.billNumber)).toEqual(['BILL-ST-A2-04']);
    expect((await read<Page<Stmt>>('/v1/bills?status=partial&tenancyId=TEN-ST-A1', landlord)).items.map(s => s.billNumber)).toEqual(['BILL-ST-A1-03']);
    await expectProblem(await get(h, '/v1/bills?billingCycleId=CYC-ST-B-01', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/bills', { Cookie: tenantOne.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/bills?status=late', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-NFR-SEC-005-APP-02 statement and bill reads share the 60 per minute statements bucket per user; the 61st is 429 with Retry-After', async () => {
    const s = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-ST-A'] })).email);
    for (let i = 0; i < 30; i += 1) expect((await get(h, '/v1/statements?limit=1', { Cookie: s.cookie })).status).toBe(200);
    for (let i = 0; i < 30; i += 1) expect((await get(h, '/v1/bills/BILL-ST-A2-04', { Cookie: s.cookie })).status).toBe(200);
    const res = await get(h, '/v1/statements', { Cookie: s.cookie });
    await expectProblem(res, 429, 'RATE_LIMITED');
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    // Another user is unaffected.
    expect((await get(h, '/v1/statements?limit=1', { Cookie: landlord.cookie })).status).toBe(200);
  });
});

describe('FR-006 billing history', () => {
  it('TC-FR-006-APP-05 billing history filters on the bill issue date with both bounds inclusive; tenancyId and propertyCode narrow after scope', async () => {
    const day = async (qs: string, s = landlord) => {
      const body = await read<Page<Stmt>>(`/v1/history/billing?${qs}`, s);
      expect(schemas.StatementPage.safeParse(body).success).toBe(true);
      return body.items.map(i => i.billNumber);
    };
    expect(await day('from=2026-05-01&to=2026-05-01')).toEqual(['BILL-ST-A1-04', 'BILL-ST-A2-04']);
    expect(await day('to=2026-04-01')).toEqual(['BILL-ST-A1-03']);
    expect(await day('tenancyId=TEN-ST-A2')).toEqual(['BILL-ST-A2-04']);
    expect(await day('propertyCode=PROP-ST-B&from=2026-01-01', admin)).toEqual(['BILL-ST-B1-01']);
    expect(await day('propertyCode=PROP-ST-B')).toEqual([]);
    await expectProblem(await get(h, '/v1/history/billing?tenancyId=TEN-ST-B1', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/history/billing', { Cookie: tenantOne.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

// BE-X3 (Issue #149): Financial invariant and multi-period billing regression tests.
// Covers FR-003, FR-004, FR-005, FR-006, FR-007, FR-024; BR-BILL-01..17, BR-UTIL-01..17,
// BR-PAY-01..06, BR-STMT-01..03; ADR0020, ADR0021, ADR0022, ADR0027, ADR0029, ADR0032,
// ADR0035, ADR0038, ADR0041 (Migration 027 consolidated financial core).
//
// Every scenario owns isolated fixtures, uses exact BigInt centavo arithmetic, computes
// expected outcomes independently of production code, and reconciles:
//   1. Known transaction inputs
//   2. Independently calculated expected centavos
//   3. Persisted raw tables (non-fanout aggregates)
//   4. v_bill_paid
//   5. v_tenant_balance
//   6. Statement / billing API responses
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RateLimiter } from '../core/rate-limit.ts';
import { authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, testConfig, type Harness, type Session } from './helpers.ts';

let h: Harness;
let isoPool: pg.Pool;
let isoDbName: string | null = null;
let isoAdminUrl: string | null = null;
let tick = Date.now();
let seq = 0;

const q = (text: string, params: unknown[] = []) => isoPool.query(text, params);
const k = () => `idem-inv-${randomUUID()}`;
const nextTag = (prefix: string) => `${prefix}-${++seq}-${randomUUID().slice(0, 6).toUpperCase()}`;

// ---------------------------------------------------------------------------
// Independent financial invariant oracle (exact BigInt centavo arithmetic)
// ---------------------------------------------------------------------------

/**
 * Independent Largest Remainder oracle per BR-UTIL-05 / ADR0027 D6:
 * floor(total * w_i / sum(w)), then +1 centavo to largest remainders, ties by tenancyId ASC.
 * Does NOT call production largestRemainder().
 */
function oracleLargestRemainder(total: bigint, entries: { tenancyId: bigint; weight: bigint }[]): Map<bigint, bigint> {
  const sumW = entries.reduce((acc, e) => acc + e.weight, 0n);
  if (sumW <= 0n) throw new Error('oracleLargestRemainder requires positive weight sum');
  const computed = entries.map(e => ({
    tenancyId: e.tenancyId,
    floor: (total * e.weight) / sumW,
    rem: (total * e.weight) % sumW,
  }));
  let leftover = total - computed.reduce((acc, c) => acc + c.floor, 0n);
  const ranked = [...computed].sort((a, b) => {
    if (a.rem !== b.rem) return a.rem > b.rem ? -1 : 1;
    return a.tenancyId < b.tenancyId ? -1 : a.tenancyId > b.tenancyId ? 1 : 0;
  });
  for (const item of ranked) {
    if (leftover <= 0n) break;
    item.floor += 1n;
    leftover -= 1n;
  }
  const out = new Map<bigint, bigint>();
  let checkSum = 0n;
  for (const item of computed) {
    out.set(item.tenancyId, item.floor);
    checkSum += item.floor;
  }
  if (checkSum !== total) throw new Error(`Oracle conservation failure: ${checkSum} !== ${total}`);
  return out;
}

function assertZeroDiscrepancy(label: string, actual: bigint, expected: bigint): void {
  const diff = actual - expected;
  expect(diff, `${label}: actual=${actual}c expected=${expected}c diff=${diff}c`).toBe(0n);
}

interface BillExpected {
  billed: bigint;
  paid: bigint;
  creditForwarded: bigint;
  creditApplied: bigint;
  depositApplied: bigint;
  balance: bigint;
  previousBalance?: bigint;
  creditBalance?: bigint;
  creditRefundOwed?: bigint;
  status?: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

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

/**
 * Independently reconciles a bill across:
 *   1. Raw persisted tables (independent non-fanout subqueries)
 *   2. v_bill_paid view
 *   3. GET /v1/statements/{billNumber}
 *   4. Independently supplied expected BigInt centavo values
 */
async function reconcileBill(session: Session, billNumber: string, expected: BillExpected): Promise<StatementDto> {
  // Verify expected formula self-consistency: balance = billed - paid + creditForwarded - depositApplied - creditApplied
  const formulaBalance = expected.billed - expected.paid + expected.creditForwarded - expected.depositApplied - expected.creditApplied;
  assertZeroDiscrepancy(`${billNumber} expected formula balance`, expected.balance, formulaBalance);

  // 1. Independent raw table aggregation (non-fanout subqueries)
  const raw = await q(`
    SELECT
      COALESCE((SELECT (SUM(bi.amount) * 100)::bigint FROM bill_item bi WHERE bi.bill_id = b.bill_id), 0)::text AS billed,
      COALESCE((SELECT (SUM(p.amount) * 100)::bigint FROM payment p WHERE p.bill_id = b.bill_id), 0)::text AS paid,
      COALESCE((SELECT (SUM(p.credit_forwarded_amount) * 100)::bigint FROM payment p WHERE p.bill_id = b.bill_id), 0)::text AS credit_forwarded,
      COALESCE((SELECT (SUM(cu.amount) * 100)::bigint FROM credit_use cu WHERE cu.bill_id = b.bill_id AND cu.use_kind = 'bill_apply'), 0)::text AS credit_applied,
      COALESCE((SELECT (SUM(ds.amount) * 100)::bigint FROM deposit_settlement ds WHERE ds.bill_id = b.bill_id AND ds.kind = 'deposit_apply'), 0)::text AS deposit_applied
    FROM bill b WHERE b.bill_number = $1`, [billNumber]);
  expect(raw.rows.length, `raw bill ${billNumber} must exist`).toBe(1);
  const r = raw.rows[0];
  const rawBilled = BigInt(r.billed);
  const rawPaid = BigInt(r.paid);
  const rawForwarded = BigInt(r.credit_forwarded);
  const rawApplied = BigInt(r.credit_applied);
  const rawDeposit = BigInt(r.deposit_applied);
  const rawBalance = rawBilled - rawPaid + rawForwarded - rawDeposit - rawApplied;

  assertZeroDiscrepancy(`${billNumber} raw billed`, rawBilled, expected.billed);
  assertZeroDiscrepancy(`${billNumber} raw paid`, rawPaid, expected.paid);
  assertZeroDiscrepancy(`${billNumber} raw credit_forwarded`, rawForwarded, expected.creditForwarded);
  assertZeroDiscrepancy(`${billNumber} raw credit_applied`, rawApplied, expected.creditApplied);
  assertZeroDiscrepancy(`${billNumber} raw deposit_applied`, rawDeposit, expected.depositApplied);
  assertZeroDiscrepancy(`${billNumber} raw balance`, rawBalance, expected.balance);

  // 2. v_bill_paid SQL view
  const view = await q(`
    SELECT (billed * 100)::bigint::text AS billed,
           (paid * 100)::bigint::text AS paid,
           (credit_forwarded * 100)::bigint::text AS credit_forwarded,
           (credit_applied * 100)::bigint::text AS credit_applied,
           (deposit_applied * 100)::bigint::text AS deposit_applied,
           (balance * 100)::bigint::text AS balance,
           status
    FROM v_bill_paid WHERE bill_number = $1`, [billNumber]);
  expect(view.rows.length, `v_bill_paid row for ${billNumber} must exist`).toBe(1);
  const v = view.rows[0];
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.billed`, BigInt(v.billed), expected.billed);
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.paid`, BigInt(v.paid), expected.paid);
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.credit_forwarded`, BigInt(v.credit_forwarded), expected.creditForwarded);
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.credit_applied`, BigInt(v.credit_applied), expected.creditApplied);
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.deposit_applied`, BigInt(v.deposit_applied), expected.depositApplied);
  assertZeroDiscrepancy(`${billNumber} v_bill_paid.balance`, BigInt(v.balance), expected.balance);
  if (expected.status !== undefined) {
    expect(v.status, `${billNumber} v_bill_paid.status`).toBe(expected.status);
  }

  // 3. API Statement response
  const stmt = await readStatement(session, billNumber);
  assertZeroDiscrepancy(`${billNumber} API billedCentavos`, BigInt(stmt.billedCentavos), expected.billed);
  assertZeroDiscrepancy(`${billNumber} API paidCentavos`, BigInt(stmt.paidCentavos), expected.paid);
  assertZeroDiscrepancy(`${billNumber} API creditForwardedCentavos`, BigInt(stmt.creditForwardedCentavos), expected.creditForwarded);
  assertZeroDiscrepancy(`${billNumber} API creditAppliedCentavos`, BigInt(stmt.creditAppliedCentavos), expected.creditApplied);
  assertZeroDiscrepancy(`${billNumber} API depositAppliedCentavos`, BigInt(stmt.depositAppliedCentavos), expected.depositApplied);
  assertZeroDiscrepancy(`${billNumber} API balanceCentavos`, BigInt(stmt.balanceCentavos), expected.balance);
  if (expected.previousBalance !== undefined) {
    assertZeroDiscrepancy(`${billNumber} API previousBalanceCentavos`, BigInt(stmt.previousBalanceCentavos), expected.previousBalance);
    assertZeroDiscrepancy(`${billNumber} API totalDueCentavos`, BigInt(stmt.totalDueCentavos), expected.balance + expected.previousBalance);
  }
  if (expected.creditBalance !== undefined) {
    assertZeroDiscrepancy(`${billNumber} API creditBalanceCentavos`, BigInt(stmt.creditBalanceCentavos), expected.creditBalance);
  }
  if (expected.creditRefundOwed !== undefined) {
    assertZeroDiscrepancy(`${billNumber} API creditRefundOwedCentavos`, BigInt(stmt.creditRefundOwedCentavos), expected.creditRefundOwed);
  }
  if (expected.status !== undefined) {
    expect(stmt.status, `${billNumber} API status`).toBe(expected.status);
  }
  return stmt;
}

interface TenantExpected {
  billed: bigint;
  paid: bigint;
  depositApplied: bigint;
  balance: bigint;
  openCredit?: bigint;
}

/**
 * Independently reconciles a tenancy against v_tenant_balance and non-fanout raw table sums.
 */
async function reconcileTenant(tenancyCode: string, expected: TenantExpected): Promise<void> {
  const tb = await q(`
    SELECT (v.billed * 100)::bigint::text AS billed,
           (v.paid * 100)::bigint::text AS paid,
           (v.deposit_applied * 100)::bigint::text AS deposit_applied,
           (v.balance * 100)::bigint::text AS balance
    FROM v_tenant_balance v JOIN tenancy t USING(tenancy_id)
    WHERE t.tenancy_code = $1`, [tenancyCode]);
  expect(tb.rows.length, `v_tenant_balance row for ${tenancyCode} must exist`).toBe(1);
  const row = tb.rows[0];
  assertZeroDiscrepancy(`${tenancyCode} v_tenant_balance.billed`, BigInt(row.billed), expected.billed);
  assertZeroDiscrepancy(`${tenancyCode} v_tenant_balance.paid`, BigInt(row.paid), expected.paid);
  assertZeroDiscrepancy(`${tenancyCode} v_tenant_balance.deposit_applied`, BigInt(row.deposit_applied), expected.depositApplied);
  assertZeroDiscrepancy(`${tenancyCode} v_tenant_balance.balance`, BigInt(row.balance), expected.balance);

  // Independent raw credit conservation check for the tenancy
  if (expected.openCredit !== undefined) {
    const cr = await q(`
      SELECT
        COALESCE((SELECT (SUM(p.credit_forwarded_amount) * 100)::bigint FROM payment p JOIN bill b USING(bill_id) WHERE b.tenancy_id = t.tenancy_id), 0)::text AS forwarded,
        COALESCE((SELECT (SUM(cu.amount) * 100)::bigint FROM credit_use cu JOIN payment p ON p.payment_id = cu.payment_id JOIN bill b ON b.bill_id = p.bill_id WHERE b.tenancy_id = t.tenancy_id), 0)::text AS used
      FROM tenancy t WHERE t.tenancy_code = $1`, [tenancyCode]);
    const openCredit = BigInt(cr.rows[0].forwarded) - BigInt(cr.rows[0].used);
    assertZeroDiscrepancy(`${tenancyCode} raw open credit`, openCredit, expected.openCredit);
  }
}

// ---------------------------------------------------------------------------
// Isolated scenario fixture builder (zero cross-test state sharing)
// ---------------------------------------------------------------------------

interface TenantSpec {
  rentPesos: string;
  moveIn: string;
  moveOut?: string | null;
  depositPesos?: string;
}

interface RuleSpec {
  scope: 'unit' | 'room' | 'individual';
  utilityType?: 'electricity' | 'water' | 'internet' | null;
  method: 'equal' | 'room_based' | 'occupancy_day' | 'fixed';
  params?: Record<string, unknown>;
}

interface ScenarioEnv {
  propertyCode: string;
  unitCode: string;
  roomCode: string;
  landlord: Session;
  tenancies: { tenancyId: bigint; tenancyCode: string; tenantCode: string; bedCode: string }[];
}

async function buildScenario(opts: {
  tag: string;
  tenants: TenantSpec[];
  rules?: RuleSpec[];
}): Promise<ScenarioEnv> {
  const suffix = nextTag(opts.tag);
  const propertyCode = `PROP-${suffix}`;
  const unitCode = `U-${suffix}`;
  const roomCode = `R-${suffix}`;
  await ensureProperty(isoPool, propertyCode);
  await q(`INSERT INTO rental_unit(property_id, unit_code) SELECT property_id, $2 FROM property WHERE property_code = $1`, [propertyCode, unitCode]);
  await q(`INSERT INTO room(unit_id, room_code, room_label, room_kind, capacity)
    SELECT unit_id, $2, 'R1', 'bedroom', $3 FROM rental_unit WHERE unit_code = $1`, [unitCode, roomCode, Math.max(opts.tenants.length, 1)]);

  const tenancies: ScenarioEnv['tenancies'] = [];
  for (let i = 0; i < opts.tenants.length; i += 1) {
    const spec = opts.tenants[i];
    const idx = i + 1;
    const bedCode = `B-${suffix}-${idx}`;
    const rateCode = `RATE-${suffix}-${idx}`;
    const tenantCode = `TN-${suffix}-${idx}`;
    const tenancyCode = `TCY-${suffix}-${idx}`;

    await q(`INSERT INTO bed_space(room_id, space_code, space_label)
      SELECT room_id, $2, $3 FROM room WHERE room_code = $1`, [roomCode, bedCode, `B${idx}`]);
    await q(`INSERT INTO rental_rate(rate_code, property_id, bed_space_id, monthly_rent)
      SELECT $1, u.property_id, b.bed_space_id, $3::numeric
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id)
      WHERE b.space_code = $2`, [rateCode, bedCode, spec.rentPesos]);
    await q(`INSERT INTO tenant(registration_property_id, tenant_code, full_name)
      SELECT property_id, $2, $3 FROM property WHERE property_code = $1`, [propertyCode, tenantCode, `Invariant Tenant ${suffix}-${idx}`]);

    const tRow = await q(`INSERT INTO tenancy(tenancy_code, tenant_id, rate_id, bed_space_id, stay, status, deposit_amount)
      SELECT $1, tn.tenant_id, r.rate_id, b.bed_space_id, daterange($4::date, $5::date, '[)'), 'active', $6::numeric
      FROM tenant tn, bed_space b JOIN rental_rate r ON r.bed_space_id = b.bed_space_id
      WHERE tn.tenant_code = $2 AND b.space_code = $3
      RETURNING tenancy_id::text AS tenancy_id`, [tenancyCode, tenantCode, bedCode, spec.moveIn, spec.moveOut ?? null, spec.depositPesos ?? '0.00']);

    tenancies.push({ tenancyId: BigInt(tRow.rows[0].tenancy_id), tenancyCode, tenantCode, bedCode });
  }

  const rules = opts.rules ?? [{ scope: 'unit', utilityType: null, method: 'equal', params: {} }];
  for (let i = 0; i < rules.length; i += 1) {
    const rule = rules[i];
    await q(`INSERT INTO allocation_rule(rule_code, rule_name, property_id, scope, utility_type, method, params)
      SELECT $2, $3, property_id, $4, $5, $6, $7::jsonb FROM property WHERE property_code = $1`,
      [propertyCode, `RULE-${suffix}-${i + 1}`, `Rule ${suffix} ${i + 1}`, rule.scope, rule.utilityType ?? null, rule.method, JSON.stringify(rule.params ?? {})]);
  }

  const ll = await createUser(isoPool, 'landlord', { grants: [propertyCode] });
  const landlord = await login(h, ll.email);
  return { propertyCode, unitCode, roomCode, landlord, tenancies };
}

async function postCycle(
  env: ScenarioEnv,
  cycleCode: string,
  periodStart: string,
  periodEnd: string,
  billingDate: string,
  dueDate: string,
  charges: { code: string; amountPesos: string; utilityType?: 'electricity' | 'water' | 'internet'; scope?: 'unit' | 'room' }[] = [],
): Promise<void> {
  const cRes = await post(h, '/v1/billing/cycles', {
    cycleCode, propertyCode: env.propertyCode, periodStart, periodEnd, billingDate, dueDate,
  }, authed(env.landlord, { 'Idempotency-Key': k() }));
  expect(cRes.status, `create cycle ${cycleCode}`).toBe(201);

  for (const ch of charges) {
    await q(`INSERT INTO utility_charge(charge_code, cycle_id, unit_id, room_id, scope, utility_type, description, amount)
      SELECT $2, c.cycle_id, u.unit_id, CASE WHEN $5 = 'room' THEN r.room_id ELSE NULL END, $5, $4, $2, $3::numeric
      FROM billing_cycle c, rental_unit u JOIN room r USING(unit_id)
      WHERE c.cycle_code = $1 AND u.unit_code = $6 AND r.room_code = $7`,
      [cycleCode, ch.code, ch.amountPesos, ch.utilityType ?? 'electricity', ch.scope ?? 'unit', env.unitCode, env.roomCode]);
  }

  const rRes = await post(h, '/v1/billing/runs', { cycleCode }, authed(env.landlord, { 'Idempotency-Key': k() }));
  expect(rRes.status, `run cycle ${cycleCode}`).toBe(201);
}

async function payBill(
  session: Session,
  billNumber: string,
  amountCentavos: number,
  opts: { idemKey?: string; txRef?: string; orNumber?: string | null; method?: 'cash' | 'gcash' | 'bank_transfer' } = {},
): Promise<Response> {
  return post(h, '/v1/payments', {
    billNumber,
    transactionReference: opts.txRef ?? `TXN-${randomUUID().slice(0, 12)}`,
    amountCentavos,
    currency: 'PHP',
    paymentMethod: opts.method ?? 'gcash',
    ...(opts.orNumber !== undefined ? { officialReceiptNumber: opts.orNumber } : {}),
  }, authed(session, { 'Idempotency-Key': opts.idemKey ?? k() }));
}

function billNo(periodStart: string, tenancyCode: string): string {
  return `BILL-${periodStart.slice(0, 7)}-${tenancyCode}`;
}

const ISO_CLONE_PATTERN = /^lintel_app_test_inv_[a-z0-9_]+$/;

/**
 * Deterministic concurrency barrier: holds FOR UPDATE on the target bill row,
 * launches all concurrent requests, waits until PostgreSQL reports all N waiters
 * blocked on a Lock in pg_stat_activity (no arbitrary sleep), then releases the lock.
 */
async function runWithBillLockBarrier<T>(billNumber: string, tasks: (() => Promise<T>)[]): Promise<{ results: T[]; observedWaiters: number }> {
  const blocker = await isoPool.connect();
  let observedWaiters = 0;
  try {
    await blocker.query('BEGIN');
    await blocker.query('SELECT 1 FROM bill WHERE bill_number = $1 FOR UPDATE', [billNumber]);
    const pending = Promise.all(tasks.map(fn => fn()));
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const w = await q(`
        SELECT count(*)::int AS n FROM pg_stat_activity
        WHERE datname = current_database() AND pid <> pg_backend_pid() AND wait_event_type = 'Lock'`);
      observedWaiters = w.rows[0].n as number;
      if (observedWaiters >= tasks.length) break;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    await blocker.query('COMMIT');
    return { results: await pending, observedWaiters };
  } catch (err) {
    await blocker.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    blocker.release();
  }
}

beforeAll(async () => {
  const source = process.env.TEST_DATABASE_URL;
  if (!source) throw new Error('Set TEST_DATABASE_URL to a migrated, core-seeded disposable PostgreSQL 16 database');
  const url = new URL(source);
  const template = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-z0-9_]+$/.test(template)) throw new Error('TEST_DATABASE_URL must name a plain database');
  const clone = `lintel_app_test_inv_${process.pid}_${Date.now()}_${randomUUID().slice(0, 8).replace(/-/g, '')}`;
  if (!ISO_CLONE_PATTERN.test(clone)) throw new Error(`unexpected disposable clone name: ${clone}`);
  const adminUrl = new URL(source);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    const version = await admin.query<{ server_version_num: string }>('SHOW server_version_num');
    if (!version.rows[0].server_version_num.startsWith('16')) throw new Error('PostgreSQL 16 is required');
    await admin.query(`CREATE DATABASE "${clone}" TEMPLATE "${template}"`);
    isoDbName = clone;
    isoAdminUrl = adminUrl.toString();
  } finally {
    await admin.end();
  }

  const isoUrl = new URL(source);
  isoUrl.pathname = `/${clone}`;
  isoPool = new pg.Pool({ connectionString: isoUrl.toString(), max: 4 });
  h = harness({
    config: testConfig({ databaseUrl: isoUrl.toString() }),
    limiter: new RateLimiter(() => (tick += 61_000)),
  });
});

afterAll(async () => {
  try {
    if (h) await h.close();
  } finally {
    try {
      if (isoPool) await isoPool.end();
    } finally {
      if (isoDbName && isoAdminUrl && ISO_CLONE_PATTERN.test(isoDbName)) {
        const drop = new pg.Client({ connectionString: isoAdminUrl });
        await drop.connect();
        try {
          await drop.query(`DROP DATABASE IF EXISTS "${isoDbName}" WITH (FORCE)`);
        } finally {
          await drop.end();
        }
      }
    }
  }
});
beforeEach(() => { h.ip = nextIp(); });

// ===========================================================================
// A. Multi-period billing and balance carryover
// ===========================================================================
describe('BE-X3 Group A: Multi-period billing and balance carryover', () => {
  it('TC-FR-005-APP-16 three consecutive monthly cycles with unpaid opening balance accumulate without duplication', async () => {
    const env = await buildScenario({ tag: 'A1', tenants: [{ rentPesos: '5000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    await postCycle(env, nextTag('CYC-A1-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    await postCycle(env, nextTag('CYC-A1-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    await postCycle(env, nextTag('CYC-A1-03'), '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05');

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 500000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 500000n, previousBalance: 0n, creditBalance: 0n,
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 500000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 500000n, previousBalance: 500000n, creditBalance: 0n,
    });
    await reconcileBill(env.landlord, billNo('2025-03-01', tc), {
      billed: 500000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 500000n, previousBalance: 1000000n, creditBalance: 0n,
    });
    await reconcileTenant(tc, { billed: 1500000n, paid: 0n, depositApplied: 0n, balance: 1500000n, openCredit: 0n });
  });

  it('TC-FR-005-APP-17 partial payment in cycle 1 carries exact remaining balance into cycle 2', async () => {
    const env = await buildScenario({ tag: 'A2', tenants: [{ rentPesos: '4500.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    await postCycle(env, nextTag('CYC-A2-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 175000)).status).toBe(201);
    await postCycle(env, nextTag('CYC-A2-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 450000n, paid: 175000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 275000n, previousBalance: 0n, status: 'partial',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 450000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 450000n, previousBalance: 275000n,
    });
    await reconcileTenant(tc, { billed: 900000n, paid: 175000n, depositApplied: 0n, balance: 725000n, openCredit: 0n });
  });

  it('TC-FR-005-APP-18 multiple partial payments across three consecutive cycles preserve per-bill vs cumulative tenant balances', async () => {
    const env = await buildScenario({ tag: 'A3', tenants: [{ rentPesos: '6250.50', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    await postCycle(env, nextTag('CYC-A3-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 200025)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 150000)).status).toBe(201);

    await postCycle(env, nextTag('CYC-A3-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    expect((await payBill(env.landlord, billNo('2025-02-01', tc), 300050)).status).toBe(201);

    await postCycle(env, nextTag('CYC-A3-03'), '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05');
    expect((await payBill(env.landlord, billNo('2025-03-01', tc), 125000)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-03-01', tc), 200025)).status).toBe(201);

    // Cycle 1: 625050 - 350025 = 275025
    // Cycle 2: 625050 - 300050 = 325000 (prev = 275025, totalDue = 600025)
    // Cycle 3: 625050 - 325025 = 300025 (prev = 600025, totalDue = 900050)
    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 625050n, paid: 350025n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 275025n, previousBalance: 0n, status: 'partial',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 625050n, paid: 300050n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 325000n, previousBalance: 275025n, status: 'partial',
    });
    await reconcileBill(env.landlord, billNo('2025-03-01', tc), {
      billed: 625050n, paid: 325025n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 300025n, previousBalance: 600025n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 1875150n, paid: 975100n, depositApplied: 0n, balance: 900050n, openCredit: 0n });
  });

  it('TC-FR-005-APP-19 fully settled cycle 1 produces zero erroneous carryover in cycle 2', async () => {
    const env = await buildScenario({ tag: 'A4', tenants: [{ rentPesos: '3800.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    await postCycle(env, nextTag('CYC-A4-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 180000)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 200000)).status).toBe(201);

    await postCycle(env, nextTag('CYC-A4-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 380000n, paid: 380000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 380000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 380000n, previousBalance: 0n, creditBalance: 0n,
    });
    await reconcileTenant(tc, { billed: 760000n, paid: 380000n, depositApplied: 0n, balance: 380000n, openCredit: 0n });
  });

  it('TC-FR-005-APP-20 independent tenants with divergent multi-period payment histories stay strictly isolated', async () => {
    const env = await buildScenario({
      tag: 'A5',
      tenants: [
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '5000.00', moveIn: '2025-01-01' },
        { rentPesos: '6000.00', moveIn: '2025-01-01' },
      ],
    });
    const [t1, t2, t3] = env.tenancies.map(t => t.tenancyCode);

    await postCycle(env, nextTag('CYC-A5-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    // t1 unpaid; t2 exact pay; t3 overpays by 250000c
    expect((await payBill(env.landlord, billNo('2025-01-01', t2), 500000)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', t3), 850000)).status).toBe(201);

    await postCycle(env, nextTag('CYC-A5-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    // t2 exact pay; t3 auto-applies 250000c credit, then pays 100000c partial
    expect((await payBill(env.landlord, billNo('2025-02-01', t2), 500000)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-02-01', t3), 100000)).status).toBe(201);

    await reconcileBill(env.landlord, billNo('2025-02-01', t1), {
      billed: 400000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 400000n, previousBalance: 400000n, creditBalance: 0n,
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', t2), {
      billed: 500000n, paid: 500000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, creditBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', t3), {
      billed: 600000n, paid: 100000n, creditForwarded: 0n, creditApplied: 250000n, depositApplied: 0n,
      balance: 250000n, previousBalance: 0n, creditBalance: 0n, status: 'partial',
    });

    await reconcileTenant(t1, { billed: 800000n, paid: 0n, depositApplied: 0n, balance: 800000n, openCredit: 0n });
    await reconcileTenant(t2, { billed: 1000000n, paid: 1000000n, depositApplied: 0n, balance: 0n, openCredit: 0n });
    await reconcileTenant(t3, { billed: 1200000n, paid: 950000n, depositApplied: 0n, balance: 250000n, openCredit: 0n });
  });
});

// ===========================================================================
// B. Utility allocation and Largest Remainder Method
// ===========================================================================
describe('BE-X3 Group B: Utility allocation and Largest Remainder Method', () => {
  it('TC-FR-004-APP-28 exact equal utility allocation divides cleanly with zero remainder', async () => {
    const env = await buildScenario({
      tag: 'B1',
      tenants: [
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
      ],
      rules: [{ scope: 'unit', method: 'equal' }],
    });
    const chargeCode = nextTag('CHG-B1');
    await postCycle(env, nextTag('CYC-B1'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chargeCode, amountPesos: '900.00' },
    ]);

    const allocs = await q(`
      SELECT ua.tenancy_id::text AS tid, (ua.amount * 100)::bigint::text AS amt, ua.occupant_count
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1 ORDER BY ua.tenancy_id`, [chargeCode]);
    expect(allocs.rows.length).toBe(3);
    let sum = 0n;
    for (const row of allocs.rows) {
      assertZeroDiscrepancy(`exact share ${row.tid}`, BigInt(row.amt), 30000n);
      expect(row.occupant_count).toBe(3);
      sum += BigInt(row.amt);
    }
    assertZeroDiscrepancy('B1 total utility allocation', sum, 90000n);

    for (const t of env.tenancies) {
      await reconcileBill(env.landlord, billNo('2025-01-01', t.tenancyCode), {
        billed: 430000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n, balance: 430000n,
      });
      await reconcileTenant(t.tenancyCode, { billed: 430000n, paid: 0n, depositApplied: 0n, balance: 430000n });
    }
  });

  it('TC-FR-004-APP-29 fractional centavo equal allocation conserves total via Largest Remainder', async () => {
    const env = await buildScenario({
      tag: 'B2',
      tenants: [
        { rentPesos: '3000.00', moveIn: '2025-01-01' },
        { rentPesos: '3000.00', moveIn: '2025-01-01' },
        { rentPesos: '3000.00', moveIn: '2025-01-01' },
      ],
      rules: [{ scope: 'unit', method: 'equal' }],
    });
    const chargeCode = nextTag('CHG-B2');
    // 100.01 PHP = 10001 centavos / 3 => 3334, 3334, 3333 (tenancy_id ASC)
    await postCycle(env, nextTag('CYC-B2'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chargeCode, amountPesos: '100.01' },
    ]);

    const expectedShares = oracleLargestRemainder(10001n, env.tenancies.map(t => ({ tenancyId: t.tenancyId, weight: 1n })));
    const allocs = await q(`
      SELECT ua.tenancy_id::text AS tid, (ua.amount * 100)::bigint::text AS amt
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1`, [chargeCode]);
    expect(allocs.rows.length).toBe(3);

    let sum = 0n;
    for (const row of allocs.rows) {
      const tid = BigInt(row.tid);
      const amt = BigInt(row.amt);
      assertZeroDiscrepancy(`B2 share ${tid}`, amt, expectedShares.get(tid)!);
      sum += amt;
    }
    assertZeroDiscrepancy('B2 total utility allocation', sum, 10001n);

    for (const t of env.tenancies) {
      const shareAmt = expectedShares.get(t.tenancyId)!;
      await reconcileBill(env.landlord, billNo('2025-01-01', t.tenancyCode), {
        billed: 300000n + shareAmt, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
        balance: 300000n + shareAmt,
      });
      await reconcileTenant(t.tenancyCode, {
        billed: 300000n + shareAmt, paid: 0n, depositApplied: 0n, balance: 300000n + shareAmt,
      });
    }
  });

  it('TC-FR-004-APP-30 fixed percentage unequal weights conserve total via Largest Remainder', async () => {
    const env = await buildScenario({
      tag: 'B3',
      tenants: [
        { rentPesos: '5000.00', moveIn: '2025-01-01' },
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '3000.00', moveIn: '2025-01-01' },
      ],
      rules: [],
    });
    const weights = [5000n, 3333n, 1667n]; // sum = 10000 bp
    await q(`INSERT INTO allocation_rule(rule_code, rule_name, property_id, scope, method, params)
      SELECT $2, 'Fixed Pct', property_id, 'unit', 'fixed', $3::jsonb FROM property WHERE property_code = $1`, [
      env.propertyCode,
      nextTag('RULE-B3'),
      JSON.stringify({
        fixedShares: env.tenancies.map((t, i) => ({ tenancyCode: t.tenancyCode, pctBasisPoints: Number(weights[i]) })),
      }),
    ]);

    const chargeCode = nextTag('CHG-B3');
    // 100.07 PHP = 10007 centavos
    await postCycle(env, nextTag('CYC-B3'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chargeCode, amountPesos: '100.07' },
    ]);

    const expectedShares = oracleLargestRemainder(10007n, env.tenancies.map((t, i) => ({ tenancyId: t.tenancyId, weight: weights[i] })));
    const allocs = await q(`
      SELECT ua.tenancy_id::text AS tid, (ua.amount * 100)::bigint::text AS amt, (ua.fixed_pct * 100)::bigint::text AS bp
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1`, [chargeCode]);
    expect(allocs.rows.length).toBe(3);

    let sum = 0n;
    for (let i = 0; i < env.tenancies.length; i += 1) {
      const t = env.tenancies[i];
      const row = allocs.rows.find(r => BigInt(r.tid) === t.tenancyId)!;
      assertZeroDiscrepancy(`B3 fixed pct share ${t.tenancyCode}`, BigInt(row.amt), expectedShares.get(t.tenancyId)!);
      assertZeroDiscrepancy(`B3 stored bp ${t.tenancyCode}`, BigInt(row.bp), weights[i]);
      sum += BigInt(row.amt);
    }
    assertZeroDiscrepancy('B3 total fixed pct allocation', sum, 10007n);

    const rents = [500000n, 400000n, 300000n];
    for (let i = 0; i < env.tenancies.length; i += 1) {
      const t = env.tenancies[i];
      const expectedBilled = rents[i] + expectedShares.get(t.tenancyId)!;
      await reconcileBill(env.landlord, billNo('2025-01-01', t.tenancyCode), {
        billed: expectedBilled, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n, balance: expectedBilled,
      });
      await reconcileTenant(t.tenancyCode, { billed: expectedBilled, paid: 0n, depositApplied: 0n, balance: expectedBilled });
    }
  });

  it('TC-FR-004-APP-31 deterministic Largest Remainder tie-breaking by tenancy_id ASC and zero duplicate allocations on repeat run', async () => {
    const env = await buildScenario({
      tag: 'B4',
      tenants: [
        { rentPesos: '2000.00', moveIn: '2025-01-01' },
        { rentPesos: '2000.00', moveIn: '2025-01-01' },
        { rentPesos: '2000.00', moveIn: '2025-01-01' },
        { rentPesos: '2000.00', moveIn: '2025-01-01' },
      ],
      rules: [{ scope: 'unit', method: 'equal' }],
    });
    const sorted = [...env.tenancies].sort((a, b) => (a.tenancyId < b.tenancyId ? -1 : 1));
    const cycleCode = nextTag('CYC-B4');
    const chargeCode = nextTag('CHG-B4');
    // 100.02 PHP = 10002c across 4 equal tenants => floor=2500, rem=2 for all 4 => lowest 2 tenancy_ids get 2501, highest 2 get 2500
    await postCycle(env, cycleCode, '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chargeCode, amountPesos: '100.02' },
    ]);

    const expectedAmounts = [2501n, 2501n, 2500n, 2500n];
    const allocs = await q(`
      SELECT ua.tenancy_id::text AS tid, (ua.amount * 100)::bigint::text AS amt
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1 ORDER BY ua.tenancy_id ASC`, [chargeCode]);
    expect(allocs.rows.length).toBe(4);
    for (let i = 0; i < 4; i += 1) {
      expect(BigInt(allocs.rows[i].tid)).toBe(sorted[i].tenancyId);
      assertZeroDiscrepancy(`B4 tie-break rank ${i}`, BigInt(allocs.rows[i].amt), expectedAmounts[i]);
    }

    // Re-running with a different Idempotency-Key returns 200 POSTED existing result with ZERO duplicate allocations
    const repeat = await post(h, '/v1/billing/runs', { cycleCode }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(repeat.status).toBe(200);
    const countAfter = await q(`
      SELECT count(*)::int AS n FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1`, [chargeCode]);
    expect(countAfter.rows[0].n).toBe(4);

    for (let i = 0; i < 4; i += 1) {
      const expectedBilled = 200000n + expectedAmounts[i];
      await reconcileBill(env.landlord, billNo('2025-01-01', sorted[i].tenancyCode), {
        billed: expectedBilled, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n, balance: expectedBilled,
      });
      await reconcileTenant(sorted[i].tenancyCode, {
        billed: expectedBilled, paid: 0n, depositApplied: 0n, balance: expectedBilled,
      });
    }
  });

  it('TC-FR-004-APP-32 occupancy_day utility proration computes exact day weights and conserves centavos', async () => {
    // Jan 2025 = [2025-01-01, 2025-02-01) = 31 days
    // Tenant 1: full month => 31 days
    // Tenant 2: moves in 2025-01-13 => 19 days
    // Tenant 3: moves in 2025-01-01, moves out 2025-01-12 => 11 days
    // Total occupancy days = 31 + 19 + 11 = 61
    const env = await buildScenario({
      tag: 'B5',
      tenants: [
        { rentPesos: '5000.00', moveIn: '2025-01-01', moveOut: null },
        { rentPesos: '5000.00', moveIn: '2025-01-13', moveOut: null },
        { rentPesos: '5000.00', moveIn: '2025-01-01', moveOut: '2025-01-12' },
      ],
      rules: [{ scope: 'unit', method: 'occupancy_day' }],
    });

    const chargeCode = nextTag('CHG-B5');
    // 500.00 PHP = 50000 centavos split by weights 31, 19, 11 (sum = 61)
    await postCycle(env, nextTag('CYC-B5'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chargeCode, amountPesos: '500.00' },
    ]);

    const dayWeights = [31n, 19n, 11n];
    const expectedShares = oracleLargestRemainder(50000n, env.tenancies.map((t, i) => ({ tenancyId: t.tenancyId, weight: dayWeights[i] })));

    const allocs = await q(`
      SELECT ua.tenancy_id::text AS tid, (ua.amount * 100)::bigint::text AS amt, ua.days_present, ua.days_total
      FROM utility_allocation ua JOIN utility_charge uc USING(charge_id)
      WHERE uc.charge_code = $1`, [chargeCode]);
    expect(allocs.rows.length).toBe(3);

    let sum = 0n;
    for (let i = 0; i < 3; i += 1) {
      const t = env.tenancies[i];
      const row = allocs.rows.find(r => BigInt(r.tid) === t.tenancyId)!;
      expect(row.days_present).toBe(Number(dayWeights[i]));
      expect(row.days_total).toBe(61);
      assertZeroDiscrepancy(`B5 occupancy_day share ${t.tenancyCode}`, BigInt(row.amt), expectedShares.get(t.tenancyId)!);
      sum += BigInt(row.amt);
    }
    assertZeroDiscrepancy('B5 total occupancy_day conservation', sum, 50000n);

    for (const t of env.tenancies) {
      const expectedBilled = 500000n + expectedShares.get(t.tenancyId)!;
      await reconcileBill(env.landlord, billNo('2025-01-01', t.tenancyCode), {
        billed: expectedBilled, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n, balance: expectedBilled,
      });
      await reconcileTenant(t.tenancyCode, { billed: expectedBilled, paid: 0n, depositApplied: 0n, balance: expectedBilled });
    }
  });

  it('TC-FR-004-APP-33 multi-period occupancy_day proration and multiple utility charges per cycle conserve centavos independently', async () => {
    // Feb 2025 (28 days): T1 present 28d, T2 moves in Feb 15 => 14d (total 42d)
    // Mar 2025 (31 days): T1 present 31d, T2 present 31d (total 62d)
    const env = await buildScenario({
      tag: 'B6',
      tenants: [
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '4000.00', moveIn: '2025-02-15' },
      ],
      rules: [
        { scope: 'unit', utilityType: 'electricity', method: 'equal' },
        { scope: 'unit', utilityType: 'water', method: 'occupancy_day' },
      ],
    });
    const febElec = nextTag('CHG-B6-FE');
    const febWater = nextTag('CHG-B6-FW');
    const marElec = nextTag('CHG-B6-ME');
    const marWater = nextTag('CHG-B6-MW');

    await postCycle(env, nextTag('CYC-B6-FEB'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05', [
      { code: febElec, amountPesos: '333.33', utilityType: 'electricity' },
      { code: febWater, amountPesos: '200.05', utilityType: 'water' },
    ]);
    await postCycle(env, nextTag('CYC-B6-MAR'), '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05', [
      { code: marElec, amountPesos: '411.11', utilityType: 'electricity' },
      { code: marWater, amountPesos: '175.03', utilityType: 'water' },
    ]);

    const expFebElec = oracleLargestRemainder(33333n, env.tenancies.map(t => ({ tenancyId: t.tenancyId, weight: 1n })));
    const expFebWater = oracleLargestRemainder(20005n, [
      { tenancyId: env.tenancies[0].tenancyId, weight: 28n },
      { tenancyId: env.tenancies[1].tenancyId, weight: 14n },
    ]);
    const expMarElec = oracleLargestRemainder(41111n, env.tenancies.map(t => ({ tenancyId: t.tenancyId, weight: 1n })));
    const expMarWater = oracleLargestRemainder(17503n, [
      { tenancyId: env.tenancies[0].tenancyId, weight: 31n },
      { tenancyId: env.tenancies[1].tenancyId, weight: 31n },
    ]);

    for (const t of env.tenancies) {
      const febBilled = 400000n + expFebElec.get(t.tenancyId)! + expFebWater.get(t.tenancyId)!;
      const marBilled = 400000n + expMarElec.get(t.tenancyId)! + expMarWater.get(t.tenancyId)!;
      await reconcileBill(env.landlord, billNo('2025-02-01', t.tenancyCode), {
        billed: febBilled, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
        balance: febBilled, previousBalance: 0n,
      });
      await reconcileBill(env.landlord, billNo('2025-03-01', t.tenancyCode), {
        billed: marBilled, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
        balance: marBilled, previousBalance: febBilled,
      });
      await reconcileTenant(t.tenancyCode, {
        billed: febBilled + marBilled, paid: 0n, depositApplied: 0n, balance: febBilled + marBilled,
      });
    }
  });
});

// ===========================================================================
// C. Partial payments and credit conservation
// ===========================================================================
describe('BE-X3 Group C: Partial payments and credit conservation', () => {
  it('TC-FR-003-APP-57 five sequential partial payments against one bill reconcile with zero drift', async () => {
    const env = await buildScenario({ tag: 'C1', tenants: [{ rentPesos: '5000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    await postCycle(env, nextTag('CYC-C1'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    const installments = [75000, 112550, 50025, 87425, 25000]; // sum = 350000
    let runningPaid = 0n;
    for (const amt of installments) {
      expect((await payBill(env.landlord, billNo('2025-01-01', tc), amt)).status).toBe(201);
      runningPaid += BigInt(amt);
    }

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 500000n, paid: runningPaid, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 500000n - runningPaid, status: 'partial', creditBalance: 0n,
    });
    await reconcileTenant(tc, { billed: 500000n, paid: runningPaid, depositApplied: 0n, balance: 150000n, openCredit: 0n });
  });

  it('TC-FR-003-APP-58 exact settling payment closes remaining balance with zero credit forwarded', async () => {
    const env = await buildScenario({ tag: 'C2', tenants: [{ rentPesos: '4123.45', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    await postCycle(env, nextTag('CYC-C2'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 200000)).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 212345)).status).toBe(201);

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 412345n, paid: 412345n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, status: 'paid', creditBalance: 0n,
    });
    const cuCount = await q(`
      SELECT count(*)::int AS n FROM credit_use cu JOIN bill b USING(bill_id) WHERE b.bill_number = $1`, [billNo('2025-01-01', tc)]);
    expect(cuCount.rows[0].n).toBe(0);
    await reconcileTenant(tc, { billed: 412345n, paid: 412345n, depositApplied: 0n, balance: 0n, openCredit: 0n });
  });

  it('TC-FR-003-APP-59 overpayment records exact credit_forwarded_amount without negative bill balance or double counting', async () => {
    const env = await buildScenario({ tag: 'C3', tenants: [{ rentPesos: '3500.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    await postCycle(env, nextTag('CYC-C3'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 525075)).status).toBe(201);

    // paid = 525075, direct = 350000, credit_forwarded = 175075, balance = 0
    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 350000n, paid: 525075n, creditForwarded: 175075n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, status: 'paid', creditBalance: 175075n,
    });
    await reconcileTenant(tc, { billed: 350000n, paid: 525075n, depositApplied: 0n, balance: 0n, openCredit: 175075n });
  });

  it('TC-FR-003-APP-60 forwarded credit is consumed across three subsequent billing cycles with zero centavo loss', async () => {
    const env = await buildScenario({ tag: 'C4', tenants: [{ rentPesos: '3000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    // Cycle 1: billed 300000, paid 1050000 => 750000 credit forwarded
    await postCycle(env, nextTag('CYC-C4-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 1050000)).status).toBe(201);

    // Cycle 2: billed 300000 => credit_applied 300000, remaining credit 450000, balance 0
    await postCycle(env, nextTag('CYC-C4-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    // Cycle 3: billed 300000 => credit_applied 300000, remaining credit 150000, balance 0
    await postCycle(env, nextTag('CYC-C4-03'), '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05');
    // Cycle 4: billed 300000 => credit_applied 150000, remaining credit 0, balance 150000
    await postCycle(env, nextTag('CYC-C4-04'), '2025-04-01', '2025-05-01', '2025-05-01', '2025-05-05');

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 300000n, paid: 1050000n, creditForwarded: 750000n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, creditBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 300000n, paid: 0n, creditForwarded: 0n, creditApplied: 300000n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, creditBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-03-01', tc), {
      billed: 300000n, paid: 0n, creditForwarded: 0n, creditApplied: 300000n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, creditBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-04-01', tc), {
      billed: 300000n, paid: 0n, creditForwarded: 0n, creditApplied: 150000n, depositApplied: 0n,
      balance: 150000n, previousBalance: 0n, creditBalance: 0n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 1200000n, paid: 1050000n, depositApplied: 0n, balance: 150000n, openCredit: 0n });
  });

  it('TC-FR-003-APP-61 multiple credit origins are consumed strictly FIFO by oldest payment_id', async () => {
    const env = await buildScenario({ tag: 'C5', tenants: [{ rentPesos: '2000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    // Cycle 1: billed 200000; pay 200000 exact, then 70000 (origin 1 = 70000c), then 90000 (origin 2 = 90000c)
    await postCycle(env, nextTag('CYC-C5-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    const refExact = nextTag('TXN-C5-E');
    const refOrig1 = nextTag('TXN-C5-1');
    const refOrig2 = nextTag('TXN-C5-2');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 200000, { txRef: refExact })).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 70000, { txRef: refOrig1 })).status).toBe(201);
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 90000, { txRef: refOrig2 })).status).toBe(201);

    // Cycle 2: billed 200000 => should consume all 70000 from origin 1 first, then all 90000 from origin 2 => balance 40000
    await postCycle(env, nextTag('CYC-C5-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');

    const uses = await q(`
      SELECT p.transaction_reference AS ref, (cu.amount * 100)::bigint::text AS amt
      FROM credit_use cu JOIN payment p USING(payment_id) JOIN bill b ON b.bill_id = cu.bill_id
      WHERE b.bill_number = $1 AND cu.use_kind = 'bill_apply'
      ORDER BY cu.use_id ASC`, [billNo('2025-02-01', tc)]);
    expect(uses.rows.length).toBe(2);
    expect(uses.rows[0].ref).toBe(refOrig1);
    assertZeroDiscrepancy('C5 FIFO origin 1 amount', BigInt(uses.rows[0].amt), 70000n);
    expect(uses.rows[1].ref).toBe(refOrig2);
    assertZeroDiscrepancy('C5 FIFO origin 2 amount', BigInt(uses.rows[1].amt), 90000n);

    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 200000n, paid: 0n, creditForwarded: 0n, creditApplied: 160000n, depositApplied: 0n,
      balance: 40000n, previousBalance: 0n, creditBalance: 0n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 400000n, paid: 360000n, depositApplied: 0n, balance: 40000n, openCredit: 0n });
  });

  it('TC-FR-003-APP-62 one-centavo residual credit and one-centavo residual balance survive consecutive cycles', async () => {
    const env = await buildScenario({ tag: 'C6', tenants: [{ rentPesos: '1000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;

    // Cycle 1: billed 100000, paid 100001 => 1c credit forwarded
    await postCycle(env, nextTag('CYC-C6-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 100001)).status).toBe(201);

    // Cycle 2: billed 100000 => 1c credit applied => balance 99999; pay 99998 => 1c residual balance
    await postCycle(env, nextTag('CYC-C6-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    expect((await payBill(env.landlord, billNo('2025-02-01', tc), 99998)).status).toBe(201);

    // Cycle 3: billed 100000 => previousBalance 1c, totalDue 100001c
    await postCycle(env, nextTag('CYC-C6-03'), '2025-03-01', '2025-04-01', '2025-04-01', '2025-04-05');

    await reconcileBill(env.landlord, billNo('2025-01-01', tc), {
      billed: 100000n, paid: 100001n, creditForwarded: 1n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, previousBalance: 0n, status: 'paid',
    });
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 100000n, paid: 99998n, creditForwarded: 0n, creditApplied: 1n, depositApplied: 0n,
      balance: 1n, previousBalance: 0n, status: 'partial',
    });
    await reconcileBill(env.landlord, billNo('2025-03-01', tc), {
      billed: 100000n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 100000n, previousBalance: 1n, creditBalance: 0n,
    });
    await reconcileTenant(tc, { billed: 300000n, paid: 199999n, depositApplied: 0n, balance: 100001n, openCredit: 0n });
  });
});

// ===========================================================================
// D. Concurrency and idempotency
// ===========================================================================
describe('BE-X3 Group D: Concurrency and idempotency', () => {
  it('TC-FR-003-APP-63 concurrent distinct payments serialize via FOR UPDATE with zero lost updates and exact excess credit', async () => {
    const env = await buildScenario({ tag: 'D1', tenants: [{ rentPesos: '5000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const bn = billNo('2025-01-01', tc);
    await postCycle(env, nextTag('CYC-D1'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    // 4 truly overlapping concurrent payments held at the exact bill FOR UPDATE lock barrier
    // Total 650000c against a 500000c bill => 150000c excess credit
    const amounts = [150000, 175000, 125000, 200000];
    const { results: responses, observedWaiters } = await runWithBillLockBarrier(
      bn,
      amounts.map(amt => () => payBill(env.landlord, bn, amt)),
    );
    expect(observedWaiters).toBe(4);
    for (const res of responses) expect(res.status).toBe(201);

    const pCount = await q(`SELECT count(*)::int AS n FROM payment p JOIN bill b USING(bill_id) WHERE b.bill_number = $1`, [bn]);
    expect(pCount.rows[0].n).toBe(4);

    await reconcileBill(env.landlord, bn, {
      billed: 500000n, paid: 650000n, creditForwarded: 150000n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, status: 'paid', creditBalance: 150000n,
    });
    await reconcileTenant(tc, { billed: 500000n, paid: 650000n, depositApplied: 0n, balance: 0n, openCredit: 150000n });
  });

  it('TC-FR-024-APP-12 concurrent submissions with the same Idempotency-Key persist exactly one payment and one audit row', async () => {
    const env = await buildScenario({ tag: 'D2', tenants: [{ rentPesos: '4000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const bn = billNo('2025-01-01', tc);
    await postCycle(env, nextTag('CYC-D2'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    const sharedKey = k();
    const sharedRef = nextTag('TXN-D2');
    const responses = await Promise.all([
      payBill(env.landlord, bn, 125000, { idemKey: sharedKey, txRef: sharedRef }),
      payBill(env.landlord, bn, 125000, { idemKey: sharedKey, txRef: sharedRef }),
      payBill(env.landlord, bn, 125000, { idemKey: sharedKey, txRef: sharedRef }),
    ]);

    const statuses = responses.map(r => r.status).sort((a, b) => a - b);
    expect(statuses).toEqual([200, 200, 201]);

    const pRows = await q(`SELECT count(*)::int AS n FROM payment WHERE transaction_reference = $1`, [sharedRef]);
    expect(pRows.rows[0].n).toBe(1);

    const auditRows = await q(`SELECT count(*)::int AS n FROM audit_log WHERE action = 'PAYMENT_CREATE' AND target_id = $1`, [sharedRef]);
    expect(auditRows.rows[0].n).toBe(1);

    await reconcileBill(env.landlord, bn, {
      billed: 400000n, paid: 125000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 275000n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 400000n, paid: 125000n, depositApplied: 0n, balance: 275000n });
  });

  it('TC-FR-024-APP-13 sequential replay of a committed payment returns 200 DUPLICATE_IGNORED with zero balance mutation', async () => {
    const env = await buildScenario({ tag: 'D3', tenants: [{ rentPesos: '4000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const bn = billNo('2025-01-01', tc);
    await postCycle(env, nextTag('CYC-D3'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    const idemKey = k();
    const txRef = nextTag('TXN-D3');
    const first = await payBill(env.landlord, bn, 150000, { idemKey, txRef });
    expect(first.status).toBe(201);

    const replay = await payBill(env.landlord, bn, 150000, { idemKey, txRef });
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    const replayBody = await replay.json() as { code: string; resultId: string };
    expect(replayBody.code).toBe('DUPLICATE_IGNORED');
    expect(replayBody.resultId).toBe(txRef);

    const pRows = await q(`SELECT count(*)::int AS n FROM payment WHERE transaction_reference = $1`, [txRef]);
    expect(pRows.rows[0].n).toBe(1);

    await reconcileBill(env.landlord, bn, {
      billed: 400000n, paid: 150000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 250000n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 400000n, paid: 150000n, depositApplied: 0n, balance: 250000n });
  });

  it('TC-FR-024-APP-14 reusing an Idempotency-Key with a different payload returns 422 KEY_REUSE with zero financial mutation', async () => {
    const env = await buildScenario({ tag: 'D4', tenants: [{ rentPesos: '4000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const bn = billNo('2025-01-01', tc);
    await postCycle(env, nextTag('CYC-D4'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    const idemKey = k();
    const txRef = nextTag('TXN-D4');
    expect((await payBill(env.landlord, bn, 100000, { idemKey, txRef })).status).toBe(201);

    await expectProblem(
      await payBill(env.landlord, bn, 200000, { idemKey, txRef }),
      422,
      'KEY_REUSE',
    );

    const pRows = await q(`SELECT count(*)::int AS n FROM payment p JOIN bill b USING(bill_id) WHERE b.bill_number = $1`, [bn]);
    expect(pRows.rows[0].n).toBe(1);

    await reconcileBill(env.landlord, bn, {
      billed: 400000n, paid: 100000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 300000n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 400000n, paid: 100000n, depositApplied: 0n, balance: 300000n });
  });

  it('TC-FR-024-APP-15 concurrent duplicate transactionReference and duplicate officialReceiptNumber commit once and reject the race loser with 409', async () => {
    const env = await buildScenario({ tag: 'D5', tenants: [{ rentPesos: '5000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const bn = billNo('2025-01-01', tc);
    await postCycle(env, nextTag('CYC-D5'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    // Race 1: same transactionReference, different Idempotency-Keys, released simultaneously from FOR UPDATE barrier
    const dupRef = nextTag('TXN-D5-RACE');
    const race1 = await runWithBillLockBarrier(bn, [
      () => payBill(env.landlord, bn, 100000, { txRef: dupRef }),
      () => payBill(env.landlord, bn, 100000, { txRef: dupRef }),
    ]);
    expect(race1.observedWaiters).toBe(2);
    expect(race1.results.map(r => r.status).sort((a, b) => a - b)).toEqual([201, 409]);

    // Race 2: same officialReceiptNumber in same property, different transactionReferences & Idempotency-Keys
    const dupOr = nextTag('OR-D5-RACE');
    const race2 = await runWithBillLockBarrier(bn, [
      () => payBill(env.landlord, bn, 120000, { orNumber: dupOr }),
      () => payBill(env.landlord, bn, 120000, { orNumber: dupOr }),
    ]);
    expect(race2.observedWaiters).toBe(2);
    expect(race2.results.map(r => r.status).sort((a, b) => a - b)).toEqual([201, 409]);

    const pCount = await q(`SELECT count(*)::int AS n FROM payment p JOIN bill b USING(bill_id) WHERE b.bill_number = $1`, [bn]);
    expect(pCount.rows[0].n).toBe(2);

    await reconcileBill(env.landlord, bn, {
      billed: 500000n, paid: 220000n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 280000n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 500000n, paid: 220000n, depositApplied: 0n, balance: 280000n });
  });
});

// ===========================================================================
// E. Reversal and financial restoration
// ===========================================================================
describe('BE-X3 Group E: Reversal and financial restoration', () => {
  it('TC-FR-006-APP-18 reversing an eligible unpaid cycle 2 restores prior partial cycle 1 balance and preserves wire visibility', async () => {
    const env = await buildScenario({ tag: 'E1', tenants: [{ rentPesos: '5000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const cyc1 = nextTag('CYC-E1-01');
    const cyc2 = nextTag('CYC-E1-02');

    await postCycle(env, cyc1, '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 200000)).status).toBe(201);
    await postCycle(env, cyc2, '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');

    // Before reversal: tenant balance = 300000 + 500000 = 800000
    await reconcileTenant(tc, { billed: 1000000n, paid: 200000n, depositApplied: 0n, balance: 800000n });

    // Reverse Cycle 2
    const rev = await post(h, `/v1/billing/runs/${cyc2}/reversal`, { reason: 'Incorrect billing period' }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(rev.status).toBe(201);

    // Database status = 'reversed' and reversed_at set
    const cycRow = await q(`SELECT status, reversed_at, reversal_reason FROM billing_cycle WHERE cycle_code = $1`, [cyc2]);
    expect(cycRow.rows[0].status).toBe('reversed');
    expect(cycRow.rows[0].reversed_at).not.toBeNull();
    expect(cycRow.rows[0].reversal_reason).toBe('Incorrect billing period');

    // Original rent line retained + negating adj:1 line appended
    const items = await q(`
      SELECT bi.item_key, bi.kind, (bi.amount * 100)::bigint::text AS amt
      FROM bill_item bi JOIN bill b USING(bill_id) WHERE b.bill_number = $1 ORDER BY bi.item_id ASC`, [billNo('2025-02-01', tc)]);
    expect(items.rows.map(r => r.item_key)).toEqual(['rent', 'adj:1']);
    assertZeroDiscrepancy('E1 negating adj:1', BigInt(items.rows[1].amt), -500000n);

    // Cycle 2 bill nets to 0; tenant balance restored to exact Cycle 1 remaining 300000
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 0n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n,
      balance: 0n, previousBalance: 300000n, status: 'paid',
    });
    await reconcileTenant(tc, { billed: 500000n, paid: 200000n, depositApplied: 0n, balance: 300000n });

    // Wire visibility on both /v1/billing/runs?status=posted and /v1/billing/cycles?status=posted
    const runsRes = await get(h, `/v1/billing/runs?propertyCode=${env.propertyCode}&status=posted`, { Cookie: env.landlord.cookie });
    expect(runsRes.status).toBe(200);
    const runsBody = await runsRes.json() as { items: { cycleCode: string; status: string; reversedAt: string | null }[] };
    const foundRun = runsBody.items.find(i => i.cycleCode === cyc2);
    expect(foundRun?.status).toBe('posted');
    expect(foundRun?.reversedAt).not.toBeNull();
  });

  it('TC-FR-006-APP-19 reversing a cycle with rent and Largest Remainder utility allocations negates all bills and leaves zero orphan balance', async () => {
    const env = await buildScenario({
      tag: 'E2',
      tenants: [
        { rentPesos: '4000.00', moveIn: '2025-01-01' },
        { rentPesos: '4500.00', moveIn: '2025-01-01' },
        { rentPesos: '5000.00', moveIn: '2025-01-01' },
      ],
      rules: [{ scope: 'unit', method: 'equal' }],
    });
    const cyc = nextTag('CYC-E2');
    const chg = nextTag('CHG-E2');
    await postCycle(env, cyc, '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: chg, amountPesos: '100.01' },
    ]);

    const expectedShares = oracleLargestRemainder(10001n, env.tenancies.map(t => ({ tenancyId: t.tenancyId, weight: 1n })));
    const rev = await post(h, `/v1/billing/runs/${cyc}/reversal`, { reason: 'Wrong utility meter reading' }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(rev.status).toBe(201);

    // Original utility_allocation rows are retained (append-only)
    const allocCount = await q(`SELECT count(*)::int AS n FROM utility_allocation ua JOIN utility_charge uc USING(charge_id) WHERE uc.charge_code = $1`, [chg]);
    expect(allocCount.rows[0].n).toBe(3);

    const rents = [400000n, 450000n, 500000n];
    for (let i = 0; i < 3; i += 1) {
      const t = env.tenancies[i];
      const bn = billNo('2025-01-01', t.tenancyCode);
      const expectedRunTotal = rents[i] + expectedShares.get(t.tenancyId)!;
      const adjRow = await q(`
        SELECT (bi.amount * 100)::bigint::text AS amt FROM bill_item bi JOIN bill b USING(bill_id)
        WHERE b.bill_number = $1 AND bi.item_key = 'adj:1'`, [bn]);
      assertZeroDiscrepancy(`E2 adj:1 for ${t.tenancyCode}`, BigInt(adjRow.rows[0].amt), -expectedRunTotal);

      await reconcileBill(env.landlord, bn, {
        billed: 0n, paid: 0n, creditForwarded: 0n, creditApplied: 0n, depositApplied: 0n, balance: 0n, status: 'paid',
      });
      await reconcileTenant(t.tenancyCode, { billed: 0n, paid: 0n, depositApplied: 0n, balance: 0n });
    }
  });

  it('TC-FR-006-APP-20 prohibited reversal is rejected with 409 ALREADY_PAID when payment or auto-applied credit_use exists, with zero mutation', async () => {
    const env = await buildScenario({ tag: 'E3', tenants: [{ rentPesos: '3000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const cyc1 = nextTag('CYC-E3-01');
    const cyc2 = nextTag('CYC-E3-02');

    // Cycle 1 has direct payment + overpayment (100000c credit forwarded)
    await postCycle(env, cyc1, '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 400000)).status).toBe(201);

    // Cycle 2 has auto-applied credit_use (100000c) and NO direct payment
    await postCycle(env, cyc2, '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');

    // Both Cycle 1 (payment) and Cycle 2 (credit_use) must refuse reversal with 409 ALREADY_PAID
    await expectProblem(
      await post(h, `/v1/billing/runs/${cyc1}/reversal`, { reason: 'Attempt paid cycle' }, authed(env.landlord, { 'Idempotency-Key': k() })),
      409,
      'ALREADY_PAID',
    );
    await expectProblem(
      await post(h, `/v1/billing/runs/${cyc2}/reversal`, { reason: 'Attempt credit-applied cycle' }, authed(env.landlord, { 'Idempotency-Key': k() })),
      409,
      'ALREADY_PAID',
    );

    // Zero mutation on both cycles and bills
    for (const cyc of [cyc1, cyc2]) {
      const cRow = await q(`SELECT status, reversed_at FROM billing_cycle WHERE cycle_code = $1`, [cyc]);
      expect(cRow.rows[0].status).toBe('posted');
      expect(cRow.rows[0].reversed_at).toBeNull();
    }
    await reconcileBill(env.landlord, billNo('2025-02-01', tc), {
      billed: 300000n, paid: 0n, creditForwarded: 0n, creditApplied: 100000n, depositApplied: 0n,
      balance: 200000n, previousBalance: 0n, status: 'partial',
    });
    await reconcileTenant(tc, { billed: 600000n, paid: 400000n, depositApplied: 0n, balance: 200000n, openCredit: 0n });
  });

  it('TC-FR-006-APP-21 reversal replay, second-key repeat, and KEY_REUSE obey idempotency and produce zero duplicate negations', async () => {
    const env = await buildScenario({ tag: 'E4', tenants: [{ rentPesos: '4000.00', moveIn: '2025-01-01' }] });
    const tc = env.tenancies[0].tenancyCode;
    const cyc = nextTag('CYC-E4');
    await postCycle(env, cyc, '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');

    const revKey = k();
    const first = await post(h, `/v1/billing/runs/${cyc}/reversal`, { reason: 'Duplicate run' }, authed(env.landlord, { 'Idempotency-Key': revKey }));
    expect(first.status).toBe(201);

    // Same key + same body => 200 DUPLICATE_IGNORED with X-Idempotent-Replay: true
    const replay = await post(h, `/v1/billing/runs/${cyc}/reversal`, { reason: 'Duplicate run' }, authed(env.landlord, { 'Idempotency-Key': revKey }));
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');

    // Same key + different body => 422 KEY_REUSE
    await expectProblem(
      await post(h, `/v1/billing/runs/${cyc}/reversal`, { reason: 'Changed reason' }, authed(env.landlord, { 'Idempotency-Key': revKey })),
      422,
      'KEY_REUSE',
    );

    // Different key on already-reversed cycle => 200 POSTED existing result (no duplicate adjustment or audit row)
    const second = await post(h, `/v1/billing/runs/${cyc}/reversal`, { reason: 'Another attempt' }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(second.status).toBe(200);
    expect(second.headers.get('X-Idempotent-Replay')).toBe('false');

    const adjCount = await q(`SELECT count(*)::int AS n FROM bill_item bi JOIN bill b USING(bill_id) WHERE b.bill_number = $1 AND bi.kind = 'adjustment'`, [billNo('2025-01-01', tc)]);
    expect(adjCount.rows[0].n).toBe(1);
    const auditCount = await q(`SELECT count(*)::int AS n FROM audit_log WHERE action = 'BILLING_RUN_REVERSAL' AND target_id = $1`, [cyc]);
    expect(auditCount.rows[0].n).toBe(1);

    await reconcileTenant(tc, { billed: 0n, paid: 0n, depositApplied: 0n, balance: 0n });
  });
});

// ===========================================================================
// F. Boundary and multi-cycle settlement stress scenarios
// ===========================================================================
describe('BE-X3 Group F: Boundary and multi-cycle settlement stress scenarios', () => {
  it('TC-FR-003-APP-64 large population (10 tenants, 2 cycles, 3 prime-centavo utilities/cycle, mixed payments) conserves every centavo', async () => {
    const tenantSpecs: TenantSpec[] = Array.from({ length: 10 }, (_, i) => ({
      rentPesos: `${3500 + i * 250}.00`,
      moveIn: '2025-01-01',
    }));
    const env = await buildScenario({
      tag: 'F1',
      tenants: tenantSpecs,
      rules: [
        { scope: 'unit', utilityType: 'electricity', method: 'equal' },
        { scope: 'unit', utilityType: 'water', method: 'equal' },
        { scope: 'unit', utilityType: 'internet', method: 'equal' },
      ],
    });

    // Prime centavo totals: 100003c, 77779c, 50009c per cycle
    await postCycle(env, nextTag('CYC-F1-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05', [
      { code: nextTag('CHG-F1-E1'), amountPesos: '1000.03', utilityType: 'electricity' },
      { code: nextTag('CHG-F1-W1'), amountPesos: '777.79', utilityType: 'water' },
      { code: nextTag('CHG-F1-I1'), amountPesos: '500.09', utilityType: 'internet' },
    ]);

    const weights = env.tenancies.map(t => ({ tenancyId: t.tenancyId, weight: 1n }));
    const e1 = oracleLargestRemainder(100003n, weights);
    const w1 = oracleLargestRemainder(77779n, weights);
    const i1 = oracleLargestRemainder(50009n, weights);

    // Mixed payments on Cycle 1: even indices pay partial 200000c; odd indices overpay by +50000c
    const c1Paid = new Map<bigint, bigint>();
    const c1CreditFwd = new Map<bigint, bigint>();
    for (let idx = 0; idx < 10; idx += 1) {
      const t = env.tenancies[idx];
      const rent = BigInt(3500 + idx * 250) * 100n;
      const billed1 = rent + e1.get(t.tenancyId)! + w1.get(t.tenancyId)! + i1.get(t.tenancyId)!;
      if (idx % 2 === 0) {
        expect((await payBill(env.landlord, billNo('2025-01-01', t.tenancyCode), 200000)).status).toBe(201);
        c1Paid.set(t.tenancyId, 200000n);
        c1CreditFwd.set(t.tenancyId, 0n);
      } else {
        const payAmt = billed1 + 50000n;
        expect((await payBill(env.landlord, billNo('2025-01-01', t.tenancyCode), Number(payAmt))).status).toBe(201);
        c1Paid.set(t.tenancyId, payAmt);
        c1CreditFwd.set(t.tenancyId, 50000n);
      }
    }

    await postCycle(env, nextTag('CYC-F1-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05', [
      { code: nextTag('CHG-F1-E2'), amountPesos: '1000.03', utilityType: 'electricity' },
      { code: nextTag('CHG-F1-W2'), amountPesos: '777.79', utilityType: 'water' },
      { code: nextTag('CHG-F1-I2'), amountPesos: '500.09', utilityType: 'internet' },
    ]);

    for (let idx = 0; idx < 10; idx += 1) {
      const t = env.tenancies[idx];
      const rent = BigInt(3500 + idx * 250) * 100n;
      const utilSum = e1.get(t.tenancyId)! + w1.get(t.tenancyId)! + i1.get(t.tenancyId)!;
      const billed1 = rent + utilSum;
      const billed2 = rent + utilSum;
      const paid1 = c1Paid.get(t.tenancyId)!;
      const fwd1 = c1CreditFwd.get(t.tenancyId)!;
      const bal1 = billed1 - paid1 + fwd1;
      const bal2 = billed2 - fwd1; // fwd1 auto-applied to Cycle 2

      await reconcileBill(env.landlord, billNo('2025-01-01', t.tenancyCode), {
        billed: billed1, paid: paid1, creditForwarded: fwd1, creditApplied: 0n, depositApplied: 0n, balance: bal1,
      });
      await reconcileBill(env.landlord, billNo('2025-02-01', t.tenancyCode), {
        billed: billed2, paid: 0n, creditForwarded: 0n, creditApplied: fwd1, depositApplied: 0n,
        balance: bal2, previousBalance: bal1, creditBalance: 0n,
      });
      await reconcileTenant(t.tenancyCode, {
        billed: billed1 + billed2, paid: paid1, depositApplied: 0n, balance: bal1 + bal2, openCredit: 0n,
      });
    }
  });

  it('TC-FR-007-APP-14 multi-cycle overpayment credit + move-out final bill + deposit settlement + credit refund payout conserve every centavo', async () => {
    const env = await buildScenario({
      tag: 'F2',
      tenants: [{ rentPesos: '4000.00', moveIn: '2025-01-01', depositPesos: '5000.00' }],
    });
    const t = env.tenancies[0];
    const tc = t.tenancyCode;

    // Hold 500000c deposit
    expect((await post(h, `/v1/tenancies/${tc}/deposit-settlements`, {
      kind: 'deposit_hold', amountCentavos: 500000, currency: 'PHP',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    // Cycle 1: billed 400000c, overpaid by 650000c => 250000c credit forwarded
    await postCycle(env, nextTag('CYC-F2-01'), '2025-01-01', '2025-02-01', '2025-02-01', '2025-02-05');
    expect((await payBill(env.landlord, billNo('2025-01-01', tc), 650000)).status).toBe(201);

    // Cycle 2: billed 400000c => 250000c credit applied, pay 350000c => 200000c new credit forwarded
    await postCycle(env, nextTag('CYC-F2-02'), '2025-02-01', '2025-03-01', '2025-03-01', '2025-03-05');
    expect((await payBill(env.landlord, billNo('2025-02-01', tc), 350000)).status).toBe(201);

    // Create Cycle 3 for move-out close and close tenancy via API (creates final bill)
    const closeCycle = nextTag('CYC-F2-03');
    expect((await post(h, '/v1/billing/cycles', {
      cycleCode: closeCycle, propertyCode: env.propertyCode,
      periodStart: '2025-03-01', periodEnd: '2025-04-01', billingDate: '2025-04-01', dueDate: '2025-04-05',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    const closeRes = await post(h, `/v1/tenancies/${tc}/close`, {
      moveOut: '2025-03-15', billingCycleCode: closeCycle,
    }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(closeRes.status).toBe(200);
    const finRow = await q(`SELECT bill_number FROM bill WHERE tenancy_id = $1 AND kind = 'final'`, [t.tenancyId.toString()]);
    expect(finRow.rows.length).toBe(1);
    const finalBillNumber = finRow.rows[0].bill_number as string;

    // Add a 300000c move-out adjustment via the real adjustment API; 200000c credit auto-applies => remaining 100000c
    expect((await post(h, `/v1/bills/${finalBillNumber}/adjustments`, {
      amountCentavos: 300000, currency: 'PHP', reason: 'Move-out restoration',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    // Apply 100000c from deposit to cover remaining final bill balance, refund 400000c deposit, add 50000c overpayment, then settle
    expect((await post(h, `/v1/tenancies/${tc}/deposit-settlements`, {
      kind: 'deposit_apply', billNumber: finalBillNumber, amountCentavos: 100000, currency: 'PHP',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await post(h, `/v1/tenancies/${tc}/deposit-settlements`, {
      kind: 'refund', amountCentavos: 400000, currency: 'PHP',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);
    expect((await payBill(env.landlord, finalBillNumber, 50000)).status).toBe(201);

    // Settle deposit pool => database trigger emits credit_refund of 50000c
    expect((await post(h, `/v1/tenancies/${tc}/deposit-settlements`, {
      kind: 'settlement', amountCentavos: 0, currency: 'PHP',
    }, authed(env.landlord, { 'Idempotency-Key': k() }))).status).toBe(201);

    // Verify credit_refund owed = 50000c, then pay it out
    const refundsRes = await get(h, `/v1/tenancies/${tc}/credit-refunds`, { Cookie: env.landlord.cookie });
    expect(refundsRes.status).toBe(200);
    const refundsBody = await refundsRes.json() as { items: { refundCode: string; amountCentavos: number; status: string }[] };
    expect(refundsBody.items.length).toBe(1);
    assertZeroDiscrepancy('F2 credit_refund owed', BigInt(refundsBody.items[0].amountCentavos), 50000n);
    expect(refundsBody.items[0].status).toBe('owed');

    const payoutRes = await post(h, `/v1/credit-refunds/${refundsBody.items[0].refundCode}/payout`, {
      transactionReference: nextTag('REF-PAYOUT'),
    }, authed(env.landlord, { 'Idempotency-Key': k() }));
    expect(payoutRes.status).toBe(201);

    // Final bill & tenant balance reconcile to exact 0c balance, 0c open credit, 0c refund owed
    await reconcileBill(env.landlord, finalBillNumber, {
      billed: 300000n, paid: 50000n, creditForwarded: 50000n, creditApplied: 200000n, depositApplied: 100000n,
      balance: 0n, previousBalance: 0n, creditBalance: 0n, creditRefundOwed: 0n, status: 'paid',
    });
    await reconcileTenant(tc, {
      billed: 1100000n, paid: 1050000n, depositApplied: 100000n, balance: 0n, openCredit: 0n,
    });
  });
});

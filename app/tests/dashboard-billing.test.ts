// ADR0030 dashboard billing figures on real PostgreSQL 16 (contract 1.10.0,
// GET /v1/dashboard/summary billing). Every figure is read from v_bill_paid,
// the derivation of the statement reads, over the property's regular and
// final bills: still owed = balances above zero (D4), overdue = the past-due
// bills (D5 and D9 as amended: balance above zero and due date before the
// Asia/Manila date of the read, partly paid or not), latestCycle = the posted cycle with the greatest period_start
// with its bills, billed and collected = billed - balance (D6). The fixture
// exercises each kind of money the view counts: a payment, the part of an
// overpayment carried forward as credit and the credit applied to the next
// bill, a negative adjustment, a verified damage charge on a final bill, a
// deposit apply, and a bill pushed below zero by an adjustment. Dates near
// today are set against the Asia/Manila date and kept two days away from it;
// the derived status (v_bill_paid, on the Asia/Manila date since migration 022,
// ADR0035) and the past-due rule agree on every bill; the day boundary itself is tested
// on PROP-DBB-D through an app connection whose session date differs from
// the Asia/Manila date. GET /v1/bills takes the matching pastDue and
// propertyCode filters (ADR0030 D12).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../core/db.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, testConfig, type Harness, type Session } from './helpers.ts';
import { bill, cycle, payment, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-DBB-A only
let tenant: Session;
let adminId: string;
/** Asia/Manila calendar dates read from the database clock: today, and days relative to it. */
let manila: { today: string; minus1: string; minus2: string; minus5: string; plus2: string };

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);
const rent = (amount: string) => ({ key: 'rent', kind: 'rent' as const, description: 'Synthetic rent', amount });
const adj = (n: number, amount: string) => ({ key: `adj:${n}`, kind: 'adjustment' as const, description: 'Synthetic adjustment', amount });

type Billing = {
  currency: 'PHP'; outstandingBills: number; outstandingCentavos: number; overdueBills: number; overdueCentavos: number;
  latestCycle: { cycleCode: string; periodStart: string; periodEnd: string; dueDate: string; bills: number; billedCentavos: number; collectedCentavos: number } | null;
};
type Statement = { billNumber: string; balanceCentavos: number; status: string; dueDate: string };
type BillPage = { items: Statement[]; total: number };

async function bills(session: Session, query: string, harnessFor: Harness = h): Promise<BillPage> {
  const res = await get(harnessFor, `/v1/bills?limit=100${query}`, { Cookie: session.cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as BillPage;
}

async function billing(session: Session, property: string): Promise<Billing> {
  const res = await get(h, `/v1/dashboard/summary?propertyCode=${property}`, { Cookie: session.cookie });
  expect(res.status).toBe(200);
  return ((await res.json()) as { billing: Billing }).billing;
}

async function post(code: string): Promise<void> {
  await q(`UPDATE billing_cycle SET status='posted',posted_at=now(),run_idempotency_key=$2 WHERE cycle_code=$1`, [code, `run-${code}`]);
}

/** Close a stay into cycleCode (the close creates the final bill header) and record a verified tenant-caused damage of `amount`, which lands on that bill. */
async function closeWithDamage(tenancyCode: string, spaceCode: string, cycleCode: string, upper: string, amount: string): Promise<void> {
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT 'ASSET-'||$1,r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [tenancyCode, spaceCode]);
  await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    SELECT 'COND-IN-'||$1,a.asset_id,i.inspection_id,i.tenancy_id,'good',$2 FROM inspection i, property_asset a
    WHERE i.inspection_code='INSP-IN-'||$1 AND a.asset_code='ASSET-'||$1`, [tenancyCode, adminId]);
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$2 WHERE inspection_code='INSP-IN-'||$1`, [tenancyCode, adminId]);
  const client = await h.fixtures.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code=$1),true)`, [cycleCode]);
    await client.query(`UPDATE tenancy SET status='ended',stay=daterange(lower(stay),$2::date,'[)'),closed_at=now() WHERE tenancy_code=$1`, [tenancyCode, upper]);
    await client.query('COMMIT');
  } finally { client.release(); }
  await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    SELECT 'COND-OUT-'||$1,a.asset_id,i.inspection_id,i.tenancy_id,'damaged',$2 FROM inspection i, property_asset a
    WHERE i.inspection_code='INSP-OUT-'||$1 AND a.asset_code='ASSET-'||$1`, [tenancyCode, adminId]);
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$2 WHERE inspection_code='INSP-OUT-'||$1`, [tenancyCode, adminId]);
  await q(`INSERT INTO issue_category(category_code,name) VALUES('CAT-DBB-BED','dbb bed') ON CONFLICT DO NOTHING`);
  await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
    SELECT 'REP-'||$1,a.unit_id,a.room_id,a.bed_space_id,i.tenancy_id,i.inspection_id,a.asset_id,(SELECT issue_category_id FROM issue_category WHERE category_code='CAT-DBB-BED'),
      (SELECT condition_id FROM condition_record WHERE condition_code='COND-IN-'||$1),'Synthetic tenant-caused damage',$2
    FROM inspection i, property_asset a WHERE i.inspection_code='INSP-OUT-'||$1 AND a.asset_code='ASSET-'||$1`, [tenancyCode, adminId]);
  await q(`UPDATE damage_report SET classification='tenant_caused',status='VERIFIED',verified_by=$2,verified_at=now() WHERE report_code='REP-'||$1`, [tenancyCode, adminId]);
  const [vc] = await q(`INSERT INTO verified_charge(inspection_id,report_id,tenancy_id,amount,classification_snapshot,verified_by,verified_at,evidence_refs)
    SELECT i.inspection_id,(SELECT report_id FROM damage_report WHERE report_code='REP-'||$1),i.tenancy_id,$2,'tenant_caused',$3,now(),ARRAY['EV-00000000-0000-4000-8000-0000000000db']
    FROM inspection i WHERE i.inspection_code='INSP-OUT-'||$1 RETURNING verified_charge_id, inspection_id`, [tenancyCode, amount, adminId]);
  // The verified charge appends its damage line to the final bill in the same statement (FR-018).
  expect(vc.verified_charge_id).toBeDefined();
}

beforeAll(async () => {
  h = harness();
  [manila] = (await rows(h.fixtures, `SELECT d::text AS today, (d - 1)::text AS minus1, (d - 2)::text AS minus2, (d - 5)::text AS minus5, (d + 2)::text AS plus2
    FROM (SELECT (now() AT TIME ZONE 'Asia/Manila')::date AS d) x`)) as typeof manila[];
  for (const code of ['PROP-DBB-A', 'PROP-DBB-B', 'PROP-DBB-C', 'PROP-DBB-D']) await ensureProperty(h.fixtures, code);
  const a = await createUser(h.fixtures, 'admin');
  adminId = a.id;
  admin = await login(h, a.email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-DBB-A', 'PROP-DBB-D'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);

  // PROP-DBB-A: four stays on one room; two posted cycles (July, August) and an open September.
  await space(h.fixtures, 'PROP-DBB-A', 'U-DBB-A1');
  for (const n of [1, 2, 3, 4]) await tenancy(h.fixtures, `TEN-DBB-${n}`, `U-DBB-A1-R1-B${n}`, `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-DBB-A', 'CYC-DBB-07', '2026-07-01', '2026-08-01', '2026-07-31', '2026-08-05');
  await cycle(h.fixtures, 'PROP-DBB-A', 'CYC-DBB-08', '2026-08-01', '2026-09-01', '2026-08-31', '2026-09-05');
  await cycle(h.fixtures, 'PROP-DBB-A', 'CYC-DBB-09', '2026-09-01', '2026-10-01', '2026-09-30', '2099-12-31');
  // July: TEN-1 pays 1,500.00 on a 1,000.00 bill (500.00 carried forward); TEN-2 pays nothing (overdue).
  await bill(h.fixtures, 'B-DBB-07-1', 'CYC-DBB-07', 'TEN-DBB-1', '2026-07-31', '2026-08-05', [rent('1000.00')]);
  await bill(h.fixtures, 'B-DBB-07-2', 'CYC-DBB-07', 'TEN-DBB-2', '2026-07-31', '2026-08-05', [rent('1000.00')]);
  // August: TEN-1 1,000.00 less a 100.00 adjustment (the July credit applies 500.00 when it is created);
  // TEN-2 pays 300.00 of 1,000.00; TEN-3 moves out with a 300.00 damage charge on its final bill and a 200.00 deposit apply.
  await bill(h.fixtures, 'B-DBB-08-1', 'CYC-DBB-08', 'TEN-DBB-1', '2026-08-31', '2026-09-05', [rent('1000.00'), adj(1, '-100.00')]);
  await bill(h.fixtures, 'B-DBB-08-2', 'CYC-DBB-08', 'TEN-DBB-2', '2026-08-31', '2026-09-05', [rent('1000.00')]);
  await payment(h.fixtures, 'B-DBB-07-1', 'DBB-PAY-1', '1500.00', '2026-08-01T10:00:00+08:00');
  await payment(h.fixtures, 'B-DBB-08-2', 'DBB-PAY-2', '300.00', '2026-09-01T10:00:00+08:00');
  await closeWithDamage('TEN-DBB-3', 'U-DBB-A1-R1-B3', 'CYC-DBB-08', '2026-08-31', '300.00');
  await q(`INSERT INTO deposit_settlement(tenancy_id,amount,kind) SELECT tenancy_id,1000,'deposit_hold' FROM tenancy WHERE tenancy_code='TEN-DBB-3'`);
  await q(`INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind) SELECT t.tenancy_id,b.bill_id,200,'deposit_apply'
    FROM tenancy t, bill b WHERE t.tenancy_code='TEN-DBB-3' AND b.bill_number='FINAL-CYC-DBB-08-TEN-DBB-3'`);
  await post('CYC-DBB-07');
  await post('CYC-DBB-08');
  // September (open), two days either side of the Asia/Manila date: TEN-2 due two days ago (overdue), TEN-4
  // due in two days (unpaid, not due yet, BR-PAY-05), TEN-1 pushed below zero by a 300.00 negative adjustment on a 100.00 bill.
  await bill(h.fixtures, 'B-DBB-09-2', 'CYC-DBB-09', 'TEN-DBB-2', manila.minus5, manila.minus2, [rent('1000.00')]);
  await bill(h.fixtures, 'B-DBB-09-4', 'CYC-DBB-09', 'TEN-DBB-4', manila.minus5, manila.plus2, [rent('1000.00')]);
  await bill(h.fixtures, 'B-DBB-09-1', 'CYC-DBB-09', 'TEN-DBB-1', '2026-09-30', '2099-12-31', [rent('100.00'), adj(1, '-300.00')]);

  // PROP-DBB-B: one posted cycle with one unpaid, overdue bill (never counted for PROP-DBB-A).
  await space(h.fixtures, 'PROP-DBB-B', 'U-DBB-B1');
  await tenancy(h.fixtures, 'TEN-DBB-B', 'U-DBB-B1-R1-B1', `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-DBB-B', 'CYC-DBB-B-08', '2026-08-01', '2026-09-01', '2026-08-31', '2026-09-05');
  await bill(h.fixtures, 'B-DBB-B-08', 'CYC-DBB-B-08', 'TEN-DBB-B', '2026-08-31', '2026-09-05', [rent('5000.00')]);
  await post('CYC-DBB-B-08');

  // PROP-DBB-C: an open cycle with one bill and no posted cycle.
  await space(h.fixtures, 'PROP-DBB-C', 'U-DBB-C1');
  await tenancy(h.fixtures, 'TEN-DBB-C', 'U-DBB-C1-R1-B1', `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-DBB-C', 'CYC-DBB-C-09', '2026-09-01', '2026-10-01', '2026-09-30', '2099-12-31');
  await bill(h.fixtures, 'B-DBB-C-09', 'CYC-DBB-C-09', 'TEN-DBB-C', '2026-09-30', '2099-12-31', [rent('750.00')]);

  // PROP-DBB-D, the Asia/Manila day boundary (D9): an open cycle with bills due yesterday and today on the
  // Manila date. D-1 unpaid and D-3 partly paid, both due yesterday (past due); D-2 unpaid, due today (not past
  // due yet); D-4 paid in full, due yesterday (nothing owed); D-5 partly paid, due in two days (partial, not past due).
  await space(h.fixtures, 'PROP-DBB-D', 'U-DBB-D1');
  for (const n of [1, 2, 3, 4]) await tenancy(h.fixtures, `TEN-DBB-D${n}`, `U-DBB-D1-R1-B${n}`, `'2026-01-01'::date`);
  await space(h.fixtures, 'PROP-DBB-D', 'U-DBB-D2');
  await tenancy(h.fixtures, 'TEN-DBB-D5', 'U-DBB-D2-R1-B1', `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-DBB-D', 'CYC-DBB-D-09', '2026-09-01', '2026-10-01', '2026-09-30', '2099-12-31');
  const due: [string, string, string][] = [['B-DBB-D-1', 'TEN-DBB-D1', manila.minus1], ['B-DBB-D-2', 'TEN-DBB-D2', manila.today],
    ['B-DBB-D-3', 'TEN-DBB-D3', manila.minus1], ['B-DBB-D-4', 'TEN-DBB-D4', manila.minus1], ['B-DBB-D-5', 'TEN-DBB-D5', manila.plus2]];
  for (const [number, tenancyCode, dueDate] of due) await bill(h.fixtures, number, 'CYC-DBB-D-09', tenancyCode, manila.minus5, dueDate, [rent('1000.00')]);
  const paidAt = new Date().toISOString();
  await payment(h.fixtures, 'B-DBB-D-3', 'DBB-PAY-D3', '300.00', paidAt);
  await payment(h.fixtures, 'B-DBB-D-4', 'DBB-PAY-D4', '1000.00', paidAt);
  await payment(h.fixtures, 'B-DBB-D-5', 'DBB-PAY-D5', '400.00', paidAt);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('ADR0030 dashboard billing figures (GET /v1/dashboard/summary billing)', () => {
  it('TC-FR-016-APP-03 the fixture bills read as the statement reads derive them (payments, credit forward and apply, adjustments, damage, deposit apply)', async () => {
    const statements = await q(`SELECT bill_number, (balance*100)::bigint::text AS balance, status FROM v_bill_paid WHERE (bill_number LIKE 'B-DBB-%' AND bill_number NOT LIKE 'B-DBB-D-%') OR bill_number LIKE 'FINAL-CYC-DBB-%' ORDER BY bill_number`);
    expect(statements).toEqual([
      { bill_number: 'B-DBB-07-1', balance: '0', status: 'paid' }, // 1,500.00 paid, 500.00 carried forward
      { bill_number: 'B-DBB-07-2', balance: '100000', status: 'overdue' },
      { bill_number: 'B-DBB-08-1', balance: '40000', status: 'partial' }, // 900.00 billed, 500.00 credit applied
      { bill_number: 'B-DBB-08-2', balance: '70000', status: 'partial' },
      { bill_number: 'B-DBB-09-1', balance: '-20000', status: 'paid' }, // below zero after the -300.00 adjustment
      { bill_number: 'B-DBB-09-2', balance: '100000', status: 'overdue' }, // due two days ago
      { bill_number: 'B-DBB-09-4', balance: '100000', status: 'unpaid' }, // due in two days: not due yet
      { bill_number: 'B-DBB-B-08', balance: '500000', status: 'overdue' },
      { bill_number: 'B-DBB-C-09', balance: '75000', status: 'unpaid' },
      { bill_number: 'FINAL-CYC-DBB-08-TEN-DBB-3', balance: '10000', status: 'partial' }, // 300.00 damage less 200.00 deposit apply
    ]);
  });

  it('TC-FR-016-APP-04 a landlord reads the granted property: still owed sums balances above zero over regular and final bills of open and posted cycles; overdue counts every past-due bill with a balance, partly paid or not; the latest posted cycle carries its bills, billed and collected', async () => {
    expect(await billing(landlord, 'PROP-DBB-A')).toEqual({
      currency: 'PHP',
      // 1,000.00 (07-2) + 400.00 (08-1) + 700.00 (08-2) + 100.00 (final) + 1,000.00 (09-2) + 1,000.00 (09-4); 09-1 below zero and 07-1 paid are not counted.
      outstandingBills: 6, outstandingCentavos: 420000,
      // Past due with a balance (ADR0030 D5 as amended): 07-2 and 09-2 (nothing settled) and 08-1, 08-2 and the final bill
      // (partly settled, status partial): 1,000.00 + 1,000.00 + 400.00 + 700.00 + 100.00. 09-4 is not due yet.
      overdueBills: 5, overdueCentavos: 320000,
      // CYC-DBB-09 has a later period but is open, so August is the latest run result.
      // Billed 900.00 + 1,000.00 + 300.00; collected 500.00 credit applied + 300.00 paid + 200.00 deposit applied.
      latestCycle: { cycleCode: 'CYC-DBB-08', periodStart: '2026-08-01', periodEnd: '2026-09-01', dueDate: '2026-09-05', bills: 3, billedCentavos: 220000, collectedCentavos: 100000 },
    });
  });

  it('TC-FR-016-APP-05 the figures agree with the statement reads: still owed with the balances above zero on GET /v1/bills?propertyCode and overdue with GET /v1/bills?pastDue=true&propertyCode, bill for bill', async () => {
    const all = await bills(landlord, '&propertyCode=PROP-DBB-A');
    const overdue = await bills(landlord, '&pastDue=true&propertyCode=PROP-DBB-A');
    const owed = all.items.filter(s => s.balanceCentavos > 0);
    const b = await billing(landlord, 'PROP-DBB-A');
    expect(all.total).toBe(all.items.length);
    expect(b.outstandingBills).toBe(owed.length);
    expect(b.outstandingCentavos).toBe(owed.reduce((n, s) => n + s.balanceCentavos, 0));
    expect(b.overdueBills).toBe(overdue.total);
    expect(b.overdueCentavos).toBe(overdue.items.reduce((n, s) => n + s.balanceCentavos, 0));
    expect(overdue.items.map(s => s.billNumber).sort()).toEqual(['B-DBB-07-2', 'B-DBB-08-1', 'B-DBB-08-2', 'B-DBB-09-2', 'FINAL-CYC-DBB-08-TEN-DBB-3']);
  });

  it('TC-FR-016-APP-06 each property reads only its own bills: an admin reads PROP-DBB-B; a property with no posted cycle reads latestCycle null but still owes its open-cycle bill', async () => {
    expect(await billing(admin, 'PROP-DBB-B')).toEqual({
      currency: 'PHP', outstandingBills: 1, outstandingCentavos: 500000, overdueBills: 1, overdueCentavos: 500000,
      latestCycle: { cycleCode: 'CYC-DBB-B-08', periodStart: '2026-08-01', periodEnd: '2026-09-01', dueDate: '2026-09-05', bills: 1, billedCentavos: 500000, collectedCentavos: 0 },
    });
    expect(await billing(admin, 'PROP-DBB-C')).toEqual({ currency: 'PHP', outstandingBills: 1, outstandingCentavos: 75000, overdueBills: 0, overdueCentavos: 0, latestCycle: null });
    // The landlord's PROP-DBB-A figures are unchanged by the other properties' bills.
    expect((await billing(landlord, 'PROP-DBB-A')).outstandingCentavos).toBe(420000);
  });

  it('TC-FR-016-APP-07 property-wide money stays staff only: an ungranted property is the same 404 with no figure; a tenant is 403; signed out is 401', async () => {
    const outside = await expectProblem(await get(h, '/v1/dashboard/summary?propertyCode=PROP-DBB-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect(JSON.stringify(outside)).not.toContain('billing');
    await expectProblem(await get(h, '/v1/dashboard/summary?propertyCode=PROP-DBB-A', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/dashboard/summary?propertyCode=PROP-DBB-A'), 401, 'SESSION_INVALID');
  });

  it('TC-FR-016-APP-08 the read writes nothing, and posting a later cycle makes it the latest run result (its bills, billed and collected)', async () => {
    const before = await q(`SELECT (SELECT count(*) FROM audit_log)::int AS audit, (SELECT count(*) FROM bill)::int AS bills, (SELECT count(*) FROM payment)::int AS payments`);
    await billing(landlord, 'PROP-DBB-A');
    expect(await q(`SELECT (SELECT count(*) FROM audit_log)::int AS audit, (SELECT count(*) FROM bill)::int AS bills, (SELECT count(*) FROM payment)::int AS payments`)).toEqual(before);
    await post('CYC-DBB-09');
    const after = await billing(landlord, 'PROP-DBB-A');
    // Billed 1,000.00 + 1,000.00 - 200.00; collected = billed - balance per bill = 0 + 0 + 0 (the bill below zero reads billed -200.00 and balance -200.00).
    expect(after.latestCycle).toEqual({ cycleCode: 'CYC-DBB-09', periodStart: '2026-09-01', periodEnd: '2026-10-01', dueDate: '2099-12-31', bills: 3, billedCentavos: 180000, collectedCentavos: 0 });
    expect(after.outstandingCentavos).toBe(420000);
  });

  it('TC-FR-016-APP-09 a partly paid bill past its due date counts in overdue while its statement still reads partial; a partly paid bill not yet due does not count', async () => {
    const pastDue = await bills(landlord, '&pastDue=true&propertyCode=PROP-DBB-A');
    const partial = pastDue.items.filter(s => s.status === 'partial').map(s => s.billNumber).sort();
    // The derived status is unchanged (ADR0030 amendment, design b): the three partly settled bills still read partial.
    expect(partial).toEqual(['B-DBB-08-1', 'B-DBB-08-2', 'FINAL-CYC-DBB-08-TEN-DBB-3']);
    expect((await bills(landlord, '&status=overdue&propertyCode=PROP-DBB-A')).items.map(s => s.billNumber).sort()).toEqual(['B-DBB-07-2', 'B-DBB-09-2']);
    const b = await billing(landlord, 'PROP-DBB-A');
    // Overdue = the two unsettled bills (2,000.00) plus the balances of the three partly settled ones (400.00 + 700.00 + 100.00).
    expect(b.overdueCentavos).toBe(200000 + 40000 + 70000 + 10000);
    // PROP-DBB-D: D-5 is partly paid (600.00 left) but due in two days, so it is still owed and not overdue.
    const d = await billing(landlord, 'PROP-DBB-D');
    expect(d.outstandingBills).toBe(4);
    expect(d.outstandingCentavos).toBe(100000 + 100000 + 70000 + 60000);
    expect((await bills(landlord, '&propertyCode=PROP-DBB-D&status=partial')).items.map(s => s.billNumber).sort()).toEqual(['B-DBB-D-3', 'B-DBB-D-5']);
  });

  it('TC-FR-016-APP-10 overdue turns over on the Asia/Manila date, not the database session date: due yesterday counts, due today does not, and the bill list agrees', async () => {
    // An app connection whose session time zone puts current_date one day away from the Asia/Manila date right now.
    const [{ hour }] = await q(`SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Manila')::int AS hour`);
    const zone = hour < 20 ? 'Etc/GMT+12' : 'Etc/GMT-14'; // UTC-12 is the day before Manila until 20:00 Manila; UTC+14 the day after from 18:00
    const skewed = createDatabase(testConfig().databaseUrl);
    skewed.pool.on('connect', client => { void client.query(`SET TIME ZONE '${zone}'`); });
    const hs = harness({ database: skewed });
    try {
      const [clock] = (await skewed.pool.query(`SELECT current_date::text AS session, (now() AT TIME ZONE 'Asia/Manila')::date::text AS manila`)).rows;
      expect(clock.session).not.toBe(clock.manila);
      for (const harnessFor of [h, hs]) {
        const res = await get(harnessFor, '/v1/dashboard/summary?propertyCode=PROP-DBB-D', { Cookie: landlord.cookie });
        const b = ((await res.json()) as { billing: Billing }).billing;
        // D-1 (1,000.00 unpaid) and D-3 (700.00 left after 300.00 paid) are due yesterday; D-2 is due today; D-4 is paid; D-5 is not due.
        expect({ bills: b.overdueBills, centavos: b.overdueCentavos }).toEqual({ bills: 2, centavos: 170000 });
        const list = await bills(landlord, '&pastDue=true&propertyCode=PROP-DBB-D', harnessFor);
        expect(list.items.map(s => s.billNumber).sort()).toEqual(['B-DBB-D-1', 'B-DBB-D-3']);
        expect(list.items.every(s => s.dueDate === manila.minus1)).toBe(true);
      }
    } finally { await hs.close(); }
  });
});

describe('ADR0035 bill status on the Asia/Manila date agrees with the dashboard and pastDue', () => {
  /** An app connection whose session time zone puts current_date one day away from the Asia/Manila date right now (as in TC-FR-016-APP-10). */
  async function skewedHarness(): Promise<{ hs: Harness; skewed: ReturnType<typeof createDatabase> }> {
    const [{ hour }] = await q(`SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Manila')::int AS hour`);
    const zone = hour < 20 ? 'Etc/GMT+12' : 'Etc/GMT-14';
    const skewed = createDatabase(testConfig().databaseUrl);
    skewed.pool.on('connect', client => { void client.query(`SET TIME ZONE '${zone}'`); });
    const hs = harness({ database: skewed });
    const [clock] = (await skewed.pool.query(`SELECT current_date::text AS session, (now() AT TIME ZONE 'Asia/Manila')::date::text AS manila`)).rows;
    expect(clock.session).not.toBe(clock.manila);
    return { hs, skewed };
  }
  const D = ['B-DBB-D-1', 'B-DBB-D-2', 'B-DBB-D-3', 'B-DBB-D-4', 'B-DBB-D-5'];
  // D-1 unpaid and due yesterday (Manila): overdue. D-2 unpaid and due today: unpaid. D-3 partly paid, due yesterday: partial.
  // D-4 paid. D-5 partly paid, due in two days: partial. The same on every connection, whatever its session date.
  const EXPECTED = { 'B-DBB-D-1': 'overdue', 'B-DBB-D-2': 'unpaid', 'B-DBB-D-3': 'partial', 'B-DBB-D-4': 'paid', 'B-DBB-D-5': 'partial' };

  it('TC-FR-005-APP-12 the statement status follows the Asia/Manila date on every bill read (list, status filter, single statement, billing history) and equals the view read on the same connection', async () => {
    const { hs, skewed } = await skewedHarness();
    try {
      for (const [harnessFor, pool] of [[h, h.database.pool], [hs, skewed.pool]] as const) {
        const view = (await pool.query(`SELECT bill_number, status FROM v_bill_paid WHERE bill_number = ANY($1) ORDER BY bill_number`, [D])).rows as { bill_number: string; status: string }[];
        expect(Object.fromEntries(view.map(r => [r.bill_number, r.status]))).toEqual(EXPECTED);
        const list = await bills(admin, '&propertyCode=PROP-DBB-D', harnessFor);
        expect(Object.fromEntries(list.items.map(s => [s.billNumber, s.status]))).toEqual(EXPECTED);
        expect((await bills(admin, '&propertyCode=PROP-DBB-D&status=overdue', harnessFor)).items.map(s => s.billNumber)).toEqual(['B-DBB-D-1']);
        expect((await bills(admin, '&propertyCode=PROP-DBB-D&status=unpaid', harnessFor)).items.map(s => s.billNumber)).toEqual(['B-DBB-D-2']);
        for (const path of ['/v1/statements/B-DBB-D-1', '/v1/bills/B-DBB-D-1', '/v1/statements/B-DBB-D-2', '/v1/bills/B-DBB-D-2']) {
          const res = await get(harnessFor, path, { Cookie: admin.cookie });
          expect(res.status).toBe(200);
          const one = (await res.json()) as Statement;
          expect(one.status).toBe(EXPECTED[one.billNumber as keyof typeof EXPECTED]);
        }
        const history = await get(harnessFor, `/v1/history/billing?propertyCode=PROP-DBB-D&from=${manila.minus5}&to=${manila.minus5}&limit=100`, { Cookie: admin.cookie });
        expect(history.status).toBe(200);
        const rowsRead = ((await history.json()) as BillPage).items.filter(s => D.includes(s.billNumber));
        expect(Object.fromEntries(rowsRead.map(s => [s.billNumber, s.status]))).toEqual(EXPECTED);
      }
    } finally { await hs.close(); }
  });

  it('TC-FR-016-APP-11 at the Asia/Manila day boundary the dashboard overdue figure, GET /v1/bills?pastDue=true and status=overdue name the same bills: every unsettled past-due bill reads overdue, every other past-due bill reads partial, and a bill due today is in none', async () => {
    const { hs } = await skewedHarness();
    try {
      for (const harnessFor of [h, hs]) {
        const res = await get(harnessFor, '/v1/dashboard/summary?propertyCode=PROP-DBB-D', { Cookie: admin.cookie });
        expect(res.status).toBe(200);
        const b = ((await res.json()) as { billing: Billing }).billing;
        const pastDue = (await bills(admin, '&pastDue=true&propertyCode=PROP-DBB-D', harnessFor)).items;
        const overdue = (await bills(admin, '&status=overdue&propertyCode=PROP-DBB-D', harnessFor)).items;
        expect({ bills: b.overdueBills, centavos: b.overdueCentavos }).toEqual({ bills: pastDue.length, centavos: pastDue.reduce((n, s) => n + s.balanceCentavos, 0) });
        expect(pastDue.map(s => s.billNumber).sort()).toEqual(['B-DBB-D-1', 'B-DBB-D-3']);
        // The derived status of the overdue figure's bills: unsettled ones read overdue (never unpaid), the partly paid one partial.
        expect(pastDue.filter(s => s.status !== 'partial').map(s => [s.billNumber, s.status])).toEqual([['B-DBB-D-1', 'overdue']]);
        expect(pastDue.filter(s => s.status === 'partial').map(s => s.billNumber)).toEqual(['B-DBB-D-3']);
        // status=overdue is the unsettled part of the past-due set, bill for bill.
        expect(overdue.map(s => s.billNumber)).toEqual(pastDue.filter(s => s.status === 'overdue').map(s => s.billNumber));
        // B-DBB-D-2, due today (Manila), is in none of them.
        for (const set of [pastDue, overdue]) expect(set.map(s => s.billNumber)).not.toContain('B-DBB-D-2');
      }
    } finally { await hs.close(); }
  });
});

describe('ADR0030 D12 bill list filters (GET /v1/bills pastDue and propertyCode)', () => {
  it('TC-FR-005-APP-06 pastDue=true keeps the past-due bills in scope, propertyCode narrows after scope (ungranted or unknown is an empty page), both combine with status, and the Link header carries them', async () => {
    // Without propertyCode the landlord's past-due bills span both granted properties, never PROP-DBB-B.
    const mine = await bills(landlord, '&pastDue=true');
    expect(mine.items.map(s => s.billNumber).sort()).toEqual(['B-DBB-07-2', 'B-DBB-08-1', 'B-DBB-08-2', 'B-DBB-09-2', 'B-DBB-D-1', 'B-DBB-D-3', 'FINAL-CYC-DBB-08-TEN-DBB-3']);
    expect(mine.total).toBe(7);
    expect((await bills(landlord, '&propertyCode=PROP-DBB-B')).total).toBe(0);
    expect((await bills(landlord, '&propertyCode=PROP-NOPE&pastDue=true')).total).toBe(0);
    expect((await bills(admin, '&propertyCode=PROP-DBB-B&pastDue=true')).items.map(s => s.billNumber)).toEqual(['B-DBB-B-08']);
    expect((await bills(landlord, '&propertyCode=PROP-DBB-D&pastDue=true&status=partial')).items.map(s => s.billNumber)).toEqual(['B-DBB-D-3']);
    const paged = await get(h, '/v1/bills?pastDue=true&propertyCode=PROP-DBB-A&limit=2', { Cookie: landlord.cookie });
    expect(paged.status).toBe(200);
    expect(paged.headers.get('X-Total-Count')).toBe('5');
    const link = paged.headers.get('Link') ?? '';
    expect(link).toContain('pastDue=true');
    expect(link).toContain('propertyCode=PROP-DBB-A');
  });

  it('TC-FR-005-APP-07 pastDue accepts only true, propertyCode keeps the code pattern, and the bill list stays staff only (a tenant is 403 with the new filters)', async () => {
    for (const bad of ['false', '1', 'TRUE']) {
      await expectProblem(await get(h, `/v1/bills?pastDue=${bad}`, { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    }
    await expectProblem(await get(h, '/v1/bills?propertyCode=prop-dbb-a', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/bills?pastDue=true&propertyCode=PROP-DBB-A', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/bills?pastDue=true'), 401, 'SESSION_INVALID');
  });
});

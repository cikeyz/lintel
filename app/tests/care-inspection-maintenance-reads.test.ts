// Upkeep inspection, verified-charge, maintenance schedule, maintenance task
// and recurring flag reads on real PostgreSQL 16 (FR-012, FR-013, FR-014,
// FR-018/FR-021; FR-008 scope; ADR0020 D7/D8; wire-rules.md 1.2.0 Care
// filters). Fixtures run through the superuser pool with every guard and
// trigger active (move-in/move-out inspections, final bill header and the
// verified-charge posting are written by the database triggers).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let adminId: string;
let landlord: Session; // PROP-IM-A only
let tenant: Session;

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

async function asset(code: string, spaceCode: string): Promise<void> {
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, spaceCode]);
}

/** A performed move-in baseline, a close into cycleCode, a performed move-out and (optionally) a verified tenant-caused report and charge. */
async function moveOutWithCharge(tenancyCode: string, spaceCode: string, assetCode: string, cycleCode: string, charge: 'report' | 'no-report' | 'none'): Promise<void> {
  await tenancy(h.fixtures, tenancyCode, spaceCode, `'2026-01-01'::date`);
  await asset(assetCode, spaceCode);
  await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    SELECT 'COND-IN-'||$1,a.asset_id,i.inspection_id,i.tenancy_id,'good',$3 FROM inspection i, property_asset a
    WHERE i.inspection_code='INSP-IN-'||$1 AND a.asset_code=$2`, [tenancyCode, assetCode, adminId]);
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$2 WHERE inspection_code='INSP-IN-'||$1`, [tenancyCode, adminId]);
  const client = await h.fixtures.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code=$1),true)`, [cycleCode]);
    await client.query(`UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_code=$1`, [tenancyCode]);
    await client.query('COMMIT');
  } finally { client.release(); }
  if (charge === 'none') return;
  await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    SELECT 'COND-OUT-'||$1,a.asset_id,i.inspection_id,i.tenancy_id,'damaged',$3 FROM inspection i, property_asset a
    WHERE i.inspection_code='INSP-OUT-'||$1 AND a.asset_code=$2`, [tenancyCode, assetCode, adminId]);
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$2 WHERE inspection_code='INSP-OUT-'||$1`, [tenancyCode, adminId]);
  await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
    SELECT 'REP-'||$1,a.unit_id,a.room_id,a.bed_space_id,i.tenancy_id,i.inspection_id,a.asset_id,(SELECT issue_category_id FROM issue_category WHERE category_code='CAT-IM-CAB'),
      (SELECT condition_id FROM condition_record WHERE condition_code='COND-IN-'||$1),'Synthetic tenant-caused damage',$3
    FROM inspection i, property_asset a WHERE i.inspection_code='INSP-OUT-'||$1 AND a.asset_code=$2`, [tenancyCode, assetCode, adminId]);
  await q(`UPDATE damage_report SET classification='tenant_caused',status='VERIFIED',verified_by=$2,verified_at=now() WHERE report_code='REP-'||$1`, [tenancyCode, adminId]);
  await q(`INSERT INTO verified_charge(inspection_id,report_id,tenancy_id,amount,classification_snapshot,verified_by,verified_at,evidence_refs)
    SELECT i.inspection_id,${charge === 'report' ? `(SELECT report_id FROM damage_report WHERE report_code='REP-'||$1)` : 'NULL'},i.tenancy_id,1500,'tenant_caused',$2,'2026-10-01T02:00:00Z',
      ARRAY['EV-00000000-0000-4000-8000-0000000000aa']
    FROM inspection i WHERE i.inspection_code='INSP-OUT-'||$1`, [tenancyCode, adminId]);
}

async function report(code: string, assetCode: string, categoryCode: string, ageSql: string): Promise<void> {
  await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,asset_id,issue_category_id,description,reported_by,reported_at)
    SELECT $1,a.unit_id,a.room_id,a.bed_space_id,a.asset_id,c.issue_category_id,'Synthetic recurring observation',$4,now() - (${ageSql})
    FROM property_asset a, issue_category c WHERE a.asset_code=$2 AND c.category_code=$3`, [code, assetCode, categoryCode, adminId]);
}

beforeAll(async () => {
  h = harness();
  const a = await createUser(h.fixtures, 'admin');
  adminId = a.id;
  admin = await login(h, a.email);
  for (const code of ['PROP-IM-A', 'PROP-IM-B']) await ensureProperty(h.fixtures, code);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-IM-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
  await space(h.fixtures, 'PROP-IM-A', 'U-IM-A');
  await space(h.fixtures, 'PROP-IM-B', 'U-IM-B');
  for (const [c, n] of [['CAT-IM-CAB', 'im cabinet'], ['CAT-IM-PLB', 'im plumbing']]) {
    await q(`INSERT INTO issue_category(category_code,name) VALUES($1,$2)`, [c, n]);
  }
  await cycle(h.fixtures, 'PROP-IM-A', 'CYC-IM-A', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await cycle(h.fixtures, 'PROP-IM-B', 'CYC-IM-B', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  await moveOutWithCharge('TEN-IM-1', 'U-IM-A-R1-B1', 'ASSET-IM-A1', 'CYC-IM-A', 'report');
  await moveOutWithCharge('TEN-IM-2', 'U-IM-A-R1-B2', 'ASSET-IM-A2', 'CYC-IM-A', 'no-report');
  await moveOutWithCharge('TEN-IM-3', 'U-IM-A-R1-B3', 'ASSET-IM-A3', 'CYC-IM-A', 'none');
  await moveOutWithCharge('TEN-IM-B', 'U-IM-B-R1-B1', 'ASSET-IM-B1', 'CYC-IM-B', 'report');
  // Maintenance: one schedule per asset, a past pending task (overdue), a done task and an unscheduled future task.
  await asset('ASSET-IM-A4', 'U-IM-A-R1-B4');
  for (const [s, a2, nd] of [['SCHED-IM-A1', 'ASSET-IM-A4', '2026-12-01'], ['SCHED-IM-B1', 'ASSET-IM-B1', '2026-12-15']]) {
    await q(`INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date) SELECT $1,asset_id,30,$3 FROM property_asset WHERE asset_code=$2`, [s, a2, nd]);
  }
  await q(`UPDATE maintenance_schedule SET is_active=false WHERE schedule_code='SCHED-IM-B1'`);
  await q(`INSERT INTO upkeep_task(task_type,task_code,schedule_id,asset_id,due_date,status,completed_at,action_description)
    SELECT 'routine_maintenance','TASK-IM-PAST',s.schedule_id,s.asset_id,(now() AT TIME ZONE 'Asia/Manila')::date - 3,'pending',NULL,'Synthetic maintenance' FROM maintenance_schedule s WHERE s.schedule_code='SCHED-IM-A1'`);
  await q(`INSERT INTO upkeep_task(task_type,task_code,schedule_id,asset_id,due_date,status,completed_at,action_description)
    SELECT 'routine_maintenance','TASK-IM-DONE',s.schedule_id,s.asset_id,(now() AT TIME ZONE 'Asia/Manila')::date - 33,'done',now() - interval '30 days','Synthetic maintenance' FROM maintenance_schedule s WHERE s.schedule_code='SCHED-IM-A1'`);
  await q(`INSERT INTO upkeep_task(task_type,task_code,schedule_id,asset_id,due_date,status,action_description) SELECT 'routine_maintenance','TASK-IM-TODAY',NULL,asset_id,(now() AT TIME ZONE 'Asia/Manila')::date,'pending','Synthetic maintenance' FROM property_asset WHERE asset_code='ASSET-IM-A3'`);
  await q(`INSERT INTO upkeep_task(task_type,task_code,schedule_id,asset_id,due_date,status,action_description) SELECT 'routine_maintenance','TASK-IM-B',s.schedule_id,s.asset_id,(now() AT TIME ZONE 'Asia/Manila')::date - 1,'pending','Synthetic maintenance' FROM maintenance_schedule s WHERE s.schedule_code='SCHED-IM-B1'`);
  // Recurring: A4/CAB 3 in six months (flag); A4/PLB 2 in six months + 1 older (no flag); A3/CAB exactly 3 (flag); B1/PLB 3 (out of the landlord's scope).
  for (const [i, age] of ['1 day', '60 days', '170 days'].entries()) await report(`REP-IM-R1-${i}`, 'ASSET-IM-A4', 'CAT-IM-CAB', `interval '${age}'`);
  for (const [i, age] of ['2 days', '100 days', '7 months'].entries()) await report(`REP-IM-R2-${i}`, 'ASSET-IM-A4', 'CAT-IM-PLB', `interval '${age}'`);
  for (const [i, age] of ['3 days', '4 days', '5 months'].entries()) await report(`REP-IM-R3-${i}`, 'ASSET-IM-A3', 'CAT-IM-CAB', `interval '${age}'`);
  for (const [i, age] of ['1 day', '2 days', '3 days'].entries()) await report(`REP-IM-R4-${i}`, 'ASSET-IM-B1', 'CAT-IM-PLB', `interval '${age}'`);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const read = async (s: Session, path: string) => {
  const res = await get(h, path, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  return res.json() as Promise<Record<string, unknown> & { items: Record<string, unknown>[]; total: number }>;
};
const codes = (page: { items: Record<string, unknown>[] }, key: string) => page.items.map(i => i[key]);

describe('FR-012 inspection reads (ADR0020 D7)', () => {
  it('TC-FR-012-APP-21 inspections list by tenancy scope with CareQuery: propertyCode, tenancyCode and assetCode through a condition record; detail matches the contract', async () => {
    const page = await read(landlord, '/v1/inspections?propertyCode=PROP-IM-A&limit=100');
    expect(schemas.InspectionPage.safeParse(page).success).toBe(true);
    expect(codes(page, 'inspectionCode')).toEqual(['INSP-IN-TEN-IM-1', 'INSP-OUT-TEN-IM-1', 'INSP-IN-TEN-IM-2', 'INSP-OUT-TEN-IM-2', 'INSP-IN-TEN-IM-3', 'INSP-OUT-TEN-IM-3']);
    expect(page.total).toBe(6);
    const all = await read(landlord, '/v1/inspections?limit=100');
    expect(all.items.some(i => String(i.tenancyCode).endsWith('IM-B'))).toBe(false);
    expect(codes(await read(landlord, '/v1/inspections?tenancyCode=TEN-IM-2'), 'inspectionCode')).toEqual(['INSP-IN-TEN-IM-2', 'INSP-OUT-TEN-IM-2']);
    // assetCode matches inspections with a condition record on that asset (baseline and move-out for A1; only the baseline for A3).
    expect(codes(await read(landlord, '/v1/inspections?assetCode=ASSET-IM-A1'), 'inspectionCode')).toEqual(['INSP-IN-TEN-IM-1', 'INSP-OUT-TEN-IM-1']);
    expect(codes(await read(landlord, '/v1/inspections?assetCode=ASSET-IM-A3'), 'inspectionCode')).toEqual(['INSP-IN-TEN-IM-3']);
    // A filter naming another property's code narrows to nothing after scope.
    expect((await read(landlord, '/v1/inspections?propertyCode=PROP-IM-B')).total).toBe(0);
    expect((await read(admin, '/v1/inspections?propertyCode=PROP-IM-B')).total).toBe(2);
    const detail = await read(landlord, '/v1/inspections/INSP-OUT-TEN-IM-3');
    expect(schemas.Inspection.safeParse(detail).success).toBe(true);
    expect(detail).toMatchObject({ inspectionCode: 'INSP-OUT-TEN-IM-3', tenancyCode: 'TEN-IM-3', kind: 'move_out', status: 'pending', performedAt: null, performedBy: null });
    expect(await read(landlord, '/v1/inspections/INSP-IN-TEN-IM-3')).toMatchObject({ kind: 'move_in', status: 'performed', performedBy: adminId });
  });

  it('TC-FR-012-APP-22 inspection reads: out-of-scope and unknown codes are the same 404; tenant role 403; tenancyCode is accepted and unknown query keys are 400', async () => {
    const hidden = await expectProblem(await get(h, '/v1/inspections/INSP-IN-TEN-IM-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/inspections/INSP-NONE', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect(hidden).toEqual({ ...unknown, instance: hidden.instance });
    await expectProblem(await get(h, '/v1/inspections', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/inspections/INSP-IN-TEN-IM-1', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/inspections?unitCode=U-IM-A', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/inspections/not-a-code', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-018/FR-021 verified-charge read (ADR0020 D8)', () => {
  it('TC-FR-018-APP-21 the verified charge of an inspection carries reportCodes (the stored report, or empty) and the billNumber of its damage line', async () => {
    const withReport = await read(landlord, '/v1/inspections/INSP-OUT-TEN-IM-1/verified-charge');
    expect(schemas.VerifiedCharge.safeParse(withReport).success).toBe(true);
    expect(withReport).toEqual({
      inspectionCode: 'INSP-OUT-TEN-IM-1', tenancyCode: 'TEN-IM-1', reportCodes: ['REP-TEN-IM-1'], amountCentavos: 150000, currency: 'PHP',
      classificationSnapshot: 'tenant_caused', verifiedBy: adminId, verifiedAt: '2026-10-01T02:00:00.000Z',
      evidenceRefs: ['EV-00000000-0000-4000-8000-0000000000aa'], state: 'billed', billNumber: 'FINAL-CYC-IM-A-TEN-IM-1', createdAt: withReport.createdAt,
    });
    const noReport = await read(admin, '/v1/inspections/INSP-OUT-TEN-IM-2/verified-charge');
    expect(schemas.VerifiedCharge.safeParse(noReport).success).toBe(true);
    expect(noReport).toMatchObject({ reportCodes: [], billNumber: 'FINAL-CYC-IM-A-TEN-IM-2', state: 'billed' });
  });

  it('TC-FR-018-APP-22 verified-charge read: no charge, a move-in inspection, out-of-scope and unknown inspections are the same 404; tenant 403', async () => {
    const unknown = await expectProblem(await get(h, '/v1/inspections/INSP-NONE/verified-charge', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    for (const code of ['INSP-OUT-TEN-IM-3', 'INSP-IN-TEN-IM-1', 'INSP-OUT-TEN-IM-B']) {
      const p = await expectProblem(await get(h, `/v1/inspections/${code}/verified-charge`, { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      expect(p.detail).toBe(unknown.detail);
    }
    expect((await read(admin, '/v1/inspections/INSP-OUT-TEN-IM-B/verified-charge')).tenancyCode).toBe('TEN-IM-B');
    await expectProblem(await get(h, '/v1/inspections/INSP-OUT-TEN-IM-1/verified-charge', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-014 maintenance reads (ADR0020 D7 MaintenanceQuery)', () => {
  it('TC-FR-014-APP-21 schedules and tasks list by asset scope with propertyCode and assetCode; overdue is derived (pending and due before today), never stored', async () => {
    const schedules = await read(landlord, '/v1/maintenance-schedules');
    expect(schemas.MaintenanceSchedulePage.safeParse(schedules).success).toBe(true);
    expect(schedules.items).toEqual([{ scheduleCode: 'SCHED-IM-A1', assetCode: 'ASSET-IM-A4', intervalDays: 30, nextDueDate: '2026-12-01', isActive: true, createdAt: schedules.items[0].createdAt }]);
    expect(codes(await read(admin, '/v1/maintenance-schedules?propertyCode=PROP-IM-B'), 'isActive')).toEqual([false]);
    const tasks = await read(landlord, '/v1/maintenance-tasks');
    expect(schemas.MaintenanceTaskPage.safeParse(tasks).success).toBe(true);
    expect(tasks.items.map(t => [t.taskCode, t.scheduleCode, t.assetCode, t.status, t.overdue, t.completedAt === null])).toEqual([
      ['TASK-IM-DONE', 'SCHED-IM-A1', 'ASSET-IM-A4', 'done', false, false],
      ['TASK-IM-PAST', 'SCHED-IM-A1', 'ASSET-IM-A4', 'pending', true, true],
      ['TASK-IM-TODAY', null, 'ASSET-IM-A3', 'pending', false, true],
    ]);
    expect(codes(await read(landlord, '/v1/maintenance-tasks?assetCode=ASSET-IM-A3'), 'taskCode')).toEqual(['TASK-IM-TODAY']);
    expect((await read(landlord, '/v1/maintenance-tasks?assetCode=ASSET-IM-B1')).total).toBe(0);
    expect(codes(await read(admin, '/v1/maintenance-tasks?propertyCode=PROP-IM-B'), 'overdue')).toEqual([true]);
    // Overdue is not a stored column: moving the clock forward in the data moves the answer.
    await q(`UPDATE upkeep_task SET due_date = (now() AT TIME ZONE 'Asia/Manila')::date + 1 WHERE task_code='TASK-IM-PAST'`);
    expect((await read(landlord, '/v1/maintenance-tasks?assetCode=ASSET-IM-A4')).items.find(t => t.taskCode === 'TASK-IM-PAST')?.overdue).toBe(false);
    await q(`UPDATE upkeep_task SET due_date = (now() AT TIME ZONE 'Asia/Manila')::date - 3 WHERE task_code='TASK-IM-PAST'`);
  });

  it('TC-FR-014-APP-22 maintenance reads reject tenancyCode (MaintenanceQuery) and the tenant role; the paging headers carry the filters', async () => {
    for (const path of ['/v1/maintenance-schedules', '/v1/maintenance-tasks', '/v1/recurring-maintenance']) {
      await expectProblem(await get(h, `${path}?tenancyCode=TEN-IM-1`, { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
      await expectProblem(await get(h, path, { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    }
    const res = await get(h, '/v1/maintenance-tasks?assetCode=ASSET-IM-A4&limit=1', { Cookie: landlord.cookie });
    expect(res.headers.get('X-Total-Count')).toBe('2');
    expect(res.headers.get('Link')).toContain('assetCode=ASSET-IM-A4');
  });
});

describe('FR-013 recurring flags (BR-MNT-01)', () => {
  it('TC-FR-013-APP-21 an asset and category with 3 or more reports in the trailing six months is flagged; fewer in the window is not; scope and filters apply', async () => {
    const page = await read(landlord, '/v1/recurring-maintenance');
    expect(schemas.RecurringFlagPage.safeParse(page).success).toBe(true);
    expect(page.items.map(f => [f.assetCode, f.categoryCode, f.reportCount])).toEqual([['ASSET-IM-A3', 'CAT-IM-CAB', 3], ['ASSET-IM-A4', 'CAT-IM-CAB', 3]]);
    const f = page.items[0] as { windowStart: string; asOf: string };
    const asOf = new Date(f.asOf);
    const start = new Date(asOf); start.setUTCMonth(start.getUTCMonth() - 6);
    expect(Math.abs(Date.now() - asOf.getTime())).toBeLessThan(60_000);
    expect(Math.abs(new Date(f.windowStart).getTime() - start.getTime())).toBeLessThan(3 * 86_400_000);
    expect(codes(await read(landlord, '/v1/recurring-maintenance?assetCode=ASSET-IM-A4'), 'categoryCode')).toEqual(['CAT-IM-CAB']);
    expect((await read(landlord, '/v1/recurring-maintenance?propertyCode=PROP-IM-B')).total).toBe(0);
    expect((await read(admin, '/v1/recurring-maintenance?propertyCode=PROP-IM-B')).items.map(x => [x.assetCode, x.categoryCode])).toEqual([['ASSET-IM-B1', 'CAT-IM-PLB']]);
    // A fourth report on A4/PLB inside the window lifts it to 3 (the seven-month-old report never counts).
    await report('REP-IM-R2-3', 'ASSET-IM-A4', 'CAT-IM-PLB', `interval '10 days'`);
    const after = await read(landlord, '/v1/recurring-maintenance?assetCode=ASSET-IM-A4');
    expect(after.items.map(x => [x.categoryCode, x.reportCount])).toEqual([['CAT-IM-CAB', 3], ['CAT-IM-PLB', 3]]);
  });
});

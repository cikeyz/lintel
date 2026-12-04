// BE-A2 (#150): End-to-end damage reporting and consolidated upkeep_task
// lifecycle on real PostgreSQL 16 (FR-008 scope; FR-010/011/012/014/015/016/018/020/021/024;
// ADR0023, ADR0024, ADR0028, ADR0031, ADR0042; migration 028).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import {
  ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post,
  type Harness, type Session, type TestUser,
} from './helpers.ts';

let h: Harness;
let admin: Session;
let adminUser: TestUser;
let landlord: Session; // PROP-UL-A (and PROP-UL-B when granted)
let landlordUser: TestUser;
let tenant: Session; // T-UL-1 on R-UL-A1-1-B1
let tenantUser: TestUser;

async function q<T extends Record<string, unknown> = Record<string, unknown>>(sqlText: string, params: unknown[] = []): Promise<T[]> {
  return (await h.fixtures.query<T>(sqlText, params)).rows;
}

const idem = (s: Session, k = randomUUID()) => authed(s, { 'Idempotency-Key': k });
const patchReq = (path: string, body: unknown, headers: Record<string, string>) =>
  Promise.resolve(h.app.request(path, {
    method: 'PATCH',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  }));

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-UL-A', 'PROP-UL-B']) await ensureProperty(h.fixtures, code);
  for (const [unit, prop] of [['U-UL-A1', 'PROP-UL-A'], ['U-UL-B1', 'PROP-UL-B']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$1 FROM property WHERE property_code=$2`, [unit, prop]);
  }
  for (const [room, unit] of [['R-UL-A1-1', 'U-UL-A1'], ['R-UL-B1-1', 'U-UL-B1']]) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1,$1,'bedroom',2 FROM rental_unit WHERE unit_code=$2`, [room, unit]);
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code=$1`, [room]);
  }
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description,created_at)
    SELECT 'ASSET-UL-FRIDGE',unit_id,'refrigerator','Synthetic unit fridge',now()-interval '60 days' FROM rental_unit WHERE unit_code='U-UL-A1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description,created_at)
    SELECT 'ASSET-UL-AC',unit_id,room_id,'aircon','Synthetic room aircon',now()-interval '60 days' FROM room WHERE room_code='R-UL-A1-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,created_at)
    SELECT 'ASSET-UL-BED1',r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed 1',now()-interval '60 days'
    FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code='R-UL-A1-1-B1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,created_at)
    SELECT 'ASSET-UL-BED2',r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed 2',now()-interval '60 days'
    FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code='R-UL-A1-1-B2'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description,created_at)
    SELECT 'ASSET-UL-B-SINK',unit_id,'sink','Synthetic B sink',now()-interval '60 days' FROM rental_unit WHERE unit_code='U-UL-B1'`);
  await q(`INSERT INTO issue_category(category_code,name) VALUES ('CAT-UL-GEN','general'),('CAT-UL-HVAC','hvac') ON CONFLICT DO NOTHING`);
  await q(`INSERT INTO billing_cycle(cycle_code,property_id,period_start,period_end,billing_date,due_date)
    SELECT 'CYC-UL-2026-10',property_id,current_date-30,current_date+1,current_date,current_date+15 FROM property WHERE property_code='PROP-UL-A'`);

  adminUser = await createUser(h.fixtures, 'admin');
  landlordUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-UL-A'] });

  // Stay 1: active tenant stay with performed move-in baseline on R-UL-A1-1-B1.
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name)
    SELECT 'T-UL-1',property_id,'Synthetic Upkeep Tenant 1' FROM property WHERE property_code='PROP-UL-A'`);
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
    SELECT 'RATE-UL-B1',u.property_id,b.bed_space_id,4500
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='R-UL-A1-1-B1'`);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
    SELECT 'TEN-UL-1',tn.tenant_id,rr.rate_id,rr.bed_space_id,daterange(current_date-25,NULL,'[)')
    FROM tenant tn, rental_rate rr WHERE tn.tenant_code='T-UL-1' AND rr.rate_code='RATE-UL-B1'`);
  for (const a of ['FRIDGE', 'AC', 'BED1']) {
    await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
      SELECT 'COND-UL-1-IN-'||$1,pa.asset_id,i.inspection_id,t.tenancy_id,'good',$2
      FROM property_asset pa, tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in'
      WHERE pa.asset_code='ASSET-UL-'||$1 AND t.tenancy_code='TEN-UL-1'`, [a, landlordUser.id]);
  }
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$1 WHERE inspection_code='INSP-IN-TEN-UL-1'`, [landlordUser.id]);

  // Stay 2: active stay on R-UL-A1-1-B2 with performed move-in baseline, ready for API move-out + verified-charge flow.
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name)
    SELECT 'T-UL-2',property_id,'Synthetic Upkeep Tenant 2' FROM property WHERE property_code='PROP-UL-A'`);
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
    SELECT 'RATE-UL-B2',u.property_id,b.bed_space_id,4800
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='R-UL-A1-1-B2'`);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
    SELECT 'TEN-UL-2',tn.tenant_id,rr.rate_id,rr.bed_space_id,daterange(current_date-20,NULL,'[)'),5000
    FROM tenant tn, rental_rate rr WHERE tn.tenant_code='T-UL-2' AND rr.rate_code='RATE-UL-B2'`);
  for (const a of ['FRIDGE', 'AC', 'BED2']) {
    await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
      SELECT 'COND-UL-2-IN-'||$1,pa.asset_id,i.inspection_id,t.tenancy_id,'good',$2
      FROM property_asset pa, tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in'
      WHERE pa.asset_code='ASSET-UL-'||$1 AND t.tenancy_code='TEN-UL-2'`, [a, landlordUser.id]);
  }
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$1 WHERE inspection_code='INSP-IN-TEN-UL-2'`, [landlordUser.id]);

  admin = await login(h, adminUser.email);
  h.ip = nextIp();
  landlord = await login(h, landlordUser.email);
  h.ip = nextIp();
  tenantUser = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-UL-1' });
  tenant = await login(h, tenantUser.email);
});

afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('BE-A2 damage reporting and consolidated upkeep_task workflow', () => {
  it('TC-FR-010-APP-10 drives REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED across all 4 classifications and rejects blank description and invalid transitions', async () => {
    const blankDesc = await expectProblem(
      await post(h, '/v1/damage-reports', {
        reportCode: 'RPT-UL-BLANK', unitCode: 'U-UL-A1', issueCategoryCode: 'CAT-UL-GEN', description: '   ',
      }, idem(landlord)),
      400, 'INVALID_INPUT',
    );
    expect(blankDesc.details).toEqual([{ path: 'description', message: 'Must not be blank' }]);

    for (const code of ['RPT-UL-C1', 'RPT-UL-C2', 'RPT-UL-C3', 'RPT-UL-C4']) {
      const created = await post(h, '/v1/damage-reports', {
        reportCode: code, unitCode: 'U-UL-A1', roomCode: 'R-UL-A1-1', spaceCode: 'R-UL-A1-1-B1',
        assetCode: 'ASSET-UL-BED1', issueCategoryCode: 'CAT-UL-GEN', description: `Lifecycle report ${code}`,
      }, idem(landlord));
      expect(created.status).toBe(201);
    }

    // Cannot skip VERIFIED.
    expect((await expectProblem(
      await post(h, '/v1/damage-reports/RPT-UL-C1/transition', { status: 'FOR_REPAIR' }, idem(landlord)),
      422, 'UNPROCESSABLE',
    )).rule).toBe('FR-010');

    // Verify into all 4 classifications.
    expect((await post(h, '/v1/damage-reports/RPT-UL-C1/verify', { classification: 'normal_wear' }, idem(landlord))).status).toBe(200);
    expect((await post(h, '/v1/damage-reports/RPT-UL-C2/verify', {
      classification: 'existing_damage', tenancyCode: 'TEN-UL-1', baselineConditionCode: 'COND-UL-1-IN-BED1',
    }, idem(landlord))).status).toBe(200);
    expect((await post(h, '/v1/damage-reports/RPT-UL-C3/verify', {
      classification: 'tenant_caused', tenancyCode: 'TEN-UL-1', inspectionCode: 'INSP-IN-TEN-UL-1',
    }, idem(landlord))).status).toBe(200);
    expect((await post(h, '/v1/damage-reports/RPT-UL-C4/verify', { classification: 'undetermined' }, idem(landlord))).status).toBe(200);

    // RPT-UL-C2 closes directly from VERIFIED with an authorized resolution note.
    expect((await post(h, '/v1/damage-reports/RPT-UL-C2/transition', {
      status: 'CLOSED', resolutionNote: 'Pre-existing scratch noted at move-in baseline',
    }, idem(landlord))).status).toBe(200);

    // RPT-UL-C1 runs the full 5-stage repair path: VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED.
    expect((await expectProblem(
      await post(h, '/v1/damage-reports/RPT-UL-C1/transition', { status: 'REPAIRED' }, idem(landlord)),
      422, 'UNPROCESSABLE',
    )).rule).toBe('FR-010');
    expect((await post(h, '/v1/damage-reports/RPT-UL-C1/transition', { status: 'FOR_REPAIR' }, idem(landlord))).status).toBe(200);
    expect((await post(h, '/v1/damage-reports/RPT-UL-C1/repairs', {
      action: 'Replaced bed frame bolt', costCentavos: 35000, currency: 'PHP', repairedAt: '2026-10-20T10:30:00+08:00',
    }, idem(landlord))).status).toBe(201);
    expect((await post(h, '/v1/damage-reports/RPT-UL-C1/transition', { status: 'REPAIRED' }, idem(landlord))).status).toBe(200);
    const closed = await post(h, '/v1/damage-reports/RPT-UL-C1/transition', { status: 'CLOSED' }, idem(landlord));
    expect(closed.status).toBe(200);
    expect(await closed.json()).toEqual({ resultId: 'RPT-UL-C1', resource: 'damage_report', code: 'CLOSED' });

    const detail = await get(h, '/v1/damage-reports/RPT-UL-C1', { Cookie: landlord.cookie });
    expect(detail.status).toBe(200);
    const body = await detail.json();
    expect(schemas.DamageReport.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ reportCode: 'RPT-UL-C1', status: 'CLOSED', classification: 'normal_wear' });
  });

  it('TC-FR-015-APP-03 persists damage_repair upkeep_task with spatial context (including null asset), due_date, blank-action 400, collision-safe task_code, and v_repair_history accuracy', async () => {
    // Spatial-only damage report (no assetCode: ADR0042 requires asset_id = NULL, never fabricated).
    expect((await post(h, '/v1/damage-reports', {
      reportCode: 'RPT-UL-WALL', unitCode: 'U-UL-A1', roomCode: 'R-UL-A1-1',
      issueCategoryCode: 'CAT-UL-GEN', description: 'Peeling bedroom wall paint',
    }, idem(landlord))).status).toBe(201);

    // Blank/whitespace action must return 400 INVALID_INPUT naming action, not 422 CHECK refusal.
    const blankAction = await expectProblem(
      await post(h, '/v1/damage-reports/RPT-UL-WALL/repairs', {
        action: '   ', costCentavos: 10000, currency: 'PHP',
      }, idem(landlord)),
      400, 'INVALID_INPUT',
    );
    expect(blankAction.details).toEqual([{ path: 'action', message: 'Must not be blank' }]);

    // Pre-claim REP-RPT-UL-WALL-1 via an ad-hoc routine_maintenance task to prove uq_upkeep_task_code collision safety.
    expect((await post(h, '/v1/maintenance-tasks', {
      taskCode: 'REP-RPT-UL-WALL-1', assetCode: 'ASSET-UL-AC', dueDate: '2026-11-15',
    }, idem(landlord))).status).toBe(201);

    // First repair on RPT-UL-WALL is pending (no repairedAt); must allocate REP-RPT-UL-WALL-2 without 500 error.
    const r1 = await post(h, '/v1/damage-reports/RPT-UL-WALL/repairs', {
      action: 'Scraped and primed wall', costCentavos: 25000, currency: 'PHP',
    }, idem(landlord));
    expect(r1.status).toBe(201);

    // Second repair on RPT-UL-WALL is completed (repairedAt set); populates due_date and status = done.
    const r2 = await post(h, '/v1/damage-reports/RPT-UL-WALL/repairs', {
      action: 'Applied two coats of paint', costCentavos: 60000, currency: 'PHP', repairedAt: '2026-10-22T14:00:00Z',
    }, idem(landlord));
    expect(r2.status).toBe(201);

    const tasks = await q<{
      task_code: string; task_type: string; asset_id: string | null; room_code: string | null; space_code: string | null;
      status: string; due_date: string | null; cost: string; recorded_by: string;
    }>(`SELECT ut.task_code, ut.task_type, ut.asset_id::text AS asset_id, r.room_code, b.space_code,
               ut.status, ut.due_date::text AS due_date, ut.cost::text AS cost, ut.recorded_by::text AS recorded_by
        FROM upkeep_task ut JOIN damage_report d ON d.report_id = ut.report_id
        LEFT JOIN room r ON r.room_id = ut.room_id LEFT JOIN bed_space b ON b.bed_space_id = ut.bed_space_id
        WHERE d.report_code = 'RPT-UL-WALL' ORDER BY ut.task_id`);
    expect(tasks).toEqual([
      {
        task_code: 'REP-RPT-UL-WALL-2', task_type: 'damage_repair', asset_id: null, room_code: 'R-UL-A1-1', space_code: null,
        status: 'pending', due_date: null, cost: '250.00', recorded_by: landlordUser.id,
      },
      {
        task_code: 'REP-RPT-UL-WALL-3', task_type: 'damage_repair', asset_id: null, room_code: 'R-UL-A1-1', space_code: null,
        status: 'done', due_date: '2026-10-22', cost: '600.00', recorded_by: landlordUser.id,
      },
    ]);

    // v_repair_history and GET /v1/assets/{assetCode}/repair-history include damage_repair for ASSET-UL-BED1 and exclude routine_maintenance.
    const histRes = await get(h, '/v1/assets/ASSET-UL-BED1/repair-history', { Cookie: landlord.cookie });
    expect(histRes.status).toBe(200);
    const hist = await histRes.json() as { items: Record<string, unknown>[]; total: number };
    expect(schemas.RepairPage.safeParse(hist).success).toBe(true);
    expect(hist.total).toBe(1);
    expect(hist.items[0]).toMatchObject({ reportCode: 'RPT-UL-C1', action: 'Replaced bed frame bolt', costCentavos: 35000 });

    const acHist = await (await get(h, '/v1/assets/ASSET-UL-AC/repair-history', { Cookie: landlord.cookie })).json() as { total: number };
    expect(acHist.total).toBe(0);
  });

  it('TC-FR-018-APP-30 integrates move-out inspection completion, verified tenant-caused damage report, and final-bill verified charge', async () => {
    const moveOutRow = await q<{ d: string }>(`SELECT (current_date - 1)::text AS d`);
    const moveOutDate = moveOutRow[0].d;

    // 1. Close TEN-UL-2 -> triggers INSP-OUT-TEN-UL-2 (pending) and FINAL-CYC-UL-2026-10-TEN-UL-2.
    const closed = await post(h, '/v1/tenancies/TEN-UL-2/close', {
      moveOut: moveOutDate, billingCycleCode: 'CYC-UL-2026-10',
    }, idem(landlord));
    expect(closed.status).toBe(200);

    // 2. Record move-out condition records for all 3 applicable assets and complete INSP-OUT-TEN-UL-2.
    const condCodes: string[] = [];
    for (const [assetSuffix, state] of [['FRIDGE', 'good'], ['AC', 'good'], ['BED2', 'damaged']] as const) {
      const condCode = `COND-UL-2-OUT-${assetSuffix}`;
      condCodes.push(condCode);
      const cr = await post(h, '/v1/condition-records', {
        conditionCode: condCode, assetCode: `ASSET-UL-${assetSuffix}`,
        inspectionCode: 'INSP-OUT-TEN-UL-2', tenancyCode: 'TEN-UL-2', conditionState: state,
      }, idem(landlord));
      expect(cr.status).toBe(201);
    }
    const performed = await post(h, '/v1/inspections/INSP-OUT-TEN-UL-2/complete', { conditionCodes: condCodes }, idem(landlord));
    expect(performed.status).toBe(200);

    // 3. File and verify tenant-caused damage report linked to the performed move-out inspection.
    expect((await post(h, '/v1/damage-reports', {
      reportCode: 'RPT-UL-MOVEOUT', unitCode: 'U-UL-A1', roomCode: 'R-UL-A1-1', spaceCode: 'R-UL-A1-1-B2',
      tenancyCode: 'TEN-UL-2', assetCode: 'ASSET-UL-BED2', issueCategoryCode: 'CAT-UL-GEN', description: 'Cracked headboard at move-out',
    }, idem(landlord))).status).toBe(201);
    expect((await post(h, '/v1/damage-reports/RPT-UL-MOVEOUT/verify', {
      classification: 'tenant_caused', tenancyCode: 'TEN-UL-2',
      inspectionCode: 'INSP-OUT-TEN-UL-2', baselineConditionCode: 'COND-UL-2-IN-BED2',
    }, idem(landlord))).status).toBe(200);

    // 4. Post verified charge -> posts canonical damage:<inspectionId> line onto the FINAL statement.
    const vc = await post(h, '/v1/inspections/INSP-OUT-TEN-UL-2/verified-charge', {
      tenancyCode: 'TEN-UL-2', amountCentavos: 185000, currency: 'PHP',
      evidenceRefs: [], reportCodes: ['RPT-UL-MOVEOUT'],
    }, idem(landlord));
    expect(vc.status).toBe(201);

    const stmtRes = await get(h, '/v1/statements/FINAL-CYC-UL-2026-10-TEN-UL-2', { Cookie: landlord.cookie });
    expect(stmtRes.status).toBe(200);
    const stmt = await stmtRes.json() as { kind: string; items: { kind: string; amountCentavos: number }[] };
    expect(schemas.Statement.safeParse(stmt).success).toBe(true);
    expect(stmt.kind).toBe('final');
    expect(stmt.items).toEqual(expect.arrayContaining([expect.objectContaining({ kind: 'damage', amountCentavos: 185000 })]));
  });

  it('TC-FR-014-APP-47 exercises routine_maintenance schedule/generate/edit/cancel/reopen/complete with recorded_by and isolates damage_repair tasks', async () => {
    expect((await post(h, '/v1/maintenance-schedules', {
      scheduleCode: 'SCHED-UL-AC', assetCode: 'ASSET-UL-AC', intervalDays: 30, nextDueDate: '2026-11-01',
    }, idem(landlord))).status).toBe(201);

    const gen = await post(h, '/v1/maintenance-schedules/SCHED-UL-AC/generate', undefined, idem(landlord));
    expect(gen.status).toBe(200);
    const taskCode = 'TASK-SCHED-UL-AC-2026-11-01';

    expect((await patchReq(`/v1/maintenance-tasks/${taskCode}`, { dueDate: '2026-11-05' }, idem(landlord))).status).toBe(200);
    expect((await post(h, `/v1/maintenance-tasks/${taskCode}/cancel`, { reason: 'Technician rescheduled' }, idem(landlord))).status).toBe(200);
    expect((await expectProblem(
      await post(h, `/v1/maintenance-tasks/${taskCode}/complete`, undefined, idem(landlord)),
      422, 'UNPROCESSABLE',
    )).rule).toBe('FR-014');
    expect((await post(h, `/v1/maintenance-tasks/${taskCode}/reopen`, { reason: 'Technician arrived' }, idem(landlord))).status).toBe(200);
    expect((await post(h, `/v1/maintenance-tasks/${taskCode}/complete`, undefined, idem(landlord))).status).toBe(200);

    const [sched] = await q<{ next_due_date: string }>(`SELECT next_due_date::text AS next_due_date FROM maintenance_schedule WHERE schedule_code = 'SCHED-UL-AC'`);
    expect(sched.next_due_date).toBe('2026-12-05'); // 2026-11-05 + 30 days

    const [ut] = await q<{ recorded_by: string | null; status: string }>(`SELECT recorded_by::text AS recorded_by, status FROM upkeep_task WHERE task_code = $1`, [taskCode]);
    expect(ut).toEqual({ recorded_by: landlordUser.id, status: 'done' });

    // damage_repair tasks (e.g. REP-RPT-UL-WALL-2) are isolated from routine maintenance endpoints.
    await expectProblem(await patchReq('/v1/maintenance-tasks/REP-RPT-UL-WALL-2', { dueDate: '2026-12-01' }, idem(landlord)), 404, 'NOT_FOUND');
    await expectProblem(await post(h, '/v1/maintenance-tasks/REP-RPT-UL-WALL-2/complete', undefined, idem(landlord)), 404, 'NOT_FOUND');
    await expectProblem(await post(h, '/v1/maintenance-tasks/REP-RPT-UL-WALL-2/cancel', { reason: 'Wrong endpoint' }, idem(landlord)), 404, 'NOT_FOUND');
  });

  it('TC-FR-008-APP-41 re-validates property and active-stay scope before replaying committed Idempotency-Key across report and maintenance writes', async () => {
    const kCreate = randomUUID();
    const createBody = {
      reportCode: 'RPT-UL-REPLAY', unitCode: 'U-UL-A1', roomCode: 'R-UL-A1-1',
      assetCode: 'ASSET-UL-AC', issueCategoryCode: 'CAT-UL-HVAC', description: 'AC rattle check',
    };
    expect((await post(h, '/v1/damage-reports', createBody, idem(landlord, kCreate))).status).toBe(201);

    const kVerify = randomUUID();
    expect((await post(h, '/v1/damage-reports/RPT-UL-REPLAY/verify', { classification: 'normal_wear' }, idem(landlord, kVerify))).status).toBe(200);

    const kTrans = randomUUID();
    expect((await post(h, '/v1/damage-reports/RPT-UL-REPLAY/transition', { status: 'FOR_REPAIR' }, idem(landlord, kTrans))).status).toBe(200);

    const kRepair = randomUUID();
    const repairBody = { action: 'Tightened fan bracket', costCentavos: 15000, currency: 'PHP', repairedAt: '2026-10-25T09:00:00Z' };
    expect((await post(h, '/v1/damage-reports/RPT-UL-REPLAY/repairs', repairBody, idem(landlord, kRepair))).status).toBe(201);

    // Secondary scheduleCode scope check on POST /v1/maintenance-tasks before replay.
    await q(`INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date)
      SELECT 'SCHED-UL-B',asset_id,30,'2026-12-01'::date FROM property_asset WHERE asset_code='ASSET-UL-B-SINK'`);
    await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-UL-B'`, [landlordUser.id]);
    const kTaskB = randomUUID();
    const taskBBody = { taskCode: 'TASK-UL-B-REPLAY', scheduleCode: 'SCHED-UL-B', assetCode: 'ASSET-UL-B-SINK', dueDate: '2026-12-01' };
    expect((await post(h, '/v1/maintenance-tasks', taskBBody, idem(landlord, kTaskB))).status).toBe(201);

    // Revoke landlord grants on both properties -> every replay must answer 404 NOT_FOUND, never 200 DUPLICATE_IGNORED.
    await q(`DELETE FROM user_property_access WHERE user_id = $1`, [landlordUser.id]);
    try {
      await expectProblem(await post(h, '/v1/damage-reports', createBody, idem(landlord, kCreate)), 404, 'NOT_FOUND');
      await expectProblem(await post(h, '/v1/damage-reports/RPT-UL-REPLAY/verify', { classification: 'normal_wear' }, idem(landlord, kVerify)), 404, 'NOT_FOUND');
      await expectProblem(await post(h, '/v1/damage-reports/RPT-UL-REPLAY/transition', { status: 'FOR_REPAIR' }, idem(landlord, kTrans)), 404, 'NOT_FOUND');
      await expectProblem(await post(h, '/v1/damage-reports/RPT-UL-REPLAY/repairs', repairBody, idem(landlord, kRepair)), 404, 'NOT_FOUND');
      // Restore PROP-UL-A only, then send ASSET-UL-AC (in scope) + SCHED-UL-B (out of scope) with kTaskB -> must 404 before KEY_REUSE!
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-UL-A'`, [landlordUser.id]);
      await expectProblem(
        await post(h, '/v1/maintenance-tasks', { ...taskBBody, assetCode: 'ASSET-UL-AC' }, idem(landlord, kTaskB)),
        404, 'NOT_FOUND',
      );
    } finally {
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-UL-A' ON CONFLICT DO NOTHING`, [landlordUser.id]);
    }

    // Tenant files with kTenantCreate while active; once the tenant's stay ends, replaying kTenantCreate must answer 404 NOT_FOUND.
    const kTenant = randomUUID();
    const tenantBody = {
      reportCode: 'RPT-UL-TEN-REPLAY', unitCode: 'U-UL-A1', roomCode: 'R-UL-A1-1', spaceCode: 'R-UL-A1-1-B1',
      assetCode: 'ASSET-UL-BED1', issueCategoryCode: 'CAT-UL-GEN', description: 'Loose caster wheel',
    };
    expect((await post(h, '/v1/damage-reports', tenantBody, idem(tenant, kTenant))).status).toBe(201);
    const closeTenant1 = await post(h, '/v1/tenancies/TEN-UL-1/close', {
      moveOut: (await q<{ d: string }>(`SELECT (current_date - 1)::text AS d`))[0].d,
      billingCycleCode: 'CYC-UL-2026-10',
    }, idem(admin));
    expect(closeTenant1.status).toBe(200);
    await expectProblem(await post(h, '/v1/damage-reports', tenantBody, idem(tenant, kTenant)), 404, 'NOT_FOUND');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM damage_report WHERE report_code = 'RPT-UL-TEN-REPLAY'`)).toBe(1);
  });
});

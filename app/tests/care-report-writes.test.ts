// FR-010 damage report filing, report context and transitions, FR-011
// verification with classification and FR-015 repair create on real
// PostgreSQL 16 (FR-008/FR-017 scope; UC-05; BR-DMG-01..09; FR-024 replay).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session, type TestUser } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-DW-A only
let tenant: Session; // T-DW-1 on bed R-DW-A1-1-B1
let homeless: Session; // T-DW-3, no stay
let ended: Session; // T-DW-4, a past stay only
let landlordUser: TestUser;
let tenantUser: TestUser;
const EV = 'EV-0b7c1a52-3f1e-4c55-9d2a-1f7e6b0c9a11';

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

async function stay(tenantCode: string, bed: string, range = `daterange(current_date-30,NULL,'[)')`) {
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT $1,property_id,'Synthetic report tenant' FROM property WHERE property_code='PROP-DW-A' ON CONFLICT DO NOTHING`, [tenantCode]);
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,1000
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [bed]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
    SELECT 'TEN-'||substr($2,3),tn.tenant_id,rr.rate_id,rr.bed_space_id,${range} FROM tenant tn, rental_rate rr WHERE tn.tenant_code=$1 AND rr.rate_code='RATE-'||$2`, [tenantCode, bed]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-DW-A', 'PROP-DW-B']) await ensureProperty(h.fixtures, code);
  for (const [unit, prop] of [['U-DW-A1', 'PROP-DW-A'], ['U-DW-B1', 'PROP-DW-B']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$1 FROM property WHERE property_code=$2`, [unit, prop]);
  }
  for (const [room, unit] of [['R-DW-A1-1', 'U-DW-A1'], ['R-DW-A1-2', 'U-DW-A1'], ['R-DW-B1-1', 'U-DW-B1']]) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1,$1,'bedroom',2 FROM rental_unit WHERE unit_code=$2`, [room, unit]);
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code=$1`, [room]);
  }
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description,retired_at) SELECT 'ASSET-DW-OLD',unit_id,'sink','Synthetic retired sink','2026-01-01T00:00:00Z' FROM rental_unit WHERE unit_code='U-DW-A1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description) SELECT 'ASSET-DW-FRIDGE',unit_id,'refrigerator','Synthetic fridge' FROM rental_unit WHERE unit_code='U-DW-A1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-DW-DOOR1',unit_id,room_id,'door','Synthetic door 1' FROM room WHERE room_code='R-DW-A1-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-DW-DOOR2',unit_id,room_id,'door','Synthetic door 2' FROM room WHERE room_code='R-DW-A1-2'`);
  for (const [code, bed] of [['ASSET-DW-BED1', 'R-DW-A1-1-B1'], ['ASSET-DW-BED2', 'R-DW-A1-1-B2'], ['ASSET-DW-BED3', 'R-DW-A1-2-B1']]) {
    await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
      SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, bed]);
  }
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description) SELECT 'ASSET-DW-B',unit_id,'sink','Synthetic B sink' FROM rental_unit WHERE unit_code='U-DW-B1'`);
  await q(`INSERT INTO issue_category(category_code,name) VALUES('CAT-DW-PLUMB','plumbing'),('CAT-DW-LOCK','lock')`);
  landlordUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-DW-A'] });
  await stay('T-DW-1', 'R-DW-A1-1-B1');
  await stay('T-DW-2', 'R-DW-A1-2-B1');
  // T-DW-4's only stay lies in the past: not a current stay.
  await stay('T-DW-4', 'R-DW-A1-1-B2', `daterange(current_date-30,current_date-5,'[)')`);
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT 'T-DW-3',property_id,'Synthetic tenant without stay' FROM property WHERE property_code='PROP-DW-A'`);
  // TEN-DW-1's move-in baseline: one record per applicable asset, then performed.
  for (const a of ['FRIDGE', 'DOOR1', 'BED1']) {
    await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
      SELECT 'COND-DW-IN-'||$1,a.asset_id,i.inspection_id,t.tenancy_id,'good',$2 FROM property_asset a, tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in'
      WHERE a.asset_code='ASSET-DW-'||$1 AND t.tenancy_code='TEN-DW-A1-1-B1'`, [a, landlordUser.id]);
  }
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$1 WHERE inspection_code='INSP-IN-TEN-DW-A1-1-B1'`, [landlordUser.id]);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, landlordUser.email);
  h.ip = nextIp();
  tenantUser = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-DW-1' });
  tenant = await login(h, tenantUser.email);
  h.ip = nextIp();
  homeless = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-DW-3' })).email);
  h.ip = nextIp();
  ended = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-DW-4' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `dw-${process.pid}-${Date.now()}-${(seq += 1)}`;
function post(path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const get = (path: string, s: Session) => Promise.resolve(h.app.request(path, { headers: authed(s) }));
const report = (code: string) => q(`SELECT d.status, d.classification, t.tenancy_code, a.asset_code, r.room_code, b.space_code, d.reported_by::text AS reported_by,
  d.verified_by::text AS verified_by, d.verified_at IS NOT NULL AS verified, d.resolution_note, d.resolved_by::text AS resolved_by, bc.condition_code AS baseline, i.inspection_code
  FROM damage_report d LEFT JOIN tenancy t ON t.tenancy_id=d.tenancy_id LEFT JOIN property_asset a ON a.asset_id=d.asset_id LEFT JOIN room r ON r.room_id=d.room_id
  LEFT JOIN bed_space b ON b.bed_space_id=d.bed_space_id LEFT JOIN condition_record bc ON bc.condition_id=d.baseline_condition_id LEFT JOIN inspection i ON i.inspection_id=d.inspection_id
  WHERE d.report_code=$1`, [code]).then(r => r[0]);
const file = (s: Session, over: Record<string, unknown>, k?: string | null) =>
  post('/v1/damage-reports', s, { unitCode: 'U-DW-A1', issueCategoryCode: 'CAT-DW-PLUMB', description: 'Synthetic issue', ...over }, k);

describe('FR-010 report context and tenant filing', () => {
  it('TC-FR-010-APP-05 a tenant reads its report context and files a report for its own stay: server supplies reporter and tenancy, REPORTED and undetermined; replay writes nothing', async () => {
    const ctxRes = await get('/v1/report-context', tenant);
    expect(ctxRes.status).toBe(200);
    const ctx = await ctxRes.json();
    expect(schemas.ReportContext.safeParse(ctx).success).toBe(true);
    const categories = (await q(`SELECT category_code FROM issue_category ORDER BY created_at, issue_category_id`)).map(r => r.category_code);
    expect(ctx).toEqual({ tenancyCode: 'TEN-DW-A1-1-B1', propertyCode: 'PROP-DW-A', unitCode: 'U-DW-A1', roomCode: 'R-DW-A1-1', spaceCode: 'R-DW-A1-1-B1',
      assetCodes: ['ASSET-DW-FRIDGE', 'ASSET-DW-DOOR1', 'ASSET-DW-BED1'], categoryCodes: categories });
    await expectProblem(await get('/v1/report-context', homeless), 404, 'NOT_FOUND');
    await expectProblem(await get('/v1/report-context', ended), 404, 'NOT_FOUND');
    await expectProblem(await get('/v1/report-context', landlord), 404, 'NOT_FOUND');

    const k = key();
    const body = { reportCode: 'REPORT-DW-T1', roomCode: 'R-DW-A1-1', spaceCode: 'R-DW-A1-1-B1', assetCode: 'ASSET-DW-BED1', description: 'Synthetic broken slat', reportedAt: '2026-10-15T08:00:00+08:00' };
    const res = await file(tenant, body, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'REPORT-DW-T1', resource: 'damage_report', code: 'CREATED' });
    expect((await file(tenant, body, k)).status).toBe(200);
    await expectProblem(await file(tenant, { ...body, description: 'changed' }, k), 422, 'KEY_REUSE');
    expect(await report('REPORT-DW-T1')).toMatchObject({ status: 'REPORTED', classification: 'undetermined', tenancy_code: 'TEN-DW-A1-1-B1', asset_code: 'ASSET-DW-BED1',
      room_code: 'R-DW-A1-1', space_code: 'R-DW-A1-1-B1', reported_by: tenantUser.id, verified: false });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='REPORT_CREATE' AND target_id='REPORT-DW-T1'`)).toBe(1);
    const own = await (await get('/v1/damage-reports/REPORT-DW-T1', tenant)).json() as Record<string, unknown>;
    expect(own).toMatchObject({ reportCode: 'REPORT-DW-T1', reportedAt: '2026-10-15T00:00:00.000Z', tenancyCode: 'TEN-DW-A1-1-B1' });
    // A common-area report (unit only, unit-level asset) is in the tenant's stay space too.
    expect((await file(tenant, { reportCode: 'REPORT-DW-T2', assetCode: 'ASSET-DW-FRIDGE' })).status).toBe(201);
    // Naming its own stay is the same filing; a tenant whose stay lies in the past has none.
    expect((await file(tenant, { reportCode: 'REPORT-DW-T3', tenancyCode: 'TEN-DW-A1-1-B1', roomCode: 'R-DW-A1-1' })).status).toBe(201);
    expect((await report('REPORT-DW-T3')).tenancy_code).toBe('TEN-DW-A1-1-B1');
    await expectProblem(await file(ended, { reportCode: 'REPORT-DW-T4', tenancyCode: 'TEN-DW-A1-1-B2' }), 404, 'NOT_FOUND');
  });

  it("TC-FR-010-APP-06 tenant filing refusals: another room, bed, stay, retired or foreign asset, other property and evidence refs are 404; verification fields 400; missing reportCode 400; no stay 404; staff-only routes 403; nothing written", async () => {
    const t = (over: Record<string, unknown>) => file(tenant, { reportCode: 'REPORT-DW-TX', ...over });
    await expectProblem(await t({ roomCode: 'R-DW-A1-2' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ spaceCode: 'R-DW-A1-1-B2' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ tenancyCode: 'TEN-DW-A1-2-B1' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ assetCode: 'ASSET-DW-DOOR2' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ assetCode: 'ASSET-DW-BED2' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ assetCode: 'ASSET-DW-OLD' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ unitCode: 'U-DW-B1' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ issueCategoryCode: 'CAT-DW-NONE' }), 404, 'NOT_FOUND');
    await expectProblem(await t({ attachmentRefs: [EV] }), 404, 'NOT_FOUND');
    await expectProblem(await t({ classification: 'tenant_caused' }), 400, 'INVALID_INPUT');
    await expectProblem(await t({ status: 'VERIFIED' }), 400, 'INVALID_INPUT');
    const missing = await expectProblem(await file(tenant, {}), 400, 'INVALID_INPUT');
    expect(missing.details).toEqual([{ path: 'reportCode', message: 'Required: no document defines a server-generated report code' }]);
    await expectProblem(await file(homeless, { reportCode: 'REPORT-DW-TX' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-T1/verify', tenant, { classification: 'normal_wear' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-T1/transition', tenant, { status: 'CLOSED', resolutionNote: 'x' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-T1/repairs', tenant, { action: 'x', costCentavos: 0, currency: 'PHP' }), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM damage_report WHERE report_code='REPORT-DW-TX'`)).toBe(0);
    expect(await report('REPORT-DW-T1')).toMatchObject({ status: 'REPORTED', classification: 'undetermined' });
  });

  it('TC-FR-010-APP-07 staff file inside their property scope: codes 404 out of scope before ancestry 400 and duplicate reportCode 409', async () => {
    const res = await file(landlord, { reportCode: 'REPORT-DW-L1', roomCode: 'R-DW-A1-2', assetCode: 'ASSET-DW-DOOR2', tenancyCode: 'TEN-DW-A1-2-B1', issueCategoryCode: 'CAT-DW-LOCK' });
    expect(res.status).toBe(201);
    expect(await report('REPORT-DW-L1')).toMatchObject({ status: 'REPORTED', tenancy_code: 'TEN-DW-A1-2-B1', asset_code: 'ASSET-DW-DOOR2', room_code: 'R-DW-A1-2', reported_by: landlordUser.id });
    expect((await file(admin, { reportCode: 'REPORT-DW-B1', unitCode: 'U-DW-B1', assetCode: 'ASSET-DW-B' })).status).toBe(201);
    const l = (over: Record<string, unknown>) => file(landlord, { reportCode: 'REPORT-DW-LX', ...over });
    await expectProblem(await l({ unitCode: 'U-DW-B1' }), 404, 'NOT_FOUND');
    await expectProblem(await l({ assetCode: 'ASSET-DW-B' }), 404, 'NOT_FOUND');
    await expectProblem(await l({ reportCode: 'REPORT-DW-B1', unitCode: 'U-DW-B1' }), 404, 'NOT_FOUND');
    const asset = await expectProblem(await l({ roomCode: 'R-DW-A1-1', assetCode: 'ASSET-DW-DOOR2' }), 400, 'INVALID_INPUT');
    expect(asset.details).toEqual([{ path: 'assetCode', message: 'The asset is outside the reported space' }]);
    const ten = await expectProblem(await l({ roomCode: 'R-DW-A1-1', tenancyCode: 'TEN-DW-A1-2-B1' }), 400, 'INVALID_INPUT');
    expect(ten.details).toEqual([{ path: 'tenancyCode', message: "The reported space is outside the tenancy's space" }]);
    const dup = await expectProblem(await l({ reportCode: 'REPORT-DW-B1' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'reportCode', message: 'Already exists' }]);
    expect(JSON.stringify(dup)).not.toContain('U-DW-B1');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM damage_report WHERE report_code='REPORT-DW-LX'`)).toBe(0);
  });
});

describe('FR-011 verification and classification', () => {
  it('TC-FR-011-APP-01 staff verify REPORTED reports into each of the four classifications with verifier and time; chargeable classes need the matching performed baseline', async () => {
    for (const [code, extra] of [['REPORT-DW-V1', {}], ['REPORT-DW-V2', {}], ['REPORT-DW-V3', {}], ['REPORT-DW-V4', {}]] as const) {
      expect((await file(landlord, { reportCode: code, roomCode: 'R-DW-A1-1', assetCode: code === 'REPORT-DW-V3' ? 'ASSET-DW-DOOR1' : 'ASSET-DW-BED1', ...extra })).status).toBe(201);
    }
    const k = key();
    const v1 = await post('/v1/damage-reports/REPORT-DW-V1/verify', landlord, { classification: 'normal_wear' }, k);
    expect(v1.status).toBe(200);
    expect(await v1.json()).toEqual({ resultId: 'REPORT-DW-V1', resource: 'damage_report', code: 'UPDATED' });
    expect((await post('/v1/damage-reports/REPORT-DW-V1/verify', landlord, { classification: 'normal_wear' }, k)).status).toBe(200);
    expect(await report('REPORT-DW-V1')).toMatchObject({ status: 'VERIFIED', classification: 'normal_wear', verified_by: landlordUser.id, verified: true, tenancy_code: null });
    expect((await post('/v1/damage-reports/REPORT-DW-V2/verify', admin, { classification: 'tenant_caused', tenancyCode: 'TEN-DW-A1-1-B1', inspectionCode: 'INSP-IN-TEN-DW-A1-1-B1' })).status).toBe(200);
    expect(await report('REPORT-DW-V2')).toMatchObject({ status: 'VERIFIED', classification: 'tenant_caused', tenancy_code: 'TEN-DW-A1-1-B1', inspection_code: 'INSP-IN-TEN-DW-A1-1-B1' });
    expect((await post('/v1/damage-reports/REPORT-DW-V3/verify', landlord, { classification: 'existing_damage', tenancyCode: 'TEN-DW-A1-1-B1', baselineConditionCode: 'COND-DW-IN-DOOR1' })).status).toBe(200);
    expect(await report('REPORT-DW-V3')).toMatchObject({ classification: 'existing_damage', baseline: 'COND-DW-IN-DOOR1' });
    expect((await post('/v1/damage-reports/REPORT-DW-V4/verify', landlord, { classification: 'undetermined' })).status).toBe(200);
    expect(await report('REPORT-DW-V4')).toMatchObject({ status: 'VERIFIED', classification: 'undetermined' });
    const [audit] = await q(`SELECT before_row, after_row FROM audit_log WHERE action='REPORT_VERIFY' AND target_id='REPORT-DW-V2'`);
    expect(audit.before_row).toMatchObject({ status: 'REPORTED', classification: 'undetermined' });
    expect(audit.after_row).toMatchObject({ status: 'VERIFIED', classification: 'tenant_caused', tenancyCode: 'TEN-DW-A1-1-B1' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='REPORT_VERIFY' AND target_id='REPORT-DW-V1'`)).toBe(1);
  });

  it('TC-FR-011-APP-02 verification refusals: second verify, tenant-caused without tenancy, existing damage without baseline and no matching performed baseline are 422; disagreeing refs 400; out of scope 404', async () => {
    const again = await expectProblem(await post('/v1/damage-reports/REPORT-DW-V1/verify', landlord, { classification: 'undetermined' }), 422, 'UNPROCESSABLE');
    expect(again.rule).toBe('FR-011');
    expect((await file(landlord, { reportCode: 'REPORT-DW-V5', roomCode: 'R-DW-A1-2', assetCode: 'ASSET-DW-BED3' })).status).toBe(201);
    expect((await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'tenant_caused' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-011');
    expect((await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'existing_damage', tenancyCode: 'TEN-DW-A1-2-B1' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-012');
    // TEN-DW-A1-2-B1's move-in is still pending: no performed baseline, so the report guard refuses.
    expect((await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'tenant_caused', tenancyCode: 'TEN-DW-A1-2-B1' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-012');
    const anc = await expectProblem(await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'normal_wear', tenancyCode: 'TEN-DW-A1-1-B1' }), 400, 'INVALID_INPUT');
    expect(anc.details).toEqual([{ path: 'tenancyCode', message: "The reported space is outside the tenancy's space" }]);
    const insp = await expectProblem(await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'normal_wear', tenancyCode: 'TEN-DW-A1-2-B1', inspectionCode: 'INSP-IN-TEN-DW-A1-1-B1' }), 400, 'INVALID_INPUT');
    expect(insp.details).toEqual([{ path: 'inspectionCode', message: 'The inspection belongs to another tenancy' }]);
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-B1/verify', landlord, { classification: 'normal_wear' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-NONE/verify', landlord, { classification: 'normal_wear' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'normal_wear', baselineConditionCode: 'COND-NONE' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-V5/verify', landlord, { classification: 'fault' }), 400, 'INVALID_INPUT');
    expect(await report('REPORT-DW-V5')).toMatchObject({ status: 'REPORTED', classification: 'undetermined', tenancy_code: null, verified: false });
    expect(await report('REPORT-DW-V1')).toMatchObject({ status: 'VERIFIED', classification: 'normal_wear' });
  });
});

describe('FR-010 transitions and FR-015 repairs', () => {
  it('TC-FR-015-APP-02 staff record a repair against a report: cost in centavos, recorder, replay adds no second row; currency, cost and scope are checked', async () => {
    const k = key();
    const body = { action: 'Synthetic slat replaced', costCentavos: 125050, currency: 'PHP', repairedAt: '2026-10-16T09:00:00+08:00' };
    const res = await post('/v1/damage-reports/REPORT-DW-V1/repairs', landlord, body, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'REPORT-DW-V1', resource: 'repair', code: 'CREATED' });
    expect((await post('/v1/damage-reports/REPORT-DW-V1/repairs', landlord, body, k)).status).toBe(200);
    expect(await q(`SELECT rp.action_description AS action, rp.cost::text AS cost, rp.recorded_by::text AS by FROM upkeep_task rp JOIN damage_report d USING(report_id) WHERE d.report_code='REPORT-DW-V1'`))
      .toEqual([{ action: 'Synthetic slat replaced', cost: '1250.50', by: landlordUser.id }]);
    const listed = await (await get('/v1/damage-reports/REPORT-DW-V1/repairs', landlord)).json() as { items: Record<string, unknown>[] };
    expect(listed.items).toEqual([{ reportCode: 'REPORT-DW-V1', action: 'Synthetic slat replaced', costCentavos: 125050, currency: 'PHP', repairedAt: '2026-10-16T01:00:00.000Z', recordedBy: landlordUser.id, createdAt: expect.any(String) }]);
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-V1/repairs', landlord, { ...body, currency: 'USD' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-V1/repairs', landlord, { ...body, costCentavos: -1 }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-V1/repairs', landlord, { ...body, costCentavos: 1.5 }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/damage-reports/REPORT-DW-B1/repairs', landlord, body), 404, 'NOT_FOUND');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM upkeep_task rp JOIN damage_report d USING(report_id) WHERE d.report_code IN ('REPORT-DW-V1','REPORT-DW-B1')`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='REPAIR_CREATE' AND target_id='REPORT-DW-V1'`)).toBe(1);
  });

  it('TC-FR-010-APP-08 the workflow runs VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED; REPAIRED needs a completed repair; skipped, backward and unresolved closures are 422 FR-010', async () => {
    const tr = (code: string, body: Record<string, unknown>, s: Session = landlord) => post(`/v1/damage-reports/${code}/transition`, s, body);
    expect((await tr('REPORT-DW-T1', { status: 'FOR_REPAIR' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-010');
    expect((await tr('REPORT-DW-T1', { status: 'CLOSED', resolutionNote: 'Synthetic note' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-010');
    // REPORT-DW-V4 has no repair yet.
    const k = key();
    const fr = await post('/v1/damage-reports/REPORT-DW-V4/transition', landlord, { status: 'FOR_REPAIR' }, k);
    expect(fr.status).toBe(200);
    expect(await fr.json()).toEqual({ resultId: 'REPORT-DW-V4', resource: 'damage_report', code: 'UPDATED' });
    expect((await post('/v1/damage-reports/REPORT-DW-V4/transition', landlord, { status: 'FOR_REPAIR' }, k)).status).toBe(200);
    expect((await tr('REPORT-DW-V4', { status: 'REPAIRED' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-010');
    expect((await tr('REPORT-DW-V4', { status: 'CLOSED' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-010');
    // A repair without repairedAt is not a completed repair.
    expect((await post('/v1/damage-reports/REPORT-DW-V4/repairs', landlord, { action: 'Synthetic inspection only', costCentavos: 0, currency: 'PHP' })).status).toBe(201);
    await expectProblem(await tr('REPORT-DW-V4', { status: 'REPAIRED' }), 422, 'UNPROCESSABLE');
    expect((await post('/v1/damage-reports/REPORT-DW-V4/repairs', landlord, { action: 'Synthetic fix', costCentavos: 5000, currency: 'PHP', repairedAt: '2026-10-16T10:00:00Z' })).status).toBe(201);
    expect((await tr('REPORT-DW-V4', { status: 'REPAIRED' })).status).toBe(200);
    expect((await tr('REPORT-DW-V4', { status: 'FOR_REPAIR' }).then(r => expectProblem(r, 422, 'UNPROCESSABLE'))).rule).toBe('FR-010');
    const closed = await tr('REPORT-DW-V4', { status: 'CLOSED' });
    expect(closed.status).toBe(200);
    expect(await closed.json()).toEqual({ resultId: 'REPORT-DW-V4', resource: 'damage_report', code: 'CLOSED' });
    expect(await report('REPORT-DW-V4')).toMatchObject({ status: 'CLOSED', resolution_note: null, resolved_by: null });
    await expectProblem(await tr('REPORT-DW-V4', { status: 'CLOSED', resolutionNote: 'again' }), 422, 'UNPROCESSABLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='REPORT_TRANSITION' AND target_id='REPORT-DW-V4'`)).toBe(3);
  });

  it('TC-FR-010-APP-09 a VERIFIED report closes without repair only with an authorized resolution note; the note is CLOSED-only and not blank; concurrent transitions apply once', async () => {
    const tr = (code: string, body: Record<string, unknown>, s: Session = landlord) => post(`/v1/damage-reports/${code}/transition`, s, body);
    const note = await expectProblem(await tr('REPORT-DW-V3', { status: 'FOR_REPAIR', resolutionNote: 'Synthetic note' }), 400, 'INVALID_INPUT');
    expect(note.details).toEqual([{ path: 'resolutionNote', message: 'Allowed only with status CLOSED' }]);
    await expectProblem(await tr('REPORT-DW-V3', { status: 'CLOSED', resolutionNote: '   ' }), 400, 'INVALID_INPUT');
    await expectProblem(await tr('REPORT-DW-B1', { status: 'CLOSED', resolutionNote: 'Synthetic note' }), 404, 'NOT_FOUND');
    const closed = await tr('REPORT-DW-V3', { status: 'CLOSED', resolutionNote: 'Synthetic pre-existing, no action' });
    expect(closed.status).toBe(200);
    expect((await closed.json() as { code: string }).code).toBe('CLOSED');
    expect(await report('REPORT-DW-V3')).toMatchObject({ status: 'CLOSED', resolution_note: 'Synthetic pre-existing, no action', resolved_by: landlordUser.id });
    // Hold the report row so both requests are in flight together, then release it: only the row lock makes the second see FOR_REPAIR.
    const holder = await h.fixtures.connect();
    await holder.query('BEGIN');
    await holder.query(`SELECT 1 FROM damage_report WHERE report_code='REPORT-DW-V2' FOR UPDATE`);
    const racing = Promise.all([tr('REPORT-DW-V2', { status: 'FOR_REPAIR' }), tr('REPORT-DW-V2', { status: 'FOR_REPAIR' }, admin)]);
    await new Promise(resolve => setTimeout(resolve, 300));
    await holder.query('COMMIT');
    holder.release();
    const results = await racing;
    expect(results.map(r => r.status).sort()).toEqual([200, 422]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='REPORT_TRANSITION' AND target_id='REPORT-DW-V2'`)).toBe(1);
    expect((await report('REPORT-DW-V2')).status).toBe('FOR_REPAIR');
  });
});

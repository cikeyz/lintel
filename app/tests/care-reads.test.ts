// FR-009/FR-010/FR-012/FR-015/FR-016 Lintel Upkeep reads on real PostgreSQL 16
// (FR-008 scope; SR-12 tenant own submissions; wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session, type TestUser } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-CR-A only
let tenant: Session; // T-CR-1, the reporter of REPORT-CR-1
let otherTenant: Session; // T-CR-2, reports nothing
let landlordUser: TestUser;
let tenantUser: TestUser;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Row = Record<string, unknown>;
const EV = 'EV-0b7c1a52-3f1e-4c55-9d2a-1f7e6b0c9a11';

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-CR-A', 'PROP-CR-B']) await ensureProperty(h.fixtures, code);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-CR-A1' FROM property WHERE property_code='PROP-CR-A'`);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-CR-B1' FROM property WHERE property_code='PROP-CR-B'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-CR-A1-1','Shared','bedroom',2 FROM rental_unit WHERE unit_code='U-CR-A1'`);
  await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,'R-CR-A1-1-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code='R-CR-A1-1'`);
  for (const [t, bed] of [['T-CR-1', 'R-CR-A1-1-B1'], ['T-CR-2', 'R-CR-A1-1-B2']]) {
    await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT $1,property_id,'Synthetic care tenant' FROM property WHERE property_code='PROP-CR-A'`, [t]);
    await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,1000
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$2`, [t, bed]);
    await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
      SELECT 'TEN-'||substr($1,3),tn.tenant_id,rr.rate_id,rr.bed_space_id,daterange(current_date-20,NULL,'[)') FROM tenant tn, rental_rate rr WHERE tn.tenant_code=$1 AND rr.rate_code='RATE-'||$1`, [t]);
  }
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,installed_at)
    SELECT 'ASSET-CR-BED',u.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed frame','2026-01-15' FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='R-CR-A1-1-B1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-CR-DOOR',u.unit_id,r.room_id,'door','Synthetic room door' FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code='R-CR-A1-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description,retired_at) SELECT 'ASSET-CR-B',unit_id,'sink','Synthetic retired sink','2026-10-01T08:00:00+08:00' FROM rental_unit WHERE unit_code='U-CR-B1'`);
  await q(`INSERT INTO issue_category(category_code,name,description) VALUES('CAT-CR-PLUMB','plumbing','Synthetic water fixtures'),('CAT-CR-LOCK','lock',NULL)`);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlordUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-CR-A'] });
  landlord = await login(h, landlordUser.email);
  h.ip = nextIp();
  tenantUser = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-CR-1' });
  tenant = await login(h, tenantUser.email);
  h.ip = nextIp();
  otherTenant = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-CR-2' })).email);

  await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,attachment_refs,recorded_by,recorded_at)
    SELECT 'COND-CR-IN',a.asset_id,i.inspection_id,t.tenancy_id,'good',ARRAY[$1],$2,'2026-10-02T09:00:00+08:00'
    FROM property_asset a, tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in' WHERE a.asset_code='ASSET-CR-BED' AND t.tenancy_code='TEN-CR-1'`, [EV, landlordUser.id]);
  await q(`INSERT INTO condition_record(condition_code,asset_id,condition_state,notes,recorded_at)
    SELECT 'COND-CR-ADHOC',asset_id,'scratched','Synthetic vacant-space note','2026-10-03T09:00:00+08:00' FROM property_asset WHERE asset_code='ASSET-CR-DOOR'`);
  await q(`INSERT INTO condition_record(condition_code,asset_id,condition_state) SELECT 'COND-CR-B',asset_id,'good' FROM property_asset WHERE asset_code='ASSET-CR-B'`);

  await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,asset_id,issue_category_id,description,attachment_refs,reported_by,reported_at)
    SELECT 'REPORT-CR-1',a.unit_id,a.room_id,a.bed_space_id,t.tenancy_id,a.asset_id,c.issue_category_id,'Synthetic leak under bed',ARRAY[$1],$2,'2026-10-05T10:00:00+08:00'
    FROM property_asset a, tenancy t, issue_category c WHERE a.asset_code='ASSET-CR-BED' AND t.tenancy_code='TEN-CR-1' AND c.category_code='CAT-CR-PLUMB'`, [EV, tenantUser.id]);
  await q(`INSERT INTO damage_report(report_code,unit_id,room_id,asset_id,issue_category_id,description,reported_by)
    SELECT 'REPORT-CR-2',a.unit_id,a.room_id,a.asset_id,c.issue_category_id,'Synthetic loose hinge',$1 FROM property_asset a, issue_category c WHERE a.asset_code='ASSET-CR-DOOR' AND c.category_code='CAT-CR-LOCK'`, [landlordUser.id]);
  await q(`INSERT INTO damage_report(report_code,unit_id,asset_id,issue_category_id,description)
    SELECT 'REPORT-CR-B',a.unit_id,a.asset_id,c.issue_category_id,'Synthetic other-property report' FROM property_asset a, issue_category c WHERE a.asset_code='ASSET-CR-B' AND c.category_code='CAT-CR-PLUMB'`);
  await q(`UPDATE damage_report SET status='VERIFIED',classification='normal_wear',verified_by=$1,verified_at='2026-10-06T10:00:00+08:00' WHERE report_code='REPORT-CR-1'`, [landlordUser.id]);
  await q(`INSERT INTO upkeep_task(task_code,task_type,report_id,asset_id,action_description,cost,completed_at,status,recorded_by) SELECT 'REP-CR-1','damage_repair',report_id,asset_id,'Synthetic pipe reseal',250.50,'2026-10-07T10:00:00+08:00','done',$1 FROM damage_report WHERE report_code='REPORT-CR-1'`, [landlordUser.id]);
  await q(`INSERT INTO upkeep_task(task_code,task_type,report_id,asset_id,action_description,cost,completed_at,status,recorded_by) SELECT 'REP-CR-2','damage_repair',report_id,asset_id,'Synthetic follow-up check',0,NULL,'pending',$1 FROM damage_report WHERE report_code='REPORT-CR-1'`, [landlordUser.id]);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-010 issue category lookup', () => {
  it('TC-FR-010-APP-01 every role reads the issue category lookup in creation order', async () => {
    for (const s of [admin, landlord, tenant]) {
      const res = await get(h, '/v1/issue-categories?limit=100', { Cookie: s.cookie });
      expect(res.status).toBe(200);
      const body = await res.json() as Page<Row>;
      expect(schemas.IssueCategoryPage.safeParse(body).success).toBe(true);
      const mine = body.items.filter(i => (i.categoryCode as string).startsWith('CAT-CR-'));
      expect(mine.map(({ createdAt, ...r }) => r)).toEqual([
        { categoryCode: 'CAT-CR-PLUMB', name: 'plumbing', description: 'Synthetic water fixtures' },
        { categoryCode: 'CAT-CR-LOCK', name: 'lock', description: null }]);
    }
    await expectProblem(await get(h, '/v1/issue-categories'), 401, 'SESSION_INVALID');
  });
});

describe('FR-009 asset reads', () => {
  it('TC-FR-009-APP-01 assets list by property scope with their unit, room and bed legs, filtered by unitCode and roomCode', async () => {
    const res = await get(h, '/v1/assets', { Cookie: landlord.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.AssetPage.safeParse(body).success).toBe(true);
    expect(body.items.map(({ createdAt, ...r }) => r)).toEqual([
      { assetCode: 'ASSET-CR-BED', unitCode: 'U-CR-A1', roomCode: 'R-CR-A1-1', spaceCode: 'R-CR-A1-1-B1', assetType: 'bed', description: 'Synthetic bed frame', installedAt: '2026-01-15', retiredAt: null },
      { assetCode: 'ASSET-CR-DOOR', unitCode: 'U-CR-A1', roomCode: 'R-CR-A1-1', spaceCode: null, assetType: 'door', description: 'Synthetic room door', installedAt: null, retiredAt: null }]);
    const byRoom = await get(h, '/v1/assets?roomCode=R-CR-A1-1&limit=1', { Cookie: landlord.cookie });
    expect(byRoom.headers.get('Link')).toContain('</v1/assets?page=2&limit=1&roomCode=R-CR-A1-1>; rel="next"');
    expect((await (await get(h, '/v1/assets?unitCode=U-CR-B1', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    const b = await (await get(h, '/v1/assets?unitCode=U-CR-B1', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(b.items[0]).toMatchObject({ assetCode: 'ASSET-CR-B', roomCode: null, retiredAt: '2026-10-01T00:00:00.000Z' });
    const core = await (await get(h, '/v1/assets?unitCode=U-1205', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(core.total).toBe(6);
    await expectProblem(await get(h, '/v1/assets', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-009-APP-02 asset detail and repair history: in scope 200, ungranted and unknown the same 404; repair cost in centavos', async () => {
    const one = await get(h, '/v1/assets/ASSET-CR-BED', { Cookie: landlord.cookie });
    expect(schemas.Asset.safeParse(await one.json()).success).toBe(true);
    const hidden = await expectProblem(await get(h, '/v1/assets/ASSET-CR-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/assets/ASSET-CR-ZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    const hist = await (await get(h, '/v1/assets/ASSET-CR-BED/repair-history', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(schemas.RepairPage.safeParse(hist).success).toBe(true);
    expect(hist.items.map(({ createdAt, ...r }) => r)).toEqual([
      { reportCode: 'REPORT-CR-1', action: 'Synthetic pipe reseal', costCentavos: 25050, currency: 'PHP', repairedAt: '2026-10-07T02:00:00.000Z', recordedBy: landlordUser.id },
      { reportCode: 'REPORT-CR-1', action: 'Synthetic follow-up check', costCentavos: 0, currency: 'PHP', repairedAt: null, recordedBy: landlordUser.id }]);
    expect((await (await get(h, '/v1/assets/ASSET-CR-DOOR/repair-history', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    await expectProblem(await get(h, '/v1/assets/ASSET-CR-B/repair-history', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
  });
});

describe('FR-012 condition record reads', () => {
  it('TC-FR-012-APP-01 condition records list inspection-linked and ad-hoc baselines by scope, with the care filters after scope', async () => {
    const res = await get(h, '/v1/condition-records?propertyCode=PROP-CR-A', { Cookie: landlord.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.ConditionRecordPage.safeParse(body).success).toBe(true);
    expect(body.items).toEqual([
      { conditionCode: 'COND-CR-IN', assetCode: 'ASSET-CR-BED', inspectionCode: 'INSP-IN-TEN-CR-1', tenancyCode: 'TEN-CR-1', conditionState: 'good', notes: null, attachmentRefs: [EV], recordedBy: landlordUser.id, recordedAt: '2026-10-02T01:00:00.000Z' },
      { conditionCode: 'COND-CR-ADHOC', assetCode: 'ASSET-CR-DOOR', inspectionCode: null, tenancyCode: null, conditionState: 'scratched', notes: 'Synthetic vacant-space note', attachmentRefs: [], recordedBy: null, recordedAt: '2026-10-03T01:00:00.000Z' }]);
    expect(((await (await get(h, '/v1/condition-records?tenancyCode=TEN-CR-1', { Cookie: landlord.cookie })).json()) as Page<Row>).items.map(i => i.conditionCode)).toEqual(['COND-CR-IN']);
    expect(((await (await get(h, '/v1/condition-records?assetCode=ASSET-CR-DOOR', { Cookie: landlord.cookie })).json()) as Page<Row>).items.map(i => i.conditionCode)).toEqual(['COND-CR-ADHOC']);
    expect((await (await get(h, '/v1/condition-records?assetCode=ASSET-CR-B', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    expect((await get(h, '/v1/condition-records/COND-CR-IN', { Cookie: landlord.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/condition-records/COND-CR-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect((await get(h, '/v1/condition-records/COND-CR-B', { Cookie: admin.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/condition-records', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-010 damage report reads', () => {
  it('TC-FR-010-APP-02 staff list damage reports by property scope with codes for every link, verification and attachments', async () => {
    const res = await get(h, '/v1/damage-reports', { Cookie: landlord.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.DamageReportPage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => i.reportCode)).toEqual(['REPORT-CR-1', 'REPORT-CR-2']);
    expect(body.items[0]).toEqual({
      reportCode: 'REPORT-CR-1', unitCode: 'U-CR-A1', roomCode: 'R-CR-A1-1', spaceCode: 'R-CR-A1-1-B1', tenancyCode: 'TEN-CR-1', assetCode: 'ASSET-CR-BED',
      inspectionCode: null, issueCategoryCode: 'CAT-CR-PLUMB', baselineConditionCode: null, description: 'Synthetic leak under bed', classification: 'normal_wear',
      status: 'VERIFIED', attachmentRefs: [EV], reportedBy: tenantUser.id, reportedAt: '2026-10-05T02:00:00.000Z', verifiedBy: landlordUser.id,
      verifiedAt: '2026-10-06T02:00:00.000Z', resolutionNote: null, resolvedBy: null, resolvedAt: null, createdAt: body.items[0].createdAt });
    expect(body.items[1]).toMatchObject({ spaceCode: null, tenancyCode: null, classification: 'undetermined', status: 'REPORTED', verifiedBy: null, verifiedAt: null });
    expect(((await (await get(h, '/v1/damage-reports?assetCode=ASSET-CR-DOOR', { Cookie: landlord.cookie })).json()) as Page<Row>).items.map(i => i.reportCode)).toEqual(['REPORT-CR-2']);
    expect((await (await get(h, '/v1/damage-reports?propertyCode=PROP-CR-B', { Cookie: landlord.cookie })).json() as Page<Row>).total).toBe(0);
    expect(((await (await get(h, '/v1/damage-reports?propertyCode=PROP-CR-B', { Cookie: admin.cookie })).json()) as Page<Row>).items.map(i => i.reportCode)).toEqual(['REPORT-CR-B']);
    const hidden = await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-ZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
  });

  it('TC-FR-010-APP-03 a tenant reads only its own submissions; another tenant on the same stay unit sees none', async () => {
    const mine = await (await get(h, '/v1/damage-reports', { Cookie: tenant.cookie })).json() as Page<Row>;
    expect(mine.items.map(i => i.reportCode)).toEqual(['REPORT-CR-1']);
    expect((await get(h, '/v1/damage-reports/REPORT-CR-1', { Cookie: tenant.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-2', { Cookie: tenant.cookie }), 404, 'NOT_FOUND');
    expect(await (await get(h, '/v1/damage-reports', { Cookie: otherTenant.cookie })).json()).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-1', { Cookie: otherTenant.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-1/repairs', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-015-APP-01 repairs of a report list in order with cost in centavos; scope comes from current grants', async () => {
    const res = await get(h, '/v1/damage-reports/REPORT-CR-1/repairs', { Cookie: landlord.cookie });
    const body = await res.json() as Page<Row>;
    expect(schemas.RepairPage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => [i.action, i.costCentavos])).toEqual([['Synthetic pipe reseal', 25050], ['Synthetic follow-up check', 0]]);
    expect(res.headers.get('X-Total-Count')).toBe('2');
    await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-B/repairs', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');

    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-CR-B'] });
    const s = await login(h, user.email);
    expect((await get(h, '/v1/damage-reports/REPORT-CR-B', { Cookie: s.cookie })).status).toBe(200);
    await h.fixtures.query('DELETE FROM user_property_access WHERE user_id=$1', [user.id]);
    await expectProblem(await get(h, '/v1/damage-reports/REPORT-CR-B', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/assets/ASSET-CR-B', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    for (const path of ['/v1/damage-reports', '/v1/assets', '/v1/condition-records']) {
      expect((await (await get(h, path, { Cookie: s.cookie })).json() as Page<Row>).total).toBe(0);
    }
  });
});

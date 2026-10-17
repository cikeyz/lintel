// FR-009 asset create/patch, FR-010 issue category create and FR-012
// condition record create on real PostgreSQL 16 (FR-008 scope; FR-024
// replay; contract 1.1.0 DUPLICATE_RESOURCE; wire-rules.md ancestry).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session, type TestUser } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-AW-A only
let tenant: Session;
let landlordUser: TestUser;
const EV = 'EV-0b7c1a52-3f1e-4c55-9d2a-1f7e6b0c9a11';

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-AW-A', 'PROP-AW-B']) await ensureProperty(h.fixtures, code);
  for (const [unit, prop] of [['U-AW-A1', 'PROP-AW-A'], ['U-AW-A2', 'PROP-AW-A'], ['U-AW-B1', 'PROP-AW-B']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$1 FROM property WHERE property_code=$2`, [unit, prop]);
  }
  for (const [room, unit] of [['R-AW-A1-1', 'U-AW-A1'], ['R-AW-A1-2', 'U-AW-A1'], ['R-AW-A2-1', 'U-AW-A2'], ['R-AW-B1-1', 'U-AW-B1']]) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1,$1,'bedroom',2 FROM rental_unit WHERE unit_code=$2`, [room, unit]);
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code=$1`, [room]);
  }
  landlordUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-AW-A'] });
  // Tenancies: TEN-AW-1 on bed R-AW-A1-1-B1 (pending move-in), TEN-AW-2 on room R-AW-A2-1 whose move-in is performed with no assets.
  for (const [t, col, code] of [['T-AW-1', 'bed_space_id', 'R-AW-A1-1-B1'], ['T-AW-2', 'room_id', 'R-AW-A2-1']]) {
    await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT $1,property_id,'Synthetic asset tenant' FROM property WHERE property_code='PROP-AW-A'`, [t]);
    const target = col === 'bed_space_id' ? `(SELECT bed_space_id FROM bed_space WHERE space_code=$2)` : `(SELECT room_id FROM room WHERE room_code=$2)`;
    await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) SELECT 'RATE-'||$1,property_id,${target},1000 FROM property WHERE property_code='PROP-AW-A'`, [t, code]);
    await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay)
      SELECT 'TEN-'||substr($1,3),tn.tenant_id,rr.rate_id,${target},daterange(current_date-10,NULL,'[)') FROM tenant tn, rental_rate rr WHERE tn.tenant_code=$1 AND rr.rate_code='RATE-'||$1`, [t, code]);
  }
  await q(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$1 WHERE inspection_code='INSP-IN-TEN-AW-2'`, [landlordUser.id]);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-AW-DESK',unit_id,room_id,'table','Synthetic desk' FROM room WHERE room_code='R-AW-A1-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-AW-OTHERROOM',unit_id,room_id,'door','Synthetic door' FROM room WHERE room_code='R-AW-A1-2'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description) SELECT 'ASSET-AW-A2',unit_id,room_id,'window','Synthetic window' FROM room WHERE room_code='R-AW-A2-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,asset_type,description) SELECT 'ASSET-AW-B',unit_id,'sink','Synthetic sink' FROM rental_unit WHERE unit_code='U-AW-B1'`);
  await q(`INSERT INTO issue_category(category_code,name) VALUES('CAT-AW-EXIST','existing')`);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, landlordUser.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-AW-1' })).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `aw-${process.pid}-${Date.now()}-${(seq += 1)}`;
function send(method: 'POST' | 'PATCH', path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const post = (path: string, s: Session, body: unknown, k?: string | null) => send('POST', path, s, body, k);
const patch = (path: string, s: Session, body: unknown, k?: string | null) => send('PATCH', path, s, body, k);
const audits = (action: string, target: string) => count(h.fixtures, 'SELECT count(*) AS n FROM audit_log WHERE action=$1 AND target_id=$2', [action, target]);

describe('FR-010 issue category create', () => {
  it('TC-FR-010-APP-04 an admin creates an issue category: 201, one row and one audit row; replay is 200 with no write; landlord 403; duplicate code 409', async () => {
    const k = key();
    const res = await post('/v1/issue-categories', admin, { categoryCode: 'CAT-AW-1', name: 'electrical', description: 'Synthetic wiring' }, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'CAT-AW-1', resource: 'issue_category', code: 'CREATED' });
    expect(await q(`SELECT name, description FROM issue_category WHERE category_code='CAT-AW-1'`)).toEqual([{ name: 'electrical', description: 'Synthetic wiring' }]);
    const again = await post('/v1/issue-categories', admin, { categoryCode: 'CAT-AW-1', name: 'electrical', description: 'Synthetic wiring' }, k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'CAT-AW-1', resource: 'issue_category', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/issue-categories', admin, { categoryCode: 'CAT-AW-9', name: 'x' }, k), 422, 'KEY_REUSE');
    expect(await audits('CATEGORY_CREATE', 'CAT-AW-1')).toBe(1);
    const dup = await expectProblem(await post('/v1/issue-categories', admin, { categoryCode: 'CAT-AW-EXIST', name: 'again' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'categoryCode', message: 'Already exists' }]);
    await expectProblem(await post('/v1/issue-categories', landlord, { categoryCode: 'CAT-AW-L', name: 'landlord' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/issue-categories', tenant, { categoryCode: 'CAT-AW-T', name: 'tenant' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/issue-categories', admin, { categoryCode: 'cat-lower', name: 'x' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/issue-categories', admin, { categoryCode: 'CAT-AW-E', name: '' }), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM issue_category WHERE category_code IN ('CAT-AW-9','CAT-AW-L','CAT-AW-T','CAT-AW-E')`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM issue_category WHERE category_code='CAT-AW-EXIST'`)).toBe(1);
  });
});

describe('FR-009 asset create and patch', () => {
  it('TC-FR-009-APP-03 a landlord registers unit, room and bed assets on a granted property: 201, rows with the right legs, audit; a bed without roomCode takes its room; replay writes nothing', async () => {
    const k = key();
    const body = { assetCode: 'ASSET-AW-1', unitCode: 'U-AW-A1', assetType: 'refrigerator', description: 'Synthetic shared fridge', installedAt: '2026-02-01' };
    const res = await post('/v1/assets', landlord, body, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'ASSET-AW-1', resource: 'asset', code: 'CREATED' });
    expect((await post('/v1/assets', landlord, body, k)).status).toBe(200);
    expect((await post('/v1/assets', landlord, { assetCode: 'ASSET-AW-2', unitCode: 'U-AW-A1', roomCode: 'R-AW-A1-1', assetType: 'aircon', description: 'Synthetic AC' })).status).toBe(201);
    expect((await post('/v1/assets', admin, { assetCode: 'ASSET-AW-3', unitCode: 'U-AW-A1', spaceCode: 'R-AW-A1-1-B2', assetType: 'bed', description: 'Synthetic bed', installedAt: null })).status).toBe(201);
    const rows = await q(`SELECT a.asset_code, a.asset_type, a.installed_at::text AS installed, r.room_code, b.space_code
      FROM property_asset a LEFT JOIN room r USING(room_id) LEFT JOIN bed_space b USING(bed_space_id) WHERE asset_code IN ('ASSET-AW-1','ASSET-AW-2','ASSET-AW-3') ORDER BY asset_code`);
    expect(rows).toEqual([
      { asset_code: 'ASSET-AW-1', asset_type: 'refrigerator', installed: '2026-02-01', room_code: null, space_code: null },
      { asset_code: 'ASSET-AW-2', asset_type: 'aircon', installed: null, room_code: 'R-AW-A1-1', space_code: null },
      { asset_code: 'ASSET-AW-3', asset_type: 'bed', installed: null, room_code: 'R-AW-A1-1', space_code: 'R-AW-A1-1-B2' },
    ]);
    expect(await audits('ASSET_CREATE', 'ASSET-AW-1')).toBe(1);
    const [audit] = await q(`SELECT l.after_row, p.property_code FROM audit_log l JOIN property p USING(property_id) WHERE action='ASSET_CREATE' AND target_id='ASSET-AW-3'`);
    expect(audit).toEqual({ property_code: 'PROP-AW-A', after_row: { assetCode: 'ASSET-AW-3', unitCode: 'U-AW-A1', roomCode: 'R-AW-A1-1', spaceCode: 'R-AW-A1-1-B2', assetType: 'bed', description: 'Synthetic bed', installedAt: null } });
    const listed = await Promise.resolve(h.app.request('/v1/assets/ASSET-AW-3', { headers: authed(landlord) }));
    expect((await listed.json() as { roomCode: string }).roomCode).toBe('R-AW-A1-1');
  });

  it('TC-FR-009-APP-04 scope is 404 for every body code before ancestry 400 and duplicate 409; tenant 403; nothing is written', async () => {
    const base = { assetType: 'light', description: 'Synthetic light' };
    const hidden = await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X1', unitCode: 'U-AW-B1' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X1', unitCode: 'U-AW-ZZ' }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X2', unitCode: 'U-AW-A1', roomCode: 'R-AW-B1-1' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X3', unitCode: 'U-AW-A1', spaceCode: 'R-AW-B1-1-B1' }), 404, 'NOT_FOUND');
    // Out of scope wins over a clashing code.
    await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-B', unitCode: 'U-AW-B1' }), 404, 'NOT_FOUND');
    const room = await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X4', unitCode: 'U-AW-A1', roomCode: 'R-AW-A2-1' }), 400, 'INVALID_INPUT');
    expect(room.details).toEqual([{ path: 'roomCode', message: 'The room is not in the unit' }]);
    const bed = await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X5', unitCode: 'U-AW-A1', roomCode: 'R-AW-A1-2', spaceCode: 'R-AW-A1-1-B1' }), 400, 'INVALID_INPUT');
    expect(bed.details).toEqual([{ path: 'spaceCode', message: 'The bed space is not in the room' }]);
    const dup = await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-B', unitCode: 'U-AW-A1' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'assetCode', message: 'Already exists' }]);
    expect(JSON.stringify(dup)).not.toContain('U-AW-B1');
    await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X6', unitCode: 'U-AW-A1', assetType: 'sofa' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/assets', landlord, { ...base, assetCode: 'ASSET-AW-X6', unitCode: 'U-AW-A1' }, null), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/assets', tenant, { ...base, assetCode: 'ASSET-AW-X7', unitCode: 'U-AW-A1' }), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM property_asset WHERE asset_code LIKE 'ASSET-AW-X%'`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='ASSET_CREATE' AND target_id LIKE 'ASSET-AW-X%'`)).toBe(0);
  });

  it('TC-FR-009-APP-05 two concurrent creates of one asset code with different keys commit exactly one asset', async () => {
    const body = { assetCode: 'ASSET-AW-RACE', unitCode: 'U-AW-A1', assetType: 'outlet', description: 'Synthetic outlet' };
    const results = await Promise.all([post('/v1/assets', landlord, body), post('/v1/assets', admin, body)]);
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM property_asset WHERE asset_code='ASSET-AW-RACE'`)).toBe(1);
    expect(await audits('ASSET_CREATE', 'ASSET-AW-RACE')).toBe(1);
  });

  it('TC-FR-009-APP-06 asset patch changes the description and retires or restores the asset with a before/after audit; a no-change patch is 400; scope 404', async () => {
    const k = key();
    const res = await patch('/v1/assets/ASSET-AW-DESK', landlord, { description: 'Synthetic desk, relabelled', retiredAt: '2026-10-10T09:30:00+08:00' }, k);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'ASSET-AW-DESK', resource: 'asset', code: 'UPDATED' });
    expect((await patch('/v1/assets/ASSET-AW-DESK', landlord, { description: 'Synthetic desk, relabelled', retiredAt: '2026-10-10T09:30:00+08:00' }, k)).status).toBe(200);
    const [row] = await q(`SELECT description, retired_at = '2026-10-10T01:30:00Z'::timestamptz AS ok FROM property_asset WHERE asset_code='ASSET-AW-DESK'`);
    expect(row).toEqual({ description: 'Synthetic desk, relabelled', ok: true });
    const [audit] = await q(`SELECT before_row, after_row FROM audit_log WHERE action='ASSET_UPDATE' AND target_id='ASSET-AW-DESK'`);
    expect(audit).toEqual({ before_row: { description: 'Synthetic desk', retiredAt: null }, after_row: { description: 'Synthetic desk, relabelled', retiredAt: '2026-10-10T01:30:00.000Z' } });
    // The same instant in another offset changes nothing.
    await expectProblem(await patch('/v1/assets/ASSET-AW-DESK', landlord, { retiredAt: '2026-10-10T01:30:00Z' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/assets/ASSET-AW-DESK', landlord, { description: 'Synthetic desk, relabelled' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/assets/ASSET-AW-DESK', landlord, {}), 400, 'INVALID_INPUT');
    await expectProblem(await patch('/v1/assets/ASSET-AW-DESK', landlord, { assetType: 'bed' }), 400, 'INVALID_INPUT');
    expect((await patch('/v1/assets/ASSET-AW-DESK', admin, { retiredAt: null })).status).toBe(200);
    expect(await q(`SELECT retired_at FROM property_asset WHERE asset_code='ASSET-AW-DESK'`)).toEqual([{ retired_at: null }]);
    const hidden = await expectProblem(await patch('/v1/assets/ASSET-AW-B', landlord, { description: 'x' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await patch('/v1/assets/ASSET-AW-NONE', landlord, { description: 'x' }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await patch('/v1/assets/ASSET-AW-DESK', tenant, { description: 'x' }), 403, 'FORBIDDEN_ROLE');
    expect(await q(`SELECT description FROM property_asset WHERE asset_code='ASSET-AW-B'`)).toEqual([{ description: 'Synthetic sink' }]);
    expect(await audits('ASSET_UPDATE', 'ASSET-AW-DESK')).toBe(2);
  });
});

describe('FR-012 condition record create', () => {
  it('TC-FR-012-APP-02 staff record inspection-linked, tenancy-linked and ad-hoc conditions: the inspection supplies its tenancy, recordedBy is the caller, audit row per record', async () => {
    const k = key();
    const res = await post('/v1/condition-records', landlord, { conditionCode: 'COND-AW-1', assetCode: 'ASSET-AW-2', inspectionCode: 'INSP-IN-TEN-AW-1', conditionState: 'good', notes: 'Synthetic move-in note' }, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'COND-AW-1', resource: 'condition_record', code: 'CREATED' });
    expect((await post('/v1/condition-records', landlord, { conditionCode: 'COND-AW-1', assetCode: 'ASSET-AW-2', inspectionCode: 'INSP-IN-TEN-AW-1', conditionState: 'good', notes: 'Synthetic move-in note' }, k)).status).toBe(200);
    expect((await post('/v1/condition-records', admin, { conditionCode: 'COND-AW-2', assetCode: 'ASSET-AW-1', tenancyCode: 'TEN-AW-1', conditionState: 'dented' })).status).toBe(201);
    expect((await post('/v1/condition-records', landlord, { conditionCode: 'COND-AW-3', assetCode: 'ASSET-AW-OTHERROOM', conditionState: 'scratched', attachmentRefs: [] })).status).toBe(201);
    const rows = await q(`SELECT c.condition_code, i.inspection_code, t.tenancy_code, c.condition_state, c.notes, c.attachment_refs, c.recorded_by::text AS by
      FROM condition_record c LEFT JOIN inspection i USING(inspection_id) LEFT JOIN tenancy t ON t.tenancy_id=c.tenancy_id WHERE condition_code LIKE 'COND-AW-%' ORDER BY condition_code`);
    expect(rows.map(r => [r.condition_code, r.inspection_code, r.tenancy_code, r.condition_state, r.notes, r.attachment_refs, r.by === landlordUser.id])).toEqual([
      ['COND-AW-1', 'INSP-IN-TEN-AW-1', 'TEN-AW-1', 'good', 'Synthetic move-in note', [], true],
      ['COND-AW-2', null, 'TEN-AW-1', 'dented', null, [], false],
      ['COND-AW-3', null, null, 'scratched', null, [], true],
    ]);
    expect(await audits('CONDITION_CREATE', 'COND-AW-1')).toBe(1);
    const read = await Promise.resolve(h.app.request('/v1/condition-records/COND-AW-1', { headers: authed(landlord) }));
    expect(await read.json()).toMatchObject({ conditionCode: 'COND-AW-1', inspectionCode: 'INSP-IN-TEN-AW-1', tenancyCode: 'TEN-AW-1', recordedBy: landlordUser.id });
  });

  it('TC-FR-012-APP-03 refusals: out-of-scope or unknown codes and evidence refs 404; inspection/tenancy or asset/tenancy disagreement 400; a performed checklist 422 FR-012; duplicate 409; tenant 403; nothing written', async () => {
    const base = { assetCode: 'ASSET-AW-2', conditionState: 'good' };
    await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X1', assetCode: 'ASSET-AW-B' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X2', inspectionCode: 'INSP-NONE' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X3', tenancyCode: 'TEN-NONE' }), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X4', attachmentRefs: [EV] }), 404, 'NOT_FOUND');
    const insp = await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X5', inspectionCode: 'INSP-IN-TEN-AW-1', tenancyCode: 'TEN-AW-2' }), 400, 'INVALID_INPUT');
    expect(insp.details).toEqual([{ path: 'inspectionCode', message: 'The inspection belongs to another tenancy' }]);
    // A bed stay in R-AW-A1-1 does not cover the door of R-AW-A1-2.
    const anc = await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X6', assetCode: 'ASSET-AW-OTHERROOM', tenancyCode: 'TEN-AW-1' }), 400, 'INVALID_INPUT');
    expect(anc.details).toEqual([{ path: 'assetCode', message: "The asset is outside the tenancy's space" }]);
    const done = await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X7', assetCode: 'ASSET-AW-A2', inspectionCode: 'INSP-IN-TEN-AW-2' }), 422, 'UNPROCESSABLE');
    expect(done.rule).toBe('FR-012');
    const dup = await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-1' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'conditionCode', message: 'Already exists' }]);
    await expectProblem(await post('/v1/condition-records', tenant, { ...base, conditionCode: 'COND-AW-X8' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/condition-records', landlord, { ...base, conditionCode: 'COND-AW-X9', attachmentRefs: ['https://example.test/a.png'] }), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM condition_record WHERE condition_code LIKE 'COND-AW-X%'`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CONDITION_CREATE' AND target_id LIKE 'COND-AW-X%'`)).toBe(0);
  });
});

// POST /v1/inspections/{inspectionCode}/complete on real PostgreSQL 16
// (FR-012, FR-020, FR-024; FR-008 scope; ADR0024; contract 1.7.0 wire-rules.md
// "Rulings applied in 1.7.0") and the ADR0024 D4 answer on
// POST /v1/condition-records. Condition records are entered through the API;
// stays, assets, cycles and damage reports are synthetic fixtures written
// through the superuser pool with every guard and trigger active.
//
// Two states cannot arise through the routes and are built directly to prove
// the route still refuses them: a move-out inspection on an active tenancy (a
// move-out inspection is normally written by the close) and two condition
// records of one asset on one inspection (the condition record create now
// refuses the second).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';
import { cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let adminId: string;
let landlord: Session; // PROP-IPF-A only
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

/** Bed assets registered now (before the stay that follows, so they apply to its move-in inspection). */
async function bedAssets(spaceCode: string, codes: string[]): Promise<void> {
  for (const code of codes) {
    await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
      SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, spaceCode]);
  }
}

const condCode = (inspection: string, asset: string) => `COND-${inspection}-${asset}`;
const path = (inspection: string) => `/v1/inspections/${inspection}/complete`;
const send = (s: Session, inspection: string, conditionCodes: unknown, key = randomUUID()) =>
  post(h, path(inspection), { conditionCodes }, authed(s, { 'Idempotency-Key': key }));

/** Record one asset's condition on an inspection through POST /v1/condition-records. */
async function record(s: Session, inspection: string, asset: string, conditionState = 'good', code = condCode(inspection, asset)): Promise<Response> {
  return post(h, '/v1/condition-records', { conditionCode: code, assetCode: asset, inspectionCode: inspection, conditionState }, authed(s, { 'Idempotency-Key': randomUUID() }));
}

/** Every table the perform write touches; a refusal leaves all of them unchanged. */
async function footprint(): Promise<string> {
  const [r] = await q(`SELECT (SELECT count(*) FROM inspection WHERE status='performed')||'/'||(SELECT count(*) FROM condition_record)||'/'||
    (SELECT count(*) FROM audit_log WHERE action='INSPECTION_PERFORM')||'/'||(SELECT count(*) FROM audit_log WHERE meta ? 'idempotency') AS f`);
  return r.f as string;
}

async function refused(res: Response, status: number, code: string, before: string) {
  const problem = await expectProblem(res, status, code);
  expect(await footprint()).toBe(before);
  return problem;
}

beforeAll(async () => {
  h = harness();
  const a = await createUser(h.fixtures, 'admin');
  adminId = a.id;
  admin = await login(h, a.email);
  for (const code of ['PROP-IPF-A', 'PROP-IPF-B']) await ensureProperty(h.fixtures, code);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-IPF-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
  await space(h.fixtures, 'PROP-IPF-A', 'U-IPF-A');
  await space(h.fixtures, 'PROP-IPF-A', 'U-IPF-C');
  await space(h.fixtures, 'PROP-IPF-B', 'U-IPF-B');
  await q(`INSERT INTO issue_category(category_code,name) VALUES('CAT-IPF','ipf cabinet')`);
  await cycle(h.fixtures, 'PROP-IPF-A', 'CYC-IPF-A', '2026-09-01', '2026-10-01', '2026-10-01', '2026-10-05');
  // Assets first, then the stays, so each asset applies at the move-in request time.
  await bedAssets('U-IPF-A-R1-B1', ['ASSET-IPF-1A', 'ASSET-IPF-1B']);
  await bedAssets('U-IPF-A-R1-B2', ['ASSET-IPF-2']);
  await bedAssets('U-IPF-A-R1-B4', ['ASSET-IPF-4A', 'ASSET-IPF-4B', 'ASSET-IPF-4R']);
  await q(`UPDATE property_asset SET retired_at=now() WHERE asset_code='ASSET-IPF-4R'`); // retired before the request: not applicable
  await bedAssets('U-IPF-C-R1-B1', ['ASSET-IPF-5']);
  await bedAssets('U-IPF-C-R1-B3', ['ASSET-IPF-7']);
  await bedAssets('U-IPF-C-R1-B4', ['ASSET-IPF-8']);
  await bedAssets('U-IPF-B-R1-B1', ['ASSET-IPF-B']);
  await tenancy(h.fixtures, 'TEN-IPF-1', 'U-IPF-A-R1-B1');
  await tenancy(h.fixtures, 'TEN-IPF-2', 'U-IPF-A-R1-B2', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-IPF-3', 'U-IPF-A-R1-B3');
  await tenancy(h.fixtures, 'TEN-IPF-4', 'U-IPF-A-R1-B4');
  await bedAssets('U-IPF-A-R1-B4', ['ASSET-IPF-4C']); // registered after the request: not required
  await tenancy(h.fixtures, 'TEN-IPF-5', 'U-IPF-C-R1-B1');
  await tenancy(h.fixtures, 'TEN-IPF-6', 'U-IPF-C-R1-B2'); // no asset applies
  await tenancy(h.fixtures, 'TEN-IPF-7', 'U-IPF-C-R1-B3');
  await tenancy(h.fixtures, 'TEN-IPF-8', 'U-IPF-C-R1-B4');
  await tenancy(h.fixtures, 'TEN-IPF-B', 'U-IPF-B-R1-B1');
  // A move-out inspection on an active stay (only reachable by direct SQL).
  await q(`INSERT INTO inspection(inspection_code,tenancy_id,kind) SELECT 'INSP-OUT-TEN-IPF-3',tenancy_id,'move_out' FROM tenancy WHERE tenancy_code='TEN-IPF-3'`);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-012 inspection perform write (ADR0024)', () => {
  it('TC-FR-012-APP-31 staff perform a pending move-in inspection whose checklist was recorded through the API: 200 UPDATED, the read, the audit row and the replay', async () => {
    for (const asset of ['ASSET-IPF-1A', 'ASSET-IPF-1B']) expect((await record(landlord, 'INSP-IN-TEN-IPF-1', asset)).status).toBe(201);
    const codes = [condCode('INSP-IN-TEN-IPF-1', 'ASSET-IPF-1B'), condCode('INSP-IN-TEN-IPF-1', 'ASSET-IPF-1A')]; // any order
    const key = randomUUID();
    const res = await send(landlord, 'INSP-IN-TEN-IPF-1', codes, key);
    expect(res.status).toBe(200);
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'INSP-IN-TEN-IPF-1', resource: 'inspection', code: 'UPDATED' });
    const read = await (await get(h, '/v1/inspections/INSP-IN-TEN-IPF-1', { Cookie: landlord.cookie })).json() as Record<string, unknown>;
    expect(schemas.Inspection.safeParse(read).success).toBe(true);
    expect(read).toMatchObject({ inspectionCode: 'INSP-IN-TEN-IPF-1', tenancyCode: 'TEN-IPF-1', kind: 'move_in', status: 'performed', performedBy: landlordId });
    expect(read.performedAt).not.toBeNull();
    const stored = await q(`SELECT performed_by::text, performed_at <= now() AS past FROM inspection WHERE inspection_code='INSP-IN-TEN-IPF-1'`);
    expect(stored).toEqual([{ performed_by: landlordId, past: true }]);
    const audits = await q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action='INSPECTION_PERFORM' AND target_id='INSP-IN-TEN-IPF-1'`);
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ actor_id: landlordId, target_type: 'inspection', target_id: 'INSP-IN-TEN-IPF-1', before_row: { status: 'pending' } });
    expect(audits[0].after_row).toMatchObject({ status: 'performed', kind: 'move_in', tenancyCode: 'TEN-IPF-1', conditionCodes: codes });
    // Same key and body: the original minimal result, no new write; same key, changed body: KEY_REUSE.
    const before = await footprint();
    const replay = await send(landlord, 'INSP-IN-TEN-IPF-1', codes, key);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: 'INSP-IN-TEN-IPF-1', resource: 'inspection', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    await refused(await send(landlord, 'INSP-IN-TEN-IPF-1', [codes[1], codes[0]], key), 422, 'KEY_REUSE', before);
  });

  it('TC-FR-012-APP-32 move-out end to end with no SQL perform: baseline performed, stay closed through the API, the charge refused until the move-out inspection is performed, then recorded', async () => {
    expect((await record(admin, 'INSP-IN-TEN-IPF-2', 'ASSET-IPF-2')).status).toBe(201);
    expect((await send(admin, 'INSP-IN-TEN-IPF-2', [condCode('INSP-IN-TEN-IPF-2', 'ASSET-IPF-2')])).status).toBe(200);
    const close = await post(h, '/v1/tenancies/TEN-IPF-2/close', { moveOut: '2026-09-30', billingCycleCode: 'CYC-IPF-A' }, authed(landlord, { 'Idempotency-Key': randomUUID() }));
    expect(close.status).toBe(200);
    const pending = await (await get(h, '/v1/inspections/INSP-OUT-TEN-IPF-2', { Cookie: landlord.cookie })).json() as Record<string, unknown>;
    expect(pending).toMatchObject({ kind: 'move_out', status: 'pending', performedAt: null, performedBy: null });
    expect((await record(landlord, 'INSP-OUT-TEN-IPF-2', 'ASSET-IPF-2', 'damaged')).status).toBe(201);
    await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
      SELECT 'REP-IPF-2',a.unit_id,a.room_id,a.bed_space_id,i.tenancy_id,i.inspection_id,a.asset_id,(SELECT issue_category_id FROM issue_category WHERE category_code='CAT-IPF'),
        (SELECT condition_id FROM condition_record WHERE condition_code=$1),'Synthetic move-out finding',$2
      FROM inspection i, property_asset a WHERE i.inspection_code='INSP-OUT-TEN-IPF-2' AND a.asset_code='ASSET-IPF-2'`, [condCode('INSP-IN-TEN-IPF-2', 'ASSET-IPF-2'), adminId]);
    await q(`UPDATE damage_report SET classification='tenant_caused',status='VERIFIED',verified_by=$1,verified_at=now() WHERE report_code='REP-IPF-2'`, [adminId]);
    const charge = { tenancyCode: 'TEN-IPF-2', amountCentavos: 50000, currency: 'PHP', evidenceRefs: [], reportCodes: ['REP-IPF-2'] };
    const early = await expectProblem(await post(h, '/v1/inspections/INSP-OUT-TEN-IPF-2/verified-charge', charge, authed(landlord, { 'Idempotency-Key': randomUUID() })), 422, 'UNPROCESSABLE');
    expect(early.detail).toBe('The move-out inspection is not performed.');
    const performed = await send(landlord, 'INSP-OUT-TEN-IPF-2', [condCode('INSP-OUT-TEN-IPF-2', 'ASSET-IPF-2')]);
    expect(performed.status).toBe(200);
    expect(await performed.json()).toEqual({ resultId: 'INSP-OUT-TEN-IPF-2', resource: 'inspection', code: 'UPDATED' });
    const posted = await post(h, '/v1/inspections/INSP-OUT-TEN-IPF-2/verified-charge', charge, authed(landlord, { 'Idempotency-Key': randomUUID() }));
    expect(posted.status).toBe(201);
    expect(await q(`SELECT count(*)::int AS n FROM inspection WHERE tenancy_id=(SELECT tenancy_id FROM tenancy WHERE tenancy_code='TEN-IPF-2') AND status='performed'`)).toEqual([{ n: 2 }]);
  });

  it('TC-FR-012-APP-33 staff only: unknown and out-of-scope inspections are the same 404; tenant 403; a missing CSRF token 403; nothing is written', async () => {
    const before = await footprint();
    const unknown = await refused(await send(landlord, 'INSP-NONE', []), 404, 'NOT_FOUND', before);
    const hidden = await refused(await send(landlord, 'INSP-IN-TEN-IPF-B', []), 404, 'NOT_FOUND', before);
    expect(hidden).toEqual({ ...unknown, instance: hidden.instance });
    expect(hidden.details).toBeUndefined();
    await refused(await send(tenant, 'INSP-IN-TEN-IPF-6', []), 403, 'FORBIDDEN_ROLE', before);
    await refused(await post(h, path('INSP-IN-TEN-IPF-6'), { conditionCodes: [] }, { Cookie: landlord.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN', before);
    await refused(await post(h, path('INSP-IN-TEN-IPF-6'), { conditionCodes: [] }, authed(landlord, { 'Idempotency-Key': randomUUID(), Origin: 'http://evil.example' })), 403, 'CSRF_ORIGIN', before);
  });

  it('TC-FR-012-APP-34 body: a code sent twice is 400 on conditionCodes; a missing array, an extra field and a malformed code are 400; nothing is written', async () => {
    const before = await footprint();
    const code = condCode('INSP-IN-TEN-IPF-4', 'ASSET-IPF-4A');
    const twice = await refused(await send(landlord, 'INSP-IN-TEN-IPF-4', [code, code]), 400, 'INVALID_INPUT', before);
    expect(twice.details).toEqual([{ path: 'conditionCodes', message: `${code} is sent more than once` }]);
    await refused(await post(h, path('INSP-IN-TEN-IPF-4'), {}, authed(landlord, { 'Idempotency-Key': randomUUID() })), 400, 'INVALID_INPUT', before);
    await refused(await post(h, path('INSP-IN-TEN-IPF-4'), { conditionCodes: [], performedAt: '2026-10-17T09:00:00+08:00' }, authed(landlord, { 'Idempotency-Key': randomUUID() })), 400, 'INVALID_INPUT', before);
    await refused(await send(landlord, 'INSP-IN-TEN-IPF-4', ['cond-lower']), 400, 'INVALID_INPUT', before);
  });

  it('TC-FR-012-APP-35 already performed is 422 rule FR-012; a move-out inspection on a stay that has not ended is 422 rule FR-020; nothing is written', async () => {
    const before = await footprint();
    const again = await refused(await send(admin, 'INSP-IN-TEN-IPF-1', [condCode('INSP-IN-TEN-IPF-1', 'ASSET-IPF-1A'), condCode('INSP-IN-TEN-IPF-1', 'ASSET-IPF-1B')]), 422, 'UNPROCESSABLE', before);
    expect({ rule: again.rule, detail: again.detail }).toEqual({ rule: 'FR-012', detail: 'The inspection is already performed.' });
    const active = await refused(await send(landlord, 'INSP-OUT-TEN-IPF-3', []), 422, 'UNPROCESSABLE', before);
    expect({ rule: active.rule, detail: active.detail }).toEqual({ rule: 'FR-020', detail: 'The tenancy has not ended.' });
  });

  it('TC-FR-012-APP-36 the checklist must be exact: unknown or foreign codes, an unsent record and missing applicable assets are 422 rule FR-012 with the reason; assets registered after the request or retired before it are not required', async () => {
    let before = await footprint();
    const both = await refused(await send(landlord, 'INSP-IN-TEN-IPF-4', []), 422, 'UNPROCESSABLE', before);
    expect({ rule: both.rule, detail: both.detail, details: both.details }).toEqual({ rule: 'FR-012', detail: 'The checklist is incomplete: 2 applicable assets have no condition record.',
      details: [{ path: 'conditionCodes', message: 'ASSET-IPF-4A' }, { path: 'conditionCodes', message: 'ASSET-IPF-4B' }] });
    expect((await record(landlord, 'INSP-IN-TEN-IPF-4', 'ASSET-IPF-4A')).status).toBe(201);
    expect((await record(landlord, 'INSP-IN-TEN-IPF-5', 'ASSET-IPF-5')).status).toBe(201);
    before = await footprint();
    const a = condCode('INSP-IN-TEN-IPF-4', 'ASSET-IPF-4A');
    const foreign = condCode('INSP-IN-TEN-IPF-5', 'ASSET-IPF-5');
    const cases: [string[], string, string][] = [
      [['COND-NONE'], 'conditionCodes.0', 'COND-NONE is not a condition record of this inspection.'],
      [[a, foreign], 'conditionCodes.1', `${foreign} is not a condition record of this inspection.`],
      [[], 'conditionCodes', `${a} is recorded on this inspection but not in conditionCodes.`],
    ];
    for (const [codes, at, detail] of cases) {
      const p = await refused(await send(landlord, 'INSP-IN-TEN-IPF-4', codes), 422, 'UNPROCESSABLE', before);
      expect({ codes, rule: p.rule, detail: p.detail, details: p.details }).toEqual({ codes, rule: 'FR-012', detail, details: [{ path: at, message: detail }] });
    }
    const one = await refused(await send(landlord, 'INSP-IN-TEN-IPF-4', [a]), 422, 'UNPROCESSABLE', before);
    expect({ detail: one.detail, details: one.details }).toEqual({ detail: 'The checklist is incomplete: 1 applicable asset has no condition record.', details: [{ path: 'conditionCodes', message: 'ASSET-IPF-4B' }] });
    expect((await record(landlord, 'INSP-IN-TEN-IPF-4', 'ASSET-IPF-4B')).status).toBe(201);
    // ASSET-IPF-4C (registered after the request) and ASSET-IPF-4R (retired before it) are not required.
    expect((await send(landlord, 'INSP-IN-TEN-IPF-4', [a, condCode('INSP-IN-TEN-IPF-4', 'ASSET-IPF-4B')])).status).toBe(200);
    // An empty checklist is accepted when no asset applies.
    expect((await send(landlord, 'INSP-IN-TEN-IPF-6', [])).status).toBe(200);
  });

  it('TC-FR-012-APP-37 one record per asset per inspection: a second record of the asset is 409 DUPLICATE_RESOURCE naming assetCode; a record outside the inspection is unaffected; two records built directly are 422 at perform', async () => {
    expect((await record(landlord, 'INSP-IN-TEN-IPF-7', 'ASSET-IPF-7')).status).toBe(201);
    const before = await footprint();
    const second = await refused(await record(landlord, 'INSP-IN-TEN-IPF-7', 'ASSET-IPF-7', 'damaged', 'COND-IPF-7-AGAIN'), 409, 'DUPLICATE_RESOURCE', before);
    expect(second.details).toEqual([{ path: 'assetCode', message: 'Already exists' }]);
    // A stay-level record of the same asset (no inspection) is still accepted.
    const stayLevel = await post(h, '/v1/condition-records', { conditionCode: 'COND-IPF-7-STAY', assetCode: 'ASSET-IPF-7', tenancyCode: 'TEN-IPF-7', conditionState: 'good' }, authed(landlord, { 'Idempotency-Key': randomUUID() }));
    expect(stayLevel.status).toBe(201);
    // Out of scope still answers first.
    await refused(await record(landlord, 'INSP-IN-TEN-IPF-B', 'ASSET-IPF-B'), 404, 'NOT_FOUND', await footprint());
    await q(`INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
      SELECT 'COND-IPF-7-SQL',a.asset_id,i.inspection_id,i.tenancy_id,'good',$1 FROM inspection i, property_asset a WHERE i.inspection_code='INSP-IN-TEN-IPF-7' AND a.asset_code='ASSET-IPF-7'`, [adminId]);
    const after = await footprint();
    const p = await refused(await send(landlord, 'INSP-IN-TEN-IPF-7', [condCode('INSP-IN-TEN-IPF-7', 'ASSET-IPF-7'), 'COND-IPF-7-SQL']), 422, 'UNPROCESSABLE', after);
    expect({ rule: p.rule, detail: p.detail }).toEqual({ rule: 'FR-012', detail: 'ASSET-IPF-7 has more than one condition record on this inspection.' });
  });

  it('TC-FR-012-APP-38 two concurrent performs of one inspection: one 200, one 422 already performed; one update and one audit row', async () => {
    expect((await record(admin, 'INSP-IN-TEN-IPF-8', 'ASSET-IPF-8')).status).toBe(201);
    const codes = [condCode('INSP-IN-TEN-IPF-8', 'ASSET-IPF-8')];
    const [x, y] = await Promise.all([send(admin, 'INSP-IN-TEN-IPF-8', codes), send(landlord, 'INSP-IN-TEN-IPF-8', codes)]);
    expect([x.status, y.status].sort()).toEqual([200, 422]);
    const loser = x.status === 422 ? x : y;
    expect((await expectProblem(loser, 422, 'UNPROCESSABLE')).detail).toBe('The inspection is already performed.');
    expect((await q(`SELECT count(*)::int AS n FROM audit_log WHERE action='INSPECTION_PERFORM' AND target_id='INSP-IN-TEN-IPF-8'`))[0].n).toBe(1);
    expect(await q(`SELECT status FROM inspection WHERE inspection_code='INSP-IN-TEN-IPF-8'`)).toEqual([{ status: 'performed' }]);
    // A record after the perform is refused: the performed checklist is immutable.
    const late = await expectProblem(await record(admin, 'INSP-IN-TEN-IPF-8', 'ASSET-IPF-8', 'damaged', 'COND-IPF-8-LATE'), 422, 'UNPROCESSABLE');
    expect(late.rule).toBe('FR-012');
  });
});

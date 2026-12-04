// POST /v1/care/restrictions and POST /v1/care/clearances on real PostgreSQL 16
// (FR-019, FR-022, FR-023, FR-008 scope, FR-024 replay; UC-06; SR-05, SR-10;
// BR-RES-01..07; migration 028 lintel_care_state).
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
let landlord: Session; // PROP-SR-A only
let landlordUser: TestUser;
let otherLandlord: Session; // PROP-SR-B only
let tenant: Session;

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-SR-A', 'PROP-SR-B']) await ensureProperty(h.fixtures, code);
  for (const [unit, prop] of [['U-SR-A1', 'PROP-SR-A'], ['U-SR-A2', 'PROP-SR-A'], ['U-SR-B1', 'PROP-SR-B']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$1 FROM property WHERE property_code=$2`, [unit, prop]);
  }
  for (const [room, unit] of [['R-SR-A1-1', 'U-SR-A1'], ['R-SR-A1-2', 'U-SR-A1'], ['R-SR-A2-1', 'U-SR-A2'], ['R-SR-B1-1', 'U-SR-B1']]) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1,$1,'bedroom',2 FROM rental_unit WHERE unit_code=$2`, [room, unit]);
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code=$1`, [room]);
  }
  // Rates and tenants for assignment blocking / restoration verification (FR-022 / FR-023).
  for (const bed of ['R-SR-A1-1-B1', 'R-SR-A1-1-B2', 'R-SR-A1-2-B1', 'R-SR-A1-2-B2']) {
    await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
      SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,4000
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [bed]);
  }
  for (const t of ['T-SR-1', 'T-SR-2', 'T-SR-3', 'T-SR-4']) {
    await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name)
      SELECT $1,property_id,'Synthetic restriction tenant' FROM property WHERE property_code='PROP-SR-A'`, [t]);
  }
  await q(`INSERT INTO issue_category(category_code,name) VALUES('CAT-SR-PLUMB','plumbing'),('CAT-SR-ELEC','electrical')`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,asset_type,description)
    SELECT 'ASSET-SR-R1',unit_id,room_id,'aircon','Synthetic room AC' FROM room WHERE room_code='R-SR-A1-1'`);
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT 'ASSET-SR-B1',r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code='R-SR-A1-2-B1'`);

  adminUser = await createUser(h.fixtures, 'admin');
  landlordUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-SR-A'] });
  const otherUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-SR-B'] });
  const tenantUser = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-SR-1' });

  admin = await login(h, adminUser.email);
  h.ip = nextIp();
  landlord = await login(h, landlordUser.email);
  h.ip = nextIp();
  otherLandlord = await login(h, otherUser.email);
  h.ip = nextIp();
  tenant = await login(h, tenantUser.email);

  // Seed reports across spaces and states for testing.
  const fileAndVerify = async (reportCode: string, unitCode: string, roomCode: string | null, spaceCode: string | null, s: Session, verify = true) => {
    const res = await post(h, '/v1/damage-reports', {
      reportCode, unitCode, ...(roomCode ? { roomCode } : {}), ...(spaceCode ? { spaceCode } : {}),
      issueCategoryCode: 'CAT-SR-PLUMB', description: 'Synthetic damage issue',
    }, authed(s, { 'Idempotency-Key': randomUUID() }));
    if (res.status !== 201) throw new Error(`report setup failed: ${res.status}`);
    if (verify) {
      const v = await post(h, `/v1/damage-reports/${reportCode}/verify`, { classification: 'normal_wear' }, authed(s, { 'Idempotency-Key': randomUUID() }));
      if (v.status !== 200) throw new Error(`verify setup failed: ${v.status}`);
    }
  };
  await fileAndVerify('REP-SR-ROOM1', 'U-SR-A1', 'R-SR-A1-1', null, landlord, true);
  await fileAndVerify('REP-SR-BED1', 'U-SR-A1', 'R-SR-A1-2', 'R-SR-A1-2-B1', landlord, true);
  await fileAndVerify('REP-SR-BED2', 'U-SR-A1', 'R-SR-A1-2', 'R-SR-A1-2-B2', landlord, true);
  await fileAndVerify('REP-SR-UNVERIFIED', 'U-SR-A1', 'R-SR-A1-1', null, landlord, false);
  await fileAndVerify('REP-SR-U2', 'U-SR-A2', 'R-SR-A2-1', null, landlord, true);
  await fileAndVerify('REP-SR-PROPB', 'U-SR-B1', 'R-SR-B1-1', null, admin, true);
});

afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const sendRestrict = (s: Session, body: unknown, key: string | null = randomUUID()) =>
  post(h, '/v1/care/restrictions', body, authed(s, key === null ? {} : { 'Idempotency-Key': key }));

const sendClear = (s: Session, body: unknown, key: string | null = randomUUID()) =>
  post(h, '/v1/care/clearances', body, authed(s, key === null ? {} : { 'Idempotency-Key': key }));

describe('FR-019 / FR-022 / FR-023 space restrictions and clearances', () => {
  it('TC-FR-019-APP-01 restricting a room sets restriction_state, timestamp and reason, writes occupancy_history and audit_log, blocks bed assignment (409 SPACE_RESTRICTED), and replays idempotently', async () => {
    const key = randomUUID();
    const body = { space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1', reason: 'Burst pipe in ceiling' };
    const res = await sendRestrict(landlord, body, key);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'R-SR-A1-1', resource: 'room', code: 'CREATED' });

    const [room] = await q(`SELECT restriction_state, restricted_at IS NOT NULL AS has_ts, restriction_reason FROM room WHERE room_code='R-SR-A1-1'`);
    expect(room).toEqual({ restriction_state: 'restricted', has_ts: true, restriction_reason: 'Burst pipe in ceiling' });

    // Derived availability on room/bed/unit and dashboard reflects the restriction.
    const bedRead = await (await get(h, '/v1/bed-spaces/R-SR-A1-1-B1', authed(landlord))).json() as Record<string, unknown>;
    expect(bedRead.availability).toBe('restricted');

    // Occupancy history records event = 'restrict' with validated public snapshot.
    const histRes = await get(h, '/v1/history/occupancy?propertyCode=PROP-SR-A', authed(landlord));
    expect(histRes.status).toBe(200);
    const hist = await histRes.json() as { items: Array<{ event: string; spaceSnapshot: Record<string, unknown> }> };
    const restrictEvents = hist.items.filter(i => i.event === 'restrict' && i.spaceSnapshot.roomCode === 'R-SR-A1-1');
    expect(restrictEvents).toHaveLength(1);
    expect(restrictEvents[0].spaceSnapshot).toMatchObject({
      propertyCode: 'PROP-SR-A', unitCode: 'U-SR-A1', roomCode: 'R-SR-A1-1', spaceCode: null,
      restrictionState: 'restricted', restrictionReason: 'Burst pipe in ceiling',
    });
    expect(restrictEvents[0].spaceSnapshot.restrictedAt).toEqual(expect.any(String));

    // Both canonical trigger audit (RESTRICT) and domain replay audit (SPACE_RESTRICT) commit atomically.
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='RESTRICT' AND target_type='room' AND target_id=(SELECT room_id::text FROM room WHERE room_code='R-SR-A1-1')`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='SPACE_RESTRICT' AND target_type='room' AND target_id='R-SR-A1-1'`)).toBe(1);

    // FR-022: assigning a tenant to any bed inside the restricted room returns 409 SPACE_RESTRICTED.
    const assignAttempt = await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-BLOCKED-1', tenantCode: 'T-SR-1', rateCode: 'RATE-R-SR-A1-1-B1',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-1-B1' }, moveIn: '2026-10-01', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }));
    await expectProblem(assignAttempt, 409, 'SPACE_RESTRICTED');

    // Same Idempotency-Key + same body replays as 200 DUPLICATE_IGNORED with zero new history or audit rows; changed body returns 422 KEY_REUSE.
    const replay = await sendRestrict(landlord, body, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'R-SR-A1-1', resource: 'room', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await sendRestrict(landlord, { ...body, reason: 'Changed reason' }, key), 422, 'KEY_REUSE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event='restrict' AND space_snapshot->>'roomCode'='R-SR-A1-1'`)).toBe(1);
  });

  it('TC-FR-023-APP-01 clearance requires completed repair or authorized resolution (422 FR-023); after completed repair, clearance sets state to clear, nulls fields, appends history/audit, and restores assignment', async () => {
    const clearBody = { space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1', reason: 'Pipe repaired and pressure-tested' };

    // Attempting to clear before any completed repair or resolution fails with 422 FR-023 and leaves space restricted.
    const premature = await expectProblem(await sendClear(landlord, clearBody), 422, 'UNPROCESSABLE');
    expect(premature.rule).toBe('FR-023');

    // A pending repair (without repairedAt) is not yet completed, so clearance still refuses with 422 FR-023.
    expect((await post(h, '/v1/damage-reports/REP-SR-ROOM1/repairs', {
      action: 'Ordered replacement coupling', costCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);
    expect((await expectProblem(await sendClear(landlord, clearBody), 422, 'UNPROCESSABLE')).rule).toBe('FR-023');

    // Record a completed repair on REP-SR-ROOM1, then clear the room.
    expect((await post(h, '/v1/damage-reports/REP-SR-ROOM1/repairs', {
      action: 'Replaced pipe section and sealed ceiling', costCentavos: 350000, currency: 'PHP', repairedAt: '2026-10-02T10:00:00+08:00',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);

    const key = randomUUID();
    const res = await sendClear(landlord, clearBody, key);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    expect(await res.json()).toEqual({ resultId: 'R-SR-A1-1', resource: 'room', code: 'CREATED' });

    const [room] = await q(`SELECT restriction_state, restricted_at, restriction_reason FROM room WHERE room_code='R-SR-A1-1'`);
    expect(room).toEqual({ restriction_state: 'clear', restricted_at: null, restriction_reason: null });

    // Occupancy history retains both restrict and clear in order.
    const events = await q(`SELECT event, space_snapshot->>'restrictionState' AS state, space_snapshot->>'restrictedAt' AS at, space_snapshot->>'restrictionReason' AS reason
      FROM occupancy_history WHERE space_snapshot->>'roomCode'='R-SR-A1-1' AND event IN ('restrict','clear') ORDER BY history_id`);
    expect(events).toEqual([
      { event: 'restrict', state: 'restricted', at: expect.any(String), reason: 'Burst pipe in ceiling' },
      { event: 'clear', state: 'clear', at: null, reason: null },
    ]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CLEAR' AND target_type='room' AND target_id=(SELECT room_id::text FROM room WHERE room_code='R-SR-A1-1')`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='SPACE_CLEAR' AND target_type='room' AND target_id='R-SR-A1-1'`)).toBe(1);

    // Replay returns 200 DUPLICATE_IGNORED; clearing again with a new key returns 422 FR-023 (already clear).
    const replay = await sendClear(landlord, clearBody, key);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: 'R-SR-A1-1', resource: 'room', code: 'DUPLICATE_IGNORED' });
    expect((await expectProblem(await sendClear(landlord, clearBody), 422, 'UNPROCESSABLE')).rule).toBe('FR-023');

    // FR-023: tenancy assignment now succeeds on the cleared room.
    const assigned = await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-RESTORED-1', tenantCode: 'T-SR-1', rateCode: 'RATE-R-SR-A1-1-B1',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-1-B1' }, moveIn: '2026-10-03', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }));
    expect(assigned.status).toBe(201);
  });

  it('TC-FR-019-APP-02 bed-level restriction blocks only that bed (sibling bed stays assignable) and clears via authorized resolution note without repair', async () => {
    const rRes = await sendRestrict(admin, {
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B1' }, reportCode: 'REP-SR-BED1', reason: 'Broken bed frame weld',
    });
    expect(rRes.status).toBe(201);
    expect(await rRes.json()).toEqual({ resultId: 'R-SR-A1-2-B1', resource: 'bed_space', code: 'CREATED' });

    // Restricting an already-restricted bed with a new key fails with 422 FR-019.
    expect((await expectProblem(await sendRestrict(landlord, {
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B1' }, reportCode: 'REP-SR-BED1', reason: 'Duplicate restrict',
    }), 422, 'UNPROCESSABLE')).rule).toBe('FR-019');

    // Restricted bed B1 rejects assignment (409 SPACE_RESTRICTED), while sibling bed B2 in the same room succeeds!
    await expectProblem(await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-BED1-FAIL', tenantCode: 'T-SR-2', rateCode: 'RATE-R-SR-A1-2-B1',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B1' }, moveIn: '2026-10-03', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() })), 409, 'SPACE_RESTRICTED');

    expect((await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-BED2-OK', tenantCode: 'T-SR-2', rateCode: 'RATE-R-SR-A1-2-B2',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B2' }, moveIn: '2026-10-03', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);

    // Close REP-SR-BED1 via authorized resolution note (without repair), then clear B1.
    expect((await post(h, '/v1/damage-reports/REP-SR-BED1/transition', {
      status: 'CLOSED', resolutionNote: 'Bed frame swapped from spare stock',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(200);

    const cRes = await sendClear(admin, {
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B1' }, reportCode: 'REP-SR-BED1', reason: 'Spare frame installed and inspected',
    });
    expect(cRes.status).toBe(201);
    const [bed] = await q(`SELECT restriction_state, restricted_at, restriction_reason FROM bed_space WHERE space_code='R-SR-A1-2-B1'`);
    expect(bed).toEqual({ restriction_state: 'clear', restricted_at: null, restriction_reason: null });

    // B1 is assignable again after clearance.
    expect((await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-BED1-OK', tenantCode: 'T-SR-3', rateCode: 'RATE-R-SR-A1-2-B1',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B1' }, moveIn: '2026-10-04', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);
  });

  it('TC-FR-019-APP-03 authorization, scope, validation and ancestry guards: tenant 403, missing CSRF/Origin 403, unauthenticated 401, unknown/out-of-scope 404, blank reason/unit target/ancestry mismatch 400, unverified report 422; zero partial writes', async () => {
    const valid = { space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B2' }, reportCode: 'REP-SR-BED2', reason: 'Broken window latch' };
    const beforeHist = await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history`);
    const beforeAudit = await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('RESTRICT','CLEAR','SPACE_RESTRICT','SPACE_CLEAR')`);

    // 401 unauthenticated, 403 CSRF/Origin, 403 tenant role.
    await expectProblem(await post(h, '/v1/care/restrictions', valid, { 'Idempotency-Key': randomUUID() }), 401, 'SESSION_INVALID');
    await expectProblem(await post(h, '/v1/care/clearances', valid, { 'Idempotency-Key': randomUUID() }), 401, 'SESSION_INVALID');
    await expectProblem(await post(h, '/v1/care/restrictions', valid, { Cookie: landlord.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN');
    await expectProblem(await Promise.resolve(h.app.request('/v1/care/restrictions', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json', ...authed(landlord), 'Idempotency-Key': randomUUID() },
      body: JSON.stringify(valid),
    })), 403, 'CSRF_ORIGIN');
    await expectProblem(await sendRestrict(tenant, valid), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await sendClear(tenant, valid), 403, 'FORBIDDEN_ROLE');

    // 400 invalid body / missing Idempotency-Key / unit target / blank reason.
    await expectProblem(await sendRestrict(landlord, valid, null), 400, 'INVALID_INPUT');
    await expectProblem(await sendRestrict(landlord, { ...valid, space: { kind: 'unit', unitCode: 'U-SR-A1' } }), 400, 'INVALID_INPUT');
    const blankR = await expectProblem(await sendRestrict(landlord, { ...valid, reason: '   ' }), 400, 'INVALID_INPUT');
    expect(blankR.details).toEqual([{ path: 'reason', message: 'Must not be blank' }]);
    const blankC = await expectProblem(await sendClear(landlord, { ...valid, reason: '\t ' }), 400, 'INVALID_INPUT');
    expect(blankC.details).toEqual([{ path: 'reason', message: 'Must not be blank' }]);

    // 404 unknown space or report, and out-of-scope landlord (PROP-SR-B is hidden from landlord; PROP-SR-A is hidden from otherLandlord).
    const unknownSpace = await expectProblem(await sendRestrict(landlord, { ...valid, space: { kind: 'room', roomCode: 'R-SR-NONE' } }), 404, 'NOT_FOUND');
    const hiddenSpace = await expectProblem(await sendRestrict(landlord, { space: { kind: 'room', roomCode: 'R-SR-B1-1' }, reportCode: 'REP-SR-PROPB', reason: 'x' }), 404, 'NOT_FOUND');
    expect({ ...hiddenSpace, instance: '' }).toEqual({ ...unknownSpace, instance: '' });
    await expectProblem(await sendRestrict(landlord, { ...valid, space: { kind: 'bed', spaceCode: 'R-SR-NONE-B1' } }), 404, 'NOT_FOUND');
    await expectProblem(await sendRestrict(landlord, { ...valid, reportCode: 'REP-SR-NONE' }), 404, 'NOT_FOUND');
    await expectProblem(await sendRestrict(landlord, { ...valid, reportCode: 'REP-SR-PROPB' }), 404, 'NOT_FOUND');
    await expectProblem(await sendRestrict(otherLandlord, valid), 404, 'NOT_FOUND');
    await expectProblem(await sendClear(otherLandlord, valid), 404, 'NOT_FOUND');

    // 400 space ancestry disagreement between target space and reportCode.
    const wrongUnit = await expectProblem(await sendRestrict(landlord, { space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-U2', reason: 'x' }), 400, 'INVALID_INPUT');
    expect(wrongUnit.details).toEqual([{ path: 'reportCode', message: 'The damage report is not in the target space unit' }]);
    const wrongRoom = await expectProblem(await sendRestrict(landlord, { space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-BED1', reason: 'x' }), 400, 'INVALID_INPUT');
    expect(wrongRoom.details).toEqual([{ path: 'reportCode', message: 'The damage report is not in the target room' }]);
    const wrongBed = await expectProblem(await sendRestrict(landlord, { space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B2' }, reportCode: 'REP-SR-BED1', reason: 'x' }), 400, 'INVALID_INPUT');
    expect(wrongBed.details).toEqual([{ path: 'reportCode', message: 'The damage report is for another bed space' }]);

    // 422 unverified report cannot restrict a space (rule FR-019).
    const unverified = await expectProblem(await sendRestrict(landlord, {
      space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-UNVERIFIED', reason: 'Unverified report',
    }), 422, 'UNPROCESSABLE');
    expect(unverified.rule).toBe('FR-019');

    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history`)).toBe(beforeHist);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('RESTRICT','CLEAR','SPACE_RESTRICT','SPACE_CLEAR')`)).toBe(beforeAudit);
  });

  it('TC-FR-019-APP-04 concurrent restrictions serialize on the unit/space locks (one 201, one 422), and revoked property grants return 404 before idempotent replay', async () => {
    // Concurrent race on R-SR-A2-1 with distinct Idempotency-Keys: exactly one 201 and one 422.
    const holder = await h.fixtures.connect();
    await holder.query('BEGIN');
    await holder.query(`SELECT 1 FROM rental_unit WHERE unit_code='U-SR-A2' FOR UPDATE`);
    const body = { space: { kind: 'room', roomCode: 'R-SR-A2-1' }, reportCode: 'REP-SR-U2', reason: 'Ceiling leak' };
    const race = Promise.all([sendRestrict(landlord, body), sendRestrict(admin, body)]);
    await new Promise(resolve => setTimeout(resolve, 250));
    await holder.query('COMMIT');
    holder.release();
    const outcomes = await race;
    expect(outcomes.map(r => r.status).sort()).toEqual([201, 422]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event='restrict' AND space_snapshot->>'roomCode'='R-SR-A2-1'`)).toBe(1);

    // Scope re-check before replay: temp landlord restricts R-SR-B1-1, loses grant, and replay answers 404 NOT_FOUND.
    const tempUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-SR-B'] });
    h.ip = nextIp();
    const tempSession = await login(h, tempUser.email);
    const replayKey = randomUUID();
    const propBBody = { space: { kind: 'room', roomCode: 'R-SR-B1-1' }, reportCode: 'REP-SR-PROPB', reason: 'Electrical hazard' };
    expect((await sendRestrict(tempSession, propBBody, replayKey)).status).toBe(201);
    await q(`DELETE FROM user_property_access WHERE user_id=$1`, [tempUser.id]);
    await expectProblem(await sendRestrict(tempSession, propBBody, replayKey), 404, 'NOT_FOUND');
  });

  it('TC-FR-019-APP-05 restricting and clearing on a tenancy-attributed report links occupancy_history to that tenancy and reflects on GET /v1/tenancies/{id}/history and dashboard restrictedSpaces', async () => {
    // TEN-SR-BED2-OK is active on R-SR-A1-2-B2 from TC-FR-019-APP-02.
    expect((await post(h, '/v1/damage-reports', {
      reportCode: 'REP-SR-TENANCY', unitCode: 'U-SR-A1', roomCode: 'R-SR-A1-2', spaceCode: 'R-SR-A1-2-B2',
      tenancyCode: 'TEN-SR-BED2-OK', issueCategoryCode: 'CAT-SR-ELEC', description: 'Sparking bedside outlet',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);
    expect((await post(h, '/v1/damage-reports/REP-SR-TENANCY/verify', {
      classification: 'normal_wear', tenancyCode: 'TEN-SR-BED2-OK',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(200);

    const dashBefore = await (await get(h, '/v1/dashboard/summary?propertyCode=PROP-SR-A', authed(landlord))).json() as { restrictedSpaces: number };
    expect((await sendRestrict(landlord, {
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B2' }, reportCode: 'REP-SR-TENANCY', reason: 'Outlet isolated for rewiring',
    })).status).toBe(201);

    const dashDuring = await (await get(h, '/v1/dashboard/summary?propertyCode=PROP-SR-A', authed(landlord))).json() as { restrictedSpaces: number };
    expect(dashDuring.restrictedSpaces).toBe(dashBefore.restrictedSpaces + 1);

    expect((await post(h, '/v1/damage-reports/REP-SR-TENANCY/repairs', {
      action: 'Replaced outlet module and breaker', costCentavos: 85000, currency: 'PHP', repairedAt: '2026-10-05T14:00:00+08:00',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);
    expect((await sendClear(landlord, {
      space: { kind: 'bed', spaceCode: 'R-SR-A1-2-B2' }, reportCode: 'REP-SR-TENANCY', reason: 'Outlet tested safe',
    })).status).toBe(201);

    const dashAfter = await (await get(h, '/v1/dashboard/summary?propertyCode=PROP-SR-A', authed(landlord))).json() as { restrictedSpaces: number };
    expect(dashAfter.restrictedSpaces).toBe(dashBefore.restrictedSpaces);

    const tenHistRes = await get(h, '/v1/tenancies/TEN-SR-BED2-OK/history', authed(landlord));
    expect(tenHistRes.status).toBe(200);
    const tenHist = await tenHistRes.json() as { items: Array<{ event: string; tenancyCode: string | null }> };
    expect(tenHist.items.map(i => i.event)).toEqual(['assign', 'restrict', 'clear']);
    expect(tenHist.items.every(i => i.tenancyCode === 'TEN-SR-BED2-OK')).toBe(true);
  });

  it('TC-FR-023-APP-02 clearance rejects previously resolved or unrelated damage reports on the same space until the active restriction report itself is repaired or resolved', async () => {
    // R-SR-A1-1 currently holds active stay TEN-SR-RESTORED-1 (from TC-FR-023-APP-01) and previously resolved REP-SR-ROOM1.
    // File and verify two new reports on R-SR-A1-1: REP-SR-ROOM1-UNREL (closed via resolutionNote) and REP-SR-ROOM1-ACTIVE (unresolved).
    for (const code of ['REP-SR-ROOM1-UNREL', 'REP-SR-ROOM1-ACTIVE']) {
      expect((await post(h, '/v1/damage-reports', {
        reportCode: code, unitCode: 'U-SR-A1', roomCode: 'R-SR-A1-1',
        issueCategoryCode: 'CAT-SR-PLUMB', description: `Regression report ${code}`,
      }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);
      expect((await post(h, `/v1/damage-reports/${code}/verify`, {
        classification: 'normal_wear',
      }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(200);
    }
    expect((await post(h, '/v1/damage-reports/REP-SR-ROOM1-UNREL/transition', {
      status: 'CLOSED', resolutionNote: 'Minor cosmetic mark logged separately',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(200);

    // Restrict occupied R-SR-A1-1 using unresolved REP-SR-ROOM1-ACTIVE; new assignments onto R-SR-A1-1-B2 fail with 409 SPACE_RESTRICTED.
    expect((await sendRestrict(landlord, {
      space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1-ACTIVE', reason: 'Active ceiling leak returned',
    })).status).toBe(201);
    await expectProblem(await post(h, '/v1/tenancies', {
      tenancyCode: 'TEN-SR-OCC-BLOCKED', tenantCode: 'T-SR-4', rateCode: 'RATE-R-SR-A1-1-B2',
      space: { kind: 'bed', spaceCode: 'R-SR-A1-1-B2' }, moveIn: '2026-10-06', depositAmountCentavos: 0, currency: 'PHP',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() })), 409, 'SPACE_RESTRICTED');

    const clearHistBefore = await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event='clear' AND space_snapshot->>'roomCode'='R-SR-A1-1'`);
    const clearAuditBefore = await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('CLEAR','SPACE_CLEAR')`);

    // Attempting to clear with previously repaired REP-SR-ROOM1 or unrelated resolved REP-SR-ROOM1-UNREL must fail with 422 FR-023.
    const prevAttempt = await expectProblem(await sendClear(landlord, {
      space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1', reason: 'Attempted bypass via older repaired report',
    }), 422, 'UNPROCESSABLE');
    expect(prevAttempt.rule).toBe('FR-023');

    const unrelAttempt = await expectProblem(await sendClear(landlord, {
      space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1-UNREL', reason: 'Attempted bypass via unrelated resolved report',
    }), 422, 'UNPROCESSABLE');
    expect(unrelAttempt.rule).toBe('FR-023');

    // Room remains restricted and zero clear history or audit rows were written.
    const [stillRestricted] = await q(`SELECT restriction_state, restriction_reason FROM room WHERE room_code='R-SR-A1-1'`);
    expect(stillRestricted).toEqual({ restriction_state: 'restricted', restriction_reason: 'Active ceiling leak returned' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event='clear' AND space_snapshot->>'roomCode'='R-SR-A1-1'`)).toBe(clearHistBefore);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('CLEAR','SPACE_CLEAR')`)).toBe(clearAuditBefore);

    // Once REP-SR-ROOM1-ACTIVE itself has a completed repair, clearing against REP-SR-ROOM1-ACTIVE succeeds and replays cleanly.
    expect((await post(h, '/v1/damage-reports/REP-SR-ROOM1-ACTIVE/repairs', {
      action: 'Replaced riser joint and dried ceiling', costCentavos: 190000, currency: 'PHP', repairedAt: '2026-10-06T16:00:00+08:00',
    }, authed(landlord, { 'Idempotency-Key': randomUUID() }))).status).toBe(201);

    const clearKey = randomUUID();
    const clearBody = { space: { kind: 'room', roomCode: 'R-SR-A1-1' }, reportCode: 'REP-SR-ROOM1-ACTIVE', reason: 'Riser repair verified dry' };
    const cleared = await sendClear(landlord, clearBody, clearKey);
    expect(cleared.status).toBe(201);
    expect((await sendClear(landlord, clearBody, clearKey)).status).toBe(200);

    const [nowClear] = await q(`SELECT restriction_state, restricted_at, restriction_reason FROM room WHERE room_code='R-SR-A1-1'`);
    expect(nowClear).toEqual({ restriction_state: 'clear', restricted_at: null, restriction_reason: null });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event='clear' AND space_snapshot->>'roomCode'='R-SR-A1-1'`)).toBe(clearHistBefore + 1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('CLEAR','SPACE_CLEAR')`)).toBe(clearAuditBefore + 2);
  });
});

// Duplicate-guarded creates on real PostgreSQL 16 (contract 1.1.0, CK ruling
// 2026-10-17): POST /v1/auth/users and POST /v1/auth/users/{id}/property-grants
// (FR-008; BR-AUTH-02/05/06/07/12/17) and POST/PATCH /v1/properties (FR-001;
// BR-AUTH-03/04). A clash is 409 DUPLICATE_RESOURCE naming only the field.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { verifyPassword } from '../core/password.ts';
import { POLICY_REASONS } from '../core/password-policy.ts';
import {
  ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session, type TestUser,
} from './helpers.ts';

let h: Harness;
let admin: Session;
beforeAll(async () => {
  h = harness();
  await ensureProperty(h.fixtures, 'PROP-CRT-A');
  await ensureProperty(h.fixtures, 'PROP-CRT-B');
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const unique = () => `${process.pid}-${Date.now()}-${(seq += 1)}`;
const STRONG = 'synthetic long passphrase 42';

function send(method: string, path: string, s: Session | null, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(s ? authed(s) : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}
const createUserReq = (s: Session, body: unknown) => send('POST', '/v1/auth/users', s, body);
const grant = (s: Session, id: string, propertyCode: string, key = `grant-${unique()}`) =>
  send('POST', `/v1/auth/users/${id}/property-grants`, s, { propertyCode }, { 'Idempotency-Key': key });
const createProperty = (s: Session, body: unknown, key = `prop-${unique()}`) => send('POST', '/v1/properties', s, body, { 'Idempotency-Key': key });
const patchProperty = (s: Session, code: string, body: unknown, key = `patch-${unique()}`) => send('PATCH', `/v1/properties/${code}`, s, body, { 'Idempotency-Key': key });
const users = (email: string) => count(h.fixtures, 'SELECT count(*) AS n FROM app_user WHERE email=$1', [email]);
const properties = (code: string) => count(h.fixtures, 'SELECT count(*) AS n FROM property WHERE property_code=$1', [code]);

function expectDuplicate(problem: Record<string, unknown>, field: string): void {
  expect(problem.status).toBe(409);
  expect(problem.details).toEqual([{ path: field, message: 'Already exists' }]);
  expect(String(problem.detail)).toMatch(/already/);
  expect(Object.keys(problem).sort()).toEqual(['code', 'detail', 'details', 'instance', 'retryable', 'status', 'title', 'type']);
}

// The users/grants bucket (20/min) is keyed by the admin, so each FR-008 case signs in its own admin.
const freshAdmin = async () => login(h, (await createUser(h.fixtures, 'admin')).email);

describe('FR-008 user creation', () => {
  beforeEach(async () => { admin = await freshAdmin(); });
  it('TC-FR-008-APP-25 an admin creates landlord and tenant users who can sign in; the audit row carries no credential', async () => {
    const email = `new.landlord.${unique()}@example.test`;
    const res = await createUserReq(admin, { email, password: STRONG, role: 'landlord' });
    expect(res.status).toBe(201);
    const result = await res.json() as { resultId: string; resource: string; code: string };
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toMatchObject({ resource: 'user', code: 'CREATED' });
    const row = (await h.fixtures.query('SELECT role, status, tenant_id, password_hash FROM app_user WHERE id=$1', [result.resultId])).rows[0];
    expect(row).toMatchObject({ role: 'landlord', status: 'active', tenant_id: null });
    expect(row.password_hash).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
    expect(await verifyPassword(row.password_hash, STRONG)).toBe(true);
    const s = await login(h, email, STRONG);
    expect(s.body.propertyScope).toEqual({ kind: 'properties', propertyCodes: [] });
    const audit = (await h.fixtures.query(`SELECT actor_id, after_row, meta FROM audit_log WHERE action='USER_CREATE' AND target_id=$1`, [result.resultId])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].after_row).toEqual({ role: 'landlord', status: 'active', tenantCode: null });
    expect(JSON.stringify(audit[0])).not.toContain(STRONG);
    expect(JSON.stringify(audit[0])).not.toContain(email);

    const tenantEmail = `new.tenant.${unique()}@example.test`;
    const t = await createUserReq(admin, { email: tenantEmail, password: STRONG, role: 'tenant', tenantCode: 'T-0001' });
    expect(t.status).toBe(201);
    expect((await login(h, tenantEmail, STRONG)).body.propertyScope).toEqual({ kind: 'self', tenantCode: 'T-0001' });
    await expectProblem(await createUserReq(admin, { email: `ghost.${unique()}@example.test`, password: STRONG, role: 'tenant', tenantCode: 'T-NOPE' }), 404, 'NOT_FOUND');
    await expectProblem(await createUserReq(admin, { email: `x.${unique()}@example.test`, password: STRONG, role: 'tenant' }), 400, 'INVALID_INPUT');
    const landlord = await login(h, (await createUser(h.fixtures, 'landlord')).email);
    await expectProblem(await createUserReq(landlord, { email: `y.${unique()}@example.test`, password: STRONG, role: 'admin' }), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-008-APP-26 a duplicate email in any letter case is 409 DUPLICATE_RESOURCE naming email; concurrent creates give one 201 and one 409', async () => {
    const email = `dup.${unique()}@example.test`;
    expect((await createUserReq(admin, { email, password: STRONG, role: 'landlord' })).status).toBe(201);
    const auditBefore = await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='USER_CREATE'`);
    const p = await expectProblem(await createUserReq(admin, { email: email.toUpperCase(), password: STRONG, role: 'admin' }), 409, 'DUPLICATE_RESOURCE');
    expectDuplicate(p, 'email');
    expect(JSON.stringify(p)).not.toMatch(/landlord|admin|@example/i);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM app_user WHERE email=$1', [email])).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='USER_CREATE'`)).toBe(auditBefore);

    const raced = `race.${unique()}@example.test`;
    const results = await Promise.all([0, 1].map(() => createUserReq(admin, { email: raced, password: STRONG, role: 'landlord' })));
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await users(raced)).toBe(1);
  });

  it('TC-FR-008-APP-27 the BR-AUTH-07 policy rejects a common-list, email-equal or short password with 400 INVALID_INPUT and a reason', async () => {
    const email = `policy.${unique()}@example.test`;
    const common = await expectProblem(await createUserReq(admin, { email, password: 'unbelievable', role: 'landlord' }), 400, 'INVALID_INPUT');
    expect(common.details).toEqual([{ path: 'password', message: POLICY_REASONS.common }]);
    const same = await expectProblem(await createUserReq(admin, { email, password: email.toUpperCase(), role: 'landlord' }), 400, 'INVALID_INPUT');
    expect(same.details).toEqual([{ path: 'password', message: POLICY_REASONS.email }]);
    const short = await expectProblem(await createUserReq(admin, { email, password: 'short pass', role: 'landlord' }), 400, 'INVALID_INPUT');
    expect((short.details as { path: string }[])[0].path).toBe('password');
    for (const p of [common, same, short]) expect(JSON.stringify(p)).not.toContain('unbelievable');
    expect(await users(email)).toBe(0);
    // Policy check is exact against the bundled list: a 12+ character phrase outside it passes.
    expect((await createUserReq(admin, { email, password: 'unbelievable!', role: 'landlord' })).status).toBe(201);
  });
});

describe('FR-008 property grant creation', () => {
  beforeEach(async () => { admin = await freshAdmin(); });
  it('TC-FR-008-APP-28 a grant widens landlord scope, revokes live sessions and is audited; replay is 200 and a second grant is 409', async () => {
    const target: TestUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-CRT-A'] });
    const before = await login(h, target.email);
    const key = `grant-${unique()}`;
    const res = await grant(admin, target.id, 'PROP-CRT-B', key);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: `${target.id}/PROP-CRT-B`, resource: 'property_grant', code: 'CREATED' });
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: before.cookie }), 401, 'SESSION_INVALID');
    h.ip = nextIp();
    const after = await login(h, target.email);
    expect(after.body.propertyScope).toEqual({ kind: 'properties', propertyCodes: ['PROP-CRT-A', 'PROP-CRT-B'] });
    const audit = (await h.fixtures.query(`SELECT after_row, meta FROM audit_log WHERE action='GRANT_CREATE' AND target_id=$1`, [`${target.id}/PROP-CRT-B`])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].after_row).toMatchObject({ userId: target.id, propertyCode: 'PROP-CRT-B' });
    expect(audit[0].meta.revokedSessions).toBe(1);

    const replay = await grant(admin, target.id, 'PROP-CRT-B', key);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toMatchObject({ code: 'DUPLICATE_IGNORED' });
    const dup = await expectProblem(await grant(admin, target.id, 'PROP-CRT-B'), 409, 'DUPLICATE_RESOURCE');
    expectDuplicate(dup, 'propertyCode');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM user_property_access WHERE user_id=$1', [target.id])).toBe(2);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [target.id])).toBe(1);

    await expectProblem(await grant(admin, '00000000-0000-4000-8000-000000000000', 'PROP-CRT-A'), 404, 'NOT_FOUND');
    await expectProblem(await grant(admin, target.id, 'PROP-NOPE'), 404, 'NOT_FOUND');
    await expectProblem(await grant(admin, 'not-a-uuid', 'PROP-CRT-A'), 400, 'INVALID_INPUT');
    await expectProblem(await grant(after, target.id, 'PROP-001'), 403, 'FORBIDDEN_ROLE');
  });
});

describe('FR-001 property create and patch', () => {
  const body = (code: string) => ({ propertyCode: code, propertyName: 'Synthetic Residences', addressLine: '1 Test Street', city: 'Manila' });

  it('TC-FR-001-APP-07 an admin creates a property; a duplicate code is 409 DUPLICATE_RESOURCE naming propertyCode; concurrent creates give one 201', async () => {
    const code = `PROP-NEW-${seq += 1}-${process.pid}`;
    const res = await createProperty(admin, body(code));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: code, resource: 'property', code: 'CREATED' });
    const read = await get(h, `/v1/properties/${code}`, { Cookie: admin.cookie });
    expect(await read.json()).toMatchObject({ propertyCode: code, propertyName: 'Synthetic Residences', addressLine: '1 Test Street', city: 'Manila' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PROPERTY_CREATE' AND target_id=$1`, [code])).toBe(1);

    const dup = await expectProblem(await createProperty(admin, { ...body(code), propertyName: 'Other' }), 409, 'DUPLICATE_RESOURCE');
    expectDuplicate(dup, 'propertyCode');
    expect(JSON.stringify(dup)).not.toContain('Synthetic Residences');
    expect(await properties(code)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PROPERTY_CREATE' AND target_id=$1`, [code])).toBe(1);

    const raced = `PROP-RACE-${seq += 1}-${process.pid}`;
    const results = await Promise.all([0, 1].map(() => createProperty(admin, body(raced))));
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await properties(raced)).toBe(1);

    const landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-CRT-A'] })).email);
    await expectProblem(await createProperty(landlord, body(`PROP-LL-${seq += 1}`)), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await createProperty(admin, { ...body(`PROP-X-${seq += 1}`), propertyName: '' }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-001-APP-08 patch: admin any and landlord on a grant change name/address/city; ungranted equals unknown 404; no-change 400; the code cannot change', async () => {
    const code = `PROP-PATCH-${seq += 1}-${process.pid}`;
    expect((await createProperty(admin, body(code))).status).toBe(201);
    const res = await patchProperty(admin, code, { city: 'Quezon City' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: code, resource: 'property', code: 'UPDATED' });
    const audit = (await h.fixtures.query(`SELECT before_row, after_row FROM audit_log WHERE action='PROPERTY_UPDATE' AND target_id=$1`, [code])).rows;
    expect(audit).toEqual([{ before_row: { propertyName: 'Synthetic Residences', addressLine: '1 Test Street', city: 'Manila' }, after_row: { propertyName: 'Synthetic Residences', addressLine: '1 Test Street', city: 'Quezon City' } }]);

    const landlordUser = await createUser(h.fixtures, 'landlord', { grants: [code] });
    const landlord = await login(h, landlordUser.email);
    expect((await patchProperty(landlord, code, { propertyName: 'Renamed Residences' })).status).toBe(200);
    const row = (await h.fixtures.query('SELECT property_name, city FROM property WHERE property_code=$1', [code])).rows[0];
    expect(row).toEqual({ property_name: 'Renamed Residences', city: 'Quezon City' });

    const ungranted = await expectProblem(await patchProperty(landlord, 'PROP-CRT-B', { city: 'Pasig' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await patchProperty(landlord, 'PROP-UNKNOWN', { city: 'Pasig' }), 404, 'NOT_FOUND');
    expect({ ...ungranted, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect((await h.fixtures.query(`SELECT city FROM property WHERE property_code='PROP-CRT-B'`)).rows[0].city).toBe('Manila');

    await expectProblem(await patchProperty(admin, code, { city: 'Quezon City' }), 400, 'INVALID_INPUT');
    await expectProblem(await patchProperty(admin, code, {}), 400, 'INVALID_INPUT');
    await expectProblem(await patchProperty(admin, code, { propertyCode: 'PROP-CRT-A' }), 400, 'INVALID_INPUT');
    const tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
    await expectProblem(await patchProperty(tenant, code, { city: 'Pasig' }), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PROPERTY_UPDATE' AND target_id=$1`, [code])).toBe(2);
  });
});

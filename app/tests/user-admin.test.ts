// FR-008 user and property-grant administration on real PostgreSQL 16
// (BR-AUTH-01/02/04/06/12/17, NFR-SEC-002/003/005, SR-16, wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { RATE_LIMITS } from '../core/rate-limit.ts';
import {
  ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session, type TestUser,
} from './helpers.ts';

let h: Harness;
beforeAll(async () => {
  h = harness();
  await ensureProperty(h.fixtures, 'PROP-ADM-A');
  await ensureProperty(h.fixtures, 'PROP-ADM-B');
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let keySeq = 0;
const newKey = () => `adm-${process.pid}-${Date.now()}-${(keySeq += 1)}`;

function send(method: string, path: string, s: Session | null, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(s ? authed(s) : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}
const patch = (s: Session, id: string, body: unknown, key = newKey()) => send('PATCH', `/v1/auth/users/${id}`, s, body, { 'Idempotency-Key': key });
const revoke = (s: Session, id: string, code: string, key = newKey()) => send('DELETE', `/v1/auth/users/${id}/property-grants/${code}`, s, undefined, { 'Idempotency-Key': key });

async function adminSession(): Promise<{ user: TestUser; s: Session }> {
  const user = await createUser(h.fixtures, 'admin');
  return { user, s: await login(h, user.email) };
}
const userRow = async (id: string) => (await h.fixtures.query(
  'SELECT u.role, u.status, t.tenant_code FROM app_user u LEFT JOIN tenant t USING (tenant_id) WHERE u.id=$1', [id])).rows[0];
const liveSessions = (id: string) => count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [id]);
const audits = (id: string, action: string) => count(h.fixtures, 'SELECT count(*) AS n FROM audit_log WHERE target_id=$1 AND action=$2', [id, action]);

describe('FR-008 user administration', () => {
  it('TC-FR-008-APP-15 the admin user list is a contract page in stable creation order with Link and X-Total-Count', async () => {
    const { s } = await adminSession();
    const res = await get(h, '/v1/auth/users?page=1&limit=2', { Cookie: s.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as { items: { id: string; createdAt: string }[]; page: number; limit: number; total: number };
    expect(schemas.UserPage.safeParse(body).success).toBe(true);
    const total = await count(h.fixtures, 'SELECT count(*) AS n FROM app_user');
    expect(body.total).toBe(total);
    expect(res.headers.get('X-Total-Count')).toBe(String(total));
    const link = res.headers.get('Link') ?? '';
    expect(link).toContain('</v1/auth/users?page=1&limit=2>; rel="first"');
    expect(link).toContain('</v1/auth/users?page=2&limit=2>; rel="next"');
    expect(link).toContain(`</v1/auth/users?page=${Math.ceil(total / 2)}&limit=2>; rel="last"`);
    expect(link).not.toContain('rel="prev"');
    const expected = (await h.fixtures.query('SELECT id FROM app_user ORDER BY created_at, id LIMIT 2 OFFSET 2')).rows.map(r => r.id);
    const second = await (await get(h, '/v1/auth/users?page=2&limit=2', { Cookie: s.cookie })).json() as { items: { id: string }[] };
    expect(second.items.map(i => i.id)).toEqual(expected);
    // The DTO carries no credential, lockout or reset state.
    expect(JSON.stringify(body)).not.toMatch(/password|hash|reset|locked|failed/i);
    // Defaults, then strict query validation.
    const defaults = await (await get(h, '/v1/auth/users', { Cookie: s.cookie })).json() as { page: number; limit: number };
    expect([defaults.page, defaults.limit]).toEqual([1, 20]);
    for (const q of ['limit=101', 'page=0', 'page=x', 'sort=email', 'page=1&page=2']) {
      await expectProblem(await get(h, `/v1/auth/users?${q}`, { Cookie: s.cookie }), 400, 'INVALID_INPUT');
    }
    const landlord = await login(h, (await createUser(h.fixtures, 'landlord')).email);
    await expectProblem(await get(h, '/v1/auth/users', { Cookie: landlord.cookie }), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-008-APP-16 disabling a user commits the change, its audit and the revocation of every live session at once', async () => {
    const { s } = await adminSession();
    const target = await createUser(h.fixtures, 'landlord', { grants: ['PROP-ADM-A'] });
    const ts = await login(h, target.email);
    expect(await liveSessions(target.id)).toBe(1);
    const key = newKey();
    const res = await patch(s, target.id, { status: 'disabled' }, key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: target.id, resource: 'user', code: 'UPDATED' });
    expect((await userRow(target.id)).status).toBe('disabled');
    expect(await liveSessions(target.id)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='access_changed'`, [target.id])).toBe(1);
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: ts.cookie }), 401, 'SESSION_INVALID');
    const audit = (await h.fixtures.query(`SELECT before_row, after_row, meta FROM audit_log WHERE target_id=$1 AND action='USER_UPDATE'`, [target.id])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].before_row).toEqual({ role: 'landlord', status: 'active', tenantCode: null });
    expect(audit[0].after_row).toEqual({ role: 'landlord', status: 'disabled', tenantCode: null });
    expect(audit[0].meta.revokedSessions).toBe(1);
    expect(audit[0].meta.idempotency.result).toEqual({ resultId: target.id, resource: 'user', code: 'UPDATED' });
    expect(JSON.stringify(audit[0])).not.toContain(target.email);
    // Same key and body replays with zero writes; the grant is untouched by a status change.
    const replay = await patch(s, target.id, { status: 'disabled' }, key);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: target.id, resource: 'user', code: 'DUPLICATE_IGNORED' });
    expect(await audits(target.id, 'USER_UPDATE')).toBe(1);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM user_property_access WHERE user_id=$1', [target.id])).toBe(1);
    // Re-enabling is a change; the user signs in again with a fresh session.
    expect((await patch(s, target.id, { status: 'active' })).status).toBe(200);
    await login(h, target.email);
  });

  it('TC-FR-008-APP-17 role changes follow the tenant-link CHECK; unknown ids, unknown tenant codes and no-op patches change nothing', async () => {
    const { s } = await adminSession();
    const target = await createUser(h.fixtures, 'landlord');
    expect((await patch(s, target.id, { role: 'admin' })).status).toBe(200);
    expect(await userRow(target.id)).toEqual({ role: 'admin', status: 'active', tenant_code: null });
    expect((await patch(s, target.id, { role: 'tenant', tenantCode: 'T-0001' })).status).toBe(200);
    expect(await userRow(target.id)).toEqual({ role: 'tenant', status: 'active', tenant_code: 'T-0001' });
    const me = await login(h, target.email);
    expect(me.body.propertyScope).toEqual({ kind: 'self', tenantCode: 'T-0001' });
    expect((await patch(s, target.id, { role: 'landlord', status: 'active' })).status).toBe(200);
    expect(await userRow(target.id)).toEqual({ role: 'landlord', status: 'active', tenant_code: null });
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: me.cookie }), 401, 'SESSION_INVALID');

    const before = await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log');
    await expectProblem(await patch(s, target.id, { role: 'landlord' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch(s, target.id, { status: 'active' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch(s, target.id, { role: 'tenant', tenantCode: 'T-NOPE-404' }), 404, 'NOT_FOUND');
    await expectProblem(await patch(s, '00000000-0000-4000-8000-000000000000', { status: 'disabled' }), 404, 'NOT_FOUND');
    await expectProblem(await patch(s, 'not-a-uuid', { status: 'disabled' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch(s, target.id, { role: 'tenant' }), 400, 'INVALID_INPUT');
    await expectProblem(await patch(s, target.id, { status: 'disabled', email: 'x@example.test' }), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log')).toBe(before);
    expect(await userRow(target.id)).toEqual({ role: 'landlord', status: 'active', tenant_code: null });
  });

  it('TC-FR-008-APP-18 user and grant writes need the CSRF token and an Idempotency-Key; landlord and tenant get 403', async () => {
    const { s } = await adminSession();
    const target = await createUser(h.fixtures, 'landlord', { grants: ['PROP-ADM-A'] });
    await expectProblem(await send('PATCH', `/v1/auth/users/${target.id}`, s, { status: 'disabled' }), 400, 'INVALID_INPUT');
    await expectProblem(await send('DELETE', `/v1/auth/users/${target.id}/property-grants/PROP-ADM-A`, s), 400, 'INVALID_INPUT');
    await expectProblem(await send('PATCH', `/v1/auth/users/${target.id}`, null, { status: 'disabled' },
      { Cookie: s.cookie, 'Idempotency-Key': newKey() }), 403, 'CSRF_TOKEN');
    for (const role of ['landlord', 'tenant'] as const) {
      const other = await login(h, (await createUser(h.fixtures, role, { grants: role === 'landlord' ? ['PROP-ADM-A'] : [] })).email);
      await expectProblem(await patch(other, target.id, { status: 'disabled' }), 403, 'FORBIDDEN_ROLE');
      await expectProblem(await revoke(other, target.id, 'PROP-ADM-A'), 403, 'FORBIDDEN_ROLE');
      await expectProblem(await get(h, `/v1/auth/users/${target.id}/property-grants`, { Cookie: other.cookie }), 403, 'FORBIDDEN_ROLE');
    }
    expect((await userRow(target.id)).status).toBe('active');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM user_property_access WHERE user_id=$1', [target.id])).toBe(1);
  });
});

describe('FR-008 property grants', () => {
  it('TC-FR-008-APP-19 grant list and revocation: revoked property leaves scope, sessions are revoked, replay and repeat are distinct', async () => {
    const { s } = await adminSession();
    const landlord = await createUser(h.fixtures, 'landlord', { grants: ['PROP-ADM-B', 'PROP-ADM-A'] });
    const ls = await login(h, landlord.email);
    const list = await get(h, `/v1/auth/users/${landlord.id}/property-grants`, { Cookie: s.cookie });
    expect(list.status).toBe(200);
    const page = await list.json() as { items: { propertyCode: string; userId: string }[]; total: number };
    expect(schemas.PropertyGrantPage.safeParse(page).success).toBe(true);
    expect(page.items.map(i => i.propertyCode)).toEqual(['PROP-ADM-B', 'PROP-ADM-A']);
    expect(page.items.every(i => i.userId === landlord.id)).toBe(true);
    expect(list.headers.get('X-Total-Count')).toBe('2');
    await expectProblem(await get(h, '/v1/auth/users/00000000-0000-4000-8000-000000000000/property-grants', { Cookie: s.cookie }), 404, 'NOT_FOUND');

    const key = newKey();
    const res = await revoke(s, landlord.id, 'PROP-ADM-A', key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: `${landlord.id}/PROP-ADM-A`, resource: 'property_grant', code: 'UPDATED' });
    expect(await liveSessions(landlord.id)).toBe(0);
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: ls.cookie }), 401, 'SESSION_INVALID');
    const fresh = await login(h, landlord.email);
    expect(fresh.body.propertyScope).toEqual({ kind: 'properties', propertyCodes: ['PROP-ADM-B'] });
    const audit = (await h.fixtures.query(`SELECT before_row, after_row, property_id FROM audit_log WHERE action='GRANT_REVOKE' AND target_id=$1`, [`${landlord.id}/PROP-ADM-A`])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].before_row).toMatchObject({ userId: landlord.id, propertyCode: 'PROP-ADM-A' });
    expect(audit[0].after_row).toBeNull();
    // Same key replays; a new key for the gone grant is 404 with no write.
    const replay = await revoke(s, landlord.id, 'PROP-ADM-A', key);
    expect(replay.status).toBe(200);
    expect((await replay.json() as { code: string }).code).toBe('DUPLICATE_IGNORED');
    await expectProblem(await revoke(s, landlord.id, 'PROP-ADM-A'), 404, 'NOT_FOUND');
    await expectProblem(await revoke(s, landlord.id, 'PROP-NONE-404'), 404, 'NOT_FOUND');
    await expectProblem(await revoke(s, landlord.id, 'lower-case'), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='GRANT_REVOKE' AND target_id LIKE $1`, [`${landlord.id}/%`])).toBe(1);
    expect(await liveSessions(landlord.id)).toBe(1);
  });
});

describe('NFR-SEC-005 users/grants rate bucket', () => {
  it('TC-NFR-SEC-005-APP-01 the users/grants bucket allows 20 per minute per admin, then 429 with Retry-After and no write', async () => {
    const { s } = await adminSession();
    const target = await createUser(h.fixtures, 'landlord');
    for (let i = 0; i < RATE_LIMITS.usersGrants.max; i += 1) {
      expect((await get(h, '/v1/auth/users?limit=1', { Cookie: s.cookie })).status).toBe(200);
    }
    const limited = await patch(s, target.id, { status: 'disabled' });
    const p = await expectProblem(limited, 429, 'RATE_LIMITED');
    expect(p.retryable).toBe(true);
    expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await userRow(target.id)).status).toBe('active');
    expect(await audits(target.id, 'USER_UPDATE')).toBe(0);
    // Another admin has its own bucket.
    const other = await adminSession();
    expect((await patch(other.s, target.id, { status: 'disabled' })).status).toBe(200);
  });
});

describe('BR-AUTH-06 last active admin', () => {
  it('TC-FR-008-APP-20 the last active admin cannot be demoted or disabled; the refusal writes and caches nothing', async () => {
    const { user, s } = await adminSession();
    await h.fixtures.query(`UPDATE app_user SET status='disabled' WHERE role='admin' AND id<>$1`, [user.id]);
    const before = await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log');
    const key = newKey();
    const p = await expectProblem(await patch(s, user.id, { role: 'landlord' }, key), 409, 'LAST_ADMIN');
    expect(p.retryable).toBe(false);
    await expectProblem(await patch(s, user.id, { status: 'disabled' }), 409, 'LAST_ADMIN');
    await expectProblem(await patch(s, user.id, { role: 'tenant', tenantCode: 'T-0001' }), 409, 'LAST_ADMIN');
    expect(await userRow(user.id)).toEqual({ role: 'admin', status: 'active', tenant_code: null });
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log')).toBe(before);
    expect(await liveSessions(user.id)).toBe(1);
    // Promoting a second admin lifts the guard; the refused key was not cached.
    const second = await createUser(h.fixtures, 'landlord');
    expect((await patch(s, second.id, { role: 'admin' })).status).toBe(200);
    const res = await patch(s, user.id, { role: 'landlord' }, key);
    expect(res.status).toBe(200);
    expect((await res.json() as { code: string }).code).toBe('UPDATED');
    expect(await userRow(user.id)).toMatchObject({ role: 'landlord' });
    // A disabled admin is not the last active admin, and the guard ignores it.
    const disabledAdmin = await createUser(h.fixtures, 'admin', { status: 'disabled' });
    const s2 = await login(h, second.email);
    expect((await patch(s2, disabledAdmin.id, { role: 'landlord' })).status).toBe(200);
  });

  it('TC-FR-008-APP-21 two admins demoting each other concurrently leave exactly one active admin', async () => {
    const a = await adminSession();
    h.ip = nextIp();
    const b = await adminSession();
    await h.fixtures.query(`UPDATE app_user SET status='disabled' WHERE role='admin' AND id NOT IN ($1,$2)`, [a.user.id, b.user.id]);
    // Hold the admin row locks so both requests pass authentication and then
    // wait inside their transactions; releasing them starts a true race.
    const holder = await h.fixtures.connect();
    let ra: Response; let rb: Response;
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT id FROM app_user WHERE role='admin' AND status='active' ORDER BY id FOR UPDATE`);
      const pending = Promise.all([patch(a.s, b.user.id, { role: 'landlord' }), patch(b.s, a.user.id, { role: 'landlord' })]);
      for (let i = 0; i < 100; i += 1) {
        const waiting = await count(h.fixtures, `SELECT count(*) AS n FROM pg_stat_activity WHERE datname=current_database() AND application_name='lintel-app' AND wait_event_type='Lock'`);
        if (waiting === 2) break;
        await new Promise(r => setTimeout(r, 20));
      }
      expect(await count(h.fixtures, `SELECT count(*) AS n FROM pg_stat_activity WHERE datname=current_database() AND application_name='lintel-app' AND wait_event_type='Lock'`)).toBe(2);
      await holder.query('COMMIT');
      [ra, rb] = await pending;
    } finally {
      holder.release();
    }
    const statuses = [ra.status, rb.status].sort();
    expect(statuses).toEqual([200, 409]);
    const loser = ra.status === 409 ? ra : rb;
    await expectProblem(loser, 409, 'LAST_ADMIN');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM app_user WHERE role='admin' AND status='active'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='USER_UPDATE' AND target_id IN ($1,$2)`, [a.user.id, b.user.id])).toBe(1);
  });
});

// FR-008 session authentication against real PostgreSQL 16 (BR-AUTH-07/08/11/12/13/14, NFR-SEC-001/002/005).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { sha256 } from '../core/crypto.ts';
import { hashGate, hashPassword, needsRehash } from '../core/password.ts';
import { hash } from '@node-rs/argon2';
import {
  PASSWORD, authed, cookieValue, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, type Harness,
} from './helpers.ts';

let h: Harness;
beforeAll(() => { h = harness(); });
afterAll(async () => { await h.close(); });
// Each case gets its own client address so per-IP buckets never couple cases.
beforeEach(() => { h.ip = nextIp(); });

describe('FR-008 login, me and logout', () => {
  it('TC-FR-008-APP-01 login issues a hashed-only session, contract body and strict dev cookie', async () => {
    const user = await createUser(h.fixtures, 'admin');
    const s = await login(h, user.email);
    expect(schemas.LoginResult.safeParse(s.body).success).toBe(true);
    expect(s.body.propertyScope).toEqual({ kind: 'all' });
    expect(s.token).toMatch(/^rt_s_[A-Za-z0-9_-]{43}$/);
    expect(s.setCookie).toContain('HttpOnly');
    expect(s.setCookie).toContain('SameSite=Strict');
    expect(s.setCookie).toContain('Path=/');
    expect(s.setCookie).not.toContain('Secure');
    const row = (await h.fixtures.query('SELECT token_hash, csrf_token_hash, role, scope FROM sessions WHERE user_id=$1', [user.id])).rows[0];
    expect(Buffer.compare(row.token_hash, sha256(s.token))).toBe(0);
    expect(Buffer.compare(row.csrf_token_hash, sha256(s.csrf))).toBe(0);
    expect(row.role).toBe('admin');
    // Neither raw secret appears in any stored session or audit text.
    const leaks = await count(h.fixtures, `SELECT count(*) AS n FROM (SELECT to_jsonb(s)::text t FROM sessions s UNION ALL SELECT to_jsonb(a)::text FROM audit_log a) x
      WHERE strpos(t, $1) > 0 OR strpos(t, $2) > 0 OR strpos(t, $3) > 0`, [s.token, s.csrf, PASSWORD]);
    expect(leaks).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='LOGIN' AND actor_id=$1`, [user.id])).toBe(1);
  });

  it('TC-FR-008-APP-02 wrong password, unknown email and disabled account give one uniform 401', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    const disabled = await createUser(h.fixtures, 'landlord', { status: 'disabled' });
    const bodies = [];
    for (const [email, password] of [[user.email, 'wrong password value'], ['nobody.at.all@example.test', PASSWORD], [disabled.email, PASSWORD]]) {
      bodies.push(await expectProblem(await post(h, '/v1/auth/login', { email, password }), 401, 'INVALID_CREDENTIALS'));
    }
    expect(new Set(bodies.map(b => JSON.stringify(b))).size).toBe(1);
  });

  it('TC-FR-008-APP-03 five failures in 15 minutes lock the account with Retry-After; success resets', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    for (let i = 0; i < 5; i += 1) {
      await expectProblem(await post(h, '/v1/auth/login', { email: user.email, password: `wrong-${i}` }), 401, 'INVALID_CREDENTIALS');
    }
    const locked = await post(h, '/v1/auth/login', { email: user.email, password: PASSWORD });
    const p = await expectProblem(locked, 429, 'ACCOUNT_LOCKED');
    expect(p.retryable).toBe(true);
    const retry = Number(locked.headers.get('Retry-After'));
    expect(retry).toBeGreaterThan(0);
    expect(retry).toBeLessThanOrEqual(60); // 2^(5-5) minutes on the fifth failure
    const state = (await h.fixtures.query('SELECT failed_login_count FROM app_user WHERE id=$1', [user.id])).rows[0];
    expect(state.failed_login_count).toBe(5);
    // Expire the lock in the fixture, then a correct password succeeds and resets counters.
    await h.fixtures.query(`UPDATE app_user SET locked_until = now() - interval '1 second' WHERE id=$1`, [user.id]);
    await login(h, user.email);
    const after = (await h.fixtures.query('SELECT failed_login_count, locked_until FROM app_user WHERE id=$1', [user.id])).rows[0];
    expect(after).toEqual({ failed_login_count: 0, locked_until: null });
  });

  it('TC-FR-008-APP-04 every invalid session state is the same 401 SESSION_INVALID', async () => {
    const cases: Record<string, string | undefined> = { missing: undefined, garbage: 'rt_session_dev=rt_s_not-a-real-token' };
    const mk = async (mutate: string | null) => {
      const user = await createUser(h.fixtures, 'tenant');
      const s = await login(h, user.email);
      if (mutate) await h.fixtures.query(mutate, [user.id]);
      return s.cookie;
    };
    cases.revoked = await mk(`UPDATE sessions SET revoked_at = now(), revoke_reason='logout' WHERE user_id=$1`);
    cases.idleExpired = await mk(`UPDATE sessions SET idle_expires_at = now() - interval '1 second' WHERE user_id=$1`);
    cases.absoluteExpired = await mk(`UPDATE sessions SET expires_at = now() - interval '1 second' WHERE user_id=$1`);
    cases.disabledUser = await mk(`UPDATE app_user SET status='disabled' WHERE id=$1`);
    cases.roleChanged = await mk(`UPDATE app_user SET role='landlord', tenant_id=NULL WHERE id=$1`);
    const bodies = new Set<string>();
    for (const cookie of Object.values(cases)) {
      const res = await get(h, '/v1/auth/me', cookie ? { Cookie: cookie } : {});
      bodies.add(JSON.stringify(await expectProblem(res, 401, 'SESSION_INVALID')));
    }
    expect(bodies.size).toBe(1);
  });

  it('TC-FR-008-APP-05 me returns current scope from grants or tenant link, and the session CSRF token', async () => {
    await ensureProperty(h.fixtures, 'PROP-APP-B');
    const landlord = await createUser(h.fixtures, 'landlord', { grants: ['PROP-001'] });
    const s = await login(h, landlord.email);
    expect(s.body.propertyScope).toEqual({ kind: 'properties', propertyCodes: ['PROP-001'] });
    // A grant added after login is visible immediately: scope is never the session snapshot.
    await h.fixtures.query(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-APP-B'`, [landlord.id]);
    const me = await (await get(h, '/v1/auth/me', { Cookie: s.cookie })).json();
    expect(schemas.Me.safeParse(me).success).toBe(true);
    expect(me.propertyScope).toEqual({ kind: 'properties', propertyCodes: ['PROP-001', 'PROP-APP-B'] });
    expect(me.csrfToken).toBe(s.csrf);
    const tenant = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-0002' });
    const t = await login(h, tenant.email);
    expect(t.body.propertyScope).toEqual({ kind: 'self', tenantCode: 'T-0002' });
    expect((t.body.user as { tenantCode: string }).tenantCode).toBe('T-0002');
  });

  it('TC-FR-008-APP-06 unsafe requests need the exact Origin and the session CSRF token', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    await expectProblem(await Promise.resolve(h.app.request('/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, password: PASSWORD }) })), 403, 'CSRF_ORIGIN');
    const s = await login(h, user.email);
    await expectProblem(await post(h, '/v1/auth/logout', undefined, { ...authed(s), Origin: 'http://evil.example' }), 403, 'CSRF_ORIGIN');
    await expectProblem(await post(h, '/v1/auth/logout', undefined, { Cookie: s.cookie }), 403, 'CSRF_TOKEN');
    await expectProblem(await post(h, '/v1/auth/logout', undefined, { Cookie: s.cookie, 'X-CSRF-Token': `${s.csrf}x` }), 403, 'CSRF_TOKEN');
    const out = await post(h, '/v1/auth/logout', undefined, authed(s));
    expect(out.status).toBe(204);
    expect(out.headers.get('Set-Cookie')).toContain('Max-Age=0');
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: s.cookie }), 401, 'SESSION_INVALID');
    const row = (await h.fixtures.query('SELECT revoke_reason FROM sessions WHERE user_id=$1', [user.id])).rows[0];
    expect(row.revoke_reason).toBe('logout');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='LOGOUT' AND actor_id=$1`, [user.id])).toBe(1);
  });

  it('TC-FR-008-APP-07 a sixth live session evicts the oldest and audits the eviction', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    const sessions = [];
    for (let i = 0; i < 6; i += 1) sessions.push(await login(h, user.email));
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: sessions[0].cookie }), 401, 'SESSION_INVALID');
    for (const s of sessions.slice(1)) expect((await get(h, '/v1/auth/me', { Cookie: s.cookie })).status).toBe(200);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [user.id])).toBe(5);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='evicted'`, [user.id])).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='SESSION_EVICTED' AND meta->>'userId'=$1`, [user.id])).toBe(1);
  });

  it('TC-FR-008-APP-08 carried-cookie login rotates the session with a 60-second grace', async () => {
    const user = await createUser(h.fixtures, 'admin');
    const first = await login(h, user.email);
    const second = await login(h, user.email, PASSWORD, { Cookie: first.cookie });
    const rows = (await h.fixtures.query('SELECT id, rotated_from, revoke_reason FROM sessions WHERE user_id=$1 ORDER BY created_at', [user.id])).rows;
    expect(rows[0].revoke_reason).toBe('rotated');
    expect(rows[1].rotated_from).toBe(rows[0].id);
    expect((await get(h, '/v1/auth/me', { Cookie: first.cookie })).status).toBe(200); // inside grace
    await h.fixtures.query(`UPDATE sessions SET revoked_at = now() - interval '61 seconds' WHERE id=$1`, [rows[0].id]);
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: first.cookie }), 401, 'SESSION_INVALID');
    expect((await get(h, '/v1/auth/me', { Cookie: second.cookie })).status).toBe(200);
  });

  it('TC-FR-008-APP-09 login is rate limited per IP at 20 per 15 minutes with no writes on 429', async () => {
    const local = harness({ ip: '203.0.113.77' });
    try {
      for (let i = 0; i < 20; i += 1) {
        await expectProblem(await post(local, '/v1/auth/login', { email: `ghost${i}@example.test`, password: 'x' }), 401, 'INVALID_CREDENTIALS');
      }
      const before = await count(local.fixtures, 'SELECT count(*) AS n FROM audit_log');
      const limited = await post(local, '/v1/auth/login', { email: 'ghost@example.test', password: 'x' });
      await expectProblem(limited, 429, 'RATE_LIMITED');
      expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
      expect(await count(local.fixtures, 'SELECT count(*) AS n FROM audit_log')).toBe(before);
    } finally {
      await local.close();
    }
  });
});

describe('FR-008 password hashing parameters', () => {
  it('TC-FR-008-APP-10 hashes use argon2id v19 m=65536 t=3 p=1 with 16-byte salt and 32-byte tag, two in flight', async () => {
    const phc = await hashPassword('another synthetic password');
    const [, alg, version, params, salt, tag] = phc.split('$');
    expect([alg, version, params]).toEqual(['argon2id', 'v=19', 'm=65536,t=3,p=1']);
    expect(Buffer.from(salt, 'base64').length).toBe(16);
    expect(Buffer.from(tag, 'base64').length).toBe(32);
    expect(needsRehash(phc)).toBe(false);
    hashGate.peak = 0;
    await Promise.all(Array.from({ length: 5 }, (_, i) => hashPassword(`parallel synthetic ${i}`)));
    expect(hashGate.peak).toBe(2);
  });

  it('TC-FR-008-APP-11 login rehashes a stored hash whose parameters differ from the locked set', async () => {
    const weak = await hash(PASSWORD, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
    expect(needsRehash(weak)).toBe(true);
    const user = await createUser(h.fixtures, 'landlord', { passwordHash: weak });
    await login(h, user.email);
    const stored = (await h.fixtures.query('SELECT password_hash FROM app_user WHERE id=$1', [user.id])).rows[0].password_hash;
    expect(stored).toContain('$argon2id$v=19$m=65536,t=3,p=1$');
    await login(h, user.email); // the upgraded hash still verifies
  });

  it('TC-FR-008-APP-12 cookies are host-prefixed and Secure in production', async () => {
    const { sessionCookie, clearedSessionCookie } = await import('../core/session.ts');
    expect(sessionCookie(true, 'rt_s_x')).toMatch(/^__Host-rt_session=rt_s_x; Path=\/; HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/);
    expect(clearedSessionCookie(true)).toContain('Secure');
    expect(cookieValue(sessionCookie(true, 'rt_s_y'))).toBe('rt_s_y');
  });
});

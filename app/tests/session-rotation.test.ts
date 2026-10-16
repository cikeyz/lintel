// BR-AUTH-12 renewal rotation after 60 minutes on real PostgreSQL 16 (FR-008,
// NFR-SEC-002; CK ruling 2026-10-17, contract 1.1.0): the next authenticated
// response past 60 minutes sets a fresh session cookie, and the client re-reads
// the CSRF token from GET /v1/auth/me. Session age is moved in the fixture.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { csrfTokenFor, sha256 } from '../core/crypto.ts';
import {
  ORIGIN, PASSWORD, authed, cookieValue, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session,
} from './helpers.ts';

let h: Harness;
beforeAll(async () => {
  h = harness();
  await ensureProperty(h.fixtures, 'PROP-ROT-A');
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `rot-${process.pid}-${(seq += 1)}`;

/** Age the session row behind a raw token by the given minutes. */
async function age(token: string, minutes: number): Promise<void> {
  await h.fixtures.query(`UPDATE sessions SET created_at = now() - make_interval(mins => $2) WHERE token_hash = $1`, [sha256(token), minutes]);
}
const row = async (token: string) => (await h.fixtures.query(
  `SELECT id, revoked_at, revoke_reason, rotated_from, expires_at, created_at FROM sessions WHERE token_hash = $1`, [sha256(token)])).rows[0];
const cookieOf = (token: string) => ({ Cookie: `rt_session_dev=${token}` });
function patchProperty(cookieToken: string, csrf: string, body: unknown, code = 'PROP-ROT-A'): Promise<Response> {
  return Promise.resolve(h.app.request(`/v1/properties/${code}`, {
    method: 'PATCH',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', Cookie: `rt_session_dev=${cookieToken}`, 'X-CSRF-Token': csrf, 'Idempotency-Key': key() },
    body: JSON.stringify(body),
  }));
}

describe('FR-008 session renewal rotation after 60 minutes (BR-AUTH-12)', () => {
  it('TC-FR-008-APP-33 the first authenticated response past 60 minutes rotates once, keeps the absolute expiry, and /me returns the new CSRF token', async () => {
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-ROT-A'] });
    const s = await login(h, user.email);
    await age(s.token, 59);
    const early = await get(h, '/v1/auth/me', cookieOf(s.token));
    expect(early.status).toBe(200);
    expect(early.headers.get('Set-Cookie')).toBeNull();

    await age(s.token, 61);
    const before = await row(s.token);
    const res = await get(h, '/v1/auth/me', cookieOf(s.token));
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toMatch(/^rt_session_dev=rt_s_[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+$/);
    const fresh = cookieValue(setCookie);
    expect(fresh).not.toBe(s.token);
    const maxAge = Number(/Max-Age=(\d+)/.exec(setCookie)?.[1]);
    expect(maxAge).toBeLessThanOrEqual(8 * 3600);
    expect(maxAge).toBeGreaterThan(8 * 3600 - 120);
    const body = await res.json() as { csrfToken: string };
    expect(body.csrfToken).toBe(csrfTokenFor(fresh, h.config.sessionSecret));
    expect(body.csrfToken).not.toBe(s.csrf);

    const old = await row(s.token);
    const next = await row(fresh);
    expect(old.revoke_reason).toBe('rotated');
    expect(next.rotated_from).toBe(old.id);
    expect(next.revoked_at).toBeNull();
    expect(next.expires_at).toEqual(before.expires_at);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [user.id])).toBe(1);

    // The fresh session is young: no further rotation.
    const again = await get(h, '/v1/auth/me', cookieOf(fresh));
    expect(again.status).toBe(200);
    expect(again.headers.get('Set-Cookie')).toBeNull();
    // The rotated row is accepted within the 60-second grace and never rotates again.
    const grace = await get(h, '/v1/auth/me', cookieOf(s.token));
    expect(grace.status).toBe(200);
    expect(grace.headers.get('Set-Cookie')).toBeNull();
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1', [user.id])).toBe(2);
    await h.fixtures.query(`UPDATE sessions SET revoked_at = now() - interval '61 seconds' WHERE id = $1`, [old.id]);
    await expectProblem(await get(h, '/v1/auth/me', cookieOf(s.token)), 401, 'SESSION_INVALID');
  });

  it('TC-FR-008-APP-34 an unsafe request rotates after its guards pass; the client must re-read the CSRF token; problem responses rotate, 401 and guard 403 do not', async () => {
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-ROT-A'] });
    const s: Session = await login(h, user.email);
    await age(s.token, 61);
    // A failed CSRF guard is a 403 before rotation: no cookie, row still live.
    const bad = await patchProperty(s.token, 'wrong-token', { city: 'Pasig' });
    await expectProblem(bad, 403, 'CSRF_TOKEN');
    expect(bad.headers.get('Set-Cookie')).toBeNull();
    expect((await row(s.token)).revoked_at).toBeNull();

    const ok = await patchProperty(s.token, s.csrf, { city: `Pasig ${seq}` });
    expect(ok.status).toBe(200);
    const fresh = cookieValue(ok.headers.get('Set-Cookie'));
    // The old CSRF token does not match the new session.
    await expectProblem(await patchProperty(fresh, s.csrf, { city: `Makati ${seq}` }), 403, 'CSRF_TOKEN');
    const csrf = (await (await get(h, '/v1/auth/me', cookieOf(fresh))).json() as { csrfToken: string }).csrfToken;
    expect((await patchProperty(fresh, csrf, { city: `Makati ${seq}` })).status).toBe(200);

    // A handler problem after the guards still carries the rotated cookie.
    h.ip = nextIp();
    const s2 = await login(h, user.email, PASSWORD);
    await age(s2.token, 61);
    const missing = await get(h, '/v1/properties/PROP-NOT-THERE', cookieOf(s2.token));
    await expectProblem(missing, 404, 'NOT_FOUND');
    expect(cookieValue(missing.headers.get('Set-Cookie'))).not.toBe(s2.token);
    expect((await row(s2.token)).revoke_reason).toBe('rotated');

    // A session past its idle or absolute expiry is 401 and never rotates.
    h.ip = nextIp();
    const s3 = await login(h, user.email, PASSWORD);
    await age(s3.token, 61);
    await h.fixtures.query(`UPDATE sessions SET idle_expires_at = now() - interval '1 second' WHERE token_hash = $1`, [sha256(s3.token)]);
    const expired = await get(h, '/v1/auth/me', cookieOf(s3.token));
    await expectProblem(expired, 401, 'SESSION_INVALID');
    expect(expired.headers.get('Set-Cookie')).toBeNull();
  });

  it('TC-FR-008-APP-35 concurrent requests rotate exactly once; logout never rotates; a password change sends only its own fresh cookie', async () => {
    const user = await createUser(h.fixtures, 'admin');
    const s = await login(h, user.email);
    await age(s.token, 61);
    // Test-only trigger on the disposable clone, scoped to this user: the first
    // rotation holds its row lock for 0.3 s, so the other requests authenticate
    // the still-live row and then contend for the same rotation.
    await h.fixtures.query(`CREATE OR REPLACE FUNCTION lintel_test_slow_rotation() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.user_id = '${user.id}' AND NEW.revoke_reason = 'rotated' AND OLD.revoked_at IS NULL THEN PERFORM pg_sleep(0.3); END IF; RETURN NEW; END $$;
      CREATE TRIGGER lintel_test_slow_rotation BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION lintel_test_slow_rotation();`);
    let results: Response[];
    try {
      results = await Promise.all(Array.from({ length: 3 }, () => get(h, '/v1/auth/me', cookieOf(s.token))));
    } finally {
      await h.fixtures.query('DROP TRIGGER IF EXISTS lintel_test_slow_rotation ON sessions; DROP FUNCTION IF EXISTS lintel_test_slow_rotation();');
    }
    expect(results.map(r => r.status)).toEqual([200, 200, 200]);
    expect(results.filter(r => r.headers.get('Set-Cookie')).length).toBe(1);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE rotated_from = $1', [(await row(s.token)).id])).toBe(1);

    h.ip = nextIp();
    const l = await login(h, user.email);
    await age(l.token, 61);
    const out = await Promise.resolve(h.app.request('/v1/auth/logout', { method: 'POST', headers: { Origin: ORIGIN, ...authed(l) } }));
    expect(out.status).toBe(204);
    expect(out.headers.get('Set-Cookie')).toMatch(/^rt_session_dev=; .*Max-Age=0/);
    expect((await row(l.token)).revoke_reason).toBe('logout');
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE rotated_from = $1', [(await row(l.token)).id])).toBe(0);

    h.ip = nextIp();
    const p = await login(h, user.email);
    await age(p.token, 61);
    const changed = await Promise.resolve(h.app.request('/v1/auth/me', {
      method: 'PATCH', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(p) },
      body: JSON.stringify({ currentPassword: PASSWORD, newPassword: 'rotation synthetic passphrase' }),
    }));
    expect(changed.status).toBe(200);
    const cookies = changed.headers.getSetCookie();
    expect(cookies).toHaveLength(1);
    expect((await row(cookieValue(cookies[0]))).revoked_at).toBeNull();
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [user.id])).toBe(1);
  });
});

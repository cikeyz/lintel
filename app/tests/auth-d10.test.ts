// ADR0020 D10 password and session adjustments on real PostgreSQL 16 (FR-008;
// BR-AUTH-07/08/09/10; NFR-SEC-001/005): case-folded common-password match,
// a new password equal to the current one rejected, reset-token use revoking
// sessions and clearing lockout, a self change clearing a pending reset token,
// a wrong current password counting toward lockout, and the two buckets.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POLICY_REASONS } from '../core/password-policy.ts';
import { RATE_LIMITS, RateLimiter } from '../core/rate-limit.ts';
import {
  ORIGIN, PASSWORD, authed, count, createUser, expectProblem, get, harness, login, nextIp, post, type Harness, type Session,
} from './helpers.ts';

let h: Harness;
beforeAll(() => { h = harness(); });
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const NEW_PASSWORD = 'a fresh synthetic passphrase';

function send(target: Harness, method: string, path: string, s: Session | null, body?: unknown): Promise<Response> {
  return Promise.resolve(target.app.request(path, {
    method,
    headers: { Origin: ORIGIN, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(s ? authed(s) : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}
const patchMe = (s: Session, body: unknown, target = h) => send(target, 'PATCH', '/v1/auth/me', s, body);
const consume = (token: string, newPassword: string, target = h) => post(target, '/v1/auth/password-reset', { token, newPassword });
const issueToken = async (admin: Session, id: string): Promise<string> => {
  const res = await send(h, 'POST', `/v1/auth/users/${id}/password-reset`, admin);
  expect(res.status).toBe(200);
  return ((await res.json()) as { resetToken: string }).resetToken;
};
const liveSessions = (id: string) => count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [id]);
const lockState = async (id: string) => (await h.fixtures.query(
  'SELECT failed_login_count, locked_until IS NOT NULL AND locked_until > now() AS locked FROM app_user WHERE id=$1', [id])).rows[0];
const loginStatus = async (email: string, password: string) => {
  h.ip = nextIp();
  return (await post(h, '/v1/auth/login', { email, password })).status;
};

describe('FR-008 ADR0020 D10 password policy adjustments', () => {
  it('TC-FR-008-APP-36 the common-password comparison folds letter case on user create, password change and token reset', async () => {
    const admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
    const user = await createUser(h.fixtures, 'landlord');
    const s = await login(h, user.email);
    for (const candidate of ['Unbelievable', 'UNBELIEVABLE', 'unBelievable']) {
      const p = await expectProblem(await patchMe(s, { currentPassword: PASSWORD, newPassword: candidate }), 400, 'INVALID_INPUT');
      expect(p.details).toEqual([{ path: 'newPassword', message: POLICY_REASONS.common }]);
    }
    const created = await expectProblem(await send(h, 'POST', '/v1/auth/users', admin,
      { email: `fold.${user.id.slice(0, 8)}@example.test`, password: 'UNBELIEVABLE', role: 'landlord' }), 400, 'INVALID_INPUT');
    expect(created.details).toEqual([{ path: 'password', message: POLICY_REASONS.common }]);
    const token = await issueToken(admin, user.id);
    const reset = await expectProblem(await consume(token, 'Unbelievable'), 400, 'INVALID_INPUT');
    expect(reset.details).toEqual([{ path: 'newPassword', message: POLICY_REASONS.common }]);
    // The rejected password left the token usable.
    expect((await consume(token, NEW_PASSWORD)).status).toBe(200);
  });

  it('TC-FR-008-APP-37 a new password equal to the current one is 400 INVALID_INPUT on newPassword with no write; an email-only change keeps sessions', async () => {
    const user = await createUser(h.fixtures, 'tenant');
    const s = await login(h, user.email);
    const before = (await h.fixtures.query('SELECT password_hash, email::text AS email FROM app_user WHERE id=$1', [user.id])).rows[0];
    for (const body of [{ currentPassword: PASSWORD, newPassword: PASSWORD },
      { currentPassword: PASSWORD, newPassword: PASSWORD, email: `same.${user.id.slice(0, 8)}@example.test` }]) {
      const p = await expectProblem(await patchMe(s, body), 400, 'INVALID_INPUT');
      expect(p.details).toEqual([{ path: 'newPassword', message: 'New password must differ from the current password.' }]);
    }
    expect((await h.fixtures.query('SELECT password_hash, email::text AS email FROM app_user WHERE id=$1', [user.id])).rows[0]).toEqual(before);
    expect(await liveSessions(user.id)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE target_id=$1 AND action IN ('PASSWORD_CHANGE','EMAIL_CHANGE')`, [user.id])).toBe(0);
    const res = await patchMe(s, { currentPassword: PASSWORD, email: `kept.${user.id.slice(0, 8)}@example.test` });
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect((await get(h, '/v1/auth/me', { Cookie: s.cookie })).status).toBe(200);
    expect(await liveSessions(user.id)).toBe(1);
  });
});

describe('FR-008 ADR0020 D10 reset token and lockout adjustments', () => {
  it('TC-FR-008-APP-38 using a reset token revokes every live session and clears the lockout; a self password change clears a pending token', async () => {
    const admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
    const user = await createUser(h.fixtures, 'landlord');
    const token = await issueToken(admin, user.id);
    // Sessions opened after the issue (old password still valid) and a lockout from five failed logins.
    const a = await login(h, user.email);
    h.ip = nextIp();
    const b = await login(h, user.email);
    for (let i = 0; i < 5; i += 1) expect(await loginStatus(user.email, 'not the password')).toBe(401);
    expect(await lockState(user.id)).toEqual({ failed_login_count: 5, locked: true });
    expect(await liveSessions(user.id)).toBe(2);
    const res = await consume(token, NEW_PASSWORD);
    expect(res.status).toBe(200);
    expect(await lockState(user.id)).toEqual({ failed_login_count: 0, locked: false });
    expect(await liveSessions(user.id)).toBe(0);
    for (const old of [a, b]) await expectProblem(await get(h, '/v1/auth/me', { Cookie: old.cookie }), 401, 'SESSION_INVALID');
    const reasons = (await h.fixtures.query(`SELECT revoke_reason FROM sessions WHERE user_id=$1 AND created_at > (
      SELECT created_at FROM audit_log WHERE action='PASSWORD_RESET_ISSUE' AND target_id=$1::text)`, [user.id])).rows.map(r => r.revoke_reason);
    expect(reasons).toEqual(['password_reset', 'password_reset']);
    expect((await h.fixtures.query(`SELECT meta FROM audit_log WHERE action='PASSWORD_RESET_COMPLETE' AND target_id=$1`, [user.id])).rows)
      .toEqual([{ meta: { revokedSessions: 2 } }]);
    expect(await loginStatus(user.email, NEW_PASSWORD)).toBe(200);

    // Self change clears a pending reset token.
    const pending = await issueToken(admin, user.id);
    const s = await login(h, user.email, NEW_PASSWORD);
    expect((await h.fixtures.query('SELECT reset_token_hash IS NOT NULL AS set FROM app_user WHERE id=$1', [user.id])).rows[0].set).toBe(true);
    expect((await patchMe(s, { currentPassword: NEW_PASSWORD, newPassword: 'another synthetic passphrase' })).status).toBe(200);
    expect((await h.fixtures.query('SELECT reset_token_hash, reset_expires_at FROM app_user WHERE id=$1', [user.id])).rows[0])
      .toEqual({ reset_token_hash: null, reset_expires_at: null });
    await expectProblem(await consume(pending, 'a third synthetic passphrase'), 401, 'INVALID_CREDENTIALS');
    // An email-only change leaves a pending token in place.
    const kept = await issueToken(admin, user.id);
    const s2 = await login(h, user.email, 'another synthetic passphrase');
    expect((await patchMe(s2, { currentPassword: 'another synthetic passphrase', email: `mail.${user.id.slice(0, 8)}@example.test` })).status).toBe(200);
    expect((await consume(kept, 'a third synthetic passphrase')).status).toBe(200);
  });

  it('TC-FR-008-APP-39 a wrong current password on PATCH /v1/auth/me counts toward the lockout; a locked account answers 429 ACCOUNT_LOCKED there and at login', async () => {
    const user = await createUser(h.fixtures, 'tenant');
    const s = await login(h, user.email);
    for (let i = 0; i < 3; i += 1) expect(await loginStatus(user.email, 'not the password')).toBe(401);
    for (let i = 0; i < 2; i += 1) {
      await expectProblem(await patchMe(s, { currentPassword: 'not the password', newPassword: NEW_PASSWORD }), 401, 'INVALID_CREDENTIALS');
    }
    expect(await lockState(user.id)).toEqual({ failed_login_count: 5, locked: true });
    const audits = (await h.fixtures.query(`SELECT action, actor_id FROM audit_log WHERE target_id=$1 AND action LIKE '%FAILURE' ORDER BY id`, [user.id])).rows;
    expect(audits.map(r => r.action)).toEqual(['LOGIN_FAILURE', 'LOGIN_FAILURE', 'LOGIN_FAILURE', 'CURRENT_PASSWORD_FAILURE', 'CURRENT_PASSWORD_FAILURE']);
    expect(audits.slice(3).every(r => r.actor_id === user.id)).toBe(true);
    // The correct current password is refused while locked, and nothing changes.
    const locked = await patchMe(s, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    await expectProblem(locked, 429, 'ACCOUNT_LOCKED');
    expect(Number(locked.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(await loginStatus(user.email, PASSWORD)).toBe(429);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE target_id=$1 AND action='PASSWORD_CHANGE'`, [user.id])).toBe(0);
    expect((await get(h, '/v1/auth/me', { Cookie: s.cookie })).status).toBe(200);
    // After the lock expires the change succeeds.
    await h.fixtures.query(`UPDATE app_user SET locked_until = now() - interval '1 second' WHERE id=$1`, [user.id]);
    expect((await patchMe(s, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD })).status).toBe(200);
  });
});

describe('NFR-SEC-005 ADR0020 D10 buckets', () => {
  it('TC-NFR-SEC-005-APP-11 token reset allows 20 per 15 minutes per client IP and self change 20 per 15 minutes per user; 429 writes nothing; the window resets', async () => {
    expect(RATE_LIMITS.passwordResetIp).toEqual({ max: 20, windowMs: 15 * 60_000 });
    expect(RATE_LIMITS.selfChange).toEqual({ max: 20, windowMs: 15 * 60_000 });
    let now = Date.now();
    const local = harness({ limiter: new RateLimiter(() => now) });
    try {
      const admin = await login(local, (await createUser(local.fixtures, 'admin')).email);
      const target = await createUser(local.fixtures, 'landlord');
      const resetToken = async () => {
        const r = await send(local, 'POST', `/v1/auth/users/${target.id}/password-reset`, admin);
        return ((await r.json()) as { resetToken: string }).resetToken;
      };
      const token = await resetToken();
      local.ip = nextIp();
      for (let i = 0; i < 20; i += 1) await expectProblem(await consume('not-a-real-token', NEW_PASSWORD, local), 401, 'INVALID_CREDENTIALS');
      const limited = await consume(token, NEW_PASSWORD, local);
      await expectProblem(limited, 429, 'RATE_LIMITED');
      expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
      expect(await count(local.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PASSWORD_RESET_COMPLETE' AND target_id=$1`, [target.id])).toBe(0);
      // Another client IP has its own bucket; the same IP recovers after 15 minutes.
      const other = local.ip;
      local.ip = nextIp();
      await expectProblem(await consume('not-a-real-token', NEW_PASSWORD, local), 401, 'INVALID_CREDENTIALS');
      local.ip = other;
      now += 15 * 60_000;
      expect((await consume(token, NEW_PASSWORD, local)).status).toBe(200);

      // Self change: 20 per user, keyed by the user across sessions and IPs.
      const user = await createUser(local.fixtures, 'tenant');
      const s1 = await login(local, user.email);
      local.ip = nextIp();
      const s2 = await login(local, user.email);
      for (let i = 0; i < 10; i += 1) await expectProblem(await patchMe(s1, { currentPassword: PASSWORD }, local), 400, 'INVALID_INPUT');
      for (let i = 0; i < 10; i += 1) await expectProblem(await patchMe(s2, { currentPassword: PASSWORD }, local), 400, 'INVALID_INPUT');
      await expectProblem(await patchMe(s1, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }, local), 429, 'RATE_LIMITED');
      expect(await count(local.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PASSWORD_CHANGE' AND target_id=$1`, [user.id])).toBe(0);
      expect(await count(local.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [user.id])).toBe(2);
      // Another user is unaffected.
      const peer = await createUser(local.fixtures, 'tenant');
      const ps = await login(local, peer.email);
      await expectProblem(await patchMe(ps, { currentPassword: PASSWORD }, local), 400, 'INVALID_INPUT');
      now += 15 * 60_000;
      expect((await patchMe(s1, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }, local)).status).toBe(200);
    } finally {
      await local.close();
    }
  });
});

// Password change, admin reset and token reset on real PostgreSQL 16 (FR-008;
// BR-AUTH-07/09/10; NFR-SEC-001/002; contract 1.1.0 rulings of 2026-10-17):
// a policy breach is 400 INVALID_INPUT with a reason, and an admin reset
// revokes the target's sessions when the reset is issued.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { sha256Hex } from '../core/crypto.ts';
import { POLICY_REASONS } from '../core/password-policy.ts';
import {
  ORIGIN, PASSWORD, authed, cookieValue, count, createUser, expectProblem, get, harness, login, nextIp, post, type Harness, type Session, type TestUser,
} from './helpers.ts';

let h: Harness;
beforeAll(() => { h = harness(); });
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

const NEW_PASSWORD = 'a fresh synthetic passphrase';

function send(method: string, path: string, s: Session | null, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(s ? authed(s) : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}
const patchMe = (s: Session, body: unknown) => send('PATCH', '/v1/auth/me', s, body);
const issueReset = (s: Session, id: string) => send('POST', `/v1/auth/users/${id}/password-reset`, s);
const consume = (token: string, newPassword: string) => post(h, '/v1/auth/password-reset', { token, newPassword });
const liveSessions = (id: string) => count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL', [id]);
const loginStatus = async (email: string, password: string) => {
  h.ip = nextIp();
  return (await post(h, '/v1/auth/login', { email, password })).status;
};

describe('FR-008 password and email change (PATCH /v1/auth/me)', () => {
  it('TC-FR-008-APP-29 a password change verifies the current password, applies the policy, logs out everywhere and issues a fresh session', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    const first = await login(h, user.email);
    h.ip = nextIp();
    const second = await login(h, user.email);
    await expectProblem(await patchMe(first, { currentPassword: 'not the password', newPassword: NEW_PASSWORD }), 401, 'INVALID_CREDENTIALS');
    for (const [candidate, reason] of [['unbelievable', POLICY_REASONS.common], [user.email.toUpperCase(), POLICY_REASONS.email]] as const) {
      const p = await expectProblem(await patchMe(first, { currentPassword: PASSWORD, newPassword: candidate }), 400, 'INVALID_INPUT');
      expect(p.details).toEqual([{ path: 'newPassword', message: reason }]);
    }
    // The policy compares against the resulting email when both change.
    const newEmail = `renamed.${user.id.slice(0, 8)}@example.test`;
    const p = await expectProblem(await patchMe(first, { currentPassword: PASSWORD, email: newEmail, newPassword: newEmail }), 400, 'INVALID_INPUT');
    expect(p.details).toEqual([{ path: 'newPassword', message: POLICY_REASONS.email }]);
    await expectProblem(await send('PATCH', '/v1/auth/me', null, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }, { Cookie: first.cookie }), 403, 'CSRF_TOKEN');
    expect(await liveSessions(user.id)).toBe(2);

    const res = await patchMe(first, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: user.id, resource: 'user', code: 'UPDATED' });
    const token = cookieValue(res.headers.get('Set-Cookie'));
    expect(token).not.toBe(first.token);
    const closed = (await h.fixtures.query(`SELECT revoke_reason FROM sessions WHERE user_id=$1 AND revoked_at IS NOT NULL ORDER BY created_at`, [user.id])).rows;
    expect(closed.map(r => r.revoke_reason)).toEqual(['password_changed', 'password_changed']);
    expect(await liveSessions(user.id)).toBe(1);
    for (const old of [first, second]) await expectProblem(await get(h, '/v1/auth/me', { Cookie: old.cookie }), 401, 'SESSION_INVALID');
    const me = await get(h, '/v1/auth/me', { Cookie: `rt_session_dev=${token}` });
    expect(me.status).toBe(200);
    expect(typeof (await me.json()).csrfToken).toBe('string');
    expect(await loginStatus(user.email, PASSWORD)).toBe(401);
    expect(await loginStatus(user.email, NEW_PASSWORD)).toBe(200);
    const audit = (await h.fixtures.query(`SELECT meta, before_row, after_row FROM audit_log WHERE action='PASSWORD_CHANGE' AND target_id=$1`, [user.id])).rows;
    expect(audit).toHaveLength(1);
    expect(audit[0].meta).toEqual({ changed: ['password'], revokedSessions: 2 });
    expect(JSON.stringify(audit[0])).not.toContain(NEW_PASSWORD);
  });

  it('TC-FR-008-APP-30 an email change keeps the session; a taken email is 409 DUPLICATE_RESOURCE naming email; a no-op patch is 400', async () => {
    const user = await createUser(h.fixtures, 'tenant');
    const other: TestUser = await createUser(h.fixtures, 'landlord');
    const s = await login(h, user.email);
    const dup = await expectProblem(await patchMe(s, { currentPassword: PASSWORD, email: other.email.toUpperCase() }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'email', message: 'Already exists' }]);
    await expectProblem(await patchMe(s, { currentPassword: PASSWORD, email: user.email.toUpperCase() }), 400, 'INVALID_INPUT');
    await expectProblem(await patchMe(s, { currentPassword: PASSWORD }), 400, 'INVALID_INPUT');
    const email = `moved.${user.id.slice(0, 8)}@example.test`;
    const res = await patchMe(s, { currentPassword: PASSWORD, email });
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect((await get(h, '/v1/auth/me', { Cookie: s.cookie })).status).toBe(200);
    expect(await loginStatus(email, PASSWORD)).toBe(200);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='EMAIL_CHANGE' AND target_id=$1`, [user.id])).toBe(1);
  });
});

describe('FR-008 admin password reset (BR-AUTH-10)', () => {
  it('TC-FR-008-APP-31 issuing a reset returns a one-time 256-bit token, stores only its hash and revokes the target sessions at issue time', async () => {
    const admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
    const target = await createUser(h.fixtures, 'landlord');
    const live = await login(h, target.email);
    const res = await issueReset(admin, target.id);
    expect(res.status).toBe(200);
    const body = await res.json() as { userId: string; resetToken: string; expiresAt: string };
    expect(schemas.PasswordResetResult.safeParse(body).success).toBe(true);
    expect(body.userId).toBe(target.id);
    expect(Buffer.from(body.resetToken, 'base64url')).toHaveLength(32);
    const minutes = (Date.parse(body.expiresAt) - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);
    // Revoked when issued, before any consumption.
    await expectProblem(await get(h, '/v1/auth/me', { Cookie: live.cookie }), 401, 'SESSION_INVALID');
    expect((await h.fixtures.query('SELECT revoke_reason FROM sessions WHERE user_id=$1', [target.id])).rows.map(r => r.revoke_reason)).toEqual(['password_reset']);
    const row = (await h.fixtures.query('SELECT reset_token_hash FROM app_user WHERE id=$1', [target.id])).rows[0];
    expect(row.reset_token_hash).toBe(sha256Hex(body.resetToken));
    const audits = (await h.fixtures.query(`SELECT meta FROM audit_log WHERE action='PASSWORD_RESET_ISSUE' AND target_id=$1`, [target.id])).rows;
    expect(audits).toEqual([{ meta: { revokedSessions: 1, ttlMinutes: 15 } }]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE position($1 in meta::text) > 0 OR position($1 in coalesce(after_row::text,'')) > 0`, [body.resetToken])).toBe(0);

    // A new issue replaces the earlier token.
    const again = await (await issueReset(admin, target.id)).json() as { resetToken: string };
    await expectProblem(await consume(body.resetToken, NEW_PASSWORD), 401, 'INVALID_CREDENTIALS');
    expect((await consume(again.resetToken, NEW_PASSWORD)).status).toBe(200);

    await expectProblem(await issueReset(admin, '00000000-0000-4000-8000-000000000000'), 404, 'NOT_FOUND');
    const landlord = await login(h, (await createUser(h.fixtures, 'landlord')).email);
    await expectProblem(await issueReset(landlord, target.id), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-008-APP-32 the token resets once within 15 minutes under the policy; reuse, expiry and a concurrent second use are 401', async () => {
    const admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
    const target = await createUser(h.fixtures, 'tenant');
    const token = ((await (await issueReset(admin, target.id)).json()) as { resetToken: string }).resetToken;
    const weak = await expectProblem(await consume(token, 'unbelievable'), 400, 'INVALID_INPUT');
    expect(weak.details).toEqual([{ path: 'newPassword', message: POLICY_REASONS.common }]);
    await expectProblem(await Promise.resolve(h.app.request('/v1/auth/password-reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, newPassword: NEW_PASSWORD }) })), 403, 'CSRF_ORIGIN');
    const results = await Promise.all([0, 1].map(() => consume(token, NEW_PASSWORD)));
    expect(results.map(r => r.status).sort()).toEqual([200, 401]);
    expect(await loginStatus(target.email, NEW_PASSWORD)).toBe(200);
    expect((await h.fixtures.query('SELECT reset_token_hash, reset_expires_at FROM app_user WHERE id=$1', [target.id])).rows[0])
      .toEqual({ reset_token_hash: null, reset_expires_at: null });
    await expectProblem(await consume(token, 'another synthetic passphrase'), 401, 'INVALID_CREDENTIALS');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='PASSWORD_RESET_COMPLETE' AND target_id=$1`, [target.id])).toBe(1);

    const expired = ((await (await issueReset(admin, target.id)).json()) as { resetToken: string }).resetToken;
    await h.fixtures.query(`UPDATE app_user SET reset_expires_at = now() - interval '1 second' WHERE id=$1`, [target.id]);
    await expectProblem(await consume(expired, 'yet another synthetic phrase'), 401, 'INVALID_CREDENTIALS');
    await expectProblem(await consume('not-a-real-token', NEW_PASSWORD), 401, 'INVALID_CREDENTIALS');
  });
});

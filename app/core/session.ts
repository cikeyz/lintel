// Database sessions (BR-AUTH-11/12/13, NFR-SEC-002, ADR0004). Only SHA-256 of
// the raw token and of its CSRF counterpart is stored. Any failure collapses to
// one outcome (null), which the HTTP layer maps to 401 SESSION_INVALID.
import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { sessions } from '../../db/schema.ts';
import type { Executor } from './db.ts';
import { csrfTokenFor, newSessionToken, sha256 } from './crypto.ts';
import type { PropertyScope, Role } from './scope.ts';

export const SESSION_POLICY = Object.freeze({
  idleMinutes: 30,
  absoluteHours: 8,
  maxLive: 5,
  rotationGraceSeconds: 60,
  renewalMinutes: 60,
});

/** Stored revoke_reason values written by this module. */
export const REVOKE = {
  logout: 'logout', rotated: 'rotated', evicted: 'evicted', expired: 'expired', accessChanged: 'access_changed',
  passwordChanged: 'password_changed', passwordReset: 'password_reset',
} as const;

/** Admin password reset token lifetime (BR-AUTH-10). */
export const RESET_TOKEN_TTL_MINUTES = 15;

/** Revoke every live session of a user; returns how many rows closed. */
export async function revokeUserSessions(executor: Executor, userId: string, reason: string): Promise<number> {
  const rows = await executor.execute(sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = ${reason}
    WHERE user_id = ${userId} AND revoked_at IS NULL RETURNING id`);
  return rows.rows.length;
}

export function cookieName(production: boolean): string {
  return production ? '__Host-rt_session' : 'rt_session_dev';
}

export function sessionCookie(production: boolean, token: string, maxAgeSeconds: number = SESSION_POLICY.absoluteHours * 3600): string {
  const parts = [`${cookieName(production)}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.max(0, maxAgeSeconds)}`];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

export function clearedSessionCookie(production: boolean): string {
  const parts = [`${cookieName(production)}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

export interface IssuedSession {
  id: string;
  token: string;
  csrfToken: string;
  evicted: string[];
}

export async function issueSession(executor: Executor, secret: Buffer, input: {
  userId: string; role: Role; scope: PropertyScope; userAgent: string | null; ipHash: string | null; rotatedFrom: string | null;
}): Promise<IssuedSession> {
  const token = newSessionToken();
  const csrfToken = csrfTokenFor(token, secret);
  const id = randomUUID();
  // Opportunistic cleanup of this user's lapsed rows before counting live sessions.
  await executor.execute(sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = ${REVOKE.expired}
    WHERE user_id = ${input.userId} AND revoked_at IS NULL AND (expires_at <= now() OR idle_expires_at <= now())`);
  await executor.insert(sessions).values({
    id,
    token_hash: sha256(token),
    csrf_token_hash: sha256(csrfToken),
    user_id: input.userId,
    role: input.role,
    scope: input.scope,
    last_seen_at: sql`now()`,
    idle_expires_at: sql`now() + make_interval(mins => ${SESSION_POLICY.idleMinutes})`,
    expires_at: sql`now() + make_interval(hours => ${SESSION_POLICY.absoluteHours})`,
    rotated_from: input.rotatedFrom,
    user_agent: input.userAgent,
    ip_hash: input.ipHash,
  });
  // Maximum live sessions: the newest maxLive survive, older ones are evicted.
  const evicted = await executor.execute<{ id: string }>(sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = ${REVOKE.evicted}
    WHERE id IN (
      SELECT id FROM sessions WHERE user_id = ${input.userId} AND revoked_at IS NULL AND id <> ${id}
      ORDER BY created_at DESC, id DESC OFFSET ${SESSION_POLICY.maxLive - 1})
    RETURNING id`);
  return { id, token, csrfToken, evicted: evicted.rows.map(r => r.id) };
}

export interface SessionUser {
  sessionId: string;
  csrfTokenHash: Buffer;
  userId: string;
  email: string;
  role: Role;
  tenantId: bigint | null;
  status: string;
  createdAt: string;
  live: boolean;
  /** The live row is at least SESSION_POLICY.renewalMinutes old (BR-AUTH-12 renewal rotation). */
  renewalDue: boolean;
}

/**
 * Resolve a raw token to its current user. Rejects unknown, revoked, idle- or
 * absolute-expired rows, disabled users and role changes since login. A row
 * rotated within the 60-second grace still authenticates but is not extended.
 */
export async function authenticateToken(executor: Executor, token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length > 256) return null;
  const rows = await executor.execute<{
    session_id: string; csrf_token_hash: Buffer; user_id: string; email: string; role: Role; tenant_id: string | null;
    status: string; created_at: string; live: boolean; renewal_due: boolean;
  }>(sql`
    SELECT s.id AS session_id, s.csrf_token_hash, u.id AS user_id, u.email::text AS email, u.role, u.tenant_id::text AS tenant_id,
           u.status, to_char(u.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at,
           (s.revoked_at IS NULL) AS live,
           (s.created_at <= now() - make_interval(mins => ${SESSION_POLICY.renewalMinutes})) AS renewal_due
    FROM sessions s JOIN app_user u ON u.id = s.user_id
    WHERE s.token_hash = ${sha256(token)}
      AND s.expires_at > now() AND s.idle_expires_at > now()
      AND (s.revoked_at IS NULL OR (s.revoke_reason = ${REVOKE.rotated}
           AND s.revoked_at > now() - make_interval(secs => ${SESSION_POLICY.rotationGraceSeconds})))
      AND u.status = 'active' AND u.role = s.role`);
  const r = rows.rows[0];
  if (!r) return null;
  if (r.live) {
    await executor.execute(sql`
      UPDATE sessions SET last_seen_at = now(),
        idle_expires_at = least(now() + make_interval(mins => ${SESSION_POLICY.idleMinutes}), expires_at)
      WHERE id = ${r.session_id} AND revoked_at IS NULL`);
  }
  return {
    sessionId: r.session_id, csrfTokenHash: r.csrf_token_hash, userId: r.user_id, email: r.email, role: r.role,
    tenantId: r.tenant_id === null ? null : BigInt(r.tenant_id), status: r.status, createdAt: r.created_at, live: r.live,
    renewalDue: r.live && r.renewal_due,
  };
}

export async function revokeSession(executor: Executor, sessionId: string, reason: string): Promise<boolean> {
  const rows = await executor.execute(sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = ${reason}
    WHERE id = ${sessionId} AND revoked_at IS NULL RETURNING id`);
  return rows.rows.length > 0;
}

export interface RotatedSession {
  id: string;
  token: string;
  csrfToken: string;
  /** Seconds left of the unchanged absolute lifetime, for the cookie Max-Age. */
  remainingSeconds: number;
}

/**
 * Renewal rotation (BR-AUTH-12; CK ruling 2026-10-17, contract 1.1.0): close
 * the live row as rotated and open a successor that keeps the original
 * absolute expiry, so rotation never extends the 8-hour lifetime. The closed
 * row stays valid for the 60-second grace without extension. Returns null when
 * a concurrent request already rotated (or revoked) the row; the conditional
 * UPDATE takes the row lock, so exactly one successor is created.
 */
export async function rotateSession(executor: Executor, secret: Buffer, input: {
  sessionId: string; scope: PropertyScope; userAgent: string | null; ipHash: string | null;
}): Promise<RotatedSession | null> {
  const closed = await executor.execute<{ user_id: string; role: Role; remaining: number }>(sql`
    UPDATE sessions SET revoked_at = now(), revoke_reason = ${REVOKE.rotated}
    WHERE id = ${input.sessionId} AND revoked_at IS NULL AND expires_at > now()
    RETURNING user_id, role, ceil(extract(epoch FROM expires_at - now()))::int AS remaining`);
  const old = closed.rows[0];
  if (!old) return null;
  const token = newSessionToken();
  const csrfToken = csrfTokenFor(token, secret);
  const id = randomUUID();
  await executor.execute(sql`
    INSERT INTO sessions (id, token_hash, csrf_token_hash, user_id, role, scope, last_seen_at, idle_expires_at, expires_at, rotated_from, user_agent, ip_hash)
    SELECT ${id}, ${sha256(token)}, ${sha256(csrfToken)}, s.user_id, s.role, ${JSON.stringify(input.scope)}::jsonb, now(),
           least(now() + make_interval(mins => ${SESSION_POLICY.idleMinutes}), s.expires_at), s.expires_at, s.id, ${input.userAgent}, ${input.ipHash}
    FROM sessions s WHERE s.id = ${input.sessionId}`);
  return { id, token, csrfToken, remainingSeconds: old.remaining };
}

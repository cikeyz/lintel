// Session login, logout and self read (FR-008; BR-AUTH-07/08/11/12/13/14;
// NFR-SEC-001/002/005). Auth events are single post-commit audit rows and use
// their own lifecycle, never the domain Idempotency-Key store (SR-27).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { writeAudit } from './audit.ts';
import { csrfTokenFor, ipFingerprint } from './crypto.ts';
import { mount, readBody, respond, sessionTokenFrom, type Deps, type Env } from './http.ts';
import { dummyHash, hashPassword, needsRehash, verifyPassword } from './password.ts';
import { problems } from './problem.ts';
import { LOCKOUT, RATE_LIMITS, lockoutDurationMs } from './rate-limit.ts';
import { currentScope, type Role } from './scope.ts';
import { REVOKE, authenticateToken, clearedSessionCookie, issueSession, revokeSession, sessionCookie } from './session.ts';

interface LoginBody { email: string; password: string }

type UserRow = {
  id: string; email: string; password_hash: string; role: Role; tenant_id: string | null; status: string;
  failed_login_count: number; locked_seconds: number | null; created_at: string; tenant_code: string | null;
};

function userDto(u: { id: string; email: string; role: Role; status: string; tenantCode: string | null; createdAt: string }) {
  return { id: u.id, email: u.email, role: u.role, status: u.status, tenantCode: u.tenantCode, createdAt: u.createdAt };
}

export function mountAuthRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  const { production, sessionSecret, ipHashSalt } = deps.config;

  mount(app, deps, 'POST', '/v1/auth/login', async c => {
    const ip = deps.clientIp(c);
    const ipHash = ipFingerprint(ip, ipHashSalt);
    const bucket = deps.limiter.hit('loginIp', ipHash ?? 'unknown', RATE_LIMITS.loginIp);
    if (!bucket.ok) throw problems.rateLimited(bucket.retryAfterSeconds);
    const body = await readBody<LoginBody>(c);

    const found = await db.execute<UserRow>(sql`
      SELECT u.id, u.email::text AS email, u.password_hash, u.role, u.tenant_id::text AS tenant_id, u.status, u.failed_login_count,
             CASE WHEN u.locked_until > now() THEN ceil(extract(epoch FROM u.locked_until - now()))::int END AS locked_seconds,
             to_char(u.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at, t.tenant_code
      FROM app_user u LEFT JOIN tenant t ON t.tenant_id = u.tenant_id
      WHERE u.email = ${body.email}`);
    const user = found.rows[0];
    if (user?.locked_seconds) throw problems.accountLocked(user.locked_seconds);

    const ok = await verifyPassword(user?.password_hash ?? await dummyHash(), body.password);
    if (!user || !ok || user.status !== 'active') {
      if (user) await recordFailure(user.id, ipHash);
      throw problems.invalidCredentials();
    }

    const carriedToken = sessionTokenFrom(c, production);
    const carried = carriedToken ? await authenticateToken(db, carriedToken) : null;
    const tenantId = user.tenant_id === null ? null : BigInt(user.tenant_id);
    const scope = await currentScope(db, { id: user.id, role: user.role, tenantId });
    const rehash = needsRehash(user.password_hash) ? await hashPassword(body.password) : null;

    const issued = await db.transaction(async tx => {
      if (carried?.live) await revokeSession(tx, carried.sessionId, REVOKE.rotated);
      await tx.execute(sql`
        UPDATE app_user SET failed_login_count = 0, locked_until = NULL, last_login_at = now(), updated_at = now()
          ${rehash ? sql`, password_hash = ${rehash}` : sql``}
        WHERE id = ${user.id}`);
      return issueSession(tx, sessionSecret, {
        userId: user.id, role: user.role, scope, userAgent: c.req.header('User-Agent')?.slice(0, 512) ?? null, ipHash,
        rotatedFrom: carried?.live && carried.userId === user.id ? carried.sessionId : null,
      });
    });
    // Post-commit single auth rows (BR-AUTH-16).
    await writeAudit(db, { actorType: 'user', actorId: user.id, actorRole: user.role, sessionId: issued.id, action: 'LOGIN',
      targetType: 'app_user', targetId: user.id, ipHash, meta: { rotated: Boolean(carried?.live), rehashed: rehash !== null } });
    for (const evicted of issued.evicted) {
      await writeAudit(db, { actorType: 'system', actorId: null, action: 'SESSION_EVICTED', targetType: 'sessions', targetId: evicted,
        meta: { reason: REVOKE.evicted, userId: user.id } });
    }

    return respond(c, {
      user: userDto({ id: user.id, email: user.email, role: user.role, status: user.status, tenantCode: user.tenant_code, createdAt: user.created_at }),
      propertyScope: scope,
      csrfToken: issued.csrfToken,
    }, 200, { 'Set-Cookie': sessionCookie(production, issued.token) });
  });

  mount(app, deps, 'POST', '/v1/auth/logout', async c => {
    const actor = c.get('actor');
    const user = c.get('sessionUser');
    if (user.live) await revokeSession(db, actor.sessionId, REVOKE.logout);
    await writeAudit(db, { actorType: 'user', actorId: actor.userId, actorRole: actor.role, sessionId: actor.sessionId, action: 'LOGOUT',
      targetType: 'sessions', targetId: actor.sessionId, ipHash: ipFingerprint(deps.clientIp(c), ipHashSalt) });
    return new Response(null, { status: 204, headers: { 'Set-Cookie': clearedSessionCookie(production) } });
  });

  mount(app, deps, 'GET', '/v1/auth/me', async c => {
    const actor = c.get('actor');
    const user = c.get('sessionUser');
    const scope = await currentScope(db, { id: actor.userId, role: actor.role, tenantId: actor.tenantId });
    const tenantCode = scope.kind === 'self' ? scope.tenantCode : null;
    return respond(c, {
      user: userDto({ id: user.userId, email: user.email, role: user.role, status: user.status, tenantCode, createdAt: user.createdAt }),
      propertyScope: scope,
      csrfToken: csrfTokenFor(c.get('sessionToken'), sessionSecret),
    });
  });

  async function recordFailure(userId: string, ipHash: string | null): Promise<void> {
    await db.transaction(async tx => {
      const counted = await tx.execute<{ failed_login_count: number }>(sql`
        UPDATE app_user SET failed_login_count = failed_login_count + 1, updated_at = now()
        WHERE id = ${userId} RETURNING failed_login_count`);
      await writeAudit(tx, { actorType: 'user', actorId: null, action: 'LOGIN_FAILURE', targetType: 'app_user', targetId: userId, ipHash });
      const recent = await tx.execute<{ n: number }>(sql`
        SELECT count(*)::int AS n FROM audit_log
        WHERE target_type = 'app_user' AND target_id = ${userId} AND action = 'LOGIN_FAILURE'
          AND created_at > now() - make_interval(secs => ${LOCKOUT.windowMs / 1000})`);
      if (recent.rows[0].n >= LOCKOUT.failures) {
        const ms = lockoutDurationMs(counted.rows[0].failed_login_count);
        await tx.execute(sql`UPDATE app_user SET locked_until = now() + make_interval(secs => ${ms / 1000}) WHERE id = ${userId}`);
      }
    });
  }
}

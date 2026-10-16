// FR-008 session cleanup worker on real PostgreSQL 16 (BR-AUTH-12, NFR-SEC-002).
import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { inject } from 'vitest';
import { SESSION_CLEANUP, sweepSessions } from '../core/session-cleanup.ts';
import { count, createUser, get, harness, login, nextIp, type Harness } from './helpers.ts';

let h: Harness;
beforeAll(async () => {
  h = harness();
  await sweepSessions(h.database); // close whatever earlier files left expired
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

/** Insert synthetic session rows directly; tokens are random and never used. */
async function insertSessions(userId: string, n: number, state: 'idle' | 'absolute' | 'live' | 'revoked'): Promise<void> {
  const idle = state === 'idle' ? `now() - interval '1 minute'` : `now() + interval '30 minutes'`;
  const abs = state === 'absolute' ? `now() - interval '1 second'` : `now() + interval '8 hours'`;
  const revoked = state === 'revoked' ? `now() - interval '1 hour'` : 'NULL';
  const reason = state === 'revoked' ? `'logout'` : 'NULL';
  for (let done = 0; done < n; done += 1000) {
    const batch = Math.min(1000, n - done);
    const ids = Array.from({ length: batch }, () => randomUUID());
    const tokens = ids.map(() => randomBytes(32));
    await h.fixtures.query(`
      INSERT INTO sessions(id, token_hash, csrf_token_hash, user_id, role, scope, idle_expires_at, expires_at, revoked_at, revoke_reason)
      SELECT x.id, x.t, x.t, $3, 'landlord', '{"kind":"properties","propertyCodes":[]}'::jsonb, ${idle}, ${abs}, ${revoked}, ${reason}
      FROM unnest($1::uuid[], $2::bytea[]) AS x(id, t)`, [ids, tokens, userId]);
  }
}
const cleanupAudits = () => h.fixtures.query(`SELECT (meta->>'closed')::int AS closed FROM audit_log WHERE action='SESSION_CLEANUP' ORDER BY id`);

describe('FR-008 session cleanup worker', () => {
  it('TC-FR-008-APP-22 a pass closes idle- and absolute-expired live rows as expired, touches nothing else, and audits its count', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    // Log in first: login runs its own opportunistic cleanup for this user.
    const live = await login(h, user.email);
    await insertSessions(user.id, 3, 'idle');
    await insertSessions(user.id, 2, 'absolute');
    await insertSessions(user.id, 4, 'revoked');
    const auditsBefore = (await cleanupAudits()).rows.length;
    expect(await sweepSessions(h.database)).toBe(5);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='expired'`, [user.id])).toBe(5);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='logout'`, [user.id])).toBe(4);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoked_at IS NULL`, [user.id])).toBe(1);
    expect((await get(h, '/v1/auth/me', { Cookie: live.cookie })).status).toBe(200);
    const audits = (await cleanupAudits()).rows.slice(auditsBefore);
    expect(audits).toEqual([{ closed: 5 }]);
    const row = (await h.fixtures.query(`SELECT actor_type, actor_id, target_type FROM audit_log WHERE action='SESSION_CLEANUP' ORDER BY id DESC LIMIT 1`)).rows[0];
    expect(row).toEqual({ actor_type: 'system', actor_id: null, target_type: 'sessions' });
    // Nothing left: no rows closed and no audit row.
    expect(await sweepSessions(h.database)).toBe(0);
    expect((await cleanupAudits()).rows.length).toBe(auditsBefore + 1);
    // Rows are closed, never deleted.
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM sessions WHERE user_id=$1', [user.id])).toBe(10);
  });

  it('TC-FR-008-APP-23 the backlog is processed in batches of 500 with one audit row each; two concurrent passes close each row once', async () => {
    expect(SESSION_CLEANUP).toEqual({ intervalMs: 300_000, batchSize: 500 });
    const user = await createUser(h.fixtures, 'landlord');
    await insertSessions(user.id, 1201, 'idle');
    const before = (await cleanupAudits()).rows.length;
    expect(await sweepSessions(h.database)).toBe(1201);
    expect((await cleanupAudits()).rows.slice(before).map(r => r.closed)).toEqual([500, 500, 201]);

    const other = await createUser(h.fixtures, 'landlord');
    await insertSessions(other.id, 1500, 'absolute');
    const mark = (await cleanupAudits()).rows.length;
    const [x, y] = await Promise.all([sweepSessions(h.database), sweepSessions(h.database)]);
    expect(x + y).toBe(1500);
    const closed = (await cleanupAudits()).rows.slice(mark).reduce((sum, r) => sum + r.closed, 0);
    expect(closed).toBe(1500);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='expired'`, [other.id])).toBe(1500);
  });

  it('TC-FR-008-APP-24 the worker once mode runs one pass, prints its count and exits 0; it refuses to start without DATABASE_URL', async () => {
    const user = await createUser(h.fixtures, 'landlord');
    await insertSessions(user.id, 7, 'idle');
    const run = promisify(execFile);
    const appDir = fileURLToPath(new URL('..', import.meta.url));
    const { stdout } = await run(process.execPath, ['--import', 'tsx', 'worker.ts', '--once'], {
      cwd: appDir, env: { ...process.env, DATABASE_URL: inject('cloneUrl') }, timeout: 30_000,
    });
    const line = JSON.parse(stdout.trim().split('\n').pop() as string);
    expect(line).toMatchObject({ task: 'session-cleanup', closed: 7 });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM sessions WHERE user_id=$1 AND revoke_reason='expired'`, [user.id])).toBe(7);
    // Without DATABASE_URL the worker refuses to start.
    const env = { ...process.env };
    delete env.DATABASE_URL;
    await expect(run(process.execPath, ['--import', 'tsx', 'worker.ts', '--once'], { cwd: appDir, env, timeout: 30_000 })).rejects.toMatchObject({ code: 1 });
  });
});

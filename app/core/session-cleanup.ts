// Session cleanup worker (BR-AUTH-12, NFR-SEC-002): every 5 minutes, in
// batches of 500, live session rows past their idle or absolute expiry are
// closed with revoke_reason expired, the same operation as the opportunistic
// cleanup at login (session.ts). Rows are closed, never deleted. A batch that
// closes at least one row writes one system audit row with its count in the
// same transaction; an empty batch writes nothing.
import { sql } from 'drizzle-orm';
import { writeAudit } from './audit.ts';
import type { Database } from './db.ts';
import { REVOKE } from './session.ts';

export const SESSION_CLEANUP = Object.freeze({ intervalMs: 5 * 60_000, batchSize: 500 });

/** One cleanup pass: batches until a batch closes fewer rows than the batch size. Returns rows closed. */
export async function sweepSessions(database: Database, batchSize: number = SESSION_CLEANUP.batchSize): Promise<number> {
  let total = 0;
  for (;;) {
    const closed = await database.db.transaction(async tx => {
      // SKIP LOCKED lets two workers share the backlog without closing a row twice.
      const rows = await tx.execute<{ id: string }>(sql`
        WITH due AS (
          SELECT id FROM sessions
          WHERE revoked_at IS NULL AND (expires_at <= now() OR idle_expires_at <= now())
          ORDER BY expires_at, id
          LIMIT ${batchSize}
          FOR UPDATE SKIP LOCKED)
        UPDATE sessions s SET revoked_at = now(), revoke_reason = ${REVOKE.expired}
        FROM due WHERE s.id = due.id
        RETURNING s.id`);
      const n = rows.rows.length;
      if (n > 0) {
        await writeAudit(tx, { actorType: 'system', actorId: null, action: 'SESSION_CLEANUP', targetType: 'sessions',
          meta: { closed: n, reason: REVOKE.expired } });
      }
      return n;
    });
    total += closed;
    if (closed < batchSize) return total;
  }
}

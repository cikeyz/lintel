// FR-025 internal billing due and overdue reminder worker
// (BR-BILL-16, BR-PAY-07, BR-INT-18, SR-13, ADR0027 D10, ADR0032 D6, ADR0035).
//
// Operates strictly on the authoritative outbox schema (topic = 'reminder',
// status IN ('pending', 'sent', 'failed', 'dead'), attempts, next_attempt_at,
// sent_at) and never sends external email, SMS, or push notifications.
//
// Reviewable implementation choice: BR-INT-18, BR-BILL-16, and SR-13 require
// retry with backoff and dead-lettering with an alert, while live docs do not
// fix numeric retry thresholds. REMINDER_RETRY_POLICY defaults are exposed as
// configurable constants pending Backend Lead confirmation.
import { sql } from 'drizzle-orm';
import { writeAudit } from '../core/audit.ts';
import type { Database, Tx } from '../core/db.ts';

export interface ReminderRetryPolicy {
  maxAttempts: number;
  baseDelayMs: number;
  backoffMultiplier: number;
  maxDelayMs: number;
}

export const REMINDER_RETRY_POLICY: Readonly<ReminderRetryPolicy> = Object.freeze({
  maxAttempts: 5,
  baseDelayMs: 5_000,
  backoffMultiplier: 2,
  maxDelayMs: 300_000,
});

export const REMINDER_WORKER = Object.freeze({
  batchSize: 100,
});

export interface ReminderCandidate {
  outboxId: string;
  eventKey: string;
  billNumber: string;
  cycleId: string;
  tenancyId: string;
  dueDate: string;
  balanceCentavos: bigint;
  billStatus: string;
}

export interface ReminderPassResult {
  processed: number;
  sent: number;
  skipped: number;
  failed: number;
  dead: number;
}

export interface ReminderDeadLetterAlert {
  outboxId: string;
  eventKey: string;
  attempts: number;
  errorName: string;
}

export interface ReminderWorkerOptions {
  batchSize?: number;
  policy?: Partial<ReminderRetryPolicy>;
  /** Internal delivery hook (defaults to recording a REMINDER_DISPATCHED audit row). */
  deliver?: (tx: Tx, reminder: ReminderCandidate) => Promise<void>;
  /** Sanitized alert hook for dead-letter transitions (defaults to console.error). */
  onDeadLetter?: (alert: ReminderDeadLetterAlert) => void;
}

type OutboxRow = {
  outbox_id: string;
  event_key: string;
  bill_number: string | null;
  attempts: number;
};

type BillCheckRow = {
  cycle_id: string;
  tenancy_id: string;
  due_date: string;
  balance_centavos: string;
  bill_status: string;
  cycle_status: string;
};

/** Exponential backoff in milliseconds, bounded by maxDelayMs. */
export function computeBackoffDelayMs(attempt: number, policy: ReminderRetryPolicy): number {
  const exponent = Math.max(0, attempt - 1);
  const raw = Math.round(policy.baseDelayMs * (policy.backoffMultiplier ** exponent));
  return Math.max(0, Math.min(policy.maxDelayMs, raw));
}

async function defaultDeliver(tx: Tx, reminder: ReminderCandidate): Promise<void> {
  await writeAudit(tx, {
    actorType: 'system',
    actorId: null,
    action: 'REMINDER_DISPATCHED',
    targetType: 'outbox',
    targetId: reminder.outboxId,
    meta: {
      eventKey: reminder.eventKey,
      billNumber: reminder.billNumber,
      billStatus: reminder.billStatus,
      balanceCentavos: Number(reminder.balanceCentavos),
    },
  });
}

function defaultOnDeadLetter(alert: ReminderDeadLetterAlert): void {
  console.error(JSON.stringify({
    alert: 'reminder-dead-letter',
    outboxId: alert.outboxId,
    eventKey: alert.eventKey,
    attempts: alert.attempts,
    errorName: alert.errorName,
    at: new Date().toISOString(),
  }));
}

/** Validate YYYY-MM-DD is a real Gregorian calendar date (rejects e.g. 2025-02-30). */
function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Validate reminder event_key structure when using the REMINDER:<cycle>:<tenancy>:<YYYY-MM-DD> format. */
function validateEventKey(eventKey: string): void {
  if (!eventKey.startsWith('REMINDER:')) return;
  const parts = eventKey.split(':');
  if (parts.length !== 4 || !parts[1] || !parts[2] || !isValidIsoDate(parts[3])) {
    throw new Error('Malformed reminder event_key');
  }
}

/**
 * Process due internal billing reminder outbox rows in batches using
 * FOR UPDATE SKIP LOCKED. Concurrent workers never process the same row twice.
 */
export async function processReminders(
  database: Database,
  options: ReminderWorkerOptions = {},
): Promise<ReminderPassResult> {
  const batchSize = options.batchSize ?? REMINDER_WORKER.batchSize;
  const policy: ReminderRetryPolicy = { ...REMINDER_RETRY_POLICY, ...options.policy };
  const deliver = options.deliver ?? defaultDeliver;
  const onDeadLetter = options.onDeadLetter ?? defaultOnDeadLetter;

  const totals: ReminderPassResult = { processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 };
  const seenIds: string[] = [];

  for (;;) {
    const batch = await database.db.transaction(async tx => {
      // Compare ISO-8601 target_date lexicographically as text so an invalid calendar
      // date (e.g. 2025-02-30) never aborts the batch SELECT before per-row savepoints.
      const seenFilter = seenIds.length > 0
        ? sql`AND NOT (o.outbox_id = ANY(string_to_array(${seenIds.join(',')}, ',')::bigint[]))`
        : sql``;
      const rows = (await tx.execute<OutboxRow>(sql`
        SELECT o.outbox_id::text AS outbox_id,
               o.event_key,
               o.payload->>'bill_number' AS bill_number,
               o.attempts
        FROM outbox o
        WHERE o.topic = 'reminder'
          AND o.status IN ('pending', 'failed')
          AND o.next_attempt_at <= now()
          AND (
            o.event_key !~ '^REMINDER:[^:]+:[^:]+:\\d{4}-\\d{2}-\\d{2}$'
            OR split_part(o.event_key, ':', 4) <= to_char((now() AT TIME ZONE 'Asia/Manila')::date, 'YYYY-MM-DD')
          )
          ${seenFilter}
        ORDER BY o.next_attempt_at, o.outbox_id
        LIMIT ${batchSize}
        FOR UPDATE OF o SKIP LOCKED`)).rows;

      const counts: ReminderPassResult = { processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 };
      const alerts: ReminderDeadLetterAlert[] = [];

      for (const row of rows) {
        counts.processed += 1;
        seenIds.push(row.outbox_id);
        await tx.execute(sql.raw('SAVEPOINT sp_reminder'));
        try {
          validateEventKey(row.event_key);
          if (typeof row.bill_number !== 'string' || row.bill_number.trim() === '') {
            throw new Error('Reminder payload missing bill_number');
          }
          const check = (await tx.execute<BillCheckRow>(sql`
            SELECT v.cycle_id::text AS cycle_id,
                   v.tenancy_id::text AS tenancy_id,
                   v.due_date::text AS due_date,
                   ROUND(v.balance * 100)::bigint::text AS balance_centavos,
                   v.status AS bill_status,
                   c.status AS cycle_status
            FROM v_bill_paid v
            JOIN billing_cycle c ON c.cycle_id = v.cycle_id
            WHERE v.bill_number = ${row.bill_number}`)).rows[0];

          if (!check) {
            throw new Error('Reminder bill not found');
          }

          const balanceCentavos = BigInt(check.balance_centavos);
          const ineligible = check.cycle_status === 'reversed' || balanceCentavos <= 0n || check.bill_status === 'paid';

          if (ineligible) {
            await tx.execute(sql`
              UPDATE outbox SET status = 'sent', sent_at = now() WHERE outbox_id = ${row.outbox_id}`);
            counts.skipped += 1;
          } else {
            await deliver(tx, {
              outboxId: row.outbox_id,
              eventKey: row.event_key,
              billNumber: row.bill_number,
              cycleId: check.cycle_id,
              tenancyId: check.tenancy_id,
              dueDate: check.due_date,
              balanceCentavos,
              billStatus: check.bill_status,
            });
            await tx.execute(sql`
              UPDATE outbox SET status = 'sent', sent_at = now() WHERE outbox_id = ${row.outbox_id}`);
            counts.sent += 1;
          }
        } catch (error) {
          await tx.execute(sql.raw('ROLLBACK TO SAVEPOINT sp_reminder'));
          const nextAttempts = row.attempts + 1;
          const errorName = error instanceof Error ? error.name : 'UnknownError';

          if (nextAttempts >= policy.maxAttempts) {
            await tx.execute(sql`
              UPDATE outbox SET status = 'dead', attempts = ${nextAttempts} WHERE outbox_id = ${row.outbox_id}`);
            await writeAudit(tx, {
              actorType: 'system',
              actorId: null,
              action: 'REMINDER_DEAD_LETTER',
              targetType: 'outbox',
              targetId: row.outbox_id,
              meta: { outboxId: row.outbox_id, eventKey: row.event_key, attempts: nextAttempts, errorName },
            });
            alerts.push({ outboxId: row.outbox_id, eventKey: row.event_key, attempts: nextAttempts, errorName });
            counts.dead += 1;
          } else {
            const delayMs = computeBackoffDelayMs(nextAttempts, policy);
            await tx.execute(sql`
              UPDATE outbox
              SET status = 'failed',
                  attempts = ${nextAttempts},
                  next_attempt_at = now() + (${delayMs}::double precision * interval '1 millisecond')
              WHERE outbox_id = ${row.outbox_id}`);
            counts.failed += 1;
          }
        }
        await tx.execute(sql.raw('RELEASE SAVEPOINT sp_reminder'));
      }

      return { batchCount: rows.length, counts, alerts };
    });

    // Emit operational dead-letter alerts only after COMMIT succeeds.
    for (const alert of batch.alerts) {
      onDeadLetter(alert);
    }

    totals.processed += batch.counts.processed;
    totals.sent += batch.counts.sent;
    totals.skipped += batch.counts.skipped;
    totals.failed += batch.counts.failed;
    totals.dead += batch.counts.dead;

    if (batch.batchCount < batchSize) return totals;
  }
}

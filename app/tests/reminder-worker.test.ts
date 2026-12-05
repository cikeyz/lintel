// FR-025 billing due and overdue reminder worker on real PostgreSQL 16
// (BR-BILL-16, BR-PAY-07, BR-INT-18, SR-13, ADR0027 D10, ADR0032 D6, ADR0035).
import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { inject } from 'vitest';
import { sql } from 'drizzle-orm';
import { createDatabase } from '../core/db.ts';
import { sweepSessions } from '../core/session-cleanup.ts';
import {
  computeBackoffDelayMs,
  parseCanonicalEventKey,
  processReminders,
  REMINDER_RETRY_POLICY,
  type ReminderCandidate,
} from '../rent/reminder-worker.ts';
import { count, createUser, ensureProperty, harness, nextIp, type Harness } from './helpers.ts';

let h: Harness;
const q = (text: string, params: unknown[] = []) => h.fixtures.query(text, params);

async function setupFixtureData(): Promise<void> {
  await ensureProperty(h.fixtures, 'PROP-REM');
  await q(`INSERT INTO rental_unit(property_id, unit_code) SELECT property_id, 'U-REM-1' FROM property WHERE property_code='PROP-REM'`);
  await q(`INSERT INTO room(unit_id, room_code, room_label, room_kind, capacity)
    SELECT unit_id, 'U-REM-1-R1', 'U-REM-1-R1', 'bedroom', 4 FROM rental_unit WHERE unit_code='U-REM-1'`);
  for (let i = 1; i <= 4; i += 1) {
    await q(`INSERT INTO bed_space(room_id, space_code, space_label)
      SELECT room_id, 'U-REM-1-R1-B' || $1, 'B' || $1 FROM room WHERE room_code='U-REM-1-R1'`, [i]);
    await q(`INSERT INTO rental_rate(rate_code, property_id, bed_space_id, monthly_rent)
      SELECT 'RATE-REM-' || $1, u.property_id, b.bed_space_id, 5000.00
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id)
      WHERE b.space_code = 'U-REM-1-R1-B' || $1`, [i]);
    await q(`INSERT INTO tenant(registration_property_id, tenant_code, full_name)
      SELECT property_id, 'T-REM-' || $1, 'Reminder Test Tenant ' || $1 FROM property WHERE property_code='PROP-REM'`, [i]);
    await q(`INSERT INTO tenancy(tenancy_code, tenant_id, rate_id, bed_space_id, stay, status)
      SELECT 'TEN-REM-' || $1, n.tenant_id, r.rate_id, b.bed_space_id, daterange('2025-01-01'::date, NULL, '[)'), 'active'
      FROM tenant n, bed_space b JOIN rental_rate r ON r.bed_space_id=b.bed_space_id
      WHERE n.tenant_code = 'T-REM-' || $1 AND b.space_code = 'U-REM-1-R1-B' || $1`, [i]);
  }
}

interface BillFixtureOpts {
  cycleCode: string;
  periodStart: string;
  periodEnd: string;
  billingDate: string;
  dueDate: string;
  cycleStatus?: 'posted' | 'reversed';
  tenancyCode: string;
  billNumber: string;
  amount: string;
  paidAmount?: string;
  targetDate: string;
  outboxStatus?: 'pending' | 'sent' | 'failed' | 'dead';
  attempts?: number;
  nextAttemptOffsetSql?: string;
}

let adminUserId: string;

async function seedBillWithReminder(opts: BillFixtureOpts): Promise<{ outboxId: string; eventKey: string; billId: string }> {
  const existingCycle = await q(`SELECT cycle_id::text AS cycle_id, status FROM billing_cycle WHERE cycle_code = $1`, [opts.cycleCode]);
  if (existingCycle.rows.length === 0) {
    await q(`INSERT INTO billing_cycle(property_id, cycle_code, period_start, period_end, billing_date, due_date, status)
      SELECT property_id, $1, $2::date, $3::date, $4::date, $5::date, 'open'
      FROM property WHERE property_code='PROP-REM'`,
    [opts.cycleCode, opts.periodStart, opts.periodEnd, opts.billingDate, opts.dueDate]);
  }

  const billRow = await q(`INSERT INTO bill(bill_number, cycle_id, tenancy_id, kind, issue_date, due_date)
    SELECT $1, c.cycle_id, t.tenancy_id, 'regular', c.billing_date, c.due_date
    FROM billing_cycle c, tenancy t
    WHERE c.cycle_code = $2 AND t.tenancy_code = $3
    RETURNING bill_id::text AS bill_id`, [opts.billNumber, opts.cycleCode, opts.tenancyCode]);
  const billId = billRow.rows[0].bill_id as string;

  await q(`INSERT INTO bill_item(bill_id, item_key, kind, description, amount)
    VALUES ($1, 'rent', 'rent', 'Monthly rent', $2::numeric)`, [billId, opts.amount]);

  if (existingCycle.rows.length === 0) {
    await q(`UPDATE billing_cycle SET status = 'posted', posted_at = now() WHERE cycle_code = $1 AND status = 'open'`, [opts.cycleCode]);
  }

  if (opts.cycleStatus === 'reversed') {
    const client = await h.fixtures.connect();
    try {
      await client.query('BEGIN');
      const ts = new Date().toISOString();
      await client.query(`UPDATE billing_cycle
        SET status = 'reversed', reversal_reason = 'Test reversal', reversed_by = $2, reversed_at = $3::timestamptz
        WHERE cycle_code = $1`, [opts.cycleCode, adminUserId, ts]);
      await client.query(`INSERT INTO bill_item(bill_id, item_key, kind, description, amount, created_at)
        VALUES ($1, 'adj:1', 'adjustment', 'Billing run reversed: Test reversal', -($2::numeric), $3::timestamptz)`,
      [billId, opts.amount, ts]);
      await client.query('COMMIT');
    } finally {
      client.release();
    }
  }

  if (opts.paidAmount && Number(opts.paidAmount) > 0) {
    await q(`INSERT INTO payment(bill_id, amount, payment_method, transaction_reference, paid_at)
      VALUES ($1, $2::numeric, 'cash', $3, now())`, [billId, opts.paidAmount, `TXN-REM-${randomUUID().slice(0, 12)}`]);
  }

  const outboxRow = await q(`INSERT INTO outbox(aggregate, topic, event_key, payload, status, attempts, next_attempt_at)
    SELECT 'bill', 'reminder', 'REMINDER:' || c.cycle_id || ':' || t.tenancy_id || ':' || $3,
           jsonb_build_object('bill_number', $4::text),
           $5, $6, ${opts.nextAttemptOffsetSql ?? 'now()'}
    FROM billing_cycle c, tenancy t
    WHERE c.cycle_code = $1 AND t.tenancy_code = $2
    RETURNING outbox_id::text AS outbox_id, event_key`,
  [opts.cycleCode, opts.tenancyCode, opts.targetDate, opts.billNumber, opts.outboxStatus ?? 'pending', opts.attempts ?? 0]);

  return { outboxId: outboxRow.rows[0].outbox_id as string, eventKey: outboxRow.rows[0].event_key as string, billId };
}

async function clearOutbox(): Promise<void> {
  // Mark any leftover rows from other fixtures so tests start with an isolated queue.
  await q(`UPDATE outbox SET status = 'sent', sent_at = COALESCE(sent_at, now()) WHERE status IN ('pending', 'failed')`);
}

let manilaToday: string;
let manilaTomorrow: string;

beforeAll(async () => {
  h = harness();
  adminUserId = (await createUser(h.fixtures, 'admin')).id;
  await setupFixtureData();
  const dates = await q(`SELECT (now() AT TIME ZONE 'Asia/Manila')::date::text AS today, ((now() AT TIME ZONE 'Asia/Manila')::date + 1)::text AS tomorrow`);
  manilaToday = dates.rows[0].today as string;
  manilaTomorrow = dates.rows[0].tomorrow as string;
});

afterAll(async () => { await h.close(); });
beforeEach(async () => {
  h.ip = nextIp();
  await clearOutbox();
});

describe('FR-025 billing reminder worker', () => {
  it('TC-FR-025-APP-02 processes eligible pending reminders and records sent status and sent_at', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-02', periodStart: '2025-02-01', periodEnd: '2025-03-01',
      billingDate: '2025-03-01', dueDate: '2025-03-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-02', amount: '5000.00',
      targetDate: '2025-03-06',
    });

    const delivered: ReminderCandidate[] = [];
    const res = await processReminders(h.database, {
      deliver: async (_tx, item) => { delivered.push(item); },
    });

    expect(res).toEqual({ processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect(delivered).toHaveLength(1);
    expect(delivered[0].billNumber).toBe('BILL-REM-02');
    expect(delivered[0].balanceCentavos).toBe(500000n);

    const row = (await q(`SELECT status, attempts, sent_at FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('sent');
    expect(row.attempts).toBe(0);
    expect(row.sent_at).not.toBeNull();
  });

  it('TC-FR-025-APP-03 leaves future-dated reminders unprocessed as pending', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-03', periodStart: '2026-12-01', periodEnd: '2027-01-01',
      billingDate: manilaToday, dueDate: manilaTomorrow,
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-03', amount: '5000.00',
      targetDate: manilaTomorrow,
    });

    const res = await processReminders(h.database);
    expect(res).toEqual({ processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 });

    const row = (await q(`SELECT status, sent_at FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('pending');
    expect(row.sent_at).toBeNull();
  });

  it('TC-FR-025-APP-04 enforces duplicate event_key protection via uq_outbox_event_key', async () => {
    const { eventKey } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-04', periodStart: '2025-04-01', periodEnd: '2025-05-01',
      billingDate: '2025-05-01', dueDate: '2025-05-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-04', amount: '5000.00',
      targetDate: '2025-05-06',
    });

    const dup = await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-04"}'::jsonb)
      ON CONFLICT (event_key) DO NOTHING RETURNING outbox_id`, [eventKey]);
    expect(dup.rows).toHaveLength(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM outbox WHERE event_key = $1`, [eventKey])).toBe(1);
  });

  it('TC-FR-025-APP-05 repeated worker passes remain idempotent and never reprocess sent rows', async () => {
    await seedBillWithReminder({
      cycleCode: 'CYC-REM-05', periodStart: '2025-05-01', periodEnd: '2025-06-01',
      billingDate: '2025-06-01', dueDate: '2025-06-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-05', amount: '5000.00',
      targetDate: '2025-06-06',
    });

    let calls = 0;
    const first = await processReminders(h.database, { deliver: async () => { calls += 1; } });
    const second = await processReminders(h.database, { deliver: async () => { calls += 1; } });

    expect(first).toEqual({ processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect(second).toEqual({ processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 });
    expect(calls).toBe(1);
  });

  it('TC-FR-025-APP-06 concurrent worker passes process each eligible reminder exactly once via SKIP LOCKED', async () => {
    const targets: string[] = [];
    for (let i = 1; i <= 4; i += 1) {
      const { outboxId } = await seedBillWithReminder({
        cycleCode: `CYC-REM-06-${i}`, periodStart: `2022-0${i}-01`, periodEnd: `2022-0${i + 1}-01`,
        billingDate: `2022-0${i + 1}-01`, dueDate: `2022-0${i + 1}-05`,
        tenancyCode: `TEN-REM-${i}`, billNumber: `BILL-REM-06-${i}`, amount: '5000.00',
        targetDate: `2022-0${i + 1}-06`,
      });
      targets.push(outboxId);
    }

    const seen: string[] = [];
    const db2 = createDatabase(inject('cloneUrl'), 2);
    try {
      const [a, b] = await Promise.all([
        processReminders(h.database, {
          deliver: async (_tx, item) => {
            await new Promise(r => setTimeout(r, 40));
            seen.push(item.outboxId);
          },
        }),
        processReminders(db2, {
          deliver: async (_tx, item) => {
            await new Promise(r => setTimeout(r, 40));
            seen.push(item.outboxId);
          },
        }),
      ]);
      expect(a.sent + b.sent).toBe(4);
      expect(seen.sort()).toEqual(targets.sort());
    } finally {
      await db2.close();
    }
  });

  it('TC-FR-025-APP-07 fully paid bills do not trigger overdue reminder delivery and are resolved without modifying financial rows', async () => {
    const { outboxId, billId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-07', periodStart: '2025-07-01', periodEnd: '2025-08-01',
      billingDate: '2025-08-01', dueDate: '2025-08-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-07', amount: '5000.00',
      paidAmount: '5000.00',
      targetDate: '2025-08-06',
    });

    let delivered = 0;
    const res = await processReminders(h.database, { deliver: async () => { delivered += 1; } });
    expect(res).toEqual({ processed: 1, sent: 0, skipped: 1, failed: 0, dead: 0 });
    expect(delivered).toBe(0);

    const row = (await q(`SELECT status, sent_at FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('sent');
    expect(row.sent_at).not.toBeNull();
    const v = (await q(`SELECT status, balance::text FROM v_bill_paid WHERE bill_id = $1`, [billId])).rows[0];
    expect(v.status).toBe('paid');
    expect(Number(v.balance)).toBe(0);
  });

  it('TC-FR-025-APP-08 partially paid overdue bills remain eligible and receive a reminder with remaining balance', async () => {
    await seedBillWithReminder({
      cycleCode: 'CYC-REM-08', periodStart: '2025-08-01', periodEnd: '2025-09-01',
      billingDate: '2025-09-01', dueDate: '2025-09-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-08', amount: '5000.00',
      paidAmount: '2000.00',
      targetDate: '2025-09-06',
    });

    const delivered: ReminderCandidate[] = [];
    const res = await processReminders(h.database, { deliver: async (_tx, item) => { delivered.push(item); } });
    expect(res).toEqual({ processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect(delivered).toHaveLength(1);
    expect(delivered[0].billStatus).toBe('partial');
    expect(delivered[0].balanceCentavos).toBe(300000n);
  });

  it('TC-FR-025-APP-09 reversed billing cycles do not produce overdue reminders', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-09', periodStart: '2025-09-01', periodEnd: '2025-10-01',
      billingDate: '2025-10-01', dueDate: '2025-10-05', cycleStatus: 'reversed',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-09', amount: '5000.00',
      targetDate: '2025-10-06',
    });

    let delivered = 0;
    const res = await processReminders(h.database, { deliver: async () => { delivered += 1; } });
    expect(res).toEqual({ processed: 1, sent: 0, skipped: 1, failed: 0, dead: 0 });
    expect(delivered).toBe(0);

    const row = (await q(`SELECT status, sent_at FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('sent');
    expect(row.sent_at).not.toBeNull();
  });

  it('TC-FR-025-APP-10 tracks failed retry attempts and transitions to failed status', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-10', periodStart: '2025-10-01', periodEnd: '2025-11-01',
      billingDate: '2025-11-01', dueDate: '2025-11-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-10', amount: '5000.00',
      targetDate: '2025-11-06',
    });

    const res = await processReminders(h.database, {
      policy: { maxAttempts: 3, baseDelayMs: 10_000, backoffMultiplier: 2, maxDelayMs: 60_000 },
      deliver: async () => { throw new Error('Simulated transient failure'); },
    });
    expect(res).toEqual({ processed: 1, sent: 0, skipped: 0, failed: 1, dead: 0 });

    const row = (await q(`SELECT status, attempts, sent_at, next_attempt_at > now() AS future_retry FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('failed');
    expect(row.attempts).toBe(1);
    expect(row.sent_at).toBeNull();
    expect(row.future_retry).toBe(true);
  });

  it('TC-FR-025-APP-11 computes exponential backoff bounded by maxDelayMs', () => {
    const policy = { maxAttempts: 5, baseDelayMs: 5_000, backoffMultiplier: 2, maxDelayMs: 30_000 };
    expect(computeBackoffDelayMs(1, policy)).toBe(5_000);
    expect(computeBackoffDelayMs(2, policy)).toBe(10_000);
    expect(computeBackoffDelayMs(3, policy)).toBe(20_000);
    expect(computeBackoffDelayMs(4, policy)).toBe(30_000);
    expect(computeBackoffDelayMs(5, policy)).toBe(30_000);
    expect(REMINDER_RETRY_POLICY.maxAttempts).toBeGreaterThan(1);
  });

  it('TC-FR-025-APP-12 does not retry failed events before next_attempt_at', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-12', periodStart: '2025-11-01', periodEnd: '2025-12-01',
      billingDate: '2025-12-01', dueDate: '2025-12-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-12', amount: '5000.00',
      targetDate: '2025-12-06',
      outboxStatus: 'failed', attempts: 1, nextAttemptOffsetSql: `now() + interval '1 hour'`,
    });

    let calls = 0;
    const first = await processReminders(h.database, { deliver: async () => { calls += 1; } });
    expect(first).toEqual({ processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 });
    expect(calls).toBe(0);

    // Once next_attempt_at is due, the worker retries and succeeds.
    await q(`UPDATE outbox SET next_attempt_at = now() - interval '1 second' WHERE outbox_id = $1`, [outboxId]);
    const second = await processReminders(h.database, { deliver: async () => { calls += 1; } });
    expect(second).toEqual({ processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect(calls).toBe(1);
  });

  it('TC-FR-025-APP-13 transitions to dead on retry exhaustion and emits a sanitized dead-letter alert without PII or SQL', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-13', periodStart: '2024-01-01', periodEnd: '2024-02-01',
      billingDate: '2024-02-01', dueDate: '2024-02-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-13', amount: '5000.00',
      targetDate: '2024-02-06',
      outboxStatus: 'failed', attempts: 2,
    });

    const alerts: { outboxId: string; eventKey: string; attempts: number; errorName: string }[] = [];
    const res = await processReminders(h.database, {
      policy: { maxAttempts: 3 },
      deliver: async () => {
        throw new TypeError('SELECT * FROM secret_table WHERE password_hash = $1 tenant Reminder Test Tenant 1');
      },
      onDeadLetter: alert => { alerts.push(alert); },
    });

    expect(res).toEqual({ processed: 1, sent: 0, skipped: 0, failed: 0, dead: 1 });
    const row = (await q(`SELECT status, attempts, sent_at FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('dead');
    expect(row.attempts).toBe(3);
    expect(row.sent_at).toBeNull();

    expect(alerts).toEqual([{
      outboxId,
      eventKey: expect.stringContaining('REMINDER:'),
      attempts: 3,
      errorName: 'TypeError',
    }]);
    const serialized = JSON.stringify(alerts[0]);
    expect(serialized).not.toContain('SELECT');
    expect(serialized).not.toContain('password');
    expect(serialized).not.toContain('Reminder Test Tenant');

    const audit = (await q(`SELECT action, target_type, target_id, meta FROM audit_log WHERE action = 'REMINDER_DEAD_LETTER' AND target_id = $1`, [outboxId])).rows[0];
    expect(audit).toBeTruthy();
    expect(audit.target_type).toBe('outbox');
    expect(audit.meta).toMatchObject({ outboxId, attempts: 3, errorName: 'TypeError' });
  });

  it('TC-FR-025-APP-14 rolls back partial handler writes on processing failure while committing retry bookkeeping', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-14', periodStart: '2024-02-01', periodEnd: '2024-03-01',
      billingDate: '2024-03-01', dueDate: '2024-03-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-14', amount: '5000.00',
      targetDate: '2024-03-06',
    });

    await processReminders(h.database, {
      policy: { maxAttempts: 3, baseDelayMs: 0 },
      deliver: async (tx, item) => {
        await tx.execute(sql`INSERT INTO audit_log(actor_type, action, target_type, target_id, meta)
          VALUES ('system', 'SHOULD_ROLL_BACK', 'outbox', ${item.outboxId}, '{}'::jsonb)`);
        throw new Error('Abort after partial write');
      },
    });

    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action = 'SHOULD_ROLL_BACK' AND target_id = $1`, [outboxId])).toBe(0);
    const row = (await q(`SELECT status, attempts FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0];
    expect(row.status).toBe('failed');
    expect(row.attempts).toBe(1);
  });

  it('TC-FR-025-APP-15 ignores existing terminal sent and dead outbox rows', async () => {
    await seedBillWithReminder({
      cycleCode: 'CYC-REM-15', periodStart: '2024-03-01', periodEnd: '2024-04-01',
      billingDate: '2024-04-01', dueDate: '2024-04-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-15A', amount: '5000.00',
      targetDate: '2024-04-06', outboxStatus: 'sent',
    });
    await seedBillWithReminder({
      cycleCode: 'CYC-REM-15B', periodStart: '2024-04-01', periodEnd: '2024-05-01',
      billingDate: '2024-05-01', dueDate: '2024-05-05',
      tenancyCode: 'TEN-REM-2', billNumber: 'BILL-REM-15B', amount: '5000.00',
      targetDate: '2024-05-06', outboxStatus: 'dead', attempts: 5,
    });

    let calls = 0;
    const res = await processReminders(h.database, { deliver: async () => { calls += 1; } });
    expect(res).toEqual({ processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 });
    expect(calls).toBe(0);
  });

  it('TC-FR-025-APP-16 evaluates target_date against Asia/Manila calendar date', async () => {
    const { outboxId: todayId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-16A', periodStart: '2024-05-01', periodEnd: '2024-06-01',
      billingDate: '2024-06-01', dueDate: manilaToday,
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-16A', amount: '5000.00',
      targetDate: manilaToday,
    });
    const { outboxId: futureId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-16B', periodStart: '2024-06-01', periodEnd: '2024-07-01',
      billingDate: '2024-07-01', dueDate: manilaTomorrow,
      tenancyCode: 'TEN-REM-2', billNumber: 'BILL-REM-16B', amount: '5000.00',
      targetDate: manilaTomorrow,
    });

    const res = await processReminders(h.database);
    expect(res).toEqual({ processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [todayId])).rows[0].status).toBe('sent');
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [futureId])).rows[0].status).toBe('pending');
  });

  it('TC-FR-025-APP-17 handles an empty outbox queue cleanly with zero writes', async () => {
    const auditsBefore = await count(h.fixtures, `SELECT count(*) AS n FROM audit_log`);
    const res = await processReminders(h.database);
    expect(res).toEqual({ processed: 0, sent: 0, skipped: 0, failed: 0, dead: 0 });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log`)).toBe(auditsBefore);
  });

  it('TC-FR-025-APP-18 worker --once executes both reminder processing and session cleanup and exits 0', async () => {
    const { outboxId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-18', periodStart: '2024-07-01', periodEnd: '2024-08-01',
      billingDate: '2024-08-01', dueDate: '2024-08-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-18', amount: '5000.00',
      targetDate: '2024-08-06',
    });
    const user = await createUser(h.fixtures, 'landlord');
    const tok = randomBytes(32);
    await q(`INSERT INTO sessions(id, token_hash, csrf_token_hash, user_id, role, scope, idle_expires_at, expires_at)
      VALUES ($1, $3, $3, $2, 'landlord', '{"kind":"properties","propertyCodes":[]}'::jsonb, now() - interval '1 minute', now() + interval '1 hour')`,
    [randomUUID(), user.id, tok]);

    const run = promisify(execFile);
    const appDir = fileURLToPath(new URL('..', import.meta.url));
    const { stdout } = await run(process.execPath, ['--import', 'tsx', 'worker.ts', '--once'], {
      cwd: appDir, env: { ...process.env, DATABASE_URL: inject('cloneUrl') }, timeout: 30_000,
    });

    const lines = stdout.trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>);
    expect(lines.find(l => l.task === 'billing-reminders')).toMatchObject({ task: 'billing-reminders', processed: 1, sent: 1, skipped: 0, failed: 0, dead: 0 });
    expect(lines[lines.length - 1]).toMatchObject({ task: 'session-cleanup', closed: 1 });
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [outboxId])).rows[0].status).toBe('sent');
    expect(await sweepSessions(h.database)).toBe(0);
  });

  it('TC-FR-025-APP-19 isolates malformed event keys and missing bill references without blocking valid reminders in the same batch', async () => {
    const { outboxId: validId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-19', periodStart: '2024-08-01', periodEnd: '2024-09-01',
      billingDate: '2024-09-01', dueDate: '2024-09-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-19', amount: '5000.00',
      targetDate: '2024-09-06',
    });
    const badDate = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', 'REMINDER:1:2:2025-02-30', '{"bill_number":"BILL-REM-19"}'::jsonb)
      RETURNING outbox_id::text AS id`)).rows[0].id as string;
    const badSegs = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', 'REMINDER:1:2', '{"bill_number":"BILL-REM-19"}'::jsonb)
      RETURNING outbox_id::text AS id`)).rows[0].id as string;
    const missingPayload = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', 'REMINDER:1:3:2024-09-06', '{}'::jsonb)
      RETURNING outbox_id::text AS id`)).rows[0].id as string;
    const missingBill = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', 'REMINDER:1:4:2024-09-06', '{"bill_number":"BILL-DOES-NOT-EXIST"}'::jsonb)
      RETURNING outbox_id::text AS id`)).rows[0].id as string;

    const res = await processReminders(h.database, { policy: { maxAttempts: 3, baseDelayMs: 60_000 } });
    expect(res).toEqual({ processed: 5, sent: 1, skipped: 0, failed: 4, dead: 0 });
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [validId])).rows[0].status).toBe('sent');
    for (const id of [badDate, badSegs, missingPayload, missingBill]) {
      const row = (await q(`SELECT status, attempts FROM outbox WHERE outbox_id = $1`, [id])).rows[0];
      expect(row.status).toBe('failed');
      expect(row.attempts).toBe(1);
    }
  });

  it('TC-FR-025-APP-20 emits dead-letter alerts only after transaction commit succeeds', async () => {
    await seedBillWithReminder({
      cycleCode: 'CYC-REM-20A', periodStart: '2024-09-01', periodEnd: '2024-10-01',
      billingDate: '2024-10-01', dueDate: '2024-10-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-20A', amount: '5000.00',
      targetDate: '2024-10-06', outboxStatus: 'failed', attempts: 2,
    });
    const { outboxId: secondId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-20B', periodStart: '2024-10-01', periodEnd: '2024-11-01',
      billingDate: '2024-11-01', dueDate: '2024-11-05',
      tenancyCode: 'TEN-REM-2', billNumber: 'BILL-REM-20B', amount: '5000.00',
      targetDate: '2024-11-06',
    });

    const alerts: string[] = [];
    await expect(processReminders(h.database, {
      policy: { maxAttempts: 3 },
      deliver: async (tx, item) => {
        if (item.outboxId === secondId) {
          // Force an unrecoverable outer transaction failure after the first row queued an alert.
          await tx.execute(sql.raw('RELEASE SAVEPOINT sp_reminder'));
        }
        throw new Error('Transient error');
      },
      onDeadLetter: alert => { alerts.push(alert.outboxId); },
    })).rejects.toThrow();

    // Because the transaction rolled back, zero dead-letter alerts were emitted.
    expect(alerts).toEqual([]);
  });

  it('TC-FR-025-APP-21 paginates across batches and never re-claims a failing row with zero delay in the same pass', async () => {
    for (let i = 1; i <= 3; i += 1) {
      await seedBillWithReminder({
        cycleCode: `CYC-REM-21-${i}`, periodStart: `2021-0${i}-01`, periodEnd: `2021-0${i + 1}-01`,
        billingDate: `2021-0${i + 1}-01`, dueDate: `2021-0${i + 1}-05`,
        tenancyCode: `TEN-REM-${i}`, billNumber: `BILL-REM-21-${i}`, amount: '5000.00',
        targetDate: `2021-0${i + 1}-06`,
      });
    }

    const res = await processReminders(h.database, {
      batchSize: 2,
      policy: { maxAttempts: 3, baseDelayMs: 0 },
      deliver: async () => { throw new Error('Transient error'); },
    });
    expect(res).toEqual({ processed: 3, sent: 0, skipped: 0, failed: 3, dead: 0 });
  });

  it('TC-FR-025-APP-22 rejects canonical event keys whose cycle_id or tenancy_id disagrees with the resolved bill without dispatching or suppressing', async () => {
    const { billId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-22', periodStart: '2020-01-01', periodEnd: '2020-02-01',
      billingDate: '2020-02-01', dueDate: '2020-02-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-22', amount: '5000.00',
      paidAmount: '5000.00', // Paid bill: must still fail on mismatch, NOT be suppressed as 'sent'
      targetDate: '2020-02-06', outboxStatus: 'sent',
    });
    const ids = (await q(`SELECT cycle_id::text AS cycle_id, tenancy_id::text AS tenancy_id FROM bill WHERE bill_id = $1`, [billId])).rows[0];
    const wrongCycle = String(BigInt(ids.cycle_id) + 999n);
    const wrongTenancy = String(BigInt(ids.tenancy_id) + 999n);

    const mismatchedCycle = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-22"}'::jsonb) RETURNING outbox_id::text AS id`,
    [`REMINDER:${wrongCycle}:${ids.tenancy_id}:2020-02-06`])).rows[0].id as string;
    const mismatchedTenancy = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-22"}'::jsonb) RETURNING outbox_id::text AS id`,
    [`REMINDER:${ids.cycle_id}:${wrongTenancy}:2020-02-06`])).rows[0].id as string;
    const mismatchedBoth = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-22"}'::jsonb) RETURNING outbox_id::text AS id`,
    [`REMINDER:${wrongCycle}:${wrongTenancy}:2020-02-06`])).rows[0].id as string;

    let deliverCalls = 0;
    const res = await processReminders(h.database, {
      policy: { maxAttempts: 5, baseDelayMs: 60_000 },
      deliver: async () => { deliverCalls += 1; },
    });

    expect(res).toEqual({ processed: 3, sent: 0, skipped: 0, failed: 3, dead: 0 });
    expect(deliverCalls).toBe(0);
    for (const id of [mismatchedCycle, mismatchedTenancy, mismatchedBoth]) {
      const row = (await q(`SELECT status, attempts, sent_at FROM outbox WHERE outbox_id = $1`, [id])).rows[0];
      expect(row.status).toBe('failed');
      expect(row.attempts).toBe(1);
      expect(row.sent_at).toBeNull();
    }
  });

  it('TC-FR-025-APP-23 strictly rejects noncanonical and malformed event keys without dispatching and dead-letters on exhaustion', async () => {
    const badKeys = [
      'CUSTOM:1:2:2020-03-06',
      'reminder:1:2:2020-03-06',
      'REMINDER:01:2:2020-03-06',
      'REMINDER:1:02:2020-03-06',
      'REMINDER:abc:2:2020-03-06',
      'REMINDER:1:2:2020-03-06:extra',
      'REMINDER:1:2:2099-99-99',
    ];
    for (const key of badKeys) {
      expect(() => parseCanonicalEventKey(key)).toThrow();
    }

    await seedBillWithReminder({
      cycleCode: 'CYC-REM-23', periodStart: '2020-02-01', periodEnd: '2020-03-01',
      billingDate: '2020-03-01', dueDate: '2020-03-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-23', amount: '5000.00',
      targetDate: '2020-03-06', outboxStatus: 'sent',
    });

    const insertedIds: string[] = [];
    for (const key of badKeys) {
      const r = await q(`INSERT INTO outbox(aggregate, topic, event_key, payload, status, attempts)
        VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-23"}'::jsonb, 'failed', 4)
        RETURNING outbox_id::text AS id`, [key]);
      insertedIds.push(r.rows[0].id as string);
    }

    let deliverCalls = 0;
    const alerts: string[] = [];
    const res = await processReminders(h.database, {
      deliver: async () => { deliverCalls += 1; },
      onDeadLetter: a => { alerts.push(a.outboxId); },
    });

    expect(res).toEqual({ processed: badKeys.length, sent: 0, skipped: 0, failed: 0, dead: badKeys.length });
    expect(deliverCalls).toBe(0);
    expect(alerts.sort()).toEqual(insertedIds.sort());
    for (const id of insertedIds) {
      const row = (await q(`SELECT status, attempts, sent_at FROM outbox WHERE outbox_id = $1`, [id])).rows[0];
      expect(row.status).toBe('dead');
      expect(row.attempts).toBe(5);
      expect(row.sent_at).toBeNull();
    }
  });

  it('TC-FR-025-APP-24 isolates invalid and mismatched events from valid dispatched and suppressed reminders in the same batch', async () => {
    const { outboxId: validOverdueId, billId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-24A', periodStart: '2020-03-01', periodEnd: '2020-04-01',
      billingDate: '2020-04-01', dueDate: '2020-04-05',
      tenancyCode: 'TEN-REM-1', billNumber: 'BILL-REM-24A', amount: '5000.00',
      targetDate: '2020-04-06',
    });
    const { outboxId: validPaidId } = await seedBillWithReminder({
      cycleCode: 'CYC-REM-24B', periodStart: '2020-04-01', periodEnd: '2020-05-01',
      billingDate: '2020-05-01', dueDate: '2020-05-05',
      tenancyCode: 'TEN-REM-2', billNumber: 'BILL-REM-24B', amount: '5000.00',
      paidAmount: '5000.00',
      targetDate: '2020-05-06',
    });
    const ids = (await q(`SELECT cycle_id::text AS cycle_id, tenancy_id::text AS tenancy_id FROM bill WHERE bill_id = $1`, [billId])).rows[0];
    const badMismatchId = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', $1, '{"bill_number":"BILL-REM-24A"}'::jsonb) RETURNING outbox_id::text AS id`,
    [`REMINDER:${BigInt(ids.cycle_id) + 500n}:${ids.tenancy_id}:2020-04-06`])).rows[0].id as string;
    const badPrefixId = (await q(`INSERT INTO outbox(aggregate, topic, event_key, payload)
      VALUES ('bill', 'reminder', 'WRONG:1:2:2020-04-06', '{"bill_number":"BILL-REM-24A"}'::jsonb) RETURNING outbox_id::text AS id`)).rows[0].id as string;

    const dispatched: string[] = [];
    const res = await processReminders(h.database, {
      policy: { maxAttempts: 5, baseDelayMs: 60_000 },
      deliver: async (_tx, item) => { dispatched.push(item.billNumber); },
    });

    expect(res).toEqual({ processed: 4, sent: 1, skipped: 1, failed: 2, dead: 0 });
    expect(dispatched).toEqual(['BILL-REM-24A']);
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [validOverdueId])).rows[0].status).toBe('sent');
    expect((await q(`SELECT status FROM outbox WHERE outbox_id = $1`, [validPaidId])).rows[0].status).toBe('sent');
    expect((await q(`SELECT status, attempts FROM outbox WHERE outbox_id = $1`, [badMismatchId])).rows[0]).toEqual({ status: 'failed', attempts: 1 });
    expect((await q(`SELECT status, attempts FROM outbox WHERE outbox_id = $1`, [badPrefixId])).rows[0]).toEqual({ status: 'failed', attempts: 1 });
  });
});

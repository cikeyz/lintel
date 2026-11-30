// Lintel Ledger billing run (POST /v1/billing/runs; ADR0027 as amended by
// ADR0032 D1 and D2; ADR0020 D3) and its reversal (POST
// /v1/billing/runs/{id}/reversal; ADR0032 D3 to D9; FR-006, BR-BILL-10/11,
// BR-UTIL-17, SR-07). FR-003, FR-004, FR-005, FR-024, FR-025; UC-02; BR-BILL-01..05/07/13..17,
// BR-UTIL-01..16, BR-TEN-04, BR-STMT-01, BR-AUTH-16/17; SR-04, SR-10, SR-13;
// NFR-SEC-005, NFR-TX-001, NFR-CONC-004). A run is the one posting of a
// billing cycle: admin on any property, a landlord on a current grant.
//
// Order of answers (ADR0027 D2): the core guards (role, Origin, CSRF, body,
// Idempotency-Key); the billing runs bucket (5 per minute per user); the cycle
// under staff scope, also before a replay (unknown and out of scope are the
// same 404); a same-key replay or KEY_REUSE; the cycle row lock; a posted
// cycle answers 200 POSTED with no write (D3); then a billing date after the
// Asia/Manila date of the request, 422 rule FR-003 (ADR0032 D1); then the 422
// refusals of D9 in charge order; then a taken bill number, 409
// DUPLICATE_RESOURCE (D7). A cycle that starts on the first of a month numbers
// its bills BILL-<YYYY-MM>-<tenancyCode>; any other start day
// BILL-<cycleCode>-<tenancyCode> (ADR0032 D2).
//
// One transaction (D12): the cycle is locked FOR UPDATE first (BR-BILL-03/13),
// every share is computed and checked before any write, then the allocations,
// one regular bill per billed stay with its rent and utility lines (D4..D7),
// one reminder outbox row per bill (D10), the posting with a hashed run key
// (D8; guard_cycle re-checks zero variance) and the BILLING_RUN audit row
// (D13). Each line insert fires the migration 015 credit_item trigger, which
// applies the tenancy's open credit to the new bill (D11). Any error rolls
// every row back.
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { canonicalJson, sha256Hex } from '../core/crypto.ts';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { canonicalRoute, runIdempotent, type ExistingOutcome, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { RATE_LIMITS } from '../core/rate-limit.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { pathCode } from './common.ts';

interface BillingRun { cycleCode: string }

interface BillingRunReversal { reason: string }

type CycleRow = {
  cycle_id: string; property_id: string; period_start: string; period_end: string; billing_date: string; status: string;
  before_billing_date: boolean; reversed: boolean;
};
type LockedRow = Omit<CycleRow, 'reversed'>;

type StayRow = {
  tenancy_id: string; tenancy_code: string; unit_id: string; room_id: string | null;
  grain: 'unit' | 'room' | 'bed'; rent_centavos: string; restricted: boolean; days_present: number;
};

type ChargeRow = {
  charge_id: string; charge_code: string; unit_id: string; room_id: string | null; tenancy_id: string | null;
  scope: 'unit' | 'room' | 'individual'; description: string; centavos: string;
  rules: { rule_id: string; method: string; params: { fixedShares?: FixedShare[] } }[] | null;
};

type FixedShare = { tenancyCode: string; amountCentavos?: number; pctBasisPoints?: number };

interface Share {
  stay: StayRow; amount: bigint; occupantCount: number | null; daysPresent: number | null; daysTotal: number | null;
  fixedCentavos: bigint | null; fixedBasisPoints: number | null;
}

interface Plan { charge: ChargeRow; ruleId: string; shares: Share[] }

const GRAIN_LABEL = { bed: 'Bed space rent', room: 'Room rent', unit: 'Unit rent' } as const;

function refuse(chargeCode: string, detail: string): HttpProblem {
  return new HttpProblem(422, 'UNPROCESSABLE', detail, { rule: 'FR-004', details: [{ path: 'cycleCode', message: chargeCode }] });
}

/**
 * Largest Remainder (BR-UTIL-05): floor each exact share total x w / W, then
 * one leftover centavo each to the largest fractional remainders, ties by
 * tenancy_id ascending. The shares always sum to the total.
 */
export function largestRemainder(total: bigint, weights: { tenancyId: bigint; weight: bigint }[]): bigint[] {
  const sumWeights = weights.reduce((a, w) => a + w.weight, 0n);
  if (sumWeights <= 0n) throw new Error('largestRemainder needs a positive weight total (BR-BILL-14)');
  const floors = weights.map(w => (total * w.weight) / sumWeights);
  const remainders = weights.map(w => (total * w.weight) % sumWeights);
  let leftover = total - floors.reduce((a, f) => a + f, 0n);
  const order = weights.map((_, i) => i).sort((a, b) => {
    if (remainders[a] !== remainders[b]) return remainders[a] > remainders[b] ? -1 : 1;
    return weights[a].tenancyId < weights[b].tenancyId ? -1 : weights[a].tenancyId > weights[b].tenancyId ? 1 : 0;
  });
  for (const i of order) {
    if (leftover <= 0n) break;
    floors[i] += 1n;
    leftover -= 1n;
  }
  return floors;
}

const share = (stay: StayRow, amount: bigint, extra: Partial<Share> = {}): Share => ({
  stay, amount, occupantCount: null, daysPresent: null, daysTotal: null, fixedCentavos: null, fixedBasisPoints: null, ...extra,
});

/** ADR0027 D6 and D9: the shares of one charge, or the 422 refusal; no write happens here. */
function planCharge(charge: ChargeRow, stays: StayRow[]): Plan {
  const code = charge.charge_code;
  const rules = charge.rules ?? [];
  if (rules.length === 0) throw refuse(code, `Charge ${code} has no active allocation rule that matches it.`);
  if (rules.length > 1) throw refuse(code, `Charge ${code} matches more than one active allocation rule.`);
  const rule = rules[0];
  if (rule.method === 'included') throw refuse(code, `Charge ${code} matches an included rule; a positive charge cannot be included in rent.`);
  const total = BigInt(charge.centavos);

  if (charge.scope === 'individual') {
    const stay = stays.find(s => s.tenancy_id === charge.tenancy_id);
    if (!stay) throw refuse(code, `Charge ${code} has no eligible recipient.`);
    return { charge, ruleId: rule.rule_id, shares: [share(stay, total, { occupantCount: 1 })] };
  }

  const recipients = stays.filter(s => s.unit_id === charge.unit_id && (charge.scope !== 'room' || s.room_id === charge.room_id) && !s.restricted);
  if (rule.method === 'fixed') {
    const list = rule.params?.fixedShares ?? [];
    const invalid = (why: string) => refuse(code, `Charge ${code} has invalid fixed shares: ${why}.`);
    if (list.length === 0) throw invalid('the rule has no fixed shares');
    const byAmount = list.every(s => s.amountCentavos !== undefined);
    const byPct = list.every(s => s.pctBasisPoints !== undefined);
    if (!byAmount && !byPct) throw invalid('amounts and percentages are mixed');
    const seen = new Set<string>();
    const named: { stay: StayRow; value: bigint }[] = [];
    for (const s of list) {
      if (seen.has(s.tenancyCode)) throw invalid(`${s.tenancyCode} is named twice`);
      seen.add(s.tenancyCode);
      const stay = recipients.find(r => r.tenancy_code === s.tenancyCode);
      if (!stay) throw invalid(`${s.tenancyCode} is not an eligible recipient of the charge`);
      named.push({ stay, value: BigInt(byAmount ? (s.amountCentavos as number) : (s.pctBasisPoints as number)) });
    }
    const sum = named.reduce((a, n) => a + n.value, 0n);
    if (byAmount) {
      if (sum !== total) throw invalid(`the amounts sum to ${sum} centavos, not the charge's ${total}`);
      return { charge, ruleId: rule.rule_id, shares: named.map(n => share(n.stay, n.value, { fixedCentavos: n.value })) };
    }
    if (sum !== 10000n) throw invalid(`the percentages sum to ${sum} basis points, not 10000`);
    const amounts = largestRemainder(total, named.map(n => ({ tenancyId: BigInt(n.stay.tenancy_id), weight: n.value })));
    return { charge, ruleId: rule.rule_id, shares: named.map((n, i) => share(n.stay, amounts[i], { fixedBasisPoints: Number(n.value) })) };
  }

  if (recipients.length === 0) throw refuse(code, `Charge ${code} has no eligible recipient.`);
  if (rule.method === 'occupancy_day') {
    const daysTotal = recipients.reduce((a, r) => a + r.days_present, 0);
    const amounts = largestRemainder(total, recipients.map(r => ({ tenancyId: BigInt(r.tenancy_id), weight: BigInt(r.days_present) })));
    return { charge, ruleId: rule.rule_id, shares: recipients.map((r, i) => share(r, amounts[i], { daysPresent: r.days_present, daysTotal })) };
  }
  // equal and room_based (BR-UTIL-08/09): equal weights over the scope's recipients.
  const amounts = largestRemainder(total, recipients.map(r => ({ tenancyId: BigInt(r.tenancy_id), weight: 1n })));
  return { charge, ruleId: rule.rule_id, shares: recipients.map((r, i) => share(r, amounts[i], { occupantCount: recipients.length })) };
}

const money = (centavos: bigint) => sql`(${centavos.toString()}::numeric / 100)`;

function monthLabel(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

async function lockedCycle(tx: Executor, cycleId: string): Promise<CycleRow> {
  // ADR0032 D1 (ADR0030 D9): the billing date is compared with the Asia/Manila
  // calendar date of the request, not the session's current_date.
  const rows = await tx.execute<LockedRow>(sql`
    SELECT bc.cycle_id::text AS cycle_id, bc.property_id::text AS property_id, bc.period_start::text AS period_start,
           bc.period_end::text AS period_end, bc.billing_date::text AS billing_date, bc.status,
           bc.billing_date > (now() AT TIME ZONE 'Asia/Manila')::date AS before_billing_date
    FROM billing_cycle bc WHERE bc.cycle_id = ${cycleId} FOR UPDATE`);
  // Read after the lock, in its own statement: a reversal committed while this
  // transaction waited is visible only to a statement that starts after it (ADR0032 D9).
  const reversed = await tx.execute<{ reversed: boolean }>(sql`
    SELECT (status = 'reversed') AS reversed FROM billing_cycle WHERE cycle_id = ${cycleId}`);
  return { ...rows.rows[0], reversed: reversed.rows[0].reversed };
}

/** ADR0032 D2: BILL-<YYYY-MM>-<tenancyCode> for a first-of-month start, else BILL-<cycleCode>-<tenancyCode>. */
export function regularBillNumber(cycleCode: string, periodStart: string, tenancyCode: string): string {
  return periodStart.slice(8, 10) === '01' ? `BILL-${periodStart.slice(0, 7)}-${tenancyCode}` : `BILL-${cycleCode}-${tenancyCode}`;
}

/** The cycle under staff scope (unknown and out of scope are the same 404). */
function scopedCycle(actor: Parameters<typeof staffPropertyPredicate>[0], cycleCode: string) {
  return async (executor: Executor): Promise<string> => {
    const rows = await executor.execute<{ cycle_id: string }>(sql`
      SELECT bc.cycle_id::text AS cycle_id FROM billing_cycle bc
      WHERE bc.cycle_code = ${cycleCode} AND ${staffPropertyPredicate(actor, sql`bc.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return rows.rows[0].cycle_id;
  };
}

export function mountBillingRunRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/billing/runs', async c => {
    const actor = c.get('actor');
    const bucket = deps.limiter.hit('billingRuns', actor.userId, RATE_LIMITS.billingRuns);
    if (!bucket.ok) throw problems.rateLimited(bucket.retryAfterSeconds);
    const body = await readBody<BillingRun>(c);
    const scoped = scopedCycle(actor, body.cycleCode);
    // wire-rules.md: re-check current scope before a replay.
    await scoped(deps.database.db);
    const key = c.get('idempotencyKey');
    const runKey = sha256Hex(canonicalJson({ actor: actor.userId, route: canonicalRoute(c.req.method, c.req.path), key }));
    const result = { resultId: body.cycleCode, resource: 'billing_cycle', code: 'POSTED' as const };
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key, body,
      execute: async tx => {
        const cycle = await lockedCycle(tx, await scoped(tx));
        // ADR0027 D3 (ADR0020 D3): a posted or reversed cycle is the existing result, with zero writes.
        if (cycle.status === 'posted' || cycle.status === 'reversed') return { existing: result } satisfies ExistingOutcome;
        // ADR0032 D1 (BR-BILL-01, FR-003): rent is generated on the configured billing date, not before; a late run is accepted.
        if (cycle.before_billing_date) {
          throw new HttpProblem(422, 'UNPROCESSABLE', `Cycle ${body.cycleCode} bills on ${cycle.billing_date}; the run can start on or after that date (Asia/Manila).`,
            { rule: 'FR-003', details: [{ path: 'cycleCode', message: `Billing date ${cycle.billing_date}` }] });
        }

        // ADR0039: protect both selected rule versions and the matching set
        // through posting. Configuration writers take the exclusive lock
        // before locking a rule row, so inserts/patches cannot race this plan.
        await tx.execute(sql`SELECT lintel_lock_allocation_configuration(${cycle.property_id}, false)`);

        const stays = (await tx.execute<StayRow>(sql`
          SELECT t.tenancy_id::text AS tenancy_id, t.tenancy_code, s.unit_id::text AS unit_id, s.room_id::text AS room_id,
                 CASE WHEN t.bed_space_id IS NOT NULL THEN 'bed' WHEN t.room_id IS NOT NULL THEN 'room' ELSE 'unit' END AS grain,
                 (rr.monthly_rent * 100)::bigint::text AS rent_centavos,
                 CASE
                   WHEN t.bed_space_id IS NOT NULL THEN EXISTS(SELECT 1 FROM bed_space b JOIN room r USING(room_id)
                     WHERE b.bed_space_id = t.bed_space_id AND (b.restriction_state = 'restricted' OR r.restriction_state = 'restricted'))
                   WHEN t.room_id IS NOT NULL THEN EXISTS(SELECT 1 FROM room r WHERE r.room_id = t.room_id AND r.restriction_state = 'restricted')
                   ELSE EXISTS(SELECT 1 FROM room r WHERE r.unit_id = t.unit_id AND r.restriction_state = 'restricted')
                     OR EXISTS(SELECT 1 FROM bed_space b JOIN room r USING(room_id) WHERE r.unit_id = t.unit_id AND b.restriction_state = 'restricted')
                 END AS restricted,
                 (upper(t.stay * p.period) - lower(t.stay * p.period))::int AS days_present
          FROM tenancy t
          CROSS JOIN LATERAL lintel_space_context(t.unit_id, t.room_id, t.bed_space_id) s
          JOIN rental_rate rr ON rr.rate_id = t.rate_id
          CROSS JOIN (SELECT daterange(${cycle.period_start}::date, ${cycle.period_end}::date, '[)') AS period) p
          WHERE s.property_id = ${cycle.property_id} AND t.status <> 'cancelled' AND t.stay && p.period
          ORDER BY t.tenancy_id`)).rows;

        const charges = (await tx.execute<ChargeRow>(sql`
          SELECT c.charge_id::text AS charge_id, c.charge_code, c.unit_id::text AS unit_id, c.room_id::text AS room_id,
                 c.tenancy_id::text AS tenancy_id, c.scope, c.description, (c.amount * 100)::bigint::text AS centavos,
                 (SELECT json_agg(json_build_object('rule_id', r.rule_id::text, 'method', r.method, 'params', r.params) ORDER BY r.rule_id)
                    FROM allocation_rule r
                   WHERE r.property_id = ${cycle.property_id} AND r.is_active AND (r.unit_id IS NULL OR r.unit_id = c.unit_id)
                     AND r.scope = c.scope AND (r.utility_type IS NULL OR r.utility_type = c.utility_type)) AS rules
          FROM utility_charge c WHERE c.cycle_id = ${cycle.cycle_id} ORDER BY c.charge_id`)).rows;

        // Every refusal is answered before the first write (BR-UTIL-15, BR-BILL-15/17).
        const plans = charges.map(charge => planCharge(charge, stays));

        // Allocations, with their input snapshots (BR-UTIL-12).
        const allocated = new Map<string, { chargeId: string; allocationId: string; amount: bigint; description: string }[]>();
        let allocationCount = 0;
        for (const plan of plans) {
          for (const s of plan.shares) {
            const row = await tx.execute<{ allocation_id: string }>(sql`
              INSERT INTO utility_allocation (charge_id, tenancy_id, allocation_rule_id, amount, occupant_count, days_present, days_total, fixed_amount, fixed_pct)
              VALUES (${plan.charge.charge_id}, ${s.stay.tenancy_id}, ${plan.ruleId}, ${money(s.amount)}, ${s.occupantCount}, ${s.daysPresent}, ${s.daysTotal},
                      ${s.fixedCentavos === null ? null : money(s.fixedCentavos)},
                      ${s.fixedBasisPoints === null ? null : sql`(${String(s.fixedBasisPoints)}::numeric / 100)`})
              RETURNING allocation_id::text AS allocation_id`);
            allocationCount += 1;
            const list = allocated.get(s.stay.tenancy_id) ?? [];
            list.push({ chargeId: plan.charge.charge_id, allocationId: row.rows[0].allocation_id, amount: s.amount, description: plan.charge.description });
            allocated.set(s.stay.tenancy_id, list);
          }
        }

        // One regular bill per billed stay, its lines, its reminder row (D4, D5, D7, D10).
        const rentLabel = monthLabel(cycle.period_start);
        let lineCount = 0;
        let reminderCount = 0;
        let billed = 0n;
        for (const stay of stays) {
          const billNumber = regularBillNumber(body.cycleCode, cycle.period_start, stay.tenancy_code);
          const bill = await tx.execute<{ bill_id: string }>(sql`
            INSERT INTO bill (bill_number, cycle_id, tenancy_id, kind, issue_date, due_date)
            SELECT ${billNumber}, cycle_id, ${stay.tenancy_id}, 'regular', billing_date, due_date FROM billing_cycle WHERE cycle_id = ${cycle.cycle_id}
            ON CONFLICT DO NOTHING RETURNING bill_id::text AS bill_id`);
          if (!bill.rows[0]) throw problems.duplicate('cycleCode', `Bill ${billNumber} already exists, or the stay already has a regular bill in this cycle.`);
          const billId = bill.rows[0].bill_id;
          const rent = BigInt(stay.rent_centavos);
          if (rent > 0n) {
            await tx.execute(sql`
              INSERT INTO bill_item (bill_id, item_key, kind, description, amount)
              VALUES (${billId}, 'rent', 'rent', ${`${GRAIN_LABEL[stay.grain]}, ${rentLabel}`}, ${money(rent)})`);
            lineCount += 1;
            billed += rent;
          }
          for (const a of allocated.get(stay.tenancy_id) ?? []) {
            if (a.amount <= 0n) continue;
            await tx.execute(sql`
              INSERT INTO bill_item (bill_id, item_key, kind, description, amount, allocation_id)
              VALUES (${billId}, ${`util:${a.chargeId}`}, 'utility', ${a.description}, ${money(a.amount)}, ${a.allocationId})`);
            lineCount += 1;
            billed += a.amount;
          }
          const queued = await tx.execute(sql`
            INSERT INTO outbox (aggregate, topic, event_key, payload)
            SELECT 'bill', 'reminder', 'REMINDER:' || cycle_id || ':' || ${stay.tenancy_id} || ':' || (due_date + 1)::text,
                   jsonb_build_object('bill_number', ${billNumber}::text)
            FROM billing_cycle WHERE cycle_id = ${cycle.cycle_id}
            ON CONFLICT (event_key) DO NOTHING RETURNING outbox_id`);
          reminderCount += queued.rows.length;
        }

        // D8: guard_cycle re-checks the per-charge zero variance (BR-UTIL-06).
        await tx.execute(sql`
          UPDATE billing_cycle SET status = 'posted', posted_at = now(), run_idempotency_key = ${runKey}
          WHERE cycle_id = ${cycle.cycle_id} AND status = 'open'`);

        return {
          result,
          status: 201,
          audit: {
            action: 'BILLING_RUN', targetType: 'billing_cycle', targetId: body.cycleCode, propertyId: BigInt(cycle.property_id),
            before: { status: 'open' },
            after: { status: 'posted', billCount: stays.length, lineCount, allocationCount, reminderCount, billedCentavos: Number(billed) },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  // ADR0032 D3 to D9: reverse a posted run while no money has moved against it.
  mount(app, deps, 'POST', '/v1/billing/runs/{id}/reversal', async c => {
    const actor = c.get('actor');
    const bucket = deps.limiter.hit('billingRuns', actor.userId, RATE_LIMITS.billingRuns);
    if (!bucket.ok) throw problems.rateLimited(bucket.retryAfterSeconds);
    const cycleCode = pathCode(c, 'id');
    const body = await readBody<BillingRunReversal>(c);
    // ck_billing_run_reversal_reason (migration 021) refuses a blank reason; answer it as input, not as a 500.
    if (body.reason.trim() === '') throw problems.invalidInput('The reason must not be blank.', [{ path: 'reason', message: 'Must not be blank' }]);
    const scoped = scopedCycle(actor, cycleCode);
    // wire-rules.md: re-check current scope before a replay.
    await scoped(deps.database.db);
    const result = { resultId: cycleCode, resource: 'billing_cycle', code: 'POSTED' as const };
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        // D9: the cycle lock first.
        const cycle = await lockedCycle(tx, await scoped(tx));
        // D4: a run already reversed is the existing result, with zero writes.
        if (cycle.reversed) return { existing: result } satisfies ExistingOutcome;
        if (cycle.status !== 'posted') {
          throw new HttpProblem(422, 'UNPROCESSABLE', `Cycle ${cycleCode} is not posted, so there is no run to reverse.`,
            { rule: 'FR-006', details: [{ path: 'cycleCode', message: 'Not posted' }] });
        }
        // D5 and D9: the run's bills are the cycle's regular bills, locked in bill_id order before money is read.
        const bills = (await tx.execute<{ bill_id: string }>(sql`
          SELECT bill_id::text AS bill_id FROM bill WHERE cycle_id = ${cycle.cycle_id} AND kind = 'regular' ORDER BY bill_id FOR UPDATE`)).rows;
        const moved = await tx.execute<{ moved: boolean }>(sql`
          SELECT EXISTS(SELECT 1 FROM bill b WHERE b.cycle_id = ${cycle.cycle_id} AND b.kind = 'regular' AND (
                   EXISTS(SELECT 1 FROM payment p WHERE p.bill_id = b.bill_id)
                OR EXISTS(SELECT 1 FROM credit_use a WHERE a.bill_id = b.bill_id AND a.use_kind = 'bill_apply')
                OR EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.bill_id = b.bill_id))) AS moved`);
        if (moved.rows[0].moved) {
          throw new HttpProblem(409, 'ALREADY_PAID', `Money has moved against a bill of cycle ${cycleCode}, so the run cannot be reversed.`,
            { details: [{ path: 'cycleCode', message: 'Money has moved against the run' }] });
        }
        // D8: the reversal state; guard_cycle re-checks the posted cycle, the staff grant and the money.
        await tx.execute(sql`
          UPDATE billing_cycle
          SET status = 'reversed', reversal_reason = ${body.reason}, reversed_by = ${actor.userId}, reversed_at = now()
          WHERE cycle_id = ${cycle.cycle_id}`);
        // D6: one negating adj:<n> line per bill over the run's own lines (rent and util:<chargeId>).
        let billCount = 0;
        let reversed = 0n;
        for (const b of bills) {
          const [sums] = (await tx.execute<{ run_centavos: string; n: number }>(sql`
            SELECT coalesce(sum(amount * 100) FILTER (WHERE item_key = 'rent' OR item_key LIKE 'util:%'), 0)::bigint::text AS run_centavos,
                   (count(*) FILTER (WHERE kind = 'adjustment'))::int + 1 AS n
            FROM bill_item WHERE bill_id = ${b.bill_id}`)).rows;
          const runCentavos = BigInt(sums.run_centavos);
          if (runCentavos === 0n) continue;
          await tx.execute(sql`
            INSERT INTO bill_item (bill_id, item_key, kind, description, amount)
            VALUES (${b.bill_id}, ${`adj:${sums.n}`}, 'adjustment', ${`Billing run reversed: ${body.reason}`}, ${money(-runCentavos)})`);
          billCount += 1;
          reversed += runCentavos;
        }
        return {
          result,
          status: 201,
          audit: {
            action: 'BILLING_RUN_REVERSAL', targetType: 'billing_cycle', targetId: cycleCode, propertyId: BigInt(cycle.property_id),
            before: { status: 'posted', reversed: false },
            after: { status: 'reversed', reversed: true, billCount: bills.length, lineCount: billCount, reversedCentavos: Number(reversed), reason: body.reason },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

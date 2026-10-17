// Lintel Ledger deposit settlement and bill adjustment posting (FR-002,
// FR-006, FR-007; BR-TEN-05, BR-BILL-07/10/11, BR-PAY-04; SR-08;
// wire-rules.md "Deposit kind determines direction ... Add corrections as
// audited nonzero adjustments, not edits to posted history"). Both are
// append-only domain mutations under the Idempotency-Key store: admin on any
// property, a landlord on a current grant; the tenancy or bill resolves under
// staff scope in the same statement (404 first).
//
// Deposit settlement (POST /v1/tenancies/{id}/deposit-settlements): the kind
// sets the direction. deposit_hold adds to the held pool; deposit_apply
// credits the named final bill of the same tenancy; refund leaves the pool;
// settlement (amount 0) closes a reconciled pool with status settled. The
// tenancy row is locked, then the bill (deposit_apply), and the pool sums are
// read under those locks before the insert; guard_deposit (migration 004)
// remains the arbiter. A bill that is out of scope is 404; a bill of another
// tenancy or a regular bill is 400 on billNumber. Conservation failures (a
// settled pool, an outflow above the held balance, a settlement of an
// unreconciled pool) are 422 UNPROCESSABLE with rule FR-007; an apply above
// the bill's remaining due is 409 ALREADY_PAID on amountCentavos, the ADR0020
// D5 answer for paying more than the remaining due (app/README.md records both
// choices).
//
// Adjustment (POST /v1/bills/{id}/adjustments): the bill is locked FOR UPDATE
// (migration 014 grants UPDATE(bill_id) for this lock) and one bill_item of
// kind adjustment is appended with item_key adj:<n>, n = the number of
// adjustment lines already on the bill plus one (BR-BILL-07);
// uq_bill_item_key is the arbiter. The signed nonzero amount is the contract
// Adjustment amount; the reason is the line description. Posted lines are
// never edited (BR-BILL-10/11).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { pathCode } from './common.ts';
import { money } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

type DepositBody =
  | { kind: 'deposit_hold' | 'refund'; amountCentavos: number; currency: 'PHP' }
  | { kind: 'deposit_apply'; billNumber: string; amountCentavos: number; currency: 'PHP' }
  | { kind: 'settlement'; amountCentavos: 0; currency: 'PHP' };
interface AdjustmentBody { amountCentavos: number; currency: 'PHP'; reason: string }

const conservation = (detail: string) => new HttpProblem(422, 'UNPROCESSABLE', detail, { rule: 'FR-007' });

export function mountDepositAdjustmentRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/tenancies/{id}/deposit-settlements', async c => {
    const code = pathCode(c, 'id');
    const body = await readBody<DepositBody>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ tenancy_id: string; property_id: string }>(sql`
          SELECT t.tenancy_id::text AS tenancy_id, p.property_id::text AS property_id FROM tenancy t ${TENANCY_SPACE}
          WHERE t.tenancy_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const t = found.rows[0];
        if (!t) throw problems.notFound();
        let billId: string | null = null;
        if (body.kind === 'deposit_apply') {
          const bill = await tx.execute<{ bill_id: string; tenancy_id: string; kind: string }>(sql`
            SELECT bl.bill_id::text AS bill_id, bl.tenancy_id::text AS tenancy_id, bl.kind FROM bill bl
            JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}
            WHERE bl.bill_number = ${body.billNumber} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
          const b = bill.rows[0];
          if (!b) throw problems.notFound();
          if (b.tenancy_id !== t.tenancy_id || b.kind !== 'final') {
            throw problems.invalidInput('A deposit apply credits the final bill of the same tenancy.', [{ path: 'billNumber', message: 'Bill is not the final bill of this tenancy' }]);
          }
          billId = b.bill_id;
        }
        // Lock order: tenancy, then bill (guard_deposit takes the same order).
        await tx.execute(sql`SELECT 1 FROM tenancy WHERE tenancy_id = ${t.tenancy_id} FOR UPDATE`);
        if (billId !== null) await tx.execute(sql`SELECT 1 FROM bill WHERE bill_id = ${billId} FOR UPDATE`);
        const pool = await tx.execute<{ held: string; spent: string; settled: boolean }>(sql`
          SELECT (coalesce(sum(amount) FILTER (WHERE kind = 'deposit_hold'), 0) * 100)::bigint::text AS held,
                 (coalesce(sum(amount) FILTER (WHERE kind IN ('deposit_apply', 'refund')), 0) * 100)::bigint::text AS spent,
                 bool_or(kind = 'settlement') IS TRUE AS settled
          FROM deposit_settlement WHERE tenancy_id = ${t.tenancy_id}`);
        const held = BigInt(pool.rows[0].held);
        const spent = BigInt(pool.rows[0].spent);
        if (pool.rows[0].settled) throw conservation('The deposit pool of this tenancy is already settled.');
        const amount = BigInt(body.amountCentavos);
        if ((body.kind === 'deposit_apply' || body.kind === 'refund') && amount > held - spent) {
          throw conservation('The deposit outflow exceeds the held balance.');
        }
        if (body.kind === 'settlement' && held !== spent) throw conservation('The deposit pool is not reconciled: held and applied plus refunded differ.');
        if (billId !== null) {
          const due = await tx.execute<{ due: string }>(sql`
            SELECT ((coalesce((SELECT sum(amount) FROM bill_item WHERE bill_id = ${billId}), 0)
                   - coalesce((SELECT sum(amount) FROM payment WHERE bill_id = ${billId}), 0)
                   - coalesce((SELECT sum(amount) FROM deposit_settlement WHERE bill_id = ${billId} AND kind = 'deposit_apply'), 0)) * 100)::bigint::text AS due`);
          if (amount > BigInt(due.rows[0].due)) {
            throw new HttpProblem(409, 'ALREADY_PAID', 'The apply exceeds the remaining due of the final bill.', { details: [{ path: 'amountCentavos', message: 'Exceeds the remaining due' }] });
          }
        }
        const status = body.kind === 'settlement' ? 'settled' : 'open';
        await tx.execute(sql`
          INSERT INTO deposit_settlement (tenancy_id, bill_id, amount, kind, status)
          VALUES (${t.tenancy_id}, ${billId}, ${money(body.amountCentavos)}, ${body.kind}, ${status})`);
        return {
          result: { resultId: code, resource: 'deposit_settlement', code: 'POSTED' },
          status: 201,
          audit: {
            action: 'DEPOSIT_SETTLEMENT', targetType: 'tenancy', targetId: code, propertyId: BigInt(t.property_id),
            before: { heldCentavos: Number(held), appliedOrRefundedCentavos: Number(spent) },
            after: { ...body, status },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/bills/{id}/adjustments', async c => {
    const billNumber = pathCode(c, 'id');
    const body = await readBody<AdjustmentBody>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ bill_id: string; property_id: string }>(sql`
          SELECT bl.bill_id::text AS bill_id, p.property_id::text AS property_id FROM bill bl
          JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}
          WHERE bl.bill_number = ${billNumber} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const b = found.rows[0];
        if (!b) throw problems.notFound();
        await tx.execute(sql`SELECT 1 FROM bill WHERE bill_id = ${b.bill_id} FOR UPDATE`);
        const n = await tx.execute<{ n: number }>(sql`
          SELECT count(*)::int + 1 AS n FROM bill_item WHERE bill_id = ${b.bill_id} AND kind = 'adjustment'`);
        const itemKey = `adj:${n.rows[0].n}`;
        await tx.execute(sql`
          INSERT INTO bill_item (bill_id, item_key, kind, description, amount)
          VALUES (${b.bill_id}, ${itemKey}, 'adjustment', ${body.reason}, ${money(body.amountCentavos)})`);
        return {
          result: { resultId: `${billNumber}/${itemKey}`, resource: 'bill_item', code: 'POSTED' },
          status: 201,
          audit: {
            action: 'BILL_ADJUSTMENT', targetType: 'bill', targetId: billNumber, propertyId: BigInt(b.property_id),
            before: null, after: { billNumber, itemKey, amountCentavos: body.amountCentavos, currency: body.currency, reason: body.reason },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

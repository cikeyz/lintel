// Lintel Ledger payment create (POST /v1/payments; FR-003, FR-024; UC-03;
// BR-PAY-01/02/03/06; ADR0020 D5 as amended by ADR0021; wire-rules.md 1.3.0
// Payments and Rulings applied in 1.3.0). A domain mutation under the
// Idempotency-Key store: admin on any property, a landlord on a current grant
// of the bill's property.
//
// Order of answers: role 403 and body 400 (core guards), the bill resolved
// under scope through tenancy -> space leg (unknown or out of scope is the same
// 404), then a duplicate transactionReference 409 DUPLICATE_RESOURCE (contract
// 1.1.0; answered before any amount handling, ADR0021). The bill row is locked
// FOR UPDATE before the sums are read (BR-PAY-03), so concurrent payments
// serialize and the second writer sees the first. ADR0021: an amount above the
// remaining due (v_bill_paid.balance: billed minus payments plus credit
// forwarded minus deposit_apply minus credit applied), including any payment
// on a fully paid bill, is accepted: the payment keeps the full amount and the
// migration 015 trigger stores the excess as payment_credit and offers it to
// the tenancy's later bills (oldest credit first, each up to its due). The
// insert runs in a savepoint: uq_payment_transaction_reference is the final
// arbiter for a concurrent duplicate reference (409 DUPLICATE_RESOURCE).
//
// NFR-SEC-005 publishes 30/min for payments/tenancy/rules; the bucket is hit
// per authenticated user before the body is read (the users/grants bucket
// precedent). Only this route uses it so far (app/README.md gaps).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { RATE_LIMITS } from '../core/rate-limit.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { money } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

interface CreatePayment {
  billNumber: string; transactionReference: string; amountCentavos: number; currency: 'PHP';
  paymentMethod: 'cash' | 'gcash' | 'maya' | 'bank_transfer' | 'check' | 'other'; officialReceiptNumber?: string | null;
}

const duplicateReference = () => problems.duplicate('transactionReference', 'A payment with this transaction reference already exists.');

function pgError(error: unknown): { code?: string; constraint?: string; message?: string } | null {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; constraint?: string; message?: string };
    if (typeof pg.code === 'string' && /^[0-9A-Z]{5}$/.test(pg.code)) return pg;
  }
  return null;
}

export function mountPaymentWriteRoutes(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/payments', async c => {
    const actor = c.get('actor');
    const bucket = deps.limiter.hit('writes', actor.userId, RATE_LIMITS.writes);
    if (!bucket.ok) throw problems.rateLimited(bucket.retryAfterSeconds);
    const body = await readBody<CreatePayment>(c);
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ bill_id: string; property_id: string }>(sql`
          SELECT bl.bill_id::text AS bill_id, p.property_id::text AS property_id
          FROM bill bl JOIN tenancy t ON t.tenancy_id = bl.tenancy_id ${TENANCY_SPACE}
          WHERE bl.bill_number = ${body.billNumber} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const bill = found.rows[0];
        if (!bill) throw problems.notFound();
        // BR-PAY-03: lock the bill, then recompute due and credits as SUMs.
        await tx.execute(sql`SELECT 1 FROM bill WHERE bill_id = ${bill.bill_id} FOR UPDATE`);
        const taken = await tx.execute(sql`SELECT 1 FROM payment WHERE transaction_reference = ${body.transactionReference}`);
        if (taken.rows.length) throw duplicateReference();
        const before = await tx.execute<{ remaining_centavos: string }>(sql`
          SELECT (balance * 100)::bigint::text AS remaining_centavos FROM v_bill_paid WHERE bill_id = ${bill.bill_id}`);
        const remaining = BigInt(before.rows[0].remaining_centavos);
        let paymentId: string;
        try {
          const inserted = await tx.transaction(async sp => sp.execute<{ payment_id: string }>(sql`
            INSERT INTO payment (bill_id, amount, transaction_reference, official_receipt_number, payment_method)
            VALUES (${bill.bill_id}, ${money(body.amountCentavos)}, ${body.transactionReference}, ${body.officialReceiptNumber ?? null}, ${body.paymentMethod})
            RETURNING payment_id::text AS payment_id`));
          paymentId = inserted.rows[0].payment_id;
        } catch (error) {
          const pg = pgError(error);
          if (pg?.code === '23505' && pg.constraint === 'uq_payment_transaction_reference') throw duplicateReference();
          throw error;
        }
        // ADR0021: the trigger stored the part above the remaining due as credit.
        const after = await tx.execute<{ credit_centavos: string; remaining_centavos: string }>(sql`
          SELECT coalesce((SELECT (amount * 100)::bigint FROM payment_credit WHERE payment_id = ${paymentId}), 0)::text AS credit_centavos,
                 (SELECT (balance * 100)::bigint FROM v_bill_paid WHERE bill_id = ${bill.bill_id})::text AS remaining_centavos`);
        const credit = Number(after.rows[0].credit_centavos);
        return {
          result: { resultId: body.transactionReference, resource: 'payment', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'PAYMENT_CREATE', targetType: 'payment', targetId: body.transactionReference, propertyId: BigInt(bill.property_id),
            before: null,
            after: { billNumber: body.billNumber, transactionReference: body.transactionReference, amountCentavos: body.amountCentavos, currency: body.currency,
              remainingBeforeCentavos: Number(remaining), remainingAfterCentavos: Number(after.rows[0].remaining_centavos), creditCentavos: credit },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

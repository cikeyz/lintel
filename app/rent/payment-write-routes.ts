// Lintel Ledger payment create (POST /v1/payments; FR-003, FR-024; UC-03;
// BR-PAY-01/02/03; ADR0020 D5; wire-rules.md 1.2.0 Payments). A domain
// mutation under the Idempotency-Key store: admin on any property, a landlord
// on a current grant of the bill's property.
//
// Order of answers: role 403 and body 400 (core guards), the bill resolved
// under scope through tenancy -> space leg (unknown or out of scope is the same
// 404), a duplicate transactionReference 409 DUPLICATE_RESOURCE (contract
// 1.1.0; answered before the amount check per ADR0020 D5), then an amount above
// the remaining due (billed minus payments minus deposit_apply, including any
// payment on a fully paid bill) 409 ALREADY_PAID with details path
// amountCentavos and zero writes. The bill row is locked FOR UPDATE before the
// sums are read (BR-PAY-03), so concurrent payments serialize and the second
// writer sees the first. The insert runs in a savepoint: uq_payment_transaction_reference
// is the final arbiter for a concurrent duplicate reference (409
// DUPLICATE_RESOURCE) and guard_payment (migration 004) for the amount (409
// ALREADY_PAID). Credit forward (BR-PAY-06) is deferred by ADR0020 D5.
//
// NFR-SEC-005 publishes 30/min for payments/tenancy/rules; the bucket is hit
// per authenticated user before the body is read (the users/grants bucket
// precedent). Only this route uses it so far (app/README.md gaps).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { RATE_LIMITS } from '../core/rate-limit.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { money } from './space-ref.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

interface CreatePayment { billNumber: string; transactionReference: string; amountCentavos: number; currency: 'PHP' }

const alreadyPaid = () => new HttpProblem(409, 'ALREADY_PAID',
  'The payment is larger than the remaining due of the bill.', { details: [{ path: 'amountCentavos', message: 'Exceeds the remaining due' }] });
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
        const sums = await tx.execute<{ remaining_centavos: string }>(sql`
          SELECT ((coalesce((SELECT sum(amount) FROM bill_item WHERE bill_id = ${bill.bill_id}), 0)
                 - coalesce((SELECT sum(amount) FROM payment WHERE bill_id = ${bill.bill_id}), 0)
                 - coalesce((SELECT sum(amount) FROM deposit_settlement WHERE bill_id = ${bill.bill_id} AND kind = 'deposit_apply'), 0)) * 100)::bigint::text
                 AS remaining_centavos`);
        const remaining = BigInt(sums.rows[0].remaining_centavos);
        if (BigInt(body.amountCentavos) > remaining) throw alreadyPaid();
        try {
          await tx.transaction(async sp => sp.execute(sql`
            INSERT INTO payment (bill_id, amount, transaction_reference)
            VALUES (${bill.bill_id}, ${money(body.amountCentavos)}, ${body.transactionReference})`));
        } catch (error) {
          const pg = pgError(error);
          if (pg?.code === '23505' && pg.constraint === 'uq_payment_transaction_reference') throw duplicateReference();
          if (pg?.code === '23514' && pg.message?.startsWith('FR-003 payment exceeds remaining due')) throw alreadyPaid();
          throw error;
        }
        return {
          result: { resultId: body.transactionReference, resource: 'payment', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'PAYMENT_CREATE', targetType: 'payment', targetId: body.transactionReference, propertyId: BigInt(bill.property_id),
            before: null,
            after: { billNumber: body.billNumber, transactionReference: body.transactionReference, amountCentavos: body.amountCentavos, currency: body.currency,
              remainingBeforeCentavos: Number(remaining), remainingAfterCentavos: Number(remaining - BigInt(body.amountCentavos)) },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

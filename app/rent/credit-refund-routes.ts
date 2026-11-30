// Lintel Ledger credit refunds (FR-003, FR-005, FR-007, FR-008, FR-024; BR-PAY-06;
// ADR0022; contract 1.4.0 and 1.5.0 wire-rules.md "Rulings applied in 1.4.0" and
// "in 1.5.0"; migration 016).
// Leftover credit at move-out is the tenant's: the database offsets it against
// the tenancy's unpaid bills at close (ADR0022 D2) and, once the ended
// tenancy's deposit pool carries its settlement marker, records what is left
// as a credit_refund owed (D4). These routes read the refunds and record the
// payout (D5); neither computes money: v_credit_refund derives owed or paid.
//
// GET /v1/tenancies/{id}/credit-refunds (contract 1.5.0, property_or_self): staff
// resolve the tenancy through its property under current grants; a tenant-role
// account resolves it only among the tenancies of its own tenant record (the
// security matrix row "Read statements/balance: own tenancy only"). An unknown,
// out-of-scope or other tenant's tenancy is the same 404, answered first.
// Refunds page in creation order (created_at, refund_id); owed and paid alike.
//
// POST /v1/credit-refunds/{id}/payout: the refund resolves by refundCode under
// staff scope in the same statement (404 first); then a transactionReference
// already used by a refund payout is 409 DUPLICATE_RESOURCE (answered before
// the paid check, the ADR0021 order for payments) and a paid refund is 409
// ALREADY_PAID. The insert runs in a savepoint so a concurrent writer that
// wins uq_credit_refund_payout_reference or pk_credit_refund_payout maps to the
// same two answers. recorded_by is the caller; guard_credit_refund_payout
// re-checks the staff grant in the database. resultId is the refundCode,
// resource credit_refund_payout, code POSTED (201). Audit CREDIT_REFUND_PAYOUT
// on the refund with the owed amount before and the reference after.
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readBody, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';
import { centavos, scopedTenancyId, TENANCY_SPACE } from './tenancy-routes.ts';

interface CreditRefundPayout { transactionReference: string }

const duplicateReference = () => problems.duplicate('transactionReference', 'A refund payout with this transaction reference already exists.');
const alreadyPaid = () => new HttpProblem(409, 'ALREADY_PAID', 'This refund is already paid out.');

/** The tenancy a caller may read refunds of: staff by property scope, a tenant only its own (404 otherwise). */
async function readableTenancyId(deps: Deps, actor: Actor, code: string): Promise<string> {
  if (actor.role !== 'tenant') return scopedTenancyId(deps, actor, code);
  if (actor.tenantId === null) throw problems.notFound();
  const own = await deps.database.db.execute<{ tenancy_id: string }>(sql`
    SELECT t.tenancy_id::text AS tenancy_id FROM tenancy t WHERE t.tenancy_code = ${code} AND t.tenant_id = ${String(actor.tenantId)}`);
  if (!own.rows[0]) throw problems.notFound();
  return own.rows[0].tenancy_id;
}

function pgError(error: unknown): { code?: string; constraint?: string } | null {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; constraint?: string };
    if (typeof pg.code === 'string' && /^[0-9A-Z]{5}$/.test(pg.code)) return pg;
  }
  return null;
}

export function mountCreditRefundRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/tenancies/{id}/credit-refunds', async c => {
    const code = pathCode(c, 'id');
    const q = readQuery<PageQuery>(c);
    const tenancyId = await readableTenancyId(deps, c.get('actor'), code);
    const rows = await db.execute<{ refund_code: string; amount_centavos: string; status: 'owed' | 'paid'; transaction_reference: string | null; paid_at: string | null; created_at: string }>(sql`
      SELECT r.refund_code, ${centavos(sql`r.amount`)} AS amount_centavos, r.status, r.transaction_reference,
             CASE WHEN r.paid_at IS NULL THEN NULL ELSE ${iso(sql`r.paid_at`)} END AS paid_at, ${iso(sql`r.created_at`)} AS created_at
      FROM v_credit_refund r WHERE r.tenancy_id = ${tenancyId}
      ORDER BY r.created_at, r.refund_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM credit_refund WHERE tenancy_id = ${tenancyId}`)).rows[0].n);
    const items = rows.rows.map(r => ({
      refundCode: r.refund_code, tenancyCode: code, amountCentavos: Number(r.amount_centavos), currency: 'PHP', status: r.status,
      transactionReference: r.transaction_reference, paidAt: r.paid_at, createdAt: r.created_at,
    }));
    return respond(c, { items, page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total));
  });

  mount(app, deps, 'POST', '/v1/credit-refunds/{id}/payout', async c => {
    const refundCode = pathCode(c, 'id');
    const body = await readBody<CreditRefundPayout>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ refund_id: string; tenancy_code: string; amount_centavos: string; property_id: string }>(sql`
          SELECT cr.refund_id::text AS refund_id, t.tenancy_code, ${centavos(sql`cr.amount`)} AS amount_centavos, p.property_id::text AS property_id
          FROM credit_refund cr JOIN tenancy t ON t.tenancy_id = cr.tenancy_id ${TENANCY_SPACE}
          WHERE cr.refund_code = ${refundCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
        const refund = found.rows[0];
        if (!refund) throw problems.notFound();
        const taken = await tx.execute(sql`SELECT 1 FROM credit_refund WHERE transaction_reference = ${body.transactionReference}`);
        if (taken.rows.length) throw duplicateReference();
        const paid = await tx.execute(sql`SELECT 1 FROM credit_refund WHERE refund_id = ${refund.refund_id} AND status = 'paid'`);
        if (paid.rows.length) throw alreadyPaid();
        try {
          await tx.transaction(async sp => sp.execute(sql`
            UPDATE credit_refund
            SET status = 'paid', transaction_reference = ${body.transactionReference}, paid_at = now(), payout_recorded_by = ${actor.userId}
            WHERE refund_id = ${refund.refund_id}`));
        } catch (error) {
          const pg = pgError(error);
          if (pg?.code === '23505' && (pg.constraint === 'uq_credit_refund_payout_reference' || pg.constraint === 'uq_credit_refund_tx_ref')) throw duplicateReference();
          if (pg?.code === '55000') throw alreadyPaid();
          throw error;
        }
        const amountCentavos = Number(refund.amount_centavos);
        return {
          result: { resultId: refundCode, resource: 'credit_refund_payout', code: 'POSTED' },
          status: 201,
          audit: {
            action: 'CREDIT_REFUND_PAYOUT', targetType: 'credit_refund', targetId: refundCode, propertyId: BigInt(refund.property_id),
            before: { refundCode, tenancyCode: refund.tenancy_code, amountCentavos, status: 'owed' },
            after: { refundCode, tenancyCode: refund.tenancy_code, amountCentavos, status: 'paid', transactionReference: body.transactionReference },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}

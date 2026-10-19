// HTTP domain-mutation idempotency (FR-024, SR-27, NFR-IDEM-002/003,
// wire-rules.md). Replay facts live in audit_log.meta.idempotency and are
// arbitrated by the partial unique index uq_audit_domain_idempotency.
//
// Callers authenticate, authorize and re-check current scope before calling
// runIdempotent; a failed check therefore never reaches the replay store and
// never becomes a cached mutation.
import { sql } from 'drizzle-orm';
import type { Database, Executor, Tx } from './db.ts';
import { canonicalJson, sha256Hex } from './crypto.ts';
import { writeAudit, type AuditEntry, type IdempotencyFact } from './audit.ts';
import { problems } from './problem.ts';
import type { Actor } from './scope.ts';

export interface MinimalResult {
  resultId: string;
  resource: string;
  code: 'CREATED' | 'UPDATED' | 'POSTED' | 'CLOSED';
}

export interface MutationOutcome {
  result: MinimalResult;
  status: 200 | 201;
  /** Audit facts for the business write; the replay fact is attached here. */
  audit: Omit<AuditEntry, 'actorType' | 'actorId' | 'actorRole' | 'sessionId' | 'idempotency'>;
}

/**
 * A zero-write answer from inside the transaction (ADR0027 D3: a run on an
 * already-posted billing cycle). It returns 200 with the given result and
 * writes neither an audit row nor a replay fact, so the same key answers the
 * same way again.
 */
export interface ExistingOutcome {
  existing: MinimalResult;
}

export type IdempotentResponse =
  | { status: 200 | 201; body: MinimalResult }
  | { status: 200; body: { resultId: string; resource: string; code: 'DUPLICATE_IGNORED' } };

export const UQ_DOMAIN_KEY = 'uq_audit_domain_idempotency';

export function canonicalRoute(method: string, path: string): string {
  return `${method.toUpperCase()} ${path}`;
}

export function requestDigest(route: string, body: unknown): string {
  return sha256Hex(canonicalJson({ route, body: body ?? null }));
}

async function lookup(executor: Executor, actorId: string, route: string, keyHash: string): Promise<IdempotencyFact | null> {
  const rows = await executor.execute<{ fact: IdempotencyFact }>(sql`
    SELECT meta->'idempotency' AS fact FROM audit_log
    WHERE meta ? 'idempotency' AND actor_id = ${actorId}
      AND meta->'idempotency'->>'route' = ${route} AND meta->'idempotency'->>'key_hash' = ${keyHash}`);
  return rows.rows[0]?.fact ?? null;
}

function replay(fact: IdempotencyFact, digest: string): IdempotentResponse {
  if (fact.request_digest !== digest) throw problems.keyReuse();
  return { status: 200, body: { resultId: fact.result.resultId, resource: fact.result.resource, code: 'DUPLICATE_IGNORED' } };
}

function isDomainKeyConflict(error: unknown): boolean {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; constraint?: string };
    if (pg.code === '23505' && pg.constraint === UQ_DOMAIN_KEY) return true;
  }
  return false;
}

export async function runIdempotent(database: Database, input: {
  actor: Actor; method: string; path: string; key: string; body: unknown; execute: (tx: Tx) => Promise<MutationOutcome | ExistingOutcome>;
}): Promise<IdempotentResponse> {
  const route = canonicalRoute(input.method, input.path);
  const keyHash = sha256Hex(input.key);
  const digest = requestDigest(route, input.body);
  const prior = await lookup(database.db, input.actor.userId, route, keyHash);
  if (prior) return replay(prior, digest);
  try {
    return await database.db.transaction(async tx => {
      // Serialize attempts that share actor, route and key: a concurrent twin
      // waits here, then sees the committed fact instead of racing the business
      // writes. The partial unique index remains the arbiter of last resort.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`${input.actor.userId} ${route} ${keyHash}`}, 0))`);
      const raced = await lookup(tx, input.actor.userId, route, keyHash);
      if (raced) return replay(raced, digest);
      const outcome = await input.execute(tx);
      if ('existing' in outcome) return { status: 200, body: outcome.existing };
      await writeAudit(tx, {
        ...outcome.audit,
        actorType: 'user', actorId: input.actor.userId, actorRole: input.actor.role, sessionId: input.actor.sessionId,
        idempotency: { route, key_hash: keyHash, request_digest: digest, result: outcome.result },
      });
      return { status: outcome.status, body: outcome.result };
    });
  } catch (error) {
    // A concurrent writer committed the same key first: every business write of
    // this attempt rolled back with the transaction; answer from the winner.
    if (!isDomainKeyConflict(error)) throw error;
    const winner = await lookup(database.db, input.actor.userId, route, keyHash);
    if (!winner) throw error;
    return replay(winner, digest);
  }
}

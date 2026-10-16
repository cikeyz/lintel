// Append-only audit writer with redaction (BR-AUTH-15, NFR-SEC-007,
// security-privacy.md). The app role holds INSERT/SELECT only on audit_log;
// this module never updates or deletes a row.
import { audit_log } from '../../db/schema.ts';
import type { Executor } from './db.ts';

export const REDACTED = '[REDACTED]';

// Credential, session and secret material (keys are compared case-insensitively
// with separators removed) plus personal contact fields, which are never copied
// into audit snapshots in full.
const SENSITIVE_KEY = /pass(word)?|token|cookie|authorization|secret|csrf|phc|salt|session(id)?key/i;
const PERSONAL_KEYS = new Set(['email', 'fullname', 'contactphone', 'contactemail', 'phone', 'ip', 'ipaddress', 'useragent']);

function sensitive(key: string): boolean {
  const flat = key.replace(/[-_\s]/g, '').toLowerCase();
  return SENSITIVE_KEY.test(flat) || PERSONAL_KEYS.has(flat);
}

/** Deep copy with every sensitive key's value replaced. Arrays and nesting are walked. */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = sensitive(k) ? REDACTED : redact(v);
  }
  return out;
}

export interface IdempotencyFact {
  route: string;
  key_hash: string;
  request_digest: string;
  result: { resultId: string; resource: string; code: string };
}

export interface AuditEntry {
  actorType: 'user' | 'system';
  actorId: string | null;
  actorRole?: string | null;
  sessionId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  propertyId?: bigint | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipHash?: string | null;
  meta?: Record<string, unknown>;
  /** Domain replay fact (SR-27); digests and minimal result IDs only. */
  idempotency?: IdempotencyFact;
}

export async function writeAudit(executor: Executor, entry: AuditEntry): Promise<bigint> {
  const meta = redact(entry.meta ?? {}) as Record<string, unknown>;
  if (entry.idempotency) meta.idempotency = entry.idempotency;
  const [row] = await executor.insert(audit_log).values({
    actor_type: entry.actorType,
    actor_id: entry.actorId,
    actor_role: entry.actorRole ?? null,
    session_id: entry.sessionId ?? null,
    action: entry.action,
    target_type: entry.targetType ?? null,
    target_id: entry.targetId ?? null,
    property_id: entry.propertyId ?? null,
    before_row: entry.before ? redact(entry.before) : null,
    after_row: entry.after ? redact(entry.after) : null,
    ip_hash: entry.ipHash ?? null,
    meta,
  }).returning({ id: audit_log.id });
  return BigInt(row.id);
}

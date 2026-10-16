// Token, digest and fingerprint primitives (BR-AUTH-11, BR-AUTH-14, SR-27).
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_TOKEN_PREFIX = 'rt_s_';

/** Raw session token: rt_s_ + base64url(32 random bytes). Returned once. */
export function newSessionToken(): string {
  return SESSION_TOKEN_PREFIX + randomBytes(32).toString('base64url');
}

/** Raw admin reset token (BR-AUTH-10): base64url(32 random bytes), 256 bits. Returned once; only its SHA-256 hex is stored. */
export function newResetToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sha256(value: string | Buffer): Buffer {
  return createHash('sha256').update(value).digest();
}

export function sha256Hex(value: string | Buffer): string {
  return sha256(value).toString('hex');
}

/**
 * Session-bound CSRF token. It is derived from the raw session token with the
 * environment SESSION_SECRET, so GET /v1/auth/me can return it without the
 * server storing the raw value or mutating on a GET; only its SHA-256 is stored.
 */
export function csrfTokenFor(sessionToken: string, secret: Buffer): string {
  return createHmac('sha256', secret).update('lintel-csrf\u0000').update(sessionToken).digest('base64url');
}

export function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Keyed IP fingerprint; the raw address is never stored (IP_HASH_SALT). */
export function ipFingerprint(ip: string | null, salt: string): string | null {
  return ip ? createHmac('sha256', salt).update(ip).digest('hex') : null;
}

/** Canonical JSON: object keys sorted recursively, so equal bodies digest equally. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}

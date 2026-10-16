// Shared helpers for Lintel Ledger reads (wire-rules.md): public-code path
// parameters, UTC ISO timestamps and offset paging. Legacy parameter names
// carry the public code of the identified resource, never a BIGINT row key.
import { sql, type SQL } from 'drizzle-orm';
import type { Context } from 'hono';
import { schemas } from '../../contracts/zod/index.ts';
import type { Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';

/** Format a timestamptz expression as the contract DateTime (UTC, milliseconds, Z). */
export function iso(expr: SQL): SQL {
  return sql`to_char((${expr}) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
}

/** Read a public-code path parameter; a malformed code is 400 before any lookup. */
export function pathCode(c: Context<Env>, name: string): string {
  const parsed = schemas.PublicCode.safeParse(c.req.param(name));
  if (!parsed.success) throw problems.invalidInput('The path code is not a public code.', [{ path: name, message: 'Invalid public code' }]);
  return parsed.data as string;
}

export interface PageQuery { page: number; limit: number }

export function pageSql(q: PageQuery): SQL {
  return sql`LIMIT ${q.limit} OFFSET ${(q.page - 1) * q.limit}`;
}

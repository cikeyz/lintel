// Lintel Ledger property reads (FR-001, FR-008; BR-AUTH-02/03/04; SR-10;
// wire-rules.md). Admin sees every property, a landlord only current grants;
// the staff predicate runs in the same statement as the read. The legacy {id}
// path parameter carries the public property code. An out-of-scope or unknown
// code is the same 404 with no fields.
import { sql } from 'drizzle-orm';
import type { Context, Hono } from 'hono';
import { schemas } from '../../contracts/zod/index.ts';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';

interface ScopedQuery { page: number; limit: number; propertyCode?: string }

const ISO = `'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'`;
type PropertyRow = { property_code: string; property_name: string; address_line: string; city: string; created_at: string };
const dto = (r: PropertyRow) => ({ propertyCode: r.property_code, propertyName: r.property_name, addressLine: r.address_line, city: r.city, createdAt: r.created_at });

function pathCode(c: Context<Env>): string {
  const parsed = schemas.PublicCode.safeParse(c.req.param('id'));
  if (!parsed.success) throw problems.invalidInput('The property code is not a public code.', [{ path: 'id', message: 'Invalid public code' }]);
  return parsed.data as string;
}

export function mountPropertyRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/properties', async c => {
    const q = readQuery<ScopedQuery>(c);
    const actor = c.get('actor');
    const filter = q.propertyCode === undefined ? sql`TRUE` : sql`p.property_code = ${q.propertyCode}`;
    const where = sql`${staffPropertyPredicate(actor, sql`p.property_id`)} AND ${filter}`;
    const rows = await db.execute<PropertyRow>(sql`
      SELECT p.property_code, p.property_name, p.address_line, p.city,
             to_char(p.created_at AT TIME ZONE 'UTC', ${sql.raw(ISO)}) AS created_at
      FROM property p WHERE ${where}
      ORDER BY p.created_at, p.property_id
      LIMIT ${q.limit} OFFSET ${(q.page - 1) * q.limit}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM property p WHERE ${where}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(dto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode }));
  });

  mount(app, deps, 'GET', '/v1/properties/{id}', async c => {
    const code = pathCode(c);
    const rows = await db.execute<PropertyRow>(sql`
      SELECT p.property_code, p.property_name, p.address_line, p.city,
             to_char(p.created_at AT TIME ZONE 'UTC', ${sql.raw(ISO)}) AS created_at
      FROM property p
      WHERE p.property_code = ${code} AND ${staffPropertyPredicate(c.get('actor'), sql`p.property_id`)}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, dto(rows.rows[0]));
  });
}

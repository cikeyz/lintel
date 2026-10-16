// Lintel Ledger property reads (FR-001, FR-008; BR-AUTH-02/03/04; SR-10;
// wire-rules.md). Admin sees every property, a landlord only current grants;
// the staff predicate runs in the same statement as the read. The legacy {id}
// path parameter carries the public property code. An out-of-scope or unknown
// code is the same 404 with no fields.
//
// Property create (admin only, FR-001) and patch (admin any, landlord on a
// current grant) are domain mutations under the Idempotency-Key store. A
// duplicate property code is 409 DUPLICATE_RESOURCE naming propertyCode
// (contract 1.1.0, CK ruling 2026-10-17); uq_property_code is the arbiter.
// PatchProperty carries no propertyCode in contract 1.1.0, so a patch cannot
// collide on the code (app/README.md, Gaps).
import { sql } from 'drizzle-orm';
import type { Context, Hono } from 'hono';
import { schemas } from '../../contracts/zod/index.ts';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readBody, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';

interface ScopedQuery { page: number; limit: number; propertyCode?: string }
interface CreateProperty { propertyCode: string; propertyName: string; addressLine: string; city: string }
interface PatchProperty { propertyName?: string; addressLine?: string; city?: string }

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

  mount(app, deps, 'POST', '/v1/properties', async c => {
    const body = await readBody<CreateProperty>(c);
    const out = await runIdempotent(deps.database, {
      actor: c.get('actor'), method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const inserted = await tx.execute<{ property_id: string }>(sql`
          INSERT INTO property (property_code, property_name, address_line, city)
          VALUES (${body.propertyCode}, ${body.propertyName}, ${body.addressLine}, ${body.city})
          ON CONFLICT (property_code) DO NOTHING RETURNING property_id::text AS property_id`);
        if (!inserted.rows[0]) throw problems.duplicate('propertyCode', 'A property with this code already exists.');
        const propertyId = BigInt(inserted.rows[0].property_id);
        return {
          result: { resultId: body.propertyCode, resource: 'property', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'PROPERTY_CREATE', targetType: 'property', targetId: body.propertyCode, propertyId,
            before: null, after: { propertyCode: body.propertyCode, propertyName: body.propertyName, addressLine: body.addressLine, city: body.city },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/properties/{id}', async c => {
    const code = pathCode(c);
    const body = await readBody<PatchProperty>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        // Scope predicate in the same statement as the locking read (BR-AUTH-03).
        const found = await tx.execute<{ property_id: string; property_name: string; address_line: string; city: string }>(sql`
          SELECT p.property_id::text AS property_id, p.property_name, p.address_line, p.city FROM property p
          WHERE p.property_code = ${code} AND ${staffPropertyPredicate(actor, sql`p.property_id`)} FOR UPDATE`);
        const current = found.rows[0];
        if (!current) throw problems.notFound();
        const next = {
          propertyName: body.propertyName ?? current.property_name,
          addressLine: body.addressLine ?? current.address_line,
          city: body.city ?? current.city,
        };
        if (next.propertyName === current.property_name && next.addressLine === current.address_line && next.city === current.city) {
          // wire-rules.md: a patch with no meaningful change fails validation.
          throw problems.invalidInput('The patch does not change the property.');
        }
        await tx.execute(sql`
          UPDATE property SET property_name = ${next.propertyName}, address_line = ${next.addressLine}, city = ${next.city}, updated_at = now()
          WHERE property_id = ${BigInt(current.property_id)}`);
        return {
          result: { resultId: code, resource: 'property', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'PROPERTY_UPDATE', targetType: 'property', targetId: code, propertyId: BigInt(current.property_id),
            before: { propertyName: current.property_name, addressLine: current.address_line, city: current.city }, after: next,
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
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

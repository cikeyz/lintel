// Lintel Ledger tenant reads (FR-002, FR-008; SR-33; BR-TEN-07; BR-AUTH-02/03;
// wire-rules.md). SR-33: staff tenant reads require the tenant's registration
// property or a linked tenancy in the caller's current grant scope; a
// tenant-role account reads only its own tenant record through
// app_user.tenant_id. The predicate runs in the same statement as the read.
// The legacy {id} parameter carries the public tenant code. An out-of-scope or
// unknown tenant is the same 404 with no fields.
import { sql, type SQL } from 'drizzle-orm';
import type { Hono } from 'hono';
import { pageHeaders } from '../core/admin-routes.ts';
import { mount, readQuery, respond, type Deps, type Env } from '../core/http.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { iso, pageSql, pathCode, type PageQuery } from './common.ts';
import { TENANCY_SPACE } from './tenancy-routes.ts';

type ScopedQuery = PageQuery & { propertyCode?: string };
type TenantRow = { tenant_code: string; registration_property_code: string; full_name: string; contact_phone: string | null; contact_email: string | null; created_at: string };

/**
 * SR-33 tenant predicate over tenant row tn: the registration property or a
 * linked tenancy's property satisfies `property` (a predicate over a
 * property_id expression).
 */
function tenantVia(property: (propertyId: SQL) => SQL): SQL {
  return sql`(${property(sql`tn.registration_property_id`)} OR EXISTS (
    SELECT 1 FROM tenancy t ${TENANCY_SPACE} WHERE t.tenant_id = tn.tenant_id AND ${property(sql`p.property_id`)}))`;
}

export function tenantScope(actor: Actor): SQL {
  if (actor.role === 'tenant') return actor.tenantId === null ? sql`FALSE` : sql`tn.tenant_id = ${actor.tenantId}`;
  if (actor.role === 'admin') return sql`TRUE`;
  return tenantVia(id => staffPropertyPredicate(actor, id));
}

const select = sql`
  SELECT tn.tenant_code, rp.property_code AS registration_property_code, tn.full_name, tn.contact_phone,
         tn.contact_email::text AS contact_email, ${iso(sql`tn.created_at`)} AS created_at
  FROM tenant tn JOIN property rp ON rp.property_id = tn.registration_property_id`;

const dto = (r: TenantRow) => ({
  tenantCode: r.tenant_code, registrationPropertyCode: r.registration_property_code, fullName: r.full_name,
  contactPhone: r.contact_phone, contactEmail: r.contact_email, createdAt: r.created_at,
});

export function mountTenantRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;

  mount(app, deps, 'GET', '/v1/tenants', async c => {
    const q = readQuery<ScopedQuery>(c);
    const filters = [tenantScope(c.get('actor'))];
    // The propertyCode filter narrows to tenants that the same SR-33 rule ties
    // to that one property, applied after scope.
    if (q.propertyCode !== undefined) {
      const code = q.propertyCode;
      filters.push(tenantVia(id => sql`${id} = (SELECT property_id FROM property WHERE property_code = ${code})`));
    }
    const where = sql.join(filters, sql` AND `);
    const rows = await db.execute<TenantRow>(sql`${select} WHERE ${where} ORDER BY tn.created_at, tn.tenant_id ${pageSql(q)}`);
    const total = Number((await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM tenant tn WHERE ${where}`)).rows[0].n);
    return respond(c, { items: rows.rows.map(dto), page: q.page, limit: q.limit, total }, 200, pageHeaders(c.req.path, q, total, { propertyCode: q.propertyCode }));
  });

  mount(app, deps, 'GET', '/v1/tenants/{id}', async c => {
    const code = pathCode(c, 'id');
    const rows = await db.execute<TenantRow>(sql`${select} WHERE tn.tenant_code = ${code} AND ${tenantScope(c.get('actor'))}`);
    if (!rows.rows[0]) throw problems.notFound();
    return respond(c, dto(rows.rows[0]));
  });
}

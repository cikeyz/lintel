// Authenticated actor and current property scope (FR-008, BR-AUTH-02/03,
// SR-10). Scope always comes from current grants or the tenant link in the
// database, never from request input or the session snapshot.
import { sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import type { Executor } from './db.ts';

export type Role = 'admin' | 'landlord' | 'tenant';

export type PropertyScope =
  | { kind: 'all' }
  | { kind: 'properties'; propertyCodes: string[] }
  | { kind: 'self'; tenantCode: string };

export interface Actor {
  userId: string;
  role: Role;
  tenantId: bigint | null;
  sessionId: string;
}

export async function currentScope(executor: Executor, user: { id: string; role: Role; tenantId: bigint | null }): Promise<PropertyScope> {
  if (user.role === 'admin') return { kind: 'all' };
  if (user.role === 'landlord') {
    const rows = await executor.execute<{ property_code: string }>(sql`
      SELECT p.property_code FROM user_property_access a
      JOIN property p ON p.property_id = a.property_id
      WHERE a.user_id = ${user.id} ORDER BY p.property_code`);
    return { kind: 'properties', propertyCodes: rows.rows.map(r => r.property_code) };
  }
  if (user.tenantId === null) throw new Error('tenant user without tenant link');
  const rows = await executor.execute<{ tenant_code: string }>(sql`
    SELECT tenant_code FROM tenant WHERE tenant_id = ${user.tenantId}`);
  if (!rows.rows[0]) throw new Error('tenant link does not resolve');
  return { kind: 'self', tenantCode: rows.rows[0].tenant_code };
}

/**
 * Staff property predicate for embedding in the same statement as a scoped
 * read or write (BR-AUTH-03): admin sees all properties, landlord sees only
 * current grants, tenant has no staff property scope. Tenant self predicates
 * are written per route through the tenancy/tenant join.
 */
export function staffPropertyPredicate(actor: Pick<Actor, 'userId' | 'role'>, propertyId: SQLWrapper): SQL {
  switch (actor.role) {
    case 'admin':
      return sql`TRUE`;
    case 'landlord':
      return sql`${propertyId} IN (SELECT upa.property_id FROM user_property_access upa WHERE upa.user_id = ${actor.userId})`;
    default:
      return sql`FALSE`;
  }
}

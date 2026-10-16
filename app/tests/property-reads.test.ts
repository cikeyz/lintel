// FR-001 Lintel Ledger property reads on real PostgreSQL 16 (FR-008 scope;
// BR-AUTH-02/03/04, SR-10, wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session;
let tenant: Session;
beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-RD-A', 'PROP-RD-B', 'PROP-RD-C']) await ensureProperty(h.fixtures, code);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-RD-A', 'PROP-RD-C'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

type Page = { items: { propertyCode: string }[]; page: number; limit: number; total: number };

describe('FR-001 property reads', () => {
  it('TC-FR-001-APP-01 admin lists every property and a landlord only current grants, in creation order with paging headers', async () => {
    const all = await get(h, '/v1/properties?limit=100', { Cookie: admin.cookie });
    expect(all.status).toBe(200);
    const body = await all.json() as Page;
    expect(schemas.PropertyPage.safeParse(body).success).toBe(true);
    const expected = (await h.fixtures.query('SELECT property_code FROM property ORDER BY created_at, property_id')).rows.map(r => r.property_code);
    expect(body.items.map(i => i.propertyCode)).toEqual(expected.slice(0, 100));
    expect(body.total).toBe(await count(h.fixtures, 'SELECT count(*) AS n FROM property'));
    expect(all.headers.get('X-Total-Count')).toBe(String(body.total));

    const mine = await get(h, '/v1/properties?limit=1', { Cookie: landlord.cookie });
    const page1 = await mine.json() as Page;
    expect(page1.total).toBe(2);
    expect(page1.items.map(i => i.propertyCode)).toEqual(['PROP-RD-A']);
    expect(mine.headers.get('Link')).toContain('</v1/properties?page=2&limit=1>; rel="next"');
    const page2 = await (await get(h, '/v1/properties?page=2&limit=1', { Cookie: landlord.cookie })).json() as Page;
    expect(page2.items.map(i => i.propertyCode)).toEqual(['PROP-RD-C']);
  });

  it('TC-FR-001-APP-02 the propertyCode filter applies after scope: an ungranted code is an empty page, not a field leak', async () => {
    const granted = await get(h, '/v1/properties?propertyCode=PROP-RD-C', { Cookie: landlord.cookie });
    const g = await granted.json() as Page;
    expect(g.items.map(i => i.propertyCode)).toEqual(['PROP-RD-C']);
    expect(granted.headers.get('Link')).toContain('</v1/properties?page=1&limit=20&propertyCode=PROP-RD-C>; rel="first"');
    const other = await (await get(h, '/v1/properties?propertyCode=PROP-RD-B', { Cookie: landlord.cookie })).json() as Page;
    expect(other).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    const asAdmin = await (await get(h, '/v1/properties?propertyCode=PROP-RD-B', { Cookie: admin.cookie })).json() as Page;
    expect(asAdmin.items.map(i => i.propertyCode)).toEqual(['PROP-RD-B']);
    await expectProblem(await get(h, '/v1/properties?propertyCode=lower', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/properties?unitCode=U-1', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-001-APP-03 property detail: in scope 200, ungranted and unknown codes give the same 404, tenant gets 403', async () => {
    const res = await get(h, '/v1/properties/PROP-RD-A', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(schemas.Property.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ propertyCode: 'PROP-RD-A', propertyName: 'Synthetic test property', addressLine: '1 Test Street', city: 'Manila' });
    const hidden = await expectProblem(await get(h, '/v1/properties/PROP-RD-B', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/properties/PROP-RD-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect(JSON.stringify(hidden)).not.toContain('Synthetic');
    expect((await get(h, '/v1/properties/PROP-RD-B', { Cookie: admin.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/properties/PROP-RD-A', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/properties', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/properties/PROP-RD-A'), 401, 'SESSION_INVALID');
    await expectProblem(await get(h, '/v1/properties/not_a_code', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-001-APP-04 a revoked grant removes the property from the next read on the existing landlord session', async () => {
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-RD-B'] });
    const s = await login(h, user.email);
    expect((await get(h, '/v1/properties/PROP-RD-B', { Cookie: s.cookie })).status).toBe(200);
    await h.fixtures.query(`DELETE FROM user_property_access WHERE user_id=$1`, [user.id]);
    // Scope is read from current grants in the same statement, not from the session snapshot.
    await expectProblem(await get(h, '/v1/properties/PROP-RD-B', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    expect((await (await get(h, '/v1/properties', { Cookie: s.cookie })).json() as Page).total).toBe(0);
  });
});

// FR-024 HTTP domain idempotency on real PostgreSQL 16 (SR-27, NFR-IDEM-002/003).
// A test-only handler is mounted on the contract route POST /v1/properties so
// the real Origin/session/CSRF/role/Idempotency-Key guards from routes.json run.
// It performs one business insert; it is a harness, not the FR-001 route.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { schemas } from '../../contracts/zod/index.ts';
import type { AppOptions } from '../core/app.ts';
import { mount, readBody, respond } from '../core/http.ts';
import { runIdempotent } from '../core/idempotency.ts';
import { authed, count, get, createUser, expectProblem, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';

interface CreateProperty { propertyCode: string; propertyName: string; addressLine: string; city: string }

let h: Harness;
let admin: Session;
let otherAdmin: Session;

const extend: NonNullable<AppOptions['extend']> = (app, deps) => {
  mount(app, deps, 'POST', '/v1/properties', async c => {
    const body = await readBody<CreateProperty>(c);
    const out = await runIdempotent(deps.database, {
      actor: c.get('actor'), method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const r = await tx.execute<{ property_id: string }>(sql`
          INSERT INTO property(property_code, property_name, address_line, city)
          VALUES (${body.propertyCode}, ${body.propertyName}, ${body.addressLine}, ${body.city}) RETURNING property_id`);
        if (body.city === 'FAIL-AFTER-WRITE') throw new Error('injected failure after the business write');
        if (body.city === 'SLOW') await tx.execute(sql`SELECT pg_sleep(0.3)`);
        return {
          result: { resultId: body.propertyCode, resource: 'property', code: 'CREATED' },
          status: 201,
          audit: { action: 'CREATE', targetType: 'property', targetId: r.rows[0].property_id, propertyId: BigInt(r.rows[0].property_id), after: { ...body } },
        };
      },
    });
    return respond(c, out.body, out.status);
  });
};

beforeAll(async () => {
  h = harness({ extend });
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  otherAdmin = await login(h, (await createUser(h.fixtures, 'admin')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
function body(overrides: Partial<CreateProperty> = {}): CreateProperty {
  seq += 1;
  return { propertyCode: `PROP-IDEM-${process.pid}-${seq}`, propertyName: 'Synthetic', addressLine: '1 Test Street', city: 'Manila', ...overrides };
}
const create = (s: Session, b: unknown, key?: string) => post(h, '/v1/properties', b, authed(s, key ? { 'Idempotency-Key': key } : {}));
const rows = (code: string) => count(h.fixtures, 'SELECT count(*) AS n FROM property WHERE property_code=$1', [code]);
const facts = (key: string) => count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE meta ? 'idempotency' AND meta->'idempotency'->>'key_hash' = encode(sha256(convert_to($1,'UTF8')),'hex')`, [key]);

describe('FR-024 domain Idempotency-Key replay', () => {
  it('TC-FR-024-APP-01 same key and same body replays the original result as 200 with zero new writes', async () => {
    const b = body();
    const first = await create(admin, b, 'key-replay-1');
    expect(first.status).toBe(201);
    const original = await first.json();
    expect(original).toEqual({ resultId: b.propertyCode, resource: 'property', code: 'CREATED' });
    const auditBefore = await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log');
    // Key order does not change the canonical request digest.
    const reordered = { city: b.city, addressLine: b.addressLine, propertyName: b.propertyName, propertyCode: b.propertyCode };
    const again = await create(admin, reordered, 'key-replay-1');
    expect(again.status).toBe(200);
    const replayed = await again.json();
    expect(schemas.MutationResult.safeParse(replayed).success).toBe(true);
    expect(replayed).toEqual({ resultId: b.propertyCode, resource: 'property', code: 'DUPLICATE_IGNORED' });
    expect(await rows(b.propertyCode)).toBe(1);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log')).toBe(auditBefore);
    expect(await facts('key-replay-1')).toBe(1);
  });

  it('TC-FR-024-APP-02 same key with a different body is 422 KEY_REUSE with a rule and no writes', async () => {
    const b = body();
    expect((await create(admin, b, 'key-reuse-1')).status).toBe(201);
    const changed = body();
    const p = await expectProblem(await create(admin, changed, 'key-reuse-1'), 422, 'KEY_REUSE');
    expect(p.rule).toBe('FR-024');
    expect(await rows(changed.propertyCode)).toBe(0);
  });

  it('TC-FR-024-APP-03 concurrent requests with one key commit exactly one business row and one fact', async () => {
    const b = body({ city: 'SLOW' });
    const results = await Promise.all(Array.from({ length: 4 }, () => create(admin, b, 'key-race-1')));
    const statuses = results.map(r => r.status).sort();
    expect(statuses).toEqual([200, 200, 200, 201]);
    const ids = new Set(await Promise.all(results.map(async r => (await r.json()).resultId)));
    expect([...ids]).toEqual([b.propertyCode]);
    expect(await rows(b.propertyCode)).toBe(1);
    expect(await facts('key-race-1')).toBe(1);
  });

  it('TC-FR-024-APP-04 a failure after the business write rolls everything back and is not cached', async () => {
    const failing = body({ city: 'FAIL-AFTER-WRITE' });
    const auditBefore = await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log');
    await expectProblem(await create(admin, failing, 'key-fail-1'), 500, 'INTERNAL');
    expect(await rows(failing.propertyCode)).toBe(0);
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM audit_log')).toBe(auditBefore);
    expect(await facts('key-fail-1')).toBe(0);
    const ok = { ...failing, city: 'Manila' };
    expect((await create(admin, ok, 'key-fail-1')).status).toBe(201);
    expect(await rows(ok.propertyCode)).toBe(1);
  });

  it('TC-FR-024-APP-05 the key is required and scoped to the authenticated actor', async () => {
    await expectProblem(await create(admin, body()), 400, 'INVALID_INPUT');
    expect((await create(admin, body(), 'key-actor-1')).status).toBe(201);
    // The same key from another actor is an independent first use.
    expect((await create(otherAdmin, body(), 'key-actor-1')).status).toBe(201);
  });

  it('TC-FR-024-APP-06 replay authenticates and authorizes first; failed checks never reach the store', async () => {
    const b = body();
    expect((await create(admin, b, 'key-auth-1')).status).toBe(201);
    await expectProblem(await post(h, '/v1/properties', b, { 'Idempotency-Key': 'key-auth-1' }), 401, 'SESSION_INVALID');
    const landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-001'] })).email);
    await expectProblem(await create(landlord, b, 'key-auth-1'), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await create(admin, { ...body(), city: '' }, 'key-auth-2'), 400, 'INVALID_INPUT');
    expect(await facts('key-auth-2')).toBe(0);
  });

  it('TC-FR-024-APP-08 replay survives an application restart: a new app instance and pool return the original result', async () => {
    const b = body();
    expect((await create(admin, b, 'key-restart-1')).status).toBe(201);
    const restarted = harness({ config: h.config, extend });
    try {
      expect((await get(restarted, '/v1/auth/me', { Cookie: admin.cookie })).status).toBe(200);
      const res = await post(restarted, '/v1/properties', b, authed(admin, { 'Idempotency-Key': 'key-restart-1' }));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ resultId: b.propertyCode, resource: 'property', code: 'DUPLICATE_IGNORED' });
      expect(await rows(b.propertyCode)).toBe(1);
    } finally {
      await restarted.close();
    }
  });

  it('TC-FR-024-APP-07 replay facts hold digests and minimal result IDs only, and the business audit is redacted', async () => {
    const b = body();
    await create(admin, b, 'key-shape-1');
    const meta = (await h.fixtures.query(`SELECT meta, after_row FROM audit_log WHERE meta->'idempotency'->'result'->>'resultId' = $1`, [b.propertyCode])).rows[0];
    expect(Object.keys(meta.meta.idempotency).sort()).toEqual(['key_hash', 'request_digest', 'result', 'route']);
    expect(meta.meta.idempotency.route).toBe('POST /v1/properties');
    expect(meta.meta.idempotency.key_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(meta.meta.idempotency.request_digest).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(meta.meta)).not.toContain('key-shape-1');
    expect(meta.after_row.propertyCode).toBe(b.propertyCode);
  });
});

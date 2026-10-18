// FR-024 HTTP domain idempotency on real PostgreSQL 16 (SR-27, NFR-IDEM-002/003).
// The cases drive the real FR-001 route POST /v1/properties, so the real
// Origin/session/CSRF/role/Idempotency-Key guards from routes.json run. Two
// test-only triggers on the disposable clone inject delay and failure: a
// property row with city SLOW sleeps 0.3 s after insert, and the audit insert
// for a city FAIL-AFTER-WRITE body raises after the business write.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { CONTRACT_ROUTES } from '../core/http.ts';
import { ORIGIN, authed, count, get, createUser, expectProblem, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';

interface CreateProperty { propertyCode: string; propertyName: string; addressLine: string; city: string }

let h: Harness;
let admin: Session;
let otherAdmin: Session;

const TRIGGERS = `
  CREATE OR REPLACE FUNCTION lintel_test_slow_property() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN IF NEW.city = 'SLOW' THEN PERFORM pg_sleep(0.3); END IF; RETURN NEW; END $$;
  CREATE TRIGGER lintel_test_slow_property AFTER INSERT ON property FOR EACH ROW EXECUTE FUNCTION lintel_test_slow_property();
  CREATE OR REPLACE FUNCTION lintel_test_fail_after_write() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN IF NEW.after_row->>'city' = 'FAIL-AFTER-WRITE' THEN RAISE EXCEPTION 'injected failure after the business write'; END IF; RETURN NEW; END $$;
  CREATE TRIGGER lintel_test_fail_after_write BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION lintel_test_fail_after_write();`;
const DROP_TRIGGERS = `
  DROP TRIGGER IF EXISTS lintel_test_slow_property ON property; DROP FUNCTION IF EXISTS lintel_test_slow_property();
  DROP TRIGGER IF EXISTS lintel_test_fail_after_write ON audit_log; DROP FUNCTION IF EXISTS lintel_test_fail_after_write();`;

beforeAll(async () => {
  h = harness();
  await h.fixtures.query(DROP_TRIGGERS);
  await h.fixtures.query(TRIGGERS);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  otherAdmin = await login(h, (await createUser(h.fixtures, 'admin')).email);
});
afterAll(async () => { await h.fixtures.query(DROP_TRIGGERS); await h.close(); });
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
    const restarted = harness({ config: h.config });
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

  it('TC-FR-024-APP-09 X-Idempotent-Replay is "false" on the first commit and "true" on a same-key replay, on 201 and 200 routes; a refusal, a read and an auth route carry none', async () => {
    const b = body();
    const first = await create(admin, b, 'key-header-1');
    expect(first.status).toBe(201);
    expect(first.headers.get('X-Idempotent-Replay')).toBe('false');
    const again = await create(admin, b, 'key-header-1');
    expect(again.status).toBe(200);
    expect(again.headers.get('X-Idempotent-Replay')).toBe('true');
    const reuse = await create(admin, body(), 'key-header-1');
    expect(reuse.headers.get('X-Idempotent-Replay')).toBeNull();
    await expectProblem(reuse, 422, 'KEY_REUSE');
    const patch = (key: string) => Promise.resolve(h.app.request(`/v1/properties/${b.propertyCode}`, {
      method: 'PATCH', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(admin, { 'Idempotency-Key': key }) },
      body: JSON.stringify({ propertyName: 'Renamed synthetic' }),
    }));
    const updated = await patch('key-header-2');
    expect(updated.status).toBe(200);
    expect((await updated.json()).code).toBe('UPDATED');
    expect(updated.headers.get('X-Idempotent-Replay')).toBe('false');
    const replayed = await patch('key-header-2');
    expect((await replayed.json()).code).toBe('DUPLICATE_IGNORED');
    expect(replayed.headers.get('X-Idempotent-Replay')).toBe('true');
    const read = await get(h, '/v1/properties', authed(admin));
    expect(read.status).toBe(200);
    expect(read.headers.get('X-Idempotent-Replay')).toBeNull();
    const me = await get(h, '/v1/auth/me', authed(admin));
    expect(me.headers.get('X-Idempotent-Replay')).toBeNull();
  });

  it('TC-FR-024-APP-10 every committed-domain-key route answers a MutationResult, so the shared response writer covers the header app-wide', () => {
    const keyed = CONTRACT_ROUTES.filter(r => r.idempotent);
    expect(keyed.length).toBeGreaterThan(0);
    for (const r of keyed) expect([r.method, r.path, r.response]).toEqual([r.method, r.path, 'MutationResult']);
  });
});

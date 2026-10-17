// FR-002 tenant registration and FR-004 utility charge create on real
// PostgreSQL 16 (ADR0016 registration scope; wire-rules.md ancestry; FR-024
// replay; guard_charge in migrations 004/012).
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-TC-A only
let tenantSession: Session;

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-TC-A', 'PROP-TC-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-TC-A', 'U-TC-A');
  await space(h.fixtures, 'PROP-TC-A', 'U-TC-A2');
  await space(h.fixtures, 'PROP-TC-B', 'U-TC-B');
  await tenancy(h.fixtures, 'TEN-TC-1', 'U-TC-A-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-TC-LATE', 'U-TC-A-R1-B2', `'2026-11-01'::date`);
  await tenancy(h.fixtures, 'TEN-TC-A2', 'U-TC-A2-R1-B1', `'2026-01-01'::date`);
  await tenancy(h.fixtures, 'TEN-TC-B', 'U-TC-B-R1-B1', `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-TC-A', 'CYC-TC-A', '2026-10-01', '2026-11-01', '2026-11-01', '2026-11-05');
  await cycle(h.fixtures, 'PROP-TC-A', 'CYC-TC-POSTED', '2026-08-01', '2026-09-01', '2026-09-01', '2026-09-05');
  await rows(h.fixtures, `UPDATE billing_cycle SET status='posted', posted_at=now(), run_idempotency_key='synthetic-run-tc' WHERE cycle_code='CYC-TC-POSTED'`);
  await cycle(h.fixtures, 'PROP-TC-B', 'CYC-TC-B', '2026-10-01', '2026-11-01', '2026-11-01', '2026-11-05');
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-TC-A'] })).email);
  h.ip = nextIp();
  tenantSession = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

function post(s: Session, path: string, body: unknown, k: string | null = randomUUID()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const tenantBody = (code: string, property: string, extra: Record<string, unknown> = {}) => ({ tenantCode: code, registrationPropertyCode: property, fullName: 'Synthetic Registrant', ...extra });
const chargeBody = (code: string, cycleCode: string, target: Record<string, unknown>, amount = 120000) =>
  ({ chargeCode: code, billingCycleCode: cycleCode, target, utilityType: 'electricity', description: 'Synthetic meter reading', amountCentavos: amount, currency: 'PHP' });
const charges = () => count(h.fixtures, 'SELECT count(*) AS n FROM utility_charge');
const tenants = () => count(h.fixtures, 'SELECT count(*) AS n FROM tenant');

describe('FR-002 tenant registration (POST /v1/tenants)', () => {
  it('TC-FR-002-APP-21 a landlord registers a tenant under a granted property: 201, readable through registration scope, audit redacts personal fields; replay is zero-write', async () => {
    const k = randomUUID();
    const body = tenantBody('T-TC-NEW', 'PROP-TC-A', { contactPhone: '+639170000001', contactEmail: 'registrant.tc@example.test' });
    const res = await post(landlord, '/v1/tenants', body, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'T-TC-NEW', resource: 'tenant', code: 'CREATED' });
    const read = await get(h, '/v1/tenants/T-TC-NEW', { Cookie: landlord.cookie });
    expect(read.status).toBe(200);
    expect(await read.json()).toMatchObject({ tenantCode: 'T-TC-NEW', registrationPropertyCode: 'PROP-TC-A', fullName: 'Synthetic Registrant', contactEmail: 'registrant.tc@example.test' });
    const [audit] = await rows(h.fixtures, `SELECT a.after_row, p.property_code FROM audit_log a JOIN property p ON p.property_id=a.property_id WHERE a.action='TENANT_CREATE' AND a.target_id='T-TC-NEW'`);
    expect(audit.property_code).toBe('PROP-TC-A');
    expect(audit.after_row).toMatchObject({ tenantCode: 'T-TC-NEW', registrationPropertyCode: 'PROP-TC-A', fullName: '[REDACTED]', contactPhone: '[REDACTED]', contactEmail: '[REDACTED]' });
    const before = await tenants();
    const replay = await post(landlord, '/v1/tenants', body, k);
    expect(replay.status).toBe(200);
    expect((await replay.json()).code).toBe('DUPLICATE_IGNORED');
    await expectProblem(await post(landlord, '/v1/tenants', { ...body, fullName: 'Changed' }, k), 422, 'KEY_REUSE');
    expect(await tenants()).toBe(before);
    // Optional contacts may be omitted.
    expect((await post(admin, '/v1/tenants', tenantBody('T-TC-MIN', 'PROP-TC-B'))).status).toBe(201);
  });

  it('TC-FR-002-APP-22 tenant registration: an ungranted or unknown property is 404 first; duplicate tenantCode or contactEmail is 409 naming the field; tenant role 403; nothing written', async () => {
    const before = await tenants();
    const hidden = await expectProblem(await post(landlord, '/v1/tenants', tenantBody('T-TC-NEW', 'PROP-TC-B')), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post(landlord, '/v1/tenants', tenantBody('T-TC-X1', 'PROP-TC-NONE')), 404, 'NOT_FOUND');
    expect(hidden.detail).toBe(unknown.detail);
    const dup = await expectProblem(await post(landlord, '/v1/tenants', tenantBody('T-TC-NEW', 'PROP-TC-A')), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'tenantCode', message: 'Already exists' }]);
    const mail = await expectProblem(await post(admin, '/v1/tenants', tenantBody('T-TC-X2', 'PROP-TC-B', { contactEmail: 'registrant.tc@example.test' })), 409, 'DUPLICATE_RESOURCE');
    expect(mail.details).toEqual([{ path: 'contactEmail', message: 'Already exists' }]);
    expect(JSON.stringify(mail)).not.toContain('T-TC-NEW');
    await expectProblem(await post(tenantSession, '/v1/tenants', tenantBody('T-TC-X3', 'PROP-TC-A')), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post(landlord, '/v1/tenants', { ...tenantBody('T-TC-X4', 'PROP-TC-A'), contactEmail: 'not-an-email' }), 400, 'INVALID_INPUT');
    await expectProblem(await post(landlord, '/v1/tenants', tenantBody('T-TC-X5', 'PROP-TC-A'), null), 400, 'INVALID_INPUT');
    expect(await tenants()).toBe(before);
    // Two concurrent registrations of one code commit one.
    const race = await Promise.all([post(landlord, '/v1/tenants', tenantBody('T-TC-RACE', 'PROP-TC-A')), post(admin, '/v1/tenants', tenantBody('T-TC-RACE', 'PROP-TC-A'))]);
    expect(race.map(r => r.status).sort()).toEqual([201, 409]);
  });
});

describe('FR-004 utility charge create (POST /v1/utility-charges)', () => {
  it('TC-FR-004-APP-21 a landlord creates unit, room and individual charges on an open cycle: 201 with audit; each reads back through GET /v1/utility-charges; replay is zero-write', async () => {
    const k = randomUUID();
    const unit = chargeBody('CHG-TC-UNIT', 'CYC-TC-A', { scope: 'unit', unitCode: 'U-TC-A' });
    const res = await post(landlord, '/v1/utility-charges', unit, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'CHG-TC-UNIT', resource: 'utility_charge', code: 'CREATED' });
    expect((await post(landlord, '/v1/utility-charges', chargeBody('CHG-TC-ROOM', 'CYC-TC-A', { scope: 'room', unitCode: 'U-TC-A', roomCode: 'U-TC-A-R1' }, 50000))).status).toBe(201);
    expect((await post(admin, '/v1/utility-charges', { ...chargeBody('CHG-TC-IND', 'CYC-TC-A', { scope: 'individual', unitCode: 'U-TC-A', tenancyCode: 'TEN-TC-1' }, 30000), utilityType: 'aircon' })).status).toBe(201);
    const list = await get(h, '/v1/utility-charges?billingCycleId=CYC-TC-A', { Cookie: landlord.cookie });
    const items = ((await list.json()) as { items: Record<string, unknown>[] }).items;
    expect(items.map(i => [i.chargeCode, i.target, i.utilityType, i.amountCentavos])).toEqual([
      ['CHG-TC-UNIT', { scope: 'unit', unitCode: 'U-TC-A' }, 'electricity', 120000],
      ['CHG-TC-ROOM', { scope: 'room', unitCode: 'U-TC-A', roomCode: 'U-TC-A-R1' }, 'electricity', 50000],
      ['CHG-TC-IND', { scope: 'individual', unitCode: 'U-TC-A', tenancyCode: 'TEN-TC-1' }, 'aircon', 30000],
    ]);
    const [row] = await rows(h.fixtures, `SELECT amount::text AS amount, created_by IS NOT NULL AS by FROM utility_charge WHERE charge_code='CHG-TC-UNIT'`);
    expect(row).toEqual({ amount: '1200.00', by: true });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CHARGE_CREATE' AND target_id LIKE 'CHG-TC-%'`)).toBe(3);
    const before = await charges();
    expect((await (await post(landlord, '/v1/utility-charges', unit, k)).json()).code).toBe('DUPLICATE_IGNORED');
    await expectProblem(await post(landlord, '/v1/utility-charges', { ...unit, amountCentavos: 1 }, k), 422, 'KEY_REUSE');
    expect(await charges()).toBe(before);
  });

  it('TC-FR-004-APP-22 charge create: out-of-scope or unknown cycle, unit, room and tenancy are 404 first; disagreeing refs are 400 on the field; duplicate code 409; tenant 403; nothing written', async () => {
    const before = await charges();
    for (const body of [
      chargeBody('CHG-TC-X', 'CYC-TC-B', { scope: 'unit', unitCode: 'U-TC-A' }),
      chargeBody('CHG-TC-X', 'CYC-TC-NONE', { scope: 'unit', unitCode: 'U-TC-A' }),
      chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'unit', unitCode: 'U-TC-B' }),
      chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'room', unitCode: 'U-TC-A', roomCode: 'U-TC-B-R1' }),
      chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'individual', unitCode: 'U-TC-A', tenancyCode: 'TEN-TC-B' }),
      // A taken code behind an out-of-scope ref is still 404.
      chargeBody('CHG-TC-UNIT', 'CYC-TC-B', { scope: 'unit', unitCode: 'U-TC-B' }),
    ]) await expectProblem(await post(landlord, '/v1/utility-charges', body), 404, 'NOT_FOUND');
    const cases: [Record<string, unknown>, string][] = [
      [chargeBody('CHG-TC-X', 'CYC-TC-B', { scope: 'unit', unitCode: 'U-TC-A' }), 'target.unitCode'],
      [chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'room', unitCode: 'U-TC-A', roomCode: 'U-TC-A2-R1' }), 'target.roomCode'],
      [chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'individual', unitCode: 'U-TC-A', tenancyCode: 'TEN-TC-A2' }), 'target.tenancyCode'],
      // In the unit but the stay starts after the cycle period (guard_charge individual recipient mismatch).
      [chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'individual', unitCode: 'U-TC-A', tenancyCode: 'TEN-TC-LATE' }), 'target.tenancyCode'],
    ];
    for (const [body, path] of cases) {
      const p = await expectProblem(await post(admin, '/v1/utility-charges', body), 400, 'INVALID_INPUT');
      expect((p.details as { path: string }[])[0].path).toBe(path);
    }
    const dup = await expectProblem(await post(landlord, '/v1/utility-charges', chargeBody('CHG-TC-UNIT', 'CYC-TC-A', { scope: 'unit', unitCode: 'U-TC-A' })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'chargeCode', message: 'Already exists' }]);
    await expectProblem(await post(tenantSession, '/v1/utility-charges', chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'unit', unitCode: 'U-TC-A' })), 403, 'FORBIDDEN_ROLE');
    for (const bad of [{ utilityType: 'damage' }, { amountCentavos: 0 }, { currency: 'USD' }, { target: { scope: 'room', unitCode: 'U-TC-A' } }]) {
      await expectProblem(await post(landlord, '/v1/utility-charges', { ...chargeBody('CHG-TC-X', 'CYC-TC-A', { scope: 'unit', unitCode: 'U-TC-A' }), ...bad }), 400, 'INVALID_INPUT');
    }
    expect(await charges()).toBe(before);
  });

  it('TC-FR-004-APP-23 a charge on a posted cycle is 422 UNPROCESSABLE rule FR-004 with zero writes (posted charges are immutable)', async () => {
    const before = { charges: await charges(), audits: await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CHARGE_CREATE'`) };
    const k = randomUUID();
    const body = chargeBody('CHG-TC-LATE', 'CYC-TC-POSTED', { scope: 'unit', unitCode: 'U-TC-A' });
    const p = await expectProblem(await post(landlord, '/v1/utility-charges', body, k), 422, 'UNPROCESSABLE');
    expect(p.rule).toBe('FR-004');
    expect({ charges: await charges(), audits: await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CHARGE_CREATE'`) }).toEqual(before);
    // The refusal is not cached: the same key on an open cycle succeeds.
    expect((await post(landlord, '/v1/utility-charges', { ...body, billingCycleCode: 'CYC-TC-A' }, k)).status).toBe(201);
  });
});

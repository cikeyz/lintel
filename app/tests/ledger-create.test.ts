// FR-001 unit create and FR-003 billing cycle create on real PostgreSQL 16
// (FR-008 scope; FR-024 replay; contract 1.1.0 DUPLICATE_RESOURCE; BR-BILL-08).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-LC-A only
let tenant: Session;

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-LC-A', 'PROP-LC-B']) await ensureProperty(h.fixtures, code);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-LC-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `lc-${process.pid}-${Date.now()}-${(seq += 1)}`;
function post(path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const audits = (action: string, target: string) => count(h.fixtures, 'SELECT count(*) AS n FROM audit_log WHERE action=$1 AND target_id=$2', [action, target]);

describe('FR-001 unit create', () => {
  it('TC-FR-001-APP-09 a landlord creates a unit on a granted property: 201, one row, one audit row; the same key replays with no new write', async () => {
    const k = key();
    const res = await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-A1' }, k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'U-LC-A1', resource: 'unit', code: 'CREATED' });
    const [row] = (await h.fixtures.query(`SELECT p.property_code FROM rental_unit u JOIN property p USING(property_id) WHERE u.unit_code='U-LC-A1'`)).rows;
    expect(row.property_code).toBe('PROP-LC-A');
    expect(await audits('UNIT_CREATE', 'U-LC-A1')).toBe(1);
    const again = await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-A1' }, k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'U-LC-A1', resource: 'unit', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-A9' }, k), 422, 'KEY_REUSE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_unit WHERE unit_code IN ('U-LC-A1','U-LC-A9')`)).toBe(1);
    expect(await audits('UNIT_CREATE', 'U-LC-A1')).toBe(1);
  });

  it('TC-FR-001-APP-10 a duplicate unit code is 409 DUPLICATE_RESOURCE naming unitCode only, after the 404 scope check', async () => {
    await post('/v1/properties/PROP-LC-B/units', admin, { unitCode: 'U-LC-B1' });
    const dup = await expectProblem(await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-B1' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'unitCode', message: 'Already exists' }]);
    expect(JSON.stringify(dup)).not.toContain('PROP-LC-B');
    // Out of scope comes first: the landlord gets 404 on PROP-LC-B even for a clashing code.
    const hidden = await expectProblem(await post('/v1/properties/PROP-LC-B/units', landlord, { unitCode: 'U-LC-B1' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/properties/PROP-LC-ZZ/units', landlord, { unitCode: 'U-LC-NEW' }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await post('/v1/properties/PROP-LC-A/units', tenant, { unitCode: 'U-LC-T' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'u-lower' }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-X', extra: 1 }), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-X' }, null), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_unit WHERE unit_code IN ('U-LC-NEW','U-LC-T','U-LC-X')`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='UNIT_CREATE' AND target_id='U-LC-B1'`)).toBe(1);
  });

  it('TC-FR-001-APP-11 two concurrent creates of one unit code with different keys commit exactly one unit', async () => {
    const results = await Promise.all([
      post('/v1/properties/PROP-LC-A/units', landlord, { unitCode: 'U-LC-RACE' }),
      post('/v1/properties/PROP-LC-A/units', admin, { unitCode: 'U-LC-RACE' }),
    ]);
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_unit WHERE unit_code='U-LC-RACE'`)).toBe(1);
    expect(await audits('UNIT_CREATE', 'U-LC-RACE')).toBe(1);
  });
});

describe('FR-003 billing cycle create', () => {
  const cycle = (over: Record<string, unknown> = {}) => ({ cycleCode: 'CYC-LC-A-11', propertyCode: 'PROP-LC-A', periodStart: '2026-11-01', periodEnd: '2026-12-01', billingDate: '2026-12-01', dueDate: '2026-12-05', ...over });

  it('TC-FR-003-APP-04 a landlord creates an open cycle on a granted property: 201, row and audit; the same key replays', async () => {
    const k = key();
    const res = await post('/v1/billing/cycles', landlord, cycle(), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'CYC-LC-A-11', resource: 'billing_cycle', code: 'CREATED' });
    const [row] = (await h.fixtures.query(`SELECT c.status, c.period_start::text AS ps, c.period_end::text AS pe, c.billing_date::text AS bd, c.due_date::text AS dd, p.property_code
      FROM billing_cycle c JOIN property p USING(property_id) WHERE cycle_code='CYC-LC-A-11'`)).rows;
    expect(row).toEqual({ status: 'open', ps: '2026-11-01', pe: '2026-12-01', bd: '2026-12-01', dd: '2026-12-05', property_code: 'PROP-LC-A' });
    expect(await audits('CYCLE_CREATE', 'CYC-LC-A-11')).toBe(1);
    const again = await post('/v1/billing/cycles', landlord, cycle(), k);
    expect(again.status).toBe(200);
    expect((await again.json() as { code: string }).code).toBe('DUPLICATE_IGNORED');
    expect(await audits('CYCLE_CREATE', 'CYC-LC-A-11')).toBe(1);
  });

  it('TC-FR-003-APP-05 a duplicate cycle code or a second cycle for the same property and period start is 409 DUPLICATE_RESOURCE naming the field', async () => {
    const byCode = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ periodStart: '2027-01-01', periodEnd: '2027-02-01', billingDate: '2027-02-01', dueDate: '2027-02-05' })), 409, 'DUPLICATE_RESOURCE');
    expect(byCode.details).toEqual([{ path: 'cycleCode', message: 'Already exists' }]);
    const byPeriod = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-A-11B' })), 409, 'DUPLICATE_RESOURCE');
    expect(byPeriod.details).toEqual([{ path: 'periodStart', message: 'Already exists' }]);
    // The core fixture's cycle code clashes too, without leaking its property.
    const golden = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-2026-09', periodStart: '2027-03-01', periodEnd: '2027-04-01', billingDate: '2027-04-01', dueDate: '2027-04-05' })), 409, 'DUPLICATE_RESOURCE');
    expect(JSON.stringify(golden)).not.toContain('PROP-001');
    // The same period start on another property is a different cycle.
    expect((await post('/v1/billing/cycles', admin, cycle({ cycleCode: 'CYC-LC-B-11', propertyCode: 'PROP-LC-B' }))).status).toBe(201);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM billing_cycle WHERE cycle_code IN ('CYC-LC-A-11B') OR period_start IN ('2027-01-01','2027-03-01')`)).toBe(0);
  });

  it('TC-FR-003-APP-06 scope is 404 first; inconsistent dates are 400 field errors with no row; tenant 403', async () => {
    const hidden = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-H', propertyCode: 'PROP-LC-B', periodStart: '2027-05-01' })), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-H', propertyCode: 'PROP-LC-ZZ' })), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    const bad = await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-BAD', periodStart: '2027-06-01', periodEnd: '2027-06-01', billingDate: '2027-07-02', dueDate: '2027-07-01' })), 400, 'INVALID_INPUT');
    expect(bad.details).toEqual([
      { path: 'periodEnd', message: 'periodEnd must be after periodStart (end exclusive)' },
      { path: 'dueDate', message: 'dueDate must be on or after billingDate' }]);
    // dueDate equal to billingDate is allowed (CHECK due_date >= billing_date).
    expect((await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-EQ', periodStart: '2027-08-01', periodEnd: '2027-09-01', billingDate: '2027-09-01', dueDate: '2027-09-01' }))).status).toBe(201);
    await expectProblem(await post('/v1/billing/cycles', landlord, cycle({ cycleCode: 'CYC-LC-D', periodStart: '2027-13-01' })), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/billing/cycles', tenant, cycle({ cycleCode: 'CYC-LC-T' })), 403, 'FORBIDDEN_ROLE');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM billing_cycle WHERE cycle_code IN ('CYC-LC-H','CYC-LC-BAD','CYC-LC-D','CYC-LC-T')`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='CYCLE_CREATE' AND target_id IN ('CYC-LC-H','CYC-LC-BAD','CYC-LC-D','CYC-LC-T')`)).toBe(0);
  });
});

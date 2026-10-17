// FR-002 rental rate writes and FR-004 allocation rule writes on real
// PostgreSQL 16 (BR-TEN-04, BR-UTIL-01/02, BR-BILL-10; FR-008 scope; FR-024
// replay; wire-rules.md 1.1.0 DUPLICATE_RESOURCE).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-RR-A only
let tenant: Session;

async function space(property: string, unit: string, room: string, beds: string[]): Promise<void> {
  await h.fixtures.query(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [property, unit]);
  await h.fixtures.query(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,'Room','bedroom',2 FROM rental_unit WHERE unit_code=$1`, [unit, room]);
  for (const b of beds) await h.fixtures.query(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,$2 FROM room WHERE room_code=$1`, [room, b]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-RR-A', 'PROP-RR-B']) await ensureProperty(h.fixtures, code);
  await space('PROP-RR-A', 'U-RR-A1', 'U-RR-A1-R1', ['U-RR-A1-R1-B1', 'U-RR-A1-R1-B2']);
  await space('PROP-RR-A', 'U-RR-A2', 'U-RR-A2-R1', []);
  await space('PROP-RR-B', 'U-RR-B1', 'U-RR-B1-R1', ['U-RR-B1-R1-B1']);
  // A pinned rate: one stay on U-RR-A1-R1-B2 (own rows, so parallel read suites see the seed unchanged).
  await h.fixtures.query(`INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,'T-RR-1','Synthetic Tenant' FROM property WHERE property_code='PROP-RR-A'`);
  await h.fixtures.query(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-RR-PIN',u.property_id,b.bed_space_id,3000
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-RR-A1-R1-B2'`);
  await h.fixtures.query(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
    SELECT 'TEN-RR-1',t.tenant_id,r.rate_id,r.bed_space_id,daterange('2026-09-01',NULL,'[)') FROM tenant t, rental_rate r WHERE t.tenant_code='T-RR-1' AND r.rate_code='RATE-RR-PIN'`);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-RR-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `rr-${process.pid}-${Date.now()}-${(seq += 1)}`;
function send(method: 'POST' | 'PATCH', path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method,
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const audits = (action: string, target: string) => count(h.fixtures, 'SELECT count(*) AS n FROM audit_log WHERE action=$1 AND target_id=$2', [action, target]);
const rate = (over: Record<string, unknown> = {}) => ({ rateCode: 'RATE-RR-1', propertyCode: 'PROP-RR-A', space: { kind: 'bed', spaceCode: 'U-RR-A1-R1-B1' }, monthlyRentCentavos: 450050, currency: 'PHP', ...over });
const rule = (over: Record<string, unknown> = {}) => ({ ruleCode: 'RULE-RR-1', ruleName: 'Unit equal electricity', propertyCode: 'PROP-RR-A', unitCode: 'U-RR-A1', scope: 'unit', method: 'equal', utilityType: 'electricity', params: {}, ...over });

describe('FR-002 rental rate writes', () => {
  it('TC-FR-002-APP-12 a landlord creates a rate on a granted bed: 201, exact NUMERIC rent, the GET reads it back; the same key replays and a changed body is KEY_REUSE', async () => {
    const k = key();
    const res = await send('POST', '/v1/rental-rates', landlord, rate(), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'RATE-RR-1', resource: 'rental_rate', code: 'CREATED' });
    const [row] = (await h.fixtures.query(`SELECT monthly_rent::text AS rent, is_active, unit_id, room_id, bed_space_id IS NOT NULL AS bed FROM rental_rate WHERE rate_code='RATE-RR-1'`)).rows;
    expect(row).toEqual({ rent: '4500.50', is_active: true, unit_id: null, room_id: null, bed: true });
    const read = await Promise.resolve(h.app.request('/v1/rental-rates/RATE-RR-1', { headers: authed(landlord) }));
    expect(await read.json()).toMatchObject({ rateCode: 'RATE-RR-1', propertyCode: 'PROP-RR-A', space: { kind: 'bed', spaceCode: 'U-RR-A1-R1-B1' }, monthlyRentCentavos: 450050, isActive: true });
    expect(await audits('RATE_CREATE', 'RATE-RR-1')).toBe(1);
    const again = await send('POST', '/v1/rental-rates', landlord, rate(), k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'RATE-RR-1', resource: 'rental_rate', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ monthlyRentCentavos: 1 }), k), 422, 'KEY_REUSE');
    expect(await audits('RATE_CREATE', 'RATE-RR-1')).toBe(1);
    // Unit and room grains write their own leg only (ck_rental_rate_one_level).
    expect((await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-U', space: { kind: 'unit', unitCode: 'U-RR-A2' }, monthlyRentCentavos: 0 }))).status).toBe(201);
    expect((await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-R', space: { kind: 'room', roomCode: 'U-RR-A2-R1' } }))).status).toBe(201);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_rate WHERE rate_code IN ('RATE-RR-U','RATE-RR-R') AND num_nonnulls(unit_id,room_id,bed_space_id)=1`)).toBe(2);
  });

  it('TC-FR-002-APP-13 rate create: duplicate code 409 naming rateCode; out-of-scope property or space 404 first; a space of another property 400; tenant 403', async () => {
    const dup = await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-U-1205-BR1-B1' })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'rateCode', message: 'Already exists' }]);
    expect(JSON.stringify(dup)).not.toContain('PROP-001');
    const hidden = await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-H', propertyCode: 'PROP-RR-B', space: { kind: 'bed', spaceCode: 'U-RR-B1-R1-B1' } })), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-H', propertyCode: 'PROP-RR-ZZ' })), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    // A granted property with a space the landlord cannot see is still 404 (secondary ids are scoped).
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-H', space: { kind: 'bed', spaceCode: 'U-RR-B1-R1-B1' } })), 404, 'NOT_FOUND');
    // Even for a duplicate code, scope answers first.
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-U-1205-BR1-B1', propertyCode: 'PROP-RR-B' })), 404, 'NOT_FOUND');
    const mismatch = await expectProblem(await send('POST', '/v1/rental-rates', admin, rate({ rateCode: 'RATE-RR-M', propertyCode: 'PROP-RR-B' })), 400, 'INVALID_INPUT');
    expect(mismatch.details).toEqual([{ path: 'space', message: 'Space is outside propertyCode' }]);
    await expectProblem(await send('POST', '/v1/rental-rates', tenant, rate({ rateCode: 'RATE-RR-T' })), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-N', monthlyRentCentavos: -1 })), 400, 'INVALID_INPUT');
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-N', monthlyRentCentavos: 1.5 })), 400, 'INVALID_INPUT');
    await expectProblem(await send('POST', '/v1/rental-rates', landlord, rate({ rateCode: 'RATE-RR-N' }), null), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM rental_rate WHERE rate_code IN ('RATE-RR-H','RATE-RR-M','RATE-RR-T','RATE-RR-N')`)).toBe(0);
  });

  it('TC-FR-002-APP-14 rate patch toggles isActive on a pinned rate with before/after audit; a no-change patch is 400; out of scope 404; the pinned tenancy keeps its rate', async () => {
    const res = await send('PATCH', '/v1/rental-rates/RATE-RR-PIN', landlord, { isActive: false });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'RATE-RR-PIN', resource: 'rental_rate', code: 'UPDATED' });
    const [audit] = (await h.fixtures.query(`SELECT before_row, after_row FROM audit_log WHERE action='RATE_UPDATE' AND target_id='RATE-RR-PIN'`)).rows;
    expect(audit).toEqual({ before_row: { isActive: true }, after_row: { isActive: false } });
    await expectProblem(await send('PATCH', '/v1/rental-rates/RATE-RR-PIN', landlord, { isActive: false }), 400, 'INVALID_INPUT');
    expect((await send('PATCH', '/v1/rental-rates/RATE-RR-PIN', admin, { isActive: true })).status).toBe(200);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM tenancy t JOIN rental_rate r USING(rate_id) WHERE r.rate_code='RATE-RR-PIN' AND r.monthly_rent=3000`)).toBe(1);
    await expectProblem(await send('PATCH', '/v1/rental-rates/RATE-U-1205-BR1-B4', landlord, { isActive: false }), 404, 'NOT_FOUND');
    await expectProblem(await send('PATCH', '/v1/rental-rates/RATE-RR-NONE', landlord, { isActive: false }), 404, 'NOT_FOUND');
    await expectProblem(await send('PATCH', '/v1/rental-rates/RATE-RR-1', landlord, { isActive: false, monthlyRentCentavos: 1 }), 400, 'INVALID_INPUT');
    await expectProblem(await send('PATCH', '/v1/rental-rates/RATE-RR-1', tenant, { isActive: false }), 403, 'FORBIDDEN_ROLE');
    expect(await audits('RATE_UPDATE', 'RATE-RR-PIN')).toBe(2);
    expect(await audits('RATE_UPDATE', 'RATE-U-1205-BR1-B4')).toBe(0);
    expect(await audits('RATE_UPDATE', 'RATE-RR-1')).toBe(0);
  });
});

describe('FR-004 allocation rule writes', () => {
  it('TC-FR-004-APP-03 a landlord creates a unit rule and a fixed rule whose share names an in-scope tenancy; params are stored and read back as sent', async () => {
    const res = await send('POST', '/v1/allocation-rules', landlord, rule());
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'RULE-RR-1', resource: 'allocation_rule', code: 'CREATED' });
    const [row] = (await h.fixtures.query(`SELECT ar.scope, ar.method, ar.utility_type, ar.params, ar.is_active, u.unit_code FROM allocation_rule ar LEFT JOIN rental_unit u USING(unit_id) WHERE rule_code='RULE-RR-1'`)).rows;
    expect(row).toEqual({ scope: 'unit', method: 'equal', utility_type: 'electricity', params: {}, is_active: true, unit_code: 'U-RR-A1' });
    expect(await audits('RULE_CREATE', 'RULE-RR-1')).toBe(1);
    // A fixed rule whose share names an in-scope tenancy of the same unit.
    const fixed = { fixedShares: [{ tenancyCode: 'TEN-RR-1', pctBasisPoints: 10000 }] };
    expect((await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-FIX', scope: 'individual', method: 'fixed', utilityType: 'other', params: fixed }))).status).toBe(201);
    const read = await Promise.resolve(h.app.request('/v1/allocation-rules/RULE-RR-FIX', { headers: authed(landlord) }));
    expect(await read.json()).toMatchObject({ ruleCode: 'RULE-RR-FIX', unitCode: 'U-RR-A1', method: 'fixed', params: fixed, isActive: true });
    // room_based needs room scope (ck_allocation_rule_room_based) and is accepted with it.
    const bad = await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-RB', method: 'room_based' })), 400, 'INVALID_INPUT');
    expect(bad.details).toEqual([{ path: 'method', message: 'room_based requires scope room' }]);
    expect((await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-RB', scope: 'room', method: 'room_based', unitCode: null, utilityType: null }))).status).toBe(201);
  });

  it('TC-FR-004-APP-04 rule create: duplicate code 409 naming ruleCode; unit or fixed-share tenancy out of scope 404; outside the property or unit 400; tenant 403; nothing written', async () => {
    const dup = await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-UNIT' })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'ruleCode', message: 'Already exists' }]);
    await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', propertyCode: 'PROP-RR-B', unitCode: null })), 404, 'NOT_FOUND');
    await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', unitCode: 'U-RR-B1' })), 404, 'NOT_FOUND');
    await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', params: { fixedShares: [{ tenancyCode: 'TEN-1205-02', amountCentavos: 100 }] } })), 404, 'NOT_FOUND');
    const unit = await expectProblem(await send('POST', '/v1/allocation-rules', admin, rule({ ruleCode: 'RULE-RR-X', unitCode: 'U-RR-B1' })), 400, 'INVALID_INPUT');
    expect(unit.details).toEqual([{ path: 'unitCode', message: 'Unit is outside propertyCode' }]);
    const share = await expectProblem(await send('POST', '/v1/allocation-rules', admin, rule({ ruleCode: 'RULE-RR-X', params: { fixedShares: [{ tenancyCode: 'TEN-1205-02', amountCentavos: 100 }] } })), 400, 'INVALID_INPUT');
    expect(share.details).toEqual([{ path: 'params.fixedShares.0.tenancyCode', message: 'Tenancy is outside the rule property or unit' }]);
    // Same property, other unit: also outside the rule.
    const unitShare = await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', unitCode: 'U-RR-A2', params: { fixedShares: [{ tenancyCode: 'TEN-RR-1', amountCentavos: 100 }] } })), 400, 'INVALID_INPUT');
    expect(unitShare.details).toEqual([{ path: 'params.fixedShares.0.tenancyCode', message: 'Tenancy is outside the rule property or unit' }]);
    await expectProblem(await send('POST', '/v1/allocation-rules', tenant, rule({ ruleCode: 'RULE-RR-X' })), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', method: 'weighted' })), 400, 'INVALID_INPUT');
    await expectProblem(await send('POST', '/v1/allocation-rules', landlord, rule({ ruleCode: 'RULE-RR-X', params: { fixedShares: [{ tenancyCode: 'TEN-1205-02', pctBasisPoints: 10001 }] } })), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM allocation_rule WHERE rule_code='RULE-RR-X'`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='RULE_CREATE' AND target_id IN ('RULE-RR-X','RULE-UNIT')`)).toBe(0);
  });

  it('TC-FR-004-APP-05 rule patch changes name, method, params and isActive with audit; no change 400; room_based on unit scope 400; a rule consumed by a posted cycle is 422 FR-004 and unchanged', async () => {
    const res = await send('PATCH', '/v1/allocation-rules/RULE-RR-1', landlord, { ruleName: 'Unit occupancy-day electricity', method: 'occupancy_day', isActive: false });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'RULE-RR-1', resource: 'allocation_rule', code: 'UPDATED' });
    const [row] = (await h.fixtures.query(`SELECT rule_name, method, is_active FROM allocation_rule WHERE rule_code='RULE-RR-1'`)).rows;
    expect(row).toEqual({ rule_name: 'Unit occupancy-day electricity', method: 'occupancy_day', is_active: false });
    const [audit] = (await h.fixtures.query(`SELECT before_row, after_row FROM audit_log WHERE action='RULE_UPDATE' AND target_id='RULE-RR-1'`)).rows;
    expect(audit.before_row).toEqual({ ruleName: 'Unit equal electricity', method: 'equal', params: {}, isActive: true });
    expect(audit.after_row).toEqual({ ruleName: 'Unit occupancy-day electricity', method: 'occupancy_day', params: {}, isActive: false });
    await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-RR-1', landlord, { isActive: false }), 400, 'INVALID_INPUT');
    await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-RR-1', landlord, {}), 400, 'INVALID_INPUT');
    const rb = await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-RR-1', landlord, { method: 'room_based' }), 400, 'INVALID_INPUT');
    expect(rb.details).toEqual([{ path: 'method', message: 'room_based requires scope room' }]);
    // Seed RULE-UNIT fed allocations of the posted CYC-2026-09 (guard_rule).
    const consumed = await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-UNIT', admin, { ruleName: 'Renamed' }), 422, 'UNPROCESSABLE');
    expect(consumed.rule).toBe('FR-004');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM allocation_rule WHERE rule_code='RULE-UNIT' AND rule_name<>'Renamed'`)).toBe(1);
    await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-UNIT', landlord, { ruleName: 'Renamed' }), 404, 'NOT_FOUND');
    await expectProblem(await send('PATCH', '/v1/allocation-rules/RULE-RR-1', tenant, { isActive: true }), 403, 'FORBIDDEN_ROLE');
    expect(await audits('RULE_UPDATE', 'RULE-UNIT')).toBe(0);
    expect(await audits('RULE_UPDATE', 'RULE-RR-1')).toBe(1);
  });
});

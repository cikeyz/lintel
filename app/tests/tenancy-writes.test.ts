// FR-002 tenancy assign and FR-007/FR-020 tenancy close on real PostgreSQL 16
// (UC-01, UC-04; BR-OCC-03..06/12, BR-RES-01, BR-INT-03; NFR-CONC-002/003;
// FR-008 scope; FR-024 replay).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-TW-A only
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => h.fixtures.query(text, params);

async function room(unit: string, code: string, capacity: number, beds: string[]): Promise<void> {
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,$2,'bedroom',$3 FROM rental_unit WHERE unit_code=$1`, [unit, code, capacity]);
  for (const b of beds) {
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,$2 FROM room WHERE room_code=$1`, [code, b]);
    await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,4000
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [b]);
  }
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-TW-A', 'PROP-TW-B']) await ensureProperty(h.fixtures, code);
  for (const [p, u] of [['PROP-TW-A', 'U-TW-A1'], ['PROP-TW-A', 'U-TW-A2'], ['PROP-TW-B', 'U-TW-B1']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [p, u]);
  }
  await room('U-TW-A1', 'U-TW-A1-R1', 2, ['U-TW-A1-R1-B1', 'U-TW-A1-R1-B2', 'U-TW-A1-R1-B3']);
  await room('U-TW-A1', 'U-TW-A1-R2', 1, ['U-TW-A1-R2-B1']);
  await room('U-TW-A1', 'U-TW-A1-R3', 2, ['U-TW-A1-R3-B1', 'U-TW-A1-R3-B2', 'U-TW-A1-R3-B3']);
  await room('U-TW-B1', 'U-TW-B1-R1', 2, ['U-TW-B1-R1-B1']);
  // Fixture only: restriction normally comes from the Upkeep restriction route under a verified report
  // (guard in migration 009); the superuser fixture sets the stored triple with triggers off for this one row.
  await q(`BEGIN; SET LOCAL session_replication_role = replica;
    UPDATE room SET restriction_state='restricted',restricted_at=now(),restriction_reason='Synthetic unfit' WHERE room_code='U-TW-A1-R2'; COMMIT;`);
  // A unit-grain rate on a unit with no rooms (no derived capacity) and an inactive bed rate.
  await q(`INSERT INTO rental_rate(rate_code,property_id,unit_id,monthly_rent) SELECT 'RATE-U-TW-A2',property_id,unit_id,9000 FROM rental_unit WHERE unit_code='U-TW-A2'`);
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent,is_active) SELECT 'RATE-TW-OFF',u.property_id,b.bed_space_id,1,false
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-TW-A1-R1-B1'`);
  for (const [p, t] of [['PROP-TW-A', 'T-TW-1'], ['PROP-TW-A', 'T-TW-2'], ['PROP-TW-A', 'T-TW-3'], ['PROP-TW-A', 'T-TW-4'], ['PROP-TW-A', 'T-TW-5'], ['PROP-TW-A', 'T-TW-6'], ['PROP-TW-B', 'T-TW-B']]) {
    await q(`INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,$2,'Synthetic Tenant' FROM property WHERE property_code=$1`, [p, t]);
  }
  for (const [p, c] of [['PROP-TW-A', 'CYC-TW-A'], ['PROP-TW-B', 'CYC-TW-B']]) {
    await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
      SELECT property_id,$2,'2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property WHERE property_code=$1`, [p, c]);
  }
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-TW-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `tw-${process.pid}-${Date.now()}-${(seq += 1)}`;
function post(path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const bed = (code: string) => ({ kind: 'bed', spaceCode: code });
const assign = (over: Record<string, unknown> = {}) => ({
  tenancyCode: 'TEN-TW-1', tenantCode: 'T-TW-1', rateCode: 'RATE-U-TW-A1-R1-B1', space: bed('U-TW-A1-R1-B1'),
  moveIn: '2026-10-01', expectedMoveOut: '2027-03-31', depositAmountCentavos: 400000, currency: 'PHP', ...over,
});
const tenancies = (codes: string[]) => count(h.fixtures, 'SELECT count(*) AS n FROM tenancy WHERE tenancy_code = ANY($1)', [codes]);
const sideRows = () => count(h.fixtures, `SELECT (SELECT count(*) FROM occupancy_history) + (SELECT count(*) FROM inspection) + (SELECT count(*) FROM bill) AS n`);

describe('FR-002 tenancy assign', () => {
  it('TC-FR-002-APP-15 a landlord assigns a tenant to a bed: 201, active stay, assign history, pending move-in inspection and audit in one write; same key replays, changed body is KEY_REUSE', async () => {
    const k = key();
    const res = await post('/v1/tenancies', landlord, assign(), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'TEN-TW-1', resource: 'tenancy', code: 'CREATED' });
    const [row] = (await q(`SELECT status, stay::text AS stay, deposit_amount::text AS deposit, expected_move_out::text AS emo, closed_at FROM tenancy WHERE tenancy_code='TEN-TW-1'`)).rows;
    expect(row).toEqual({ status: 'active', stay: '[2026-10-01,)', deposit: '4000.00', emo: '2027-03-31', closed_at: null });
    const [hist] = (await q(`SELECT o.event, o.space_snapshot->>'spaceCode' AS space FROM occupancy_history o JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TW-1'`)).rows;
    expect(hist).toEqual({ event: 'assign', space: 'U-TW-A1-R1-B1' });
    const [insp] = (await q(`SELECT i.inspection_code, i.kind, i.status FROM inspection i JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TW-1'`)).rows;
    expect(insp).toEqual({ inspection_code: 'INSP-IN-TEN-TW-1', kind: 'move_in', status: 'pending' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log a JOIN tenancy t ON a.target_id=t.tenancy_id::text WHERE a.action='ASSIGN' AND t.tenancy_code='TEN-TW-1' AND a.actor_type='user' AND a.actor_id=$1`, [landlordId])).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='TENANCY_CREATE' AND target_id='TEN-TW-1'`)).toBe(1);
    const read = await Promise.resolve(h.app.request('/v1/tenancies/TEN-TW-1', { headers: authed(landlord) }));
    expect(await read.json()).toMatchObject({ tenancyCode: 'TEN-TW-1', tenantCode: 'T-TW-1', rateCode: 'RATE-U-TW-A1-R1-B1', status: 'active', moveIn: '2026-10-01', moveOut: null, depositAmountCentavos: 400000 });
    const before = await sideRows();
    const again = await post('/v1/tenancies', landlord, assign(), k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'TEN-TW-1', resource: 'tenancy', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/tenancies', landlord, assign({ depositAmountCentavos: 1 }), k), 422, 'KEY_REUSE');
    expect(await sideRows()).toBe(before);
    expect(await tenancies(['TEN-TW-1'])).toBe(1);
  });

  it('TC-FR-002-APP-16 assign: tenant, rate or space out of scope 404 first; a rate of another space or an inactive rate 400 on rateCode; duplicate code 409; tenant role 403; nothing written', async () => {
    const before = await sideRows();
    const hiddenTenant = await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-B' })), 404, 'NOT_FOUND');
    const unknownTenant = await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-ZZ' })), 404, 'NOT_FOUND');
    expect({ ...hiddenTenant, instance: '' }).toEqual({ ...unknownTenant, instance: '' });
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', rateCode: 'RATE-U-TW-B1-R1-B1' })), 404, 'NOT_FOUND');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', rateCode: 'RATE-U-TW-B1-R1-B1', space: bed('U-TW-B1-R1-B1') })), 404, 'NOT_FOUND');
    // Even a duplicate code answers 404 when a ref is out of scope.
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-1205-01', tenantCode: 'T-0001' })), 404, 'NOT_FOUND');
    const other = await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-2', space: bed('U-TW-A1-R1-B2') })), 400, 'INVALID_INPUT');
    expect(other.details).toEqual([{ path: 'rateCode', message: 'Rate does not match the selected space' }]);
    const off = await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-2', rateCode: 'RATE-TW-OFF' })), 400, 'INVALID_INPUT');
    expect(off.details).toEqual([{ path: 'rateCode', message: 'Rate is not active' }]);
    const dup = await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-1205-01', tenantCode: 'T-TW-2', rateCode: 'RATE-U-TW-A1-R3-B1', space: bed('U-TW-A1-R3-B1') })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'tenancyCode', message: 'Already exists' }]);
    expect(JSON.stringify(dup)).not.toContain('PROP-001');
    await expectProblem(await post('/v1/tenancies', tenant, assign({ tenancyCode: 'TEN-TW-X' })), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', moveIn: '2026-02-30' })), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', currency: 'USD' })), 400, 'INVALID_INPUT');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X' }), null), 400, 'INVALID_INPUT');
    expect(await tenancies(['TEN-TW-X'])).toBe(0);
    expect(await sideRows()).toBe(before);
  });

  it('TC-FR-002-APP-17 guards answer 409 with zero partial rows: full room CAPACITY_EXCEEDED, same bed or same tenant OVERLAP_REJECTED, restricted room SPACE_RESTRICTED, a unit without rooms CAPACITY_EXCEEDED', async () => {
    expect((await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-2', tenantCode: 'T-TW-2', rateCode: 'RATE-U-TW-A1-R1-B2', space: bed('U-TW-A1-R1-B2') }))).status).toBe(201);
    const before = await sideRows();
    // Room R1 holds 2 and now has TEN-TW-1 and TEN-TW-2.
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-3', rateCode: 'RATE-U-TW-A1-R1-B3', space: bed('U-TW-A1-R1-B3') })), 409, 'CAPACITY_EXCEEDED');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-3', moveIn: '2026-12-01' })), 409, 'OVERLAP_REJECTED');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-1', rateCode: 'RATE-U-TW-A1-R3-B1', space: bed('U-TW-A1-R3-B1') })), 409, 'OVERLAP_REJECTED');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-3', rateCode: 'RATE-U-TW-A1-R2-B1', space: bed('U-TW-A1-R2-B1') })), 409, 'SPACE_RESTRICTED');
    await expectProblem(await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-X', tenantCode: 'T-TW-3', rateCode: 'RATE-U-TW-A2', space: { kind: 'unit', unitCode: 'U-TW-A2' } })), 409, 'CAPACITY_EXCEEDED');
    expect(await tenancies(['TEN-TW-X'])).toBe(0);
    expect(await sideRows()).toBe(before);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action IN ('TENANCY_CREATE') AND target_id='TEN-TW-X'`)).toBe(0);
  });

  it('TC-FR-002-APP-18 two concurrent assignments into the last slot of a room commit exactly one stay; the other is 409 CAPACITY_EXCEEDED', async () => {
    expect((await post('/v1/tenancies', admin, assign({ tenancyCode: 'TEN-TW-R1', tenantCode: 'T-TW-4', rateCode: 'RATE-U-TW-A1-R3-B1', space: bed('U-TW-A1-R3-B1') }))).status).toBe(201);
    const results = await Promise.all([
      post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-R2', tenantCode: 'T-TW-5', rateCode: 'RATE-U-TW-A1-R3-B2', space: bed('U-TW-A1-R3-B2') })),
      post('/v1/tenancies', admin, assign({ tenancyCode: 'TEN-TW-R3', tenantCode: 'T-TW-6', rateCode: 'RATE-U-TW-A1-R3-B3', space: bed('U-TW-A1-R3-B3') })),
    ]);
    const statuses = results.map(r => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    const loser = results.find(r => r.status === 409) as Response;
    await expectProblem(loser, 409, 'CAPACITY_EXCEEDED');
    expect(await tenancies(['TEN-TW-R2', 'TEN-TW-R3'])).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM inspection WHERE inspection_code IN ('INSP-IN-TEN-TW-R2','INSP-IN-TEN-TW-R3')`)).toBe(1);
  });
});

describe('FR-007/FR-020 tenancy close', () => {
  const close = (over: Record<string, unknown> = {}) => ({ moveOut: '2026-10-20', billingCycleCode: 'CYC-TW-A', ...over });

  it('TC-FR-007-APP-01 a landlord closes a stay: 200 CLOSED; the stay ends at moveOut with move_out history, a pending move-out inspection and the final bill header in one write; replay is zero-write; a second close is 409 ALREADY_ENDED; the bed is free from moveOut', async () => {
    const regular = await count(h.fixtures, `SELECT count(*) AS n FROM bill WHERE kind='regular'`);
    const k = key();
    const res = await post('/v1/tenancies/TEN-TW-2/close', landlord, close(), k);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'TEN-TW-2', resource: 'tenancy', code: 'CLOSED' });
    const [row] = (await q(`SELECT status, stay::text AS stay, closed_at IS NOT NULL AS closed FROM tenancy WHERE tenancy_code='TEN-TW-2'`)).rows;
    expect(row).toEqual({ status: 'ended', stay: '[2026-10-01,2026-10-20)', closed: true });
    expect((await q(`SELECT o.event FROM occupancy_history o JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TW-2' ORDER BY o.history_id`)).rows.map(r => r.event)).toEqual(['assign', 'move_out']);
    const [insp] = (await q(`SELECT i.inspection_code, i.status FROM inspection i JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TW-2' AND i.kind='move_out'`)).rows;
    expect(insp).toEqual({ inspection_code: 'INSP-OUT-TEN-TW-2', status: 'pending' });
    const [bill] = (await q(`SELECT b.bill_number, b.kind, b.issue_date::text AS issue, b.due_date::text AS due, c.cycle_code FROM bill b JOIN billing_cycle c USING(cycle_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TW-2'`)).rows;
    expect(bill).toEqual({ bill_number: 'FINAL-CYC-TW-A-TEN-TW-2', kind: 'final', issue: '2026-10-20', due: '2026-11-05', cycle_code: 'CYC-TW-A' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill WHERE kind='regular'`)).toBe(regular);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log a JOIN tenancy t ON a.target_id=t.tenancy_id::text WHERE a.action='MOVE_OUT' AND t.tenancy_code='TEN-TW-2' AND a.actor_id=$1`, [landlordId])).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='TENANCY_CLOSE' AND target_id='TEN-TW-2'`)).toBe(1);
    const before = await sideRows();
    const again = await post('/v1/tenancies/TEN-TW-2/close', landlord, close(), k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'TEN-TW-2', resource: 'tenancy', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post('/v1/tenancies/TEN-TW-2/close', landlord, close()), 409, 'ALREADY_ENDED');
    expect(await sideRows()).toBe(before);
    // Half-open stay: a new stay on the same bed may start on the moveOut day.
    expect((await post('/v1/tenancies', landlord, assign({ tenancyCode: 'TEN-TW-3', tenantCode: 'T-TW-3', rateCode: 'RATE-U-TW-A1-R1-B2', space: bed('U-TW-A1-R1-B2'), moveIn: '2026-10-20' }))).status).toBe(201);
  });

  it('TC-FR-007-APP-02 close: tenancy or cycle out of scope 404 first; a cycle of another property 400; moveOut not after moveIn 400; tenant 403; nothing written', async () => {
    const before = await sideRows();
    const hidden = await expectProblem(await post('/v1/tenancies/TEN-1205-03/close', landlord, close()), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await post('/v1/tenancies/TEN-TW-ZZ/close', landlord, close()), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await post('/v1/tenancies/TEN-TW-1/close', landlord, close({ billingCycleCode: 'CYC-TW-B' })), 404, 'NOT_FOUND');
    const other = await expectProblem(await post('/v1/tenancies/TEN-TW-1/close', admin, close({ billingCycleCode: 'CYC-TW-B' })), 400, 'INVALID_INPUT');
    expect(other.details).toEqual([{ path: 'billingCycleCode', message: 'Cycle is outside the tenancy property' }]);
    const early = await expectProblem(await post('/v1/tenancies/TEN-TW-1/close', landlord, close({ moveOut: '2026-10-01' })), 400, 'INVALID_INPUT');
    expect(early.details).toEqual([{ path: 'moveOut', message: 'moveOut must be after moveIn' }]);
    await expectProblem(await post('/v1/tenancies/TEN-TW-1/close', tenant, close()), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await post('/v1/tenancies/TEN-TW-1/close', landlord, close({ reason: 'x' })), 400, 'INVALID_INPUT');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM tenancy WHERE tenancy_code IN ('TEN-TW-1','TEN-1205-03') AND status='active'`)).toBe(2);
    expect(await sideRows()).toBe(before);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='TENANCY_CLOSE' AND target_id IN ('TEN-TW-1','TEN-1205-03')`)).toBe(0);
  });
});

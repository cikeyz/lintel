// FR-002/FR-006 tenancy transfer on real PostgreSQL 16 (ADR0025; contract 1.8.0
// wire-rules.md "Rulings applied in 1.8.0"; BR-OCC-10, BR-TEN-06, UC-01, SR-10;
// migration 018 paired transfer history; FR-008 scope; FR-024 replay).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-TX-A only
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

/** Fixture stay, written directly (the assign route is covered by tenancy-writes.test.ts). */
async function stay(code: string, tenantCode: string, bed: string, deposit = '4000.00'): Promise<void> {
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
    SELECT $1,n.tenant_id,r.rate_id,b.bed_space_id,daterange('2026-09-01',NULL,'[)'),$4::numeric
    FROM tenant n, bed_space b JOIN rental_rate r ON r.bed_space_id=b.bed_space_id AND r.is_active
    WHERE n.tenant_code=$2 AND b.space_code=$3`, [code, tenantCode, bed, deposit]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-TX-A', 'PROP-TX-B']) await ensureProperty(h.fixtures, code);
  for (const [p, u] of [['PROP-TX-A', 'U-TX-A1'], ['PROP-TX-A', 'U-TX-A2'], ['PROP-TX-B', 'U-TX-B1']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [p, u]);
  }
  await room('U-TX-A1', 'U-TX-A1-R1', 2, ['U-TX-A1-R1-B1', 'U-TX-A1-R1-B2', 'U-TX-A1-R1-B3']);
  await room('U-TX-A1', 'U-TX-A1-R2', 1, ['U-TX-A1-R2-B1']);
  await room('U-TX-A1', 'U-TX-A1-R3', 1, ['U-TX-A1-R3-B1']);
  await room('U-TX-A1', 'U-TX-A1-R4', 1, ['U-TX-A1-R4-B1', 'U-TX-A1-R4-B2']);
  await room('U-TX-A1', 'U-TX-A1-R5', 2, ['U-TX-A1-R5-B1']);
  await room('U-TX-A2', 'U-TX-A2-R1', 2, ['U-TX-A2-R1-B1']);
  await room('U-TX-A2', 'U-TX-A2-R2', 2, ['U-TX-A2-R2-B1', 'U-TX-A2-R2-B2']);
  await room('U-TX-B1', 'U-TX-B1-R1', 2, ['U-TX-B1-R1-B1', 'U-TX-B1-R1-B2']);
  // Fixture only: restriction normally comes from the Upkeep restriction route (guard in migration 009).
  await q(`BEGIN; SET LOCAL session_replication_role = replica;
    UPDATE room SET restriction_state='restricted',restricted_at=now(),restriction_reason='Synthetic unfit' WHERE room_code='U-TX-A1-R2'; COMMIT;`);
  // An inactive second rate on R5-B1 (the active one is RATE-U-TX-A1-R5-B1).
  await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent,is_active) SELECT 'RATE-TX-OFF',u.property_id,b.bed_space_id,1,false
    FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code='U-TX-A1-R5-B1'`);
  for (const [p, t] of [['PROP-TX-A', 'T-TX-1'], ['PROP-TX-A', 'T-TX-2'], ['PROP-TX-A', 'T-TX-3'], ['PROP-TX-A', 'T-TX-4'], ['PROP-TX-A', 'T-TX-5'], ['PROP-TX-A', 'T-TX-6'], ['PROP-TX-B', 'T-TX-B']]) {
    await q(`INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,$2,'Synthetic Tenant' FROM property WHERE property_code=$1`, [p, t]);
  }
  for (const [p, c] of [['PROP-TX-A', 'CYC-TX-A'], ['PROP-TX-B', 'CYC-TX-B']]) {
    await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
      SELECT property_id,$2,'2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property WHERE property_code=$1`, [p, c]);
  }
  await stay('TEN-TX-1', 'T-TX-1', 'U-TX-A1-R1-B1');
  await stay('TEN-TX-2', 'T-TX-2', 'U-TX-A1-R1-B2'); // room R1 (capacity 2) is now full
  await stay('TEN-TX-3', 'T-TX-3', 'U-TX-A1-R3-B1');
  await stay('TEN-TX-4', 'T-TX-4', 'U-TX-A2-R1-B1');
  await stay('TEN-TX-5', 'T-TX-5', 'U-TX-A2-R2-B1');
  await stay('TEN-TX-6', 'T-TX-6', 'U-TX-A2-R2-B2');
  await stay('TEN-TX-B', 'T-TX-B', 'U-TX-B1-R1-B1');
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-TX-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `tx-${process.pid}-${Date.now()}-${(seq += 1)}`;
function post(path: string, s: Session, body: unknown, k: string | null = key()): Promise<Response> {
  return Promise.resolve(h.app.request(path, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }) },
    body: JSON.stringify(body),
  }));
}
const bed = (code: string) => ({ kind: 'bed', spaceCode: code });
const transfer = (over: Record<string, unknown> = {}) => ({
  tenancyCode: 'TEN-TX-4-T', rateCode: 'RATE-U-TX-A1-R5-B1', space: bed('U-TX-A1-R5-B1'), transferDate: '2026-10-15',
  expectedMoveOut: null, depositAmountCentavos: 250000, currency: 'PHP', billingCycleCode: 'CYC-TX-A', ...over,
});
const xfer = (code: string, s: Session, body: unknown, k?: string | null) => post(`/v1/tenancies/${code}/transfer`, s, body, k);
const events = async (code: string) => (await q(`SELECT o.event FROM occupancy_history o JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code=$1 ORDER BY o.history_id`, [code])).rows.map(r => r.event);
const openStay = async (code: string) => (await q(`SELECT status||'/'||upper_inf(stay) AS s FROM tenancy WHERE tenancy_code=$1`, [code])).rows[0]?.s;
const sideRows = () => count(h.fixtures, `SELECT (SELECT count(*) FROM tenancy) + (SELECT count(*) FROM occupancy_history) + (SELECT count(*) FROM inspection)
  + (SELECT count(*) FROM bill) + (SELECT count(*) FROM deposit_settlement) + (SELECT count(*) FROM audit_log WHERE action IN ('TENANCY_TRANSFER','TRANSFER_OUT','TRANSFER_IN')) AS n`);

describe('FR-002 tenancy transfer (ADR0025)', () => {
  it('TC-FR-002-APP-23 a landlord transfers a stay to a bed in another unit: 201 CREATED; the old row is only end-dated; paired transfer_out/transfer_in history, move-out inspection, final header and move-in inspection; audits; deposit stays; same key replays, changed body is KEY_REUSE', async () => {
    const identity = `SELECT row_to_json(x)::text AS j FROM (SELECT tenancy_id,tenancy_code,tenant_id,rate_id,unit_id,room_id,bed_space_id,lower(stay) AS move_in,deposit_amount,expected_move_out FROM tenancy WHERE tenancy_code='TEN-TX-4') x`;
    const [before] = (await q(identity)).rows;
    const deposits = await count(h.fixtures, 'SELECT count(*) AS n FROM deposit_settlement');
    const k = key();
    const res = await xfer('TEN-TX-4', landlord, transfer(), k);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'TEN-TX-4-T', resource: 'tenancy', code: 'CREATED' });
    expect((await q(identity)).rows[0]).toEqual(before);
    const rows = (await q(`SELECT tenancy_code, status, stay::text AS stay, closed_at IS NOT NULL AS closed, deposit_amount::text AS deposit,
      (SELECT tenant_code FROM tenant WHERE tenant_id=t.tenant_id) AS tenant FROM tenancy t WHERE tenancy_code IN ('TEN-TX-4','TEN-TX-4-T') ORDER BY tenancy_code`)).rows;
    expect(rows).toEqual([
      { tenancy_code: 'TEN-TX-4', status: 'ended', stay: '[2026-09-01,2026-10-15)', closed: true, deposit: '4000.00', tenant: 'T-TX-4' },
      { tenancy_code: 'TEN-TX-4-T', status: 'active', stay: '[2026-10-15,)', closed: false, deposit: '2500.00', tenant: 'T-TX-4' },
    ]);
    expect(await events('TEN-TX-4')).toEqual(['assign', 'transfer_out']);
    expect(await events('TEN-TX-4-T')).toEqual(['transfer_in']);
    const legs = (await q(`SELECT o.event, o.space_snapshot->>'spaceCode' AS space, o.recorded_at FROM occupancy_history o
      WHERE o.event IN ('transfer_out','transfer_in') AND o.tenancy_id IN (SELECT tenancy_id FROM tenancy WHERE tenancy_code IN ('TEN-TX-4','TEN-TX-4-T')) ORDER BY o.history_id`)).rows;
    expect(legs.map(l => [l.event, l.space])).toEqual([['transfer_out', 'U-TX-A2-R1-B1'], ['transfer_in', 'U-TX-A1-R5-B1']]);
    expect(String(legs[0].recorded_at)).toBe(String(legs[1].recorded_at));
    const insp = (await q(`SELECT i.inspection_code, i.kind, i.status FROM inspection i JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code IN ('TEN-TX-4','TEN-TX-4-T') ORDER BY i.inspection_code`)).rows;
    expect(insp).toEqual([
      { inspection_code: 'INSP-IN-TEN-TX-4', kind: 'move_in', status: 'pending' },
      { inspection_code: 'INSP-IN-TEN-TX-4-T', kind: 'move_in', status: 'pending' },
      { inspection_code: 'INSP-OUT-TEN-TX-4', kind: 'move_out', status: 'pending' },
    ]);
    const [bill] = (await q(`SELECT b.bill_number, b.kind, b.issue_date::text AS issue, b.due_date::text AS due FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TX-4'`)).rows;
    expect(bill).toEqual({ bill_number: 'FINAL-CYC-TX-A-TEN-TX-4', kind: 'final', issue: '2026-10-15', due: '2026-11-05' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-TX-4-T'`)).toBe(0);
    const trig = (await q(`SELECT a.action FROM audit_log a JOIN tenancy t ON a.target_id=t.tenancy_id::text
      WHERE t.tenancy_code IN ('TEN-TX-4','TEN-TX-4-T') AND a.actor_type='user' AND a.actor_id=$1 ORDER BY a.id`, [landlordId])).rows.map(r => r.action);
    expect(trig).toEqual(['TRANSFER_OUT', 'TRANSFER_IN']);
    const [audit] = (await q(`SELECT before_row AS before, after_row AS after FROM audit_log WHERE action='TENANCY_TRANSFER' AND target_id='TEN-TX-4-T'`)).rows;
    expect(audit.before).toEqual({ fromTenancyCode: 'TEN-TX-4', status: 'active', space: { kind: 'bed', spaceCode: 'U-TX-A2-R1-B1' } });
    expect(audit.after).toMatchObject({ tenancyCode: 'TEN-TX-4-T', fromTenancyCode: 'TEN-TX-4', fromStatus: 'ended', moveOut: '2026-10-15',
      moveOutInspectionCode: 'INSP-OUT-TEN-TX-4', finalBillNumber: 'FINAL-CYC-TX-A-TEN-TX-4', moveInInspectionCode: 'INSP-IN-TEN-TX-4-T' });
    // ADR0025 D7: no deposit row moves or is written; the old pool stays with TEN-TX-4.
    expect(await count(h.fixtures, 'SELECT count(*) AS n FROM deposit_settlement')).toBe(deposits);
    const read = await Promise.resolve(h.app.request('/v1/tenancies/TEN-TX-4-T/history', { headers: authed(landlord) }));
    expect(((await read.json()) as { items: { event: string }[] }).items.map(i => i.event)).toEqual(['transfer_in']);
    const side = await sideRows();
    const again = await xfer('TEN-TX-4', landlord, transfer(), k);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ resultId: 'TEN-TX-4-T', resource: 'tenancy', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await xfer('TEN-TX-4', landlord, transfer({ depositAmountCentavos: 1 }), k), 422, 'KEY_REUSE');
    expect(await sideRows()).toBe(side);
  });

  it('TC-FR-002-APP-24 transfer: old stay, cycle, rate or space out of scope 404 first; then 400 on billingCycleCode, space in another property, the same space, rateCode; tenant 403; bad body or no key 400; nothing written', async () => {
    const before = await sideRows();
    const hidden = await expectProblem(await xfer('TEN-TX-B', landlord, transfer({ tenancyCode: 'TEN-TX-X' })), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await xfer('TEN-TX-ZZ', landlord, transfer({ tenancyCode: 'TEN-TX-X' })), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', billingCycleCode: 'CYC-TX-B' })), 404, 'NOT_FOUND');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-B1-R1-B2' })), 404, 'NOT_FOUND');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', space: bed('U-TX-B1-R1-B2') })), 404, 'NOT_FOUND');
    // A taken tenancyCode still answers 404 when a ref is out of scope.
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-1', space: bed('U-TX-B1-R1-B2') })), 404, 'NOT_FOUND');
    const cycle = await expectProblem(await xfer('TEN-TX-3', admin, transfer({ tenancyCode: 'TEN-TX-X', billingCycleCode: 'CYC-TX-B' })), 400, 'INVALID_INPUT');
    expect(cycle.details).toEqual([{ path: 'billingCycleCode', message: 'Cycle is outside the tenancy property' }]);
    const elsewhere = await expectProblem(await xfer('TEN-TX-3', admin, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-B1-R1-B2', space: bed('U-TX-B1-R1-B2') })), 400, 'INVALID_INPUT');
    expect(elsewhere.details).toEqual([{ path: 'space', message: 'Space is outside the tenancy property' }]);
    const same = await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-A1-R3-B1', space: bed('U-TX-A1-R3-B1') })), 400, 'INVALID_INPUT');
    expect(same.detail).toBe('A transfer moves the tenant to another space.');
    expect(same.details).toEqual([{ path: 'space', message: 'Space is the current space of the tenancy' }]);
    const pinned = await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-A1-R4-B1' })), 400, 'INVALID_INPUT');
    expect(pinned.details).toEqual([{ path: 'rateCode', message: 'Rate does not match the selected space' }]);
    const off = await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-TX-OFF' })), 400, 'INVALID_INPUT');
    expect(off.details).toEqual([{ path: 'rateCode', message: 'Rate is not active' }]);
    await expectProblem(await xfer('TEN-TX-3', tenant, transfer({ tenancyCode: 'TEN-TX-X' })), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await xfer('TEN-TX-3', landlord, { ...transfer({ tenancyCode: 'TEN-TX-X' }), billingCycleCode: undefined }), 400, 'INVALID_INPUT');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', tenantCode: 'T-TX-1' })), 400, 'INVALID_INPUT');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', transferDate: '2026-02-30' })), 400, 'INVALID_INPUT');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X' }), null), 400, 'INVALID_INPUT');
    expect(await openStay('TEN-TX-3')).toBe('active/true');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM tenancy WHERE tenancy_code='TEN-TX-X'`)).toBe(0);
    expect(await sideRows()).toBe(before);
  });

  it('TC-FR-002-APP-25 transfer: an ended stay is 409 ALREADY_ENDED; transferDate on or before the move-in day is 400 on transferDate; a taken tenancyCode is 409 DUPLICATE_RESOURCE; nothing written', async () => {
    const before = await sideRows();
    await expectProblem(await xfer('TEN-TX-4', landlord, transfer({ tenancyCode: 'TEN-TX-X' })), 409, 'ALREADY_ENDED');
    const early = await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', transferDate: '2026-09-01' })), 400, 'INVALID_INPUT');
    expect(early.details).toEqual([{ path: 'transferDate', message: 'transferDate must be after moveIn' }]);
    const dup = await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-1' })), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'tenancyCode', message: 'Already exists' }]);
    expect(await openStay('TEN-TX-3')).toBe('active/true');
    expect(await sideRows()).toBe(before);
  });

  it('TC-FR-002-APP-26 booking guards on the new stay answer 409 and leave the old stay open with zero partial rows (BR-TEN-06); a move to another bed inside a full room succeeds because the old stay ends on the boundary day', async () => {
    const before = await sideRows();
    // Room R1 (capacity 2) holds TEN-TX-1 and TEN-TX-2.
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-A1-R1-B3', space: bed('U-TX-A1-R1-B3') })), 409, 'CAPACITY_EXCEEDED');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-A1-R1-B1', space: bed('U-TX-A1-R1-B1') })), 409, 'OVERLAP_REJECTED');
    await expectProblem(await xfer('TEN-TX-3', landlord, transfer({ tenancyCode: 'TEN-TX-X', rateCode: 'RATE-U-TX-A1-R2-B1', space: bed('U-TX-A1-R2-B1') })), 409, 'SPACE_RESTRICTED');
    expect(await openStay('TEN-TX-3')).toBe('active/true');
    expect(await events('TEN-TX-3')).toEqual(['assign']);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM inspection WHERE inspection_code='INSP-OUT-TEN-TX-3'`)).toBe(0);
    expect(await sideRows()).toBe(before);
    const res = await xfer('TEN-TX-1', admin, transfer({ tenancyCode: 'TEN-TX-1-T', rateCode: 'RATE-U-TX-A1-R1-B3', space: bed('U-TX-A1-R1-B3'), transferDate: '2026-10-10' }));
    expect(res.status).toBe(201);
    expect(await events('TEN-TX-1')).toEqual(['assign', 'transfer_out']);
    expect(await events('TEN-TX-1-T')).toEqual(['transfer_in']);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM tenancy t JOIN bed_space b USING(bed_space_id) JOIN room r ON r.room_id=b.room_id
      WHERE r.room_code='U-TX-A1-R1' AND t.status='active' AND t.stay @> '2026-10-10'::date`)).toBe(2);
  });

  it('TC-FR-002-APP-27 two concurrent transfers into the last slot of a room commit exactly one; the other is 409 CAPACITY_EXCEEDED and its old stay stays open', async () => {
    const results = await Promise.all([
      xfer('TEN-TX-5', landlord, transfer({ tenancyCode: 'TEN-TX-5-T', rateCode: 'RATE-U-TX-A1-R4-B1', space: bed('U-TX-A1-R4-B1') })),
      xfer('TEN-TX-6', admin, transfer({ tenancyCode: 'TEN-TX-6-T', rateCode: 'RATE-U-TX-A1-R4-B2', space: bed('U-TX-A1-R4-B2') })),
    ]);
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    await expectProblem(results.find(r => r.status === 409) as Response, 409, 'CAPACITY_EXCEEDED');
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM tenancy WHERE tenancy_code IN ('TEN-TX-5-T','TEN-TX-6-T')`)).toBe(1);
    const open = [await openStay('TEN-TX-5'), await openStay('TEN-TX-6')].sort();
    expect(open).toEqual(['active/true', 'ended/false']);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM occupancy_history WHERE event IN ('transfer_out','transfer_in')
      AND tenancy_id IN (SELECT tenancy_id FROM tenancy WHERE tenancy_code LIKE 'TEN-TX-5%' OR tenancy_code LIKE 'TEN-TX-6%')`)).toBe(2);
  });
});

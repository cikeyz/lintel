// FR-003/FR-004/FR-005/FR-025 billing run on real PostgreSQL 16 (ADR0027 as
// amended by ADR0032 D1 and D2; ADR0020 D3; UC-02; BR-BILL-01..05/13..17,
// BR-UTIL-01..16; SR-04, SR-10, SR-13; NFR-SEC-005 billing runs 5/min; FR-024
// replay; FR-008 scope) and the FR-006 run reversal (ADR0032 D3 to D9;
// BR-BILL-10/11, BR-UTIL-17, SR-07). The fixture cycles bill on dates already
// past (ADR0032 D1 refuses a run before its billing date); the date-guard
// cycles are set against the Asia/Manila date of the database clock.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../core/db.ts';
import { RateLimiter } from '../core/rate-limit.ts';
import { ORIGIN, authed, count, createUser, ensureProperty, expectProblem, harness, login, nextIp, testConfig, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-BR-A, PROP-BR-R, PROP-BR-M, PROP-BR-F, PROP-BR-C, PROP-BR-E, PROP-BR-D, PROP-BR-V
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => h.fixtures.query(text, params);

async function unit(property: string, unitCode: string): Promise<void> {
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [property, unitCode]);
}
async function room(unitCode: string, roomCode: string, capacity: number, rent: number): Promise<void> {
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,$2,'bedroom',$3 FROM rental_unit WHERE unit_code=$1`, [unitCode, roomCode, capacity]);
  for (let b = 1; b <= capacity; b += 1) {
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,'B'||$3 FROM room WHERE room_code=$1`, [roomCode, `${roomCode}-B${b}`, b]);
    await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,$2
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [`${roomCode}-B${b}`, rent]);
  }
}
/** A stay on a bed; upper null is open-ended. */
async function stay(code: string, bed: string, lower: string, upper: string | null = null, status = upper === null ? 'active' : 'ended'): Promise<void> {
  await q(`INSERT INTO tenant(registration_property_id,tenant_code,full_name)
    SELECT u.property_id,'T-'||$1,'Synthetic run tenant' FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$2`, [code, bed]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,status,closed_at)
    SELECT $1,n.tenant_id,r.rate_id,b.bed_space_id,daterange($3::date,$4::date,'[)'),$5,CASE WHEN $5='ended' THEN now() END
    FROM tenant n, bed_space b JOIN rental_rate r ON r.bed_space_id=b.bed_space_id WHERE n.tenant_code='T-'||$1 AND b.space_code=$2`, [code, bed, lower, upper, status]);
}
async function cycle(property: string, code: string, start: string, end: string, billing: string, due: string): Promise<void> {
  await q(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
    SELECT property_id,$2,$3,$4,$5,$6 FROM property WHERE property_code=$1`, [property, code, start, end, billing, due]);
}
async function rule(property: string, code: string, scope: string, method: string, opts: { unit?: string; type?: string; params?: unknown } = {}): Promise<void> {
  await q(`INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type,params)
    SELECT $2,'Synthetic '||$2,p.property_id,(SELECT unit_id FROM rental_unit WHERE unit_code=$5),$3,$4,$6,$7::jsonb FROM property p WHERE p.property_code=$1`,
  [property, code, scope, method, opts.unit ?? null, opts.type ?? null, JSON.stringify(opts.params ?? {})]);
}
async function charge(cycleCode: string, code: string, unitCode: string, type: string, amount: string, opts: { room?: string; tenancy?: string; description?: string } = {}): Promise<void> {
  const scope = opts.room ? 'room' : opts.tenancy ? 'individual' : 'unit';
  await q(`INSERT INTO utility_charge(charge_code,cycle_id,unit_id,room_id,tenancy_id,scope,utility_type,description,amount)
    SELECT $2,c.cycle_id,u.unit_id,(SELECT room_id FROM room WHERE room_code=$5),(SELECT tenancy_id FROM tenancy WHERE tenancy_code=$6),$7,$4,$8,$9::numeric
    FROM billing_cycle c, rental_unit u WHERE c.cycle_code=$1 AND u.unit_code=$3`,
  [cycleCode, code, unitCode, type, opts.room ?? null, opts.tenancy ?? null, scope, opts.description ?? `Synthetic ${code}`, amount]);
}

let tick = Date.now();
let manila: { today: string; plus1: string; plus5: string; plus31: string; minus29: string };
beforeAll(async () => {
  // The 5/min billing runs bucket (NFR-SEC-005) is exercised by its own case on a
  // frozen clock; here the clock advances one minute per request, as in the demo seed.
  h = harness({ limiter: new RateLimiter(() => (tick += 61_000)) });
  for (const p of ['PROP-BR-A', 'PROP-BR-B', 'PROP-BR-R', 'PROP-BR-M', 'PROP-BR-F', 'PROP-BR-C', 'PROP-BR-E', 'PROP-BR-D', 'PROP-BR-V']) await ensureProperty(h.fixtures, p);

  // A: the main run. Room R1 holds three beds (AC), room R2 one bed.
  await unit('PROP-BR-A', 'U-BR-A1');
  await room('U-BR-A1', 'U-BR-A1-R1', 3, 4000);
  await room('U-BR-A1', 'U-BR-A1-R2', 1, 6500);
  await room('U-BR-A1', 'U-BR-A1-R3', 1, 4000); // holds only a cancelled booking
  await stay('TEN-BR-01', 'U-BR-A1-R1-B1', '2025-10-01');
  await stay('TEN-BR-02', 'U-BR-A1-R1-B2', '2025-10-01');
  await stay('TEN-BR-05', 'U-BR-A1-R1-B3', '2025-10-01', '2025-11-01'); // ended before the period: not billed
  await stay('TEN-BR-03', 'U-BR-A1-R1-B3', '2025-11-10'); // mid-period move-in: full rent (ADR0027 D5)
  await stay('TEN-BR-04', 'U-BR-A1-R2-B1', '2025-10-01');
  await stay('TEN-BR-06', 'U-BR-A1-R3-B1', '2025-11-01', null, 'cancelled'); // cancelled booking: not billed
  await cycle('PROP-BR-A', 'CYC-BR-A-2025-11', '2025-11-01', '2025-12-01', '2025-12-01', '2025-12-05');
  await rule('PROP-BR-A', 'RULE-BR-A-UNIT', 'unit', 'equal');
  await rule('PROP-BR-A', 'RULE-BR-A-ROOM', 'room', 'room_based');
  await rule('PROP-BR-A', 'RULE-BR-A-IND', 'individual', 'equal');
  await charge('CYC-BR-A-2025-11', 'CHG-BR-A-EL', 'U-BR-A1', 'electricity', '1000.00', { description: 'Unit electricity' });
  await charge('CYC-BR-A-2025-11', 'CHG-BR-A-WA', 'U-BR-A1', 'water', '100.03', { description: 'Unit water' });
  await charge('CYC-BR-A-2025-11', 'CHG-BR-A-AC1', 'U-BR-A1', 'aircon', '2400.00', { room: 'U-BR-A1-R1', description: 'Room 1 aircon' });
  await charge('CYC-BR-A-2025-11', 'CHG-BR-A-AC2', 'U-BR-A1', 'aircon', '900.00', { room: 'U-BR-A1-R2', description: 'Room 2 aircon' });
  await charge('CYC-BR-A-2025-11', 'CHG-BR-A-IND', 'U-BR-A1', 'other', '150.00', { tenancy: 'TEN-BR-02', description: 'Extra key' });
  // A second cycle of A starting in the same calendar month (ADR0032 D2: BILL-<cycleCode>-<tenancyCode>, no collision).
  await cycle('PROP-BR-A', 'CYC-BR-A-2025-11B', '2025-11-15', '2025-12-15', '2025-12-15', '2025-12-20');
  await charge('CYC-BR-A-2025-11B', 'CHG-BR-A-EL-B', 'U-BR-A1', 'electricity', '400.00');
  // A December cycle whose fourth bill number is already held by a bill the run does not write (ADR0027 D7 409).
  await cycle('PROP-BR-A', 'CYC-BR-A-2025-10', '2025-10-01', '2025-11-01', '2025-11-01', '2025-11-05');
  await cycle('PROP-BR-A', 'CYC-BR-A-2025-12', '2025-12-01', '2026-01-01', '2026-01-01', '2026-01-05');
  await charge('CYC-BR-A-2025-12', 'CHG-BR-A-EL-D', 'U-BR-A1', 'electricity', '400.00');
  await q(`INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
    SELECT 'BILL-2025-12-TEN-BR-04',c.cycle_id,t.tenancy_id,'regular','2025-11-01','2025-11-05' FROM billing_cycle c, tenancy t
    WHERE c.cycle_code='CYC-BR-A-2025-10' AND t.tenancy_code='TEN-BR-04'`);

  // B: out of the landlord's scope.
  await unit('PROP-BR-B', 'U-BR-B1');
  await room('U-BR-B1', 'U-BR-B1-R1', 1, 4000);
  await stay('TEN-BR-B1', 'U-BR-B1-R1-B1', '2025-10-01');
  await cycle('PROP-BR-B', 'CYC-BR-B-2025-11', '2025-11-01', '2025-12-01', '2025-12-01', '2025-12-05');

  // R: one refusal per cycle (each cycle carries one charge).
  await unit('PROP-BR-R', 'U-BR-R1');
  await room('U-BR-R1', 'U-BR-R1-R1', 2, 4000);
  await room('U-BR-R1', 'U-BR-R1-R2', 2, 4000); // no stays
  await stay('TEN-BR-R1', 'U-BR-R1-R1-B1', '2025-10-01');
  await stay('TEN-BR-R2', 'U-BR-R1-R1-B2', '2025-10-01');
  await rule('PROP-BR-R', 'RULE-BR-R-EL1', 'unit', 'equal', { type: 'electricity' });
  await rule('PROP-BR-R', 'RULE-BR-R-EL2', 'unit', 'equal', { type: 'electricity', unit: 'U-BR-R1' });
  await rule('PROP-BR-R', 'RULE-BR-R-WA', 'unit', 'included', { type: 'water' });
  await rule('PROP-BR-R', 'RULE-BR-R-NET', 'unit', 'fixed', { type: 'internet', params: { fixedShares: [{ tenancyCode: 'TEN-BR-R1', amountCentavos: 50000 }, { tenancyCode: 'TEN-BR-R2', amountCentavos: 30000 }] } });
  await rule('PROP-BR-R', 'RULE-BR-R-ROOM', 'room', 'room_based');
  const refusals: [string, string, string, string, string?][] = [
    ['CYC-BR-R-NORULE', '2026-01-01', 'CHG-BR-R-AC', 'aircon'],
    ['CYC-BR-R-TWO', '2026-02-01', 'CHG-BR-R-EL', 'electricity'],
    ['CYC-BR-R-INCL', '2026-03-01', 'CHG-BR-R-WA', 'water'],
    ['CYC-BR-R-FIXED', '2026-04-01', 'CHG-BR-R-NET', 'internet'],
    ['CYC-BR-R-EMPTY', '2026-05-01', 'CHG-BR-R-RM2', 'other', 'U-BR-R1-R2'],
  ];
  for (const [c, start, chg, type, rm] of refusals) {
    const end = `${start.slice(0, 5)}${String(Number(start.slice(5, 7)) + 1).padStart(2, '0')}-01`;
    await cycle('PROP-BR-R', c, start, end, end, end);
    await charge(c, chg, 'U-BR-R1', type, '900.00', rm ? { room: rm } : {});
  }

  // M: occupancy_day, fixed amount and fixed percentage; a restricted bed; credit forward.
  await unit('PROP-BR-M', 'U-BR-M1');
  await room('U-BR-M1', 'U-BR-M1-R1', 4, 3000);
  await stay('TEN-BR-M1', 'U-BR-M1-R1-B1', '2025-10-01');
  await stay('TEN-BR-M2', 'U-BR-M1-R1-B2', '2025-11-16'); // 15 of 30 days
  await stay('TEN-BR-M3', 'U-BR-M1-R1-B3', '2025-10-01'); // its bed is restricted below
  await stay('TEN-BR-M4', 'U-BR-M1-R1-B4', '2025-10-01', '2025-11-11'); // 10 of 30 days
  // Fixture only: restriction normally comes from the Upkeep restriction flow (migration 009 guard).
  await q(`BEGIN; SET LOCAL session_replication_role = replica;
    UPDATE bed_space SET restriction_state='restricted',restricted_at=now(),restriction_reason='Synthetic unfit' WHERE space_code='U-BR-M1-R1-B3'; COMMIT;`);
  await rule('PROP-BR-M', 'RULE-BR-M-EL', 'unit', 'occupancy_day', { type: 'electricity' });
  await rule('PROP-BR-M', 'RULE-BR-M-WA', 'unit', 'fixed', { type: 'water', params: { fixedShares: [{ tenancyCode: 'TEN-BR-M1', amountCentavos: 20000 }, { tenancyCode: 'TEN-BR-M2', amountCentavos: 10000 }] } });
  await rule('PROP-BR-M', 'RULE-BR-M-NET', 'unit', 'fixed', { type: 'internet', params: { fixedShares: [{ tenancyCode: 'TEN-BR-M1', pctBasisPoints: 5000 }, { tenancyCode: 'TEN-BR-M2', pctBasisPoints: 3000 }, { tenancyCode: 'TEN-BR-M4', pctBasisPoints: 2000 }] } });
  await cycle('PROP-BR-M', 'CYC-BR-M-2025-10', '2025-10-01', '2025-11-01', '2025-11-01', '2025-11-05');
  await cycle('PROP-BR-M', 'CYC-BR-M-2025-11', '2025-11-01', '2025-12-01', '2025-12-01', '2025-12-05');
  await charge('CYC-BR-M-2025-11', 'CHG-BR-M-EL', 'U-BR-M1', 'electricity', '1000.00');
  await charge('CYC-BR-M-2025-11', 'CHG-BR-M-WA', 'U-BR-M1', 'water', '300.00');
  await charge('CYC-BR-M-2025-11', 'CHG-BR-M-NET', 'U-BR-M1', 'internet', '1000.01');
  // TEN-BR-M1 overpaid an earlier bill by PHP 500 (migration 015 stores the credit).
  const [prior] = (await q(`INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
    SELECT 'BILL-BR-M1-PRIOR',c.cycle_id,t.tenancy_id,'regular','2025-11-01','2025-11-05' FROM billing_cycle c, tenancy t
    WHERE c.cycle_code='CYC-BR-M-2025-10' AND t.tenancy_code='TEN-BR-M1' RETURNING bill_id`)).rows;
  await q(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) VALUES($1,'rent','rent','Synthetic prior rent',1000)`, [prior.bill_id]);
  await q(`INSERT INTO payment(bill_id,amount,transaction_reference) VALUES($1,1500,'BR-M1-OVERPAY')`, [prior.bill_id]);

  // F: a run that fails after partial writes (fixture trigger), C: a concurrent pair, E: an empty cycle.
  for (const p of ['F', 'C']) {
    await unit(`PROP-BR-${p}`, `U-BR-${p}1`);
    await room(`U-BR-${p}1`, `U-BR-${p}1-R1`, 2, 4000);
    await stay(`TEN-BR-${p}1`, `U-BR-${p}1-R1-B1`, '2025-10-01');
    await stay(`TEN-BR-${p}2`, `U-BR-${p}1-R1-B2`, '2025-10-01');
    await rule(`PROP-BR-${p}`, `RULE-BR-${p}-UNIT`, 'unit', 'equal');
    await cycle(`PROP-BR-${p}`, `CYC-BR-${p}-2025-11`, '2025-11-01', '2025-12-01', '2025-12-01', '2025-12-05');
    await charge(`CYC-BR-${p}-2025-11`, `CHG-BR-${p}-EL`, `U-BR-${p}1`, 'electricity', '500.00', { description: p === 'F' ? 'Synthetic failing line' : 'Unit electricity' });
  }
  await cycle('PROP-BR-E', 'CYC-BR-E-2025-11', '2025-11-01', '2025-12-01', '2025-12-01', '2025-12-05');

  // D: the ADR0032 D1 billing-date guard, against the Asia/Manila date of the database clock. FUT bills tomorrow
  // (arrears, with a charge no rule matches, so the date answer must come before FR-004); TODAY bills today for a
  // period that starts tomorrow (advance billing: no period-start refusal).
  [manila] = (await q(`SELECT d::text AS today, (d + 1)::text AS plus1, (d + 5)::text AS plus5, (d + 31)::text AS plus31, (d - 29)::text AS minus29
    FROM (SELECT (now() AT TIME ZONE 'Asia/Manila')::date AS d) x`)).rows as typeof manila[];
  await unit('PROP-BR-D', 'U-BR-D1');
  await room('U-BR-D1', 'U-BR-D1-R1', 1, 4000);
  await stay('TEN-BR-D1', 'U-BR-D1-R1-B1', '2025-10-01');
  await cycle('PROP-BR-D', 'CYC-BR-D-FUT', manila.minus29, manila.plus1, manila.plus1, manila.plus5);
  await charge('CYC-BR-D-FUT', 'CHG-BR-D-AC', 'U-BR-D1', 'aircon', '900.00');
  await cycle('PROP-BR-D', 'CYC-BR-D-TODAY', manila.plus1, manila.plus31, manila.today, manila.plus5);

  // V: the ADR0032 run reversal. SEP is posted by a run and reversed; OCT stays open. A final bill naming SEP,
  // with a payment, is not part of the run (D5).
  await unit('PROP-BR-V', 'U-BR-V1');
  await room('U-BR-V1', 'U-BR-V1-R1', 2, 3500);
  await stay('TEN-BR-V1', 'U-BR-V1-R1-B1', '2025-08-01');
  await stay('TEN-BR-V2', 'U-BR-V1-R1-B2', '2025-08-01');
  await rule('PROP-BR-V', 'RULE-BR-V-UNIT', 'unit', 'equal');
  await cycle('PROP-BR-V', 'CYC-BR-V-2025-09', '2025-09-01', '2025-10-01', '2025-10-01', '2025-10-05');
  await charge('CYC-BR-V-2025-09', 'CHG-BR-V-EL', 'U-BR-V1', 'electricity', '300.01', { description: 'Unit electricity' });
  await cycle('PROP-BR-V', 'CYC-BR-V-2025-10', '2025-10-01', '2025-11-01', '2025-11-01', '2025-11-05');

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-BR-A', 'PROP-BR-R', 'PROP-BR-M', 'PROP-BR-F', 'PROP-BR-C', 'PROP-BR-E', 'PROP-BR-D', 'PROP-BR-V'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

let seq = 0;
const key = () => `br-${process.pid}-${Date.now()}-${(seq += 1)}`;
function run(s: Session, body: unknown, k: string | null = key(), extra: Record<string, string> = {}): Promise<Response> {
  return Promise.resolve(h.app.request('/v1/billing/runs', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }), ...extra },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
}
function reverse(s: Session, cycleCode: string, body: unknown = { reason: 'Wrong electricity reading' }, k: string | null = key(), extra: Record<string, string> = {}): Promise<Response> {
  return Promise.resolve(h.app.request(`/v1/billing/runs/${cycleCode}/reversal`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s), ...(k === null ? {} : { 'Idempotency-Key': k }), ...extra },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
}
/** Every row a run writes, across the whole clone. */
const written = () => count(h.fixtures, `SELECT (SELECT count(*) FROM bill) + (SELECT count(*) FROM bill_item) + (SELECT count(*) FROM utility_allocation)
  + (SELECT count(*) FROM outbox) + (SELECT count(*) FROM credit_application) + (SELECT count(*) FROM billing_cycle WHERE status='posted')
  + (SELECT count(*) FROM audit_log) + (SELECT count(*) FROM billing_run_reversal) AS n`);
const cycleState = async (code: string) => (await q(`SELECT status, posted_at IS NOT NULL AS posted, run_idempotency_key IS NOT NULL AS keyed FROM billing_cycle WHERE cycle_code=$1`, [code])).rows[0];
const lines = async (billNumber: string) => (await q(`SELECT i.item_key, i.kind, i.description, i.amount::text AS amount, i.allocation_id IS NOT NULL AS allocated
  FROM bill_item i JOIN bill b USING(bill_id) WHERE b.bill_number=$1 ORDER BY i.item_id`, [billNumber])).rows;
const shares = async (chargeCode: string) => (await q(`SELECT t.tenancy_code, a.amount::text AS amount, a.occupant_count, a.days_present, a.days_total,
  a.fixed_amount::text AS fixed_amount, a.fixed_pct::text AS fixed_pct, r.rule_code
  FROM utility_allocation a JOIN utility_charge c USING(charge_id) JOIN tenancy t ON t.tenancy_id=a.tenancy_id JOIN allocation_rule r ON r.rule_id=a.allocation_rule_id
  WHERE c.charge_code=$1 ORDER BY t.tenancy_code`, [chargeCode])).rows;

describe('FR-003 billing run (ADR0027)', () => {
  it('TC-FR-003-APP-27 a landlord runs an open cycle: 201 POSTED; one regular bill per billed stay with the pinned rent and one line per positive allocation; Largest Remainder shares; the cycle is posted with a hashed run key; audit BILLING_RUN; the statement reads the bill', async () => {
    const k = key();
    const res = await run(landlord, { cycleCode: 'CYC-BR-A-2025-11' }, k);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    expect(await res.json()).toEqual({ resultId: 'CYC-BR-A-2025-11', resource: 'billing_cycle', code: 'POSTED' });
    const bills = (await q(`SELECT b.bill_number, t.tenancy_code, b.kind, b.issue_date::text AS issue, b.due_date::text AS due
      FROM bill b JOIN tenancy t USING(tenancy_id) JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-A-2025-11' ORDER BY b.bill_id`)).rows;
    expect(bills).toEqual(['01', '02', '03', '04'].map(n => ({ bill_number: `BILL-2025-11-TEN-BR-${n}`, tenancy_code: `TEN-BR-${n}`, kind: 'regular', issue: '2025-12-01', due: '2025-12-05' })));
    const chargeId = async (code: string) => (await q(`SELECT charge_id FROM utility_charge WHERE charge_code=$1`, [code])).rows[0].charge_id;
    const [el, wa, ac1, ac2, ind] = [await chargeId('CHG-BR-A-EL'), await chargeId('CHG-BR-A-WA'), await chargeId('CHG-BR-A-AC1'), await chargeId('CHG-BR-A-AC2'), await chargeId('CHG-BR-A-IND')];
    const rent = { item_key: 'rent', kind: 'rent', description: 'Bed space rent, November 2025', allocated: false };
    const util = (id: string, description: string, amount: string) => ({ item_key: `util:${id}`, kind: 'utility', description, amount, allocated: true });
    expect(await lines('BILL-2025-11-TEN-BR-01')).toEqual([{ ...rent, amount: '4000.00' }, util(el, 'Unit electricity', '250.00'), util(wa, 'Unit water', '25.01'), util(ac1, 'Room 1 aircon', '800.00')]);
    expect(await lines('BILL-2025-11-TEN-BR-02')).toEqual([{ ...rent, amount: '4000.00' }, util(el, 'Unit electricity', '250.00'), util(wa, 'Unit water', '25.01'), util(ac1, 'Room 1 aircon', '800.00'), util(ind, 'Extra key', '150.00')]);
    expect(await lines('BILL-2025-11-TEN-BR-03')).toEqual([{ ...rent, amount: '4000.00' }, util(el, 'Unit electricity', '250.00'), util(wa, 'Unit water', '25.01'), util(ac1, 'Room 1 aircon', '800.00')]);
    expect(await lines('BILL-2025-11-TEN-BR-04')).toEqual([{ ...rent, amount: '6500.00' }, util(el, 'Unit electricity', '250.00'), util(wa, 'Unit water', '25.00'), util(ac2, 'Room 2 aircon', '900.00')]);
    expect((await shares('CHG-BR-A-WA')).map(s => [s.tenancy_code, s.amount, s.occupant_count, s.rule_code])).toEqual([
      ['TEN-BR-01', '25.01', 4, 'RULE-BR-A-UNIT'], ['TEN-BR-02', '25.01', 4, 'RULE-BR-A-UNIT'], ['TEN-BR-03', '25.01', 4, 'RULE-BR-A-UNIT'], ['TEN-BR-04', '25.00', 4, 'RULE-BR-A-UNIT']]);
    expect((await shares('CHG-BR-A-AC1')).map(s => [s.tenancy_code, s.amount, s.occupant_count, s.rule_code])).toEqual([
      ['TEN-BR-01', '800.00', 3, 'RULE-BR-A-ROOM'], ['TEN-BR-02', '800.00', 3, 'RULE-BR-A-ROOM'], ['TEN-BR-03', '800.00', 3, 'RULE-BR-A-ROOM']]);
    expect((await shares('CHG-BR-A-AC2')).map(s => [s.tenancy_code, s.amount, s.occupant_count])).toEqual([['TEN-BR-04', '900.00', 1]]);
    expect((await shares('CHG-BR-A-IND')).map(s => [s.tenancy_code, s.amount, s.occupant_count, s.rule_code])).toEqual([['TEN-BR-02', '150.00', 1, 'RULE-BR-A-IND']]);
    // A6 zero variance per charge.
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM utility_charge c JOIN billing_cycle b USING(cycle_id)
      WHERE b.cycle_code='CYC-BR-A-2025-11' AND c.amount <> (SELECT coalesce(sum(amount),0) FROM utility_allocation a WHERE a.charge_id=c.charge_id)`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code IN ('TEN-BR-05','TEN-BR-06')`)).toBe(0);
    const [posted] = (await q(`SELECT status, posted_at IS NOT NULL AS posted, run_idempotency_key AS run_key FROM billing_cycle WHERE cycle_code='CYC-BR-A-2025-11'`)).rows;
    expect(posted.status).toBe('posted');
    expect(posted.posted).toBe(true);
    expect(posted.run_key).toMatch(/^[0-9a-f]{64}$/);
    expect(posted.run_key).not.toContain(k);
    const audits = (await q(`SELECT actor_id, target_type, before_row AS before, after_row AS after FROM audit_log WHERE action='BILLING_RUN' AND target_id='CYC-BR-A-2025-11'`)).rows;
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ actor_id: landlordId, target_type: 'billing_cycle', before: { status: 'open' } });
    expect(audits[0].after).toEqual({ status: 'posted', billCount: 4, lineCount: 17, allocationCount: 13, reminderCount: 4, billedCentavos: 2305003 });
    const statement = await Promise.resolve(h.app.request('/v1/bills/BILL-2025-11-TEN-BR-02', { headers: authed(landlord) }));
    expect(statement.status).toBe(200);
    const body = await statement.json() as { billedCentavos: number; items: { kind: string; itemKey: string; allocation?: { ruleCode: string; inputs: { occupantCount: number } } }[] };
    expect(body.billedCentavos).toBe(522501);
    expect(body.items.find(i => i.itemKey === `util:${ac1}`)?.allocation).toMatchObject({ ruleCode: 'RULE-BR-A-ROOM', inputs: { occupantCount: 3 } });
  });

  it('TC-FR-025-APP-01 the run queues one pending reminder row per regular bill, keyed REMINDER:<cycle>:<tenancy>:<first overdue day>', async () => {
    const rows = (await q(`SELECT o.aggregate, o.topic, o.status, o.payload->>'bill_number' AS bill, o.event_key = 'REMINDER:'||b.cycle_id||':'||b.tenancy_id||':2025-12-06' AS keyed
      FROM outbox o JOIN bill b ON b.bill_number = o.payload->>'bill_number' JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-A-2025-11' ORDER BY b.bill_id`)).rows;
    expect(rows).toEqual(['01', '02', '03', '04'].map(n => ({ aggregate: 'bill', topic: 'reminder', status: 'pending', bill: `BILL-2025-11-TEN-BR-${n}`, keyed: true })));
  });

  it('TC-FR-003-APP-28 a same-key replay is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; a changed body is KEY_REUSE; scope is re-checked before a replay; another key on the posted cycle is the 200 POSTED existing result with replay false; nothing is written, including for a seed-posted cycle', async () => {
    const u = await createUser(h.fixtures, 'landlord', { grants: ['PROP-BR-E', 'PROP-BR-A'] });
    const l2 = await login(h, u.email);
    const k = key();
    const first = await run(l2, { cycleCode: 'CYC-BR-E-2025-11' }, k);
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ resultId: 'CYC-BR-E-2025-11', resource: 'billing_cycle', code: 'POSTED' });
    // ADR0027 D14: no stay and no charge posts with no bill.
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-E-2025-11'`)).toBe(0);
    const before = await written();
    const replay = await run(l2, { cycleCode: 'CYC-BR-E-2025-11' }, k);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'CYC-BR-E-2025-11', resource: 'billing_cycle', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await run(l2, { cycleCode: 'CYC-BR-A-2025-11' }, k), 422, 'KEY_REUSE');
    await q(`DELETE FROM user_property_access WHERE user_id=$1 AND property_id=(SELECT property_id FROM property WHERE property_code='PROP-BR-E')`, [u.id]);
    await expectProblem(await run(l2, { cycleCode: 'CYC-BR-E-2025-11' }, k), 404, 'NOT_FOUND');
    for (const [s, code] of [[landlord, 'CYC-BR-A-2025-11'], [admin, 'CYC-BR-A-2025-11'], [admin, 'CYC-2026-09']] as const) {
      const again = await run(s, { cycleCode: code });
      expect(again.status).toBe(200);
      expect(again.headers.get('X-Idempotent-Replay')).toBe('false');
      expect(await again.json()).toEqual({ resultId: code, resource: 'billing_cycle', code: 'POSTED' });
    }
    // The existing-result answer stores no replay fact, so its key answers the same again.
    const k2 = key();
    expect((await run(admin, { cycleCode: 'CYC-BR-A-2025-11' }, k2)).status).toBe(200);
    expect((await run(admin, { cycleCode: 'CYC-BR-A-2025-11' }, k2)).status).toBe(200);
    expect(await written()).toBe(before);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='BILLING_RUN' AND target_id IN ('CYC-BR-A-2025-11','CYC-2026-09')`)).toBe(1);
  });

  it('TC-FR-003-APP-29 an unknown or out-of-scope cycle is the same 404; a tenant is 403; a bad body, content type, Origin, CSRF token or a missing key is rejected; nothing is written', async () => {
    const before = await written();
    const hidden = await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-B-2025-11' }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-NOPE' }), 404, 'NOT_FOUND');
    expect(hidden).toEqual(unknown);
    await expectProblem(await run(tenant, { cycleCode: 'CYC-BR-B-2025-11' }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await run(admin, {}), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, { cycleCode: 'cyc-lower' }), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, { cycleCode: 'CYC-BR-B-2025-11', propertyCode: 'PROP-BR-B' }), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, '{"cycleCode":'), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, { cycleCode: 'CYC-BR-B-2025-11' }, key(), { 'Content-Type': 'text/plain' }), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, { cycleCode: 'CYC-BR-B-2025-11' }, null), 400, 'INVALID_INPUT');
    await expectProblem(await run(admin, { cycleCode: 'CYC-BR-B-2025-11' }, key(), { Origin: 'http://evil.example' }), 403, 'CSRF_ORIGIN');
    await expectProblem(await run(admin, { cycleCode: 'CYC-BR-B-2025-11' }, key(), { 'X-CSRF-Token': 'wrong' }), 403, 'CSRF_TOKEN');
    expect(await cycleState('CYC-BR-B-2025-11')).toEqual({ status: 'open', posted: false, keyed: false });
    expect(await written()).toBe(before);
  });

  it('TC-FR-003-APP-30 two concurrent runs of one cycle post it once: one 201 POSTED and one 200 POSTED existing result; one set of bills and one audit row', async () => {
    const results = await Promise.all([run(landlord, { cycleCode: 'CYC-BR-C-2025-11' }), run(admin, { cycleCode: 'CYC-BR-C-2025-11' })]);
    expect(results.map(r => r.status).sort()).toEqual([200, 201]);
    for (const r of results) expect(await r.json()).toMatchObject({ resultId: 'CYC-BR-C-2025-11', code: 'POSTED' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-C-2025-11'`)).toBe(2);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM utility_allocation a JOIN utility_charge c USING(charge_id) WHERE c.charge_code='CHG-BR-C-EL'`)).toBe(2);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='BILLING_RUN' AND target_id='CYC-BR-C-2025-11'`)).toBe(1);
  });

  it('TC-FR-003-APP-31 a failure after partial writes rolls back every row (500 INTERNAL, cycle still open, no audit or replay fact); once the cause is gone the same cycle posts', async () => {
    // Fixture only: a trigger that fails the utility line of the first bill, after allocations, a bill header and its rent line are written.
    await q(`CREATE FUNCTION br_fail_line() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.description='Synthetic failing line' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER br_fail_line BEFORE INSERT ON bill_item FOR EACH ROW EXECUTE FUNCTION br_fail_line();`);
    const before = await written();
    const k = key();
    try {
      await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-F-2025-11' }, k), 500, 'INTERNAL');
    } finally {
      await q(`DROP TRIGGER br_fail_line ON bill_item; DROP FUNCTION br_fail_line();`);
    }
    expect(await written()).toBe(before);
    expect(await cycleState('CYC-BR-F-2025-11')).toEqual({ status: 'open', posted: false, keyed: false });
    const retry = await run(landlord, { cycleCode: 'CYC-BR-F-2025-11' }, k);
    expect(retry.status).toBe(201);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-F-2025-11'`)).toBe(2);
  });

  it('TC-FR-003-APP-32 a bill number already held by a bill the run did not write is 409 DUPLICATE_RESOURCE naming cycleCode; the bills, lines and allocations already written roll back', async () => {
    const before = await written();
    const dup = await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-A-2025-12' }), 409, 'DUPLICATE_RESOURCE');
    expect(dup.details).toEqual([{ path: 'cycleCode', message: 'Already exists' }]);
    expect(await written()).toBe(before);
    expect(await cycleState('CYC-BR-A-2025-12')).toEqual({ status: 'open', posted: false, keyed: false });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM utility_allocation a JOIN utility_charge c USING(charge_id) WHERE c.charge_code='CHG-BR-A-EL-D'`)).toBe(0);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-A-2025-12'`)).toBe(0);
  });

  it('TC-FR-003-APP-46 a second cycle of the property that starts in the same month (not on the first) numbers its bills BILL-<cycleCode>-<tenancyCode> and posts: 201, no collision with the first-of-month BILL-<YYYY-MM> numbers, which do not change', async () => {
    const res = await run(landlord, { cycleCode: 'CYC-BR-A-2025-11B' });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ resultId: 'CYC-BR-A-2025-11B', resource: 'billing_cycle', code: 'POSTED' });
    const numbers = async (code: string) => (await q(`SELECT b.bill_number FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code=$1 ORDER BY b.bill_id`, [code])).rows.map(r => r.bill_number);
    expect(await numbers('CYC-BR-A-2025-11B')).toEqual(['01', '02', '03', '04'].map(n => `BILL-CYC-BR-A-2025-11B-TEN-BR-${n}`));
    expect(await numbers('CYC-BR-A-2025-11')).toEqual(['01', '02', '03', '04'].map(n => `BILL-2025-11-TEN-BR-${n}`));
    expect((await lines('BILL-CYC-BR-A-2025-11B-TEN-BR-04')).map(l => [l.item_key.replace(/\d+$/, 'n'), l.amount])).toEqual([['rent', '6500.00'], ['util:n', '100.00']]);
    expect(await cycleState('CYC-BR-A-2025-11B')).toEqual({ status: 'posted', posted: true, keyed: true });
    const reminders = (await q(`SELECT o.payload->>'bill_number' AS bill FROM outbox o WHERE o.payload->>'bill_number' LIKE 'BILL-CYC-BR-A-2025-11B-%' ORDER BY 1`)).rows.map(r => r.bill);
    expect(reminders).toHaveLength(4);
  });

  it('TC-FR-003-APP-45 a run before the billing date (Asia/Manila date of the request, not the session date) is 422 UNPROCESSABLE rule FR-003 naming the billing date, before the FR-004 charge refusals, with zero writes; a run on the billing date posts even when the period starts later (no period-start refusal)', async () => {
    const before = await written();
    const early = await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-D-FUT' }), 422, 'UNPROCESSABLE');
    expect(early.rule).toBe('FR-003');
    expect(early.detail).toContain(manila.plus1);
    expect(early.details).toEqual([{ path: 'cycleCode', message: `Billing date ${manila.plus1}` }]);
    expect(await cycleState('CYC-BR-D-FUT')).toEqual({ status: 'open', posted: false, keyed: false });
    expect(await written()).toBe(before);
    // An app connection whose session time zone puts current_date one day away from the Asia/Manila date right now.
    const [{ hour }] = (await q(`SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Manila')::int AS hour`)).rows;
    const zone = hour < 20 ? 'Etc/GMT+12' : 'Etc/GMT-14'; // UTC-12 is the day before Manila until 20:00 Manila; UTC+14 the day after from 18:00
    const skewed = createDatabase(testConfig().databaseUrl);
    skewed.pool.on('connect', client => { void client.query(`SET TIME ZONE '${zone}'`); });
    const hs = harness({ config: h.config, database: skewed, limiter: new RateLimiter(() => (tick += 61_000)) });
    const main = h;
    h = hs;
    try {
      const [clock] = (await skewed.pool.query(`SELECT current_date::text AS session, (now() AT TIME ZONE 'Asia/Manila')::date::text AS manila`)).rows;
      expect(clock.session).not.toBe(clock.manila);
      const again = await expectProblem(await run(landlord, { cycleCode: 'CYC-BR-D-FUT' }), 422, 'UNPROCESSABLE');
      expect(again.rule).toBe('FR-003');
      expect(await written()).toBe(before);
      const onTime = await run(landlord, { cycleCode: 'CYC-BR-D-TODAY' });
      expect(onTime.status).toBe(201);
      expect(await onTime.json()).toEqual({ resultId: 'CYC-BR-D-TODAY', resource: 'billing_cycle', code: 'POSTED' });
    } finally {
      h = main;
      await hs.close();
    }
    const number = manila.plus1.endsWith('-01') ? `BILL-${manila.plus1.slice(0, 7)}-TEN-BR-D1` : 'BILL-CYC-BR-D-TODAY-TEN-BR-D1';
    const bills = (await q(`SELECT b.bill_number, b.issue_date::text AS issue FROM bill b JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-D-TODAY'`)).rows;
    expect(bills).toEqual([{ bill_number: number, issue: manila.today }]);
    expect(await cycleState('CYC-BR-D-FUT')).toEqual({ status: 'open', posted: false, keyed: false });
  });

  it('TC-NFR-SEC-005-APP-13 POST /v1/billing/runs allows 5 per minute per user, then 429 with Retry-After and no write; another user is unaffected', async () => {
    const l = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-BR-B'] })).email);
    const frozen = harness({ config: h.config, limiter: new RateLimiter(() => 1_000_000) });
    const main = h;
    h = frozen;
    try {
      const before = await written();
      for (let i = 0; i < 5; i += 1) await expectProblem(await run(l, { cycleCode: 'CYC-BR-NOPE' }), 404, 'NOT_FOUND');
      const limited = await run(l, { cycleCode: 'CYC-BR-B-2025-11' });
      await expectProblem(limited.clone(), 429, 'RATE_LIMITED');
      expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
      expect(await cycleState('CYC-BR-B-2025-11')).toEqual({ status: 'open', posted: false, keyed: false });
      await expectProblem(await run(admin, { cycleCode: 'CYC-BR-NOPE' }), 404, 'NOT_FOUND');
      expect(await written()).toBe(before);
    } finally {
      h = main;
      await frozen.close();
    }
  });
});

describe('FR-004 billing run allocation (ADR0027)', () => {
  it('TC-FR-004-APP-24 a charge with no matching rule, two matching rules, an included rule, invalid fixed shares or no eligible recipient is 422 UNPROCESSABLE rule FR-004 naming the charge; nothing is written and the cycle stays open', async () => {
    const before = await written();
    for (const [code, charge, reason] of [
      ['CYC-BR-R-NORULE', 'CHG-BR-R-AC', /no active allocation rule/],
      ['CYC-BR-R-TWO', 'CHG-BR-R-EL', /more than one active allocation rule/],
      ['CYC-BR-R-INCL', 'CHG-BR-R-WA', /included/],
      ['CYC-BR-R-FIXED', 'CHG-BR-R-NET', /fixed shares/],
      ['CYC-BR-R-EMPTY', 'CHG-BR-R-RM2', /no eligible recipient/],
    ] as const) {
      const p = await expectProblem(await run(landlord, { cycleCode: code }), 422, 'UNPROCESSABLE');
      expect(p.rule).toBe('FR-004');
      expect(p.detail).toMatch(reason);
      expect(p.detail).toContain(charge);
      expect(p.details).toEqual([{ path: 'cycleCode', message: charge }]);
      expect(await cycleState(code)).toEqual({ status: 'open', posted: false, keyed: false });
    }
    expect(await written()).toBe(before);
  });

  it('TC-FR-004-APP-25 occupancy_day, fixed amount and fixed percentage shares by Largest Remainder with their input snapshots; a restricted bed is outside the shared denominators but keeps its rent; open credit is consumed by the new bill (ADR0021)', async () => {
    const res = await run(admin, { cycleCode: 'CYC-BR-M-2025-11' });
    expect(res.status).toBe(201);
    expect((await shares('CHG-BR-M-EL')).map(s => [s.tenancy_code, s.amount, s.days_present, s.days_total, s.occupant_count])).toEqual([
      ['TEN-BR-M1', '545.45', 30, 55, null], ['TEN-BR-M2', '272.73', 15, 55, null], ['TEN-BR-M4', '181.82', 10, 55, null]]);
    expect((await shares('CHG-BR-M-WA')).map(s => [s.tenancy_code, s.amount, s.fixed_amount, s.fixed_pct])).toEqual([
      ['TEN-BR-M1', '200.00', '200.00', null], ['TEN-BR-M2', '100.00', '100.00', null]]);
    expect((await shares('CHG-BR-M-NET')).map(s => [s.tenancy_code, s.amount, s.fixed_amount, s.fixed_pct])).toEqual([
      ['TEN-BR-M1', '500.01', null, '50.00'], ['TEN-BR-M2', '300.00', null, '30.00'], ['TEN-BR-M4', '200.00', null, '20.00']]);
    expect(await lines('BILL-2025-11-TEN-BR-M3')).toEqual([{ item_key: 'rent', kind: 'rent', description: 'Bed space rent, November 2025', amount: '3000.00', allocated: false }]);
    expect((await lines('BILL-2025-11-TEN-BR-M4')).map(l => l.amount)).toEqual(['3000.00', '181.82', '200.00']);
    const [credit] = (await q(`SELECT a.amount::text AS amount, v.balance::text AS balance FROM credit_application a JOIN bill b USING(bill_id) JOIN v_bill_paid v ON v.bill_id=b.bill_id
      WHERE b.bill_number='BILL-2025-11-TEN-BR-M1'`)).rows;
    expect(credit).toEqual({ amount: '500.00', balance: '3745.46' });
    const read = await Promise.resolve(h.app.request('/v1/utility-charges/CHG-BR-M-NET/allocations', { headers: authed(admin) }));
    expect(read.status).toBe(200);
    const items = ((await read.json()) as { items: { tenancyCode: string; inputs: { fixedPctBasisPoints: number | null } }[] }).items;
    expect(items.map(i => [i.tenancyCode, i.inputs.fixedPctBasisPoints])).toEqual([['TEN-BR-M1', 5000], ['TEN-BR-M2', 3000], ['TEN-BR-M4', 2000]]);
  });
});

describe('FR-006 billing run reversal (ADR0032)', () => {
  const runLines = `SELECT count(*) AS n FROM bill_item i JOIN bill b USING(bill_id) JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code=$1 AND (i.item_key='rent' OR i.item_key LIKE 'util:%')`;
  const paid = async (billNumber: string) => (await q(`SELECT billed::text AS billed, balance::text AS balance FROM v_bill_paid WHERE bill_number=$1`, [billNumber])).rows[0];

  it('TC-FR-006-APP-11 a landlord reverses a posted run with no money moved: 201 POSTED; each run bill gains one adj:<n> line negating only its run lines (a later adjustment stays); bills, run lines, allocations and reminder rows are kept; the cycle stays posted; one billing_run_reversal row and one BILLING_RUN_REVERSAL audit row; the run reads reversedAt; a final bill naming the cycle is untouched', async () => {
    expect((await run(landlord, { cycleCode: 'CYC-BR-V-2025-09' })).status).toBe(201);
    // Fixture only: a final bill naming the cycle, with a payment (written by the tenancy close in the app, not by the run).
    const [fin] = (await q(`INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
      SELECT 'FINAL-CYC-BR-V-2025-09-TEN-BR-V2',c.cycle_id,t.tenancy_id,'final','2025-10-01','2025-10-05' FROM billing_cycle c, tenancy t
      WHERE c.cycle_code='CYC-BR-V-2025-09' AND t.tenancy_code='TEN-BR-V2' RETURNING bill_id`)).rows;
    await q(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) VALUES($1,'adj:1','adjustment','Synthetic final charge',200)`, [fin.bill_id]);
    await q(`INSERT INTO payment(bill_id,amount,transaction_reference) VALUES($1,200,'BR-V-FINAL')`, [fin.bill_id]);
    // A later correction on one run bill (the bill adjustment route's adj:1); the reversal does not negate it.
    await q(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Synthetic later correction',50 FROM bill WHERE bill_number='BILL-2025-09-TEN-BR-V1'`);
    const counts = async () => (await q(`SELECT (SELECT count(*) FROM bill)::int AS bills, (SELECT count(*) FROM utility_allocation)::int AS allocations,
      (SELECT count(*) FROM outbox)::int AS outbox, (SELECT count(*) FROM bill_item)::int AS items`)).rows[0];
    const before = await counts();
    const k = key();
    const res = await reverse(landlord, 'CYC-BR-V-2025-09', { reason: 'Wrong electricity reading' }, k);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    expect(await res.json()).toEqual({ resultId: 'CYC-BR-V-2025-09', resource: 'billing_cycle', code: 'POSTED' });
    expect(await counts()).toEqual({ ...before, items: before.items + 2 });
    const neg = (amount: string, n = 1) => ({ item_key: `adj:${n}`, kind: 'adjustment', description: 'Billing run reversed: Wrong electricity reading', amount, allocated: false });
    const v1 = await lines('BILL-2025-09-TEN-BR-V1');
    expect(v1.map(l => [l.item_key.replace(/\d+$/, 'n'), l.amount])).toEqual([['rent', '3500.00'], ['util:n', '150.01'], ['adj:n', '50.00'], ['adj:n', '-3650.01']]);
    expect(v1[3]).toEqual(neg('-3650.01', 2));
    const v2 = await lines('BILL-2025-09-TEN-BR-V2');
    expect(v2.map(l => l.amount)).toEqual(['3500.00', '150.00', '-3650.00']);
    expect(v2[2]).toEqual(neg('-3650.00'));
    expect(await paid('BILL-2025-09-TEN-BR-V1')).toEqual({ billed: '50.00', balance: '50.00' });
    expect(await paid('BILL-2025-09-TEN-BR-V2')).toEqual({ billed: '0.00', balance: '0.00' });
    expect(await lines('FINAL-CYC-BR-V-2025-09-TEN-BR-V2')).toHaveLength(1);
    expect(await count(h.fixtures, runLines, ['CYC-BR-V-2025-09'])).toBe(4);
    expect(await cycleState('CYC-BR-V-2025-09')).toEqual({ status: 'posted', posted: true, keyed: true });
    const rows = (await q(`SELECT r.reason, r.reversed_by, r.reversed_at IS NOT NULL AS at FROM billing_run_reversal r JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-V-2025-09'`)).rows;
    expect(rows).toEqual([{ reason: 'Wrong electricity reading', reversed_by: landlordId, at: true }]);
    const audits = (await q(`SELECT actor_id, target_type, before_row AS before, after_row AS after FROM audit_log WHERE action='BILLING_RUN_REVERSAL' AND target_id='CYC-BR-V-2025-09'`)).rows;
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ actor_id: landlordId, target_type: 'billing_cycle', before: { status: 'posted', reversed: false } });
    expect(audits[0].after).toEqual({ status: 'posted', reversed: true, billCount: 2, lineCount: 2, reversedCentavos: 730001, reason: 'Wrong electricity reading' });
    const read = await Promise.resolve(h.app.request('/v1/billing/runs/CYC-BR-V-2025-09', { headers: authed(landlord) }));
    expect(read.status).toBe(200);
    const runRead = await read.json() as { reversedAt: string | null; status: string };
    expect(runRead.status).toBe('posted');
    expect(runRead.reversedAt).not.toBeNull();
    const open = await Promise.resolve(h.app.request('/v1/billing/cycles?propertyCode=PROP-BR-V', { headers: authed(landlord) }));
    const cycles = ((await open.json()) as { items: { cycleCode: string; reversedAt: string | null }[] }).items;
    expect(cycles.map(c => [c.cycleCode, c.reversedAt === null])).toEqual([['CYC-BR-V-2025-09', false], ['CYC-BR-V-2025-10', true]]);
  });

  it('TC-FR-006-APP-12 a run already reversed answers 200 POSTED with replay false and no write (another key, admin too); the same key is 200 DUPLICATE_IGNORED; a changed body on it is KEY_REUSE; a run on the reversed cycle is still the 200 posted answer', async () => {
    const before = await written();
    for (const s of [landlord, admin]) {
      const again = await reverse(s, 'CYC-BR-V-2025-09', { reason: 'Second try' });
      expect(again.status).toBe(200);
      expect(again.headers.get('X-Idempotent-Replay')).toBe('false');
      expect(await again.json()).toEqual({ resultId: 'CYC-BR-V-2025-09', resource: 'billing_cycle', code: 'POSTED' });
    }
    const rerun = await run(landlord, { cycleCode: 'CYC-BR-V-2025-09' });
    expect(rerun.status).toBe(200);
    expect(await rerun.json()).toEqual({ resultId: 'CYC-BR-V-2025-09', resource: 'billing_cycle', code: 'POSTED' });
    expect(await written()).toBe(before);
    // A same-key replay of a committed reversal, on E (posted with no bill by TC-FR-003-APP-28).
    const k = key();
    expect((await reverse(admin, 'CYC-BR-E-2025-11', { reason: 'Empty run' }, k)).status).toBe(201);
    const afterFirst = await written();
    const replay = await reverse(admin, 'CYC-BR-E-2025-11', { reason: 'Empty run' }, k);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'CYC-BR-E-2025-11', resource: 'billing_cycle', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await reverse(admin, 'CYC-BR-E-2025-11', { reason: 'Other reason' }, k), 422, 'KEY_REUSE');
    expect(await written()).toBe(afterFirst);
    expect((await q(`SELECT after_row AS after FROM audit_log WHERE action='BILLING_RUN_REVERSAL' AND target_id='CYC-BR-E-2025-11'`)).rows.map(r => r.after))
      .toEqual([{ status: 'posted', reversed: true, billCount: 0, lineCount: 0, reversedCentavos: 0, reason: 'Empty run' }]);
  });

  it('TC-FR-006-APP-13 refusals write nothing: unknown and out-of-scope cycles are the same 404; a tenant is 403; an open cycle is 422 UNPROCESSABLE rule FR-006; a payment or a consumed credit on a run bill is 409 ALREADY_PAID naming cycleCode; a blank or missing reason, an extra field, a bad path code, Origin, CSRF token or a missing key is rejected', async () => {
    // Fixture only: a payment on one regular bill of A's November run (posted by TC-FR-003-APP-27).
    await q(`INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,100,'BR-A-PAID' FROM bill WHERE bill_number='BILL-2025-11-TEN-BR-03'`);
    const before = await written();
    const hidden = await expectProblem(await reverse(landlord, 'CYC-BR-B-2025-11'), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await reverse(landlord, 'CYC-BR-NOPE'), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: null }).toEqual({ ...unknown, instance: null });
    await expectProblem(await reverse(tenant, 'CYC-BR-V-2025-10'), 403, 'FORBIDDEN_ROLE');
    const open = await expectProblem(await reverse(landlord, 'CYC-BR-V-2025-10'), 422, 'UNPROCESSABLE');
    expect(open.rule).toBe('FR-006');
    expect(open.details).toEqual([{ path: 'cycleCode', message: 'Not posted' }]);
    // Payment on TEN-BR-03's bill; the run's credit consumed by BILL-2025-11-TEN-BR-M1 (TC-FR-004-APP-25, ADR0021).
    for (const code of ['CYC-BR-A-2025-11', 'CYC-BR-M-2025-11']) {
      const p = await expectProblem(await reverse(landlord, code), 409, 'ALREADY_PAID');
      expect(p.details).toEqual([{ path: 'cycleCode', message: 'Money has moved against the run' }]);
    }
    await expectProblem(await reverse(admin, 'CYC-BR-V-2025-10', { reason: '   ' }), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', { reason: '' }), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', {}), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', { reason: 'x', cycleCode: 'CYC-BR-A-2025-11' }), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'cyc-lower'), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', { reason: 'x' }, null), 400, 'INVALID_INPUT');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', { reason: 'x' }, key(), { Origin: 'http://evil.example' }), 403, 'CSRF_ORIGIN');
    await expectProblem(await reverse(admin, 'CYC-BR-A-2025-11', { reason: 'x' }, key(), { 'X-CSRF-Token': 'wrong' }), 403, 'CSRF_TOKEN');
    expect(await written()).toBe(before);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill_item i JOIN bill b USING(bill_id) JOIN billing_cycle c USING(cycle_id)
      WHERE c.cycle_code IN ('CYC-BR-A-2025-11','CYC-BR-M-2025-11') AND i.kind='adjustment'`)).toBe(0);
  });

  it('TC-FR-006-APP-14 two concurrent reversals of one run reverse it once: one 201 POSTED and one 200 POSTED; one negating line per bill, one reversal row and one audit row', async () => {
    const results = await Promise.all([reverse(landlord, 'CYC-BR-C-2025-11'), reverse(admin, 'CYC-BR-C-2025-11')]);
    expect(results.map(r => r.status).sort()).toEqual([200, 201]);
    for (const r of results) expect(await r.json()).toMatchObject({ resultId: 'CYC-BR-C-2025-11', code: 'POSTED' });
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM bill_item i JOIN bill b USING(bill_id) JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-C-2025-11' AND i.kind='adjustment'`)).toBe(2);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM billing_run_reversal r JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-C-2025-11'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action='BILLING_RUN_REVERSAL' AND target_id='CYC-BR-C-2025-11'`)).toBe(1);
    expect(await count(h.fixtures, `SELECT count(*) AS n FROM v_bill_paid v JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-BR-C-2025-11' AND v.kind='regular' AND v.billed<>0`)).toBe(0);
  });

  it('TC-NFR-SEC-005-APP-14 the reversal shares the billing runs bucket: runs and reversals together allow 5 per minute per user, then 429 with Retry-After and no write; another user is unaffected', async () => {
    const l = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-BR-B'] })).email);
    const frozen = harness({ config: h.config, limiter: new RateLimiter(() => 2_000_000) });
    const main = h;
    h = frozen;
    try {
      const before = await written();
      for (let i = 0; i < 3; i += 1) await expectProblem(await run(l, { cycleCode: 'CYC-BR-NOPE' }), 404, 'NOT_FOUND');
      for (let i = 0; i < 2; i += 1) await expectProblem(await reverse(l, 'CYC-BR-NOPE'), 404, 'NOT_FOUND');
      const limited = await reverse(l, 'CYC-BR-B-2025-11');
      await expectProblem(limited.clone(), 429, 'RATE_LIMITED');
      expect(Number(limited.headers.get('Retry-After'))).toBeGreaterThan(0);
      await expectProblem(await run(l, { cycleCode: 'CYC-BR-B-2025-11' }), 429, 'RATE_LIMITED');
      await expectProblem(await reverse(admin, 'CYC-BR-NOPE'), 404, 'NOT_FOUND');
      expect(await written()).toBe(before);
      expect(await cycleState('CYC-BR-B-2025-11')).toEqual({ status: 'open', posted: false, keyed: false });
    } finally {
      h = main;
      await frozen.close();
    }
  });
});

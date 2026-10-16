// FR-002/FR-006/FR-007 Lintel Ledger tenancy reads on real PostgreSQL 16
// (BR-OCC-01/10/11/12; BR-TEN-01/02/05; FR-008 scope; SR-10, wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let landlord: Session;
let tenant: Session;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Row = Record<string, unknown>;

async function q(sqlText: string, params: unknown[] = []) {
  return (await h.fixtures.query(sqlText, params)).rows;
}

async function stay(code: string, grain: 'unit' | 'room' | 'bed', spaceCode: string, lowerSql: string, opts: { deposit?: string; expected?: string; tenantCode?: string } = {}) {
  const col = grain === 'unit' ? 'unit_id' : grain === 'room' ? 'room_id' : 'bed_space_id';
  const lookup = grain === 'unit' ? `SELECT u.unit_id AS id, u.property_id FROM rental_unit u WHERE u.unit_code=$1`
    : grain === 'room' ? `SELECT r.room_id AS id, u.property_id FROM room r JOIN rental_unit u USING(unit_id) WHERE r.room_code=$1`
      : `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`;
  const [space] = await q(lookup, [spaceCode]);
  const tenantCode = opts.tenantCode ?? `T-${code}`;
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) VALUES($1,$2,'Synthetic tenancy tenant') ON CONFLICT (tenant_code) DO NOTHING`, [tenantCode, space.property_id]);
  const [r] = await q(`INSERT INTO rental_rate(rate_code,property_id,${col},monthly_rent) VALUES($1,$2,$3,1000) RETURNING rate_id`, [`RATE-${code}`, space.property_id, space.id]);
  await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,${col},stay,deposit_amount,expected_move_out)
    SELECT $1,tenant_id,$2,$3,daterange(${lowerSql},NULL,'[)'),$4,$5::date FROM tenant WHERE tenant_code=$6`,
  [code, r.rate_id, space.id, opts.deposit ?? '0', opts.expected ?? null, tenantCode]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-TN-A', 'PROP-TN-B']) await ensureProperty(h.fixtures, code);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-TN-A1' FROM property WHERE property_code='PROP-TN-A'`);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-TN-A2' FROM property WHERE property_code='PROP-TN-A'`);
  await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-TN-B1' FROM property WHERE property_code='PROP-TN-B'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-TN-A1-1','Shared','bedroom',2 FROM rental_unit WHERE unit_code='U-TN-A1'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-TN-A1-2','Private','bedroom',1 FROM rental_unit WHERE unit_code='U-TN-A1'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-TN-A2-1','Whole','studio',1 FROM rental_unit WHERE unit_code='U-TN-A2'`);
  await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'R-TN-B1-1','Other','bedroom',1 FROM rental_unit WHERE unit_code='U-TN-B1'`);
  await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,'R-TN-A1-1-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code='R-TN-A1-1'`);

  await stay('TEN-TN-BED', 'bed', 'R-TN-A1-1-B1', 'current_date - 40', { deposit: '1500.50', expected: '2027-03-31' });
  await stay('TEN-TN-ROOM', 'room', 'R-TN-A1-2', 'current_date - 10', { tenantCode: 'T-TN-SHARED' });
  await stay('TEN-TN-UNIT', 'unit', 'U-TN-A2', 'current_date - 5');
  await stay('TEN-TN-OTHER', 'room', 'R-TN-B1-1', 'current_date - 5');

  // Close TEN-TN-BED through the database flow: the move-out trigger appends
  // history, the move-out inspection and the final bill on the chosen cycle.
  const client = await h.fixtures.connect();
  try {
    await client.query('BEGIN');
    const [cycle] = (await client.query(`INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
      SELECT property_id,'CYC-TN-A',date_trunc('month',current_date)::date,(date_trunc('month',current_date)+interval '1 month')::date,current_date,current_date+10
      FROM property WHERE property_code='PROP-TN-A' RETURNING cycle_id`)).rows;
    await client.query(`SELECT set_config('lintel.billing_cycle_id',$1,true)`, [String(cycle.cycle_id)]);
    await client.query(`INSERT INTO deposit_settlement(tenancy_id,kind,amount) SELECT tenancy_id,'deposit_hold',1500.50 FROM tenancy WHERE tenancy_code='TEN-TN-BED'`);
    await client.query(`UPDATE tenancy SET status='ended',stay=daterange(lower(stay),current_date-2,'[)'),closed_at=now() WHERE tenancy_code='TEN-TN-BED'`);
    await client.query(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'rent:final','rent','Synthetic closing rent',1000 FROM bill WHERE bill_number='FINAL-CYC-TN-A-TEN-TN-BED'`);
    await client.query(`INSERT INTO deposit_settlement(tenancy_id,bill_id,kind,amount) SELECT t.tenancy_id,b.bill_id,'deposit_apply',1000 FROM tenancy t JOIN bill b USING(tenancy_id) WHERE t.tenancy_code='TEN-TN-BED'`);
    await client.query(`INSERT INTO deposit_settlement(tenancy_id,kind,amount) SELECT tenancy_id,'refund',500.50 FROM tenancy WHERE tenancy_code='TEN-TN-BED'`);
    // A restrict event on the stay's bed with a non-UTC restrictedAt text in the stored snapshot.
    await client.query(`INSERT INTO occupancy_history(tenancy_id,event,space_snapshot)
      SELECT tenancy_id,'restrict',lintel_space_snapshot(NULL,NULL,bed_space_id)||jsonb_build_object('restrictionState','restricted','restrictedAt','2026-10-01T09:30:00+08:00','restrictionReason','Synthetic broken frame')
      FROM tenancy WHERE tenancy_code='TEN-TN-BED'`);
    await client.query('COMMIT');
  } finally {
    client.release();
  }

  // SR-33: a tenant registered at PROP-TN-B with a stay in PROP-TN-A; registry-only tenants at each property.
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT 'T-TN-CROSS',property_id,'Synthetic cross tenant' FROM property WHERE property_code='PROP-TN-B'`);
  await stay('TEN-TN-CROSS', 'bed', 'R-TN-A1-1-B2', 'current_date - 1', { tenantCode: 'T-TN-CROSS' });
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name,contact_phone,contact_email)
    SELECT 'T-TN-REG',property_id,'Synthetic registry tenant','+63 900 000 0000','registry.tenant@example.test' FROM property WHERE property_code='PROP-TN-A'`);
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT 'T-TN-BONLY',property_id,'Synthetic other tenant' FROM property WHERE property_code='PROP-TN-B'`);

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-TN-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-002 tenancy reads', () => {
  it('TC-FR-002-APP-04 a landlord lists only tenancies in granted properties, in creation order, with the space leg, stay bounds and deposit in centavos', async () => {
    const res = await get(h, '/v1/tenancies', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Row>;
    expect(schemas.TenancyPage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => i.tenancyCode)).toEqual(['TEN-TN-BED', 'TEN-TN-ROOM', 'TEN-TN-UNIT', 'TEN-TN-CROSS']);
    expect(res.headers.get('X-Total-Count')).toBe('4');
    const [days] = await q(`SELECT (current_date-40)::text AS lo, (current_date-2)::text AS hi, (current_date-10)::text AS room_lo`);
    expect(body.items[0]).toMatchObject({
      tenantCode: 'T-TEN-TN-BED', rateCode: 'RATE-TEN-TN-BED', space: { kind: 'bed', spaceCode: 'R-TN-A1-1-B1' },
      moveIn: days.lo, moveOut: days.hi, expectedMoveOut: '2027-03-31', depositAmountCentavos: 150050, currency: 'PHP', status: 'ended',
    });
    expect(body.items[1]).toMatchObject({ space: { kind: 'room', roomCode: 'R-TN-A1-2' }, moveIn: days.room_lo, moveOut: null, expectedMoveOut: null, depositAmountCentavos: 0, status: 'active' });
    expect(body.items[2]).toMatchObject({ space: { kind: 'unit', unitCode: 'U-TN-A2' }, status: 'active' });
    const all = await (await get(h, '/v1/tenancies?limit=100', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(all.items.map(i => i.tenancyCode)).toEqual(expect.arrayContaining(['TEN-1205-01', 'TEN-TN-OTHER', 'TEN-TN-BED']));
    const core = all.items.find(i => i.tenancyCode === 'TEN-1205-01');
    expect(core).toMatchObject({ space: { kind: 'bed', spaceCode: 'U-1205-BR1-B1' }, moveIn: '2026-09-01', moveOut: null, depositAmountCentavos: 400000 });
  });

  it('TC-FR-002-APP-05 propertyCode, status, unitCode and tenantId filters apply after scope and are kept in Link', async () => {
    const byStatus = await get(h, '/v1/tenancies?status=active&limit=1', { Cookie: landlord.cookie });
    const s = await byStatus.json() as Page<Row>;
    expect(s.total).toBe(3);
    expect(s.items.map(i => i.tenancyCode)).toEqual(['TEN-TN-ROOM']);
    expect(byStatus.headers.get('Link')).toContain('</v1/tenancies?page=2&limit=1&status=active>; rel="next"');
    // unitCode matches every space grain inside the unit (BR-OCC-01 derived membership).
    const unit = await (await get(h, '/v1/tenancies?unitCode=U-TN-A1', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(unit.items.map(i => i.tenancyCode)).toEqual(['TEN-TN-BED', 'TEN-TN-ROOM', 'TEN-TN-CROSS']);
    const byTenant = await (await get(h, '/v1/tenancies?tenantId=T-TN-SHARED', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(byTenant.items.map(i => i.tenancyCode)).toEqual(['TEN-TN-ROOM']);
    const outside = await (await get(h, '/v1/tenancies?propertyCode=PROP-TN-B', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(outside).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    const adminB = await (await get(h, '/v1/tenancies?propertyCode=PROP-TN-B', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(adminB.items.map(i => i.tenancyCode)).toEqual(['TEN-TN-OTHER']);
    await expectProblem(await get(h, '/v1/tenancies?status=closed', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/tenancies?roomCode=R-TN-A1-2', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-002-APP-06 tenancy detail: in scope 200, ungranted and unknown codes the same 404, tenant 403, no session 401', async () => {
    const res = await get(h, '/v1/tenancies/TEN-TN-UNIT', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(schemas.Tenancy.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ tenancyCode: 'TEN-TN-UNIT', space: { kind: 'unit', unitCode: 'U-TN-A2' } });
    const hidden = await expectProblem(await get(h, '/v1/tenancies/TEN-TN-OTHER', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/tenancies/TEN-TN-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect((await get(h, '/v1/tenancies/TEN-TN-OTHER', { Cookie: admin.cookie })).status).toBe(200);
    await expectProblem(await get(h, '/v1/tenancies/TEN-1205-01', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/tenancies', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-UNIT'), 401, 'SESSION_INVALID');
    await expectProblem(await get(h, '/v1/tenancies/not_a_code', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-006 tenancy occupancy history', () => {
  it('TC-FR-006-APP-01 history lists the stay events in order with the stored public snapshot and no private ids', async () => {
    const res = await get(h, '/v1/tenancies/TEN-TN-BED/history', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Row>;
    expect(schemas.OccupancyHistoryPage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => i.event)).toEqual(['assign', 'move_out', 'restrict']);
    const clear = { propertyCode: 'PROP-TN-A', unitCode: 'U-TN-A1', roomCode: 'R-TN-A1-1', spaceCode: 'R-TN-A1-1-B1', restrictionState: 'clear', restrictedAt: null, restrictionReason: null };
    expect(body.items[0]).toMatchObject({ tenancyCode: 'TEN-TN-BED', spaceSnapshot: clear });
    expect(body.items[2].spaceSnapshot).toEqual({ ...clear, restrictionState: 'restricted', restrictedAt: '2026-10-01T01:30:00.000Z', restrictionReason: 'Synthetic broken frame' });
    expect(JSON.stringify(body)).not.toMatch(/propertyId|unitId|roomId|bedSpaceId/);
    const unit = await (await get(h, '/v1/tenancies/TEN-TN-UNIT/history', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(unit.items).toHaveLength(1);
    expect(unit.items[0].spaceSnapshot).toMatchObject({ unitCode: 'U-TN-A2', roomCode: null, spaceCode: null });
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-OTHER/history', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-BED/history?limit=0', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-007 deposit settlements', () => {
  it('TC-FR-002-APP-10 deposit settlements list hold, apply with its final bill and refund in centavos, scoped through the tenancy', async () => {
    const res = await get(h, '/v1/tenancies/TEN-TN-BED/deposit-settlements', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Row>;
    expect(schemas.DepositSettlementPage.safeParse(body).success).toBe(true);
    expect(body.items.map(({ createdAt, ...rest }) => rest)).toEqual([
      { tenancyCode: 'TEN-TN-BED', billNumber: null, kind: 'deposit_hold', amountCentavos: 150050, currency: 'PHP', status: 'open' },
      { tenancyCode: 'TEN-TN-BED', billNumber: 'FINAL-CYC-TN-A-TEN-TN-BED', kind: 'deposit_apply', amountCentavos: 100000, currency: 'PHP', status: 'open' },
      { tenancyCode: 'TEN-TN-BED', billNumber: null, kind: 'refund', amountCentavos: 50050, currency: 'PHP', status: 'open' },
    ]);
    expect(res.headers.get('X-Total-Count')).toBe('3');
    const core = await (await get(h, '/v1/tenancies/TEN-1205-02/deposit-settlements', { Cookie: admin.cookie })).json() as Page<Row>;
    expect(core.items.map(i => [i.kind, i.amountCentavos])).toEqual([['deposit_hold', 400000]]);
    const none = await (await get(h, '/v1/tenancies/TEN-TN-ROOM/deposit-settlements', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(none).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    await expectProblem(await get(h, '/v1/tenancies/TEN-1205-02/deposit-settlements', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-BED/deposit-settlements', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
  });

  it('TC-FR-002-APP-07 a revoked grant removes the tenancy, its history and its settlements from the next read on the existing session', async () => {
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-TN-B'] });
    const s = await login(h, user.email);
    expect((await get(h, '/v1/tenancies/TEN-TN-OTHER', { Cookie: s.cookie })).status).toBe(200);
    await h.fixtures.query('DELETE FROM user_property_access WHERE user_id=$1', [user.id]);
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-OTHER', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-OTHER/history', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenancies/TEN-TN-OTHER/deposit-settlements', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    expect((await (await get(h, '/v1/tenancies', { Cookie: s.cookie })).json() as Page<Row>).total).toBe(0);
  });
});

describe('FR-002 tenant reads (SR-33 scope)', () => {
  it('TC-FR-002-APP-08 a landlord lists tenants registered at, or with a stay in, a granted property; the propertyCode filter uses the same rule', async () => {
    const res = await get(h, '/v1/tenants', { Cookie: landlord.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<Row>;
    expect(schemas.TenantPage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => i.tenantCode)).toEqual(['T-TEN-TN-BED', 'T-TN-SHARED', 'T-TEN-TN-UNIT', 'T-TN-CROSS', 'T-TN-REG']);
    expect(body.items[4]).toMatchObject({ registrationPropertyCode: 'PROP-TN-A', fullName: 'Synthetic registry tenant', contactPhone: '+63 900 000 0000', contactEmail: 'registry.tenant@example.test' });
    expect(body.items[3]).toMatchObject({ registrationPropertyCode: 'PROP-TN-B', contactPhone: null, contactEmail: null });
    expect(JSON.stringify(body)).not.toContain('T-TN-BONLY');
    expect(res.headers.get('X-Total-Count')).toBe('5');
    // Admin, filtered to PROP-TN-B: registered there (T-TN-CROSS, T-TN-BONLY) or staying there (T-TEN-TN-OTHER).
    const b = await get(h, '/v1/tenants?propertyCode=PROP-TN-B', { Cookie: admin.cookie });
    expect(((await b.json()) as Page<Row>).items.map(i => i.tenantCode)).toEqual(['T-TEN-TN-OTHER', 'T-TN-CROSS', 'T-TN-BONLY']);
    expect(b.headers.get('Link')).toContain('propertyCode=PROP-TN-B>; rel="first"');
    // The landlord's filter to an ungranted property keeps only tenants also in scope.
    const crossOnly = await (await get(h, '/v1/tenants?propertyCode=PROP-TN-B', { Cookie: landlord.cookie })).json() as Page<Row>;
    expect(crossOnly.items.map(i => i.tenantCode)).toEqual(['T-TN-CROSS']);
    await expectProblem(await get(h, '/v1/tenants?propertyCode=bad', { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
  });

  it('TC-FR-002-APP-09 tenant detail: staff by SR-33 scope, a tenant only its own record; everything else the same 404', async () => {
    const one = await get(h, '/v1/tenants/T-TN-CROSS', { Cookie: landlord.cookie });
    expect(one.status).toBe(200);
    expect(schemas.Tenant.safeParse(await one.json()).success).toBe(true);
    const hidden = await expectProblem(await get(h, '/v1/tenants/T-TN-BONLY', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/tenants/T-TN-ZZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
    expect((await get(h, '/v1/tenants/T-TN-BONLY', { Cookie: admin.cookie })).status).toBe(200);

    h.ip = nextIp();
    const self = await login(h, (await createUser(h.fixtures, 'tenant', { tenantCode: 'T-TN-REG' })).email);
    const mine = await get(h, '/v1/tenants/T-TN-REG', { Cookie: self.cookie });
    expect(mine.status).toBe(200);
    expect(await mine.json()).toMatchObject({ tenantCode: 'T-TN-REG', contactEmail: 'registry.tenant@example.test' });
    await expectProblem(await get(h, '/v1/tenants/T-TEN-TN-BED', { Cookie: self.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/tenants', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/tenants/T-TN-REG'), 401, 'SESSION_INVALID');

    // A revoked grant removes registry and stay-linked tenants on the next read.
    const user = await createUser(h.fixtures, 'landlord', { grants: ['PROP-TN-B'] });
    const s = await login(h, user.email);
    expect((await get(h, '/v1/tenants/T-TN-BONLY', { Cookie: s.cookie })).status).toBe(200);
    await h.fixtures.query('DELETE FROM user_property_access WHERE user_id=$1', [user.id]);
    await expectProblem(await get(h, '/v1/tenants/T-TN-BONLY', { Cookie: s.cookie }), 404, 'NOT_FOUND');
    expect((await (await get(h, '/v1/tenants', { Cookie: s.cookie })).json() as Page<Row>).total).toBe(0);
  });
});

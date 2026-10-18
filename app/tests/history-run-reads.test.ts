// FR-006 occupancy and payment history and FR-003 billing run reads on real
// PostgreSQL 16 (ADR0020 D2/D3; BR-OCC-11; BR-BILL-03/09; FR-008 scope;
// contract 1.2.0 wire-rules.md).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createUser, ensureProperty, expectProblem, get, harness, login, nextIp, type Harness, type Session } from './helpers.ts';
import { bill, cycle, payment, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-HS-A only
let tenant: Session;

type Page<T> = { items: T[]; page: number; limit: number; total: number };
type Hist = { tenancyCode: string | null; event: string; spaceSnapshot: Record<string, unknown>; recordedAt: string };
type Pay = { billNumber: string; transactionReference: string; amountCentavos: number; paidAt: string };

async function historyRow(tenancyCode: string | null, event: string, unitCode: string, recordedAt: string) {
  await rows(h.fixtures, `INSERT INTO occupancy_history(tenancy_id,event,space_snapshot,recorded_at)
    SELECT (SELECT tenancy_id FROM tenancy WHERE tenancy_code=$1), $2,
      jsonb_build_object('propertyId',u.property_id::text,'unitId',u.unit_id::text,'roomId',r.room_id::text,'bedSpaceId',NULL,
        'propertyCode',p.property_code,'unitCode',u.unit_code,'roomCode',r.room_code,'spaceCode',NULL,
        'restrictionState',CASE WHEN $2='restrict' THEN 'restricted' ELSE 'clear' END,
        'restrictedAt',CASE WHEN $2='restrict' THEN $4 END,'restrictionReason',CASE WHEN $2='restrict' THEN 'Synthetic ceiling leak' END),
      $4::timestamptz
    FROM rental_unit u JOIN property p USING(property_id) JOIN room r ON r.unit_id=u.unit_id WHERE u.unit_code=$3`, [tenancyCode, event, unitCode, recordedAt]);
}

beforeAll(async () => {
  h = harness();
  for (const code of ['PROP-HS-A', 'PROP-HS-B']) await ensureProperty(h.fixtures, code);
  await space(h.fixtures, 'PROP-HS-A', 'U-HS-A');
  await space(h.fixtures, 'PROP-HS-B', 'U-HS-B');
  await tenancy(h.fixtures, 'TEN-HS-A1', 'U-HS-A-R1-B1');
  await tenancy(h.fixtures, 'TEN-HS-A2', 'U-HS-A-R1-B2');
  await tenancy(h.fixtures, 'TEN-HS-B1', 'U-HS-B-R1-B1');
  // Synthetic single rows use move_out: a lone transfer leg cannot commit (migration 018, ADR0025 D4).
  // 15:59Z is 23:59 on 31 March in Manila; 16:30Z is 00:30 on 1 April in Manila.
  await historyRow('TEN-HS-A1', 'move_out', 'U-HS-A', '2026-03-31T15:59:00Z');
  await historyRow(null, 'restrict', 'U-HS-A', '2026-03-31T16:30:00Z');
  await historyRow(null, 'clear', 'U-HS-A', '2026-04-02T02:00:00Z');
  await historyRow('TEN-HS-B1', 'move_out', 'U-HS-B', '2026-03-31T16:30:00Z');
  await cycle(h.fixtures, 'PROP-HS-A', 'CYC-HS-A-04', '2026-04-01', '2026-05-01', '2026-05-01', '2026-05-05');
  await cycle(h.fixtures, 'PROP-HS-B', 'CYC-HS-B-04', '2026-04-01', '2026-05-01', '2026-05-01', '2026-05-05');
  await bill(h.fixtures, 'BILL-HS-A1', 'CYC-HS-A-04', 'TEN-HS-A1', '2026-05-01', '2026-05-05', [{ key: 'rent', kind: 'rent', description: 'April rent', amount: '1000.00' }]);
  await bill(h.fixtures, 'BILL-HS-A2', 'CYC-HS-A-04', 'TEN-HS-A2', '2026-05-01', '2026-05-05', [{ key: 'rent', kind: 'rent', description: 'April rent', amount: '1000.00' }]);
  await bill(h.fixtures, 'BILL-HS-B1', 'CYC-HS-B-04', 'TEN-HS-B1', '2026-05-01', '2026-05-05', [{ key: 'rent', kind: 'rent', description: 'April rent', amount: '1000.00' }]);
  await payment(h.fixtures, 'BILL-HS-A1', 'REF-HS-1', '100.00', '2026-05-01T15:59:59Z'); // 1 May 23:59:59 Manila
  await payment(h.fixtures, 'BILL-HS-A1', 'REF-HS-2', '200.00', '2026-05-01T16:00:00Z'); // 2 May 00:00 Manila
  await payment(h.fixtures, 'BILL-HS-A2', 'REF-HS-3', '300.00', '2026-05-03T01:00:00Z');
  await payment(h.fixtures, 'BILL-HS-B1', 'REF-HS-4', '400.00', '2026-05-02T01:00:00Z');

  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-HS-A'] })).email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-003 billing run reads', () => {
  it('TC-FR-003-APP-07 runs are posted cycles: open cycles are excluded from the list and 404 on detail; scope and role as for cycles', async () => {
    const res = await get(h, '/v1/billing/runs', { Cookie: admin.cookie });
    expect(res.status).toBe(200);
    const body = await res.json() as Page<{ cycleCode: string; status: string }>;
    expect(schemas.BillingCyclePage.safeParse(body).success).toBe(true);
    expect(body.items.map(i => i.cycleCode)).toContain('CYC-2026-09');
    expect(body.items.every(i => i.status === 'posted')).toBe(true);
    expect(body.items.map(i => i.cycleCode)).not.toContain('CYC-HS-A-04');
    const open = await (await get(h, '/v1/billing/runs?status=open', { Cookie: admin.cookie })).json() as Page<unknown>;
    expect(open).toEqual({ items: [], page: 1, limit: 20, total: 0 });
    const detail = await get(h, '/v1/billing/runs/CYC-2026-09', { Cookie: admin.cookie });
    expect(detail.status).toBe(200);
    expect(await detail.json()).toMatchObject({ cycleCode: 'CYC-2026-09', propertyCode: 'PROP-001', status: 'posted' });
    const openDetail = await expectProblem(await get(h, '/v1/billing/runs/CYC-HS-A-04', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    const unknown = await expectProblem(await get(h, '/v1/billing/runs/CYC-HS-ZZ', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    expect({ ...openDetail, instance: '' }).toEqual({ ...unknown, instance: '' });
    // A landlord without PROP-001 sees no core run.
    expect((await (await get(h, '/v1/billing/runs', { Cookie: landlord.cookie })).json() as Page<unknown>).total).toBe(0);
    await expectProblem(await get(h, '/v1/billing/runs/CYC-2026-09', { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, '/v1/billing/runs', { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
    await expectProblem(await get(h, '/v1/billing/runs?status=closed', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
  });
});

describe('FR-006 occupancy and payment history', () => {
  it('TC-FR-006-APP-02 occupancy history filters on the Asia/Manila date of recorded_at with both bounds inclusive, includes restrict/clear rows, and scopes by snapshot property', async () => {
    const day = async (qs: string, s = landlord) => {
      const res = await get(h, `/v1/history/occupancy?${qs}`, { Cookie: s.cookie });
      expect(res.status).toBe(200);
      const body = await res.json() as Page<Hist>;
      expect(schemas.OccupancyHistoryPage.safeParse(body).success).toBe(true);
      return body;
    };
    const april1 = await day('from=2026-04-01&to=2026-04-01');
    expect(april1.items.map(i => [i.tenancyCode, i.event])).toEqual([[null, 'restrict']]);
    expect(april1.items[0].spaceSnapshot).toMatchObject({ propertyCode: 'PROP-HS-A', unitCode: 'U-HS-A', roomCode: 'U-HS-A-R1', restrictionState: 'restricted', restrictedAt: '2026-03-31T16:30:00.000Z', restrictionReason: 'Synthetic ceiling leak' });
    expect(JSON.stringify(april1)).not.toMatch(/propertyId|unitId|roomId/);
    const march31 = await day('from=2026-03-31&to=2026-03-31');
    expect(march31.items.map(i => [i.tenancyCode, i.event])).toEqual([['TEN-HS-A1', 'move_out']]);
    const both = await day('from=2026-03-31&to=2026-04-02&limit=2');
    expect(both.total).toBe(3);
    expect(both.items.map(i => i.event)).toEqual(['move_out', 'restrict']);
    // Open-ended bounds and the tenancy filter (which keeps the assign row written at insert).
    const mine = await day('tenancyId=TEN-HS-A1');
    expect(mine.items.map(i => i.event).sort()).toEqual(['assign', 'move_out']);
    const fromOnly = await day('from=2026-04-02');
    expect(fromOnly.items.some(i => i.event === 'clear')).toBe(true);
    expect(fromOnly.items.some(i => i.event === 'restrict')).toBe(false);
    // Scope: PROP-HS-B rows are invisible to the landlord; admin can narrow by property.
    expect(april1.items.some(i => i.spaceSnapshot.propertyCode === 'PROP-HS-B')).toBe(false);
    const adminB = await day('propertyCode=PROP-HS-B&from=2026-04-01&to=2026-04-01', admin);
    expect(adminB.items.map(i => i.tenancyCode)).toEqual(['TEN-HS-B1']);
    const link = (await get(h, '/v1/history/occupancy?from=2026-03-31&to=2026-04-02&limit=1', { Cookie: landlord.cookie })).headers.get('Link');
    expect(link).toContain('</v1/history/occupancy?page=2&limit=1&from=2026-03-31&to=2026-04-02>; rel="next"');
  });

  it('TC-FR-006-APP-03 payment history filters on the Asia/Manila date of paid_at, inclusive; tenancyId and propertyCode narrow after scope', async () => {
    const day = async (qs: string, s = landlord) => {
      const body = await (await get(h, `/v1/history/payments?${qs}`, { Cookie: s.cookie })).json() as Page<Pay>;
      expect(schemas.PaymentPage.safeParse(body).success).toBe(true);
      return body.items.map(i => i.transactionReference);
    };
    expect(await day('from=2026-05-01&to=2026-05-01')).toEqual(['REF-HS-1']);
    expect(await day('from=2026-05-02&to=2026-05-02')).toEqual(['REF-HS-2']);
    expect(await day('from=2026-05-01&to=2026-05-03')).toEqual(['REF-HS-1', 'REF-HS-2', 'REF-HS-3']);
    expect(await day('tenancyId=TEN-HS-A2')).toEqual(['REF-HS-3']);
    expect(await day('to=2026-05-01')).toEqual(['REF-HS-1']);
    expect(await day('propertyCode=PROP-HS-B', admin)).toEqual(['REF-HS-4']);
    expect(await day('propertyCode=PROP-HS-B')).toEqual([]);
    const one = await (await get(h, '/v1/history/payments?tenancyId=TEN-HS-A2', { Cookie: landlord.cookie })).json() as Page<Pay>;
    expect(one.items[0]).toMatchObject({ billNumber: 'BILL-HS-A2', amountCentavos: 30000, currency: 'PHP', paidAt: '2026-05-03T01:00:00.000Z' });
  });

  it('TC-FR-006-APP-04 history reads: from after to is 400; an unknown or out-of-scope tenancyId is the same 404; tenant 403; malformed dates 400', async () => {
    for (const path of ['/v1/history/occupancy', '/v1/history/payments']) {
      const bad = await expectProblem(await get(h, `${path}?from=2026-05-02&to=2026-05-01`, { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
      expect(bad.details).toEqual([{ path: 'to', message: 'to is before from' }]);
      const hidden = await expectProblem(await get(h, `${path}?tenancyId=TEN-HS-B1`, { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      const unknown = await expectProblem(await get(h, `${path}?tenancyId=TEN-HS-ZZ`, { Cookie: landlord.cookie }), 404, 'NOT_FOUND');
      expect({ ...hidden, instance: '' }).toEqual({ ...unknown, instance: '' });
      await expectProblem(await get(h, `${path}?from=2026-02-30`, { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
      await expectProblem(await get(h, `${path}?from=2026-05-01T00:00:00Z`, { Cookie: landlord.cookie }), 400, 'INVALID_INPUT');
      await expectProblem(await get(h, path, { Cookie: tenant.cookie }), 403, 'FORBIDDEN_ROLE');
      await expectProblem(await get(h, path), 401, 'SESSION_INVALID');
    }
  });
});

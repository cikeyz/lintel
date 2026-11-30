// ADR0036 maintenance task overdue on the Asia/Manila calendar date, on real
// PostgreSQL 16 (contract 1.16.0, wire-rules.md Rulings applied in 1.16.0).
// MaintenanceTask.overdue on GET /v1/maintenance-tasks is pending AND
// due_date < (now() AT TIME ZONE 'Asia/Manila')::date, never the database
// session's current_date (D1, D2). Every case reads through the normal app
// connection (server TimeZone) and through app connections whose session time
// zone puts current_date on another day than Manila right now: UTC while it is
// still the previous day (00:00 to 08:00 Manila), UTC-12 until 20:00 Manila
// (the previous day) and UTC+14 from 18:00 Manila (the next day). At every
// hour at least one of them differs, so a current_date predicate fails here at
// every hour. Task and bill dates are set from the Asia/Manila date read off
// the database clock.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { createDatabase } from '../core/db.ts';
import { createUser, ensureProperty, get, harness, login, nextIp, testConfig, type Harness, type Session } from './helpers.ts';
import { bill, cycle, rows, space, tenancy } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-TOM-A only
/** Asia/Manila calendar dates read from the database clock. */
let manila: { today: string; minus1: string; plus1: string; minus5: string };

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);
const rent = (amount: string) => ({ key: 'rent', kind: 'rent' as const, description: 'Synthetic rent', amount });

type Task = { taskCode: string; dueDate: string; status: string; overdue: boolean };
type Statement = { billNumber: string; status: string; dueDate: string };

/** Each app connection to read through: the normal one, plus one per session time zone whose current_date is not the Manila date right now. */
async function connections(): Promise<{ label: string; hs: Harness; session: string; close: () => Promise<void> }[]> {
  const [{ hour }] = await q(`SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Manila')::int AS hour`);
  const zones = ([['UTC', hour < 8], ['Etc/GMT+12', hour < 20], ['Etc/GMT-14', hour >= 18]] as const).filter(([, on]) => on).map(([z]) => z);
  expect(zones.length).toBeGreaterThan(0);
  const [{ session }] = await q(`SELECT current_date::text AS session`);
  const out = [{ label: 'server session', hs: h, session, close: async () => {} }];
  for (const zone of zones) {
    const skewed = createDatabase(testConfig().databaseUrl);
    skewed.pool.on('connect', client => { void client.query(`SET TIME ZONE '${zone}'`); });
    const hs = harness({ database: skewed });
    const [clock] = (await skewed.pool.query(`SELECT current_date::text AS session, (now() AT TIME ZONE 'Asia/Manila')::date::text AS manila`)).rows;
    expect(clock.manila).toBe(manila.today);
    expect(clock.session, zone).not.toBe(clock.manila);
    out.push({ label: zone, hs, session: clock.session, close: () => hs.close() });
  }
  return out;
}

async function tasks(hs: Harness, session: Session, query: string): Promise<Task[]> {
  const res = await get(hs, `/v1/maintenance-tasks?limit=100${query}`, { Cookie: session.cookie });
  expect(res.status).toBe(200);
  const page = await res.json();
  expect(schemas.MaintenanceTaskPage.safeParse(page).success).toBe(true);
  return (page as { items: Task[] }).items;
}

async function bills(hs: Harness, session: Session, query: string): Promise<Statement[]> {
  const res = await get(hs, `/v1/bills?limit=100${query}`, { Cookie: session.cookie });
  expect(res.status).toBe(200);
  return ((await res.json()) as { items: Statement[] }).items;
}

beforeAll(async () => {
  h = harness();
  [manila] = (await rows(h.fixtures, `SELECT d::text AS today, (d - 1)::text AS minus1, (d + 1)::text AS plus1, (d - 5)::text AS minus5
    FROM (SELECT (now() AT TIME ZONE 'Asia/Manila')::date AS d) x`)) as typeof manila[];
  for (const code of ['PROP-TOM-A', 'PROP-TOM-B']) await ensureProperty(h.fixtures, code);
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  h.ip = nextIp();
  landlord = await login(h, (await createUser(h.fixtures, 'landlord', { grants: ['PROP-TOM-A'] })).email);
  await space(h.fixtures, 'PROP-TOM-A', 'U-TOM-A');
  await space(h.fixtures, 'PROP-TOM-B', 'U-TOM-B');
  for (const [code, bed] of [['ASSET-TOM-1', 'U-TOM-A-R1-B1'], ['ASSET-TOM-2', 'U-TOM-A-R1-B2'], ['ASSET-TOM-B', 'U-TOM-B-R1-B1']]) {
    await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
      SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, bed]);
  }
  // PROP-TOM-A tasks around the Manila date: pending yesterday, today and tomorrow; done and cancelled yesterday.
  for (const [code, assetCode, due, status] of [
    ['TASK-TOM-YESTERDAY', 'ASSET-TOM-1', manila.minus1, 'pending'], ['TASK-TOM-TODAY', 'ASSET-TOM-1', manila.today, 'pending'],
    ['TASK-TOM-TOMORROW', 'ASSET-TOM-2', manila.plus1, 'pending'], ['TASK-TOM-DONE', 'ASSET-TOM-2', manila.minus1, 'done'],
    ['TASK-TOM-CANCELLED', 'ASSET-TOM-2', manila.minus1, 'cancelled'], ['TASK-TOM-B', 'ASSET-TOM-B', manila.minus1, 'pending'],
  ] as const) {
    await q(`INSERT INTO upkeep_task(task_type,task_code,asset_id,due_date,status,completed_at,cancelled_at,cancel_reason,action_description)
      SELECT 'routine_maintenance',$1,asset_id,$3::date,$4,CASE WHEN $4='done' THEN now() END,CASE WHEN $4='cancelled' THEN now() END,CASE WHEN $4='cancelled' THEN 'Synthetic cancel' END,'Synthetic maintenance'
      FROM property_asset WHERE asset_code=$2`, [code, assetCode, due, status]);
  }
  // PROP-TOM-A bills with nothing settled due on the same two Manila days as the pending tasks.
  for (const n of [3, 4]) await tenancy(h.fixtures, `TEN-TOM-${n}`, `U-TOM-A-R1-B${n}`, `'2026-01-01'::date`);
  await cycle(h.fixtures, 'PROP-TOM-A', 'CYC-TOM-A', '2026-09-01', '2026-10-01', '2026-09-30', '2099-12-31');
  await bill(h.fixtures, 'B-TOM-YESTERDAY', 'CYC-TOM-A', 'TEN-TOM-3', manila.minus5, manila.minus1, [rent('1000.00')]);
  await bill(h.fixtures, 'B-TOM-TODAY', 'CYC-TOM-A', 'TEN-TOM-4', manila.minus5, manila.today, [rent('1000.00')]);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('ADR0036 maintenance task overdue on the Asia/Manila date', () => {
  it('TC-FR-014-APP-45 MaintenanceTask.overdue follows the Asia/Manila date on every app connection, whatever its session date: a pending task due yesterday (Manila) is overdue, one due today or tomorrow is not, and a done or cancelled task never is', async () => {
    const all = await connections();
    try {
      for (const c of all) {
        const read = await tasks(c.hs, landlord, '&propertyCode=PROP-TOM-A');
        expect(Object.fromEntries(read.map(t => [t.taskCode, t.overdue])), `${c.label} (session date ${c.session}, Manila ${manila.today})`).toEqual({
          'TASK-TOM-YESTERDAY': true, 'TASK-TOM-TODAY': false, 'TASK-TOM-TOMORROW': false, 'TASK-TOM-DONE': false, 'TASK-TOM-CANCELLED': false,
        });
        expect(read.find(t => t.taskCode === 'TASK-TOM-YESTERDAY')?.dueDate).toBe(manila.minus1);
        // The asset filter and the admin's other property take the same day.
        expect((await tasks(c.hs, landlord, '&assetCode=ASSET-TOM-1')).map(t => [t.taskCode, t.overdue])).toEqual([['TASK-TOM-YESTERDAY', true], ['TASK-TOM-TODAY', false]]);
        expect((await tasks(c.hs, admin, '&propertyCode=PROP-TOM-B')).map(t => [t.taskCode, t.overdue])).toEqual([['TASK-TOM-B', true]]);
      }
    } finally { for (const c of all) await c.close(); }
  });

  it('TC-FR-014-APP-46 a task and a bill due on the same Asia/Manila day turn overdue together on every app connection: due yesterday both overdue (task overdue, bill status overdue and past due), due today neither', async () => {
    const all = await connections();
    try {
      for (const c of all) {
        const label = `${c.label} (session date ${c.session}, Manila ${manila.today})`;
        const read = await tasks(c.hs, admin, '&propertyCode=PROP-TOM-A');
        const overdueTaskDays = [...new Set(read.filter(t => t.overdue).map(t => t.dueDate))].sort();
        const overdueBills = await bills(c.hs, admin, '&propertyCode=PROP-TOM-A&status=overdue');
        const pastDue = await bills(c.hs, admin, '&propertyCode=PROP-TOM-A&pastDue=true');
        expect(overdueTaskDays, label).toEqual([manila.minus1]);
        expect(overdueBills.map(s => s.billNumber), label).toEqual(['B-TOM-YESTERDAY']);
        expect(pastDue.map(s => s.billNumber), label).toEqual(['B-TOM-YESTERDAY']);
        expect([...new Set(overdueBills.map(s => s.dueDate))], label).toEqual(overdueTaskDays);
        // Due today (Manila): the pending task is not overdue and the unsettled bill reads unpaid.
        expect(read.find(t => t.taskCode === 'TASK-TOM-TODAY')?.overdue, label).toBe(false);
        expect((await bills(c.hs, admin, '&propertyCode=PROP-TOM-A&status=unpaid')).map(s => s.billNumber), label).toEqual(['B-TOM-TODAY']);
      }
    } finally { for (const c of all) await c.close(); }
  });
});

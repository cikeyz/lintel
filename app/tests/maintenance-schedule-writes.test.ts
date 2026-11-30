// POST /v1/maintenance-schedules, PATCH /v1/maintenance-schedules/{scheduleCode}
// and POST /v1/maintenance-schedules/{scheduleCode}/generate on real
// PostgreSQL 16 (FR-014, FR-024; FR-008 scope; ADR0028 D1..D6, D9..D11; UC-07
// "Generate one pending task per (schedule, due date)"). Spaces and assets
// are synthetic fixtures written through the superuser pool; schedules and
// tasks are written through the API, with every guard and trigger active.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, ORIGIN, post, type Harness, type Session } from './helpers.ts';
import { rows, space } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-MWS-A only
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

async function asset(code: string, spaceCode: string): Promise<void> {
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'aircon','Synthetic aircon' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, spaceCode]);
}

const key = () => randomUUID();
const createSchedule = (s: Session, body: unknown, k = key(), extra: Record<string, string> = {}) =>
  post(h, '/v1/maintenance-schedules', body, authed(s, { 'Idempotency-Key': k, ...extra }));
const patch = (s: Session, code: string, body: unknown, k = key(), extra: Record<string, string> = {}) =>
  Promise.resolve(h.app.request(`/v1/maintenance-schedules/${code}`, {
    method: 'PATCH', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...authed(s, { 'Idempotency-Key': k, ...extra }) },
    body: JSON.stringify(body),
  }));
const generate = (s: Session, code: string, k = key(), extra: Record<string, string> = {}) =>
  post(h, `/v1/maintenance-schedules/${code}/generate`, undefined, authed(s, { 'Idempotency-Key': k, ...extra }));
const createTask = (s: Session, body: unknown) => post(h, '/v1/maintenance-tasks', body, authed(s, { 'Idempotency-Key': key() }));
const complete = (s: Session, taskCode: string) =>
  post(h, `/v1/maintenance-tasks/${taskCode}/complete`, undefined, authed(s, { 'Idempotency-Key': key() }));

/** Every row the three writes touch; a refusal leaves all of them unchanged. */
async function footprint(): Promise<string> {
  const [r] = await q(`SELECT (SELECT count(*) FROM maintenance_schedule)||'/'||
    coalesce((SELECT string_agg(schedule_code||'='||interval_days||':'||next_due_date||':'||is_active||':'||updated_at, ',' ORDER BY schedule_id) FROM maintenance_schedule), '')||'/'||
    (SELECT count(*) FROM upkeep_task WHERE task_type='routine_maintenance')||'/'||
    (SELECT count(*) FROM audit_log WHERE action IN ('SCHEDULE_CREATE','SCHEDULE_UPDATE','TASK_GENERATE'))||'/'||(SELECT count(*) FROM audit_log WHERE meta ? 'idempotency') AS f`);
  return r.f as string;
}
async function refused(res: Response, status: number, code: string, before: string) {
  const problem = await expectProblem(res, status, code);
  expect(await footprint()).toBe(before);
  return problem;
}
async function readSchedule(s: Session, code: string, assetCode: string) {
  const res = await get(h, `/v1/maintenance-schedules?assetCode=${assetCode}&limit=100`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const page = await res.json() as { items: Record<string, unknown>[] };
  expect(schemas.MaintenanceSchedulePage.safeParse(page).success).toBe(true);
  return page.items.find(i => i.scheduleCode === code);
}
async function tasksOf(scheduleCode: string) {
  return q(`SELECT t.task_code, t.due_date::text AS due_date, t.status FROM upkeep_task t JOIN maintenance_schedule s USING(schedule_id)
    WHERE s.schedule_code=$1 ORDER BY t.due_date`, [scheduleCode]);
}

beforeAll(async () => {
  h = harness();
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  for (const code of ['PROP-MWS-A', 'PROP-MWS-B']) await ensureProperty(h.fixtures, code);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-MWS-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
  await space(h.fixtures, 'PROP-MWS-A', 'U-MWS-A');
  await space(h.fixtures, 'PROP-MWS-B', 'U-MWS-B');
  for (const [code, bed] of [['ASSET-MWS-1', 'U-MWS-A-R1-B1'], ['ASSET-MWS-2', 'U-MWS-A-R1-B2'], ['ASSET-MWS-3', 'U-MWS-A-R1-B3'], ['ASSET-MWS-B', 'U-MWS-B-R1-B1']]) {
    await asset(code, bed);
  }
  await q(`UPDATE property_asset SET retired_at=now() WHERE asset_code='ASSET-MWS-3'`);
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-014 maintenance schedule create (ADR0028 D4)', () => {
  it('TC-FR-014-APP-30 staff create a schedule: 201 CREATED, active, readable, no task generated, the audit row; a same-key replay is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; a changed body is KEY_REUSE; a second schedule on the asset, a past date and a retired asset are accepted', async () => {
    const k = key();
    const body = { scheduleCode: 'SCHED-MWS-1', assetCode: 'ASSET-MWS-1', intervalDays: 90, nextDueDate: '2026-07-30' };
    const res = await createSchedule(landlord, body, k);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'SCHED-MWS-1', resource: 'maintenance_schedule', code: 'CREATED' });
    expect(await readSchedule(landlord, 'SCHED-MWS-1', 'ASSET-MWS-1')).toMatchObject({ assetCode: 'ASSET-MWS-1', intervalDays: 90, nextDueDate: '2026-07-30', isActive: true });
    expect(await tasksOf('SCHED-MWS-1')).toEqual([]);
    const audits = await q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action='SCHEDULE_CREATE' AND target_id='SCHED-MWS-1'`);
    expect(audits).toEqual([{ actor_id: landlordId, target_type: 'maintenance_schedule', target_id: 'SCHED-MWS-1', before_row: null,
      after_row: { scheduleCode: 'SCHED-MWS-1', assetCode: 'ASSET-MWS-1', intervalDays: 90, nextDueDate: '2026-07-30', isActive: true } }]);
    const before = await footprint();
    const replay = await createSchedule(landlord, body, k);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'SCHED-MWS-1', resource: 'maintenance_schedule', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    await refused(await createSchedule(landlord, { ...body, intervalDays: 91 }, k), 422, 'KEY_REUSE', before);
    expect((await createSchedule(landlord, { scheduleCode: 'SCHED-MWS-1B', assetCode: 'ASSET-MWS-1', intervalDays: 7, nextDueDate: '2020-01-06' })).status).toBe(201);
    expect((await createSchedule(landlord, { scheduleCode: 'SCHED-MWS-RET', assetCode: 'ASSET-MWS-3', intervalDays: 30, nextDueDate: '2026-11-01' })).status).toBe(201);
    expect((await createSchedule(admin, { scheduleCode: 'SCHED-MWS-B', assetCode: 'ASSET-MWS-B', intervalDays: 30, nextDueDate: '2026-11-01' })).status).toBe(201);
  });

  it('TC-FR-014-APP-31 schedule create refusals: unknown and out-of-scope assets are the same 404; a taken scheduleCode is 409 naming scheduleCode; tenant 403; a zero interval, a bad date, an extra field and a missing key are 400; CSRF and Origin 403; nothing is written', async () => {
    const before = await footprint();
    const ok = { scheduleCode: 'SCHED-MWS-NEW', assetCode: 'ASSET-MWS-2', intervalDays: 30, nextDueDate: '2026-11-01' };
    await refused(await createSchedule(landlord, { ...ok, assetCode: 'ASSET-MWS-NONE' }), 404, 'NOT_FOUND', before);
    await refused(await createSchedule(landlord, { ...ok, assetCode: 'ASSET-MWS-B' }), 404, 'NOT_FOUND', before);
    const dup = await refused(await createSchedule(admin, { ...ok, scheduleCode: 'SCHED-MWS-1' }), 409, 'DUPLICATE_RESOURCE', before);
    expect(dup.details).toEqual([{ path: 'scheduleCode', message: 'Already exists' }]);
    await refused(await createSchedule(tenant, ok), 403, 'FORBIDDEN_ROLE', before);
    await refused(await createSchedule(landlord, { ...ok, intervalDays: 0 }), 400, 'INVALID_INPUT', before);
    await refused(await createSchedule(landlord, { ...ok, nextDueDate: '2026-13-01' }), 400, 'INVALID_INPUT', before);
    await refused(await createSchedule(landlord, { ...ok, isActive: false }), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-schedules', ok, authed(landlord)), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-schedules', ok, { Cookie: landlord.cookie, 'Idempotency-Key': key() }), 403, 'CSRF_TOKEN', before);
    await refused(await createSchedule(landlord, ok, key(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
  });
});

describe('FR-014 maintenance schedule patch (ADR0028 D5)', () => {
  it('TC-FR-014-APP-32 staff patch interval, next due date and active flag: 200 UPDATED, updated_at moves, the audit row has before and after; existing tasks are not re-dated; a no-change or empty patch is 400; 404 scope; tenant 403; a replay is 200 DUPLICATE_IGNORED', async () => {
    expect((await createTask(landlord, { taskCode: 'TASK-MWS-1B-A', scheduleCode: 'SCHED-MWS-1B', assetCode: 'ASSET-MWS-1', dueDate: '2020-01-06' })).status).toBe(201);
    const [{ updated_at: was }] = await q(`SELECT updated_at FROM maintenance_schedule WHERE schedule_code='SCHED-MWS-1B'`);
    const k = key();
    const res = await patch(landlord, 'SCHED-MWS-1B', { intervalDays: 14, nextDueDate: '2026-11-02', isActive: false }, k);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    expect(await res.json()).toEqual({ resultId: 'SCHED-MWS-1B', resource: 'maintenance_schedule', code: 'UPDATED' });
    expect(await readSchedule(landlord, 'SCHED-MWS-1B', 'ASSET-MWS-1')).toMatchObject({ intervalDays: 14, nextDueDate: '2026-11-02', isActive: false });
    const [{ updated_at: now }] = await q(`SELECT updated_at FROM maintenance_schedule WHERE schedule_code='SCHED-MWS-1B'`);
    expect((now as Date).getTime()).toBeGreaterThan((was as Date).getTime());
    expect(await tasksOf('SCHED-MWS-1B')).toEqual([{ task_code: 'TASK-MWS-1B-A', due_date: '2020-01-06', status: 'pending' }]);
    const audits = await q(`SELECT target_type, before_row, after_row FROM audit_log WHERE action='SCHEDULE_UPDATE' AND target_id='SCHED-MWS-1B'`);
    expect(audits).toEqual([{ target_type: 'maintenance_schedule', before_row: { intervalDays: 7, nextDueDate: '2020-01-06', isActive: true }, after_row: { intervalDays: 14, nextDueDate: '2026-11-02', isActive: false } }]);
    const before = await footprint();
    const replay = await patch(landlord, 'SCHED-MWS-1B', { intervalDays: 14, nextDueDate: '2026-11-02', isActive: false }, k);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await footprint()).toBe(before);
    // One field at a time; reactivation is allowed.
    expect((await patch(admin, 'SCHED-MWS-1B', { isActive: true })).status).toBe(200);
    expect(await readSchedule(admin, 'SCHED-MWS-1B', 'ASSET-MWS-1')).toMatchObject({ intervalDays: 14, nextDueDate: '2026-11-02', isActive: true });
    const after = await footprint();
    await refused(await patch(landlord, 'SCHED-MWS-1B', { intervalDays: 14, isActive: true }), 400, 'INVALID_INPUT', after);
    await refused(await patch(landlord, 'SCHED-MWS-1B', {}), 400, 'INVALID_INPUT', after);
    await refused(await patch(landlord, 'SCHED-MWS-1B', { intervalDays: 0 }), 400, 'INVALID_INPUT', after);
    await refused(await patch(landlord, 'SCHED-MWS-1B', { assetCode: 'ASSET-MWS-2' }), 400, 'INVALID_INPUT', after);
    await refused(await patch(landlord, 'SCHED-MWS-NONE', { isActive: false }), 404, 'NOT_FOUND', after);
    await refused(await patch(landlord, 'SCHED-MWS-B', { isActive: false }), 404, 'NOT_FOUND', after);
    await refused(await patch(tenant, 'SCHED-MWS-1B', { isActive: false }), 403, 'FORBIDDEN_ROLE', after);
    await refused(await patch(landlord, 'sched-lower', { isActive: false }), 400, 'INVALID_INPUT', after);
  });
});

describe('FR-014 maintenance task generation (ADR0028 D6)', () => {
  it('TC-FR-014-APP-33 generate makes one pending task at the next due date coded TASK-<scheduleCode>-<date> and leaves the schedule; the audit row; a replay is 200 DUPLICATE_IGNORED; generate, complete, generate walks the cadence', async () => {
    const k = key();
    const res = await generate(landlord, 'SCHED-MWS-1', k);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'TASK-SCHED-MWS-1-2026-07-30', resource: 'maintenance_task', code: 'CREATED' });
    expect(await tasksOf('SCHED-MWS-1')).toEqual([{ task_code: 'TASK-SCHED-MWS-1-2026-07-30', due_date: '2026-07-30', status: 'pending' }]);
    expect(await readSchedule(landlord, 'SCHED-MWS-1', 'ASSET-MWS-1')).toMatchObject({ nextDueDate: '2026-07-30' });
    const audits = await q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action='TASK_GENERATE' AND target_id LIKE 'TASK-SCHED-MWS-1-%'`);
    expect(audits).toEqual([{ actor_id: landlordId, target_type: 'maintenance_task', target_id: 'TASK-SCHED-MWS-1-2026-07-30', before_row: null,
      after_row: { taskCode: 'TASK-SCHED-MWS-1-2026-07-30', scheduleCode: 'SCHED-MWS-1', assetCode: 'ASSET-MWS-1', dueDate: '2026-07-30', status: 'pending' } }]);
    const before = await footprint();
    const replay = await generate(landlord, 'SCHED-MWS-1', k);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'TASK-SCHED-MWS-1-2026-07-30', resource: 'maintenance_task', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    // Complete advances the next due date (ADR0028 D8); the next generate makes the next occurrence.
    expect((await complete(landlord, 'TASK-SCHED-MWS-1-2026-07-30')).status).toBe(200);
    const next = await generate(admin, 'SCHED-MWS-1');
    expect(next.status).toBe(200);
    expect((await next.json()).resultId).toBe('TASK-SCHED-MWS-1-2026-10-28');
    expect(await tasksOf('SCHED-MWS-1')).toEqual([
      { task_code: 'TASK-SCHED-MWS-1-2026-07-30', due_date: '2026-07-30', status: 'done' },
      { task_code: 'TASK-SCHED-MWS-1-2026-10-28', due_date: '2026-10-28', status: 'pending' }]);
    // A retired asset's schedule generates as well (ADR0028 D4/D6).
    expect((await generate(landlord, 'SCHED-MWS-RET')).status).toBe(200);
  });

  it('TC-FR-014-APP-34 generate refusals: a second generate on the same next due date and a date that already has a hand-made task are 409 naming scheduleCode; a taken generated code is 409; an inactive schedule is 422 rule FR-014; 404 scope; tenant 403; path, key and CSRF answers; nothing is written', async () => {
    let before = await footprint();
    const again = await refused(await generate(admin, 'SCHED-MWS-1'), 409, 'DUPLICATE_RESOURCE', before);
    expect(again).toMatchObject({ detail: "A task for the schedule's next due date already exists.", details: [{ path: 'scheduleCode', message: 'Already exists' }] });
    // A hand-made task on the next due date blocks generation the same way.
    expect((await createSchedule(landlord, { scheduleCode: 'SCHED-MWS-2', assetCode: 'ASSET-MWS-2', intervalDays: 30, nextDueDate: '2026-12-01' })).status).toBe(201);
    expect((await createTask(landlord, { taskCode: 'TASK-MWS-2-HAND', scheduleCode: 'SCHED-MWS-2', assetCode: 'ASSET-MWS-2', dueDate: '2026-12-01' })).status).toBe(201);
    before = await footprint();
    await refused(await generate(landlord, 'SCHED-MWS-2'), 409, 'DUPLICATE_RESOURCE', before);
    // The generated code taken by an ad-hoc task of the same asset on another date.
    expect((await patch(landlord, 'SCHED-MWS-2', { nextDueDate: '2027-01-01' })).status).toBe(200);
    expect((await createTask(landlord, { taskCode: 'TASK-SCHED-MWS-2-2027-01-01', assetCode: 'ASSET-MWS-2', dueDate: '2027-01-05' })).status).toBe(201);
    before = await footprint();
    const taken = await refused(await generate(landlord, 'SCHED-MWS-2'), 409, 'DUPLICATE_RESOURCE', before);
    expect(taken).toMatchObject({ detail: 'The generated task code is already taken.', details: [{ path: 'scheduleCode', message: 'Already exists' }] });
    // Inactive.
    expect((await patch(landlord, 'SCHED-MWS-2', { nextDueDate: '2027-02-01', isActive: false })).status).toBe(200);
    before = await footprint();
    const off = await refused(await generate(landlord, 'SCHED-MWS-2'), 422, 'UNPROCESSABLE', before);
    expect(off).toMatchObject({ rule: 'FR-014', detail: 'The schedule is inactive.' });
    await refused(await generate(landlord, 'SCHED-MWS-NONE'), 404, 'NOT_FOUND', before);
    await refused(await generate(landlord, 'SCHED-MWS-B'), 404, 'NOT_FOUND', before);
    await refused(await generate(tenant, 'SCHED-MWS-B'), 403, 'FORBIDDEN_ROLE', before);
    await refused(await generate(landlord, 'sched-mws-2'), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-schedules/SCHED-MWS-2/generate', undefined, authed(landlord)), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-schedules/SCHED-MWS-2/generate', undefined, { Cookie: landlord.cookie, 'Idempotency-Key': key() }), 403, 'CSRF_TOKEN', before);
    await refused(await generate(landlord, 'SCHED-MWS-2', key(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
  });

  it('TC-FR-014-APP-35 two concurrent generates of one schedule (the first held after its insert) create one task: one 200 and one 409; one TASK_GENERATE audit row; a generate that meets an uncommitted deactivation waits and answers 422', async () => {
    expect((await createSchedule(admin, { scheduleCode: 'SCHED-MWS-C', assetCode: 'ASSET-MWS-2', intervalDays: 10, nextDueDate: '2026-11-20' })).status).toBe(201);
    // Hold the asset row: the first generate's task insert waits on its foreign-key check (FOR KEY SHARE) while holding the schedule lock.
    const holder = await h.fixtures.connect();
    let results: Response[];
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT 1 FROM property_asset WHERE asset_code='ASSET-MWS-2' FOR UPDATE`);
      const pending = Promise.all([generate(landlord, 'SCHED-MWS-C'), generate(admin, 'SCHED-MWS-C')]);
      await new Promise(resolve => setTimeout(resolve, 400));
      await holder.query('COMMIT');
      results = await pending;
    } finally { holder.release(); }
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    const loser = await expectProblem(results.find(r => r.status === 409)!, 409, 'DUPLICATE_RESOURCE');
    expect(loser.detail).toBe("A task for the schedule's next due date already exists.");
    expect(await tasksOf('SCHED-MWS-C')).toEqual([{ task_code: 'TASK-SCHED-MWS-C-2026-11-20', due_date: '2026-11-20', status: 'pending' }]);
    expect(await q(`SELECT count(*)::int AS n FROM audit_log WHERE action='TASK_GENERATE' AND target_id='TASK-SCHED-MWS-C-2026-11-20'`)).toEqual([{ n: 1 }]);
    // A generate that meets an uncommitted deactivation of the schedule waits for it and then answers inactive.
    const patcher = await h.fixtures.connect();
    let late: Response;
    try {
      await patcher.query('BEGIN');
      await patcher.query(`UPDATE maintenance_schedule SET next_due_date='2026-11-30', is_active=false, updated_at=now() WHERE schedule_code='SCHED-MWS-C'`);
      const waiting = generate(landlord, 'SCHED-MWS-C');
      await new Promise(resolve => setTimeout(resolve, 400));
      await patcher.query('COMMIT');
      late = await waiting;
    } finally { patcher.release(); }
    expect(await expectProblem(late, 422, 'UNPROCESSABLE')).toMatchObject({ rule: 'FR-014', detail: 'The schedule is inactive.' });
    expect(await tasksOf('SCHED-MWS-C')).toHaveLength(1);
  });

  it('TC-FR-014-APP-36 a generate that fails after its task insert rolls back (500, no task, no audit or replay fact); scope is re-checked before a replay on the schedule routes', async () => {
    expect((await createSchedule(landlord, { scheduleCode: 'SCHED-MWS-F', assetCode: 'ASSET-MWS-1', intervalDays: 30, nextDueDate: '2026-12-15' })).status).toBe(201);
    // Fixture only: a trigger that fails right after the generated task row is written.
    await q(`CREATE FUNCTION mws_fail_task() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.task_code LIKE 'TASK-SCHED-MWS-F-%' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER mws_fail_task AFTER INSERT ON upkeep_task FOR EACH ROW EXECUTE FUNCTION mws_fail_task();`);
    const k = key();
    const before = await footprint();
    try {
      await refused(await generate(landlord, 'SCHED-MWS-F', k), 500, 'INTERNAL', before);
    } finally {
      await q(`DROP TRIGGER mws_fail_task ON upkeep_task; DROP FUNCTION mws_fail_task();`);
    }
    const ok = await generate(landlord, 'SCHED-MWS-F', k);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ resultId: 'TASK-SCHED-MWS-F-2026-12-15', resource: 'maintenance_task', code: 'CREATED' });
    // A landlord who lost the grant gets 404 on a replay of its own committed keys.
    const pk = key();
    expect((await patch(landlord, 'SCHED-MWS-F', { intervalDays: 31 }, pk)).status).toBe(200);
    const ck = key();
    const body = { scheduleCode: 'SCHED-MWS-G', assetCode: 'ASSET-MWS-1', intervalDays: 30, nextDueDate: '2026-12-15' };
    expect((await createSchedule(landlord, body, ck)).status).toBe(201);
    await q(`DELETE FROM user_property_access WHERE user_id=$1`, [landlordId]);
    try {
      const frozen = await footprint();
      await refused(await generate(landlord, 'SCHED-MWS-F', k), 404, 'NOT_FOUND', frozen);
      await refused(await patch(landlord, 'SCHED-MWS-F', { intervalDays: 31 }, pk), 404, 'NOT_FOUND', frozen);
      await refused(await createSchedule(landlord, body, ck), 404, 'NOT_FOUND', frozen);
    } finally {
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-MWS-A'`, [landlordId]);
    }
  });
});

// POST /v1/maintenance-tasks and POST /v1/maintenance-tasks/{taskCode}/complete
// on real PostgreSQL 16 (FR-014, FR-024; FR-008 scope; ADR0028 D1..D3, D7..D11;
// UC-07 "record completion and advance next due"). Spaces, assets and
// schedules are synthetic fixtures written through the superuser pool with
// every guard and trigger active (lintel_guard_task, retain_tasks); tasks are
// created and completed through the API.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';
import { rows, space } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let adminId: string;
let landlord: Session; // PROP-MWT-A only
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

async function asset(code: string, spaceCode: string): Promise<void> {
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'aircon','Synthetic aircon' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, spaceCode]);
}
async function schedule(code: string, assetCode: string, intervalDays: number, nextDue: string, active = true): Promise<void> {
  await q(`INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date,is_active)
    SELECT $1,asset_id,$3,$4::date,$5 FROM property_asset WHERE asset_code=$2`, [code, assetCode, intervalDays, nextDue, active]);
}
async function nextDue(code: string): Promise<string> {
  return (await q(`SELECT next_due_date::text AS d FROM maintenance_schedule WHERE schedule_code=$1`, [code]))[0].d as string;
}

const create = (s: Session, body: unknown, key = randomUUID(), extra: Record<string, string> = {}) =>
  post(h, '/v1/maintenance-tasks', body, authed(s, { 'Idempotency-Key': key, ...extra }));
const complete = (s: Session, taskCode: string, key = randomUUID(), extra: Record<string, string> = {}) =>
  post(h, `/v1/maintenance-tasks/${taskCode}/complete`, undefined, authed(s, { 'Idempotency-Key': key, ...extra }));

/** Every row the two writes touch; a refusal leaves all of them unchanged. */
async function footprint(): Promise<string> {
  const [r] = await q(`SELECT (SELECT count(*) FROM upkeep_task WHERE task_type='routine_maintenance')||'/'||(SELECT count(*) FROM upkeep_task WHERE task_type='routine_maintenance' AND status='done')||'/'||
    (SELECT string_agg(schedule_code||'='||next_due_date||':'||is_active, ',' ORDER BY schedule_id) FROM maintenance_schedule)||'/'||
    (SELECT count(*) FROM audit_log WHERE action IN ('TASK_CREATE','TASK_COMPLETE'))||'/'||(SELECT count(*) FROM audit_log WHERE meta ? 'idempotency') AS f`);
  return r.f as string;
}
async function refused(res: Response, status: number, code: string, before: string) {
  const problem = await expectProblem(res, status, code);
  expect(await footprint()).toBe(before);
  return problem;
}
async function readTask(s: Session, taskCode: string, assetCode: string) {
  const res = await get(h, `/v1/maintenance-tasks?assetCode=${assetCode}&limit=100`, { Cookie: s.cookie });
  expect(res.status).toBe(200);
  const page = await res.json() as { items: Record<string, unknown>[] };
  expect(schemas.MaintenanceTaskPage.safeParse(page).success).toBe(true);
  return page.items.find(i => i.taskCode === taskCode);
}

beforeAll(async () => {
  h = harness();
  const a = await createUser(h.fixtures, 'admin');
  adminId = a.id;
  admin = await login(h, a.email);
  for (const code of ['PROP-MWT-A', 'PROP-MWT-B']) await ensureProperty(h.fixtures, code);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-MWT-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
  await space(h.fixtures, 'PROP-MWT-A', 'U-MWT-A');
  await space(h.fixtures, 'PROP-MWT-B', 'U-MWT-B');
  for (const [code, bed] of [['ASSET-MWT-1', 'U-MWT-A-R1-B1'], ['ASSET-MWT-2', 'U-MWT-A-R1-B2'], ['ASSET-MWT-3', 'U-MWT-A-R1-B3'], ['ASSET-MWT-4', 'U-MWT-A-R1-B4'], ['ASSET-MWT-B', 'U-MWT-B-R1-B1']]) {
    await asset(code, bed);
  }
  await schedule('SCHED-MWT-1', 'ASSET-MWT-1', 90, '2026-07-30');
  await schedule('SCHED-MWT-2', 'ASSET-MWT-2', 30, '2026-11-01');
  await schedule('SCHED-MWT-OFF', 'ASSET-MWT-3', 14, '2026-10-01', false);
  await schedule('SCHED-MWT-MAX', 'ASSET-MWT-4', 2147483647, '2026-10-01');
  await schedule('SCHED-MWT-B', 'ASSET-MWT-B', 30, '2026-11-01');
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-014 maintenance task create (ADR0028 D7)', () => {
  it('TC-FR-014-APP-23 staff create a schedule-linked and an ad-hoc task: 201 CREATED, pending, the read, the audit row; a same-key replay is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; a changed body is KEY_REUSE', async () => {
    const key = randomUUID();
    const body = { taskCode: 'TASK-MWT-1-JUL', scheduleCode: 'SCHED-MWT-1', assetCode: 'ASSET-MWT-1', dueDate: '2026-07-30' };
    const res = await create(landlord, body, key);
    expect(res.status).toBe(201);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'TASK-MWT-1-JUL', resource: 'maintenance_task', code: 'CREATED' });
    expect(await readTask(landlord, 'TASK-MWT-1-JUL', 'ASSET-MWT-1')).toMatchObject({ scheduleCode: 'SCHED-MWT-1', assetCode: 'ASSET-MWT-1', dueDate: '2026-07-30', status: 'pending', completedAt: null, overdue: true });
    expect(await nextDue('SCHED-MWT-1')).toBe('2026-07-30'); // creating a linked task does not move the schedule
    const audits = await q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action='TASK_CREATE' AND target_id='TASK-MWT-1-JUL'`);
    expect(audits).toEqual([{ actor_id: landlordId, target_type: 'maintenance_task', target_id: 'TASK-MWT-1-JUL', before_row: null,
      after_row: { taskCode: 'TASK-MWT-1-JUL', scheduleCode: 'SCHED-MWT-1', assetCode: 'ASSET-MWT-1', dueDate: '2026-07-30', status: 'pending' } }]);

    const before = await footprint();
    const replay = await create(landlord, body, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'TASK-MWT-1-JUL', resource: 'maintenance_task', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    await refused(await create(landlord, { ...body, dueDate: '2026-07-31' }, key), 422, 'KEY_REUSE', before);

    // Ad hoc: no schedule (absent or null), any due date; an admin may write on any property.
    const adhoc = await create(admin, { taskCode: 'TASK-MWT-ADHOC', scheduleCode: null, assetCode: 'ASSET-MWT-3', dueDate: '2027-01-15' });
    expect(adhoc.status).toBe(201);
    expect(await readTask(admin, 'TASK-MWT-ADHOC', 'ASSET-MWT-3')).toMatchObject({ scheduleCode: null, dueDate: '2027-01-15', status: 'pending', overdue: false });
    expect((await create(admin, { taskCode: 'TASK-MWT-B-ADHOC', assetCode: 'ASSET-MWT-B', dueDate: '2026-12-01' })).status).toBe(201);
    // A linked task on an inactive schedule is not refused (ADR0028 D7).
    expect((await create(landlord, { taskCode: 'TASK-MWT-OFF', scheduleCode: 'SCHED-MWT-OFF', assetCode: 'ASSET-MWT-3', dueDate: '2026-10-01' })).status).toBe(201);
  });

  it('TC-FR-014-APP-24 task create refusals: unknown or out-of-scope asset or schedule 404; a schedule of another asset 400 on scheduleCode; a taken taskCode 409 naming taskCode; a taken schedule due date 409 naming dueDate; tenant 403; wire 400 and 403; nothing is written', async () => {
    expect((await create(landlord, { taskCode: 'TASK-MWT-2-NOV', scheduleCode: 'SCHED-MWT-2', assetCode: 'ASSET-MWT-2', dueDate: '2026-11-01' })).status).toBe(201);
    const before = await footprint();
    const ok = { taskCode: 'TASK-MWT-NEW', scheduleCode: 'SCHED-MWT-2', assetCode: 'ASSET-MWT-2', dueDate: '2026-12-01' };
    await refused(await create(landlord, { ...ok, assetCode: 'ASSET-MWT-NONE' }), 404, 'NOT_FOUND', before);
    await refused(await create(landlord, { ...ok, scheduleCode: 'SCHED-MWT-NONE' }), 404, 'NOT_FOUND', before);
    await refused(await create(landlord, { ...ok, assetCode: 'ASSET-MWT-B', scheduleCode: null }), 404, 'NOT_FOUND', before); // other property
    await refused(await create(landlord, { ...ok, scheduleCode: 'SCHED-MWT-B' }), 404, 'NOT_FOUND', before);
    const other = await refused(await create(landlord, { ...ok, scheduleCode: 'SCHED-MWT-1' }), 400, 'INVALID_INPUT', before);
    expect(other.details).toEqual([{ path: 'scheduleCode', message: 'The schedule belongs to another asset' }]);
    const takenCode = await refused(await create(admin, { ...ok, taskCode: 'TASK-MWT-2-NOV' }), 409, 'DUPLICATE_RESOURCE', before);
    expect(takenCode.details).toEqual([{ path: 'taskCode', message: 'Already exists' }]);
    const takenDue = await refused(await create(admin, { ...ok, dueDate: '2026-11-01' }), 409, 'DUPLICATE_RESOURCE', before);
    expect(takenDue.details).toEqual([{ path: 'dueDate', message: 'Already exists' }]);
    await refused(await create(tenant, ok), 403, 'FORBIDDEN_ROLE', before);
    await refused(await create(landlord, { ...ok, extra: true }), 400, 'INVALID_INPUT', before);
    await refused(await create(landlord, { ...ok, dueDate: '2026-02-30' }), 400, 'INVALID_INPUT', before);
    await refused(await create(landlord, { ...ok, taskCode: 'task-lower' }), 400, 'INVALID_INPUT', before);
    await refused(await create(landlord, { taskCode: 'TASK-MWT-NEW', dueDate: '2026-12-01' }), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-tasks', ok, authed(landlord)), 400, 'INVALID_INPUT', before); // no Idempotency-Key
    await refused(await post(h, '/v1/maintenance-tasks', ok, { Cookie: landlord.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN', before);
    await refused(await create(landlord, ok, randomUUID(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
    await refused(await post(h, '/v1/maintenance-tasks', ok, { 'Idempotency-Key': randomUUID() }), 401, 'SESSION_INVALID', before);
  });
});

describe('FR-014 maintenance task complete (ADR0028 D8)', () => {
  it('TC-FR-014-APP-25 completing the task due on the schedule\'s next due date: 200 UPDATED, done with completed_at, the schedule advances by its interval, the audit row; a same-key replay is 200 DUPLICATE_IGNORED; scope is re-checked before a replay', async () => {
    expect(await nextDue('SCHED-MWT-1')).toBe('2026-07-30');
    const key = randomUUID();
    const res = await complete(landlord, 'TASK-MWT-1-JUL', key);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'TASK-MWT-1-JUL', resource: 'maintenance_task', code: 'UPDATED' });
    const read = await readTask(landlord, 'TASK-MWT-1-JUL', 'ASSET-MWT-1');
    expect(read).toMatchObject({ status: 'done', overdue: false });
    expect(read?.completedAt).not.toBeNull();
    expect(await nextDue('SCHED-MWT-1')).toBe('2026-10-28'); // 2026-07-30 + 90 days
    const [stored] = await q(`SELECT t.completed_at <= now() AS past, s.updated_at > s.created_at AS touched FROM upkeep_task t JOIN maintenance_schedule s USING(schedule_id) WHERE t.task_code='TASK-MWT-1-JUL'`);
    expect(stored).toEqual({ past: true, touched: true });
    const audits = await q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action='TASK_COMPLETE' AND target_id='TASK-MWT-1-JUL'`);
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ actor_id: landlordId, target_type: 'maintenance_task', target_id: 'TASK-MWT-1-JUL',
      before_row: { status: 'pending', scheduleCode: 'SCHED-MWT-1', nextDueDate: '2026-07-30' },
      after_row: { status: 'done', scheduleCode: 'SCHED-MWT-1', nextDueDate: '2026-10-28' } });
    expect(audits[0].after_row.completedAt).toBe(read?.completedAt);

    const before = await footprint();
    const replay = await complete(landlord, 'TASK-MWT-1-JUL', key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'TASK-MWT-1-JUL', resource: 'maintenance_task', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    // A landlord who lost the grant gets 404, even for its own committed key.
    await q(`DELETE FROM user_property_access WHERE user_id=$1`, [landlordId]);
    try {
      await refused(await complete(landlord, 'TASK-MWT-1-JUL', key), 404, 'NOT_FOUND', before);
    } finally {
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-MWT-A'`, [landlordId]);
    }
  });

  it('TC-FR-014-APP-26 the advance rule: an earlier task leaves the schedule, an ad-hoc task has no schedule, an inactive schedule still advances, and an advance past 9999-12-31 is 422 rule FR-014 with nothing written', async () => {
    // SCHED-MWT-1 now reads 2026-10-28; a task due before it completes without moving it.
    expect((await create(admin, { taskCode: 'TASK-MWT-1-EARLY', scheduleCode: 'SCHED-MWT-1', assetCode: 'ASSET-MWT-1', dueDate: '2026-09-15' })).status).toBe(201);
    expect((await complete(admin, 'TASK-MWT-1-EARLY')).status).toBe(200);
    expect(await nextDue('SCHED-MWT-1')).toBe('2026-10-28');
    // A task due after the next due date (made ahead by hand) moves it from its own due date.
    expect((await create(admin, { taskCode: 'TASK-MWT-1-AHEAD', scheduleCode: 'SCHED-MWT-1', assetCode: 'ASSET-MWT-1', dueDate: '2026-11-10' })).status).toBe(201);
    expect((await complete(admin, 'TASK-MWT-1-AHEAD')).status).toBe(200);
    expect(await nextDue('SCHED-MWT-1')).toBe('2027-02-08'); // 2026-11-10 + 90 days
    const audit = await q(`SELECT before_row, after_row FROM audit_log WHERE action='TASK_COMPLETE' AND target_id='TASK-MWT-1-EARLY'`);
    expect(audit[0].before_row).toMatchObject({ nextDueDate: '2026-10-28' });
    expect(audit[0].after_row).toMatchObject({ nextDueDate: '2026-10-28' });
    // Ad hoc: done, no schedule field in the audit.
    const schedules = (await footprint()).split('/')[2];
    expect((await complete(landlord, 'TASK-MWT-ADHOC')).status).toBe(200);
    expect((await footprint()).split('/')[2]).toBe(schedules);
    const [adhoc] = await q(`SELECT before_row, after_row FROM audit_log WHERE action='TASK_COMPLETE' AND target_id='TASK-MWT-ADHOC'`);
    expect(adhoc.before_row).toEqual({ status: 'pending', scheduleCode: null });
    expect(adhoc.after_row).toMatchObject({ status: 'done', scheduleCode: null });
    // Inactive schedule: the completion record still advances it (2026-10-01 + 14).
    expect((await complete(landlord, 'TASK-MWT-OFF')).status).toBe(200);
    expect(await nextDue('SCHED-MWT-OFF')).toBe('2026-10-15');
    // 2026-10-01 + 2147483647 days is past the contract's four-digit years: refused, the task stays pending.
    expect((await create(admin, { taskCode: 'TASK-MWT-MAX', scheduleCode: 'SCHED-MWT-MAX', assetCode: 'ASSET-MWT-4', dueDate: '2026-10-01' })).status).toBe(201);
    const before = await footprint();
    const p = await refused(await complete(admin, 'TASK-MWT-MAX'), 422, 'UNPROCESSABLE', before);
    expect(p).toMatchObject({ rule: 'FR-014', detail: 'The next due date would be after 9999-12-31.' });
  });

  it('TC-FR-014-APP-27 complete refusals: a done task is 422 rule FR-014; unknown and out-of-scope tasks are the same 404; tenant 403; a malformed path code, a missing key and a missing CSRF token are rejected; nothing is written', async () => {
    const before = await footprint();
    const done = await refused(await complete(landlord, 'TASK-MWT-1-JUL'), 422, 'UNPROCESSABLE', before);
    expect(done).toMatchObject({ rule: 'FR-014', detail: 'The task is already done.' });
    await refused(await complete(landlord, 'TASK-MWT-NONE'), 404, 'NOT_FOUND', before);
    await refused(await complete(landlord, 'TASK-MWT-B-ADHOC'), 404, 'NOT_FOUND', before); // other property
    await refused(await complete(tenant, 'TASK-MWT-2-NOV'), 403, 'FORBIDDEN_ROLE', before);
    await refused(await complete(landlord, 'task-mwt-2-nov'), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-tasks/TASK-MWT-2-NOV/complete', undefined, authed(landlord)), 400, 'INVALID_INPUT', before);
    await refused(await post(h, '/v1/maintenance-tasks/TASK-MWT-2-NOV/complete', undefined, { Cookie: landlord.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN', before);
    await refused(await complete(landlord, 'TASK-MWT-2-NOV', randomUUID(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
    // An admin completes on any property.
    expect((await complete(admin, 'TASK-MWT-B-ADHOC')).status).toBe(200);
  });

  it('TC-FR-014-APP-28 two concurrent completes of one task complete it once: one 200 and one 422 already done; one update, one audit row and one advance', async () => {
    const before = await nextDue('SCHED-MWT-2');
    // Hold the schedule row so the first complete waits after its task update; the second then runs against an uncommitted completion.
    const holder = await h.fixtures.connect();
    let results: Response[];
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT 1 FROM maintenance_schedule WHERE schedule_code='SCHED-MWT-2' FOR UPDATE`);
      const pending = Promise.all([complete(landlord, 'TASK-MWT-2-NOV'), complete(admin, 'TASK-MWT-2-NOV')]);
      await new Promise(resolve => setTimeout(resolve, 400));
      await holder.query('COMMIT');
      results = await pending;
    } finally { holder.release(); }
    const statuses = results.map(r => r.status).sort();
    expect(statuses).toEqual([200, 422]);
    const loser = results.find(r => r.status === 422)!;
    expect(await expectProblem(loser, 422, 'UNPROCESSABLE')).toMatchObject({ rule: 'FR-014', detail: 'The task is already done.' });
    expect(await q(`SELECT count(*)::int AS n FROM audit_log WHERE action='TASK_COMPLETE' AND target_id='TASK-MWT-2-NOV'`)).toEqual([{ n: 1 }]);
    expect(before).toBe('2026-11-01');
    expect(await nextDue('SCHED-MWT-2')).toBe('2026-12-01'); // advanced once, by 30 days
  });

  it('TC-FR-014-APP-29 a failure after the task update rolls back every row (500, task pending, schedule unmoved, no audit or replay fact); once the cause is gone the same key completes', async () => {
    expect((await create(admin, { taskCode: 'TASK-MWT-2-DEC', scheduleCode: 'SCHED-MWT-2', assetCode: 'ASSET-MWT-2', dueDate: '2026-12-01' })).status).toBe(201);
    // Fixture only: a trigger that fails the schedule advance, after the task row is already updated.
    await q(`CREATE FUNCTION mwt_fail_advance() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.schedule_code='SCHED-MWT-2' AND NEW.next_due_date <> OLD.next_due_date THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER mwt_fail_advance BEFORE UPDATE ON maintenance_schedule FOR EACH ROW EXECUTE FUNCTION mwt_fail_advance();`);
    const key = randomUUID();
    const before = await footprint();
    try {
      await refused(await complete(admin, 'TASK-MWT-2-DEC', key), 500, 'INTERNAL', before);
      expect(await q(`SELECT status, completed_at FROM upkeep_task WHERE task_code='TASK-MWT-2-DEC'`)).toEqual([{ status: 'pending', completed_at: null }]);
    } finally {
      await q(`DROP TRIGGER mwt_fail_advance ON maintenance_schedule; DROP FUNCTION mwt_fail_advance();`);
    }
    const res = await complete(admin, 'TASK-MWT-2-DEC', key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'TASK-MWT-2-DEC', resource: 'maintenance_task', code: 'UPDATED' });
    expect(await nextDue('SCHED-MWT-2')).toBe('2026-12-31');
    void adminId;
  });
});

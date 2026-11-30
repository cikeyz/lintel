// PATCH /v1/maintenance-tasks/{taskCode}, POST /v1/maintenance-tasks/{taskCode}/cancel
// and POST /v1/maintenance-tasks/{taskCode}/reopen on real PostgreSQL 16 (FR-014,
// FR-024; FR-008 scope; ADR0031 D1..D14; migration 020 lintel_guard_task), and the
// ADR0031 D6 refusal on complete. Spaces, assets and schedules are synthetic
// fixtures written through the superuser pool with every guard and trigger
// active; tasks are created, completed, edited, cancelled and reopened through
// the API.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { ORIGIN, authed, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, type Harness, type Session } from './helpers.ts';
import { rows, space } from './ledger-fixtures.ts';

let h: Harness;
let admin: Session;
let landlord: Session; // PROP-MTE-A only
let landlordId: string;
let tenant: Session;

const q = (text: string, params: unknown[] = []) => rows(h.fixtures, text, params);

async function asset(code: string, spaceCode: string): Promise<void> {
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description)
    SELECT $1,r.unit_id,r.room_id,b.bed_space_id,'aircon','Synthetic aircon' FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code=$2`, [code, spaceCode]);
}
async function schedule(code: string, assetCode: string, intervalDays: number, nextDue: string): Promise<void> {
  await q(`INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date)
    SELECT $1,asset_id,$3,$4::date FROM property_asset WHERE asset_code=$2`, [code, assetCode, intervalDays, nextDue]);
}
async function nextDue(code: string): Promise<string> {
  return (await q(`SELECT next_due_date::text AS d FROM maintenance_schedule WHERE schedule_code=$1`, [code]))[0].d as string;
}

const create = (s: Session, body: unknown) => post(h, '/v1/maintenance-tasks', body, authed(s, { 'Idempotency-Key': randomUUID() }));
const complete = (s: Session, taskCode: string, key = randomUUID()) =>
  post(h, `/v1/maintenance-tasks/${taskCode}/complete`, undefined, authed(s, { 'Idempotency-Key': key }));
const generate = (s: Session, scheduleCode: string) =>
  post(h, `/v1/maintenance-schedules/${scheduleCode}/generate`, undefined, authed(s, { 'Idempotency-Key': randomUUID() }));
const patchRaw = (taskCode: string, body: string, headers: Record<string, string>) =>
  Promise.resolve(h.app.request(`/v1/maintenance-tasks/${taskCode}`, { method: 'PATCH', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers }, body }));
const edit = (s: Session, taskCode: string, body: unknown, key = randomUUID(), extra: Record<string, string> = {}) =>
  patchRaw(taskCode, JSON.stringify(body), authed(s, { 'Idempotency-Key': key, ...extra }));
const cancel = (s: Session, taskCode: string, body: unknown, key = randomUUID(), extra: Record<string, string> = {}) =>
  post(h, `/v1/maintenance-tasks/${taskCode}/cancel`, body, authed(s, { 'Idempotency-Key': key, ...extra }));
const reopen = (s: Session, taskCode: string, body: unknown, key = randomUUID(), extra: Record<string, string> = {}) =>
  post(h, `/v1/maintenance-tasks/${taskCode}/reopen`, body, authed(s, { 'Idempotency-Key': key, ...extra }));

/** Every row the task writes touch; a refusal leaves all of them unchanged. */
async function footprint(): Promise<string> {
  const [r] = await q(`SELECT (SELECT string_agg(task_code||'='||status||':'||due_date||':'||(completed_at IS NOT NULL)||':'||coalesce(cancel_reason,'-'), ',' ORDER BY task_id) FROM upkeep_task WHERE task_type='routine_maintenance')||'/'||
    (SELECT string_agg(schedule_code||'='||next_due_date, ',' ORDER BY schedule_id) FROM maintenance_schedule)||'/'||
    (SELECT count(*) FROM audit_log WHERE action LIKE 'TASK_%')||'/'||(SELECT count(*) FROM audit_log WHERE meta ? 'idempotency') AS f`);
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
const audits = (action: string, target: string) =>
  q(`SELECT actor_id, target_type, target_id, before_row, after_row FROM audit_log WHERE action=$1 AND target_id=$2 ORDER BY id`, [action, target]);

beforeAll(async () => {
  h = harness();
  admin = await login(h, (await createUser(h.fixtures, 'admin')).email);
  for (const code of ['PROP-MTE-A', 'PROP-MTE-B']) await ensureProperty(h.fixtures, code);
  h.ip = nextIp();
  const l = await createUser(h.fixtures, 'landlord', { grants: ['PROP-MTE-A'] });
  landlordId = l.id;
  landlord = await login(h, l.email);
  h.ip = nextIp();
  tenant = await login(h, (await createUser(h.fixtures, 'tenant')).email);
  await space(h.fixtures, 'PROP-MTE-A', 'U-MTE-A');
  await space(h.fixtures, 'PROP-MTE-B', 'U-MTE-B');
  for (const [code, bed] of [['ASSET-MTE-1', 'U-MTE-A-R1-B1'], ['ASSET-MTE-2', 'U-MTE-A-R1-B2'], ['ASSET-MTE-3', 'U-MTE-A-R1-B3'], ['ASSET-MTE-B', 'U-MTE-B-R1-B1']]) {
    await asset(code, bed);
  }
  await schedule('SCHED-MTE-1', 'ASSET-MTE-1', 90, '2026-07-30');
  await schedule('SCHED-MTE-2', 'ASSET-MTE-2', 30, '2026-11-01');
  await schedule('SCHED-MTE-B', 'ASSET-MTE-B', 30, '2026-11-01');
  for (const [code, sched, assetCode, due] of [
    ['TASK-MTE-1-A', 'SCHED-MTE-1', 'ASSET-MTE-1', '2026-07-30'], ['TASK-MTE-1-B', 'SCHED-MTE-1', 'ASSET-MTE-1', '2026-09-15'],
    ['TASK-MTE-2-A', 'SCHED-MTE-2', 'ASSET-MTE-2', '2026-11-01'], ['TASK-MTE-ADHOC', null, 'ASSET-MTE-3', '2026-10-05'],
    ['TASK-MTE-B', null, 'ASSET-MTE-B', '2026-12-01'],
  ] as const) {
    expect((await create(admin, { taskCode: code, scheduleCode: sched, assetCode, dueDate: due })).status).toBe(201);
  }
});
afterAll(async () => { await h.close(); });
beforeEach(() => { h.ip = nextIp(); });

describe('FR-014 maintenance task edit (ADR0031 D4)', () => {
  it('TC-FR-014-APP-37 staff move a pending task\'s due date: 200 UPDATED, the read shows the date and the derived overdue, the schedule is unchanged, audit TASK_UPDATE; a same-key replay is 200 DUPLICATE_IGNORED; a changed body is KEY_REUSE; scope is re-checked before a replay', async () => {
    expect(await readTask(landlord, 'TASK-MTE-ADHOC', 'ASSET-MTE-3')).toMatchObject({ dueDate: '2026-10-05', overdue: true });
    const key = randomUUID();
    const res = await edit(landlord, 'TASK-MTE-ADHOC', { dueDate: '2099-01-15' }, key);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Idempotent-Replay')).toBe('false');
    const result = await res.json();
    expect(schemas.MutationResult.safeParse(result).success).toBe(true);
    expect(result).toEqual({ resultId: 'TASK-MTE-ADHOC', resource: 'maintenance_task', code: 'UPDATED' });
    expect(await readTask(landlord, 'TASK-MTE-ADHOC', 'ASSET-MTE-3')).toMatchObject({ dueDate: '2099-01-15', status: 'pending', overdue: false, cancelledAt: null, cancelReason: null });
    expect(await audits('TASK_UPDATE', 'TASK-MTE-ADHOC')).toEqual([{ actor_id: landlordId, target_type: 'maintenance_task', target_id: 'TASK-MTE-ADHOC',
      before_row: { dueDate: '2026-10-05' }, after_row: { dueDate: '2099-01-15' } }]);
    // A scheduled task moves without moving its schedule; the task code keeps its own label.
    expect((await edit(admin, 'TASK-MTE-2-A', { dueDate: '2026-11-03' })).status).toBe(200);
    expect(await nextDue('SCHED-MTE-2')).toBe('2026-11-01');
    expect(await readTask(admin, 'TASK-MTE-2-A', 'ASSET-MTE-2')).toMatchObject({ taskCode: 'TASK-MTE-2-A', dueDate: '2026-11-03' });

    const before = await footprint();
    const replay = await edit(landlord, 'TASK-MTE-ADHOC', { dueDate: '2099-01-15' }, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await replay.json()).toEqual({ resultId: 'TASK-MTE-ADHOC', resource: 'maintenance_task', code: 'DUPLICATE_IGNORED' });
    expect(await footprint()).toBe(before);
    await refused(await edit(landlord, 'TASK-MTE-ADHOC', { dueDate: '2099-01-16' }, key), 422, 'KEY_REUSE', before);
    await q(`DELETE FROM user_property_access WHERE user_id=$1`, [landlordId]);
    try {
      await refused(await edit(landlord, 'TASK-MTE-ADHOC', { dueDate: '2099-01-15' }, key), 404, 'NOT_FOUND', before);
    } finally {
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-MTE-A'`, [landlordId]);
    }
  });

  it('TC-FR-014-APP-38 edit refusals: a patch that changes nothing 400; a done or cancelled task 422 rule FR-014; a schedule date that already has a task 409 naming dueDate; unknown and out-of-scope 404; tenant 403; extra fields, a bad date, a missing key and a missing CSRF token rejected; nothing is written', async () => {
    const before = await footprint();
    const empty = await refused(await edit(landlord, 'TASK-MTE-1-B', {}), 400, 'INVALID_INPUT', before);
    expect(empty.detail).toBe('The patch changes nothing.');
    const same = await refused(await edit(landlord, 'TASK-MTE-1-B', { dueDate: '2026-09-15' }), 400, 'INVALID_INPUT', before);
    expect(same.detail).toBe('The patch changes nothing.');
    const clash = await refused(await edit(landlord, 'TASK-MTE-1-B', { dueDate: '2026-07-30' }), 409, 'DUPLICATE_RESOURCE', before);
    expect(clash).toMatchObject({ detail: 'The schedule already has a task due on this date.', details: [{ path: 'dueDate', message: 'Already exists' }] });
    await refused(await edit(landlord, 'TASK-MTE-NONE', { dueDate: '2026-12-01' }), 404, 'NOT_FOUND', before);
    await refused(await edit(landlord, 'TASK-MTE-B', { dueDate: '2026-12-02' }), 404, 'NOT_FOUND', before); // other property
    await refused(await edit(tenant, 'TASK-MTE-1-B', { dueDate: '2026-12-01' }), 403, 'FORBIDDEN_ROLE', before);
    for (const body of [{ dueDate: '2026-12-01', assetCode: 'ASSET-MTE-2' }, { dueDate: '2026-12-01', scheduleCode: null }, { dueDate: '2026-12-01', taskCode: 'TASK-X' }, { dueDate: '2026-02-30' }, { dueDate: 'tomorrow' }]) {
      await refused(await edit(landlord, 'TASK-MTE-1-B', body), 400, 'INVALID_INPUT', before);
    }
    await refused(await edit(landlord, 'task-mte-1-b', { dueDate: '2026-12-01' }), 400, 'INVALID_INPUT', before);
    await refused(await patchRaw('TASK-MTE-1-B', '{"dueDate":"2026-12-01"}', authed(landlord)), 400, 'INVALID_INPUT', before); // no Idempotency-Key
    await refused(await patchRaw('TASK-MTE-1-B', '{"dueDate":"2026-12-01"}', { Cookie: landlord.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN', before);
    await refused(await edit(landlord, 'TASK-MTE-1-B', { dueDate: '2026-12-01' }, randomUUID(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
    // A done task and a cancelled task are not edited.
    expect((await complete(admin, 'TASK-MTE-1-A')).status).toBe(200);
    expect(await nextDue('SCHED-MTE-1')).toBe('2026-10-28');
    const afterDone = await footprint();
    const done = await refused(await edit(landlord, 'TASK-MTE-1-A', { dueDate: '2026-08-01' }), 422, 'UNPROCESSABLE', afterDone);
    expect(done).toMatchObject({ rule: 'FR-014', detail: 'Only a pending task can be edited.' });
    expect((await create(admin, { taskCode: 'TASK-MTE-1-C', scheduleCode: 'SCHED-MTE-1', assetCode: 'ASSET-MTE-1', dueDate: '2026-12-20' })).status).toBe(201);
    expect((await cancel(admin, 'TASK-MTE-1-C', { reason: 'Duplicate visit' })).status).toBe(200);
    const afterCancel = await footprint();
    const cancelled = await refused(await edit(landlord, 'TASK-MTE-1-C', { dueDate: '2026-12-21' }), 422, 'UNPROCESSABLE', afterCancel);
    expect(cancelled).toMatchObject({ rule: 'FR-014', detail: 'Only a pending task can be edited.' });
    // A cancelled task still holds its schedule date (SR-28): moving another task onto it is the same 409.
    await refused(await edit(landlord, 'TASK-MTE-1-B', { dueDate: '2026-12-20' }), 409, 'DUPLICATE_RESOURCE', afterCancel);
  });
});

describe('FR-014 maintenance task cancel (ADR0031 D5, D6)', () => {
  it('TC-FR-014-APP-39 staff cancel a pending task with a reason: 200 UPDATED, the read shows cancelled with cancelledAt and cancelReason and never overdue, the schedule is unchanged, generate on that date stays 409, complete is 422, audit TASK_CANCEL; a same-key replay is 200 DUPLICATE_IGNORED', async () => {
    // SCHED-MTE-1 reads 2026-10-28 after APP-38; generate that task, then cancel it.
    expect((await generate(landlord, 'SCHED-MTE-1')).status).toBe(200);
    const taskCode = 'TASK-SCHED-MTE-1-2026-10-28';
    const key = randomUUID();
    const res = await cancel(landlord, taskCode, { reason: '  Aircon replaced under warranty ' }, key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: taskCode, resource: 'maintenance_task', code: 'UPDATED' });
    const read = await readTask(landlord, taskCode, 'ASSET-MTE-1');
    expect(read).toMatchObject({ status: 'cancelled', completedAt: null, cancelReason: '  Aircon replaced under warranty ', overdue: false });
    expect(typeof read?.cancelledAt).toBe('string');
    expect(await nextDue('SCHED-MTE-1')).toBe('2026-10-28');
    const [audit] = await audits('TASK_CANCEL', taskCode);
    expect(audit).toMatchObject({ actor_id: landlordId, before_row: { status: 'pending' }, after_row: { status: 'cancelled', cancelReason: '  Aircon replaced under warranty ' } });
    expect(audit.after_row.cancelledAt).toBe(read?.cancelledAt);

    const before = await footprint();
    const replay = await cancel(landlord, taskCode, { reason: '  Aircon replaced under warranty ' }, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await footprint()).toBe(before);
    const again = await refused(await generate(landlord, 'SCHED-MTE-1'), 409, 'DUPLICATE_RESOURCE', before);
    expect(again.detail).toBe("A task for the schedule's next due date already exists.");
    const completeCancelled = await refused(await complete(landlord, taskCode), 422, 'UNPROCESSABLE', before);
    expect(completeCancelled).toMatchObject({ rule: 'FR-014', detail: 'The task is cancelled.' });
    // The dashboard's pending count leaves the cancelled task out.
    const dash = await get(h, '/v1/dashboard/summary?propertyCode=PROP-MTE-A', { Cookie: landlord.cookie });
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM upkeep_task x JOIN property_asset a USING(asset_id) JOIN rental_unit u ON u.unit_id=a.unit_id JOIN property p ON p.property_id=u.property_id WHERE p.property_code='PROP-MTE-A' AND x.status='pending' AND x.task_type='routine_maintenance'`);
    expect((await dash.json()).pendingMaintenanceTasks).toBe(n);
  });

  it('TC-FR-014-APP-40 cancel refusals: a blank or missing reason 400; a cancelled task 422 already cancelled; a done task 422; unknown and out-of-scope 404; tenant 403; nothing is written', async () => {
    const before = await footprint();
    const blank = await refused(await cancel(landlord, 'TASK-MTE-1-B', { reason: ' \t ' }), 400, 'INVALID_INPUT', before);
    expect(blank).toMatchObject({ detail: 'The reason is blank.', details: [{ path: 'reason', message: 'Must not be blank' }] });
    await refused(await cancel(landlord, 'TASK-MTE-1-B', {}), 400, 'INVALID_INPUT', before);
    await refused(await cancel(landlord, 'TASK-MTE-1-B', { reason: '' }), 400, 'INVALID_INPUT', before);
    await refused(await cancel(landlord, 'TASK-MTE-1-B', { reason: 'x', note: 'y' }), 400, 'INVALID_INPUT', before);
    const twice = await refused(await cancel(landlord, 'TASK-SCHED-MTE-1-2026-10-28', { reason: 'Again' }), 422, 'UNPROCESSABLE', before);
    expect(twice).toMatchObject({ rule: 'FR-014', detail: 'The task is already cancelled.' });
    const done = await refused(await cancel(landlord, 'TASK-MTE-1-A', { reason: 'Too late' }), 422, 'UNPROCESSABLE', before);
    expect(done).toMatchObject({ rule: 'FR-014', detail: 'A done task cannot be cancelled.' });
    await refused(await cancel(landlord, 'TASK-MTE-NONE', { reason: 'x' }), 404, 'NOT_FOUND', before);
    await refused(await cancel(landlord, 'TASK-MTE-B', { reason: 'x' }), 404, 'NOT_FOUND', before);
    await refused(await cancel(tenant, 'TASK-MTE-1-B', { reason: 'x' }), 403, 'FORBIDDEN_ROLE', before);
    await refused(await cancel(landlord, 'TASK-MTE-1-B', { reason: 'x' }, randomUUID(), { Origin: 'https://evil.example' }), 403, 'CSRF_ORIGIN', before);
  });
});

describe('FR-014 maintenance task reopen (ADR0031 D7, D8)', () => {
  it('TC-FR-014-APP-41 reopening a done task: 200 UPDATED, pending with completedAt null, the advanced schedule stays, completing again does not advance it twice, audit TASK_REOPEN keeps the completion', async () => {
    // TASK-MTE-1-A was completed in APP-38 and moved SCHED-MTE-1 from 2026-07-30 to 2026-10-28.
    const [completion] = await audits('TASK_COMPLETE', 'TASK-MTE-1-A');
    const key = randomUUID();
    const res = await reopen(landlord, 'TASK-MTE-1-A', { reason: 'Completed by mistake' }, key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'TASK-MTE-1-A', resource: 'maintenance_task', code: 'UPDATED' });
    expect(await readTask(landlord, 'TASK-MTE-1-A', 'ASSET-MTE-1')).toMatchObject({ status: 'pending', completedAt: null, cancelledAt: null, dueDate: '2026-07-30', overdue: true });
    expect(await nextDue('SCHED-MTE-1')).toBe('2026-10-28');
    expect(await audits('TASK_REOPEN', 'TASK-MTE-1-A')).toEqual([{ actor_id: landlordId, target_type: 'maintenance_task', target_id: 'TASK-MTE-1-A',
      before_row: { status: 'done', completedAt: completion.after_row.completedAt }, after_row: { status: 'pending', reason: 'Completed by mistake' } }]);
    expect(await audits('TASK_COMPLETE', 'TASK-MTE-1-A')).toHaveLength(1); // the completion record stays
    const before = await footprint();
    const replay = await reopen(landlord, 'TASK-MTE-1-A', { reason: 'Completed by mistake' }, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await footprint()).toBe(before);
    // ADR0028 D8: an earlier task leaves the schedule unchanged, so the second completion does not advance it again.
    expect((await complete(landlord, 'TASK-MTE-1-A')).status).toBe(200);
    expect(await nextDue('SCHED-MTE-1')).toBe('2026-10-28');
  });

  it('TC-FR-014-APP-42 reopening a cancelled task clears the cancellation and keeps the date; a pending task is 422 already pending; a blank reason 400; unknown, out-of-scope and tenant refused; nothing is written by a refusal', async () => {
    const res = await reopen(admin, 'TASK-MTE-1-C', { reason: 'Visit rebooked' });
    expect(res.status).toBe(200);
    expect(await readTask(admin, 'TASK-MTE-1-C', 'ASSET-MTE-1')).toMatchObject({ status: 'pending', dueDate: '2026-12-20', cancelledAt: null, cancelReason: null });
    const [audit] = await audits('TASK_REOPEN', 'TASK-MTE-1-C');
    expect(audit.before_row).toMatchObject({ status: 'cancelled', cancelReason: 'Duplicate visit' });
    expect(typeof audit.before_row.cancelledAt).toBe('string');
    const before = await footprint();
    const pending = await refused(await reopen(landlord, 'TASK-MTE-1-C', { reason: 'Again' }), 422, 'UNPROCESSABLE', before);
    expect(pending).toMatchObject({ rule: 'FR-014', detail: 'The task is already pending.' });
    const blank = await refused(await reopen(landlord, 'TASK-MTE-1-A', { reason: '   ' }), 400, 'INVALID_INPUT', before);
    expect(blank.detail).toBe('The reason is blank.');
    await refused(await reopen(landlord, 'TASK-MTE-1-A', {}), 400, 'INVALID_INPUT', before);
    await refused(await reopen(landlord, 'TASK-MTE-NONE', { reason: 'x' }), 404, 'NOT_FOUND', before);
    await refused(await reopen(landlord, 'TASK-MTE-B', { reason: 'x' }), 404, 'NOT_FOUND', before);
    await refused(await reopen(tenant, 'TASK-MTE-1-A', { reason: 'x' }), 403, 'FORBIDDEN_ROLE', before);
    await refused(await post(h, '/v1/maintenance-tasks/TASK-MTE-1-A/reopen', { reason: 'x' }, authed(landlord)), 400, 'INVALID_INPUT', before);
  });
});

describe('FR-014 task state changes under concurrency and failure (ADR0031 D11)', () => {
  it('TC-FR-014-APP-43 a concurrent cancel and complete of one task change it once: one 200 and one 422; one audit row', async () => {
    expect((await create(admin, { taskCode: 'TASK-MTE-RACE', assetCode: 'ASSET-MTE-3', dueDate: '2026-12-05' })).status).toBe(201);
    const holder = await h.fixtures.connect();
    let results: Response[];
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT 1 FROM upkeep_task WHERE task_code='TASK-MTE-RACE' FOR UPDATE`);
      const pending = Promise.all([cancel(landlord, 'TASK-MTE-RACE', { reason: 'Called off' }), complete(admin, 'TASK-MTE-RACE')]);
      await new Promise(resolve => setTimeout(resolve, 400));
      await holder.query('COMMIT');
      results = await pending;
    } finally { holder.release(); }
    expect(results.map(r => r.status).sort()).toEqual([200, 422]);
    const loser = await expectProblem(results.find(r => r.status === 422)!, 422, 'UNPROCESSABLE');
    expect(['The task is cancelled.', 'A done task cannot be cancelled.']).toContain(loser.detail);
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM audit_log WHERE action IN ('TASK_CANCEL','TASK_COMPLETE') AND target_id='TASK-MTE-RACE'`);
    expect(n).toBe(1);
  });

  it('TC-FR-014-APP-44 a failure after the task update rolls back every row (500, task unchanged, no audit or replay fact); once the cause is gone the same key cancels', async () => {
    await q(`CREATE FUNCTION mte_fail_cancel() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.task_code='TASK-MTE-1-B' AND NEW.status='cancelled' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER mte_fail_cancel AFTER UPDATE ON upkeep_task FOR EACH ROW EXECUTE FUNCTION mte_fail_cancel();`);
    const key = randomUUID();
    const before = await footprint();
    try {
      await refused(await cancel(admin, 'TASK-MTE-1-B', { reason: 'Asset retired' }, key), 500, 'INTERNAL', before);
    } finally {
      await q(`DROP TRIGGER mte_fail_cancel ON upkeep_task; DROP FUNCTION mte_fail_cancel();`);
    }
    const res = await cancel(admin, 'TASK-MTE-1-B', { reason: 'Asset retired' }, key);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ resultId: 'TASK-MTE-1-B', resource: 'maintenance_task', code: 'UPDATED' });
  });
});

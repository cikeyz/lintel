// @vitest-environment jsdom
// Maintenance task corrections on /maintenance (FR-014, ADR0031 D15): a pending
// row carries Complete, Edit due date and Cancel task; a done or cancelled row
// carries Reopen. Each dialog sends its body with the CSRF token and one
// Idempotency-Key, states that the schedule does not move (D4, D6, D8), maps
// the 400, 404, 409 and 422 refusals to plain copy and reads the lists again
// after a write. The Cancelled view narrows the page's own list (D9: no status
// filter on the read).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiProblem, setCsrfToken } from '../src/api/client';
import type { MaintenanceSchedule, MaintenanceTask } from '../src/api/types';
import { cancelRefusal, completeRefusal, editRefusal, filterTasks, reasonError, reopenRefusal, taskStatusText } from '../src/lib/maintenance';
import { MaintenanceTasksPage, tasksSentence } from '../src/pages/Maintenance';
import { T, json, polyfillRadix, problem, renderRoute, signInAs, stubFetch, type Call } from './helpers-ui';

const page = (items: unknown[]) => ({ items, page: 1, limit: 100, total: items.length });
const task = (over: Partial<MaintenanceTask> = {}): MaintenanceTask => ({
  taskCode: 'TASK-EXTRA-01', scheduleCode: 'SCHED-EXTRA-01', assetCode: 'ASSET-U-2101-BR1-B1', dueDate: '2026-09-29', status: 'pending', completedAt: null, cancelledAt: null, cancelReason: null, overdue: true, createdAt: T, ...over,
});
const schedule = (over: Partial<MaintenanceSchedule> = {}): MaintenanceSchedule => ({
  scheduleCode: 'SCHED-EXTRA-01', assetCode: 'ASSET-U-2101-BR1-B1', intervalDays: 30, nextDueDate: '2026-09-29', isActive: true, createdAt: T, ...over,
});
const PROPS = page([{ propertyCode: 'PROP-001', propertyName: 'Synthetic Lintel Property', addressLine: 'a', city: 'c', createdAt: T }]);
const p = (status: number, code: string, detail: string) => new ApiProblem(status, code as never, detail);
const OK = { resultId: 'TASK-EXTRA-01', resource: 'maintenance_task', code: 'UPDATED' };
const CANCELLED = task({ taskCode: 'TASK-GONE', status: 'cancelled', overdue: false, cancelledAt: '2026-10-19T03:00:00Z', cancelReason: 'Aircon replaced' });
const DONE = task({ taskCode: 'TASK-DONE', status: 'done', overdue: false, completedAt: '2026-10-19T03:00:00Z' });

function stubTasks(tasks: MaintenanceTask[], schedules: MaintenanceSchedule[], write: (call: Call) => Response) {
  return stubFetch(call => {
    if (call.method !== 'GET') return write(call);
    if (call.url.startsWith('/v1/properties')) return json(200, PROPS);
    if (call.url.startsWith('/v1/maintenance-tasks')) return json(200, page(tasks));
    if (call.url.startsWith('/v1/maintenance-schedules')) return json(200, page(schedules));
    return json(404, {});
  });
}

beforeEach(() => {
  polyfillRadix();
  signInAs('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

describe('TC-FR-014-WEB-09 task correction refusals and wording', () => {
  it('maps the edit, cancel, reopen and complete refusals of ADR0031 to plain copy', () => {
    expect(editRefusal(p(400, 'INVALID_INPUT', 'The patch changes nothing.'))?.copy).toBe('That is already the due date.');
    expect(editRefusal(p(409, 'DUPLICATE_RESOURCE', 'The schedule already has a task due on this date.'))?.copy).toBe('Another task of this schedule is already due on that date.');
    expect(editRefusal(p(422, 'UNPROCESSABLE', 'Only a pending task can be edited.'))?.copy).toBe('Only a pending task can get a new due date.');
    expect(editRefusal(p(404, 'NOT_FOUND', 'Not found.'))?.copy).toBe('This task is not in your properties.');
    expect(cancelRefusal(p(422, 'UNPROCESSABLE', 'The task is already cancelled.'))?.copy).toBe('This task is already cancelled.');
    expect(cancelRefusal(p(422, 'UNPROCESSABLE', 'A done task cannot be cancelled.'))?.copy).toBe('A done task cannot be cancelled.');
    expect(cancelRefusal(p(404, 'NOT_FOUND', 'Not found.'))?.copy).toBe('This task is not in your properties.');
    expect(reopenRefusal(p(422, 'UNPROCESSABLE', 'The task is already pending.'))?.copy).toBe('This task is already pending.');
    expect(reopenRefusal(p(500, 'INTERNAL', 'boom'))).toBeUndefined();
    expect(completeRefusal(p(422, 'UNPROCESSABLE', 'The task is cancelled.'))?.copy).toBe('This task was cancelled, so it cannot be completed.');
    expect(reasonError('   ', 'cancel')).toMatch(/Say why the task is cancelled/);
    expect(reasonError('Replaced', 'reopen')).toBeUndefined();
  });
  it('words a cancelled task, filters the Cancelled view and counts cancelled tasks in the sentence', () => {
    expect(taskStatusText(CANCELLED, () => '19 Oct 2026')).toBe('Cancelled 19 Oct 2026');
    expect(filterTasks([task(), DONE, CANCELLED], 'cancelled').map(t => t.taskCode)).toEqual(['TASK-GONE']);
    expect(tasksSentence([DONE, CANCELLED], false)).toBe('No task is pending in your properties; 1 done and 1 cancelled.');
    expect(tasksSentence([CANCELLED], true)).toBe('No task is pending for these filters; 1 cancelled.');
  });
});

describe('TC-FR-014-WEB-10 row actions by status', () => {
  it('offers Complete, Edit due date and Cancel task on a pending row and only Reopen on done and cancelled rows', async () => {
    stubTasks([task(), DONE, CANCELLED], [schedule()], () => json(500, {}));
    renderRoute('/maintenance?show=all', '/maintenance', <MaintenanceTasksPage />);
    const table = await screen.findByRole('table', { name: 'Maintenance tasks' });
    const labels = within(table).getAllByRole('button').map(b => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Complete TASK-EXTRA-01', 'Edit due date of TASK-EXTRA-01', 'Cancel TASK-EXTRA-01', 'Reopen TASK-DONE', 'Reopen TASK-GONE']);
    expect(within(table).getByText('Reason: Aircon replaced')).toBeTruthy();
    // One filled button at most on the screen: every row action is outlined or quiet.
    expect(document.querySelectorAll('.bg-beam').length).toBe(0);
  });
  it('shows the Cancelled view with its own empty state', async () => {
    stubTasks([task()], [], () => json(500, {}));
    renderRoute('/maintenance?show=cancelled', '/maintenance', <MaintenanceTasksPage />);
    expect(await screen.findByText('No task is cancelled')).toBeTruthy();
  });
  it('shows a Done view with no done task its own empty state, not the first-schedule one', async () => {
    stubTasks([task(), CANCELLED], [], () => json(500, {}));
    renderRoute('/maintenance?show=done', '/maintenance', <MaintenanceTasksPage />);
    expect(await screen.findByText('A task is listed here once it is completed from the Pending list.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Go to schedules' })).toBeNull();
  });
  it('breaks a long task code only after its hyphens', async () => {
    stubTasks([task({ taskCode: 'TASK-SCHED-EXTRA-01-2026-10-29' })], [schedule()], () => json(500, {}));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    const code = await screen.findByText('TASK-SCHED-EXTRA-01-2026-10-29');
    expect(code.querySelectorAll('wbr').length).toBe(6);
    expect(code.className).not.toMatch(/break-all/);
  });
});

describe('TC-FR-014-WEB-11 edit due date', () => {
  it('keeps Save off until the date differs, patches dueDate with one key, says the schedule stays and lands a 409 on the field', async () => {
    const user = userEvent.setup();
    let n = 0;
    const calls = stubTasks([task()], [schedule()], () => (++n === 1 ? problem(409, 'DUPLICATE_RESOURCE', 'The schedule already has a task due on this date.') : json(200, OK)));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Edit due date of TASK-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    const save = within(dialog).getByRole('button', { name: 'Save due date' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(await within(dialog).findByText(/its next due date stays/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('New due date'), { target: { value: '2026-10-29' } });
    expect(save.disabled).toBe(false);
    await user.click(save);
    expect(await within(dialog).findByText('Another task of this schedule is already due on that date.')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('New due date'), { target: { value: '2026-10-30' } });
    await user.click(within(dialog).getByRole('button', { name: 'Save due date' }));
    expect((await screen.findAllByText('Due date changed')).length).toBeGreaterThan(0);
    const patches = calls.filter(c => c.method === 'PATCH');
    expect(patches.map(c => c.url)).toEqual(['/v1/maintenance-tasks/TASK-EXTRA-01', '/v1/maintenance-tasks/TASK-EXTRA-01']);
    expect(patches.map(c => c.body)).toEqual([{ dueDate: '2026-10-29' }, { dueDate: '2026-10-30' }]);
    expect(patches[0].headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(patches[0].headers['Idempotency-Key']).toBe(patches[1].headers['Idempotency-Key']);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('reads 422 not pending as final copy with Close only', async () => {
    const user = userEvent.setup();
    stubTasks([task()], [], () => problem(422, 'UNPROCESSABLE', 'Only a pending task can be edited.'));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Edit due date of TASK-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('New due date'), { target: { value: '2026-10-02' } });
    await user.click(within(dialog).getByRole('button', { name: 'Save due date' }));
    expect(await within(dialog).findByText('Only a pending task can get a new due date.')).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Save due date' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });
});

describe('TC-FR-014-WEB-12 cancel and reopen', () => {
  it('refuses a blank reason in the page, then cancels with the reason and one key; Keep task closes without writing', async () => {
    const user = userEvent.setup();
    const calls = stubTasks([task()], [schedule()], () => json(200, OK));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Cancel TASK-EXTRA-01' }));
    let dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Keep task' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Cancel TASK-EXTRA-01' }));
    dialog = screen.getByRole('dialog');
    // The task is on the schedule's next due date, so the dialog says generating that date stays blocked (ADR0031 D6).
    expect(await within(dialog).findByText(/no task can be generated for that date/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: '   ' } });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel task' }));
    expect(within(dialog).getByText(/Say why the task is cancelled/)).toBeTruthy();
    expect(calls.some(c => c.method === 'POST')).toBe(false);
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: 'Aircon replaced' } });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel task' }));
    expect((await screen.findAllByText('Task cancelled')).length).toBeGreaterThan(0);
    const post = calls.find(c => c.method === 'POST') as Call;
    expect(post.url).toBe('/v1/maintenance-tasks/TASK-EXTRA-01/cancel');
    expect(post.body).toEqual({ reason: 'Aircon replaced' });
    expect(post.headers['Idempotency-Key']).toBeTruthy();
    expect(post.headers['X-CSRF-Token']).toBe('csrf-test-token');
  });
  it('shows cancel 422 on a done task as final copy', async () => {
    const user = userEvent.setup();
    stubTasks([task()], [], () => problem(422, 'UNPROCESSABLE', 'A done task cannot be cancelled.'));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Cancel TASK-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: 'Visit called off' } });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel task' }));
    expect(await within(dialog).findByText('A done task cannot be cancelled.')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });
  it('reopens a done task with the reason, saying the completion clears and the advanced schedule stays', async () => {
    const user = userEvent.setup();
    const calls = stubTasks([DONE], [schedule({ nextDueDate: '2026-10-29' })], () => json(200, { ...OK, resultId: 'TASK-DONE' }));
    renderRoute('/maintenance?show=done', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Reopen TASK-DONE' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Its completion is cleared/)).toBeTruthy();
    expect(await within(dialog).findByText(/does not move it a second time/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: 'Marked done by mistake' } });
    await user.click(within(dialog).getByRole('button', { name: 'Reopen task' }));
    expect((await screen.findAllByText('Task reopened')).length).toBeGreaterThan(0);
    const post = calls.find(c => c.method === 'POST') as Call;
    expect(post.url).toBe('/v1/maintenance-tasks/TASK-DONE/reopen');
    expect(post.body).toEqual({ reason: 'Marked done by mistake' });
  });
  it('reads reopen 422 already pending as final copy on a cancelled task', async () => {
    const user = userEvent.setup();
    stubTasks([CANCELLED], [], () => problem(422, 'UNPROCESSABLE', 'The task is already pending.'));
    renderRoute('/maintenance?show=cancelled', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Reopen TASK-GONE' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Its cancellation and reason are cleared/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: 'Visit is back on' } });
    await user.click(within(dialog).getByRole('button', { name: 'Reopen task' }));
    expect(await within(dialog).findByText('This task is already pending.')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });
});

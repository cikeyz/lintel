// @vitest-environment jsdom
// Staff maintenance screens (FR-014, ADR0028): the task list with Complete,
// the schedule list with New schedule, Edit and Generate task. Every write
// sends the CSRF token and its dialog's Idempotency-Key; a 403 CSRF_TOKEN
// re-reads GET /v1/auth/me once and sends again with the same key; a success
// reads the tasks, the schedules and the dashboard again; the 404, 409 and 422
// refusals the routes give (app/README.md, ADR0028 D4..D8) read as plain copy.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiProblem, setCsrfToken } from '../src/api/client';
import { refreshMaintenance, useCompleteTask, withCsrfRetry } from '../src/api/maintenance';
import type { MaintenanceSchedule, MaintenanceTask } from '../src/api/types';
import { addDays, completeEffect, completeRefusal, generateRefusal, isCalendarDate, parseIntervalDays, scheduleChanged, schedulePatch, scheduleRefusal, taskOnNextDue, taskStatusText } from '../src/lib/maintenance';
import { MaintenanceSchedulesPage, MaintenanceTasksPage, schedulesSentence, tasksSentence } from '../src/pages/Maintenance';
import { useSession } from '../src/session/session';
import { T, json, polyfillRadix, problem, renderRoute, signInAs, stubFetch, type Call } from './helpers-ui';

const page = (items: unknown[]) => ({ items, page: 1, limit: 100, total: items.length });
const task = (over: Partial<MaintenanceTask> = {}): MaintenanceTask => ({
  taskCode: 'TASK-EXTRA-01', scheduleCode: 'SCHED-EXTRA-01', assetCode: 'ASSET-U-2101-BR1-B1', dueDate: '2026-09-29', status: 'pending', completedAt: null, cancelledAt: null, cancelReason: null, overdue: true, createdAt: T, ...over,
});
const schedule = (over: Partial<MaintenanceSchedule> = {}): MaintenanceSchedule => ({
  scheduleCode: 'SCHED-EXTRA-01', assetCode: 'ASSET-U-2101-BR1-B1', intervalDays: 30, nextDueDate: '2026-09-29', isActive: true, createdAt: T, ...over,
});
const PROPS = page([{ propertyCode: 'PROP-001', propertyName: 'Synthetic Lintel Property', addressLine: 'a', city: 'c', createdAt: T }]);
const ME = (csrfToken: string) => ({
  user: { id: '00000000-0000-4000-8000-000000000009', email: 'landlord@example.test', role: 'landlord', status: 'active', tenantCode: null, createdAt: T },
  propertyScope: { kind: 'properties', propertyCodes: ['PROP-001'] },
  csrfToken,
});
const p = (status: number, code: string, detail: string) => new ApiProblem(status, code as never, detail);

beforeEach(() => {
  polyfillRadix();
  signInAs('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

describe('TC-FR-014-WEB-01 maintenance refusals in plain copy', () => {
  it('maps the complete refusals: already done, advance past 9999-12-31, not in scope', () => {
    expect(completeRefusal(p(422, 'UNPROCESSABLE', 'The task is already done.'))?.copy).toBe('This task is already done.');
    expect(completeRefusal(p(422, 'UNPROCESSABLE', 'The next due date would be after 9999-12-31.'))?.copy).toBe("Completing this task would move its schedule's next due date past the year 9999.");
    expect(completeRefusal(p(404, 'NOT_FOUND', 'Not found.'))?.copy).toBe('This task is not in your properties.');
    expect(completeRefusal(p(500, 'INTERNAL', 'boom'))).toBeUndefined();
  });
  it('maps the generate refusals: a task for the date exists, the code is taken, inactive, not in scope', () => {
    expect(generateRefusal(p(409, 'DUPLICATE_RESOURCE', "A task for the schedule's next due date already exists."))?.copy).toBe('A task for this date already exists.');
    expect(generateRefusal(p(409, 'DUPLICATE_RESOURCE', 'The generated task code is already taken.'))?.copy).toBe('The task code for this date is already used by another task.');
    expect(generateRefusal(p(422, 'UNPROCESSABLE', 'The schedule is inactive.'))?.copy).toBe('This schedule is inactive, so no task can be generated from it.');
    expect(generateRefusal(p(404, 'NOT_FOUND', 'Not found.'))?.copy).toBe('This schedule is not in your properties.');
  });
  it('maps the schedule refusals: a taken code, not in scope, a patch that changes nothing', () => {
    expect(scheduleRefusal(p(409, 'DUPLICATE_RESOURCE', 'scheduleCode is taken'))?.copy).toBe('That schedule code is already used. Choose a different one.');
    expect(scheduleRefusal(p(404, 'NOT_FOUND', 'Not found.'))?.copy).toBe('That asset or schedule is not in your properties.');
    expect(scheduleRefusal(p(400, 'INVALID_INPUT', 'The patch changes nothing.'))?.copy).toBe('Nothing changed.');
    expect(scheduleRefusal(p(400, 'INVALID_INPUT', 'intervalDays: too small'))).toBeUndefined();
  });
});

describe('TC-FR-014-WEB-02 schedule patch and input checks', () => {
  const s = schedule();
  it('sends only the changed fields and nothing when nothing differs', () => {
    expect(schedulePatch(s, { intervalDays: '30', nextDueDate: '2026-09-29', isActive: true })).toBeNull();
    expect(scheduleChanged(s, { intervalDays: '30', nextDueDate: '2026-09-29', isActive: true })).toBe(false);
    expect(schedulePatch(s, { intervalDays: '45', nextDueDate: '2026-09-29', isActive: true })).toEqual({ intervalDays: 45 });
    expect(schedulePatch(s, { intervalDays: '30', nextDueDate: '2026-10-29', isActive: false })).toEqual({ nextDueDate: '2026-10-29', isActive: false });
    // "030" is a change of text but not of value: nothing to send.
    expect(schedulePatch(s, { intervalDays: '030', nextDueDate: '2026-09-29', isActive: true })).toBeNull();
    expect(schedulePatch(s, { intervalDays: '0', nextDueDate: '2026-09-29', isActive: true })).toBeNull();
  });
  it('checks interval bounds and calendar dates as the contract does', () => {
    expect(parseIntervalDays('90')).toBe(90);
    expect(parseIntervalDays('1,000')).toBe(1000);
    expect(parseIntervalDays('0')).toBeNull();
    expect(parseIntervalDays('2147483648')).toBeNull();
    expect(parseIntervalDays('1.5')).toBeNull();
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2026-02-29')).toBe(false);
    expect(isCalendarDate('29/09/2026')).toBe(false);
  });
  it('states what a completion does to the schedule as ADR0028 D8 does, and spots the task on the next due date', () => {
    expect(addDays('2026-09-29', 30)).toBe('2026-10-29');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('0050-01-01', 1)).toBe('0050-01-02');
    expect(addDays('9999-12-31', 1)).toBeNull();
    expect(completeEffect(task(), schedule())).toEqual({ kind: 'advance', from: '2026-09-29', to: '2026-10-29' });
    expect(completeEffect(task({ dueDate: '2026-08-30' }), schedule())).toEqual({ kind: 'stays', next: '2026-09-29' });
    expect(completeEffect(task({ dueDate: '9999-12-01' }), schedule({ nextDueDate: '9999-12-01', intervalDays: 31 }))).toEqual({ kind: 'too-far' });
    expect(completeEffect(task({ scheduleCode: null }), undefined)).toEqual({ kind: 'ad-hoc' });
    expect(completeEffect(task(), undefined)).toEqual({ kind: 'unknown' });
    expect(taskOnNextDue(schedule(), [task()])?.taskCode).toBe('TASK-EXTRA-01');
    expect(taskOnNextDue(schedule({ nextDueDate: '2026-10-29' }), [task()])).toBeUndefined();
  });
  it('words the status and the header sentences from the server fields', () => {
    expect(taskStatusText(task(), d => d)).toBe('Overdue');
    expect(taskStatusText(task({ overdue: false }), d => d)).toBe('Pending');
    expect(taskStatusText(task({ status: 'done', overdue: false, completedAt: T }), () => '19 Oct 2026')).toBe('Done 19 Oct 2026');
    expect(tasksSentence([task(), task({ taskCode: 'T2', overdue: false }), task({ taskCode: 'T3', status: 'done', overdue: false })], false)).toBe('2 tasks pending in your properties, 1 past the due date.');
    expect(tasksSentence([task({ status: 'done', overdue: false })], true)).toBe('No task is pending for these filters; 1 task is done.');
    expect(schedulesSentence([schedule(), schedule({ scheduleCode: 'S2', isActive: false })], false)).toBe('2 schedules in your properties, 1 active.');
  });
});

describe('TC-FR-014-WEB-03 complete hook', () => {
  function wrapper(client: QueryClient) {
    return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  it('posts complete with no body, the CSRF token and the key, then reads tasks, schedules and the dashboard again', async () => {
    const calls = stubFetch(() => json(200, { resultId: 'TASK-EXTRA-01', resource: 'maintenance_task', code: 'UPDATED' }));
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useCompleteTask('key-1'), { wrapper: wrapper(client) });
    await act(() => result.current.mutateAsync('TASK-EXTRA-01'));
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toBe('/v1/maintenance-tasks/TASK-EXTRA-01/complete');
    expect(calls[0].body).toBeNull();
    expect(calls[0].headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(calls[0].headers['Idempotency-Key']).toBe('key-1');
    const keys = spy.mock.calls.map(c => (c[0] as { queryKey: unknown[] }).queryKey[0]);
    expect(keys).toEqual(expect.arrayContaining(['maintenance-tasks', 'maintenance-schedules', 'dashboard']));
  });

  it('re-reads the CSRF token once after 403 CSRF_TOKEN and sends again with the same key', async () => {
    let n = 0;
    const calls = stubFetch(call => {
      if (call.url === '/v1/auth/me') return json(200, ME('csrf-rotated'));
      n += 1;
      return n === 1 ? problem(403, 'CSRF_TOKEN', 'The CSRF token does not match the session.') : json(200, { resultId: 'TASK-EXTRA-01', resource: 'maintenance_task', code: 'UPDATED' });
    });
    const client = new QueryClient();
    const { result } = renderHook(() => useCompleteTask('key-2'), { wrapper: wrapper(client) });
    await act(() => result.current.mutateAsync('TASK-EXTRA-01'));
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts).toHaveLength(2);
    expect(posts[0].headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(posts[1].headers['X-CSRF-Token']).toBe('csrf-rotated');
    expect(posts.map(c => c.headers['Idempotency-Key'])).toEqual(['key-2', 'key-2']);
    expect(useSession.getState().me?.csrfToken).toBe('csrf-rotated');
  });

  it('does not retry any other refusal', async () => {
    const calls = stubFetch(() => problem(403, 'FORBIDDEN_ROLE', 'Staff only.'));
    await expect(withCsrfRetry(() => fetch('/v1/x').then(async r => { if (!r.ok) throw p(r.status, (await r.json()).code, 'x'); return r; }))).rejects.toBeInstanceOf(ApiProblem);
    expect(calls).toHaveLength(1);
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    await refreshMaintenance(client);
    expect(spy).toHaveBeenCalledTimes(3);
  });
});

function stubMaintenance(tasks: MaintenanceTask[], schedules: MaintenanceSchedule[], write: (call: Call) => Response) {
  return stubFetch(call => {
    if (call.method !== 'GET') return write(call);
    if (call.url.startsWith('/v1/properties/PROP-001/units')) return json(200, page([{ unitCode: 'U-2101', propertyCode: 'PROP-001', capacity: 6, occupants: 6, availability: 'occupied', createdAt: T }]));
    if (call.url.startsWith('/v1/properties')) return json(200, PROPS);
    if (call.url.startsWith('/v1/assets'))
      return json(200, page([{ assetCode: 'ASSET-U-2101-BR1-B1', unitCode: 'U-2101', roomCode: 'U-2101-BR1', spaceCode: 'U-2101-BR1-B1', assetType: 'bed', description: 'Synthetic extra bed', installedAt: null, retiredAt: null, createdAt: T }]));
    if (call.url.startsWith('/v1/maintenance-tasks')) return json(200, page(tasks));
    if (call.url.startsWith('/v1/maintenance-schedules')) return json(200, page(schedules));
    return json(404, {});
  });
}

describe('TC-FR-014-WEB-04 task list and Complete', () => {
  it('lists pending tasks by default with the overdue word, completes one and confirms it', async () => {
    const user = userEvent.setup();
    const calls = stubMaintenance([task(), task({ taskCode: 'TASK-DONE', status: 'done', overdue: false, completedAt: T })], [schedule()], () => json(200, { resultId: 'TASK-EXTRA-01', resource: 'maintenance_task', code: 'UPDATED' }));
    renderRoute('/maintenance?propertyCode=PROP-001', '/maintenance', <MaintenanceTasksPage />);
    const table = await screen.findByRole('table', { name: 'Maintenance tasks' });
    expect(within(table).getByText(/^Overdue/)).toBeTruthy();
    expect(within(table).queryByText('TASK-DONE')).toBeNull();
    expect(calls.some(c => c.url.startsWith('/v1/maintenance-tasks?propertyCode=PROP-001'))).toBe(true);
    await user.click(within(table).getByRole('button', { name: 'Complete TASK-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/reopen it from the task list/)).toBeTruthy();
    // The schedules read gives the exact move: 29 Sept 2026 to 29 Oct 2026 (ADR0028 D8).
    expect(await within(dialog).findByText('29 Oct 2026')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Complete task' }));
    expect((await screen.findAllByText('Task completed')).length).toBeGreaterThan(0);
    const post = calls.find(c => c.method === 'POST') as Call;
    expect(post.url).toBe('/v1/maintenance-tasks/TASK-EXTRA-01/complete');
    expect(post.headers['Idempotency-Key']).toBeTruthy();
  });

  it('shows 422 already done and 404 as plain copy and offers Close only', async () => {
    const user = userEvent.setup();
    stubMaintenance([task()], [], () => problem(422, 'UNPROCESSABLE', 'The task is already done.'));
    renderRoute('/maintenance', '/maintenance', <MaintenanceTasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Complete TASK-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Complete task' }));
    expect(await within(dialog).findByText('This task is already done.')).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Complete task' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('shows the done view with Reopen and no Complete control on a done task (ADR0031 D15)', async () => {
    stubMaintenance([task({ status: 'done', overdue: false, completedAt: '2026-10-19T03:00:00Z' })], [], () => json(500, {}));
    renderRoute('/maintenance?show=done', '/maintenance', <MaintenanceTasksPage />);
    const table = await screen.findByRole('table', { name: 'Maintenance tasks' });
    expect(within(table).getByText('Done 19 Oct 2026')).toBeTruthy();
    expect(within(table).getAllByRole('button').map(b => b.getAttribute('aria-label'))).toEqual(['Reopen TASK-EXTRA-01']);
  });
});

describe('TC-FR-014-WEB-05 schedules: edit, generate and create', () => {
  it('keeps Save changes off until a field changes, then patches only that field with a key', async () => {
    const user = userEvent.setup();
    const calls = stubMaintenance([], [schedule()], () => json(200, { resultId: 'SCHED-EXTRA-01', resource: 'maintenance_schedule', code: 'UPDATED' }));
    renderRoute('/maintenance/schedules', '/maintenance/schedules', <MaintenanceSchedulesPage />);
    await user.click(await screen.findByRole('button', { name: 'Edit SCHED-EXTRA-01' }));
    const dialog = screen.getByRole('dialog');
    const save = within(dialog).getByRole('button', { name: 'Save changes' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText('Interval in days'), { target: { value: '45' } });
    expect(save.disabled).toBe(false);
    fireEvent.change(within(dialog).getByLabelText('Interval in days'), { target: { value: '30' } });
    expect(save.disabled).toBe(true);
    await user.click(within(dialog).getByRole('checkbox', { name: 'Active' }));
    await user.click(save);
    expect((await screen.findAllByText('Schedule saved')).length).toBeGreaterThan(0);
    const patch = calls.find(c => c.method === 'PATCH') as Call;
    expect(patch.url).toBe('/v1/maintenance-schedules/SCHED-EXTRA-01');
    expect(patch.body).toEqual({ isActive: false });
    expect(patch.headers['Idempotency-Key']).toBeTruthy();
    expect(patch.headers['X-CSRF-Token']).toBe('csrf-test-token');
  });

  it('shows generate 409 and 422 inactive as plain copy', async () => {
    const user = userEvent.setup();
    let answer = problem(409, 'DUPLICATE_RESOURCE', "A task for the schedule's next due date already exists.");
    stubMaintenance([], [schedule()], () => answer);
    renderRoute('/maintenance/schedules', '/maintenance/schedules', <MaintenanceSchedulesPage />);
    await user.click(await screen.findByRole('button', { name: 'Generate task from SCHED-EXTRA-01' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('29 Sept 2026', { exact: false })).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Generate task' }));
    expect(await within(dialog).findByText('A task for this date already exists.')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    answer = problem(422, 'UNPROCESSABLE', 'The schedule is inactive.');
    await user.click(screen.getByRole('button', { name: 'Generate task from SCHED-EXTRA-01' }));
    dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Generate task' }));
    expect(await within(dialog).findByText('This schedule is inactive, so no task can be generated from it.')).toBeTruthy();
  });

  it('links to the task already on the next due date instead of offering Generate task', async () => {
    stubMaintenance([task()], [schedule()], () => json(500, {}));
    renderRoute('/maintenance/schedules', '/maintenance/schedules', <MaintenanceSchedulesPage />);
    const link = await screen.findByRole('link', { name: 'Task made for this date' });
    expect(link.getAttribute('href')).toBe('/maintenance?assetCode=ASSET-U-2101-BR1-B1&show=all');
    expect(screen.queryByRole('button', { name: /Generate task/ })).toBeNull();
  });

  it('hides Generate task on an inactive schedule', async () => {
    stubMaintenance([], [schedule({ isActive: false })], () => json(500, {}));
    renderRoute('/maintenance/schedules', '/maintenance/schedules', <MaintenanceSchedulesPage />);
    expect(await screen.findByText('Inactive')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Generate task/ })).toBeNull();
  });

  it('creates a schedule with the contract body and lands a taken code on the code field', async () => {
    const user = userEvent.setup();
    let n = 0;
    const calls = stubMaintenance([], [], () => (++n === 1 ? problem(409, 'DUPLICATE_RESOURCE', 'scheduleCode is already taken.', [{ path: 'scheduleCode', message: 'taken' }]) : json(201, { resultId: 'SCHED-UI-02', resource: 'maintenance_schedule', code: 'CREATED' })));
    renderRoute('/maintenance/schedules', '/maintenance/schedules', <MaintenanceSchedulesPage />);
    await user.click(await screen.findByRole('button', { name: 'New schedule' }));
    const dialog = screen.getByRole('dialog');
    await user.click(await within(dialog).findByRole('combobox', { name: 'Asset' }));
    await user.click(await screen.findByRole('option', { name: /ASSET-U-2101-BR1-B1/ }));
    fireEvent.change(within(dialog).getByLabelText('Schedule code'), { target: { value: 'sched-extra-01' } });
    fireEvent.change(within(dialog).getByLabelText('Interval in days'), { target: { value: '90' } });
    fireEvent.change(within(dialog).getByLabelText('First due date'), { target: { value: '2026-11-05' } });
    await user.click(within(dialog).getByRole('button', { name: 'Create schedule' }));
    expect(await within(dialog).findByText('That schedule code is already used. Choose a different one.')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Schedule code'), { target: { value: 'SCHED-UI-02' } });
    await user.click(within(dialog).getByRole('button', { name: 'Create schedule' }));
    expect((await screen.findAllByText('Schedule created')).length).toBeGreaterThan(0);
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts[0].body).toEqual({ scheduleCode: 'SCHED-EXTRA-01', assetCode: 'ASSET-U-2101-BR1-B1', intervalDays: 90, nextDueDate: '2026-11-05' });
    expect(posts[1].body).toEqual({ scheduleCode: 'SCHED-UI-02', assetCode: 'ASSET-U-2101-BR1-B1', intervalDays: 90, nextDueDate: '2026-11-05' });
    // One key for the dialog: the refused first attempt wrote nothing, so the corrected one reuses it.
    expect(posts[0].headers['Idempotency-Key']).toBe(posts[1].headers['Idempotency-Key']);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('TC-FR-014-WEB-08 dashboard leads to the task list', () => {
  it('links each pending task to the task list for its asset and keeps one filled action', async () => {
    const { DashboardPage } = await import('../src/pages/Dashboard');
    stubFetch(({ url }) => {
      if (url.startsWith('/v1/properties')) return json(200, PROPS);
      if (url.startsWith('/v1/dashboard/summary')) return json(200, { propertyCode: 'PROP-001', occupancy: [], pendingInspections: 0, pendingMaintenanceTasks: 1, restrictedSpaces: 0,
        billing: { currency: 'PHP', outstandingBills: 0, outstandingCentavos: 0, overdueBills: 0, overdueCentavos: 0, latestCycle: null } });
      if (url.startsWith('/v1/inspections')) return json(200, page([]));
      if (url.startsWith('/v1/maintenance-tasks')) return json(200, page([task()]));
      return json(404, {});
    });
    renderRoute('/dashboard', '/dashboard', <DashboardPage />);
    const table = await screen.findByRole('table', { name: 'Pending maintenance tasks' });
    expect(within(table).getByRole('link', { name: /TASK-EXTRA-01$/ }).getAttribute('href')).toBe('/maintenance?propertyCode=PROP-001&assetCode=ASSET-U-2101-BR1-B1');
    expect(screen.getByRole('link', { name: 'Go to maintenance tasks' }).getAttribute('href')).toBe('/maintenance?propertyCode=PROP-001');
    // No Complete control on the dashboard: the write lives on the task list.
    expect(screen.queryByRole('button', { name: /Complete/ })).toBeNull();
    expect(document.querySelectorAll('.bg-beam').length).toBeLessThanOrEqual(1);
  });
});

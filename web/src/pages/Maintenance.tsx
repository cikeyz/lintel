import { QueryState } from '../components/ui/Notice';
import { Form } from '../components/ui/Form';
// Staff maintenance screens (FR-014, ADR0028; page-map.md "Restrictions /
// maintenance"). Tasks: GET /v1/maintenance-tasks with the MaintenanceQuery
// filters in the address, pending first by default (MaintenanceQuery has no
// status filter, so the status choice narrows the page's own list), and
// Complete, Edit due date and Cancel task on each pending task and Reopen on a
// done or cancelled one (ADR0031 D15). Schedules: GET /v1/maintenance-schedules,
// New schedule, Edit (interval, next due date, active) and Generate task.
// Admin and landlord only (the route guard in App.tsx); a tenant gets no link,
// no route and no control (role-visibility.md). The server scopes every read
// and write; its answer wins.
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAssetNames } from '../api/asset-names';

import { useMaintenanceSchedules, useMaintenanceTaskList, type MaintenanceFilters } from '../api/maintenance';
import { useProperties } from '../api/queries';
import type { MaintenanceSchedule, MaintenanceTask } from '../api/types';
import { CodeText } from '../components/CodeText';
import { CancelTaskDialog, CompleteTaskDialog, EditScheduleDialog, EditTaskDueDialog, GenerateTaskDialog, NewScheduleDialog, ReopenTaskDialog } from '../components/MaintenanceDialogs';
import { Button, DateText, Dialog, EmptyState, Menu, MenuContent, MenuItem, MenuTrigger, Panel, RowList, Select, Table, Td, TextField, Th, Tr, buttonClass, cx } from '../components/ui';
import { PUBLIC_CODE } from '../lib/care';
import { formatDayOf, plural } from '../lib/format';
import { filterTasks, intervalText, taskOnNextDue, taskStatusText, type TaskView } from '../lib/maintenance';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';

const ALL = 'all';
const VIEWS: { value: TaskView; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'done', label: 'Done' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All tasks' },
];

function filtersFrom(params: URLSearchParams): MaintenanceFilters {
  const pick = (name: string) => {
    const v = params.get(name)?.trim().toUpperCase();
    return v && PUBLIC_CODE.test(v) ? v : undefined;
  };
  return { propertyCode: pick('propertyCode'), assetCode: pick('assetCode') };
}

function query(filters: MaintenanceFilters, extra: Record<string, string> = {}): string {
  const out = new URLSearchParams();
  if (filters.propertyCode) out.set('propertyCode', filters.propertyCode);
  if (filters.assetCode) out.set('assetCode', filters.assetCode);
  for (const [k, v] of Object.entries(extra)) out.set(k, v);
  const text = out.toString();
  return text ? `?${text}` : '';
}

/** Tasks and Schedules: two views of one section, each a real page with its own address. */
function MaintenanceViews({ current, filters }: { current: 'tasks' | 'schedules'; filters: MaintenanceFilters }) {
  const link = (to: string, label: string, here: boolean) => (
    <Link
      to={to}
      aria-current={here ? 'page' : undefined}
      className={cx(
        '-mb-px inline-flex h-36 items-center border-b-2 text-md font-label no-underline',
        here ? 'border-beam text-ink' : 'border-transparent text-ink-2 hover:text-ink',
      )}
    >
      {label}
    </Link>
  );
  const keep = { propertyCode: filters.propertyCode };
  return (
    <nav aria-label="Maintenance views" className="mb-16 flex gap-24 border-b border-concrete">
      {link(`/maintenance${query(keep)}`, 'Tasks', current === 'tasks')}
      {link(`/maintenance/schedules${query(keep)}`, 'Schedules', current === 'schedules')}
    </nav>
  );
}

/** Property (applied at once) and asset code (applied with the button), kept in the address. */
function Filters({ filters, label, onApply, onClear, children }: { filters: MaintenanceFilters; label: string; onApply(next: MaintenanceFilters): void; onClear?(): void; children?: ReactNode }) {
  const properties = useProperties();
  const [asset, setAsset] = useState(filters.assetCode ?? '');
  const [error, setError] = useState<string>();
  useEffect(() => { setAsset(filters.assetCode ?? ''); setError(undefined); }, [filters.assetCode]);
  const options = [{ value: ALL, label: 'All properties' }, ...(properties.data ?? []).map(p => ({ value: p.propertyCode, label: p.propertyName }))];

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const a = asset.trim().toUpperCase();
    const bad = a && !PUBLIC_CODE.test(a);
    setError(bad ? 'Enter the code as it is printed, for example ASSET-U-2101-BR1-B1.' : undefined);
    if (bad) return;
    setAsset(a);
    onApply({ ...filters, assetCode: a || undefined });
  }

  return (
    <Form onSubmit={submit} noValidate aria-label={label} className="mb-16 flex flex-wrap items-start gap-12">
      <Select
        label="Property"
        value={filters.propertyCode ?? ALL}
        options={options}
        onChange={v => onApply({ ...filters, propertyCode: v === ALL ? undefined : v })}
        disabled={!properties.data}
      />
      {children}
      <div className="w-full md:w-[240px]">
        <TextField label="Asset code" value={asset} error={error} autoComplete="off" spellCheck={false} onChange={e => setAsset(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} onBlur={e => { if (e.relatedTarget?.textContent !== 'Clear filters') submit(); }} />
      </div>
      <div className="flex items-center gap-8 md:pt-24">
        <span className="text-sm text-ink-2">Choices apply immediately. Press Enter or leave the code field to apply it.</span>
        {filters.assetCode || filters.propertyCode || onClear ? (
          <Button
            variant="quiet"
            onClick={() => {
              setAsset('');
              setError(undefined);
              if (onClear) onClear(); else onApply({});
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </Form>
  );
}

function statusCell(t: MaintenanceTask): ReactNode {
  const text = taskStatusText(t, formatDayOf);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const days = Math.floor((Date.parse(today) - Date.parse(t.dueDate)) / 86400000);
  return t.status === 'pending' && t.overdue ? <span className="font-label text-amber-ink">{text}{days > 0 ? `, ${days} ${days === 1 ? 'day' : 'days'} late` : ''}</span> : <span className="whitespace-nowrap tabular-nums">{text}</span>;
}

/** The recorded reason under a cancelled task's code (ADR0031 D5, D9). */
function cancelNote(t: MaintenanceTask): ReactNode {
  return t.status === 'cancelled' && t.cancelReason ? <span className="mt-4 block max-w-[240px] break-words text-sm text-ink-2">Reason: {t.cancelReason}</span> : null;
}

type TaskDialog = { kind: 'complete' | 'edit' | 'cancel' | 'reopen'; task: MaintenanceTask };

const adHoc = <span className="text-ink-2">Ad hoc</span>;

/** Summary sentence from the whole list the filters return (every status). */
export function tasksSentence(tasks: MaintenanceTask[], filtered: boolean): string {
  const pending = tasks.filter(t => t.status === 'pending');
  const overdue = pending.filter(t => t.overdue).length;
  const where = filtered ? 'for these filters' : 'in your properties';
  if (tasks.length === 0) return filtered ? 'No maintenance task matches these filters.' : 'No maintenance task yet in your properties.';
  const cancelled = tasks.filter(t => t.status === 'cancelled').length;
  if (pending.length === 0) {
    if (cancelled === 0) return `No task is pending ${where}; ${plural(tasks.length, 'task is', 'tasks are')} done.`;
    const done = tasks.length - cancelled;
    return `No task is pending ${where}; ${done ? `${done} done and ` : ''}${cancelled} cancelled.`;
  }
  return `${plural(pending.length, 'task')} pending ${where}${overdue ? `, ${overdue} past the due date` : ''}.`;
}

export function MaintenanceTasksPage() {
  const [params, setParams] = useSearchParams();
  const narrow = useNarrow();
  const filters = filtersFrom(params);
  const view = (VIEWS.find(v => v.value === params.get('show'))?.value ?? 'pending') as TaskView;
  const filtered = !!(filters.propertyCode || filters.assetCode);
  const q = useMaintenanceTaskList(filters);
  // The schedules give the dialog the exact date a completion moves to (ADR0028 D8).
  const schedules = useMaintenanceSchedules(filters);
  const [open, setOpen] = useState<TaskDialog | null>(null);
  const names = useAssetNames();
  const assetName = (code: string) => names.data?.get(code) ?? code;
  const rows = [...filterTasks(q.data ?? [], view)].sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueDate.localeCompare(b.dueDate) || a.taskCode.localeCompare(b.taskCode));
  const scheduleOf = (t: MaintenanceTask) => schedules.data?.find(s => s.scheduleCode === t.scheduleCode);

  const apply = (next: MaintenanceFilters, show: TaskView = view) => {
    if (next.propertyCode === filters.propertyCode && next.assetCode === filters.assetCode && show === view) return;
    setParams(new URLSearchParams(query(next, show === 'pending' ? {} : { show }).slice(1)));
  };
  // ADR0031 D15: Complete stays the row's one outlined action; the corrections are quiet text buttons.
  const actions = (t: MaintenanceTask) =>
    t.status === 'pending' ? (
      <div className={cx('flex items-center gap-4', narrow ? 'flex-wrap justify-start w-full' : 'justify-end whitespace-nowrap')}>
        <Button size="sm" className={narrow ? 'w-full' : undefined} onClick={() => setOpen({ kind: 'complete', task: t })} aria-label={`Complete ${t.taskCode}`}>
          Complete
        </Button>
        {narrow ? <Menu><MenuTrigger className={buttonClass('secondary', 'sm')} aria-label={`More actions for ${t.taskCode}`}>More</MenuTrigger><MenuContent label={`Actions for ${t.taskCode}`}><MenuItem onSelect={() => setOpen({ kind: 'edit', task: t })}>Edit due date</MenuItem><MenuItem onSelect={() => setOpen({ kind: 'cancel', task: t })}>Cancel task</MenuItem></MenuContent></Menu> : <>        <Button size="sm" variant="quiet" onClick={() => setOpen({ kind: 'edit', task: t })} aria-label={`Edit due date of ${t.taskCode}`}>
          Edit due date
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setOpen({ kind: 'cancel', task: t })} aria-label={`Cancel ${t.taskCode}`}>
          Cancel task
        </Button></>}
      </div>
    ) : (
      <div className={cx('flex items-center', narrow ? 'justify-start' : 'justify-end')}>
        <Button size="sm" variant="quiet" onClick={() => setOpen({ kind: 'reopen', task: t })} aria-label={`Reopen ${t.taskCode}`}>
          Reopen
        </Button>
      </div>
    );

  return (
    <>
      <PageHeader title="Maintenance" summary={q.data ? tasksSentence(q.data, filtered) : undefined} />
      <MaintenanceViews current="tasks" filters={filters} />
      <Filters filters={filters} label="Filter maintenance tasks" onApply={next => apply(next)} onClear={view !== 'pending' ? () => apply({}, 'pending') : undefined}>
        <Select label="Show" value={view} options={VIEWS} onChange={v => apply(filters, v as TaskView)} />
      </Filters>
      <QueryState query={q} label="Loading maintenance tasks" />
      {q.data ? (
        <Panel flush>
          {rows.length === 0 ? (
            view === 'cancelled' && q.data.length > 0 ? (
              <EmptyState title="No task is cancelled" body="A pending task that will not be done can be cancelled with a reason from the Pending list." />
            ) : view === 'done' && q.data.length > 0 ? (
              <EmptyState title="No task is done yet" body="A task is listed here once it is completed from the Pending list." />
            ) : view === 'pending' && q.data.length > 0 ? (
              <EmptyState
                title="No task is pending"
                body="Every task here is done or cancelled. Generate the next task from its schedule when it comes due."
                action={
                  <Link to={`/maintenance/schedules${query({ propertyCode: filters.propertyCode })}`} className={buttonClass('secondary')}>
                    Go to schedules
                  </Link>
                }
              />
            ) : filtered ? (
              <EmptyState title="No tasks match these filters" body="Check the asset code, or clear the filters to see every task in your properties." />
            ) : (
              <EmptyState
                title={view === 'done' ? 'No task is done yet' : view === 'cancelled' ? 'No task is cancelled' : 'No maintenance tasks yet'}
                body="Tasks are generated from a maintenance schedule. Create a schedule for an asset, then generate its first task."
                action={
                  <Link to="/maintenance/schedules" className={buttonClass('secondary')}>
                    Go to schedules
                  </Link>
                }
              />
            )
          ) : narrow ? (
            <RowList
              label="Maintenance tasks"
              items={rows.map(t => ({
                key: t.taskCode,
                title: <><span>{assetName(t.assetCode)}</span><span className="mt-2 block text-xs font-regular text-ink-2"><CodeText code={t.taskCode} /></span></>,
                facts: [
                  ['Asset', <span className="break-all">{t.assetCode}</span>],
                  ['Schedule', t.scheduleCode ? <span className="break-all">{t.scheduleCode}</span> : adHoc],
                  ['Due', <DateText date={t.dueDate} />],
                  ['Status', statusCell(t)],
                  ...(t.status === 'cancelled' && t.cancelReason ? ([['Reason', <span className="break-words">{t.cancelReason}</span>]] as [string, ReactNode][]) : []),
                  ['', <div className="pt-4">{actions(t)}</div>],
                ],
              }))}
            />
          ) : (
            <Table caption="Maintenance tasks">
              <thead>
                <tr>
                  <Th>Task</Th>
                  <Th>Asset</Th>
                  <Th className="hidden xl:table-cell">Schedule</Th>
                  <Th className="w-[120px]">Due</Th>
                  <Th className="w-[136px]">Status</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {rows.map(t => (
                  <Tr key={t.taskCode} interactive>
                    <Td>
                      <span className="block font-label">{assetName(t.assetCode)}</span><span className="block text-xs text-ink-2"><CodeText code={t.taskCode} /></span>
                      {/* Below 1280 the schedule rides under the task code, on one line, so the row keeps its three actions on one line. */}
                      <span className="block whitespace-nowrap text-sm text-ink-2 xl:hidden">{t.scheduleCode ? `Schedule ${t.scheduleCode}` : 'Ad hoc'}</span>
                      {cancelNote(t)}
                    </Td>
                    <Td className="whitespace-nowrap">{t.assetCode}</Td>
                    <Td className="hidden whitespace-nowrap xl:table-cell">{t.scheduleCode ?? adHoc}</Td>
                    <Td>
                      <DateText date={t.dueDate} />
                    </Td>
                    <Td>{statusCell(t)}</Td>
                    <Td>{actions(t)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      ) : null}
      <Dialog open={open !== null} onOpenChange={next => (next ? null : setOpen(null))}>
        {open?.kind === 'complete' ? <CompleteTaskDialog task={open.task} schedule={scheduleOf(open.task)} onDone={() => setOpen(null)} /> : null}
        {open?.kind === 'edit' ? <EditTaskDueDialog task={open.task} schedule={scheduleOf(open.task)} onDone={() => setOpen(null)} /> : null}
        {open?.kind === 'cancel' ? <CancelTaskDialog task={open.task} schedule={scheduleOf(open.task)} onDone={() => setOpen(null)} /> : null}
        {open?.kind === 'reopen' ? <ReopenTaskDialog task={open.task} schedule={scheduleOf(open.task)} onDone={() => setOpen(null)} /> : null}
      </Dialog>
    </>
  );
}

export function schedulesSentence(schedules: MaintenanceSchedule[], filtered: boolean): string {
  const active = schedules.filter(s => s.isActive).length;
  const where = filtered ? 'for these filters' : 'in your properties';
  if (schedules.length === 0) return filtered ? 'No schedule matches these filters.' : 'No maintenance schedule yet in your properties.';
  return `${plural(schedules.length, 'schedule')} ${where}, ${active === schedules.length ? 'all active' : `${active} active`}.`;
}

export function MaintenanceSchedulesPage() {
  const [params, setParams] = useSearchParams();
  const narrow = useNarrow();
  const names = useAssetNames();
  const assetName = (code: string) => names.data?.get(code) ?? code;
  const filters = filtersFrom(params);
  const filtered = !!(filters.propertyCode || filters.assetCode);
  const q = useMaintenanceSchedules(filters);
  // A task already on a schedule's next due date makes Generate a certain 409 (ADR0028 D6): link to it instead.
  const tasks = useMaintenanceTaskList(filters);
  const properties = useProperties();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MaintenanceSchedule | null>(null);
  const [generating, setGenerating] = useState<MaintenanceSchedule | null>(null);
  const list = q.data ?? [];
  const apply = (next: MaintenanceFilters) => {
    if (next.propertyCode === filters.propertyCode && next.assetCode === filters.assetCode) return;
    setParams(new URLSearchParams(query(next).slice(1)));
  };

  const actions = (s: MaintenanceSchedule) => {
    const made = tasks.data ? taskOnNextDue(s, tasks.data) : undefined;
    return (
      <div className={cx('flex items-center gap-8', narrow ? 'justify-start' : 'justify-end')}>
        {made ? (
          <Link to={`/maintenance${query({ assetCode: s.assetCode }, { show: 'all' })}`} className="lt-link whitespace-nowrap text-sm">
            Task made for this date
          </Link>
        ) : s.isActive ? (
          <Button size="sm" onClick={() => setGenerating(s)} aria-label={`Generate task from ${s.scheduleCode}`}>
            Generate task
          </Button>
        ) : null}
        {/* Edit last, so it keeps one place whatever the row's other action is. */}
        <Button size="sm" variant="quiet" onClick={() => setEditing(s)} aria-label={`Edit ${s.scheduleCode}`}>
          Edit
        </Button>
      </div>
    );
  };
  const state = (s: MaintenanceSchedule) => (s.isActive ? 'Active' : <span className="text-ink-2">Inactive</span>);

  return (
    <>
      <PageHeader
        title="Maintenance"
        summary={q.data ? schedulesSentence(list, filtered) : undefined}
        actions={
          <Dialog open={creating} onOpenChange={setCreating}>
            <Button variant="primary" onClick={() => setCreating(true)} disabled={!properties.data || properties.data.length === 0}>
              New schedule
            </Button>
            {creating && properties.data ? <NewScheduleDialog properties={properties.data} propertyCode={filters.propertyCode} onDone={() => setCreating(false)} /> : null}
          </Dialog>
        }
      />
      <MaintenanceViews current="schedules" filters={filters} />
      <Filters filters={filters} label="Filter maintenance schedules" onApply={apply} />
      <QueryState query={q} label="Loading maintenance schedules" />
      {q.data ? (
        <Panel flush>
          {list.length === 0 ? (
            filtered ? (
              <EmptyState title="No schedules match these filters" body="Check the asset code, or clear the filters to see every schedule in your properties." />
            ) : (
              <EmptyState title="No maintenance schedules yet" body="A schedule repeats upkeep on one asset, such as an aircon cleaning every 90 days. Choose New schedule to add the first one." />
            )
          ) : narrow ? (
            <RowList
              label="Maintenance schedules"
              items={list.map(s => ({
                key: s.scheduleCode,
                title: <>{assetName(s.assetCode)}<span className="block text-xs font-regular text-ink-2"><CodeText code={s.scheduleCode} /></span></>,
                facts: [
                  ['Asset', <span className="break-all">{s.assetCode}</span>],
                  ['Repeats', intervalText(s.intervalDays)],
                  ['Next due', <DateText date={s.nextDueDate} />],
                  ['State', state(s)],
                  ['', <div className="pt-4">{actions(s)}</div>],
                ],
              }))}
            />
          ) : (
            <Table caption="Maintenance schedules">
              <thead>
                <tr>
                  <Th>Schedule</Th>
                  <Th>Asset</Th>
                  <Th className="w-[136px]">Repeats</Th>
                  <Th className="w-[120px]">Next due</Th>
                  <Th className="w-[96px]">State</Th>
                  <Th className="w-[200px]">
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {list.map(s => (
                  <Tr key={s.scheduleCode} interactive>
                    <Td className="break-all">{s.scheduleCode}</Td>
                    <Td>{assetName(s.assetCode)}<span className="block text-xs text-ink-2"><CodeText code={s.assetCode} /></span></Td>
                    <Td className="whitespace-nowrap tabular-nums">{intervalText(s.intervalDays)}</Td>
                    <Td>
                      <DateText date={s.nextDueDate} />
                    </Td>
                    <Td>{state(s)}</Td>
                    <Td>{actions(s)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      ) : null}
      <Dialog open={editing !== null} onOpenChange={open => (open ? null : setEditing(null))}>
        {editing ? <EditScheduleDialog schedule={editing} onDone={() => setEditing(null)} /> : null}
      </Dialog>
      <Dialog open={generating !== null} onOpenChange={open => (open ? null : setGenerating(null))}>
        {generating ? <GenerateTaskDialog schedule={generating} onDone={() => setGenerating(null)} /> : null}
      </Dialog>
    </>
  );
}

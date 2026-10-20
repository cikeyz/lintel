// The maintenance write dialogs (FR-014, ADR0028, ADR0031): complete a task,
// edit its due date, cancel it, reopen it, generate a schedule's next task,
// create a schedule and edit one. Each holds
// one Idempotency-Key for as long as it is open; a refusal writes nothing on
// the server, so a corrected retry in the same dialog reuses it. A refusal
// about the task or schedule itself (422, 409 on generate, 404) is final for
// the dialog: the lists are read again and the dialog offers Close.
import { useState, type FormEvent } from 'react';
import { newIdempotencyKey, type ApiProblem } from '../api/client';
import { fieldErrors } from '../api/problems';
import { useCancelTask, useCompleteTask, useCreateSchedule, useEditTask, useGenerateTask, usePatchSchedule, usePropertyAssets, useReopenTask } from '../api/maintenance';
import type { Asset, MaintenanceSchedule, MaintenanceTask, Property } from '../api/types';
import { PUBLIC_CODE } from '../lib/care';
import { formatDate } from '../lib/format';
import { cancelRefusal, completeEffect, completeRefusal, editRefusal, generateRefusal, intervalText, isCalendarDate, parseIntervalDays, reasonError, reopenRefusal, scheduleChanged, schedulePatch, scheduleRefusal, type ScheduleDraft } from '../lib/maintenance';
import { Button, Checkbox, DialogClose, DialogContent, Loading, ProblemNotice, Select, TextArea, TextField, useToasts } from './ui';

function Actions({ final, dismiss = 'Cancel', children }: { final: boolean; dismiss?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-8 pt-8">
      <DialogClose asChild>
        <Button variant="quiet">{final ? 'Close' : dismiss}</Button>
      </DialogClose>
      {final ? null : children}
    </div>
  );
}

const nowrap = (text: string) => <span className="whitespace-nowrap">{text}</span>;
/** A date in a toast stays on one line. */
const keepTogether = (text: string) => text.replace(/ /g, '\u00a0');
const day = (date: string) => <span className="whitespace-nowrap font-strong tabular-nums">{formatDate(date)}</span>;

/** What the completion does to the schedule, in the ADR0028 D8 terms (the server applies it). */
function CompleteEffectText({ task, schedule }: { task: MaintenanceTask; schedule?: MaintenanceSchedule }) {
  const effect = completeEffect(task, schedule);
  const code = task.scheduleCode ?? '';
  switch (effect.kind) {
    case 'ad-hoc':
      return <>This task was made by hand with no schedule, so no due date moves.</>;
    case 'advance':
      return (
        <>
          The next due date of schedule {nowrap(code)} moves from {day(effect.from)} to {day(effect.to)}. The next task is not created; generate it under Schedules.
        </>
      );
    case 'stays':
      return (
        <>
          Schedule {nowrap(code)} has already moved past this date, so its next due date stays {day(effect.next)}.
        </>
      );
    case 'too-far':
      return <>The schedule's next due date would pass the year 9999, so the server will refuse this. Shorten the interval under Schedules first.</>;
    default:
      return (
        <>
          If this is the task due on or after the next due date of schedule {nowrap(code)}, that date moves forward by the schedule's interval. The next task is not created; generate it under Schedules.
        </>
      );
  }
}

/** POST /v1/maintenance-tasks/{taskCode}/complete (ADR0028 D8). */
export function CompleteTaskDialog({ task, schedule, onDone }: { task: MaintenanceTask; schedule?: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const save = useCompleteTask(key);
  const push = useToasts(s => s.push);
  const refusal = save.error ? completeRefusal(save.error) : undefined;
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'NOT_FOUND';
  return (
    <DialogContent
      title="Complete task"
      description={
        <>
          Task <span className="whitespace-nowrap">{task.taskCode}</span> on <span className="whitespace-nowrap">{task.assetCode}</span>, due <span className="whitespace-nowrap">{formatDate(task.dueDate)}</span>.
          {final ? null : ' It is recorded as done now. If that is a mistake, reopen it from the task list.'}
        </>
      }
    >
      <div className="flex flex-col gap-16">
        {save.error ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {final ? null : (
          <p className="text-md text-ink">
            <CompleteEffectText task={task} schedule={schedule} />
          </p>
        )}
        <Actions final={final}>
          <Button
            variant="primary"
            loading={save.isPending}
            loadingLabel="Completing task"
            onClick={() =>
              save.mutate(task.taskCode, {
                onSuccess: () => {
                  push('Task completed', `${task.taskCode} is done.`);
                  onDone();
                },
              })
            }
          >
            Complete task
          </Button>
        </Actions>
      </div>
    </DialogContent>
  );
}

/** POST /v1/maintenance-schedules/{scheduleCode}/generate (ADR0028 D6). */
export function GenerateTaskDialog({ schedule, onDone }: { schedule: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const save = useGenerateTask(key);
  const push = useToasts(s => s.push);
  const refusal = save.error ? generateRefusal(save.error) : undefined;
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'DUPLICATE_RESOURCE' || save.error?.code === 'NOT_FOUND';
  return (
    <DialogContent
      title="Generate task"
      description={
        <>
          Schedule <span className="whitespace-nowrap">{schedule.scheduleCode}</span> on <span className="whitespace-nowrap">{schedule.assetCode}</span>, {intervalText(schedule.intervalDays).toLowerCase()}.
        </>
      }
    >
      <div className="flex flex-col gap-16">
        {save.error ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {final ? null : (
          <p className="text-md text-ink">
            Adds one pending task due {day(schedule.nextDueDate)}, the schedule's next due date. The schedule itself does not change; completing the task moves it on.
          </p>
        )}
        <Actions final={final}>
          <Button
            variant="primary"
            loading={save.isPending}
            loadingLabel="Generating task"
            onClick={() =>
              save.mutate(schedule.scheduleCode, {
                onSuccess: result => {
                  push('Task generated', `${result.resultId} is due ${formatDate(schedule.nextDueDate)}.`);
                  onDone();
                },
              })
            }
          >
            Generate task
          </Button>
        </Actions>
      </div>
    </DialogContent>
  );
}

function assetLabel(a: Asset): string {
  return `${a.assetCode}${a.description ? `, ${a.description}` : ''}${a.retiredAt ? ' (retired)' : ''}`;
}

/** POST /v1/maintenance-schedules (ADR0028 D4): the asset is chosen from one property's assets. */
export function NewScheduleDialog({ properties, propertyCode, onDone }: { properties: Property[]; propertyCode?: string; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const [property, setProperty] = useState(propertyCode ?? (properties.length === 1 ? properties[0].propertyCode : ''));
  const [asset, setAsset] = useState('');
  const [code, setCode] = useState('');
  const [interval, setIntervalText] = useState('');
  const [due, setDue] = useState('');
  const [local, setLocal] = useState<Record<string, string | undefined>>({});
  const assets = usePropertyAssets(property || undefined);
  const save = useCreateSchedule(key);
  const push = useToasts(s => s.push);
  const server = fieldErrors(save.error);
  const refusal = save.error ? scheduleRefusal(save.error) : undefined;
  const duplicate = save.error?.code === 'DUPLICATE_RESOURCE';
  const codeError = local.code ?? (duplicate ? refusal?.copy : server.scheduleCode);
  const fieldProblem = duplicate || !!server.scheduleCode || !!server.assetCode || !!server.intervalDays || !!server.nextDueDate;

  function submit(event: FormEvent) {
    event.preventDefault();
    const scheduleCode = code.trim().toUpperCase();
    const days = parseIntervalDays(interval);
    const next = {
      property: property ? undefined : 'Choose the property of the asset.',
      asset: asset ? undefined : 'Choose the asset this schedule is for.',
      code: PUBLIC_CODE.test(scheduleCode) ? undefined : 'Enter a code in capital letters, digits and hyphens, starting with a letter, for example SCHED-AC-BR1.',
      interval: days === null ? 'Enter a whole number of days, 1 or more, for example 90.' : undefined,
      due: isCalendarDate(due) ? undefined : 'Enter the date the first task is due.',
    };
    setLocal(next);
    if (Object.values(next).some(Boolean) || days === null) return;
    setCode(scheduleCode);
    save.mutate(
      { scheduleCode, assetCode: asset, intervalDays: days, nextDueDate: due },
      {
        onSuccess: () => {
          push('Schedule created', `${scheduleCode} is active. Its first task is due ${formatDate(due)}; generate it when you are ready.`);
          onDone();
        },
      },
    );
  }

  const clear = (field: string) => setLocal(l => ({ ...l, [field]: undefined }));

  return (
    <DialogContent title="New schedule" description="A schedule repeats maintenance on one asset. Creating it adds no task; generate each task from the schedule list.">
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !fieldProblem ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {properties.length > 1 ? (
          <Select
            label="Property"
            value={property}
            error={local.property}
            options={properties.map(p => ({ value: p.propertyCode, label: p.propertyName }))}
            onChange={v => {
              setProperty(v);
              setAsset('');
              clear('property');
            }}
          />
        ) : null}
        {property && assets.isPending ? <Loading label="Loading assets" /> : null}
        {assets.error ? <ProblemNotice problem={assets.error as ApiProblem} /> : null}
        {assets.data && assets.data.length === 0 ? <p className="text-md text-ink-2">This property has no assets yet, so it cannot have a schedule.</p> : null}
        {property && assets.data && assets.data.length > 0 ? (
          <Select
            label="Asset"
            value={asset}
            error={local.asset ?? server.assetCode}
            options={assets.data.map(a => ({ value: a.assetCode, label: assetLabel(a) }))}
            onChange={v => {
              setAsset(v);
              clear('asset');
            }}
          />
        ) : null}
        <TextField
          label="Schedule code"
          hint="Capital letters, digits and hyphens, for example SCHED-AC-BR1."
          autoComplete="off"
          spellCheck={false}
          value={code}
          error={codeError}
          onChange={e => {
            setCode(e.target.value);
            clear('code');
            if (duplicate) save.reset();
          }}
        />
        <div className="grid grid-cols-1 gap-16 md:grid-cols-2">
          <TextField
            label="Interval in days"
            inputMode="numeric"
            autoComplete="off"
            value={interval}
            error={local.interval ?? server.intervalDays}
            onChange={e => {
              setIntervalText(e.target.value);
              clear('interval');
            }}
          />
          <TextField
            label="First due date"
            type="date"
            hint={isCalendarDate(due) ? formatDate(due) : undefined}
            value={due}
            error={local.due ?? server.nextDueDate}
            onChange={e => {
              setDue(e.target.value);
              clear('due');
            }}
          />
        </div>
        {fieldProblem && save.error ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <Actions final={false}>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Creating schedule">
            Create schedule
          </Button>
        </Actions>
      </form>
    </DialogContent>
  );
}

/** PATCH /v1/maintenance-schedules/{scheduleCode} (ADR0028 D5): save stays off until a field differs from the stored schedule. */
export function EditScheduleDialog({ schedule, onDone }: { schedule: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const [draft, setDraft] = useState<ScheduleDraft>({ intervalDays: String(schedule.intervalDays), nextDueDate: schedule.nextDueDate, isActive: schedule.isActive });
  const [local, setLocal] = useState<{ interval?: string; due?: string }>({});
  const save = usePatchSchedule(key);
  const push = useToasts(s => s.push);
  const server = fieldErrors(save.error);
  const refusal = save.error ? scheduleRefusal(save.error) : undefined;
  const final = save.error?.code === 'NOT_FOUND';
  const changed = scheduleChanged(schedule, draft);
  const fieldProblem = !!server.intervalDays || !!server.nextDueDate;

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = {
      interval: parseIntervalDays(draft.intervalDays) === null ? 'Enter a whole number of days, 1 or more, for example 90.' : undefined,
      due: isCalendarDate(draft.nextDueDate) ? undefined : 'Enter the next due date.',
    };
    setLocal(next);
    if (next.interval || next.due) return;
    const patch = schedulePatch(schedule, draft);
    if (!patch) return;
    save.mutate(
      { scheduleCode: schedule.scheduleCode, patch },
      {
        onSuccess: () => {
          push('Schedule saved', `${schedule.scheduleCode} is updated.`);
          onDone();
        },
      },
    );
  }

  return (
    <DialogContent
      title="Edit schedule"
      description={
        <>
          Schedule <span className="whitespace-nowrap">{schedule.scheduleCode}</span> on <span className="whitespace-nowrap">{schedule.assetCode}</span>. Tasks already made keep their due dates.
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !fieldProblem ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        <div className="grid grid-cols-1 gap-16 md:grid-cols-2">
          <TextField
            label="Interval in days"
            inputMode="numeric"
            autoComplete="off"
            value={draft.intervalDays}
            error={local.interval ?? server.intervalDays}
            onChange={e => {
              setDraft(d => ({ ...d, intervalDays: e.target.value }));
              setLocal(l => ({ ...l, interval: undefined }));
            }}
          />
          <TextField
            label="Next due date"
            type="date"
            hint={isCalendarDate(draft.nextDueDate) ? formatDate(draft.nextDueDate) : undefined}
            value={draft.nextDueDate}
            error={local.due ?? server.nextDueDate}
            onChange={e => {
              setDraft(d => ({ ...d, nextDueDate: e.target.value }));
              setLocal(l => ({ ...l, due: undefined }));
            }}
          />
        </div>
        <Checkbox
          label="Active"
          detail="Only an active schedule can generate tasks. Turning it off keeps its tasks."
          checked={draft.isActive}
          onChange={isActive => setDraft(d => ({ ...d, isActive }))}
        />
        {fieldProblem && save.error ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        {changed ? null : (
          <p id="edit-schedule-unchanged" className="text-sm text-ink-2">
            Change a field to save.
          </p>
        )}
        <Actions final={final}>
          <Button type="submit" variant="primary" disabled={!changed} aria-describedby={changed ? undefined : 'edit-schedule-unchanged'} loading={save.isPending} loadingLabel="Saving schedule">
            Save changes
          </Button>
        </Actions>
      </form>
    </DialogContent>
  );
}

const taskLine = (task: MaintenanceTask) => (
  <>
    Task <span className="whitespace-nowrap">{task.taskCode}</span> on <span className="whitespace-nowrap">{task.assetCode}</span>
  </>
);

/** The schedule sentence of ADR0031 D4, D6 and D8: none of the three task corrections moves a schedule. */
function ScheduleStays({ task, schedule }: { task: MaintenanceTask; schedule?: MaintenanceSchedule }) {
  if (!task.scheduleCode) return <>This task has no schedule, so nothing else changes.</>;
  const code = nowrap(task.scheduleCode);
  if (!schedule || schedule.scheduleCode !== task.scheduleCode) return <>Schedule {code} does not change.</>;
  return (
    <>
      Schedule {code} does not change: its next due date stays {day(schedule.nextDueDate)}.
    </>
  );
}

/** PATCH /v1/maintenance-tasks/{taskCode} (ADR0031 D4): a pending task's due date only; save stays off until the date differs. */
export function EditTaskDueDialog({ task, schedule, onDone }: { task: MaintenanceTask; schedule?: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const [due, setDue] = useState(task.dueDate);
  const [local, setLocal] = useState<string>();
  const save = useEditTask(key);
  const push = useToasts(s => s.push);
  const server = fieldErrors(save.error);
  const refusal = save.error ? editRefusal(save.error) : undefined;
  const taken = save.error?.code === 'DUPLICATE_RESOURCE' || (save.error?.code === 'INVALID_INPUT' && /changes nothing/i.test(save.error.detail));
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'NOT_FOUND';
  const changed = due !== task.dueDate;
  const fieldError = local ?? (taken ? refusal?.copy : server.dueDate);

  function submit(event: FormEvent) {
    event.preventDefault();
    const bad = isCalendarDate(due) ? undefined : 'Enter the new due date.';
    setLocal(bad);
    if (bad || !changed) return;
    save.mutate(
      { taskCode: task.taskCode, patch: { dueDate: due } },
      {
        onSuccess: () => {
          push('Due date changed', `${task.taskCode} is now due ${keepTogether(formatDate(due))}.`);
          onDone();
        },
      },
    );
  }

  return (
    <DialogContent title="Edit due date" description={<>{taskLine(task)}, due <span className="whitespace-nowrap">{formatDate(task.dueDate)}</span>.</>}>
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !taken && !server.dueDate ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {final ? null : (
          <>
            <div className="w-full md:w-[240px]">
              <TextField
                label="New due date"
                type="date"
                hint={isCalendarDate(due) ? formatDate(due) : undefined}
                value={due}
                error={fieldError}
                onChange={e => {
                  setDue(e.target.value);
                  setLocal(undefined);
                  if (taken) save.reset();
                }}
              />
            </div>
            {taken && refusal?.fix ? <p className="text-sm text-ink-2">{refusal.fix}</p> : null}
            <p className="text-md text-ink">
              {task.scheduleCode ? 'Only this task moves. ' : null}
              <ScheduleStays task={task} schedule={schedule} />
            </p>
            {changed ? null : (
              <p id="edit-task-unchanged" className="text-sm text-ink-2">
                Choose a different date to save.
              </p>
            )}
          </>
        )}
        <Actions final={final}>
          <Button type="submit" variant="primary" disabled={!changed} aria-describedby={changed ? undefined : 'edit-task-unchanged'} loading={save.isPending} loadingLabel="Saving due date">
            Save due date
          </Button>
        </Actions>
      </form>
    </DialogContent>
  );
}

/** The reason field of cancel and reopen (ADR0031 D5, D7): required, not blank. */
function ReasonField({ value, error, hint, onChange }: { value: string; error?: string; hint: string; onChange(next: string): void }) {
  return <TextArea label="Reason" hint={hint} value={value} error={error} onChange={e => onChange(e.target.value)} />;
}

/** POST /v1/maintenance-tasks/{taskCode}/cancel (ADR0031 D5, D6). */
export function CancelTaskDialog({ task, schedule, onDone }: { task: MaintenanceTask; schedule?: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const [reason, setReason] = useState('');
  const [local, setLocal] = useState<string>();
  const save = useCancelTask(key);
  const push = useToasts(s => s.push);
  const server = fieldErrors(save.error);
  const refusal = save.error ? cancelRefusal(save.error) : undefined;
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'NOT_FOUND';
  const blocksDate = !!schedule && schedule.scheduleCode === task.scheduleCode && schedule.nextDueDate === task.dueDate;

  function submit(event: FormEvent) {
    event.preventDefault();
    const bad = reasonError(reason, 'cancel');
    setLocal(bad);
    if (bad) return;
    save.mutate(
      { taskCode: task.taskCode, reason },
      {
        onSuccess: () => {
          push('Task cancelled', `${task.taskCode} stays in the list as cancelled.`);
          onDone();
        },
      },
    );
  }

  return (
    <DialogContent title="Cancel task" description={<>{taskLine(task)}, due <span className="whitespace-nowrap">{formatDate(task.dueDate)}</span>.</>}>
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !server.reason ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {final ? null : (
          <>
            <p className="text-md text-ink">
              The task stays on record as cancelled with this reason. <ScheduleStays task={task} schedule={schedule} />
              {blocksDate ? ' While this task is cancelled, no task can be generated for that date; change the schedule if the visit moves.' : null}
            </p>
            <ReasonField
              value={reason}
              hint="Shown with the task, for example Aircon replaced or Visit called off."
              error={local ?? server.reason}
              onChange={next => {
                setReason(next);
                setLocal(undefined);
              }}
            />
          </>
        )}
        <Actions final={final} dismiss="Keep task">
          <Button type="submit" variant="danger" loading={save.isPending} loadingLabel="Cancelling task">
            Cancel task
          </Button>
        </Actions>
      </form>
    </DialogContent>
  );
}

/** POST /v1/maintenance-tasks/{taskCode}/reopen (ADR0031 D7, D8). */
export function ReopenTaskDialog({ task, schedule, onDone }: { task: MaintenanceTask; schedule?: MaintenanceSchedule; onDone(): void }) {
  const [key] = useState(newIdempotencyKey);
  const [reason, setReason] = useState('');
  const [local, setLocal] = useState<string>();
  const save = useReopenTask(key);
  const push = useToasts(s => s.push);
  const server = fieldErrors(save.error);
  const refusal = save.error ? reopenRefusal(save.error) : undefined;
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'NOT_FOUND';
  const cleared = task.status === 'done' ? 'Its completion is cleared.' : 'Its cancellation and reason are cleared.';

  function submit(event: FormEvent) {
    event.preventDefault();
    const bad = reasonError(reason, 'reopen');
    setLocal(bad);
    if (bad) return;
    save.mutate(
      { taskCode: task.taskCode, reason },
      {
        onSuccess: () => {
          push('Task reopened', `${task.taskCode} is pending again, due ${keepTogether(formatDate(task.dueDate))}.`);
          onDone();
        },
      },
    );
  }

  return (
    <DialogContent title="Reopen task" description={<>{taskLine(task)}, {task.status === 'done' ? 'done' : 'cancelled'}.</>}>
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !server.reason ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {final ? null : (
          <>
            <p className="text-md text-ink">
              The task returns to pending, due {day(task.dueDate)} as before. {cleared} <ScheduleStays task={task} schedule={schedule} />
              {task.status === 'done' && schedule && schedule.scheduleCode === task.scheduleCode && task.dueDate < schedule.nextDueDate ? ' Completing the task again does not move it a second time.' : null}
            </p>
            <ReasonField
              value={reason}
              hint="Kept in the audit log, for example Marked done by mistake."
              error={local ?? server.reason}
              onChange={next => {
                setReason(next);
                setLocal(undefined);
              }}
            />
          </>
        )}
        <Actions final={final}>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Reopening task">
            Reopen task
          </Button>
        </Actions>
      </form>
    </DialogContent>
  );
}

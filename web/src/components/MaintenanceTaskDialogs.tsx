import { Form } from './ui/Form';
// The maintenance write dialogs (FR-014, ADR0028, ADR0031): complete a task,
// edit its due date, cancel it, reopen it, generate a schedule's next task,
// create a schedule and edit one. Each holds
// one Idempotency-Key for as long as it is open; a refusal writes nothing on
// the server, so a corrected retry in the same dialog reuses it. A refusal
// about the task or schedule itself (422, 409 on generate, 404) is final for
// the dialog: the lists are read again and the dialog offers Close.
import { useState, type FormEvent } from 'react';
import { newIdempotencyKey } from '../api/client';
import { useCancelTask, useCompleteTask, useEditTask, useReopenTask } from '../api/maintenance';
import { fieldErrors } from '../api/problems';
import type { MaintenanceSchedule, MaintenanceTask } from '../api/types';
import { formatDate } from '../lib/format';
import { cancelRefusal, completeRefusal, editRefusal, isCalendarDate, reasonError, reopenRefusal } from '../lib/maintenance';
import { Button, DialogContent, ProblemNotice, TextArea, TextField, useToasts } from './ui';

import { Actions, CompleteEffectText, day, keepTogether, nowrap } from './MaintenanceDialogShared';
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
      <Form onSubmit={submit} className="flex flex-col gap-16" noValidate>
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
      </Form>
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
      <Form onSubmit={submit} className="flex flex-col gap-16" noValidate>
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
      </Form>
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
      <Form onSubmit={submit} className="flex flex-col gap-16" noValidate>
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
      </Form>
    </DialogContent>
  );
}

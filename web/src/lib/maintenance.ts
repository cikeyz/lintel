// Plain words for the maintenance screens (FR-014, ADR0028, ADR0031): the
// server's refusals of the maintenance writes mapped to copy with a fix, the schedule patch
// built from the changed fields only, and the input checks the page makes
// before sending. The server checks everything again and its answer wins.
import type { ApiProblem } from '../api/client';
import type { MaintenanceSchedule, MaintenanceTask, PatchMaintenanceSchedule } from '../api/types';

export interface Refusal {
  copy: string;
  fix?: string;
}

/** Complete (ADR0028 D8, ADR0031 D6): 422 rule FR-014 already done, cancelled or advance past 9999-12-31, and 404. */
export function completeRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'UNPROCESSABLE' && /already done/i.test(problem.detail)) {
    return { copy: 'This task is already done.', fix: 'It was completed while this page was open. The list now shows it as done; nothing more is needed.' };
  }
  if (problem.code === 'UNPROCESSABLE' && /cancelled/i.test(problem.detail)) {
    return { copy: 'This task was cancelled, so it cannot be completed.', fix: 'It was cancelled while this page was open. Reopen it first if the work was done after all.' };
  }
  if (problem.code === 'UNPROCESSABLE' && /9999-12-31/.test(problem.detail)) {
    return {
      copy: "Completing this task would move its schedule's next due date past the year 9999.",
      fix: "Shorten the schedule's interval or set an earlier next due date under Schedules, then complete the task.",
    };
  }
  if (problem.code === 'NOT_FOUND') {
    return { copy: 'This task is not in your properties.', fix: 'Its code may be wrong or your access to the property may have changed. Go back to the task list.' };
  }
  return undefined;
}

/** Generate (ADR0028 D6): 409 DUPLICATE_RESOURCE, 422 rule FR-014 inactive, and 404. */
export function generateRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'DUPLICATE_RESOURCE' && /code is already taken/i.test(problem.detail)) {
    return { copy: 'The task code for this date is already used by another task.', fix: 'Look for that task under Tasks. A hand-made task with this code blocks generating for this date.' };
  }
  if (problem.code === 'DUPLICATE_RESOURCE') {
    return { copy: 'A task for this date already exists.', fix: 'Complete it under Tasks first. Completing it moves the schedule to its next due date, which can then be generated.' };
  }
  if (problem.code === 'UNPROCESSABLE' && /inactive/i.test(problem.detail)) {
    return { copy: 'This schedule is inactive, so no task can be generated from it.', fix: 'Edit the schedule and turn it back on first.' };
  }
  if (problem.code === 'NOT_FOUND') {
    return { copy: 'This schedule is not in your properties.', fix: 'Its code may be wrong or your access to the property may have changed. Go back to the schedule list.' };
  }
  return undefined;
}

/** Schedule create and patch (ADR0028 D4, D5): 409 on scheduleCode, 404 asset or schedule, 400 no change. */
export function scheduleRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'DUPLICATE_RESOURCE') return { copy: 'That schedule code is already used. Choose a different one.' };
  if (problem.code === 'NOT_FOUND') return { copy: 'That asset or schedule is not in your properties.', fix: 'Check the code, or reload the page if your access changed.' };
  if (problem.code === 'INVALID_INPUT' && /changes nothing/i.test(problem.detail)) {
    return { copy: 'Nothing changed.', fix: 'Change the interval, the next due date or whether the schedule is active, then save.' };
  }
  return undefined;
}

const NOT_IN_SCOPE: Refusal = { copy: 'This task is not in your properties.', fix: 'Its code may be wrong or your access to the property may have changed. Go back to the task list.' };

/** Edit due date (ADR0031 D4): 400 no change, 409 on dueDate, 422 not pending, 404. */
export function editRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'INVALID_INPUT' && /changes nothing/i.test(problem.detail)) return { copy: 'That is already the due date.', fix: 'Choose a different date, or close this window.' };
  if (problem.code === 'DUPLICATE_RESOURCE') return { copy: 'Another task of this schedule is already due on that date.', fix: 'Choose a different date. Show all tasks to see the one on that date.' };
  if (problem.code === 'UNPROCESSABLE') {
    return { copy: 'Only a pending task can get a new due date.', fix: 'It was completed or cancelled while this page was open. Reopen it first if its date is wrong.' };
  }
  if (problem.code === 'NOT_FOUND') return NOT_IN_SCOPE;
  return undefined;
}

/** Cancel (ADR0031 D5): 422 already cancelled or done, 404. A blank reason is a field error. */
export function cancelRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'UNPROCESSABLE' && /already cancelled/i.test(problem.detail)) {
    return { copy: 'This task is already cancelled.', fix: 'It was cancelled while this page was open; nothing more is needed.' };
  }
  if (problem.code === 'UNPROCESSABLE' && /done/i.test(problem.detail)) {
    return { copy: 'A done task cannot be cancelled.', fix: 'It was completed while this page was open. If that was a mistake, reopen it first, then cancel it.' };
  }
  if (problem.code === 'NOT_FOUND') return NOT_IN_SCOPE;
  return undefined;
}

/** Reopen (ADR0031 D7): 422 already pending, 404. A blank reason is a field error. */
export function reopenRefusal(problem: ApiProblem): Refusal | undefined {
  if (problem.code === 'UNPROCESSABLE' && /already pending/i.test(problem.detail)) {
    return { copy: 'This task is already pending.', fix: 'It was reopened while this page was open; nothing more is needed.' };
  }
  if (problem.code === 'NOT_FOUND') return NOT_IN_SCOPE;
  return undefined;
}

/** The reason a cancel or reopen sends: 1 or more characters that are not all white space (ADR0031 D5, D7). */
export function reasonError(reason: string, verb: 'cancel' | 'reopen'): string | undefined {
  return reason.trim() === '' ? (verb === 'cancel' ? 'Say why the task is cancelled, for example "Aircon replaced".' : 'Say why the task is reopened, for example "Marked done by mistake".') : undefined;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Midnight UTC of a calendar day; setUTCFullYear keeps years below 100 as written (Date.UTC maps them to 19xx). */
function utcDay(y: number, m: number, d: number): Date {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return t;
}

/** A calendar date as the contract sends it (YYYY-MM-DD, a real day). */
export function isCalendarDate(text: string): boolean {
  if (!DATE.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const t = utcDay(y, m, d);
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Interval text to whole days (1 to 2,147,483,647, the contract bounds), or null. */
export function parseIntervalDays(text: string): number | null {
  const clean = text.replace(/[,\s]/g, '');
  if (!/^\d{1,10}$/.test(clean)) return null;
  const n = Number(clean);
  return n >= 1 && n <= 2147483647 ? n : null;
}

export interface ScheduleDraft {
  intervalDays: string;
  nextDueDate: string;
  isActive: boolean;
}

/**
 * The PATCH body: only the fields that differ from the stored schedule. null when nothing
 * differs (the server answers that with 400 "The patch changes nothing", so save stays off)
 * or when a changed field is not valid yet.
 */
export function schedulePatch(schedule: MaintenanceSchedule, draft: ScheduleDraft): PatchMaintenanceSchedule | null {
  const out: PatchMaintenanceSchedule = {};
  const days = parseIntervalDays(draft.intervalDays);
  if (draft.intervalDays.trim() !== String(schedule.intervalDays)) {
    if (days === null) return null;
    if (days !== schedule.intervalDays) out.intervalDays = days;
  }
  if (draft.nextDueDate !== schedule.nextDueDate) {
    if (!isCalendarDate(draft.nextDueDate)) return null;
    out.nextDueDate = draft.nextDueDate;
  }
  if (draft.isActive !== schedule.isActive) out.isActive = draft.isActive;
  return Object.keys(out).length ? out : null;
}

/** Whether the draft differs from the stored schedule at all (valid or not). */
export function scheduleChanged(schedule: MaintenanceSchedule, draft: ScheduleDraft): boolean {
  return draft.intervalDays.trim() !== String(schedule.intervalDays) || draft.nextDueDate !== schedule.nextDueDate || draft.isActive !== schedule.isActive;
}

export type TaskView = 'pending' | 'done' | 'cancelled' | 'all';

export function filterTasks(tasks: MaintenanceTask[], view: TaskView): MaintenanceTask[] {
  return view === 'all' ? tasks : tasks.filter(t => t.status === view);
}

/** "Every 90 days", "Every day". */
export function intervalText(days: number): string {
  return days === 1 ? 'Every day' : `Every ${days.toLocaleString('en-PH')} days`;
}

/** The status words of a task row: the server's derived overdue flag, or the completion day. */
export function taskStatusText(task: MaintenanceTask, completedDay: (iso: string) => string): string {
  if (task.status === 'done') return task.completedAt ? `Done ${completedDay(task.completedAt)}` : 'Done';
  if (task.status === 'cancelled') return task.cancelledAt ? `Cancelled ${completedDay(task.cancelledAt)}` : 'Cancelled';
  return task.overdue ? 'Overdue' : 'Pending';
}

const LAST_DAY = Date.UTC(9999, 11, 31);

/** A contract date plus whole days, in calendar days (no zone shift); null past 9999-12-31, the contract's last date. */
export function addDays(date: string, days: number): string | null {
  const [y, m, d] = date.split('-').map(Number);
  const t = utcDay(y, m, d).getTime() + days * 86_400_000;
  return t > LAST_DAY ? null : new Date(t).toISOString().slice(0, 10);
}

export type CompleteEffect =
  | { kind: 'ad-hoc' }
  | { kind: 'unknown' }
  | { kind: 'advance'; from: string; to: string }
  | { kind: 'stays'; next: string }
  | { kind: 'too-far' };

/**
 * What completing a pending task does to its schedule, as ADR0028 D8 states it: a task due on
 * or after the schedule's next due date moves that date to the task's due date plus the
 * interval; an earlier task leaves it; an advance past 9999-12-31 is refused. For the dialog's
 * wording only: the server applies the rule and its answer wins.
 */
export function completeEffect(task: MaintenanceTask, schedule: MaintenanceSchedule | undefined): CompleteEffect {
  if (!task.scheduleCode) return { kind: 'ad-hoc' };
  if (!schedule || schedule.scheduleCode !== task.scheduleCode) return { kind: 'unknown' };
  if (task.dueDate < schedule.nextDueDate) return { kind: 'stays', next: schedule.nextDueDate };
  const to = addDays(task.dueDate, schedule.intervalDays);
  if (to === null) return { kind: 'too-far' };
  return { kind: 'advance', from: schedule.nextDueDate, to };
}

/** The task already on a schedule's next due date, if the list holds one (generate would answer 409, ADR0028 D6). */
export function taskOnNextDue(schedule: MaintenanceSchedule, tasks: MaintenanceTask[]): MaintenanceTask | undefined {
  return tasks.find(t => t.scheduleCode === schedule.scheduleCode && t.dueDate === schedule.nextDueDate);
}

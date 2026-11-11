import { DialogActions } from './ui/Form';
// The maintenance write dialogs (FR-014, ADR0028, ADR0031): complete a task,
// edit its due date, cancel it, reopen it, generate a schedule's next task,
// create a schedule and edit one. Each holds
// one Idempotency-Key for as long as it is open; a refusal writes nothing on
// the server, so a corrected retry in the same dialog reuses it. A refusal
// about the task or schedule itself (422, 409 on generate, 404) is final for
// the dialog: the lists are read again and the dialog offers Close.
import type { MaintenanceSchedule, MaintenanceTask } from '../api/types';
import { formatDate } from '../lib/format';
import { completeEffect } from '../lib/maintenance';
import { Button, DialogClose } from './ui';

export function Actions({ final, dismiss = 'Cancel', children }: { final: boolean; dismiss?: string; children: React.ReactNode }) {
  return (
    <DialogActions>
      <DialogClose asChild>
        <Button variant="quiet">{final ? 'Close' : dismiss}</Button>
      </DialogClose>
      {final ? null : children}
    </DialogActions>
  );
}

export const nowrap = (text: string) => <span className="whitespace-nowrap">{text}</span>;
/** A date in a toast stays on one line. */
export const keepTogether = (text: string) => text.replace(/ /g, '\u00a0');
export const day = (date: string) => <span className="whitespace-nowrap font-strong tabular-nums">{formatDate(date)}</span>;

/** What the completion does to the schedule, in the ADR0028 D8 terms (the server applies it). */
export function CompleteEffectText({ task, schedule }: { task: MaintenanceTask; schedule?: MaintenanceSchedule }) {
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

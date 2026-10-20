# ADR0031 - Maintenance Task Edit, Cancel and Reopen

Status: Accepted 2026-10-20 (decided by Hark under delegation from CK
2026-10-20). CK's work order of 2026-10-20 asks for staff to edit, cancel
and reopen a maintenance task, the gap ADR0028 lists under Open items ("No
task edit, cancel or reopen"), and delegates the open rulings to Hark, with
the instruction that no business rule is invented: where the requirements,
business rules, schema rulings, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the
source; where they are silent, it takes the narrowest reading and lists the
point under Open items. No independent review is recorded by this ADR.

Supersedes, in part: ADR0028 Open items, the item "No task edit, cancel or
reopen", which this record answers, and ADR0028 D8 only by adding one refusal
(a cancelled task cannot be completed, D6 below). Every other ADR0028 ruling
stays in force.

## Context

What the documents already say:

- FR-014 and BR-MNT-02: "Configurable schedules per landlord-managed asset;
  auto-generated upcoming tasks; overdue surfaced as due_date < now AND
  status = pending, never stored; completed records with next-due dates."
  AC-D5: "next-due retained."
- UC-07 main flow: "Generate one pending task per (schedule, due date);
  record completion and advance next due." Actors landlord and admin; "Tenant
  has no configuration or cross-tenant history access."
- SR-28: "Schedule-born tasks use UNIQUE(schedule_id,due_date); overdue stays
  derived. Corrections append records." SR-28 also says "A non-repair closure
  needs recorded resolution_note/resolved_by/resolved_at" (damage reports;
  migration 009 ck_damage_report_resolution requires a non-blank note).
- BR-COND-02 and INV-HIST-003: repair and maintenance history is kept without
  deleting previous records; no DELETE route.
- BR-AUTH-16: every domain write records an audit row; audit_log is
  append-only (migration 006). GET /v1/audit-log is admin only.
- FR-024 and SR-27: Idempotency-Key replay (same key and body 200 replay,
  changed body 422 KEY_REUSE).
- Migration 010: maintenance_task (task_code, schedule_id nullable, asset_id,
  due_date, status pending or done, completed_at, UNIQUE (schedule_id,
  due_date)); lintel_guard_task (a scheduled task's asset is the schedule's
  asset; done if and only if completed_at is set; a done task never changes,
  SQLSTATE 55000); retain_tasks (no delete or truncate).
- ADR0028: the five maintenance writes, staff only on the asset's property
  (D2), the order of answers (D3), a repeated state change on a care record is
  422 rule FR-014, not 409 (D8, after ADR0024 D6), 409 DUPLICATE_RESOURCE for
  a unique business key (D6, D7), completion advances the schedule only when
  the task's due date is on or after next_due_date (D8), a schedule patch
  never re-dates tasks and a task create never changes the schedule (D5, D7).
- The published contract (1.10.0) has no task patch, cancel or reopen path;
  TaskStatus is pending or done.

A task can now be wrong in three ways the system cannot fix: a wrong due
date, a task that will never be done (the asset was replaced, the visit was
called off), and a completion entered by mistake. ADR0028 leaves all three
without a route.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Routes and results | Three new operations in contract 1.11.0, all roles admin and landlord, scope property, requirement FR-014, x-idempotency committed-domain-key, x-origin-required true, CSRF, problems 400/401/403/404/409/422/429/500, success 200 MutationResult with resultId the taskCode, resource maintenance_task, code UPDATED: `PATCH /v1/maintenance-tasks/{taskCode}` (body PatchMaintenanceTask {dueDate?}), `POST /v1/maintenance-tasks/{taskCode}/cancel` (body CancelMaintenanceTask {reason}) and `POST /v1/maintenance-tasks/{taskCode}/reopen` (body ReopenMaintenanceTask {reason}). A same-key, same-body replay is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; a changed body is 422 KEY_REUSE. | ADR0028 D1 (the sibling task writes); FR-024; SR-27; wire-rules.md |
| D2 | Who may write | Staff only: admin on any property, a landlord on a current grant of the property of the task's asset's unit. A tenant is 403. | ADR0028 D2; UC-07 actors; x-roles and x-property-scope |
| D3 | Order of answers | Core guards first: role 403, Origin and CSRF 403, body 400 (contract shape; a blank reason, D5 and D7, is 400 on reason), path code 400, Idempotency-Key 400. Then, inside the replay transaction: the task under staff scope through its asset's unit (unknown or out of scope is the same 404, also checked before a replay is answered), the task locked FOR UPDATE, then state (422), then unique keys (409). A refusal writes nothing: no task or schedule change, audit row or replay record. | ADR0028 D3; wire-rules.md (scope before replay; 404 before any state answer) |
| D4 | What staff can edit | Only dueDate, and only on a pending task. taskCode is the public label (SR-31) and never changes. assetCode is not editable: the asset decides the task's property scope and a scheduled task's asset must be its schedule's asset (lintel_guard_task); a task on the wrong asset is cancelled and created again on the right one. scheduleCode is not editable: it is the provenance of a generated task and part of the UNIQUE (schedule_id, due_date) key. A body without dueDate, or with the stored dueDate, is 400 INVALID_INPUT "The patch changes nothing." A done or cancelled task is 422 UNPROCESSABLE rule FR-014 "Only a pending task can be edited." (reopen it first, D7). A scheduled task moved onto a date its schedule already has a task for is 409 DUPLICATE_RESOURCE naming dueDate, "The schedule already has a task due on this date." (the ADR0028 D7 answer). dueDate may be any date the contract accepts, past or future, as on create. The edit never changes the schedule (the ADR0028 D5 and D7 symmetry) and never changes the task code, so a generated code keeps the date it was generated for. Overdue is derived on read from the new date. Audit TASK_UPDATE with before and after {dueDate}. | SR-31; lintel_guard_task; SR-28; ADR0028 D5, D7 (dates any value; no cross re-dating); wire-rules.md ("Patch bodies with no meaningful change fail validation") |
| D5 | Cancel | Only a pending task can be cancelled. A reason is required: 1 or more characters that are not all white space (a blank reason is 400 INVALID_INPUT on reason "The reason is blank."); it is the recorded note of a closure that is not a completion, as SR-28 and ck_damage_report_resolution require for a damage report closed without repair. The task becomes status cancelled with cancelled_at the database now() and cancel_reason the reason as sent; the canceller is the audit row's actor (no column, as for the completer, ADR0028 D8). A cancelled task is 422 UNPROCESSABLE rule FR-014 "The task is already cancelled."; a done task is 422 UNPROCESSABLE rule FR-014 "A done task cannot be cancelled." The row stays (retain_tasks; no delete). Audit TASK_CANCEL with before {status pending} and after {status cancelled, cancelledAt, cancelReason}. | SR-28 (non-repair closure note); migration 009 ck_damage_report_resolution (non-blank); ADR0028 D8 (completer is the audit actor; repeated state change 422); BR-COND-02, retain_tasks |
| D6 | What cancel does to the schedule | Nothing. Only completion advances a schedule ("record completion and advance next due", UC-07; ADR0028 D8); no document says a cancelled occurrence is skipped. The cancelled task keeps its (schedule_id, due_date) key, because SR-28 publishes UNIQUE (schedule_id, due_date) without an exception, so a generate while the schedule's next due date still equals the cancelled task's due date answers the ADR0028 D6 409 ("A task for the schedule's next due date already exists."). Staff move the schedule on with the published schedule patch (nextDueDate, ADR0028 D5). Completing a cancelled task is 422 UNPROCESSABLE rule FR-014 "The task is cancelled." (reopen it first). | UC-07; ADR0028 D5, D6, D8; SR-28 |
| D7 | Reopen | A done or a cancelled task returns to pending. A reason is required with the D5 rule (blank 400 on reason "The reason is blank."), so the correction states why; it is kept in the audit row only (no column). Reopening a done task clears completed_at; reopening a cancelled task clears cancelled_at and cancel_reason; the due date, code, asset and schedule never change. What the row held before is not lost: audit_log is append-only, and the earlier TASK_COMPLETE or TASK_CANCEL row and the TASK_REOPEN row's before carry it ("Corrections append records", SR-28). A pending task is 422 UNPROCESSABLE rule FR-014 "The task is already pending." Reopen has no 409: the task keeps its own (schedule_id, due_date) key. Audit TASK_REOPEN with before {status, completedAt or cancelledAt and cancelReason} and after {status pending, reason}. | SR-28; BR-AUTH-16 and migration 006 (append-only audit); ADR0028 D8 (422 for a state change) |
| D8 | What reopen does to the schedule | Nothing. When the reopened task's completion had advanced the schedule, the advanced next due date stays: no document says a reopen rolls the cadence back, and a task may already exist on the advanced date (generated after the completion), which a roll-back would leave orphaned ahead of the schedule. Completing the reopened task again does not advance the schedule a second time while its due date is before the schedule's next due date (the ADR0028 D8 rule: an earlier task leaves the schedule unchanged). Staff who want the cadence back set nextDueDate with the schedule patch. | UC-07; ADR0028 D5, D8 |
| D9 | Reads | MaintenanceTask gains status cancelled and two required nullable fields, cancelledAt (date-time) and cancelReason (text), null unless the task is cancelled. overdue stays the FR-014 formula (pending and due before current_date): a cancelled or done task is never overdue. MaintenanceQuery is unchanged (no status filter; ADR0028 web gap). The dashboard's pendingMaintenanceTasks still counts pending tasks only, so a cancelled task drops out of it and a reopened task counts again. | FR-014 AC-D5; ADR0020 D7; ADR0030 (dashboard unchanged) |
| D10 | Migration 020 | maintenance_task gains cancelled_at timestamptz and cancel_reason text, both nullable. ck_maintenance_task_status becomes status IN ('pending','done','cancelled'). New ck_maintenance_task_cancel: either status is not cancelled and both columns are NULL, or status is cancelled, cancelled_at is set and cancel_reason is non-blank (length(btrim(...)) > 0). lintel_guard_task is replaced: the schedule/asset and done/completed_at checks stay; on UPDATE task_code, schedule_id, asset_id and created_at never change (55000 "FR-014 task identity is retained"); a done task may change only to pending with the same due date (the reopen; anything else 55000 "FR-014 completed task is retained", the 010 message); a cancelled task may change only to pending with the same due date (55000 "FR-014 cancelled task is retained"); a status change keeps the due date (55000 "FR-014 a status change keeps the due date"). retain_tasks, the UNIQUE keys, the grants and ix_maintenance_task_due_date (pending only) are unchanged. Existing rows are pending or done with NULL in both new columns, so they stay valid. | AGENTS.md prohibited 2 and 4 (a fix to shipped DDL is a new migration); migration 010; SR-28 |
| D11 | Concurrency and transactions | Each write is one transaction with its audit row and replay record and locks only the task (FOR UPDATE); none locks a schedule, so the lock order of ADR0028 D9 (task, then schedule) still holds. Two concurrent state changes of one task (complete, cancel, reopen, edit under different keys) serialize on the task row: the second re-reads the state under the lock and answers its own 422 when the first changed it. A same-key twin waits on the replay lock and replays. Any unexpected error rolls back every row (500 INTERNAL). | NFR-TX-001; SR-10, SR-27; ADR0028 D9 |
| D12 | Database guard refusals | A 23505 on uq_maintenance_task_schedule_due that the service did not catch first (a concurrent create or generate onto the edited date) is the D4 409 naming dueDate. A 23514 or 55000 from lintel_guard_task or a CHECK that the service did not catch first is 422 UNPROCESSABLE rule FR-014, as ADR0028 D10. | ADR0028 D7, D10 |
| D13 | Audit | One row per write on the asset's property with the taskCode as target id and target type maintenance_task: TASK_UPDATE, TASK_CANCEL and TASK_REOPEN, each with before and after as in D4, D5 and D7. | BR-AUTH-16; ADR0028 D11 |
| D14 | Rate limit | No per-route bucket; the all-route IP bucket applies, as for every care write. | ADR0028 D12; NFR-SEC-005 |
| D15 | Web | /maintenance carries the three writes as row actions: a pending row keeps Complete and gains Edit due date and Cancel task; a done or cancelled row gains Reopen. Each opens a dialog with the reason or date field, states the schedule effect of D6 or D8 in plain words, sends one Idempotency-Key per dialog and maps 400, 404, 409 and 422 to plain copy. The screen keeps one filled primary (lintel-ui-quality); row actions are outline or text buttons, and each dialog has one filled confirm. Show (pending, done, cancelled, all) narrows the page's list. Admin and landlord only. | lintel-ui-quality; docs/04-ui/role-visibility.md; ADR0028 web screens (web/README.md) |
| D16 | Demo seed | Unchanged. The demo writes no cancelled task, and the golden numbers and db/seeds fixtures do not change. | ADR0028 D13 |

## Open items

- No document gives a maximum length for a cancel or reopen reason; the only
  bounds are non-blank and the 256 KiB request body limit, as for the damage
  resolution note.
- Reopening a done task clears completed_at on the row. The completion stays
  in the append-only audit log, which only an admin can read
  (GET /v1/audit-log); no read gives a landlord a task's earlier completions
  or cancellations, and MaintenanceTask carries no reopen count or history.
- A cancel never skips the occurrence on the schedule (D6) and a reopen never
  rolls an advance back (D8). Both leave the schedule to the published
  schedule patch; no document says whether either should move the cadence on
  its own.
- A cancelled scheduled task keeps its (schedule_id, due_date) key, so no new
  task can be made for that schedule on that date while it stays cancelled;
  SR-28 publishes the key without an exception for cancelled rows.
- A done task cannot be edited. A wrong due date on a completed task is
  corrected by reopen, edit and complete, and completed_at then records the
  second completion's time (ADR0028 D8 takes no completion time).
- Editing a scheduled task's due date never changes the schedule (D4); moving
  a generated task off the schedule's next due date lets the next generate
  make a second task for the same cycle, and completing a task moved later
  than the next due date advances the schedule from the moved date
  (ADR0028 D8).
- The asset and schedule of a task cannot be changed (D4); a task on the
  wrong asset is cancelled and created again.
- Deactivating a schedule or retiring an asset does not cancel its pending
  tasks; no document says it should.
- The maintenance writes have no per-route rate bucket (D14).

## Consequences

Migration 020 and contract 1.11.0 land in one dedicated contract and schema
PR that also brings the task reads (and the web contract types) onto the new
MaintenanceTask shape, so every response matches 1.11.0. The app PR builds
the three routes and the D6 refusal on complete with tests on real
PostgreSQL 16 for each success, the same-key replay, 404 scope, role 403,
wire 400, each 409 and 422 above, concurrent state changes, rollback and the
audit rows. The web PR adds the row actions and dialogs on /maintenance with
the critique-loop evidence. The golden numbers, the fixtures in db/seeds and
the demo seed do not change.

Sources: CK's work order and delegation (2026-10-20); ADR0028 and its open
items; ADR0024 D6; ADR0030; docs/01-requirements/prd.md (FR-014, FR-024,
AC-D5); docs/01-requirements/business-rules.md (BR-MNT-02, BR-COND-02,
BR-AUTH-16); docs/01-requirements/use-cases.md (UC-07);
docs/02-data/schema-rulings.md (SR-27, SR-28, SR-31);
docs/02-data/data-dictionary.md (T25); db/migrations/006_audit.sql,
009_damage.sql and 010_maintenance.sql; contracts/openapi.yaml 1.10.0;
contracts/wire-rules.md; app/README.md and web/README.md (maintenance gaps).

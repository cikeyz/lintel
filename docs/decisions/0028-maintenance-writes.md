# ADR0028 - The Maintenance Schedule and Task Writes

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK
2026-10-19). CK asked for the five published maintenance write operations and
delegated the open implementation rulings to Hark, with the instruction that
no business rule is invented: where the requirements, business rules, schema
rulings, applied DDL, the published contract or an accepted ADR already decide
a point, this ADR follows it and names the source; where they are silent, it
takes the narrowest reading consistent with the schema and the demo seed's
maintenance SQL (app/demo/seed-demo.ts step 8) and lists the point under Open
items. No independent review is recorded by this ADR.

Supersedes, in part: ADR0026 D5, the sentence that the demo seed writes
"maintenance schedules and tasks (their write routes are not built)" with
direct SQL. D13 below is that record. Every other ADR0026 ruling stays in
force.

## Context

The contract has published five maintenance writes since 1.0.0, none built
(contracts/openapi.yaml, routes.json, endpoint-inventory.md). All five are
roles admin and landlord, scope property, requirement FR-014,
x-idempotency committed-domain-key and x-origin-required true, and answer a
MutationResult with problems 400/401/403/404/409/422/429/500:

| Operation | Body | Success statuses |
|---|---|---|
| `POST /v1/maintenance-schedules` | CreateMaintenanceSchedule {scheduleCode, assetCode, intervalDays, nextDueDate} | 201, 200 |
| `PATCH /v1/maintenance-schedules/{scheduleCode}` | PatchMaintenanceSchedule {intervalDays?, nextDueDate?, isActive?} | 200 |
| `POST /v1/maintenance-schedules/{scheduleCode}/generate` | none | 200 |
| `POST /v1/maintenance-tasks` | CreateMaintenanceTask {taskCode, scheduleCode?, assetCode, dueDate} | 201, 200 |
| `POST /v1/maintenance-tasks/{taskCode}/complete` | none | 200 |

The reads are built (app/care/inspection-maintenance-routes.ts, ADR0020 D7):
schedules and tasks are scoped through the asset's unit, and a task's overdue
is derived on read (pending and due before the database current_date).

What already decides the writes:

- FR-014 and BR-MNT-02: "Configurable schedules per landlord-managed asset;
  auto-generated upcoming tasks; overdue surfaced as due_date < now AND
  status = pending, never stored; completed records with next-due dates."
  AC-D5: "Task generated from schedule; overdue surfaced ..., never stored;
  next-due retained."
- UC-07 main flow: "Configure recurring asset schedules ... Generate one
  pending task per (schedule, due date); record completion and advance next
  due." Alternate flows: "replayed filing/task generation does not add
  duplicates ... Tenant has no configuration or cross-tenant history access."
  Postconditions: "All dates/history persist; no automatic work order or
  fault judgment is introduced."
- SR-28: "Schedule-born tasks use UNIQUE(schedule_id,due_date); overdue stays
  derived. Corrections append records." SR-31: public codes.
- Migration 010: maintenance_schedule (schedule_code UNIQUE, asset_id,
  interval_days CHECK > 0, next_due_date, is_active default true,
  updated_at); maintenance_task (task_code UNIQUE, schedule_id nullable for an
  ad-hoc task, asset_id, due_date, status pending or done, completed_at,
  UNIQUE (schedule_id, due_date)); lintel_guard_task (a scheduled task's
  asset is the schedule's asset; done if and only if completed_at is set; a
  done task never changes, SQLSTATE 55000); retain_tasks (no delete or
  truncate); lintel_app holds SELECT, INSERT and UPDATE.
- The data dictionary (T24, T25): one schedule per row per asset, tasks
  "auto-generated ... with due dates, overdue marking, and completed records
  with next-due dates"; schedule_id NULL for ad-hoc tasks [INF].
- wire-rules.md: scope before replay; an out-of-scope object is 404 before
  any state answer; codes that each resolve but do not share ancestry are
  400; a patch with no meaningful change fails validation; the 1.1.0 ruling:
  a create that would collide with an existing unique business key is 409
  DUPLICATE_RESOURCE naming the clashing field, and a same-key replay is the
  200 DUPLICATE_IGNORED result with X-Idempotent-Replay true.
- The demo seed's maintenance SQL: one 90-day schedule per aircon asset coded
  `SCHED-<assetCode>` (next due 2026-10-28 in Sampaloc, 2026-11-05 in
  Katipunan); on the Sampaloc Bedroom 1 aircon a done task due 2026-07-30 and
  a pending task due 2026-10-28 (2026-07-30 plus 90 days, the schedule's next
  due date); on the Katipunan Bedroom 2 aircon a pending task due 2026-10-12
  that is not the schedule's next due date.

Neither a migration nor a contract change is needed (D14).

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Routes and results | The five published operations, with no new path, field, schema or Problem code. Schedule create: 201 MutationResult, resultId the scheduleCode, resource maintenance_schedule, code CREATED. Schedule patch: 200, resultId the scheduleCode, resource maintenance_schedule, code UPDATED. Generate: 200 (the only success status the contract lists for it), resultId the generated taskCode, resource maintenance_task, code CREATED. Task create: 201, resultId the taskCode, resource maintenance_task, code CREATED. Complete: 200, resultId the taskCode, resource maintenance_task, code UPDATED. A same-key, same-body replay of any of them is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; a changed body is 422 KEY_REUSE. Generate and complete take no body; anything sent is ignored and the replay digest uses a null body, as on the grant revocation route. | contracts/openapi.yaml; routes.json (success, body); MutationResult code enum; wire-rules.md (replay never 201); app/core/admin-routes.ts grant revocation (null body) |
| D2 | Who may write | Staff only: admin on any property, a landlord on a current grant of the property of the asset's unit, for all five writes, completion included. A tenant is 403. No document gives a narrower or wider actor for completing a task, so the contract roles decide. | x-roles and x-property-scope; UC-07 actors (landlord/admin) and "Tenant has no configuration"; ADR0020 D7 (asset unit scope) |
| D3 | Order of answers | Core guards first: role 403, Origin and CSRF 403, body 400 (contract shape), path code 400, Idempotency-Key 400. Then, inside the replay transaction: every public code under staff scope (an unknown or out-of-scope schedule, task or asset is the same 404 with no fields), then ancestry 400, then state (422), then unique keys (409). The specific orders are in D4 to D8. A refusal writes nothing: no schedule or task change, audit row or replay record. Scope is checked before a replay is answered, as for every domain write. | wire-rules.md (404 before any state answer; scope before replay); app/README.md upkeep write pattern; SR-27 |
| D4 | Schedule create | The asset resolves under scope (404). The schedule is stored with the sent interval and next due date and is_active true. An asset may have several schedules (the index on asset_id is not unique). nextDueDate may be any calendar date the contract accepts, past or future. A retired asset is not refused (the schema allows it). No task is generated by the create; generation is its own operation (D6). A taken scheduleCode is 409 DUPLICATE_RESOURCE naming scheduleCode. Audit SCHEDULE_CREATE. | CreateMaintenanceSchedule; migration 010 (ix_maintenance_schedule_asset_id, defaults); data dictionary T24; wire-rules.md 1.1.0 |
| D5 | Schedule patch | The schedule resolves under scope through its asset and is locked FOR NO KEY UPDATE (404 first). intervalDays, nextDueDate and isActive may change; scheduleCode and the asset never change (they are not in the body). A body with no field, or whose every field equals the stored value, is 400 INVALID_INPUT "The patch changes nothing." updated_at is set to now(). Existing tasks, pending or done, are not changed or re-dated by a patch: a task is a record of its own due date (SR-28 corrections append records). A deactivated schedule may be reactivated. Audit SCHEDULE_UPDATE with the before and after of the three fields. | PatchMaintenanceSchedule; wire-rules.md ("Patch bodies with no meaningful change fail validation"); SR-28; the asset patch precedent (app/README.md) |
| D6 | Generate | One call generates at most one task: the pending task of the schedule's current next_due_date, for the schedule's asset (UC-07 "one pending task per (schedule, due date)"). Its code is `TASK-<scheduleCode>-<YYYY-MM-DD of the due date>`, a deterministic code built from the unique key it fills, as the inspection and bill codes are (INSP-IN-<tenancyCode>, BILL-<YYYY-MM>-<tenancyCode>). Generate does not change the schedule: the next due date advances when a task is completed (D8). Order after scope: the schedule is locked FOR NO KEY UPDATE; an inactive schedule is 422 UNPROCESSABLE rule FR-014 "The schedule is inactive."; a task that already exists for the schedule's next due date (generated or created by hand) is 409 DUPLICATE_RESOURCE naming scheduleCode, "A task for the schedule's next due date already exists."; the generated code already used by another task is 409 DUPLICATE_RESOURCE naming scheduleCode, "The generated task code is already taken." No horizon and no batch: no task is generated ahead of the current next due date. Audit TASK_GENERATE. | UC-07 (main and alternate flows); FR-014; SR-28 (UNIQUE (schedule_id, due_date)); uq_maintenance_task_code; wire-rules.md 1.1.0; data dictionary T24 is_active |
| D7 | Task create | A task by hand, ad hoc (scheduleCode absent or null) or linked to a schedule. The asset resolves under scope (404), then the schedule when sent (404); a schedule of another asset is 400 INVALID_INPUT on scheduleCode "The schedule belongs to another asset" (lintel_guard_task enforces the same pair). The task starts pending with the sent dueDate, any date, past or future; a linked dueDate need not equal the schedule's next due date (the demo's Katipunan task does not), and creating a linked task does not change the schedule. A linked task on an inactive schedule is not refused (the schema allows it). A taken taskCode is 409 DUPLICATE_RESOURCE naming taskCode; then a task that already exists for the same schedule and dueDate is 409 DUPLICATE_RESOURCE naming dueDate. Audit TASK_CREATE. | CreateMaintenanceTask; data dictionary T25 (ad-hoc tasks); lintel_guard_task; SR-28; uq_maintenance_task_code, uq_maintenance_task_schedule_due; demo maintenance SQL |
| D8 | Complete | The task resolves under scope through its asset and is locked FOR UPDATE (404 first). A done task is 422 UNPROCESSABLE rule FR-014 "The task is already done." (the ADR0024 D6 precedent: a repeated state change on a care record is 422, not 409; lintel_guard_task retains a done task, 55000). The task is set to status done with completed_at the database now(). Nothing else is recorded: the contract sends no body, so there is no completion note, cost, back-dated completion time or completer column; the completer is the audit row's actor. For a scheduled task the schedule is then locked FOR NO KEY UPDATE and, when the task's due_date is on or after the schedule's next_due_date, next_due_date becomes due_date plus interval_days and updated_at now() ("record completion and advance next due"); an earlier task (one the schedule has already moved past) leaves the schedule unchanged. The advance does not depend on is_active. Completing a task never creates the next task; that is generate (D6). An advance past 9999-12-31 is 422 UNPROCESSABLE rule FR-014 "The next due date would be after 9999-12-31." because the contract's date pattern has four-digit years. An ad-hoc task has no schedule effect. Audit TASK_COMPLETE with before {status pending}, after {status done, completedAt} and, for a scheduled task, the schedule's nextDueDate before and after. | UC-07 ("record completion and advance next due"); FR-014, BR-MNT-02, AC-D5 ("completed records with next-due dates"; "next-due retained"); demo SQL (done 2026-07-30 task, next due 2026-10-28 = due date + 90 days); lintel_guard_task; ADR0024 D6; date pattern in openapi.yaml |
| D9 | Concurrency and transactions | Each write is one transaction with its audit row and replay record. Complete locks the task, then its schedule; generate and patch lock the schedule; no write locks a schedule before a task, so the order is the same everywhere a write takes both. Schedules are locked FOR NO KEY UPDATE, which does not block the foreign-key check of a task insert. Two concurrent completes of one task (different keys) complete it once: one 200, the other waits on the row lock and answers the D8 422. Two concurrent generates of one schedule create one task: one 200, the other answers the D6 409. Concurrent creates of one code answer one 201 and one 409 (INSERT ... ON CONFLICT DO NOTHING). A same-key twin waits on the replay lock and replays. Any unexpected error rolls back every row (500 INTERNAL). | NFR-TX-001; SR-10, SR-27; ADR0024 D9 and ADR0027 D12 (precedent) |
| D10 | Database guard refusals | A 23514 or 55000 from lintel_guard_task or a CHECK that the service checks did not catch first (a race or an unlisted path) is 422 UNPROCESSABLE with the rule the trigger message names (FR-014), as the other care writes answer. | app/README.md care domain-guard choice; lintel_guard_task messages |
| D11 | Audit | One row per write, on the asset's property, with the public code as target id: SCHEDULE_CREATE and SCHEDULE_UPDATE on target maintenance_schedule; TASK_CREATE, TASK_GENERATE and TASK_COMPLETE on target maintenance_task. Creates carry after only (the stored fields as public codes); updates carry before and after. | BR-AUTH-16; the audit row of every other domain write |
| D12 | Rate limit | No per-route bucket. No document names a bucket for care writes; the all-route IP bucket applies as everywhere. | NFR-SEC-005 (no care write bucket); ADR0023 and ADR0024 open items (precedent) |
| D13 | Demo seed | app/demo/seed-demo.ts writes the schedules and tasks through the routes as the property's staff account instead of SQL: the same five schedules (90 days, `SCHED-<assetCode>`), the same task rows (due dates and statuses) and the same final next due dates. The Sampaloc Bedroom 1 schedule is created with next due 2026-07-30, its July task is created by hand (TASK-DEMO-AC-SMP-BR1-JUL) and completed, which advances the schedule to 2026-10-28 (D8), and the October task is generated (D6), so its code becomes `TASK-SCHED-ASSET-U-SMP-0801-BR1-AC-2026-10-28` instead of TASK-DEMO-AC-SMP-BR1-OCT. The Katipunan Bedroom 2 task (TASK-DEMO-AC-KTP-BR2-OCT, due 2026-10-12) is created by hand. The July task's completed_at is the seed's run time, not 2026-07-30 15:00 +08, because the complete takes no completion time (D8). | ADR0026 D5 (superseded in part above); demo maintenance SQL |
| D14 | No migration, no contract change | The schema holds every column the writes need (no completer, note or cost column is required by D8), and the published contract already declares the paths, bodies, statuses, Problem codes and MutationResult the routes return. The wire-visible choices (the generated task code, the 409 and 422 answers, the advance on completion) are recorded here and in app/README.md, as ADR0027 did. | AGENTS.md prohibited 2 and 3; ADR0027 D1 (precedent) |

## Open items

- Completion carries no note, cost or completion time: the contract's complete
  takes no body and migration 010 has no column for them. A back-dated
  completion (work done earlier than it is recorded) cannot be entered. A
  repair cost belongs to the damage report repair (FR-015, UC-07: "A task
  that discovers damage creates a report, not a second repair-cost row").
- The next due date advances from the completed task's due date (D8), so the
  cadence keeps its dates when a task is completed late. No document says
  whether the next due date should instead run from the completion date.
- Only a task due on or after the schedule's next due date advances it (D8).
  No document says what completing an older task should do.
- Generation is one task per call at the current next due date (D6); no
  document gives a look-ahead horizon, a batch size or a scheduler. UC-07
  names the scheduler as an internal worker, which is not built, so tasks are
  generated on request only.
- A second generate before the task is completed is 409 (D6). UC-07 says a
  replayed generation does not add duplicates without saying whether a
  generation under a new key should be 409 or a zero-write existing result;
  wire-rules.md publishes the zero-write existing result for billing cycles
  only, so the 1.1.0 duplicate rule is applied.
- The generated task code format (D6) is a choice; no document fixes it. A
  hand-made task that takes the code blocks generation for that date with 409.
- Schedules on retired assets (D4) and hand-made tasks on inactive schedules
  (D7) are not refused, because the schema allows them; generation on an
  inactive schedule is refused (D6). No document says whether a retired
  asset's schedules should be deactivated.
- A patch never re-dates existing tasks (D5); a patch that moves the next due
  date back onto a date that already has a task makes the next generate 409.
- No task edit, cancel or reopen: tasks are append-only (retain_tasks) and a
  done task never changes (lintel_guard_task); no route corrects a wrong
  due date or a mistaken completion.
- The maintenance writes have no per-route rate bucket (D12).
- The web dashboard lists pending tasks but has no complete, generate or
  schedule screen; the UI is not part of this decision.
- wire-rules.md does not yet spell out D6, D7 and D8; a later contract minor
  version may publish them without any path, field, schema or Problem code
  change.

## Consequences

No migration and no contract change. The app/care PRs build the routes with
tests on real PostgreSQL 16 for each route's success, the same-key replay,
404 scope, role 403, wire 400, each 409 and 422 above, concurrent completes
and generates, rollback and the audit rows, and move the demo seed to the
routes (D13). The golden numbers and the fixtures in db/seeds do not change.

Sources: CK's request and delegation (2026-10-19); contracts/openapi.yaml
(the five operations, CreateMaintenanceSchedule, PatchMaintenanceSchedule,
CreateMaintenanceTask, MutationResult); contracts/routes.json;
contracts/wire-rules.md; docs/01-requirements/prd.md (FR-014, AC-D5);
docs/01-requirements/business-rules.md (BR-MNT-02, BR-AUTH-16);
docs/01-requirements/use-cases.md (UC-07); docs/01-requirements/rtm.md
(FR-014, AC-D5, CF-06); docs/02-data/schema-rulings.md (SR-27, SR-28,
SR-31); docs/02-data/data-dictionary.md (T24, T25);
docs/02-data/constraints-index.md; db/migrations/007_assets.sql and
010_maintenance.sql; app/demo/seed-demo.ts; app/care/
inspection-maintenance-routes.ts; docs/decisions/0020, 0024, 0026 and 0027;
app/README.md.

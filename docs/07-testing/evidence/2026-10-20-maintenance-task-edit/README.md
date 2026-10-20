# Maintenance task edit, cancel and reopen (ADR0031) - evidence

Date: 2026-10-20. Decided by Hark under delegation from CK (ADR0031). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; the local CI results are posted on each PR.

## Contract 1.11.0 and migration 020

Three operations, staff only on the asset's property, with Origin, CSRF and
the Idempotency-Key replay, each answering 200 MutationResult UPDATED:
`PATCH /v1/maintenance-tasks/{taskCode}` (PatchMaintenanceTask, dueDate
only), `POST /v1/maintenance-tasks/{taskCode}/cancel` (CancelMaintenanceTask,
a required reason) and `POST /v1/maintenance-tasks/{taskCode}/reopen`
(ReopenMaintenanceTask, a required reason). TaskStatus adds cancelled;
MaintenanceTask gains the required nullable cancelledAt and cancelReason.
wire-rules.md gains "Rulings applied in 1.11.0" (ADR0031 D3 to D12).

Migration 020 adds maintenance_task.cancelled_at and cancel_reason (both
nullable, NULL on every existing row), widens ck_maintenance_task_status to
pending, done and cancelled, adds ck_maintenance_task_cancel (a cancelled
task has a time and a non-blank reason; any other task has neither) and
replaces lintel_guard_task: a task's identity (code, schedule, asset,
creation time) never changes and is checked first (55000); a done or a
cancelled task may only return to pending with the same due date; a status
change keeps the due date. The reverse header restores the migration 010
guard body as SQL, so the explicit reverse chain runs through 020.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The 1.11.0 contract regressions against the 1.10.0 YAML and Zod: 2 failed, 40 passed of 42 (TC-NFR-API-001-CONTRACT-14 and TC-FR-014-CONTRACT-03, both new). |
| [contract-green.txt](contract-green.txt) | Local CI job contracts on 1dbc1c7: the checker (153 schemas, 111 authored method and path pairs, no drift), 42 of 42 regressions and the strict typecheck pass. |
| [db-red-before.txt](db-red-before.txt) | TC-FR-014-PG16-01..03 on a database migrated to 019: PG16-02 and PG16-03 fail (no cancel columns; the 010 guard refuses the reopen and allows no due date change). |
| [database.txt](database.txt) | Local CI job database on 1dbc1c7: migrate 001 to 020, the four seeds, verify core and care, the adapter (6) and contract (2) tests, the Drizzle mirror typecheck and check; all pass. |
| [db-behavior.txt](db-behavior.txt) | Local CI job behavior on 1dbc1c7: the native PostgreSQL 16 suite, 49 tests OK (1 skipped: the live URL case, which needs DATABASE_URL_UNPOOLED and is skipped in this job), with TC-FR-014-PG16-02, -03 and the reverse chain TC-FR-006-PG16-03. |

### What the first local run found, and the fix

The first full local run of this branch (head e852ced) failed the behavior
job on two tests, and both were real:

- TC-FR-006-PG16-03 (the explicit reverse chain) failed with SQLSTATE 42601:
  migration 020's first DOWN line was a note in brackets, not SQL. It now
  restores the migration 010 lintel_guard_task body.
- TC-FR-014-PG16-03 expected 55000 when a task is moved to another asset and
  got 23514: the guard checked the schedule's asset before the task's
  identity. The identity check now runs first, so any change of code,
  schedule, asset or creation time is the retained-identity refusal.

The same run failed the app job on TC-NFR-API-001-APP-01, which counted 108
contract routes; 1.11.0 publishes 111, and the test now says so. Fixed in
67794fa. Neither failure came from the load or the local psql timeout shim.

## App and web kept on the contract

So that every response matches 1.11.0 on this PR, the two task reads in
app/care/inspection-maintenance-routes.ts return cancelledAt and cancelReason,
and the web contract types are regenerated (a cancelled task reads
"Cancelled" in the list). The three routes are in the contract and answer
404 until the app PR mounts them, as for every unbuilt contract pair.

| File | What it shows |
|---|---|
| [app-suite.txt](app-suite.txt) | Local CI job app on 1dbc1c7: typecheck and the whole suite on a 001_core1205 template, 39 files and 248 tests pass. |
| [web-tests.txt](web-tests.txt) | Local CI job web on f6fe4a5: contract types in sync, typecheck, 22 files and 171 tests pass, production build. Run with vitest `--maxWorkers=1`: on the loaded shared sandbox the default pool timed out two tests waiting for a worker; no test or timeout changed. |
| [a11y.txt](a11y.txt) | Local CI job a11y on f6fe4a5: the axe scan over the seeded app, 89 scans and 9 keyboard checks, 0 failing. |

1dbc1c7 and the head that adds this evidence differ only in docs/07-testing/evidence/; the
database and behavior jobs ran with db/pg.py's fixed 30 s psql timeout raised through a local
PYTHONPATH shim (shared disk contention in the sandbox), with no test change.

No review, approval or sign-off is recorded by this evidence.

## Task edit, cancel and reopen routes (app/)

ADR0031 D4 to D12 in app/care/maintenance-write-routes.ts, on the same
guards, property scope (re-checked before a replay, 404) and replay store as
the ADR0028 writes, locking only the task row FOR UPDATE: the edit moves a
pending task's due date (a done or cancelled task 422 rule FR-014; an
unchanged date 400; a date the schedule already has a task for 409
DUPLICATE_RESOURCE naming dueDate, also when a concurrent write takes it
first, 23505); cancel needs a non-blank reason and a pending task; reopen
needs a reason and a done or cancelled task and returns it to pending on the
same date; neither cancel nor reopen changes the schedule; complete refuses a
cancelled task (D6). Audit TASK_UPDATE, TASK_CANCEL and TASK_REOPEN. Tests in
app/tests/maintenance-task-edit.test.ts (TC-FR-014-APP-37..44).

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The eight cases against the contract head's app/care/maintenance-write-routes.ts (no task edit, cancel or reopen route): 8 of 8 fail. |
| [app-green.txt](app-green.txt) | The same file on the ADR0031 routes: 8 of 8 pass. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Seventeen source mutations, each applied alone, against tests/maintenance-task-edit.test.ts and tests/maintenance-task-writes.test.ts: 16 killed, 1 survives (M3, removing the schedule date check before the update, an equivalent mutant: the unique key (schedule_id, due_date) raises 23505, which maps to the same 409 naming dueDate with nothing written; M4 removes the mapping too and is killed). |
| [app-suite-routes.txt](app-suite-routes.txt) | Local CI job app on aea4fab: the app typecheck and the whole suite on a 001_core1205 template, 40 files and 256 tests pass. |

The first full run with the new file found one order dependence, not a
defect of the routes: TC-FR-014-APP-33 (ADR0028) read every TASK_GENERATE
audit row in the suite's shared database, so a generate in
tests/maintenance-task-edit.test.ts (APP-39) counted when that file ran
first. APP-33 now reads its own schedule's rows only (aea4fab); no
assertion changed otherwise. Two later attempts were stopped by the sandbox
(PostgreSQL went down with the machine, then the kernel killed the vitest
worker for memory); the run above is the next one.

No review, approval or sign-off is recorded by this evidence.

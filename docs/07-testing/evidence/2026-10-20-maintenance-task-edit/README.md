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
| [contract-green.txt](contract-green.txt) | Local CI job contracts: the checker (153 schemas, 111 authored method and path pairs, no drift), 42 of 42 regressions and the strict typecheck pass. |
| [db-red-before.txt](db-red-before.txt) | TC-FR-014-PG16-01..03 on a database migrated to 019: PG16-02 and PG16-03 fail (no cancel columns; the 010 guard refuses the reopen and allows no due date change). |
| [database.txt](database.txt) | Local CI job database: migrate 001 to 020, the four seeds, verify core and care, the adapter and contract tests, the Drizzle mirror typecheck and check. |
| [db-behavior.txt](db-behavior.txt) | Local CI job behavior: the native PostgreSQL 16 suite with TC-FR-014-PG16-02, -03 and the reverse chain TC-FR-006-PG16-03. |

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
| [app-suite.txt](app-suite.txt) | Local CI job app: typecheck and the whole suite on a 001_core1205 template. |
| [web-tests.txt](web-tests.txt) | Local CI job web: contract types in sync, typecheck, the suite and the production build. |
| [a11y.txt](a11y.txt) | Local CI job a11y: the axe scan over the seeded app. |

No review, approval or sign-off is recorded by this evidence.

# Maintenance task overdue on the Asia/Manila calendar date (ADR0036) - evidence

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0036). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container), server TimeZone
Etc/UTC. Each part lands in its own PR; the local CI comment on each PR head
is the record of the CI run.

## Contract 1.16.0

Finding: on main b3c1f40, wire-rules.md (Rulings applied in 1.11.0, Task
reads) publishes that a task's overdue is "pending and due before the database
current_date", and the 1.15.0 Agreement sentence keeps maintenance task
overdue on the database current_date, while the bill status, the past-due rule
and the billing-run guard use `(now() AT TIME ZONE 'Asia/Manila')::date`.

Change: wire-rules.md "Rulings applied in 1.16.0" publishes the task overdue
on the Asia/Manila date (pending and due_date before it; due today not
overdue, due yesterday overdue at every hour; done or cancelled never
overdue) and that current stays keep current_date (ADR0036 D5); the 1.11.0
Task reads and 1.15.0 Agreement sentences are corrected. No path, field,
schema, enum value or Problem code changes, so the generated web contract
types are unchanged. No migration: no view, function or trigger derives the
task flag, so migration 023 is not used.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | the 1.16.0 contract tests added on head 8fb119b before the contract change (contract 1.15.0): TC-NFR-API-001-CONTRACT-19 fails (`expected '1.15.0' to be '1.16.0'`), 51 pass; TC-FR-014-CONTRACT-04 passes before and after because it pins the unchanged wire shape |

After the change the contract suite passes 52 of 52 with 154 schemas and 112
method/path pairs (local CI comment on the PR).

## App: the task read on the Asia/Manila date (TC-FR-014-APP-45, TC-FR-014-APP-46)

Change: `GET /v1/maintenance-tasks` computes MaintenanceTask.overdue as
`x.status = 'pending' AND x.due_date < ((now()) AT TIME ZONE 'Asia/Manila')::date`
(the shared manilaDate helper of app/rent/history-routes.ts) instead of
`x.due_date < current_date` (app/care/inspection-maintenance-routes.ts). No
other route, SQL, migration or web file changes. The two cases read through
the normal app connection and through each app connection whose session time
zone puts current_date on another day than Manila at the hour of the run
(UTC before 08:00 Manila, UTC-12 before 20:00, UTC+14 from 18:00). The
TC-FR-014-APP-21 fixtures now take their dates from the Manila date, so that
case does not depend on the hour either.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | `app/tests/maintenance-task-overdue-manila.test.ts` on head eaecfdf (route still on current_date), run at 14:30 Asia/Manila on 2026-10-21 with server TimeZone Etc/UTC: both cases fail on the UTC-12 connection (session date 2026-10-20, Manila 2026-10-21): the pending task due 2026-10-20 reads not overdue, and no overdue task day matches the overdue bill's due date |

With the route change the app suite on this PR's head is the record (local CI
comment on the PR).

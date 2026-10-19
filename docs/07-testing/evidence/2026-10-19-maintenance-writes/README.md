# Maintenance writes (ADR0028) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK (ADR0028). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). GitHub Actions
could not start jobs while this work was done (the account's included minutes
are used up), so the CI jobs were run locally with their own commands; the PR
comments record those runs. No migration and no contract change: migration
010 already holds every column the writes need and the published contract
already declares the paths, bodies, statuses, Problem codes and
MutationResult.

## ADR0028 (docs/decisions)

docs/decisions/0028-maintenance-writes.md, its index row, the change-log row
and the ADR0026 status note. `python3 scripts/check_baseline.py` passes and
the 10 validator tests pass (the CI docs job).

## Task create and complete (app/)

`POST /v1/maintenance-tasks` and `POST /v1/maintenance-tasks/{taskCode}/complete`
in app/care/maintenance-write-routes.ts, mounted from core/app.ts. Tests in
app/tests/maintenance-task-writes.test.ts (TC-FR-014-APP-23..29; fixture
prefix MWT). The template database is migrated through 018 with seed
001_core1205.

| File | What it shows |
|---|---|
| [tasks-red-before.txt](tasks-red-before.txt) | The seven cases with the routes not mounted: every call is 404, 7 of 7 fail. |
| [tasks-green.txt](tasks-green.txt) | 7 of 7 pass with the routes. |
| [tasks-mutation-controls.txt](tasks-mutation-controls.txt) | Seven mutations of the routes, each killed by at least one case: no task row lock, the advance from the schedule's next due date, the advance on every completion, no scope re-check before a replay, no 9999-12-31 bound, the schedule's asset left to the trigger, a taken due date reported as a taken code. |
| [tasks-suite.txt](tasks-suite.txt) | The full app suite on the same template. |
| [tasks-typecheck.txt](tasks-typecheck.txt) | `tsc --noEmit` on app/. |

What the cases cover: a schedule-linked and an ad-hoc task created (201, the
read with derived overdue, the audit row, the replay with X-Idempotent-Replay
and KEY_REUSE); the create refusals (404 scope for the asset and the schedule,
400 for a schedule of another asset, 409 naming taskCode and dueDate, the
tenant 403, the wire 400/401/403 answers) writing nothing; the complete of the
task due on the schedule's next due date (200, done with completed_at, the
2026-07-30 + 90 = 2026-10-28 advance, the audit row with the next due date
before and after, the replay, the scope re-check before a replay); the advance
rule (an earlier task, a task made ahead, an ad-hoc task, an inactive
schedule, the 9999-12-31 bound); the complete refusals (a done task 422 rule
FR-014, 404 scope, tenant 403, wire answers); two concurrent completes with the
first held after its update (one 200, one 422, one audit row, one advance); a
failure after the task update rolling every row back.

## Schedule create, patch and generate, and the demo seed (app/)

`POST /v1/maintenance-schedules`, `PATCH /v1/maintenance-schedules/{scheduleCode}`
and `POST /v1/maintenance-schedules/{scheduleCode}/generate` in the same
file. Tests in app/tests/maintenance-schedule-writes.test.ts
(TC-FR-014-APP-30..36; fixture prefix MWS). The demo seed writes its schedules
and tasks through the five routes (ADR0028 D13).

| File | What it shows |
|---|---|
| [schedules-red-before.txt](schedules-red-before.txt) | The seven cases with only the task routes built: every schedule call is 404, 7 of 7 fail. |
| [schedules-green.txt](schedules-green.txt) | 7 of 7 pass with the schedule routes. |
| [schedules-mutation-controls.txt](schedules-mutation-controls.txt) | Six mutations, each killed: no schedule lock before the generate checks, generate on an inactive schedule, generate also advancing the schedule, a no-change patch accepted, no scope re-check before a replay, a taken generated code reported as a taken due date. |
| [schedules-suite.txt](schedules-suite.txt) | The full app suite on the same template. |
| [schedules-typecheck.txt](schedules-typecheck.txt) | `tsc --noEmit` on app/. |
| [demo-seed-parity.txt](demo-seed-parity.txt) | The demo seed of main (maintenance SQL) and of this branch (the routes), each on a fresh database: schedules, due dates, statuses, next due dates, bills and counts are identical; the generated October task code, the July completion time and the audit rows differ as ADR0028 D13 says. |

What the cases cover: a schedule created (201, the read, no task generated,
the audit row, the replay and KEY_REUSE; a second schedule on the asset, a past
date and a retired asset accepted) and refused (404 scope, 409 naming
scheduleCode, tenant 403, wire 400/403); a patch of each field (200,
updated_at, the audit before and after, tasks not re-dated, reactivation, a
no-change or empty patch 400, 404 scope, tenant 403, the replay); generate
(200 with resultId TASK-<scheduleCode>-<date>, the schedule unchanged, the
audit row, the replay, generate then complete then generate walking the
cadence, a retired asset's schedule); the generate refusals (a second
generate, a hand-made task on the date and a taken code 409 naming
scheduleCode, an inactive schedule 422 rule FR-014, 404, 403, wire answers);
two concurrent generates with the first held after its insert (one 200, one
409, one audit row) and a generate that meets an uncommitted deactivation
(waits, then 422); a generate failing after its insert rolling back; and the
404 on replays of committed create, patch and generate keys after the grant
goes.

Not covered here: the web (the dashboard lists pending tasks but has no
complete, generate or schedule screen) and the docker compose smoke test (no
Docker in the sandbox; the compose stack runs `seed:demo`, which now uses the
routes, and the same seed was run outside Docker, see demo-seed-parity.txt).

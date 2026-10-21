# ADR0036 - Maintenance Task Overdue on the Asia/Manila Calendar Date

Status: Accepted 2026-10-21 (decided by Hark under delegation from CK
2026-10-21). CK asked that a maintenance task's derived overdue flag turn over
on the Asia/Manila calendar date, as the bill status does since ADR0035, so
the two "overdue" readings on the staff screens change on the same day. CK
delegated the ruling to Hark with the instruction that no business rule is
invented: where the requirements, business rules, schema rulings, applied DDL,
the published contract or an accepted ADR already decide a point, this ADR
follows it and names the source; where they are silent, it takes the narrowest
reading and lists the point under Open items. No independent review is
recorded by this ADR.

Supersedes: nothing outright. It closes the maintenance half of the first
ADR0035 open item ("a maintenance task is overdue when pending and due before
current_date ... Whether they should also turn over at Manila midnight needs
its own ruling") and replaces, for the day of "now" only, the words "the
database current_date" in ADR0028 (Context, the built reads) and ADR0031 D9
("overdue stays the FR-014 formula (pending and due before current_date)").
Every other ruling in ADR0028 and ADR0031 stays in force: a task is overdue
only while pending, so a done or cancelled task is never overdue, and overdue
is derived on read and never stored. The current-stay half of the ADR0035
open item is ruled out of scope here (D5) and stays open.

## Context

What already decides these points:

- FR-014 and BR-MNT-02: "overdue surfaced as due_date < now AND status =
  pending, never stored". AC-D5: "Task generated from schedule; overdue
  surfaced (due_date < now AND status = pending), never stored; next-due
  retained." SR-28: "overdue stays derived." The rule names "now" and a due
  date; it does not name a time zone.
- maintenance_task.due_date is a calendar date (migration 010;
  data-dictionary.md). No view, function or trigger derives overdue: the
  migrations hold no overdue column or expression, and lintel_guard_task
  (migration 020) reads no date of "now".
- The one derivation of the flag is the task read in
  app/care/inspection-maintenance-routes.ts (GET /v1/maintenance-tasks):
  "(x.status = 'pending' AND x.due_date < current_date) AS overdue".
  app/README.md states the same predicate: "A task's overdue is computed as
  status pending and due_date before the database current_date (FR-014 AC-D5
  says due_date < now; a task due today is not yet overdue ...)". current_date
  is the date in the database session's TimeZone setting, so the same instant
  reads a different day on a server set to UTC than in Manila: between 00:00
  and 08:00 Asia/Manila a UTC session is still on the previous day, so a
  pending task due yesterday (Manila) reads not overdue.
- ADR0020 D2: "the property operates in Manila". ADR0030 D9 (bill past due),
  ADR0032 D1 (billing-run date guard) and ADR0035 D1 (derived bill status)
  compare "now" with a date as (now() AT TIME ZONE 'Asia/Manila')::date, so the
  day turns over at Asia/Manila midnight whatever the server's time zone. The
  application already has the expression as manilaDate in
  app/rent/history-routes.ts. The web shows dates in Asia/Manila.
- Contract 1.15.0, wire-rules.md (Rulings applied in 1.11.0, Task reads):
  "overdue stays pending and due before the database current_date, so a
  cancelled task is never overdue." Rulings applied in 1.15.0, Agreement:
  "Maintenance task overdue and current stays are not bill status and keep
  the database current_date". The task clock is therefore published wire
  behavior, and changing it is a contract change in its own PR
  (CONTRIBUTING.md section 6; AGENTS.md prohibited 3).
- Who reads the flag: MaintenanceTask.overdue appears in exactly one response,
  GET /v1/maintenance-tasks (MaintenanceTaskPage; contracts/openapi.yaml). The
  task writes (create, complete, generate, patch, cancel, reopen) answer with
  the Write envelope, not a MaintenanceTask. The web does not compute the flag:
  the task list and its summary line (web/src/pages/Maintenance.tsx,
  web/src/lib/maintenance.ts) and the dashboard's maintenance card
  (web/src/pages/Dashboard.tsx) show the server's overdue as sent.
  GET /v1/dashboard/summary pendingMaintenanceTasks counts pending tasks and
  reads no date. db/verify/001_core.sql checks the demo task against the fixed
  date 2026-09-30, not the clock.
- Current stays: ADR0020 D1 defines a current stay as "a tenancy with status
  active whose stay contains the database current_date (the migration 011/012
  capacity-guard predicate)". The predicate is DDL: lintel_guard_room
  (migration 011, replaced in migration 012) refuses lowering a room's
  capacity below its current stays, which it selects with
  "t.status='active' AND t.stay@>current_date" (SQLSTATE 23514). The application
  reads copy it on purpose so that availability agrees with the guard
  (app/rent/space-routes.ts: "the guard in migrations 011/012 uses (status
  'active' AND stay @> current_date"; its CURRENT and room occupancy
  predicates), and the same predicate picks the occupants on the dashboard
  (app/care/dashboard-routes.ts) and the tenant's current stay for a damage
  report (app/care/report-writes.ts).

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | The day of "now" for a task | Wherever a maintenance task's overdue flag compares "now" with the task's due date, "now" is the Asia/Manila calendar date of the read, (now() AT TIME ZONE 'Asia/Manila')::date, never the database session's current_date. The day turns over at Asia/Manila midnight whatever the server's or the session's time zone. | FR-014, AC-D5 (due_date < now); ADR0020 D2 (the property operates in Manila); ADR0030 D9; ADR0032 D1; ADR0035 D1 |
| D2 | The predicate | overdue = status pending AND due_date < (now() AT TIME ZONE 'Asia/Manila')::date. A pending task due today (Manila) is not overdue and a pending task due yesterday (Manila) is overdue, at every hour and in every session time zone. A done or cancelled task is never overdue (ADR0031 D9). Nothing else in the formula changes, and the flag stays derived on read, never stored. | FR-014; AC-D5; SR-28; ADR0028; ADR0031 D9 |
| D3 | Which reads change | Exactly one read computes the flag, so exactly one changes: GET /v1/maintenance-tasks, the overdue field of each MaintenanceTask (app/care/inspection-maintenance-routes.ts). The screens that show that flag follow it with no web change: the /maintenance task list (the Overdue word on a row and the "past the due date" count in its summary) and the dashboard's maintenance card (its "past the due date" line and the Overdue word on each pending task). No other route, view, function, trigger or migration reads a task's overdue; the task writes, the schedules, the recurring flags, pendingMaintenanceTasks and db/verify are unchanged. No migration is needed (no DDL derives the flag), so migration 023 is not used by this record. | openapi.yaml (MaintenanceTask appears only in MaintenanceTaskPage); the Context above |
| D4 | Wire | The meaning of MaintenanceTask.overdue changes for the hours when the session date and the Asia/Manila date differ, so the change is published as contract minor version 1.16.0 in its own PR: wire-rules.md Task reads states the Asia/Manila date, and the 1.15.0 Agreement sentence that says maintenance task overdue keeps the database current_date is corrected. No path, field, schema, enum value or Problem code is added or removed. | wire-rules.md (Rulings applied in 1.11.0, Task reads; Rulings applied in 1.15.0, Agreement); CONTRIBUTING.md section 6; AGENTS.md prohibited 3 |
| D5 | Current stays: out of scope | The current-stay predicate (status active and stay containing the database current_date) is not changed by this record. Reasons: it is enforced in DDL by lintel_guard_room (the room capacity guard), so moving it to the Manila date needs a migration that replaces the guard function together with every application read that copies it (space availability and room occupancy, dashboard occupants, the tenant's current stay for a damage report), or the reads and the capacity guard would disagree on who is current, which is exactly what ADR0020 D1 rules out; it changes which stays count against a room's capacity, a write-time refusal, not only a displayed flag; and it is not a maintenance rule, which is what CK asked to align. It needs its own ruling and stays an open item. | ADR0020 D1; migrations 011 and 012 (lintel_guard_room); app/rent/space-routes.ts; ADR0035 open items |
| D6 | Requirement trace | FR-014 (AC-D5, BR-MNT-02) for the task read. No new requirement ID and no new business rule: FR-014 already defines overdue, and this record only fixes which calendar day "now" is. | docs/01-requirements/rtm.md FR-014 |

## Open items

- Current stays keep the database current_date (D5): ADR0020 D1, the
  migration 011/012 capacity guard (lintel_guard_room), the space and room
  availability reads (app/rent/space-routes.ts), the dashboard occupants
  (app/care/dashboard-routes.ts) and the tenant's current stay for a damage
  report (app/care/report-writes.ts). Whether a stay turns current at Manila
  midnight needs its own ruling, and moving it is a migration plus those reads
  in one change.
- The ADR0035 open item on setting the session TimeZone to Asia/Manila on
  every connection is unchanged and not made here.
- No reminder or notification for overdue tasks is built; when one is, it
  should take the flag from the task read, not compute its own day.
- The data dictionary has no task-overdue entry to update (overdue is not a
  column). The RTM row and the test cases are updated by the contract and app
  PRs, not by this record.

## RTM and change log

- docs/00-pm/change-log.md gains one Scope row for this record (this PR) and
  one Contract row for contract 1.16.0 (the contract PR).
- docs/01-requirements/rtm.md: the FR-014 row gains the contract regression
  (contract PR) and the app tests that pin the flag at the Manila boundary (app
  PR). The test IDs are given in those PRs.

## Consequences

- For the hours each day when the session date and the Asia/Manila date
  differ (00:00 to 08:00 Asia/Manila on a UTC server), a pending task due on
  the previous Manila day now reads overdue instead of not overdue. On a
  session whose date is already the next day (a time zone east of Manila), a
  pending task due today (Manila) no longer reads overdue early. At every
  other hour nothing changes; on a server whose session time zone is already
  Asia/Manila nothing changes at all.
- A task's overdue and a bill's overdue status and past-due test turn over on
  the same Asia/Manila day at every hour, so the dashboard's maintenance line
  and its billing figures agree on what "past due" means.
- No stored value, fixture, golden number or demo seed changes, and no
  migration is added.
- Three PRs follow this record, in order: this record; the contract PR
  (contract 1.16.0: wire-rules.md Task reads, the 1.15.0 Agreement sentence,
  the version lines and histories, and a contract regression); the app PR (the
  task read on the Manila date, red-before tests that fail on the
  current_date predicate, app/README.md, the CHANGELOG line, test cases and
  RTM rows). No web change: the web shows the flag the server sends.

Sources: CK's request and delegation (2026-10-21);
docs/01-requirements/prd.md (FR-014, AC-D5); docs/01-requirements/rtm.md
(FR-014); db/migrations/010, 011, 012 and 020; contracts/openapi.yaml
(MaintenanceTask, MaintenanceTaskPage); contracts/wire-rules.md (Rulings
applied in 1.11.0 and 1.15.0); app/care/inspection-maintenance-routes.ts;
app/rent/space-routes.ts; app/rent/history-routes.ts (manilaDate);
app/care/dashboard-routes.ts; app/care/report-writes.ts; app/README.md;
web/src/pages/Maintenance.tsx, web/src/pages/Dashboard.tsx,
web/src/lib/maintenance.ts; docs/decisions/0020, 0028, 0030, 0031, 0032 and
0035.

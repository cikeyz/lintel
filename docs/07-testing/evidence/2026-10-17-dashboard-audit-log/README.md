# Dashboard and Audit-Log Read Evidence - 2026-10-17

Branch feat/dashboard-audit-log from main 879a14f. Debian 13 aarch64, Node 22,
PostgreSQL 16.15 (PGDG apt) on a local port; the app suite clones a template
built with migrations 001 to 015 and seed 001_core1205, as the CI app job does.
Values are synthetic. No secret, cookie, token, password or connection string
is recorded.

## Routes

- `GET /v1/dashboard/summary?propertyCode=` (FR-016, contract Dashboard and
  DashboardQuery; wire-rules.md: propertyCode required, current grant scope
  applied). Admin any property, landlord a current grant; ungranted or unknown
  is the same 404; tenant 403.
- `GET /v1/audit-log` (FR-006, FR-008, contract AuditEntryPage and AuditQuery;
  admin only). Offset pages in creation order (created_at, id) with Link and
  X-Total-Count; entries carry only AuditEntry fields (no session id, actor
  role or IP fingerprint).

## Choices recorded in app/README.md

- Audit from/to are instants (date-times with an offset) compared half-open
  [from, to); from later than to is 400 INVALID_INPUT on to; equal bounds are
  an empty page.
- restrictedSpaces counts rooms and bed spaces whose own restriction_state is
  restricted; a clear bed under a restricted room is not counted again.
- Occupancy per unit: capacity is the sum of room capacities, occupants count
  current stays (status active, stay containing the database current_date) at
  every grain. pendingInspections counts inspections with status pending of
  the property's tenancies; pendingMaintenanceTasks counts pending tasks on the
  property's assets, overdue or not.
- Gap: audit rows written by database triggers (ASSIGN, MOVE_OUT, RESTRICT,
  CLEAR and others) store the private numeric row id in target_id (and
  report_id in meta); the read returns them as stored in targetCode and meta.
  No document maps them to public codes.

## Files

| File | Observation |
|---|---|
| [app-green.txt](app-green.txt) | dashboard-audit.test.ts and http-core.test.ts: 18 cases pass |
| [app-red-before.txt](app-red-before.txt) | The same tests with main's app.ts (routes not mounted): 6 fail (the five new cases and the updated TC-FR-008-APP-13), 12 pass |
| [mutations.json](mutations.json) | Nine mutation controls, all killed |
| [app-suite.txt](app-suite.txt) | Full app suite in six shards: 29 files, 173 cases pass |
| [typecheck.txt](typecheck.txt) | Strict tsc exit 0 |

## Test IDs

- TC-FR-016-APP-01 (new): units in creation order with capacity and current
  occupants (ended and future stays excluded), pending inspections and tasks,
  restricted count by own state.
- TC-FR-016-APP-02 (new): ungranted and unknown the same 404, missing
  propertyCode 400, tenant 403, signed out 401, admin any property.
- TC-FR-006-APP-08 (new): paging, order, Link and X-Total-Count, entry fields,
  landlord and tenant 403.
- TC-FR-006-APP-09 (new): half-open instants with offsets, from > to 400 on to,
  equal bounds empty, bound without offset 400, invalid actorId 400.
- TC-FR-006-APP-10 (new): a trigger-written ASSIGN row is returned as stored
  (system actor, property, numeric target id).
- TC-FR-008-APP-13 (updated): the admin-only guard is now exercised on the real
  audit-log route (200 for admin) instead of a test-only 204 stub.

## Mutation controls

| Mutation | Killed by |
|---|---|
| D1 count clear beds under a restricted room | FR-016-APP-01 |
| D2 occupants ignore stay dates | FR-016-APP-01 |
| D3 pending tasks include done | FR-016-APP-01 |
| D4 drop the grant predicate | FR-016-APP-02 |
| A1 to inclusive | FR-006-APP-09 |
| A2 from exclusive | FR-006-APP-09 |
| A3 no from > to check | FR-006-APP-09 |
| A4 newest first | FR-006-APP-08, -09 |
| A5 extra actorRole field | FR-006-APP-08, -09, -10 |

Each mutation ran in a fresh `git archive` export of the branch commit. An
earlier in-place runner (git checkout between mutations in one worktree) gave
results from a previous mutation in some runs; those results were discarded
and every control above, and the credit forward controls, were re-run on
fresh exports with the results shown.

## Limits

No web screen reads these routes yet. No independent review is recorded.

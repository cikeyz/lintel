# Upkeep Damage Workflow Evidence - 2026-10-17

Branch feat/ck-upkeep-damage-workflow from feat/ck-upkeep-asset-writes (PR
#26) and main 9adf87e. Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15
from the PGDG apt repository on a local loopback port; the suite clones a
local migrated core1205 template. The sandbox CPU was shared, so the suite ran
in three Vitest batches (same template, a fresh clone each). Values are
synthetic. No secret, cookie, token or connection string is recorded. Later
main merges are covered by CI on the PR head.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; three Vitest verbose batches: 17 files, 114 cases pass (47 + 38 + 29), including TC-FR-010-APP-05..09, TC-FR-011-APP-01..02 and TC-FR-015-APP-02 |
| [old-code-failures.txt](old-code-failures.txt) | The 8 new cases with the damage workflow routes unmounted (as on main): all 8 fail with 404 |
| [mutation-controls.txt](mutation-controls.txt) | Six mutations each fail at least one new case: tenant stay-space check removed; service transition table bypassed (wrong rule, double transition); report row lock dropped (a held-lock race then applies twice); verification of a non-REPORTED report allowed; a tenant without a stay naming any tenancy; guard SQLSTATE mapping removed (500 instead of 422). Two equivalent mutants (REPAIRED repair check, existing-damage baseline check) survive because lintel_guard_report gives the same 422 |

## Coverage and limits

GET /v1/report-context for a tenant with a current stay (codes, applicable
non-retired assets, every category) and 404 for staff, a tenant with no stay
and a tenant whose only stay is past. POST /v1/damage-reports by a tenant
(server-supplied reporter and stay; room, bed, stay, retired or foreign asset,
other property, unknown category and evidence refs are 404; verification
fields 400; missing reportCode 400) and by staff (scope 404 before ancestry 400
and duplicate 409). Verification into all four classifications with verifier
and time, the chargeable classes against the performed move-in baseline, and
the 422/400/404 refusals. Transitions through VERIFIED, FOR_REPAIR, REPAIRED
and CLOSED, closure by resolution note, the 422 FR-010 refusals, and a
held-lock race that applies once. Repairs with centavo cost, replay and
refusals. Not covered: verified charges, restrictions and clearances,
inspections completion, maintenance, evidence upload/read, and UAT. No review,
approval or gate is recorded by this evidence.

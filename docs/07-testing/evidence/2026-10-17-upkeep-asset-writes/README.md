# Upkeep Asset, Condition and Category Write Evidence - 2026-10-17

Branch feat/ck-upkeep-asset-writes from main 3900fe6, merged with main 9adf87e (contract 1.2.0, unit and bed-space reads) before the recorded run; later main merges are covered by CI on the PR head. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on a local
loopback port; the suite clones a local migrated core1205 template. Values are
synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 16 files, 106 cases pass, including TC-FR-009-APP-03..06, TC-FR-010-APP-04 and TC-FR-012-APP-02..03 |
| [old-code-failures.txt](old-code-failures.txt) | The 7 new cases run against the main 3900fe6 care-routes.ts (writes not mounted): all 7 fail with 404 |
| [mutation-controls.txt](mutation-controls.txt) | Five mutations, each failing at least one new case: staff predicate dropped from the body unitCode lookup; asset/tenancy ancestry check removed; ON CONFLICT removed from the asset insert (500 instead of 409, also in the race); no-change patch rejection removed; unresolvable evidence refs accepted |

## Coverage and limits

`POST /v1/issue-categories` (admin only; landlord and tenant 403; duplicate
categoryCode 409), `POST /v1/assets` (unit, room and bed legs; a bed without
roomCode takes its own room; every body code 404 out of scope before the 400
ancestry answers and the 409 duplicate; a concurrent duplicate commits one
asset), `PATCH /v1/assets/{assetCode}` (description, retire and restore with
before/after audit; a patch that changes nothing, including the same instant in
another offset, is 400), and `POST /v1/condition-records` (inspection-linked
with the tenancy taken from the inspection, tenancy-linked, ad-hoc; recordedBy
is the caller; the inspection/tenancy and asset/tenancy disagreements are 400;
a performed checklist is 422 rule FR-012; evidence refs 404 because no
evidence store exists). Every success replays as 200 DUPLICATE_IGNORED with no
second row or audit row, and a changed body under the same key is 422
KEY_REUSE. Not covered: damage report filing, verification, transitions and
repairs, inspections, maintenance, evidence upload/read, and UAT. No review,
approval or gate is recorded by this evidence.

# Verified-Charge Write Evidence (ADR0023) - 2026-10-17

ADR0023 (decided by Hark under delegation from CK 2026-10-17) specifies
POST /v1/inspections/{inspectionCode}/verified-charge. This folder collects
the evidence of the PRs that carry it out: migration 017, contract 1.6.0 and
the route. Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG
apt repository on a local port. The native behavior suite ran through a local
stand-in for the isolated test container (docker inspect/exec mapped onto the
local server, scratch databases named lintel_test_*); CI runs the same suite in
the pinned container. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Migration 017 (verified_charge_report)

Branch feat/db-017-verified-charge-report with main 167f592 (ADR0023, PR #56) merged.

| File | Command and observation |
|---|---|
| [db-clean-apply.json](db-clean-apply.json) | `python db/cli.py migrate` on an empty database: 001-017 applied, exit 0 |
| [db-verify-core.json](db-verify-core.json) | After the core and extra seeds: 14 assertions, no mismatch |
| [db-verify-care.json](db-verify-care.json) | After the move-out and transfer seeds: 26 assertions, no mismatch; the 26th (ADR0023) finds the golden charge linked to REPORT-MOVEOUT-01 at position 1, no gap, no foreign link |
| [db-contract-tests.txt](db-contract-tests.txt) | DatabaseContractTests over the URL: 2 pass (36 tables, 318 columns, 79 FKs; catalog names) |
| [db-behavior-tests.txt](db-behavior-tests.txt) | `python -m unittest discover -s db/tests -v`: 42 run, OK, 1 skipped (the live-URL adapter case needs DATABASE_URL_UNPOOLED, which the container run unsets); includes TC-FR-018-PG16-01/02/03 and the explicit reverse chain through 017 (TC-FR-006-PG16-03) |
| [db-drizzle-check.json](db-drizzle-check.json) | `npm --prefix db run typecheck` exit 0; `npm --prefix db run check`: 36 tables, 318 columns, 4 views, 79 FKs, no mismatch |
| [db-document-model.json](db-document-model.json) | `python scripts/check_baseline.py`: passed, 36 tables/318 columns/79 FKs |
| [db-backfill-rehearsal.txt](db-backfill-rehearsal.txt) | Migrations 001-016 with the core and move-out seeds, then 017: the existing golden charge gets its REPORT-MOVEOUT-01 link at position 1 (the backfill; CI applies 017 to an empty schema, where the backfill inserts nothing) |
| [db-app-suite.txt](db-app-suite.txt) | The application suite in one process on a template migrated through 017: 30 files, 178 cases pass |
| [db-failing-on-main.txt](db-failing-on-main.txt) | The three new cases against main 7eba94c: all three fail (verified_charge_report absent, SQLSTATE 42P01) |
| [db-mutation-controls.txt](db-mutation-controls.txt) | Six controls on 017, each killed: M1 guard without the verified check, M2 without the tenant-caused check, M3 without the inspection match, M4 no link trigger, M5 links not append-only, M6 no position guard |

Coverage: TC-FR-018-PG16-01, a charge written by the 003_move_out seed is
linked at position 1 by the link trigger and a seed replay adds no link.
TC-FR-018-PG16-02, as the application role: a second verified tenant-caused
report of the inspection links at position 2; an unverified report and a
verified normal-wear report are refused (23514); the same report twice, a
taken position and report_id at a later position are refused (23505, 23505,
23514 from the position guard, which runs before the key); position 0 is
refused (23514); UPDATE and DELETE are refused (55000, and 42501 for the app
role, which holds SELECT and INSERT only). TC-FR-018-PG16-03: a verified
tenant-caused report of the same tenancy filed outside the move-out inspection
is refused (23514).

## Contract 1.6.0

Branch docs/contract-1.6.0-verified-charge with main 8915afe (migration 017, PR #57) merged.

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | The new regressions against the 1.5.0 files: TC-NFR-API-001-CONTRACT-09 (version, wire-rules phrases) and TC-FR-018-CONTRACT-02 (amount 10,000,001 accepted) fail; 28 pass |
| [contract-tests-green.txt](contract-tests-green.txt) | `npm --prefix contracts test`: 30 pass |
| [contract-check.json](contract-check.json) | `npm --prefix contracts run check`: passed, 150 schemas, 108 pairs |
| [contract-typecheck.txt](contract-typecheck.txt) | `npm --prefix contracts run typecheck`: exit 0 |
| [web-contract-types.txt](web-contract-types.txt) | `npm --prefix web run contract:check`: generated web types in sync (the bound changes no TypeScript type) |
| [contract-app-suite.txt](contract-app-suite.txt) | The application suite in one process on 1.6.0: 30 files, 178 cases pass |

Shape and drift only: no route, PostgreSQL behavior, role or concurrency is
proved by these tests.

## Route (POST /v1/inspections/{inspectionCode}/verified-charge)

Branch feat/care-verified-charge-write with main 67a9eae (contract 1.6.0, PR #58) merged.

| File | Command and observation |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The eight new cases before the route was mounted: all eight fail (every request answers 404) |
| [app-green.txt](app-green.txt) | The new cases and the read cases after the route: 15 pass |
| [app-suite.txt](app-suite.txt) | `npm --prefix app test` in one process, as CI: 31 files, 186 cases pass (178 before, 8 added) |
| [app-typecheck.txt](app-typecheck.txt) | `npm --prefix app run typecheck`: exit 0 |
| [app-mutation-controls.txt](app-mutation-controls.txt) | 15 targeted mutations killed (M1 to M15: each refusal, the result id, the links, the read, evidence refs, repeated codes, the audit); M16 (the duplicate pre-check alone) survives as an equivalent mutant because the lock and the unique key give the same 409 |

Coverage by case: TC-FR-018-APP-23 (success with two reports, the read in
sent order, one canonical damage line, the audit row, replay 200 and
KEY_REUSE 422), APP-24 (sequential duplicate 409 naming inspectionCode;
out-of-scope 404 first), APP-25 (two concurrent posts: 201 and 409, one charge
and one line; the 10,000,000 bound accepted), APP-26 (same 404 for unknown and
out of scope, tenant 403, missing CSRF 403), APP-27 (tenancyCode 400 before the
guard refusals, amount bound 400, empty and repeated reportCodes 400), APP-28
(the five guard refusals, each with its reason), APP-29 (unknown, other
inspection, other property, outside-the-inspection, unverified and normal-wear
codes), TC-FR-021-APP-01 ("final bill not issued"). Every refusal case checks
that the charge, link, damage line, audit and replay counts are unchanged.

Two refusal states are built directly because the routes cannot produce them:
a performed move-out inspection on an active tenancy and an ended tenancy with
no final bill header.

Limits: the graded diagram exports in docs/02-data/exports were not
regenerated for verified_charge_report; no staff web screen records the charge
(web/ has no staff inspection view; logged as a gap in app/README.md, so there
is no Playwright critique for this work); evidence refs are stored as given
because SR-29 evidence storage is not built. No review, approval or gate is
recorded by this evidence.

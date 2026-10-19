# Billing run (ADR0027) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK (ADR0027). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). GitHub Actions
could not start jobs while this work was done (the account's included minutes
are used up), so the CI jobs were run locally with their own commands; the PR
comments record those runs. No migration and no contract change: the schema
already holds every column the run writes and the published contract already
declares the path, statuses, Problem codes and MutationResult.

## ADR0027 (docs/decisions)

docs/decisions/0027-billing-run.md, its index row, the change-log row and the
ADR0026 status note. `python3 scripts/check_baseline.py` passes and the 10
validator tests pass (the CI docs job).

## Route (app/)

`POST /v1/billing/runs` in app/rent/billing-run-routes.ts (mounted from
rent/billing-routes.ts); core/idempotency.ts gains ExistingOutcome, the
zero-write 200 answer for a posted cycle (ADR0027 D3). Tests in
app/tests/billing-run.test.ts (TC-FR-003-APP-27..32, TC-FR-004-APP-24..25,
TC-FR-025-APP-01, TC-NFR-SEC-005-APP-13; fixture prefix BR). The template
database is migrated through 018 with seed 001_core1205.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The ten cases with the route not mounted: every call is 404, 10 of 10 fail. |
| [app-green.txt](app-green.txt) | 10 of 10 pass with the route. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Six mutations of the route, each killed by at least one case: no posted-cycle existing result, restricted stays kept in the shared denominators, the Largest Remainder tie-break reversed, no scope re-check before a replay, cancelled stays billed, the fixed-share sum not checked. |
| [app-suite.txt](app-suite.txt) | The full app suite on the same template. |
| [app-typecheck.txt](app-typecheck.txt) | `tsc --noEmit` on app/. |
| [demo-seed-parity.txt](demo-seed-parity.txt) | The demo seed of main (SQL run) and of this branch (POST /v1/billing/runs), each on a fresh database: bills, lines, allocations and derived balances are identical; the route adds the reminder rows, the BILLING_RUN audit rows and a hashed run key, as ADR0027 D8, D10 and D13 say. |

What the cases cover: the first run (bills, lines, Largest Remainder shares
with snapshots, zero variance, posting, hashed run key, audit, the statement
read); the reminder rows; the same-key replay, KEY_REUSE, the scope re-check
before a replay and the posted-cycle existing result (including the
seed-posted CYC-2026-09 and an empty cycle); 404 for unknown and
out-of-scope cycles, the tenant 403 and the wire 400/403 answers; a
concurrent pair posting once; a failure after partial writes rolling every row
back; the 409 bill number collision; the five 422 refusals; occupancy_day,
fixed amount and fixed percentage shares, a restricted bed and credit forward;
the 5 per minute bucket.

tests/billing-reads.test.ts TC-FR-004-APP-02 compared the charges listed for
CYC-2026-09 with every charge in the shared template, so any test file that
adds charges before it ran made it fail (the race noted in the tenancy
transfer evidence). Its expected list now reads the charges of CYC-2026-09,
the cycle the request names; the assertion is otherwise unchanged.

Not covered here: NFR-PERF-001 timing, the reminder worker (not built) and
the docker compose smoke test (no Docker in the sandbox).

# Tenancy transfer (ADR0025) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK (ADR0025). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.8.0

No path, field, schema or Problem code is added or removed. wire-rules.md
gains "Rulings applied in 1.8.0" (the answers of
POST /v1/tenancies/{id}/transfer); the version moves to 1.8.0 in the YAML,
routes.json, the inventory, the package files and the documents that name it.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The new regressions against the 1.7.0 YAML and wire rules: TC-NFR-API-001-CONTRACT-11 fails (version 1.7.0, no 1.8.0 rulings); 33 pass, 1 failed. TC-FR-002-CONTRACT-02 is a shape guard that already holds. |
| [contract-green.txt](contract-green.txt) | 34 of 34 contract regressions pass on 1.8.0. |
| [contract-check.txt](contract-check.txt) | The contract checker: no schema, route or golden drift. |

The contract typecheck passes and app tests/http-core.test.ts (contract
version 1.8.0) passes.

## Migration 018 (db/)

db/migrations/018_transfer_history.sql replaces lintel_tenancy_effects (a
close of the tenancy named in `lintel.transfer_from_tenancy_id` records
transfer_out, an insert made while it is set records transfer_in and must
continue that ended stay of the same tenant) and adds the deferred constraint
trigger check_transfer_pair on occupancy_history. No table, column or index
change. The native behavior suite ran through a local shim that maps the
db/pg.py docker calls onto a native PG16 cluster (no Docker in the sandbox);
CI runs the same suite in its container.

| File | What it shows |
|---|---|
| [db-red-before.txt](db-red-before.txt) | TC-FR-002-PG16-03/04 against migrations 001 to 017: both fail (move_out recorded instead of transfer_out; a close with the setting and no insert commits). |
| [db-behavior-tests.txt](db-behavior-tests.txt) | The full native suite with 018: 44 run, 43 pass, 1 live-URL case skipped, including the explicit reverse chain (TC-FR-006-PG16-03) through the 018 reverse header. |
| [db-app-suite.txt](db-app-suite.txt) | The app suite against 018, before and after the fixture change. |
| [db-drizzle-check.json](db-drizzle-check.json) | The Drizzle mirror checker on a clean 001 to 018 apply: no mismatches; check_transfer_pair listed as a SQL-owned constraint trigger. |

Clean apply of 001 to 018 with the four fixtures: verify core 14 and care 26
assertions, no mismatches (the 004_transfer fixture is unchanged, ADR0025 D17).

The app suite on a template migrated through 018 (db-app-suite.txt): 31 of 32
files pass; tests/history-run-reads.test.ts inserted lone synthetic
transfer_in rows, which the pairing check now refuses at commit, so its
fixture rows use move_out (the test checks date bounds and scope, not the event
name) and then pass 4 of 4.

## Route (app/)

`POST /v1/tenancies/{id}/transfer` in app/rent/tenancy-write-routes.ts; tests
in app/tests/tenancy-transfer.test.ts (TC-FR-002-APP-23..27, unique fixture
prefix TX). The template database is migrated through 018.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The five cases without the route: every call is 404 (no handler mounted), 5 of 5 fail. |
| [app-green.txt](app-green.txt) | 5 of 5 pass with the route. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Four mutations of the route, each killed: no transfer setting (move_out/assign recorded), no same-space check, no same-property check, no ALREADY_ENDED check. |
| [app-suite.txt](app-suite.txt) | The full app suite on the 018 template: 33 of 33 files, 199 of 199 tests pass. An earlier full run on the same tree had one failure, TC-FR-004-APP-02 in tests/billing-reads.test.ts: it lists every utility charge in the shared template while tests/tenant-charge-writes.test.ts inserts CHG-TC-* rows in parallel; that file passes 7 of 7 alone and the next full run passed. The race is in tests already on main, not in the transfer change. |
| [app-typecheck.txt](app-typecheck.txt) | `tsc --noEmit` on app/. |

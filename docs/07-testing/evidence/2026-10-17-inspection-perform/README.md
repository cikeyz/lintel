# Inspection perform write (ADR0024) - evidence

Date: 2026-10-17. Decided by Hark under delegation from CK (ADR0024). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part landed in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.7.0

No path, field, schema or Problem code is added or removed. wire-rules.md
gains "Rulings applied in 1.7.0" (the answers of
POST /v1/inspections/{inspectionCode}/complete and the one-record-per-asset
409 on POST /v1/condition-records); the version moves to 1.7.0 in the YAML,
routes.json, the inventory, the package files and the documents that name it.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The new regressions against the 1.6.0 YAML and wire rules: TC-NFR-API-001-CONTRACT-10 fails (version 1.6.0, no 1.7.0 rulings); 31 pass, 1 failed. TC-FR-012-CONTRACT-03 is a shape guard that already holds. |
| [contract-green.txt](contract-green.txt) | 32 of 32 contract regressions pass on 1.7.0. |
| [contract-check.txt](contract-check.txt) | The contract checker: no schema, route or golden drift (150 schemas). |

The contract typecheck passes, web contract:check reports the generated types
in sync, and app tests/http-core.test.ts (contract version 1.7.0) passes 13 of
13.

## Route (app/)

`POST /v1/inspections/{inspectionCode}/complete` in
app/care/inspection-perform-routes.ts and the ADR0024 D4 answer in
app/care/asset-writes.ts; tests in app/tests/inspection-perform.test.ts
(TC-FR-012-APP-31..38, unique fixture prefix IPF).

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The eight new cases against main's app/core/app.ts and app/care/asset-writes.ts (route not mounted, no D4 check): 8 failed of 8 (404 where 200, 422 and 409 are expected). |
| [app-green.txt](app-green.txt) | The eight cases pass with the route. |
| [app-suite.txt](app-suite.txt) | The whole application suite in one process, as CI runs it: 32 files, 194 cases pass. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | 14 targeted source mutations, each run against the new cases and each killed (14 of 14), including the scope predicate, every refusal, the 200/UPDATED result, the audit action, the performer, the explicit already-performed check together with its 55000 mapping, and the D4 check on condition record create. |
| [app-typecheck.txt](app-typecheck.txt) | Strict tsc --noEmit for app/. |

One mutation note: removing only the explicit already-performed check is
answered identically by lintel_guard_inspection (55000 maps to the same 422,
ADR0024 D9), so the mutation removes the check and its mapping together.

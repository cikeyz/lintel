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

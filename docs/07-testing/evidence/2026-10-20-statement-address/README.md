# Statement address and stay space (ADR0033) - evidence

Date: 2026-10-20. Decided by Hark under delegation from CK (ADR0033). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.13.0

Statement gains the required propertyAddressLine and propertyCity (the
address_line and city of the property of the bill's stay) and stay, the
space of the bill's own tenancy discriminated by grain: kind unit {unitCode};
kind room {unitCode, roomCode, roomLabel}; kind bed {unitCode, roomCode,
roomLabel, spaceCode, spaceLabel}. Every field is required within its kind
and none is null. No path, query parameter, role or Problem code changes and
there is no migration (the columns exist in migration 002; migration 022 is
not used). wire-rules.md gains "Rulings applied in 1.13.0"; the version moves
to 1.13.0 in the YAML, routes.json, the inventory, the package files and the
documents that name it. The golden example (contracts/examples/1205-split.json)
carries the place of TEN-1205-01 from the 001_core1205 seed: Synthetic
address, Synthetic city, bed U-1205-BR1-B1 (room label BR1, bed label B1).

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The 1.13.0 regressions run against the 1.10.0 YAML and Zod of main (cd2867d): 5 failed, 37 passed of 42. TC-NFR-API-001-CONTRACT-16 (version 1.13.0 and its rulings) and TC-FR-005-CONTRACT-03 (the place fields) are new; TC-FR-003-CONTRACT-01, TC-FR-007-CONTRACT-01 and TC-FR-005-CONTRACT-01 fail because their Statement fixtures now carry the place and the 1.10.0 strict Statement refuses the unknown fields. |
| [contract-green.txt](contract-green.txt) | 42 of 42 contract regressions pass on 1.13.0 (local CI job contracts). |
| [contract-check.txt](contract-check.txt) | The contract checker: no schema, route or golden drift (150 schemas, 108 authored method and path pairs). |

The contract typecheck passes, web contract:check reports the regenerated
types in sync, and app tests/http-core.test.ts (contract version 1.13.0)
passes.

## App and web kept on the contract

So that the app and web checks stay green on the contract PR, the statement
read in app/rent/statement-routes.ts already fills the three fields from the
tenancy-space leg it joins for scope (TENANCY_SPACE: bed, room of the room or
bed leg, unit, property), and the web test stubs of a Statement carry them.
The route tests of ADR0033 follow in the app PR.

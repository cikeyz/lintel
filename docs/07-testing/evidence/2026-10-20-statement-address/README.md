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

## App: the place on real PostgreSQL 16

The route code is the contract PR's fill of app/rent/statement-routes.ts (no
app source change in this PR). Tests in app/tests/statement-address.test.ts
(TC-FR-005-APP-08..11, fixture prefix SA): two properties with their own
address and city, a bed, a room and a whole-unit stay at PROP-SA-A, a bed stay
at PROP-SA-B whose tenant is registered at PROP-SA-A, a transfer from bed 1
to bed 2 (POST /v1/tenancies/{id}/transfer), and the admin, landlord (granted
one property each), tenant and signed-out callers.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The four cases against main's app (cd2867d): 4 of 4 fail; the statements carry no propertyAddressLine, propertyCity or stay. |
| [app-green.txt](app-green.txt) | The four cases pass on this branch. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Eight source mutations of app/rent/statement-routes.ts, each applied alone: all 8 killed (M1 stay kind order, M2 address and city swapped, M3 room label as code, M4 bed label as code, M5 the tenant's current bed instead of the bill's stay, M6 null finer fields on a room stay, M7 tenant scope dropped, M8 the registration property's address instead of the stay's). A first run killed 7; M8 survived until the fixture registered a tenant away from its stay's property. |

The whole app suite with these tests runs in the local CI job app on this
PR's head; the results are posted on the PR.

No review, approval or sign-off is recorded by this evidence.

## Web: Address and Space on screen and on paper

| Screen | Route | API |
|---|---|---|
| Bill (staff): Address (line, city under it) and Space (the stay in words, the code of the finest level under it) after Property | /bills/:billNumber | GET /v1/bills/{id} |
| Statement (tenant): Address and Space, no space code | /statements/:billNumber | GET /v1/statements/{id} |
| Printed statement, staff and tenant: Address on one line, Space | /bills/:billNumber/print, /statements/:billNumber/print | the same reads |

Code: web/src/lib/place.ts (addressText, stayParts, stayText, stayCode),
web/src/components/StayText.tsx ("unit <code>" kept on one line),
web/src/components/StatementView.tsx, web/src/pages/Print.tsx. The space
reads "B1 in BR1, unit U-1205" (bed), "BR1, unit U-1205" (room) or "Whole
unit U-1205" (unit), from the server's labels and codes only. Tests:
web/tests/statement-address.test.tsx (TC-FR-005-WEB-07, -08). Role rules are
in docs/04-ui/role-visibility.md; gaps in web/README.md.

### Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs,
`LINTEL_ONLY='^demo-place'`, `LINTEL_ACCOUNTS` naming demo.admin,
demo.landlord and demo.tenant01, the documented demo-only password) against
vite preview (port 4333) and the real API (port 3633) on a disposable
PostgreSQL 16.15 database migrated to 019 and loaded with the demo seed
(app/demo/seed-demo.ts: 2 properties, 16 beds, 12 stays, 37 bills). The demo
stays are all beds; the room and whole-unit grains are covered by the web
and app tests. before/ is round 1 (the first build of the two rows), after/
is round 2 (14 shots and the two print PDFs; no horizontal overflow, no
clipped control and no browser console error in
[screens-probe.json](screens-probe.json)).

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 with no Critical and no High. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | Round 1 | Final |
|---|---|---|---|
| Tenant statement, BILL-2026-09-TEN-DEMO-01 | 1280, 1024, 375 | 94.5 | 98.5 |
| Tenant printed statement | 1280, 1024, 375 | 94.5 | 98.5 |
| Staff bill, BILL-2026-09-TEN-DEMO-01 (PROP-DEMO-SMP) | 1280, 1024 | 94.5 | 98.5 |
| Staff bill, BILL-2026-09-TEN-DEMO-10 (PROP-DEMO-KTP) | 1280, 1024 | 94.5 | 98.5 |
| Staff printed statement | 1280, 1024, 375 | 94.5 | 98.5 |

| Screen | Round | Severity | Finding |
|---|---|---|---|
| All five | round 1 | High | "unit U-SMP-0801" broke at the code's hyphens (1024 on the bill and statement pages, 375 on paper) |
| All five | round 1, final | Medium | The server's room label "Bedroom 1 (4-share, AC)" breaks at its own hyphen at the narrowest width (server text; accepted) |

Fix between rounds: StayText keeps "unit <code>" in one no-wrap span, and the
staff code line does not wrap.

Outside this change: at 375 (not a required width for staff screens) the
staff bill's Lines and totals table is cut at the right edge because the
charge and rule codes do not wrap; the table is unchanged here
(after/demo-place-bill-375.png).

No review, approval or sign-off is recorded by this evidence.

# Dashboard billing figures (ADR0030) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK (ADR0030). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.10.0

Dashboard (`GET /v1/dashboard/summary?propertyCode`) gains the required
object billing: currency PHP, outstandingBills and outstandingCentavos (bills
with a balance above zero), overdueBills and overdueCentavos (as amended
the same day: every bill past its due date with a balance above zero, partly
paid or not, against the Asia/Manila date of the read; the derived statuses
are unchanged), and latestCycle (the posted cycle with the
greatest periodStart, or null: cycleCode, periodStart, periodEnd, dueDate,
bills, billedCentavos, collectedCentavos). Counts and the owed and overdue
amounts are nonnegative integers; the two cycle amounts are SUM-derived
integers. BillQuery (`GET /v1/bills`) gains the optional pastDue (true only)
and propertyCode (narrows after scope), so the dashboard's link lists the
same bills as the overdue figure (ADR0030 D12). No path, role or Problem code
changes and there is no migration. wire-rules.md gains "Rulings applied in
1.10.0" (D2 to D9 and D12); the
version moves to 1.10.0 in the YAML, routes.json, the inventory, the package
files and the documents that name it.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The regressions of this change against the 1.9.0 YAML and Zod: 2 failed, 37 passed of 39. Both are new: TC-NFR-API-001-CONTRACT-13 (version 1.10.0 and its rulings) and TC-FR-016-CONTRACT-02 (the required billing object). |
| [contract-green.txt](contract-green.txt) | 39 of 39 contract regressions pass on 1.10.0 (local CI job contracts on 16b5e55). |
| [contract-check.txt](contract-check.txt) | The contract checker on 16b5e55: no schema, route or golden drift (150 schemas, 108 authored method and path pairs). |

The contract typecheck passes, web contract:check reports the regenerated
types in sync, and app tests/http-core.test.ts (contract version 1.10.0)
passes.

## App and web kept on the contract

So that the app and web contract checks stay green on this PR, the dashboard
read in app/care/dashboard-routes.ts already fills billing from v_bill_paid
(the derivation the statement reads use, no second money formula), the
existing app test (tests/dashboard-audit.test.ts) expects the no-bill zeros
with latestCycle null, and the web stubs carry the object. The CI path gates
need this in the same PR, as in PR #87. The tests of each figure on
PostgreSQL 16, the mutation controls and the demo seed run are the next PR.

| File | What it shows |
|---|---|
| [app-suite.txt](app-suite.txt) | App typecheck and the whole suite on a 001_core1205 template (local CI job app on 16b5e55): 38 files, 238 tests pass. |
| [web-tests.txt](web-tests.txt) | Web contract types in sync, typecheck, 22 files and 166 tests pass, production build (local CI job web on 16b5e55). |
| [a11y.txt](a11y.txt) | The axe scan over the seeded app (local CI job a11y on 16b5e55): 82 scans and 8 keyboard checks, 0 failing. |

No review, approval or sign-off is recorded by this evidence.

## Amendment: past-due bills

ADR0030 was amended the same day (section "Amendment: past-due bills"): the
dashboard's overdue figure counts every bill with a balance above zero and a
due date before today's Asia/Manila date, partly paid bills included, and
GET /v1/bills gains pastDue=true and propertyCode so the dashboard link
(/bills?pastDue=true&propertyCode=...) lists the same bills. Bill statuses
are unchanged. Contract 1.10.0 is still unreleased, so its version stays
1.10.0.

### Contract

| File | What it shows |
|---|---|
| [contract-amendment-red-before.txt](contract-amendment-red-before.txt) | The amended contract tests against the YAML, Zod and wire-rules.md before the amendment (4931638): 2 failed, 38 passed of 40 (TC-NFR-API-001-CONTRACT-13, the amended rulings, and TC-FR-005-CONTRACT-02, the pastDue and propertyCode filters). |
| [contract-amendment-green.txt](contract-amendment-green.txt) | 40 of 40 contract regressions pass on the amended 1.10.0 (e3cfb24). |

The earlier contract-red-before.txt, contract-green.txt (39 tests) and
contract-check.txt record 1.10.0 before the amendment.

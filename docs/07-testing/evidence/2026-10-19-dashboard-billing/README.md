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

## Dashboard billing figures (app/)

ADR0030 D2 to D10 on `GET /v1/dashboard/summary` in
app/care/dashboard-routes.ts (filled in the contract PR so its checks stay
green): every figure comes from v_bill_paid over the property's regular and
final bills through the bill's tenancy and space leg; still owed sums balance
over bills above zero; overdue counts the derived status overdue and sums its
balance; latestCycle is the posted cycle with the greatest period_start with
its bills, billed and collected (billed minus balance). Tests in
app/tests/dashboard-billing.test.ts (TC-FR-016-APP-03..08, unique fixture
prefix DBB): the fixture carries a payment, the part of an overpayment
carried forward as credit and the credit applied to the next bill, a negative
adjustment, a verified damage charge on a final bill, a deposit apply, a bill
pushed below zero, open and posted cycles, a second property, and the
landlord, admin, tenant and signed-out callers.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The six cases against main's dashboard read (no billing object): 4 of 6 fail (TC-FR-016-APP-04, -05, -06 and -08). APP-03 (the fixture reads as the statement reads derive it) and APP-07 (staff only: an ungranted property is the same 404, a tenant 403, signed out 401) pass by design, since neither reads a figure. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Twelve source mutations, each applied alone: 11 killed, 1 survives (M12, summing billed instead of balance for overdue, an equivalent mutant: an overdue bill has nothing settled, so its balance equals its billed). |
| [demo-seed-before-amendment.txt](demo-seed-before-amendment.txt) | Before the amendment: the demo seed on a fresh 001 to 019 database, read through the API as the demo landlord: PROP-DEMO-SMP owes PHP 10,698.09 on 2 bills, PHP 7,469.00 overdue on 1; its latest posted cycle CYC-SMP-2026-09 has 9 bills, PHP 58,085.05 billed and PHP 47,386.96 collected, matching a SQL cross-check over v_bill_paid. PROP-DEMO-KTP owes nothing. |

The whole app suite with these tests runs in the local CI job app on this
PR's head; the results are posted on the PR.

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

### App

| File | What it shows |
|---|---|
| [app-amendment-red-before.txt](app-amendment-red-before.txt) | The amended tests/dashboard-billing.test.ts (674f848) against the dashboard read and GET /v1/bills before the amendment (c7034cf): 5 failed, 5 passed of 10 (TC-FR-016-APP-04, -05, -09, -10 and TC-FR-005-APP-06). |
| [app-amendment-green.txt](app-amendment-green.txt) | The same file on the amended app: 10 of 10 pass. |
| [app-mutation-controls-amendment.txt](app-mutation-controls-amendment.txt) | Both mutation tables on the amended app: the new mutants N1 to N11 (past-due rule, Asia/Manila date, the pastDue and propertyCode filters and their Link header) 11 of 11 killed; the earlier M1, M2 and M6 to M11 re-run, 8 of 8 killed. The earlier equivalent mutant M12 (overdue sums billed instead of balance) is killable once partly paid bills count, and is N7. |
| [demo-seed.txt](demo-seed.txt) | The demo seed read through the amended API as the demo landlord: PROP-DEMO-SMP overdue 2 bills, PHP 10,698.09 (was 1 bill, PHP 7,469.00), equal to still owed; BILL-2026-09-TEN-DEMO-02 is partly paid, due 2026-10-05 and still reads partial; GET /v1/bills?pastDue=true&propertyCode=PROP-DEMO-SMP lists the same 2 bills; the latest run CYC-SMP-2026-09 is unchanged (9 bills, PHP 58,085.05 billed, PHP 47,386.96 collected); PROP-DEMO-KTP reads all zeros. |
| [demo-seed-before-amendment.txt](demo-seed-before-amendment.txt) | The same read before the amendment, kept for comparison. |

The earlier app-red-before.txt and app-mutation-controls.txt (M12 equivalent)
record the figures before the amendment.

### Web

| File | What it shows |
|---|---|
| [web-amendment-red-before.txt](web-amendment-red-before.txt) | The amendment's web/tests/dashboard.test.tsx (ced376b) against web/src before the amendment: 4 failed, 4 passed of 8 (the dashboard's past-due link and amount, the no-bill state, and both TC-FR-005-WEB-06 Past due list cases). |

The dashboard says "past-due bills" and "Go to past-due bills" and opens
/bills?pastDue=true&propertyCode=...; Bills has a "Past due" tab. The whole
web suite, the axe scan and the keyboard checks run in the local CI jobs web
and a11y on this PR's head; the critique loop on the amendment is in
docs/07-testing/evidence/2026-10-19-ui-dashboard-billing ("Amendment:
past-due bills").

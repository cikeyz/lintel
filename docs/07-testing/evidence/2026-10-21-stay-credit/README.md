# Evidence: a stay's unused credit (ADR0038, contract 1.18.0)

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0038). Local runs only: GitHub Actions minutes are exhausted until about Nov 1, so every job ran in a Debian 13 arm64 sandbox (Python 3.12.15, Node 22.23.3, PostgreSQL 16.15 from PGDG, Chromium 155 headless shell from Debian security), one heavy job at a time. No Docker job ran (database and behavior jobs not run: this change has no migration and no seed change).

## Contract 1.18.0 (contract PR)

| File | What it shows |
|---|---|
| contract-red-before.txt | contracts/tests/contract.test.ts at d2fd68f run against the 1.17.0 contract files of main ba7ae2e: 7 of 56 fail. TC-NFR-API-001-CONTRACT-21 (version 1.17.0, not 1.18.0) and TC-FR-003-CONTRACT-04 (no creditBalanceCentavos) are the new cases; TC-FR-002-CONTRACT-03, TC-FR-003-CONTRACT-01, TC-FR-005-CONTRACT-01, TC-FR-005-CONTRACT-03 and TC-FR-007-CONTRACT-01 fail because their exact field lists now include creditBalanceCentavos |
| contract-pr-contracts.txt | contracts job at d2fd68f: `check` with no errors (154 schemas), `test` 56 passed, typecheck, exit 0 |
| contract-pr-app-suite.txt | application suite on PostgreSQL 16.15 with the routes returning the field: typecheck, 44 files, 278 tests passed, exit 0 |
| contract-pr-web.txt | web contract-type check, typecheck, Vitest (`--maxWorkers=1`) 26 files, 209 tests passed, build, exit 0 |
| contract-pr-a11y.txt, contract-pr-a11y.json | the a11y scan on the four seeds plus seed-move-in, seed-inspections --reports-only and seed-transfer (before the credit is shown on any screen): 130 scans, 10 keyboard checks, 0 failing |
| contract-pr-docs.txt | docs job: scripts unit tests (10 OK) and check_baseline, exit 0 |

The web test fixtures gained the new required creditBalanceCentavos in d2fd68f; the web run above is at that head. No web run at 97c9276 is kept here.

No migration: the figure is the migration 016 `lintel_credit_open` sum, derived on read (ADR0038); migration 023 is not used.

## Application tests (app PR)

| File | What it shows |
|---|---|
| app-red-before.txt | TC-FR-003-APP-47..50 against the contract 1.17.0 routes (app/rent/tenancy-routes.ts and app/rent/statement-routes.ts as on ba7ae2e) with the 1.18.0 contract: 4 of 4 fail. APP-47, APP-49 and APP-50 get 500 (the route's Tenancy lacks creditBalanceCentavos, so the response check fails); APP-48 gets 404 on a statement that APP-47's failed steps never created |
| app-green.txt | The same file on the 1.18.0 routes (main 68a7c72): 4 passed |
| app-pr-suite.txt | The full application suite on PostgreSQL 16.15 with the new file: typecheck, 45 files, 282 tests passed |

The first green run of the branch's file found one test error, not a route error: TC-FR-003-APP-48 read `GET /v1/bills` as a tenant, which the contract gives to admin and landlord only (403). c1a4d4f reads the tenant's list through `GET /v1/statements` and the staff list through `GET /v1/bills`.

## Web screens (web PR)

A stay's unused credit (contract 1.18.0 `creditBalanceCentavos`, ADR0038 D5) on the staff stay page and on the bill and statement views. The web change is web/src/pages/Stays.tsx (an "Unused credit" fact, "None" at zero) and web/src/components/StatementView.tsx (an "Unused credit on this stay" section under the facts, apart from the lines and totals, only when the credit is above zero; staff and tenant copy differ).

| File | What it shows |
|---|---|
| web-pr-web.txt | web job at 2340564 (main 6be038c merged): contract-type check in sync, typecheck, Vitest (`--maxWorkers=1`) 26 files, 212 tests passed, build, exit 0 |
| web-pr-a11y.txt | a11y at 2340564 on the four seeds plus seed-move-in, seed-inspections --reports-only and seed-transfer; the ADR0038 scans post A11Y-PAY-0004 above the due on BILL-TEN-1205-03: 139 scans, 10 keyboard checks, 0 failing |
| web-a11y-before-h2.txt | The focused run at f27ecbe before the heading fix: heading-order (moderate) on six statement scans and the payment scan; 2340564 makes the unused credit heading an h2 |
| shots/, shots/screens.json | 27 critique shots from headless Chromium against vite preview and the real API on PostgreSQL 16.15 with the seeds above, taken at code 2340564 (the later commits change only docs and evidence). screens.json records no console errors, no horizontal overflow and no clipped controls on every shot. Its `file` paths are where the run wrote the shots; the copies are in shots/ |
| scores.json | Per-shot score, findings and severity |

### Critique scores

Scored by Hark on 2026-10-21 by opening every PNG in shots/, with the lintel-ui-quality rubric: 100 − (8 × Critical + 4 × High + 1.5 × Medium) against the banned list; a pass is 90 or more with zero Critical. One round: every shot passed, so no code changed and no shot was retaken.

| Screen | Role | 1280 | 1024 | 375 |
|---|---|---|---|---|
| stay-none (stay page, no credit: "None") | landlord | 100 | 100 | 100 |
| stay-credit (stay page, ₱250.00 unused credit) | landlord | 100 | 100 | 100 |
| stays-list | landlord | 100 | 100 | not shot (staff list) |
| bill-no-credit | landlord | 100 | 98.5 | 100 |
| bill-unused-credit | landlord | 100 | 98.5 | 100 |
| payment-credit-tenant (the bill right after a ₱5,800.00 payment on a ₱5,550.00 due, with its toast) | landlord | 100 | not shot | not shot |
| statement-no-credit | tenant | 100 | 100 | 100 |
| statement-unused-credit | tenant | 100 | 100 | 100 |
| statements-list | tenant | 100 | 100 | 100 |
| print-statement-tenant | tenant | 100 | not shot | 100 |
| print-statement-staff | landlord | 100 | not shot | not shot |

Zero Critical and zero High on all 27 shots. Lowest score 98.5.

Findings:

- Medium, bill-no-credit-1024 and bill-unused-credit-1024: the bill actions do not fit side by side at 1024, so Post adjustment drops to its own line under Record payment. Nothing is clipped and no button label wraps. It is the same with and without credit, and the bill actions are not changed in this PR, so it is left for a follow-up.
- Low, unscored (not on the banned list): the Paid total prints an ASCII hyphen as its minus sign (-₱5,800.00) on the bill, statement and print views. TotalRow is not changed in this PR.
- Low, unscored: the stays list keeps the server's order (TEN-EXTRA-13 and -14 come after -19); the list sorts nothing by design (ADR0037).

Checked and clean on every shot: no gradient, glow or purple; no coloured left borders; no stat banner (one total due over its label, and the unused credit as a smaller figure apart from the totals); one badge at most per line; no emoji or icon soup; no monospace codes; no middle-dot meta strings, arrows or em dashes in the copy; no ALL-CAPS eyebrows; no cards inside cards and no shadow on static panels. Each screen has at most one filled button: Record payment is filled while a bill is due and becomes an outline button once it is paid. Dates inside sentences stay on one line at 375 ("since 1 Sept 2026"). Amounts are PHP with tabular figures.

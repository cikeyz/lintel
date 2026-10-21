# Evidence: staff Stays screens (ADR0037, contract 1.17.0)

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0037). Local runs only: GitHub Actions minutes are exhausted until about Nov 1, so every job ran in a Debian 13 arm64 sandbox (Python 3.12.15, Node 22.23.3, PostgreSQL 16.15 from PGDG, Chromium 155 from Debian), one heavy job at a time. No Docker job ran.

## Contract 1.17.0 (contract PR)

| File | What it shows |
|---|---|
| contract-red-before.txt | The two new regressions (TC-NFR-API-001-CONTRACT-20, TC-FR-002-CONTRACT-03) run against the 1.15.0 contract on main: both fail (version 1.15.0; Tenancy has 11 fields, not 15) |
| contract-check.txt | `npm --prefix contracts run check`: no errors, 154 schemas, 112 method/path pairs |
| contract-green.txt | `npm --prefix contracts test`: 52 passed |
| contract-pr-app-suite.txt | The application suite on PostgreSQL 16 with the route returning the four fields: typecheck exit 0, 42 files, 272 tests passed |
| contract-pr-web.txt | Web contract-type check, typecheck, Vitest (`--maxWorkers=1`) 25 files, 197 tests passed, build |
| contract-pr-a11y.txt | The a11y scan on the four seeds (before the stays screens exist): 108 scans, 10 keyboard checks, 0 failing |

## Application tests (app PR)

| File | What it shows |
|---|---|
| app-red-before.txt | TC-FR-002-APP-28..31 against the contract 1.16.0 route (app/rent/tenancy-routes.ts as on a1b8327) with the 1.17.0 contract: 4 of 4 fail; the route's Tenancy lacks the four fields, so the response check answers 500 |
| app-green.txt | The same file on the 1.17.0 route (main ce86959): 4 passed |
| app-pr-suite.txt | The full application suite on PostgreSQL 16.15 with the new file |

No migration: every value comes from existing columns (ADR0037 D9); migration 024 is not used.

## Web screens (web PR)

The staff Stays list and stay page in web/, critiqued against the real API.
Shots are in before/ and after/ (with after/screens.json); per-screen scores
in [scores.json](scores.json).

### Screens

| Screen | Route | API |
|---|---|---|
| Stays list: property choice (All properties or one), Current, Ended and All tabs; stay code (link), tenant, property when more than one can appear, space in words, move-in, move-out (Expected or Open while current), Status on All only; one block per stay below 768px | /stays | GET /v1/properties, GET /v1/tenancies (propertyCode, status=active, status=ended or none; every page in the route's order) |
| Stay page: a sentence from the stored dates, the stay's facts in words, Transferred from or Transferred to when the server names one, the deposit link, the bills and inspections with links; read-only | /stays/:tenancyCode | GET /v1/tenancies/{id}, GET /v1/bills?tenancyId, GET /v1/inspections?tenancyCode, GET /v1/properties |
| Deposit page, now under Stays (crumbs Stays / stay code) and naming the tenant above its code | /stays/:tenancyCode/deposit | unchanged reads |
| Tenant on /stays or a stay page: "Not available for your account", no Stays link | /stays | none from /v1/tenancies |

### Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs with `LINTEL_SHOTS`
set to the ten Stays shots, `LINTEL_WAIT_MS=30000`) against vite preview and
the real API on a disposable PostgreSQL 16.15 database built from the four
seeds, then web/e2e/seed-accounts.ts, seed-move-in.ts,
seed-inspections.ts --reports-only and seed-transfer.ts. seed-transfer.ts posts
a real transfer through `POST /v1/tenancies/TEN-EXTRA-20/transfer`
(TEN-EXTRA-20 on bed U-2104-BR1-B2 to TEN-EXTRA-20-T on the new bed
U-2104-BR2-B1, 2026-10-10), so the transfer links come from the server's
ADR0025 D5 pairing, not from SQL. Every screen was shot at 1280, 1024 and 375.

- Rounds 1 and 2 ran before this folder; their fixes are on the branch
  (94cfd3f: inspections as blocks below md, the space code kept whole in the
  sentence, a narrower property choice; 9d18e66: the stay page panels sit
  below the facts until xl so the bill table is not clipped at 1024). Round 3
  found nothing.
- Round 4 (before/, branch head 06dbdc5, screens as of 9d18e66): two Medium
  findings at 375, the stay sentence broke a date across two lines
  (stay-transferred-out "10 / Oct 2026", stay-ended-bills "30 / Sept 2026").
  before/deposit-under-stays-375.png shows the deposit page with the tenant
  code only.
- Final (after/, branch head c2b89ed): each date in the sentence is kept on
  one line, and the deposit page names the tenant above the code
  (TC-FR-002-WEB-03 and TC-FR-007-WEB-05 assert both). In after/screens.json
  no screen has horizontal overflow or a clipped control; the only browser
  console messages are the expected 404 of the stay-not-found shots.

### Scores

Formula: 100 - (8 x Critical + 4 x High + 1.5 x Medium), against the
lintel-ui-quality banned list. Gate: every screen at least 90 with zero
Critical. Full per-screen findings are in [scores.json](scores.json).

| Screen | 1280 | 1024 | 375 |
|---|---|---|---|
| Stays, Current | 100 | 100 | 100 |
| Stays, Ended | 100 | 100 | 100 |
| Stays, All | 100 | 100 | 100 |
| Stays, one property (admin) | 100 | 100 | 100 |
| Stay transferred in (TEN-EXTRA-20-T) | 100 | 100 | 100 |
| Stay transferred out (TEN-EXTRA-20) | 100 | 100 | 100 (98.5 before) |
| Stay with bills (TEN-1205-02) | 100 | 100 | 100 (98.5 before) |
| Stay not found | 100 | 100 | 100 |
| Stays as a tenant | 100 | 100 | 100 |
| Deposit under Stays | 100 | 100 | 100 |

30 screens, lowest 100, no Critical, no High.

Observations kept (not on the banned list, no deduction): at 375 the stay
page's label column is as wide as "Expected move-out" or "Transferred from",
so "Synthetic Lintel Property" wraps to two lines; the stay list at 375 is
long on the seed (20 to 23 blocks), as on the other staff lists.

### Open items (recorded, not invented)

- The 004_transfer seed still records its move as move_out/assign, so its
  stays show no transfer link; only the seed-transfer.ts pair does.
- No tenant-facing stay screen; assign, close and transfer have no web screen.

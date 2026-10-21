# Bill actions at 1024 (2026-10-21)

Fix for the finding in `../2026-10-21-stay-credit/scores.json`: on the staff bill page (`/bills/:billNumber`) at 1024 px, "Post adjustment" dropped to its own line under "Record payment", with and without unused credit (Medium, quality floor "1024px and up without wrapping controls"; both shots scored 98.5).

## Change

`web/src/pages/BillDetail.tsx` only. From lg the bill facts sit in a column a third of the page wide (about 309 px at 1024), narrower than the two buttons side by side. The action group is now:

- below lg (375 and tablets): one row, as before;
- lg to below xl (1024): stacked, both buttons the column's full width, labels centred on one axis;
- xl and up (1280): one row, as before.

Breakpoint classes are the token breakpoints `lg:` and `xl:` only; no new colour, spacing or radius. Variants, labels, dialogs and focus order are unchanged (Record payment first, Post adjustment second). The `action` slot of `StatementView` is passed only by the bill page, so the tenant statement (`/statements/:billNumber`), which shares `StatementView`, renders as before; it is shot here to show that.

`web/tests/slop-lint.test.ts` adds a static guard: no `sm:` or `2xl:` class in `web/src` (tokens.css resets `--breakpoint-*` and defines md, lg and xl only, so those classes compile to nothing).

## How the shots were taken

Headless Chromium 155.0.8059.79 (Debian trixie) through `web/e2e/screens.mjs` against the real API (`app/main.ts`) and `vite preview`, on PostgreSQL 16.15 (PGDG) with the web-a11y job's database: seeds 001_core1205, 002_extra_demo, 003_move_out, 004_transfer, then `seed-accounts.ts`, `seed-move-in.ts`, `seed-inspections.ts --reports-only` and `seed-transfer.ts`. The "with credit" shots follow `payment-credit-tenant`, which records a ₱5,800.00 cash payment on BILL-TEN-1205-03 (₱5,550.00 due) through the payment dialog, leaving ₱250.00 unused credit on TEN-1205-03. Branch head when shot: 5e66602. `screens.json` is the run's own probe output (horizontal overflow, clipped buttons or nav, console errors).

## Scores

Rubric: 100 − (8 × Critical + 4 × High + 1.5 × Medium) against the lintel-ui-quality banned list; pass at 90 or more with zero Critical. Each PNG in `shots/` was opened and read. Details in `scores.json`.

| Screen | Role | 1280 | 1024 | 375 |
|---|---|---|---|---|
| bill-no-credit (BILL-TEN-1205-03, overdue) | landlord | 100 | 100 (before 98.5) | 100 |
| bill-unused-credit (₱250.00 credit) | landlord | 100 | 100 (before 98.5) | 100 |
| bill-nothing-due (FINAL-CYC-2026-09-TEN-1205-01, secondary Record payment) | landlord | 100 | 100 | 100 |
| payment-dialog (opened from the stacked button) | landlord | | 100 | 100 |
| payment-credit-tenant (records the overpayment) | landlord | 100 | | |
| statement-no-credit (shared StatementView, no actions) | tenant | 100 | 100 | 100 |
| statement-unused-credit | tenant | 100 | 100 | 100 |

18 shots: 0 Critical, 0 High, 0 Medium. The probe reports no horizontal overflow, no clipped button or nav link and no console error on any shot.

Unscored notes (not on the banned list, not changed here): on bill-nothing-due at 1280 and 1024 the facts column is taller than the lines panel, so a gap opens above "Payments on this bill" (predates this PR); the "Payment recorded" toast covers part of the totals in payment-credit-tenant while it is shown.

## Local CI (GitHub Actions minutes exhausted)

Run in the sandbox, one heavy job at a time under a shared lock, mirroring `.github/workflows/ci.yml`. No Docker job ran.

- web (`ci-web.txt`, `ci-web-docs-env.txt`, head 2ec4503, Node 22.23.3): `npm ci`, contract:check (in sync), typecheck, `vitest --maxWorkers=1` 26 files and 213 tests passed (slop-lint 7 tests, one new), build passed. Exit 0.
- web-a11y (`ci-a11y.txt`, `ci-a11y.json`, `ci-a11y-env.txt`, head 020aef4, same web code): PostgreSQL 16.15 (PGDG) with the four seeds and the move-in, inspection and transfer fixtures, real API and `vite preview`, Debian Chromium 155.0.8059.79 headless shell. 139 scans, 10 keyboard checks, 0 failing. Exit 0. Earlier attempts were cut off by sandbox restarts before they finished; none reported a failure.
- docs (`ci-docs.txt`): `python -m unittest discover -s scripts` 10 tests OK; `scripts/check_baseline.py` passed. Exit 0.
- contracts, app and the database jobs were not run: this change touches only `web/`, the CHANGELOG and this evidence folder.

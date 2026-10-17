# UI Credit Refund Evidence - 2026-10-17

Branch docs/contract-1.4.0 after merging main 7ec2589. Same method as the
[UI overpayment credit record](../2026-10-17-ui-credit-forward/README.md):
Debian 13 aarch64, Node 22, PostgreSQL 16.15 (PGDG apt) on a local port with
migrations 001 to 016 and the four seeds, the SPA production bundle under vite
preview with /v1 proxied, headless Chromium through playwright-core and the
synthetic accounts from web/e2e/seed-accounts.ts. Values are synthetic. No
secret, cookie, token, password or connection string is recorded.

The API for the screenshots is app/ from this branch merged locally (not
pushed) with feat/rent-credit-refund, because the two refund routes land in
the app/rent PR. Before the shots, a synthetic scenario was posted through
the API to that disposable database: a 7,150.00 overpayment on
BILL-TEN-1205-03, the close of TEN-1205-03 at 2026-09-30 (final bill
FINAL-CYC-2026-09-TEN-1205-03), a 4,000.00 deposit refund and the deposit
settlement. GET /v1/tenancies/TEN-1205-03/credit-refunds then lists
REFUND-TEN-1205-03-1, 1,600.00 owed. The refund-submit shot records one
synthetic payout against it.

## What changed in web/

- Contract types regenerated for 1.4.0 (in sync).
- Tenant statement: "Refund owed to you" with Statement.creditRefundOwedCentavos,
  apart from the total due and never subtracted from it.
- Staff bill page: a "Credit refunds for this stay" panel on final bills and on
  any bill whose stay has a refund owed, listing each refund with its payout
  state; "Record payout" opens a dialog that sends POST
  /v1/credit-refunds/{id}/payout with a transaction reference, keeps the same
  Idempotency-Key on retry, maps DUPLICATE_RESOURCE to the reference field and
  ALREADY_PAID to a plain notice. Staff read the refund figure only in this
  panel; the statement does not repeat it.
- Focal point: with nothing due and a refund owed, the refund panel sits above
  payments and its payout button is the filled one. Record payment is the
  filled button only while the bill has a balance.
- Refund and tenancy codes and payout references never wrap mid-code (dialog
  description and refund table); the empty action column goes once nothing is
  owed.
- web/e2e/screens.mjs: refund shots and the refund-open, refund-empty and
  refund-submit dialog states.

## Files

| File | Observation |
|---|---|
| [web-checks.txt](web-checks.txt) | Strict tsc exit 0; contract type drift check in sync |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 8 files, 39 cases pass, including TC-FR-007-WEB-01 (tenant refund line, nothing for staff on the statement) and TC-FR-007-WEB-02 (payout, reference mapping, same-key retry, ALREADY_PAID) |
| [web-build.txt](web-build.txt) | Production build output |
| [scores.json](scores.json) | Critique scores and findings per screen before and after |
| [screens-probe.json](screens-probe.json) | Final run: console errors, horizontal overflow, clipped nav or button text (none on 18 shots) |
| [before/](before/) | Round 3 start shots of the screens that changed |
| [after/](after/) | Final shots, with the bill and statement regression screens |

## Critique loop

| Screen | Widths | Before | After |
|---|---|---|---|
| Staff final bill with a refund owed | 1280, 1024 | 91.5 (round 1), 97 | 98.5 |
| Staff final bill after the payout | 1280, 1024 | 93 / 89 | 98.5 |
| Refund payout recorded | 1280 | 93 | 98.5 |
| Final bill without a refund | 1280 | 94.5 | 98.5 |
| Payout dialog, reference missing | 1280, 1024 | 100 | 100 |
| Tenant statement with a refund owed | 1280, 1024, 375 | 98.5 | 98.5 |
| Tenant statement after the payout | 375 | 97 | 97 |
| Bill with money due, statement detail (regression) | as before | 100 / 98.5 | unchanged |

No Critical in any round. Round 1 to round 3: the refund figure no longer
appears twice for staff, the payout button is the focal action when nothing is
due and a refund is owed, codes in the dialog stay whole and the tenant refund
heading uses the text font (round 1 screenshots were not kept; only the score
is carried). Round 3 to round 4: codes and references in the refund table no
longer wrap at 1024, Record payment is no longer the filled button on a bill
with nothing due, and the empty action column is dropped after the payout.

Remaining Mediums: Record payment stays available (outline) on a settled final
bill, because ADR0021 accepts such a payment as credit; after the payout the
tenant statement shows no trace of the paid refund, because contract 1.4.0
gives tenants no refund read; the existing header truncates a long signed-in
email at 375. No review, approval or gate is recorded by this evidence.

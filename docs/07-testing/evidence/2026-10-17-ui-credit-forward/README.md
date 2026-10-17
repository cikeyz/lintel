# UI Overpayment Credit Evidence - 2026-10-17

Branch docs/contract-1.3.0 (PR #43) after merging main 7c354f1. Same method as
the [UI statements record](../2026-10-17-ui-statements-payments/README.md):
Debian 13 aarch64, Node 22, PostgreSQL 16.15 (PGDG apt) on a local port with
migrations 001 to 015 and the four seeds, the SPA production bundle under vite
preview with /v1 proxied, headless Chromium through playwright-core and the
synthetic accounts from web/e2e/seed-accounts.ts. Values are synthetic. No
secret, cookie, token, password or connection string is recorded.

The API for the screenshots is app/ from this branch merged locally (not
pushed) with feat/rent-credit-forward, because this PR keeps the interim 409 on
POST /v1/payments and the credit behavior lands in the app/rent PR. The shots
write synthetic payments to that disposable database: 6,000.00 on
BILL-TEN-1205-04 (450.00 carried forward), 200.00 on the paid final bill
FINAL-CYC-2026-09-TEN-1205-01 (credit consumed by BILL-TEN-1205-01, which shows
credit applied) and 5,800.00 on BILL-TEN-1205-03 (the tenant view).

## What changed in web/

- Contract types regenerated for 1.3.0 (in sync).
- Payment entry: an amount above the remaining due is no longer refused. The
  dialog says, before sending, how much will be carried forward as credit to
  the next bill of this stay (or that nothing is due and the full amount
  becomes credit); after the 201 the confirmation reads
  Payment.creditForwardedCentavos back from GET /v1/payments. The ALREADY_PAID
  amount mapping is removed from this dialog (the code stays in the catalog for
  deposit apply). DUPLICATE_RESOURCE keeps its field mapping and same-key retry.
- Payments table gains a "Carried forward" column.
- Statement totals show "Carried forward as credit" (Statement.creditForwardedCentavos)
  and "Credit applied" (Statement.creditAppliedCentavos) only when non-zero;
  both are already inside the server's balance, so no figure is computed.
- web/e2e/screens.mjs: payment states pay-open, pay-hint-<amount>,
  pay-submit-<amount>, and LINTEL_ONLY to run a subset.

## Files

| File | Observation |
|---|---|
| [web-checks.txt](web-checks.txt) | Contract type drift check in sync; strict tsc exit 0 |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 7 files, 36 cases pass, including TC-FR-003-WEB-01 (now DUPLICATE_RESOURCE mapping and same-key retry), TC-FR-003-WEB-02 (overpayment accepted, credit note before sending, server credit in the confirmation, no refusal copy) and TC-FR-005-WEB-02 (credit lines only when present) |
| [web-build.txt](web-build.txt) | Production build output |
| [scores.json](scores.json) | Critique scores per screen before and after |
| [screens-probe.json](screens-probe.json) | Final run: console errors, horizontal overflow, clipped nav or button text (none) |
| [before/](before/) | Round 1 shots of the screens that changed between rounds |
| [after/](after/) | Final shots |

## Critique loop

| Screen | Widths | Before | After |
|---|---|---|---|
| Payment above the remaining due | 1280, 1024 | 97 | 100 |
| Payment on a bill with nothing due | 1280 | 98.5 | 100 |
| Payment recorded with credit | 1280 | 98.5 | 100 |
| Bill with credit carried forward | 1280, 1024 | new | 100 |
| Bill with credit applied | 1280, 1024 | 97 | 98.5 |
| Tenant statement with credit | 1280, 1024, 375 | 97 | 98.5 |
| Bill detail, payment dialog, statement detail | as before | 100 / 100 / 98.5 | unchanged |

No Critical or High in any round. Fixed between rounds: the credit note moved
out of the 12px hint into body-size text with role=status and no repeated
figure, shorter credit hints, shorter confirmation. Kept: the credit-applied
line cannot name the bill its credit came from (the contract has no source
bill), and "Carried forward as credit" wraps at 375.

## Limits

Credit left at tenancy close and the deposit interplay stay open items of
ADR0021; no screen invents an answer. No independent review is recorded.

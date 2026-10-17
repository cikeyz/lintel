# UI Statements and Payment Entry Evidence - 2026-10-17

Branch feat/ck-ui-statements-payments from main 6756795. Same executor and
method as the [UI foundation record](../2026-10-17-ui-foundation/README.md):
Debian 13 aarch64, Node 22, PostgreSQL 16.15 (PGDG apt) on a local port with
migrations 001 to 015 and the four seeds (core and care verification report
zero mismatches), the API from app/ unchanged, the SPA production bundle under
vite preview with /v1 proxied, headless Chromium through playwright-core, and
the three synthetic sign-in accounts from web/e2e/seed-accounts.ts. Values are
synthetic. No secret, cookie, token, password or connection string is
recorded. The payment-recorded shot writes one synthetic payment (2,550.00 on
BILL-TEN-1205-04) to that disposable database.

## Files

| File | Command and observation |
|---|---|
| [web-checks.txt](web-checks.txt) | Contract type drift check (in sync) and strict tsc (exit 0) |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 8 files, 34 cases pass, including TC-FR-005-WEB-01 (statement view, trace, mismatch rule) and TC-FR-003-WEB-01 (payment entry: ALREADY_PAID on the amount field with the server reason, values kept, retry with the same Idempotency-Key) |
| [web-build.txt](web-build.txt) | Production build output |
| [scores.json](scores.json) | Critique scores per screen before and after, with every issue counted |
| [screens-probe.json](screens-probe.json) | All 38 screenshots of both slices in the final run: console errors, horizontal overflow, clipped nav or button text (none clipped, no overflow) |
| [before/](before/) | Round 1 screenshots of the screens that changed |
| [after/](after/) | Final screenshots of the statement, bill and payment screens |

Console errors in screens-probe.json are the browser's "Failed to load
resource" lines for expected 401, 404 and 409 answers (signed-out session
check, wrong password, unknown unit, another tenant's statement, the
over-amount payment).

## Critique loop

| Screen | Widths | Before | After |
|---|---|---|---|
| Tenant statements | 1280, 1024, 375 | 98.5 | 100 |
| Tenant statement detail | 1280, 1024, 375 | 90 | 98.5 |
| Another tenant's statement (404) | 375 | 100 | 100 |
| Staff bills | 1280, 1024 | 96 | 100 |
| Staff bills, overdue filter | 1280 | 96 | 100 |
| Staff bill detail | 1280, 1024 | 91.5 | 100 |
| Record payment dialog | 1280, 1024 | 100 | 100 |
| Payment above the remaining due (409) | 1280 | 96 | 100 |
| Payment recorded | 1280 | new | 98.5 |

No Critical in any round. Fixed between rounds: tenants see the share in words
without charge and rule codes, amounts match their descriptions in size, the
rent line no longer repeats its kind, lines and totals share one panel, titles
are the bill number alone, list rows show overdue as amber text instead of a
column of chips, the payment action sits under the total it acts on, and a
field-level refusal also shows the server reason (NFR-USE-002).

The dialog shots are captured at viewport size because the overlay is fixed
to the viewport; the before shot of the 409 state was a full-page capture,
which is why its overlay stops at 800px.

## Coverage and limits

Screens read GET /v1/statements, GET /v1/statements/{id}, GET /v1/bills (with
the status filter), GET /v1/bills/{id} and GET /v1/payments?billId=, and write
POST /v1/payments with CSRF and an Idempotency-Key. ADR0021 (overpayment
becomes credit) is accepted but not yet on the wire in contract 1.2.0; the
API still answers 409 ALREADY_PAID, which is what the dialog shows. When the
contract adds the credit fields, the generated types and the strict Zod
parsing will fail the web CI job until the screens are updated, by design.
Deposit settlement, adjustments, print view (NFR-USE-003 beyond the mismatch
rule) and UAT are not built or executed. No independent review is recorded.

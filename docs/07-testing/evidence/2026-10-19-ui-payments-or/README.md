# Payment OR number, method and statement names (web) - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container). Branch feat/ck-payment-receipt-web from PR #87 (contract 1.9.0
and migration 019, 19fe335), with PR #88 (feat/ck-payment-receipt-app,
063af8c) merged in. No contract, schema or app/ change in this branch: the
screens use ADR0029 as published in contract 1.9.0 and applied by the app.

## What was built (web/)

| Screen | Route | API |
|---|---|---|
| Record payment dialog: required Payment method (Cash, GCash, Maya, Bank transfer, Check, Other), optional OR number (capitals as typed, contract pattern checked before sending) | /bills/:billNumber | POST /v1/payments (paymentMethod, officialReceiptNumber when entered), GET /v1/auth/me once on 403 CSRF_TOKEN |
| Payments on this bill: method and OR number per payment, "Not recorded" for null; one block per payment below 768px | /bills/:billNumber | GET /v1/payments?billId |
| Payment receipt: property under the wordmark, OR number with the title, Received from (tenant), Method | /bills/:billNumber/receipts/:reference | GET /v1/bills/{id}, GET /v1/payments?billId |
| Statement: Tenant (staff only) and Property | /bills/:billNumber, /statements/:billNumber | GET /v1/bills/{id}, GET /v1/statements/{id} |
| Printed statement: Billed to and Property, staff and tenant | /bills/:billNumber/print, /statements/:billNumber/print | the same reads |
| Tenant statement list: property under each statement only when the stays span more than one property | /statements | GET /v1/statements |

Code: web/src/lib/payment.ts (method labels, Not recorded, the OR check with
contracts/zod OFFICIAL_RECEIPT_PATTERN, the 409 and 400 copy),
web/src/pages/BillDetail.tsx (dialog and payment list), web/src/pages/Print.tsx,
web/src/components/StatementView.tsx, web/src/pages/Statements.tsx,
web/src/api/csrf.ts (the CSRF re-read, moved out of api/maintenance.ts so the
payment write shares it), web/src/components/ui/Select.tsx (greyed
placeholder, aria-describedby, fullWidth). Role rules are in
docs/04-ui/role-visibility.md. Gaps are in web/README.md.

## Tests

| File | What it shows |
|---|---|
| [web-tests.txt](web-tests.txt) | Vitest on the merged branch: 22 files, 166 tests pass, including TC-FR-003-WEB-04..07 and TC-FR-005-WEB-04..05 (web/tests/payment-or.test.tsx) and TC-FR-003-WEB-01..02 now choosing a method |
| [typecheck.txt](typecheck.txt) | Strict tsc --noEmit for web/ |
| [contract-check.txt](contract-check.txt) | web contract:check: schema.d.ts in sync with contracts/openapi.yaml 1.9.0 |
| [a11y.txt](a11y.txt) | web/e2e/a11y.mjs (the local CI a11y job): 82 axe scans and 8 keyboard checks, 0 violations of any impact, 0 failed checks; 11 scans (the OR refusal in the dialog at 1280 and 375, a recorded payment, the payment list at 1280 and 375, the 80 mm receipt at 1280 and 375, the A4 receipt, the staff printed statement and the tenant printed statement at 1280 and 375) and the keyboard check of the method select are new |

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs, `LINTEL_ONLY='^or-'`)
against vite preview (port 4273) with /v1 proxied to the real API (port 3581)
on a disposable PostgreSQL 16 database (lintel_orweb_ui) built from the four
seeds, then web/e2e/seed-accounts.ts, web/e2e/seed-payment.ts (OR-UI-0001,
cash, OR 0001234) and web/e2e/seed-payment-or.ts (OR-UI-0002, GCash, no OR;
OR-UI-LEGACY inserted in SQL with neither, the shape of a payment recorded
before migration 019). Writes go through the screens in the listed order;
or-payment-submit records OR-000125 by Bank transfer.

Rounds: round 1 ran on the PR #87 app code (before/), where a taken OR number
answers 500 because the 23505 from the migration 019 trigger was not yet
mapped, so the 409 state was skipped; round 2 ran on the merged PR #88 app and
shot the 409 for the first time (before/*-round2.png); round 3 is the final
run on a fresh database (after/, 44 shots plus the print PDFs; no horizontal
overflow and no clipped control in [screens-probe.json](screens-probe.json)).
The only browser console errors are the two 409 responses of the taken-OR
state, which Chromium logs for any 4xx. The round 1 shot of the open dialog at
1280 caught the overlay before the dialog painted (the first shot of that
run); rounds 2 and 3 show the dialog.

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 or above with no Critical and no High. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | First scored | Final |
|---|---|---|---|
| Bill payments list (landlord, BILL-TEN-1205-04) | 1280, 1024, 375 | 84 | 100 |
| Bill after a payment (OR-000125 listed) | 1280, 1024, 375 | 84 | 100 |
| Record payment dialog | 1280, 1024, 375 | 97 | 100 |
| Record payment, OR typed in small letters (shown in capitals) | 1280, 375 | 98.5 | 100 |
| Record payment sent empty (refused in the page) | 1280, 375 | 97 | 98.5 |
| Record payment, malformed OR number (refused in the page) | 1280, 375 | 100 | 100 |
| Record payment, taken OR number (409 on officialReceiptNumber) | 1280, 375 | 100 | 100 |
| Record payment submitted, toast | 1280 | 100 | 100 |
| Receipt, 80 mm roll | 1280, 1024, 375 | 97 | 100 |
| Receipt, A4 | 1280, 1024, 375 | 97 | 100 |
| Receipt of a pre-019 payment (Not recorded) | 1280, 1024, 375 | 97 | 100 |
| Tenant opening a receipt (not available) | 1280, 1024, 375 | 100 | 100 |
| Tenant statement list | 1280, 1024, 375 | 100 | 100 |
| Tenant statement detail (property shown) | 1280, 1024, 375 | 100 | 100 |
| Printed statement, tenant | 1280, 1024, 375, print media | 100 | 100 |
| Printed statement, staff | 1280, 1024, 375 | 100 | 100 |

### Findings

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Bill payments list | first | Critical | At 1024 the Receipt link was cut off at the panel edge (7 columns in the two-thirds panel) |
| Bill payments list | first | High | At 1280 references and codes broke at their hyphens and the recorded time wrapped to three lines |
| Bill payments list | first | High | At 375 the payment table made the page scroll sideways |
| Bill after a payment | round 2 | Medium | Below 768px each block read "Receipt Receipt" (a fact labelled with its own link text) |
| Record payment dialog | first | Medium | The method placeholder was drawn in the same ink as a chosen value |
| Record payment dialog | first | Medium | The OR hint ran to three lines at 375 |
| Record payment sent empty | final | Medium | The select marks its error with a red border only, while text fields also take a red tint (accepted: border, error line and aria-invalid carry it) |
| Receipts (80 mm, A4, pre-019) | first | Medium | The OR number was the third of nine rows instead of sitting with the title |
| Receipts (80 mm, A4, pre-019) | first | Medium | The issuing property was a row instead of standing with the wordmark |

After round 3 the print toolbar became a `header` landmark (same classes, so the shots are unchanged) to clear the axe region notes on the print views.

Fixes between rounds: the payment list puts the recorded time under the
reference, keeps every code on one line, drops the Carried forward column for
a line under the amount shown only when credit was carried, and lists each
payment as a block below 768px with the Receipt link beside its reference;
the Select greys its placeholder; the OR hint is one short sentence; the
receipt prints the property under the wordmark and "OR number ..." under its
title.

No review, approval or sign-off is recorded by this evidence.

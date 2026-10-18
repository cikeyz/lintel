# Missing web screens (dashboard, deposit, adjustment, password, print) - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container). Branch feat/ck-web-missing-screens from main 76b76fc; CI on the
PR head is the record of the CI run. No contract, schema or app/ change: every
screen uses a route that exists in contracts/routes.json and app/.

## What was built (web/)

| Screen | Route | API |
|---|---|---|
| Property dashboard, the staff start page | /dashboard | GET /v1/dashboard/summary?propertyCode, GET /v1/inspections?propertyCode, GET /v1/maintenance-tasks?propertyCode |
| Deposit entry | /stays/:tenancyCode/deposit | GET /v1/tenancies/{id}, GET and POST /v1/tenancies/{id}/deposit-settlements, GET /v1/bills?tenancyId |
| Post adjustment | dialog on /bills/:billNumber | POST /v1/bills/{id}/adjustments |
| Change password | on /account | PATCH /v1/auth/me, then GET /v1/auth/me |
| Printable statement (A4) | /bills/:billNumber/print, /statements/:billNumber/print | GET /v1/bills/{id}, GET /v1/statements/{id} |
| Payment receipt (80 mm roll or A4) | /bills/:billNumber/receipts/:reference | GET /v1/bills/{id}, GET /v1/payments?billId |

Code: web/src/pages/Dashboard.tsx, web/src/pages/Deposit.tsx,
web/src/components/AdjustmentDialog.tsx, web/src/components/PasswordChange.tsx,
web/src/pages/Print.tsx, web/src/styles/print.css, routes in web/src/App.tsx,
navigation in web/src/shell/nav.ts, hooks in web/src/api/queries.ts. The
tokens and theme files are not changed; the brand area on paper is the plain
"lintel" wordmark in text (no logo is chosen). API gaps are listed in
web/README.md under Gaps.

## Tests

| File | What it shows |
|---|---|
| [web-tests.txt](web-tests.txt) | Vitest verbose: 16 files, 102 cases pass, including TC-FR-016-WEB-01/02, TC-FR-007-WEB-05..07, TC-FR-006-WEB-01, TC-FR-008-WEB-02..04, TC-FR-005-WEB-03 and TC-FR-003-WEB-03 |
| [typecheck.txt](typecheck.txt) | Strict tsc --noEmit for web/ |
| [contract-check.txt](contract-check.txt) | web contract:check: schema.d.ts in sync with contracts/openapi.yaml |

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs) against vite preview
with /v1 proxied to the real API on PostgreSQL 16, the four seeds plus
web/e2e/seed-accounts.ts and web/e2e/seed-payment.ts (payment OR-UI-0001 on
BILL-TEN-1205-04 through POST /v1/payments), on disposable databases. The
deposit, adjustment and password shots write through the screens themselves
in the order listed in screens.mjs; password-submit runs on its own fresh
copy. LINTEL_WAIT_MS raised the waits on a loaded machine; the shots ran in three runs on fresh databases (the reads and deposit refusals, the writes from the deposit refund on, and password-submit). Print views also
save the PDF Chromium prints with the CSS page size: every statement and A4
receipt is one 595 x 842 pt page (A4); the 80 mm receipt is one 227 x 567 pt
page (80 x 200 mm). Renders of two PDFs are in after/ (*-pdf-render.png).

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 or above with no Critical.

| Screen | Widths | Round 1 | Final |
|---|---|---|---|
| Dashboard (landlord) | 1280, 1024, 375 | 97 | 98.5 |
| Dashboard (admin) | 1280 | 98.5 | 100 |
| Deposit, open pool | 1280, 1024, 375 | 98.5 | 98.5 |
| Deposit, settled (seed TEN-1205-01) | 1280, 1024 | 100 | 100 |
| Post deposit entry dialog | 1280, 375 | 100 | 100 |
| Deposit refusals in the page (over held, early settle, apply on an active stay) | 1280 | 100 | 100 |
| Deposit apply over the final bill's due (server 409 ALREADY_PAID) | 1280 | 100 | 100 |
| Deposit refund and settle posted | 1280 | 100 | 100 |
| Deposit after settle | 1280, 1024 | 98.5 | 100 |
| Tenant on a deposit address (blocked) | 1280, 1024, 375 | 100 | 100 |
| Post adjustment dialog | 1280, 375 | 98.5 | 100 |
| Post adjustment, nothing entered | 1280 | 100 | 100 |
| Adjustment posted, bill with the new line | 1280, 1024 | 100 | 100 |
| Account with Change password | 1280, 1024 | 100 | 100 |
| Password repeat mismatch (tenant) | 1280, 1024, 375 | 100 | 100 |
| Common password refused by the server (tenant) | 1280, 1024, 375 | 100 | 100 |
| Wrong current password | 1280 | 100 | 100 |
| Password changed | 1280 | 100 | 100 |
| Printable statement (staff, regular and final) | 1280, 1024 | 100 | 100 |
| Printable statement (tenant) | 1280, 1024, 375 | 98.5 | 100 |
| Printable statement, print media and PDF (A4, 1 page) | 1280 | 100 | 100 |
| Receipt, 80 mm roll | 1280, 1024 | 94.5 | 98.5 |
| Receipt, print media and PDF (80 x 200 mm, 1 page) | 1280 | 96 | 100 |
| Receipt, A4 | 1280, 1024 | 100 | 100 |
| Receipt reference not on the bill | 1280 | 100 | 100 |
| Tenant on a receipt address (blocked) | 375 | 100 | 100 |

Round 1 High, fixed: the 80 mm receipt printed a second, blank A4 page
(the toast region after the sheet opened a default page); the roll page is
now set on the body. Mediums fixed: the dashboard's primary action now goes
straight to the one pending inspection (or the property's list when several
wait) and the figure column is tighter; the settled-deposit sentence leaves
out zero parts; the adjustment dialog uses the action's verb; the printed
total-due date no longer breaks mid-phrase at 375.

Remaining Mediums: the dashboard shows the one pending inspection as a
figure and as the only table row; the deposit page links to the final bill
only from apply rows (no stay screen exists); the receipt toolbar is A4 wide
above an 80 mm sheet.

| File | What it shows |
|---|---|
| [scores.json](scores.json) | Findings and scores per screen, round 1 and final |
| [screens-probe.json](screens-probe.json) | Final runs: console errors, horizontal overflow and clipped controls per shot (none overflow or clip) |
| [before/](before/) | Round 1 shots of the screens that changed, and the two-page receipt PDF |
| [after/](after/) | Final shots and PDFs |

The browser logs 409, 400 and 401 on the shots that test those refusals
(deposit apply over the final bill's due, common password, wrong current
password); no other console errors.

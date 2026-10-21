# Tenant payments page and acknowledgement receipt (ADR0034) - UI evidence

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0034). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). The app evidence
of ADR0034 (red before, mutation controls, the tenant read) stays in
[2026-10-20-tenant-receipt](../2026-10-20-tenant-receipt/README.md); this
folder holds the critique of the web screens. The local CI comment on the PR
head is the record of the CI run.

## Screens

| Screen | Route | API |
|---|---|---|
| Payments (tenant): one row per payment of the tenant's own bills, newest first, with the time received and the reference, the bill (link to its statement), the method, the OR number on file ("Not recorded" when none), the amount (with the part carried to the next bill when there was one) and a Receipt link; one block per payment below 768px; an empty state that says receipts appear here | /payments | GET /v1/payments (every page) |
| Acknowledgement receipt (tenant): A4 by default, the 80 mm roll on request (?paper=80mm), no app shell; another tenant's bill or an unknown reference reads "Receipt not found" with the way back to payments | /payments/:billNumber/receipts/:reference | GET /v1/statements/{id}, GET /v1/payments?billId |
| Acknowledgement receipt (staff): the same document, 80 mm by default, titled "Acknowledgement receipt" (was "Payment receipt") | /bills/:billNumber/receipts/:reference | GET /v1/bills/{id}, GET /v1/payments?billId |
| Tenant navigation: a Payments section after Statements, active on a receipt | every tenant screen | none |

Every receipt carries the ADR0034 D7 notice under its title, exactly
"Acknowledgement of payment received. This is not a BIR official receipt or
invoice.", and labels the OR number "OR number on file". The four PDFs in
after/ were checked with pdftotext: each contains that sentence verbatim.

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs, `LINTEL_ONLY='^tr-'`,
`LINTEL_ACCOUNTS` naming demo.admin, demo.landlord and demo.tenant01, the
documented demo-only password) against vite preview (port 4195) and the real
API (port 3495) on a disposable PostgreSQL 16.15 database migrated to 021 and
loaded with the demo seed (app/demo/seed-demo.ts: 2 properties, 12 tenants,
37 bills, 35 payments). The branch head includes the app PR's branch
(feat/app-tenant-payments at 11a1224, which carries main fa24763 with
contracts 1.11.0 to 1.14.0). The shots use the demo tenant's payment
DEMO-GCASH-0025 on BILL-2026-09-TEN-DEMO-01 and a bill of another demo tenant
for the not-found state.

- before/ is round 1 (2026-10-20, the first build of the screens).
- after/ is the final round, re-shot on 2026-10-21 on this branch head after
  the merge of the app branch. In after/screens.json no screen has horizontal
  overflow or a clipped control; the only browser console messages are the
  two expected 404 responses on the not-found screen (the server's answer for
  another tenant's bill).

The first re-shoot attempt after the merge stopped at the receipt: the web
build failed on a test fixture missing the contract 1.13.0 Statement fields
(propertyAddressLine, propertyCity, stay), so vite preview served an older
build whose strict schema refused the new fields ("The server sent data this
page does not understand"). The fixture in web/tests/tenant-receipt.test.tsx
now carries those fields; the re-shoot in after/ is on that build.

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium), against the banned
list of the Lintel UI rules. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | Round 1 | Final (2026-10-21) |
|---|---|---|---|
| Tenant payments | 1280, 1024, 375 | 98.5 | 100 |
| Tenant receipt, A4 (and the A4 print media at 1280) | 1280, 1024, 375 | 94.5 | 100 |
| Tenant receipt, 80 mm roll | 1280, 1024, 375 | 100 | 100 |
| Tenant opening another tenant's receipt (not found) | 1280, 1024, 375 | 98.5 | 100 |
| Staff receipt of the same payment, 80 mm | 1280, 1024, 375 | 100 | 100 |
| Tenant statement list with the Payments section in the menu | 375 | 100 | 100 |

No screen has a Critical finding in either round.

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Tenant receipt, A4 | round 1 | High | At 375 the A4 header kept two columns: the property name ran to four lines beside the wordmark and the title broke over two lines |
| Tenant receipt, A4 | round 1 | Medium | At 375 the bill code broke inside a segment ("BILL-2026-09-TEN-DEM / O-01") instead of at a hyphen |
| Tenant payments | round 1 | Medium | The carried-over part read "as credit" in the table and "carried to the next bill" in the phone blocks, two wordings for one fact |
| Tenant opening another tenant's receipt | round 1 | Medium | The not-found copy spoke of "your properties", which a tenant does not have |

Fixes between rounds: the A4 header stacks below 768px, codes on the receipt
wrap only at their hyphens, the table uses "carried to the next bill" like the
phone blocks, and the tenant not-found copy says the receipt is not one of
your payments and to open it from the payments list. The notice keeps the
full D7 wording (83ad4f0).

Outside this change: at 375 the statement list (unchanged here) breaks bill
codes at their hyphens inside the link (after/tr-statements-375.png).

No review, approval or sign-off is recorded by this evidence.

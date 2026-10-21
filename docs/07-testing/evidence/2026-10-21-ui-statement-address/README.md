# ADR0033 statement address and stay space: web critique

Web evidence for FR-005 (ADR0033, contract 1.13.0 fields; main carries contract 1.14.0, whose web types add nothing to the Statement). The contract and app evidence of the same decision is in [2026-10-20-statement-address](../2026-10-20-statement-address/README.md).

Provenance: the shots below were taken on 320c841 (the StayText fix), before the merge of main fa24763 into this branch. The merge changed no file the statement screens use (in web/ it brings only the regenerated contract types and the maintenance task status words), so the screens were not re-shot; 7025ecc changed only the test matchers.

## Web: Address and Space on screen and on paper

| Screen | Route | API |
|---|---|---|
| Bill (staff): Address (line, city under it) and Space (the stay in words, the code of the finest level under it) after Property | /bills/:billNumber | GET /v1/bills/{id} |
| Statement (tenant): Address and Space, no space code | /statements/:billNumber | GET /v1/statements/{id} |
| Printed statement, staff and tenant: Address on one line, Space | /bills/:billNumber/print, /statements/:billNumber/print | the same reads |

Code: web/src/lib/place.ts (addressText, stayParts, stayText, stayCode),
web/src/components/StayText.tsx ("unit <code>" kept on one line),
web/src/components/StatementView.tsx, web/src/pages/Print.tsx. The space
reads "B1 in BR1, unit U-1205" (bed), "BR1, unit U-1205" (room) or "Whole
unit U-1205" (unit), from the server's labels and codes only. Tests:
web/tests/statement-address.test.tsx (TC-FR-005-WEB-07, -08). Role rules are
in docs/04-ui/role-visibility.md; gaps in web/README.md.

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs,
`LINTEL_ONLY='^demo-place'`, `LINTEL_ACCOUNTS` naming demo.admin,
demo.landlord and demo.tenant01, the documented demo-only password) against
vite preview (port 4333) and the real API (port 3633) on a disposable
PostgreSQL 16.15 database migrated to 019 and loaded with the demo seed
(app/demo/seed-demo.ts: 2 properties, 16 beds, 12 stays, 37 bills). The demo
stays are all beds; the room and whole-unit grains are covered by the web
and app tests. before/ is round 1 (the first build of the two rows), after/
is round 2 (14 shots and the two print PDFs; no horizontal overflow, no
clipped control and no browser console error in
[screens-probe.json](screens-probe.json)).

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 with no Critical and no High. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | Round 1 | Final |
|---|---|---|---|
| Tenant statement, BILL-2026-09-TEN-DEMO-01 | 1280, 1024, 375 | 94.5 | 98.5 |
| Tenant printed statement | 1280, 1024, 375 | 94.5 | 98.5 |
| Staff bill, BILL-2026-09-TEN-DEMO-01 (PROP-DEMO-SMP) | 1280, 1024 | 94.5 | 98.5 |
| Staff bill, BILL-2026-09-TEN-DEMO-10 (PROP-DEMO-KTP) | 1280, 1024 | 94.5 | 98.5 |
| Staff printed statement | 1280, 1024, 375 | 94.5 | 98.5 |

| Screen | Round | Severity | Finding |
|---|---|---|---|
| All five | round 1 | High | "unit U-SMP-0801" broke at the code's hyphens (1024 on the bill and statement pages, 375 on paper) |
| All five | round 1, final | Medium | The server's room label "Bedroom 1 (4-share, AC)" breaks at its own hyphen at the narrowest width (server text; accepted) |

Fix between rounds: StayText keeps "unit <code>" in one no-wrap span, and the
staff code line does not wrap.

Outside this change: at 375 (not a required width for staff screens) the
staff bill's Lines and totals table is cut at the right edge because the
charge and rule codes do not wrap; the table is unchanged here
(after/demo-place-bill-375.png).

No review, approval or sign-off is recorded by this evidence.

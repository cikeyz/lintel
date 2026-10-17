# Inspection perform write (ADR0024) - evidence

Date: 2026-10-17. Decided by Hark under delegation from CK (ADR0024). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part landed in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.7.0

No path, field, schema or Problem code is added or removed. wire-rules.md
gains "Rulings applied in 1.7.0" (the answers of
POST /v1/inspections/{inspectionCode}/complete and the one-record-per-asset
409 on POST /v1/condition-records); the version moves to 1.7.0 in the YAML,
routes.json, the inventory, the package files and the documents that name it.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The new regressions against the 1.6.0 YAML and wire rules: TC-NFR-API-001-CONTRACT-10 fails (version 1.6.0, no 1.7.0 rulings); 31 pass, 1 failed. TC-FR-012-CONTRACT-03 is a shape guard that already holds. |
| [contract-green.txt](contract-green.txt) | 32 of 32 contract regressions pass on 1.7.0. |
| [contract-check.txt](contract-check.txt) | The contract checker: no schema, route or golden drift (150 schemas). |

The contract typecheck passes, web contract:check reports the generated types
in sync, and app tests/http-core.test.ts (contract version 1.7.0) passes 13 of
13.

## Route (app/)

`POST /v1/inspections/{inspectionCode}/complete` in
app/care/inspection-perform-routes.ts and the ADR0024 D4 answer in
app/care/asset-writes.ts; tests in app/tests/inspection-perform.test.ts
(TC-FR-012-APP-31..38, unique fixture prefix IPF).

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The eight new cases against main's app/core/app.ts and app/care/asset-writes.ts (route not mounted, no D4 check): 8 failed of 8 (404 where 200, 422 and 409 are expected). |
| [app-green.txt](app-green.txt) | The eight cases pass with the route. |
| [app-suite.txt](app-suite.txt) | The whole application suite in one process, as CI runs it: 32 files, 194 cases pass. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | 14 targeted source mutations, each run against the new cases and each killed (14 of 14), including the scope predicate, every refusal, the 200/UPDATED result, the audit action, the performer, the explicit already-performed check together with its 55000 mapping, and the D4 check on condition record create. |
| [app-typecheck.txt](app-typecheck.txt) | Strict tsc --noEmit for app/. |

One mutation note: removing only the explicit already-performed check is
answered identically by lintel_guard_inspection (55000 maps to the same 422,
ADR0024 D9), so the mutation removes the check and its mapping together.

## Web (web/)

The staff checklist on the inspection page (ADR0024 D10): a pending
inspection lists the assets that apply to the stay (unit-level items and the
stay's own room or bed, registered by the request and not retired by then)
with the move-in record beside each on a move-out; Record condition sends
`POST /v1/condition-records` with code `COND-<inspectionCode>-<assetCode>`;
Mark inspection performed stays off until every applicable asset has a record
and sends `POST /v1/inspections/{inspectionCode}/complete` with every
condition code of the inspection; the page refetches after each write, so a
performed move-out shows its comparison and the damage charge panel without a
reload. Code: web/src/components/InspectionChecklist.tsx,
web/src/pages/InspectionDetail.tsx, web/src/api/queries.ts, web/src/lib/care.ts;
tests in web/tests/inspection-perform.test.tsx (TC-FR-012-WEB-03..06).

Fixed in this change: `useStayAssets` validated `GET /v1/rooms/{roomCode}` as
`Room` while the route answers `RoomDetail` (the test stub was Room-shaped
too and is now a RoomDetail). When another session performs the inspection
while a record or perform dialog is open, the 422 refetch unmounts the
checklist; the page now keeps the explanation above the performed view.

| File | What it shows |
|---|---|
| [web/web-tests.txt](web/web-tests.txt) | Vitest verbose: 12 files, 80 cases pass, including TC-FR-012-WEB-03..06 (15 cases). The new "performed by another session meanwhile" case fails without the page notice (checked by removing the prop). |
| [web/scores.json](web/scores.json) | Critique findings and scores per screen and width, round 1 and final, and the PR #60 re-run |
| [web/screens-probe.json](web/screens-probe.json) | Final runs: console errors, horizontal overflow and clipped controls per shot (none overflow or clip) |
| [web/before/](web/before/) | Round 1 shots of the screens that changed, and the not-ready shot of the lost refusal |
| [web/after/](web/after/) | Final checklist shots |
| [web/pr60-after/](web/pr60-after/) | The PR #60 inspection and charge shots re-run on the new seed-inspections.ts |

Typecheck, contract:check (in sync with contracts/openapi.yaml) and the
production build pass.

### Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs) against vite preview
with /v1 proxied to the real API on PostgreSQL 16 (local, port 55480), the four
seeds plus web/e2e/seed-accounts.ts, on disposable databases. Fixtures:
web/e2e/seed-move-in.ts assigns TEN-1205-07 to the vacant bed U-1205-BR1-B2
through `POST /v1/tenancies` (the pending move-in INSP-IN-TEN-1205-07);
`web/e2e/seed-inspections.ts --reports-only` files the three TEN-1205-02
damage reports and leaves INSP-OUT-TEN-1205-02 pending, so the screens record
the condition and perform it themselves. The writes run in order on one
database; each perform-stale shot runs on its own fresh copy.

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium).

| Screen | Widths | Round 1 | Final |
|---|---|---|---|
| Pending move-in checklist | 1280, 1024, 375 | 96 / 96 / 100 | 100 |
| Pending move-out checklist | 1280, 1024, 375 | 96 / 96 / 100 | 100 |
| Record condition dialog (condition entry) | 1280, 375 | 98.5 | 100 |
| Record condition, nothing entered (field error) | 1280 | 98.5 | 100 |
| Condition recorded | 1280 | 94.5 | 100 |
| Checklist complete, Mark inspection performed enabled | 1280, 1024, 375 | 94.5 / 94.5 / 98.5 | 100 |
| Mark inspection performed dialog | 1280, 375 | 98.5 | 100 |
| Inspection performed | 1280 | 100 | 100 |
| After perform, damage charge panel with Record damage charge | 1280, 1024, 375 | 96 / 100 / 100 | 100 |
| Error: performed by another session while the dialog was open | 1280, 375 | 92 / 92 | 100 / 98.5 |
| Tenant on a pending or performed inspection address (blocked) | 1280, 1024, 375 | 100 | 100 |

Round 1 Critical, fixed: a perform refused because another session performed
first lost its explanation (the refetch unmounted the dialog). Highs, fixed:
the disabled Mark inspection performed button spanned the panel at 1024 and
above (the footer used `sm:`, which the Lintel tokens do not define; now
`md:`); one shot was taken while a panel was still loading (screens.mjs now
waits for every Loading status to go). Mediums, fixed: the free-text
Condition field drew a select arrow; "All 1 asset ... have" and "1 condition
record become".

Remaining Medium: at 375 the earlier Condition recorded toast covers the
content under it for its 6 seconds on the stale shot.

The browser logs 404 for `GET /v1/inspections/{inspectionCode}/verified-charge`
on an uncharged move-out (the contract's "no charge yet", read as empty) and
422 on the stale shots (the refusal under test); no other console errors.

### seed-inspections.ts through the API, PR #60 re-run

web/e2e/seed-inspections.ts no longer sets performed_at in SQL: signed in as
ui.landlord (web/e2e/api-session.ts: cookie, Origin, X-CSRF-Token and a fresh
Idempotency-Key per write), it records the move-out condition
`COND-INSP-OUT-TEN-1205-02-ASSET-U-1205-BR1-B2` through
`POST /v1/condition-records` and performs the inspection through
`POST /v1/inspections/{inspectionCode}/complete`. The three damage reports
stay in SQL (filed first, before the perform). On the fixture database the
inspection is performed by ui.landlord with that one record.

| Screen (PR #60) | Widths | PR #60 final | Re-run |
|---|---|---|---|
| Inspection list (all, filtered, empty, admin) | 1280, 1024, 375 | 100 / 100 / 98.5 | 100 / 100 / 98.5 |
| Move-in inspection | 1280, 1024, 375 | 100 | 100 |
| Move-out inspection, charge recorded (seed and new) | 1280, 1024, 375 | 98.5 | 98.5 |
| Move-out inspection, ready to charge | 1280, 1024, 375 | 100 | 100 |
| Record damage charge dialog, fields missing | 1280, 1024, 375 | 100 | 100 |
| Charge recorded (toast) | 1280 | 100 | 100 |
| 409 while the dialog was open | 1280, 375 | 100 / 98.5 | 100 / 98.5 |

The remaining Mediums are PR #60's (an evidence reference wraps in the charge
column, the long list on a phone, the kept form after a 409 at 375).

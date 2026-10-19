# Changelog

Versions follow the release catalog in [docs/releases.md](docs/releases.md). Dates below record development milestones; GitHub records the actual publication date. The API contract has its own version, currently 1.8.0. Versions before 1.0 describe a developing prototype.

## Unreleased

- Add ADR0027 (decided by Hark under delegation from CK 2026-10-19): the billing run is the published `POST /v1/billing/runs`; one transaction locks the open cycle, bills every non-cancelled stay of the property overlapping the period (one regular bill `BILL-<YYYY-MM>-<tenancyCode>` with the full pinned rent, no proration), allocates each charge by its single matching active rule (equal, room_based, occupancy_day and fixed by Largest Remainder with tenancy_id ascending; individual charges whole; restricted spaces outside the shared denominators), queues one reminder outbox row per bill, posts the cycle with a hashed run key and writes audit `BILLING_RUN`; 201 `POSTED` with resultId the cycleCode; a posted cycle is a 200 zero-write existing result; 422 rule FR-004 for rule, fixed-share and recipient refusals; 409 `DUPLICATE_RESOURCE` naming cycleCode for a taken bill number; the demo seed moves to the route (supersedes ADR0026 in part); no migration and no contract change; open items listed.
- Record v0.14.0 in CHANGELOG.md and docs/releases.md.

## [0.14.0] - 2026-10-19

Source: `a1ad8ab`. Changes: #65 to #78.

- Cut CI's GitHub Actions minutes (workflow only; no check removed): CI runs once per change on its pull request (GitHub tests the PR merged onto main) instead of on both the push and the pull request, and no longer on the push to main; a newer push cancels the older run; a new `changes` job lists the changed paths so each job runs only when its files change (contracts for contracts/, database jobs for db/, app for app/, db/ or contracts/, web for web/ or contracts/, web-a11y for web/, app/ or db/, docker for the Dockerfile, compose, docker/ or the app and web package files; docs-baseline always). Editing the workflow, or a manual Run workflow, runs every job.
- Add `POST /v1/tenancies/{id}/transfer` (ADR0025, contract 1.8.0): staff move a tenant from an active stay to another space of the same property in one transaction; the old stay is end-dated at transferDate (move-out inspection and final bill header as on close), the new stay opens from transferDate (move-in inspection), and history records paired transfer_out/transfer_in (migration 018); deposit and credit stay with the old stay (201 `CREATED`, resultId the new tenancyCode, audit `TENANCY_TRANSFER`); 404 scope; 400 on billingCycleCode, space (another property or the same space), rateCode and transferDate; 409 `ALREADY_ENDED`, `DUPLICATE_RESOURCE` and the booking guard codes with the old stay left open; a last-slot race commits once. TC-FR-002-APP-23..27 added; app/README records the route and the ADR0025 open items.
- API contract 1.8.0 (ADR0025): wire-rules.md publishes the tenancy transfer answers on the existing `POST /v1/tenancies/{id}/transfer` (staff only; one transaction closes the old stay and opens the new one in another space of the same property; paired transfer_out/transfer_in history; move-out inspection and final bill header on the old stay, move-in inspection on the new; deposit and credit stay with the old stay; 404 scope; 400 on billingCycleCode, space (another property or the same space), rateCode and transferDate; 409 `ALREADY_ENDED`, `DUPLICATE_RESOURCE` naming tenancyCode and the booking guard codes; refusals write nothing; 201 `CREATED` with resultId the new tenancyCode). No path, field, schema or Problem code added or removed. TC-NFR-API-001-CONTRACT-11 and TC-FR-002-CONTRACT-02 added.
- Add migration 018 for ADR0025: lintel_tenancy_effects records transfer_out (audit `TRANSFER_OUT`) when the stay named in the transaction-local `lintel.transfer_from_tenancy_id` ends, and transfer_in (audit `TRANSFER_IN`) for an insert that continues that ended stay of the same tenant (otherwise 23514); a deferred constraint trigger `check_transfer_pair` refuses a lone transfer leg at commit. Plain closes and assigns keep move_out/assign. No table, column or index change; the Drizzle checker lists the constraint trigger as SQL-owned. TC-FR-002-PG16-03/04 added.
- Add ADR0025 (decided by Hark under delegation from CK 2026-10-19): the tenancy transfer is the published `POST /v1/tenancies/{id}/transfer`; one transaction closes the old stay (upper bound = transferDate, closed_at; no other column changes) and opens the new row; history records one transfer_out and one transfer_in row instead of move_out/assign (migration 018: lintel_tenancy_effects reads `lintel.transfer_from_tenancy_id`, and a deferred check refuses a lone leg at commit); the old stay still gets its move-out inspection and final bill header, the new stay its move-in inspection; the deposit pool and credit stay with the old tenancy (ADR0021/0022); same property and a different space only (400); 201 `CREATED` with resultId the new tenancyCode, audit `TENANCY_TRANSFER` plus trigger rows `TRANSFER_OUT`/`TRANSFER_IN`; open items listed.
- Refresh the model and architecture renders (docs and generator only; no app or schema change): scripts/render_models.py derives every count from erd.dbml, db/migrations (table set and CREATE VIEW definitions, now 36 tables and 4 views including v_credit_refund) and the PRD module ranges instead of hard-coding them, stops if the DBML and migration table sets differ, takes the sheet date from `--as-of` (default the run date) and rewrites the Scripted inventory of docs/02-data/erd-draft.md. The ERD, use-case, damage-flow and C4 exports are re-rendered; c4-context.md, c4-containers.md and the architecture README describe main as built after ADR0026 (one Docker runtime image runs the API, which serves the SPA on one origin, and the worker; the local Compose stack adds PostgreSQL 16, migrate and the demo seed; no public deployment; evidence store not built), and the C4 container render draws the image as a boundary around the API and worker.
- Send the contract's `X-Idempotent-Replay` header app-wide: every 200/201 success of a committed-domain-key route carries `true` on a same-key replay (`DUPLICATE_IGNORED`) and `false` on the first commit, from the shared response writer; problems, reads and auth routes carry none. No contract change (the header is in every such response since 1.0.0). TC-FR-024-APP-09/10 added; app/README drops the gap.
- Make Lintel deployable and demo-ready (ADR0026, decided by Hark under delegation from CK): the Hono app serves the built web/ SPA from the API origin when `APP_WEB_ROOT` is set (index.html fallback for client routes, immutable year-long caching for hashed /assets/ files, no-cache for index.html, the /v1 API unchanged); `APP_HOST` sets the listen address (default 127.0.0.1); a multi-stage Dockerfile (web build, app typecheck and production dependencies, slim non-root Node 22 runtime, PostgreSQL 16 migrate target) and docker-compose.yml (postgres:16, migrations on an empty database, demo seed, session cleanup worker, app on 127.0.0.1:3000); a fictional Metro Manila demo dataset loaded through the routes (`npm --prefix app run seed:demo`; demo-only sign-ins in README.md); a CI docker job that builds the stack and smoke-tests health, the SPA and a signed-in API call. TC-NFR-SEC-006-APP-03..09 added; web/README drops the production serving gap.
- Add an accessibility scan to CI (job `web-a11y`, web/e2e/a11y.mjs): axe-core through @axe-core/playwright 4.14.0 over every screen and role, the dialogs and the account menu, against the real API on a four-seed PostgreSQL 16 database, plus six keyboard and focus checks; it fails on any serious or critical violation. Fixed what it found: the bill filter tabs now control a real tab panel (aria-controls pointed at nothing), the account menu is non-modal and rendered in its header (it hid the page with aria-hidden while focusable), dialogs return focus to the button that opened them or to the page content when that button is gone (focus fell to the document body), and the skip link now moves focus to the content (main had no tabindex). Client-side navigation moves focus to the page content. At 375 the bills and properties tables become lists and codes no longer break mid-code in the property, unit, occupancy and statement trace text. axe: 6 serious or critical and 9 moderate findings on main, none after. TC-NFR-USE-001-WEB-02..04 added; evidence in docs/07-testing/evidence/2026-10-19-ui-a11y; web/README updates the gaps (no contract change for readable actor names: no name exists for staff accounts and no requirement or privacy ruling asks for one).
- Add the missing staff and tenant web screens on existing routes (no contract change): a property dashboard as the staff start page (`GET /v1/dashboard/summary`: one sentence, the inspections and maintenance tasks waiting, then tables of pending inspections, maintenance tasks and occupancy by unit); deposit entry for a stay (`POST /v1/tenancies/{id}/deposit-settlements`: hold, apply to the final bill, refund, settle) and Post adjustment on a bill (`POST /v1/bills/{id}/adjustments`), each with one Idempotency-Key per dialog and the server's 409 and 422 answers in plain copy; password change on the account page (`PATCH /v1/auth/me`, policy refusals mapped to copy, the CSRF token re-read after the session rotates); and printable views outside the shell: the A4 statement for staff and tenants and the payment receipt on an 80 mm roll or A4, with a plain text wordmark, PHP tabular figures and Asia/Manila dates. TC-FR-016-WEB-01/02, TC-FR-007-WEB-05..07, TC-FR-006-WEB-01, TC-FR-008-WEB-02..04, TC-FR-005-WEB-03 and TC-FR-003-WEB-03 added; web/README records the screens and their API gaps.
- Make the brand a drop-in for web/ (no palette or logo chosen, no colour value changed): every colour is a role-named CSS variable in web/src/styles/tokens.css (`--lt-beam`, `--lt-ground`, `--lt-line`, `--lt-accent` and the rest; the floating shadow now follows `--lt-ink`), and a test fails on a colour literal anywhere else in web/src/. Inactive finalist themes web/src/styles/themes/narra-evergreen.css and narra-gold.css switch on with one `@import` line in index.css. web/tests/contrast.test.ts fails a WCAG AA pair under 4.5:1 (text) or 3:1 (large text, UI) for the live tokens and every theme; it records the live brick bar on the slate beam (2.51:1) as the one known failure. The app header and sign-in render one `BrandMark` slot (web/src/brand.ts) that sets the plain wordmark `lintel` in place of the rejected post-and-beam glyph; favicons 16 and 32, the 180 apple-touch icon, 192, 512 and maskable 512 app icons and a web manifest come from web/public/brand/, written by `npm --prefix web run brand:icons`. docs/04-ui/design-language.md gains Theme and brand swap.
- Add a DRAFT UAT and defense testing pack for review by the QA lead (docs only; no app change; nothing executed): docs/07-testing/uat/ holds a UAT plan (scope, roles, demo environment, entry and exit criteria, the test plan severity scale), 17 role-based end-to-end scenarios with 118 steps (UAT-D-NN-NN IDs, linked FR, AC, BR, NFR and existing test-case IDs, blank Actual, Pass, Tester and Date cells; 12 steps marked Not built), a generated requirements-to-steps traceability proposal (25/25 FR, 12/12 AC, 129/129 live BR) and check_uat_draft.py; docs/presentations/final-defense/demo-run-sheet.md adds an 11 minute defense demo run sheet. The existing test plan, test cases, UAT scenarios and RTM are unchanged.
- Record v0.13.0 in CHANGELOG.md and docs/releases.md.
- Document the logo and colour exploration in docs/06-brand/identity/ (docs only; no app change): Vince Gonzaga's concepts, rounds 1 to 4 (marks A to Z) with a per-mark catalogue and SVGs, ten palettes with HEX, RGB, CMYK and WCAG contrast, the A to Z deck, the colour study and the brand guidelines draft (on the superseded O Door bubble and Patina) as PDFs, the 2026-10-18 tournament judged by AI subagents (a structured AI critique, not user research) and its three finalists (Q x Narra & Gold, X x Narra Evergreen, P x Narra Evergreen), and the generator scripts with rebuild steps. No logo or palette is chosen; design-language.md gains a provisional brand note and keeps its tokens.

## [0.13.0] - 2026-10-17

Source: `2d329a5`. Changes: #55 to #64.

- Add the staff inspection checklist and perform action in web/ (ADR0024 D10, contract 1.7.0): a pending inspection lists its applicable assets with the move-in record beside each on a move-out; Record condition sends `POST /v1/condition-records` with code `COND-<inspectionCode>-<assetCode>`; Mark inspection performed stays off until each asset has a record, then sends `POST /v1/inspections/{inspectionCode}/complete` with every condition code, and the page refetches so a performed move-out shows the damage charge panel without a reload. Each refusal shows the server reason and the fix; when another session performs first, the page keeps the explanation. `useStayAssets` now validates `GET /v1/rooms/{roomCode}` as `RoomDetail`. web/e2e/seed-inspections.ts records the move-out condition and performs the inspection through the API as ui.landlord (damage reports stay in SQL); web/e2e/seed-move-in.ts opens a pending move-in through `POST /v1/tenancies`. TC-FR-012-WEB-03..06 added; web/README drops the "no perform route" gap.
- Add `POST /v1/inspections/{inspectionCode}/complete` (ADR0024, contract 1.7.0): staff mark a pending inspection performed once conditionCodes name exactly its condition records and every applicable asset at the request time has one (200 `UPDATED`, resultId the inspection code, performer the caller, audit `INSPECTION_PERFORM`); 400 for a repeated code, 404 scope, 422 for already performed (rule FR-012, also for a concurrent second perform), a move-out on a stay that has not ended (rule FR-020) and each checklist refusal; refusals write nothing. `POST /v1/condition-records` refuses a second record of one asset on one inspection with 409 `DUPLICATE_RESOURCE` naming assetCode. TC-FR-012-APP-31..38 added; app/README records the route and its gaps.
- API contract 1.7.0 (ADR0024): wire-rules.md publishes the inspection perform answers on the existing `POST /v1/inspections/{inspectionCode}/complete` (staff only; conditionCodes equal the inspection's condition records with every applicable asset once; 400 for a repeated code; 404 scope; 422 for already performed, a move-out on a stay that has not ended and each checklist refusal; 200 `UPDATED` with resultId = inspectionCode) and the 409 `DUPLICATE_RESOURCE` naming assetCode for a second condition record of one asset on an inspection. No path, field, schema or Problem code added or removed.
- Add ADR0024 (decided by Hark under delegation from CK 2026-10-17): the inspection perform write is the published `POST /v1/inspections/{inspectionCode}/complete` (no new path); staff only, performer the caller and time the database's; conditionCodes must equal the inspection's condition records with every applicable asset covered once (empty only when none apply); a second record of one asset on an inspection is 409 `DUPLICATE_RESOURCE` naming assetCode; a move-out inspection needs an ended tenancy (422 rule FR-020) but not a performed baseline; already performed is 422 rule FR-012; 200 `UPDATED` with resultId = inspectionCode, audit `INSPECTION_PERFORM`; no migration.
- Add the staff web inspection screens and the damage charge write form (ADR0023, contract 1.6.0): an Inspections list with the CareQuery filters, an inspection page with its condition records (move-in beside move-out) and damage reports, and on a move-out inspection the damage charge (amount, linked reports, final bill) or a Record damage charge dialog that offers only the API's verified tenant-caused reports of the inspection and sends `POST /v1/inspections/{inspectionCode}/verified-charge` with CSRF and one Idempotency-Key; each 404, 400, 409 and 422 refusal shows the server reason and the fix and keeps the entry. Staff only (nav, route guard, panel); staff sections move into the account menu at 375. TC-FR-012-WEB-01/02 and TC-FR-018-WEB-01..05 added; app/README drops the staff web screen gap and web/README records the inspection gaps.
- Add `POST /v1/inspections/{inspectionCode}/verified-charge` (ADR0023, contract 1.6.0, the B3 seam): staff record one verified charge per performed move-out inspection, linked to every sent verified tenant-caused report, posted as the final bill's damage line in the same transaction (201 `CREATED`, resultId the inspection code, audit `VERIFIED_CHARGE_CREATE`); 400 on a differing tenancyCode or repeated codes, 409 `DUPLICATE_RESOURCE` naming inspectionCode (also under a concurrent post), 422 with the reason for each guard refusal, each offending report code and "final bill not issued"; refusals write nothing. The read's reportCodes lists every linked report. TC-FR-018-APP-23..29 and TC-FR-021-APP-01 added; app/README drops the write gap and records the remaining ones (evidence refs, repair-cost bound, reversal, staff web screen).
- API contract 1.6.0 (ADR0023): `PostVerifiedCharge.amountCentavos` is bounded to 10,000,000 (PHP 100,000) and wire-rules.md publishes the verified-charge write answers (scope 404, 400 on tenancyCode, 409 `DUPLICATE_RESOURCE` naming inspectionCode, 422 for each guard refusal, each report code and a missing final bill), resultId = inspectionCode and the read's reportCodes over every linked report. No path, field, schema or Problem code added or removed.
- Add migration 017 for ADR0023: append-only `verified_charge_report` links one verified charge to every report it charges in sent order (position 1 is `verified_charge.report_id`, linked by a trigger for every new charge and backfilled for existing ones); each linked report must be a verified tenant-caused report of the charged inspection and tenancy. Verify gains the ADR0023 care assertion and the Drizzle mirror the table.
- Add ADR0023 (decided by Hark under delegation from CK 2026-10-17): the verified-charge write links one charge per inspection to every sent report through a new append-only join table, answers 400 on a differing tenancyCode, 422 for each guard refusal (with the reason) and for a missing final bill, 409 `DUPLICATE_RESOURCE` naming inspectionCode for a second charge, returns resultId = inspectionCode (201 `CREATED`), stores evidenceRefs as given (SR-29 gap) and bounds the amount to PHP 100,000; supersedes ADR0020 D8 in part.
- Record v0.12.0 in CHANGELOG.md and docs/releases.md.

## [0.12.0] - 2026-10-17

Source: `c0c7a6b`. Changes: #40 to #54.

- Web for contract 1.5.0: tenant statements keep showing credit refunds once paid. The statement shows the refund owed or the refund paid with its payout day and transfer reference, and lists several refunds; the statements page adds a credit refunds table. TC-FR-007-WEB-03/04 added.
- A tenant reads the credit refunds of its own stays on `GET /v1/tenancies/{id}/credit-refunds` (contract 1.5.0): the tenancy resolves only among the tenancies of the caller's tenant record, another tenant's or an unknown stay is the same 404, and the payout stays staff only. TC-FR-007-APP-06 updated, TC-FR-007-APP-09/10 added; app/README drops the tenant-view gap.
- API contract 1.5.0: a tenant reads the credit refunds of its own stays, owed and paid with the payout reference and date, on `GET /v1/tenancies/{id}/credit-refunds` (roles admin, landlord and tenant; scope `property_or_self`); another tenant's or an unknown tenancy is 404 and the payout stays staff only. No path, field or schema added.
- Add `GET /v1/tenancies/{id}/credit-refunds` and `POST /v1/credit-refunds/{id}/payout` (ADR0022, contract 1.4.0): staff list a closed stay's refunds in creation order and record the payout of a whole refund with a transaction reference (201 `POSTED`; a taken reference 409 `DUPLICATE_RESOURCE` first, a paid refund 409 `ALREADY_PAID`; audit `CREDIT_REFUND_PAYOUT`). TC-FR-007-APP-06..08 added.
- API contract 1.4.0 (ADR0022) and its web screens: the refund list and payout routes, `CreditRefund` and `CreditRefundPayout`, and the required `Statement.creditRefundOwedCentavos` (outside balance and total due); tenants see the refund owed on the statement, staff see a credit refunds panel on the bill page and record payouts there.
- Add migration 016 for ADR0022: append-only `credit_refund`, `credit_refund_part` and `credit_refund_payout` with `v_credit_refund` (status owed or paid, derived); at tenancy close open credit is offset against the tenancy's unpaid bills oldest first, credit reaches the final bill before the deposit, and credit left when the ended tenancy's pool carries its settlement marker becomes a refund `REFUND-<tenancyCode>-<n>`; a payout needs a staff grant, one per refund, a reference once. Verify gains the ADR0022 assertion and the Drizzle mirror the three tables and the view.
- Add ADR0022 (decided by CK 2026-10-17, legal basis researched by Hark): leftover overpayment credit at move-out is the tenant's and is refunded, never forfeited. At close, open credit first offsets the same tenancy's unpaid bills (oldest first, Civil Code legal compensation), the deposit settlement then runs against what is still owed (credit before deposit; RA 9653 Sec. 7 keeps the deposit a separate pot), and credit left when the settled pool is marked becomes a refund owed, paid out by staff with a transaction reference. Not legal advice; for the course project.
- Record why `POST /v1/inspections/{inspectionCode}/verified-charge` (B3 seam) is not built: the write is not fully specified (reportCodes against one nullable report_id, refusal codes, duplicate answer, resultId, evidence refs, amount bounds); the gaps are listed in app/README.md.
- Add `GET /v1/dashboard/summary` (per-unit capacity and current occupants, pending inspections and maintenance tasks, restricted rooms and beds by their own state, under the caller's grants) and the admin `GET /v1/audit-log` (creation order, half-open `[from, to)` instants, actor filter); trigger-written audit rows return their stored numeric target ids, a recorded gap. TC-FR-016-APP-01/02 and TC-FR-006-APP-08..10 added; TC-FR-008-APP-13 now uses the real audit-log route.
- POST /v1/payments accepts an overpayment (ADR0021, contract 1.3.0): 201 `CREATED`, the payment keeps its full amount and the excess becomes credit consumed by the tenancy's later bills; the audit records the credit; a deposit apply reads the credit-aware remaining due. TC-FR-003-APP-22 is retired, TC-FR-003-APP-24 updated, TC-FR-003-APP-25/26 and TC-FR-007-APP-05 added.
- Web for contract 1.3.0: payment entry accepts an amount above the remaining due and says how much is carried forward as credit to the next bill of the stay (read back from `Payment.creditForwardedCentavos`), the payments table shows the carried-forward figure, and statements show credit carried forward and credit applied when present.
- API contract 1.3.0 (ADR0021): an overpayment on `POST /v1/payments` is 201 `CREATED` with credit on the tenancy's next bill instead of 409 `ALREADY_PAID`; `Payment.creditForwardedCentavos`, `Statement.creditAppliedCentavos` and `Statement.creditForwardedCentavos` are required; the payment and statement reads project the migration 015 credit columns.
- Add the web statement and payment screens: tenant statements and statement detail with the utility share in words and the lines-versus-billed mismatch rule, the staff bill list with a derived-status filter, bill detail with its payments, and payment entry (`POST /v1/payments` with CSRF and one Idempotency-Key per entry; a 409 keeps the entered values and shows the fix and the server reason).
- Add migration 015 for ADR0021 credit forward: append-only `payment_credit` and `credit_application`, `credit_applied` and `credit_forwarded` on `v_bill_paid` (an overpaid bill reads 0), a payment above the remaining due accepted with its excess stored as credit and consumed oldest first by the tenancy's later bills up to their due, and a credit-aware deposit apply guard; verify gains the BR-PAY-06 assertion and the Drizzle mirror the two tables.
- Add ADR0021 (decided by CK 2026-10-17): an overpayment becomes credit on the same tenancy's next bill instead of 409 `ALREADY_PAID`, superseding ADR0020 D5's overpayment answer; a duplicate `transactionReference` stays 409 `DUPLICATE_RESOURCE`, answered first. Open items (credit left at tenancy close, deposit interplay) are recorded, not invented.
- Add the web SPA foundation in `web/` (React + Vite, TanStack Query, Zustand, Tailwind through Lintel tokens only): the design language and token plan (docs/04-ui/design-language.md), the shared component set, the beam shell with role-aware navigation, sign-in, and the property, unit, room and bed-space screens with derived availability and the room occupancy view, typed from contracts/openapi.yaml and checked against contracts/zod at runtime; a `web` CI job runs the contract type drift check, typecheck, tests and build.
- Record v0.11.0 in CHANGELOG.md and docs/releases.md.

## [0.11.0] - 2026-10-17

Source: `3c7cf38`. Changes: #23 to #38.

- Add tenant registration (`POST /v1/tenants`) and utility charge create (`POST /v1/utility-charges`) under the Idempotency-Key store: the registration property and every charge reference resolve under staff scope first (404), references that resolve but disagree are 400 on the field, duplicate tenantCode, contactEmail or chargeCode are 409 `DUPLICATE_RESOURCE`, and a charge on a posted cycle is 422 `UNPROCESSABLE` (FR-004) with zero writes.
- Add the Upkeep inspection, verified-charge, maintenance and recurring reads (ADR0020 D7/D8): `GET /v1/inspections` (+detail) with CareQuery, `GET /v1/inspections/{inspectionCode}/verified-charge` with reportCodes and billNumber, and `GET /v1/maintenance-schedules`, `GET /v1/maintenance-tasks` (derived overdue) and `GET /v1/recurring-maintenance` (3 or more reports of one asset and category in six months) with MaintenanceQuery.
- Add deposit settlement posting (`POST /v1/tenancies/{id}/deposit-settlements`) and bill adjustments (`POST /v1/bills/{id}/adjustments`) under the Idempotency-Key store: the kind sets the deposit direction under tenancy and bill locks, pool-conservation failures are 422 `UNPROCESSABLE` (FR-007) and an apply above the final bill's remaining due is 409 `ALREADY_PAID`; adjustments append signed `adj:<n>` lines and never edit posted lines (app/README.md records the choices and gaps).
- Add payment create (`POST /v1/payments`) under the Idempotency-Key store (ADR0020 D5): the bill is locked and its remaining due recomputed, a duplicate `transactionReference` is 409 `DUPLICATE_RESOURCE` before the amount check, an amount above the remaining due (billed minus payments minus deposit_apply) is 409 `ALREADY_PAID` with zero writes, and the NFR-SEC-005 payments bucket (30/min per user) applies.
- Apply the ADR0020 D10 password and session adjustments: the common-password check folds letter case, a new password equal to the current one is 400 `INVALID_INPUT`, using a reset token revokes every live session and clears the lockout, a self password change clears a pending reset token, a wrong current password on `PATCH /v1/auth/me` counts toward the lockout (429 `ACCOUNT_LOCKED` there when locked), and the token reset (20/15 min per IP) and self change (20/15 min per user) buckets are enforced.
- Add tenancy assign (`POST /v1/tenancies`) and close (`POST /v1/tenancies/{id}/close`) under the Idempotency-Key store: assign writes the stay, assign history and pending move-in inspection in one transaction and answers full rooms, overlaps and restricted spaces with 409 `CAPACITY_EXCEEDED`, `OVERLAP_REJECTED` and `SPACE_RESTRICTED`; close ends the stay with the move-out inspection and final bill header, and a closed stay is 409 `ALREADY_ENDED`.
- Add rental rate and allocation rule writes: `POST /v1/rental-rates`, `PATCH /v1/rental-rates/{rateCode}` (isActive), `POST /v1/allocation-rules` and `PATCH /v1/allocation-rules/{ruleCode}` under the Idempotency-Key store; a duplicate rate or rule code is 409 `DUPLICATE_RESOURCE`, a rule consumed by a posted cycle is 422 `UNPROCESSABLE` (FR-004).
- Record v0.10.0 in CHANGELOG.md and docs/releases.md.
- Add ADR0020 with the rulings for the open application gaps (decided by Hark under delegation from CK) and two published rate values in NFR-SEC-005.
- API contract 1.2.0 (ADR0020): `MaintenanceQuery` (propertyCode, assetCode) replaces `CareQuery` on the maintenance schedule, task and recurring reads; `VerifiedCharge.billNumber` is nullable until billed; wire rules state overpayment as 409 `ALREADY_PAID`, `DUPLICATE_RESOURCE` on room/bed create and space edits, an immutable property code, derived availability, Asia/Manila inclusive history dates, billing runs as cycle postings and the statement previous balance.
- Add the Ledger unit and bed-space reads with derived availability (ADR0020 D1): `GET /v1/properties/{id}/units`, `GET /v1/units/{unitCode}`, `GET /v1/rooms/{roomCode}`, `GET /v1/rooms/{roomCode}/bed-spaces` and `GET /v1/bed-spaces/{spaceCode}`.
- Add the Ledger space writes (ADR0020 D6): `POST /v1/units/{unitCode}/rooms`, `POST /v1/rooms/{roomCode}/bed-spaces`, `PATCH /v1/units/{unitCode}`, `PATCH /v1/rooms/{roomCode}` and `PATCH /v1/bed-spaces/{spaceCode}`; a taken code or label is 409 `DUPLICATE_RESOURCE` naming the field and a capacity cut below current stays is 409 `CAPACITY_EXCEEDED`.
- Add the billing run reads (`GET /v1/billing/runs`, `GET /v1/billing/runs/{id}`; runs are posted cycles, ADR0020 D3) and the occupancy and payment history reads (`GET /v1/history/occupancy`, `GET /v1/history/payments`; inclusive Asia/Manila dates, ADR0020 D2).
- Add the Upkeep writes `POST /v1/issue-categories` (admin), `POST /v1/assets`, `PATCH /v1/assets/{assetCode}` and `POST /v1/condition-records` under the Idempotency-Key store: body codes resolve under scope (404), ancestry disagreements are 400, a duplicate code is 409 `DUPLICATE_RESOURCE`, a performed checklist is 422 rule FR-012; evidence refs wait on an evidence store.
- Add the statement and bill reads (`GET /v1/statements`, `GET /v1/statements/{id}`, `GET /v1/tenants/{id}/statements`, `GET /v1/bills`, `GET /v1/bills/{id}`) with SUM-derived money, derived status and the previous balance of the same tenancy's earlier bills (ADR0020 D4), a tenant reading only its own bills, the published statements rate bucket, and `GET /v1/history/billing` on the bill issue date.
- Add the Upkeep damage workflow: `GET /v1/report-context` (tenant), `POST /v1/damage-reports` (a tenant files for its own current stay; staff inside property scope), `POST /v1/damage-reports/{reportCode}/verify` (four-way classification against the move-in baseline), `POST /v1/damage-reports/{reportCode}/transition` (REPAIRED needs a completed repair; CLOSED a repair or resolution note) and `POST /v1/damage-reports/{reportCode}/repairs`; refused transitions are 422 with the rule.

## [0.10.0] - 2026-10-17

Source: `328d091`. Changes: #13, #14, #15, #16, #17, #18, #19, #20, #21, #22.

- Add CHANGELOG.md and the release history in docs/releases.md; tags v0.1.0 to v0.9.0 and their GitHub Releases are published retroactively on the existing main commits.
- Add the CI workflow: document/model consistency, contract checks and regressions, PostgreSQL 16 migrations with core and care verification, the URL adapter and database contract tests, the Drizzle mirror check, the native behavior suite in an isolated container, and the application typecheck and suite.
- Refresh the README with version and stack badges, quick start commands from app/README.md and db/README.md, verification commands, and a version table.
- Add a CHANGELOG line to the pull request checklist.
- Add the Ledger room and occupancy reads `GET /v1/units/{unitCode}/rooms` and `GET /v1/occupancy` (current active stays at room or bed grain against room capacity); unit and bed-space reads wait on an availability ruling.
- API contract 1.1.0 (CK rulings 2026-10-17): 409 `DUPLICATE_RESOURCE` naming the clashing field, the password policy rejection as 400 `INVALID_INPUT` with a policy reason, admin reset revoking target sessions when issued, and the renewal-rotation `Set-Cookie` on authenticated responses; 19 contract regressions.
- Add the Ledger tenancy and tenant reads: `GET /v1/tenancies`, `GET /v1/tenancies/{id}`, `GET /v1/tenancies/{id}/history`, `GET /v1/tenancies/{id}/deposit-settlements`, `GET /v1/tenants` and `GET /v1/tenants/{id}` (SR-33 tenant scope; a tenant reads only its own record).
- Add user creation, property grant creation and property create/patch: a duplicate email, grant or property code is 409 `DUPLICATE_RESOURCE` naming the field; user creation enforces the BR-AUTH-07 policy against the bundled SecLists top-10,000 list (MIT, attributed in `app/core/data/`).
- Add password change (`PATCH /v1/auth/me`: logs out everywhere and issues a fresh session; email change with 409 `DUPLICATE_RESOURCE`), the admin reset (`POST /v1/auth/users/{id}/password-reset`: hashed one-time token, 15 minutes, target sessions revoked when issued) and the single-use token reset (`POST /v1/auth/password-reset`).
- Add session renewal rotation: the first authenticated response after a session is 60 minutes old sets a fresh cookie with the original absolute expiry, and the client re-reads the CSRF token from `GET /v1/auth/me`; concurrent requests rotate once.
- Add the Ledger billing reads: `GET /v1/rental-rates`, `GET /v1/rental-rates/{rateCode}`, `GET /v1/allocation-rules`, `GET /v1/allocation-rules/{ruleCode}`, `GET /v1/billing/cycles`, `GET /v1/utility-charges`, `GET /v1/utility-charges/{id}/allocations` and `GET /v1/payments`; billing run reads wait on a ruling.
- Add the first Lintel Upkeep reads in `app/care/`: `GET /v1/issue-categories` (every role), `GET /v1/assets`, `GET /v1/assets/{assetCode}`, `GET /v1/assets/{assetCode}/repair-history`, `GET /v1/condition-records`, `GET /v1/condition-records/{conditionCode}`, `GET /v1/damage-reports` and `GET /v1/damage-reports/{reportCode}` (a tenant sees only its own submissions) and `GET /v1/damage-reports/{reportCode}/repairs`.
- Add unit create (`POST /v1/properties/{id}/units`) and billing cycle create (`POST /v1/billing/cycles`) under the Idempotency-Key store: a duplicate unit code, cycle code or property period start is 409 `DUPLICATE_RESOURCE` naming the field; inconsistent cycle dates are 400 field errors.

## [0.9.0] - 2026-10-17

Source: `0cd9df6`. Changes: #12.

- First Lintel Ledger routes in `app/rent/`: `GET /v1/properties` (scoped page, optional propertyCode filter after scope) and `GET /v1/properties/{id}`.
- Ungranted and unknown property codes return the same 404; the staff scope predicate runs in the same statement as each read.
- Property create/patch and password policy, change, and reset are not built; the open questions are listed in `app/README.md`.
- 48 app cases pass on native PostgreSQL 16.

## [0.8.0] - 2026-10-17

Source: `0aa417f`. Changes: #10, #11.

- Admin routes `GET /v1/auth/users`, `PATCH /v1/auth/users/{id}`, `GET /v1/auth/users/{id}/property-grants`, and `DELETE /v1/auth/users/{id}/property-grants/{propertyCode}` (#10).
- 409 LAST_ADMIN guard under locked active-admin rows; role, status, and grant changes revoke the target's live sessions in the same transaction (#10).
- Session cleanup worker (`npm --prefix app run worker`, `-- --once`): every 5 minutes, batches of 500, one audit row per batch that closes rows (#11).
- User creation, grant creation, and renewal rotation after 60 minutes are not built; the open questions are listed in `app/README.md` (#10, #11).
- 44 app cases pass on native PostgreSQL 16.

## [0.7.1] - 2026-10-17

Source: `659e062`. Changes: #8, #9.

- `db/pg.py` splits `DATABASE_URL_UNPOOLED` into libpq environment variables; URL-mode migrate, seed, verify, and counts previously fell back to the local socket (#9).
- Unsupported query parameters and non-postgres URLs fail without echoing the URL; six adapter tests added (#9).
- Status documents record that PR6 and PR7 landed on main without a recorded independent review (#8).
- No migration changes.

## [0.7.0] - 2026-10-17

Source: `c173982`. Changes: #7 (closed; the squash commit was pushed to main by the repository admin).

- Single Hono application on Node 22 in `app/`, connecting as the `lintel_app` role through the Drizzle mirror.
- Contract-bound routing from `contracts/routes.json`, strict JSON bodies, RFC 9457 problem documents, and hardening headers.
- Argon2id passwords, database sessions with CSRF, account lockout and IP rate buckets, property scope, redacted append-only audit, and the Idempotency-Key replay store.
- Routes: `GET /v1/health`, `POST /v1/auth/login`, `POST /v1/auth/logout`, `GET /v1/auth/me`; 33 app-core cases on native PostgreSQL 16.
- No independent review is recorded for this change.

## [0.6.0] - 2026-10-17

Source: `8a5c89d`. Changes: #6 (closed; the squash commit was pushed to main by the repository admin).

- 14 ordered SQL migrations, a checked Drizzle schema mirror, and four deterministic fixture scenarios (core, extra demo, move-out, transfer).
- `db/cli.py` migrate, seed, verify, and counts commands; read-only verification reports 12 core and 23 combined care assertions.
- Native PostgreSQL 16 regression tests run in an isolated Docker container, with evidence under `docs/07-testing/evidence/2026-10-13-pg16-foundation/`.
- No independent review is recorded for this change. Formal G1/G2 sign-off and application flows remain pending.

## [0.5.0] - 2026-10-13

Source: `bad75b6`. Changes: #5.

- Internal API contract 1.0.0 in `contracts/openapi.yaml`: 106 method/path pairs with 146 matching strict Zod/JSON schemas.
- Route inventory, wire rules (session, Origin, CSRF, RFC 9457 problems, scoped replay, pagination), and the integer-centavo golden fixture.
- Standalone contract checker and 17 contract regression tests, pinned with a lockfile.
- Contract authoring milestone; no routes implemented. G2 contract freeze is not recorded.

## [0.4.0] - 2026-10-13

Source: `571df91`. Changes: #4.

- Schema rulings SR-01 to SR-34 applied together across PRD/RTM, DBML, data dictionary, constraint catalog, normalization, and ADRs.
- Model of 30 tables (25 domain, 5 infrastructure), 293 fields, and 68 foreign keys, checked by `scripts/check_baseline.py`.
- Architecture, security and privacy, UI, QA, runbook, and development standards documents; rendered ERD, use-case, C4, and damage-flow diagrams.
- Documentation milestone; no DDL, seeds, routes, or UAT executed. G1 freeze is not recorded.

## [0.3.0] - 2026-10-13

Source: `e768159`. Changes: #3.

- Project charter, two-level WBS and dependency schedule, RACI, risk register, and minutes/status templates.
- Continuation record for the postponed October 10 presentation; G0 deferred, G1 not passed, rubric and deadline unconfirmed.
- Validation output captured under `docs/07-testing/evidence/2026-10-13-pm-foundation/`.
- Documentation milestone; no runnable application or database.

## [0.2.0] - 2026-10-05

Source: `230d76c`. Changes: #1, #2.

- Fused PRD with 25 numbered requirements and the A1-A6 acceptances, six use cases, and a requirements traceability matrix (#1).
- Field-level data dictionary (25 domain tables, 5 infrastructure tables, 3 views), normalization document, constraint catalog with index plan, and the change-log starter (#1).
- Course reference pack vendored under `docs/reference/` as frozen snapshots; repository citations rewritten repo-relative so a clone is self-contained (#2).
- Agent memory policy changed to gitignored local files; CODEOWNERS and pull request template module naming aligned (#2).
- Documentation milestone; no runnable application or database.

## [0.1.0] - 2026-10-03

Source: `c27ddca`. Changes: beb6c98, ebc88ff, 541f425, c27ddca (direct commits before the PR workflow).

- Repository skeleton: README, CONTRIBUTING, AGENTS, restricted academic license, CODEOWNERS, pull request template, issue forms, `.env.example` placeholders, and stub READMEs for each documentation layer.
- Product name Lintel locked with a brand guide; module names locked as Lintel Ledger and Lintel Upkeep.
- Fused ERD draft with DBML source, damage flow draft, and the October 3 presentation deck source.
- Documentation milestone; no runnable application or database.

[0.9.0]: https://github.com/cikeyz/lintel/releases/tag/v0.9.0
[0.8.0]: https://github.com/cikeyz/lintel/releases/tag/v0.8.0
[0.7.1]: https://github.com/cikeyz/lintel/releases/tag/v0.7.1
[0.7.0]: https://github.com/cikeyz/lintel/releases/tag/v0.7.0
[0.6.0]: https://github.com/cikeyz/lintel/releases/tag/v0.6.0
[0.5.0]: https://github.com/cikeyz/lintel/releases/tag/v0.5.0
[0.4.0]: https://github.com/cikeyz/lintel/releases/tag/v0.4.0
[0.3.0]: https://github.com/cikeyz/lintel/releases/tag/v0.3.0
[0.2.0]: https://github.com/cikeyz/lintel/releases/tag/v0.2.0
[0.1.0]: https://github.com/cikeyz/lintel/releases/tag/v0.1.0

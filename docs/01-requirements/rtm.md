# Lintel Requirements Traceability Matrix (RTM)

Status: v0.2 authored baseline, 2026-10-13; internal choices resolved under CONT-03. Every row is `[CANDIDATE]` until the G1
freeze; unfrozen IDs are marked candidate and IDs are stable and never
recycled. Carl is the current accountable requirement owner per RACI; task writers and reviewers are distinct assignments. Statement text traces to
`docs/reference/planning-snapshot/blueprint/04-wp-requirements.md`
(FR rows) and to the A1-A6 acceptance text of
`docs/reference/historical/01-RENTRACK-Group4/01-PRD.md:48-53` as quoted in
`docs/reference/planning-snapshot/consolidation/C08-requirements.md`
section 1.4. Entities and constraints follow
`docs/reference/planning-snapshot/consolidation/C01-fused-schema.md` and
`C08` sections 2 and 5. Entity names here are conceptual (PascalCase); table names (snake_case) live in data-dictionary.md. Test IDs are legacy aliases; new `TC-NNN-n` IDs embed
the parent requirement at G2. If this file and the PRD diverge, the PRD wins
and this file is fixed. Statement cells are summaries; the PRD text governs,
and the A1-A6 statement cells follow the PRD word for word.

Columns: Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV
refs | AC | Test IDs | Status | Owner

Marker key: `candidate` = unfrozen ID or text, freeze at G1. `frozen anchor`
= exact A1-A6 text and test anchors that no change may alter (`C08:30`).
Inline `[CANDIDATE]` marks a referenced ID that is itself a `C08` Table B
candidate.

Labels and aliases:
- Modules: M1 = M-RENT = `app/rent` = Lintel Ledger; M2 = M-CARE =
  `app/care` = Lintel Upkeep; Cross = M-CORE shared core and seams
  (`app/core`) (`prd.md:17`; `C09:83-85`).
- Entities: AppUser = `app_user`; UserPropertyAccess = `user_property_access`;
  RepairHistory = the `v_repair_history` view; RentalUnit = `rental_unit`.
- Values: stored enum spellings print here (`FOR_REPAIR`, `room_based`,
  `occupancy_day`, `clear`, `restricted`; scope values `unit`, `room`,
  `individual`).
- Test IDs: `API-*` are legacy aliases whose flows are internal after fusion;
  bare CAP-1 = API-CAP-1, OVL-1 = API-OVL-1, MO-1/2 = API-MO-1/2,
  RES-1/2 = API-RES-1/2. The AC-A4 and AC-A5 cells keep the frozen shorthand.
- BR links: where a row cites a BR that
  `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md` maps to a
  different FR, the row is an umbrella or parent carrying the link for its
  child rows; otherwise
  `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md`'s Req IDs column governs. Explicit exceptions:
  FR-001 carries BR-RES-07 (denominator context for FR-022), FR-006 carries
  BR-AUTH-15/16 (append-only audit context for FR-008), FR-015 carries
  BR-DMG-03 (closure gate context for FR-010).

---

## 1. Functional requirements, Lintel Ledger (M1)

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| FR-001 | Spaces: CRUD Property, Unit, Room, BedSpace with capacity per room/space. | M1 | Must | Property, RentalUnit, Room, BedSpace | BR-OCC-01; BR-OCC-02; BR-OCC-03; BR-OCC-04; BR-OCC-08; BR-OCC-09; BR-OCC-01/02/03, BR-RES-07; INV-OCC-001/002/003, INV-TEN-001 | A4 | API-CAP-1/2/3, API-OVL-1/2, Q1a, Q1b; TC-FR-001-PG16-01, TC-FR-001-PG16-02, TC-FR-001-PG16-03, TC-FR-001-PG16-04; TC-FR-001-APP-01..TC-FR-001-APP-21; TC-FR-001-WEB-01 (UI screenshots, docs/07-testing/evidence/2026-10-17-ui-foundation) | DB subset, property routes, unit/room/bed-space reads with derived availability, unit/room/bed-space create and the space patches executed; full acceptance pending; property, unit, room/bed and occupancy screens in web/ read these routes | Carl |
| FR-002 | Tenancy: assign tenant to unit/room/bed with move-in, expected move-out, rate, deposit, status; close old row on transfer, never UPDATE history in place. SR-02: optional expected_move_out; actual close controls lifecycle. | M1 | Must | Tenancy, Tenant, RentalRate, OccupancyHistory | BR-OCC-01; BR-OCC-03; BR-OCC-04; BR-OCC-05; BR-OCC-06; BR-OCC-07; BR-OCC-09; BR-OCC-10; BR-OCC-12; BR-RES-01; BR-TEN-01; BR-TEN-02; BR-TEN-03; BR-TEN-04; BR-TEN-05; BR-TEN-06; BR-TEN-07; BR-OCC-10, BR-TEN-01/02/06; INV-TEN-001/002, INV-HIST-001 | A4 | API-TRF-1/2, Q4a, Q4b; TC-FR-002-PG16-01, TC-FR-002-PG16-02, TC-FR-002-PG16-03, TC-FR-002-PG16-04; TC-FR-002-APP-01..TC-FR-002-APP-18, TC-FR-002-APP-21..TC-FR-002-APP-22, TC-FR-002-APP-23..TC-FR-002-APP-31; TC-FR-002-WEB-01..TC-FR-002-WEB-04 (staff Stays list and stay page, ADR0037; web/tests/stays.test.tsx); TC-FR-002-WEB-05 (direct unit navigation, web/tests/usability.test.tsx) | DB subset, occupancy, tenancy, tenant, deposit settlement and rate reads, rate writes, tenancy assign, tenancy transfer and tenant registration executed; staff Stays list and stay page (read-only) in web/; full acceptance pending | Carl |
| FR-003 | Rent: generate per active tenancy on billing date; multiple payments per bill; carried balances; transaction reference UNIQUE. | M1 | Must | BillingCycle, Bill, BillItem, Payment | BR-BILL-01; BR-BILL-02; BR-BILL-03; BR-BILL-04; BR-BILL-05; BR-BILL-07; BR-BILL-08; BR-BILL-09; BR-BILL-13; BR-OCC-12; BR-PAY-01; BR-PAY-02; BR-PAY-03; BR-PAY-06; BR-TEN-04; BR-TEN-05; BR-BILL-01..05/08, BR-PAY-01/02/03; INV-IDEM-001, INV-TX-001, INV-DERIV-001 | A2, A3 | U-DUP-1, U-DUP-2, Q3; TC-FR-003-PG16-01, TC-FR-003-PG16-02, TC-FR-003-PG16-03, TC-FR-003-PG16-04, TC-FR-003-PG16-05, TC-FR-003-PG16-06, TC-FR-003-PG16-07, TC-FR-003-PG16-08 (OR number and method, migration 019, ADR0029); TC-FR-003-APP-01..TC-FR-003-APP-07, TC-FR-003-APP-21, TC-FR-003-APP-23..TC-FR-003-APP-26 (APP-22 retired by ADR0021); TC-FR-003-APP-27..TC-FR-003-APP-32 (billing run, ADR0027; APP-32 re-scoped by ADR0032 D2); TC-FR-003-APP-45, TC-FR-003-APP-46 (billing-date guard and bill numbers, ADR0032); TC-FR-003-APP-47..TC-FR-003-APP-50 (a stay's unused credit, ADR0038); TC-FR-003-APP-33..TC-FR-003-APP-37 (payment OR number and method, ADR0029); TC-FR-003-APP-38, TC-FR-003-APP-39 (tenant payment read, ADR0034); TC-FR-003-CONTRACT-03 (contract 1.14.0); TC-FR-003-WEB-01, TC-FR-003-WEB-02 (staff payment entry and overpayment credit, web/tests/payment.test.tsx); TC-FR-003-WEB-03 (printable payment receipt, web/tests/print.test.tsx); TC-FR-003-WEB-04..TC-FR-003-WEB-07 (payment method and OR number entry, refusal copy, list and receipt, ADR0029, web/tests/payment-or.test.tsx); TC-FR-003-WEB-08..TC-FR-003-WEB-10 (tenant payments page, acknowledgement receipt and tenant nav, ADR0034, web/tests/tenant-receipt.test.tsx and web/tests/nav.test.ts); TC-FR-003-WEB-11..TC-FR-003-WEB-12 (a stay's unused credit on the stay page and the statement view, ADR0038, web/tests/stays.test.tsx and web/tests/statement.test.tsx); TC-FR-003-WEB-13 (payment invalidates stay credit, stay bills, dashboard, refunds and tenant payments, web/tests/payment.test.tsx); TC-FR-003-WEB-14 (real-browser payment and warm stay-credit cache refresh, web/e2e/usability.mjs); TC-FR-003-PG16-09, TC-FR-003-PG16-10 (ADR0039 database integrity) | DB subset, cycle/payment reads, cycle create, billing run reads, the billing run and payment create executed; full acceptance pending; staff bill list, bill detail, payment entry and the printable receipt in web/; ADR0039 native guards verified on PG16; application lock adoption and both HTTP race orders are verified on the 022-to-026 PG16 template | Carl |
| FR-004 | Allocation: 3 scopes (unit/room/individual) x 5 methods (included/equal/room_based/occupancy_day/fixed); store rule_name + params per allocation row. | M1 | Must | UtilityCharge, AllocationRule, UtilityAllocation | BR-BILL-14; BR-BILL-15; BR-BILL-17; BR-OCC-07; BR-RES-06; BR-STMT-02; BR-UTIL-01; BR-UTIL-02; BR-UTIL-03; BR-UTIL-04; BR-UTIL-05; BR-UTIL-06; BR-UTIL-07; BR-UTIL-08; BR-UTIL-09; BR-UTIL-10; BR-UTIL-11; BR-UTIL-12; BR-UTIL-13; BR-UTIL-14; BR-UTIL-15; BR-UTIL-16; BR-UTIL-01..06/12/15, BR-BILL-14/15/17; INV-ALLOC-001..004, INV-ALLOC-005 [CANDIDATE], INV-MONEY-001/002 | A1, A6 | U-A1, U-SCOPE-1, U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2, API-IND-1; TC-FR-004-PG16-01, TC-FR-004-PG16-02, TC-FR-004-PG16-03, TC-FR-004-PG16-04, TC-FR-004-PG16-05; TC-FR-004-APP-01..TC-FR-004-APP-05, TC-FR-004-APP-21..TC-FR-004-APP-23, TC-FR-004-APP-24..TC-FR-004-APP-25 (billing run allocation, ADR0027); TC-FR-004-PG16-06, TC-FR-004-PG16-07 (ADR0039 database integrity); TC-FR-004-PG16-08..TC-FR-004-PG16-11 (ADR0040 forbidden writes and safe direct-edit ordering); TC-FR-004-APP-26, TC-FR-004-APP-27 (ADR0039 real-HTTP rule/billing races) | DB subset, rule/charge reads, rule writes, utility charge create and billing run allocation executed; full acceptance pending; ADR0039 native guards verified on PG16; application lock adoption and both HTTP race orders are verified on the upgraded PG16 template | Carl |
| FR-005 | Regular/final statements with unique (cycle, tenancy, kind); SUM-derived balances credit payments and deposit_apply; previous balance display-only (SR-17/26). | M1 | Must | Bill, BillItem, Payment, UtilityAllocation | BR-BILL-06; BR-BILL-07; BR-PAY-04; BR-PAY-05; BR-PAY-07; BR-STMT-01; BR-STMT-02; BR-STMT-03; BR-UTIL-12; BR-STMT-01/02/03, BR-BILL-06/07, BR-PAY-04/05/07; INV-DERIV-001, INV-ALLOC-002 | A1, A2 | U-A2, U-STATE-1, Q2, Q5; TC-FR-005-PG16-01, TC-FR-005-PG16-02; TC-FR-005-PG16-03 (status overdue on the Asia/Manila date, migration 022, ADR0035); TC-FR-005-APP-01..TC-FR-005-APP-04; TC-FR-005-APP-05 (statement property and tenant names, ADR0029); TC-FR-005-APP-06, TC-FR-005-APP-07 (bill list pastDue and propertyCode filters, ADR0030 D12); TC-FR-005-APP-08..TC-FR-005-APP-11 (statement property address and stay space by grain, scope, transfer and read time, ADR0033); TC-FR-005-APP-12 (statement status on the Asia/Manila date on every bill read, ADR0035); TC-FR-005-WEB-01, TC-FR-005-WEB-02 (statement view and credit lines, web/tests/statement.test.tsx); TC-FR-005-WEB-03 (printable A4 statement, web/tests/print.test.tsx); TC-FR-005-WEB-04, TC-FR-005-WEB-05 (statement property and tenant names by role, ADR0029, web/tests/payment-or.test.tsx); TC-FR-005-WEB-07, TC-FR-005-WEB-08 (statement address and stay space on screen and on paper, ADR0033, web/tests/statement-address.test.tsx); TC-FR-005-WEB-09..TC-FR-005-WEB-10 (bill names/order/phone cards, due hierarchy, references and credit, web/tests/usability.test.tsx); TC-FR-005-PG16-04 (ADR0039 database integrity) | DB subset, allocation read and the statement/bill reads with derived previous balance executed; full acceptance pending; tenant statement screens and the printable statement in web/; ADR0039 native guards verified on PG16; application lock adoption and both HTTP race orders are verified on the 022-to-026 PG16 template | Carl |
| FR-006 | History: occupancy, billing, and payment ledgers are append-only. | M1 | Must | OccupancyHistory, Bill, BillItem, UtilityAllocation, Payment, AuditLog | BR-AUTH-16; BR-BILL-10; BR-BILL-11; BR-OCC-08; BR-OCC-10; BR-OCC-11; BR-UTIL-17; BR-OCC-11, BR-BILL-10/11, BR-AUTH-15/16; INV-HIST-001/002, INV-IMMUT-001, INV-AUDIT-001 | A3 | Q4a, Q4b, Q6; TC-FR-006-PG16-01, TC-FR-006-PG16-02, TC-FR-006-PG16-03, TC-FR-006-PG16-04 (billing run reversal table and guard, migration 021, ADR0032); TC-FR-006-CONTRACT-01 (reversal path and BillingCycle.reversedAt, contract 1.12.0); TC-FR-006-APP-01..TC-FR-006-APP-10; TC-FR-006-APP-11..TC-FR-006-APP-14 (billing run reversal, ADR0032); TC-FR-006-WEB-01 (staff bill adjustment entry, web/tests/deposit-adjustment.test.tsx); TC-FR-006-PG16-05..TC-FR-006-PG16-08 (ADR0039 database integrity) | DB subset, tenancy history, the occupancy/payment/billing history reads, bill adjustments, the billing run reversal and the admin audit-log read executed; full acceptance pending; staff adjustment entry in web/; ADR0039 native guards verified on PG16; application lock adoption and both HTTP race orders are verified on the 022-to-026 PG16 template | Carl |
| FR-008 | Auth: single-app session auth with landlord/admin/tenant roles; per-property scope predicate in the same SQL as the read or write; service-auth clause retired under fusion. | Cross | Must | AppUser, UserPropertyAccess | BR-AUTH-01; BR-AUTH-02; BR-AUTH-03; BR-AUTH-04; BR-AUTH-05; BR-AUTH-06; BR-AUTH-07; BR-AUTH-08; BR-AUTH-09; BR-AUTH-10; BR-AUTH-11; BR-AUTH-12; BR-AUTH-13; BR-AUTH-14; BR-AUTH-15; BR-AUTH-16; BR-AUTH-17; BR-AUTH-18; BR-AUTH-19; BR-AUTH-20; BR-AUTH-21; BR-AUTH-22; BR-RES-05; BR-STMT-04; BR-STMT-05; BR-AUTH-01..06; INV-AUTH-001..006 [CANDIDATE] | - | API-AUTH-3, API-RL-1, SEC-ROLE-MATRIX; TC-FR-008-PG16-01, TC-FR-008-PG16-02; TC-FR-008-APP-01..TC-FR-008-APP-39; TC-FR-008-APP-40 (staff-only payment writes and history beside the tenant payment read, ADR0034); TC-FR-008-WEB-01 (role navigation and sign-in, web/tests); TC-FR-008-WEB-02..TC-FR-008-WEB-04 (own password change, web/tests/password-change.test.tsx); TC-FR-008-PG16-03..TC-FR-008-PG16-05 (ADR0039 database integrity) | DB subset, app session/role foundation, admin user/grant, session cleanup and ADR0020 D10 password/session subsets executed; full acceptance pending; web sign-in, session gate, role-aware navigation and own password change built; ADR0039 native guards verified on PG16; application lock adoption is a dependent change | Carl |
| FR-025 | Overdue reminder queue creation deduplicated per cycle/tenancy/date; internal worker retry and dead-letter states (SR-13). | M1 | Should | Bill, Outbox | BR-INT-18; BR-BILL-16; BR-PAY-07; BR-BILL-16, BR-PAY-07; INV-TX-002 clause | - | REMINDER-DEDUP-1; TC-FR-025-APP-01 (reminder queue rows written by the billing run, ADR0027 D10) | billing run queue rows executed; reminder worker not built; review pending | Carl |

## 2. Functional requirements, Lintel Upkeep (M2)

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| FR-009 | Asset and condition records: register room-specific and shared assets with unit, bedroom, or common area; store current and historical condition; keep repair/maintenance history without deleting. | M2 | Should | PropertyAsset, ConditionRecord, IssueCategory | BR-COND-01; BR-COND-02; BR-COND-01/02; INV-HIST-003 | AC-D3 | DC-UNIT-01 (proposed); TC-FR-009-APP-01..TC-FR-009-APP-06 | asset reads, repair history and asset create/patch executed on PG16; full acceptance and review pending | Carl |
| FR-010 | Damage reporting workflow: structured report (unit, room/common area, asset, issue category, description, date, optional photo); progression REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED; closed only after repair or authorized resolution. | M2 | Should | DamageReport | BR-DMG-01; BR-DMG-02; BR-DMG-03; BR-DMG-01/02/03; INV-DMG-002 | AC-D1 | DC-UNIT-02/03 (proposed); TC-FR-010-APP-01..TC-FR-010-APP-09 | category lookup and create, damage report reads, filing, report context and transitions executed on PG16; full acceptance and review pending | Carl |
| FR-011 | Damage classification: four values (normal_wear, existing_damage, tenant_caused, undetermined); tenant-caused is chargeable only after landlord/authorized verification. | M2 | Should | DamageReport, ConditionRecord | BR-DMG-04; BR-DMG-05; BR-DMG-06; BR-DMG-07; BR-DMG-08; BR-DMG-09; BR-DMG-04/05/06/07/08/09; INV-DMG-001/002 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed); TC-FR-011-APP-01..TC-FR-011-APP-02 | verification and classification executed on PG16; full acceptance and review pending | Carl |
| FR-012 | Move-in baseline and move-out comparison: checklist by room/space and assigned assets; baseline created at move-in; comparison at move-out; can identify which tenants occupied the space in the period. | M2 | Must | ConditionRecord, Inspection, OccupancyHistory | BR-COND-03; BR-COND-04; BR-COND-05; BR-DMG-08; BR-INSP-02; BR-INSP-05; BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | A5, AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed); TC-FR-012-PG16-01, TC-FR-012-PG16-02; TC-FR-012-APP-01..TC-FR-012-APP-03, TC-FR-012-APP-21..TC-FR-012-APP-22; TC-FR-012-APP-31..TC-FR-012-APP-38 (inspection perform write, ADR0024); TC-FR-012-WEB-01, TC-FR-012-WEB-02 (staff inspection list and detail with the move-in and move-out condition comparison, web/tests/inspections.test.tsx); TC-FR-012-WEB-03..TC-FR-012-WEB-06 (staff checklist, Record condition and Mark inspection performed, ADR0024 D10, web/tests/inspection-perform.test.tsx); TC-FR-012-WEB-07 (filter apply, URL navigation, unchanged-history guard and invalid draft, web/tests/filters-maintenance-usability.test.tsx) | DB subset, condition record reads and create, inspection reads and the inspection perform write executed; full acceptance pending; staff inspection list, detail and the checklist with perform in web/ | Carl |
| FR-013 | Recurring maintenance detection: same asset + issue category reported 3 or more times within 6 months flags the asset for landlord review (simple DB rule, not AI). | M2 | Should | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13; BR-MNT-01; BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed); TC-FR-013-APP-21 | recurring flag read executed; full acceptance pending | Carl |
| FR-014 | Preventive maintenance: recurring schedules per landlord-managed asset; auto-generated upcoming tasks; overdue surfaced as due_date < now AND status = pending, never stored; completed records with next-due dates. | M2 | Should | MaintenanceSchedule, MaintenanceTask | BR-MNT-02; BR-MNT-02 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed); TC-FR-014-PG16-01, TC-FR-014-PG16-02, TC-FR-014-PG16-03 (task cancel and reopen columns and guard, migration 020, ADR0031); TC-FR-014-CONTRACT-04 (task overdue keeps its wire shape, contract 1.16.0, ADR0036); TC-FR-014-APP-21..TC-FR-014-APP-36; TC-FR-014-APP-37..TC-FR-014-APP-44 (task edit, cancel and reopen, ADR0031); TC-FR-014-APP-45, TC-FR-014-APP-46 (task overdue on the Asia/Manila date at the day boundary and in step with the bill status, ADR0036); TC-FR-014-WEB-01..TC-FR-014-WEB-08; TC-FR-014-WEB-09..TC-FR-014-WEB-12 (task edit, cancel and reopen on /maintenance, ADR0031); TC-FR-014-WEB-13 (asset name, overdue order, late days and phone correction menu, web/tests/filters-maintenance-usability.test.tsx) | DB subset, schedule/task reads, schedule create/patch, task generation and task create/complete and task edit, cancel and reopen (ADR0031) executed; staff web screens (task list with complete, edit due date, cancel and reopen; schedules with create, edit and generate) executed in web/; full acceptance pending | Carl |
| FR-015 | Repairs: repair action and cost recorded against the damage report; repair history retained per asset. | M2 | Should | Repair, RepairHistory | BR-MNT-03; BR-MNT-03, BR-DMG-03; INV-HIST-003 | AC-D1 | DC-UNIT-01 (proposed); TC-FR-015-APP-01..TC-FR-015-APP-02 | repair reads and repair create executed on PG16; full acceptance and review pending | Carl |
| FR-016 | History and reporting: condition and repair history readable; basic dashboards and historical reports. | M2 | Should | ConditionRecord, Repair, MaintenanceTask | BR-COND-02; BR-MNT-03; BR-MNT-04; BR-MNT-04; INV-HIST-003 | - | REPORT-HISTORY-1; TC-FR-016-APP-01..TC-FR-016-APP-02; TC-FR-016-APP-03..TC-FR-016-APP-10 (dashboard billing figures, ADR0030); TC-FR-016-APP-11 (dashboard overdue, pastDue and status=overdue agree at the Asia/Manila boundary, ADR0035); TC-FR-016-WEB-01, TC-FR-016-WEB-02 (staff dashboard, web/tests/dashboard.test.tsx and web/tests/nav.test.ts); TC-FR-016-WEB-03 (dashboard billing figures, ADR0030); TC-FR-016-WEB-04 (no duplicate empty inspection panel and signed latest-run net balance, web/tests/dashboard.test.tsx) | property dashboard read and its ADR0030 billing figures executed; staff dashboard in web/ with the billing figures; historical reports pending; review pending | Carl |
| FR-017 | Accounts: no separate care account store; M2 permissions ride on the single-app RBAC matrix (FR-008). | M2 | Must | AppUser, UserPropertyAccess | BR-AUTH-01; BR-AUTH-06; BR-AUTH-01/06; INV-AUTH-001/006 [CANDIDATE] | - | API-AUTH-3 | authored; review pending | Carl |

## 3. Functional requirements, cross-module and remapped integration

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| FR-007 | [REMAP] Internal move-out flow umbrella (no standalone test; tested via the A5 leaves): inspection -> comparison -> verified charge -> final statement -> restriction -> clearance. Same observable outcomes as A5; no HTTP, no HMAC. | Cross | Must | Inspection, ConditionRecord, DamageReport, VerifiedCharge, Bill, BillItem, Room, BedSpace | BR-BILL-04; BR-BILL-12; BR-TEN-05; BR-INSP-01; INV-DMG-002, INV-OCC-003, INV-INSP-001 [CANDIDATE] | A5 | API-MO-1, API-MO-2, API-RES-1, API-RES-2, Q6; TC-FR-007-PG16-02, TC-FR-007-PG16-01, TC-FR-007-PG16-03, TC-FR-007-PG16-04, TC-FR-007-PG16-05; TC-FR-007-APP-01..TC-FR-007-APP-10; TC-FR-007-WEB-01..TC-FR-007-WEB-04 (tenant refund owed, staff refund payout, and the tenant's refunds owed and paid on statements under contract 1.5.0; web/tests/statement.test.tsx, web/tests/refund.test.tsx and web/tests/tenant-refund.test.tsx); TC-FR-007-WEB-05..TC-FR-007-WEB-07 (staff deposit entry, web/tests/deposit-adjustment.test.tsx and web/tests/nav.test.ts; since ADR0037 D8 TC-FR-007-WEB-07 checks that the deposit page sits under Stays, below its stay); TC-FR-007-PG16-06 (ADR0039 database integrity) | DB subset, tenancy close, deposit settlement posting and credit refund list and payout and the tenant's own refund read (contract 1.5.0) executed; full acceptance pending; tenant refunds owed and paid, staff payout and staff deposit entry in web/; ADR0039 native guards verified on PG16; application lock adoption is a dependent change | Carl |
| FR-018 | Verification-gated charge: landlord-verified tenant-caused damage becomes a verified charge written to the final statement with inspection and tenancy FKs, amount in centavos with currency PHP, verifier identity, and evidence. SR-09/14: performed move-out inspection and private evidence_refs. | M2 | Must | VerifiedCharge, BillItem, Inspection | BR-DMG-07; BR-DMG-10; BR-INSP-03; BR-INT-04; BR-DMG-07/10, BR-INSP-03; INV-DMG-002, INV-INT-003 remap | A5 | API-MO-2; TC-FR-018-APP-21..TC-FR-018-APP-29; TC-FR-018-PG16-01..TC-FR-018-PG16-03; TC-FR-018-WEB-01..TC-FR-018-WEB-05 (damage charge panel, record dialog, refusal copy and tenant exclusion; web/tests/inspections.test.tsx, web/tests/inspection-guard.test.tsx and web/tests/nav.test.ts); TC-FR-018-WEB-06 (hyphen wrap without changing code text, web/tests/code-text.test.tsx) | verified-charge read and write (ADR0023) and charged-report links (migration 017) executed; full acceptance pending; staff damage charge panel and record dialog in web/ | Carl |
| FR-019 | Restriction and clearance state: an issue the landlord or authorized staff marks unfit for occupancy at verification restricts the space; after repair and clearance the restriction lifts; assignment joins the restriction state. | M2 | Must | Room, BedSpace, OccupancyHistory, AuditLog | BR-MNT-06; BR-RES-01; BR-RES-02; BR-RES-06; BR-RES-07; BR-UTIL-16; BR-RES-01..03, BR-RES-06, BR-RES-07; INV-OCC-003, INV-HIST-002, INV-AUDIT-001 | A5, AC-D6 | API-RES-1, API-RES-2, U-VAC-2 | authored; review pending | Carl |
| FR-020 | [REMAP] Inspection creation on tenancy end: an inspection row is created in the same transaction as the tenancy ending step. | Cross | Must | Inspection, Tenancy | BR-INSP-01; BR-INT-03; BR-TEN-03; BR-INSP-01, BR-INT-03 remap; INV-INSP-001 [CANDIDATE] | A5 | API-MO-1 (internal semantics); TC-FR-012-APP-32, TC-FR-012-APP-35 (a move-out inspection is performed only after the close, ADR0024 D5) | authored; review pending | Carl |
| FR-021 | [REMAP] Verified charge appends exactly one bill item (key `damage:<inspectionId>`) to the final statement; tenant-caused only. | Cross | Must | VerifiedCharge, BillItem, Inspection | BR-DMG-10; BR-DMG-11; BR-DMG-12; BR-INSP-04; BR-INSP-06; BR-INT-04; BR-INT-11; BR-INT-04 remap, BR-DMG-10; INV-DMG-002, INV-IDEM-001 | A5 | API-MO-2, API-MO-3, Q6; TC-FR-021-PG16-01; TC-FR-021-APP-01 | DB subset and the verified-charge write posting executed; full acceptance pending | Carl |
| FR-022 | [REMAP] Restriction blocks assignment: a restricted space rejects assignment with 409. | Cross | Must | Room, BedSpace | BR-INT-05; BR-INT-11; BR-MNT-06; BR-RES-01; BR-RES-03; BR-RES-07; BR-RES-01; INV-OCC-003 | A5, AC-D6 | API-RES-1 | authored; review pending | Carl |
| FR-023 | [REMAP] Clearance restores availability: explicit clearance returns the space to `clear` (restriction fields nulled) with the trail retained. | Cross | Must | Room, BedSpace | BR-INT-05; BR-INT-11; BR-MNT-06; BR-RES-02; BR-RES-03; BR-RES-02; INV-OCC-003 | A5, AC-D6 | API-RES-2 | authored; review pending | Carl |
| FR-024 | [REWRITE] API idempotency kept (same key + same body replays as 200; same key + different body rejected 422 KEY_REUSE); service guards, HMAC, inbox dedup, and seq ordering retired. | Cross | Must | - | BR-INT-11; BR-INT-18; BR-RES-04; BR-RES-05; BR-RES-04, BR-RES-05; NFR-IDEM-002 (pending register update, C08 section 4); INV-IDEM-001; INV-AUTH-020 [CANDIDATE]; retired rows listed Table C | - | API-IDEM-KEY-1, API-IDEM-KEY-2, API-IDEM-KEY-RACE; TC-FR-024-PG16-01; TC-FR-024-APP-01..TC-FR-024-APP-10 | DB subset and app replay-store subset executed through a test handler; full acceptance pending | Carl |

## 4. Acceptance criteria

### 4.1 A1-A6 anchors (frozen text)

Statement text is the frozen
`docs/reference/historical/01-RENTRACK-Group4/01-PRD.md:48-53` text; labels,
numbers, and
test anchors do not change (`C08:80`). The A5 statement cell byte-matches
`docs/reference/historical/01-RENTRACK-Group4/01-PRD.md` exactly, as `prd.md`
section 7.1 renders it; the C08:88 fused
reading (`request sent` now means inspection row created in-app) sits in the
PRD, not in the frozen statement. MoSCoW and Owner stay candidate until G1.

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| AC-A1 | Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500. | M1 | Must | UtilityCharge, AllocationRule, UtilityAllocation, Room, BedSpace | INV-MONEY-002, INV-ALLOC-001/003; FR-004, FR-005 | A1 | U-A1, Q1a | frozen anchor; review pending | Carl |
| AC-A2 | Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line. | M1 | Must | Bill, BillItem, UtilityAllocation, BillingCycle | INV-DERIV-001, INV-ALLOC-002; FR-005, FR-003 | A2 | U-A2 | frozen anchor; review pending | Carl |
| AC-A3 | Double billing run yields zero dupes. | M1 | Must | BillingCycle, Bill, BillItem, UtilityAllocation | INV-IDEM-001; FR-003, FR-006 | A3 | U-DUP-1, Q3 | frozen anchor; review pending | Carl |
| AC-A4 | Over-capacity insert rejected; overlapping bed stay rejected. | M1 | Must | Room, BedSpace, Tenancy | INV-OCC-001, INV-OCC-002; FR-001, FR-002 | A4 | CAP-1, OVL-1, Q1b | frozen anchor; review pending | Carl |
| AC-A5 | Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it. | Cross | Must | Tenancy, Inspection, VerifiedCharge, BillItem, Room, BedSpace, OccupancyHistory | INV-DMG-002, INV-OCC-003, INV-IDEM-001; FR-007, FR-012, FR-018, FR-019, FR-020..FR-023 | A5 | MO-1, MO-2, RES-1, RES-2, Q6 | frozen anchor; review pending | Carl |
| AC-A6 | SUM(allocations) = charge total for every charge, zero rows mismatch. | M1 | Must | UtilityCharge, UtilityAllocation | INV-ALLOC-001, INV-MONEY-001; FR-004 | A6 | U-ZVAR-1, Q2 | frozen anchor; review pending | Carl |

### 4.2 Care flow acceptance (AC-D1..AC-D6, candidate)

Rows for the PRD section 7.2 criteria; labels and statements are the PRD's,
not renamed. Anchors follow the PRD anchor lines and the `C08` seed mappings
(`C08:322-334`). The tests listed are the candidate DORMCARE set (`C08`
COR-08); author or waive before G3. All candidate.

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| AC-D1 | All five workflow statuses reachable (REPORTED to VERIFIED to FOR_REPAIR to REPAIRED to CLOSED); closure blocked until repair or authorized resolution. | M2 | Should | DamageReport, Repair | BR-DMG-01/02/03; INV-DMG-002; FR-010, FR-015 | AC-D1 | DC-UNIT-02/03 (proposed) | authored; review pending | Carl |
| AC-D2 | All four classifications selectable and persisted. | M2 | Should | DamageReport, ConditionRecord | BR-DMG-04; INV-DMG-001/002; FR-011 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | authored; review pending | Carl |
| AC-D3 | Move-in baseline exists before comparison; comparison output identifies differences; verified charge emitted only when classification is tenant-caused and landlord/authorized verification is recorded. | M2 | Must | ConditionRecord, Inspection, VerifiedCharge | BR-COND-03/04/05, BR-DMG-07; INV-DMG-001; FR-009, FR-012 | AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | authored; review pending | Carl |
| AC-D4 | Flag fires at 3 or more reports of the same asset plus category within 6 months; no flag below threshold. | M2 | Should | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE]; FR-013 | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed) | authored; review pending | Carl |
| AC-D5 | Task generated from schedule; overdue surfaced (due_date < now AND status = pending), never stored; next-due retained. | M2 | Should | MaintenanceSchedule, MaintenanceTask | BR-MNT-02; FR-014 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed) | authored; review pending | Carl |
| AC-D6 | Restricted space blocks assignment; clearance restores availability. | Cross | Must | Room, BedSpace, OccupancyHistory | BR-RES-01/02; INV-OCC-003; FR-019, FR-022, FR-023 | AC-D6 | API-RES-1, API-RES-2, U-VAC-2 | authored; review pending | Carl |

## 5. Care-flow rows (DORMCARE must-survive flows)

Alias rows for the care flows named in
`docs/reference/planning-snapshot/consolidation/C01-fused-schema.md` section 5.3.
Each CF row is an alias for its AC-D and FR rows, not a replacement:
CF-01 -> AC-D3/FR-009; CF-02 -> AC-D1/FR-010; CF-03 -> AC-D2/FR-011;
CF-04 -> AC-D3/FR-012; CF-05 -> AC-D4/FR-013; CF-06 -> AC-D5/FR-014.
AC-D6 (restriction and clearance) is covered by FR-019, FR-022, and FR-023.
The other three
`docs/reference/planning-snapshot/consolidation/C01-fused-schema.md` section 5.3 flows live outside CF rows:
verified charge to final statement (FR-018, FR-021), restriction/clearance
(FR-019, FR-022, FR-023 via AC-D6), repair + maintenance history (FR-009,
FR-015).

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| CF-01 | Asset and condition records kept with repair history never deleted. | M2 | Should | PropertyAsset, ConditionRecord, Repair | BR-COND-01/02; INV-HIST-003 | AC-D3 | DC-UNIT-01 (proposed) | authored; review pending | Carl |
| CF-02 | Damage workflow REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED, closed only after repair or authorized resolution. | M2 | Should | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | AC-D1 | DC-UNIT-02/03 (proposed) | authored; review pending | Carl |
| CF-03 | 4-way classification with the tenant-caused gate: only tenant-caused becomes a verified charge. | M2 | Should | DamageReport, VerifiedCharge | BR-DMG-04..10; INV-DMG-001/002 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | authored; review pending | Carl |
| CF-04 | Move-in baseline vs move-out comparison with occupant-period attribution in shared rooms. | M2 | Should | Inspection, ConditionRecord, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | authored; review pending | Carl |
| CF-05 | Recurring-maintenance detection: 3+ reports, same asset + category, 6 months, review flag only, no auto work order. | M2 | Should | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed) | authored; review pending | Carl |
| CF-06 | Preventive schedules auto-generate tasks; overdue derived, completed records and next-due dates retained. | M2 | Should | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed) | authored; review pending | Carl |

## 6. Strict-BR coverage (candidate)

28 strict live BRs carry no link in any constraint cell above. The FR column
is `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md`'s own
Req IDs column; the INV column is Table A's
mapping or the `C08` Table B proposed ID `[CANDIDATE]`. Retired (Table C
plus BR-AUTH-23, retired with the nonce store per `C08:201`) and policy
(Table D) rules are excluded by design. Merge these links into the
rows they belong to at G1; all rows here are candidate.

| BR | FR per `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md` Req IDs column | INV | Note |
|---|---|---|---|
| BR-AUTH-07 | FR-008 | INV-AUTH-007 [CANDIDATE] | Password parameters |
| BR-AUTH-08 | FR-008 | INV-AUTH-008 [CANDIDATE] | Lockout |
| BR-AUTH-09 | FR-008 | INV-AUTH-009 [CANDIDATE] | Password change revokes sessions |
| BR-AUTH-10 | FR-008 | INV-AUTH-010 [CANDIDATE] | Admin reset token |
| BR-AUTH-11 | FR-008 | INV-AUTH-011 [CANDIDATE] | Session token handling |
| BR-AUTH-12 | FR-008 | INV-AUTH-012 [CANDIDATE] | Session lifecycle bounds |
| BR-AUTH-13 | FR-008 | INV-AUTH-013 [CANDIDATE] | Uniform session failure |
| BR-AUTH-14 | FR-008 | INV-AUTH-014 [CANDIDATE] | CSRF |
| BR-AUTH-17 | FR-008 | INV-AUTH-015 [CANDIDATE] | Rate limits |
| BR-AUTH-18 | FR-008 | INV-AUTH-016 [CANDIDATE] | Secret containment |
| BR-AUTH-19 | FR-008 | INV-AUTH-017 [CANDIDATE] | Transport hardening |
| BR-AUTH-20 | FR-008 | INV-AUTH-018 [CANDIDATE] | Output encoding |
| BR-OCC-04 | FR-001, FR-002 | INV-OCC-002 | One occupant per bed space |
| BR-OCC-05 | FR-002 | INV-OCC-002 | Bed overlap EXCLUDE |
| BR-OCC-06 | FR-002 | INV-OCC-001, INV-OCC-004 | Capacity and restriction checks inside the booking tx |
| BR-OCC-07 | FR-002, FR-004 | INV-OCC-001 | Active-unrestricted denominators |
| BR-OCC-08 | FR-001, FR-006 | INV-DERIV-001 | Availability derived on read |
| BR-OCC-12 | FR-002, FR-003 | INV-OCC-002 | Half-open stay range |
| BR-BILL-12 | FR-007 | INV-TX-001, INV-TX-002 | No HTTP inside the billing tx |
| BR-BILL-13 | FR-003 | INV-TX-001 | Fixed lock order |
| BR-TEN-04 | FR-002, FR-003 | INV-RATE-001 [CANDIDATE] | Rate pinned per tenancy |
| BR-TEN-05 | FR-002, FR-003, FR-007 | INV-DEP-001 [CANDIDATE] | Deposit lifecycle |
| BR-STMT-04 | FR-008 | INV-AUTH-003 [CANDIDATE] | Statement scope predicate |
| BR-STMT-05 | FR-008 | INV-AUTH-019 [CANDIDATE] | Display codes never authorization inputs |
| BR-UTIL-13 | FR-004 | INV-ALLOC-004, INV-OCC-003 | Vacancy denominator |
| BR-INSP-06 | FR-021 | INV-TX-001 | Bad-ref ingest rollback |
| BR-INT-05 | FR-022, FR-023 | INV-OCC-003 | Restriction/clearance state rules |
| BR-INT-11 | FR-021..FR-024 | INV-TX-001, INV-AUDIT-001 | Each ingest one transaction |

## 7. Current traceability state

Every functional row names a current accountable owner, priority, live BR links, and test specification. All criteria are authored; none is marked implemented or verified. A1-A6 statement text stays unchanged. Stable legacy test aliases remain aliases; new test IDs embed the parent FR in the QA specification.

The 25 additional INV IDs retain their meaning; INV-AUTH-003 and INV-MNT-001 intentionally link the same rule in two contexts (SR-25). All C1/C3-C6/OQ/RQ internal decisions now point to schema-rulings.md. The frozen C08/C07 source registers are unchanged.

[Use cases](use-cases.md), [NFR register](nfr.md), [test plan](../07-testing/test-plan.md), and [ruling table](../02-data/schema-rulings.md) supply the acceptance/UC/type detail without adding incompatible columns to the stable ten-column FR/AC/CF table. No planned test is execution evidence. G1 review and G2-G4 execution remain pending.

## Observed PostgreSQL subset, 2026-10-13

The added PG16-qualified cases above run on the proposed database foundation,
with [raw evidence](../07-testing/evidence/2026-10-13-pg16-foundation/README.md).
They preserve the stable application-case aliases and do not mark their full
requirements Verified. Data effects support FR-009/010/011/018/019/020/022/023,
while Q10 exercises the seeded FR-013 recurring query; general service coverage
and boundary tests remain pending. FR-025 has seeded reminder uniqueness only,
not a running worker. PA-09 has ordered SQL Scripts and observed fixture queries
in db/migrations and db/verify; grading acceptance remains unconfirmed.

All 36 table/318 column/79 FK declarations match the applied scratch model
(migration 015 adds the ADR0021 credit tables, 016 the ADR0022 refund tables, 017 the ADR0023 charged-report links).
Formal G1/G2 freeze, authenticated Hono behavior, allocation-engine methods,
scheduler/outbox execution and UAT remain separate acceptance work.

Frontend error clarity follows the existing NFR register row NFR-USE-002: TC-NFR-USE-002-WEB-02 exercises unexpected page exceptions, shell retention and bare-route landmarks in web/tests/route-error.test.tsx. See [November 11 evidence](../07-testing/evidence/2026-11-11-web-resilience/README.md); full UAT remains pending.

The [November 11 usability batch](../04-ui/usability-batch.md) also extends existing TC-FR-018-WEB-02 to assert the charge amount before posting. NFR-USE-001 and NFR-USE-002 trace through their register rows. No new functional requirement or scope entry is introduced.

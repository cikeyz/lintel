# Lintel Requirements Traceability Matrix (RTM)

Status: v0.1 draft seed, 2026-10-03. Every row is `[CANDIDATE]` until the G1
freeze; unfrozen IDs are marked candidate and IDs are stable and never
recycled. Owners are TBD at G1. Statement text traces to
`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md`
(FR rows) and to the A1-A6 acceptance text of `01-PRD.md:48-53` as quoted in
`.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C08-requirements.md`
section 1.4. Entities and constraints follow `C01-fused-schema.md` and
`C08` sections 2 and 5. Entity names here are conceptual (PascalCase); table names (snake_case) live in data-dictionary.md. Test IDs are legacy aliases; new `TC-NNN-n` IDs embed
the parent requirement at G2. If this file and the PRD diverge, the PRD wins
and this file is fixed.

Columns: Req ID | Statement | Module | Entities | Constraint / INV refs |
Test IDs | Status | Owner

Marker key: `candidate` = unfrozen ID or text, freeze at G1. `frozen anchor`
= exact A1-A6 text and test anchors that no change may alter (`C08:30`).

---

## 1. Functional requirements, Lintel Ledger (M1)

| Req ID | Statement | Module | Entities | Constraint / INV refs | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|
| FR-001 | Spaces: CRUD Property, Unit, Room, BedSpace with capacity per room/space. | M1 | Property, Unit, Room, BedSpace | BR-OCC-01/02/03, BR-RES-07; INV-OCC-001/002/003, INV-TEN-001 | API-CAP-1/2/3, API-OVL-1/2, Q1a, Q1b | candidate | TBD (G1) |
| FR-002 | Tenancy: assign tenant to unit/room/bed with move-in, expected move-out, rate, deposit, status; close old row on transfer, never UPDATE history in place. | M1 | Tenancy, Tenant, RentalRate, OccupancyHistory | BR-OCC-10, BR-TEN-01/02/06; INV-TEN-001/002, INV-HIST-001 | API-TRF-1/2, Q4a, Q4b | candidate | TBD (G1) |
| FR-003 | Rent: generate per active tenancy on billing date; multiple payments per bill; carried balances; transaction reference UNIQUE. | M1 | BillingCycle, Bill, BillItem, Payment | BR-BILL-01..05/08, BR-PAY-01/02/03; INV-IDEM-001, INV-TX-001, INV-DERIV-001 | U-DUP-1, U-DUP-2, Q3 | candidate | TBD (G1) |
| FR-004 | Allocation: 3 scopes (unit/room/individual) x 5 methods (included/equal/room-based/occupancy-day/fixed); store rule_name + params per allocation row. | M1 | UtilityCharge, AllocationRule, UtilityAllocation | BR-UTIL-01..06/12/15, BR-BILL-14/15/17; INV-ALLOC-001..004, INV-MONEY-001/002 | U-A1, U-SCOPE-1, U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2 | candidate | TBD (G1) |
| FR-005 | Statements: per tenant per cycle, rent + each utility line with rule + previous balance = total due; balances derived by SUM, never typed. | M1 | Bill, BillItem, Payment, UtilityAllocation | BR-STMT-01/02/03, BR-BILL-06/07, BR-PAY-04/05/07; INV-DERIV-001, INV-ALLOC-002 | U-A2, U-STATE-1, Q2, Q5 | candidate | TBD (G1) |
| FR-006 | History: occupancy, billing, and payment ledgers are append-only. | M1 | OccupancyHistory, Bill, BillItem, UtilityAllocation, Payment, AuditLog | BR-OCC-11, BR-BILL-10/11, BR-AUTH-15/16; INV-HIST-001/002, INV-IMMUT-001, INV-AUDIT-001 | Q4a, Q4b, Q6 | candidate | TBD (G1) |
| FR-008 | Auth: landlord/admin RBAC with per-property scope predicate; service-auth clause retired under fusion, single-app internal authorization. | M1 | AppUser, UserPropertyAccess | BR-AUTH-01..06; INV-AUTH-001..006 [CANDIDATE] | API-AUTH-3, 4-case role matrix (to author) | candidate | TBD (G1) |
| FR-025 | Candidate: overdue identification and reminder generation (outbox topic `reminder`); scope open (RQ-12). | M1 | Bill, Outbox | BR-BILL-16, BR-PAY-07; INV-TX-002 clause | reminder dedup probe (to author) | candidate | TBD (G1) |

## 2. Functional requirements, Lintel Upkeep (M2)

| Req ID | Statement | Module | Entities | Constraint / INV refs | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|
| FR-009 | Asset and condition records: register room-specific and shared assets with unit, bedroom, or common area; store current and historical condition; keep repair/maintenance history without deleting. | M2 | PropertyAsset, ConditionRecord, IssueCategory | BR-COND-01/02; INV-HIST-003 | DC case (proposed, to author) | candidate | TBD (G1) |
| FR-010 | Damage reporting workflow: structured report (unit, room/common area, asset, issue category, description, date, optional photo); progression REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED; closed only after repair or authorized resolution. | M2 | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | DC-UNIT-02/03 (proposed) | candidate | TBD (G1) |
| FR-011 | Damage classification: four values, Normal Wear, Existing Damage, Tenant-Caused Damage, Undetermined; tenant-caused is chargeable only after landlord/authorized verification. | M2 | DamageReport, ConditionRecord | BR-DMG-04/05/06/07/08/09; INV-DMG-001/002 | DC-UNIT-02 (proposed), UAT-11 (proposed) | candidate | TBD (G1) |
| FR-012 | Move-in baseline and move-out comparison: checklist by room/space and assigned assets; baseline created at move-in; comparison at move-out; can identify which tenants occupied the space in the period. | M2 | ConditionRecord, Inspection, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | DC-UNIT-04 (proposed), UAT-12 (proposed) | candidate | TBD (G1) |
| FR-013 | Recurring maintenance detection: same asset + issue category reported 3 or more times within 6 months flags the asset for landlord review (simple DB rule, not AI). | M2 | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | boundary probe (to author) | candidate | TBD (G1) |
| FR-014 | Preventive maintenance: recurring schedules per landlord-managed asset; auto-generated upcoming tasks; overdue marking; completed records with next-due dates. | M2 | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | DC case (proposed, to author) | candidate | TBD (G1) |
| FR-015 | Repairs: repair action and cost recorded against the damage report; repair history retained per asset. | M2 | Repair, RepairHistory (view) | BR-MNT-03, BR-DMG-03; INV-HIST-003 | DC-UNIT-03 (proposed) | candidate | TBD (G1) |
| FR-016 | History and reporting: condition and repair history readable; basic dashboards and historical reports. | M2 | ConditionRecord, Repair, MaintenanceTask | BR-MNT-04; INV-HIST-003 | report case (to author) | candidate | TBD (G1) |
| FR-017 | Accounts and roles: landlord/admin accounts with basic role-based access (M2 account model unfrozen). | M2 | AppUser, UserPropertyAccess | BR-AUTH-01/06; INV-AUTH-001/006 [CANDIDATE] | API-AUTH-3 | candidate | TBD (G1) |

## 3. Functional requirements, cross-module and remapped integration

| Req ID | Statement | Module | Entities | Constraint / INV refs | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|
| FR-007 | Internal move-out flow umbrella: inspection -> comparison -> verified charge -> final statement -> restriction -> clearance. Same observable outcomes as A5; no HTTP, no HMAC. | Cross | Inspection, ConditionRecord, DamageReport, VerifiedCharge, Bill, BillItem, Room, BedSpace | BR-INSP-01; INV-DMG-002, INV-OCC-003, INV-INSP-001 [CANDIDATE] | MO-1, MO-2, RES-1, RES-2, Q6 | candidate | TBD (G1) |
| FR-018 | Verification-gated charge: landlord-verified chargeable damage becomes a verified charge written to the final statement (amount, evidence, verification identity). | Cross | VerifiedCharge, BillItem, Inspection | BR-DMG-07/10, BR-INSP-03; INV-DMG-002, INV-INT-003 remap | API-MO-2 | candidate | TBD (G1) |
| FR-019 | Restriction and clearance state: serious unresolved issue restricts the space; after repair and clearance the restriction lifts; assignment joins the restriction state. | Cross | Room, BedSpace, OccupancyHistory, AuditLog | BR-RES-01..07; INV-OCC-003, INV-HIST-002, INV-AUDIT-001 | API-RES-1, API-RES-2, U-VAC-2 | candidate | TBD (G1) |
| FR-020 | [REMAP] Inspection creation on tenancy end: an inspection row is created in the same transaction as the tenancy ending step. | Cross | Inspection, Tenancy | BR-INSP-01; INV-INSP-001 [CANDIDATE] | API-MO-1 (internal semantics) | candidate | TBD (G1) |
| FR-021 | [REMAP] Verified charge appends exactly one bill item (key `damage:<inspectionId>`) to the final statement; tenant-caused only. | Cross | VerifiedCharge, BillItem, Inspection | BR-INT-04 remap, BR-DMG-10; INV-DMG-002, INV-IDEM-001 | API-MO-2, API-MO-3, Q6 | candidate | TBD (G1) |
| FR-022 | [REMAP] Restriction blocks assignment: a restricted space rejects assignment with 409. | Cross | Room, BedSpace | BR-RES-01; INV-OCC-003 | API-RES-1 | candidate | TBD (G1) |
| FR-023 | [REMAP] Clearance restores availability: explicit clearance returns the space to AVAILABLE with the trail retained. | Cross | Room, BedSpace | BR-RES-02; INV-OCC-003 | API-RES-2 | candidate | TBD (G1) |
| FR-024 | [REWRITE] API idempotency kept (same key + same body replays, same key + different body rejected); service guards, HMAC, inbox dedup, and seq ordering retired. | Cross | (guard surfaces) | NFR-IDEM-002; INV-IDEM-001 | U-DUP-1, U-DUP-2, Q3 (inbox groups retired) | candidate | TBD (G1) |

## 4. Acceptance anchors (frozen text, A1-A6)

Statement text is quoted exactly; labels, numbers, and test anchors do not
change (`C08:80`). A5 carries the C08:88 sanctioned phrase change, annotated inline. Rows stay candidate only for owner and module metadata.

| Req ID | Statement | Module | Entities | Constraint / INV refs | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|
| AC-A1 | Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500. | M1 | UtilityCharge, AllocationRule, UtilityAllocation, Room, BedSpace | INV-MONEY-002, INV-ALLOC-001/003; FR-004, FR-005 | U-A1, Q1a | frozen anchor | TBD (G1) |
| AC-A2 | Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line. | M1 | Bill, BillItem, UtilityAllocation, BillingCycle | INV-DERIV-001, INV-ALLOC-002; FR-005, FR-003 | U-A2 | frozen anchor | TBD (G1) |
| AC-A3 | Double billing run yields zero dupes. | M1 | BillingCycle, Bill, BillItem, UtilityAllocation | INV-IDEM-001; FR-003, FR-006 | U-DUP-1, Q3 | frozen anchor | TBD (G1) |
| AC-A4 | Over-capacity insert rejected; overlapping bed stay rejected. | M1 | Room, BedSpace, Tenancy | INV-OCC-001, INV-OCC-002; FR-001, FR-002 | CAP-1, OVL-1, Q1b | frozen anchor | TBD (G1) |
| AC-A5 | Move-out flow: inspection row created in-app (was "request sent", C08:88), verified charge lands on final statement, restriction blocks re-assignment, clearance restores it. | Cross | Tenancy, Inspection, VerifiedCharge, BillItem, Room, BedSpace, OccupancyHistory | INV-DMG-002, INV-OCC-003, INV-IDEM-001; FR-007, FR-012, FR-018, FR-019, FR-020..FR-023 | MO-1, MO-2, RES-1, RES-2, Q6 | frozen anchor | TBD (G1) |
| AC-A6 | SUM(allocations) = charge total for every charge, zero rows mismatch. | M1 | UtilityCharge, UtilityAllocation | INV-ALLOC-001, INV-MONEY-001; FR-004 | U-ZVAR-1, Q2 | frozen anchor | TBD (G1) |

## 5. Care-flow rows (DORMCARE must-survive flows)

Cross-reference rows for the care flows named in `C01-fused-schema.md`
section 5.3. They point at the FR rows above rather than replacing them.

| Req ID | Statement | Module | Entities | Constraint / INV refs | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|
| CF-01 | Asset and condition records kept with repair history never deleted. | M2 | PropertyAsset, ConditionRecord, Repair | BR-COND-01/02; INV-HIST-003 | FR-009 row; DC case (proposed) | candidate | TBD (G1) |
| CF-02 | Damage workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED, closed only after repair or authorized resolution. | M2 | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | FR-010 row; DC-UNIT-02/03 (proposed) | candidate | TBD (G1) |
| CF-03 | 4-way classification with the tenant-caused gate: only tenant-caused becomes a verified charge. | M2 | DamageReport, VerifiedCharge | BR-DMG-04..10; INV-DMG-001/002 | FR-011, FR-018 rows; UAT-11 (proposed) | candidate | TBD (G1) |
| CF-04 | Move-in baseline vs move-out comparison with occupant-period attribution in shared rooms. | M2 | Inspection, ConditionRecord, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | FR-012 row; UAT-12 (proposed) | candidate | TBD (G1) |
| CF-05 | Recurring-maintenance detection: 3+ reports, same asset + category, 6 months, review flag only, no auto work order. | M2 | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | FR-013 row; boundary probe (to author) | candidate | TBD (G1) |
| CF-06 | Preventive schedules auto-generate tasks; overdue derived, completed records and next-due dates retained. | M2 | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | FR-014 row; DC case (proposed) | candidate | TBD (G1) |

## 6. Notes

- Unfrozen at G1: every `candidate` row above, the 27 gap invariant IDs
  (`INV-AUTH-*`, `INV-MNT-001`, `INV-INSP-001`, `INV-RATE-001`,
  `INV-DEP-001`, `INV-ALLOC-005`) proposed in `C08` section 2.3, and the
  open register C1, C3, C4, C5, C6, RQ-06, RQ-07, RQ-12.
- A1-A6 numbers and test anchors are frozen assets; a change to them is a
  defect, not an edit.
- `DC-*` tests are proposed only (no DORMCARE test plan exists); author or
  waive before G3.
- Rows land with the ID, module, entities, constraint refs, tests, status,
  and owner filled before any code claim references the requirement.

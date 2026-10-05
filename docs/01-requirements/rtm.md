# Lintel Requirements Traceability Matrix (RTM)

Status: v0.1 draft seed, 2026-10-03. Every row is `[CANDIDATE]` until the G1
freeze; unfrozen IDs are marked candidate and IDs are stable and never
recycled. Owners are TBD at G1. Statement text traces to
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
| FR-001 | Spaces: CRUD Property, Unit, Room, BedSpace with capacity per room/space. | M1 | TBD (G1) | Property, RentalUnit, Room, BedSpace | BR-OCC-01/02/03, BR-RES-07; INV-OCC-001/002/003, INV-TEN-001 | A4 | API-CAP-1/2/3, API-OVL-1/2, Q1a, Q1b | candidate | TBD (G1) |
| FR-002 | Tenancy: assign tenant to unit/room/bed with move-in, expected move-out, rate, deposit, status; close old row on transfer, never UPDATE history in place. | M1 | TBD (G1) | Tenancy, Tenant, RentalRate, OccupancyHistory | BR-OCC-10, BR-TEN-01/02/06; INV-TEN-001/002, INV-HIST-001 | A4 | API-TRF-1/2, Q4a, Q4b | candidate | TBD (G1) |
| FR-003 | Rent: generate per active tenancy on billing date; multiple payments per bill; carried balances; transaction reference UNIQUE. | M1 | TBD (G1) | BillingCycle, Bill, BillItem, Payment | BR-BILL-01..05/08, BR-PAY-01/02/03; INV-IDEM-001, INV-TX-001, INV-DERIV-001 | A2, A3 | U-DUP-1, U-DUP-2, Q3 | candidate | TBD (G1) |
| FR-004 | Allocation: 3 scopes (unit/room/individual) x 5 methods (included/equal/room_based/occupancy_day/fixed); store rule_name + params per allocation row. | M1 | TBD (G1) | UtilityCharge, AllocationRule, UtilityAllocation | BR-UTIL-01..06/12/15, BR-BILL-14/15/17; INV-ALLOC-001..004, INV-ALLOC-005 [CANDIDATE], INV-MONEY-001/002 | A1, A6 | U-A1, U-SCOPE-1, U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2 | candidate | TBD (G1) |
| FR-005 | Statements: per tenant per cycle, rent + each utility line with rule + previous balance = total due; balances derived by SUM, never typed. | M1 | TBD (G1) | Bill, BillItem, Payment, UtilityAllocation | BR-STMT-01/02/03, BR-BILL-06/07, BR-PAY-04/05/07; INV-DERIV-001, INV-ALLOC-002 | A1, A2 | U-A2, U-STATE-1, Q2, Q5 | candidate | TBD (G1) |
| FR-006 | History: occupancy, billing, and payment ledgers are append-only. | M1 | TBD (G1) | OccupancyHistory, Bill, BillItem, UtilityAllocation, Payment, AuditLog | BR-OCC-11, BR-BILL-10/11, BR-AUTH-15/16; INV-HIST-001/002, INV-IMMUT-001, INV-AUDIT-001 | A3 | Q4a, Q4b, Q6 | candidate | TBD (G1) |
| FR-008 | Auth: single-app session auth with landlord/admin/tenant roles; per-property scope predicate in the same SQL as the read or write; service-auth clause retired under fusion. | Cross | TBD (G1) | AppUser, UserPropertyAccess | BR-AUTH-01..06; INV-AUTH-001..006 [CANDIDATE] | - | API-AUTH-3; none (to author: 4-case role matrix) | candidate | TBD (G1) |
| FR-025 | Overdue identification and reminder generation (outbox topic `reminder`); scope open (RQ-12). | M1 | TBD (G1) | Bill, Outbox | BR-BILL-16, BR-PAY-07; INV-TX-002 clause | - | none (to author: reminder dedup probe) | candidate | TBD (G1) |

## 2. Functional requirements, Lintel Upkeep (M2)

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| FR-009 | Asset and condition records: register room-specific and shared assets with unit, bedroom, or common area; store current and historical condition; keep repair/maintenance history without deleting. | M2 | TBD (G1) | PropertyAsset, ConditionRecord, IssueCategory | BR-COND-01/02; INV-HIST-003 | AC-D3 | DC-UNIT-01 (proposed) | candidate | TBD (G1) |
| FR-010 | Damage reporting workflow: structured report (unit, room/common area, asset, issue category, description, date, optional photo); progression REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED; closed only after repair or authorized resolution. | M2 | TBD (G1) | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | AC-D1 | DC-UNIT-02/03 (proposed) | candidate | TBD (G1) |
| FR-011 | Damage classification: four values (normal_wear, existing_damage, tenant_caused, undetermined); tenant-caused is chargeable only after landlord/authorized verification. | M2 | TBD (G1) | DamageReport, ConditionRecord | BR-DMG-04/05/06/07/08/09; INV-DMG-001/002 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | candidate | TBD (G1) |
| FR-012 | Move-in baseline and move-out comparison: checklist by room/space and assigned assets; baseline created at move-in; comparison at move-out; can identify which tenants occupied the space in the period. | M2 | TBD (G1) | ConditionRecord, Inspection, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | A5, AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | candidate | TBD (G1) |
| FR-013 | Recurring maintenance detection: same asset + issue category reported 3 or more times within 6 months flags the asset for landlord review (simple DB rule, not AI). | M2 | TBD (G1) | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed) | candidate | TBD (G1) |
| FR-014 | Preventive maintenance: recurring schedules per landlord-managed asset; auto-generated upcoming tasks; overdue surfaced as due_date < now AND status = pending, never stored; completed records with next-due dates. | M2 | TBD (G1) | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed) | candidate | TBD (G1) |
| FR-015 | Repairs: repair action and cost recorded against the damage report; repair history retained per asset. | M2 | TBD (G1) | Repair, RepairHistory | BR-MNT-03, BR-DMG-03; INV-HIST-003 | AC-D1 | DC-UNIT-01 (proposed) | candidate | TBD (G1) |
| FR-016 | History and reporting: condition and repair history readable; basic dashboards and historical reports. | M2 | TBD (G1) | ConditionRecord, Repair, MaintenanceTask | BR-MNT-04; INV-HIST-003 | - | none (to author: report case) | candidate | TBD (G1) |
| FR-017 | Accounts: no separate care account store; M2 permissions ride on the single-app RBAC matrix (FR-008). | M2 | TBD (G1) | AppUser, UserPropertyAccess | BR-AUTH-01/06; INV-AUTH-001/006 [CANDIDATE] | - | API-AUTH-3 | candidate | TBD (G1) |

## 3. Functional requirements, cross-module and remapped integration

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| FR-007 | [REMAP] Internal move-out flow umbrella (no standalone test; tested via the A5 leaves): inspection -> comparison -> verified charge -> final statement -> restriction -> clearance. Same observable outcomes as A5; no HTTP, no HMAC. | Cross | TBD (G1) | Inspection, ConditionRecord, DamageReport, VerifiedCharge, Bill, BillItem, Room, BedSpace | BR-INSP-01; INV-DMG-002, INV-OCC-003, INV-INSP-001 [CANDIDATE] | A5 | API-MO-1, API-MO-2, API-RES-1, API-RES-2, Q6 | candidate | TBD (G1) |
| FR-018 | Verification-gated charge: landlord-verified tenant-caused damage becomes a verified charge written to the final statement with inspection and tenancy FKs, amount in centavos with currency PHP, verifier identity, and evidence. | M2 | TBD (G1) | VerifiedCharge, BillItem, Inspection | BR-DMG-07/10, BR-INSP-03; INV-DMG-002, INV-INT-003 remap | A5 | API-MO-2 | candidate | TBD (G1) |
| FR-019 | Restriction and clearance state: an issue the landlord or authorized staff marks unfit for occupancy at verification restricts the space; after repair and clearance the restriction lifts; assignment joins the restriction state. | M2 | TBD (G1) | Room, BedSpace, OccupancyHistory, AuditLog | BR-RES-01..03, BR-RES-06, BR-RES-07; INV-OCC-003, INV-HIST-002, INV-AUDIT-001 | A5, AC-D6 | API-RES-1, API-RES-2, U-VAC-2 | candidate | TBD (G1) |
| FR-020 | [REMAP] Inspection creation on tenancy end: an inspection row is created in the same transaction as the tenancy ending step. | Cross | TBD (G1) | Inspection, Tenancy | BR-INSP-01, BR-INT-03 remap; INV-INSP-001 [CANDIDATE] | A5 | API-MO-1 (internal semantics) | candidate | TBD (G1) |
| FR-021 | [REMAP] Verified charge appends exactly one bill item (key `damage:<inspectionId>`) to the final statement; tenant-caused only. | Cross | TBD (G1) | VerifiedCharge, BillItem, Inspection | BR-INT-04 remap, BR-DMG-10; INV-DMG-002, INV-IDEM-001 | A5 | API-MO-2, API-MO-3, Q6 | candidate | TBD (G1) |
| FR-022 | [REMAP] Restriction blocks assignment: a restricted space rejects assignment with 409. | Cross | TBD (G1) | Room, BedSpace | BR-RES-01; INV-OCC-003 | A5, AC-D6 | API-RES-1 | candidate | TBD (G1) |
| FR-023 | [REMAP] Clearance restores availability: explicit clearance returns the space to `clear` (restriction fields nulled) with the trail retained. | Cross | TBD (G1) | Room, BedSpace | BR-RES-02; INV-OCC-003 | A5, AC-D6 | API-RES-2 | candidate | TBD (G1) |
| FR-024 | [REWRITE] API idempotency kept (same key + same body replays as 200; same key + different body rejected 422 KEY_REUSE); service guards, HMAC, inbox dedup, and seq ordering retired. | Cross | TBD (G1) | - | BR-RES-04, BR-RES-05; NFR-IDEM-002 (pending register update, C08 section 4); INV-IDEM-001; INV-AUTH-020 [CANDIDATE]; retired rows listed Table C | - | API-IDEM-KEY-1/2 (to author); U-DUP-1, U-DUP-2, Q3 (billing-rerun leg) | candidate | TBD (G1) |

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
| AC-A1 | Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500. | M1 | TBD (G1) | UtilityCharge, AllocationRule, UtilityAllocation, Room, BedSpace | INV-MONEY-002, INV-ALLOC-001/003; FR-004, FR-005 | A1 | U-A1, Q1a | frozen anchor | TBD (G1) |
| AC-A2 | Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line. | M1 | TBD (G1) | Bill, BillItem, UtilityAllocation, BillingCycle | INV-DERIV-001, INV-ALLOC-002; FR-005, FR-003 | A2 | U-A2 | frozen anchor | TBD (G1) |
| AC-A3 | Double billing run yields zero dupes. | M1 | TBD (G1) | BillingCycle, Bill, BillItem, UtilityAllocation | INV-IDEM-001; FR-003, FR-006 | A3 | U-DUP-1, Q3 | frozen anchor | TBD (G1) |
| AC-A4 | Over-capacity insert rejected; overlapping bed stay rejected. | M1 | TBD (G1) | Room, BedSpace, Tenancy | INV-OCC-001, INV-OCC-002; FR-001, FR-002 | A4 | CAP-1, OVL-1, Q1b | frozen anchor | TBD (G1) |
| AC-A5 | Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it. | Cross | TBD (G1) | Tenancy, Inspection, VerifiedCharge, BillItem, Room, BedSpace, OccupancyHistory | INV-DMG-002, INV-OCC-003, INV-IDEM-001; FR-007, FR-012, FR-018, FR-019, FR-020..FR-023 | A5 | MO-1, MO-2, RES-1, RES-2, Q6 | frozen anchor | TBD (G1) |
| AC-A6 | SUM(allocations) = charge total for every charge, zero rows mismatch. | M1 | TBD (G1) | UtilityCharge, UtilityAllocation | INV-ALLOC-001, INV-MONEY-001; FR-004 | A6 | U-ZVAR-1, Q2 | frozen anchor | TBD (G1) |

### 4.2 Care flow acceptance (AC-D1..AC-D6, candidate)

Rows for the PRD section 7.2 criteria; labels and statements are the PRD's,
not renamed. Anchors follow the PRD anchor lines and the `C08` seed mappings
(`C08:322-334`). The tests listed are the candidate DORMCARE set (`C08`
COR-08); author or waive before G3. All candidate.

| Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|
| AC-D1 | All five workflow statuses reachable (REPORTED to VERIFIED to FOR_REPAIR to REPAIRED to CLOSED); closure blocked until repair or authorized resolution. | M2 | TBD (G1) | DamageReport, Repair | BR-DMG-01/02/03; INV-DMG-002; FR-010, FR-015 | AC-D1 | DC-UNIT-02/03 (proposed) | candidate | TBD (G1) |
| AC-D2 | All four classifications selectable and persisted. | M2 | TBD (G1) | DamageReport, ConditionRecord | BR-DMG-04; INV-DMG-001/002; FR-011 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | candidate | TBD (G1) |
| AC-D3 | Move-in baseline exists before comparison; comparison output identifies differences; verified charge emitted only when classification is tenant-caused and landlord/authorized verification is recorded. | M2 | TBD (G1) | ConditionRecord, Inspection, VerifiedCharge | BR-COND-03/04/05, BR-DMG-07; INV-DMG-001; FR-009, FR-012 | AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | candidate | TBD (G1) |
| AC-D4 | Flag fires at 3 or more reports of the same asset plus category within 6 months; no flag below threshold. | M2 | TBD (G1) | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE]; FR-013 | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed) | candidate | TBD (G1) |
| AC-D5 | Task generated from schedule; overdue surfaced (due_date < now AND status = pending), never stored; next-due retained. | M2 | TBD (G1) | MaintenanceSchedule, MaintenanceTask | BR-MNT-02; FR-014 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed) | candidate | TBD (G1) |
| AC-D6 | Restricted space blocks assignment; clearance restores availability. | Cross | TBD (G1) | Room, BedSpace, OccupancyHistory | BR-RES-01/02; INV-OCC-003; FR-019, FR-022, FR-023 | AC-D6 | API-RES-1, API-RES-2, U-VAC-2 | candidate | TBD (G1) |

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
| CF-01 | Asset and condition records kept with repair history never deleted. | M2 | TBD (G1) | PropertyAsset, ConditionRecord, Repair | BR-COND-01/02; INV-HIST-003 | AC-D3 | DC-UNIT-01 (proposed) | candidate | TBD (G1) |
| CF-02 | Damage workflow REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED, closed only after repair or authorized resolution. | M2 | TBD (G1) | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | AC-D1 | DC-UNIT-02/03 (proposed) | candidate | TBD (G1) |
| CF-03 | 4-way classification with the tenant-caused gate: only tenant-caused becomes a verified charge. | M2 | TBD (G1) | DamageReport, VerifiedCharge | BR-DMG-04..10; INV-DMG-001/002 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | candidate | TBD (G1) |
| CF-04 | Move-in baseline vs move-out comparison with occupant-period attribution in shared rooms. | M2 | TBD (G1) | Inspection, ConditionRecord, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | candidate | TBD (G1) |
| CF-05 | Recurring-maintenance detection: 3+ reports, same asset + category, 6 months, review flag only, no auto work order. | M2 | TBD (G1) | DamageReport, PropertyAsset, IssueCategory | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE] | AC-D4 | DC-UNIT-05 (proposed), UAT-13 (proposed) | candidate | TBD (G1) |
| CF-06 | Preventive schedules auto-generate tasks; overdue derived, completed records and next-due dates retained. | M2 | TBD (G1) | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | AC-D5 | DC-UNIT-06 (proposed), UAT-14 (proposed) | candidate | TBD (G1) |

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

## 7. Notes

- Unfrozen at G1: every `candidate` row above; the 27 gap BRs yielding 25
  proposed invariant IDs (`INV-AUTH-001..020`, `INV-RATE-001`, `INV-DEP-001`,
   `INV-ALLOC-005`, `INV-MNT-001`, `INV-INSP-001`) proposed in `C08` section
   2.3; the fused NFR candidates `NFR-API-001`, `NFR-API-002`
   (`C08:288-291`), and `NFR-AVAIL-006` (`C08:276`); and the open register
   C1, C3, C4, C5, C6, OQ4, OQ5, OQ6, OQ8, RQ-06, RQ-07, RQ-12.
- C3 cross-reference: C3 (billed vs open/posted) stays on the C08 open register
  until G1 even though C01:739 adopted open/posted; the matching sentence is now
  present at `../02-data/data-dictionary.md:245`/`:762` and `../02-data/constraints-index.md:132`.
- A1-A6 numbers and test anchors are frozen assets; a change to them is a
  defect, not an edit.
- `DC-*` tests are proposed only (no DORMCARE test plan exists); author or
  waive before G3.
- `API-IDEM-KEY-1/2` are proposed to cover the FR-024 Idempotency-Key replay
  (200 same body; 422 KEY_REUSE different body); `API-IDEM-1/2` retired with
  the wire (`C08:63`). Live tests with no row yet: `API-RL-1` (rate limits)
  and `API-CC-1` (concurrent payments).
- Rows land with the ID, module, MoSCoW, entities, constraint refs, AC, tests,
  status, and owner filled before any code claim references the requirement.
- `FR-008-CAND` (maintenance actor, `prd.md` section 5.4) has no standalone
  row; it rides the FR-008 row until G1 decides RQ-06.

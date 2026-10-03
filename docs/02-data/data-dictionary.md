# Lintel Data Dictionary - Phase 1 Core Docs

Status: v0.1 draft, 2026-10-03. Schema freeze pending. Nothing here is built; this file is the field-level companion to the freeze.
Sources of record: C01-fused-schema.md v1.0 DRAFT (25 domain tables + 5 infra + 3 views, DBML source of truth) and C02-data-build.md v2 (migrations 001-010, seeds, verify). Requirement anchors: C08-requirements.md (INV/BR mapping, FR disposition).
Product: Lintel, one app, one PostgreSQL 16 database, one UI. Modules: Lintel Ledger (rental/billing, T01-T16) and Lintel Upkeep (condition/maintenance, T17-T25), Option B locked 2026-10-02.
Open freeze blockers: C07 Group 11 holds 10 OPEN rows registered 2026-10-03 (CV1-06, CV1-07, CV1-08, CV1-09, CV1-10, CV1-13, CV1-14, CV1-15, XC-2, XC-4; C07:228-244). Each affected section below marks the open item inline. Do not scaffold locked-shape DDL before C01 rules them. C01 OD-1 through OD-13 (C01:764-780) also remain owned-not-open-ended and are summarized in section 9.
Conventions: ASCII only, hyphens only, no em dash by design. Relationship arrows in prose read `->`. Types are PostgreSQL 16. `now()` means `now()`. `[INF]` marks a C01/C02 inference carried verbatim, not a sourced column. Line cites refer to C01/C02/C07/C08 as read on 2026-10-03. Counts are script-computed (section 1), never eyeballed. Short keys 08/09 follow normalization.md section 0 (08 = 08-ERD-and-DDL.md, 09 = 09-Data-Dictionary.md).

## 1. Count story and migration map (script-verifiable)

- Named source entities: 30 (16 RENTRACK + 14 DORMCARE). Source: C01:692.
- Fused domain base tables: 25 (T01-T16 rental/billing kept + T17-T25 care new). Source: C01:693.
- Fused infra tables: 5 (app_user, user_property_access, sessions, outbox, audit_log). Source: C01:694.
- Total Table blocks in C01 DBML: 30. Source: C01:695.
- Derived views: 3 (v_bill_paid, v_tenant_balance, v_repair_history). Source: C01:696.
- Table folds: 5 (V3-14 through V3-18). Source: C01:697.
- This file documents: 25 domain tables in sections 2-3, 3 views in section 4, 5 infra tables in Appendix A.
- Count script (run against this file):

```powershell
(Select-String -Path docs/02-data/data-dictionary.md -Pattern '^## T\d\d ').Count
# expect 25
(Select-String -Path docs/02-data/data-dictionary.md -Pattern '^### I\d\d ').Count
# expect 5
(Select-String -Path docs/02-data/data-dictionary.md -Pattern '^### V\d ').Count
# expect 3
```

- Migration map (C02:159-175): 001 gist extension only; 002 hierarchy (T01-T04 + restriction triple); 003 tenancy ranges (T05-T07 + one-level CHECK + 3 EXCLUDEs); 004 billing (T08-T16 + views last); 005 sessions/outbox (infra minus wire); 006 audit_log + trigger; 007 care assets (T17-T18); 008 care inspection (T19-T20); 009 care damage (T21-T23 + bill_item link); 010 care maintenance (T24-T25). Up 001->010, down strict reverse with 001 last. Source: C02:172-174, C02:281-287.
- Deleted with the wire (no tables, no columns): inbox, space_seq, services registry, service_nonce, HMAC/seq/stale machinery, last_dormcare_seq column. Outbox is kept slimmed for `reminder` only. Source: C01:100-102, C01:751, C02:234-240.

## 2. Domain tables, rental/billing side (T01-T16, all kept)

### Format

Each table carries: name, purpose, granularity (one row per what), column table (field, type, nullable, default, constraints, description), keys, relationships, business-rule and invariant refs. Nullable reads YES (nullable) or NO (NOT NULL).

---

## T01 property - Property

Purpose: the building registry and the FR-008 scope anchor. One row per building. All cycles, rates, rules, and access grants hang off it. Source: C01:55, C01:311-319; C02:190.

Granularity: one row per property.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| property_id | bigint | NO | identity | PK | Surrogate key. |
| property_code | text | NO | - | UNIQUE NOT NULL | Human code. Canonical format PROP-001 (09 form wins; 08 PROP-GUADALUPE-01 retired to display name). |
| property_name | text | NO | - | - | Display name (carries the old PROP-GUADALUPE-01 value as name, not code). |
| address_line | text | NO | - | - | Street address. 09 name wins over 08 `address`. |
| city | text | NO | - | - | City. 09 column, no 08 counterpart. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (property_id); UQ (property_code). No composite UQ on this table itself; it is the parent leg of cycle UQ (property_id, period_start) on billing_cycle. Source: C01:311-319; C02:619 (D-02).

Relationships: Property 1:N rental_unit (child total); Property 1:N rental_rate (child total assumed, confirm at freeze [INF]); Property 1:N billing_cycle (child total); Property 1:N allocation_rule plus RentalUnit 1:N allocation_rule (partial); app_user access via user_property_access. Source: C01:269-278.

Business rules and invariants: FR-001 spaces CRUD and FR-008 scope (C08:97-99); scope predicate in the same SQL (BR-AUTH-02/03, Table B candidates INV-AUTH-002/003, C08:154-156); property-default rule host (NULL unit_id = property default, C01:66; also C01:277, C01:455). Freeze check: one code format (C01:750 FLAG-16).

---

## T02 rental_unit - Rental Unit

Purpose: the lettable unit grouping (example U-1205). Groups rooms and beds for the A1 split and anchors unit-scoped charges. Source: C01:56, C01:321-327; C02:191.

Granularity: one row per unit within a property.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| unit_id | bigint | NO | identity | PK | Surrogate key. |
| property_id | bigint | NO | - | FK -> property.property_id, NOT NULL | Owning property. |
| unit_code | text | NO | - | UNIQUE NOT NULL | Human code (example U-1205). Scalar codes stay human-facing UNIQUEs only; internal joins use real FKs. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (unit_id); UQ (unit_code). Freeze note: C01:269 asserts UQ (property_id, unit_label-equivalent) per C02:195, while the C01 DBML and constraints-index carry only the global unit_code UQ; global code UNIQUEs supersede per-parent UQs, pending the constraint-catalog ruling at freeze. 09 form drops 08 unit_no and status; capacity is derived as SUM(room.capacity), never stored. Source: C01:56, C01:269; C02:191, C02:195, C02:620 (D-03).

Relationships: Property 1:N rental_unit; rental_unit 1:N room (child total); rental_unit 1:N property_asset (child total); rental_unit 1:N utility_charge (child total, every charge is unit-targeted); rental_unit 1:N allocation_rule (partial). Source: C01:269-278, C01:284.

Business rules and invariants: FR-001 (C08:311); A1 grouping leg (C01:223); INV-OCC-001 capacity via rooms, not a stored unit column (C08:119). No status column and no restriction_state on unit by ruling (C01:735 FLAG-01); unit-level blocks are expressed by restricting all its rooms/beds [INF].

---

## T03 room - Room

Purpose: the room grain for room-scoped allocation, capacity checks, and restriction targeting. Source: C01:57, C01:329-343; C02:192.

Granularity: one row per room within a unit.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| room_id | bigint | NO | identity | PK | Surrogate key. |
| unit_id | bigint | NO | - | FK -> rental_unit.unit_id, NOT NULL | Owning unit. |
| room_code | text | NO | - | UNIQUE NOT NULL | Human code (example U-1205-BR1). |
| room_label | text | NO | - | part of UQ (unit_id, room_label) | Display label within the unit. 09 name wins. |
| room_kind | text | NO | - | CHECK in (studio, bedroom) | Room kind. No `common` value (09 wins over 08; C01:749 FLAG-15). |
| capacity | smallint | NO | - | CHECK >= 1 | Bed count the room holds. Lower-bound-vs-active semantics retained. |
| has_ac | bool | NO | false | - | AC present flag; drives AC-room charge scope. |
| restriction_state | text | NO | clear | CHECK in (clear, restricted) | Stored restriction state. Writer is the care module only. |
| restricted_at | timestamptz | YES | - | - | Time the current restriction started; NULL when clear. |
| restriction_reason | text | YES | - | - | Free-text reason for the current restriction. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (room_id); UQ (room_code); UQ (unit_id, room_label). Stored triple (restriction_state, restricted_at, restriction_reason) per 09:39-43. Source: C01:329-343; C02:192-194.

Relationships: rental_unit 1:N room; room 1:N bed_space; room 1:N property_asset (partial, NULL = unit-level or common-area asset [INF]); room conditional parent of utility_charge (partial, only when scope = room). Source: C01:270-271, C01:284, C01:290.

Business rules and invariants: FR-001/FR-004 scopes (C08:311/314); INV-OCC-001 (BR-OCC-03/06/07, C08:119); INV-OCC-003 restriction blocks until explicit clearance (BR-RES-01/02/07, C08:121); INV-ALLOC-003 scope isolation with room-iff guard (C08:132); A4 CAP-1/Q1b input. "Serious" restriction threshold is OD-2 open (C01:768).

---

## T04 bed_space - Bed Space

Purpose: the bed grain for assignment, overlap exclusion, and per-bed restriction. One occupant by definition, so no capacity column. Source: C01:58, C01:345-356; C02:193.

Granularity: one row per bed within a room.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| bed_space_id | bigint | NO | identity | PK | Surrogate key. |
| room_id | bigint | NO | - | FK -> room.room_id, NOT NULL | Owning room. |
| space_code | text | NO | - | UNIQUE NOT NULL | Human code (example U-1205-BR1-B1). |
| space_label | text | NO | - | part of UQ (room_id, space_label) | Display label within the room. 09 name wins. |
| restriction_state | text | NO | clear | CHECK in (clear, restricted) | Stored restriction state, same semantics as room. |
| restricted_at | timestamptz | YES | - | - | Time the current restriction started; NULL when clear. |
| restriction_reason | text | YES | - | - | Free-text reason for the current restriction. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (bed_space_id); UQ (space_code); UQ (room_id, space_label). No capacity column. Source: C01:345-356.

Relationships: room 1:N bed_space (child total); bed_space is a tenancy space-ref leg and the bed-path EXCLUDE key host. Source: C01:271, C01:286.

Business rules and invariants: same as T03 plus the bed-path EXCLUDE `no_overlap_bed` (C02:310-315); A4 OVL-1/Q4b; A5 RES-1/2 restriction target. Keeping T04 closes the three-grain requirement (F02 ruling, C01:125); bed-space damage attribution without a bed_space_id FK on care rows is Group 11 CV1-13 OPEN (C07:239), closure currently via tenancy_id plus bed-typed asset rows.

---

## T05 tenant - Tenant

Purpose: the person registry. Stable identity across transfers (close-old/open-new keyed on tenant_id, never UPDATE). Source: C01:59, C01:358-366; C02:200.

Granularity: one row per person.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| tenant_id | bigint | NO | identity | PK | Surrogate key. |
| tenant_code | text | NO | - | UNIQUE NOT NULL | Human code. Canonical format T-0001 zero-padded 4-digit (09 wins; C01:750). |
| full_name | text | NO | - | - | Legal or preferred full name. |
| contact_phone | text | YES | - | - | Phone; nullable per OQ3 recommendation (C01:778 OD-12). |
| contact_email | text | YES | - | partial UQ-when-present | Email; nullable, unique when present. Format CHECK on write (OD-12). |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (tenant_id); UQ (tenant_code); partial UQ (contact_email) WHERE NOT NULL. Source: C01:358-366; C02:200, C02:624 (D-07).

Relationships: tenant 1:N tenancy (child total via tenant_id NOT NULL); app_user.tenant_id self-scope join for tenant-role users. Source: C01:272.

Business rules and invariants: FR-002 assign/transfer (C08:312); INV-TEN-002 transfer pairing (C08:124); contact rules OQ3 open, Table B gap BR-TEN-04/05 candidates INV-RATE-001/INV-DEP-001 (C08:175-176); seed codes T-0001..T-0006 (C02:348-350).

---

## T06 rental_rate - Rental Rate

Purpose: the pinned rent term. Each tenancy pins one rate row at creation; changes insert a new row and flip is_active, never UPDATE the pinned row. Source: C01:60, C01:368-378; C02:201.

Granularity: one row per rate version; tenancies pin one row.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| rate_id | bigint | NO | identity | PK | Surrogate key. |
| property_id | bigint | NO | - | FK -> property.property_id, NOT NULL | Scope anchor (property leg always set). |
| unit_id | bigint | YES | - | FK -> rental_unit.unit_id | Scope leg; which legs must be set vs NULL is Group 11 CV1-08 OPEN (C07:236). Working scope follows 09 scope columns. |
| room_id | bigint | YES | - | FK -> room.room_id | Scope leg; same open CHECK note as unit_id. |
| bed_space_id | bigint | YES | - | FK -> bed_space.bed_space_id | Scope leg; same open CHECK note. |
| monthly_rent | numeric(12,2) | NO | - | CHECK >= 0 | Monthly rent. Integer centavos in code, NUMERIC(12,2) at the DB boundary; never float (INV-MONEY-001). |
| is_active | bool | NO | true | - | Version flag. OQ1 ruled: is_active wins over effective daterange (C01:737). |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (rate_id). No UQ on file; versioning is is_active + new rows. 08 currency column and effective DATERANGE are dropped (09 wins). Source: C01:368-378; C02:201, C02:625 (D-08).

Relationships: property 1:N rental_rate; rental_rate 1:N tenancy (child total via rate_id NOT NULL, pin at creation per 09:17). Source: C01:273-274.

Business rules and invariants: FR-002 rate term + FR-003 rent + A2 4000 line (C01:221-224); BR-TEN-04 rate pinned per tenancy, candidate INV-RATE-001 (C08:175); mid-cycle move-in handled by occupancy_day snapshot, not rate versioning (C01:737 FLAG-03; Group 11 CV1-10 notes the stale V3-03 citation, C07:238). Retroactive correction = new row + old is_active = false. Seed keeps 6 rate rows, one pin per tenancy, until sharing is proved (C01:737).

---

## T07 tenancy - Tenancy

Purpose: the merge hub. One stay of one tenant in exactly one space level, with deposit, lifecycle status, and the stay range that the EXCLUDE guards. Source: C01:61, C01:380-394; C02:202-210.

Granularity: one row per stay (transfer = close old row upper bound + open new row, never UPDATE).

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| tenancy_id | bigint | NO | identity | PK | Surrogate key; tiebreak order for Largest Remainder. |
| tenancy_code | text | NO | - | UNIQUE NOT NULL | Human code (example TEN-1205-01). |
| tenant_id | bigint | NO | - | FK -> tenant.tenant_id, NOT NULL | Who stays. |
| rate_id | bigint | NO | - | FK -> rental_rate.rate_id, NOT NULL | Pinned rate at creation. |
| unit_id | bigint | YES | - | FK -> rental_unit.unit_id | Space leg 1 of 3; exactly one of the three is non-null. |
| room_id | bigint | YES | - | FK -> room.room_id | Space leg 2 of 3. |
| bed_space_id | bigint | YES | - | FK -> bed_space.bed_space_id | Space leg 3 of 3. Seed uses bed path. |
| stay | daterange | NO | - | CHECK lower NOT NULL AND NOT isempty; one-level CHECK num_nonnulls(unit_id, room_id, bed_space_id) = 1; 3 partial EXCLUDEs | Stay range, '[)' convention, unbounded upper = open-ended. |
| status | text | NO | active | CHECK in (active, ended, cancelled) | Lifecycle status. 09 set wins; no `reserved`. Stored; bill/derived states stay derived. |
| deposit_amount | numeric(12,2) | NO | 0 | CHECK >= 0 | Deposit held. Sign-by-kind handling lives on settlement rows. |
| expected_move_out | date | YES | - | - | RESTORED per FLAG-04. Clock for move-out inspection trigger and reminders. 09 drops it; fusion restores it. |
| closed_at | timestamptz | YES | - | - | Close time; set when status leaves active. 09 name wins. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (tenancy_id); UQ (tenancy_code); CHECK tenancy_one_level; CHECK stay lower/not-empty; 3 partial EXCLUDEs no_overlap_bed (canonical text at C02:311) plus no_overlap_room and no_overlap_unit (default names [INF], C02:312). Source: C01:380-394; C02:204-207.

Relationships: tenant 1:N tenancy; rental_rate 1:N tenancy; tenancy -> exactly one of rental_unit / room / bed_space (conditional total, C01:274); tenancy 1:N bill; tenancy 1:N utility_allocation; tenancy 1:N deposit_settlement; tenancy 1:N occupancy_history (partial per CV1-01); tenancy 1:N inspection; tenancy 1:N condition_record (baseline linkage); tenancy 1:N verified_charge. Source: C01:272-285, C01:292-295.

Business rules and invariants: INV-TEN-001 one level (BR-OCC-01/TEN-01, C08:123); INV-OCC-002 no overlap (BR-OCC-04/05/12, C08:120); INV-TEN-002 transfer atomic close-then-open (C08:124); INV-HIST-001 closed rows never overwritten (C08:125); FR-002 + A4/A5 anchor (C01:221-227). Behavioral: per-level double-book rejected at COMMIT (A4); cross-level overlap, capacity counts, restriction blocks are booking-tx checks (C02:209). Baseline ruling: tenancy without a same-day move-in inspection is in derived `baseline_pending` state and every defect compares as `undetermined` (C01:165).

---

## T08 billing_cycle - Billing Cycle

Purpose: the serialization and idempotency row for a billing run. One row per property per period; the run locks this row FOR UPDATE. Source: C01:62, C01:396-409; C02:217.

Granularity: one row per property per period.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| cycle_id | bigint | NO | identity | PK | Surrogate key. |
| property_id | bigint | NO | - | FK -> property.property_id, NOT NULL | Scoped property; part of UQ. |
| cycle_code | text | NO | - | UNIQUE NOT NULL | Human code (example CYC-2026-09). |
| period_start | date | NO | - | part of UQ (property_id, period_start) | Period inclusive start. Demo: 2026-09-01. |
| period_end | date | NO | - | CHECK start < end; end exclusive | Period exclusive end. Demo: 2026-10-01. Fused CHECK is strict < [INF]. |
| billing_date | date | NO | - | - | Billing run date. |
| due_date | date | NO | - | CHECK due >= billing | Payment due date. |
| status | text | NO | open | CHECK in (open, posted) | Run status. No `locked` state (OQ7 ruled, C01:739). |
| run_idempotency_key | text | YES | - | UNIQUE | Dedup key set by the billing run at post time. |
| posted_at | timestamptz | YES | - | - | Post time; set by the billing run at post time. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (cycle_id); UQ (cycle_code); UQ (property_id, period_start) (V1-FIX-2; never unitCode+yearMonth). Source: C01:396-409; C02:217, C02:701 (V1-FIX-2).

Relationships: property 1:N billing_cycle; billing_cycle 1:N bill; billing_cycle 1:N utility_charge. Source: C01:276, C01:278, C01:282.

Business rules and invariants: FR-003 runs + A3 zero-dupes (C01:225); INV-IDEM-001 (BR-BILL-03/04/05/08, C08:136); INV-TX-001 cycle FOR UPDATE boundary (C08:144); zero-occupant cycles record a vacancy-flag item with no allocation rows (C01:141). OQ7 closed as open/posted only (C01:739). The cycle-status question (C3) stays on the C08 open register until G1 even though C01 adopted open/posted; see rtm.md:188-190.

---

## T09 bill - Bill

Purpose: the statement header per tenancy per cycle. Totals are derived, never typed. Source: C01:63, C01:411-421; C02:218.

Granularity: one row per (cycle, tenancy).

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| bill_id | bigint | NO | identity | PK | Surrogate key; payment lock target (SELECT FOR UPDATE). |
| bill_number | text | NO | - | UNIQUE NOT NULL | Human number. 09 column, no 08 counterpart. |
| cycle_id | bigint | NO | - | FK -> billing_cycle.cycle_id, NOT NULL | Parent cycle; part of UQ. |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Billed tenancy; part of UQ. |
| kind | text | NO | regular | CHECK in (regular, final) | Final marks the move-out statement that may carry the damage line. |
| issue_date | date | NO | - | - | Issue date. |
| due_date | date | NO | - | - | Due date. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (bill_id); UQ (bill_number); UQ (cycle_id, tenancy_id). Stored total_due is removed (09 wins). Source: C01:411-421; C02:218, C02:629 (D-12).

Relationships: billing_cycle 1:N bill; tenancy 1:N bill; bill 1:N bill_item; bill 1:N payment (multiple per bill); bill 1:N deposit_settlement (partial via nullable bill_id). Source: C01:278-280, C01:287-288.

Business rules and invariants: FR-003/FR-005 statements (C08:313/315); INV-DERIV-001 totals derived (C08:134); INV-IMMUT-001 posted rows INSERT-only (C08:135); INV-IDEM-001 UQ leg (C08:136); A2 5550 trace and A3 double-run guard (C01:224-225). Views derive paid/balance from items + payments (C01:741 FLAG-07).

---

## T10 bill_item - Bill Item

Purpose: the statement line. Carries rent, utility shares, damage, adjustments, and carry-over with the idempotency key per bill. Source: C01:64, C01:423-435; C02:219.

Granularity: one row per line per bill.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| item_id | bigint | NO | identity | PK | Surrogate key. |
| bill_id | bigint | NO | - | FK -> bill.bill_id, NOT NULL | Parent bill; part of UQ. |
| item_key | text | NO | - | part of UQ (bill_id, item_key) | Line key. Vocabulary: `rent`, `util:<charge_id>`, `damage:<inspectionId>`, `adj:<n>`, `prev-balance` (carry-over restored per FLAG-06; damage prefix `damage:` ruled; a stored `prev-balance` line maps to kind `adjustment` [INF]). |
| kind | text | NO | - | CHECK in (rent, utility, damage, adjustment) | Line kind. |
| description | text | NO | - | - | Human line description. |
| amount | numeric(12,2) | NO | - | CHECK amount <> 0 AND (kind = adjustment OR amount > 0) | Line amount. Negatives only for adjustment. |
| allocation_id | bigint | YES | - | FK -> utility_allocation.allocation_id; CHECK kind = utility iff set | Share source; set exactly for utility lines. |
| source_event_id | text | YES | - | - | Internal provenance only; no wire or inbox producer. Group 11 CV1-07 OPEN: drop-or-repurpose pending (C07:235). |
| verified_charge_id | bigint | YES | - | UNIQUE FK -> verified_charge.verified_charge_id; added by migration 009 | Damage-line link; set exactly for damage lines from a verified charge. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (item_id); UQ (bill_id, item_key) (09 form ruled; equivalence holds while Bill keeps UQ (cycle, tenancy), C02:226); UNIQUE (verified_charge_id). Source: C01:423-435; C02:219, C02:226-228, C02:271.

Relationships: bill 1:N bill_item (child total); utility_allocation 1:N bill_item (partial); verified_charge 1:1 bill_item (exactly one damage line per charge [INF]). Source: C01:280, C01:286, C01:296.

Business rules and invariants: FR-005 lines + A2 trace (C08:315); INV-ALLOC-002 rule-per-line honesty via allocation_id (C08:131); INV-INT-003 remap exactly-one-damage-line (C08:139); INV-IDEM-001 UQ leg + Q3 group (C08:136; C02:470-477). Tenancy denormalized leg needs no second physical FK [INF] (C01:281).

---

## T11 utility_charge - Utility Charge

Purpose: the metered or fixed charge total that the A6 anchor compares against SUM(allocations). Every charge is unit-targeted. Source: C01:65, C01:437-449; C02:220.

Granularity: one row per charge per cycle per scope.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| charge_id | bigint | NO | identity | PK | Surrogate key. |
| charge_code | text | NO | - | UNIQUE NOT NULL | Human code (example CHG-EL-COMMON). |
| cycle_id | bigint | NO | - | FK -> billing_cycle.cycle_id, NOT NULL | Parent cycle. |
| unit_id | bigint | NO | - | FK -> rental_unit.unit_id, NOT NULL | Target unit; always set. |
| room_id | bigint | YES | - | FK -> room.room_id; CHECK scope = room iff room_id set | Target room; set exactly when scope is room. |
| scope | text | NO | - | CHECK in (unit, room, individual) | Allocation scope. |
| utility_type | text | NO | - | CHECK in (electricity, water, internet, aircon, damage, other) | Utility type. 09 column. |
| description | text | NO | - | - | Human description. |
| amount | numeric(12,2) | NO | - | CHECK > 0 | Stored charge total; the zero-variance anchor. |
| created_by | uuid | YES | - | FK -> app_user.id | Author; nullable. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (charge_id); UQ (charge_code). 08 `total` renamed to `amount` (09 wins). Source: C01:437-449; C02:220.

Relationships: billing_cycle 1:N utility_charge; rental_unit 1:N utility_charge; room 1:N utility_charge (partial); utility_charge 1:N utility_allocation. Source: C01:282-284.

Business rules and invariants: FR-004 scopes x methods (C08:314); INV-ALLOC-001 SUM = charge else rollback (C08:130); INV-ALLOC-003 scope isolation (C08:132); INV-ALLOC-004 zero-occupant rule stays CANDIDATE/C4 OPEN (C08:133); A1/A6 anchor (C01:221-228). Demo seeds 5 charges to reconcile 5550 (C02:352-356).

---

## T12 allocation_rule - Allocation Rule

Purpose: the reusable split policy (method + scope + utility type). Snapshotted per allocation row; selection stays fail-closed. Source: C01:66, C01:451-463; C02:221.

Granularity: one row per rule version.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| rule_id | bigint | NO | identity | PK | Surrogate key. |
| rule_name | text | NO | - | - | Human name. 08 UQ (rule_name, method) is superseded by scoped shape. |
| property_id | bigint | NO | - | FK -> property.property_id, NOT NULL | Scope anchor. |
| unit_id | bigint | YES | - | FK -> rental_unit.unit_id | Scope unit; NULL means property default. |
| scope | text | NO | - | - | Rule scope; pairs with method. |
| method | text | NO | - | CHECK in (included, equal, room_based, occupancy_day, fixed); CHECK method <> room_based OR scope = room | Split method. Underscore spelling locked (C02:651 D-28). |
| utility_type | text | YES | - | - | Applicable utility type; NULL means all types. |
| params | jsonb | NO | '{}' | - | Method params. |
| is_active | bool | NO | true | - | Active flag; inactive rows are never selected. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (rule_id). OQ2 ruled keep-fail-closed (C01:744). Source: C01:451-463; C02:221.

Relationships: property 1:N allocation_rule; rental_unit 1:N allocation_rule (partial); allocation_rule 1:N utility_allocation. Source: C01:277, C01:283.

Business rules and invariants: FR-004 methods (C08:314); candidate INV-ALLOC-005 rule selection uniqueness (Table B, C08:177); BR-UTIL-01/12 + BR-STMT-02 recorded-per-row honesty (C08:131). Zero-or-multiple matches fail the run before any write (C01:66).

---

## T13 utility_allocation - Utility Allocation

Purpose: the per-tenancy share of a charge with its typed reproducibility snapshot. Append-only. Source: C01:67, C01:465-478; C02:222.

Granularity: one row per (charge, tenancy).

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| allocation_id | bigint | NO | identity | PK | Surrogate key. |
| charge_id | bigint | NO | - | FK -> utility_charge.charge_id, NOT NULL | Parent charge; part of UQ. |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Owing tenancy; part of UQ. |
| allocation_rule_id | bigint | NO | - | FK -> allocation_rule.rule_id, NOT NULL | Rule used; 09 FK name wins. |
| amount | numeric(12,2) | NO | - | CHECK >= 0 | Share amount. |
| occupant_count | int | YES | - | CHECK > 0 | Snapshot: occupants in scope at run time. |
| days_present | int | YES | - | - | Snapshot: days present (occupancy_day method; mid-cycle TEN-1205-05 proof). |
| days_total | int | YES | - | - | Snapshot: days in period. |
| fixed_amount | numeric(12,2) | YES | - | - | Snapshot: fixed-method amount. |
| fixed_pct | numeric(5,2) | YES | - | CHECK 0-100 | Snapshot: fixed-method percent. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (allocation_id); UQ (charge_id, tenancy_id). 09 typed snapshot wins over 08 inputs JSONB. Source: C01:465-478; C02:222.

Relationships: utility_charge 1:N utility_allocation; tenancy 1:N utility_allocation; allocation_rule 1:N utility_allocation; utility_allocation 1:N bill_item (partial). Source: C01:283-286.

Business rules and invariants: INV-ALLOC-001/002 (C08:130-131); A1 split math and A6 zero-variance (C01:221-228); in-tx SUM check or whole-batch ROLLBACK (C02:229); Q2 zero-rows probe (C02:460-468). Demo: 23 allocation rows for the 5 seeded charges (C02:354).

---

## T14 payment - Payment

Purpose: money in against one bill. Multiple payments per bill; concurrency serializes on SELECT bill FOR UPDATE then INSERT. Source: C01:68, C01:480-487; C02:223.

Granularity: one row per payment event.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| payment_id | bigint | NO | identity | PK | Surrogate key. |
| bill_id | bigint | NO | - | FK -> bill.bill_id, NOT NULL | Paid bill; index (bill_id). |
| amount | numeric(12,2) | NO | - | CHECK > 0 | Paid amount. |
| transaction_reference | text | NO | - | UNIQUE NOT NULL | External reference; replay dedup key. |
| paid_at | timestamptz | NO | now() | - | Payment time. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (payment_id); UQ (transaction_reference). Agreed shape on both sides; validator confirms consistent. Source: C01:480-487; C02:223.

Relationships: bill 1:N payment (child total, multiple per bill). Source: C01:287.

Business rules and invariants: FR-003 multi-pay + txn ref UQ (C08:313); INV-IDEM-001 payment-replay leg (C08:136); INV-TX-001 FOR UPDATE boundary (C08:144); Q5 two-session serialize proof (C02:501-503). Views subtract SUM(payment.amount) for balances (C01:741).

---

## T15 deposit_settlement - Deposit Settlement

Purpose: the deposit lifecycle (hold, apply, settlement, refund) per tenancy with open/settled status. Source: C01:69, C01:489-497; C02:224.

Granularity: one row per lifecycle step.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| settlement_id | bigint | NO | identity | PK | Surrogate key. |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Owning tenancy. |
| bill_id | bigint | YES | - | FK -> bill.bill_id | Linked bill when the step posts to a bill; NULL for pure holds. |
| amount | numeric(12,2) | NO | - | sign by kind | Step amount; sign follows kind (DBML note). |
| kind | text | NO | - | CHECK in (deposit_hold, deposit_apply, settlement, refund) | Lifecycle kind. 4-kind set required; fold into tenancy rejected (V3-08). |
| status | text | NO | open | CHECK in (open, settled) | Step status. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (settlement_id); indexes on (tenancy_id) and (bill_id) WHERE NOT NULL per 09:102-116. Sample hold 4000 / apply 1500 / refund 2500. Source: C01:489-497; C02:224.

Relationships: tenancy 1:N deposit_settlement (child total); bill 1:N deposit_settlement (partial). Source: C01:288.

Business rules and invariants: candidate INV-DEP-001 deposit lifecycle (Table B, C08:176); OQ5 open (C08:351); A5 settle leg and 09:114-116 lifecycle; MOVEOUT-vs-BILLING writer boundary preserved by keeping the table (C01:199 V3-08).

---

## T16 occupancy_history - Occupancy History

Purpose: the append-only occupancy and space-state event log, including transfer pairing and restrict/clear trail. Source: C01:70, C01:499-505; C02:225.

Granularity: one row per event.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| history_id | bigint | NO | identity | PK | Surrogate key. |
| tenancy_id | bigint | YES | - | FK -> tenancy.tenancy_id; event-conditional CHECK: assign/transfer_out/transfer_in/move_out require NOT NULL; restrict/clear may be NULL for vacant-space blocks | Linked tenancy. CV1-01 nullable ruling (C01:746). |
| event | text | NO | - | CHECK in (assign, transfer_out, transfer_in, move_out, restrict, clear) | Event kind. |
| space_snapshot | jsonb | NO | - | NOT NULL | Space state at event time; the evidence leg when tenancy_id is NULL. |
| recorded_at | timestamptz | NO | now() | - | Event time. Index (tenancy_id, recorded_at). |

Keys: PK (history_id). Append-only; INSERT-only policy with trigger/REVOKE by design. Source: C01:499-505; C02:225.

Relationships: tenancy 1:N occupancy_history (child partial per CV1-01). Source: C01:289.

Business rules and invariants: FR-002 transfer never-UPDATE + FR-006 ledgers (C08:312/316); INV-HIST-002 append-only (C08:126); INV-TEN-002 transfer pairing (C08:124); Q4a/Q4b/Q6 probes (C02:479-499, C02:505-539). Writers: rental writes assign/transfer/move_out; care writes restrict/clear in the same DB (C02:126-137).

## 3. Domain tables, property care side (T17-T25, all [INF] column sets for the freeze to ratify)

All nine tables are C02 proposals anchored to proposal text; no DORMCARE DDL exists on file (C01:74; C02:91). Freeze must ratify them (C02:FLAG-11). Source per table below: C01:76-86; C02:251-279.

---

## T17 property_asset - Property Asset

Purpose: registered landlord-managed assets (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other). Source: C01:78, C01:507-517; C02:255.

Granularity: one row per asset.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| asset_id | bigint | NO | identity | PK | Surrogate key. |
| asset_code | text | NO | - | UNIQUE NOT NULL | Human code. |
| unit_id | bigint | NO | - | FK -> rental_unit.unit_id, NOT NULL | Owning unit; always set. |
| room_id | bigint | YES | - | FK -> room.room_id | Owning room; NULL means unit-level or common-area asset (V3-15 ruling). |
| asset_type | text | NO | - | - | Asset type vocabulary (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other per PROP:47 / C01:78). FLAG-11 recommends TEXT CHECK with a frozen seed list [INF]; DBML is plain text. Group 11 CV1-09 OPEN (C07:237): list is a proposal, frozen at seed authoring; add the CHECK note or defer in writing. |
| description | text | NO | - | - | Human description. |
| installed_at | date | YES | - | - | Install date. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (asset_id); UQ (asset_code). No status column in v1; current condition lives in condition_record [INF]. Source: C01:507-517; C02:255.

Relationships: rental_unit 1:N property_asset; room 1:N property_asset (partial); property_asset 1:N condition_record; property_asset 1:N maintenance_schedule and 1:N maintenance_task. A physical bed as asset is a separate row from the bed_space occupancy row; never merged (C02:116). Source: C01:290, C01:293, C01:297.

Business rules and invariants: FR-009 assets + condition history (C08:322); INV-HIST-003 never deleted (C08:127); delete/retire rule is OD-5 OPEN (recommend ON DELETE RESTRICT + retired_at [INF], C01:771). No bed_space_id FK on this row; bed attribution gap is CV1-13 OPEN (C07:239).

---

## T18 issue_category - Issue Category

Purpose: lookup table for issue types (plumbing, electrical, etc.). One lookup table per value set. The recurring rule keys on (asset, category). Source: C01:79, C01:519-525; C02:253.

Granularity: one row per category.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| issue_category_id | bigint | NO | identity | PK | Surrogate key. |
| category_code | text | NO | - | UNIQUE NOT NULL | Human code. |
| name | text | NO | - | - | Category name (example plumbing). |
| description | text | YES | - | - | Category description. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (issue_category_id); UQ (category_code). Issue-category seed list proposed by OD-4 (plumbing, electrical, aircon, lock, cabinet, appliance, fixtures [INF]); open list frozen at seed authoring, OD-4 open (C01:770). Source: C01:519-525.

Relationships: issue_category 1:N damage_report (child total) [INF]. Source: C01:291.

Business rules and invariants: FR-010 damage workflow typing (C08:323); candidate INV-MNT-001 recurring threshold keys on (asset_id, issue_category_id) 3+ in 6 months (C08:178-179); Q10 probe (C02:541-548).

---

## T19 inspection - Inspection

Purpose: move-in and move-out inspection records per tenancy. The move-in inspection_id IS the baseline pointer; no separate flag column. Source: C01:80, C01:527-537; C02:261.

Granularity: one row per inspection (at least move-in + move-out per tenancy).

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| inspection_id | bigint | NO | identity | PK | Surrogate key. |
| inspection_code | text | NO | - | UNIQUE NOT NULL | Human code (INSP- prefix per 08:49 example). |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Inspected tenancy; real FK under fusion, not scalar. |
| kind | text | NO | - | CHECK in (move_in, move_out) | Inspection kind. |
| status | text | NO | pending | CHECK in (pending, performed) | Minimal set until ruled; extended states are V2 Q8 open. |
| requested_at | timestamptz | NO | now() | - | Request time. |
| performed_at | timestamptz | YES | - | - | Performance time; NULL until performed. |
| performed_by | uuid | YES | - | FK -> app_user.id | Performer; nullable until performed. Actor FK type follows app_user uuid. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (inspection_id); UQ (inspection_code). Source: C01:527-537; C02:261.

Relationships: tenancy 1:N inspection; inspection 1:N condition_record (partial); inspection 1:N verified_charge with UQ (inspection_id, tenancy_id). Source: C01:292-295.

Business rules and invariants: FR-012 baseline vs move-out comparison + FR-020 remap inspection on tenancy end (C08:325/331); candidate INV-INSP-001 trigger (C08:180); move-in trigger closes F20 gap via internal TenancyStarted event (C01:165); baseline completeness bar is OD-3 OPEN (C01:769).

---

## T20 condition_record - Condition Record

Purpose: append-only snapshot of an asset condition at a point in time. Move-in checklist rows create the baseline. Source: C01:81, C01:539-548; C02:262.

Granularity: one row per asset per observation.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| condition_id | bigint | NO | identity | PK | Surrogate key. |
| asset_id | bigint | NO | - | FK -> property_asset.asset_id, NOT NULL | Observed asset. |
| inspection_id | bigint | YES | - | FK -> inspection.inspection_id | Source inspection; NULL allowed for ad-hoc notes [INF]. |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Baseline linkage (Reading A). |
| condition_state | text | NO | - | - | Condition snapshot text. Vocabulary is not frozen; values ride the inspection checklist until the freeze rules one. See lookup section. |
| notes | text | YES | - | - | Free-text notes. |
| recorded_by | uuid | YES | - | FK -> app_user.id | Recorder. |
| recorded_at | timestamptz | NO | now() | - | Observation time. |

Keys: PK (condition_id). Append-only; corrections are new rows. No separate baseline flag column by ruling. Source: C01:539-548; C02:262-263.

Relationships: property_asset 1:N condition_record; inspection 1:N condition_record; tenancy 1:N condition_record (baseline linkage). Source: C01:293.

Business rules and invariants: FR-009/FR-012 (C08:322/325); INV-HIST-003 (C08:127); INV-DMG-001 Existing Damage must point at the prior condition_record or stay `undetermined` (C01:164). Photo attachment scheme is OD-6 OPEN (recommend attachment_ref TEXT[] [INF], C01:772).

---

## T21 damage_report - Damage Report

Purpose: the structured damage report and its 5-stage lifecycle. Classification is a TEXT CHECK column on this row (Damage Classification absorbed, no table). Source: C01:82, C01:550-566; C02:268.

Granularity: one row per report.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| report_id | bigint | NO | identity | PK | Surrogate key. |
| report_code | text | NO | - | UNIQUE NOT NULL | Human code. |
| unit_id | bigint | NO | - | FK -> rental_unit.unit_id, NOT NULL | Report unit. |
| room_id | bigint | YES | - | FK -> room.room_id | Report room; NULL when unit-level. No bed_space_id FK (CV1-13 OPEN). |
| asset_id | bigint | YES | - | FK -> property_asset.asset_id | Reported asset; NULL when location-only. |
| issue_category_id | bigint | NO | - | FK -> issue_category.issue_category_id, NOT NULL | Issue category. |
| classification | text | NO | undetermined | CHECK in (normal_wear, existing_damage, tenant_caused, undetermined) | 4-way classification (V3-16). Starts undetermined unless the reporter cites a baseline record [INF]. |
| description | text | NO | - | - | Structured description (PROP:68 fields). |
| status | text | NO | REPORTED | CHECK in (REPORTED, VERIFIED, FOR_REPAIR, REPAIRED, CLOSED) | Lifecycle stage. Canonical wording REPORTED wins per JOINT:139. |
| reported_by | uuid | YES | - | FK -> app_user.id | Reporter (tenant or landlord). Tenant self-reporting is OD-13 OPEN (recommend allow, C01:779). |
| reported_at | timestamptz | NO | now() | - | Report time. |
| verified_by | uuid | YES | - | FK -> app_user.id | Verifier (landlord or authorized staff). |
| verified_at | timestamptz | YES | - | - | Verification time. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (report_id); UQ (report_code). Reporter/verifier columns are [INF] per C02:268. Non-repair closures require a resolution-kind value on this row, not a missing repair row [INF] (C01:83). Source: C01:550-566; C02:268.

Relationships: issue_category 1:N damage_report; damage_report 1:N repair; damage_report 1:N verified_charge (partial); damage_report N:1 property_asset/room (partial) [INF]. Source: C01:291, C01:294-295.

Business rules and invariants: FR-010/FR-011 workflow + 4-way gate (C08:323-324); INV-DMG-001/002 (C08:142-143); lifecycle table REPORTED->VERIFIED->FOR_REPAIR->REPAIRED->CLOSED (C01:168-176); only tenant_caused may proceed to charge; recurring query Q10 keys on (asset_id, issue_category_id) (C02:541-548). Severity-to-restriction mapping is OD-2 OPEN (C01:768).

---

## T22 repair - Repair

Purpose: repair action and cost per report. Append-only. Source: C01:83, C01:568-576; C02:269.

Granularity: one row per repair action.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| repair_id | bigint | NO | identity | PK | Surrogate key. |
| report_id | bigint | NO | - | FK -> damage_report.report_id, NOT NULL | Parent report. |
| action | text | NO | - | - | Repair action taken. |
| cost | numeric(12,2) | NO | - | CHECK >= 0 | Repair cost; feeds verified_charge.amount for tenant-caused rows. |
| repaired_at | timestamptz | YES | - | - | Repair completion time. |
| recorded_by | uuid | YES | - | FK -> app_user.id | Recorder. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (repair_id). No-delete rule satisfied by never deleting source rows (OD-5). Source: C01:568-576; C02:269.

Relationships: damage_report 1:N repair (child total) [INF]; repair history view reads this table per asset ordered by time. Source: C01:294, C01:209.

Business rules and invariants: FR-015 repair + history (C08:328); INV-HIST-003 (C08:127); task-vs-repair line: task completion never writes a second cost row; a task that finds damage files a damage_report instead [INF] (C01:86).

---

## T23 verified_charge - Verified Charge

Purpose: the confirmed chargeable amount that posts exactly one damage line to the final statement. Holds care-side verification facts; the billing side appends the line. Source: C01:84, C01:578-591; C02:270-271.

Granularity: one row per verified charge; guarded to one per (inspection, tenancy).

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| verified_charge_id | bigint | NO | identity | PK | Surrogate key. |
| inspection_id | bigint | NO | - | FK -> inspection.inspection_id, NOT NULL | Source inspection. Group 11 CV1-14 OPEN (C07:240): rule whether non-inspection mid-tenancy charges are allowed; nullable vs required pending. |
| report_id | bigint | YES | - | FK -> damage_report.report_id | Source report; NULL allowed. |
| tenancy_id | bigint | NO | - | FK -> tenancy.tenancy_id, NOT NULL | Charged tenancy. |
| amount | numeric(12,2) | NO | - | CHECK > 0 | Chargeable amount. Demo suggests 1500.00 (09:71 and 09:116 samples). |
| classification_snapshot | text | NO | - | CHECK = tenant_caused | Frozen classification at verification; only tenant-caused rows insertable and only post-verification. |
| verified_by | uuid | NO | - | FK -> app_user.id, NOT NULL | Verifier. |
| verified_at | timestamptz | NO | - | NOT NULL | Verification time. |
| state | text | NO | ready | CHECK in (ready, billed) | Posting state; minimal [INF]. |
| bill_item_id | bigint | YES | - | UNIQUE FK -> bill_item.item_id | Posted line; NULL until billed. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (verified_charge_id); UQ (inspection_id, tenancy_id) one charge per inspection per tenant [INF]; UNIQUE (bill_item_id). Source: C01:578-591; C02:270.

Relationships: inspection 1:N verified_charge; tenancy 1:N verified_charge; damage_report 1:N verified_charge (partial); verified_charge 1:1 bill_item [INF]. Source: C01:295-296.

Business rules and invariants: FR-018/FR-021 verification-gated charge (C08:329/332); INV-INT-003 remap + INV-DMG-002 gate (C08:139/143); guards Q7/Q8 zero-rows (C02:513-530); charge path verified_charge -> one kind=damage bill_item on kind=final bill -> deposit_settlement (C01:178). OQ6 thereby closed (C01:746 FLAG-12).

---

## T24 maintenance_schedule - Maintenance Schedule

Purpose: recurring schedules per asset. Generates tasks with due dates. Source: C01:85, C01:593-601; C02:276.

Granularity: one row per schedule per asset.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| schedule_id | bigint | NO | identity | PK | Surrogate key. |
| asset_id | bigint | NO | - | FK -> property_asset.asset_id, NOT NULL | Scheduled asset. |
| interval_days | int | NO | - | CHECK > 0 | Recurrence interval in days. |
| next_due_date | date | NO | - | - | Next due date. |
| is_active | bool | NO | true | - | Active flag. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (schedule_id). Source: C01:593-601; C02:276.

Relationships: property_asset 1:N maintenance_schedule; maintenance_schedule 1:N maintenance_task [INF]. Source: C01:297.

Business rules and invariants: FR-014 preventive schedules/tasks (C08:327); recurring threshold governance is OD-4 OPEN (recommend frozen seed list + threshold config default 3-in-6-months [INF], C01:770).

---

## T25 maintenance_task - Maintenance Task

Purpose: auto-generated tasks with due dates, overdue marking, and completed records with next-due dates. Source: C01:86, C01:603-611; C02:277.

Granularity: one row per task.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| task_id | bigint | NO | identity | PK | Surrogate key. |
| schedule_id | bigint | YES | - | FK -> maintenance_schedule.schedule_id | Source schedule; NULL for ad-hoc tasks [INF]. |
| asset_id | bigint | NO | - | FK -> property_asset.asset_id, NOT NULL | Task asset; always set even for ad-hoc tasks. |
| due_date | date | NO | - | - | Due date. |
| status | text | NO | pending | CHECK in (pending, done); overdue DERIVED as due_date < now AND status = pending | Task status. Overdue is never stored. |
| completed_at | timestamptz | YES | - | - | Completion time; NULL until done. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (task_id). Source: C01:603-611; C02:277.

Relationships: maintenance_schedule 1:N maintenance_task (total/partial per nullable schedule_id); property_asset 1:N maintenance_task [INF]. Source: C01:297.

Business rules and invariants: FR-014 (C08:327); preventive (schedule-born) vs corrective (report-born repair) line (C01:86).

## 4. Views (derived on read, never stored)

08:67-76 is the source shape only, NOT reusable verbatim: it selects the removed `total_due`. Both money views are rewritten to SUM(bill_item.amount) per C01 CV1-04 ruling. Source: C01:106, C01:741 (FLAG-07); C02:227, C02:706 (V1-FIX-7). Migration 004 creates views last (C02:215).

### V1 v_bill_paid - Bill paid state

Purpose: per-bill billed, paid, balance, and derived state for statements and badges. One row per bill.

Formula (identifiers follow the C01 bill shape):

```sql
-- billed per bill
SELECT b.bill_id, COALESCE(SUM(i.amount), 0) AS billed
FROM bill b LEFT JOIN bill_item i ON i.bill_id = b.bill_id
GROUP BY b.bill_id;
-- paid per bill
SELECT b.bill_id, COALESCE(SUM(p.amount), 0) AS paid
FROM bill b LEFT JOIN payment p ON p.bill_id = b.bill_id
GROUP BY b.bill_id;
-- balance = billed - paid; states derived on read per 08:71, 04:28, 12:7:
-- paid when balance = 0 (and billed <> 0); partial when 0 < paid < billed;
-- unpaid when paid = 0; overdue when unpaid/partial and now > bill.due_date.
```

Expected demo values: TEN-1205-01 statement 4000 + 500 + 600 + 200 + 250 plus a display-only derived zero prev-balance line = 5550.00 (five stored bill_item lines; the zero line is never stored per ck_bill_item_amount <> 0); master-tenant share 1100.00; BR2 1400.00; BR3 500.00 (C02:357-366). Q5 serializes payments against this view (C02:501-503). Source: C01:106; C02:227-229.

### V2 v_tenant_balance - Tenant balance

Purpose: per-tenancy outstanding across all bills minus all payments on those bills. One row per tenancy.

Formula:

```sql
SELECT t.tenancy_id,
  COALESCE(SUM(i.amount), 0) AS billed,
  COALESCE((SELECT SUM(p.amount) FROM payment p JOIN bill b ON b.bill_id = p.bill_id WHERE b.tenancy_id = t.tenancy_id), 0) AS paid,
  COALESCE(SUM(i.amount), 0)
    - COALESCE((SELECT SUM(p.amount) FROM payment p JOIN bill b ON b.bill_id = p.bill_id WHERE b.tenancy_id = t.tenancy_id), 0) AS balance
FROM tenancy t
LEFT JOIN bill b ON b.tenancy_id = t.tenancy_id
LEFT JOIN bill_item i ON i.bill_id = b.bill_id
GROUP BY t.tenancy_id;
-- v_tenant_balance aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount); C01:741, C02:227.
```

Source: C01:106, C01:741; C02:227.

### V3 v_repair_history - Repair history

Purpose: history-without-deleting per asset. A view over repair ordered by time, NOT a base table (V3-18 ruling). One row per repair event with its asset and report context.

Formula (view demotion, Option A):

```sql
SELECT a.asset_id, a.asset_code, r.repair_id, r.report_id, r.action, r.cost, r.repaired_at, r.created_at
FROM repair r
JOIN damage_report d ON d.report_id = r.report_id
JOIN property_asset a ON a.asset_id = d.asset_id
ORDER BY a.asset_id, r.repaired_at NULLS LAST, r.repair_id;
-- view carries source PKs; no keys lost; ordering by time per asset (C01:209-210).
```

The no-delete rule (PROP:47) is satisfied by never deleting source rows; freeze needs ON DELETE RESTRICT or soft-delete on repair/task (OD-5). Chen shows this view as the one dashed box; the two money views are query annotations, not boxes [INF]. Source: C01:94, C01:107, C01:209-210; C02:110, C02:278.

Recurring-maintenance detection stays a QUERY (Q10), not a table and not a view, so the threshold stays re-runnable: same asset + category 3+ times in 6 months (C01:108; C02:541-548).

## 5. Lookup and value-set section (canonical values and where enforced)

All enums are TEXT + CHECK by convention (08:5, 09:5), matching C02:119. Codes (property_code, unit_code, room_code, space_code, tenant_code, tenancy_code, cycle_code, bill_number, charge_code, inspection_code, report_code, asset_code, category_code) plus the line key item_key (UQ with bill_id) are human-facing labels, never authorization inputs (BR-STMT-05, candidate INV-AUTH-019, C08:173).

| value set | canonical values | stored on (enforced by) | notes and source |
|---|---|---|---|
| tenancy.status | active, ended, cancelled | tenancy.status CHECK, default active | 09 set wins; no `reserved`. Source: C01:738 FLAG-04; C02:202. |
| space restriction_state | clear, restricted | room.restriction_state + bed_space.restriction_state CHECK, default clear | Stored triple with restricted_at + restriction_reason. Unit carries no state. Writer is the care module only. Vacant/occupied and 422-style availability are derived (active count vs capacity with restriction override), never typed. Source: C01:735 FLAG-01; C02:194. |
| room.room_kind | studio, bedroom | room.room_kind CHECK | No `common`; common-area assets are property_asset rows with room_id NULL (V3-15). Source: C01:749 FLAG-15. |
| billing_cycle.status | open, posted | billing_cycle.status CHECK, default open | No `locked` (OQ7 ruled). Serialization is SELECT cycle FOR UPDATE on the open row. C3 (billed vs open/posted) stays on the C08 open register until G1 even though C01 adopted open/posted; see rtm.md:188-190. Source: C01:739 FLAG-05. |
| bill.kind | regular, final | bill.kind CHECK, default regular | Damage line posts only to kind = final. Source: C01:64; C02:218. |
| bill_item.kind | rent, utility, damage, adjustment | bill_item.kind CHECK | Amount rule: amount <> 0 AND (kind = adjustment OR amount > 0). Negatives only for adjustment. Source: C01:743 FLAG-09; C02:219. |
| bill_item.item_key | rent, util:<charge_id>, damage:<inspectionId>, adj:<n>, prev-balance | bill_item.item_key with UQ (bill_id, item_key) | Prefix `damage:` ruled (09 wins over 08 `verified:`). Carry-over `prev-balance` restored from 08 (required by carry-over; 09 drops it); a stored `prev-balance` line maps to kind `adjustment` [INF]. Source: C01:740 FLAG-06. |
| utility_charge.scope | unit, room, individual | utility_charge.scope CHECK with CK scope = room iff room_id set | Every charge is unit-targeted (unit_id NOT NULL). Source: C01:65; C02:220. |
| utility_charge.utility_type | electricity, water, internet, aircon, damage, other | utility_charge.utility_type CHECK | 09 column. Source: C01:437-449. |
| allocation_rule.method | included, equal, room_based, occupancy_day, fixed | allocation_rule.method CHECK with CK method <> room_based OR scope = room | Underscore spelling locked. Selection fail-closed (zero or multiple matches fail before any write). OQ2 ruled. Source: C01:744 FLAG-10; C02:651 D-28. |
| occupancy_history.event | assign, transfer_out, transfer_in, move_out, restrict, clear | occupancy_history.event CHECK | Tenancy-scoped events require tenancy_id NOT NULL; restrict/clear on vacant space use NULL tenancy + space_snapshot (CV1-01). Source: C01:747 FLAG-13; C02:225. |
| damage_report.status | REPORTED, VERIFIED, FOR_REPAIR, REPAIRED, CLOSED | damage_report.status CHECK, default REPORTED | Canonical UPPERCASE wording REPORTED wins per JOINT:139 over the proposal first-stage label (known defect). Lifecycle table in C01:168-176. Source: C01:82, C01:168-176; C02:268. |
| damage_report.classification | normal_wear, existing_damage, tenant_caused, undetermined | damage_report.classification CHECK, default undetermined | Closed 4-value set; lookup alternative retired (V3-16). Only tenant_caused may proceed to charge, only post-verification. Source: C01:748 FLAG-14; C02:268. |
| inspection.kind | move_in, move_out | inspection.kind CHECK | Source: C01:80; C02:261. |
| inspection.status | pending, performed | inspection.status CHECK, default pending | Minimal set; extended states are V2 Q8 open until ruled. Source: C01:80; C02:261. |
| condition_record.condition_state | no frozen vocabulary (free snapshot text) | condition_record.condition_state TEXT NOT NULL | Values ride the inspection checklist; Existing Damage proof requires pointing at the prior baseline row or staying `undetermined`. Photo-required list is OD-3 open. Source: C01:81, C01:164-166. |
| verified_charge.state | ready, billed | verified_charge.state CHECK, default ready | Minimal [INF]. Guards: UQ (inspection_id, tenancy_id); exactly one damage bill_item per charge. Source: C01:84; C02:270. |
| verified_charge.classification_snapshot | tenant_caused (single allowed value) | verified_charge.classification_snapshot CHECK = tenant_caused | Frozen at verification. Source: C01:84; C02:270. |
| maintenance_task.status | pending, done (overdue DERIVED) | maintenance_task.status CHECK, default pending | Overdue = due_date < now AND status = pending; never stored. Source: C01:86; C02:277. |
| deposit_settlement.kind | deposit_hold, deposit_apply, settlement, refund | deposit_settlement.kind CHECK | Amount sign by kind. Sample 4000/1500/2500. Source: C01:69; C02:224. |
| deposit_settlement.status | open, settled | deposit_settlement.status CHECK, default open | Lifecycle status; deposit lifecycle OQ5 open. Source: C01:69. |
| app_user.role | landlord, admin, tenant | app_user.role CHECK with CHECK role = tenant iff tenant_id set | Tenant self-scope join via tenant_id. Maintenance role is a candidate (C08:99). Source: C01:614-628; C02:236. |
| app_user.status | active, disabled (disabled = ACCOUNT_LOCKED) | app_user.status, default active; no CHECK in the C01 DBML | Vocabulary from 09:136 (`status DEFAULT active CHECK active/disabled`). C01:620 carries no CHECK note and constraints-index has no status row: open at freeze, add the CHECK note or defer in writing. Source: 09:136; C01:620; C02:236. |
| outbox.topic | reminder (only) | outbox.topic CHECK = reminder | inspection_request deleted with the wire; inspection requests are same-DB transactions. If reminders go synchronous, drop the table in one migration. Source: C01:100, C01:751 FLAG-17; C02:238. |
| outbox.status | pending, sent, failed, dead | outbox.status CHECK, default pending | APPLIED/DUPLICATE_IGNORED/STALE_REJECTED are display-only labels, not stored (V1-FIX-3). Source: C02:238, C02:702. |
| sessions lifecycle | max 5 live; rotation; idle 30m; absolute 8h (policy, not CHECK) | sessions columns + app policy | Table name `sessions` ruled (08 app_session stale). Argon2id p=1, m=65536, t=3. Source: C01:752 FLAG-18; C02:237, C02:240. |
| tenant/contact rules | both nullable; format CHECK on write; partial UQ on email | tenant.contact_phone/phone + contact_email UQ-when-present | OQ3 recommendation (OD-12). Source: C01:778. |
| asset_type | proposed frozen seed list (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other [INF]) | property_asset.asset_type TEXT (CHECK note pending) | Vocabulary OPEN (CV1-09, C07:237): PROP:47 proposal only, frozen at seed authoring, not a ruling; DBML is plain text, add the CHECK note or defer in writing. The OD-4 issue-category list lives on T18, not here. Source: C01:78, C01:745 FLAG-11. |

## 6. Key and relationship summary (constraint truth lives in constraints-index.md)

- PKs: every base table carries a surrogate PK (bigint identity except app_user/sessions uuid, audit_log bigserial, and user_property_access, whose PK is the composite (user_id, property_id) with no surrogate column). Source: C01:306-681 DBML.
- Human UQs: property_code, unit_code, room_code, space_code, tenant_code, tenancy_code, cycle_code, bill_number, charge_code, transaction_reference, run_idempotency_key, event_key, category_code, asset_code, inspection_code, report_code. app_user.email citext UNIQUE NOT NULL; tenant.contact_email text, partial UQ when present; contact_phone has no UQ. Source: same DBML.
- Composite UQs: (unit_id, room_label); (room_id, space_label); (property_id, period_start); (cycle_id, tenancy_id); (bill_id, item_key); (charge_id, tenancy_id); (inspection_id, tenancy_id); PK (user_id, property_id) on access. Plus the single-column UNIQUE (verified_charge_id) on bill_item for the 1:1 charge-to-line link (C01:432). Source: same DBML.
- One-level CHECK: tenancy num_nonnulls(unit_id, room_id, bed_space_id) = 1 (C02:205). Rate scope CHECK is CV1-08 OPEN (C07:236).
- EXCLUDEs (migration 003, never 001): no_overlap_bed canonical text plus no_overlap_room and no_overlap_unit partial equivalents (default names [INF]); btree_gist in 001 ships first because the gist opclass for bigint = is required (C02:177-184, C02:308-315).
- FK action policy: real BIGINT/uuid FKs throughout (fusion rule, C02:115); ON DELETE behavior and the OD-5 RESTRICT-vs-retired_at ruling go in constraints-index.md.
- Relationship inventory: 30 relationships per C01:267-299 (also rendered abridged in erd-draft.md section 3.2). Weak-entity note: bed_space and bill_item stay tables because they carry the EXCLUDE key and the idempotency key respectively (C01:300).
- Enforcement split (from constraints-index.md section 2.1 catalog and section 4 map over V2-09 section 3.2; 28 invariants per C08 Table A; catalog 168 rows + 7 mechanisms + 40 index rows):

| Layer | Count | Rows |
|---|---|---|
| DB-enforced (CHECK, UQ, EXCLUDE, FK, trigger, view, extension) | 20 of 28 | OCC-001/002/003, TEN-001/002, HIST-001/002/003, MONEY-001, ALLOC-001/002/003, DERIV-001, IMMUT-001, IDEM-001, INT-003, DMG-001/002, TX-002, AUDIT-001 |
| Service-enforced (booking/billing/ingest tx checks, gates, ordering) | 23 of 28 | OCC-001/003/004, TEN-002, HIST-001/002/003, MONEY-001/002, ALLOC-001/002/003/004, IMMUT-001, IDEM-001, INT-003/004/005, DMG-001/002, TX-001/002, AUDIT-001 |
| Test/review-only (retired by fusion, no DB or service layer) | 2 of 28 | INT-001, INT-002 |

## 7. Seed and verify anchors (what proves the dictionary)

- seed_unit1205: 1/1/3/6/6/6/6/1/5/3/23/6 rows with money 1100.00/1400.00/500.00/5550.00 and core allocation sum 6300.00 (C02:340-366; AC-5 at C02:716).
- seed_demo_sec13: 4/6/14/14/14 plus stagger/carry/transfer beats and care beats (counts frozen at seed authoring: 1+ property_asset, 1 inspection, 2+ condition_record, 1 damage report, 1 repair, 1 verified charge + 1 damage bill_item, 3 settlement rows, restrict + clear pair); combined 5/9/20/20/20 with 20 bills (C02:373-393; AC-6 at C02:717).
- Verify: Q1b/Q2/Q3/Q4b/Q7/Q8/Q9/Q10/Q11 zero rows where defined (Q10 informational: 0 rows, or exactly the seeded flagged asset); Q1a/Q4a/Q5/Q6 exact; raw outputs saved; double-run inserts zero new rows (C02:418-554; AC-8/AC-9 at C02:719-720).
- Golden payload contracts/examples/1205-split.json is a planned fixture, not yet on file; it will carry the five charges, 23 allocations, the three per-tenant totals, and the 5550 statement as five stored lines plus a display-only derived zero prev-balance line (C02:395-405; C02:402 still reads six-line while the display-only reading keeps five stored lines, restatement tracked at PA-18, C07:268).

## 8. Sources cited per section

- Sections 1-2 (counts, T01-T16): C01:47-70 (entity list), C01:306-505 (DBML T01-T16), C01:688-719 (counts), C01:735-746 (FLAG-01..12), C02:153-175 (migrations), C02:186-230 (002-004 detail), C02:612-637 (D-01..D-19), C08:78-147 (A1-A6, FR, INV map).
- Section 3 (T17-T25): C01:72-86 (care tables), C01:507-611 (DBML T17-T25), C01:745 (FLAG-11), C02:93-124 (folding), C02:141-150 (care DDL guards), C02:249-279 (007-010), C08:320-336 (DORMCARE RTM rows).
- Section 4 (views): C01:104-108 (views), C01:741 (FLAG-07 rewrite), C02:215/227 (004 views last + rewrite), C02:706 (V1-FIX-7).
- Section 5 (lookups): C01:735-752 (FLAG-01..18 rulings), C01:764-780 (OD-2..OD-6, OD-12..OD-13), C02:702 (V1-FIX-3 stored-vs-display), C08:342-356 (open register).
- Appendix A (infra): C01:96-102 (infra), C01:614-681 (DBML infra), C02:232-247 (005-006).
- Group 11: C07:228-244 (all 10 OPEN rows with owners).

## 9. Open items at freeze (owned, not open-ended)

- CV1-06 arithmetic wording wart (C01:213 vs C01:697): reword to 25 tables + 5 absorbed (C07:234). Text only.
- CV1-07 source_event_id with no producer + double-sided charge-item link (C07:235). This file carries the column as internal-provenance-only pending the drop-or-repurpose ruling.
- CV1-08 rate scope CHECK absent + property-default rule unruled (C07:236). This file marks the T06 legs working-shape.
- CV1-09 asset_type CHECK note absent (C07:237). This file carries plain TEXT pending the CHECK note.
- CV1-10 stale V3-03 mid-cycle citation vs FLAG-03 occupancy_day ruling (C07:238). T06 section notes the current ruling.
- CV1-13 bed-space attribution without a bed_space_id FK on care rows (C07:239). T04/T17/T21 sections note the tenancy-plus-asset closure.
- CV1-14 verified_charge.inspection_id NOT NULL with no mid-tenancy ruling (C07:240). T23 section marks the column pending.
- CV1-15 fallback pack missing (Property under single-building ruling; Space supertype with replacement guards) plus mechanism-citing defense (C07:241).
- XC-2 outbox wholesale-retire residue in C04 vs retained notifications outbox (C07:242). This file keeps the slimmed reminder-only outbox.
- XC-4 INSP-/EV- IDs labeled wire artifacts vs live care formats (C07:243).
- C01 OD-1..OD-13: freeze ratification block; serious-restriction threshold; baseline bar + photo list; category list + threshold governance; delete/retire rule; attachment scheme; demo move-out tenant (default TEN-1205-01); demo month (default September CYC-2026-09); outbox fate; booking-race lock order; contact rules; tenant self-reporting (C01:764-780).

## Appendix A. Infra tables (5 tables, DDL-only, excluded from the conceptual ERD)

Excluded from the conceptual ERD per R1:11 and R2:355. Migration home: 005 for app_user + user_property_access + sessions + outbox; 006 for audit_log. Source: C01:96-102; C02:165-166.

### I01 app_user - Application user

Purpose: single-app role and session identity for both modules. One row per user. Source: C01:98, C01:614-628; C02:236.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| id | uuid | NO | - | PK | Surrogate key; actor FK type for all care actor columns. |
| email | citext | NO | - | UNIQUE NOT NULL | Login email. |
| password_hash | text | NO | - | - | Argon2id PHC string. Parameters p=1, m=65536, t=3 (V1-FIX-4). |
| role | text | NO | - | CHECK in (landlord, admin, tenant) | Role enum. |
| tenant_id | bigint | YES | - | FK -> tenant.tenant_id; CHECK role = tenant iff set | Self-scope for tenant-role users. |
| status | text | NO | active | - | Account status. |
| failed_login_count | int | NO | 0 | - | Lockout counter. |
| locked_until | timestamptz | YES | - | - | Lockout expiry. |
| last_login_at | timestamptz | YES | - | - | Last login time. |
| reset_token_hash | text | YES | - | - | One-time reset token hash (15 min). |
| reset_expires_at | timestamptz | YES | - | - | Reset expiry. |
| created_at | timestamptz | NO | now() | - | Row creation time. |
| updated_at | timestamptz | NO | now() | - | Last write time. |

Keys: PK (id); UQ (email). Canonical per R1 (C02:236). INV/BR: Table B candidates INV-AUTH-001..020 (C08:154-174); NFR-SEC deltas (C08:278-284).

Relationships: app_user 1:N charges/repairs/reports/inspections as created_by/reported_by/verified_by/performed_by (all partial, nullable except verified_charge.verified_by, which is NOT NULL); access via user_property_access; sessions parent. Source: C01:298.

### I02 user_property_access - Property access grant

Purpose: FR-008 per-property RBAC scope predicate. One row per (user, property). Source: C01:98, C01:629-635; C02:236.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| user_id | uuid | NO | - | FK -> app_user.id; part of PK (user_id, property_id) | Grantee. |
| property_id | bigint | NO | - | FK -> property.property_id; part of PK | Scoped property. |
| granted_by | uuid | YES | - | FK -> app_user.id | Granter. |
| granted_at | timestamptz | NO | now() | - | Grant time. |

Keys: PK (user_id, property_id). INV/BR: FR-008 kept minus service-auth clause (C08:99); candidates INV-AUTH-002/003/006 (C08:154-159).

### I03 sessions - Session

Purpose: DB session lifecycle. Table name `sessions` ruled (08 app_session stale). One row per session. Source: C01:99, C01:636-652; C02:237.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| id | uuid | NO | - | PK | Session id. |
| token_hash | bytea | NO | - | UNIQUE NOT NULL | SHA256 of the 256-bit token; only the hash is stored. |
| csrf_token_hash | bytea | NO | - | NOT NULL | CSRF double-submit counterpart. |
| user_id | uuid | NO | - | FK -> app_user.id | Owner; cascade. Index on user_id WHERE revoked_at IS NULL. |
| role | text | NO | - | - | Role snapshot at login. |
| scope | jsonb | NO | - | NOT NULL | Scope snapshot. |
| created_at | timestamptz | NO | now() | - | Creation time. |
| last_seen_at | timestamptz | YES | - | - | Last activity. |
| idle_expires_at | timestamptz | NO | - | NOT NULL | Idle expiry (30m policy). Index on expires_at. |
| expires_at | timestamptz | NO | - | NOT NULL | Absolute expiry (8h policy). |
| rotated_from | uuid | YES | - | - | Prior session on rotation. |
| revoked_at | timestamptz | YES | - | - | Revocation time; NULL means live. |
| revoke_reason | text | YES | - | - | Revocation reason. Stored values only; session labels are display-only. |
| user_agent | text | YES | - | - | Client agent string. |
| ip_hash | text | YES | - | - | Hashed IP. |

Keys: PK (id); UQ (token_hash). Max 5 live per user; rotation and cleanup by policy. INV/BR: Table B candidates INV-AUTH-011/012/013 (C08:164-166).

### I04 outbox - Notification outbox (reminder only)

Purpose: internal worker queue for reminder/notification rows only (overdue reminders, alert log). No cross-system delivery. Source: C01:100, C01:653-664; C02:238.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| outbox_id | bigint | NO | identity | PK | Surrogate key. |
| aggregate | text | NO | - | - | Aggregate name. |
| topic | text | NO | - | CHECK = reminder | Only reminder survives; inspection_request deleted with the wire. |
| event_key | text | NO | - | UNIQUE NOT NULL | Dedup key; worker index (status, next_attempt_at). |
| payload | jsonb | NO | - | NOT NULL | Notification payload. |
| status | text | NO | pending | CHECK in (pending, sent, failed, dead) | Worker status. |
| attempts | int | NO | 0 | - | Attempt count. |
| next_attempt_at | timestamptz | NO | now() | - | Next attempt time. |
| sent_at | timestamptz | YES | - | - | Send time. |
| created_at | timestamptz | NO | now() | - | Row creation time. |

Keys: PK (outbox_id); UQ (event_key). OD-9 open: keep slimmed vs drop if reminders go synchronous (C01:775). INV/BR: INV-TX-002 notification clause (C08:145); BR-BILL-16/BR-INT-18 (C08:75). XC-2 residue noted (C07:242).

### I05 audit_log - Audit log

Purpose: append-only tamper-evident trail for both modules, written in the writer tx. One row per action. Source: C01:101, C01:665-681; C02:244-246.

| field | type | nullable | default | constraints | description |
|---|---|---|---|---|---|
| id | bigserial | NO | - | PK | Surrogate key (bigserial = nextval sequence, not an identity column); order source for RESTRICT/CLEAR pairing (Q6). |
| created_at | timestamptz | NO | now() | - | Action time. Index on created_at. |
| actor_type | text | NO | - | - | Actor type. Index on (actor_type, actor_id). |
| actor_id | text | YES | - | - | Actor id. |
| actor_role | text | YES | - | - | Actor role. |
| session_id | uuid | YES | - | - | Session id. |
| kid | text | YES | - | - | Key id slot (service kid retired; column retained). |
| action | text | NO | - | - | Action verb (example RESTRICT, CLEAR; strings align with C03 before freezing per C02:539). |
| target_type | text | YES | - | - | Target type. Index on (target_type, target_id). |
| target_id | text | YES | - | - | Target id. |
| property_id | bigint | YES | - | FK -> property.property_id | Scoped property. Index on property_id. |
| before_row | jsonb | YES | - | redacted | Before image, redacted. |
| after_row | jsonb | YES | - | redacted | After image, redacted. |
| ip_hash | text | YES | - | - | Hashed IP. |
| meta | jsonb | NO | '{}' | NOT NULL | Extra metadata. |

Keys: PK (id). Enforcement: app role INSERT + SELECT only; BEFORE UPDATE/DELETE trigger RAISES; TRUNCATE revoked (C02:245). INV/BR: INV-AUDIT-001 (C08:146); INV-HIST-002 support; Q6/Q9 probes (C02:505-539).

## Appendix B. What was absorbed without a table (not counted)

- Property Reference -> property (V3-14 APPROVED). Source: C01:90, C01:205.
- Unit/Room Reference -> rental_unit/room/bed_space with real FKs (V3-15 APPROVED). Source: C01:91, C01:206.
- Damage Classification -> damage_report.classification CHECK (V3-16 APPROVED). Source: C01:92, C01:207.
- Restriction/Clearance -> restriction_state + occupancy_history events (V3-17 APPROVED). Source: C01:93, C01:208.
- Repair History -> v_repair_history view (V3-18 APPROVED). Source: C01:94, C01:209.
- Other merge rulings (not absorbed-without-table): Verified Charge kept as table with link (V3-19 APPROVED); 08-vs-09 rename pass (V3-20 APPROVED). Source: C01:210-211.

(End of file.)

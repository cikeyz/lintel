# Lintel ERD Draft - for the 2026-10-10 presentation

Status: DRAFT for the 2026-10-10 presentation. Not frozen, not built.
Source: C01-fused-schema.md (consolidation swarm, fixed post fix-wave 2026-10-02).
Companion files: erd.dbml (the countable DBML source), damage-flow-draft.md (the damage flow).
Product: Lintel, one app, one PostgreSQL 16 database, one UI.
Modules: Lintel Ledger (rental and billing) + Lintel Upkeep (condition and maintenance),
per docs/06-brand/brand-guide.md Option B pick 2026-10-02.
ASCII only, hyphens only, no em dash by design. [INF] marks inferred or designed content.

## 1. Entity-count story (scripted, never eyeballed)

- Named source entities: 30 (16 RENTRACK at 03:11-16 + 14 DORMCARE at PROP:154-169).
- Fused domain base tables: 25 (T01-T16 rental and billing, all kept + T17-T25 property care, all new).
- Fused infra tables: 5 (app_user, user_property_access, sessions, outbox, audit_log).
- Total Table blocks in erd.dbml: 30 (script-counted, see below).
- Derived views: 3 (v_bill_paid, v_tenant_balance, v_repair_history). Views are derived
  on read, never stored, and are not Table blocks.
- Table folds: 5 (V3-14 through V3-18). Column-level trim rides the 09 validator.
- Chen boxes: 26 (25 domain tables + v_repair_history dashed; v_bill_paid and
  v_tenant_balance are query views over bills and payments, shown as derived
  annotations, not boxes [INF]).

Count script (run against erd.dbml; counts are computed by script, never eyeballed):

```powershell
(Select-String -Path erd.dbml -Pattern '^Table ').Count
# expect 30
(Select-String -Path erd.dbml -Pattern '^// T\d').Count
# expect 25 domain markers T01-T25
```

Pass rule: the first command prints 30 and the second prints 25 (the 5 infra tables
carry no T-number marker). Any edit that adds or removes a Table block must update
section 1 and the header comment in erd.dbml in the same edit.

## 2. Logical ERD in Mermaid (GitHub renders this block)

Core entities and relationships, abridged from erd.dbml. The DBML stays the source
of truth; this diagram is the presentation view.

```mermaid
erDiagram
    PROPERTY ||--o{ RENTAL_UNIT : contains
    RENTAL_UNIT ||--o{ ROOM : contains
    ROOM ||--o{ BED_SPACE : contains
    PROPERTY ||--o{ RENTAL_RATE : prices
    PROPERTY ||--o{ BILLING_CYCLE : cycles
    TENANT ||--o{ TENANCY : signs
    RENTAL_RATE ||--o{ TENANCY : pins
    TENANCY ||--o{ BILL : billed_on
    BILLING_CYCLE ||--o{ BILL : groups
    BILL ||--o{ BILL_ITEM : lists
    BILL ||--o{ PAYMENT : paid_by
    TENANCY ||--o{ DEPOSIT_SETTLEMENT : settles
    BILL ||--o{ DEPOSIT_SETTLEMENT : settles_on
    BILLING_CYCLE ||--o{ UTILITY_CHARGE : charges
    UTILITY_CHARGE ||--o{ UTILITY_ALLOCATION : splits_into
    TENANCY ||--o{ UTILITY_ALLOCATION : owes
    ALLOCATION_RULE ||--o{ UTILITY_ALLOCATION : guides
    UTILITY_ALLOCATION |o--o{ BILL_ITEM : feeds
    TENANCY |o--o{ OCCUPANCY_HISTORY : logs
    RENTAL_UNIT ||--o{ PROPERTY_ASSET : registers
    ISSUE_CATEGORY ||--o{ DAMAGE_REPORT : types
    TENANCY ||--o{ INSPECTION : inspects
    INSPECTION ||--o{ CONDITION_RECORD : snapshots
    PROPERTY_ASSET ||--o{ CONDITION_RECORD : snapshots
    TENANCY ||--o{ CONDITION_RECORD : baselines
    DAMAGE_REPORT ||--o{ REPAIR : fixed_by
    INSPECTION ||--o{ VERIFIED_CHARGE : approves
    VERIFIED_CHARGE ||--|| BILL_ITEM : posts_once
    PROPERTY_ASSET ||--o{ MAINTENANCE_SCHEDULE : schedules
    MAINTENANCE_SCHEDULE ||--o{ MAINTENANCE_TASK : generates
    PROPERTY {
        bigint property_id PK
        text property_code
        text property_name
    }
    RENTAL_UNIT {
        bigint unit_id PK
        text unit_code
    }
    ROOM {
        bigint room_id PK
        text room_kind
        smallint capacity
    }
    BED_SPACE {
        bigint bed_space_id PK
        text space_label
    }
    TENANT {
        bigint tenant_id PK
        text tenant_code
    }
    RENTAL_RATE {
        bigint rate_id PK
        numeric monthly_rent
    }
    TENANCY {
        bigint tenancy_id PK
        daterange stay
        text status
        numeric deposit_amount
    }
    BILLING_CYCLE {
        bigint cycle_id PK
        date period_start
        date period_end
    }
    BILL {
        bigint bill_id PK
        text bill_number
        text kind
    }
    BILL_ITEM {
        bigint item_id PK
        text item_key
        text kind
        numeric amount
    }
    UTILITY_CHARGE {
        bigint charge_id PK
        text scope
        numeric amount
    }
    UTILITY_ALLOCATION {
        bigint allocation_id PK
        numeric amount
    }
    PAYMENT {
        bigint payment_id PK
        numeric amount
        text transaction_reference
    }
    PROPERTY_ASSET {
        bigint asset_id PK
        text asset_code
    }
    INSPECTION {
        bigint inspection_id PK
        text kind
        text status
    }
    CONDITION_RECORD {
        bigint condition_id PK
        text condition_state
    }
    DAMAGE_REPORT {
        bigint report_id PK
        text classification
        text status
    }
    VERIFIED_CHARGE {
        bigint verified_charge_id PK
        numeric amount
        text state
    }
```

## 3. Chen-notation guide for the class diagram

One Chen conceptual ERD for class plus one crow's foot logical ERD matching DDL,
never mixed in one diagram; every diagram needs title, date, legend, source file
link; DBML is the logical source of truth. Mermaid is for architecture and
sequences, not the ERD. (Per C01 section 6.)

### 3.0 Notation legend (marks used in this inventory)

- Weak entity: double box. A table with no independent business key without
  its parent, kept because it carries a constraint (BED_SPACE, BILL_ITEM).
- Associative entity: diamond-in-box. A table that resolves a relationship
  between two entities (TENANCY, BILL_ITEM, UTILITY_ALLOCATION, VERIFIED_CHARGE).
- Participation: child total = double line (FK NOT NULL); child partial =
  single line (FK nullable).
- Cardinality: Chen writes 1 and N at the relationship ends; the crow's-foot
  render (erd.dbml in dbdiagram.io) uses its own glyphs. The Mermaid block in
  section 2 is a presentation overview, not either graded notation.
- JSONB snapshot columns (T13 typed snapshot, T16 space_snapshot) are stored
  inputs, not derived data: totals stay computed on read, so atomicity is
  preserved by design (normalization.md stored-inputs defense).
- [INF]: inferred or designed content, ratified at freeze. Dashed box: a
  derived view that carries identity for relationships (v_repair_history only).
- PK underlined in the Chen render; FK arrows in the crow's-foot render.

Worked relationship row, both notations in one line: TENANCY 1:N BILL, child
total, UQ per cycle and tenancy. Chen: TENANCY -1- has -N- BILL, double
participation line on BILL. Crow's foot: `tenancy ||--o{ bill : billed_on` in
erd.dbml, child FK NOT NULL, UQ (cycle_id, tenancy_id).

### 3.1 Entities (26 Chen boxes: 25 domain tables + 1 derived view shown dashed; the 5 infra tables are listed after the boxes, not drawn)

Attribute hints are key columns only; full columns live in erd.dbml and
  data-dictionary.md. Care-table columns are [INF] proposals.

- T01 PROPERTY: property_id PK, property_code UQ, property_name, address_line, city.
- T02 RENTAL_UNIT: unit_id PK, property_id FK, unit_code UQ. No stored capacity;
  capacity derived as SUM of room capacity.
- T03 ROOM: room_id PK, unit_id FK, room_code UQ, room_label, room_kind
  studio or bedroom, capacity, has_ac, restriction triple
  (restriction_state, restricted_at, restriction_reason).
- T04 BED_SPACE (weak): bed_space_id PK, room_id FK, space_code UQ, space_label,
  restriction triple. One occupant by definition, no capacity column.
- T05 TENANT: tenant_id PK, tenant_code UQ format T-0001, full_name,
  contact_phone, contact_email nullable UQ-when-present.
- T06 RENTAL_RATE: rate_id PK, property and space scope columns, monthly_rent
  NUMERIC(12,2), is_active versioning.
- T07 TENANCY (associative; the merge hub): tenancy_id PK, tenant_id FK, rate_id FK,
  one-of-three space refs (unit_id, room_id, bed_space_id with one-level CHECK),
  stay daterange, status active or ended or cancelled, deposit_amount,
  expected_move_out DATE NULL (restored per C01 FLAG-04), closed_at.
- T08 BILLING_CYCLE: cycle_id PK, property_id FK, period_start inclusive and
  period_end exclusive with CHECK start before end, billing_date, due_date,
  status open or posted, run_idempotency_key UQ, posted_at.
- T09 BILL: bill_id PK, bill_number UQ, cycle_id FK, tenancy_id FK,
  kind regular or final, issue_date, due_date. Totals derived, never typed.
- T10 BILL_ITEM (weak, associative): item_id PK, bill_id FK, item_key UQ per bill
  (rent, util charge id, damage inspection id, adj n, prev-balance),
  kind rent or utility or damage or adjustment, amount CHECK nonzero with
  negatives only for adjustment, allocation_id FK nullable, verified_charge_id
  UQ FK added by migration 009.
- T11 UTILITY_CHARGE: charge_id PK, cycle_id FK, unit_id FK NOT NULL
  (every charge is unit-targeted), room_id FK conditional on scope room,
  scope, utility_type, amount CHECK above zero, created_by FK app_user nullable.
- T12 ALLOCATION_RULE: rule_id PK, property_id FK, unit_id FK nullable with
  NULL meaning property default, scope, method, utility_type nullable,
  is_active. Selection stays fail-closed.
- T13 UTILITY_ALLOCATION (associative): allocation_id PK, charge_id FK, tenancy_id FK,
  allocation_rule_id FK, typed snapshot (occupant_count, days_present,
  days_total, fixed_amount, fixed_pct), amount. UQ per charge and tenancy.
- T14 PAYMENT: payment_id PK, bill_id FK, amount CHECK above zero,
  transaction_reference UQ, paid_at.
- T15 DEPOSIT_SETTLEMENT: settlement_id PK, tenancy_id FK, bill_id FK nullable,
  amount with sign by kind, kind deposit_hold or deposit_apply or settlement
  or refund, status open or settled. Sample hold 4000, apply 1500, refund 2500.
- T16 OCCUPANCY_HISTORY: history_id PK, tenancy_id FK NULLABLE per CV1-01
  (tenancy-scoped events require NOT NULL; restrict and clear on vacant space
  use NULL tenancy plus space_snapshot), event assign or transfer_out or
  transfer_in or move_out or restrict or clear, space_snapshot JSONB NOT NULL.
- T17 PROPERTY_ASSET [INF]: asset_id PK, asset_code UQ, unit_id FK NOT NULL,
  room_id FK nullable with NULL meaning unit-level or common-area asset,
  asset_type, description. A physical bed as asset is a separate row from the
  bed_space occupancy row; never merged.
- T18 ISSUE_CATEGORY [INF]: lookup table, one row per value set; recurring rule
  keys on asset plus category.
- T19 INSPECTION [INF]: inspection_id PK, inspection_code UQ, tenancy_id FK
  NOT NULL (real FK under fusion), kind move_in or move_out, status pending
  or performed, requested and performed timestamps, performed_by FK app_user.
- T20 CONDITION_RECORD [INF]: append-only snapshot of an asset condition;
  asset_id FK, inspection_id FK nullable, tenancy_id FK NOT NULL (baseline
  linkage, Reading A). The move-in inspection_id for the tenancy IS the
  baseline pointer; no separate flag column.
- T21 DAMAGE_REPORT [INF]: report_id PK, unit and room and asset refs,
  issue_category_id FK, classification TEXT CHECK with 4 values normal_wear,
  existing_damage, tenant_caused, undetermined (absorbs Damage Classification),
  description, status CHECK REPORTED or VERIFIED or FOR_REPAIR or REPAIRED or
  CLOSED with REPORTED canonical, reporter and verifier columns.
- T22 REPAIR [INF]: repair_id PK, report_id FK, action, cost NUMERIC(12,2)
  CHECK at or above zero, repaired_at. Append-only. Non-repair closures carry
  a resolution-kind value on the damage_report row.
- T23 VERIFIED_CHARGE [INF] (associative): verified_charge_id PK, inspection_id FK,
  report_id FK nullable, tenancy_id FK, amount CHECK above zero,
  classification_snapshot CHECK equals tenant_caused, verified_by FK app_user
  NOT NULL, verified_at NOT NULL, state ready or billed, bill_item_id FK NULL
  UNIQUE. Guards: UQ per inspection and tenancy; exactly one damage bill_item
  per verified charge.
- T24 MAINTENANCE_SCHEDULE [INF]: schedule_id PK, asset_id FK,
  interval_days CHECK above zero, next_due_date, is_active.
- T25 MAINTENANCE_TASK [INF]: task_id PK, schedule_id FK nullable,
  asset_id FK, due_date, status pending or done with overdue DERIVED
  (due_date past and status pending), completed_at. Preventive schedule-born
  tasks vs corrective report-born repairs: a task that finds damage files a
  damage_report instead of writing a second cost row [INF].
- V-REPAIR_HISTORY (derived, dashed box): view over repair per asset ordered
  by time, not a base table.

Infra tables (not Chen boxes; kept on the DDL plan per MASTER:199; column truth
in data-dictionary.md):

- I01 APP_USER: auth subjects; email citext unique; referenced by the actor FKs
  across the model.
- I02 USER_PROPERTY_ACCESS: user-to-property grant rows; delete behavior still
  pending the OD-5 grant-delete ruling.
- I03 SESSIONS: session rows; the user FK is the one sourced CASCADE.
- I04 OUTBOX: notifications outbox (reminder-only under fusion).
- I05 AUDIT_LOG: append-only audit trail.

Inventory completeness check (scripted, never eyeballed):

- Table blocks in erd.dbml: 30 = 25 domain (T01-T25, each listed above) + 5
  infra (I01-I05, listed above).
- Named source entities close at 30 = 16 RENTRACK (all keep tables T01-T16) +
  14 DORMCARE (9 become T17-T25, 5 absorbed per section 4.2).
- Derived views: 3; only v_repair_history renders as a dashed box; v_bill_paid
  and v_tenant_balance stay annotations (section 1).

```powershell
(Select-String -Path erd-draft.md -Pattern '^- T\d\d ').Count  # expect 25
(Select-String -Path erd-draft.md -Pattern '^- I\d\d ').Count  # expect 5
(Select-String -Path erd.dbml -Pattern '^Table ').Count        # expect 30
```

Pass rule: 25 + 5 = 30 erd.dbml Table blocks; any entity added or removed
updates this inventory, section 1, and the erd.dbml header comment in the same
edit.

### 3.2 Relationships (cardinality + participation; 1:N reads parent to child;
child participation total means FK NOT NULL, partial means FK nullable)

1. PROPERTY 1:N RENTAL_UNIT, child total.
2. RENTAL_UNIT 1:N ROOM, child total.
3. ROOM 1:N BED_SPACE, child total.
4. TENANT 1:N TENANCY, child total.
5. RENTAL_RATE 1:N TENANCY, child total (rate pinned at creation).
6. TENANCY to exactly one of RENTAL_UNIT or ROOM or BED_SPACE (conditional
   total; one-level CHECK; whole-unit uses unit_id; whole-studio solo uses one
   studio ROOM row).
7. PROPERTY 1:N RENTAL_RATE, child total assumed, confirm at freeze [INF].
8. PROPERTY 1:N BILLING_CYCLE, child total; UQ per property and period_start.
9. PROPERTY 1:N ALLOCATION_RULE; RENTAL_UNIT 1:N ALLOCATION_RULE, partial
   with NULL meaning property default.
10. BILLING_CYCLE 1:N BILL, child total.
11. TENANCY 1:N BILL, child total; UQ per cycle and tenancy.
12. BILL 1:N BILL_ITEM, child total.
13. TENANCY to BILL_ITEM denormalized leg: covered by UQ per bill and item_key
    plus the bill parent UQ; no second physical FK required [INF].
14. BILLING_CYCLE 1:N UTILITY_CHARGE, child total; RENTAL_UNIT 1:N
    UTILITY_CHARGE, child total; ROOM 1:N UTILITY_CHARGE, partial conditional
    on scope room.
15. ALLOCATION_RULE 1:N UTILITY_ALLOCATION, child total.
16. UTILITY_CHARGE 1:N UTILITY_ALLOCATION, child total; UQ per charge and tenancy.
17. TENANCY 1:N UTILITY_ALLOCATION, child total.
18. UTILITY_ALLOCATION 1:N BILL_ITEM, partial (allocation_id nullable with
    CHECK kind utility if and only if set).
19. BILL 1:N PAYMENT, child total, multiple payments per bill.
20. TENANCY 1:N DEPOSIT_SETTLEMENT, child total; BILL 1:N DEPOSIT_SETTLEMENT,
    partial via nullable bill_id.
21. TENANCY 1:N OCCUPANCY_HISTORY, child partial per CV1-01 (space-scoped
    restrict and clear may carry NULL tenancy plus space_snapshot).
22. RENTAL_UNIT 1:N PROPERTY_ASSET, child total; ROOM 1:N PROPERTY_ASSET,
    partial with NULL meaning unit-level or common-area asset [INF].
23. ISSUE_CATEGORY 1:N DAMAGE_REPORT, child total [INF].
24. TENANCY 1:N INSPECTION, child total (move-in plus move-out per tenancy) [INF].
25. INSPECTION 1:N CONDITION_RECORD, child partial (inspection_id nullable for
    ad-hoc notes [INF]); PROPERTY_ASSET 1:N CONDITION_RECORD, child total;
    TENANCY 1:N CONDITION_RECORD, child total for baseline linkage [INF].
26. DAMAGE_REPORT N:1 PROPERTY_ASSET partial; N:1 ROOM partial [INF];
    DAMAGE_REPORT 1:N REPAIR, child total [INF].
27. INSPECTION 1:N VERIFIED_CHARGE, child total, with UQ per inspection and
    tenancy; TENANCY 1:N VERIFIED_CHARGE; DAMAGE_REPORT 1:N VERIFIED_CHARGE,
    partial [INF].
28. VERIFIED_CHARGE 1:1 BILL_ITEM (exactly one damage line per charge;
    UNIQUE verified_charge_id) [INF].
29. MAINTENANCE_SCHEDULE 1:N MAINTENANCE_TASK, child total or partial
    (schedule_id nullable for ad-hoc tasks [INF]); PROPERTY_ASSET 1:N
    MAINTENANCE_SCHEDULE and 1:N MAINTENANCE_TASK [INF].
30. APP_USER 1:N created charges, repairs, reports, inspections as created_by,
    reported_by, verified_by, performed_by (all partial, nullable).

Weak-entity note: BED_SPACE and BILL_ITEM have no independent business key
without their parents in the code scheme, but both stay tables because they
carry the EXCLUDE key and the idempotency key respectively; code-dependence
alone never folds a table that carries a constraint [INF].

## 4. Merge-log summary from C01 (merge-log v3)

Decided by the C01 consolidation swarm, 2026-10-03; every KEEP or REJECT is
ratified finally at the schema freeze. Full rows live in C01 section 4.

### 4.1 Candidate cuts evaluated (REJECTED, rental side keeps all 16)

- V3-01 Property into Unit (M01): REJECTED, breaks FR-008 scope, cycle UQ, and
  property-default rules.
- V3-02 Room plus BedSpace into Space (M02): REJECTED, destroys the bed EXCLUDE
  key, the room scope guard, and restrict granularity.
- V3-03 RentalRate into Tenancy (M03): REJECTED, collides with the pinned-rate
  rule and mid-cycle move-in.
- V3-04 BillingCycle into Bill (M04): REJECTED, removes the serialization lock
  row and idempotency legs.
- V3-05 Bill plus BillItem into Line (M05): REJECTED, breaks the payment lock
  target, derived views, and settlement link.
- V3-06 UtilityCharge plus UtilityAllocation into Split (M06): REJECTED,
  deletes the A6 zero-variance anchor (stored charge total vs SUM of shares).
- V3-07 AllocationRule into Allocation or Charge (M07): REJECTED, breaks rule
  reuse, fail-closed selection, and statement honesty.
- V3-08 DepositSettlement into Tenancy plus BillItem (M08): REJECTED, erases
  the 4-kind lifecycle and the booking versus billing writer boundary.
- V3-09 OccupancyHistory into Tenancy or view (M09): REJECTED, loses the
  restrict and clear trail and transfer pairing; kept as base table with the
  CV1-01 nullable-tenancy ruling.
- V3-10 Tenant into Tenancy (M10): REJECTED, breaks transfer linkage and
  contact rules.
- V3-11 Payment into Bill (M11): REJECTED, breaks multi-pay, the concurrency
  transaction, views, and the payments API.
- V3-12 BillItem plus UtilityAllocation collapse either direction: REJECTED
  both directions; both tables stay, the line carries allocation_id FK.
- V3-13 hierarchy flatten: REJECTED as duplicate of V3-02, retired per the
  adversarial audit.

### 4.2 Care folded 14 into 9 (APPROVED)

DORMCARE graded 14 entities at PROP:154-169. Five are absorbed without a table,
nine become new tables T17-T25. No DORMCARE DDL exists on file, so the 9 column
sets are [INF] proposals anchored to the proposal text, for the freeze to ratify.

- V3-14 Property Reference into property (T01): APPROVED, synonym merge.
- V3-15 Unit and Room Reference into rental_unit, room, bed_space (T02-T04):
  APPROVED, fusion fold to real FKs; human codes stay UNIQUE for display.
- V3-16 Damage Classification into damage_report.classification TEXT CHECK
  (4 values): APPROVED, attribute demotion; a closed value set needs no join.
- V3-17 Restriction and Clearance into room and bed_space restriction_state
  plus occupancy_history restrict and clear events: APPROVED, event and state
  split with one stored state and two transitions.
- V3-18 Repair History into v_repair_history view: APPROVED, view demotion;
  needs ON DELETE RESTRICT or soft-delete on sources.
- V3-19 Verified Charge kept as table T23 plus bill_item FK link (one charge
  to exactly one damage line): APPROVED.
- V3-20 08-vs-09 synonym pass, rename-only, no count cut: APPROVED.

### 4.3 What survives

- 25 domain base tables (T01-T16 rental and billing + T17-T25 care) + 1 derived
  view + 4 absorbed-with-host + CHECK-absorbed classification. Net table-fold
  count: 5. Column-level trim rides the 09 validator (stored bill totals, space
  status enums, unit_no, stored unit capacity, currency column, common room
  kind removed).
- Trim arithmetic: 30 named source entities into 25 domain base tables.

## 5. Render instructions

1. Logical ERD: paste the full contents of erd.dbml into dbdiagram.io
   (New Diagram, paste, the diagram renders; export SVG into exports/ with
   tool, command, and date provenance per the 02-data README plan).
2. Presentation diagram: the Mermaid erDiagram block in section 2 renders on
   GitHub and in any Mermaid renderer with no extra tooling.
3. Chen diagram for class: draw by hand from the section 3 inventory (26 boxes,
   30 relationships with the participation marks above); keep it on one page
   for the Oct 10 board work or split Ledger (T01-T16) and Upkeep (T17-T25)
   across two pages with TENANCY as the shared hub.

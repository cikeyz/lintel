# Lintel Constraint and Index Catalog

Status: v0.1 draft, 2026-10-03. Planning artifact; nothing is built or applied.
Scope: the constraint catalog, index plan, enforcement map, and verification
checklist for the fused Lintel schema (one app, one PostgreSQL 16 database, one UI).
Source key (cited per section):

| Key | File |
|---|---|
| 03 | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |
| 04 | `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md` |
| 08 | `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` |
| 09 | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| 11 | `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` |
| 12 | `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md` |
| 15 | `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` |
| PRD | `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` |
| PROP | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| JOINT | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| C01 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` |
| C02 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` |
| C08 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C08-requirements.md` |
| V2-09 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` |

Conventions: ASCII only, hyphens only, no em dash. `[INF]` marks content this
writer designed; no source line states it. `[CANDIDATE]` marks an entry that is
not frozen (C08 section 6). Line numbers refer to the four files as read on
2026-10-03. Counts in this file are computed by script, never eyeballed
(section 6).

---

## 1. Scope, naming, and the default FK policy

Sources: C01 section 6.2 (DBML is the countable shape of record), C01 FLAG-19
(the catalog freezes exact names), C02 section 3 (migration placement), V2-09
section 3.1 (placement rule).

- Every constraint below ships in migrations 001-010 as ordered at C02 section
  3.1. Name freeze: C01 FLAG-19 assigns the final naming pass to this catalog,
  so the names here are the proposed freeze set.
- Naming pattern: `pk_*` primary key, `fk_*` foreign key, `uq_*` unique,
  `ck_*` check, `ex_*` exclude. Of the three EXCLUDE names, `no_overlap_bed`
  is sourced (08:91); `no_overlap_room` and `no_overlap_unit` are default
  names [INF] per C02:207.
- Default FK policy `D` = `ON DELETE RESTRICT, ON UPDATE CASCADE` [INF]. C01
  and C02 state no action for domain FKs, so this catalog sets one: RESTRICT
  protects history (append-only ledgers, care records, money rows) and matches
  the delete/retire recommendation at C01 OD-5. Only three rows override `D`
  (two on user_property_access, one on sessions); all are stated inline.
- Ordinary `NOT NULL` on identity codes, descriptions, and timestamps is
  implied by the C01 DBML and is not row-listed. A NOT NULL appears as its own
  row only when it carries an invariant (for example `verified_by` on
  `verified_charge`).
- `CHECK` on a column set means the closed value set is stored, not displayed:
  display labels never enter the database (V1-FIX-3 at C02:702).

---

## 2. Constraint catalog

Sources: C01 section 6.2 (columns, keys, notes) and section 8 (C02 flag
rulings), C02 sections 3.2-3.11 (placement and DDL specifics), C08 section 2
(BR-to-INV map), V2-09 section 3.2 (which layer owns each rule).

### 2.1 Catalog

| Name | Type | Table | Columns | Ref target | ON DELETE / UPDATE | Inv / BR ref | Description |
|---|---|---|---|---|---|---|---|
| pk_property | PK | property | property_id | - | - | - | bigint identity key (C01 T01). |
| uq_property_code | UNIQUE | property | property_code | - | - | - | Display code, one frozen format `PROP-001` (C01 FLAG-16). |
| pk_rental_unit | PK | rental_unit | unit_id | - | - | - | bigint identity key (C01 T02). |
| uq_rental_unit_code | UNIQUE | rental_unit | unit_code | - | - | - | Display code `U-1205`; codes are labels, never auth inputs (C08 BR-STMT-05). |
| fk_rental_unit_property | FK | rental_unit | property_id | property.property_id | D | - | Child total participation (C01 6.1 rel 1). |
| pk_room | PK | room | room_id | - | - | - | bigint identity key (C01 T03). |
| uq_room_code | UNIQUE | room | room_code | - | - | - | Display code `U-1205-BR1`. |
| fk_room_unit | FK | room | unit_id | rental_unit.unit_id | D | - | Child total participation (C01 6.1 rel 2). |
| uq_room_unit_label | UNIQUE | room | unit_id, room_label | - | D | - | Natural key inside the unit (C01 DBML indexes). |
| ck_room_kind | CHECK | room | room_kind | - | - | - | IN (studio, bedroom); `common` value dropped (C01 FLAG-15). |
| ck_room_capacity | CHECK | room | capacity | - | - | INV-OCC-001 | capacity >= 1, smallint form (09:39, C02 D-06). Capacity COUNT is not a DB check, see section 4. |
| ck_room_restriction_state | CHECK | room | restriction_state | - | - | INV-OCC-003 | IN (clear, restricted), default clear (C01 FLAG-01). |
| pk_bed_space | PK | bed_space | bed_space_id | - | - | - | bigint identity key (C01 T04). |
| uq_bed_space_code | UNIQUE | bed_space | space_code | - | - | - | Display code `U-1205-BR1-B1`. |
| fk_bed_space_room | FK | bed_space | room_id | room.room_id | D | - | Child total participation (C01 6.1 rel 3). |
| uq_bed_space_room_label | UNIQUE | bed_space | room_id, space_label | - | D | - | Natural key inside the room (C01 DBML indexes). |
| ck_bed_space_restriction_state | CHECK | bed_space | restriction_state | - | - | INV-OCC-003 | IN (clear, restricted), default clear (C01 FLAG-01). |
| pk_tenant | PK | tenant | tenant_id | - | - | - | bigint identity key (C01 T05). |
| uq_tenant_code | UNIQUE | tenant | tenant_code | - | - | - | Format `T-0001` zero-padded 4-digit (C01 FLAG-16). |
| uq_tenant_email | UNIQUE | tenant | contact_email | - | - | [CANDIDATE] | Partial unique WHERE contact_email IS NOT NULL (09:49; OD-12 open). |
| pk_rental_rate | PK | rental_rate | rate_id | - | - | - | bigint identity key (C01 T06). |
| fk_rental_rate_property | FK | rental_rate | property_id | property.property_id | D | - | Rate scope anchor (C01 T06, 09:57). |
| fk_rental_rate_unit | FK | rental_rate | unit_id | rental_unit.unit_id | D | - | Nullable scope level. |
| fk_rental_rate_room | FK | rental_rate | room_id | room.room_id | D | - | Nullable scope level. |
| fk_rental_rate_bed_space | FK | rental_rate | bed_space_id | bed_space.bed_space_id | D | - | Nullable scope level. |
| ck_rental_rate_amount | CHECK | rental_rate | monthly_rent | - | - | INV-MONEY-001 | monthly_rent >= 0, NUMERIC(12,2). |
| pk_tenancy | PK | tenancy | tenancy_id | - | - | - | bigint identity key, the merge hub (C01 T07). |
| uq_tenancy_code | UNIQUE | tenancy | tenancy_code | - | - | - | Display code `TEN-1205-01`. |
| fk_tenancy_tenant | FK | tenancy | tenant_id | tenant.tenant_id | D | - | Child total participation (C01 6.1 rel 4). |
| fk_tenancy_rate | FK | tenancy | rate_id | rental_rate.rate_id | D | - | Rate pinned at creation, never swapped (09:17; C01 FLAG-03). |
| fk_tenancy_unit | FK | tenancy | unit_id | rental_unit.unit_id | D | - | One of three space legs, nullable (C01 T07). |
| fk_tenancy_room | FK | tenancy | room_id | room.room_id | D | - | One of three space legs, nullable. |
| fk_tenancy_bed_space | FK | tenancy | bed_space_id | bed_space.bed_space_id | D | - | One of three space legs, nullable. |
| ck_tenancy_one_level | CHECK | tenancy | unit_id, room_id, bed_space_id | - | - | INV-TEN-001 (BR-OCC-01, BR-TEN-01) | CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1), 08:90 and 11:15; ships in 003. |
| ck_tenancy_stay_bounds | CHECK | tenancy | stay | - | - | A4 | CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay)), 08:43; `'[)'` convention (09:21). |
| ck_tenancy_status | CHECK | tenancy | status | - | - | - | IN (active, ended, cancelled); `reserved` dropped (09:53, C02 D-09). |
| ck_tenancy_deposit | CHECK | tenancy | deposit_amount | - | - | INV-MONEY-001 | deposit_amount >= 0, NUMERIC(12,2). |
| ex_no_overlap_bed | EXCLUDE | tenancy | bed_space_id, stay | - | - | INV-OCC-002 (BR-OCC-04/05/12) | EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL); text at 08:91; ships in 003 after btree_gist (C02 V1-FIX-1). |
| ex_no_overlap_room | EXCLUDE | tenancy | room_id, stay | - | - | INV-OCC-002 | Room-path partial equivalent required by 08:43 and 11:15; text authored at scaffold, default name [INF] (C02:207). |
| ex_no_overlap_unit | EXCLUDE | tenancy | unit_id, stay | - | - | INV-OCC-002 | Unit-path partial equivalent, same requirement; default name [INF] (C02:207). |
| pk_billing_cycle | PK | billing_cycle | cycle_id | - | - | - | bigint identity key (C01 T08). |
| uq_billing_cycle_code | UNIQUE | billing_cycle | cycle_code | - | - | - | Display code `CYC-2026-09`. |
| uq_billing_cycle_property_period | UNIQUE | billing_cycle | property_id, period_start | - | D | INV-IDEM-001 | One cycle per property per period; the `unitCode + yearMonth` form is wrong (C02 V1-FIX-2). |
| uq_billing_cycle_run_key | UNIQUE | billing_cycle | run_idempotency_key | - | - | INV-IDEM-001 | Run idempotency key, set at post time (C01 FLAG-05). |
| fk_billing_cycle_property | FK | billing_cycle | property_id | property.property_id | D | - | Child total participation (C01 6.1 rel 8). |
| ck_billing_cycle_period | CHECK | billing_cycle | period_start, period_end | - | - | A3 | CHECK (period_start < period_end); end exclusive, the 08 `<=` form is loosened [INF] (C02 D-25). |
| ck_billing_cycle_due | CHECK | billing_cycle | due_date, billing_date | - | - | - | CHECK (due_date >= billing_date), 09:63. |
| ck_billing_cycle_status | CHECK | billing_cycle | status | - | - | - | IN (open, posted); no `locked` state (C01 FLAG-05, OQ7 ruled). |
| pk_bill | PK | bill | bill_id | - | - | - | bigint identity key (C01 T09). |
| uq_bill_number | UNIQUE | bill | bill_number | - | - | - | Display number (09:67). |
| uq_bill_cycle_tenancy | UNIQUE | bill | cycle_id, tenancy_id | - | D | INV-IDEM-001 (A3) | One bill per cycle per tenancy, 08:93 and 08:47. |
| fk_bill_cycle | FK | bill | cycle_id | billing_cycle.cycle_id | D | - | Child total participation (C01 6.1 rel 10). |
| fk_bill_tenancy | FK | bill | tenancy_id | tenancy.tenancy_id | D | - | Child total participation (C01 6.1 rel 11). |
| ck_bill_kind | CHECK | bill | kind | - | - | A5 | IN (regular, final); the verified charge lands on a `final` bill (09:114). |
| pk_bill_item | PK | bill_item | item_id | - | - | - | bigint identity key (C01 T10). |
| uq_bill_item_key | UNIQUE | bill_item | bill_id, item_key | - | D | INV-IDEM-001 (A3) | One line per key on a bill; 09 form ruled over the 08 cycle form (C01 FLAG-06). |
| fk_bill_item_bill | FK | bill_item | bill_id | bill.bill_id | D | - | Child total participation (C01 6.1 rel 12). |
| fk_bill_item_allocation | FK | bill_item | allocation_id | utility_allocation.allocation_id | D | INV-ALLOC-002 | Nullable link to the share the line explains (09:71). |
| uq_bill_item_verified_charge | UNIQUE | bill_item | verified_charge_id | - | - | INV-DMG-002 | Exactly one damage line per verified charge (C01 V3-19). |
| fk_bill_item_verified_charge | FK | bill_item | verified_charge_id | verified_charge.verified_charge_id | D | INV-DMG-002 | Added by migration 009 (ALTER TABLE), the FK target does not exist in 004 (C02:271). |
| ck_bill_item_kind | CHECK | bill_item | kind | - | - | - | IN (rent, utility, damage, adjustment), 09:71. |
| ck_bill_item_amount | CHECK | bill_item | amount, kind | - | - | INV-MONEY-001 | CHECK (amount <> 0 AND (kind = 'adjustment' OR amount > 0)); adjustment may be negative (C01 FLAG-09). |
| ck_bill_item_allocation_kind | CHECK | bill_item | allocation_id, kind | - | - | INV-ALLOC-002 | CHECK ((allocation_id IS NOT NULL) = (kind = 'utility')), 09:71. |
| pk_utility_charge | PK | utility_charge | charge_id | - | - | - | bigint identity key (C01 T11). |
| uq_utility_charge_code | UNIQUE | utility_charge | charge_code | - | - | - | Display code `CHG-EL-COMMON`. |
| fk_utility_charge_cycle | FK | utility_charge | cycle_id | billing_cycle.cycle_id | D | - | Child total participation (C01 6.1 rel 14). |
| fk_utility_charge_unit | FK | utility_charge | unit_id | rental_unit.unit_id | D | INV-ALLOC-003 | Every charge is unit-targeted (09:75). |
| fk_utility_charge_room | FK | utility_charge | room_id | room.room_id | D | INV-ALLOC-003 | Set only when scope is room (08:51). |
| fk_utility_charge_created_by | FK | utility_charge | created_by | app_user.id | D | - | Nullable actor, uuid per C01 CV1-02. |
| ck_utility_charge_scope | CHECK | utility_charge | scope | - | - | INV-ALLOC-003 | IN (unit, room, individual), 08:51. |
| ck_utility_charge_room_iff | CHECK | utility_charge | scope, room_id | - | - | INV-ALLOC-003 (BR-UTIL-02/03) | CHECK ((room_id IS NOT NULL) = (scope = 'room')), agreed on both sides (C02:220). |
| ck_utility_charge_type | CHECK | utility_charge | utility_type | - | - | - | IN (electricity, water, internet, aircon, damage, other), 09:75. |
| ck_utility_charge_amount | CHECK | utility_charge | amount | - | - | INV-MONEY-001, A6 | amount > 0; the stored amount is the zero-variance anchor (C01 2.5). |
| pk_allocation_rule | PK | allocation_rule | rule_id | - | - | - | bigint identity key (C01 T12). |
| fk_allocation_rule_property | FK | allocation_rule | property_id | property.property_id | D | - | Rule scope anchor (09:79). |
| fk_allocation_rule_unit | FK | allocation_rule | unit_id | rental_unit.unit_id | D | - | Nullable; NULL means the property default rule (09:79). |
| ck_allocation_rule_method | CHECK | allocation_rule | method | - | - | INV-ALLOC-003 | IN (included, equal, room_based, occupancy_day, fixed); underscores locked (C02 D-28). |
| ck_allocation_rule_room_based | CHECK | allocation_rule | method, scope | - | - | INV-ALLOC-003 | CHECK (method <> 'room_based' OR scope = 'room'), 09:79. |
| pk_utility_allocation | PK | utility_allocation | allocation_id | - | - | - | bigint identity key (C01 T13). |
| uq_utility_allocation_charge_tenancy | UNIQUE | utility_allocation | charge_id, tenancy_id | - | D | INV-IDEM-001 (A3) | One share per charge per tenancy, 08:95. |
| fk_utility_allocation_charge | FK | utility_allocation | charge_id | utility_charge.charge_id | D | - | Child total participation (C01 6.1 rel 16). |
| fk_utility_allocation_tenancy | FK | utility_allocation | tenancy_id | tenancy.tenancy_id | D | - | Child total participation (C01 6.1 rel 17). |
| fk_utility_allocation_rule | FK | utility_allocation | allocation_rule_id | allocation_rule.rule_id | D | INV-ALLOC-002 | NOT NULL rule reference, the stored provenance of the split (V2-09:146-151). |
| ck_utility_allocation_amount | CHECK | utility_allocation | amount | - | - | INV-MONEY-001 | amount >= 0, NUMERIC(12,2). |
| ck_utility_allocation_occupants | CHECK | utility_allocation | occupant_count | - | - | INV-ALLOC-002 | occupant_count IS NULL OR occupant_count > 0 (C01 DBML note). |
| ck_utility_allocation_fixed_pct | CHECK | utility_allocation | fixed_pct | - | - | INV-ALLOC-002 | fixed_pct IS NULL OR fixed_pct BETWEEN 0 AND 100 (C01 DBML note). |
| pk_payment | PK | payment | payment_id | - | - | - | bigint identity key (C01 T14). |
| uq_payment_transaction_reference | UNIQUE | payment | transaction_reference | - | - | INV-IDEM-001 (A3) | Replay of a reference writes zero new rows, 08:96 and 09:87-100. |
| fk_payment_bill | FK | payment | bill_id | bill.bill_id | D | - | Child total participation; multiple payments per bill allowed (08:57). |
| ck_payment_amount | CHECK | payment | amount | - | - | INV-MONEY-001 | amount > 0, NUMERIC(12,2). |
| pk_deposit_settlement | PK | deposit_settlement | settlement_id | - | - | - | bigint identity key (C01 T15). |
| fk_deposit_settlement_tenancy | FK | deposit_settlement | tenancy_id | tenancy.tenancy_id | D | - | Child total participation (C01 6.1 rel 20). |
| fk_deposit_settlement_bill | FK | deposit_settlement | bill_id | bill.bill_id | D | - | Nullable link to the bill the settlement applies to (09:102-116). |
| ck_deposit_settlement_kind | CHECK | deposit_settlement | kind | - | - | - | IN (deposit_hold, deposit_apply, settlement, refund), 09:104-114. |
| ck_deposit_settlement_status | CHECK | deposit_settlement | status | - | - | [CANDIDATE] INV-DEP-001 | IN (open, settled), 09:102-116; INV-DEP-001 is a C08 Table B candidate. |
| ck_deposit_settlement_amount | CHECK | deposit_settlement | amount | - | - | [CANDIDATE] BR-TEN-05 | amount >= 0 per BR-TEN-05 (C08:176); C01 T15 notes sign by kind, so confirm the sign convention at freeze. |
| pk_occupancy_history | PK | occupancy_history | history_id | - | - | - | bigint identity key (C01 T16). |
| fk_occupancy_history_tenancy | FK | occupancy_history | tenancy_id | tenancy.tenancy_id | D | INV-HIST-002 | Nullable under ruling CV1-01 (C01 T16). |
| ck_occupancy_history_event | CHECK | occupancy_history | event | - | - | INV-HIST-002 (BR-OCC-11) | IN (assign, transfer_out, transfer_in, move_out, restrict, clear), 08:61 and 09:118-130. |
| ck_occupancy_history_tenancy_scope | CHECK | occupancy_history | event, tenancy_id | - | - | INV-HIST-002 | CHECK (event IN ('restrict','clear') OR tenancy_id IS NOT NULL); restrict or clear on vacant space uses NULL tenancy plus space_snapshot (C01 CV1-01). |
| pk_property_asset | PK | property_asset | asset_id | - | - | - | bigint identity key (C01 T17). |
| uq_property_asset_code | UNIQUE | property_asset | asset_code | - | - | - | Display code for a registered asset. |
| fk_property_asset_unit | FK | property_asset | unit_id | rental_unit.unit_id | D | - | Child total participation; a real FK replaces the old scalar ref (C01 V3-15). |
| fk_property_asset_room | FK | property_asset | room_id | room.room_id | D | INV-HIST-003 | Nullable; NULL means a unit-level or common-area asset (C01 V3-15, FLAG-15). |
| ck_property_asset_type | CHECK | property_asset | asset_type | - | - | [CANDIDATE] | TEXT CHECK against the seed list frozen at seed authoring, not a second lookup (C01 FLAG-11, OD-4). |
| pk_issue_category | PK | issue_category | issue_category_id | - | - | - | bigint identity key, lookup table (C01 T18). |
| uq_issue_category_code | UNIQUE | issue_category | category_code | - | - | INV-MNT-001 | Keeps the recurring rule keyed on a stable category, not free text (C01 OD-4). |
| pk_inspection | PK | inspection | inspection_id | - | - | - | bigint identity key (C01 T19). |
| uq_inspection_code | UNIQUE | inspection | inspection_code | - | - | - | Human code `INSP-*`; the damage item key embeds it (08:49). |
| fk_inspection_tenancy | FK | inspection | tenancy_id | tenancy.tenancy_id | D | INV-DMG-001 | Real FK under fusion, not a scalar payload (C08 1.3). |
| fk_inspection_performed_by | FK | inspection | performed_by | app_user.id | D | INV-DMG-002 | Nullable actor, uuid per C01 CV1-02. |
| ck_inspection_kind | CHECK | inspection | kind | - | - | - | IN (move_in, move_out), PROP:161 and JOINT:156-164. |
| ck_inspection_status | CHECK | inspection | status | - | - | [CANDIDATE] | IN (pending, performed); extended states are an open question (C02:261, V2 Q8). |
| pk_condition_record | PK | condition_record | condition_id | - | - | - | bigint identity key (C01 T20). |
| fk_condition_record_asset | FK | condition_record | asset_id | property_asset.asset_id | D | INV-HIST-003 | Child total participation (C01 6.1 rel 25). |
| fk_condition_record_inspection | FK | condition_record | inspection_id | inspection.inspection_id | D | INV-DMG-001 | Nullable; the move-in inspection for the tenancy IS the baseline pointer (C01 3.2). |
| fk_condition_record_tenancy | FK | condition_record | tenancy_id | tenancy.tenancy_id | D | INV-DMG-001 | NOT NULL baseline linkage, Reading A (C01 T20, C02:262). |
| fk_condition_record_recorded_by | FK | condition_record | recorded_by | app_user.id | D | - | Nullable actor. |
| pk_damage_report | PK | damage_report | report_id | - | - | - | bigint identity key (C01 T21). |
| uq_damage_report_code | UNIQUE | damage_report | report_code | - | - | - | Display code for the report. |
| fk_damage_report_unit | FK | damage_report | unit_id | rental_unit.unit_id | D | - | Child total participation (C01 6.1 rel 26). |
| fk_damage_report_room | FK | damage_report | room_id | room.room_id | D | - | Nullable target of the report. |
| fk_damage_report_asset | FK | damage_report | asset_id | property_asset.asset_id | D | INV-DMG-001 | Nullable; recurring detection keys on it (C01 3.3). |
| fk_damage_report_category | FK | damage_report | issue_category_id | issue_category.issue_category_id | D | INV-MNT-001 | Child total participation (C01 6.1 rel 23). |
| fk_damage_report_reported_by | FK | damage_report | reported_by | app_user.id | D | - | Nullable actor (tenant or landlord submits, PROP:67). |
| fk_damage_report_verified_by | FK | damage_report | verified_by | app_user.id | D | INV-DMG-002 | Nullable until the verification step records it (V2-09:243). |
| ck_damage_report_classification | CHECK | damage_report | classification | - | - | INV-DMG-001, INV-DMG-002 | IN (normal_wear, existing_damage, tenant_caused, undetermined); the 4-value set is a CHECK, not a lookup (C01 V3-16, FLAG-14). |
| ck_damage_report_status | CHECK | damage_report | status | - | - | INV-DMG-002 | IN (REPORTED, VERIFIED, FOR_REPAIR, REPAIRED, CLOSED); REPORTED wording wins (JOINT:139). |
| pk_repair | PK | repair | repair_id | - | - | - | bigint identity key (C01 T22). |
| fk_repair_report | FK | repair | report_id | damage_report.report_id | D | INV-HIST-003 | Child total participation (C01 6.1 rel 26). |
| fk_repair_recorded_by | FK | repair | recorded_by | app_user.id | D | - | Nullable actor. |
| ck_repair_cost | CHECK | repair | cost | - | - | INV-MONEY-001 | cost >= 0, NUMERIC(12,2) (C02:269). |
| pk_verified_charge | PK | verified_charge | verified_charge_id | - | - | - | bigint identity key (C01 T23). |
| uq_verified_charge_inspection_tenancy | UNIQUE | verified_charge | inspection_id, tenancy_id | - | D | INV-DMG-002 | One charge per inspection per tenancy [INF] (C02:270); replaces the deleted inbox dedup. |
| uq_verified_charge_bill_item | UNIQUE | verified_charge | bill_item_id | - | - | INV-DMG-002 | Makes the charge-to-line relation 1:1 (C01 6.1 rel 28). |
| fk_verified_charge_inspection | FK | verified_charge | inspection_id | inspection.inspection_id | D | INV-DMG-002 | Child total participation; provenance is a real FK (C08 1.3). |
| fk_verified_charge_report | FK | verified_charge | report_id | damage_report.report_id | D | INV-DMG-002 | Nullable link to the report that was verified. |
| fk_verified_charge_tenancy | FK | verified_charge | tenancy_id | tenancy.tenancy_id | D | INV-DMG-002 | Child total participation (C01 6.1 rel 27). |
| fk_verified_charge_verified_by | FK | verified_charge | verified_by | app_user.id | D | INV-DMG-002 | NOT NULL; the DB half of the authorized-verification gate (V2-09:243). |
| fk_verified_charge_bill_item | FK | verified_charge | bill_item_id | bill_item.item_id | D | INV-DMG-002 | Nullable; set after the damage line is appended, circular with fk_bill_item_verified_charge (C02:271). |
| ck_verified_charge_amount | CHECK | verified_charge | amount | - | - | INV-MONEY-001 | amount > 0, NUMERIC(12,2). |
| ck_verified_charge_classification | CHECK | verified_charge | classification_snapshot | - | - | INV-DMG-002 (fused INV-INT-003) | CHECK (= 'tenant_caused'); only tenant-caused charges are insertable (V2-09:235, PROP:83). |
| ck_verified_charge_state | CHECK | verified_charge | state | - | - | INV-DMG-002 | IN (ready, billed), minimal set [INF] (C02:270). |
| pk_maintenance_schedule | PK | maintenance_schedule | schedule_id | - | - | - | bigint identity key (C01 T24). |
| fk_maintenance_schedule_asset | FK | maintenance_schedule | asset_id | property_asset.asset_id | D | INV-HIST-003 | Child total participation (C01 6.1 rel 29). |
| ck_maintenance_schedule_interval | CHECK | maintenance_schedule | interval_days | - | - | - | interval_days > 0 (C02:276). |
| pk_maintenance_task | PK | maintenance_task | task_id | - | - | - | bigint identity key (C01 T25). |
| fk_maintenance_task_schedule | FK | maintenance_task | schedule_id | maintenance_schedule.schedule_id | D | - | Nullable; NULL means an ad-hoc task [INF] (C01 6.1 rel 29). |
| fk_maintenance_task_asset | FK | maintenance_task | asset_id | property_asset.asset_id | D | INV-HIST-003 | Child total participation. |
| ck_maintenance_task_status | CHECK | maintenance_task | status | - | - | - | IN (pending, done); overdue is derived from due_date, never stored (C02:277). |
| pk_app_user | PK | app_user | id | - | - | - | uuid PK (09:136; C01 1.4). |
| uq_app_user_email | UNIQUE | app_user | email | - | - | - | citext unique login identifier (09:136). |
| fk_app_user_tenant | FK | app_user | tenant_id | tenant.tenant_id | D | INV-AUTH-002 [CANDIDATE] | Nullable self-scope to a tenant row (09:136). |
| ck_app_user_role | CHECK | app_user | role | - | - | INV-AUTH-006 [CANDIDATE] | IN (landlord, admin, tenant), 09:136. |
| ck_app_user_tenant_scope | CHECK | app_user | role, tenant_id | - | - | INV-AUTH-002 [CANDIDATE] | CHECK ((tenant_id IS NOT NULL) = (role = 'tenant')), 09:136. |
| pk_user_property_access | PK | user_property_access | user_id, property_id | - | - | INV-AUTH-002 [CANDIDATE] | Composite primary key (09:138). |
| fk_user_property_access_user | FK | user_property_access | user_id | app_user.id | CASCADE / CASCADE | INV-AUTH-002 [CANDIDATE] | Overrides D: grants die with the account [INF]. |
| fk_user_property_access_property | FK | user_property_access | property_id | property.property_id | CASCADE / CASCADE | FR8 | Overrides D: grants die with the property [INF]. |
| fk_user_property_access_granted_by | FK | user_property_access | granted_by | app_user.id | D | - | Nullable actor of the grant. |
| pk_sessions | PK | sessions | id | - | - | - | uuid PK (09:140). |
| uq_sessions_token_hash | UNIQUE | sessions | token_hash | - | - | INV-AUTH-011 [CANDIDATE] | Only the hash is stored; unique per live token (09:142). |
| fk_sessions_user | FK | sessions | user_id | app_user.id | CASCADE / CASCADE | INV-AUTH-009 [CANDIDATE] | Overrides D; the one sourced cascade on file (09:142, C02:237). |
| pk_outbox | PK | outbox | outbox_id | - | - | - | bigint identity key (09:150). |
| uq_outbox_event_key | UNIQUE | outbox | event_key | - | - | INV-TX-002 | Exactly-once per reminder key (V2-09:257-262). |
| ck_outbox_topic | CHECK | outbox | topic | - | - | INV-TX-002 | CHECK (= 'reminder'); the inspection_request topic is deleted with the wire (C01 FLAG-17). |
| ck_outbox_status | CHECK | outbox | status | - | - | INV-TX-002 | IN (pending, sent, failed, dead); APPLIED / DUPLICATE_IGNORED / STALE_REJECTED are display labels only (C02 V1-FIX-3). |
| pk_audit_log | PK | audit_log | id | - | - | INV-AUDIT-001 | bigserial key (09:144). |
| fk_audit_log_property | FK | audit_log | property_id | property.property_id | D | INV-AUDIT-001, FR8 | Nullable property scope on the audit row (09:146). |

### 2.2 Trigger, privilege, and structural enforcement

These cannot be a plain PK/FK/UNIQUE/CHECK/EXCLUDE, so they are listed apart.
Each is a `Design assignment:` in V2-09 and must be recorded here when built.

| Mechanism | Object | What it enforces | Inv ref | Sources |
|---|---|---|---|---|
| BEFORE UPDATE/DELETE trigger that RAISEs, plus REVOKE UPDATE/DELETE and TRUNCATE | audit_log | audit_log accepts INSERT and SELECT only | INV-AUDIT-001 | V2-09:266-271; C02:245 (ships in migration 006) |
| INSERT-only policy (same trigger/REVOKE pattern as audit_log) | occupancy_history | history rows are never updated or deleted; corrections are new rows | INV-HIST-002 | V2-09:111; C08 Table A |
| BEFORE UPDATE guard on closed rows (or column-level privileges) | tenancy | a closed tenancy changes only its closing bound | INV-HIST-001 | V2-09:104 (no trigger named in the sources; by design) |
| REVOKE UPDATE/DELETE, or a BEFORE trigger, over posted money | bill, bill_item, utility_allocation, payment | posted rows are INSERT-only; corrections are reversal rows | INV-IMMUT-001 | V2-09:182 (by design) |
| No delete path in the app plus ON DELETE RESTRICT (policy D) | condition_record, repair, maintenance_task | condition and repair history is never deleted | INV-HIST-003 | V2-09:118; C01 OD-5 |
| Derived views with no stored balance or status column | v_bill_paid, v_tenant_balance, v_repair_history | statuses and balances are computed on read | INV-DERIV-001 | V2-09:173; C01 1.5, CV1-04 |
| Extension creation, migration 001 | btree_gist | the gist opclass for bigint equality used by the three EXCLUDEs | INV-OCC-002 | C02 section 4.1; without it migration 003 fails at CREATE |

### 2.3 Open and not-adopted entries

| Entry | Status | Why it is not in 2.1 | Sources |
|---|---|---|---|
| `uq_allocation_rule_name_method` UNIQUE (rule_name, method) | OPEN | The 08 form (08:52) is not carried into the C01 DBML shape; rule-selection uniqueness is a runtime fail-closed check today (INV-ALLOC-005 candidate) | C02 D-17, C01 FLAG-10, C08 Table B BR-UTIL-15 |
| `CREATE EXTENSION citext` for app_user.email | [GAP] | Migration 001 carries exactly one statement, btree_gist; the citext extension has no migration on file | C01 DBML T-app_user, C02 3.2 |
| Capacity count check on room / bed | NOT A CONSTRAINT, by rule | Cross-row aggregate; a capacity CHECK is explicitly ruled out, so the count lives in the booking transaction | V2-09:58, V2-09:320 |
| Cross-level overlap (room and unit counts) | NOT A CONSTRAINT, by rule | Only per-level EXCLUDE ships; capacity counts, restriction blocks, and cross-level overlap are booking-tx checks | C02:209, C02:313 |
| Inbox, space_seq, services, service_nonce, HMAC columns | RETIRED | Deleted with the wire; no inbox.event_id PK remains, idempotency is the billing UNIQUEs | C01 1.4, C08 Table C |

---

## 3. Index plan

Sources: C01 FLAG-19 (the catalog owns the final index list, union of the 08 and
09 families per C02 D-31), C02 sections 3.3-3.4 and 3.7 (per-table index notes),
C02 section 6 (the query each index must serve).

Rows marked `constraint` are backed by a unique constraint from section 2.1, so
the index exists automatically; they are listed because their query purpose is
load-bearing.

| Table | Columns | Type | Purpose | Query supported |
|---|---|---|---|---|
| tenancy | (bed_space_id, stay) WHERE bed_space_id IS NOT NULL | GiST partial (btree_gist) | Backs ex_no_overlap_bed; overlap rejected at COMMIT | Q4b, API-OVL-1, A4 |
| tenancy | (room_id, stay) WHERE room_id IS NOT NULL | GiST partial | Backs ex_no_overlap_room | booking overlap, cross-level probe |
| tenancy | (unit_id, stay) WHERE unit_id IS NOT NULL | GiST partial | Backs ex_no_overlap_unit | booking overlap |
| tenancy | (tenant_id, status) | btree | One tenant's rows with the active filter | Q4a |
| tenancy | (room_id) | btree | Occupancy count per room | Q1a, Q1b |
| tenancy | (bed_space_id) | btree | Bed-path occupancy lookup | Q1a (seed uses the bed path) |
| room | (unit_id) | btree | Unit to rooms walk | Q1a, Q1b |
| room | (unit_id, room_label) | unique btree (constraint) | Natural key inside a unit | space CRUD |
| bed_space | (room_id) | btree | Room to beds walk | Q1a bed-path join |
| bed_space | (room_id, space_label) | unique btree (constraint) | Natural key inside a room | space CRUD |
| rental_unit | (property_id) | btree | Property to units walk | FR8 property scope, seed load |
| billing_cycle | (property_id, period_start) | unique btree (constraint) | One cycle per property per period | A3 double-run guard |
| bill | (cycle_id, tenancy_id) | unique btree (constraint) | One bill per cycle per tenancy | Q3, A3 |
| bill | (tenancy_id) | btree | Statements for one tenancy | v_tenant_balance, statement screen |
| bill_item | (bill_id, item_key) | unique btree (constraint) | One line per key on a bill | Q3, A3 |
| bill_item | (allocation_id) WHERE allocation_id IS NOT NULL | btree partial | Trace a statement line back to its share | U-A2, A2 rule-per-line |
| payment | (bill_id) | btree | Payments for one bill, the FOR UPDATE path | Q5, A3 replay |
| utility_charge | (cycle_id) | btree | Charge list for the billing run | Q2, billing transaction |
| utility_allocation | (charge_id, tenancy_id) | unique btree (constraint) | One share per charge per tenancy | Q3, A3 |
| utility_allocation | (tenancy_id) | btree | Shares for one tenancy | U-A2, statement build |
| occupancy_history | (tenancy_id, recorded_at) | btree | History for one tenancy in time order | Q4a, A5 move-out trail |
| audit_log | (created_at) | btree | Time-ordered audit read | Q6 |
| audit_log | (target_type, target_id) | btree | Audit rows for one target row | Q6, Q9 |
| audit_log | (actor_type, actor_id) | btree | Actor trail | audit review, FR8 |
| audit_log | (property_id) | btree | Per-property audit slice | FR8 RBAC scope |
| sessions | (expires_at) | btree | Expiry sweep | session cleanup |
| sessions | (user_id) WHERE revoked_at IS NULL | btree partial | Live session lookup per user | logout-everywhere probe |
| outbox | (status, next_attempt_at) | btree | Worker polls pending rows due now | INV-TX-002, UAT-09 |
| inspection | (tenancy_id) | btree | Inspections for one tenancy | A5, move-out trigger |
| condition_record | (asset_id, recorded_at) | btree | Baseline and final rows for one asset | INV-DMG-001, UAT-12 |
| damage_report | (asset_id, issue_category_id, reported_at) | btree | Recurring detection, 3+ in 6 months | Q10, PROP:129 |
| repair | (report_id) | btree | Repairs behind one report | v_repair_history |
| verified_charge | (inspection_id, tenancy_id) | unique btree (constraint) | One charge per inspection per tenancy | Q8 |
| property_asset | (unit_id, room_id) | btree | Assets of a space | care screens, baseline gate |
| maintenance_schedule | (asset_id) | btree | Schedules for one asset | maintenance screen |
| maintenance_task | (due_date) WHERE status = 'pending' | btree partial | Overdue is derived, so only pending rows matter | overdue probe, PROP:147 |
| tenant | (contact_email) WHERE contact_email IS NOT NULL | unique btree partial (constraint) | UQ when present | OD-12 contact rule |
| app_user | (email) | unique citext btree (constraint) | Login identifier lookup | auth |

---

## 4. Enforcement map: DB-enforced vs service-enforced vs test-only

Sources: V2-09 section 3.1 (the three layers and the placement rule), V2-09
section 3.2 (per-invariant map), V2-09 section 3.3 (what cannot be
DB-enforced), C08 section 2.2 (fused status per invariant).

Placement rule, quoted in substance from V2-09:283: if a rule can be expressed
as a constraint, it lives in the DB even when the service also checks it, and
every invariant keeps at least one executable test regardless of layer.

| Invariant | DB-enforced (this catalog) | Service-enforced | Test evidence | Fused status (C08) |
|---|---|---|---|---|
| INV-OCC-001 | ck_room_capacity only; no count CHECK | Booking tx counts active stays vs capacity | API-CAP-1/2/3, Q1b | Kept |
| INV-OCC-002 | ex_no_overlap_bed, ex_no_overlap_room, ex_no_overlap_unit, btree_gist in 001 | none needed | API-OVL-1/2, Q4b | Kept unchanged |
| INV-OCC-003 | ck_room_restriction_state, ck_bed_space_restriction_state | Ingest tx flips the state; booking tx joins it | API-RES-1/2/3, U-VAC-2 | Kept; BR-INT-05 internal, BR-RES-04 stale rule becomes row locks |
| INV-OCC-004 | none | Booking tx check plus lock; lock order still open (OQ8) | API-CAP-3 | Kept; OQ8 open |
| INV-TEN-001 | ck_tenancy_one_level | none | constraint probe (AC-2) | Kept |
| INV-TEN-002 | the three EXCLUDEs catch the overlap | Transfer tx closes old then opens new | API-TRF-1/2 | Kept |
| INV-HIST-001 | BEFORE UPDATE guard on closed rows (design, 2.2) | Close-then-open discipline | API-TRF-1 byte-identical assert | Kept; guard added by design |
| INV-HIST-002 | ck_occupancy_history_event, ck_occupancy_history_tenancy_scope, INSERT-only trigger (2.2) | Append one row per state change | Q4a, Q4b, Q6 | Kept |
| INV-HIST-003 | ON DELETE RESTRICT policy D, no delete path | Append-only writes in the care module | care suite, still to author | Kept; DC test gap carries over (C08 COR-08) |
| INV-MONEY-001 | NUMERIC(12,2) columns plus every ck_*_amount | Integer centavos in code, conversion only at the DB boundary | U-A1, U-A2, A2-SQL-01 | Kept |
| INV-MONEY-002 | none; the DB holds output only | Billing-core Largest Remainder function with a postcondition | U-REM-1/2/3, U-TIE | Kept |
| INV-ALLOC-001 | ck_utility_charge_amount as the anchor; group-sum is not declarative | Billing tx asserts SUM(allocations) = charge or ROLLBACK | U-ZVAR-1, Q2 | Kept; C4 open (C08 COR-03) |
| INV-ALLOC-002 | fk_utility_allocation_rule NOT NULL, ck_utility_allocation_occupants, ck_utility_allocation_fixed_pct | Store rule and snapshot on every row | U-A2 rule-per-line | Kept |
| INV-ALLOC-003 | ck_utility_charge_scope, ck_utility_charge_room_iff, ck_allocation_rule_room_based | Scope-parameterized denominators, pre-insert asserts | U-SCOPE-1 | Kept |
| INV-ALLOC-004 | none | Zero guard in the billing engine; never divides | U-VAC-1/2 | Kept but C4 open |
| INV-DERIV-001 | Views and the absence of a stored balance or total column | none on the read path | U-STATE-1, Q5 | Kept |
| INV-IMMUT-001 | REVOKE/trigger over posted rows (2.2), ck_bill_item_amount | Service never updates posted rows | reversal test plus a direct UPDATE probe | Kept |
| INV-IDEM-001 | uq_bill_cycle_tenancy, uq_bill_item_key, uq_utility_allocation_charge_tenancy, uq_payment_transaction_reference, uq_billing_cycle_run_key, uq_billing_cycle_property_period | Cycle FOR UPDATE plus API Idempotency-Key exit | U-DUP-1/2, Q3 | Kept; now the sole dedup layer (inbox retired) |
| INV-INT-001 | none | none | review plus contract tests | RETIRED by fusion (C08 Table A) |
| INV-INT-002 | none | none | review and scan | RETIRED; the single schema is the design |
| INV-INT-003 | uq_verified_charge_inspection_tenancy, ck_verified_charge_classification, uq_bill_item_verified_charge, fk_* provenance columns | Verification gate and evidence check in the care module | API-MO-2/3, Q7, Q8 | REMAP to internal FK provenance; folded into INV-DMG-002 |
| INV-INT-004 | none; the inbox PK is deleted | Same-key idempotent re-handle with zero new writes | Q3, U-DUP-1/2 | RETIRED; replaced by INV-IDEM-001 |
| INV-INT-005 | none; space_seq is deleted | SELECT ... FOR UPDATE on the space row serializes writes | API-RES-1/2 | RETIRED; clearance rule folded into INV-OCC-003 |
| INV-DMG-001 | fk_condition_record_tenancy, ck_damage_report_classification | Baseline comparison at move-out; a report that cannot point at a baseline stays undetermined | UAT-12, DC-UNIT-04 (proposed) | Kept; baseline becomes FK columns |
| INV-DMG-002 | ck_damage_report_status, ck_damage_report_classification, ck_verified_charge_classification, fk_verified_charge_verified_by NOT NULL | Damage state machine: legal transitions only, verification before charge | DC-UNIT-02/03 (proposed), UAT-11 | Kept; primary charge gate |
| INV-TX-001 | none | Explicit transaction boundaries; never hold a tx across HTTP | U-ZVAR-1, U-FIX-2, Q5 | Kept |
| INV-TX-002 | uq_outbox_event_key, ck_outbox_topic, ck_outbox_status | Worker sends only after COMMIT | UAT-09 | Kept for notifications only |
| INV-AUDIT-001 | BEFORE UPDATE/DELETE trigger plus REVOKE (2.2) | Audit row commits in the same tx as the mutation | Q6, UAT-08 | Kept |

What cannot be DB-enforced, and why (V2-09 section 3.3):

- Cross-row aggregates: capacity counts, zero-variance group sums, derived
  balances as writes. A Postgres CHECK cannot reference other rows.
- Concurrency and transaction scope: the last-slot race, the ACID billing
  batch, post-commit delivery. These are proven by two-session tests.
- Determinism: the Largest Remainder tiebreak is a code ordering property.
- Cross-system topology: INV-INT-001 and INV-INT-002 are retired by fusion
  (C08 Table A); nothing DB-provable replaces them.
- Historical semantics: pre-existing damage exclusion depends on condition
  history meaning across tenancies, not on a relational predicate.
- Process timing: outbox-only HTTP is a call-graph property.

---

## 5. Verification checklist

Sources: C02 section 6 (verify SQL and expected results), C02 section 12
(build acceptance), C08 section 1.4 (A1-A6 anchors unchanged), V2-09 section 4
(merge-gate evidence rule).

Evidence rule: the observed output is the evidence, not an exit code (V2-09:331).
Runner is `db:verify` on the direct, unpooled connection (C02 6.0). Raw output
is saved before every rehearsal.

- [ ] `btree_gist` present: `\dx` shows btree_gist after migration 001 (C02 AC-2).
- [ ] Constraint probe after 003, expected one row for ck_tenancy_one_level and
      three rows for the EXCLUDEs (C02 AC-2, C02 3.4):

```sql
SELECT conname, contype
FROM pg_constraint
WHERE conrelid = 'tenancy'::regclass
ORDER BY contype, conname;
```

- [ ] Q1a exact: three rows for U-1205, 4/4, 1/1, 1/1, unit total 6.
- [ ] Q1b zero rows: no room over capacity.
- [ ] Q2 zero rows: every charge sums exactly to its allocations.
- [ ] Q3 zero rows: no duplicate (bill_id, item_key) and no duplicate
      (charge_id, tenancy_id).
- [ ] Q4a exact: 2 or more rows for the moved tenant, exactly one open.
- [ ] Q4b zero rows: no same-tenant overlap.
- [ ] Q5 exact: both payments recorded, bill paid 5550.00, balance 0.00, the
      second session demonstrably waited; rollback variant leaves one payment.
- [ ] Q6 exact: exactly one damage item on the final statement; audit order
      RESTRICT then CLEAR; UPDATE or DELETE on audit_log raises; TRUNCATE is
      revoked.
- [ ] Q7 zero rows: every verified charge is tenant-caused, performed, with
      verifier and timestamp.
- [ ] Q8 zero rows: one charge per inspection per tenancy, one line per charge.
- [ ] Q9 zero rows: every restricted space has an open restrict audit row with
      no later clear.
- [ ] Q10 informational: recurring assets flagged, or zero rows if the demo
      seeds no recurring scenario.
- [ ] Q11 zero rows: no orphan FKs across the care tables and
      bill_item.verified_charge_id.
- [ ] Money gates exact: 1100.00 / 1400.00 / 500.00 and statement 5550.00
      (C02 5.2; A1 and A2 anchors unchanged per C08 1.4).
- [ ] Unit companions green: U-A1, U-A2, U-REM-1/2/3, U-TIE, U-VAC-1/2,
      U-MID-1/2, U-FIX-1/2/3, U-DUP-1/2, U-ZVAR-1, U-SCOPE-1, U-STATE-1.
- [ ] A1-A6 exit map intact: A1 = U-A1 + Q1a; A2 = U-A2; A3 = U-DUP-1 + Q3;
      A4 = CAP-1 + OVL-1 + Q1b; A5 = MO-1/2 + RES-1/2 + Q6; A6 = U-ZVAR-1 + Q2.
- [ ] Design-trigger probes: direct UPDATE on a posted bill row fails; UPDATE
      or DELETE on occupancy_history raises (these ship with 2.2, so they are
      asserted only after the triggers exist).
- [ ] This file's own count script prints the expected line (section 6).

---

## 6. Count script

Counts are computed by script, never eyeballed. Run against this file:

```powershell
$m = Get-Content -Raw .\constraints-index.md
$sec = ($m -split '## 2\. Constraint catalog')[1] -split '## 3\. Index plan'
$catalog = ([regex]::Matches($sec[0], '(?m)^\| (pk|fk|uq|ck|ex)_')).Count
$mech = ([regex]::Matches($sec[0], '(?m)^\| (BEFORE|INSERT-only|REVOKE|No delete|Derived|Extension)')).Count
$idx = ([regex]::Matches($m, '(?m)^\| \w+ \| \([^)]*\)')).Count
"catalog=$catalog mechanisms=$mech index_rows=$idx"
```

Expected output for v0.1: `catalog=168 mechanisms=7 index_rows=38`. The catalog
count is the number reported in the pull request description. Non-ASCII
characters plus em dashes must both count 0:

```powershell
$m = Get-Content -Raw .\constraints-index.md
($m.ToCharArray() | Where-Object { [int]$_ -gt 127 }).Count   # expect 0
([regex]::Matches($m, [char]0x2014)).Count                    # expect 0
```

Any edit that adds or removes a catalog row, a mechanism row, or an index row
must update the reported count in the same edit.

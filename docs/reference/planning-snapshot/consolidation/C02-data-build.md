# C02 - Data Build Spec v2: Merged Migrations, Seeds, Verify, and Gates (Fused Lintel, One PostgreSQL 16 Database)

Writer: C02 data-build writer, consolidation swarm. Date: 2026-10-03.
Status: planning only; nothing is built. Updated 2026-10-02 (fix wave): care actor FKs to C01 uuid types; condition_record.tenancy_id added; views rewritten to SUM(bill_item.amount); outbox topic reminder-only; seeds rebased (T-0001, PROP-001, exclusive-end cycle, 09 rate shape, CHECK classification). Updated 2026-10-03 (RV fix pass): stale-409 sentence replaced with state-precondition semantics (C03:273-275); v_tenant_balance wording aligned with C01:741; source_event_id marked internal-only provenance. This file is the data-build spec of record for the fused product (Lintel: one application, one PostgreSQL 16 database, one UI). Branch-A planning is kept as record and is superseded where it disagrees with the fused decision: `DBMS-MERGED-PROJECT-BLUEPRINT/06-wp-data-build.md` (B06), the rest of that folder, and `DBMS-MERGED-PROJECT-BLUEPRINT-V2/`. C01 (`C01-fused-schema.md`) is written in parallel; C02 does not depend on it. Every point where C02 must adopt a C01 ruling carries a `C01-FLAG-n` id and is consolidated in section 10.

## Source key

| Key | File |
|---|---|
| 04 | `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md` |
| 08 | `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` |
| 09 | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| 11 | `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` |
| 12 | `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md` |
| 15 | `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` |
| PROP | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| JOINT | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| B06 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/06-wp-data-build.md` |
| V1 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/V1-source-fidelity.md` |
| V2-03 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| V2-09 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` |
| V2-14 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/14-nfr-spec.md` |
| FDB | `DBMS/Project/04-Joint-Project/db/README.md` |
| FAG | `DBMS/Project/04-Joint-Project/AGENTS.md` |

Reading rules used throughout:
- `[INF]` marks a statement this writer inferred or designed; no source line states it.
- `C01-FLAG-n` marks a decision owned by C01; the text states the C02 working assumption so the build can proceed only after C01 confirms or overrides.
- `V1-FIX-n` marks a source-fidelity correction applied inline; full table in section 11.
- `D-nn` marks a disagreement register item; full register in section 9.
- Line numbers refer to the files as read on 2026-10-03.

Probed facts used below (read-only probes, 2026-10-03):
- No `CREATE TABLE` statement exists anywhere under `DBMS/Project/` (searched .md, .sql, .yaml). The RENTRACK DDL is prose plus excerpts in 08/09/11; the DORMCARE side has no DDL at all.
- No care-entity identifier (`property_asset`, `condition_record`, `damage_report`, `maintenance_schedule`) appears in any `DBMS/Project/` markdown; care design is prose only (PROP slide 11, JOINT section 9).
- No `1205-split.json` exists anywhere in the workspace.
- The consolidation folder was empty at write time; C01 has not landed.

---

## 1. Scope and authority

### 1.1 In scope

1. The merged migration plan 001-00N for the single fused database: order, contents, dependencies, rollback.
2. The duplicate and overlap resolution between the former two schemas (RENTRACK DDL and DORMCARE entity list).
3. btree_gist, EXCLUDE, and DATERANGE specifics placed in the correct migrations, with the V1 fixes applied.
4. Seeds for the fused demo that preserve the golden numbers (1100.00 / 1400.00 / 500.00, statement 5550.00) and the seed row counts, plus the care-module demo rows.
5. The verify-SQL set (legacy Q1-Q6 plus fused care probes) with expected results.
6. Drizzle workflow policy: generate vs migrate vs push, and the unpooled (direct) rule.
7. Reset, dump, warm, and freeze gates before demos.
8. The disagreement register for 08 vs 09 vs 11.

### 1.2 Out of scope

- Field-level fused schema decisions: C01 owns the final column set. C02 names the working assumptions and flags them.
- API contract, event names, and wire behavior: a contracts workstream owns those; C02 only marks where their deletion or retention changes the data build.
- Application code, UI, and presentation content.
- Actual scaffold or SQL execution. Every command in this file is a planned command, not a run result.

### 1.3 Authority chain for the data build

1. Professor instruction and rubric (nothing outranks the grader).
2. Accepted ADRs in `docs/decisions/` (Phase 1, none exist yet; FAG:25-28).
3. Fused schema + data dictionary frozen by C01 and the Phase 1 freeze.
4. This file for build order, seed numbers, and verify expectations.
5. B06 and V2 as record only.

`FAG:8-11` states the topology: one application, one PostgreSQL database, one UI; planning documents that describe two applications joined by REST are inputs, not the target. `FDB:3-9` states the database target: ordered migrations 001 onward, immutable once applied, each carrying its reverse statement in the header; a Drizzle schema mirror; deterministic seeds with row-count assertions; verification SQL; one schema serving both the rental and billing module and the property care module, joined by real foreign keys.

### 1.4 What changes from B06

| Change | B06 position | C02 position | Reason |
|---|---|---|---|
| Schema count | RENTRACK 001-006; DORMCARE set "not found" (B06:44, B06:518) | One fused chain 001-010 covering both modules | Fused decision (FAG:8-11, FDB:3-9) |
| Cross-system tables | inbox + space_seq + HMAC ordering shipped in 005 | Deleted; restriction and charge writes are same-DB transactions | Fusion removes the wire (V2-03:231); C01-FLAG-17 |
| EXCLUDE placement | Correct in B06; wrong in BP report 11 (V1:129) | 003, never 001; V1-FIX-1 applied | 08:9, 08:11 |
| Cycle UQ | B06 records the conflict but the BP build WBS carried the wrong UQ (V1:130) | UQ (property_id, period_start); V1-FIX-2 applied | 09:63, 11:17 |
| Stored statuses | Correct in B06, wrong in BP report 11 (V1:131) | 09:150 / 09:152 stored sets; labels display-only; V1-FIX-3 applied | 09:160 R6 |
| Settlement "truncation" | B06 F17 treated 11:17 as tool-truncated | Phantom defect removed; 11:17 is complete as shorthand; V1-FIX-5 applied | V1:87 |
| Seeds | seed_unit1205 + seed_demo_sec13 | Same names and golden numbers; sec13 extended with the care-module rows; optional third seed only if C01/C03 splits it | section 5 |

---

## 2. Fusion deltas and duplicate/overlap resolution between the former two schemas

### 2.1 The two former schemas as inputs

RENTRACK (graded): 16 entities at 08:31-61, expanded in 09, migrations 001-006 at 11:7-19. It carries the only actual DDL on file (08:86-97 excerpts).

DORMCARE (graded): 14 entities at PROP:154-169, cross-listed at JOINT:217-234. No DDL, no column list, no migration set exists on file (probe above; B06:518 records the same gap). C02 therefore proposes the care DDL as [INF], anchored to the proposal text, and flags it for C01 ratification (C01-FLAG-11).

### 2.2 Entity folding table: DORMCARE 14 entities to fused homes

| DORMCARE entity (PROP:154-169) | Fused home | Disposition |
|---|---|---|
| Property Reference | `property` (002) | Fold: one property table; the reference entity disappears |
| Unit / Room Reference | `rental_unit`, `room`, `bed_space` (002) | Fold: care rows reference these by real FK, not scalar codes [INF per FDB:8 "joined by real foreign keys"; the scalar-ref rule was the two-system fence] |
| Property Asset | new `property_asset` (007) | New table [INF]; registered assets such as beds, cabinets, doors, AC units (PROP:47) |
| Condition Record | new `condition_record` (008) | New table [INF]; asset condition snapshots at points in time (PROP:159) |
| Damage Report | new `damage_report` (009) | New table [INF]; REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (JOINT:139) |
| Inspection | new `inspection` (008) | New table [INF]; move-in and move-out records (PROP:161, JOINT:156-164) |
| Repair | new `repair` (009) | New table [INF]; action and cost per report (PROP:162) |
| Maintenance Schedule | new `maintenance_schedule` (010) | New table [INF]; recurring schedules per asset (PROP:163) |
| Maintenance Task | new `maintenance_task` (010) | New table [INF]; auto-generated tasks with due dates (PROP:164) |
| Issue Category | new `issue_category` (007) | New lookup table [INF]; plumbing, electrical, etc. (PROP:165) |
| Damage Classification | CHECK or lookup, C01-FLAG-14 | Four values: normal wear, existing damage, tenant-caused, undetermined (PROP:80-84, JOINT:149-154) |
| Verified Charge | new `verified_charge` (009) + `bill_item` link | Table plus FK link; C01-FLAG-12, [INF] per V2-09:212 |
| Restriction / Clearance | `room.restriction_state` + `bed_space.restriction_state` (002) + `occupancy_history` restrict/clear events (004) | State on the shared space tables; optional restriction record table is C01-FLAG-13; one stored state with history, two transitions (V2 glossary C10) |
| Repair History | view over `repair` per asset, C01-FLAG-11 | Not a base table [INF]; append-only repair rows already preserve history (PROP:47) |

### 2.3 Duplicate and overlap resolution list

1. Property: DORMCARE "Property Reference" duplicates RENTRACK `property`. Resolution: one table (002); care tables FK it where needed (they mostly FK unit/room instead).
2. Unit, room, bed references: DORMCARE "Unit / Room Reference" duplicates the RENTRACK hierarchy. Resolution: care tables use real BIGINT FKs to `rental_unit`, `room`, `bed_space`; no scalar code duplicates for internal joins. Scalar codes stay only as human-facing unique codes on the rows themselves. [INF per FDB:8; the scalar-only rule at READINESS:13 was the two-system fence]
3. Beds as occupancy units vs beds as assets: `bed_space` remains the occupancy row. A physical bed may additionally be registered as a `property_asset` row of type bed attached to the room; the two are not merged. C01-FLAG-11.
4. Restriction and clearance: one stored restriction state on `room` / `bed_space` plus append-only `occupancy_history` events (restrict, clear). The two integration events (space-restrictions, space-clearances) dissolve into same-DB transitions; if a contract keeps event names, they are internal notifications only. V2 glossary C10: one stored record with a released end state, two distinct transitions. C01-FLAG-13.
5. Verified charge vs bill item: `verified_charge` holds the care-side verification facts (inspection, amount, classification, verifier, verified_at); the billing side appends exactly one `bill_item` of kind damage with an FK to it. The old per-item idempotency (inbox event_id) is replaced by the FK plus UQ (bill_id, item_key) and a same-DB transaction. C01-FLAG-12.
6. Damage classification: the four-value set (PROP:80-84) either remains a CHECK on `damage_report` or becomes a lookup table; the existing enum convention is TEXT + CHECK (08:5, 09:5), so CHECK is the default. C01-FLAG-14.
7. Issue category: no RENTRACK counterpart; new lookup table because the list is open-ended ("plumbing, electrical, etc.", PROP:165). [INF]
8. Audit and sessions: one `audit_log` and one `sessions` table serve both modules; care writes carry the same actor model (FAG:36-38, 09:144-146).
9. Idempotency: `inbox`, `space_seq`, and service nonces are deleted with the wire. Billing keeps its hard UQs (08:93-96); care keeps one-verified-charge-per-inspection-per-tenancy. C01-FLAG-17.
10. Occupancy history: the `occupancy_history` event enum already includes restrict and clear (08:61, 09:124); care flows append to the same table. No second history table.
11. Common areas: DORMCARE assets attach to "unit, bedroom, or common area" (PROP:47); the three-grain hierarchy has no common-area row, and 09 drops the `common` room kind (08:35 vs 09:39). Working assumption: `property_asset.unit_id NOT NULL` plus nullable `room_id`, where NULL means a unit-level or common-area asset. C01-FLAG-15.

### 2.4 Module write ownership (single DB, single writer per table)

| Table group | Writer | Evidence |
|---|---|---|
| property, rental_unit, room, bed_space (config) | rental/admin module | 09:31-43 |
| tenant, tenancy, rental_rate | rental module (booking tx) | 09:47-57 |
| billing tables, views | billing run and payment endpoint | 12:37-51 |
| occupancy_history | both, event-scoped: rental writes assign/transfer/move_out; care writes restrict/clear | 08:61, 09:128 |
| restriction_state triple on room/bed | care module only | 09:23, 09:39-43 |
| care tables (asset, condition, inspection, damage, repair, schedules, tasks, verified charge) | care module | V2-03:98 |
| audit_log | append-only, written in the writer's tx | 09:146 |
| sessions, app_user, user_property_access | auth module | 09:134-142 |

Split rationale: V2-03:98 keeps the ownership split (rental owns tenancy, dates, identity, availability flag, money; care owns assets, condition, classification, repairs, schedules, restriction truth); V2-03:231 replaces the cross-system fence with same-DB transaction boundaries. [INF: the matrix above is the C02 rendering of that split]

### 2.5 Fused care DDL [INF] and its C01 dependency

No care DDL exists on file. C02 proposes the object inventory (tables named in section 3, migrations 007-010) with these guard rules from the sources:
- Damage classification gating: only tenant-caused damage may become chargeable, and only after the authorized verification step records verified_by and verified_at (V2-09:235, V2-09:243, PROP:83, JOINT:153).
- Existing damage is defined only as a condition recorded before the current tenancy and is never charged (V2-09:235).
- Condition and repair history is append-only; no delete or overwrite (PROP:47, JOINT:133, V2-09:114-117).
- Recurring detection is a query, not a table: same asset plus issue category reported 3 or more times within 6 months flags the asset (PROP:129).
- Preventive maintenance: schedule rows generate task rows with due dates; overdue is derived from due_date vs now (PROP:145-148). [INF]
- Photo evidence is optional (PROP:68); store as attachment references on condition/damage rows if the contract carries them, else omit. C01-FLAG-11. [INF]

---

## 3. Merged migration plan 001-00N

### 3.1 Canonical order and dependencies

Recommended fused chain (N = 10). This keeps the historical 001-006 core numbering intact, replaces the wire infrastructure inside 005, and appends the care module at 007-010. Renumbering invariants are in 3.12.

| # | File | Contents | Depends on | Down position |
|---|---|---|---|---|
| 001 | `001_gist_first.sql` | btree_gist extension only | - | last |
| 002 | `002_hierarchy.sql` | property, rental_unit, room, bed_space (+ restriction triple) | 001 (file order only) | 9th |
| 003 | `003_tenancy_ranges.sql` | tenant, rental_rate, tenancy, one-level CHECK, 3 EXCLUDEs | 001 (gist), 002 (FKs) | 8th |
| 004 | `004_billing.sql` | cycle, bill, bill_item, charge, rule, allocation, payment, settlement, history, views | 002, 003 | 7th |
| 005 | `005_sessions_outbox.sql` | app_user, user_property_access, sessions, outbox | none beyond file order | 6th |
| 006 | `006_audit.sql` | audit_log + append-only trigger + REVOKE | none (independent) | 5th |
| 007 | `007_care_assets.sql` | property_asset, issue_category, damage_classification (if lookup) [INF] | 002 (unit/room FKs) | 4th |
| 008 | `008_care_inspection.sql` | inspection, condition_record [INF] | 003 (tenancy), 005 (app_user), 007 (asset) | 3rd |
| 009 | `009_care_damage.sql` | damage_report, repair, verified_charge (+ bill_item link) [INF] | 004 (bill_item), 007, 008 | 2nd |
| 010 | `010_care_maintenance.sql` | maintenance_schedule, maintenance_task [INF] | 007 (asset) | 1st (drops first) |

Up: 001 -> 002 -> 003 -> 004 -> 005 -> 006 -> 007 -> 008 -> 009 -> 010.
Down: strict reverse, 010 -> ... -> 001, with 001 last because `DROP EXTENSION btree_gist` fails while the 003 EXCLUDE constraints exist (11:11).

Alternative numbering (recorded, not chosen): keep care at 007-010 but move auth/audit to the end so audit lands after every audited table (009 auth, 010 outbox, 011 audit). The invariant is the topological order, not the digits: 001 first; hierarchy before tenancy; tenancy before billing; hierarchy before care; billing before the verified-charge link; audit after the tables whose write paths it observes. C01/C03 freeze the digits once; after freeze, changes are new migrations (11:11 applied-file rule; FAG:86).

### 3.2 Migration 001: `001_gist_first.sql`

- Contents: exactly one statement, `CREATE EXTENSION IF NOT EXISTS btree_gist;`. No tables, no grants, no indexes (08:9, 11:11).
- Why: the three EXCLUDE constraints in 003 need the gist opclass for `bigint =` (tenancy space refs are BIGINT FKs); 003 fails at CREATE without it (11:7).
- V1-FIX-1 (applied): the bed-space EXCLUDE work does not belong in 001. BP report 11 B1-DB-01 misplaced it; 001 is extension-only and all three EXCLUDEs ship in 003 (V1:129, 08:11, 08:91, 11:15).
- Down: `DROP EXTENSION IF EXISTS btree_gist;`, valid only after 004-002 are down, so 001 goes last (11:11).
- Drizzle: hand-written SQL journaled first; apply on DATABASE_URL_DIRECT only, never pooled (11:11; section 7).
- Acceptance: after migrate, `\dx` shows btree_gist (11:11).

### 3.3 Migration 002: `002_hierarchy.sql`

Object list and the two shape candidates. Default = 09 names plus the 09 validator rulings (09:164); C01-FLAG-02 can override any name. Where 08 and 09 disagree, both forms are shown; the register id is in section 9.

- `property`: 08:31 form: property_code UQ, `name`, `address`, created_at. 09:31 form: property_name, address_line, city, created_at, updated_at. Sample drift: PROP-GUADALUPE-01 (11:23) vs PROP-001 (09:31) -> D-02, D-27.
- `rental_unit` (08:33 name; 09:33-35 heading "unit"): 08 form has unit_no, stored capacity, status. 09 form drops unit_no and status; capacity is derived as SUM(room.capacity) and never stored (09:33-35, validator 09:164). -> D-03, C01-FLAG-02/03.
- `room`: 08:35 room_no, room_type studio/bedroom/common, capacity INT CHECK > 0, has_ac, status. 09:39 room_label, room_kind studio/bedroom (no common), capacity smallint CHECK >= 1, has_ac, restriction_state/restricted_at/restriction_reason/last_dormcare_seq. -> D-04, D-06, D-36, C01-FLAG-02.
- `bed_space`: 08:37 bed_label, status, UQ(room_id, bed_label). 09:43 space_label, restriction triple, no capacity column ("one occupant by definition", 09:41). -> D-05, C01-FLAG-02.
- Restriction triple ships on both room and bed_space: `restriction_state` CHECK clear/restricted DEFAULT clear, `restricted_at`, `restriction_reason` (09:39-43, 09:23). `last_dormcare_seq` is DROPPED (no producer in a fused DB; RULED DROP per C01 FLAG-17). C01-FLAG-17.
- Keys and indexes: codes as TEXT UNIQUE NOT NULL (08:5); UQ (property_id, unit_no) / (unit_id, room_no) / (room_id, bed_label) in the 08 form, or the 09 equivalents with the renamed labels; index (property_id), (unit_id), (room_id, status) per 08:33-37. The 08 and 09 index lists differ -> D-31; the constraint catalog owns the final list (B06:489).
- Down: drop reverse intra-file: bed_space, room, rental_unit, property (11:13).

### 3.4 Migration 003: `003_tenancy_ranges.sql`

- `tenant`: 08:39 tenant_code T-001, full_name, contact TEXT. 09:49 tenant_code T-0001, contact_phone, contact_email nullable UQ-when-present. 11:23 seeds T-01..T-06. -> D-07, C01-FLAG-16.
- `rental_rate`: 08:41 amount, currency DEFAULT 'PHP' CHECK = 'PHP', effective DATERANGE NOT NULL CHECK NOT isempty, note. 09:55-57 property/space scope columns, monthly_rent, is_active versioning. OQ1 open (09:168). -> D-08, C01-FLAG-03.
- `tenancy`: shared core (both sides agree): tenancy_code UQ, tenant_id FK, rate_id FK, one-level space refs (unit_id / room_id / bed_space_id, nullable, exactly one non-null), stay DATERANGE NOT NULL, created_at. Divergences: 08:43 status active/ended/reserved, `deposit`, `expected_move_out`; 09:53 status active/ended/cancelled, `deposit_amount`, `closed_at`, no reserved, no expected_move_out. -> D-09, D-10, C01-FLAG-04.
- Gap found in the 09 ruling: `expected_move_out` drives move-out inspection requests and reminders (JOINT:60, JOINT:208; 01-PRD cited in B06:19), but the 09 tenancy shape has no column for it. C02 rule: the frozen schema must place it (tenancy column is the simplest) or the reminder and inspection-trigger flows lose their clock. [INF] -> C01-FLAG-04.
- Constraints in this migration, exactly as agreed on both sides:
  - `tenancy_one_level CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1)` (08:90, 11:15).
  - `CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay))` (08:43).
  - Three partial EXCLUDEs: `no_overlap_bed` (08:91 full text), plus room-path and unit-path equivalents. The room/unit constraint names are not on file (B06:263); default names `no_overlap_room`, `no_overlap_unit` [INF], recorded in the constraint catalog (B06:489). V1-FIX-1 restated: all three live here, never in 001.
- Indexes: GiST (bed_space_id, stay) plus room/unit variants; btree (status, tenant_id, room_id, bed_space_id) per 08:43; 09:53 lists GiST (room_id, stay), (unit_id, stay) and btree (tenant_id, status). -> D-31.
- Behavioral rules attached (not constraints): per-level double-book rejected at COMMIT (A4); cross-level overlap, capacity counts, and restriction blocks stay booking-tx checks (08:43, 11:15).
- Down: drop tenancy, rental_rate, tenant, only after 004 is down (11:15).
- Verify probe: Q4b zero rows plus `pg_constraint` shows the one-level CHECK and three EXCLUDEs (11:15).

### 3.5 Migration 004: `004_billing.sql`

Creation order inside the file is fixed: cycle -> bill -> payment/bill_item -> charge + rule -> allocation -> settlement -> history -> views last (11:7, 11:17).

- `billing_cycle`: 08:45 cycle_code UQ, period_start/period_end DATE CHECK start <= end, status open/locked/posted DEFAULT open, locked_at. 09:63 property_id FK, billing_date, due_date (CK due >= billing), status open/posted DEFAULT open, run_idempotency_key TEXT UQ, posted_at, UQ (property_id, period_start). -> D-11, C01-FLAG-05. V1-FIX-2 (applied): the cycle UQ is (property_id, period_start), never "unitCode + yearMonth" (V1:130, 09:63, 11:17). Period semantics: period_start inclusive, period_end exclusive (09:21); 08's `CHECK start <= end` permits an empty range, so the fused CHECK is `start < end` [INF]. -> D-25.
- `bill`: 08:47 total_due stored, due_date, UQ (cycle_id, tenancy_id). 09:67 totals derived (never typed), bill_number UQ, kind regular/final, issue_date, due_date, UQ (cycle_id, tenancy_id). -> D-12, C01-FLAG-07.
- `bill_item`: 08:49 item_key examples `rent`, `util:CHG-EL-COMMON`, `verified:INSP-09-114`, `prev-balance`; amount CHECK >= 0; UQ (cycle_id, tenancy_id, item_key). 09:71 item_key `rent` | `util:<charge_id>` | `damage:<inspectionId>` | `adj:<n>`; kind CHECK rent/utility/damage/adjustment; amount CHECK amount <> 0 AND (kind = adjustment OR amount > 0); allocation_id FK nullable with CK kind=utility iff set; source_event_id (kept as internal provenance only per C01 CV1-07; its 09 inbox-ref purpose retires with the wire); UQ (bill_id, item_key). -> D-13, D-14, D-15, C01-FLAG-06/09. The 09 list drops the `prev-balance` key while carry-over balances remain required (04:26, 12:47, 11:25): the frozen key set must restore an explicit carry-over key. [INF] -> C01-FLAG-06.
- `utility_charge`: 08:51 charge_code UQ, cycle_id FK, unit_id FK, room_id FK NULL, scope CHECK unit/room/individual, total, description, guard (scope='room') iff room_id set. 09:75 renames total to amount, adds utility_type CHECK electricity/water/internet/aircon/damage/other, created_by FK app_user NULL; CK scope=room iff room_id set; amount > 0. -> D-16, C01-FLAG-10.
- `allocation_rule`: 08:52 rule_name, method CHECK included/equal/room_based/occupancy_day/fixed, params JSONB DEFAULT '{}', UQ (rule_name, method). 09:79 adds property_id, unit_id nullable, scope, utility_type nullable, is_active, CK method <> room_based OR scope = room. -> D-17, C01-FLAG-10; OQ2 open (09:168).
- `utility_allocation`: 08:53 inputs JSONB snapshot, amount CHECK >= 0, UQ (charge_id, tenancy_id). 09:83 typed snapshot columns (occupant_count, days_present, days_total, fixed_amount, fixed_pct), rule FK named allocation_rule_id. -> D-18, C01-FLAG-08.
- `payment`: agreed shape (08:54, 08:96, 09:87-100): amount CHECK > 0, transaction_reference TEXT UQ, paid_at DEFAULT now(), created_at; index (bill_id); tx SELECT bill FOR UPDATE then INSERT (12:45-47). Validator: payment confirmed consistent (09:164). Keep.
- `deposit_settlement`: 08:59 base columns plus 09:102-116 full table with status open/settled and (tenancy_id), (bill_id) WHERE NOT NULL indexes. 11:17 carries the same content in shorthand; V1-FIX-5: 11:17 is NOT truncated by the tool, it is complete shorthand (V1:87). -> D-19.
- `occupancy_history`: shape per 08:61 and 09:118-130 (event CHECK assign/transfer_out/transfer_in/move_out/restrict/clear, space_snapshot JSONB NOT NULL, recorded_at DEFAULT now(); index (tenancy_id, recorded_at)) WITH the C01 CV1-01 ruling: `tenancy_id` is NULLABLE with an event-conditional CHECK (tenancy-scoped events require NOT NULL; restrict/clear on vacant space use NULL tenancy plus space_snapshot); the seed restrict/clear pair names an explicit tenancy or NULL per the rule. Validator: confirmed consistent (09:164).
- Idempotency UQs (08:93-96): UQ bill (cycle_id, tenancy_id); UQ bill_item (cycle_id, tenancy_id, item_key) in the 08 form or (bill_id, item_key) in the 09 form; UQ allocation (charge_id, tenancy_id); UQ payment (transaction_reference). C01-FLAG-06 locks the bill_item form; Q3 text follows.
- Views created last: `v_bill_paid` and `v_tenant_balance`. RULING CV1-04: 08:67-76 text is NOT reusable verbatim because it selects the removed `total_due`; both views are rewritten: `v_bill_paid` aggregates SUM(bill_item.amount) per bill and `v_tenant_balance` aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount) (identifiers follow the C01 bill shape; states derived on read per 08:71, 04:28, 12:7). The rewrite ships in migration 004 as an explicit build instruction (C02 section 11). C01-FLAG-07.
- Fused addition: the care-side verified charge links here. Working assumption: no new columns on bill_item in 004; migration 009 adds `verified_charge_id BIGINT NULL REFERENCES verified_charge(...)` (or bill_item.source_inspection_id) by ALTER TABLE, because the FK target cannot exist before 009. One bill_item of kind damage per verified charge, guarded by UQ (bill_id, item_key) plus a UNIQUE on verified_charge_id. [INF] -> C01-FLAG-12.
- Billing tx boundary (behavioral, not DDL): `BEGIN; SELECT cycle FOR UPDATE; snapshot occupants; INSERT bill + items + allocations + outbox; verify SUM(alloc) = charge; COMMIT; ROLLBACK on mismatch. Never hold tx across HTTP` (08:99, 12:37-39). In the fused DB the outbox insert remains only if C01 keeps outbox; otherwise the reminder row is dropped from this tx. C01-FLAG-17.
- Down: full 004 down before 003 down; intra-file reverse: views, history, settlement, payment, allocation, rule, charge, bill_item, bill, cycle. The intra-file down order is derived from the creation order, not stated verbatim; confirm at scaffold [INF] (B06:176).

### 3.6 Migration 005: `005_sessions_outbox.sql`

Fused replacement for the branch-A 005_outbox_inbox. One application removes the inbound wire, so the 005 contents change.

- `app_user` + `user_property_access`: 09:134-138 full column set (uuid PK, citext email UQ, argon2id PHC string, role CHECK landlord/admin/tenant, tenant_id nullable FK with CHECK role=tenant iff set, status, failed_login_count, locked_until, last_login_at, reset_token_hash/reset_expires_at, timestamps; access table PK (user_id, property_id)). R1: `app_user` is canonical (09:160).
- `sessions`: 09:140-142 full lifecycle (uuid id, token_hash UQ, csrf_token_hash, user_id FK cascade, role snapshot, scope JSONB, created_at, last_seen_at, idle_expires_at, expires_at, rotated_from, revoked_at + revoke_reason CHECK, user_agent, ip_hash; indexes on expires_at and user_id WHERE revoked_at IS NULL; max 5 live; rotation and cleanup rules). R3: sessions ship in 005 (09:160). 08:63's short `app_session` form is stale (R2, 09:160). Table name drift 08 `app_session` vs 09 `sessions` -> D-22, C01-FLAG-18.
- `outbox`: 09:150 full shape (outbox_id, aggregate, topic, event_key UQ, payload, status CHECK pending/sent/failed/dead, attempts, next_attempt_at, sent_at, created_at; worker index (status, next_attempt_at)). RULING per C01 FLAG-17: the outbox is RETAINED as an internal worker mechanism of the single app for reminder/notification rows only; topic CHECK is `reminder` only (the cross-system `inspection_request` topic is deleted with the wire; inspection requests are same-DB transactions). V1-FIX-3 applied: stored statuses are pending/sent/failed/dead; APPLIED / DUPLICATE_IGNORED / STALE_REJECTED are display labels, not stored values (09:150-152, 09:160 R6, V1:131). If C01/C03 drops it, remove it from 005 and drop the "insert outbox" step from the billing tx wording. C01-FLAG-17.
- Deleted with the wire: `inbox`, `space_seq`, `services` registry, `service_nonce`, HMAC/seq/stale machinery. Rationale: single DB replaces cross-system ordering with same-DB tx guards (V2-03:231); the tables exist only to order DORMCARE events over REST. `services`/`service_nonce` had no DDL on file anyway (09:156). C01-FLAG-17.
- Argon2id parameters (V1-FIX-4): p=1, m=65536, t=3 per the pinned dictionary ruling (09:136; V1:132). The p=2/4 value from 02:13/16:23 propagated by BP report 11:68 is wrong. App-level, recorded here because it ships in the same build slice.

### 3.7 Migration 006: `006_audit.sql`

- `audit_log`: adopt the 09:144-146 column set (id bigserial PK, created_at, actor_type/actor_id/actor_role, session_id, kid, action, target_type/target_id, property_id, before/after JSONB redacted, ip_hash, meta JSONB; indexes on created_at, (target_type,target_id), (actor_type,actor_id), (property_id)). 08:63's short form is stale (R2, 09:160). -> D-21.
- Enforcement: app role INSERT + SELECT only; BEFORE UPDATE/DELETE trigger RAISES; TRUNCATE revoked (09:146, 11:19). The trigger ships in this migration.
- Coupling rule: billing run commits bill + items + allocations + outbox + audit in one tx; payment + audit one tx; care mutations + audit one tx; auth events post-commit singles; never hold a tx across HTTP (09:146).
- Down: drop trigger then table (006 is early in the down-chain).

### 3.8 Migration 007: `007_care_assets.sql` [INF]

Care module base. All column sets below are C02 proposals; no care DDL exists on file (section 2.5). Anchor citations are to the proposal text.

- `issue_category`: issue_category_id BIGINT identity PK; category_code TEXT UQ; name TEXT NOT NULL; description TEXT; created_at. Anchor: PROP:165 (classification of issue types), PROP:47 (plumbing, electrical examples).
- `damage_classification` lookup is NOT built: C01 FLAG-14 RULED CHECK-on-report, so classification lives as the `damage_report.classification` TEXT CHECK (4 values per PROP:80-84, JOINT:149-154). This bullet is retained as record of the retired alternative.
- `property_asset`: asset_id BIGINT identity PK; asset_code TEXT UQ; unit_id BIGINT FK NOT NULL; room_id BIGINT FK NULL (NULL = unit-level or common-area asset); asset_type TEXT NOT NULL; description TEXT; installed_at DATE NULL; created_at, updated_at. Anchor: PROP:47 (each asset associated with a unit, bedroom, or common area), PROP:158 (individual asset record: bed, AC, door, etc.). The granularity of asset_type (CHECK vs lookup) is C01-FLAG-11.
- No status column on the asset in v1: the sources do not define one; current condition lives in condition_record. [INF]
- Down: drop property_asset, issue_category reverse order (the damage_classification lookup is not built per C01 FLAG-14).

### 3.9 Migration 008: `008_care_inspection.sql` [INF]

- `inspection`: inspection_id BIGINT identity PK; inspection_code TEXT UQ (human code; the INSP- prefix appears in 08:49's example `verified:INSP-09-114` and 18:23's stub contract, cited in B06:48); tenancy_id BIGINT FK NOT NULL; kind TEXT CHECK move_in/move_out; status TEXT CHECK pending/performed (extended states are an open question, V2:262 Q8; keep the minimal set until ruled); requested_at TIMESTAMPTZ DEFAULT now(); performed_at TIMESTAMPTZ NULL; performed_by UUID FK app_user NULL; created_at. Anchor: PROP:108-120 (move-in/out condition records), PROP:161 (inspection entity), JOINT:156-164. Actor FK type follows C01 (app_user.id is uuid per 09:136).
- `condition_record`: condition_id BIGINT identity PK; asset_id BIGINT FK NOT NULL; tenancy_id BIGINT FK NOT NULL (baseline linkage, Reading A per C01 T20); inspection_id BIGINT FK NULL; condition_state TEXT; notes TEXT; recorded_by UUID FK app_user NULL; recorded_at TIMESTAMPTZ DEFAULT now(). Anchor: PROP:159 (snapshot of an asset's condition at a point in time), PROP:47 (store current and historical condition records). Actor FK type follows C01 (app_user.id is uuid per 09:136).
- Append-only: no UPDATE/DELETE path in the app; corrections are new rows (PROP:47, V2-09:114-117).
- Down: drop condition_record, inspection.

### 3.10 Migration 009: `009_care_damage.sql` [INF]

- `damage_report`: report_id BIGINT identity PK; report_code TEXT UQ; unit_id BIGINT FK NOT NULL; room_id BIGINT FK NULL; asset_id BIGINT FK NULL; issue_category_id BIGINT FK NOT NULL; classification TEXT CHECK against the 4 values (CHECK per C01 FLAG-14; the lookup alternative is retired); description TEXT NOT NULL; status TEXT CHECK REPORTED/VERIFIED/FOR_REPAIR/REPAIRED/CLOSED (canonical wording JOINT:139; the proposal's "(DORMCARE)" first-stage label is a known defect and REPORTED wins, per the master plan line 34 cited in V2-09:243); reported_by UUID FK app_user NULL; reported_at TIMESTAMPTZ DEFAULT now(); verified_by UUID FK app_user NULL; verified_at TIMESTAMPTZ NULL; created_at, updated_at. Anchor: PROP:55-71, JOINT:135-145. Actor FK types follow C01 (app_user.id is uuid per 09:136).
- `repair`: repair_id BIGINT identity PK; report_id BIGINT FK NOT NULL; action TEXT NOT NULL; cost NUMERIC(12,2) CHECK >= 0; repaired_at TIMESTAMPTZ NULL; recorded_by UUID FK app_user NULL; created_at. Anchor: PROP:70 (repair action and cost recorded), PROP:162 (repair entity). Actor FK type follows C01 (app_user.id is uuid per 09:136).
- `verified_charge`: verified_charge_id BIGINT identity PK; inspection_id BIGINT FK NOT NULL; report_id BIGINT FK NULL; tenancy_id BIGINT FK NOT NULL; amount NUMERIC(12,2) CHECK > 0; classification_snapshot TEXT CHECK = tenant_caused (or a CHECK tying it to the report's verified classification); verified_by UUID FK app_user NOT NULL; verified_at TIMESTAMPTZ NOT NULL; state TEXT CHECK ready/billed (minimal [INF]); bill_item_id BIGINT FK NULL UNIQUE, added after bill_item exists (004); created_at. Guards: UQ (inspection_id, tenancy_id) one charge per inspection per tenant [INF]; only tenant-caused and only post-verification rows are insertable (V2-09:235, V2-09:243). Anchor: PROP:167 (confirmed chargeable amount), V2-09:212 (provenance payload fields).
- `bill_item` link: 009 issues `ALTER TABLE bill_item ADD COLUMN verified_charge_id BIGINT NULL REFERENCES verified_charge(verified_charge_id);` plus `ADD CONSTRAINT uq_billitem_verified_charge UNIQUE (verified_charge_id);` (or the 09 form already ties kind=damage to the charge). The final bill append is one tx: insert verified_charge (if not pre-staged), append exactly one bill_item kind damage, write audit. Anchor: 09:71 (damage item shape; source_event_id kept as internal provenance only per C01 CV1-07), 09:114 (verified damage lands as BillItem on final bill, then settles), V2-09:212 (exactly one append). C01-FLAG-12 locks the FK placement.
- Down: drop constraints, drop verified_charge, repair, damage_report.

### 3.11 Migration 010: `010_care_maintenance.sql` [INF]

- `maintenance_schedule`: schedule_id BIGINT identity PK; asset_id BIGINT FK NOT NULL; interval_days INT CHECK > 0; next_due_date DATE NOT NULL; is_active BOOLEAN DEFAULT true; created_at, updated_at. Anchor: PROP:145-146 (recurring schedules per asset), PROP:163.
- `maintenance_task`: task_id BIGINT identity PK; schedule_id BIGINT FK NULL; asset_id BIGINT FK NOT NULL; due_date DATE NOT NULL; status TEXT CHECK pending/done (overdue is derived: due_date < now and status = pending) [INF]; completed_at TIMESTAMPTZ NULL; created_at. Anchor: PROP:147-148 (auto-generated tasks, overdue marking, completed records and next-due dates), PROP:164.
- Recurring detection and repair history: no base tables. Recurring detection is the verify query Q7 (same asset + issue category 3+ times in 6 months, PROP:129). Repair history is the append-only repair rows per asset (view optional, C01-FLAG-11).
- Down: drop maintenance_task, maintenance_schedule.

### 3.12 Rollback chain and policy

- Up: 001 -> 002 -> 003 -> 004 -> 005 -> 006 -> 007 -> 008 -> 009 -> 010.
- Down, full chain: 010 -> 009 -> 008 -> 007 -> 006 -> 005 -> 004 -> 003 -> 002 -> 001, with 001 last (11:11).
- Every migration header carries its reverse one-liner (11:31). Applied files are immutable; a fix to shipped DDL becomes a new migration (11:11).
- Down-migrate is allowed on demo/scratch branches only, never on local truth or Neon main mid-defense (11:31, 11:35). L2 (migration bad) = down one version on the demo branch, restore dump, re-migrate known-good (11:35).

### 3.13 Renumbering invariants if C01 changes the object list

1. 001 stays first and stays extension-only.
2. The three EXCLUDEs stay in the same migration as the tenancy table, after btree_gist.
3. Care tables come after the hierarchy they reference; verified_charge references bill_item and inspection, so it comes after both, by ALTER if needed.
4. audit_log comes after every table recorded in its first write paths if triggers or documented coupling reference them.
5. Seed order and verify order are defined by the run order (section 5), not by migration digits.

---

## 4. btree_gist, EXCLUDE, and DATERANGE specifics

### 4.1 btree_gist

- Statement: `CREATE EXTENSION IF NOT EXISTS btree_gist;` as the entire 001 (08:9, 11:11).
- Purpose: the gist opclass for `bigint =` used by the three partial EXCLUDE constraints in 003; without it 003 fails at CREATE (11:7).
- V1-FIX-1: the EXCLUDE constraints never ship in 001. The BP report 11 B1-DB-01 line is corrected to migration 003 (V1:129).
- Verify: `\dx` shows btree_gist after migrate (11:11).
- Down position: last (11:11).

### 4.2 EXCLUDE constraints (all in the tenancy migration, 003)

- Canonical bed-path text (08:91):
  `ALTER TABLE tenancy ADD CONSTRAINT no_overlap_bed EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL);`
- Room-path and unit-path partial equivalents are required by 08:43 and 11:15 ("three partial EXCLUDEs"), but their text and names are not on file. Default names `no_overlap_room`, `no_overlap_unit` [INF]; record the chosen names in the constraint catalog (B06:489).
- Semantics: same-bed overlapping stays are rejected at COMMIT (A4). Cross-level overlap, capacity counts, and restriction blocks are NOT in the constraint; they are booking-tx checks (08:43, 11:15).
- Tests that pin this: API-OVL-1 (overlap 409 via EXCLUDE), API-OVL-2 (transfer closes before inserting, never self-trips) (15:15); Q4b overlap self-join zero rows (15:19).
- Probe after 003: Q4b zero rows plus `pg_constraint` shows the one-level CHECK and the three EXCLUDEs (11:15).

### 4.3 DATERANGE specifics

- `tenancy.stay` DATERANGE NOT NULL with `CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay))` (08:43); `'[)'` convention throughout (09:21); unbounded upper = open-ended (09:21, 09:53); U-MID-2 pins the convention and fails first if it changes (15:11).
- Transfer pattern: close `upper(stay)` on the old row and open a new row; never UPDATE (08:43, 11:15, 09:53, 09:128). Paired transfer_out/transfer_in history rows (09:128).
- Seed stays: September billing stays are `daterange('2026-09-01','2026-10-01','[)')` (08:80, 11:23). Sec13 adds one mid-cycle 2026-09-15 move-in (occupancy-day vs equal proof) and one room transfer (11:25).
- Cycle period: period_start inclusive, period_end exclusive (09:21). 08's DATE pair with CHECK start <= end (08:45) contradicts the exclusive-end semantics only if start = end is allowed; fused CHECK is `start < end` [INF]. -> D-25.
- Rate `effective` DATERANGE (08:41) vs `is_active` boolean (09:17, 09:57) is OQ1, unresolved (09:168). The stay convention is stable; the rate convention is not. C01-FLAG-03.
- Overlap probe form: `a.stay && b.stay` under the same tenant, expect 0 rows (15:19, 11:33).

---

## 5. Seeds for the fused demo

### 5.1 Order and rerun safety

Fixed run order, never out of order: migrations 001-010 -> `db:seed:1205` -> `db:seed:sec13` -> `db:verify` green (11:31; 16:15/27 via B06:447). Both seeds target `CYC-2026-09`, period [2026-09-01, 2026-10-01) (11:21). If the care demo rows are split into a third seed, they run after sec13 and before verify; the default is to extend sec13 so the fused story stays one seed [INF, C01-FLAG-11].

Rerun safety (11:27): same natural codes every run; reset-first is the demo default (TRUNCATE cascade + re-seed + re-run billing); the upsert alternative is ON CONFLICT DO NOTHING for dimensions and charges and DO UPDATE for versioned fields only; billing inserts rely on hard UNIQUEs, never app checks. Reset-first between runs; never hand-edit money (any manual touch is logged as a defect even if the run recovers, 15:23 M-5).

### 5.2 seed_unit1205 (billing proof, full 6, split 4-1-1)

Sources: 11:23 (counts), 08:80-82 (rows), 04:32-35 (worked split), 12:53-55 (centavo split).

Row counts (exact, 11:23):

| Object | Rows | Codes / values |
|---|---|---|
| property | 1 | PROP-001 (09:31 wins per C01 FLAG-16; 08:31 PROP-GUADALUPE-01 retired to display name) |
| unit | 1 | U-1205, unit no 1205, cap 6, OCCUPIED (08-form status; 09 drops status, D-01/D-03) |
| room | 3 | U-1205-BR1 master cap 4 AC true; U-1205-BR2 cap 1 AC true; U-1205-BR3 cap 1 AC false |
| bed_space | 6 | BR1-B1..B4, BR2-B1, BR3-B1 |
| tenant | 6 | T-0001..T-0006 (09 form per C01 FLAG-16; 11:23 T-01..T-06 form retired) |
| rental_rate | 6 | one per tenancy, monthly_rent 4000-4200, 09 shape (is_active versioning per C01 FLAG-03; seed keeps 6 rows, one pin per tenancy) |
| tenancy | 6 | TEN-1205-01..04 on BR1 B1..B4; TEN-1205-05 on BR2-B1; TEN-1205-06 on BR3-B1; bed_space path (num_nonnulls = 1); stay [2026-09-01,2026-10-01); active; deposit and expected_move_out set in the 08 form |
| billing_cycle | 1 | CYC-2026-09, period [2026-09-01, 2026-10-01) exclusive-end; status open/posted per 09 (no `locked` state; D-11) |
| utility_charge | 5 | CHG-EL-COMMON unit 3000.00; CHG-AC-BR1 room BR1 2400.00; CHG-AC-BR2 room BR2 900.00; CHG-WA-UNIT unit 1200.00 (200.00 x 6); CHG-NET-UNIT unit 1500.00 (250.00 x 6). 08:82 lists only the first three and then a statement containing water and internet, so 11:23 supplies the two missing charges to make 5550 reconcile (D-27) |
| allocation_rule | 3 | equal/unit; equal/room; individual |
| utility_allocation | 23 | common 500.00 x 6 + master AC 600.00 x 4 + BR2 AC 900.00 x 1 + water 200.00 x 6 + internet 250.00 x 6 (6+4+1+6+6 = 23) |
| bill | 6 | one per (cycle, tenancy) |

Money numbers (asserted by verify, 11:33 and 15:11/19):

| Assertion | Value | Derivation |
|---|---|---|
| Master tenant (BR1) total | 1100.00 | 500 common + 600 master AC |
| BR2 tenant total | 1400.00 | 500 common + 900 BR2 AC |
| BR3 tenant total | 500.00 | 500 common + 0 AC |
| Statement TEN-1205-01 | 5550.00 | 4000 rent + 500 common + 600 AC + 200 water + 250 internet + 0 prev balance |
| Allocations sum, 3 core charges (U-A1) | 6300.00 | 3000 + 2400 + 900 (15:11) |
| Allocations sum, all 5 seeded charges | 9000.00 [INF: arithmetic from 11:23 amounts] | 3000 + 2400 + 900 + 1200 + 1500 |

Remainder case (U-REM-2): 120500c / 6 = 20083c rem 2; two tenancies get 20084c (200.84), four get 20083c (200.83); tiebreak tenancy_id ASC; float 200.83 x 6 = 1204.98 fails by 2c (04:35, 12:55, 11:23).
Seed tension found by this pass: none of the five seeded charges equals 1205.00, so the seed as specified cannot produce the remainder split through the demo charges; the remainder is exercised by unit test U-REM-2 (15:11). If the demo must show it live, add a dedicated seeded charge (for example a 1205.00 test charge) or keep it at unit-test level; do not alter the five golden charges. [INF] -> D-37.

### 5.3 seed_demo_sec13 (remaining 4 units, staggered, carry-over, care story)

Sources: 11:25 (paragraph), 11:27 (rerun), 15:21-23 (M-3, Q6).

RENTRACK rows (counts fixed by 11:25): 4 units (U-STU-SOLO cap 1 AC; U-STU-SHRD cap 2; U-2BR-05 cap 5 = BR1 4 + BR2 1; U-2BR-06 cap 6 = BR1 4 + BR2 2); 6 rooms; 14 beds (1+2+5+6); 14 tenants; 14 tenancies (TEN-SOLO-01, TEN-SHRD-01..02, TEN-2BR05-01..05, TEN-2BR06-01..06); 1 shared cycle (CYC-2026-09); charges: one unit-common per unit plus one AC per AC room, 6+ total (11:25); allocations per charge; 14 bills; staggered cases: one mid-cycle 2026-09-15 move-in (occupancy-day vs equal proof), one prev-balance > 0 item (carry-over), one room transfer (close upper old bed + open new row, never UPDATE, 2+ history rows ordered move_in).

Care rows (fused demo; no counts exist on file; C02 proposes the beats and requires frozen, script-asserted counts at seed authoring) [INF]:

| Demo beat | Rows | Anchors |
|---|---|---|
| Registered asset for the damaged item | 1+ property_asset row | PROP:47, JOINT:130 |
| Move-out inspection for the ending tenancy | 1 inspection, kind move_out, status pending pre-staged | PROP:115, JOINT:162/188 |
| Baseline and move-out condition records for the damaged asset | 2+ condition_record rows | PROP:110-112, JOINT:160 |
| Damage report, classification tenant_caused, verified | 1 damage_report | PROP:67-71, JOINT:141-145 |
| Repair record | 1 repair | PROP:70, PROP:162 |
| Verified charge on the final statement | 1 verified_charge (1500.00 suggested; the 09:71 damage sample and 09:116 deposit-apply sample both use 1500.00) + 1 bill_item kind damage on a kind=final bill | 09:71, 09:114, 09:116, V2-09:212 |
| Deposit settlement for the move-out | 3 rows: hold 4000.00, apply 1500.00, refund 2500.00 (09:116 sample shape; deposit 4000.00 matches the 09:53 TEN-1205-01 sample) | 09:102-116 |
| Restriction / clearance pair | 1 restriction state flip + 1 clearance, 2 occupancy_history rows (restrict, clear), pre-staged so the demo never stalls | 11:25, 09:23, 09:128 (09:130 sample space) |
| Preventive maintenance | 1 schedule + 1 task (optional in demo; needed for the maintenance screen) | PROP:145-148 |

Working assumption [INF]: the move-out and damage beat uses TEN-1205-01. That reading is consistent with the on-file samples: deposit 4000.00 on TEN-1205-01 (09:53), damage 1500.00 (09:71), settlement hold/apply/refund 4000/1500/2500 (09:116), and the 5550.00 statement (09:19, 09:100). Which tenant moves out is a demo-script decision; C03/C05 own the script, and the seed must match it. The sample dates in 09 use October (2026-10-16 move-in, BILL-2026-10) while the seeds use September (11:21-25); the fused demo freezes one month and one set of codes. -> D-24, D-26.

Combined totals after both seeds: 5 units / 9 rooms / 20 beds / 20 tenants / 20 tenancies full fill (11:25); bills 6 + 14 = 20 (11:27); zero-dupes proof: second seed + billing inserts 0 new rows, allocations unchanged, money gates still exact (11:27).

### 5.4 Golden payload: `contracts/examples/1205-split.json`

Placement: `contracts/examples/1205-split.json` (B06:335, master plan line 183). No such file exists on file (probe above; B06:339, V1 6.2 confirmed). Required contents (build spec, not a quote; derived from 08:82, 11:23, 04:32-35, 12:55):
- Cycle CYC-2026-09, unit U-1205.
- The five charges with totals and scopes.
- The 23 allocations with per-tenancy shares and rule refs (rule_id + snapshot per line, 08:82 A2).
- The three asserted per-tenant totals 1100.00 / 1400.00 / 500.00.
- The TEN-1205-01 six-line statement summing to 5550.00.
- The remainder case 120500c/6 -> two 20084c + four 20083c, tiebreak tenancy_id ASC.
- Row-count assertions matching section 5.2.
- Optional: a care-side golden example (inspection -> verified charge 1500.00 -> bill_item) once C03 freezes the contract shape. [INF]

### 5.5 Seed gate: row-count and money assertions

`db:seed` and `db:verify` diff live output against the counts and money table above. Counts are computed by script, never eyeballed (FAG:52). The assertion set:
- seed_unit1205: 1/1/3/6/6/6/6/1/5/3/23/6 + money 1100.00/1400.00/500.00/5550.00 + 6300.00 core allocation sum.
- seed_demo_sec13: 4/6/14/14/14/1/6+/14 + combined 5/9/20/20/20 + 20 bills + care beats present (1 inspection, 1 damage report, 1 repair, 1 verified charge, 1 damage bill_item, 3 settlement rows, restrict + clear pair).
- Grid rule (D-32b): the 6/6 billing snapshot is the gate; the 4/6 vacancy display moment is staged separately and cannot coexist with the billing snapshot in one cycle (11:33, 15:23 M-6). Do not regress the gate to 4/6.

---

## 6. Verify-SQL set with expected results

### 6.0 Runner policy

Runner: `db:verify` on the direct (unpooled) string; save raw output before every rehearsal and defense (15:19). It carries all five checks: occupancy, money, history, replay, payments-serialize (11:33 resolves the four-vs-five wording drift, B06:380). Pass rule: Q1b/Q2/Q3/Q4b zero rows; Q1a/Q4a/Q5/Q6 exact (15:19).

### 6.1 Q1a: occupancy for U-1205

Purpose: A1/A4 input (15:19). Proposed SQL [INF rendering of the check]:

```sql
SELECT r.room_code, r.capacity, count(t.tenancy_id) AS occupants
FROM room r
JOIN rental_unit u ON u.unit_id = r.unit_id
LEFT JOIN tenancy t
  ON t.status = 'active'
 AND t.stay && daterange('2026-09-01','2026-10-01','[)')
 AND (t.room_id = r.room_id
      OR t.bed_space_id IN (SELECT b.bed_space_id FROM bed_space b WHERE b.room_id = r.room_id))
WHERE u.unit_code = 'U-1205'
GROUP BY r.room_id, r.room_code, r.capacity
ORDER BY r.room_code;
```

Expected exactly three rows: U-1205-BR1 4/4, U-1205-BR2 1/1, U-1205-BR3 1/1 (15:19, 11:33); unit total 6 = the sum of the three rows. The probe must state the grain and the read instant; the bed-path join is required because the seed tenancies use the bed_space path (11:23).

### 6.2 Q1b: over-capacity

```sql
SELECT r.room_code, r.capacity, count(t.tenancy_id) AS occupants
FROM room r
LEFT JOIN tenancy t
  ON t.status = 'active'
 AND t.stay && daterange('2026-09-01','2026-10-01','[)')
 AND (t.room_id = r.room_id
      OR t.bed_space_id IN (SELECT b.bed_space_id FROM bed_space b WHERE b.room_id = r.room_id))
GROUP BY r.room_id, r.room_code, r.capacity
HAVING count(t.tenancy_id) > r.capacity;
```

Expected 0 rows (11:33, 15:19).

### 6.3 Q2: zero-variance per charge

```sql
SELECT c.charge_id, c.charge_code, c.amount, coalesce(sum(a.amount), 0) AS allocated
FROM utility_charge c
LEFT JOIN utility_allocation a ON a.charge_id = c.charge_id
GROUP BY c.charge_id, c.charge_code, c.amount
HAVING c.amount IS DISTINCT FROM coalesce(sum(a.amount), 0);
```

Expected 0 rows; the left join also catches unallocated charges (11:33, 15:19). Money gates run alongside: TEN-1205-01 / master 1100.00, BR2 1400.00, BR3 500.00 exact; statement 5550.00 exact (11:33).

### 6.4 Q3: idempotency after the double run

```sql
SELECT bill_id, item_key, count(*) FROM bill_item GROUP BY bill_id, item_key HAVING count(*) > 1;
SELECT charge_id, tenancy_id, count(*) FROM utility_allocation GROUP BY charge_id, tenancy_id HAVING count(*) > 1;
```

Expected 0 rows each (15:19). The bill_item grouping follows the 09 UQ form (bill_id, item_key); if C01-FLAG-06 keeps the 08 form, group by (cycle_id, tenancy_id, item_key). The inbox event_id probe from 15:19 applies only if C01 retains the inbox (default: deleted, C01-FLAG-17). Replay semantics: same key + same body returns the original result (200 DUPLICATE_IGNORED); same key + different body is 422 KEY_REUSE (C03:273); the sequence/occurredAt staleness 409s die with the wire, and the remaining 409s are state-precondition conflicts (for example restrict/clear from the wrong state; C03:275); no new rows either path (11:33).

### 6.5 Q4a: history for the moved tenant

```sql
SELECT t.tenancy_code, lower(t.stay) AS move_in, upper(t.stay) AS move_out, t.status
FROM tenancy t
JOIN tenant tn ON tn.tenant_id = t.tenant_id
WHERE tn.tenant_code = :moved_tenant
ORDER BY lower(t.stay);
```

Expected 2 or more rows, exactly one open (upper NULL, status active) (15:19, 11:33). Sec13 must contain a transferred tenant with 2+ history rows ordered move_in (11:25).

### 6.6 Q4b: same-tenant overlap self-join

```sql
SELECT a.tenancy_id, b.tenancy_id
FROM tenancy a
JOIN tenancy b ON a.tenant_id = b.tenant_id AND a.tenancy_id < b.tenancy_id AND a.stay && b.stay;
```

Expected 0 rows (15:19, 11:33). This is evidence of the transfer pattern, not the EXCLUDE itself; cross-level overlap is not constrained by design (08:43, 11:15).

### 6.7 Q5: payment FOR UPDATE serialize

Script, two psql sessions (15:19): A: `BEGIN; SELECT ... FROM bill WHERE bill_id = :b FOR UPDATE; INSERT payment 3000.00; COMMIT;`. B blocks on A's row lock (observable in `pg_locks`), then inserts 2550.00 and commits. Expected: A and B both recorded; bill paid 5550.00, balance 0.00, status paid; B demonstrably waited. Rollback variant: if B fails, ROLLBACK, exactly one payment, balance unchanged (11:33).

### 6.8 Q6: audit and the single verified item

- Exactly one damage item on the final statement of the ending tenancy: `SELECT count(*) FROM bill_item WHERE bill_id = :final_bill AND kind = 'damage';` expected 1; a duplicate callback causes no count change (15:19).
- Audit order for the restriction/clearance pair: `SELECT action, target_id FROM audit_log WHERE target_id = :space ORDER BY id;` expected RESTRICT then CLEAR in order (15:19, 11:33).
- Append-only probe: UPDATE or DELETE against audit_log raises; TRUNCATE is revoked (09:146).

### 6.9 Fused additions (care module), all expected 0 rows unless stated

Q7 care integrity [INF]:
```sql
SELECT vc.verified_charge_id
FROM verified_charge vc
JOIN inspection i ON i.inspection_id = vc.inspection_id
WHERE vc.classification_snapshot <> 'tenant_caused'
   OR i.status <> 'performed'
   OR vc.verified_at IS NULL
   OR vc.verified_by IS NULL;
```
Expected 0 rows: every charge is tenant-caused, post-verification, with verifier and timestamp (V2-09:235, V2-09:243).

Q8 one charge per inspection, one item per charge:
```sql
SELECT inspection_id, tenancy_id, count(*) FROM verified_charge GROUP BY 1, 2 HAVING count(*) > 1;
SELECT verified_charge_id, count(*) FROM bill_item WHERE verified_charge_id IS NOT NULL GROUP BY 1 HAVING count(*) > 1;
```
Expected 0 rows each. (Column names follow C01-FLAG-12; if the link lands on source_inspection_id instead, swap the key.)

Q9 restriction state consistency:
```sql
SELECT r.room_id FROM room r
WHERE r.restriction_state = 'restricted'
  AND NOT EXISTS (SELECT 1 FROM audit_log a WHERE a.target_id = r.room_code AND a.action = 'RESTRICT'
                  AND NOT EXISTS (SELECT 1 FROM audit_log c WHERE c.target_id = r.room_code AND c.action = 'CLEAR' AND c.id > a.id));
```
Expected 0 rows: every currently restricted space has an open restrict audit row with no later clear. [INF: audit action strings are contract-owned; align with C03 before freezing]

Q10 recurrence rule (query form, not a table): assets with the same issue category reported 3+ times in a rolling 6 months:
```sql
SELECT asset_id, issue_category_id, count(*)
FROM damage_report
WHERE reported_at >= now() - interval '6 months'
GROUP BY 1, 2 HAVING count(*) >= 3;
```
Expected: exactly the seeded flagged asset if the demo seeds one; otherwise 0 rows (PROP:129). The demo seeds 1 damage report, so this probe is informational unless a recurring scenario is seeded; if the demo claims the recurring flag, the seed must add 3 reports on one asset + category. [INF]

Q11 care FK integrity: orphans across property_asset, condition_record, inspection, damage_report, repair, verified_charge, bill_item.verified_charge_id. Expected 0 rows (FDB:8 real-FK rule).

### 6.10 Unit-test companions (gate-linked, not SQL)

The Vitest companions must stay green alongside the SQL set: U-A1 split, U-A2 statement, U-REM-1/2/3 remainder, U-TIE ordering, U-VAC-1/2 vacancy, U-MID-1/2 mid-cycle, U-FIX-1/2/3 fixed, U-DUP-1/2 double run, U-ZVAR-1 zero-variance ROLLBACK, U-SCOPE-1 scope leak, U-STATE-1 derived states (15:11). Exit mapping: A1 needs U-A1 + Q1a; A2 needs U-A2; A3 needs U-DUP-1 + Q3; A4 needs CAP-1 + OVL-1 + Q1b; A5 needs MO-1/2 + RES-1/2 + Q6; A6 needs U-ZVAR-1 + Q2 (15:27).

---

## 7. Drizzle workflow policy (generate vs migrate vs push; unpooled migrations)

Assembled from 11:11, 11:13, 11:31; B06:396-406; FDB:3-9; FAG:86; V2-14:154. Nothing below was executed.

1. Tool: Drizzle + Drizzle Kit with SQL migration files (FDB:4, FAG:19). Migrations are SQL files, ordered, immutable once applied.
2. Authoring, SQL-first: hand-write 001 (extension) and all gist/EXCLUDE/trigger/view/care SQL; Drizzle Kit journals each file. For the table migrations the branch-A rule is "author SQL, migrate DIRECT; TS schema mirrors after" (11:13) - the TS schema follows the SQL, not the reverse. Record the SQL-first nuance in an ADR (B06:398).
3. Generate: use the Drizzle Kit generate step to create/journal each migration file, including empty ones for hand-written SQL. Exact CLI flags and subcommands must be probed against the pinned drizzle-kit version at scaffold; do not assume flags. [INF]
4. Migrate: `bun run db:migrate` (drizzle-kit migrate) applies 001-00N in order, on DATABASE_URL_DIRECT only, never pooled (11:11, 11:31). Neon pooler strings are session-incompatible for migrations by policy; the direct string is the only migration path.
5. Push: banned. `drizzle-kit push` is not authorized anywhere on file (B06:403). Never push to any shared branch or environment; if ever used for local throwaway, prefer migrate-from-clean. Record the ban in CONTRIBUTING and the runbook. [B06:403]
6. Seeds and verify: batch seeds and db:verify also run on the direct string (11:31; 16:15 via B06:400). App and demo traffic use the pooled DATABASE_URL (11:31).
7. Applied files immutable: a fix to shipped DDL is a new migration (11:11, FAG:86). Every migration header carries its reverse one-liner (11:31).
8. Line endings: LF enforced via .gitattributes; CRLF breaks Drizzle checksums (V2-14:154, FAG:19 status). [Source: V2-14; verify exact file at scaffold]
9. Env var names (names only; no secrets in files, logs, or docs): DATABASE_URL (pooled, app/demo only), DATABASE_URL_DIRECT (migrations, batch seeds, verify, pg_dump), TEST_DATABASE_URL (named in branch-A master plan O1, wiring not expanded -> open item), SESSION_SECRET, PORT, NODE_ENV, VITE_* frontend values (B06:405). Naming conflict DATABASE_URL_DIRECT vs DATABASE_URL_UNPOOLED is recorded in V2-01:90 (12:1170) and stays open until C01/ops freeze it.
10. Checks after any migration change: migrations apply clean on a disposable PG16; `db:verify` zero mismatches; seeds reproduce the golden numbers; no version bumps within 48h of defense (FAG:86, FAG:143-148 item 3-4).

---

## 8. Reset, dump, warm, and freeze gates before demos

### 8.1 Reset

- Procedure: drop and recreate the database + migrate 001-010 + verify (11:31, updated digits).
- Between runs: snapshot restore or seed rerun only; never hand-edit money; any manual touch is logged as a defect even if the run recovers (15:23 M-5, 11:31).
- Rerun guards re-asserted after reset: UQ bill (cycle, tenancy); UQ bill_item form (C01-FLAG-06); UQ allocation (charge, tenancy); zero-variance in-tx or ROLLBACK; UQ payment (transaction_reference) + SELECT bill FOR UPDATE; UQ outbox (event_key) if retained; verified-charge one-per-inspection (fused); space restriction state consistency (11:27, plus care guards [INF]).

### 8.2 Dump gate (no dump, no demo)

- `pg_dump -Fc` on local and on the neon direct string (never pooled) into `backups/` (gitignored, max 3 files, date + branch names) within 1h pre-defense (11:35; 16:33-35 via B06:420).
- Restore: `pg_restore -c` + `db:verify` re-gate; post-restore money gate is mismatch 0 rows + 1100/1400/500 + 5550 (11:35).
- Retention: keep the defense-day dump until grades post; delete rehearsal dumps with their branches (11:35).

### 8.3 Warm-compute gate (T-5min)

- Neon suspends idle; cold start costs demo seconds. At T-5min: GET /v1/health + one occupancy read on the demo branch, confirm under 500ms, 60s ping loop until start (11:31; 16:37-39 via B06:426).

### 8.4 Freeze gate (48h)

- No `bun add` or version bumps within 48h of defense; seed-data or copy fixes only (11:31). Post-freeze change invalidates the exit set; full re-run before the tag moves (15:27 item 7).

### 8.5 Branch workflow and demo databases

- Main invariant: git main is always the clean seed (only reviewed migrations + seeds merge; never rehearse dirty on main). Neon main mirrors the clean seed (11:31; 16:13-15 via B06:443).
- Rehearsal = git demo branch + Neon branch `demo-YYYYMMDD-initials` branched from Neon main (11:31, 11:35).
- Run order on the branch: migrate -> seed 1205 then sec13 -> rehearse -> pg_dump -> demo -> delete the Neon branch within 24h post-defense (11:31).
- Post-demo fixes land on main via PR only (11:31).
- Failure ladder (11:35): L1 seed bad: restore pre-defense dump, same branch, verify. L2 migration bad: down one version on the demo branch only + restore + re-migrate known-good. L3 API build bad: kill dist, restart prior dist backup, re-warm 60s. L4 Neon branch bad: abandon, fresh demo-*-b from main, migrate+seed+verify (~5min), switch URLs, re-warm, delete broken. L5 no network: local PG16 truth with the identical seed, VITE_API_BASE_URL to localhost, unchanged script, state the fallback aloud. In the fused single-DB product, the old "DORMCARE network down" fallback is replaced by same-DB transactions; the local-PG16 fallback is the load-bearing one. [INF]
- Worker posture: stopped during scripted run clicks, running only for the one live retry line; pre-staged care rows mean the demo never blocks on network (16:29-31 via B06:451).

### 8.6 Pre-defense checklist (all green or stop)

Main clean and repo scans clean; Neon demo branch from main, migrated direct; seeds in order; db:verify green (occupancy, money zero rows, history 2+, replay rejected/no-new-rows, payments serialize); care probes Q7-Q11 green; pg_dump recorded; API boots on node and /v1/health returns 200; web preview shows grid + statement + history + condition/damage screens; worker drained then stopped; warm loop T-5 with a sub-500ms read; rollback copies present (prior dists, dump, local fallback seeded) (16:49-51 via B06:435, extended with care screens).

---

## 9. Disagreement register: 08 vs 09 vs 11

Method: every contradiction or shape divergence between the three documents is listed, each with both sides cited. Validator rulings live at 09:162-164 ("09 names win" for the listed entities). `11:9` itself logs the delta set and orders the locks before scaffold. Status values: LOCKED-BY-VALIDATOR (09:164 rules), OPEN (no ruling), PARTIAL. Items marked C01-FLAG must be re-ratified by C01 even where the branch-A validator ruled.

Space and people:

- D-01 Space state model. 08:33-37: `status` enum AVAILABLE/OCCUPIED/RESTRICTED/MAINTENANCE on unit, room, and bed_space. 09:19, 23, 39-43: `restriction_state` clear/restricted plus restricted_at/restriction_reason/last_dormcare_seq, inbox-only writer, occupancy derived from stays. The validator (09:164) rules 09 wins for room and bed shapes but does not explicitly rule the state-vs-status model. Highest-risk lock: it changes 002 DDL, booking-tx checks, denominator queries, and U-VAC/API-RES tests. Status: OPEN; C01-FLAG-01.
- D-02 Property columns. 08:31 name/address vs 09:31 property_name/address_line/city + updated_at. Status: LOCKED-BY-VALIDATOR (09 names); C01-FLAG-02.
- D-03 Unit fields. 08:33 unit_no + stored capacity + status vs 09:33-35 no unit_no, no status, capacity derived = SUM(room.capacity). Status: LOCKED-BY-VALIDATOR; affects the Q1b denominator source; C01-FLAG-03.
- D-04 Room fields. 08:35 room_no/room_type (studio/bedroom/common)/status vs 09:39 room_label/room_kind (studio/bedroom, no common) + restriction triple. Status: LOCKED-BY-VALIDATOR for names and triple; the dropped `common` value collides with DORMCARE common-area assets (see D-36).
- D-05 Bed fields. 08:37 bed_label/status vs 09:43 space_label + restriction triple, no capacity. Status: LOCKED-BY-VALIDATOR.
- D-06 Capacity types. 08:33/35 INT CHECK > 0 vs 09:39 smallint CHECK >= 1. Status: LOCKED-BY-VALIDATOR (types listed at 09:164).
- D-07 Tenant code format and contacts. 08:39 T-001 + single contact TEXT vs 09:49 T-0001 + contact_phone/contact_email partial UQ vs 11:23 T-01..T-06. Contacts: LOCKED-BY-VALIDATOR (09 form). Code format: RULED T-0001 zero-padded 4-digit per C01 FLAG-16 (11:23 T-01..T-06 form retired; seed row rebased).
- D-08 Rate shape. 08:41 amount + currency DEFAULT 'PHP' CHECK = 'PHP' + effective DATERANGE + note vs 09:17, 55-57 monthly_rent + is_active + property/space scope, no currency column; 11:23 seeds the 08 form ("effective Sep daterange", one row per tenancy). OQ1 open (09:168). Status: LOCKED-BY-VALIDATOR for the 09 shape, contradicted by the 11 seed; C01-FLAG-03 must resolve the seed consequence.
- D-09 Tenancy status set. 08:43 active/ended/reserved vs 09:53 active/ended/cancelled. Status: LOCKED-BY-VALIDATOR (09).
- D-10 Tenancy deposit and dates. 08:43 deposit + expected_move_out vs 09:53 deposit_amount + closed_at, no expected_move_out; 11:23 seeds "deposit + expected_move_out set". Status: LOCKED-BY-VALIDATOR for names; the expected_move_out removal conflicts with the reminder/inspection requirement (JOINT:60, JOINT:208) -> C01-FLAG-04.
- D-11 Cycle shape and status. 08:45 cycle_code UQ + status open/locked/posted + locked_at vs 09:63 property-scoped + billing_date/due_date + run_idempotency_key + status open/posted + posted_at + UQ (property_id, period_start); 11:23 seeds "locked at run". OQ7 open (09:168). Status: LOCKED-BY-VALIDATOR (09); C01-FLAG-05.
- D-12 Bill shape. 08:47 stored total_due vs 09:67 totals derived + bill_number/kind/issue_date. Status: LOCKED-BY-VALIDATOR (09); C01-FLAG-07.
- D-13 Bill_item UQ form. 08:49 + 08:94 UQ (cycle_id, tenancy_id, item_key) vs 09:25, 71 UQ (bill_id, item_key). 11:9 calls them equivalent while bill keeps UQ (cycle, tenancy). Status: OPEN (lock one form); Q3 text follows; C01-FLAG-06.
- D-14 Bill_item key vocabulary. 08:49 examples util:CHG-EL-COMMON, verified:INSP-09-114, prev-balance vs 09:71 util:<charge_id>, damage:<inspectionId>, adj:<n>. 09 drops prev-balance although carry-over is required (04:26, 12:47, 11:25). Status: LOCKED-BY-VALIDATOR for the 09 vocabulary plus a required carry-over key re-add; C01-FLAG-06.
- D-15 Bill_item amount sign. 08:49 CHECK >= 0 vs 09:15, 71 amount <> 0 AND (kind = adjustment OR amount > 0). Status: LOCKED-BY-VALIDATOR (09); C01-FLAG-09.
- D-16 Charge columns. 08:51 total + scope + room-iff guard vs 09:75 amount + utility_type + created_by (guard agreed). Status: LOCKED-BY-VALIDATOR; C01-FLAG-10.
- D-17 Rule columns. 08:52 UQ (rule_name, method) vs 09:79 property/unit scope + utility_type + is_active + room_based guard. OQ2 open (09:168). Status: LOCKED-BY-VALIDATOR; C01-FLAG-10.
- D-18 Allocation snapshot shape. 08:53 inputs JSONB vs 09:83 typed columns. Status: LOCKED-BY-VALIDATOR (typed); affects U-A2 wording ("inputs snapshot"); C01-FLAG-08.
- D-19 Settlement columns. 08:59 lacks status vs 09:102-116 status open/settled and indexes. 11:17 carries shorthand that B06 F17 misread as truncated; V1:87 refutes the truncation (the read-tool display cap caused it). Status: LOCKED-BY-VALIDATOR (09); V1-FIX-5.

Infrastructure:

- D-20 Infra short forms vs expanded forms. 08:63 one-line outbox/inbox/app_session/audit_log vs 09:134-154 full app_user/sessions/audit/outbox/inbox/space_seq. 09:160 R2 rules 08 stale. Status: LOCKED-BY-VALIDATOR (R2); C01-FLAG-17/18.
- D-21 Session table name. 08:63 `app_session` vs 09:142 `sessions`. R1 pins only `app_user`; nothing rules the session table name on file. Status: OPEN (minor); C01-FLAG-18.
- D-22 Stored status sets vs display labels. 09:150 outbox pending/sent/failed/dead and 09:152 inbox processed/rejected_stale/failed vs the label vocabulary APPLIED/DUPLICATE_IGNORED/STALE_REJECTED used in tests (15:11/15). R6 (09:160) says labels are display-only. BP report 11:50 propagated the labels as schema, corrected by V1:131. Status: LOCKED-VIA-R6; V1-FIX-3 applied; C01-FLAG-17.
- D-23 Argon2id parameters. 09:136 p=1 vs 02:13 and 16:23 p=2/4 (propagated by BP report 11:68); V1:132 orders p=1. Status: resolved by V1; V1-FIX-4; app-level.

Seeds, samples, wording:

- D-24 Sample-cycle drift. 09:53/100/116/130 samples use October (move-in and transfer 2026-10-16, BILL-2026-10) vs 11:21-25 seeds September CYC-2026-09 with mid-cycle 2026-09-15. 13:104 DM-20 flags part of this. Status: OPEN; lock the demo month; C02 default = September seeds, samples re-based.
- D-25 Cycle period wording. 11:21 "[2026-09-01,2026-10-01)" vs 11:23 "2026-09-01/30"; 08:45 CHECK start <= end vs the exclusive-end semantics of 09:21/63. 13:122 MIG-03 confirmed. Fused rule: period_end exclusive, CHECK start < end [INF]; period [2026-09-01, 2026-10-01). Status: OPEN for the 08 CHECK strictness.
- D-26 Stay sample drift. 09:53 stay [2026-06-01,2027-05-31) vs 11:23 stay [2026-09-01,2026-10-01). 13:104 DM-20. Status: OPEN (demo month).
- D-27 Seed charge count. 08:82 lists 3 charges while its own statement contains water 200.00 and internet 250.00; 11:23 adds CHG-WA-UNIT and CHG-NET-UNIT to reach 5. B06 F13/V1 6.4 record it. Status: extension, not contradiction; the golden payload must carry all 5 or 5550 cannot reconcile.
- D-28 Method label spelling. 08:52/11:17 use room_based and occupancy_day; 04:18 uses the hyphenated label. B06 F18. Status: lock the CHECK text with underscores (enum values must match exactly).
- D-29 Verify-set size wording. 11:33 records that 16 sec 6 names 4 checks while the sec-12 checklist requires 5 including payments-serialize. B06 F15. Status: resolved by 11:33; db:verify carries 5.
- D-30 Replay wording. "rejected" labels vs same-key 200 dedup vs stale 409. 11:33 scopes "rejected" to the stale path. B06 F16. Status: resolved by 11:33.
- D-31 Index-list drift. 08:33-37/43 lists btree (status, tenant_id, room_id, bed_space_id) and GiST (bed_space_id, stay) families; 09:53 lists GiST (room_id, stay), (unit_id, stay) and btree (tenant_id, status); 11:15 merges both families. Status: OPEN; the constraint catalog (B06:489, D4) owns the finale; C01-FLAG-19.
- D-32 Grid count. 11:23 plants 6/6; the 4/6 vacancy grid is a staged display moment; 11:33 and 15:23 M-6 resolve it: order separately, gate stays 6. B06 F14. Status: resolved; do not regress the gate.
- D-33 One-level CHECK coverage. 08:90/11:15 require exactly one space level; 09:53 states "exactly one set". Consistent; the register notes it for completeness because 09:53's phrasing ("CHECK exactly one set") does not specify num_nonnulls. No action.
- D-34 Payment and occupancy_history. Validator explicitly confirms both consistent across 08/09 (09:164). No action; recorded so the register is complete.
- D-35 Open questions ownership. OQ1-OQ8 at 09:168 (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race); B06 F19. Status: OPEN; C02 maps them to C01-FLAG-03/04/05/10/12 and file ops notes. Do not scaffold locked-shape DDL before they are ruled.
- D-36 Common-area value. 08:35 allows room_type `common`; 09:39 drops it; PROP:47 attaches assets to common areas. Three-way drift. Status: OPEN; C01-FLAG-15.
- D-37 Remainder case placement. The seed narrative repeats 120500c/6 (11:23) but no seeded charge equals 1205.00, so the demo seed cannot produce the split; U-REM-2 exercises it at unit level (15:11). Status: OPEN (demo decision); do not mutate the five golden charges; [INF].
- D-38 Rate count. 11:23 seeds "one rate row per tenancy" (6 rows) in the 08 shape; 09:57 scopes rates to property/unit/bed with is_active versioning, which can reduce or reshape the row count. Covered by D-08; C01-FLAG-03 must settle the seed count consequence.

Confirmed consistent (checked during this pass, no conflict): money arithmetic 04:32-35 / 08:82 / 12:55 / 15:11; derived states 08:71 / 04:28 / 09:19,98 / 12:7; payment shape 08:54,96 / 09:87-100 (validator 09:164); occupancy_history shape 08:61 / 09:118-130; one-level CHECK 08:90 / 09:53 / 11:15; EXCLUDE text 08:91 / 09:53 / 11:15; '[)' convention 09:21 / 11:23; seed row counts 11:23 / B06:289-304; 5550 trace 04:34 / 08:82 / 09:100.

---

## 10. C01 adoption register (consolidated)

Every C01-FLAG used above, with the C02 working assumption and the blast radius if C01 rules differently.

| Flag | Assumption in C02 | If C01 rules differently |
|---|---|---|
| C01-FLAG-01 | Space state model = 09 restriction triple on room/bed; no status enum | 002 gains status enums on 3 levels; booking checks, denominator queries, U-VAC/API-RES change (D-01) |
| C01-FLAG-02 | 09 field names win for 002-004 (validator 09:164) | 002-004 SQL names change; seeds, verify, dictionary follow |
| C01-FLAG-03 | Unit capacity derived (no unit status/unit_no); rate = 09 shape; OQ1 resolved to one form | 002 unit columns, 003 rate table, seed count of 6 rates, Q1b denominator |
| C01-FLAG-04 | Tenancy = 09 shape plus a restored expected_move_out | Relaxing reminder/inspection trigger design; seed columns and 003 DDL change |
| C01-FLAG-05 | Cycle = 09 shape (open/posted, property-scoped, run_idempotency_key, UQ property+period_start) | 004 cycle DDL, Q5 wording, seed cycle row, reset scripts |
| C01-FLAG-06 | Bill_item UQ (bill_id, item_key); key set = 09 + carry-over key re-added | Q3 grouping columns; double-run guard; seed item keys |
| C01-FLAG-07 | Bill totals derived; bill_number/kind/issue_date exist | 004 bill columns; views; Q5 badge wording |
| C01-FLAG-08 | Allocation = typed snapshot columns | 004 allocation shape; U-A2 assertion text |
| C01-FLAG-09 | Adjustment negatives allowed | 004 CHECK text |
| C01-FLAG-10 | Charge/rule = 09 columns incl. scoping and is_active | 004 charge/rule shape; OQ2 priority rule |
| C01-FLAG-11 | Care tables as proposed in 007-010; repair history as view; photo evidence optional | 007-010 contents; seed care rows |
| C01-FLAG-12 | verified_charge table + bill_item FK link (one item per charge) | 004/009 boundary; Q8 probe |
| C01-FLAG-13 | Restriction state on space + occupancy_history; no separate restriction table | 002/004 shapes; Q9 probe |
| C01-FLAG-14 | Damage classification as CHECK on damage_report (optional lookup) | 007 lookup table; 009 CHECK; seed rows |
| C01-FLAG-15 | Common-area assets = property_asset with room_id NULL | Room kind `common` reintroduced; 002/007 change |
| C01-FLAG-16 | One tenant code format (09 T-0001 default pending C01) | Seed codes; UQ samples; golden payload |
| C01-FLAG-17 | inbox/space_seq/services/HMAC deleted; outbox retained for notifications only | If outbox is dropped: 005 slimmed, billing tx wording, UQ outbox guard; if inbox is kept: 005 regains tables and Q3 regains the event_id probe |
| C01-FLAG-18 | Session table named `sessions` | 005 rename; audit session_id FK text |
| C01-FLAG-19 | Index set merged from 08 + 09, finalized by the constraint catalog | 002-004 indexes; probe performance only |
| C01-FLAG-20 | Seed shapes follow the C01 rulings (rate count, tenancy columns, cycle status, item keys) | Seed files and golden payload regenerate |

---

## 11. V1 corrections applied

| ID | Defect | Where it was | Fix applied here | Evidence |
|---|---|---|---|---|
| V1-FIX-1 | EXCLUDE constraint misplaced into migration 001 | BP report 11 B1-DB-01 (V1:129) | 001 is extension-only; all three EXCLUDEs ship in 003 (section 3.4) | 08:9, 08:11, 08:91, 11:15, V1:129 |
| V1-FIX-2 | Cycle UQ written as "unitCode + yearMonth" | BP report 11:46 (V1:130) | UQ (property_id, period_start); no unitCode/yearMonth rule exists | 09:63, 11:17, 13:137 (listed in V1:130) |
| V1-FIX-3 | Display labels used as stored statuses (PENDING/SENT/ACKED; APPLIED/DUPLICATE_IGNORED/STALE_REJECTED) | BP report 11:50 (V1:131) | Stored sets: outbox pending/sent/failed/dead; inbox processed/rejected_stale/failed; labels are display-only | 09:150, 09:152, 09:160 R6 |
| V1-FIX-4 | argon2id p=2/4 | BP report 11:68 (V1:132) | p=1 (m=65536, t=3); app-level, ships in the same build slice | 09:136, 13:11 (cited in V1:132) |
| V1-FIX-5 | "11:17 truncated at 2000 chars" phantom defect (B06 F17) | B06:166, B06:475 | Removed. 11:17 is complete shorthand (2819 chars); the string was the read tool's display cap. Settlement column authority stays 09:102-116 for detail, not because of truncation | V1:87 |
| V1-FIX-6 | Non-data-build V1 corrections recorded for completeness | V1:150 (13 BIL-05 off-by-one), V1:222 (02 OQ-F cite), V1:224 (10 IM7 range), V1:225 (05 wording) | No C02 impact; applied by the owning workstreams | V1:207-225 |
| V1-FIX-7 | Views `v_bill_paid` / `v_tenant_balance` reference the removed `total_due` | 08:67-76 vs the fused bill shape (09:67, C01 FLAG-07) | Build instruction: rewrite both views in migration 004: `v_bill_paid` aggregates SUM(bill_item.amount) per bill and `v_tenant_balance` aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount); states paid/partial/unpaid/overdue derived on read; expected values unchanged (1100.00/1400.00/500.00/5550.00) | 08:67-76; 09:67; C01 FLAG-07 |

---

## 12. Build acceptance checklist

- AC-1 Migrations 001-010 apply cleanly on a fresh PG16 with captured output (11:31; FAG:86).
- AC-2 `\dx` shows btree_gist; `pg_constraint` shows the one-level CHECK plus three EXCLUDEs after 003 (11:11, 11:15).
- AC-3 Down chain 010 -> 001 applies on a scratch branch; 001 drops last; demo-branch-only rule observed (11:11, 11:31).
- AC-4 Every migration header carries its reverse one-liner (11:31).
- AC-5 `db:seed:1205` produces exactly 1/1/3/6/6/6/6/1/5/3/23/6 rows and the money 1100.00 / 1400.00 / 500.00 / 5550.00; core allocation sum 6300.00 (11:23, 15:11).
- AC-6 `db:seed:sec13` produces 4/6/14/14/14 plus the stagger/carry/transfer beats and the frozen care beats; combined 5/9/20/20/20, 20 bills (11:25, 11:27).
- AC-7 Golden `contracts/examples/1205-split.json` exists and diffs clean against live output (B06:492).
- AC-8 `db:verify` green: Q1b/Q2/Q3/Q4b/Q7/Q8/Q9/Q10/Q11 zero rows where defined; Q1a/Q4a/Q5/Q6 exact; raw outputs saved (15:19).
- AC-9 Double-run proof: second seed + billing inserts 0 new rows; allocations unchanged; money gates exact; care one-charge-per-inspection preserved (11:27).
- AC-10 Dump + warm + freeze gates observed (section 8).
- AC-11 Every C01-FLAG is either confirmed by C01 or the affected DDL/seed/verify text is updated and the acceptance run repeated.
- AC-12 Exit-criteria linkage intact (A1-A6 to U-*/Q* per 15:27); two consecutive full rehearsals with no manual DB fixes (15:23 M-7).

## 13. Open items for the consolidation

1. C01 rulings on C01-FLAG-01..20 (section 10) before scaffold of 002-004 and 007-010.
2. OQ1-OQ8 (09:168) resolved and recorded; OQ3 (contacts) and OQ8 (booking race) touch DDL text directly.
3. Demo month and sample re-basing (D-24/D-26): September is the default because the seeds and the 5550 statement live there; the 09 samples must be rewritten or marked illustrative.
4. Which tenant moves out in the fused demo script; the seed damage/settlement rows must match the C03/C05 script (working assumption TEN-1205-01, section 5.3).
5. `TEST_DATABASE_URL` wiring and the DATABASE_URL_DIRECT vs DATABASE_URL_UNPOOLED name conflict (B06:519, V2-01:90).
6. Outbox final fate follows C01 FLAG-17/OD-9 (retained slimmed for reminder/notification rows as an internal worker mechanism); if the team later rules reminders synchronous, the billing-tx wording and the 005 contents change in one commit.
7. Care-module seed counts: freeze exact counts at authoring and assert by script (no source counts exist).
8. The `prev-balance` key and the remainder-fixture placement (D-14, D-37): decide before writing the seed files.

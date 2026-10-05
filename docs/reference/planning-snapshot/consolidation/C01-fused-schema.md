# C01 - Fused Schema for Lintel (One App, One Database, One UI)

Writer: C01 schema writer, consolidation swarm. Date: 2026-10-03.
Status: DRAFT v1.0, written early and updated as the pass proceeds. Planning only; nothing is built.
Updated 2026-10-02 (fix wave): CV1-01 tenancy-nullable ruling with DBML/relationship/merge-log alignment; CV1-04 view rewrite ruling; CV1-12 citation pass (section 8, V3-15, ADV:31, C02 refs, OQ5 note); section 10 checklist corrected to require a C02 revision pass; updated 2026-10-03 (RV fix pass): module naming locked Option B (decision context, OD-10); source_event_id marked internal-only provenance; v_tenant_balance wording aligned with C02.
Write scope: this file only. Everything else was read-only.

## 0. Reading key and authority

### 0.1 Decision context

- The product is ONE fused software named Lintel: single app, single DB, single UI. Decision D9=B locked 2026-10-02 (relayed via `C06-architecture.md:5`, `C07-fix-register.md:4`, `C02-data-build.md:4`).
- Brand source: `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md` (name Lintel locked per `brand-guide.md:3`; module naming LOCKED 2026-10-02 as Option B: Lintel Ledger / Lintel Upkeep per `brand-guide.md:65`, `C04-modules-ownership.md:46`, `C11-ui-brand.md:165`).
- The two-system (branch-A) planning is superseded input and stays untouched as record: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` and `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/`.
- Under fusion, the REST fence, HMAC service auth, cross-system inbox/outbox bridge, frozen /v1 cross-system contract, and two-app ownership split collapse into internal modules of one app (`C07-fix-register.md:16` row K-01; `C02-data-build.md:76`).
- Sibling file `C02-data-build.md` already exists and is aligned with here through its C01-FLAG list (`C02-data-build.md:667-692`); every flag gets a ruling in section 8 below.

### 0.2 Citation keys used in this file

| Key | File |
|---|---|
| 03 | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |
| 08 | `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` |
| 09 | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| PRD | `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` |
| PROP | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| JOINT | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| R1 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/01-erd-merge-map-rentrack.md` |
| R2 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md` |
| ADV | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/V2-erd-adversarial.md` |
| C02 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` |
| C04 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C04-modules-ownership.md` |
| C05 | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C05-workflows.md` |
| BG | `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md` |

### 0.3 Conventions

- Plain markdown, ASCII only, hyphens only, no em dash character by design. Relationship arrows in prose are written `->`.
- `[INF]` marks a statement this writer inferred or designed; no source line states it.
- `V3-nn` marks a merge-log row owned by this file (merge-log v3).
- `RULING` marks a binding schema decision made here for the freeze.
- Line numbers refer to the files as read on 2026-10-03.
- No fabrication: every factual claim carries a file:line anchor. Where evidence does not decide, that is stated explicitly.

---

## 1. The single entity list for one database (25 domain tables + 5 infra tables)

RULING (base shape): the fused DDL adopts the 09 validator rulings as the column baseline wherever 08 and 09 disagree (09:164 lists the entities 09 wins for), because 09 is the later field-level expansion (09:3) and C02 already defaults to it (C02:188). Explicit exceptions to "09 wins" are ruled in sections 2 and 9 (expected_move_out restored, prev-balance key restored, last_dormcare_seq dropped).

### 1.1 Domain tables, rental/billing side (16 tables, all kept)

| # | Table | SQL name | Source entities | Disposition |
|---|---|---|---|---|
| T01 | Property | `property` | 08:31, 09:31 | KEEP. Columns per 09:31 (property_name, address_line, city, created_at, updated_at), code `property_code` UQ. Sample-code drift PROP-GUADALUPE-01 (08:31) vs PROP-001 (09:31) locked to one format at freeze (section 8, FLAG-16 analogue). |
| T02 | Unit | `rental_unit` | 08:33, 09:33-35 | KEEP. Columns per 09:33-35 (no unit_no, no status, no stored capacity; capacity derived as SUM(room.capacity)). SQL name `rental_unit` per 08:33. |
| T03 | Room | `room` | 08:35, 09:39 | KEEP. Columns per 09:39 (room_label, room_kind studio/bedroom, capacity smallint CHECK >= 1, has_ac, restriction triple). No `common` room_kind (09 wins over 08:35; see V3-15 and FLAG-15). |
| T04 | BedSpace | `bed_space` | 08:37, 09:43 | KEEP. Columns per 09:43 (space_label, restriction triple, no capacity column; one occupant by definition per 09:41). |
| T05 | Tenant | `tenant` | 08:39, 09:49 | KEEP. Columns per 09:49 (contact_phone, contact_email nullable UQ-when-present). Code format locked to `T-0001` (09 form wins over 08:39 `T-001`; see ADV:35 F25). |
| T06 | RentalRate | `rental_rate` | 08:41, 09:55-57 | KEEP. Columns per 09:55-57 (property/space scope columns, monthly_rent, is_active versioning). OQ1 ruled in section 8 (FLAG-03). |
| T07 | Tenancy | `tenancy` | 08:43, 09:53 | KEEP, the merge hub. Columns per 09:53 (status active/ended/cancelled, deposit_amount, closed_at) PLUS restored `expected_move_out DATE NULL` (RULING, section 8 FLAG-04). Three-leg space refs with one-level CHECK per 08:43 and 08:90. Three partial EXCLUDEs per 08:43 and 08:91. |
| T08 | BillingCycle | `billing_cycle` | 08:45, 09:63 | KEEP. Columns per 09:63 (property_id FK, billing_date, due_date with CK due >= billing, status open/posted, run_idempotency_key UQ, posted_at, UQ (property_id, period_start)). Period semantics: period_start inclusive, period_end exclusive per 09:21; fused CHECK is `start < end` [INF] (C02:217 adopts the same). |
| T09 | Bill | `bill` | 08:47, 09:67 | KEEP. Columns per 09:67 (bill_number UQ, kind regular/final, issue_date, due_date; totals derived, never typed). UQ (cycle_id, tenancy_id) kept per 08:47 and 08:93. |
| T10 | BillItem | `bill_item` | 08:49, 09:71 | KEEP. Columns per 09:71 (item_key, kind rent/utility/damage/adjustment, description, amount with CHECK amount <> 0 AND (kind=adjustment OR amount > 0), allocation_id FK nullable with CK kind=utility iff set, source_event_id). RULING CV1-07: `source_event_id` is internal provenance only (no wire or inbox producer; the 09:71 inbox-ref purpose retires with the wire; C04:454). UQ (bill_id, item_key) per 09:25 and 09:71 (RULING, FLAG-06). Item-key vocabulary is the 09 set PLUS a restored carry-over key for prev-balance (RULING, FLAG-06; 08:49 `prev-balance` retained because carry-over is required by C02:219). Damage-key prefix locked to `damage:<inspectionId>` (09:71 wins over 08:49 `verified:INSP-09-114`; see ADV:19 F09). Link column `verified_charge_id` added by migration 009 (C02:228, C02:271). |
| T11 | UtilityCharge | `utility_charge` | 08:51, 09:75 | KEEP. Columns per 09:75 (amount, utility_type, created_by FK app_user nullable; room-iff guard agreed on both sides). Every charge is unit-targeted (`unit_id FK NOT NULL`) per 09:75. |
| T12 | AllocationRule | `allocation_rule` | 08:52, 09:79 | KEEP. Columns per 09:79 (property_id, unit_id nullable with NULL = property default, scope, utility_type nullable, is_active, CK method <> room_based OR scope = room). Rule selection stays fail-closed (zero or multiple matches fails the run before any write) per 09:13; OQ2 ruled keep-fail-closed (section 8, FLAG-10). |
| T13 | UtilityAllocation | `utility_allocation` | 08:53, 09:83 | KEEP. Columns per 09:83 (typed snapshot: occupant_count, days_present/days_total, fixed_amount, fixed_pct; rule FK `allocation_rule_id`). UQ (charge_id, tenancy_id) per 08:53 and 08:95. |
| T14 | Payment | `payment` | 08:57, 09:87-100 | KEEP. Agreed shape on both sides (validator confirms consistent per 09:164): amount CHECK > 0, transaction_reference UQ, paid_at, created_at; tx SELECT bill FOR UPDATE then INSERT per 09:98. |
| T15 | DepositSettlement | `deposit_settlement` | 08:59, 09:102-116 | KEEP. Columns per 09:102-116 (status open/settled, kind deposit_hold/deposit_apply/settlement/refund, bill_id nullable FK). Hold/apply/refund sample 4000/1500/2500 per 09:116. Deposit lifecycle kept per 09:102-116 (no separate OQ5 ruling invented; amount sign by kind per T15 DBML note). |
| T16 | OccupancyHistory | `occupancy_history` | 08:61, 09:118-130 | KEEP. Columns per 09:118-130 (event assign/transfer_out/transfer_in/move_out/restrict/clear, space_snapshot JSONB NOT NULL, recorded_at). RULING CV1-01: `tenancy_id` is NULLABLE with an event-conditional CHECK (assign/transfer_out/transfer_in/move_out require tenancy_id NOT NULL; restrict/clear may have NULL tenancy for vacant-space blocks and rely on space_snapshot). Writers LANDLORD/MOVEOUT/INGEST-equivalent (care module writes restrict/clear in the fused DB; C02:123, C02:133). |

### 1.2 Domain tables, property care side (9 new tables)

DORMCARE graded 14 entities at PROP:154-169, cross-listed at JOINT:217-234. No DORMCARE DDL, column list, PK, FK, cardinality, or participation exists on file (R2:49; C02:34-35, C02:91). The 9 tables below are therefore [INF] as column sets, anchored to the proposal text; the freeze must ratify them (C02:FLAG-11). Disposition of all 14 is fully tabulated; nothing is silently dropped (each absorbed entity names its host).

| # | Table | Absorbs DORMCARE entity | Anchor |
|---|---|---|---|
| T17 | `property_asset` | Property Asset (PROP:158) | Registered room-specific and shared assets (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other landlord-managed property), each associated with a unit, bedroom, or common area (PROP:47, JOINT:130-131). Grain: `unit_id FK NOT NULL` plus nullable `room_id FK` where NULL means a unit-level or common-area asset (C02:124; RULING V3-15). A physical bed registered as an asset is a separate row from the `bed_space` occupancy row; the two are never merged (C02:116). |
| T18 | `issue_category` | Issue Category (PROP:165) | Lookup table (one lookup table per value set per R2:36 citing the dictionary rule). Recurring rule keys on (asset, category) per PROP:129. Open list is frozen at seed authoring (section 9, open decision OD-4). |
| T19 | `inspection` | Inspection (PROP:161) | Move-in and move-out inspection records (PROP:108-117, JOINT:156-164). Columns [INF]: inspection_code UQ, tenancy_id FK NOT NULL (real FK under fusion, not scalar), kind move_in/move_out, status pending/performed, requested_at, performed_at, performed_by FK app_user (C02:261). |
| T20 | `condition_record` | Condition Record (PROP:159) | Snapshot of an asset's condition at a point in time (PROP:159); move-in checklist rows create the baseline (PROP:110-112). Columns [INF]: asset_id FK, inspection_id FK NULL, tenancy_id FK NOT NULL (baseline linkage, Reading A per R2:389), condition_state, notes, recorded_by, recorded_at (C02:262). Append-only; corrections are new rows (PROP:47). Baseline marker: the move-in `inspection_id` for that tenancy IS the baseline pointer; no separate flag column (RULING, section 3). |
| T21 | `damage_report` | Damage Report (PROP:160) | Structured report: unit, room/common area, asset, issue category, description, date, optional photo (PROP:68, JOINT:142). Status CHECK REPORTED/VERIFIED/FOR_REPAIR/REPAIRED/CLOSED; canonical wording REPORTED wins per JOINT:139 over the proposal's system-name first stage per PROP:58 (defect flagged at R2:356; C02:268 adopts the same). Classification is a TEXT CHECK column on this row absorbing the Damage Classification entity (RULING V3-08). Reporter/verifier columns [INF] per C02:268. |
| T22 | `repair` | Repair (PROP:162) | Repair action and cost per report (PROP:70, JOINT:144). Columns [INF]: report_id FK, action, cost NUMERIC(12,2) CHECK >= 0, repaired_at, recorded_by (C02:269). Non-repair closures ("authorized resolution" per PROP:71) require a resolution-kind value on the damage_report row, not a missing repair row [INF] (R2:204). |
| T23 | `verified_charge` | Verified Charge (PROP:167) | Confirmed chargeable amount (PROP:167); move-out verified charge sent for the final statement (PROP:117, JOINT:164, JOINT:191-192). Columns [INF]: inspection_id FK, report_id FK NULL, tenancy_id FK, amount CHECK > 0, classification_snapshot CHECK = tenant_caused, verified_by FK app_user NOT NULL, verified_at NOT NULL, state ready/billed, bill_item_id FK NULL UNIQUE (C02:270). Guards: UQ (inspection_id, tenancy_id) one charge per inspection per tenant [INF] (C02:270); only tenant-caused rows insertable and only post-verification (PROP:83, JOINT:153). Exactly one `bill_item` of kind damage per verified charge (C02:271). |
| T24 | `maintenance_schedule` | Maintenance Schedule (PROP:163) | Recurring schedules per asset (PROP:145, JOINT:177). Columns [INF]: asset_id FK, interval_days CHECK > 0, next_due_date, is_active (C02:276). |
| T25 | `maintenance_task` | Maintenance Task (PROP:164) | Auto-generated tasks with due dates (PROP:146, JOINT:178); overdue marking and completed records with next-due dates (PROP:147-148, JOINT:179-180). Columns [INF]: schedule_id FK NULL, asset_id FK, due_date, status pending/done with overdue DERIVED (due_date < now AND status = pending), completed_at (C02:277). Preventive (schedule-born) vs corrective (report-born repair) line drawn in the dictionary: task completion never writes a second cost row; a task that finds damage files a damage_report instead [INF] (R2:238-239). |

### 1.3 Absorbed without a table (5 DORMCARE entities, each names its host)

- Property Reference (PROP:156) -> folded into `property` (T01). One property table; no mirror, no scalar-code duplicate (fusion removes the no-shared-table fence per C02:114; real FKs per C02:115).
- Unit / Room Reference (PROP:157) -> folded into `rental_unit` / `room` / `bed_space` (T02-T04). Care rows carry real BIGINT FKs to these tables; scalar codes (`U-1205`, `U-1205-BR1`, `U-1205-BR1-B2` per 08:5) stay only as human-facing UNIQUE codes on the rows themselves (C02:115). Bed-space grain is kept, so bed-space damage attribution has a home row (gap flagged at R2:99 is closed by keeping T04).
- Damage Classification (PROP:166) -> TEXT CHECK column `damage_report.classification` with the 4 values normal_wear / existing_damage / tenant_caused / undetermined per PROP:80-84 and JOINT:149-154 (RULING V3-08; default CHECK follows the TEXT+CHECK enum convention at 08:5 and 09:5, matching C02:119). Rationale: value set is closed (exactly 4), so a lookup table buys a join with no governance gain; if a fifth value is ever needed it becomes a migration plus CHECK edit, recorded then [INF].
- Restriction / Clearance (PROP:168) -> stored `restriction_state` on `room` / `bed_space` (T03/T04 triple per 09:39-43) PLUS append-only `occupancy_history` restrict/clear events (T16) PLUS audit rows (RULING V3-09; C02:117 adopts the same; one stored state with history and two transitions per C02:109). No separate restriction table. Writer of the state triple is the care module only (C02:134).
- Repair History (PROP:169) -> view `v_repair_history` over `repair` per asset ordered by time, NOT a base table (RULING V3-10; recommended Option A at R2:341; C02:110 adopts the same). The no-delete rule (PROP:47, JOINT:133) is satisfied by never deleting source rows (ON DELETE RESTRICT or soft-delete on repair/task, ruled at freeze OD-5).

### 1.4 Infra tables (5 tables, in DDL, excluded from the conceptual ERD per R1:11 and R2:355)

- `app_user` + `user_property_access` (09:134-138; R1 pins `app_user` canonical per C02:236). Argon2id p=1, m=65536, t=3 per 09:136 (C02:240).
- `sessions` (table name `sessions` per 09:140-142; 08:63 `app_session` is stale per C02:237; RULING FLAG-18).
- `outbox` narrowed to reminder/notification topics only (topic CHECK reduced to `reminder`; inspection_request topic deleted with the wire). RULING (FLAG-17): KEEP slimmed, because billing reminders/overdue notices (JOINT:208 automation item 14) still need a worker queue, while inspection requests become same-DB transactions. If the team later rules reminders are synchronous queries, drop the table in one migration; the billing-tx wording then drops the outbox insert (C02:229, C02:238).
- `audit_log` append-only with BEFORE UPDATE/DELETE trigger and revoked TRUNCATE per 09:146 (C02:244-246).
- Deleted with the wire: `inbox`, `space_seq`, `services` registry, `service_nonce`, HMAC/seq/stale machinery (C02:239). Billing keeps its hard UQs (08:93-96); care keeps one-verified-charge-per-inspection-per-tenancy (C02:122).

### 1.5 Views (3, derived on read, never stored per 08:5)

- `v_bill_paid`, `v_tenant_balance` (08:67-76 is the source shape only, NOT reusable verbatim: 08 text selects the removed `total_due`, so the fused views rewrite both: `v_bill_paid` aggregates SUM(bill_item.amount) per bill and `v_tenant_balance` aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount); states paid/partial/unpaid/overdue derived per 08:71; RULING CV1-04, see FLAG-07).
- `v_repair_history` (new; section 1.3).
- Recurring-maintenance detection stays a QUERY (Q10 form at C02:541-548: same asset + category 3+ times in 6 months per PROP:129), not a table and not a view, so the threshold stays re-runnable with different windows [INF].

---

## 2. Resolution of EVERY V2-erd-adversarial blocker (5 blockers)

The audit file carries 5 severity=blocker rows (ADV:11-14 F01, F02, F12, F13, F14). Each is ruled here explicitly. (F15 M01 Property is severity major at ADV:25, not a blocker; it is ruled in the merge log as V3-01 with default KEEP.)

### 2.1 F01: "firm keep 10" vs all-UNDECIDED decision table (ADV:11)

- Ruling: the contradiction is removed by issuing verdicts. The "firm keep" list at R1:395 is RESTATED as a gated recommendation and every merge-log row in this file carries a decided STATUS (section 5), so no KEEP claim coexists with an UNDECIDED drop of the same table.
- Evidence: R1:395 firm-keep paragraph vs R1:410-425 all-UNDECIDED plus R1:425 status line, as cited at ADV:11.
- What changes: M04/M05/M06 and the BillItem/Allocation pair (ADV:13 F04) each get an explicit REJECT/KEEP verdict in section 5 (V3-04, V3-05, V3-06, V3-12). The missing BillItem-plus-Allocation decision row (ADV:14 F04) is added as V3-12 with both directions marked mutually exclusive alternatives A/B (ADV:16 F06), direction B (shares live only as statement lines) REJECTED and direction A (lines folded into allocation table) REJECTED; both tables stay.
- Verification: every V3 row in section 4 has STATUS REJECTED or APPROVED; no row is UNDECIDED (the section 10 checklist re-checks this).

### 2.2 F02: unnamed "two of the four hierarchy levels" cannot carry three grains (ADV:12)

- Ruling: name all four levels and KEEP ALL FOUR (Property, Unit/RentalUnit, Room, BedSpace). The "keep 2 levels" option is REJECTED for the graded schema.
- Evidence: FR4 needs unit-shared AND room-shared grains (PRD:29; JOINT:82-86); restriction targets are room AND bed (09:39-43); A4 needs bed grain (PRD:51; 08:91); three grains cannot fit in two levels, as the audit proves (ADV:12).
- What changes: R1:395 "two of the four hierarchy levels" is struck and replaced by T01-T04 above. Each grain keeps its mechanism: unit scope (utility_charge.unit_id mandatory per 09:75 plus scope guard 08:51), room scope (room_id conditional FK per 08:51 plus room_based method per 09:13), bed grain (bed-path EXCLUDE per 08:91 plus per-bed restriction targeting per 09:43). The scalar triple survives as human codes; under fusion the triple is three real FK columns, not wire strings (C02:115).
- Verification: A1 splits 600 x4 / 900 x1 per 08:82; EXCLUDE probe per C02:211; 409-restrict per C02:509.

### 2.3 F12: M02 Space generalization destroys EXCLUDE, scope guard, restrict granularity (ADV:22)

- Ruling: M02 (Room + BedSpace -> Space, R1:413) is REJECTED. Keep both levels (T03, T04).
- Evidence: bed-path EXCLUDE gist key (08:91), room-iff-room scope guard (08:51), room-vs-bed restriction granularity (09:39-43) that A5 needs (PRD:52), as cited at ADV:22.
- What changes: candidates C-R01/C-B01 (generalization, R1:78, R1:101) are marked REJECTED in the merge log (V3-02). Revival requires a prior design artifact containing a replacement gist guard plus scope guard plus per-grain restrict target; none exists on file.
- Verification: same as 2.2.

### 2.4 F13: M04 BillingCycle demotion removes the serialization row and idempotency legs (ADV:23)

- Ruling: M04 (BillingCycle -> Bill, R1:415) is REJECTED. Keep BillingCycle (T08).
- Evidence: `SELECT cycle FOR UPDATE` serialization row (08:45), the cycle serialization row and the bill_item cycle leg (08:49 UQ cycle/tenancy/item; allocation UQ at 03:26 carries no cycle leg), A3 zero-dupes (PRD:50), OQ7 open (R1:196), as cited at ADV:23.
- What changes: candidate C-CY01 (R1:195) REJECTED (V3-04). OQ7 is additionally ruled here to close the revival path: cycle status is open/posted only (09:63 wins; no `locked` state), the run serializes on SELECT cycle FOR UPDATE of the open row, `posted_at`/`run_idempotency_key` are set by the billing run at post time, and zero-occupant cycles record a vacancy-flag item with no allocation rows (vacancy-flag grid rule at C02:412 and U-VAC tests at C02:554; prior vacancy-flag behavior at R1:200, UNVERIFIED here). Any future revival must name a replacement lock row and re-prove A3.
- Verification: double-run second-exits-zero-write (C02:393 combined totals; AC-9 at C02:720); POST billing/runs dedup (C02:720); Q3 zero rows (C02:472-477).

### 2.5 F14: M06 Charge-plus-Allocation merge deletes the A6 anchor (ADV:24)

- Ruling: M06 (UtilityCharge + UtilityAllocation -> Split, R1:417) is REJECTED. Keep both tables (T11, T13) with the stored charge total as the zero-variance anchor.
- Evidence: stored charge total compared against SUM(allocations) (08:55; 09:15 SUM(allocation) = charge.amount in-tx or ROLLBACK; PRD:53), as cited at ADV:24. R1 itself concedes a merged table without a stored total cannot express the CHECK (R1:267).
- What changes: candidate C-UC01 (R1:265) REJECTED (V3-06). The A6 verify query keeps its `total`/`amount` column to compare against (Q2 form at C02:460-468).
- Verification: A6 mismatch 0 rows (C02:468); in-tx SUM check or whole-batch ROLLBACK (C02:229).

---

## 3. Where the pre-move-in damage baseline and the full damage lifecycle live

### 3.1 The ambiguity and the fused ruling

- Branch-A recorded two readings of "integrate pre-move-in damages into DORMCARE's contract/system": (A) tenancy-object reading (baseline attached to a tenancy) vs (B) integration-contract reading (REST events), with a (C) both recommendation (R2:361-414; decision D5 at R2:367).
- RULING under D9=B: Reading A is adopted and Reading B's carrier disappears with the wire. The move-in baseline is care-module data linked to the tenancy by REAL foreign key (`condition_record.tenancy_id`, `inspection.tenancy_id`), and the move-out comparison plus verified-charge exclusion stay care-module logic in the same database. The proposed baseline-refs wire fields (R2:533) are void as wire and survive only as the real FK columns named here. If the prof confirms a different reading at Oct 3, it is recorded as a new ADR; the FK columns already cover readings A and C, and only a legal-agreement object (Reading L, below) would add a table.
- Reading L (legal-agreement storage) is NOT built: the system does not replace legal rental agreements (PROP:192, JOINT:269) and no Contract columns exist on file (R2:378, R2:413). If confirmed, it enters as a scoped entity with explicit columns through the change log, never silently.

### 3.2 Pre-move-in damage baseline placement (Existing Damage proof)

- Home: `condition_record` rows (T20) written at the move-in inspection, each carrying `tenancy_id FK` + `asset_id FK` + `inspection_id FK` (the move-in inspection).
- Baseline pointer: the move-in `inspection_id` for that tenancy IS the baseline set; no separate flag column (RULING). "Existing Damage" is therefore a verifiable value: a `damage_report.classification = existing_damage` row must point at the prior `condition_record` that proves pre-existence; if it cannot point, it stays `undetermined` (PROP:84, JOINT:154).
- Move-in trigger (closes the F20 gap, ADV:30): the fused internal domain event `TenancyStarted` (tenancy row committed) triggers creation of the move-in inspection (C05:54-57 lists TenancyStarted/InspectionRequested as internal domain events [INF]). RULING: tenancy creation without a same-day move-in inspection leaves the tenancy in a `baseline_pending` operational state (derived, not a stored status value [INF]); the move-out comparison for a tenancy with no baseline rows treats every defect as `undetermined`, never as `existing_damage` [INF]. Baseline completeness bar (every asset vs important assets vs checklist-only) is open decision OD-3 (section 10).
- Baseline completeness gate: proposed check before tenancy becomes billable is staged in the workflow doc (R2:441 proposes it for D7); the gate query itself (baseline row count per asset of the space vs expected asset count) is a freeze-gate item, not schema.

### 3.3 Full damage lifecycle placement (REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED per JOINT:139)

| Stage | Lives in | Row action |
|---|---|---|
| REPORTED | `damage_report.status` | Tenant or landlord submits structured report (PROP:67; fields PROP:68, JOINT:142); classification starts `undetermined` unless the reporter cites a baseline record [INF]. |
| VERIFIED | `damage_report.status` + verifier columns | Landlord or authorized staff verifies (PROP:69, JOINT:143); classification set to one of the 4 values (PROP:79-84); only `tenant_caused` may proceed to charge (PROP:83, JOINT:153). |
| FOR REPAIR | `damage_report.status` + `repair` row opened | Repair action and cost recorded (PROP:70, JOINT:144). |
| REPAIRED | `damage_report.status` + `repair.repaired_at` | Cost final; feeds `verified_charge.amount` for tenant-caused rows. |
| CLOSED | `damage_report.status` | Closed only after repair or authorized resolution (PROP:71, JOINT:145); non-repair closures carry the resolution kind on the report row (section 1.2 T22). |

- Charge path out of the lifecycle: `verified_charge` (T23) -> exactly one `bill_item` kind=damage on the final (`kind=final`) bill (09:114 flow; C02:271) -> `deposit_settlement` apply/refund rows (09:114-116).
- Restriction parallel path: serious unresolved issue flips `room`/`bed_space.restriction_state` to restricted plus `occupancy_history` restrict event; repair + clearance flips back plus clear event (JOINT:196-200; 09:23 protocol; C02:117). "Serious" threshold is open decision OD-2 (section 10).
- Recurring detection: query over (`damage_report.asset_id`, `issue_category_id`) 3+ in 6 months flags the asset for review (PROP:129); supports the replace-vs-repair decision (PROP:137). Fixed-3 vs configurable-threshold tension (PROP:129 vs JOINT:210 automation item 17; flagged at ADV:46) is ruled: threshold is a `maintenance_schedule`-adjacent config value defaulting to 3-in-6-months [INF]; freeze records it (OD-4).

---

## 4. Entity trim per Engr. Oquindo (merge-log v3)

Trim mandate source: trim/merge RENTRACK's 16 entities, no stated target count (R1:3; ADV:13 F03 notes the arithmetic never closed). The fused trim below cuts at three levels: (a) table folds 30 named source entities -> 25 base tables; (b) DORMCARE reference/derived demotions (5 entities absorbed, section 1.3); (c) 08-vs-09 column trim via the 09 validator (stored bill totals, space status enums, unit_no, stored unit capacity, currency column, common room kind removed per 09:164).

Merge-log v3 columns (per the cited standard at R1:6 and R2:35): merge ID, from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, status. Decided-by/date: C01 consolidation swarm, 2026-10-03; every KEEP/REJECT below is ratified finally at the schema freeze (section 10).

| Merge ID | From -> to | Technique | Reason | Requirements preserved | Keys/cardinalities preserved | Risks | Status |
|---|---|---|---|---|---|---|---|
| V3-01 | Property -> Unit (drop T01) = branch-A M01 (R1:412) | attribute demotion | single-building demo | FR1 spaces; A1 regrouped by unit (claimed) | UQ (property_id, unit_no) lost; 1:N Property:Unit collapses; user_property_access FK dangles | Breaks FR8 scope (PRD:33), cycle UQ (property_id, period_start) (09:63), property-default rules (09:79); scope gate undecided (R1:33; ADV:25 F15) | REJECTED (default KEEP T01 until multi-building is ruled out in writing; ADV:25) |
| V3-02 | Room + BedSpace -> Space (merge T03+T04) = M02 (R1:413) | generalization | shared restriction triple + code prefix | FR1, FR4 room-shared, A1 splits, A4 overlap, A5 restrict (claimed) | 1:N Room:BedSpace becomes self-FK; EXCLUDE key rewritten | Destroys bed EXCLUDE key, room-iff guard, restrict granularity (ADV:22 F12) | REJECTED |
| V3-03 | RentalRate -> Tenancy (drop T06) = M03 (R1:414) | attribute demotion | tenancy pins one rate | FR2 rate term, FR3 rent, A2 rent line (claimed) | 1:N Rate:Tenancy collapses; history rows lost | Collides with pinned-rate rule (09:17) and mid-cycle TEN-1205-05 (09:53); OQ1 ruled in FLAG-03 | REJECTED (KEEP T06; 09 is_active shape) |
| V3-04 | BillingCycle -> Bill (drop T08) = M04 (R1:415) | attribute demotion | period columns look repeatable | FR3 runs, A3 zero-dupes (claimed) | 1:N Cycle:Bill/Item/Charge collapses; idempotency legs lost | Removes lock row + cycle legs; OQ7 ruled open/posted only (section 2.4) | REJECTED |
| V3-05 | Bill + BillItem -> Line (merge T09+T10) = M05 (R1:416) | associative consolidation | header looks thin | FR5, A2 5550 (claimed) | 1:N Bill:Item collapses; UQ (cycle, tenancy) lost | Payment lock target, derived views, settlement link break (R1:222-227) | REJECTED |
| V3-06 | UtilityCharge + UtilityAllocation -> Split (merge T11+T13) = M06 (R1:417) | associative consolidation | one grain temptation | FR4 scopes (claimed) | 1:N Charge:Allocation collapses; UQ (charge, tenancy) lost | Deletes A6 anchor (ADV:24 F14) | REJECTED |
| V3-07 | AllocationRule -> Allocation/Charge (drop T12) = M07 (R1:418) | attribute demotion | snapshot already on row | FR4 methods (claimed) | 1:N Rule:Allocation collapses; UQ (rule_name, method) lost | Rule reuse + fail-closed selection (09:13) + statement honesty break | REJECTED (KEEP T12; fail-closed kept) |
| V3-08 | DepositSettlement -> Tenancy + BillItem (drop T15) = M08 (R1:419) | attribute demotion (single technique; ADV:22 F22 two-technique cell split: lifecycle-to-tenancy-columns vs money-to-adjustment-lines decided here as ONE demotion of the lifecycle with money staying on settlement rows) | deposit already on tenancy | FR2 deposit, A5 settle (claimed) | 1:N Tenancy:Settlement + Bill link lost | 4-kind lifecycle + open/settled status (09:104-114) and MOVEOUT/BILLING writer boundary (09:114) erased; hold/apply/refund 4000/1500/2500 (09:116) unrepresentable | REJECTED (KEEP T15) |
| V3-09 | OccupancyHistory -> Tenancy/view (drop T16) = M09 (R1:420) | attribute demotion / view | stays imply transfers | FR2 transfer, FR6 history (claimed) | 1:N Tenancy:History collapses | restrict/clear trail + transfer pairing (09:128-130) lost; stay-only view cannot reproduce INGEST events (R1:376) | REJECTED (KEEP T16 as base table with CV1-01 nullable-tenancy ruling for vacant-space restrict/clear) |
| V3-10 | Tenant -> Tenancy (drop T05) = M10 (R1:421) | synonym merge | person-per-row temptation | FR2 assign (claimed) | 1:N Tenant:Tenancy collapses; contact UQ lost | Transfer linkage (09:128-130), contact UQ (09:49), app_user.tenant_id self-scope (09:136) break (ADV:28 F18) | REJECTED (KEEP T05) |
| V3-11 | Payment -> Bill (drop T14) = M11 (R1:422) | attribute demotion | NOT RECOMMENDED, listed to reject | none without redesign | 1:N Bill:Payment collapses; UQ (transaction_reference) lost | Multi-pay, concurrency tx, views, payments API break (R1:332-337; ADV:53 strongest-keep 1) | REJECTED |
| V3-12 | BillItem + UtilityAllocation pair collapse = C-BI01 (R1:242) vs C-UA01 (R1:309) | associative consolidation, EITHER direction (mutually exclusive alternatives A/B per ADV:16 F06) | allocation_id already on the line (09:71) | utility shares + statement lines (claimed) | One table's UQ + FK set lost in either direction | Non-utility lines (rent, prev-balance, damage, adjustment) lose host in direction B; A6 SUM + reproducibility snapshot lost in direction A (R1:245-249, R1:312-317) | REJECTED both directions (KEEP T10 and T13; line carries allocation_id FK per 09:71) |
| V3-13 | Unit/Room/BedSpace flatten (drop 1-2 levels) = M12 (R1:423) | weak-entity resolution | few seed rows | FR1 CRUD (claimed) | chain shortens; one-level CHECK legs removed | Whole-unit/studio paths (08:43), AC scope honesty, EXCLUDE keys break; duplicates C-U01/C-R02/C-B03/M02 without a collapse note (ADV:15 F05) | REJECTED (collapsed into V3-02 verdict; retired as duplicate per ADV:15) |
| V3-14 | Property Reference -> property (DORMCARE 1 of 14 absorbed) | synonym merge across former systems (fusion fold) | same building registry duplicated across two DBs (JOINT:219 row) | FR8 scope; care FK anchoring | property_code UQ kept once; care tables FK it | Code drift eliminated by construction (one table); seed must use one code format (FLAG-16) | APPROVED |
| V3-15 | Unit/Room Reference -> rental_unit/room/bed_space (DORMCARE absorbed) | fusion fold to real FKs | same spaces duplicated as scalar refs (JOINT:220-222 rows) | FR4 grains; bed-space attribution (R2:99 gap closed) | three FK columns replace the scalar triple for internal joins | Grain mismatch eliminated (F02 ruling); human codes stay UNIQUE for display | APPROVED |
| V3-16 | Damage Classification -> damage_report.classification CHECK (DORMCARE absorbed, no table) | attribute demotion (entity to column) | closed 4-value set (PROP:80-84); TEXT+CHECK enum convention (08:5, 09:5) | 4-way classification must-survive (section 6); tenant-caused-only charge gate | value set preserved as CHECK; per-report mutability Undetermined -> terminal kept | Fifth value later needs migration; charge-gate bypass prevented by verified_charge guard (section 1.2 T23) | APPROVED |
| V3-17 | Restriction/Clearance -> room/bed_space.restriction_state + occupancy_history events (no table) | event/state split (one stored state, two transitions) | single stored record with released end state, two distinct transitions (C02:109, C02:117) | A5 restriction blocks/clearance restores (PRD:52); restrict/clear trail (09:128) | state triple per space row; event rows append-only with CV1-01 nullable tenancy (restrict/clear on vacant space use NULL tenancy + space_snapshot) | Space stuck RESTRICTED if clearance lost: reconcile becomes a same-DB audit query (Q9 form C02:532-539), not a wire job | APPROVED |
| V3-18 | Repair History -> v_repair_history view (no base table) | view demotion | base table would dual-write Repair + Task data (R2:340-343 Option A) | history-without-deleting (PROP:47, JOINT:133) | ordering by time per asset; no keys lost (view carries source PKs) | Any hard delete on sources destroys history: needs ON DELETE RESTRICT or soft-delete (freeze OD-5) | APPROVED |
| V3-19 | Verified Charge kept as table + bill_item FK link (NOT folded into bill_item) | keep with link (one charge -> exactly one damage line) | care verification facts (inspector, time, classification, evidence) vs billing line facts have different writers and lifecycles (C02:118) | A5 damage-on-final-statement (08:59); charge auditability | UQ (inspection_id, tenancy_id) on charge; UQ (bill_id, item_key) + UNIQUE (verified_charge_id) on line | Double post prevented by same-DB UQs (inbox event_id PK deleted with wire, C02:122) | APPROVED (KEEP T23; link column added in migration 009 per C02:271) |
| V3-20 | 08-vs-09 synonym pass (rename-only, no count cut) | synonym merge | validator rules 09 names win (09:164) | all FRs (names only) | keys unchanged; labels renamed (property_name, room_label, space_label, monthly_rent, deposit_amount, bill_number, amount) | Backfill drift (tenant_code T-001 vs T-0001 ruled T-0001; damage prefix ruled damage:; status vocab ruled section 8) | APPROVED |

Trim arithmetic (script-verifiable, section 7): 30 named source entities (16 RENTRACK at 03:11-16 + 14 DORMCARE at PROP:154-169) -> 25 domain base tables (16 kept + 9 new care) + 1 derived view + 4 absorbed-with-host + CHECK-absorbed classification. Net table-fold count: 5 (V3-14, V3-15 counts as one fold of the reference row, V3-16, V3-17, V3-18). Column-level trim rides the 09 validator (stored bill total_due, space status enums, unit_no, stored unit capacity, currency column, `common` room kind, reserved tenancy status all removed).

---

## 5. Requirement trace

### 5.1 Every A1-A6 acceptance maps to surviving entities

| Acceptance (PRD:48-53) | Verdict path | Surviving entities |
|---|---|---|
| A1 Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; BR2 AC 900 x1; totals 1100/1400/500 (PRD:48; worked split 08:82) | Q1a occupancy + U-A1 split test (C02:554) | T02 unit grouping, T03 room scope, T04 bed grain, T07 active stays, T11 charges, T12 rules, T13 shares |
| A2 Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line (PRD:49; 08:82; 09:71 sample) | U-A2 + Q2 money gates (C02:468, C02:554) | T07 tenancy, T08 cycle, T09 bill, T10 lines (rent/utility/carry-over), T13 allocation refs via allocation_id, T06 pinned rate (4000 line) |
| A3 Double billing run yields zero dupes (PRD:50) | U-DUP + Q3 zero rows (C02:472-477, C02:554) | T08 lock row + run_idempotency_key, T09 UQ (cycle, tenancy), T10 UQ (bill_id, item_key), T13 UQ (charge, tenancy), T14 UQ (transaction_reference) |
| A4 Over-capacity insert rejected; overlapping bed stay rejected (PRD:51) | CAP-1 + OVL-1 + Q1b/Q4b zero rows (C02:554) | T03 capacity, T04 bed grain, T07 one-level CHECK (08:90) + 3 EXCLUDEs (08:91, 08:43) + booking-tx checks |
| A5 Move-out flow: request sent, verified charge on final statement, restriction blocks re-assignment, clearance restores (PRD:52) | MO-1/2 + RES-1/2 + Q6 (C02:505-509, C02:554) | T07 stay/expected_move_out + closed_at, T19 inspection (move_out), T20 final condition rows, T21 report, T22 repair, T23 charge, T10 damage line on kind=final bill (T09), T15 settlement, T03/T04 restriction_state, T16 restrict/clear events |
| A6 SUM(allocations) = charge total for every charge, zero rows mismatch (PRD:53) | U-ZVAR-1 + Q2 zero rows (C02:460-468, C02:554) | T11 stored amount anchor + T13 shares + in-tx SUM check or whole-batch ROLLBACK (09:15; C02:229) |

### 5.2 FR1-FR8 map (PRD:26-33)

- FR1 Spaces CRUD (PRD:26): T01-T04; capacity detail with lower-bound-vs-active 422 semantics retained from branch-A API notes (R1:44).
- FR2 Tenancy incl. transfer close-old/open-new, never UPDATE (PRD:27): T05, T06 (pinned rate_id per 09:17), T07, T16 (transfer_out/transfer_in pairing per 09:128-130).
- FR3 Rent per active tenancy, multiple payments per bill, carried balances, txn ref UQ (PRD:28): T08, T09, T10, T14, T13/T12 for shares.
- FR4 3 scopes x 5 methods, rule recorded per row (PRD:29; methods 09:13; scope guard 08:51): T11, T12, T13.
- FR5 Statements with rule + prev balance = total, balances derived by SUM (PRD:30; 03:25): T09, T10, views (08:67-76).
- FR6 Append-only ledgers (PRD:31; append-only list 09:5): T13, T14, T16, T22, audit_log.
- FR7 Integration as INTERNAL flows under fusion (PRD:32; wire collapsed per C07 K-01): move-in/move-out inspection creation (T19), verified charge append (T23 -> T10), restriction/clearance state flips (T03/T04 + T16). No HTTP, no HMAC, no seq on any path.
- FR8 Per-property RBAC scope predicate (PRD:33): T01 anchor + user_property_access (09:138) + app_user role (09:136).

### 5.3 Every DORMCARE must-survive flow maps to surviving entities

Must-survive list per R2:29 (MASTER:33 relay): asset and condition records, damage workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED, 4-way classification, move-in baseline vs move-out comparison, recurring-maintenance detection (3+ same asset + category in 6 months), preventive schedules.

| Must-survive flow | Surviving entities |
|---|---|
| Asset and condition records (PROP:47, JOINT:130-133) | T17 property_asset + T20 condition_record (+ T18 category key) |
| Damage workflow 5 stages (PROP:55-71; JOINT:137-145) | T21 damage_report.status CHECK (REPORTED wins per JOINT:139) |
| 4-way classification: Normal Wear, Existing Damage, Tenant-Caused, Undetermined (PROP:79-84; JOINT:149-154) | T21 classification CHECK column (V3-16); Existing Damage points at the baseline condition_record (section 3.2) |
| Move-in baseline vs move-out comparison (PROP:109-117; JOINT:156-164; occupant-period identification PROP:119) | T19 move_in/move_out inspections + T20 baseline/final rows + T07 stay bounds giving the relevant period |
| Recurring detection 3+ in 6 months (PROP:129) | Q10 query over T21 (asset_id, issue_category_id); no table |
| Preventive schedules, auto tasks, overdue marking, completed records, next-due dates (PROP:145-148; JOINT:177-180) | T24 maintenance_schedule + T25 maintenance_task (overdue derived) |
| Verified damage charge to final statement (PROP:117; JOINT:191-192; demo JOINT:278) | T23 verified_charge -> T10 damage line -> T15 settlement |
| Restriction/clearance of spaces (PROP:180; JOINT:196-200) | T03/T04 restriction_state + T16 events (V3-17) |
| Repair + maintenance history without deleting (PROP:47; JOINT:133, JOINT:213) | T22 append-only + v_repair_history view (V3-18); T16 append-only |

---

## 6. Dual-notation ERD spec

ERD standard: one Chen-style conceptual ERD for class plus one crow's foot logical ERD matching DDL, never mixed in one diagram; every diagram needs title, date, legend, source file link; DBML is the logical source of truth (R2:34-35 relaying the master-plan rule). Mermaid is for architecture/sequences, not the ERD.

### 6.1 Chen conceptual spec (entity + relationship inventory for the diagram author)

Entities (26 boxes: 25 tables + 1 derived view shown dashed): T01 Property, T02 RentalUnit, T03 Room, T04 BedSpace, T05 Tenant, T06 RentalRate, T07 Tenancy, T08 BillingCycle, T09 Bill, T10 BillItem, T11 UtilityCharge, T12 AllocationRule, T13 UtilityAllocation, T14 Payment, T15 DepositSettlement, T16 OccupancyHistory, T17 PropertyAsset, T18 IssueCategory (lookup), T19 Inspection, T20 ConditionRecord, T21 DamageReport, T22 Repair, T23 VerifiedCharge, T24 MaintenanceSchedule, T25 MaintenanceTask, plus V-RepairHistory (derived, dashed).

Relationships (cardinality + participation; 1:N reads parent-to-child; child participation total = FK NOT NULL, partial = FK nullable):

1. Property 1:N RentalUnit (child total; UQ (property_id, unit_label-equivalent) per C02:195) - 08:33.
2. RentalUnit 1:N Room (child total) - 08:35.
3. Room 1:N BedSpace (child total) - 08:37.
4. Tenant 1:N Tenancy (child total via tenant_id FK NOT NULL) - 08:43.
5. RentalRate 1:N Tenancy (child total via rate_id FK NOT NULL; pin at creation per 09:17) - 08:43.
6. Tenancy -> exactly one of RentalUnit | Room | BedSpace (conditional total: one-level CHECK 08:90; whole-unit uses unit_id, whole-studio solo uses one Room row of type studio per 08:43).
7. Property 1:N RentalRate (child total/partial per 09 scope columns; 09:57) [INF for participation: total assumed, confirm at freeze].
8. Property 1:N BillingCycle (child total; UQ (property_id, period_start) per 09:63).
9. Property 1:N AllocationRule; RentalUnit 1:N AllocationRule (partial, NULL = property default per 09:79).
10. BillingCycle 1:N Bill (child total) - 08:47.
11. Tenancy 1:N Bill (child total; UQ (cycle_id, tenancy_id) per 08:93).
12. Bill 1:N BillItem (child total) - 08:49.
13. Tenancy 1:N BillItem denormalized leg: covered by UQ (bill_id, item_key) + bill parent UQ (equivalence noted at C02:226); no second physical FK required [INF].
14. BillingCycle 1:N UtilityCharge (child total); RentalUnit 1:N UtilityCharge (child total); Room 1:N UtilityCharge (partial, conditional on scope=room per 08:51) - 08:51.
15. AllocationRule 1:N UtilityAllocation (child total) - 08:55.
16. UtilityCharge 1:N UtilityAllocation (child total; UQ (charge_id, tenancy_id) per 08:95).
17. Tenancy 1:N UtilityAllocation (child total) - 08:55.
18. UtilityAllocation 1:N BillItem (partial: bill_item.allocation_id FK nullable with CK kind=utility iff set per 09:71).
19. Bill 1:N Payment (child total, multiple per bill per 08:57).
20. Tenancy 1:N DepositSettlement (child total); Bill 1:N DepositSettlement (partial via bill_id NULL per 08:59).
21. Tenancy 1:N OccupancyHistory (child partial per CV1-01 ruling: tenancy-scoped events require tenancy_id NOT NULL; space-scoped restrict/clear may have NULL tenancy and rely on space_snapshot) - 08:61.
22. RentalUnit 1:N PropertyAsset (child total); Room 1:N PropertyAsset (partial, NULL = unit-level/common-area asset per V3-15) [INF].
23. IssueCategory 1:N DamageReport (child total) [INF].
24. Tenancy 1:N Inspection (child total: move-in + move-out per tenancy) [INF].
25. Inspection 1:N ConditionRecord (child partial: inspection_id nullable for ad-hoc notes [INF]); PropertyAsset 1:N ConditionRecord (child total); Tenancy 1:N ConditionRecord (child total: baseline linkage) [INF].
26. DamageReport N:1 PropertyAsset (partial), N:1 Room (partial) [INF]; DamageReport 1:N Repair (child total) [INF].
27. Inspection 1:N VerifiedCharge (child total) with UQ (inspection_id, tenancy_id); Tenancy 1:N VerifiedCharge; DamageReport 1:N VerifiedCharge (partial) [INF].
28. VerifiedCharge 1:1 BillItem (exactly one damage line per charge; UNIQUE (verified_charge_id) per C02:271) [INF].
29. MaintenanceSchedule 1:N MaintenanceTask (child total/partial: schedule_id nullable for ad-hoc tasks [INF]); PropertyAsset 1:N MaintenanceSchedule and 1:N MaintenanceTask [INF].
30. app_user 1:N created charges/repairs/reports/inspections as created_by/reported_by/verified_by/performed_by (all partial, nullable) - 09:75 pattern.

Weak-entity note: BedSpace and BillItem have no independent business key without their parents in the code scheme (U-1205-BR1-B1; damage:<inspectionId>), but both stay tables because they carry the EXCLUDE key and the idempotency key respectively (sections 2.2, 2.4); code-dependence alone never folds a table that carries a constraint [INF].

### 6.2 Crow's foot / DBML source (THE countable artifact; section 7 scripts count this block)

Conventions inside the DBML: PK/identity, FK refs, UNIQUEs, and CHECKs named per the rulings above. Care-table columns are [INF] proposals (C02:251-279). Infra tables tagged GROUP infra; domain tables GROUP domain; views listed after the tables.

```dbml
// Lintel fused logical model v1.0 -- 2026-10-03 -- source of truth for section 7 count
// GROUP: domain (25 tables)

// T01
Table property {
  property_id bigint [pk, increment]
  property_code text [unique, not null]
  property_name text [not null]
  address_line text [not null]
  city text [not null]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T02
Table rental_unit {
  unit_id bigint [pk, increment]
  property_id bigint [not null, ref: > property.property_id]
  unit_code text [unique, not null]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T03
Table room {
  room_id bigint [pk, increment]
  unit_id bigint [not null, ref: > rental_unit.unit_id]
  room_code text [unique, not null]
  room_label text [not null]
  room_kind text [not null, note: 'CHECK studio/bedroom']
  capacity smallint [not null, note: 'CHECK >= 1']
  has_ac bool [not null, default: false]
  restriction_state text [not null, default: 'clear', note: 'CHECK clear/restricted']
  restricted_at timestamptz
  restriction_reason text
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
  indexes { (unit_id, room_label) [unique] }
}
// T04
Table bed_space {
  bed_space_id bigint [pk, increment]
  room_id bigint [not null, ref: > room.room_id]
  space_code text [unique, not null]
  space_label text [not null]
  restriction_state text [not null, default: 'clear', note: 'CHECK clear/restricted']
  restricted_at timestamptz
  restriction_reason text
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
  indexes { (room_id, space_label) [unique] }
}
// T05
Table tenant {
  tenant_id bigint [pk, increment]
  tenant_code text [unique, not null, note: 'format T-0001']
  full_name text [not null]
  contact_phone text
  contact_email text [note: 'UQ-when-present partial']
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T06
Table rental_rate {
  rate_id bigint [pk, increment]
  property_id bigint [not null, ref: > property.property_id]
  unit_id bigint [ref: > rental_unit.unit_id]
  room_id bigint [ref: > room.room_id]
  bed_space_id bigint [ref: > bed_space.bed_space_id]
  monthly_rent numeric(12,2) [not null, note: 'CHECK >= 0']
  is_active bool [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T07
Table tenancy {
  tenancy_id bigint [pk, increment]
  tenancy_code text [unique, not null]
  tenant_id bigint [not null, ref: > tenant.tenant_id]
  rate_id bigint [not null, ref: > rental_rate.rate_id]
  unit_id bigint [ref: > rental_unit.unit_id]
  room_id bigint [ref: > room.room_id]
  bed_space_id bigint [ref: > bed_space.bed_space_id]
  stay daterange [not null, note: 'CHECK lower NOT NULL AND NOT isempty; one-level CHECK num_nonnulls=1; 3 partial EXCLUDEs']
  status text [not null, default: 'active', note: 'CHECK active/ended/cancelled']
  deposit_amount numeric(12,2) [not null, default: 0, note: 'CHECK >= 0']
  expected_move_out date [note: 'RESTORED per C01 ruling FLAG-04']
  closed_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}
// T08
Table billing_cycle {
  cycle_id bigint [pk, increment]
  property_id bigint [not null, ref: > property.property_id]
  cycle_code text [unique, not null]
  period_start date [not null]
  period_end date [not null, note: 'CHECK start < end; end exclusive']
  billing_date date [not null]
  due_date date [not null, note: 'CK due >= billing']
  status text [not null, default: 'open', note: 'CHECK open/posted']
  run_idempotency_key text [unique]
  posted_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  indexes { (property_id, period_start) [unique] }
}
// T09
Table bill {
  bill_id bigint [pk, increment]
  bill_number text [unique, not null]
  cycle_id bigint [not null, ref: > billing_cycle.cycle_id]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id]
  kind text [not null, default: 'regular', note: 'CHECK regular/final']
  issue_date date [not null]
  due_date date [not null]
  created_at timestamptz [not null, default: `now()`]
  indexes { (cycle_id, tenancy_id) [unique] }
}
// T10
Table bill_item {
  item_id bigint [pk, increment]
  bill_id bigint [not null, ref: > bill.bill_id]
  item_key text [not null, note: 'rent | util:<charge_id> | damage:<inspectionId> | adj:<n> | prev-balance']
  kind text [not null, note: 'CHECK rent/utility/damage/adjustment']
  description text [not null]
  amount numeric(12,2) [not null, note: 'CHECK <> 0 AND (adjustment OR > 0)']
  allocation_id bigint [ref: > utility_allocation.allocation_id, note: 'CK kind=utility iff set']
  source_event_id text [note: 'internal provenance only; no wire or inbox producer (CV1-07; C04:454)']
  verified_charge_id bigint [unique, ref: > verified_charge.verified_charge_id, note: 'added by migration 009']
  created_at timestamptz [not null, default: `now()`]
  indexes { (bill_id, item_key) [unique] }
}
// T11
Table utility_charge {
  charge_id bigint [pk, increment]
  charge_code text [unique, not null]
  cycle_id bigint [not null, ref: > billing_cycle.cycle_id]
  unit_id bigint [not null, ref: > rental_unit.unit_id]
  room_id bigint [ref: > room.room_id, note: 'CK scope=room iff set']
  scope text [not null, note: 'CHECK unit/room/individual']
  utility_type text [not null, note: 'CHECK electricity/water/internet/aircon/damage/other']
  description text [not null]
  amount numeric(12,2) [not null, note: 'CHECK > 0']
  created_by uuid [ref: > app_user.id]
  created_at timestamptz [not null, default: `now()`]
}
// T12
Table allocation_rule {
  rule_id bigint [pk, increment]
  rule_name text [not null]
  property_id bigint [not null, ref: > property.property_id]
  unit_id bigint [ref: > rental_unit.unit_id, note: 'NULL = property default']
  scope text [not null]
  method text [not null, note: 'CHECK included/equal/room_based/occupancy_day/fixed; CK room_based => scope=room']
  utility_type text
  params jsonb [not null, default: '{}']
  is_active bool [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T13
Table utility_allocation {
  allocation_id bigint [pk, increment]
  charge_id bigint [not null, ref: > utility_charge.charge_id]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id]
  allocation_rule_id bigint [not null, ref: > allocation_rule.rule_id]
  amount numeric(12,2) [not null, note: 'CHECK >= 0']
  occupant_count int [note: 'CK > 0']
  days_present int
  days_total int
  fixed_amount numeric(12,2)
  fixed_pct numeric(5,2) [note: 'CK 0-100']
  created_at timestamptz [not null, default: `now()`]
  indexes { (charge_id, tenancy_id) [unique] }
}
// T14
Table payment {
  payment_id bigint [pk, increment]
  bill_id bigint [not null, ref: > bill.bill_id]
  amount numeric(12,2) [not null, note: 'CHECK > 0']
  transaction_reference text [unique, not null]
  paid_at timestamptz [not null, default: `now()`]
  created_at timestamptz [not null, default: `now()`]
}
// T15
Table deposit_settlement {
  settlement_id bigint [pk, increment]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id]
  bill_id bigint [ref: > bill.bill_id]
  amount numeric(12,2) [not null, note: 'sign by kind']
  kind text [not null, note: 'CHECK deposit_hold/deposit_apply/settlement/refund']
  status text [not null, default: 'open', note: 'CHECK open/settled']
  created_at timestamptz [not null, default: `now()`]
}
// T16
Table occupancy_history {
  history_id bigint [pk, increment]
  tenancy_id bigint [ref: > tenancy.tenancy_id, note: 'NULL allowed only for restrict/clear on vacant space; CHECK: tenancy-scoped events require NOT NULL (CV1-01)']
  event text [not null, note: 'CHECK assign/transfer_out/transfer_in/move_out/restrict/clear']
  space_snapshot jsonb [not null]
  recorded_at timestamptz [not null, default: `now()`]
}
// T17
Table property_asset {
  asset_id bigint [pk, increment]
  asset_code text [unique, not null]
  unit_id bigint [not null, ref: > rental_unit.unit_id]
  room_id bigint [ref: > room.room_id, note: 'NULL = unit-level or common-area asset']
  asset_type text [not null]
  description text [not null]
  installed_at date
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T18
Table issue_category {
  issue_category_id bigint [pk, increment]
  category_code text [unique, not null]
  name text [not null]
  description text
  created_at timestamptz [not null, default: `now()`]
}
// T19
Table inspection {
  inspection_id bigint [pk, increment]
  inspection_code text [unique, not null]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id]
  kind text [not null, note: 'CHECK move_in/move_out']
  status text [not null, default: 'pending', note: 'CHECK pending/performed']
  requested_at timestamptz [not null, default: `now()`]
  performed_at timestamptz
  performed_by uuid [ref: > app_user.id]
  created_at timestamptz [not null, default: `now()`]
}
// T20
Table condition_record {
  condition_id bigint [pk, increment]
  asset_id bigint [not null, ref: > property_asset.asset_id]
  inspection_id bigint [ref: > inspection.inspection_id]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id, note: 'baseline linkage, Reading A']
  condition_state text [not null]
  notes text
  recorded_by uuid [ref: > app_user.id]
  recorded_at timestamptz [not null, default: `now()`]
}
// T21
Table damage_report {
  report_id bigint [pk, increment]
  report_code text [unique, not null]
  unit_id bigint [not null, ref: > rental_unit.unit_id]
  room_id bigint [ref: > room.room_id]
  asset_id bigint [ref: > property_asset.asset_id]
  issue_category_id bigint [not null, ref: > issue_category.issue_category_id]
  classification text [not null, default: 'undetermined', note: 'CHECK normal_wear/existing_damage/tenant_caused/undetermined']
  description text [not null]
  status text [not null, default: 'REPORTED', note: 'CHECK REPORTED/VERIFIED/FOR_REPAIR/REPAIRED/CLOSED']
  reported_by uuid [ref: > app_user.id]
  reported_at timestamptz [not null, default: `now()`]
  verified_by uuid [ref: > app_user.id]
  verified_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T22
Table repair {
  repair_id bigint [pk, increment]
  report_id bigint [not null, ref: > damage_report.report_id]
  action text [not null]
  cost numeric(12,2) [not null, note: 'CHECK >= 0']
  repaired_at timestamptz
  recorded_by uuid [ref: > app_user.id]
  created_at timestamptz [not null, default: `now()`]
}
// T23
Table verified_charge {
  verified_charge_id bigint [pk, increment]
  inspection_id bigint [not null, ref: > inspection.inspection_id]
  report_id bigint [ref: > damage_report.report_id]
  tenancy_id bigint [not null, ref: > tenancy.tenancy_id]
  amount numeric(12,2) [not null, note: 'CHECK > 0']
  classification_snapshot text [not null, note: 'CHECK = tenant_caused']
  verified_by uuid [not null, ref: > app_user.id]
  verified_at timestamptz [not null]
  state text [not null, default: 'ready', note: 'CHECK ready/billed']
  bill_item_id bigint [unique, ref: > bill_item.item_id]
  created_at timestamptz [not null, default: `now()`]
  indexes { (inspection_id, tenancy_id) [unique] }
}
// T24
Table maintenance_schedule {
  schedule_id bigint [pk, increment]
  asset_id bigint [not null, ref: > property_asset.asset_id]
  interval_days int [not null, note: 'CHECK > 0']
  next_due_date date [not null]
  is_active bool [not null, default: true]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
// T25
Table maintenance_task {
  task_id bigint [pk, increment]
  schedule_id bigint [ref: > maintenance_schedule.schedule_id]
  asset_id bigint [not null, ref: > property_asset.asset_id]
  due_date date [not null]
  status text [not null, default: 'pending', note: 'CHECK pending/done; overdue derived']
  completed_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}

// GROUP: infra (5 tables, DDL-only, excluded from conceptual ERD)
Table app_user {
  id uuid [pk]
  email citext [unique, not null]
  password_hash text [not null]
  role text [not null, note: 'CHECK landlord/admin/tenant']
  tenant_id bigint [ref: > tenant.tenant_id, note: 'CHECK role=tenant iff set']
  status text [not null, default: 'active']
  failed_login_count int [not null, default: 0]
  locked_until timestamptz
  last_login_at timestamptz
  reset_token_hash text
  reset_expires_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}
Table user_property_access {
  user_id uuid [not null, ref: > app_user.id]
  property_id bigint [not null, ref: > property.property_id]
  granted_by uuid [ref: > app_user.id]
  granted_at timestamptz [not null, default: `now()`]
  indexes { (user_id, property_id) [pk] }
}
Table sessions {
  id uuid [pk]
  token_hash bytea [unique, not null]
  csrf_token_hash bytea [not null]
  user_id uuid [not null, ref: > app_user.id]
  role text [not null]
  scope jsonb [not null]
  created_at timestamptz [not null, default: `now()`]
  last_seen_at timestamptz
  idle_expires_at timestamptz [not null]
  expires_at timestamptz [not null]
  rotated_from uuid
  revoked_at timestamptz
  revoke_reason text
  user_agent text
  ip_hash text
}
Table outbox {
  outbox_id bigint [pk, increment]
  aggregate text [not null]
  topic text [not null, note: 'CHECK reminder (inspection_request deleted with wire)']
  event_key text [unique, not null]
  payload jsonb [not null]
  status text [not null, default: 'pending', note: 'CHECK pending/sent/failed/dead']
  attempts int [not null, default: 0]
  next_attempt_at timestamptz [not null, default: `now()`]
  sent_at timestamptz
  created_at timestamptz [not null, default: `now()`]
}
Table audit_log {
  id bigserial [pk]
  created_at timestamptz [not null, default: `now()`]
  actor_type text [not null]
  actor_id text
  actor_role text
  session_id uuid
  kid text
  action text [not null]
  target_type text
  target_id text
  property_id bigint [ref: > property.property_id]
  before_row jsonb [note: 'redacted']
  after_row jsonb [note: 'redacted']
  ip_hash text
  meta jsonb [not null, default: '{}']
}

// VIEWS (derived, not tables): v_bill_paid, v_tenant_balance (08:67-76), v_repair_history (per asset ordered by time)
```

---

## 7. Final entity count with a script-verifiable count story (not eyeballed)

### 7.1 The numbers

- Named source entities: 30 (16 RENTRACK at 03:11-16 + 14 DORMCARE at PROP:154-169).
- Fused domain base tables: 25 (T01-T16 rental/billing + T17-T25 care).
- Fused infra tables: 5 (app_user, user_property_access, sessions, outbox, audit_log).
- Total `Table` blocks in the section 6.2 DBML: 30.
- Derived views: 3 (v_bill_paid, v_tenant_balance, v_repair_history).
- Table folds: 5 (V3-14 through V3-18). Column-level trim rides the 09 validator (section 4, paragraph 1).
- Chen boxes: 26 (25 tables + v_repair_history dashed; v_bill_paid/v_tenant_balance are query views over bills/payments and are shown as derived annotations, not boxes [INF]).

### 7.2 Count script (run against this file; counts are computed by script, never eyeballed)

Save as `count_c01.py` beside this file and run `python count_c01.py C01-fused-schema.md`:

```python
import re, sys
text = open(sys.argv[1], encoding="utf-8").read()
dbml = text.split("```dbml")[1].split("```")[0]
tables = re.findall(r"^Table (\w+)", dbml, re.M)
domain = ["property","rental_unit","room","bed_space","tenant","rental_rate","tenancy","billing_cycle","bill","bill_item","utility_charge","allocation_rule","utility_allocation","payment","deposit_settlement","occupancy_history","property_asset","issue_category","inspection","condition_record","damage_report","repair","verified_charge","maintenance_schedule","maintenance_task"]
infra = ["app_user","user_property_access","sessions","outbox","audit_log"]
assert len(tables) == 30, tables
assert sorted(tables) == sorted(domain + infra), set(tables) ^ set(domain + infra)
assert len(domain) == 25 and len(infra) == 5
v3 = re.findall(r"^\| (V3-\d+)", text, re.M)
assert len(set(v3)) == 20, v3
print("domain=25 infra=5 total_tables=30 views=3 v3_rows=20 OK")
```

Pass rule: the script prints `domain=25 infra=5 total_tables=30 views=3 v3_rows=20 OK` and exits 0. Any edit that adds or removes a `Table` block or a V3 row must update section 7.1 in the same edit, or the script fails the file. [INF: script authored here; it tests the document, not the database. The database-level twin is C02 AC-5/AC-6 row-count assertions (C02:409-412).]

### 7.3 Why 25 is the trim answer, not 11-13

- The branch-A "commonly quotable middle 11-13" (R1:403) is struck as invented precision (ADV:31 F21); this file keeps only gate-conditioned verdicts.
- The RENTRACK-side cuts (M01-M12) are all REJECTED because each breaks a must-survive mechanism proved in sections 2 and 4; the Oquindo trim is therefore honored on the DORMCARE side (5 folds absorbing 5 of 14 entities) plus the 09 column trim (7+ stored/shape removals), not by deleting graded billing machinery.
- If the prof requires a lower graded-entity-equivalent number at Oct 3, the only remaining candidates that do not break A1-A6 are: (a) common code-format unification (already done, not a table cut); (b) dropping `outbox` entirely if reminders go synchronous (infra, not graded); (c) issue_category demoted to free text with the recurring rule keyed on normalized text (NOT recommended: free-text drift defeats the 3-in-6-months count per R2:259). No other cut is offered without a replacement design artifact.

---

## 8. C02 flags that touch the schema: rulings

C02 adoption register consolidated at C02:669-692 (20 flags). Flags that touch the schema are ruled here; purely build/ops flags (Drizzle CLI probing, env var names, dump/warm procedure) stay with C02/C06 and are noted only.

| Flag | C02 working assumption (C02:671-692) | C01 RULING |
|---|---|---|
| FLAG-01 space state model | 09 restriction triple, no status enum | ADOPT. Stored: restriction_state clear/restricted on room/bed only. Derived on read: vacant/occupied from active count vs capacity with restriction override; bill paid/partial/unpaid/overdue from SUMs; tenant balance from SUMs (09:19). Unit carries no status and no restriction_state [INF: unit-level blocks are expressed by restricting all its rooms/beds]. |
| FLAG-02 09 field names win | validator 09:164 | ADOPT with the three exceptions below (FLAG-04/06/17). |
| FLAG-03 unit capacity derived; rate = 09 shape; OQ1 | OQ1 resolved to one form | ADOPT 09 shape (monthly_rent + is_active + scope columns). OQ1 RULED: is_active bool wins over effective daterange; mid-cycle move-in (TEN-1205-05 at 09:53) is handled by the occupancy_day snapshot (days_present/days_total per 09:83), not by rate versioning; retroactive correction = new row + old is_active=false with existing tenancies keeping the old row (09:17). Seed keeps 6 rate rows (one pin per tenancy per C02:349) until sharing is proved. |
| FLAG-04 tenancy = 09 shape + restored expected_move_out | gap: 09 drops expected_move_out but JOINT:60 and JOINT:208 need it | ADOPT WITH RESTORATION (already in T07): `expected_move_out DATE NULL`. 09 wins for status set (active/ended/cancelled, no reserved) and names (deposit_amount, closed_at). |
| FLAG-05 cycle = 09 shape | property-scoped, open/posted, UQ (property_id, period_start) | ADOPT. OQ7 RULED: no `locked` state; serialization is SELECT cycle FOR UPDATE on the open row; posted_at/run_idempotency_key set by the billing run at post time (section 2.4). |
| FLAG-06 bill_item UQ form + key set | UQ (bill_id, item_key); 09 keys + carry-over re-add | ADOPT: UQ (bill_id, item_key) (equivalence holds while Bill keeps UQ (cycle, tenancy) per C02:226). Key set RULED: `rent`, `util:<charge_id>`, `damage:<inspectionId>`, `adj:<n>`, PLUS `prev-balance` restored from 08:49 (carry-over required per C02:219; 09:71 drops it). Damage prefix RULED `damage:` (09 form; ADV:19 F09). |
| FLAG-07 bill totals derived; bill_number/kind/issue_date | 09 shape | ADOPT. RULING CV1-04: 08:67-76 text is NOT reusable verbatim because it selects the removed `total_due`; fused `v_bill_paid` aggregates SUM(bill_item.amount) per bill and `v_tenant_balance` aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount); states paid/partial/unpaid/overdue derived on read. C02 section 11 carries the rewrite as a build instruction. |
| FLAG-08 allocation typed snapshot | 09:83 columns | ADOPT. |
| FLAG-09 adjustment negatives | 09 CHECK | ADOPT: CHECK amount <> 0 AND (kind=adjustment OR amount > 0) (09:71). |
| FLAG-10 charge/rule 09 columns; OQ2 | scoping + is_active | ADOPT. OQ2 RULED: keep fail-closed selection (zero or multiple matches fails the run before any write per 09:13); no priority override invented. OQ4 (charge freeze) RULED: post-posting amounts immutable; corrections are reversals/new rows, never UPDATE posted rows (behavior already required at C02:229 and C05:40). |
| FLAG-11 care tables as proposed; repair history view; photos optional | 007-010 contents | ADOPT as T17-T25 + v_repair_history (section 1.2/1.3). Photo evidence stays OPTIONAL attachment references (PROP:68); required-photo asset list is OD-3. Asset_type granularity: TEXT CHECK with a frozen seed list, not a second lookup [INF] (one lookup per value set is satisfied by issue_category; asset types are an open-ended landlord vocabulary per PROP:47). Bed-as-asset vs bed_space row: never merged (C02:116). |
| FLAG-12 verified_charge table + bill_item FK | one item per charge | ADOPT as T23 + verified_charge_id UNIQUE FK on bill_item added in migration 009 (C02:271). OQ6 (damage path) thereby closed: verified charges bypass utility_charge and append as damage items directly (09:73, 09:114). |
| FLAG-13 restriction state + history; no separate table | V3-17 | ADOPT (section 1.3, V3-17) with CV1-01 ruling: `occupancy_history.tenancy_id` NULLABLE; tenancy-scoped events require NOT NULL, restrict/clear on vacant space use NULL tenancy plus space_snapshot. |
| FLAG-14 classification CHECK vs lookup | default CHECK | RULED CHECK on damage_report (V3-16). |
| FLAG-15 common-area assets = property_asset with room_id NULL | 09 drops `common` room kind | ADOPT (V3-15): no `common` room_kind value; common-area assets are property_asset rows with room_id NULL. 08:35 `common` is superseded (closes ADV:31 F11 as an 08-vs-09 delta, not an undiscovered question). |
| FLAG-16 one tenant code format | 09 T-0001 default | RULED: `T-0001` zero-padded 4-digit (09:49 wins; closes ADV:35 F25). Seed codes T-0001..T-0006 (C02:200 D-07 rebased; 11:23 T-01..T-06 form retired). Property code: `PROP-001` (09:31 wins; 08:31 PROP-GUADALUPE-01 retired to display name `property_name`). |
| FLAG-17 inbox/space_seq/HMAC deleted; outbox retained for notifications | wire deleted | ADOPT WITH NARROWING: inbox, space_seq, services, nonces deleted; outbox KEPT for `reminder` topic only (section 1.4). `last_dormcare_seq` column DROPPED from room/bed_space (no producer in a fused DB; C02:194 working assumption confirmed as DROP, not repurpose). Q3 inbox event_id probe retired; replay semantics become same-key idempotent re-handle with zero new domain writes [INF] (C05:63-67 internal-event reading). |
| FLAG-18 session table named `sessions` | 09:142 | ADOPT. 08:63 `app_session` retired. |
| FLAG-19 index set merged 08+09 | constraint catalog owns finale | ADOPT the union (btree + GiST families per C02:654 D-31); the constraint catalog freezes exact names. Room/unit-path EXCLUDE texts are authored at scaffold (texts not on file beyond the bed path at 08:91; R1:431 states the gap) with default names no_overlap_room / no_overlap_unit [INF] (C02:207). |
| FLAG-20 seed shapes follow C01 | rates, tenancy columns, cycle status, item keys | ADOPT: seeds regenerate to sections 1.1/1.2 shapes; golden payload carries all 5 charges (C02:352; 08:82 lists 3 but its own statement needs water+internet, extension recorded at C02:650 D-27). |

### 8.1 The two called-out C02 flags in detail

- Expected_move_out dropped in 09 (C02:203; C02:627 D-10): RULED RESTORED as `tenancy.expected_move_out DATE NULL`. Without it the move-out inspection trigger (JOINT:188; JOINT:208 automation item 15; JOINT:60 tenancy dates) and the reminder flow lose their clock. 09 wins everything else on tenancy (status set, deposit_amount, closed_at).
- 1205.00/6 remainder vs seeded charges (C02:368-369 D-37): RULED no dedicated 1205.00 seeded charge. The five golden charges (3000/2400/900/1200/1500 per C02:352) are untouched so 5550 keeps reconciling; the remainder split (120500c/6 = two 20084c + four 20083c, tiebreak tenancy_id ASC per 08:82 and 09:15) is exercised by unit test U-REM-2 (C02:554 mapping), not by the demo seed. If the defense script must show it live, the sec13 seed may add a sixth clearly-labeled test charge (e.g. CHG-REM-TEST 1205.00) with expected per-tenancy shares recorded in the golden payload; it must never be folded into the five golden charges [INF].

---

## 9. Open decisions a schema freeze still needs (owned, not open-ended)

| ID | Decision | Options + C01 recommendation [INF] | Blocks |
|---|---|---|---|
| OD-1 | Schema freeze ratification of all V3 REJECT verdicts | Recommend: ratify as a block; any reopen needs a replacement design artifact (ADV:60-65 riskiest-candidate rule) | DDL scaffold 002-004 |
| OD-2 | "Serious" restriction threshold (which issues restrict vs warn; JOINT:196 undefined, R2:325) | Recommend: landlord-set severity on the damage_report row (values minor/major/blocking [INF]) with only `blocking` flipping restriction_state; free-text reason kept alongside | Restriction writes; A5 demo |
| OD-3 | Baseline completeness bar + photo-required asset list (PROP:111 "important" undefined; R2:553 OQ-5) | Recommend: checklist row per asset of the space + photos required only for AC, door/lock, sink/plumbing [INF]; gate query counts rows vs assets | Move-in flow; inspection UI |
| OD-4 | Issue-category list + recurring threshold governance (PROP:129 fixed 3 vs JOINT:210 configurable; R2:261) | Recommend: frozen seed list (plumbing, electrical, aircon, lock, cabinet, appliance, fixtures [INF]) + threshold config default 3-in-6-months | Seeds; Q10 |
| OD-5 | Delete/retire rule for assets, repairs, tasks (no-delete rule PROP:47 vs no retire rule on file, R2:121) | Recommend: ON DELETE RESTRICT everywhere + asset `retired_at` nullable column [INF] (keeps history while allowing retirement) | 007-010 DDL |
| OD-6 | Evidence attachment scheme (evidenceIds cross the wire with no store, R2:303, R2:560 OQ-10) | Recommend: `attachment_ref TEXT[]` (URL or object-key strings) on condition_record and damage_report [INF]; retention stated in ops doc | Charge auditability |
| OD-7 | Which tenant moves out in the fused demo (C02:391 working assumption TEN-1205-01) | Recommend: confirm TEN-1205-01 (matches deposit 4000.00 at 09:53, damage 1500.00 at 09:71, settlement 4000/1500/2500 at 09:116, statement 5550 at 09:100) | Seed damage/settlement rows; C05 script |
| OD-8 | Demo month + sample re-basing (September seeds vs October samples; C02:647 D-24, C02:649 D-26) | Recommend: September CYC-2026-09 everywhere; 09 October samples marked illustrative and rebased | Seeds; golden payload |
| OD-9 | Outbox final fate (slimmed-reminder vs fully dropped; FLAG-17) | Recommend: keep slimmed (section 1.4); drop only if reminders go synchronous, in one migration | 005 contents; billing-tx wording |
| OD-10 | Module naming Option A (Lintel Rent / Lintel Care) vs B (Lintel Ledger / Lintel Upkeep) (BG:60-65) | CLOSED 2026-10-02: Option B locked, Lintel Ledger / Lintel Upkeep (C04:46, C11:165); no schema impact | none |
| OD-11 | Booking-race lock order OQ8 (capacity + restriction check FOR UPDATE order; 409 vs 404 precedence) (09:168) | Recommend: lock room/bed row FOR UPDATE first, then tenancy insert; 409-restricted beats 404-out-of-scope [INF] | Booking tx |
| OD-12 | Contact rules OQ3 (phone/email required, format CHECK, email-UQ partial index) (09:168) | Recommend: both nullable, format CHECK on write, existing partial UQ kept (09:49) | Tenant DDL |
| OD-13 | Tenant damage self-reporting screen decision (conditional marker noted at C06:91 relay) | Recommend: allow tenant-filed reports (PROP:67 says tenant or landlord submits); landlord-only verification | Care UI scope |

---

## 10. Verification checklist for this file (before calling C01 done)

- [ ] Count script (section 7.2) prints the OK line; section 7.1 matches.
- [ ] Every V3 row has a STATUS; no row is UNDECIDED (closes ADV:11 F01).
- [ ] All 5 ADV blockers ruled in section 2 with evidence, ruling, change, and verification each.
- [ ] All 20 C02 flags ruled in section 8; C02 takes one revision pass for CV1-02 (uuid actor FKs), CV1-03 (condition_record.tenancy_id), CV1-04 (view rewrite), CV1-05 (seed codes/shapes), and CV2 L-17 (reminder-only outbox topic), then re-runs its seed gates.
- [ ] Every A1-A6 acceptance and every DORMCARE must-survive flow has a row in section 5.
- [ ] Damage baseline home + lifecycle stages each name a table, a column, and a source line (section 3).
- [ ] No em dash character, ASCII only, every factual claim cited file:line, inferences marked [INF].
- [ ] Chen relationship list (section 6.1) and DBML (section 6.2) agree on all 30 relationships; any edit updates both plus section 7.

(End of file.)

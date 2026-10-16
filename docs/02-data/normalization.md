# Lintel Normalization

Status: DRAFT v0.1 with live rulings. Formal freeze pending; isolated PG16 implementation evidence exists. The October 10 presentation is deferred.
Source: C01-fused-schema.md (fused schema, fix wave 2026-10-02, RV pass 2026-10-03) and
C02-data-build.md (data-build spec); RENTRACK 03, 04, 08, 09, 11, 12, 15; DORMCARE PROP;
JOINT concept. Reading key in section 0.
Companion files: erd-draft.md (ERD and inventory), erd.dbml (countable DBML source of truth,
a copy of the C01 DBML block with a header and one note edit), damage-flow-draft.md (damage lifecycle).
Product: Lintel, one app, one PostgreSQL 16 database, one UI. Modules: Lintel Ledger (rental
and billing) and Lintel Upkeep (condition and maintenance), per docs/06-brand/brand-guide.md
Option B pick 2026-10-02.
ASCII only, hyphens only, no em dash by design. [INF] marks inferred or designed content.

Method: every functional dependency (FD) below is stated against the declared logical model in
erd.dbml (erd.dbml:3-5 states the copy provenance). Each cluster walks 1NF to 3NF in holds,
violates, decomposes form. holds: what the fused shape satisfies. violates: the pre-fused or
naive shape the design avoids, with that shape's source. decomposes: the relation split that
resolves it. Level definitions, per the course basis at 03:4 and 08:3 (IM Mod2, ERD and keys,
1NF-3NF): 1NF means atomic columns and no repeating groups; 2NF means no partial dependency on
part of a composite key; 3NF means no transitive dependency on a non-key determinant. Nothing
here is executed; applied DDL plus the golden fixture outrank any document (repo AGENTS.md,
source-of-truth item 5). Care-table column sets are [INF] proposals pending freeze ratification
(C01 section 1.2; C02 section 2.5).

## 0. Reading key and notation

| Key | File |
|---|---|
| 03 | docs/reference/historical/01-RENTRACK-Group4/03-Data-Model.md |
| 04 | docs/reference/historical/01-RENTRACK-Group4/04-Billing-Math.md |
| 08 | docs/reference/historical/01-RENTRACK-Group4/08-ERD-and-DDL.md |
| 09 | docs/reference/historical/01-RENTRACK-Group4/09-Data-Dictionary.md |
| 11 | docs/reference/historical/01-RENTRACK-Group4/11-Migrations-and-Seeds.md |
| 12 | docs/reference/historical/01-RENTRACK-Group4/12-Billing-Engine.md |
| 15 | docs/reference/historical/01-RENTRACK-Group4/15-Testing-Plan.md |
| PRD | docs/reference/historical/01-RENTRACK-Group4/01-PRD.md |
| PROP | docs/reference/historical/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md |
| JOINT | docs/reference/historical/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md |
| C01 | docs/reference/planning-snapshot/consolidation/C01-fused-schema.md |
| C02 | docs/reference/planning-snapshot/consolidation/C02-data-build.md |

FD notation: X -> Y reads X functionally determines Y. Candidate keys are listed per cluster,
primary key first. "In 3NF" means 1NF, 2NF, and 3NF all hold. BCNF is checked in section 9.
Model size: 25 domain tables plus 5 infra tables (erd-draft.md section 1; C01:47, C01:96).

## 1. Cluster: spatial hierarchy (property, rental_unit, room, bed_space)

Candidate keys (relation shapes erd.dbml:24-68; key semantics 09:31-43; legacy composite forms
at C02:195):
- property: property_id (PK), property_code (UQ).
- rental_unit: unit_id (PK), unit_code (UQ).
- room: room_id (PK), room_code (UQ), (unit_id, room_label) (UQ).
- bed_space: bed_space_id (PK), space_code (UQ), (room_id, space_label) (UQ).

Functional dependencies:
- property_id -> property_code, property_name, address_line, city, created_at, updated_at.
- unit_id -> property_id, unit_code, created_at, updated_at.
- room_id -> unit_id, room_code, room_label, room_kind, capacity, has_ac, restriction_state,
  restricted_at, restriction_reason, timestamps.
- bed_space_id -> room_id, space_code, space_label, restriction_state, restricted_at,
  restriction_reason, timestamps.
- Cross-relation chain: bed_space_id -> room_id -> unit_id -> property_id. The chain is resolved
  by join; a unit is never stored redundantly (03:7; 08:18).
- Reverse keys: property_code -> property_id; (unit_id, room_label) -> room_id;
  (room_id, space_label) -> bed_space_id. No schema change; makes the BCNF check self-contained.

Walkthrough:
- 1NF
  - holds: all columns atomic; one row per space grain; no arrays or repeating groups over rooms
    or beds (09:39-43).
  - violates: a unit row carrying a room list or bed list would violate; the frozen shape keeps
    one row per grain [INF].
  - decomposes: property, rental_unit, room, bed_space.
- 2NF
  - holds: single-column identity keys; the composite alternate keys (unit_id, room_label) and
    (room_id, space_label) determine their full rows, so no partial dependency exists.
  - violates: none.
  - decomposes: no further split.
- 3NF
  - holds: no relation stores an ancestor's attributes; unit capacity is derived as
    SUM(room.capacity) and never stored (09:33-35; validator 09:164); occupancy state is derived
    from active stays, never a status column on the space (09:19; C01 FLAG-01, C01:735).
  - violates: the 08 form stored unit_no, a stored capacity, and space status enums (08:33-37);
    carrying a property address or a derived capacity into a child table is transitive or derived
    and would drift on update.
  - decomposes: four relations, exactly one parent FK per child row (03:7).

Verdict: in 3NF. BCNF: section 9.

## 2. Cluster: tenancy and rate (tenant, rental_rate, tenancy)

Candidate keys (erd.dbml:71-107; 09:49-57):
- tenant: tenant_id (PK), tenant_code (UQ), contact_email (UQ when present, partial).
- rental_rate: rate_id (PK).
- tenancy: tenancy_id (PK), tenancy_code (UQ).

Functional dependencies:
- tenant_id -> tenant_code, full_name, contact_phone, contact_email, timestamps. contact_email
  -> tenant_id on rows where the email is present (partial UQ, 09:49).
- rate_id -> property_id, unit_id, room_id, bed_space_id, monthly_rent, is_active, timestamps
  (09:55-57).
- tenancy_id -> tenancy_code, tenant_id, rate_id, unit_id, room_id, bed_space_id, stay, status,
  deposit_amount, expected_move_out, closed_at, created_at (erd.dbml:93-107).
- Rate leg: tenancy_id -> rate_id -> monthly_rent. The tenancy stores the pinned FK, never the
  amount; a rate change is a new rate row with the old one is_active=false, and existing
  tenancies keep the old row (09:17; C01 FLAG-03, C01:737).
- Space leg: exactly one of unit_id, room_id, bed_space_id is set (one-level CHECK, 08:90;
  C02:205); the unit of a room or bed row is derived by join (03:7).
- Reverse keys: tenant_code -> tenant_id; tenancy_code -> tenancy_id. No schema change.

Walkthrough:
- 1NF
  - holds: atomic columns; contacts split into phone and email (09:49, superseding the single
    contact TEXT at 08:39); stay is one daterange value with the '[)' convention (09:21).
  - violates: none.
  - decomposes: tenant, rental_rate, tenancy; the deposit lifecycle lives in its own table.
- 2NF
  - holds: single-column keys; no partial dependency.
  - violates: none.
  - decomposes: none needed; transfer history stays rows, close upper(stay) and open a new row,
    never UPDATE (08:43; 09:53).
- 3NF
  - holds: no rate amount, space attribute, or property attribute is copied onto tenancy;
    deposit_amount is one tenancy term (09:17) while the hold, apply, settlement, and refund
    lifecycle lives in deposit_settlement rows (09:102-116; C01 V3-08 REJECTED, C01:199).
  - violates: writing monthly_rent onto tenancy would go stale on a rate change (09:17);
    collapsing the settlement lifecycle onto tenancy columns would erase four kinds and their
    status (C01 V3-08).
  - decomposes: tenant, rental_rate, tenancy, deposit_settlement.

Verdict: in 3NF. BCNF: section 9.

## 3. Cluster: billing cycle, bill, bill_item

Candidate keys (erd.dbml:109-148; 09:63-71):
- billing_cycle: cycle_id (PK), cycle_code (UQ), (property_id, period_start) (UQ),
  run_idempotency_key (UQ when set).
- bill: bill_id (PK), bill_number (UQ), (cycle_id, tenancy_id) (UQ).
- bill_item: item_id (PK), (bill_id, item_key) (UQ), verified_charge_id (UQ when set, added by
  migration 009).

Functional dependencies:
- cycle_id -> cycle_code, property_id, period_start, period_end, billing_date, due_date, status,
  run_idempotency_key, posted_at, created_at. (property_id, period_start) -> cycle_id;
  cycle_code -> cycle_id; run_idempotency_key -> cycle_id on rows where set (when non-NULL).
- bill_id -> bill_number, cycle_id, tenancy_id, kind, issue_date, due_date, created_at.
  (cycle_id, tenancy_id) -> bill_id; bill_number -> bill_id.
- (bill_id, item_key) -> item_id, kind, description, amount, allocation_id, source_event_id,
  verified_charge_id, created_at.
- No stored total: a bill total is SUM(item.amount), never typed (09:67; validator 09:164;
  C01:63).
- The cycle and tenancy legs of a line are reachable through bill, never stored on the line; the
  transitive case is section 8.
- Reverse keys: cycle_code -> cycle_id; bill_number -> bill_id; (cycle_id, tenancy_id) ->
  bill_id; (bill_id, item_key) -> item_id. No schema change.

Walkthrough:
- 1NF
  - holds: one row per statement line; item_key is the line's natural identifier with the frozen
    vocabulary rent, util:<charge_id>, damage:<inspectionId>, adj:<n>, prev-balance
    (erd.dbml:136-148; C01 FLAG-06, C01:740).
  - violates: one column per utility line on a bill row is a repeating group; line-per-row is the
    fix [INF].
  - decomposes: billing_cycle, bill, bill_item.
- 2NF
  - holds: kind, description, amount, and the nullable FKs depend on the full (bill_id, item_key)
    pair; bill_id alone does not determine a line.
  - violates: none.
  - decomposes: none needed.
- 3NF
  - holds: totals are not stored (09:67); the line duplicates neither cycle nor tenancy
    (section 8); the utility link is one FK, not copied share data (09:71).
  - violates: the 08 form stored bill.total_due (08:47), a derived value that can drift from
    SUM(items) after any correction; the validator removes it (09:164; C01 FLAG-07, C01:741).
  - decomposes: as above; totals exist only in the derived views (section 10).

Verdict: in 3NF. BCNF: section 9.

## 4. Cluster: utility charge, rule, allocation (Largest Remainder)

Candidate keys (erd.dbml:150-190; 09:75-83):
- utility_charge: charge_id (PK), charge_code (UQ).
- allocation_rule: rule_id (PK).
- utility_allocation: allocation_id (PK), (charge_id, tenancy_id) (UQ).

Functional dependencies:
- charge_id -> charge_code, cycle_id, unit_id, room_id, scope, utility_type, description, amount,
  created_by, created_at. charge_code -> charge_id. Guard: scope=room iff room_id set (09:75;
  08:51).
- rule_id -> rule_name, property_id, unit_id, scope, method, utility_type, params, is_active,
  timestamps. unit_id NULL means property default; CK method <> room_based OR scope = room
  (09:79; C01:66).
- (charge_id, tenancy_id) -> allocation_id, allocation_rule_id, amount, occupant_count,
  days_present, days_total, fixed_amount, fixed_pct, created_at.
- Charge invariant, not an FD: for every charge, SUM(allocation.amount) = charge.amount, checked
  in the billing transaction or the whole batch ROLLBACKs (09:15; 08:55; PRD:53; C02:229).
- Reverse key: (charge_id, tenancy_id) -> allocation_id. No schema change.
- Largest Remainder: shares are integer centavos. Floor each share, distribute leftover centavos
  by largest fractional remainder, break ties by tenancy_id ASC; the result guarantees
  SUM(shares) = total and byte-identical reruns (04:24; 12:20-27). Method weights (12:15):
  equal and room-based use weight 1 over N or M; occupancy-day uses days_present/days_total;
  fixed pct uses pct_bp/10000 (12:20-27; 04:15-19 names the five methods only). Tiebreak
  example: 120500c / 6 = 20083c remainder 2; the two lowest tenancy_id rows get 20084c and
  four get 20083c (04:35; 09:15).

Walkthrough:
- 1NF
  - holds: one row per share; snapshot columns are atomic (09:83).
  - violates: tenant-1..tenant-n share columns on the charge or space row are a repeating group;
    the allocation row is the fix [INF].
  - decomposes: utility_charge, allocation_rule, utility_allocation.
- 2NF
  - holds conditionally on the rule-uniformity invariant below: amount and every snapshot
    column depend on the full (charge_id, tenancy_id) pair; a share is meaningless under
    charge_id alone.
  - Rule uniformity [CANDIDATE, for the C07 register]: one rule is selected per charge
    (fail-closed before any write, C01:66) and recorded identically on every share of that
    charge as a frozen audit copy (C01:235; C01:465-478; C02:229). If ratified, charge_id ->
    allocation_rule_id holds and the per-share copy is controlled snapshot redundancy, not a
    2NF violation in the stored shape; the authoritative selection lives in the billing
    transaction and the per-row FK is provenance. Verify query, expect 0 rows:
    SELECT charge_id FROM utility_allocation GROUP BY charge_id
    HAVING COUNT(DISTINCT allocation_rule_id) > 1. Until the freeze ratifies this invariant,
    the 2NF holds claim is conditional.
  - violates: none other than the uniformity point above.
  - decomposes: none needed; the alternative (authoritative FK on utility_charge) is rejected
    unless the freeze moves it.
- 3NF
  - holds: each share is a fact with its own key, never a column on the space row; this is one of
    the two deliberate fixes (03:37; section 7). The snapshot columns record run-time inputs
    (occupant_count, day weights, fixed amount or pct) so statements reproduce (03:24; 09:83);
    they are stored inputs, not values derivable from current state [INF].
  - violates: per-tenant amounts on the charge row would lose the per-share key and the A6
    zero-variance check; the merge candidate UtilityCharge plus UtilityAllocation into one Split
    table is REJECTED for exactly that (C01 section 2.5, C01:144-149; V3-06, C01:197).
  - decomposes: the total stays once on utility_charge; shares stay on utility_allocation; the
    rule is referenced, not copied.

Verdict: in 3NF conditional on the rule-uniformity [CANDIDATE] ruling above (declared FDs only until C07 ratifies). BCNF: section 9.

## 5. Cluster: payments (payment)

Candidate keys (erd.dbml:193-200; 09:87-100):
- payment: payment_id (PK), transaction_reference (UQ).

Functional dependencies:
- payment_id -> bill_id, amount, transaction_reference, paid_at, created_at.
- transaction_reference -> payment_id (idempotency key; UQ, 09:94).
- bill_id does not determine a payment row: one bill accepts multiple payments (08:57; 09:98).

Walkthrough:
- 1NF
  - holds: atomic columns; multiple payments per bill are rows, not columns.
  - violates: none.
  - decomposes: no split needed.
- 2NF
  - holds: single-column keys.
  - violates: none.
  - decomposes: none.
- 3NF
  - holds: no balance, paid flag, or status column exists anywhere; due =
    SUM(bill_item.amount) and paid = SUM(payment.amount) are derived on read (04:28; 09:19;
    C01 FLAG-01, C01:735).
  - violates: a stored bill balance would duplicate the view and drift; carried balances flow as
    a next-cycle prev-balance line and an overpayment becomes credit forward, never an UPDATE
    (12:47; C02:219; C01 FLAG-06).
  - decomposes: payment facts stay append-only; money state stays in the views (section 10).

Verdict: in 3NF. BCNF: section 9.

## 6. Cluster: damage lifecycle

Care-table column sets are [INF] proposals anchored to the DORMCARE proposal text, pending freeze
ratification (C01 section 1.2; C02 section 2.5).

Candidate keys (erd.dbml:212-304; 09:114; C02:261-271):
- occupancy_history: history_id (PK).
- inspection: inspection_id (PK), inspection_code (UQ).
- condition_record: condition_id (PK).
- damage_report: report_id (PK), report_code (UQ).
- repair: repair_id (PK).
- verified_charge: verified_charge_id (PK), (inspection_id, tenancy_id) (UQ), bill_item_id (UQ
  when set).

Functional dependencies:
- history_id -> tenancy_id, event, space_snapshot, recorded_at. tenancy_id is nullable only for
  restrict and clear on vacant space (CV1-01 ruling, C01:70; erd.dbml:212-218).
- inspection_id -> inspection_code, tenancy_id, kind, status, requested_at, performed_at,
  performed_by, created_at (C02:261).
- condition_id -> asset_id, inspection_id, tenancy_id, condition_state, notes, recorded_by,
  recorded_at; append-only, corrections are new rows (PROP:47; C02:262).
- report_id -> report_code, unit_id, room_id, asset_id, issue_category_id, classification,
  description, status, reported_by, reported_at, verified_by, verified_at, timestamps.
  classification is one of four CHECK values: normal_wear, existing_damage, tenant_caused,
  undetermined (PROP:80-84; JOINT:149-154; V3-16). status is one of five stages, REPORTED to
  CLOSED (JOINT:139; the proposal's system-name first stage is a known label defect corrected to
  REPORTED, C02:268).
- repair_id -> report_id, action, cost, repaired_at, recorded_by, created_at (C02:269).
- verified_charge_id -> inspection_id, report_id, tenancy_id, amount, classification_snapshot,
  verified_by, verified_at, state, bill_item_id, created_at. Only tenant_caused and only
  post-verification rows are insertable (PROP:83; C02:270). The composite UQ ties one charge to
  one inspection and one tenancy (C02:270).
- 1:1 link: verified_charge_id -> exactly one bill_item of kind damage; bill_item.verified_charge_id
  is UNIQUE when set (C01:84; C02:271; JOINT:191-192). The link replaces the wire's per-item
  inbox event id (C02:118; C01 V3-19, C01:210).
- Reverse keys: inspection_code -> inspection_id; report_code -> report_id;
  (inspection_id, tenancy_id) -> verified_charge_id. No schema change.
- Baseline pointer: the move-in inspection_id for the tenancy IS the baseline; no flag column
  (C01 section 3.2, C01:163; PROP:109-111).

Walkthrough:
- 1NF
  - holds: one row per event, snapshot, report, repair, and charge; classification and status
    are single atomic CHECK values.
  - violates: none in the frozen shape.
  - decomposes: the six relations above; four DORMCARE entities without a table name their host,
    classification to a CHECK column, restriction to state plus events, repair history to a view
    (C01 section 1.3).
- 2NF
  - holds conditionally on the charge-tenancy equality invariant below: single-column keys;
    the composite verified charge UQ determines amount and classification on the full
    (inspection_id, tenancy_id) pair.
  - Tenancy equality [CANDIDATE, for the C07 register]: inspection already carries one
    tenancy (inspection.tenancy_id NOT NULL, C01:527-537), and verified_charge carries both
    FKs NOT NULL with UQ (inspection_id, tenancy_id) (C01:578-591; C02:270). The sources do
    not state whether verified_charge.tenancy_id must equal inspection.tenancy_id. Candidate
    ruling (a): charge tenancy must equal inspection tenancy, checked in the transaction,
    keeping the composite UQ as documented redundancy; UNIQUE(inspection_id) alone would then
    suffice and the composite is kept for the explicit pair guard. If a legitimate differ
    case exists, it must be given with an example before freeze. Verify query for ruling (a),
    expect 0 mismatches: SELECT vc.verified_charge_id FROM verified_charge vc
    JOIN inspection i ON i.inspection_id = vc.inspection_id
    WHERE vc.tenancy_id <> i.tenancy_id. Until ratified, the 2NF holds claim is conditional.
  - violates: none other than the equality point above.
  - decomposes: none needed.
- 3NF
  - holds: occupancy_history is an append-only fact table with its own key instead of status
    columns on the space row; this is the other deliberate fix (03:37; 09:118; C01 V3-09
    REJECTED, C01:200). Restriction is one stored state on room and bed_space plus two
    transitions in history (V3-17). Repair history is a view, not a base table (V3-18, C01:209).
    A maintenance task that finds damage files a damage_report instead of writing a second cost
    row (C01:86).
  - violates: status columns on a space row lose assign, transfer_out, transfer_in, move_out,
    restrict, and clear as separate events and their transfer pairing (09:128-130; C01 V3-09).
  - decomposes: care facts in their own tables; bill money facts stay in bill_item.

Verdict: in 3NF conditional on the tenancy-equality [CANDIDATE] ruling above (declared FDs only until C07 ratifies). BCNF: section 9.

## 7. The two deliberate 3NF fixes, called out

The normalization note at 03:37 names both: "Occupancy History and Utility Allocation are separate
fact tables (3NF fix): status and shares are derived facts with their own keys, never columns on
the space row. This avoids insertion/deletion/update anomalies per Lesson-02 Slide 13."

- Fix 1, occupancy_history (03:37; the 09:118 heading reads "append-only fact, 3NF"). Occupancy
  and restriction transitions are facts keyed by history_id with an event and a space_snapshot.
  The fused schema keeps the base table and rejects the demotion to tenancy columns or a view
  (C01 V3-09 REJECTED, C01:200). Restriction state stays one stored triple (clear or restricted)
  with two transitions (V3-17), and vacant or occupied is derived from active stays (09:19; C01
  FLAG-01).
- Fix 2, utility_allocation (03:37; 08:55 labels the entity "3NF fact"). Each share is a row
  keyed (charge_id, tenancy_id) with amount plus the run snapshot. The stored charge total stays
  the zero-variance anchor: SUM(shares) must equal the total in the transaction or the batch
  rolls back (09:15; C01 section 2.5). The merge candidate into one Split table is REJECTED
  because a merged table without a stored total cannot express the A6 check (C01:146-148,
  C01:197).
- What both fix: no update chain when a share or a status changes, no insertion anomaly for a new
  share or event, no deletion anomaly when the last sharing tenancy leaves. Corrections are
  reversals or new rows, never an UPDATE (04:26; 09:5).

## 8. The bill_item transitive-dependency case

The case: a statement line's cycle and tenancy are facts about the line's bill. This is a 2NF
partial dependency via bill_id (a subset of the candidate key), hence also a 3NF failure.

FD chain:
- (bill_id, item_key) -> item attributes (declared candidate key; erd.dbml:147; 09:71).
- bill_id -> cycle_id, tenancy_id (bill is keyed (cycle_id, tenancy_id); erd.dbml:133; 09:67).
- Therefore a line's cycle and tenancy are transitively dependent on the line key through bill_id.

The pre-fused 08 shape stored cycle_id and tenancy_id on bill_item and used UQ (cycle_id,
tenancy_id, item_key) (08:49; 08:94). Storing both opens a disagreement anomaly: a row can name a
bill whose cycle or tenancy differs from the columns beside it, and any bill correction needs a
matching update on every line [INF]. The fused shape removes both columns and keys the line
(bill_id, item_key) (09:71; C01 FLAG-06, C01:740). The two UQ forms are equivalent while bill
keeps UQ (cycle_id, tenancy_id) (C02:226; 11:9), so idempotency is unchanged: the double-run
check groups bill_item by (bill_id, item_key) (C02:473; 15:19).

Line-level FKs that stay carry facts, not transitive duplicates: allocation_id for utility lines
only (kind=utility iff set, 09:71); verified_charge_id for exactly one damage line per verified
charge (C01:84; C02:271); source_event_id as internal-only provenance with no wire producer
(CV1-07, C01:64).

Freeze rationale: line amounts are frozen statement facts at insert, not live projections;
equality with share or charge amounts holds only at insert, and corrections are new rows per
04:26, so no persistent FD allocation_id -> bill_item.amount lives inside bill_item.

## 9. BCNF check summary

Definition: a relation is in BCNF when for every non-trivial FD X -> Y, the determinant X is a
superkey (course basis: IM Mod2 keys and 1NF-3NF, cited at 03:4 and 08:3).

Method: for each declared relation in erd.dbml, treat every declared key (PK and UNIQUE) as a
candidate key, then look for an FD whose determinant is not one of them. Result over the 30
tables (25 domain plus 5 infra; erd-draft.md section 1):

- All domain relations: every determinant is a declared candidate key. Natural UQs (codes and
  composite pairs) determine their rows, and no non-key determinant exists. One bill has many
  items, one charge has many shares, one bill has many payments, one report has many repairs,
  one tenancy has many history rows, so the parent FKs determine nothing alone.
- bill_item: determinants are item_id and (bill_id, item_key). The cycle/tenancy chain of
  section 8 crosses tables, not an FD inside the relation. Holds.
- utility_allocation: determinants are allocation_id and (charge_id, tenancy_id); amount and the
  snapshot depend on the full pair. Holds conditionally on the section 4 rule-uniformity
  candidate ruling; the per-share rule copy is controlled redundancy only if ratified.
- verified_charge: determinants are verified_charge_id and (inspection_id, tenancy_id);
  bill_item_id is UNIQUE when set. Holds conditionally on the section 6 tenancy-equality
  candidate ruling.
- billing_cycle: cycle_id, cycle_code, (property_id, period_start), and run_idempotency_key
  (on rows where set, when non-NULL) are all candidate keys. Holds.
- Conditional UNIQUEs (tenant.contact_email when present, bill_item.verified_charge_id when set,
  verified_charge.bill_item_id when set) are candidate keys on non-NULL rows; NULL rows carry no
  value to determine, and a partial index creates no determinant over them [INF].
- Guards that look like dependencies are CHECK constraints, not FDs: tenancy one-level CHECK
  (08:90), room-iff-room_id (09:75), method guard (09:79), kind=utility-iff-allocation_id
  (09:71).

Verdict: the declared model is in BCNF on its declared keys; the freeze ratifies the key list
(C01 section 10 checklist; OD-1, C01:767). The per-share rule copy and the composite charge
UQ are treated as controlled redundancies only if the two candidate rulings are ratified;
otherwise the verdict narrows to declared FDs only. [INF: the BCNF verification itself is this document's
analysis; the sources declare the keys and constraints.]

## 10. Derived-data policy: views for balances and payment status, nothing stored

Policy: money state and payment status are derived on read from append-only facts; no balance, no
bill total, and no payment status column exists (03:25; 08:5 "Balances and status are views,
never stored"; 09:19 derived list; C01 FLAG-01, C01:735).

The two money views:
- v_bill_paid: per bill, due = SUM(bill_item.amount) and paid = SUM(payment.amount); states paid
  when paid >= due, partial when 0 < paid < due, unpaid when paid = 0 and now <= due, overdue
  when paid < due and now > due (04:28; 08:71; 09:98; 12:7).
- v_tenant_balance: per tenancy, SUM(bill_item.amount) minus SUM(payment.amount) (03:25; 09:19;
  C01:106).
- Shape caution: the 08:67-76 view text is not reusable verbatim because it selects the removed
  bill.total_due; the rewrite to SUMs is the CV1-04 ruling, carried as build instruction
  V1-FIX-7 (C01 FLAG-07, C01:741; C02:227, C02:706). Both views are created last in migration
  004 (C02:227).

Other derived-on-read values kept out of storage:
- Unit capacity, SUM(room.capacity) (09:33-35; validator 09:164).
- Space vacant or occupied from active count vs capacity, with restriction override (09:19; C01
  FLAG-01).
- Maintenance overdue: due_date < now AND status = pending (C01:86; C02:277).
- Repair history per asset: v_repair_history over append-only repair rows (V3-18; C01:107).
- Recurring detection stays a query over damage_report (same asset plus category 3 or more in
  6 months), not a table and not a view (C01:108; PROP:129; C02:541-548).

Why nothing stored: a stored twin is an update-anomaly target on every correction (corrections
are reversals or new rows, 04:26; 09:5), and states move with the clock (unpaid becomes overdue
with no write, 12:51), so a stored status would need a job to stay true. The guards that keep the
derived numbers exact are the idempotency UQs and the zero-variance check (08:93-96; 09:15;
PRD:50-53). Revisit trigger: if a snapshot becomes fully recomputable from retained history, it
can be dropped; today the run inputs cannot be recomputed because tenancy sets and rules change
after the run (09:83; C01 FLAG-08). [INF]

## 11. Worked example: Unit 1205 (500 / 600 / 1100 / 1400 / 500, statement 5550)

Setup: one unit U-1205; rooms BR1 capacity 4 with AC, BR2 capacity 1 with AC, BR3 capacity 1
without AC; six beds; six active tenancies for the September cycle [2026-09-01, 2026-10-01)
(08:80; 11:23; C02:346-350).

FD trace through the clusters:
1. utility_charge holds each total once: CHG-EL-COMMON 3000.00 unit scope; CHG-AC-BR1 2400.00
   room BR1; CHG-AC-BR2 900.00 room BR2; plus CHG-WA-UNIT 1200.00 and CHG-NET-UNIT 1500.00
   in step 4 (all five, C02:352) (04:32; 08:82; 11:23).
2. utility_allocation holds one share per (charge_id, tenancy_id): common 3000.00 / 6 = six rows
   of 500.00; master AC 2400.00 / 4 = four rows of 600.00; BR2 AC 900.00 / 1 = one row of 900.00
   (04:32; 11:23).
3. Per-tenant electricity/AC subtotals (common plus AC): master tenant 500 + 600 = 1100.00; BR2 tenant 500 + 900 = 1400.00; BR3
   tenant 500 alone = 500.00 with no AC share (the + 0 in the frozen A1/A2 text is display-only); water and internet shares
   add 200 + 250 per tenant in step 4 (04:33; 08:82; PRD:48).
4. Statement for TEN-1205-01 as five stored bill_item rows plus one display-only line: rent 4000.00 (pinned rate) + common 500.00 +
   master AC 600.00 + water 200.00 + internet 250.00 plus a derived zero prev-balance line = 5550.00 (04:34;
   08:82; 09:71; water is CHG-WA-UNIT 1200.00 and internet is CHG-NET-UNIT 1500.00, both split
   over six, 11:23; C02:352). The zero prev-balance line is display-only and is never stored (the CHECK amount <> 0, 09:71) [INF].
5. Verification anchors: per charge, SUM(allocations) = charge amount, mismatch zero rows (Q2,
   C02:458-468; 09:15); money gates 1100.00, 1400.00, 500.00, and 5550.00 exact (C02:468;
   11:33; 15:11).

What the numbers show about the normal forms: the charge total is stored once (utility_charge);
each share is a row keyed (charge_id, tenancy_id) (utility_allocation); no tenant or space
attribute repeats on money rows; the 1100/1400/500 totals are SUMs over rows; and 5550 is a SUM
over bill_item rows with no stored bill total (09:67).

Remainder tiebreak on the same figures: 120500c / 6 = 20083c with remainder 2; the two lowest
tenancy_id rows get 20084c (200.84) and four get 20083c (200.83), tiebreak tenancy_id ASC; the
float shortcut 200.83 x 6 = 1204.98 fails reconciliation by 2c (04:35; 09:15; 12:55). No seeded
charge equals 1205.00, so the split is exercised by unit test U-REM-2, not by the demo seed; the
five golden charges are not altered for it (C02:368; C01 section 8.1, C01:759).

## 12. UNF to 3NF exhibits (before/after)

Shapes abbreviated to keys and discussed columns; full sets in erd.dbml.

Exhibit A, tenancy stay history (clusters section 2).
- Before (UNF): tenant_stay (tenant_id, tenant_code, full_name, stay1_space, stay1_period, stay2_space, stay2_period, ...). Repeating stay groups; a tenant with no stay needs NULLs; a transfer rewrites the tenant row and loses history.
- After (3NF): tenant (tenant_id, tenant_code, contacts) + rental_rate (rate_id, scope legs, monthly_rent, is_active) + tenancy (tenancy_id, tenant_id, rate_id, one space leg, stay, status, deposit_amount) + deposit_settlement (settlement_id, tenancy_id, bill_id nullable, kind, status, amount). One row per stay; transfer is close-old plus open-new, never UPDATE (09:53; 09:17; C01 T07, C01 T15; C02:205).

Exhibit B, bill statement lines (clusters sections 3 and 8).
- Before (UNF): bill_flat (bill_id, cycle_id, tenancy_id, rent_amount, util1_amount, util2_amount, damage_amount, total_due). Repeating line groups plus a stored total_due that drifts from SUM(lines) after any correction.
- After (3NF): billing_cycle (cycle_id, property_id, period_start) + bill (bill_id, cycle_id, tenancy_id, kind) + bill_item (item_id, bill_id, item_key, kind, amount) with UQ (bill_id, item_key); totals live only in v_bill_paid as SUM(item.amount) (09:67; 09:71; C01 FLAG-06/07). The 5550 statement is five stored lines plus a display-only derived zero prev-balance line; double runs group by (bill_id, item_key) for zero new rows (C02:473; 15:19).

(End of file.)

## Live v0.2 normalization amendment (2026-10-13)

SR-17 changes the bill candidate key to (cycle_id, tenancy_id, kind); the surrogate bill_id and public bill_number remain candidate keys. This represents existing regular/final kinds without mutating the regular ledger. The final bill contains new closing amounts only; previous balance is a display aggregate, so tenant debt is counted once.

New public rate/rule/condition/schedule/task codes are alternate unique keys, not permission fields. Baseline_condition_id is a real nullable provenance FK; inspection-linked condition rows require their tenancy. Optional report/asset bed legs are deliberate location context, guarded against inconsistent ancestry inside scoped SQL. This redundancy is not silently treated as independent truth.

Evidence reference arrays store opaque scalar observations rather than a new business entity. The prototype stores no per-file business attributes that require an attachment relation; if ownership, MIME, retention or independent file lifecycle becomes a relational requirement, add a dedicated normalized relation through a new schema decision. No URL/path is accepted as an authorization key.

Drop the charge-side bill_item_id backlink; bill_item.verified_charge_id is the sole canonical one-to-one link. Billed state and posting use one transaction, avoiding a circular dual-write dependency. Asset retirement preserves history rather than deleting source rows. Audit replay metadata is a bounded procedural snapshot with hashes/minimal IDs, not a second domain ledger.

The underlying keys/FD analyses remain inherited evidence. Current field/type/nullability and exact constraints are the live DBML/dictionary/catalog; no earlier OPEN statement overrides schema-rulings.md. Formal G1/G2 sign-off remains pending; the isolated clean-PG16 proof is linked in the data README.

SR-32/33 amendment: utility_charge.tenancy_id is the conditional individual-recipient FK; tenant.registration_property_id is the registration scope before a stay exists. Both use existing entities and their primary keys, with no new table; current scoped SQL checks their ancestry.

SR-34: allocation_id is a nullable alternate key on the utility subset of bill_item; it prevents the same share appearing on a regular and final bill. Damage-kind rows require the unique canonical verified_charge link.

Implementation note: migrations 001-014 retain the same keys and FDs. Finite
money and cross-row guards add no relation or column. The initial apply runner
uses an external evidence manifest rather than an undocumented migration table.
SQL-owned derived views and the read-only Drizzle mirror contain no independent
stored totals. This implementation does not convert the FD analysis into a
claim that every HTTP flow or formal gate passes; see ADR0019.

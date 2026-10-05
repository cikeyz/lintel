# CV1 - Adversarial Schema Verification: C01 Fused Schema and C02 Data Build

Verifier: CV1, consolidation swarm. Date: 2026-10-03.
Status: FINAL v1. Report written early per crash-safety instruction, then filled in one pass.
Scope: attack C01-fused-schema.md and C02-data-build.md, then validate their claims against the sources.
No fabrication: every claim below carries a file:line anchor from a file actually read in full during this pass.

## Read set (all read in full)

- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` (793 lines)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` (733 lines)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/01-erd-merge-map-rentrack.md` (R1, 444 lines)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md` (R2, 584 lines)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/V2-erd-adversarial.md` (ADV, 71 lines)
- `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` (PRD, 53 lines)
- `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` (03, 37 lines)
- `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` (08, 99 lines)
- `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` (09, 168 lines)
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (PROP, 197 lines)

Notes on paths. The task calls `DBMS-MERGED-PROJECT-BLUEPRINT` the "V1 folder"; that is the folder holding 01/02 and V2-erd-adversarial.md, confirmed by directory listing. No file in the workspace was modified except this report. The count scripts ran from the harness temp directory (outside the workspace).

Explicit limits. JOINT (03-Joint-Concept), MASTER-PLAN, 11-Migrations-and-Seeds, 12-Billing-Engine, 04-Billing-Math, 15-Testing-Plan, 10-API-Spec, 05-API-Contract, 18-Merge-Readiness, and C03-C11 were not in the specified read set and were not read. Every claim resting only on those files is marked UNVERIFIED here (for example the seed counts at 11:23, the three-EXCLUDE assertion at 11:15, JOINT workflow anchors). This does not block the five audits below because each was checked against C01/C02's own text plus the sources actually read.

---

## 0. Verdict summary

1. Counts: PASS. Script finds 25 domain tables, 5 infra tables, 30 total DBML Table blocks, 20 V3 rows (13 REJECTED, 7 APPROVED, 0 UNDECIDED), 25 T-rows, 30 relationship items. Output pasted in section 4.
2. TRIM: no requirement-preserving reduction of RENTRACK's 16 exists on current artifacts without a replacement design; the reasoning is shown per class in section 1. Two conditional redesign candidates exist (Property demotion if single-building is ruled in writing; Space supertype with a replacement gist key). C01's 12 REJECT verdicts are therefore supported. The real risk is presentational: C01 delivers zero reduction on the literal 16 and answers the instruction with DORMCARE-side folds (30 -> 25 combined). Finding CV1-15.
3. V2 blockers: all 5 correctly ruled (F01, F02, F12, F13, F14). One inherited imprecision: "both idempotency keys" in F13 is wrong (CV1-11).
4. Merge-log v3: every stated breakage checks out against the sources; no cut was wrongly kept; two wording issues (CV1-10, CV1-13) and a handful of cross-reference errors (CV1-12).
5. Flow traces: A1-A6 and all 9 DORMCARE must-survive rows have surviving entities. One dangling mapping found: restrict/clear events are space-scoped but `occupancy_history.tenancy_id` is NOT NULL (CV1-01, the most dangerous latent flaw).
6. C01-C02 alignment: migrations 001-010, the 25-table inventory, and seed counts match. Four hard misalignments: actor FK types uuid vs BIGINT (CV1-02), `condition_record.tenancy_id` missing from C02 (CV1-03), views still written against the removed `total_due` (CV1-04), and C01's claim that C02 needs no edit while C02's seed text still carries pre-C01 codes/shapes (CV1-05).

---

## 1. The trim instruction: independent re-examination of every plausible cut

Mandate as recorded: "Trim/merge RENTRACK's 16 entities" (R1:3), no target count (R1:3; R1:23; ADV:13). Graded baseline: 16 entities (03:11-16; 08:31-61), plus 14 DORMCARE entities (PROP:154-169). C01 keeps all 16 and adds 9 care tables, rejecting all 12 M-cuts (C01:185; C01:189-210).

Classes tested against the must-survive set (A1-A6 at PRD:48-53; FR1-FR8 at PRD:26-33; DORMCARE must-survive at R2:29):

| Class | Candidate | Claimed preservation | Verified breakage | Verdict |
|---|---|---|---|---|
| Hierarchy-root demotion | Property -> Unit (M01, C01 V3-01) | FR1, A1 regrouped | FR8 per-property scope (PRD:33); cycle UQ (property_id, period_start) (09:63); rule property-default (09:79); user_property_access FK target (09:138). Scope question unresolved (R1:33; ADV:25) | No safe cut now. Conditional: possible only if single-building is ruled out in writing AND scope predicate is re-homed on unit AND cycle UQ is redefined; no such artifact on file |
| Level flattening | Unit/Room/BedSpace drop 1-2 levels, incl. Space supertype (M02/M12; C01 V3-02, V3-13) | FR1 CRUD, claimed | Whole-unit and studio paths (08:43); A1 room splits (PRD:48); room-vs-bed restrict granularity (09:39-43; PRD:52); bed-path gist key (08:91); room-iff guard (08:51) | No. A Space supertype could in principle preserve all three guards, but only with a designed replacement gist key + scope guard + per-grain restrict target; none exists (ADV:22; C01:133 revival rule) |
| Associative consolidation | Bill + BillItem -> Line (M05) | FR5, A2 claimed | UQ (cycle, tenancy) header guard (08:93); payment lock target (09:98); settlement link (08:59); view grouping (08:67-76) | No |
| Associative consolidation | UtilityCharge + UtilityAllocation -> Split (M06) | FR4 scopes claimed | A6 stored total to compare against (08:55; 09:15; PRD:53) | No |
| Associative consolidation | BillItem + UtilityAllocation, either direction (C-BI01/C-UA01) | statement lines claimed | Direction B: rent/prev-balance/damage/adjustment lines lose host. Direction A: A6 sum and reproducibility snapshot lose their fact row (R1:245-249, 312-317) | No |
| Attribute demotion | RentalRate -> Tenancy (M03) | FR2 rate term, A2 4000 line | Pinned-rate rule: existing tenancies keep old row (09:17); rate history needs a versioned row | No. Rejection stands on 09:17 alone; see CV1-10 on the mid-cycle wording |
| Attribute demotion | BillingCycle -> Bill (M04) | FR3 runs, A3 claimed | SELECT cycle FOR UPDATE serialization row (08:45); bill_item cycle leg (08:49, 03:26) | No |
| Attribute demotion | AllocationRule -> Allocation/Charge (M07) | FR4 methods claimed | Fail-closed rule selection queries the rule table (09:13); UQ (rule_name, method) (08:53) | No |
| Attribute demotion | DepositSettlement -> Tenancy + BillItem (M08) | FR2 deposit, A5 claimed | 4-kind lifecycle + open/settled (09:104-114); MOVEOUT/BILLING writer split (09:114); hold/apply/refund 4000/1500/2500 (09:116) | No |
| Attribute demotion or view | OccupancyHistory -> Tenancy/view (M09) | FR2 transfer, FR6 claimed | restrict/clear events change no stay bound and cannot be derived from stays (09:128); transfer pairing (09:129-130) | No |
| Synonym merge | Tenant -> Tenancy (M10) | FR2 assign claimed | Transfer grouping needs stable person key (09:128-130); contact UQ-when-present (09:49); app_user.tenant_id self-scope (09:136) | No |
| Attribute demotion | Payment -> Bill (M11) | none claimed | Multiple payments per bill (08:57); UQ transaction_reference (08:96); payment lock row (09:98) | No |
| Lookup consolidation (care) | issue_category -> free text | none claimed | Recurring rule keys on (asset, category) (PROP:129); free-text drift defeats the count (R2:259) | No |
| Lookup consolidation (care) | Damage Classification -> CHECK | 4-value set preserved | Already demoted to CHECK by C01 V3-16; no count cut on RENTRACK side | Applied; fine |
| Extra class tested | DepositSettlement -> Payment (both money movements) | none | Breaks payment amount CHECK > 0 semantics and UQ transaction_reference (08:96, 09:93); mixes MOVEOUT and PAYMENT writers; views SUM(payments) would need filtering | No |
| Extra class tested | OccupancyHistory -> audit_log | append-only claimed | Q4 history query and endpoints need structured space_snapshot and per-tenancy rows (09:128; R1:380); audit_log is generic infra | No |
| Extra class tested | Tenant -> app_user | person identity claimed | Blurs auth from graded domain; a tenant may exist without login; graded ERD would lose Tenant (03:13) | No, and outside the 16-entity trim frame |
| Extra class tested | BillingCycle period -> Bill + a run-lock table | A3 claimed | Cycle UQ (property_id, period_start) and run_idempotency_key placement need a parent row (09:63); would need a new run entity, i.e. a rename of the cut table | Redesign, not a reduction |

Result. No requirement-preserving cut of the 16 exists on the artifacts on file. The only two candidates worth a prior design artifact are: (a) Property demotion under a written single-building ruling, preserving FR8 by moving the scope predicate to unit and redefining cycle uniqueness; (b) a Space supertype carrying a new gist key, a scope guard mapping, and per-grain restriction targeting. Both need artifacts that do not exist (ADV:22 revival rule; C01:133). C01's REJECT set is correct on the merits.

The strategy gap stands: the instruction names RENTRACK's 16; C01's reduction story is DORMCARE-side absorption (5 of 14 folded) plus column trims (C01:185, C01:212, C01:723). Findings CV1-15.

---

## 2. Validation of the 5 V2-erd-adversarial blocker rulings

ADV rows: F01 (ADV:11), F02 (ADV:12), F12 (ADV:22), F13 (ADV:23), F14 (ADV:24). C01 rules each in section 2 (C01:115-148).

| Blocker | C01 resolution | Independent source check | Verdict |
|---|---|---|---|
| F01 firm-keep vs all-UNDECIDED | Restate firm-keep as gated; give every V3 row a status (C01:117-120) | R1:395 firm-keep of 10 entities; R1:410-424 table; R1:425 "every row above: UNDECIDED". Script on C01: 20/20 V3 rows decided, 0 UNDECIDED. Contradiction removed | VALID |
| F02 unnamed "two of four levels" cannot carry three grains | Name all four levels, keep all four; reject keep-2 (C01:122-127) | R1:395 text confirmed; FR4 needs unit-shared and room-shared (PRD:29); restriction targets room and bed (09:39-43); A4 needs bed grain (PRD:51) with bed gist key (08:91); one-level CHECK (08:90) | VALID |
| F12 M02 Space generalization destroys EXCLUDE + scope guard + restrict granularity | M02 rejected, keep Room and BedSpace (C01:129-134) | 08:91 bed EXCLUDE text; 08:51 room-iff guard; 09:39-43 restriction triple on both grains; A5 restriction target (PRD:52) | VALID |
| F13 M04 BillingCycle demotion removes lock row and idempotency legs | M04 rejected; OQ7 closed to open/posted only, serialize on SELECT cycle FOR UPDATE (C01:136-141) | 08:45 "Run locks row SELECT ... FOR UPDATE in one tx"; 08:49 UQ (cycle_id, tenancy_id, item_key); 03:26 UQ (utility_charge_id, tenancy_id); A3 (PRD:50). One imprecision: the allocation UQ carries no cycle leg, so "both idempotency keys" is wrong (CV1-11); the lock row and the bill_item cycle leg still justify rejection | VALID with wording defect |
| F14 M06 merge deletes the A6 anchor | M06 rejected; keep stored charge total; in-tx SUM check or ROLLBACK (C01:143-148) | 08:55 "Zero-variance per charge in one tx or ROLLBACK (A6)"; 09:15 "per charge SUM(allocation) = charge.amount in-tx or ROLLBACK (A6)"; A6 (PRD:53) | VALID |

No blocker ruling was found to overrule a real requirement or to rely on an invented mechanism.

---

## 3. Validation of merge-log v3 rejected cuts (V3-01 through V3-20)

Statuses script-verified: 13 REJECTED (V3-01..V3-13), 7 APPROVED (V3-14..V3-20).

| Row | Verdict | Note |
|---|---|---|
| V3-01 Property demotion | Rejected correctly | Breakages verified (PRD:33; 09:63; 09:79; 09:138). Gate (multi-building) still unanswered; default KEEP defensible |
| V3-02 Room+BedSpace -> Space | Rejected correctly | See F12 above |
| V3-03 Rate -> Tenancy | Rejected correctly | Real breakage is the pinned-rate history rule (09:17). Stated "mid-cycle TEN-1205-05" rationale contradicts C01 FLAG-03's own ruling that mid-cycle is handled by occupancy_day snapshots, not rate versioning (C01:193 vs C01:736); wording fix needed (CV1-10) |
| V3-04 Cycle -> Bill | Rejected correctly | 08:45 lock; 08:49 cycle leg; OQ7 closed in section 2.4 |
| V3-05 Bill+BillItem -> Line | Rejected correctly | 08:93 UQ; 09:98 payment lock; 08:59 settlement bill FK; 08:67-76 views |
| V3-06 Charge+Allocation -> Split | Rejected correctly | 08:55; 09:15; PRD:53 |
| V3-07 Rule demotion | Rejected correctly | 09:13 fail-closed selection; 08:53 UQ; statement honesty label (09:13) |
| V3-08 Settlement demotion | Rejected correctly | 09:104-114 lifecycle; 09:116 samples; writer boundary 09:114 |
| V3-09 History demotion/view | Rejected correctly | 09:128-130 restrict/clear + pairing; stay-only view cannot reproduce non-stay events |
| V3-10 Tenant -> Tenancy | Rejected correctly | 09:49; 09:128-130; 09:136 |
| V3-11 Payment -> Bill | Rejected correctly | 08:57; 08:96; 09:98 |
| V3-12 BillItem+Allocation pair | Rejected correctly (both directions) | Non-utility hosts and A6/reproducibility losses verified (09:71; 08:55) |
| V3-13 M12 flatten | Correct as duplicate consolidation | REJECTED by reference to V3-02; ADV:15 already flagged the duplication. No independent breakage restated; acceptable |
| V3-14 Property Reference -> property | Approved | One registry; code-drift elimination by construction |
| V3-15 Unit/Room Reference -> real FKs | Approved | But "three FK columns replace the scalar triple" is loose: no care table carries a bed_space_id FK; bed-grain attribution flows via tenancy_id and property_asset bed rows (see CV1-13) |
| V3-16 Classification -> CHECK | Approved | Closed 4-value set (PROP:80-84); TEXT+CHECK convention (08:5; 09:5). A lookup was the alternative; C01's choice is defensible and C02 keeps it conditional |
| V3-17 Restriction/Clearance -> state + history | Approved | 09:23; 09:39-43; C02:117. The space-event mapping gap is in the history table, see CV1-01 |
| V3-18 Repair History -> view | Approved | R2:341 Option A; no-delete needs OD-5 ruling on RESTRICT/soft-delete. Sound |
| V3-19 Verified Charge kept + link | Approved | Different writers/lifecycles (C02:118). Double-sided link nit, CV1-07 |
| V3-20 08-vs-09 synonym pass | Approved | Rename-only; all cited names verifiably exist in 09: property_name (09:31), room_label (09:39), space_label (09:43), monthly_rent (09:57), deposit_amount (09:53), bill_number (09:67), amount (09:75) |

No rejected cut was wrongly kept. Every stated breakage maps to a verified source line. The two wording defects are CV1-10 and CV1-13.

---

## 4. Script-checked counts (not eyeballed)

Script: `count_cv1.py`, run from the harness temp directory against C01-fused-schema.md. Output:

```
tables found: 30
domain: 25 infra: 5
missing from dbml: []
extra in dbml: []
V3 rows: 20 unique: 20
v3 rows with status parsed: 20
undecided: []
status words: {'REJECTED': 13, 'APPROVED': 7}
T rows: 25 unique: 25
6.1 relationship items: 30
view mentions: {'v_tenant_balance': 5, 'v_bill_paid': 5, 'v_repair_history': 8}
OD rows: 13
em dash present: False
non-ascii chars: []
```

Second script (`count_cv1b.py`): C01 section 8 has 20 FLAG rows; C02 has 20 C01-FLAG rows and 38 D-items (D-01..D-38); C02 migration table rows are exactly 001..010; no em dash in C01 or C02.

Checks that pass:
- 25 domain + 5 infra = 30 DBML Table blocks, exact set match against C01 section 1.1-1.2 plus section 1.4 (C01:50-101).
- 20 merge rows, all with a terminal status (closes ADV F01 mechanically).
- Section 7.1 claims match: 30 tables, 3 views, 26 Chen boxes (25 + 1 dashed), 5 table folds (C01:691-697).

One arithmetic wart. C01:212 reads: "30 named source entities ... -> 25 domain base tables ... + 1 derived view + 4 absorbed-with-host + CHECK-absorbed classification". Read literally that is 25 + 1 + 4 + 1 = 31, because the derived view (Repair History) is itself one of the 5 absorbed entities counted in "4 + 1". Section 7.1 states it cleanly as 5 folds (V3-14..V3-18). Fix the sentence to "30 -> 25 tables + 5 absorbed (4 with a host table wrap, 1 as a CHECK; Repair History is one of the 5 and renders as a view)". Finding CV1-06.

---

## 5. Flow traces: A1-A6 and DORMCARE must-survive

### 5.1 A1-A6 (C01:220-227)

| Acceptance | Trace check | Verdict |
|---|---|---|
| A1 1205 split, totals 1100/1400/500 (PRD:48) | T02 unit grouping + T03 room scope + T04 bed grain + T07 stays + T11 charges + T12 rules + T13 shares. Seed shape confirms rooms BR1 4 / BR2 1 / BR3 1 (08:80) and charges 3000/2400/900 (08:82) | Sound |
| A2 5550 = 4000+500+600+200+250+0 (PRD:49) | T06 pinned rate gives the 4000 line; T10 lines rent/util/carry-over; T13 allocation refs via allocation_id (09:71); views supply balances. `prev-balance` key restored (C01:739) | Sound |
| A3 zero dupes (PRD:50) | T08 lock row + run_idempotency_key; T09 UQ (cycle, tenancy); T10 UQ (bill_id, item_key); T13 UQ (charge, tenancy); T14 UQ (transaction_reference) | Sound |
| A4 capacity + overlap rejection (PRD:51) | T03 capacity, T04 bed grain, T07 one-level CHECK (08:90) + 3 EXCLUDEs (08:91, 08:43) + booking-tx checks | Sound. The 3-EXCLUDE count rests on 11:15, UNVERIFIED here (not in read set) |
| A5 move-out flow (PRD:52) | Inspection T19 (move_out), condition T20, report T21, repair T22, charge T23, damage line T10 on kind=final T09, settlement T15, restriction T03/T04, events T16 | Sound except the T16 mapping, see CV1-01 |
| A6 SUM = total (PRD:53) | T11 stored amount anchor + T13 shares + in-tx SUM check or whole-batch ROLLBACK (09:15; C02:229) | Sound |

### 5.2 DORMCARE must-survive map (C01:242-254 vs R2:29)

All nine rows map to real tables/columns: assets+condition (T17, T20), 5-stage workflow (T21.status), 4-way classification (T21.classification CHECK, V3-16), baseline vs comparison (T19 + T20 + T07 bounds), recurring detection (Q10 over T21.asset_id + issue_category_id), preventive schedules (T24 + T25), verified charge to final statement (T23 -> T10 -> T15), restriction/clearance (T03/T04 + T16), repair history without deletes (T22 + v_repair_history). No invented column was needed beyond the [INF] care sets. One dangling mapping found:

Finding CV1-01 (major). `occupancy_history.tenancy_id` is NOT NULL (C01:498-503, DBML line 500; 09:124 keeps the same NOT NULL with INGEST as writer at 09:128). Care-module restrict/clear events are space-scoped; the source semantics are "prevents the affected rental space from being marked available for a new tenant" (JOINT:196-198 via R2:310-312), i.e. the event can concern a space with no current tenancy (brand-new or long-vacant space, room-level block with no bed tenancy). C01:69 and C01:92 assign restrict/clear writes to the care module into T16, and C02 pre-stages "2 occupancy_history rows (restrict, clear)" (C02:388), but neither document names which tenancy a vacant-space restriction links to. Nothing in Q9, Q4, or the seed gates exercises this. Fix options: make tenancy_id nullable with a CHECK (assign/transfer/move_out require it; restrict/clear may omit it and rely on space_snapshot), or split a small `space_event` table, or store restrict/clear only in the restriction triple + audit rows. Needs a ruling before migration 004/007-010 freeze.

Note on T17: C01:90 claims keeping T04 closes the R2:99 bed-space attribution gap. No care table actually carries a bed_space_id FK (T17 has unit_id + room_id; T21 has unit/room/asset; T19/T20/T23 have tenancy only). The viable route is tenancy_id (a bed-path tenancy pins the bed) plus a bed-typed property_asset row (C01:77). The claim should be reworded; finding CV1-13.

---

## 6. C01-C02 alignment

### 6.1 What matches

- Migrations: C02's 001-010 chain (C02:159-170) covers every C01 table: 002 hierarchy (C01 T01-T04), 003 tenant/rate/tenancy (T05-T07), 004 billing 9 tables (T08-T16), 005 infra 4 (app_user, user_property_access, sessions, outbox), 006 audit_log, 007-T25 analog: 007 (property_asset, issue_category), 008 (inspection, condition_record), 009 (damage_report, repair, verified_charge + bill_item link), 010 (maintenance_schedule, maintenance_task). Count: 25 domain + 5 infra = 30, matching C01's DBML.
- C02's 20 C01-FLAG rows (C02:671-692) are all ruled in C01 section 8 (20 rows script-verified). C02's D-01..D-38 register is present (38 rows), and C01 hands back rulings for the ones it owns.
- Seed row counts and money: C02 5.2 asserts 1/1/3/6/6/6/6/1/5/3/23/6 and 1100/1400/500/5550/6300 (C02:410, C02:715); allocation arithmetic 6+4+1+6+6=23 holds; 3000+2400+900=6300 and +1200+1500=9000 holds.
- C01 section 7.2's document script and C02 AC-5/AC-6 are complementary (document-level vs database-level), as C01:718 notes.

### 6.2 What does not match (findings)

CV1-02 (major). Actor FK type conflict. C01's DBML types every care/aux actor FK as uuid to `app_user.id`: created_by uuid (C01:446), performed_by uuid (C01:534), recorded_by uuid (C01:545, 573), reported_by uuid and verified_by uuid (C01:559-561), verified_by uuid (C01:584). C02 authors the same columns as BIGINT FK app_user (C02:261, 262, 268, 269, 270). `app_user.id` is uuid per 09:136 and C02:236 itself. If C02's text is used to author 007-010, the FK declarations fail (bigint vs uuid). C02's care DDL is [INF] and awaiting C01, but C01's checklist claims C02 needs no edit (C01:787). Fix: change C02 BIGINT to UUID on all app_user FKs (performed_by, recorded_by, reported_by, verified_by), or state the explicit ruling in C01 section 8.

CV1-03 (major). `condition_record.tenancy_id` is required by C01 (T20, C01:80; DBML C01:542, NOT NULL, "baseline linkage, Reading A") but C02's 008 column list omits it entirely (C02:262). C01 cites C02:262 as the anchor for the very table it augments. The move-in baseline and the Existing Damage proof (section 3.2 of C01; PROP:82) depend on this column; Q-traces would silently lose the linkage. Fix: add `tenancy_id BIGINT FK tenancy NOT NULL` to C02:262 (or nullable with a ruling if ad-hoc condition notes without tenancy are allowed, which weakens Reading A).

CV1-04 (major). Views still reference the removed stored total. 08:67-76 defines `v_bill_paid` on `b.total_due` and `v_tenant_balance` on `SUM(total_due)`; 09:67 and the validator (09:164) rule bill totals are derived, never stored, and C01 T09 excludes total_due. Yet C01:105 and C01:740 say "full text at 08:67-76" and C02:227 says "Identifiers follow the C01 bill shape; logic is stable". Migration 004 as specified cannot create these views unchanged. Fix: rewrite both views to aggregate bill_item amounts (SUM(bill_item.amount) per bill, SUM per tenancy), and add that rewrite to the C02 V1-FIX list as an explicit build instruction.

CV1-05 (major). C01:787 states "All 20 C02 flags ruled in section 8; C02 text needs no edit (it already defers to C01)". The flag table defers, but C02's concrete build text does not: seed codes `T-01..T-06` (C02:200, C02:350) vs C01's ruling T-0001 (C01:749); property code PROP-GUADALUPE-01 (C02:344) vs C01's PROP-001 (C01:749); cycle seed "2026-09-01/30" (C02:351) vs the fused exclusive-end period [2026-09-01, 2026-10-01) (C02:332, D-25); rental_rate seed parenthetical "08-form; 09 shape would change this count" (C02:349) vs C01's ruling that the 09 shape keeps 6 rows (C01:736); damage_classification kept conditional in 007 (C02:254) vs C01's CHECK ruling (C01:747). None is fatal to the plan, but the claim "no edit" is false and a seed author following C02 verbatim would emit pre-ruling codes and shapes. Fix: schedule one C02 revision pass (or change C01's checklist to require it), then re-run the seed gates.

CV1-07 (minor). Dead and double-encoded links. `bill_item.source_event_id` (C01:430; C02:271 anchor) is an inbox reference, but the inbox is deleted with the wire (C01:750, C02:239); no producer remains and no ruling says to drop or repurpose it. Separately, the 1:1 charge-item link is encoded on both sides: `verified_charge.bill_item_id` (C01:587) and `bill_item.verified_charge_id` (C01:431), and C02:270-271 adds both. One side is redundant and creates an insert-order dance. Fix: keep `bill_item.verified_charge_id` (the side Q8 probes) and drop `verified_charge.bill_item_id`, or the reverse; drop or re-purpose source_event_id.

CV1-08 (minor). 09:57 declares the rate's space refs carry the "same one-level CK" as tenancy, but C01 T06 (C01:367-377) and the DBML omit any such CHECK, while claiming "columns per 09:55-57" (C01:59). Also the exact rate semantics are ambiguous in the source (rate at property grain with all three null, or exactly one space scope). Fix: pin the CHECK (for example num_nonnulls <= 1 plus the property-scope default rule) in T06 and C02 003.

CV1-09 (minor). C01 FLAG-11 rules asset_type is a "TEXT CHECK with a frozen seed list" (C01:744), but T17's DBML has plain `asset_type text [not null]` with no CHECK note (C01:511). Fix: add the note or record it as an open fix at seed authoring.

CV1-10 (minor). V3-03 says the mid-cycle TEN-1205-05 case is "the concrete case a bare amount column cannot version" (C01:193), while FLAG-03 rules mid-cycle move-in is handled by the occupancy_day snapshot, "not by rate versioning" (C01:736). Rejection stands on the pinned-rate rule (09:17); align the wording.

CV1-11 (minor). C01:139 (F13 ruling) repeats ADV:23's "cycle legs of both idempotency keys". The allocation UQ is (utility_charge_id, tenancy_id) (03:26; 08:95) and has no cycle column. The lock row and bill_item's cycle leg are the actual justification. Fix wording.

CV1-12 (minor). Cross-reference defects in C01:
- C01:15 and C01:59/C01:65 point flag/OQ rulings at "section 9" where the rulings are in section 8 (C01 section 9 is the OD table).
- C01:68 claims "OQ5 ruled keep-with-lifecycle (section 9)"; no OQ5 ruling exists anywhere in C01. OQ5 sub-items (amount sign CHECK, open/settled transitions, partial apply, bill link) remain unpinned; T15's amount note says only "sign by kind" (C01:492). Either add the ruling or fix the pointer.
- C01:56, C01:77, C01:289 and C01:748 use "V3-11" for the common-area/room_id NULL ruling; V3-11 is the Payment row (C01:201). The correct anchors are FLAG-15 and V3-15.
- C01:722 cites "ADV:21 F21"; F21 is at ADV:31 (ADV:21 is F11).
- C01:140-141 cite C02:200 and C02:202 for vacancy-flag and double-run behaviors that live elsewhere (C02:200 is the tenant code note, C02:202 the tenancy divergence note; C02 has no zero-occupant vacancy-flag text, only the grid rule at C02:412 and U-VAC tests at C02:554). The vacancy-flag behavior is at R1:200 (12:32, UNVERIFIED here).
- C01:753 cites "(C02:659 D-27)"; D-27 is at C02:650 (C02:659 is D-36).
- C01:69 cites C02:124 for occupancy_history writers; C02:123 is that item (C02:124 is the common-area item).
Fix: one citation pass before freeze.

---

## 7. Findings table

Severity scale: blocker (must fix before the schema freeze can proceed), major (must fix before the affected DDL/seed is authored), minor (accuracy/wording; fix in the next edit pass).

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| CV1-01 | `occupancy_history.tenancy_id NOT NULL` cannot represent space-scoped restrict/clear events on vacant spaces; C01/C02 assign those writes to T16 without naming the linked tenancy | major | C01:498-503 (DBML line 500), C01:69, C01:92, C01:207; C02:123, C02:388; 09:124, 09:128; R2:310-312 (JOINT:196-198) | Make tenancy_id nullable with an event-conditional CHECK (assign/transfer/move_out require it), or add a small space_event table, or record restrict/clear only in the restriction triple + audit. Rule before migration freeze; exercise a vacant-space restrict in a test |
| CV1-02 | Actor FK type conflict: C01 uses uuid for all app_user FKs; C02 authors the same care columns as BIGINT | major | C01:446, 534, 545, 559-561, 573, 584; C02:261, 262, 268, 269, 270; app_user.id uuid at 09:136 | C02 007-010: change to UUID; add the type to the C01 FLAG-11 ruling text |
| CV1-03 | `condition_record.tenancy_id` (Reading A baseline linkage) missing from C02's 008 column list while C01 requires it NOT NULL | major | C01:80, C01:542; C02:262; PROP:82, PROP:109-112 | Add the column to C02:262; rerun the baseline gate design |
| CV1-04 | `v_bill_paid` / `v_tenant_balance` texts (08:67-76) reference `total_due`, which the frozen bill shape removes; both docs call the text reusable | major | 08:67-76; 09:67, 09:164; C01:105, C01:740; C02:227 | Rewrite views to aggregate bill_item amounts; add the rewrite to C02 section 11 as a build instruction |
| CV1-05 | "C02 text needs no edit" is false: C02 seeds still carry T-01..T-06, PROP-GUADALUPE-01, cycle "2026-09-01/30", 08-form rate parenthetical, conditional classification table | major | C01:787; C02:200, 254, 344, 349, 350, 351 vs C01:736, 747, 749 | One C02 revision pass before seed authoring; then re-run AC-5/AC-6 |
| CV1-15 | Trim instruction answered on the DORMCARE side only: all 16 RENTRACK entities kept, all 12 cuts rejected; no visible reduction of the literal target set | major | R1:3, R1:23; C01:185, C01:723 | Ship a one-page "why no cut survives" defense citing each must-survive mechanism; add the two conditional redesign candidates (Property under written single-building ruling; Space supertype with replacement guards) as a fallback pack; confirm the principle-not-count reading at the freeze |
| CV1-06 | C01:212 arithmetic double-counts Repair History (counted in "4 absorbed-with-host" and again as "+ 1 derived view"), reading 25+1+4+1=31 against 30 sources | minor | C01:212 vs C01:696 | Reword to "25 tables + 5 absorbed (V3-14..V3-18; Repair History renders as a view, Classification as a CHECK)" |
| CV1-07 | Dead `bill_item.source_event_id` (inbox deleted) and duplicated 1:1 link on both `verified_charge.bill_item_id` and `bill_item.verified_charge_id` | minor | C01:430, 431, 587; C02:239, 270, 271 | Drop source_event_id or define its producer; keep one side of the charge-item link |
| CV1-08 | Rate one-level space-ref CHECK absent from T06 DBML though 09:57 declares it; scope semantics ambiguous (all null vs exactly one) | minor | C01:59, 367-377; 09:57; C02:201 | Pin the CHECK and the property-default rule in T06 + migration 003 |
| CV1-09 | FLAG-11 rules asset_type as TEXT CHECK with a frozen seed list; DBML has no CHECK note | minor | C01:744 vs C01:511 | Add the note or defer to the seed-authoring fix list |
| CV1-10 | V3-03's mid-cycle rationale conflicts with FLAG-03's own mid-cycle ruling | minor | C01:193 vs C01:736 | Reword V3-03 to rest on 09:17 alone |
| CV1-11 | "Both idempotency keys" carry a cycle leg; the allocation UQ has none | minor | C01:139; 03:26; 08:95 | Reword to "the cycle serialization row and the bill_item cycle leg" |
| CV1-12 | Seven cross-reference defects (section 8/9 mixups, phantom OQ5 ruling, V3-11 mislabel, ADV:21 vs ADV:31, C02:200/202/554 and C02:659 refs) | minor | C01:15, 56, 59, 65, 68, 69, 77, 140, 141, 289, 722, 748, 753; C02:123, 200, 202, 650, 659; ADV:31 | One citation pass; add the missing OQ5 substance (sign CHECK and transition rules) or drop the claim |
| CV1-13 | "Keeping T04 closes the bed-space attribution gap" is unsupported as stated: no care table references bed_space; closure is via tenancy_id + bed-typed property_asset rows | minor | C01:90, 77; T17/T21 DBML; PROP:157; R2:99 | Reword; optionally add bed_space_id to condition/damage rows only if direct bed attribution is graded |
| CV1-14 | `verified_charge.inspection_id NOT NULL` forces an inspection for every charge, but 09/PROP allow tenant-caused charges after landlord verification without an inspection | minor | C01:579; PROP:83; PROP:69; R2:288-289 | Rule whether mid-tenancy verified damage is chargeable; if yes, relax the FK to nullable or require an inspection kind |

---

## 8. The single most dangerous latent flaw

CV1-01. `occupancy_history` is tenancy-scoped (`tenancy_id NOT NULL`) but is the designated home for care-module restrict/clear events, which are space-scoped and explicitly exist to keep a space unavailable to a NEW tenant, i.e. a state that can occur with no tenancy attached. Every named gate misses it: Q9 checks audit_log, Q4 reads stays, Q6 reads audit order, and the seeded restrict/clear pair will be attached to whichever tenancy the seed script happens to pick, so the demo stays green while the event ledger semantics are wrong. It survives into production data as a space event tied to an arbitrary or ended tenancy, and the FK makes the correct row impossible for vacant spaces. Runner-up: CV1-04 (views referencing the removed total_due) - sure to surface at scaffold, but loud and fixable in minutes.

---

## 9. What was and was not verified

Verified by direct read and script: all counts; every V3 status; every cited 08/09/PRD/PROP line used in sections 2-4; the C01-C02 structural alignment. UNVERIFIED (outside the specified read set, so not re-checked): all JOINT anchors (JOINT:60, 139, 196-198, 208, 210); MASTER-PLAN anchors; 11:15/11:23 seed and EXCLUDE assertions; 12:32/12:43 billing-engine behaviors; 15:11/15:19/15:27 tests; B06; V2-09/V2-03. C01/C02 statements that rest only on those files are reported above as inherited, not independently confirmed. No audited file was modified; this report is the only workspace write.

# A1-03: Normalization Review (Lens: Relational Theory Correctness)

Reviewer: Phase A reviewer 3 of 13. Date: 2026-10-03.
Scope: review target against exactly three sources; everything else is out of scope for evidence.

Review target:
- NORM: DBMS/Project/04-Joint-Project/docs/02-data/normalization.md (460 lines, DRAFT v0.1)

Sources of record for this review:
- C01: .commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md (794 lines)
- C02: .commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md (734 lines)
- 04: DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md (35 lines)

Method: checked every stated FD and candidate key against the C01 DBML block (C01:306-684),
checked every 2NF/3NF/BCNF verdict for a counterexample determinant, checked decomposition
for lossless join and dependency preservation, rechecked the two 3NF fixes, recomputed all
1205 and Largest Remainder arithmetic by hand, and checked derived-data claims against the
C01 FLAG rulings and C02 build instructions. Line numbers below refer to files as read on
2026-10-03. Severity: blocker stops the freeze; major means a normal-form verdict is false
or unproven and must be fixed before freeze; minor means citation, wording, or completeness
to fix before build.

## Verdict

REVISE BEFORE FREEZE. No blockers. 2 majors, 7 minors. Golden arithmetic reconciles exactly.
Both 3NF fixes are described correctly. Derived-data policy contradicts nothing in C01/C02.
The two majors are unexamined partial dependencies that make the 2NF/BCNF "holds" claims
unproven as written (utility_allocation.allocation_rule_id per charge uniformity, and
verified_charge.tenancy_id vs inspection.tenancy_id equality). Fix the two majors with a
one-paragraph invariant plus a verify query each, apply the minor wording fixes, then
re-ratify at freeze. Nothing here loses information or dependencies once the majors are
documented.

## Findings table

| ID | Sev | Location | Issue | Evidence | Fix |
|----|-----|----------|-------|----------|-----|
| F-01 | major | NORM:188-189 FD; NORM:205-209 2NF holds | allocation_rule_id partial dependency unexamined. If one rule is selected per charge, charge_id -> allocation_rule_id holds and is a partial dependency on part of candidate key (charge_id, tenancy_id), so 2NF "holds" is unproven. | C01:465-478 T13 keeps allocation_rule_id NOT NULL per share; C01:66 rule selection fail-closed before any write; C01:235 FR4 rule recorded per row; C02:229 single billing tx with in-tx verify | State the invariant: one rule per charge, recorded identically on every share of that charge as a frozen audit copy. Add tx guard plus verify query: group by charge_id having count(distinct allocation_rule_id) > 1 expecting 0 rows. Mark the per-share copy as controlled snapshot redundancy, or move the authoritative FK to utility_charge. Until written, downgrade NORM:205-209 to conditional. |
| F-02 | major | NORM:281-284 FD and UQ; NORM:299-303 2NF holds | verified_charge key-column relationship unexamined. Inspection already carries one tenancy, so whether verified_charge.tenancy_id must equal inspection.tenancy_id decides if tenancy_id is partially dependent on inspection_id subset of UQ (inspection_id, tenancy_id). Doc never states it. | C01:527-537 T19 inspection.tenancy_id NOT NULL; C01:578-591 T23 both FKs NOT NULL with UQ (inspection_id, tenancy_id); C02:270 one charge per inspection per tenant; NORM:299-303 claims 2NF holds | Add one invariant sentence and enforcement: either (a) charge tenancy must equal inspection tenancy, checked in tx with verify query expecting 0 mismatches, keeping the composite UQ as documented redundancy; or (b) give the legitimate differ case with an example. If (a), note UNIQUE(inspection_id) alone would suffice and explain why the composite is kept. |
| F-03 | minor | NORM:140-142; NORM:380-381 vs NORM:133-134 | run_idempotency_key FD overstated and inconsistent. Sec 3 lists it as a candidate key "UQ when set" but the FD run_idempotency_key -> cycle_id has no qualifier, and sec 9 lists it as an unconditional candidate key. | C01:396-409 T08 run_idempotency_key text [unique] with no not-null, vs NORM:96-97 which correctly qualifies contact_email "on rows where present" | Add "on rows where set / when non-NULL" to the FD at NORM:140-142 and to the key list at NORM:380-381, matching the contact_email pattern. |
| F-04 | minor | NORM:55-61; NORM:95-101; NORM:181-189 vs NORM:370-371 | Reverse UQ -> PK FDs omitted from per-cluster lists though sec 9 BCNF relies on them (codes and composite pairs determine their rows). | C01:311-319 property_code UQ; C01:329-343 (unit_id, room_label) UQ; C01:344-356 (room_id, space_label) UQ; C01:357-366 tenant_code UQ; C01:379-394 tenancy_code UQ; C01:437-449 charge_code UQ | Add one line per cluster, e.g. property_code -> property_id, (unit_id, room_label) -> room_id, tenancy_code -> tenancy_id, charge_code -> charge_id. No schema change; makes BCNF check self-contained. |
| F-05 | minor | NORM:339-354 sec 8 | Mislabels the violation level. Stored cycle_id/tenancy_id on bill_item with FD bill_id -> cycle_id, tenancy_id is a partial dependency on bill_id subset of candidate key (bill_id, item_key), hence a 2NF violation, not only a 3NF transitive case. | C01:410-421 bill keeps UQ (cycle_id, tenancy_id); C01:422-435 fused line keyed (bill_id, item_key); C02:226 both UQ forms with equivalence note | Relabel as "2NF partial via bill_id, hence also fails 3NF". Keep the decomposition (remove both columns, join via bill); it is lossless given C01:420 UQ and preserves dependencies. One-line edit. |
| F-06 | minor | NORM:356-359 | Citation slip: C02:219 does not support the source_event_id internal-only claim; C02:219 is the prev-balance carry-over gap. | C01:64 T10 RULING CV1-07 source_event_id internal provenance only; C02:219 prev-balance key gap | Drop C02:219 from that sentence; keep C01:64 alone (optionally add C02:271 for the link context). No theory change. |
| F-07 | minor | NORM:192-196 | Weight-formula precision has no in-scope anchor. pct_bp/10000 and "weight 1 over N or M" and days_present/days_total fractions cite 12 and 04:15-19, but 04:15-19 only names the five methods and the pct-sums-to-100 rule. | 04:15-19 methods list; 04:19 fixed pct sums to 100 with no bp unit; C01/C02 carry no pct_bp/10000 | Mark the weight formulas [INF] or re-anchor explicitly to 12 as out-of-scope pending check before freeze. Arithmetic conclusions are unaffected. |
| F-08 | minor | NORM:356-359; NORM:374-379 | Frozen-amount overlap needs one sentence. Utility allocation amount and verified_charge amount vs bill_item amount look like non-superkey determinants (allocation_id/verified_charge_id -> amount) which sec 8 waves as "facts, not duplicates" without the freeze rationale. | C01:464-478 allocation amount; C01:577-591 charge amount; C01:422-435 line amount; 04:26 corrections are reversals/new rows never UPDATE | Add: line amounts are frozen statement facts at insert, not live projections; equality with share/charge holds only at insert; corrections are new rows per 04:26, so no persistent FD allocation_id -> bill_item.amount inside bill_item. Prevents a strict reader from flagging a BCNF miss. |
| F-09 | minor | NORM:433-444 | Worked-example trace splits the five golden charges across steps: step 1 lists 3, step 4 adds water/internet. Correct but forces the reader to combine steps to reach the C02 all-five sum. | C02:352 five charges 3000/2400/900/1200/1500; C02:366 all-five sum 9000.00; NORM:442-444 water 1200/6 and internet 1500/6 | In step 1 list all five or add forward pointer "plus CHG-WA-UNIT/CHG-NET-UNIT in step 4". No number changes. |

## Detail

### 1. FDs and candidate keys per cluster: correct except F-03/F-04

Spatial (NORM:48-63 vs C01:310-356): keys and FDs match the DBML exactly. Composite UQs
(unit_id, room_label) and (room_id, space_label) are stated correctly. The cross-relation
chain bed_space_id -> room_id -> unit_id -> property_id (NORM:62-63) is join-resolved, not
an intra-relation FD; the doc frames it as resolved by join with no redundant storage,
which matches C01 T01-T04 parent-FK-only shape. No wrong FD.

Tenancy and rate (NORM:90-106 vs C01:357-394): tenant, rate, tenancy FDs list every DBML
column with no extras and no omissions. Partial-UQ handling for contact_email (NORM:96-97)
is textbook-correct. One-level CHECK (NORM:105-106) is correctly kept out of the FD list;
it is a CHECK, not a dependency, consistent with C02:205. Rate leg tenancy_id -> rate_id
-> monthly_rent with pinned FK and no stored amount matches C01:737 FLAG-03.

Billing (NORM:132-150 vs C01:395-435): cycle, bill, and (bill_id, item_key) FDs match the
DBML. No-stored-total (NORM:147-148) matches C01:63. Item-key vocabulary with restored
prev-balance (NORM:154-156) matches C01:740 FLAG-06 and C01:426 DBML note verbatim.

Utility (NORM:176-197 vs C01:436-478): charge, rule, and allocation FDs match the DBML
column for column. Charge invariant distinguished from FD (NORM:190-191) is good hygiene
and matches C02:229. Largest Remainder statement (NORM:192-194) matches 04:23-24 word for
word; tiebreak tenancy_id ASC matches 04:35 and C02:368.

Payments (NORM:225-231 vs C01:479-487): FDs exact. Explicit non-FD "bill_id does not
determine a payment row" is correct and blocks a common false FD.

Damage (NORM:258-289 vs C01:498-591 and C02:261-271): all six FDs match C01/C02 column
lists including the inspection/condition/damage/repair/charge shapes, the four-value
classification and five-stage status, the tenant_caused-only post-verification guard, and
the CV1-01 nullable-tenancy CHECK. Baseline pointer with no flag column matches C01:163.
The 1:1 damage-line link matches C01:84 and C02:271.

### 2. 2NF/3NF verdicts: hold, except the two unproven majors

Single-column PKs make 2NF trivially hold in most relations, and the doc correctly also
checks the composite natural keys: (unit_id, room_label), (room_id, space_label),
(bill_id, item_key), (charge_id, tenancy_id), (inspection_id, tenancy_id). No partial
dependency is missed except F-01 (allocation_rule_id) and F-02 (verified-charge tenancy).
3NF "no ancestor attributes stored, no derived totals stored" holds on the declared FDs:
capacity derived (C02:191), occupancy derived (C01:735), bill totals derived (C01:63,
C01:741), payment states derived (04:28). Snapshot columns (occupant_count, day weights,
fixed amount/pct) are correctly defended as frozen run inputs for reproducibility
(NORM:211-214), which is the standard audit-snapshot exception and is marked [INF].

### 3. Decomposition: lossless, dependency-preserving

All "decomposes" outcomes are either the fused four/six-table splits already in C01 or
explicit no-split. The sec-8 removal of cycle_id/tenancy_id from bill_item is lossless
because bill keeps UQ (cycle_id, tenancy_id) (C01:410-421; C02:226): any removed column
is recoverable by joining line -> bill. Idempotency is preserved because (bill_id,
item_key) plus the bill UQ is equivalent to the pre-fused triple for duplicate detection,
as C02:226 and C02:472-477 require. No FD is lost: bill_id -> cycle_id, tenancy_id lives
on bill; (bill_id, item_key) -> line attributes lives on bill_item. Only correction is
the F-05 label (partial/2NF, not merely transitive/3NF).

### 4. The two deliberate 3NF fixes: described correctly

Fix 1 occupancy_history (NORM:323-328): matches C01:200 V3-09 REJECTED keep-as-table,
C01:70 CV1-01 nullable-tenancy ruling, and C02:225 history shape. Restriction as one
stored triple plus two transitions matches C01:206 V3-17. Fix 2 utility_allocation
(NORM:329-334): matches C01:144-149 sec 2.5 F14 ruling, C01:197 V3-06 REJECTED, and
C02:229 zero-variance tx. The "no update chain, no insertion/deletion anomaly,
corrections are reversals" summary matches 04:26. No correction needed beyond the F-01
audit-copy note, which strengthens rather than contradicts Fix 2.

### 5. Largest Remainder and 1205 arithmetic: verified line by line, all exact

| Claim (NORM -> source) | Recompute | Result |
|---|---|---|
| Common 3000/6 = 500 each (NORM:436-437; 04:32) | 3000 / 6 = 500 | exact |
| Master AC 2400/4 = 600 each (NORM:436-437; 04:32) | 2400 / 4 = 600 | exact |
| BR2 AC 900/1 = 900 (NORM:437-438; 04:32) | 900 / 1 = 900 | exact |
| Water 1200/6 = 200 each (NORM:442-444; C02:352) | 1200 / 6 = 200 | exact |
| Internet 1500/6 = 250 each (NORM:442-444; C02:352) | 1500 / 6 = 250 | exact |
| Master tenant 500 + 600 = 1100 (NORM:439-440; 04:33) | 500 + 600 = 1100 | exact |
| BR2 tenant 500 + 900 = 1400 (NORM:439-440; 04:33) | 500 + 900 = 1400 | exact |
| BR3 tenant 500 + 0 = 500 (NORM:439-440; 04:33) | 500 + 0 = 500 | exact |
| Statement 4000 + 500 + 600 + 200 + 250 + 0 = 5550 (NORM:441-442; 04:34) | 4000 + 500 = 4500; + 600 = 5100; + 200 = 5300; + 250 = 5550; + 0 = 5550 | exact |
| Core allocation sum 3000 + 2400 + 900 = 6300 (NORM:445-447; C02:365) | 3000 + 2400 = 5400; + 900 = 6300 | exact |
| All-five sum + 1200 + 1500 = 9000 (C02:366) | 6300 + 1200 = 7500; + 1500 = 9000 | exact |
| Allocation rows 6 + 4 + 1 + 6 + 6 = 23 (NORM:436-438; C02:354) | 6 + 4 = 10; + 1 = 11; + 6 = 17; + 6 = 23 | exact |
| Remainder 120500c / 6 = 20083c rem 2 (NORM:454-456; 04:35) | 20083 x 6 = 120498; 120500 - 120498 = 2 | exact |
| Split two 20084c + four 20083c (NORM:454-456; 04:35; C02:368) | 20084 x 2 = 40168; 20083 x 4 = 80332; sum = 120500 | exact |
| Float shortcut 200.83 x 6 = 1204.98 fails by 2c (NORM:456; 04:35) | 200.83 x 6 = 1204.98; 1205.00 - 1204.98 = 0.02 | exact, 2c short |
| Remainder exercised by U-REM-2 not seed; five golden charges untouched (NORM:456-458; C02:368-369; C01:758-759) | no seeded charge equals 1205.00 per C02:368 | consistent, no alteration |

### 6. BCNF check (NORM:361-391): holds on declared keys, conditional on F-01/F-02

Definition (NORM:363-364) is standard. Parent-FKs-determine-nothing argument
(NORM:370-373) is correct: one bill has many items, one charge has many shares, one bill
has many payments, one report has many repairs, one tenancy has many history rows.
Cross-table chains correctly excluded from intra-relation FDs (NORM:374-375). Conditional
UNIQUEs on nullable columns correctly treated as keys on non-NULL rows only with no
determinant over NULLs (NORM:382-384). CHECK-vs-FD separation (NORM:385-387) is correct.
Billing-cycle key list needs the F-03 "when set" qualifier. If F-01/F-02 invariants are
confirmed as stated, the per-share rule copy and the composite charge UQ become
documented controlled redundancies with uniformity guards; otherwise the BCNF verdict at
NORM:389-391 must be narrowed to declared FDs only.

### 7. Derived-data policy vs dictionary and constraints: no contradiction

Money views (NORM:399-404) match C01:106 and C01:741 FLAG-07 and C02:227/C02:706 V1-FIX-7:
v_bill_paid aggregates SUM(bill_item.amount) per bill with paid/partial/unpaid/overdue
from 04:28; v_tenant_balance aggregates SUM(bill_item.amount) per tenancy minus
SUM(payment.amount). The 08:67-76 non-reuse caution is correct because 08 selects the
removed total_due. Capacity, vacancy, overdue, repair-history, and recurring-query
entries (NORM:410-417) match C01:735 FLAG-01, C01:86, C01:107-108, and C02:277/541-548.
The no-stored-twin rationale with clock-moving states and reversal corrections matches
04:26 and C02:229. No derived claim contradicts any C01 FLAG or C02 build instruction.

## What remains

1. Authors: resolve F-01 and F-02 with one invariant paragraph plus one verify query each;
   apply F-03 through F-09 wording and citation fixes.
2. Freeze: re-ratify the key list per C01:767 OD-1 once F-01/F-02 land; confirm the F-07
   weight formulas against source 12 or keep them marked [INF].
3. No re-verification of golden numbers is needed; sec 11 arithmetic is exact.

(End of review.)

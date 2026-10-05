# B1-04: Normalization Second-Pass Review (Phase B reviewer 4 of 14)

Reviewer: Phase B reviewer 4 of 14. Date: 2026-10-03.
Branch: feat/phase-1-core-docs, HEAD 0024eae (as tasked).
Target: DBMS/Project/04-Joint-Project/docs/02-data/normalization.md (512 lines, DRAFT v0.1).
Round 1 baseline: A1-03 (460-line review, 2 majors F-01/F-02 + 7 minors F-03..F-09) plus AV1 item 5 and AV2 census.
Method: read NORM end to end; diffed Round 1 asks against current text; rechecked every FD and candidate key against erd.dbml (396 lines); spot-checked citations against C01, C02, 03, 04, 08, 09, 11, 12; recomputed all 1205 and Largest Remainder arithmetic by hand; byte-scanned for ASCII and dashes. Severity: blocker stops merge; major means a normal-form verdict is false or unproven as written; minor means wording, citation, or completeness to fix before freeze. Line numbers below refer to NORM as read for this review.

## Verdict

APPROVE-WITH-COMMENTS. No blockers. 1 major, 5 minors, 1 observation. Round 1 landed correctly (section 1). All FDs and candidate keys check out, the two conditional 2NF rulings are sound, section 8 is relabeled correctly, and every number recomputes exactly. The one major is a verdict-line inconsistency introduced by Round 1 itself: the cluster verdicts still read unconditional while their own 2NF sections are conditional. One-line fix per cluster before freeze. Nothing here loses information or dependencies.

## 1. Round 1 verification: all landed, one hedge now stale

| Round 1 ask | Current text | Result |
|---|---|---|
| F-01 rule-uniformity paragraph + verify query | NORM:216-224 rule uniformity [CANDIDATE, for C07], invariant plus SELECT charge_id GROUP BY charge_id HAVING COUNT(DISTINCT allocation_rule_id) > 1 expect 0 rows | PASS. Consistent with C01:66 fail-closed selection, C01:235 FR4 rule recorded per row, C01:465-478 per-share NOT NULL FK, C02:229 single billing tx. Conditional downgrade present at 223-224. |
| F-02 tenancy-equality paragraph + verify query | NORM:323-333 tenancy equality [CANDIDATE], ruling (a) plus SELECT vc JOIN inspection WHERE vc.tenancy_id <> i.tenancy_id expect 0 mismatches | PASS. Consistent with C01:527-537 inspection.tenancy_id NOT NULL, C01:578-591 both FKs NOT NULL with UQ (inspection_id, tenancy_id), C02:270 one charge per inspection per tenant. Conditional downgrade present at 333. |
| F-03 run_idempotency_key qualifier | NORM:143-145 FD qualified, NORM:419-420 key list "(on rows where set, when non-NULL)" | PASS. Matches 09:63 nullable UQ shape and the contact_email pattern at NORM:98-99. |
| F-04 reverse UQ to PK FDs | NORM:64-65 spatial, NORM:109 tenancy, NORM:154-155 billing, NORM:197 allocation | PASS. No schema change claim is true; makes section 9 self-contained. Style note: 144-147 already states the cycle/bill reverses, so 154-155 partly repeats. Harmless. |
| F-05 section 8 relabel | NORM:373-374 "2NF partial dependency via bill_id (a subset of the candidate key), hence also a 3NF failure" | PASS. Matches C01:410-421 bill UQ plus C01:422-435 fused line key. |
| F-06 source_event_id citation | NORM:391-392 cites (CV1-07, C01:64), C02:219 dropped | PASS. C01:64 T10 ruling is the correct anchor. |
| F-07 weight-formula hedge | NORM:200-201 marks weights [INF, pending check against source 12] | STALE, see N-05. Source 12 already states the formulas. |
| F-08 frozen-amount rationale | NORM:394-396 line amounts frozen at insert, corrections are new rows per 04:26, no persistent allocation_id to bill_item.amount FD | PASS. Blocks the strict-reader BCNF flag correctly. |
| F-09 five-charge pointer | NORM:475-477 lists all five with "plus CHG-WA-UNIT/CHG-NET-UNIT in step 4 (all five, C02:352)" | PASS. Matches C02:352 amounts 3000/2400/900/1200/1500. |
| Status wording | NORM:3 "For the 2026-10-10 presentation" | PASS. |
| Before/after exhibits (A1-06 F-07) | NORM:502-510 Exhibit A tenancy, Exhibit B bill lines | PASS with minors, see N-02/N-03/N-04. |

## 2. New findings

| ID | Sev | Location | Issue | Evidence | Fix |
|---|---|---|---|---|---|
| N-01 | major | NORM:239 and NORM:347 cluster verdicts | Verdict lines read unconditional ("Verdict: in 3NF.") while their own 2NF sections are conditional ("Until the freeze ratifies this invariant, the 2NF holds claim is conditional" at 223-224 and 333). If 2NF is conditional, 3NF cannot be unconditional. Section 9 hedges correctly at 428-432, the clusters do not. | NORM:212-224 conditional 2NF plus unconditional 239; NORM:319-333 conditional 2NF plus unconditional 347; contrast NORM:428-432 which conditions BCNF on ratification | Change each cluster verdict to conditional, e.g. "Verdict: in 3NF conditional on the [CANDIDATE] ruling above; on declared FDs only until ratified." Two one-line edits. |
| N-02 | minor | NORM:506 Exhibit A After | Deposit_settlement shape omits bill_id. Real table carries a nullable bill_id FK set on apply/settlement rows. | erd.dbml:202-210 T15 settlement_id, tenancy_id, bill_id FK nullable, amount, kind, status, created_at; 09:102-116 same; NORM:506 lists (settlement_id, tenancy_id, kind, status, amount) with no bill_id | Add bill_id nullable FK to the exhibit shape or mark shapes abbreviated (see N-03). |
| N-03 | minor | NORM:502-510 exhibits | Exhibit After shapes are abbreviated column subsets but are not labeled as such, so a reader can mistake them for full sets (e.g. rental_rate "scope legs" for four scope columns plus timestamps; billing_cycle 3 cols; bill 4 cols; bill_item 5 cols). | erd.dbml:81-91 T06, 109-122 T08, 124-133 T09, 136-148 T10 full sets vs exhibit subsets | Add one line above the exhibits: "Shapes abbreviated to keys and discussed columns; full sets in erd.dbml." No number changes. |
| N-04 | minor | NORM:483-486 step 4 and NORM:510 Exhibit B | Zero prev-balance display-only ruling is correct in substance but cites a constraint name that is not established in any source read: "(ck_bill_item_amount <> 0)". The CHECK rule itself is real (amount <> 0 AND adjustment-or-positive per 09:71, C01 FLAG-09, C02:219), but exact ck_ names belong to the catalog per C01 FLAG-19, and 11:23 still traces a stored 6-line 5550 with prev-balance 0.00. | 09:71 CHECK; C02:219 carry-over key gap; 11:23 "TEN-1205-01 items 6-line 5550 ... + prev-balance 0.00"; C01:739-741 FLAG-06/07; AV2 sec 2 item 3 flags this as needing a C07 row (A1-12 F-06) | Keep the five-stored-plus-display-zero reading, but cite the rule not the ck_ name (e.g. "CHECK amount <> 0, 09:71"), tag the sentence [INF], and add the C07 display-only row AV2 asks for. Arithmetic is unaffected: 4000+500+600+200+250 = 5550 with or without the zero line. |
| N-05 | minor | NORM:198-204 Largest Remainder weights | The [INF, pending check against source 12] hedge is stale. Source 12 already states every formula NORM hedges: pct_bp/10000, weight 1 over N or M, days_present/days_total, and the Remainder pseudocode with den 10000 and tiebreak. | 12:15 fixed pct exact = total*pct_bp/10000 with snapshot pct_bp, equal/room weights 1 den N/M, occupancy_day exact total*d[i]/D; 12:20-27 Remainder function with weights pct_bp den 10000 and tiebreak tenancy_id ASC | Drop the INF hedge on the formulas; keep plain citations to 12:15 plus 12:20-27 (04:15-19 stays as the methods-only anchor). Keep [INF] only for claims beyond 12, if any. |
| N-06 | minor | NORM:481-482 per-tenant sums | "Per-tenant sums" are the common-plus-AC electricity subtotals only (1100/1400/500), excluding the water 200 and internet 250 shares that step 4 adds. Arithmetically exact and faithful to sources (C02:361-363 and 04:33 use the same scope), but an unqualified label forces the reader to discover the scope split. Full per-tenant utility with water/internet would be 1550/1650/750. | C02:361-364 Master 500+600=1100, BR2 500+900=1400, BR3 500+0=500 vs statement 4000+500+600+200+250+0=5550; 04:32-34 same split; 09:71 sample same | Qualify the label, e.g. "Per-tenant electricity/AC subtotals:" and add "water/internet shares add 200+250 per tenant; see step 4." No number changes. |

Observation (no severity, no fix in this file):
- O-01: tenant.contact_email as candidate key on non-NULL rows (NORM:93, 98-99, 421-423) is faithful to 09:49 "nullable UQ-when-present", but erd.dbml:76 carries only the note with no [unique] marker (partial UQ cannot be expressed by [unique] alone). No NORM change; confirm the partial unique index lands in DDL/catalog at freeze.

## 3. Detail

### 3.1 FDs and candidate keys: correct

Checked every cluster FD column for column against erd.dbml. Spatial (NORM:56-65 vs dbml:24-69): property, unit, room, bed composite UQs all match. Tenancy/rate (NORM:98-109 vs dbml:71-107): tenant split contacts, rate scope legs, tenancy stay/status/deposit/expected_move_out/closed_at all match; one-level CHECK correctly kept out of FDs (08:90; C02:205). Billing (NORM:143-155 vs dbml:109-148): cycle, bill, (bill_id, item_key) FDs match; item-key vocabulary matches C01 FLAG-06; no-stored-total matches C01:63. Utility (NORM:187-197 vs dbml:150-190): charge, rule, allocation FDs match; charge invariant distinguished from FD; scope and method guards correctly called CHECKs not FDs. Payments (NORM:247-249 vs dbml:193-200): exact, and the explicit "bill_id does not determine a payment row" correctly blocks a false FD. Damage (NORM:286-309 vs dbml:212-304 plus C02:261-271): all six FDs match including four-value classification, five-stage REPORTED-canonical status, tenant_caused-only guard, CV1-01 nullable tenancy, baseline pointer with no flag, and the 1:1 verified_charge to bill_item link via migration 009. Candidate keys per cluster match DBML PKs and UNIQUEs; conditional UNIQUEs on nullable columns are correctly treated as keys on non-NULL rows only (NORM:421-423), consistent with 09:63 and 09:49.

### 3.2 Conditional 2NF verdicts: sound analysis, inconsistent verdict lines

Section 4 rule uniformity (NORM:216-227): correctly identifies charge_id to allocation_rule_id as the potential partial dependency on part of (charge_id, tenancy_id), states the one-rule-per-charge frozen-audit-copy invariant with fail-closed selection (C01:66 per C01 FLAG-10; C01:235 FR4), gives a correct verify query, and offers the rejected alternative (authoritative FK on utility_charge). Section 6 tenancy equality (NORM:323-335): correctly identifies the tenancy_id subset question inside UQ (inspection_id, tenancy_id), states ruling (a) with tx check, gives a correct verify query, and notes UNIQUE(inspection_id) sufficiency with the reason the composite is kept. Both use [CANDIDATE, for C07] and both downgrade to conditional. The defect is only N-01: the cluster verdict lines did not follow the downgrade. Section 9 (NORM:403-432) already handles this correctly by conditioning the per-share copy and composite UQ on ratification.

### 3.3 Exhibits accuracy against the schema

Exhibit A Before is a hypothetical UNF tenant_stay with repeating stay groups; as illustration it is accurate about the repeating-group violation and the transfer rewrite. Exhibit A After correctly splits tenant, rental_rate, tenancy, deposit_settlement with close-old/open-new never UPDATE (09:53; C02:205), subject to N-02 (missing bill_id) and N-03 (abbreviation label). Exhibit B Before correctly shows repeating util line columns plus stored total_due drift (08:47; 08:49). Exhibit B After correctly splits cycle, bill, bill_item with UQ (bill_id, item_key) and totals only in v_bill_paid (09:67; C01 FLAG-06/07), subject to N-03 and N-04. The double-run claim grouping by (bill_id, item_key) matches C02:473 Q3 and 15:19. No exhibit changes any key or constraint.

### 3.4 1205 arithmetic: all exact, recomputed

| Claim | Recompute | Result |
|---|---|---|
| Common 3000/6 = 6 x 500 (NORM:478) | 3000/6 = 500 | exact |
| Master AC 2400/4 = 4 x 600 (NORM:478-479) | 2400/4 = 600 | exact |
| BR2 AC 900/1 = 1 x 900 (NORM:479) | 900/1 = 900 | exact |
| Water 1200/6 = 6 x 200; internet 1500/6 = 6 x 250 (NORM:485-486) | 1200/6 = 200; 1500/6 = 250 | exact |
| Master 500+600 = 1100; BR2 500+900 = 1400; BR3 500+0 = 500 (NORM:481-482) | as written | exact |
| Statement 4000+500+600+200+250+0 = 5550 (NORM:483-484) | 4000+500 = 4500; +600 = 5100; +200 = 5300; +250 = 5550; +0 = 5550 | exact |
| Core allocation sum 3000+2400+900 = 6300; all five +1200+1500 = 9000 (C02:365-366, NORM:491-494 context) | 3000+2400 = 5400; +900 = 6300; +1200 = 7500; +1500 = 9000 | exact |
| Allocation rows 6+4+1+6+6 = 23 (NORM:478-480; C02:354) | 6+4 = 10; +1 = 11; +6 = 17; +6 = 23 | exact |
| Remainder 120500c/6 = 20083c rem 2 (NORM:496; 04:35) | 20083x6 = 120498; 120500-120498 = 2 | exact |
| Split two 20084c + four 20083c = 120500 (NORM:496-497) | 20084x2 = 40168; 20083x4 = 80332; sum 120500 | exact |
| Float 200.83x6 = 1204.98 fails by 2c (NORM:498) | 1205.00-1204.98 = 0.02 | exact, 2c short |
| Remainder by U-REM-2 not seed; five golden charges untouched (NORM:499-500) | no seeded charge equals 1205.00 per C02:368 | consistent with C02:368-369 and C01:758-759 |

Setup matches sources: U-1205 rooms BR1 cap 4 AC, BR2 cap 1 AC, BR3 cap 1 no AC, six beds, six tenancies TEN-1205-01..06 September stay [2026-09-01,2026-10-01) per 08:80, 11:23, C02:346-350. Charge codes and splits match 04:32, 08:82, 11:23, C02:352.

### 3.5 Citations: hold except N-04 naming and N-05 hedge

Spot-checked the highest-risk cites: cross-relation chain join resolution (03:7; 08:18) holds; derived-capacity and occupancy (09:33-35; 09:164; 09:19; C01 FLAG-01) hold; rate pinning (09:17; C01 FLAG-03) holds; one-level CHECK (08:90; C02:205) holds; UQ equivalence (C02:226; 11:9) holds; views-last build (C02:227) holds; zero-variance tx (09:15; 08:55; PRD:53; C02:229) holds; Largest Remainder and tiebreak (04:24; 12:20-27; 04:35; 09:15) hold; bill total removal (08:47; 09:164; C01 FLAG-07) holds; care anchors (PROP:47/80-84/108-117/129/145-148/154-169; JOINT:139/149-154/191-192) hold as far as checked; C07 register pointers (C01:767 OD-1) hold. Hygiene: 512 lines, ASCII only, zero em/en dashes by byte scan.

## 4. What remains

1. Authors: apply N-01 (two verdict lines) plus N-02 through N-06 wording fixes; confirm O-01 partial index at freeze.
2. Freeze: ratify the two [CANDIDATE] rulings into C07 with the two verify queries at 0 rows; re-ratify the key list per C01:767 OD-1; add the N-04 display-only row so A1-12 F-06 closes.
3. No re-verification of golden numbers needed; section 11 is exact.

(End of review.)

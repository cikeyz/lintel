# B1-05 Constraints second-pass review - Lintel Phase 1 docs (reviewer 5 of 14)

Reviewer: Phase B reviewer 5 of 14. Lens: constraint engineering, fresh second pass.
Date: 2026-10-03. Status: planning artifacts only, nothing built.
Target: `DBMS/Project/04-Joint-Project/docs/02-data/constraints-index.md` (479 lines, v0.1 draft).
Branch `feat/phase-1-core-docs`, HEAD `0024eaea4c7aa9599e116a22a6d53cff6ffa5b0b`; working tree clean at read time, so this review covers the committed file.
Compared against:
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` (794 lines, DBML and FLAG rulings)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` (734 lines, migration order and DDL specifics)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C08-requirements.md` (374 lines, Table B candidates; used for the [CANDIDATE] cells only)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C07-fix-register.md` (277 lines, for tracking status of open items)
- Round-1 input: `.commandcode/plans/DBMS-PHASE1-REVIEWS/A1-04-constraints.md` (26 findings, verdict ready-with-fixes)

Method: read the target in full and C01/C02/C08/C07 in full or targeted range; ran the section 6 count script verbatim; wrote an independent parser over 2.1 and 3 to check names, prefixes, Mig values, FK targets, action cells, migration ordering against FK targets, uniqueness, and the three override claims; verified the PR body count claims via `gh pr view 1` (which also confirms headRefOid = 0024eae). All writes went to this review file and temp scratch only; repo and plans were read-only.

## 1. Round-1 fix verification (A1-04 F01-F26)

| Round-1 ID | Status | Evidence in current file |
|---|---|---|
| F01 citext blocker | PASS | 2.3 row at :273 marked `[GAP - OPEN BLOCKER]` with both fix options and the C07 handoff; tracked as C07 PA-01 (:251) |
| F02 created_by forward ref | HALF | Catalog :152 places `fk_utility_charge_created_by` at 005 as an ALTER with rationale; the required C02 companion note was not landed (no C07 row either). Finding B1 |
| F03 policy D wording | PASS | :57-64 says "proposed as the freeze default pending OD-5 ratification"; three overrides stated |
| F04 grant cascades | PASS | :240-241 marked "Proposed override of D ... pending the OD-5 grant-delete ruling; revert to D if the freeze rules otherwise"; tracked as C07 PA-16 (:266) |
| F05 Mig column | PASS | All 168 rows carry a Mig value; distribution 002:17, 003:23, 004:57, 005:17, 006:2, 007:7, 008:11, 009:27, 010:7; script-verified |
| F06 name prefixes vs C02 texts | HALF | Supersession note at :51-56 added; C02 3.4/4.2 still carry the bare texts, and the C02:271 name `uq_billitem_verified_charge` is not in the supersession list. Finding B4 |
| F07 settlement indexes | PASS | Two rows at :311-312, matching C02:224; these are the 38 -> 40 delta |
| F08 deposit sign CHECK | PASS | :179 rewritten as OPEN with both options, C08 Table B pointer, and the C07 register note; tracked as C07 PA-17 (:267) |
| F09 intra-file 004 order | PASS | :141 states create tables first, then ALTER for `fk_bill_item_allocation` |
| F10 period CHECK citation | PASS | :129 keeps `<` with C02 D-25 and the C01 freeze pointer |
| F11 prev-balance key | PASS | :139 description includes "plus restored prev-balance per C01 FLAG-06" |
| F12 item_key no-CHECK note | PASS | 2.3 row at :277 |
| F13 asset_type seed gate | PASS | :188 names the gate (C01 OD-4) and defers the seed-list file to freeze |
| F14 [CANDIDATE] placement | PASS with one residual | Role/tenant rows :236-238, :244-245 correct; deposit amount row carries the tag on the BR instead of the INV. Finding B5 |
| F15 constraint probe filter | HALF | `contype IN ('c','x')` filter added at :417, but the expected-row wording at :414-415 still says one CHECK row plus three EXCLUDE rows while the query returns four `c` rows plus three `x` rows. Finding B3 |
| F16 tenancy btree order | PASS | :297 picks (tenant_id, status) with the Q4a justification |
| F17 GiST auto-created labels | PASS | :294-296 "Auto-created backing index ... do not author a separate CREATE INDEX" |
| F18 FK-lookup indexes | PASS | Intentional-omission paragraph at :335-340 |
| F19 revoke_reason CHECK | PASS | 2.3 row at :278 records it OPEN with source C02:237 |
| F20 property_asset composite | PASS | :329 leftmost-prefix note with the freeze condition |
| F21 circular 1:1 staged order | PASS | :223 names the order: verified_charge with NULL, append line, back-link |
| F22/F23 enforcement relabels | PASS | :356, :358, :379, :361 say vocabulary CHECK only and same-level EXCLUDE only |
| F24 stray action cells | PASS | uq_room_unit_label and uq_bed_space_room_label now `-` |
| F25/F26 keep-as-is | PASS | unchanged and correct |

## 2. Count verification (script, not eyeballed)

- Ran the section 6 script verbatim against the committed file:
  - `catalog=168 mechanisms=7 index_rows=40` (matches :468, including the "(38 at freeze start plus the two deposit_settlement rows)" note)
  - `nonAscii=0 emdash=0` (both zero, matching the second block at :472-476)
- Independent parse of 2.1: 168 rows, 168 unique names, zero duplicates.
- Type split: 30 PK + 61 FK + 28 UNIQUE + 46 CHECK + 3 EXCLUDE = 168.
- Index plan: 40 parsed rows; 9 marked `(constraint)`, mapping to 9 UNIQUE rows in 2.1.
- PR body claims (`gh pr view 1`): "168 constraints", "40-row index plan", count script line "168/7/40" - all reproduce.
- No count finding.

## 3. Findings table

| ID | Sev | Location | Issue in one line | Fix in one line |
|---|---|---|---|---|
| B1 | major | `constraints-index.md:152` vs `C02:220`, `C02:159-170`; no C07 row | The 005-ALTER placement for `fk_utility_charge_created_by` exists only in the catalog; C02 still describes it as an inline 004 column FK, and the round-1 F02 companion edit was neither landed nor registered | Add the exception note to C02 3.5/3.6 (and the 005 down must drop this constraint before app_user drops), or register it in C07 before the migrations wave |
| B2 | minor | `constraints-index.md:103`, `:332` | `uq_tenant_email` is a partial uniqueness rule labeled as a UNIQUE constraint, and the index row says `(constraint)`; Postgres cannot express WHERE on a table UNIQUE constraint, so nothing "exists automatically" here | Relabel Type as `UNIQUE INDEX (partial)` and the index row as authored, with the `CREATE UNIQUE INDEX ... WHERE` form |
| B3 | minor | `constraints-index.md:414-419` | The probe expectation does not match the query: with `contype IN ('c','x')` after 003 the result is four CHECK rows (one_level, stay_bounds, status, deposit) plus three EXCLUDE rows, not one CHECK row plus three | Either filter `AND conname IN ('ck_tenancy_one_level','ex_no_overlap_bed','ex_no_overlap_room','ex_no_overlap_unit')` or restate the expected 4+3 |
| B4 | minor | `constraints-index.md:51-56` vs `C02:271`, `C02:205-207`, `C02:310-312` | The supersession list names four C02 bare texts but misses `uq_billitem_verified_charge` (C02:271) against the frozen `uq_bill_item_verified_charge` (:142); C02 was not updated; the claim "name-filtered verify probes rely on this" (:56) has no matching probe | Extend the list (or rename C02:271), add the C02 pointer, and drop or repair the probe clause |
| B5 | minor | `constraints-index.md:179` vs `C08:176`, `C08:148-150` | `[CANDIDATE]` attaches to `BR-TEN-05`, but C08 Table B makes BR-TEN-05 a sourced strict BR and the candidate is the proposed `INV-DEP-001`; the sibling status row (:178) has it right | Change the cell to `INV-DEP-001 [CANDIDATE] (BR-TEN-05)` |

## 4. Finding detail and evidence

### B1 (major) - the created_by placement correction is half-applied and untracked

- Catalog evidence: :44-45 names the exception ("fk_utility_charge_created_by ships as a 005 ALTER (004 cannot reference the 005 app_user table inline)"); :152 repeats it with the C02 order citation. Both the catalog row and the placement are correct for a valid migrate chain.
- C02 evidence: C02:220 still states `utility_charge` "adds ... created_by FK app_user NULL" as part of the 004 table; the 3.1 order table (C02:161-170) runs 004 before 005; a grep of C02 for ALTER finds only :228, :271, :292 (renumbering invariant), :311 and none mention created_by. C02 3.6 has no Down bullet at all, so the reverse order (005 down drops a constraint on the 004 table before app_user can drop) is unstated too.
- Tracking evidence: C07 Group 12 has PA-01 (=A1-04 F01), PA-16 (=F04), PA-17 (=F08) but no row for F02; the group header (:247) and count block (:277) claim "no finding without a row ... nothing here is silently dropped or half-fixed".
- Impact: a builder following C02 verbatim writes an inline FK in 004 and migration 004 fails; a builder following the catalog succeeds. The two planning docs currently contradict each other with no register row.
- Fix: land the round-1 F02 companion - add the 005-ALTER note to C02 3.5/3.6 and a 005 down line in 3.12 - or register it in C07 now; the catalog itself needs no change.

### B2 (minor) - partial uniqueness labeled as a constraint

- Evidence: :103 `| uq_tenant_email | UNIQUE | tenant | 003 | contact_email | ... | Partial unique WHERE contact_email IS NOT NULL (09:49; OD-12 open). |`; :332 `| tenant | (contact_email) WHERE contact_email IS NOT NULL | unique btree partial (constraint) | UQ when present | OD-12 contact rule |`; section 3 preamble (:288-290) says constraint-marked rows "exist automatically".
- Postgres 16 evidence: a partial unique rule is enforceable only as `CREATE UNIQUE INDEX ... WHERE` (Postgres docs 11.8 Example 11.3; CREATE INDEX predicate support); unique constraints in CREATE TABLE/ALTER TABLE cannot carry a predicate, so no constraint is auto-created for this row.
- Impact: a DDL author copying the row into `ADD CONSTRAINT ... UNIQUE (contact_email) WHERE ...` gets a syntax error or drops the partiality; the index plan overstates what ships automatically.
- Fix: relabel the 2.1 Type and the index row (for example `UNIQUE INDEX (partial)`, "authored, not auto-created") and state the exact DDL form. Row is [CANDIDATE] under OD-12, so no freeze impact.

### B3 (minor) - probe expectation vs probe result

- Evidence: :411-419. The query filters `contype IN ('c','x')`. Catalog Mig values put four CHECKs in 003: ck_tenancy_one_level (:117), ck_tenancy_stay_bounds (:118), ck_tenancy_status (:119), ck_tenancy_deposit (:120), plus the three EXCLUDEs (:121-123). Result after 003 is 7 rows. The checklist text says "expected one row for ck_tenancy_one_level and three rows for the EXCLUDEs".
- Impact: a verifier comparing actual output to the stated expectation cannot decide pass/fail; the project's evidence rule says the observed output is the evidence.
- Fix: filter by the four target names for an exact expectation, or restate as "four c rows (one_level, stay_bounds, status, deposit) plus three x rows".

### B4 (minor) - name supersession list incomplete and C02 still teaches the losing names

- Evidence: :51-56 supersedes the four C02 bare texts. C02:271 still names the constraint `uq_billitem_verified_charge`; the catalog freezes `uq_bill_item_verified_charge` (:142, :218). C02 3.4 (:205-207) and 4.2 (:310-312, including a literal `ALTER TABLE tenancy ADD CONSTRAINT no_overlap_bed`) still carry the bare texts. The :56 claim that "name-filtered verify probes rely on this" has no referent: the only pg_constraint probe (:414-419) filters contype, not conname.
- Impact: a DDL author copying C02 gets three names that differ from the freeze set; round-1 F06 asked for the losing-file update, which was replaced by an in-catalog warning plus a missed name. No runtime probe breaks today.
- Fix: add `uq_billitem_verified_charge` to the supersession list (or rename it in C02:271), add a pointer note in C02 3.4/4.2, and either add a conname filter to the probe (see B3) or soften the :56 clause.

### B5 (minor) - candidate tag on the wrong token

- Evidence: :179 Inv cell `BR-TEN-05 [CANDIDATE]`; C08:176 has BR-TEN-05 as a strict 08 rule ("Deposit lifecycle open/settled; CHECK >= 0") whose proposed fused INV is `INV-DEP-001` [CANDIDATE] (C08:150, Table B assignment is [INF] until G1). Row :178 correctly writes `INV-DEP-001 [CANDIDATE]`.
- Impact: reads as if the business rule were the unfrozen part; the unfrozen part is the proposed INV mapping and the sign text, which the description already says.
- Fix: cell becomes `INV-DEP-001 [CANDIDATE] (BR-TEN-05)`.

## 5. Verified clean (for the record)

- Naming: all 168 names carry the prefix matching their type (pk_/fk_/uq_/ck_/ex_); no duplicates.
- Action cells: all 61 FK rows carry an action; the only non-D values are exactly the three documented overrides (fk_user_property_access_user, fk_user_property_access_property, fk_sessions_user at CASCADE / CASCADE), matching :63-64; every non-FK row has `-`.
- FK targets: all 61 ref targets resolve to catalog tables and columns; no FK target is created in a later migration than the constraint (the three cross-migration rows are exactly the documented exceptions: uq_bill_item_verified_charge, fk_bill_item_verified_charge at 009, fk_utility_charge_created_by at 005).
- Settlement index rows (:311-312) match C02:224 verbatim in shape (`(tenancy_id)`, `(bill_id) WHERE bill_id IS NOT NULL`), and the section 6 count note accounts for them.
- The three EXCLUDE names and Mig=003 placement match C02 V1-FIX-1 and C02 4.2; the GiST rows are labeled auto-created.
- The citext [GAP - OPEN BLOCKER] row is correctly marked and does not inflate the catalog count (its row starts outside the 2.1 name set).
- ASCII 0 non-ASCII characters, 0 em dash; the PR body count claims (168/7/40) reproduce.

## Verdict: approve-with-comments

The catalog itself passes a second-pass structural and source review: counts reproduce by script, the round-1 fixes are in place (F01, F03-F05, F07-F14, F16-F24 verified; F15 partially), and the Mig column made the two real cross-migration exceptions visible instead of hidden. The remaining items are one half-applied round-1 fix outside this file (B1: C02 note plus a C07 row, to close before the migrations wave), and four bounded edits in this file (B2-B5). No blocker in the artifact under review, so this merges with the comments above applied or registered.

(End of review - ASCII only, hyphens only.)

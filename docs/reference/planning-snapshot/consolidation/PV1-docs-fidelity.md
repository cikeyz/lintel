# PV1 - Phase 1 docs fidelity verification (Lintel)

Verifier: PV1 verification agent. Date: 2026-10-03. Branch: `feat/phase-1-core-docs`.
Write scope: this file only; every other file was read-only.

Scope note: the task text says "five new documents" but lists six paths; `git status`
shows six untracked files on the branch, and all six were verified:

1. `DBMS/Project/04-Joint-Project/docs/01-requirements/prd.md`
2. `DBMS/Project/04-Joint-Project/docs/01-requirements/use-cases.md`
3. `DBMS/Project/04-Joint-Project/docs/01-requirements/rtm.md`
4. `DBMS/Project/04-Joint-Project/docs/02-data/data-dictionary.md`
5. `DBMS/Project/04-Joint-Project/docs/02-data/normalization.md`
6. `DBMS/Project/04-Joint-Project/docs/02-data/constraints-index.md`

Sources read for verification: `C01-fused-schema.md`, `C02-data-build.md`,
`C08-requirements.md`, V2 `08-business-rules.md`, V2 `09-invariants.md`,
`01-RENTRACK-Group4/01-PRD.md`, `01-RENTRACK-Group4/04-Billing-Math.md`.
Extra spot reads (cited by the docs, outside the supplied source set):
`C05-workflows.md` (use-cases citations), `C04-modules-ownership.md` (module counts),
`C07-fix-register.md` (Group 11 open rows), `docs/02-data/erd.dbml`.

Method: every claim below was read against its cited source line; script counts were
recomputed (commands and observed output in "Scripts run"); money arithmetic was
recomputed by hand. Result key: CONFIRMED / REFUTED / UNCHECKABLE. "UNCHECKABLE"
means the cited source is outside the supplied read set and was not read, not that the
claim is false.

## Verdicts per document

| Document | Verdict | Basis |
|---|---|---|
| prd.md | minor slips | 2 citation/pointer slips (checks 65, 73); all numbers and dispositions clean |
| use-cases.md | minor slips | 1 superseded-UQ wording (check 75); spot-checked C05 citations accurate |
| rtm.md | minor slips | 1 quote-exactness slip on AC-A5 (check 33); row counts and IDs clean |
| data-dictionary.md | minor slips | 1 off-by-two line cite (check 50); counts, seeds, open-row claims clean |
| normalization.md | minor slips | 1 "verbatim" caveat on erd.dbml (check 74); arithmetic and worked example clean |
| constraints-index.md | minor slips | 1 row-count slip in the FK policy sentence (check 18); catalog counts clean |

No major errors found in any of the six documents. No load-bearing correction is
required: every acceptance number, entity count, seed number, RTM count, and catalog
count checks out against the sources. The six REFUTED items are label-level or
citation-level and are listed under "Minor corrections".

## Check register

### A. A1-A6 acceptance values (priority block)

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 1 | A1: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1; totals 1100/1400/500 | prd.md:103; rtm.md:69 | 01-PRD.md:48; 04-Billing-Math.md:32-33; C08:84 | CONFIRMED | Text matches source; 3000/6=500, 2400/4=600, 500+600=1100, 500+900=1400, 500+0=500 |
| 2 | A2: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line | prd.md:104; rtm.md:70 | 01-PRD.md:49; 04-Billing-Math.md:34; C08:85 | CONFIRMED | Sum recomputed = 5550; per-line rule claim matches "with rule per line" |
| 3 | A3: double billing run yields zero dupes | prd.md:105; rtm.md:71 | 01-PRD.md:50; C08:86 | CONFIRMED | Wording identical |
| 4 | A4: over-capacity insert rejected; overlapping bed stay rejected | prd.md:106; rtm.md:72 | 01-PRD.md:51; C08:87 | CONFIRMED | Wording and anchors CAP-1/OVL-1/Q1b identical |
| 5 | A5: inspection row created in-app, verified charge on final statement, restriction blocks, clearance restores | prd.md:107; rtm.md:73 | 01-PRD.md:52; C08:88 | CONFIRMED | Label and anchors unchanged; C08:88 sanctions the phrase change; PRD annotates "(was request sent)" |
| 6 | A6: SUM(allocations) = charge total, zero rows mismatch | prd.md:108; rtm.md:74 | 01-PRD.md:53; C08:89 | CONFIRMED | Wording identical |

### B. Counts: entities, catalogs, invariants, coverage

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 7 | 25 fused domain base tables | data-dictionary.md:12; normalization.md:44; prd.md:133 | C01:693; C01 DBML block | CONFIRMED | C01:693 says 25; DBML has exactly 25 domain `Table` blocks |
| 8 | 5 fused infra tables (app_user, user_property_access, sessions, outbox, audit_log) | data-dictionary.md:13 | C01:694; C01:613-681 | CONFIRMED | Names match C01:694 list and DBML group |
| 9 | 3 derived views (v_bill_paid, v_tenant_balance, v_repair_history) | data-dictionary.md:15 | C01:696; C01:104-108 | CONFIRMED | C01:696 matches |
| 10 | Total Table blocks in C01 DBML = 30 | data-dictionary.md:14 | C01:695; script | CONFIRMED | Script: dbml_tables=30 |
| 11 | Named source entities = 30 (16 RENTRACK + 14 DORMCARE) | data-dictionary.md:11 | C01:692; C01:51-86 | CONFIRMED | 16+14=30; C01:692 same |
| 12 | Table folds = 5 (V3-14 through V3-18) | data-dictionary.md:16 | C01:697; C01:205-209 | CONFIRMED | V3-14..V3-18 present; C01:697 says 5 (CV1-06 notes only the C01:213 wording wart) |
| 13 | data-dictionary count script prints 25/5/3 | data-dictionary.md:18-27 | script run on the file | CONFIRMED | Observed T=25 I=5 V=3 |
| 14 | Constraint catalog = 168 rows | constraints-index.md:433 | script (own section 6 regex) | CONFIRMED | Observed catalog=168; independent count of `^(pk|fk|uq|ck|ex)_` rows also 168 |
| 15 | Mechanism rows = 7 | constraints-index.md:433 | script | CONFIRMED | Observed mechanisms=7; 7 rows in section 2.2 |
| 16 | Index rows = 38 | constraints-index.md:433 | script | CONFIRMED | Observed index_rows=38; counting section 3 data rows also gives 38 |
| 17 | (Extra) all 168 constraint names unique | constraints-index.md:58-227 | script | CONFIRMED | names_total=168, names_unique=168 |
| 18 | "Only two rows override D" (FK policy) | constraints-index.md:39-40 | constraints-index.md:216, 217, 221 | REFUTED | Three rows carry CASCADE/CASCADE: fk_user_property_access_user (:216), fk_user_property_access_property (:217), fk_sessions_user (:221). Reword to "three rows (two on user_property_access, one on sessions)" |
| 19 | 08BR: 143 rules, 108 strict, 13 conflict/open; per-domain counts | prd.md:123; 08-business-rules.md:31 | script | CONFIRMED | br_rows=143, y_flags=108, conflict section rows=13; all 13 per-domain counts match exactly |
| 20 | 09INV: 28 invariants | prd.md:124; 09-invariants.md:17-46 | script | CONFIRMED | 28 index rows, 28 unique IDs, 28 section headers |
| 21 | C08 section 2 tables: A=28 rows, B=27 rows, C=14 rows | prd.md:125; C08:224-227 | script | CONFIRMED | tableA_rows=28, tableB_rows=27, tableC_rows=14 |
| 22 | Coverage 28/28 INVs and 143/143 BRs, script-checked | prd.md:125; C08:113, 225-227 | script over C08 + 08BR | CONFIRMED | Union of Tables A-D region contains all 143 BR IDs; note: BR-AUTH-23 is Y and retired by the C08:201 prose note (not a Table C row), so it rides the "69 mapped" bucket arithmetically; totals 143/108 hold |
| 23 | "27 gap invariant IDs" claim | rtm.md:92-94 | C08:148-180 | CONFIRMED | Table B has 27 rows, all [CANDIDATE] gap INVs |

### C. Seed and money stories (Unit 1205)

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 24 | seed_unit1205 rows 1/1/3/6/6/6/6/1/5/3/23/6 | data-dictionary.md:799 | C02:410; C02:342-355 | CONFIRMED | Vector identical at C02:410 and derivable from the C02:342-355 table |
| 25 | Money gates 1100.00 / 1400.00 / 500.00 / 5550.00 | data-dictionary.md:799; constraints-index.md:407 | C02:361-364; 04-Billing-Math.md:33-34 | CONFIRMED | All four values match; arithmetic rechecked |
| 26 | Core allocation sum 6300.00; all-5-charge sum 9000.00; 23 allocation rows | data-dictionary.md:799; data-dictionary.md:381 | C02:365-366; C02:354 | CONFIRMED | 3000+2400+900=6300; +1200+1500=9000; 6+4+1+6+6=23 |
| 27 | seed_demo_sec13 4/6/14/14/14; combined 5/9/20/20/20; 20 bills | data-dictionary.md:800 | C02:411; C02:717 | CONFIRMED | Vectors identical; 1+4=5 units, 3+6=9 rooms, 6+14=20 beds/tenants/tenancies, 6+14=20 bills |
| 28 | Remainder story: 120500c/6 = 20083c rem 2; two get 20084c, four get 20083c; tiebreak tenancy_id ASC; float 200.83x6 = 1204.98 fails by 2c | normalization.md:196-197, 454-456 | 04-Billing-Math.md:35; C02:368 | CONFIRMED | 6x20083=120498, +2=120500; 2x20084+4x20083=120500; 1205.00-1204.98=0.02=2c |
| 29 | No seeded charge equals 1205.00; split exercised by U-REM-2, golden charges untouched | normalization.md:457 | C01:759; C02:369 | CONFIRMED | C01:759 rules no dedicated 1205.00 seed charge; C02:369 same |
| 30 | Q1a expected 3 rows (4/4, 1/1, 1/1), unit total 6 | constraints-index.md:386 | C02:440 | CONFIRMED | Text matches |
| 31 | Exit map A1 = U-A1 + Q1a; A2 = U-A2; A3 = U-DUP-1 + Q3; A4 = CAP-1 + OVL-1 + Q1b; A5 = MO-1/2 + RES-1/2 + Q6; A6 = U-ZVAR-1 + Q2 | constraints-index.md:411-412 | C02:554 | CONFIRMED | Character-for-character mapping match |

### D. RTM structure

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 32 | RTM FR rows = 25 | rtm.md:24-60 | script | CONFIRMED | fr_rows=25 |
| 33 | AC-A5 text is "quoted exactly" | rtm.md:64 vs rtm.md:73 | 01-PRD.md:52; C08:88 | REFUTED | AC-A5 replaces "request sent" with "inspection row created in-app" without annotation, while the section claims exact quote; the PRD annotates it (prd.md:107). Fix: annotate "(was request sent)" or cite the C08:88 note |
| 34 | FR ID set = FR-001..FR-025 in both PRD and RTM | prd.md, rtm.md | script | CONFIRMED | Both files carry 25 unique IDs; Compare-Object diff empty |
| 35 | AC rows = 6, CF rows = 6, 37 requirement rows total | rtm.md:62-88 | script | CONFIRMED | ac_rows=6, cf_rows=6, total=37 |
| 36 | FR-004 / FR-005 test-ID sets match C08 seed rows | rtm.md:29-30 | C08:314-315 | CONFIRMED | Test lists identical (U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2; U-A2, U-STATE-1, Q2, Q5) |
| 37 | FR-024 keeps user idempotency, retires service guards | rtm.md:60 | C08:335; C08:104 | CONFIRMED | Disposition matches |
| 38 | RTM FR-007 entity/ref set matches C08:331 | rtm.md:53 | C08:331 | CONFIRMED | Same entities, BR-INSP-01, INV refs |

### E. Data dictionary spot checks against C01/C02 (12 tables, 16 claims)

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 39 | property: property_code format PROP-001, address_line, city | data-dictionary.md:49-52 | C01:49; C01:312-316; C01:750 | CONFIRMED | DBML columns and code ruling match |
| 40 | room: room_kind (studio, bedroom), capacity smallint CHECK >= 1, has_ac, restriction triple | data-dictionary.md:98-103 | C01:334-339 | CONFIRMED | DBML matches |
| 41 | tenancy: status (active, ended, cancelled), expected_move_out RESTORED, deposit >= 0 | data-dictionary.md:207-209 | C01:389-391; C01:738 | CONFIRMED | FLAG-04 restoration matches |
| 42 | tenancy keys: one-level CHECK; 3 partial EXCLUDEs with bed text sourced, room/unit default names | data-dictionary.md:213 | C01:388; C02:205, 207, 311-312 | CONFIRMED | Names and texts match |
| 43 | billing_cycle: status (open, posted), UQ (property_id, period_start), run key UQ | data-dictionary.md:236-241 | C01:404-408 | CONFIRMED | DBML matches |
| 44 | bill: no stored total_due, kind (regular, final), UQ (cycle_id, tenancy_id) | data-dictionary.md:261-266 | C01:411-420 | CONFIRMED | DBML matches |
| 45 | bill_item: item_key vocabulary rent/util:<charge_id>/damage:<inspectionId>/adj:<n>/prev-balance; amount CHECK | data-dictionary.md:284-287 | C01:426-429 | CONFIRMED | DBML notes match |
| 46 | utility_charge: utility_type (electricity, water, internet, aircon, damage, other), amount > 0 | data-dictionary.md:314-317 | C01:444-446 | CONFIRMED | DBML matches |
| 47 | allocation_rule: method underscored (included, equal, room_based, occupancy_day, fixed) | data-dictionary.md:342 | C01:457; C02:651 | CONFIRMED | Locked underscore spelling matches |
| 48 | occupancy_history: tenancy_id nullable for restrict/clear on vacant space | data-dictionary.md:441 | C01:501; C02:225 | CONFIRMED | CV1-01 ruling matches |
| 49 | inspection: kind (move_in, move_out), status (pending, performed) | data-dictionary.md:517-518 | C01:531-532 | CONFIRMED | DBML matches |
| 50 | condition_record.tenancy_id NOT NULL (Reading A baseline) | data-dictionary.md:543 | C01:543; C02:262 | CONFIRMED | DBML matches |
| 51 | damage_report.classification 4 values, status 5 stages REPORTED..CLOSED | data-dictionary.md:571-573 | C01:557-559 | CONFIRMED | DBML matches |
| 52 | verified_charge: UQ (inspection_id, tenancy_id), snapshot = tenant_caused, bill_item_id UNIQUE | data-dictionary.md:626-633 | C01:584-590; C02:270 | CONFIRMED | DBML and C02 match |
| 53 | maintenance_task: status (pending, done), overdue derived | data-dictionary.md:677 | C01:608 | CONFIRMED | DBML note matches |
| 54 | app_user: argon2id p=1, m=65536, t=3 | data-dictionary.md:839 | C02:240; C08:235 | CONFIRMED | C02 and COR-01 match |
| 55 | OQ6 closed citation "(C01:744 FLAG-12)" | data-dictionary.md:637 | C01 | REFUTED | FLAG-12 is at C01:746; C01:744 is FLAG-10. Off-by-two cite; fix to C01:746 |

### F. Constraints-index content spot checks

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 56 | ex_no_overlap_bed text | constraints-index.md:97 | C02:311 | CONFIRMED | Canonical EXCLUDE text identical |
| 57 | uq_bill_item_key (bill_id, item_key); ck_tenancy_one_level num_nonnulls = 1; uq_billing_cycle_property_period | constraints-index.md:93, 102, 115 | C01:388, 408, 434; C02:205 | CONFIRMED | Forms match the locked C01/FLAG-06 shape |
| 58 | uq_verified_charge_inspection_tenancy one charge per inspection per tenancy | constraints-index.md:193 | C01:590; C02:270 | CONFIRMED | [INF] marker carried correctly |
| 59 | Q5 expected: bill paid 5550.00, balance 0.00, second session waited; rollback leaves one payment | constraints-index.md:393-394 | C02:503 | CONFIRMED | Matches |
| 60 | btree_gist in migration 001 because 003 fails without it | constraints-index.md:242 | C02:303; C02:180 | CONFIRMED | Matches |
| 61 | Default FK policy D = ON DELETE RESTRICT, ON UPDATE CASCADE [INF]; overrides stated inline | constraints-index.md:36-40 | constraints-index.md:216-221 | CONFIRMED (with check 18 correction) | Policy text matches source-inf; only the "two rows" count is off |
| 62 | Index plan purpose rows align with C02 query notes | constraints-index.md:266-304 | C02:268-304 | CONFIRMED | Spot checks (tenancy, bill, audit_log, outbox) match |

### G. Cross-document and pointer checks

| # | Claim | Claimed at | Checked against | Result | Evidence |
|---|---|---|---|---|---|
| 63 | pg_dump -Fc within 1 hour; restore re-verifies money gate under 2 min | prd.md:95 | C08:274-276 | CONFIRMED | Matches |
| 64 | NFR-INT retires; NFR-API-001/002 + NFR-AVAIL-006 [CANDIDATE] | prd.md:93 | C08:288-291, 276 | CONFIRMED | Matches |
| 65 | Marker legend: [REMAP], [RETIRED], [REWRITE] are the C08 dispositions (C08:28) | prd.md:8 | C08:28; C08:335 | REFUTED | C08:28 defines [INF], [CANDIDATE], [RETIRED], [REMAP], [GAP]; [REWRITE] is used at C08:335 but not defined at C08:28. Fix cite or add the marker |
| 66 | C07 Group 11 holds 10 OPEN rows as listed | data-dictionary.md:6 | C07:228-244; C07:247 | CONFIRMED | Exactly the 10 IDs listed (CV1-06/07/08/09/10/13/14/15, XC-2, XC-4), all OPEN |
| 67 | CV1-13: no bed_space_id FK on care rows | data-dictionary.md:820 | C01:78-84; C07:239; DBML script | CONFIRMED | bed_space_id appears 0 times in the care block after `// T17` of the C01 DBML |
| 68 | Migration map 001-010 as described; down strict reverse with 001 last | data-dictionary.md:29 | C02:159-174 | CONFIRMED | All ten rows match |
| 69 | Deleted with the wire: inbox, space_seq, services, service_nonce, HMAC/seq/stale, last_dormcare_seq | data-dictionary.md:30 | C01:102; C01:751; C02:239 | CONFIRMED | All names match |
| 70 | Repo holds no application code yet | prd.md:16 | C04:57; repo listing | CONFIRMED | Repo top level: .git, .github, contracts, db, docs, .env.example, .gitattributes, .gitignore, AGENTS.md, CONTRIBUTING.md, LICENSE.md, README.md; no src or package manifest |
| 71 | use-cases C05 citations (130, 135-148, 360-392, 974-1004) | use-cases.md:31, 33-43, 101-123, 223-243 | C05 read at those windows | CONFIRMED | Tenant read-only at C05:130; preconditions and both main flows match |
| 72 | use-cases: 6 base use cases, 5 actors, role names | use-cases.md:399-419 | script; C01:618; C08:56 | CONFIRMED | 6 UC headers, 5 actor rows; landlord/admin/tenant enum matches; service principals retire per C08:56 |
| 73 | Change log pointer target `docs/00-pm/change-log.md` | prd.md:6 | file system | REFUTED | `docs/00-pm/` exists but holds only README.md; the change-log file is absent, so the pointer dangles. Land the file or reword the pointer |
| 74 | erd.dbml is "a verbatim copy of the C01 DBML block" | normalization.md:8 | C01 DBML vs erd.dbml | CONFIRMED (caveat) | 30 tables, same names; diff is 18 added header comment lines plus one note line: erd.dbml drops "(CV1-07; C04:454)" from source_event_id. Substantively a copy, not byte-verbatim; optionally re-sync the note |
| 75 | UC-02 step 5 UQ form `(billing_cycle_id, tenancy_id, item_key)` | use-cases.md:110-111 | C01:740; C02:226 | REFUTED | C01 FLAG-06 locks UQ (bill_id, item_key) with the equivalence note; the UC carries the pre-fusion form without annotation. Fix: show the locked form or add the equivalence note |
| 76 | Method naming in requirement prose (room-based, occupancy-day) | prd.md:62; rtm.md:29; use-cases.md:152 | C01:457; C02:651 | OBSERVATION | Locked CHECK values are underscored (room_based, occupancy_day); the data-dictionary carries the locked set. Requirement prose mirrors the legacy hyphen labels. No numeric risk; confirm at G1 whether requirement text should use exact enum text |

Tally: 76 checks; CONFIRMED 69 (two with caveats: 61, 74), REFUTED 6 (18, 33, 50,
65, 73, 75), OBSERVATION 1 (76).

## Minor corrections (none load-bearing)

No acceptance value, entity count, seed number, RTM row count, catalog count, or FR ID
is wrong. The corrections below are label-level or citation-level, safe to batch into
the next accuracy pass:

1. `constraints-index.md:39-40`: "Only two rows override D" -> three rows
   (`:216`, `:217`, `:221`), or reword to "two tables (three FK rows)".
2. `data-dictionary.md:637`: "(C01:744 FLAG-12)" -> C01:746.
3. `prd.md:8`: [REWRITE] attributed to the C08:28 legend; the marker is used at
   C08:335, not defined at C08:28.
4. `rtm.md:64` vs `:73`: the "quoted exactly" rule needs the A5 annotation the PRD
   carries, or a pointer to the C08:88 note.
5. `use-cases.md:110-111`: show the locked UQ (bill_id, item_key) or note the C01:740
   equivalence.
6. `prd.md:6`: land `docs/00-pm/change-log.md` or reword the change-log pointer.
7. `normalization.md:8` / `erd.dbml:3-4`: either restore the dropped
   "(CV1-07; C04:454)" note fragment or soften "verbatim" to "copy with a header and
   one note edit".

Load-bearing list: empty. Nothing found that would falsify an acceptance run, a seed
gate, or a constraint catalog count.

## UNCHECKABLE in this pass (source outside the supplied read set)

- Claims citing `C03`, `C04:398/419`, `C06`, `C10`, `C11`, `CV1`, `RV1`, `04SPEC`,
  `06BRIEF`, `14NFR`, `JOINT`, `PROP`, and the RENTRACK docs 02/03/05/08/09/11/12/15
  were not fully re-read. C04 module counts were spot-checked at C04:53-57 and
  C04:67-69; C05 was spot-checked at four windows; C07 was read at the cited range.
  Everything else in those citations remains unverified here.
- Side-by-side 04SPEC line cites in prd.md:6 (04SPEC:68-70, 04SPEC:281, 04SPEC:223),
  use-cases.md:14 (rubric file checked only for existence), and the NFR family list at
  14NFR:32.
- RENTRACK source citations inside normalization.md (03, 08, 09, 11, 12, 15) beyond
  the values cross-checked through C01/C02/04-Billing-Math.
- All [INF] design/recommendation content (C01 OD-1..OD-13, BCNF verdict, the
  normalization walkthroughs): analysis, not sourced claims, out of verification scope.

## Scripts run (observed output)

All commands run from the workspace root unless noted; files read-only.

```
# constraints-index count script (its own section 6 script)
catalog=168 mechanisms=7 index_rows=38
nonascii=0 emdash=0

# data-dictionary count script (its own section 1 script)
T=25 I=5 V=3
nonascii=0

# C01 DBML + V3 rows
dbml_tables=30
v3_rows=20

# RTM
fr_rows=25 fr_unique=25 fr_list=FR-001..FR-025 ac_rows=6 cf_rows=6 rtm_total_req_rows=37
prd_unique_fr=25 diff=(empty)

# 08BR / 09INV
br_rows=143 y_flags=108 dash_flags=35
BR-OCC=12 BR-TEN=7 BR-BILL=17 BR-UTIL=17 BR-PAY=7 BR-STMT=5 BR-INT=18 BR-COND=5
BR-DMG=13 BR-INSP=6 BR-MNT=6 BR-RES=7 BR-AUTH=23
conflict_rows=13
inv_headers=28 inv_index_rows=56 unique=28

# C08 tables and coverage
tableA_rows=28 tableB_rows=27 tableC_rows=14
all08=143 unique=143 y_unique=108 union(tables-only)=142; missing=BR-AUTH-23
  (present as a prose note at C08:201; region-scan total remains 143/143)

# constraints-index extras
cascade_rows=3 names_total=168 names_unique=168 mech_rows=7 index_data_rows=38

# erd.dbml vs C01 DBML
c01_tables=30 erd_tables=30 same_names=True
diff_lines=20 (18 header lines + 1 note line differing)

# repo state
branch feat/phase-1-core-docs; 6 untracked docs; no app code at repo top level
```

## Verification limits

- No PostgreSQL instance or repo code exists yet, so nothing could be executed against
  a live schema; this is document-to-document fidelity only, matching the Phase 1 state.
- Line numbers are against the files as read on 2026-10-03; a later edit above any
  cited line shifts every citation below it.
- Photo/image content plays no part in these six documents; no vision path was needed.

(PV1 end.)

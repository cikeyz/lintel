# B1-02 PRD Review - Phase B, reviewer 2 of 14

Target: `DBMS/Project/04-Joint-Project/docs/01-requirements/prd.md` (180 lines), branch `feat/phase-1-core-docs`, HEAD `0024eae`.
Authority sources: `C08-requirements.md` (374 lines), `C04-modules-ownership.md` (474), `06-fused-product-brief.md` (497).
Citation sampling also against: `04-wp-requirements.md` (04SPEC), `C01`, `C03`, `C10`, `CV1`, `RV1`, `08-business-rules.md`, `09-invariants.md`, `14-nfr-spec.md`, `JOINT`, `PROP`, `01-PRD.md`, plus repo state probed at HEAD (`git log`, `git ls-files`, `Test-Path`).
Date: 2026-10-03. write fence: this file only, all else read-only.

Verdict: **approve-with-comments** - no blockers. Round 1 (A1-01 F-01..F-18) fixes are largely landed; what remains is 1 major and 13 minors, including one regression introduced by the fix commit and one unsourced enumeration it added.

Category sweep (per the review brief):
- Requirement numbering: no gaps, no duplicates; FR-001..FR-025 all present; no renumbering. Only defect: the new sub-ID `FR-008-CAND` (B-11).
- Module assignment: matches C08 dispositions and C04 map (FR-008 M-CORE/Cross; FR-007 Cross/M1+M2; FR-018/FR-019 under M2 as in C08:329-330; FR-025 M1 as C08:336). No defect.
- Scope gaps: rates, deposits, reminders, roles were added by round 1 and check out against 08BR:57-58, RQ-12, and C03:335. No remaining scope gap; B-13 is a wording-level drop only.
- Acceptance anchors: A1-A6 are byte-exact against 01PRD:48-53 and C08:84-89; AC-D1..D6 present; one incomplete anchor set (B-04).
- Personas: 4 entries, each goal cited; one stale term (B-14).
- Non-goals: complete union, including the retired shared-DB item with disposition. No defect.
- Dangling pointers: one (B-01); all other source-map paths and the C09 TASK-007 glossary pointer resolve.
- Claims vs source: B-02, B-03, B-05, B-07, B-08, B-09, B-10, B-12.

## Findings

| ID | Sev | Finding | Evidence | Fix |
|---|---|---|---|---|
| B-01 | major | Doc-control TODO is false at HEAD: it says the change-log stub must still be landed, but that file exists in the reviewed commit and is populated. | prd.md:6 "TODO (PM owner, lands before G1): land stub `docs/00-pm/change-log.md`". `git log --follow -- docs/00-pm/change-log.md` shows it was ADDED by `0024eae` (the reviewed HEAD); `git ls-files` tracks it; the file is a 16-line starter (status "starter, 2026-10-03"). AGENTS.md source table already reads "exists (starter)". | Replace the TODO with the landed pointer: "Change log: `docs/00-pm/change-log.md` (starter landed 2026-10-03; `04SPEC:223`)". |
| B-02 | minor | FR-016 enumerates a "minimum dashboards" list that no cited source contains; the fix commit introduced it without a source. | prd.md:77 list "occupancy snapshot, billing-run result, condition/damage/repair history", cited to `04SPEC:108` ("basic dashboards and historical reports") and `C08:338` (seed line "FR-016 (history/reporting)"). Workspace grep for "occupancy snapshot" / "billing-run result" finds no dashboard requirement elsewhere; nearest hits are `01-RENTRACK-Group4/14-Frontend-Plan.md:53` (demo-check list "billing run result + occupancy grid") and `C04:171`/`UI13:304` (care tiles + rent tiles). | Mark the three names [D]/[CANDIDATE] and cite a real source for them, or reword to the sourced "basic dashboards and historical reports" and keep the G1 freeze note. |
| B-03 | minor | Regression from round 1: FR-007 now cites `C08:97`, which covers FR-001..FR-006, not FR-007. | prd.md:84 "Source: `C08:76`, `C08:97`". C08:97 = "FR-001..FR-006 - Kept as-is"; C08:98 = "FR-007 - [REMAP] internal move-out flow umbrella". `git show 0024eae -- prd.md` shows the pre-fix FR-007 line cited `C08:98`; the 97 edit was the correct fix for FR-002 only. | Restore `C08:98` on FR-007 (keep `C08:76`). |
| B-04 | minor | AC-D3 anchors only FR-012, but C08 seeds FR-009 with AC-D3 as well, and the sibling RTM already carries both. | prd.md:119 "Anchors: FR-012". C08:322 (FR-009 seed) "AC: AC-D3"; C08:325 (FR-012) "AC: AC-D3". Repo rtm.md:111 anchors "FR-009, FR-012". | Add FR-009 to AC-D3 anchors, or reconcile at G1; the RTM will otherwise diverge from the PRD. |
| B-05 | minor | FR-025's "Exactly-once per (cycle, tenancy, date)" is stated but not supported by its cited lines; the exact rule lives at 08BR:81. | prd.md:66 cites `04SPEC:117` (only "overdue identification and reminder generation, topic reminder"), `C08:105`, `C08:353` (both only say intent unchanged, RQ-12 open). `08BR:81` (BR-BILL-16): "exactly-once per (cycle, tenancy, date) ... event_key = hash(cycle, tenancy, date) and ON CONFLICT DO NOTHING". Also `C03:277`. | Add `08BR:81` (and/or `C03:277`) to the FR-025 source line. |
| B-06 | minor | C1 is carried as still open, but the schema ruling it depends on has already restored the field; the PRD implies nothing is resolved. | prd.md:61 "expected_move_out stays open as C1"; prd.md:152 repeats it. C08:346 keeps C1 OPEN. But C01:61/391/738 (FLAG-04) rules "ADOPT WITH RESTORATION: expected_move_out DATE NULL", and the repo `docs/02-data/data-dictionary.md:209` records "RESTORED per FLAG-04". | Cite the C01 FLAG-04 ruling in the C1 bullets (or close C1 at G1), so PRD, use-cases, and data docs agree. |
| B-07 | minor | Off-by-one citation: the Q1a/Q2/Q3 restore check cited to C08:272-275, but the Q list is one line later. | prd.md:100 "(Q1a/Q2/Q3) ... (`C08:272-275`)". C08:274 has the 2-minute restore and 1-hour dump; C08:276 (NFR-AVAIL-006) is "after restore, Q1a/Q2/Q3 run green". | Extend the cite to `C08:272-276`. |
| B-08 | minor | Citation range starts 18 lines early: C-M2-01..C-M2-14 are at 06BRIEF:206-219, not in the cited opening. | prd.md:78 "(`06BRIEF:188-220`)". 06BRIEF:188-205 is the M1 capability catalog (C-M1-01..C-M1-18); C-M2-01 is at 206 and C-M2-14 at 219. | Cite `06BRIEF:206-219` for the M2 capability set. |
| B-09 | minor | "The deadline is set by the instructor" is not supported by the cited lines. | prd.md:137 cites `04SPEC:41-42` (no spec/rubric on file; rubric application conflict) and `04SPEC:471` (RQ-14 rubric application). Neither states the deadline authority. | Cite the actual deadline source (e.g. the master plan or presentation record) or reword to "deadline TBD from the instructor". |
| B-10 | minor | FR-008's scope-predicate rule is cited to a range that does not contain it. | prd.md:93 "per-property scope predicate in the same SQL" cited to `C03:332-336` (fusion-change bullets plus role enum). The rule: C03:286 "Scope predicate inside every tx, no check-then-use" and C03:326 "scope helper folded into the same SQL statement". | Add `C03:286`/`C03:326` to FR-008's source line. |
| B-11 | minor | New sub-ID `FR-008-CAND` exists only in the PRD; neither C08 nor the RTM seed collects it, and 04SPEC:77 requires one RTM row per requirement. | prd.md:94. C08:99 only says "add maintenance role candidate"; C08:338's "Also seed" list omits it; repo rtm.md FR-008 has no sub-row. | Add it to the RTM seed/register as a candidate row, or restate it as a note under FR-008 without minting an ID. |
| B-12 | minor | In-scope union citation drops PROP: 04SPEC:226 defines the union as JOINT:238-252 plus PROP:173-182, but PROP is never named. | prd.md:38 "Union of `JOINT:238-252` and `04SPEC:226`". 04SPEC:226: "4.1 In scope: union of `...Concept.md:238-252` and `Proposal:173-182`". Content is complete; the second list's identity is compressed away. | Reword to "`JOINT:238-252`; `PROP:173-182` (per `04SPEC:226`)". |
| B-13 | minor | FR-012 drops "optional photos" from the source statement, a wording-level scope narrowing on a [Kept] requirement. | prd.md:73 omits it; `04SPEC:104` ("checklist by room/space and assigned assets; optional photos; baseline created at move-in; comparison at move-out"), also `PROP:111` and `JOINT:161`. | Restore "optional photos" or state that photo evidence rides the FR-018 evidenceIds. |
| B-14 | minor | Persona term still uses the superseded two-app frame under fusion. | prd.md:29 "No separate DORMCARE tenant account until the account model lands (`06BRIEF:285`)" - 06BRIEF:285 is Scenario A framing; the fused doc has no separate DORMCARE system. | Reword to "no separate care-module tenant account". |

## Citation sample (18 rows, target was 15)

| # | PRD anchor | Cited source(s) | Result |
|---|---|---|---|
| 1 | prd.md:6 | repo `docs/00-pm/change-log.md` at HEAD | FAIL (B-01) |
| 2 | prd.md:13-14 | C01:692-697; C04:67 | PASS (16 rental T01-T16, 9 care T17-T25, 14 sources, 5 folds exact) |
| 3 | prd.md:16 | C04:398, C04:419; C08:356 | PASS (Option B lock, generic code identifiers) |
| 4 | prd.md:21 | JOINT:15-19; 01PRD:5-7; 06BRIEF:73 | PASS |
| 5 | prd.md:28 | 06BRIEF:235; 08BR:222 | PASS (LAST_ADMIN 409) |
| 6 | prd.md:32 | C03:335; C08:56; C04:133 | PASS (role enum; service principal retired; worker retained) |
| 7 | prd.md:38 | JOINT:238-252; 04SPEC:226; 08BR:57-58 | PASS, cite gap B-12 |
| 8 | prd.md:60-61 | 04SPEC:86-87; C08:97, C08:346 | PASS (round-1 fixes landed) |
| 9 | prd.md:66 | 04SPEC:117; C08:105, C08:353 | PASS scope; exact-once rule uncited (B-05) |
| 10 | prd.md:77 | 04SPEC:108; C08:338 | FAIL (B-02) |
| 11 | prd.md:78 | 06BRIEF:188-220 | PARTIAL (B-08) |
| 12 | prd.md:79 | 08BR:174; C08:71, C08:139 | PASS (full verified-charge field set) |
| 13 | prd.md:84 | C08:76, C08:97 | FAIL on second cite (B-03) |
| 14 | prd.md:89 | C08:104, C08:335; C03:266-280 | PASS (200 replay and 422 KEY_REUSE at C03:273) |
| 15 | prd.md:100 | C08:272-275 | PARTIAL (B-07) |
| 16 | prd.md:124 | C08:63 | PASS (kept test IDs exact) |
| 17 | prd.md:128 | 08BR:31 | PASS (143 rules / 108 strict / 13 open, exact) |
| 18 | prd.md:138, 142 | C10:31; CV1:40, 65-67, 146, 225, 167, 220, 240; RV1:28 | PASS |

Also spot-checked clean: 04SPEC:68-70 and 281 (review gates), 04SPEC:223 (change-log pointer rule), 14NFR:32/57, C08:235/276/281/295/304/313-338/344-356, 09INV:17-46 (28 rows), CV1:234, C09 TASK-007 (glossary ownership, C09:4 and C09:342), source-map paths all resolve.

## Verified correct (no finding)

- A1-A6: text byte-exact against 01PRD:48-53; anchors and test IDs exact against C08:84-89 (A5 fused reading at C08:88 correct).
- All 25 FRs present, no duplicates, no renumbering; grouping matches C08 dispositions and the C04 module map.
- Scope additions from round 1 (rates, deposits, reminders) check out; non-goals union complete with the retired shared-DB item carried and dispositioned.
- Counts verified in source: 27 Table B rows yielding 25 proposed INV IDs with the two stated reuses; 28 invariants; 143/108/13 BR counts.
- File is ASCII, zero em dashes (probe run), matching repo writing rules.

Method: full read of the target and the three authority files; targeted reads of every other cited file; git probes on the reviewed HEAD. Two failures found are fresh (B-03 introduced by 0024eae; B-02's list added by 0024eae); the rest are precision or cross-doc items. Nothing found in this pass is a blocker.

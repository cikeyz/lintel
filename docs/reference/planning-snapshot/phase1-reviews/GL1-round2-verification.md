# GL1 - Round-2 greenlight verification (Lintel PR #1, HEAD fb0db09)

Verifier 1 of 3. Date: 2026-10-03. Write fence: this file only; everything else read-only.
Target: `DBMS/Project/04-Joint-Project`, branch `feat/phase-1-core-docs`, HEAD
`fb0db09f68423f3bd6ecfea2b4abcd8f2a5a5cf8` (`docs: apply PR review round 2 fixes`).
Working tree clean; local HEAD equals `origin/feat/phase-1-core-docs`; `gh pr view 1`
headRefOid = fb0db09.

Inputs: round-2 review reports B1-01..B1-14 (all written against 0024eae) plus the
fixer output: repo commit fb0db09 (9 files) and workspace edits to C07/C09
(11:49-11:50). Method: `git show`/`git diff` at fb0db09, direct file reads, the
documents' own count scripts re-run, `gh pr view 1 --json`. All claims below
carry file:line evidence at fb0db09.

---

## 1. B1-09 (request-changes) - all four majors

| ID | Finding | Disposition | Evidence at fb0db09 |
|---|---|---|---|
| B09-01 | RTM FR cells contradict the frozen AC rows: fix FR-006=A3, FR-003=A2/A3, FR-012=A5/AC-D3 | PARTIAL - FR-006 and FR-003 fixed; FR-012 NOT applied | rtm.md:50 FR-006 = `A3` OK; rtm.md:47 FR-003 = `A2, A3` OK; rtm.md:64 FR-012 AC cell still `AC-D3` only, while prd.md:112 (A5) and AC-A5 (rtm.md:100, FR list includes FR-012) anchor it. Residual R1 |
| B09-02 | Eight "none (to author)" test cells already covered by proposed tests | FIXED 8/8 | FR-009 -> DC-UNIT-01 (rtm.md:61); FR-013 -> DC-UNIT-05/UAT-13 (:65); FR-014 -> DC-UNIT-06/UAT-14 (:66); AC-D4 (:115); AC-D5 (:116); CF-01 (:133); CF-05 (:137); CF-06 (:138). FR-016/FR-025 left as none-to-author as directed (grep: 3 remaining cells, the allowed set) |
| B09-03 | use-cases FR links incomplete (FR-024 and six FRs unlinked) | FIXED | use-cases.md:31 UC-01 +FR-006; :88 UC-02 +FR-025; :207 UC-04 +FR-024; :281 UC-05 +FR-009; :338 UC-06 +FR-008/FR-017; list rows :415-420; scope note :423 "Every other FR is named in a UC requirement line above" |
| B09-04 | `<<extend>>` arrow reversed | FIXED | use-cases.md:443 now "UC-06 extend UC-05" (extension to base), matching the drawing rule at :474 |

Minors B09-05..B09-11: all appear fixed. Evidence: retired clause adds BR-AUTH-23
(rtm.md:145); BR-link exceptions paragraph (:35-38); INV-ALLOC-005 on FR-004
(:51), INV-AUTH-020 on FR-024 (:82); NFR-AVAIL-006 -> C08:276 and OQ4/OQ5/OQ6/OQ8
(:184-186); `UNIQUE(charge_id, tenancy_id)` (use-cases.md:110); FR-015 ->
DC-UNIT-01 (rtm.md:67); three unmapped C01 5.3 flows named (:126-128) and UC-04B
row added (use-cases.md:433).

## 2. B1-12 (request-changes) - four blocking items

| # | Item | Disposition | Evidence |
|---|---|---|---|
| 1 | Rebuild PR body against the template | FIXED | Body now has Problem / Solution / Traceability / Verification / Checklist, matching `.github/pull_request_template.md` |
| 2 | Truthful claims: sweep dispositions incl. 10 dropped; recount register | PARTIAL | Register leg FIXED: body says "24 open PA rows"; C07 PA-01..PA-24 all OPEN (script), counts 193 rows / OPEN 145 (C07:278). Sweep leg NOT FIXED: body still says "the rest queued with owners or deferred with written gates"; `DROPPED` appears nowhere in the body; AV2 census unchanged (AV2-review-sweep.md:9-11: 77 = FIXED 37 + QUEUED 18 + DEFERRED 12 + DROPPED 10). At least A1-05 F-13 is still unfixed and has no C07 row (erd-draft.md:372 "FR8"; no C07 row cites A1-05 F-13). Residual R4 |
| 3 | Paste observed output | FIXED | Verification section pastes the counts; reproduced by script at fb0db09: dictionary 25/5/3; constraints doc script `catalog=168 mechanisms=7 index_rows=40`; RTM 43 rows / 28 section-6 rows; 0 non-ASCII / 0 em dash across all six docs |
| 4 | Fix `docs/presentations/README.md` stale folder | FIXED | README.md:4 now `2026-10-10-representation/`; no `2026-10-03-representation` left in the repo |

Majors attached to B1-12: "No silent drops remain" -> softened to a per-row
register claim (true), but the sweep sentence issue above stands (PARTIAL);
"16 queued items" -> FIXED (body now states 24 open PA rows); "dangling path
introduced by the rename" -> FIXED.
New body defect: the checked line "[x] Branch is fresh from `main` and named
`docs/`" is false as written (branch is `feat/phase-1-core-docs`; the body
contains no `feat/`). Residual R5.

## 3. Blockers/majors in the other twelve reports

| Report ID | Sev | Disposition | Evidence |
|---|---|---|---|
| B1-01 | none | n/a | (M-03 deck title fixed; M-01/M-02 PR-body disclosure nits still absent) |
| B1-02 B-01 | major | FIXED | prd.md:6 TODO replaced with "Change log: `docs/00-pm/change-log.md` (starter landed 2026-10-03; `04SPEC:223`)" |
| B1-03 | none | n/a | All 11 minors appear fixed (spot: DD:60 C01:66; V3 cites -> C01:205..209, :945-948; app_user.status row :781; probe C02:479-499+505-539; PA-18 pointer :810) |
| B1-04 N-01 | major | FIXED | normalization.md:239 and :347 now "in 3NF conditional on the ... [CANDIDATE] ruling ... (declared FDs only until C07 ratifies)" |
| B1-05 B1 | major | DEFERRED, written reason | C07:274 PA-24 OPEN, owner C02 owner, gate "before the migrations wave"; catalog side (`fk_utility_charge_created_by` 005 ALTER) unchanged and correct; supersession list also now names `uq_billitem_verified_charge` (constraints-index.md:51-56) |
| B1-06 B1-06-01 | major | PARTIAL | Same as B09-01: FR-006/FR-003 fixed, FR-012 leg still open (residual R1) |
| B1-06 B1-06-02 | major | PARTIAL | change-log.md:15 now "(commit `0024eae`, 12 files, branch ...)"; still a single-commit hash (now stale vs HEAD fb0db09) and "12 files" (PR is 13 files); the requested durable reword / hash drop was not applied. Residual R3 |
| B1-06 B1-06-03 | major | STILL OPEN | No C3 cross-reference sentence added at data-dictionary.md:762 (and :245) or constraints-index.md:132; data side still reads OQ7 ruled while prd.md:153 keeps C3 open. Residual R2 |
| B1-06 B1-06-04 | major | FIXED | prd.md:117 AC-D1 anchors now "FR-010, FR-015"; :119 AC-D3 now "FR-009, FR-012"; matches rtm.md:112/:114 |
| B1-07 | none | n/a | (Minors D01-D04 unmarked: AV1 item 8 not amended; D02-D04 cites not fixed) |
| B1-08 | none | n/a | Finding 1 FIXED at data-dictionary.md:178 ("integer centavos in code, NUMERIC(12,2) at the DB boundary") |
| B1-10 | none | n/a | No PR defect majors; its noted residual (FR8 sweep) still open - see B1-06-16 below |
| B1-11 F-01 | major | FIXED | C09:252 read-first now names the v0.1 base `erd-draft.md` + `erd.dbml` and the `erd.md` freeze rename (PA-22); :253 "verify and amend ... never recreates them; exports/ is the create" |
| B1-11 F-02 | major | FIXED | C09:301 now points at `docs/presentations/2026-10-10-representation/deck-source.md`, "no other folder name is created"; repo README + deck title fixed in the same commit |
| B1-13 | none new | deferred | Round-1 blocker F-01 and majors F-02..F-05 stay DEFERRED on PA-02..PA-06 (all OPEN, pre-existing); new N-01 FIXED (deck-source.md:228 -> `clear`), N-02 FIXED (:263 display-only note); F-13 PARTIAL - citation now `C05-workflows.md lines 579-585` (:423); C05:579-584 carries the golden split but the deposit sample needed `:1598-1600` and 585 is a blank line |
| B1-14 | none | n/a | No blocker/major; comments 1/3/5/7/9 fixed via the above; 2/4/6/8/10/11/12 remain open minors |

## 4. Explicit checklist items (all requested probes)

| Item | Status | Evidence at fb0db09 |
|---|---|---|
| rtm FR-006 AC cell | FIXED | `A3` (rtm.md:50) |
| rtm FR-003 AC cell | FIXED | `A2, A3` (:47) |
| rtm FR-012 AC cell | STILL OPEN | `AC-D3` only (:64); needs `A5, AC-D3` (residual R1) |
| Eight test cells | FIXED 8/8 | See B09-02 row; 3 remaining none-cells are the allowed FR-008/FR-016/FR-025 |
| FR-024 in use-cases | FIXED | Requirement line :207, replay step :261, list row :419 |
| Extend arrow | FIXED | UC-06 -> UC-05 (:443) |
| prd change-log pointer | FIXED | prd.md:6 |
| DD app_user.status | FIXED | Section 5 row added, data-dictionary.md:781 (value set + no-CHECK note + sources) |
| DD V3 row cites | FIXED | :945-948 now C01:205/206/207/208/209; :428 T15 -> C01:199 |
| Normalization conditional verdicts | FIXED | :239, :347 |
| Constraints uq_tenant_email | FIXED | :104 `UNIQUE INDEX (partial)` + explicit CREATE UNIQUE INDEX note; index row :331 "authored, not auto-created"; preamble :288-290 updated |
| Constraints probe expectation | FIXED | :412-414 "four CHECK rows (...) plus three EXCLUDE rows" |
| Deck H1 | FIXED | deck-source.md:1 "October 10 Re-presentation Deck Source" |
| Deck step 11 | FIXED | :228 ends "-> clear" |
| Deck citation | PARTIAL | :423 `C05-workflows.md lines 579-585`; 579-584 correct, 585 blank; `:1598-1600` (deposit sample) omitted |
| presentations README path | FIXED | README.md:4 |
| change-log commit ref | PARTIAL | See B1-06-02 row (residual R3) |
| C09 TASK-001 | FIXED | C09:252-253 (see B1-11 F-01) |
| C09 TASK-004 | FIXED | C09:301 (see B1-11 F-02) |
| C07 PA-24 + counts | FIXED | PA-24 at C07:274 (OPEN, B1-05 B1, owner C02); counts line C07:278 "193 data rows, 278 file lines ... OPEN 145"; 24 PA rows all OPEN by script |
| PR body matches diff | PARTIAL | `gh pr view 1` = fb0db09, 13 files, +2922/-31, identical to `git diff --shortstat c27ddca..fb0db09`; body numbers reproduce; residuals R4 (sweep sentence) and R5 (false checklist line) |

## 5. Residual defects - go/no-go conditions

As reviewed, the fixer output at fb0db09 does NOT fully close the round-2
request-changes set. All five conditions below are text-only; none invalidates
the document substance.

- R1 (merge blocker): rtm.md:64 FR-012 AC cell must become `A5, AC-D3`
  (B09-01 / B1-06-01 leg 3). The FR cell currently contradicts the file's own
  frozen AC-A5 row (rtm.md:100) and prd.md:112.
- R2 (merge blocker): B1-06-03 major - add the C3 cross-reference sentence to
  data-dictionary.md:762/:245 and constraints-index.md:132, or close C3 at G1
  and delete the PRD/use-cases caveat.
- R3 (merge blocker): B1-06-02 major - change-log.md:15 still carries a
  single-commit hash (0024eae, no longer HEAD, dies at squash) and "12 files"
  (PR is now 13). Reword to the durable identity or update both facts.
- R4 (merge blocker): B1-12 item 2 - the PR body's "the rest queued with owners
  or deferred with written gates" is not backed by the record; the AV2 census
  still reads 37/18/12/10 with 10 DROPPED, and at least A1-05 F-13 remains
  unfixed/unrowed. State the four dispositions (or re-run the census at HEAD),
  or the "no silent drops" claim stays unreproducible.
- R5 (minor, PR body): the checked line "named `docs/`" is false for
  `feat/phase-1-core-docs`; mirror the template wording or rename the branch.

Verdict: **NO-GO as-is**; **GO** once R1-R4 are fixed (or explicitly waived)
and R5 is corrected. R1/R2 are one-line doc edits; R3-R4 are one-line text
edits; no rework of content, counts, or structure is required.

## 6. Non-blocking minors still open (unmarked, for the next accuracy pass)

Grouped, all verified present at fb0db09:
- B1-06-06 CONTRIBUTING.md:17 "rtm.md (to be created in Phase 1)"; B1-06-07 /
  B1-11 F-08 layer READMEs still read "Planned documents" (docs/README.md:4-6,
  01-requirements/README.md:4, 02-data/README.md:3).
- B1-06-09 DD:137 "A4 OVL-1/Q4b" (should be Q1b); B1-06-12 DD:898 sessions INV
  list omits INV-AUTH-009; B1-06-11 normalization.md:3 casing/date; B1-06-13
  constraints-index header has no module legend; B1-06-14 use-cases.md:403-407
  actor IDs reuse A1-A5; B1-06-17 rtm.md:3; B1-06-18 rtm section 6 header
  (27-vs-28 clause absent); B1-06-15 damage-flow-draft.md:33 still "AVAILABLE";
  B1-06-16 erd-draft.md:372 still "FR8".
- B1-02 B-06 (prd.md:61/:152 C1 lacks the FLAG-04 cite) and B-09 (prd.md:137
  deadline claim); B1-02 B-02 list marked [D] but no source added.
- B1-11 F-03..F-07: C09:285 no rename step for the damage flow; C09:319 still
  "modify config.yml"; C09:252/:730 still "C01 when it lands"; repo AGENTS.md
  stale "(Phase 1)" parentheticals untouched; ERD/DBML precedence ruling absent.
- B1-14 comments 2/4/6/8/10/11/12 (CONTRIBUTING line, layer READMEs, FR-025
  candidate marking in UC-02, T21 resolution-kind storage, deposit sign,
  citext issue visibility, BED_SPACE weak legend).
- B1-01 M-01/M-02 PR-body disclosure of the erd-draft additions and date bumps.
- B1-07 D01 (AV1 item 8 not amended to 193/145), D02-D04 cites.

---

End of GL1 round-2 verification. ASCII only, hyphens only. One file written:
this file.

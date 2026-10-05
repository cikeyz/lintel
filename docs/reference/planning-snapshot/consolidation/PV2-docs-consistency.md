# PV2 - Phase 1 Docs Consistency Verification

Verifier: verifier agent. Date: 2026-10-03. Branch: `feat/phase-1-core-docs`.
Repo: `DBMS/Project/04-Joint-Project`. This file is the only write; everything
else was read-only.

Scope note: the request says five documents, git shows six new untracked files
on the branch. All six were verified:

- `docs/01-requirements/prd.md`
- `docs/01-requirements/use-cases.md`
- `docs/01-requirements/rtm.md`
- `docs/02-data/data-dictionary.md`
- `docs/02-data/normalization.md`
- `docs/02-data/constraints-index.md`

## What was run (method)

1. Byte scan of all six files: non-ASCII bytes, U+2014, U+2013, curly quotes,
   NBSP, emoji, HTML comments. All six = 0 on every axis. `--` occurrences
   sampled: only markdown horizontal rules and table separators.
2. Status-line check at line 3 of all six files.
3. Scripted FR set compare PRD vs RTM, then every FR reference in
   use-cases.md and data-dictionary.md resolved against the PRD set.
4. Acceptance cross-read: PRD section 7.1 vs RTM section 4 vs every
   use-cases.md requirement line.
5. Module and legacy-name grep over all six files, exact counts, plus a live
   phrasing scan (`RENTRACK system/app`, `DORMCARE system/app`).
6. `git status --porcelain`, `.gitignore` read, forbidden-file check.
7. Secret and private-content pattern scan.
8. Both in-document count scripts executed (data-dictionary, constraints-index).
9. 16 citation spot-checks against the source files themselves.
10. Placement check against `docs/01-requirements/README.md` and
    `docs/02-data/README.md`.

## Findings

| ID | Finding | Severity | Evidence | Fix |
|----|---------|----------|----------|-----|
| F-01 | prd.md claims A1-A6 are "Text quoted from 01PRD:48-53" but A2 and A3 are reworded, so PRD and RTM differ from each other on the same frozen text | Medium | prd.md:101 makes the quote claim; prd.md:104 reads "with the rule shown per line" vs 01-PRD.md:49 "with rule per line"; prd.md:105 reads "zero duplicates" vs 01-PRD.md:50 "zero dupes"; C08:85-86 carry the exact source wording; rtm.md:70-71 match the source exactly. rtm.md:96-97 calls A1-A6 wording a defect, not an edit. | Restore the source wording in prd.md A2 and A3 ("with rule per line", "zero dupes"), or drop the "quoted" claim at prd.md:101 and mark the lines `[D]`. Keep the A5 parenthetical at prd.md:107, it is sanctioned by C08:88. |
| F-02 | use-cases.md presents `reserved` as a tenancy row state; the data layer drops that value | Medium | use-cases.md:52-54 "The tenancy row is inserted (`active` at move-in, or a `reserved` phase label ...)"; source C05:152 says "`reserved` (phase label, not stored)"; data-dictionary.md:207 and data-dictionary.md:759 both say "no `reserved`"; constraints-index.md:95 "`reserved` dropped (09:53, C02 D-09)" | Restore the source qualifier "(phase label, not stored)" at use-cases.md:52-54 and state that no tenancy row exists before move-in, or add the CHECK reference so the two layers read as one rule. |
| F-03 | Module ownership of FR-007, FR-018, FR-019 differs: PRD section placement vs RTM Module column | Low | prd.md:65 puts FR-007 under 5.1 M1, prd.md:80-81 put FR-018 and FR-019 under 5.2 M2; rtm.md:53-55 give all three Module = Cross; C08:76 calls FR-007 "across M1/M2"; M-CORE owns the seam per prd.md:15 | Pick one and state it: either move the three PRD bullets into section 5.3, or set the RTM module cells to M1/M2. Tie-break already exists (prd.md:171, rtm.md:11-12, PRD wins), so record the ruling once. |
| F-04 | constraints-index.md source key table does not define keys the file itself cites; data-dictionary.md has the same gap for 08 and 09 | Low | constraints-index.md:8-14 defines only C01, C02, C08, V2-09, yet the file cites `08:91` (:34), `09:53` (:95), `11:15` (:93), `PROP:161` (:171), `JOINT:139` (:187), `PROP:147` (:303). data-dictionary.md:4-7 defines only C01/C02/C08 while :49, :78, :266 use 08/09. normalization.md:27-41 defines the full key set correctly. | Copy the 03/04/08/09/11/12/15/PRD/PROP/JOINT rows from normalization.md:29-38 into constraints-index.md's key table, and add a one-line 08/09 key note to data-dictionary.md header. |
| F-05 | Use-case coverage gap: FR-013 and FR-014 have no use case, though PRD persona 4 lists them as goals | Low | prd.md:29 gives the maintenance persona the recurring-flag and preventive-schedule goals; rtm.md:43-44 hold FR-013 and FR-014; use-cases.md:412-419 list six use cases and none references either ID; use-cases.md:455 calls both tables "closed enumerations" | Add a maintenance use case, or add one scope line in use-cases.md naming FR-013/FR-014/FR-016 as diagram-excluded and why. |
| F-06 | constraints-index.md keeps a retired product name as a live test-evidence label | Info | constraints-index.md:329 "DORMCARE suite, still to author"; parallel wording at rtm.md:98 "no DORMCARE test plan exists" | Optional: rename to "care suite" at G1. Today it reads as a label, not a live product claim. |
| F-07 | normalization.md title frames a layer document as presentation material | Info | normalization.md:1 "# Lintel Normalization Draft - for the 2026-10-03 presentation" vs docs/02-data/README.md, which lists normalization.md as a core planned doc | Optional: retitle to "# Lintel Normalization" and keep the presentation pointer in the status line. |
| F-08 | RTM entity column uses PascalCase conceptual names, data layer uses snake_case table names, no mapping note | Info | rtm.md:26 "Property, Unit, Room, BedSpace" vs data-dictionary.md:40/64/86/115 "property, rental_unit, room, bed_space"; rtm.md:45 "RepairHistory (view)" vs data-dictionary.md:734 "v_repair_history" | Optional one-line note in rtm.md header: entity names are conceptual, table names live in data-dictionary.md. |

Pre-commit note, not a defect of these files: repo AGENTS.md asks that the
docs status index be updated when an artifact lands. `docs/README.md:4-7` says
status records are seeded in Phase 1, and the layer READMEs still say "planned
documents", so decide once whether to flip those six names to present.

## Per-document verdicts

| Document | Verdict | Basis | Blocking |
|----------|---------|-------|----------|
| prd.md | FIX THEN COMMIT | IDs, status line, naming, ASCII, and 8 of 10 citations clean; F-01 breaks its own exact-quote claim | F-01 |
| use-cases.md | FIX THEN COMMIT | FR references, diagram spec, and rubric mapping coherent; F-02 contradicts the data layer on a stored value | F-02 |
| rtm.md | GO | 25/25 FR set matches PRD, all six acceptance anchors and test anchors align, candidate marking and status line correct; A5 wording is sanctioned by C08:88 | none (F-03 shared) |
| data-dictionary.md | GO | Count script reproduces 25/5/3, all FR refs resolve, lookup values agree with constraints-index row for row | none (F-04 low) |
| normalization.md | GO | Reading key complete, cited lines resolve, count claims agree with data-dictionary | none (F-07 info) |
| constraints-index.md | GO | Count script reproduces catalog=168 mechanisms=7 index_rows=38, non-ASCII 0 and em dash 0, catalog columns agree with data-dictionary | none (F-04 low, F-06 info) |

## Check 1 - cross-document coherence

FR ID sets, scripted:

- prd.md: 25 IDs, FR-001 through FR-025, no gaps.
- rtm.md: 25 IDs, identical set, zero one-sided differences.
- use-cases.md: 16 distinct FR refs, all present in prd.md, zero dangling.
- data-dictionary.md: 16 distinct FR refs, all present in prd.md, zero dangling.
- normalization.md and constraints-index.md cite INV/BR/AC IDs, no FR refs.

Ten FR spot-checks (statement text compared PRD vs RTM vs use-cases):

| FR | prd.md | rtm.md | use-cases.md | Result |
|----|--------|--------|--------------|--------|
| FR-001 | :59 | :26 | :29, :414 | Match. RTM abbreviates; the "unit capacity derived" clause lives at prd.md:59 and data-dictionary.md:78 |
| FR-002 | :60 | :27 | :29, :42-43, :414 | Match, close-old-open-new and never UPDATE agree |
| FR-003 | :61 | :28 | :88, :105, :163, :415 | Match, billing date and idempotent rerun agree |
| FR-004 | :62 | :29 | :88, :151, :415 | Match, 3 scopes x 5 methods identical in all three |
| FR-005 | :63 | :30 | :154-157, :415 | Match, derived-by-SUM agrees |
| FR-007 | :65 (under 5.1 M1) | :53 (Module Cross) | :206, :417 "internal umbrella" | Statement match, module mismatch, F-03 |
| FR-010 | :72 | :40 | :280-282, :418 | Match, five-stage vocabulary identical |
| FR-012 | :74 | :42 | :218-219, :417 | Match, baseline-before-comparison agrees |
| FR-019 | :81 (under 5.2 M2) | :55 (Module Cross) | :337, :419 | Statement match, module mismatch, F-03 |
| FR-024 | :89 | :60 | :260-262 | Match, same-key replay and KEY_REUSE agree |

Acceptance references: PRD A1-A6 anchors and test IDs equal RTM AC-A1..AC-A6 on
all six rows (A1 FR-004/005 U-A1+Q1a; A2 FR-005/003 U-A2; A3 FR-003/006
U-DUP-1+Q3; A4 FR-001/002 CAP-1+OVL-1+Q1b; A5 FR-007/012/018/019/020..023
MO-1/2+RES-1/2+Q6; A6 FR-004 U-ZVAR-1+Q2). Use-case requirement lines map to
existing IDs only: UC-01 FR-001/002, UC-02 FR-003/004/005 plus A1/A2/A3/A6,
UC-03 FR-003/005, UC-04 FR-007/012/018/020/021 plus A5, UC-05 FR-010/011/015,
UC-06 FR-019/022/023 plus A5 and AC-D6. AC-D1..AC-D6 traced to prd.md:112-117,
which matches 04SPEC:168-173 verbatim. Wording drift on the frozen text is
F-01.

## Check 2 - module and legacy naming

- "Lintel Ledger" / "Lintel Upkeep" counts: prd.md 3/4, rtm.md 1/1,
  data-dictionary.md 1/1, normalization.md 1/1, use-cases.md 0/0,
  constraints-index.md 0/0. The two zero files never name modules at all; they
  name the product Lintel (use-cases.md:461, constraints-index.md:5). No
  conflicting or invented module name anywhere, and the counts match C04:67-68
  and C04:398/419 (the Option B lock).
- RENTRACK exact counts: prd.md 4, use-cases.md 2, rtm.md 0,
  data-dictionary.md 1, normalization.md 10, constraints-index.md 0.
  DORMCARE exact counts: prd.md 4, use-cases.md 2, rtm.md 2,
  data-dictionary.md 3, normalization.md 6, constraints-index.md 1.
  Every occurrence is a source path (`01-RENTRACK-Group4/...`,
  `RENTRACK_DORMCARE_Shared_...`), a source-entity count
  (data-dictionary.md:11), a retired-service note (prd.md:31 "former",
  prd.md:47 "RETIRED", use-cases.md:20-21 "retire under fusion",
  use-cases.md:407 "Retired actors, do not draw"), an open-item framing
  (prd.md:133), or a test-suite label (constraints-index.md:329, F-06).
- Live-phrasing scan for `RENTRACK system/app` and `DORMCARE system/app`:
  zero hits in all six files. No surviving legacy name is presented as a live
  product.

## Check 3 - repo writing rules

- ASCII: 0 non-ASCII bytes in all six files (byte-level scan, not eyeballed).
- Em dashes: 0. En dashes: 0. Curly quotes: 0. NBSP: 0. Emoji: 0.
  HTML comments: 0. All `--` samples are `---` rules or `|---|` tables.
- Status line present at line 3 in all six: prd.md "v0.1 draft for team
  review", use-cases.md "v0.1 draft, 2026-10-03", rtm.md "v0.1 draft seed,
  2026-10-03", data-dictionary.md "v0.1 draft. Schema freeze pending.",
  normalization.md "DRAFT v0.1. Not frozen, not built.", constraints-index.md
  "v0.1 draft, 2026-10-03. Planning artifact; nothing is built or applied."
- Secrets and private content: pattern scan for key/token/password/secret
  shapes returned 0 hits. The single `password` match is the schema column
  `password_hash` at data-dictionary.md:839, which is a table definition, not a
  credential. No emails, phone numbers, or private material in any of the six.
- Forbidden files: `git status --porcelain` on the repo returns exactly the
  six new `.md` files and nothing else. `.gitignore` covers `.env`, `MEMORY.md`,
  `JOURNAL.md`, `.agents/`, dumps and PG data. None of those are present.

## Check 4 - placement and headings

- `docs/01-requirements/README.md` plans `prd.md`, `use-cases.md`, `rtm.md`.
  All three land there. It also plans `use-case-diagram.drawio` plus a
  committed `.svg`, which use-cases.md:393-395 and :471-472 reference
  correctly.
- `docs/02-data/README.md` plans `data-dictionary.md`, `normalization.md`,
  `constraints-index.md`. All three land there.
- Heading ladders read cleanly. Top level per file: prd.md 10 numbered
  sections, rtm.md 6, use-cases.md 6 UCs plus a diagram spec, data-dictionary.md
  9 sections plus 2 appendices, normalization.md 12 (0-11),
  constraints-index.md 6.
- data-dictionary.md places `## T01` at the same level as its numbered
  sections so its own count script (`^## T\d\d`) works, with infra and views as
  `###`. Deliberate and self-consistent; noted, not a defect.
- F-07 is the only heading complaint.

## Check 5 - citation spot-checks (16 run, all resolved)

| # | Claim in | Source line read | Result |
|---|----------|------------------|--------|
| 1 | prd.md:101 A1-A6 quoted from 01PRD:48-53 | 01-PRD.md:48-53 | Resolves for A1, A4, A6 exactly; A2, A3, A5 reworded, F-01 |
| 2 | prd.md:16 name lock Option B | C04:398 and C04:419 | Both lines carry "LOCKED 2026-10-02" and the two module display names |
| 3 | prd.md:13-14 16 and 14 tables | C04:67-68 | "16 graded tables" and "14 care tables" present |
| 4 | prd.md:94 argon2id m=65536, t=3, p=1 | C08:235 | "m=65536 KiB, t=3, p=1" present |
| 5 | prd.md:20 problem statement | 01-PRD.md:5-7 and JOINT:15-19 | Both carry the who-occupies-what-owes-what-was-damaged chain |
| 6 | prd.md:41-46 six non-goals | 01-PRD.md:44 and JOINT:265-270 | Six JOINT lines map one-to-one to the six bullets |
| 7 | prd.md:123-124 counts 143/108/13 and 28 invariants | 08BR:31, 09INV:17-46 | 08BR:31 states 143/108/13; 09INV:17-46 spans the invariant table ending at INV-AUDIT-001 |
| 8 | prd.md:110-117 AC-D1..D6 drafted placeholders | 04SPEC:168-173 | Six rows match prd.md:112-117 wording |
| 9 | rtm.md:7-8 text traces to 01-PRD:48-53 as quoted in C08 section 1.4 | C08:78-89 | Section titled "1.4 A1-A6 preservation (exact)" exists with the six rows |
| 10 | rtm.md:78 care flows named in C01 section 5.3 | C01:241 | Heading "5.3 Every DORMCARE must-survive flow maps to surviving entities" |
| 11 | rtm.md:94 27 gap invariants in C08 section 2.3 | C08:148 | Heading "2.3 Table B - strict candidates with no INV row in 09 [GAP]" |
| 12 | use-cases.md:156-157 reference shape 4000+500+600+200+250+0 = 5550 | C05:378-382 | Same six numbers and "= 5550 with a rule per line" |
| 13 | use-cases.md:21-23 retired service principals, in-process worker | C08:56 and 06BRIEF:180 | C08:56 "[RETIRED] as a principal; the in-process worker stays"; 06BRIEF:180 "System worker (in-process) ... not a user role" |
| 14 | use-cases.md:18-20 role names from product brief section 3.1 | 06BRIEF:175-178 | Four personas match, including maintenance administrator and RQ-06 |
| 15 | data-dictionary.md:11-16 count story | C01:692-697 | 30 = 16+14, 25, 5, 30, 3, 5 all present |
| 16a | data-dictionary.md:759 tenancy.status no reserved | C01:738 and C02:202 | "09 wins for status set (active/ended/cancelled, no reserved)" and the D-09 divergence line |
| 16b | normalization.md:80 derived occupancy | 09:19 and C01:735 | 09:19 lists derived-on-read statuses; C01:735 FLAG-01 ADOPT |
| 16c | constraints-index.md:95 reserved dropped | 09:53 and C02:626 | 09:53 "status CHECK active/ended/cancelled"; C02:626 "D-09 ... LOCKED-BY-VALIDATOR (09)" |

Both in-document count scripts were executed, not read:

- data-dictionary.md:20-27: `T=25 I=5 V=3`, matches the declared 25/5/3.
- constraints-index.md:424-433: `catalog=168 mechanisms=7 index_rows=38`,
  matches the declared v0.1 output; non-ASCII 0 and em dash 0 in the same run.

## Overall verdict

NO-GO for committing the six files as-is.

Two blocking findings, both small text edits:

- F-01 in prd.md, three words across A2 and A3 (or an honest relabel of the
  quote claim at prd.md:101).
- F-02 in use-cases.md, one qualifier restored at use-cases.md:52-54.

Fix those two, re-run the two count scripts and the ASCII scan, and this set
becomes GO. F-03, F-04, and F-05 should be decided in that same pass or
explicitly deferred to G1 in writing. F-06 through F-08 are info and can ride
with the commit.

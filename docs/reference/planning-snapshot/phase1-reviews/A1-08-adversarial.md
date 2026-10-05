# A1-08 Adversarial Fact-Hunt - Lintel Phase 1 Docs

Reviewer: 8 of 13. Lens: adversarial fact-hunt. Date: 2026-10-03.
Write fence: this file only. Everything else was read-only.

## 1. Scope

Six docs reviewed (the Phase 1 core set):

- `DBMS/Project/04-Joint-Project/docs/01-requirements/prd.md` (171 lines)
- `DBMS/Project/04-Joint-Project/docs/01-requirements/rtm.md` (101 lines)
- `DBMS/Project/04-Joint-Project/docs/01-requirements/use-cases.md` (474 lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/data-dictionary.md` (744+ lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/erd-draft.md` (386 lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/normalization.md` (460 lines)

Out of scope for the six: `constraints-index.md` (constraint catalog) and
`damage-flow-draft.md` (presentation draft) also live in `02-data/` but are
ancillary, not core Phase 1 requirements/data claims.

Sources checked against: `01-RENTRACK-Group4/01-PRD.md`, `03-Data-Model.md`,
`04-Billing-Math.md`, `08-ERD-and-DDL.md`, `09-Data-Dictionary.md`,
`11-Migrations-and-Seeds.md`, `12-Billing-Engine.md`,
`02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (PROP),
`03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (JOINT),
consolidation `C01`, `C03`, `C04`, `C05`, `C08`, `CV1`,
blueprint-V2 `06-fused-product-brief.md`, `08-business-rules.md`,
`09-invariants.md`. Short keys below follow each doc's own source map.

## 2. Method

Stratified pick: 4 to 5 citations per doc covering every section family
(overview, scope, FRs, acceptance, actors, flows, tables, counts, FDs,
worked examples). Each sample was read at the exact cited source line and
graded: RESOLVES (quoted content present), or a finding tagged
blocker/major/minor. Counts were rechecked by eye against the cited lists,
never trusted from the doc alone.

## 3. Sample table (25)

| ID | Doc claim | Cited source | Result |
|---|---|---|---|
| S01 | prd.md:12 fused shape one app/db/UI | C03:9, C04:5 | RESOLVES with note, see F02 (role/session clause rides along uncited) |
| S02 | prd.md:14 M1 16 tables, M2 14 care entities | C04:67, C04:68 | FINDING, see F01 (source says 14 tables, fused truth is 9) |
| S03 | prd.md:20 problem statement question list | JOINT:15-19, 01PRD:5-7 | RESOLVES, near-verbatim of JOINT:19 and 01PRD:7 |
| S04 | prd.md:51 deferred list of six items | JOINT:254-261 | RESOLVES, all six match JOINT:256-261 in order |
| S05 | prd.md:103-104 A1 numbers and A2 5550 trace | 01PRD:48-53 via C08 1.4 | RESOLVES, verbatim of 01PRD:48-49 |
| S06 | rtm.md:8 A1-A6 text of 01-PRD:48-53 via C08 1.4 | C08:78-89 | RESOLVES, C08:80 names 01PRD:48-53, rows match |
| S07 | rtm.md:65 frozen text and anchors | C08:80 | RESOLVES, C08:80 states the quoting rule |
| S08 | rtm.md:69 AC-A1 split numbers | 01PRD:48 | RESOLVES, 3000/6, 2400/4, 900x1, 1100/1400/500 exact |
| S09 | rtm.md:92-95 27 gap invariants from C08 2.3 | C08:354, C08:368 | RESOLVES, Table B rows 27 confirmed both lines |
| S10 | use-cases.md:31 tenant read-only, never transitions tenancy | C05:130 | RESOLVES, verbatim of C05:130-131 |
| S11 | use-cases.md:33-43 preconditions list | C05:135-148 | RESOLVES, all six preconditions present verbatim |
| S12 | use-cases.md:55 reserved is a phase label, no row before move-in | C05:152-154 | RESOLVES with note, see F04 (booking wording) |
| S13 | use-cases.md:108 UQ equivalence while bill keeps UQ cycle/tenancy | C01:740 | RESOLVES, verbatim of C01:740 FLAG-06 |
| S14 | data-dict T01 PROP-001 canonical, 08 PROP-GUADALUPE-01 retired | 09:31, 08:31, C01:750 | RESOLVES, all three lines confirm the ruling |
| S15 | data-dict T07 expected_move_out restored per FLAG-04 | C01:738, C01:758 | RESOLVES, restoration plus JOINT:60 grounding present |
| S16 | data-dict T10 item_key five-key vocab | 09:71 plus C01:740 | RESOLVES with note, see F03 (prev-balance only in second half) |
| S17 | data-dict T23 demo amount 1500.00 | 09:71, 09:116 | RESOLVES, damage sample 1500.00 and apply 1500.00 both present |
| S18 | erd-draft:13 thirty sources, 16 at 03:11-16 plus 14 at PROP:154-169 | 03:11-16, PROP:154-169 | RESOLVES, counted 16 listed and 14 table rows by hand |
| S19 | erd-draft:212 settlement sample hold 4000 apply 1500 refund 2500 | 09:114-116 | RESOLVES, verbatim of 09:116 |
| S20 | erd-draft:213-216 CV1-01 nullable tenancy ruling | CV1:167 | RESOLVES, finding text and fix options match |
| S21 | erd-draft:174-175 no stored unit capacity, SUM of rooms | 09:33-35, 08:33 | RESOLVES, 09 rules derived, 08 shows the removed stored form |
| S22 | normalization:319-322 03:37 two-fix quote plus Slide 13 | 03:37 | RESOLVES, verbatim including the Slide 13 pointer |
| S23 | normalization:196-197 120500c/6 remainder 2, tenancy_id ASC | 04:35, 09:15 | RESOLVES, both lines carry the same split and tiebreak |
| S24 | normalization:168-169 08 stored bill.total_due | 08:47 | RESOLVES, total_due column present as stated |
| S25 | normalization:400-408 v_bill_paid paid/partial/unpaid/overdue | 04:28, 08:71, 09:98, 12:7 | RESOLVES, all four lines state the same four-state rule |

No invented numbers found: 1100/1400/500, 5550, 3000/2400/900/1200/1500,
23 allocations, 143/108/13 rule counts (08BR:31 rechecked), 28 invariants
(09INV:17-46 index confirmed), and all A1-A6 labels resolve to 01PRD:48-53.

## 4. Findings

| ID | Severity | Doc side | Source side | What is wrong |
|---|---|---|---|---|
| F01 | major | prd.md:14 "14 care entities (C04:68)" | C04:68 says "14 care tables"; C01:692-693 and C01:697 say 14 DORMCARE entities fold to 9 tables T17-T25; PROP:154-169 lists the 14 source entities | Wrong-line plus stale count. The sentence writes "entities" but cites a line that says "tables", and "14 tables" contradicts the fused 9-table shape every data doc implements. A DDL author following the citation expects 14 care tables. Fix: reword to "14 source entities folded to 9 tables T17-T25" and cite PROP:154-169 plus C01:692-697. |
| F02 | minor | prd.md:12 "...one role and session model (C03:9; C04:5)" | C03:9 states single app/db/UI plus collapsed wire; C04:5 states one app/db/UI; neither line states role/session unification (that clause lives at C08:38 "one role/session model") | Imprecise anchor. The fused-shape claim resolves, but the role/session tail rides on citations that do not contain it. Fix: append C08:38 to the cite. |
| F03 | minor | data-dictionary.md:284 item_key vocab lists five keys including prev-balance | 09:71 lists four keys (rent, util, damage, adj) with no prev-balance; the fifth key resolves only via the co-cited C01:740 FLAG-06 ("PLUS prev-balance restored from 08:49") | Split citation. Nothing is invented, but a checker reading 09:71 alone finds 4 of 5 keys and may flag a false positive. Fix: annotate inline that prev-balance is the FLAG-06 restoration, not an 09:71 key. |
| F04 | minor | use-cases.md:55 "no tenancy row exists before move-in" | C05:152 says "booking created for a future move-in" while also saying "phase label, not stored", and C05:154 says "reserved rows hold no bed" | Wording tension. "Booking created" plus "reserved rows" admits some row, while UC-01 asserts no tenancy row. Intent matches (nothing counted or billed), but "booking" is never defined as rowless. Fix: one clause defining booking as a non-row concept or pointing at the phase-label rule. |

## 5. Verdict

PASS WITH FIXES. No blockers, one major (F01), three minors (F02-F04).
21 of 25 samples resolve cleanly to quoted source content; the hunt found
no invented claims, no phantom numbers, and no source contradictions beyond
F01's stale table count. F01 must be fixed before the schema freeze because
it mis-scopes the care build through its citation; F02-F04 ride the next
accuracy pass. Recommended follow-up: rerun this same 25-sample sheet after
the fix to confirm F01's replacement cites land.

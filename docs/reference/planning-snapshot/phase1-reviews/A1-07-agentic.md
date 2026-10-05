# A1-07 - Agentic Implementability Review: Lintel Phase 1 Docs

Reviewer 7 of 13, Phase A. Date: 2026-10-03. Lens: agentic implementability -
for each of the first 20 tasks, could a coding agent start from these docs
alone without asking a question? Hunts: dangling references (missing files, or
files that now exist without a reference), ambiguous acceptance, undefined
terms, precedence gaps in the repo constitution, and requirements no document
assigns to a module.

Targets (read-only): the six Phase 1 docs committed as `fd147b4` -
`docs/01-requirements/prd.md`, `docs/01-requirements/rtm.md`,
`docs/01-requirements/use-cases.md`, `docs/02-data/constraints-index.md`,
`docs/02-data/data-dictionary.md`, `docs/02-data/normalization.md` - plus
`DBMS/Project/04-Joint-Project/AGENTS.md` and
`.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C09-implementation.md`
(first 20 cards and their read-first lists; secs 0-5 read, plus secs 6-11 for
context).

Write scope: this file only. Everything else read-only.

## 0. Probes run and observed

1. `git log --oneline` / `git show --name-status` in the repo: HEAD is
   `fd147b4` ("docs: add Phase 1 core documents and refresh presentation folder
   for Oct 10"); it adds the six docs and renames the presentation source
   folder `2026-10-03-representation/` -> `2026-10-10-representation/`.
   Earlier `c27ddca` adds `erd-draft.md`, `erd.dbml`, `damage-flow-draft.md`.
   Tree clean; branch `feat/phase-1-core-docs`.
2. Count scripts executed as written in the docs: `constraints-index.md`
   prints `catalog=168 mechanisms=7 index_rows=38` (matches its own expected
   line); `data-dictionary.md` prints 25 T-headings / 5 I-headings / 3
   V-headings (matches its own expected 25/5/3). `C07-fix-register.md` has 247
   lines and 169 data rows (matches the C09 header claim).
3. ASCII and em-dash checks: 0 non-ASCII, 0 U+2014 in all six docs, repo
   `AGENTS.md`, `erd-draft.md`, `damage-flow-draft.md`.
4. RTM row audit by script: 25 FR rows + 6 CF rows + 6 AC rows, every row 8
   pipe-delimited columns.
5. `C01-fused-schema.md` exists on disk (77,227 bytes) although C09 secs 0.1
   and 10 say it is absent.
6. `.github/ISSUE_TEMPLATE/config.yml` is absent from `git ls-files`.
7. Spot checks of C09 read-first line ranges against live file lengths
   (MASTER 389, 06-DATA 533, 04-REQ 489, V2-11 334, V2-08 264, 13-defect 270,
   RENTRACK 08 = 99, RENTRACK 09 = 168): no cited range exceeds its file.
8. No file other than this one was written.

## 1. Findings (severity-tagged)

| ID | Sev | Area | Finding | Evidence | Concrete fix |
|---|---|---|---|---|---|
| F-01 | blocker | Task/artifact state drift | C09 says "create" for seven artifacts that already exist as v0.1 drafts (PRD, RTM, use cases, dictionary, constraint catalog, normalization; damage flow is F-06). An agent cannot tell whether to amend, extend, or recreate, and recreating risks losing drafted content (for example prd.md's CV1 findings block). | `fd147b4` adds all six docs; C09:351 "create `docs/01-requirements/prd.md`", C09:383 (use cases), C09:415 (RTM), C09:527 (dictionary), C09:543 (catalog), C09:588 (TASK-033 normalization). No card carries an amend-vs-recreate rule. | Add one state line per affected card: "landed as v0.1 in `fd147b4`; this card completes it to spec, never recreates"; record status in `docs/README.md` and the layer READMEs (see F-20). |
| F-02 | blocker | RTM spec conflict | Three competing RTM column specs. Master/PRD spec: 14 columns with MoSCoW mandatory; C09 TASK-011 acceptance demands that exact set; the on-disk RTM has 8 columns with no MoSCoW and zero NFR rows (the PRD NFR block is only a pointer). G1's MoSCoW 60% ceiling (TASK-036) has nowhere to live. | 04-REQ:379-396 (14 columns; MoSCoW mandatory at :388); MASTER:88 (Q3 must contain MoSCoW); C09:417 "Columns match `04-REQ:381-396` exactly"; rtm.md:14-15 (8 columns); rtm.md sections 1-5 (no NFR row); docs/01-requirements/README.md:9-10 (a third description: "ID, priority, entities, use case, acceptance, tests, status, owner"); prd.md:93 (NFR block is a pointer, not rows). | Freeze one column set (recommend the 04-REQ 14), update rtm.md and the README description, and either add NFR rows from C08 sec 4 or an explicit documented deferral; add MoSCoW before TASK-036. |
| F-03 | major | Acceptance unreachable | TASK-012's checker spec cannot produce "orphan count (0)" against the RTM as authored: the RTM carries 6 CF rows and 6 AC rows, and the source checker rule says every RTM row's ID must exist in Q1, which has no CF-/AC- IDs. | 04-REQ:431 check 1 ("every RTM row's ID exists in Q1"); 04-REQ:427 (checker prints "rows missing from Q1"); C09:433 (orphan count 0); rtm.md:76-88 (CF-01..CF-06), rtm.md:62-74 (AC-A1..AC-A6); rtm.md:96-97 (anchors are frozen assets, not Q1 IDs). | Define row classes in the RTM (FR/NFR, A- anchors, CF cross-refs) and the checker rule per class (anchors and CF rows validate against their parent FR, not Q1); or fold CF rows into the FR rows they cross-reference. |
| F-04 | major | Dangling read-first artifact | TASK-009's read-first step 4 names "The frozen Q1 glossary (TASK-007/008 output)" and its constraint says "names match the glossary", but no card produces a glossary and prd.md has no glossary section, although the PRD section spec requires one (item 12). | C09:382 and C09:384; 04-REQ:234 ("12. Glossary") and :360; C09:348 (TASK-007 goal omits it), C09:364 (TASK-008 goal omits it); prd.md sections 1-10 contain no glossary. | Add "glossary" to TASK-007 (or TASK-008) goal, affected list, and acceptance; then the TASK-009 reference resolves. |
| F-05 | major | Name conflict, ERD | Three documents name the ERD deliverable `docs/02-data/erd.md`; the disk has `erd-draft.md` plus `erd.dbml`, no `erd.md`, and no `exports/`. A TASK-001 agent cannot know which artifact is the base. | AGENTS.md:119 ("`docs/02-data/erd.md`"); docs/02-data/README.md:3 ("Planned documents: `erd.md`"); C09:253 ("create `docs/02-data/erd.md` ... `exports/*.svg`"); disk listing: `erd-draft.md`, `erd.dbml` only. | Reconcile the name in AGENTS, README, and C09 (either rename the draft to `erd.md` or point all three at `erd-draft.md` and state that the draft is the v0.1 base); add the missing `exports/` expectation to TASK-001. |
| F-06 | major | Name conflict, damage flow | TASK-003 and the data README require `docs/02-data/damage-integration-flow.md`; the disk has `damage-flow-draft.md`, which also lacks the card's numbered question list (owner + gate per question) and the 4-classification row set. | C09:282 and C09:285 ("create `docs/02-data/damage-integration-flow.md`"); docs/02-data/README.md:13; damage-flow-draft.md:1-10 (diagram plus talking points; three open questions named at :71-73 without owners or gates); C09:287-288 (acceptance requires owners + gates per question). | Same reconciliation pattern as F-05: one name, one owner, and "extend the draft, do not recreate"; add the question list to the acceptance target. |
| F-07 | major | Reschedule not propagated | The Oct 3 presentation was rescheduled to Oct 10, but the plan and five files still say Oct 3: C09's G0 gate and TASK-004 are dated Oct 3; normalization, erd-draft, damage-flow-draft, presentations README, and the deck's own title slide print Oct 3 while the deck status line says Oct 10. | deck-source.md:3 ("rescheduled from Oct 3") vs :1 and :54 ("October 3"); presentations/README.md:4 (`2026-10-03-representation/`); normalization.md:3 ("Presented 2026-10-03"); erd-draft.md:1; damage-flow-draft.md:1; C09:294-306 (TASK-004) and C09:640 (G0 = "Oct 3 re-presentation successful"). | Propagate the new date once: update C09 TASK-004/G0, the four repo status lines, the README folder name, and slide 1's date text; or record an explicit reschedule note in each. |
| F-08 | major | Constitution stale on existence | AGENTS.md states "Anything marked Phase 1 below does not exist yet", then marks `rtm.md` and `data-dictionary.md` Phase 1; both exist in `fd147b4`. prd.md and use-cases.md exist but appear nowhere in Read These First. No card updates this table (TASK-005 touches other lines). | AGENTS.md:10-11, :19, :22, :30-31, :38; `fd147b4` file list; C09:319 (TASK-005 affected list contains no status-table edit). | Flip `rtm.md` and `data-dictionary.md` to "exists (v0.1 draft)"; add `prd.md` and `use-cases.md`; keep openapi/decisions/security/runbook as Phase 1; add this table edit to TASK-005's affected list. |
| F-09 | major | Unassigned requirement | The `citext` extension is required by `app_user.email` but no migration in the fused plan creates it; the prior plan assigned it to the first auth-bearing migration, but C09 TASK-042 (migration 005, the app_user home) never mentions it. The catalog itself flags the gap. | constraints-index.md:259 ("`CREATE EXTENSION citext` ... has no migration on file", status `[GAP]`); data-dictionary.md:838 (`email citext`); 13-defect-register.md:124 (MIG-05, owner Group 4); C09:602 (TASK-042 notes do not mention citext); BLUEPRINT-V2/17:566 (superseded plan did assign "citext added here"). | Add `CREATE EXTENSION IF NOT EXISTS citext;` to TASK-042's affected/acceptance (or name a different owning migration on record), then close the constraints-index gap row. |
| F-10 | major | Undefined payload | `occupancy_history.space_snapshot` is load-bearing ("the evidence leg when tenancy_id is NULL") and CV1-01 rules that vacant-space restrict/clear relies on it, but no fused doc defines its content. The only documented shape (RENTRACK 09) assumes stay bounds, which a vacant space has none of, and TASK-017's vocabulary-freeze list does not include the payload. | C01:70 (ruling: "rely on space_snapshot"), C01:503 (column only); data-dictionary.md:441-444 (semantics only); RENTRACK 09-Data-Dictionary.md:120-130 (shape "unit_code, room_code, space_code, stay bounds at event time"); C09:513 (TASK-017 acceptance lists F-forms, vocabularies, EXCLUDE names - not the snapshot schema). | Freeze a `space_snapshot` payload schema in TASK-017's ruling table or in data-dictionary T16, covering the vacant-space case (space type/id, restriction reason, event time), before migration 004 and the care build. |
| F-11 | major | No owning card | Three repo layers plan documents that no master deliverable or C09 card assigns: `docs/04-ui/` (page-map, flow-specs, role-visibility), `docs/05-api/` (endpoint inventory, error model, auth matrix, examples), `docs/09-development/` (dev-standards; its README tells agents to read the layer before writing code). AGENTS routes agents to `docs/05-api/` for the API surface. | docs/04-ui/README.md, docs/05-api/README.md, docs/09-development/README.md planned lists; MASTER catalog sec 3 contains no UI-layer or dev-standards deliverable; C09 contains no card writing those paths (grep over C09 for `04-ui`, `05-api`, `09-development`, `page-map`, `flow-specs`, `dev-standards` returns only the workspace `16-dev-standards-dod.md`); AGENTS.md:121. | Either assign cards (a small UI-spec card and a dev-standards card fit the P1 quality tier) or mark these READMEs "not scheduled this term"; until then an agent following the layer README hits empty folders. |
| F-12 | major | Unowned verification | Care acceptance cannot be verified by any planned card: the RTM defers DC-* tests to "author or waive before G3" with no owner, PRD care ACs are unnumbered placeholders with no test IDs, and EPIC-10 stays blocked on EG-02 (no Group 5 planning). FR-013/FR-014/FR-016 assignments are likewise pending the Group 5 split. | rtm.md:98-99; prd.md:110-117 (AC-D1..AC-D6, no test IDs); C09:136 (EPIC-10 "blocked on EG-02"); C09 sec 6.2/6.3 queues contain no care-test card; C09:734 (EG-02 open). | Name the owner and card for authoring (or waiving) the DC-* set - for example a care section inside TASK-029/030 - and state it in the gate table; assign FR-013/014/016 explicitly when EPIC-10 reaches Ready. |
| F-13 | major | Open decision presented as settled | UC-06 and the actor table present the "admin override with reason plus audit" as working behavior, including a diagram actor entry, but the clearance-override split is an OPEN register row (B-01; C06 F-01), and C09's own stop rule orders agents to block on C07 OPEN rows. An agent implementing UC-06 as written would build an unsettled rule while the stop rule says stop. | use-cases.md:338, :370-371, :399; C07:122 (B-01, Carl + C03 owner, OPEN); C06:584 (F-01 open, "admin audited override vs workflow-only"); C09:666 (stop on `C07` OPEN rows). | Mark the override pending B-01 in UC-06, the actor table, and the diagram notes (or drop it until ruled); add B-01 to the UC-06 alternate-flow annotation so the stop rule and the doc agree. |
| F-14 | minor | Constitution precedence gaps | Two classes of conflict have no ruling in AGENTS's ladder: (a) ERD/DBML vs dictionary/constraints-index (TASK-001 says "DBML is the source of truth" while AGENTS rank 6 makes the dictionary and catalog column/constraint truth; the ERD is not in the ladder at all); (b) planning docs (C-files, C09) vs repo docs, which resolve only case by case (C09 does one at sec 8.7, but the constitution itself stays silent, for example `04-REQ:427` evidence dir vs `AGENTS:135`). | AGENTS.md:24-47 (ladder), :36-39 (rank 6); C09:254 ("DBML is the source of truth"); 04-REQ:427 vs AGENTS.md:135 and C09:431; C09:715 (ad hoc resolution). | Add two lines: "data-dictionary and constraints-index outrank the DBML source and any ERD render on their subjects; DBML outranks renders"; "planning docs govern task scope; this file governs repo artifacts and process". |
| F-15 | minor | Term drift | Module identifiers differ across the set with no single mapping line: M1/M2/Cross (RTM, PRD), M-RENT/M-CARE/M-CORE (C09), `rent`/`care`/`core` code words (PRD). An agent resolving an RTM row to a code path must chain three documents. | rtm.md:24-60 ("M1", "M2", "Cross"); prd.md:13-16; C09:83-85 (`app/rent/`, `app/care/`, `app/core/`). | Add one mapping line to PRD section 1 or the RTM notes: "M1 = M-RENT = `app/rent` = Lintel Ledger; M2 = M-CARE = `app/care` = Lintel Upkeep; Cross = M-CORE". |
| F-16 | minor | Undefined term | "Reading A" is used as if defined in the repo docs but is defined only in the workspace C01 file; a repo-side reader cannot resolve it. | data-dictionary.md:186 and :543; definition at C01:158 ("RULING under D9=B: Reading A is adopted..."). | Add the one-line definition to data-dictionary T20 (or a PRD glossary entry). |
| F-17 | minor | Citation hygiene in C09 | Three stale or unresolvable references: `B09:235-248` (no such key in the source table), the C01-absent flag (C01 now exists), and the TASK-005 modify target `.github/ISSUE_TEMPLATE/config.yml` that is not in `git ls-files`. | C09:170 (B09), C09:20 and C09:730 (C01 absent), C09:319 (config.yml); `git ls-files` shows no config.yml; C01 present on disk. | Name the B-key explicitly (likely `09-wp-qa.md`), update the C01 open item to "landed; re-verify before citing", and change the config.yml instruction to "create if absent per R-08". |
| F-18 | minor | Ambiguous acceptance | TASK-018's checks use "seven standard fields" and "AC-D5.5-adjacent" without enumerating either; the dictionary format line lists six table columns plus a separate Keys line, and AC-D5.5's definition sits in a file not in the card's read-first list. | C09:529; data-dictionary.md:36; MASTER:95 (eight listed concepts); 06-DATA:489 (AC-D5.5 column set, cited in C09:542 for TASK-019 but not in TASK-018's read-first). | Enumerate the seven field names in the card; add `06-DATA:489` to TASK-018's read-first (or restate the spot check inline). |
| F-19 | minor | Evidence-path drift | TASK-012's read-first source says evidence goes under `docs/01-requirements/evidence/`; the card itself and the constitution require `docs/07-testing/evidence/`. | 04-REQ:427 vs C09:431, C09:689, AGENTS.md:135. | One line in TASK-012: "repo constitution path wins over the Q3 spec's older evidence path". |
| F-20 | minor | Status index not updated | The six docs landed but the status surfaces were not updated: the root docs index still says statuses are "seeded in Phase 1, once..." and the layer READMEs still list the six as "planned documents"; nothing records the draft names actually on disk. AGENTS makes this a same-turn duty. | docs/README.md:5-7; docs/01-requirements/README.md:4 ("Planned documents"); docs/02-data/README.md:3; AGENTS.md:133. | Status pass in the same commit as the next docs card: name the landed files (and the draft names), mark draft status, keep planned markers for the rest. |
| F-21 | minor | Dangling route in constitution | AGENTS tells agents that new behavior "enters through the change log first", but `docs/00-pm/change-log.md` does not exist and AGENTS carries no "planned" marker for it (only prd.md does). | AGENTS.md:50 and :57-59; docs/00-pm/ lists only README.md; C09:495 (TASK-016 creates it); prd.md:6 ("planned Phase 1 file, not yet landed"). | Annotate the change-log references in AGENTS.md as "(planned, TASK-016)" until it lands. |

## 2. First-20 startability (from these docs alone)

Legend: START = a careful agent can begin and finish as written; CONDITIONAL =
startable but one listed finding will surface mid-task; BLOCKED = cannot start
or cannot pass acceptance without a decision or doc fix; HUMAN = explicitly
gated on Carl or the prof (documented, not a defect).

| Task | Verdict | Blocking or conditional item |
|---|---|---|
| TASK-001 | BLOCKED | F-05 name conflict; also step 2 of read-first still offers the C01 fallback although C01 exists (F-17). |
| TASK-002 | START | Sources and target file are unambiguous. |
| TASK-003 | BLOCKED | F-06 name conflict; question-list acceptance not met by the draft. |
| TASK-004 | CONDITIONAL | F-07: card and gate still dated Oct 3; deck moved to Oct 10. |
| TASK-005 | CONDITIONAL | F-17 config.yml absent; F-08 status table not in the card's affected list; remote remains Carl-gated by design. |
| TASK-006 | HUMAN | Depends on Carl's scheme A/B ruling; the decision is named and documented. |
| TASK-007 | BLOCKED | F-01 (file exists) plus F-04 (glossary not in scope). |
| TASK-008 | BLOCKED | F-01 plus F-02 (NFR/MoSCoW gap); acceptance 4 references NFR rows that do not exist. |
| TASK-009 | CONDITIONAL | F-04 read-first step 4 dangles until the glossary is added. |
| TASK-010 | START | Diagram target absent as expected; prose source exists. |
| TASK-011 | BLOCKED | F-02 and F-03: acceptance cannot pass against the on-disk RTM. |
| TASK-012 | BLOCKED | F-03 (orphan count 0 unreachable) plus F-19 path note. |
| TASK-013 | START | Sources and target file are unambiguous. |
| TASK-014 | START | This-file dependency and target are clear. |
| TASK-015 | START | Sources and target are clear; resolution of `[PROPOSED]` marks is in scope. |
| TASK-016 | START | Targets and seeds are clear. |
| TASK-017 | CONDITIONAL | Startable, but F-10 (space_snapshot) must be added to the ruling agenda or Phase 2 inherits a payload invention. |
| TASK-018 | CONDITIONAL | F-01 (file exists) plus F-18 (field-count ambiguity). |
| TASK-019 | CONDITIONAL | F-01 (file exists); its own count script passes (168/7/38 verified). |
| TASK-020 | START | Target contract absent as expected; read-first chain resolves; sec 6 open decisions are an explicit stop rule. |

Result: 7 of 20 start cleanly (002, 010, 013, 014, 015, 016, 020), 6 are
conditional (004, 005, 009, 017, 018, 019), 6 are blocked (001, 003, 007, 008,
011, 012), and 1 is human-gated by design (006).

## 3. Verdict

The six Phase 1 docs are strong, internally consistent drafts - counts verify,
ASCII rules hold, and most read-first chains land. The failures are plan-layer
and interface-layer, not content-quality: the plan was never reconciled with
the commit that landed the drafts, so six first-20 cards cannot pass acceptance
as written (F-01..F-03, F-05, F-06), and two more interface gaps (F-09, F-10)
would surface as mid-build questions. Most dangerous for correctness: F-13, where an OPEN register
row (B-01) is presented in the use cases as settled behavior while the stop
rule says block. Fix F-01, F-02, and F-05/F-06 before resuming the Phase 1
queue; the remaining major findings can ride the cards that touch them.

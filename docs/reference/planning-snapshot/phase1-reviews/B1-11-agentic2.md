# B1-11 - Agentic Implementability Re-Review (Phase B): Lintel PR 1, first 10 C09 tasks

Reviewer 11 of 14, Phase B. Date: 2026-10-03.
Lens: for C09 TASK-001..010, can a fresh agent start now with zero questions against the branch's actual files? Plus: verify the repo AGENTS.md precedence and status tables are now accurate. Base: branch `feat/phase-1-core-docs`, HEAD `0024eae`.
Write scope: this file only. Everything else read-only.

## 0. Probes run and observed

1. `git rev-parse HEAD` = `0024eaea4c7aa9599e116a22a6d53cff6ffa5b0b`, branch `feat/phase-1-core-docs`, `git status --porcelain` empty. Working tree clean at the stated HEAD.
2. Tracked artifacts that matter below: `docs/02-data/erd-draft.md` (21,680 B, 439 lines), `docs/02-data/erd.dbml` (16,191 B, 396 lines), `docs/02-data/damage-flow-draft.md` (4,239 B, 73 lines), `docs/01-requirements/prd.md` (180 lines), `rtm.md`, `use-cases.md`, `docs/presentations/2026-10-10-representation/deck-source.md` (423 lines). Absent: `docs/02-data/erd.md`, `docs/02-data/exports/`, `merge-log.md`, `damage-integration-flow.md`, `use-case-diagram.drawio/.svg`, `docs/07-testing/evidence/`.
3. C09:4 names seven verify-and-amend reframes: TASK-003, 007, 009, 011, 018, 019, 033. TASK-001 and TASK-004 are not in that list although their artifacts exist on disk (probe 2).
4. `C01-fused-schema.md` exists at `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/`, 77,227 bytes. C09:20 ("NOT on disk at write time"), C09:38 ("planned"), C09:730 ("not on disk") and C09:252 ("when it lands") still say otherwise, while repo docs already cite C01:692-697 (prd.md:14) and C01 section 6.2 (erd.dbml:3).
5. Stale Oct 3 strings in tracked files: `deck-source.md:1` ("October 3 Re-presentation Deck Source"), `docs/presentations/README.md:4` (`2026-10-03-representation/`). The reschedule itself is recorded at `docs/00-pm/change-log.md:16`.
6. Workspace duties carried by TASK-005 are still verifiably absent: root `AGENTS.md:27` says "six git repositories"; `DBMS/AGENTS.md:31` ("Agent touches MDs only") has no boundary line; `.agents/rules/00-context.md` carries no repo-safety pointer; repo `AGENTS.md:170-177` plan pointers do not name the CONSOLIDATION folder.
7. `.github/ISSUE_TEMPLATE/config.yml` is absent from `git ls-files` (only bug/feature/task templates exist).

## 1. First 10 tasks: zero-question startability

| Task | Start now? | Missing input / blocker |
|---|---|---|
| TASK-001 | No - conditional | F-01: amend-vs-create ruling for the existing `erd-draft.md` + `erd.dbml`; neither appears in the card or its read-first list. |
| TASK-002 | No - blocked | TASK-001 output plus `docs/02-data/` folder lock (dependency edge, by design); card otherwise executable, `merge-log.md` correctly absent. |
| TASK-003 | No - blocked | TASK-001 output and lock after TASK-002 (by design); F-03: draft-to-target rename unstated, remaining work itself is specified. |
| TASK-004 | No - blocked | TASK-001..003 content, and F-02: path collision between the card's `2026-10-10-deck/` and the tracked `2026-10-10-representation/deck-source.md`. |
| TASK-005 | No - gated | Carl's explicit go for remote creation/pushes (by design); F-04: `config.yml` absent ("modify" target) and `AGENTS:167-168` cite drifted. |
| TASK-006 | No - gated | Carl's scheme A vs B ruling (`C07` K-07/K-08/B-05, by design). |
| TASK-007 | No - blocked | TASK-004 prof answers and TASK-001 entity context (by design); reframe to verify-and-amend is present and correct. |
| TASK-008 | No - blocked | TASK-007 output (by design). |
| TASK-009 | No - blocked | TASK-008 output (by design); reframe present and correct. |
| TASK-010 | No - blocked | TASK-009 output plus `docs/01-requirements/` folder lock (by design). |

Net: all ten block today. TASK-002/003 and 007-010 block only through explicit dependency edges, and TASK-005/006 wait on Carl-gated decisions - both normal. TASK-001 is the only card that should be immediately startable and is not; TASK-004 adds a second non-dependency defect. No card carries an undefined acceptance; the only read-first gaps are TASK-001 (F-01/F-05) and the TASK-003 mechanical step (F-03).

## 2. Findings (severity-tagged)

| ID | Sev | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | major | TASK-001 still says "create" for ERD artifacts that exist. `erd.dbml` (396 lines, touched in 0024eae) and `erd-draft.md` (439 lines, the v0.1 base) are untracked by the card; an agent cannot tell whether `erd.md` is a rename of the draft (AGENTS:122 says "target `erd.md` at freeze"), a new document, or whether `erd.dbml` is amended in place. | C09:4 reframe list omits TASK-001; C09:252 read-first cites neither file; C09:253 "create `docs/02-data/erd.md`, `docs/02-data/erd.dbml`, `docs/02-data/exports/*.svg`"; disk state probe 2. | Add the same state line used for the seven reframed items: "`erd-draft.md` + `erd.dbml` are the v0.1 base (c27ddca, amended 0024eae); this card completes them, exports/ is a create"; name both files in read-first and state the freeze-rename rule for `erd.md` explicitly. |
| F-02 | major | TASK-004 path collision. The card creates `docs/presentations/2026-10-10-deck/` while the repo already tracks `docs/presentations/2026-10-10-representation/deck-source.md` (renamed from `2026-10-03-representation/` in fd147b4, R099). The layer README still points at the old 10-03 name, and the deck title line still says October 3. A fresh agent would create a third folder name. | C09:301; `git log --name-status fd147b4` (R099); `docs/presentations/README.md:4`; `deck-source.md:1`; probe 2. | Freeze one path (recommend keeping `2026-10-10-representation/`); reframe TASK-004 to verify-and-amend `deck-source.md` plus create the PDF/minutes; update `presentations/README.md` and the deck title to the Oct 10 name in the same commit. |
| F-03 | minor | TASK-003 names `damage-integration-flow.md` as the target but never says whether `damage-flow-draft.md` is renamed or copied to it; the draft exists and the card says "completes it to spec, never recreates it" without naming the mechanical step. | C09:285; disk state probe 2; `docs/02-data/README.md:13` (planned target name). | One line: "`git mv docs/02-data/damage-flow-draft.md docs/02-data/damage-integration-flow.md`, then complete to spec" (or keep the draft name and amend the README target instead). |
| F-04 | minor | TASK-005's own targets are stale in two places: it says "modify `.github/ISSUE_TEMPLATE/config.yml`" but the file does not exist, and it cites `AGENTS.md:167-168` for the plan pointers, which are now at :170-177. | Probe 7 (`git ls-files`); repo `AGENTS.md:170-177`; C09:319. | Change to "create `config.yml` if absent per R-08"; refresh the line cite. The other TASK-005 duties (workspace count, DBMS boundary line, .agents/rules pointer, consolidation pointers) are verified still absent and correctly owned by this card. |
| F-05 | minor | C09 still declares `C01-fused-schema.md` absent or planned in four places, and TASK-001's read-first gates on "when it lands", although the file exists and repo documents already cite specific C01 lines. | C09:20, :38, :252, :730; `Get-Item` = 77,227 bytes; `prd.md:14`; `erd.dbml:3`. | Mark C01 as landed in the source row and sec 0.2; change TASK-001 step 2 to "read `C01` sections 1.4, 3, 6.2 (landed 2026-10-02; 77,227 B)" and keep the C02 fallback only as fallback. |
| F-06 | minor | Repo AGENTS.md status residuals: the two status tables were fixed in 0024eae, but Source of Truth #3 and #6 still tag prd/rtm/data-dictionary/constraints-index "(Phase 1 files.)" and Before You Implement #1 tags rtm.md "(Phase 1)", now false against disk and against the file's own note at :10-11 ("Anything marked Phase 1 does not exist yet"). The `docs/decisions/` rows also read "Phase 1" (:23, :125) while `docs/decisions/README.md` is tracked. | Repo `AGENTS.md:11, :23, :34, :41, :59-61, :125`; probe 2. | Drop the parentheticals or flip them to "(exists as v0.1 draft)"; change the decisions rows to "folder stub exists, no accepted ADR yet". |
| F-07 | minor | Precedence gap from A1-07 F-14 remains unruled and unowned: no AGENTS.md line resolves ERD/DBML vs dictionary/constraints-index, or planning docs vs repo artifacts. C09:667 is the only resolution (ad hoc), and its range cite `AGENTS:24-47` no longer matches the ladder (now :26-55). | `AGENTS.md:26-55`; C09:667; grep found no owner row for this fix. | Add the two ruling lines A1-07 proposed and update the C09 cite; assign the edit to TASK-005's affected list (it already edits AGENTS pointers). |
| F-08 | minor | Layer status indexes still say "planned" while the drafts have landed: `docs/README.md:5-7`, `docs/01-requirements/README.md:4`, `docs/02-data/README.md:3`. Each future card carries its own README status update (C09:253, :269, :286, :351, :383), so this is a skipped same-turn duty, not a blocker. | Those lines; AGENTS.md:133 (status index duty). | Status pass in the next docs commit that touches each layer; the presentations README fix is already required by F-02. |

## 3. AGENTS.md precedence and status tables vs actual files

- Read These First (`AGENTS.md:15-24`) and Where to Look (:117-133): every row marked "exists" is true against `git ls-files` (README, CONTRIBUTING, prd, rtm, use-cases, data-dictionary, constraints-index, erd-draft, brand-guide, change-log, CODEOWNERS, docs/README). Rows marked "Phase 1" (openapi, decisions, architecture, testing, operations) have no such artifact, with one borderline noted in F-06.
- Source of Truth ladder (:26-55): order is intact and internally consistent with how C09 sec 8.3 item 2 uses it; the only inaccuracy is the stale Phase 1 parentheticals (F-06). The two unruled conflict classes remain open (F-07).
- Cross-file precedence: the repo constitution is self-sufficient inside the repo, but the A-12 boundary line is still absent from `DBMS/AGENTS.md:31` ("Agent touches MDs only") and no `.agents/rules/` repo pointer exists yet; both are verified outstanding and correctly assigned to TASK-005. Until TASK-005 runs, a teammate harness opening from the DBMS folder could read the subject contract as governing repo code.
- DoD and evidence-path statements (`AGENTS.md:140, :148-159`) match the cards' evidence scheme (`docs/07-testing/evidence/`); the directory does not exist yet, which is expected before the first card execution.

## 4. Verdict

**approve-with-comments.** The PR's shipped artifacts are consistent and the 0024eae fix wave closed the prior status-table and reframe findings for seven of nine artifacts. No blocker in the PR content. Two major items are C09 plan amendments that must land before TASK-001 and TASK-004 can reach Ready (F-01, F-02); the remaining six findings are one-line status/date/cite fixes, two of which (F-02 README/title, F-06 parentheticals) touch files in this PR. Approve on the condition that F-01 and F-02 are amended into C09 and the two PR-side text fixes land before G0 deck assembly.

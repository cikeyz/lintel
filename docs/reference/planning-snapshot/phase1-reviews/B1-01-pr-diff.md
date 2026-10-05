# B1-01 PR diff review (reviewer 1 of 14, Phase B)

Scope: Lintel PR #1, branch feat/phase-1-core-docs, HEAD 0024eae
(`docs: apply pre-PR review fixes to Phase 1 documents`).
Repo working tree: DBMS/Project/04-Joint-Project.
Write fence: this file only; everything else read-only.
Method: `gh pr view 1 --json body` for claims; `git diff --stat`,
`--name-status`, `--numstat`, `--check`, and per-file diffs for
origin/main..HEAD; `git ls-tree` and `git cat-file -e` for the rename;
`git grep` on HEAD for FR distinct IDs, dash/ASCII scans, and HEAD line
numbers. Working tree verified clean. ASCII only, no em dashes.

## 1. Claim vs diff (verified)

PR header claims: 12 files, +2900/-27 vs main. Diff confirms exactly:
`git diff --shortstat origin/main..HEAD` = 12 files changed,
2900 insertions, 27 deletions. `gh` reports additions 2900,
deletions 27, changedFiles 12. Match.

| PR body promises | In diff | Note |
|---|---|---|
| docs/01-requirements/prd.md, fused PRD, 25 FR | A, 180+0 | Distinct FR-001..FR-025 confirmed by grep; content review is other reviewers' job |
| docs/01-requirements/use-cases.md, six sea-level UC | A, 479+0 | UC marker count 36 hits (IDs plus anchors); six-case structure deferred to content reviewers |
| docs/01-requirements/rtm.md, 43 trace rows + 28-row BR section | A, 189+0 | Row arithmetic deferred to A1-11; columns carry MoSCoW and AC anchors as claimed |
| docs/02-data/data-dictionary.md, 25/5/3 | A, 951+0 | Count arithmetic deferred to A1-02/A1-10 |
| docs/02-data/normalization.md, FD clusters, 1NF-3NF, Unit 1205 | A, 512+0 | Sec 1-12 cluster + worked-example headings confirmed |
| docs/02-data/constraints-index.md, 168 + 40-row plan + map | A, 479+0 | Count arithmetic deferred to A1-04/A1-10 |
| docs/00-pm/change-log.md starter | A, 16+0 | 2 rows: Phase 1 PR record + Oct 3 to Oct 10 reschedule |
| Presentation folder refreshed for Oct 10; constitution table updated | R094 rename + AGENTS.md 11/6 | Rename is clean (sec 2); AGENTS.md lines 19-24, 119-130 confirmed |
| ASCII only, zero em dashes; count scripts quoted | pass | `git diff --check` exit 0; zero em/en dash hits on HEAD docs+AGENTS.md; zero non-ASCII lines in all 12 files |

New-file set (7 A-status) matches the 7 promised artifacts exactly.
No promised new file is missing. No extra new file is present.

Deletion accounting (27 total, no accidental loss):
AGENTS.md 6 + damage-flow-draft.md 2 + erd-draft.md 11 +
erd.dbml 1 + old deck-source path 7 = 27. Every deleted line is
either a superseded status cell, a date bump, or the rename source.

## 2. Rename check: clean

- `git diff --name-status` reports
  R094 docs/presentations/2026-10-03-representation/deck-source.md ->
  docs/presentations/2026-10-10-representation/deck-source.md.
- `git ls-tree -r HEAD -- docs/presentations` lists only the
  2026-10-10 path plus README.md. `git cat-file -e` on the old
  path fails as expected. Old folder is fully retired, nothing
  left behind, no double-ship of both decks.

## 3. Stray / out-of-scope scan

- No changes to contracts/, db/, src, .github, or any code path.
  All 12 files sit in docs/ plus the AGENTS.md constitution,
  which the PR body discloses. Nothing in the diff looks like
  an unrelated edit or a file that should not be in this PR.
- The three undisclosed-but-related edits below are disclosure
  gaps, not strays; each is coherent with the Oct 10 refresh
  and Phase 1 baseline.

## 4. Findings

MINOR M-01: PR body omits the erd-draft.md substantive additions.
- Where: docs/02-data/erd-draft.md:168 (new sec 3.0 notation
  legend), :277 (infra I01-I05 list), :288 (scripted inventory
  check), plus weak/associative tags on T04/T07/T10/T13/T23.
  Diff is 64+/11-, the largest modified-file delta in the PR,
  and "What is in it" never mentions it.
- Fix: add one PR-body bullet, e.g. "erd-draft.md: notation
  legend, weak/associative marks, infra split, inventory check."

MINOR M-02: PR body omits the two date-bump edits bundled with
the Oct 10 refresh.
- Where: docs/02-data/damage-flow-draft.md:1-3 (2026-10-03 to
  2026-10-10); docs/02-data/erd.dbml:1-5 (same bump). The
  erd-draft.md:1-3 retitle belongs in the same bullet.
- Fix: extend the presentation-refresh bullet to name these
  three files, or list them under M-01's bullet.

MINOR M-03: stale deck title after a clean rename.
- Where:
  docs/presentations/2026-10-10-representation/deck-source.md:1
  still reads "# Lintel - October 3 Re-presentation Deck
  Source" while :3 correctly reads Oct 10 rescheduled.
- Fix: retitle line 1 to October 10 (with "rescheduled from
  Oct 3" kept in the status line, not the title).

NOTES (not findings):
- N-01: AGENTS.md:19-24,119-130 status-table flip to
  "exists (v0.1 draft)" is disclosed and accurate. No action.
- N-02: review-process claims in the PR body (13 reviewers,
  five fixers, two verifiers, 77 findings / 37 fixed) are not
  verifiable from the diff and are deferred to the AV1/AV2
  reviewers. No action in this pass.
- N-03: numeric truth (25/43/28/25-5-3/168/40/6) structural
  presence confirmed; arithmetic belongs to A1-02/A1-04/A1-10/A1-11.
  No action in this pass.

## 5. Verdict: approve-with-comments

No blockers, no majors. Counts match exactly, rename is clean,
no strays, no accidental deletions, ASCII/dash hygiene passes.
The three minors are doc-hygiene only: disclose the erd-draft
additions (M-01), disclose the date bumps (M-02), fix the stale
deck title (M-03). Safe to merge once M-01/M-02 are reflected in
the PR description (no code change needed) and M-03 is fixed in
a follow-up or this branch.

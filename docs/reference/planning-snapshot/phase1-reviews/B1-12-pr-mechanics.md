# B1-12 - PR #1 Mechanical Review

Reviewer: B1-12 of 14 (Phase B). Date: 2026-10-03.
Repo: `DBMS/Project/04-Joint-Project` (origin `git@github.com:cikeyz/Lintel.git`).
Target: PR #1, branch `feat/phase-1-core-docs`, HEAD `0024eae`, base `main`.
Write fence: this file only. Everything else read-only.

Scope: mechanical maintainer pass - commit hygiene, mergeability, description
truthfulness, branch state, checklist vs CONTRIBUTING/AGENTS.md. Content quality
was Phase A's job.

---

## 1. Commit hygiene

Commits on the branch (2 total, author cikeyz, both subject-only, no body):

| Oid | Subject |
|---|---|
| `fd147b4` | `docs: add Phase 1 core documents and refresh presentation folder for Oct 10` |
| `0024eae` | `docs: apply pre-PR review fixes to Phase 1 documents` |

- PASS: conventional type `docs:` on both, active present tense ("add",
  "apply"), matches CONTRIBUTING 4 format `type: active-voice description`.
- PASS: no secret or key-like string anywhere in the diff (245,959 bytes
  extracted to temp, regex scan for `api_key|secret|password|passwd|token|
  BEGIN (RSA|EC|OPENSSH|PGP) PRIVATE|AKIA[0-9A-Z]{16}|ghp_|sk-|xox[baprs]-|
  postgres://user:pass@`). Every hit is documentation prose about auth rules
  (`BR-AUTH-*` rows, `password_hash`, `token_hash`, `reset_token_hash`,
  `csrf_token_hash`). No credential, no `.env`, no private key.
- PASS: no binaries, no large files. All 12 paths are `.md` or `.dbml`.
- MINOR: `fd147b4` mixes two concerns - six new Phase 1 documents plus the
  presentation folder reschedule rename (`2026-10-03-representation` to
  `2026-10-10-representation`). The subject discloses both, and CONTRIBUTING 4
  states branch commits can be messy because the squash merge erases them, so
  this is a note, not a defect. Fix (optional): the reschedule rename could
  have been its own `docs:` commit.
- MINOR: branch name carries no initials. CONTRIBUTING 3 requires appending
  `ck` (`feat/phase-1-core-docs-ck` style), and `docs/` is the documented
  prefix for documentation work while this PR used `feat/`. The PR template
  checklist line still passes because it lists `feat/` as an allowed prefix.

File scope vs `origin/main`: 12 files, +2900 / -27.

```
M  AGENTS.md
A  docs/00-pm/change-log.md
A  docs/01-requirements/prd.md
A  docs/01-requirements/rtm.md
A  docs/01-requirements/use-cases.md
A  docs/02-data/constraints-index.md
M  docs/02-data/damage-flow-draft.md
A  docs/02-data/data-dictionary.md
M  docs/02-data/erd-draft.md
M  docs/02-data/erd.dbml
A  docs/02-data/normalization.md
R094 docs/presentations/2026-10-03-representation/deck-source.md
       -> docs/presentations/2026-10-10-representation/deck-source.md
```

No `contracts/` path in the scope, so CONTRIBUTING 5.3 (dedicated contract PR,
second reviewer, version bump) does not apply.

## 2. Mergeability

- `git fetch origin` exit 0. `origin/main` = `c27ddca` (2026-10-03 03:22 +0800).
- `git merge-base --is-ancestor origin/main HEAD` = true. Branch is current:
  `git rev-list --left-right --count origin/main...HEAD` = `0 2` (main fully
  contained, zero commits behind).
- Local HEAD `0024eae` equals `origin/feat/phase-1-core-docs` (pushed, in sync,
  no unpushed work).
- `gh pr view 1 --json mergeable,mergeStateStatus` = `MERGEABLE` /
  `CLEAN`. No conflicts, state OPEN, not draft, base `main`.
- PR record: title `docs: Phase 1 document baseline for the fused Lintel
  project` (conventional, matches branch content). Reviews: none. Labels: none.
  Status checks: none configured.

## 3. Description truthfulness (every claim, checked against the diff)

### Verified true (reproduced by script at HEAD `0024eae`)

| Claim in PR body | Evidence |
|---|---|
| PRD: 25 numbered functional requirements | 25 unique IDs `FR-001`..`FR-025` (26 bullets incl. `FR-008-CAND`), `prd.md` section 5 |
| PRD: frozen A1-A6 acceptances plus care-module acceptances | `prd.md:104` section 7.1, `prd.md:115` section 7.2 (`AC-D1`..`AC-D6`) |
| PRD: personas, scope and non-goals | `prd.md:25`, `prd.md:36`, `prd.md:40` |
| use-cases.md: six use cases, main and alternate flows, diagram spec tied to IM Module 8 | `UC-01`..`UC-06`, each with `Main flow` and `Alternate and error flows`; `use-cases.md:391` diagram spec, `:455` "Rubric mapping (IM Module 8, pending confirmation)" |
| rtm.md: 43 trace rows (25 FR, 6 acceptance, 6 care, 6 care-flow aliases) | script: row IDs = 25 `FR` + 12 `AC` (6 `AC-A1..A6` + 6 `AC-D1..D6`) + 6 `CF` = 43 |
| rtm.md: 28-row strict business-rule coverage | section 6 = 28 `BR-*` data rows (plus header + separator) |
| rtm.md: columns extended for MoSCoW and acceptance anchors | all six table headers = `Req ID | Statement | Module | MoSCoW | Entities | Constraint / INV refs | AC | Test IDs | Status | Owner` |
| dictionary 25/5/3 | doc's own script: `^## T\d\d` = 25, `^### I\d\d` = 5, `^### V\d ` = 3 |
| constraints 168/7/40 with migration attribution, index plan, enforcement map | doc's section 6 script run verbatim: `catalog=168 mechanisms=7 index_rows=40`; `Mig` column present; sections 3 and 4 exist |
| normalization: FD clusters, 1NF to 3NF walkthroughs, before/after exhibits, Unit 1205 worked example | sections 1-8 clusters with 1NF/2NF/3NF verdicts, `normalization.md:468` section 11 Unit 1205, `normalization.md:502` section 12 "UNF to 3NF exhibits (before/after)" |
| change-log starter | `docs/00-pm/change-log.md` exists, status "starter", two rows dated 2026-10-03 (this PR + the Oct 10 reschedule) |
| presentation folder refreshed for Oct 10 | `R094` rename plus date edits (`October 3, 2026` to `October 10, 2026` on slide 1) |
| agent constitution status table updated | `AGENTS.md` diff: three Phase 1 rows flipped to `exists (v0.1 draft)`, new rows for `use-cases.md`, `brand-guide.md`, `change-log.md`, `erd-draft.md` pointer |
| "confirm ASCII only and zero em dashes" | all six documents: non-ASCII 0, em dash 0. Whole diff added lines: em dash 0, non-ASCII 0. PR body: em dash 0, non-ASCII 0 |

### Claims that do not match

- **MAJOR - "No silent drops remain" and "the remainder explicitly queued
  with owners or deferred with written gates."**
  Evidence: `.commandcode/plans/DBMS-PHASE1-REVIEWS/AV2-review-sweep.md:9,11`.
  The sweep's own key reads `DROPPED (no fix, no row, no marker; defect)` and
  its totals are `FIXED 37 | QUEUED 18 | DEFERRED 12 | DROPPED 10`. The
  remainder after 37 fixed is 40, of which 10 are dropped defects, not queued
  and not deferred. The 10 dropped IDs: `A1-05 F-13`, `A1-06 F-03`,
  `A1-06 F-06`, `A1-06 F-07`, `A1-07 F-04`, `A1-07 F-08`, `A1-07 F-10`,
  `A1-07 F-11`, `A1-07 F-13`, `A1-12 F-06`.
  Also note the census is a pre-HEAD snapshot: AV2 ran against `fd147b4` plus
  a partial working wave, so at least two DROPPED rows are already fixed at
  HEAD (`A1-07 F-08` - `AGENTS.md` is touched in `0024eae`; `A1-06 F-07` -
  `normalization.md:502` exhibits section exists at HEAD but not at
  `fd147b4`). The 77/37/18/12/10 numbers are therefore stale in both
  directions.
  Fix: re-run the sweep at `0024eae`, then state the four dispositions
  explicitly (`37 fixed / 18 queued / 12 deferred / 10 dropped, reasons
  listed`) or fix the drops and re-report. No count claim should survive
  without a script run at the merged HEAD - AGENTS.md: "counts are computed by
  script, never eyeballed".

- **MAJOR - "Sixteen queued items in the workspace fix register."**
  Evidence: `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C07-fix-register.md`
  Group 12 header: `All 23 are OPEN`. Script count of `PA-*` rows = 23
  (`PA-01`..`PA-23`), every Status cell `OPEN`; the register note says
  `PA-01..PA-15` came with the review wave and `PA-16..PA-23` were added on
  the AV2 sweep pass. AV2 separately reports `QUEUED 18` findings. Neither 23,
  18, nor 15 equals 16, so the number cannot be reproduced from any register
  state at HEAD.
  Fix: recount against `C07-fix-register.md` Group 12 and restate (measured
  value: 23 open rows), or name the exact register view that yields 16.

- **MINOR - "three waves ... five fixers, and two verifiers."**
  13 `A1-*` reports and 2 `AV*` verifier files exist in
  `.commandcode/plans/DBMS-PHASE1-REVIEWS/`, so reviewers and verifiers check
  out. "Five fixers" is not evidenced in any file I could read - unverified,
  not contradicted. Fix: cite the fixer log or drop the count.

- **MINOR - "the fidelity check confirmed every fix."** AV1 reports CONFIRMED
  verdicts on the items it probed (byte-match, RTM structure, FR set, counts),
  with explicit scope notes. The wording overstates a sampled check as full
  coverage. Fix: "the fidelity check confirmed the sampled fixes."

## 4. Branch state

- PASS: working tree clean. `git status --porcelain` = 0 lines, zero untracked
  or stray files after `git fetch`.
- PASS: `.gitignore` sanity. Covers `.env`, `.env.*` (with `!.env.example`),
  `*.pem`, `*.key`, `backups/`, `*.dump`, `*.pgdump`, `*.sql.gz`, `*.db*`,
  `pgdata/`, `*.log`, `node_modules/`, `dist/`, `.venv/`, `MEMORY.md`,
  `JOURNAL.md`, `.agents/`, `**/.agents/`, editor and OS noise. The
  `AGENTS.md` + `!/AGENTS.md` pair keeps only the repo-root constitution
  tracked, which matches AGENTS.md Prohibited 10.
- PASS: nothing sensitive tracked. 40 tracked files total; name scan for
  `.env`, `MEMORY.md`, `JOURNAL.md`, `.agents/`, `node_modules`, `.pem`,
  `.key`, `credential`, `secret`, `dump` returned zero hits. `.env.example`
  carries placeholders only (`SESSION_SECRET=replace-with-32-byte-random-hex`,
  loopback postgres URLs, explicit "NEVER commit a real .env" banner).
- **MAJOR - dangling path introduced by this PR's own rename.**
  `docs/presentations/README.md:4` still says `2026-10-03-representation/`,
  but the PR renames that folder to `2026-10-10-representation/`. Grep for
  `2026-10-03-representation` across the repo returns this one hit, so it is
  the only stale pointer.
  Fix: one line, edit to `2026-10-10-representation/` in the same branch.
- MINOR: `docs/presentations/2026-10-10-representation/deck-source.md:1`
  heading still reads `# Lintel - October 3 Re-presentation Deck Source` while
  its own status line and slide 1 date now say 2026-10-10. Fix: retitle to the
  Oct 10 date, or drop the date from the heading.

## 5. Checklist vs CONTRIBUTING and AGENTS.md

| Rule | Result | Evidence |
|---|---|---|
| CONTRIBUTING 5.1: open PR against `main` with the template | FAIL | Body headings are only `## What is in it`, `## Verification`, `## Known open items (tracked, not hidden)`, `## How to check`. `.github/pull_request_template.md` requires `## Problem`, `## Solution`, `## Traceability`, `## Verification`, `## Checklist`. Problem, Solution, Traceability and Checklist are all absent. |
| AGENTS.md DoD 1: requirement IDs in the PR traceability block | FAIL | No traceability block at all: no `Requirement ID`, no `RTM impact`, no `Module`, no `Contract impact`, no `Docs updated` fields. |
| CONTRIBUTING 7 evidence rule: paste the observed output | FAIL | The `## Verification` section narrates process (13 reviewers, 5 fixers, 2 verifiers, sweep totals) and `## How to check` delegates to the reader ("run the count scripts ... confirm ASCII only"). No captured command output is pasted. Stating expected numbers is not pasted evidence. |
| CONTRIBUTING 5.3: contract changes get a dedicated PR | PASS (n/a) | No `contracts/` path in the diff; contract impact is none, so no second reviewer or version bump is required. |
| No direct push to `main`, no self-merge yet | PASS | `main` = `c27ddca`, an ancestor of the branch; both commits sit on the branch only. |
| AGENTS.md Prohibited 7 (no secrets) | PASS | See section 1 scan. |
| AGENTS.md Prohibited 10 (no forbidden files) | PASS | No `node_modules/`, build output, dumps, `.env`, `MEMORY.md`, `JOURNAL.md`, `.agents/` in the diff. |
| AGENTS.md Prohibited 13 (writing rules) | PASS | 0 em dashes and 0 non-ASCII characters across all added lines and the PR body. |
| AGENTS.md DoD 4: change-log entry when scope moved | PASS | Two rows in `docs/00-pm/change-log.md`, both dated 2026-10-03. |
| AGENTS.md Progress: update `docs/README.md` status index when an artifact lands | CHECKED, no finding | `docs/README.md` has no per-artifact status column; its text says status records seed in Phase 1, so there was no status cell to update. |
| CONTRIBUTING 5.2: one approval from the path owner, no self-approval | NOT MET (process, pre-merge) | Reviews: 0. Structurally every path this PR touches (`/docs/`, `/AGENTS.md`, `*`) routes to `@cikeyz`, who is the PR author, so as CODEOWNERS stands the no-self-approval rule cannot be satisfied. Flag to Carl: name a second approver for docs, or record the exception explicitly. |
| CONTRIBUTING 5.4: Carl squash-merges, branch deleted | PENDING | Applies at merge time only. |

## Verdict

**request-changes**

Blocking items, cheapest first:

1. PR body: rebuild against `.github/pull_request_template.md` - add Problem,
   Solution, Traceability (requirement IDs, RTM impact, module, contract
   impact = none, docs updated), and the Checklist. (Body edit, no commit.)
2. PR body: fix the two untruthful claims - state the real sweep dispositions
   including the 10 dropped, and recount the fix register (measured: 23 open
   `PA-*` rows, not 16); re-run both at HEAD `0024eae`. (Body edit.)
3. PR body: paste observed output - the counts reproduce at HEAD as
   `25/5/3`, `catalog=168 mechanisms=7 index_rows=40`, `43 trace rows`,
   `28 coverage rows`, `non-ASCII 0, em dash 0`. (Body edit.)
4. Commit: fix `docs/presentations/README.md:4` to the new folder name.
   (One-line commit.)

Non-blocking: deck-source heading still says October 3; branch name lacks
`ck` initials and uses `feat/` for docs; commit 1 bundles the reschedule with
the document drop; CODEOWNERS gives the author every path in this PR.

Merge shape when the above lands: squash per CONTRIBUTING 5.4, PR title is
already conventional and survives as the commit subject.

The document content itself holds up: every script-verifiable number in the
description reproduces at HEAD, no secrets, no forbidden files, no em dashes,
tree clean, branch current with `origin/main`, `MERGEABLE` / `CLEAN`.

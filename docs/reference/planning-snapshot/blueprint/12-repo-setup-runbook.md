# 12 - Repo Setup Runbook (deliverables R1, R2, R3)

Turnkey procedure for creating the merged RENTRACK + DORMCARE GitHub repository, seeding its foundation files, configuring settings, and proving it is ready.

Source of record: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (status DRAFT awaiting Carl's approval, `:3`).
Scope of this file: R1 GitHub repo + settings, R2 foundation files, R3 collaboration kit (master plan `:65-69`).
Gate: nothing in this runbook runs until Carl gives the go. Repo creation is step 4 of the master plan's immediate actions "on Carl's go" (`:320`); invites are gated separately (section 5 below).

Rules that govern the writing here: no em dashes, plain hyphens, no emoji (workspace `AGENTS.md:119-120`); every claim traces to a file or a probe, and anything absent is marked "not found" (master plan `:269`).

---

## 0. How to read the citations, and the precedent index

Citations are `path:line` against files in this workspace. Line numbers were read on 2026-10-02.

| Precedent | What it is borrowed for | Lines used |
|---|---|---|
| `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` | R1-R3 content spec, D1-D3 topology/location, repo tree, conventions, gates, DoD | `:48-54`, `:65-69`, `:77`, `:132`, `:154`, `:163-190`, `:217-224`, `:229-259`, `:283-284`, `:295-299` |
| `CPD1/CONTRIBUTING.md` | branching table, conventional commits, PR protocol, line-ending rules, checklist | `:36-48`, `:51-66`, `:103-114`, `:117-135` |
| `CPD1/.gitignore` | OS files, Python, logs, agent memory files | `:1-33` |
| `CPD1/README.md` | README structure block and team block style | `:284-341` |
| `SPPQ/Projects/G1-OBE-Syllabus/.gitignore` | Node builds, secrets, dumps, editors | `:1-48` |
| `SPPQ/Projects/G1-OBE-Syllabus/.gitattributes` | the exact LF policy | `:1-4` |
| `SPPQ/Projects/G1-OBE-Syllabus/CONTRIBUTING.md` | one-owner-per-path, branch initials, PR protocol, onboarding drill | `:13`, `:42-63`, `:72-91` |
| `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS` | path rules, catch-all, QA-owns-no-path pattern | `:1-54` |
| `SPPQ/Projects/G1-OBE-Syllabus/.github/pull_request_template.md` | the only PR template in the workspace | `:1-20` |
| `SPPQ/Projects/G1-OBE-Syllabus/LICENSE.md` | restricted academic license shape (11 sections) | `:1-134` |
| `SPPQ/Projects/G1-OBE-Syllabus/README.md` | title block, nav, badges, Contents, structure tree, members block, team table, academic context | `:1-46`, `:113-184` |
| `SPPQ/Projects/G1-OBE-Syllabus/docs/roles.md` | one owner per path, module ownership map that CODEOWNERS translates | `:35`, `:64-66` |
| `ALERTO/README.md` | repo table, ground rules, remote-state wording | `:5-22` |
| `ALERTO/ALERTO-Codebase/gateway/.env.example` | commented placeholder style, `openssl rand` generation note | `:1-33` |
| `AGENTS.md` (workspace root) | nested-repo check, memory files inside repos, `.git/info/exclude` pointer pattern, invites gated, writing rules | `:27`, `:69`, `:85`, `:114-115`, `:119-124` |
| `C:\Users\Carl\.claude\CLAUDE.md` | git history rules, outward-facing actions gated, secrets never move, OneDrive EPERM rule, commit/PR conventions | `:74`, `:76-77`, `:117`, `:198-204` |
| `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` | branch rule, env var names, backup paths, Windows/OneDrive mitigations | `:15`, `:19`, `:35`, `:43` |
| `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` | `DATABASE_URL_DIRECT` naming, clean-seed main rule | `:11`, `:31` |
| `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` | HMAC env-only live switch, key id slot | `:23`, `:25` |
| `DBMS/Project/GROUP-LIST.md` | the eight names of Groups 4 and 5 | `:6-7` |
| `DBMS/Project/README.md` | merge status, next steps incl. repo setup | `:42-47` |

Not found in this workspace (searched 2026-10-02, recurse over `*.md` plus repo config files):

- Issue templates of any kind: only `.github/pull_request_template.md` exists (G1). Sections 3.8 templates are therefore written fresh, not adapted.
- `dependabot.yml` / `.github/dependabot.yml`: not found anywhere.
- A second `CODEOWNERS`: only `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS` (repo root, not `.github/`).
- A Node/Bun `.env.example`: only two exist and both are the Rust gateway (`ALERTO/ALERTO-Codebase/gateway/.env.example`, `CPD1/ALERTO-Ops/gateway/.env.example`).
- `TEST_DATABASE_URL` and `DATABASE_URL_UNPOOLED` in project docs: not found; only the master plan `:132` names them.
- `CODE_OF_CONDUCT` and `CHANGELOG.md` for this project: deliberately skipped, master plan `:154`.

---

## 1. Decisions this runbook consumes (read before running)

| ID | State | What the runbook assumes | Source |
|---|---|---|---|
| D1 topology | [TEAM], recommendation is Option A | Both options are scripted in section 2. Option A (one repo) is the default path | master plan `:48` |
| D2 repo name + owner | [CARL], proposal `RENTRACK-DORMCARE` on `cikeyz` | Every command uses `$Repo = "RENTRACK-DORMCARE"` as a variable. Rename before running if D2 changes | master plan `:49` |
| D3 physical location | [CARL], recommendation `DBMS/Project/04-Joint-Project/` | Commands use `$RepoDir` = that path. Note D3 chose in-OneDrive with mitigations, while `16-DevOps-Deploy.md:43` first option is "repo outside OneDrive sync". Both are carried in section 6 | master plan `:50`, `16-DevOps-Deploy.md:43` |
| D6 deadline + rubric | [CARL/prof], unknown | Only milestone G0 has a real due date (2026-10-03). The other five milestones are created open with no due date | master plan `:53`, `:261` |
| D7 visibility + invites | [CARL] | Private repo; 8 invites at Write; invites run only on Carl's explicit go (section 5) | master plan `:54` |

Nothing else blocks setup. D4, D5, D8 affect content authored into the repo after setup, not the repo itself.

---

## 2. Creation steps

### 2.1 Environment facts probed 2026-10-02 (not assumed)

| Fact | Observed value |
|---|---|
| `gh` CLI | `gh version 2.98.0 (2026-08-20)` |
| Auth | logged in as `cikeyz`, token scopes `admin:public_key, gist, read:org, repo`, git protocol `ssh` |
| SSH to GitHub | works (`Hi cikeyz!` from `ssh -T git@github.com`, exit code 1 is the normal outcome for that command) |
| `git` | `git version 2.55.0.windows.3` (so `git init -b main` is supported) |
| `init.defaultBranch` | unset globally, so `git init -b main` must be explicit |
| `core.autocrlf` | unset globally; `.gitattributes` is the only line-ending authority |
| `core.longpaths` | unset locally; Windows long paths are already on at OS level (`LongPathsEnabled = 1`) |
| Existing repos | `CPD1-ALERTO`, `SPPQ-OBE-Syllabus`, `ALERTO-Manuscript`, `ALERTO-Codebase` all exist, all `private: true`, all default branch `main` |
| `gh project` commands | fail with `your authentication token is missing required scopes [read:project]`. Projects need `gh auth refresh` first (section 3.14) |

Token scope notes that matter later: no `workflow` scope is present (irrelevant here because pushes go over SSH, which is key-authenticated), no `user` scope (billing/plan endpoints are unreachable, so the account tier could not be determined), no `project` scope (Projects v2 CLI unusable until refreshed).

### 2.2 Option A (recommended): one private repo for the whole ecosystem

Basis: D1 Option A, master plan `:48`. One grade, one link for the prof, one home for the OpenAPI contract, CODEOWNERS per subgroup. Runtime separation (two apps, two databases, REST only) is unaffected, only the source home is shared.

```powershell
# 1. Location (D3). Default: the workspace path from the master plan tree.
$RepoDir = "D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Project\04-Joint-Project"
$Repo    = "RENTRACK-DORMCARE"     # D2 proposal, master plan :49. Confirm before running.

# 2. Create the folder and initialize a git repo on main.
New-Item -ItemType Directory -Path $RepoDir -Force | Out-Null
Set-Location $RepoDir
git init -b main

# 3. Build the foundation files per section 3, then commit them.
git add -A
git status --short                  # read this list before committing
git commit -m "chore: seed repo foundation (R1-R3)"

# 4. Create the private remote and push in one step (flags verified via `gh repo create --help`).
gh repo create $Repo --private --source . --remote origin --push

# 5. Confirm.
git remote -v
gh api "repos/cikeyz/$Repo" --jq '{name, private, default_branch, visibility}'
```

Expected: `origin git@github.com:cikeyz/RENTRACK-DORMCARE.git` (SSH, because the authenticated git protocol is `ssh`), and a JSON object with `private: true`, `default_branch: "main"`, `visibility: "private"`.

If the local commits do not exist yet (you want the remote first, files later), use step 4 without `--push`, then push after section 3:

```powershell
gh repo create $Repo --private --source . --remote origin
# ... build files, git add -A, git commit ...
git push -u origin main
```

Web alternative (no CLI):

1. Signed in as `cikeyz`, open https://github.com/new
2. Repository name `RENTRACK-DORMCARE`, Visibility: **Private**, check "Add a README file", initialize with `main`.
3. Then locally: `git clone git@github.com:cikeyz/RENTRACK-DORMCARE.git "$RepoDir"`, build files per section 3, `git add -A`, `git commit`, `git push`.

### 2.3 Option B: two app repositories plus a shared contracts repository

Basis: D1 Option B, master plan `:48` and the tree split note `:189`. This is the older "separate repos" planning line. Cost, stated in D1: three links to hand the prof, plus sync overhead, and `docs/` gets duplicated per repo for PM/requirements.

```powershell
$Base = "D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Project\04-Joint-Project"
$Repos = @(
  @{ Dir = "rentrack";    Name = "RENTRACK-DORMCARE-RENTRACK" },
  @{ Dir = "dormcare";    Name = "RENTRACK-DORMCARE-DORMCARE" },
  @{ Dir = "contracts";   Name = "RENTRACK-DORMCARE-Contracts" }
)   # names are proposals, D2 is still open

foreach ($r in $Repos) {
  $dir = Join-Path $Base $r.Dir
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  Set-Location $dir
  git init -b main
  # build the foundation files (section 3) inside $dir, then:
  git add -A
  git commit -m "chore: seed repo foundation (R1-R3)"
  gh repo create $r.Name --private --source . --remote origin --push
}
Set-Location $Base
```

Rules specific to Option B:

- `contracts/` repo is the single authority for `openapi.yaml`, the Zod set, the event catalog, and the integration rules doc (master plan `:103-110`). Feature repos treat it as read-only and pin a version.
- Each of the three repos needs its own copy of section 3's foundation files, its own CODEOWNERS, its own labels/milestones/board. Section 3.9's path rules then become whole-repo rules.
- Three nested repos under `04-Joint-Project/` means three repositories inside one workspace folder: run the nested-repo check before any recursive script (workspace `AGENTS.md:27`).
- Recommendation stays Option A (master plan `:48`). Use B only if the team explicitly wants separate histories.

### 2.4 Repo-local exclusions (do this right after the first commit)

The master plan requires a repo-local `AGENTS.md` pointer kept out of git via `.git/info/exclude` (`:188`), the same pattern as ALERTO (workspace `AGENTS.md:85`; `ALERTO/ALERTO-Manuscript/.git/info/exclude` contains the single line `AGENTS.md`, verified 2026-10-02).

```powershell
Set-Location $RepoDir
Add-Content -Path .git\info\exclude -Value "AGENTS.md" -Encoding ascii
# -Encoding ascii avoids a BOM, which would turn the first line into a non-matching pattern.
```

This is belt-and-braces: section 3.4's `.gitignore` already ignores `AGENTS.md`, `MEMORY.md`, and `JOURNAL.md` (precedent `CPD1/.gitignore:25-27`), and workspace `AGENTS.md:69` forbids creating memory files inside a git repo unless `.gitignore` covers them.

---

## 3. File-by-file build list

### 3.0 Target tree (verbatim from master plan section 4, `:163-184`)

Location: `DBMS/Project/04-Joint-Project/` becomes the repo root. Folders `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, `03-Joint-Concept/` stay **outside** the repo as the historical record (`:161`).

```
04-Joint-Project/                  <- git repo root (inside OneDrive, mitigations applied)
  README.md  LICENSE.md  CONTRIBUTING.md
  .gitignore  .gitattributes  .env.example
  .github/                         <- PR template, ISSUE_TEMPLATE/, CODEOWNERS
  docs/
    00-pm/                         <- charter, wbs-schedule, raci, risk-register, change-log
    01-requirements/               <- prd.md, use-cases.md, rtm.md
    02-data/                       <- erd.md, merge-log.md, data-dictionary.md,
                                      normalization.md, constraints-index.md,
                                      damage-integration-flow.md
    03-architecture/               <- c4-context.md, c4-containers.md, deployment.md,
                                      security-privacy.md
    04-qa/                         <- test-plan.md, uat-scripts.md, evidence/
    05-ops/                        <- deployment-runbook.md, user-manual.md
    06-presentations/              <- 2026-10-03-representation/, final-defense/
    decisions/                     <- 0001-...md ... (ADRs)
  contracts/                       <- openapi.yaml, zod/, event-catalog.md, examples/1205-split.json
  rentrack/                        <- db/ api/ web/ seeds/ (from scaffold 01-db..05-seeds)
  dormcare/                        <- db/ api/ web/ seeds/
  scripts/                         <- verify.sql, reset-seed, drift checks
```

Two notes carried from the tree's own comments: the 18 RENTRACK docs are source material, not repo artifacts, and merged versions get authored under `docs/` with the originals untouched (`:187`); `rentrack/` folders map from the scaffold's `01-db` .. `05-seeds` numbering, so docs written against `03-api` mean `rentrack/api/` (`:181`).

Empty directory handling: git does not track empty folders. For Phase 0 (repo visible as a skeleton, master plan `:234`) create `docs/README.md` (index, section 3.11) and a `.gitkeep` in every otherwise-empty folder of the tree above. Replace each `.gitkeep` with the real file when that deliverable lands.

### 3.1 Root file manifest

| # | Path (relative to repo root) | Section | Tier |
|---|---|---|---|
| 1 | `README.md` | 3.2 | R2 |
| 2 | `LICENSE.md` | 3.3 | R2 |
| 3 | `CONTRIBUTING.md` | 3.4 | R2 |
| 4 | `.gitignore` | 3.5 | R2 |
| 5 | `.gitattributes` | 3.6 | R2 |
| 6 | `.env.example` | 3.7 | R2 |
| 7 | `.github/pull_request_template.md` | 3.8 | R3 |
| 8 | `.github/ISSUE_TEMPLATE/bug_report.yml` | 3.9 | R3 |
| 9 | `.github/ISSUE_TEMPLATE/feature_request.yml` | 3.9 | R3 |
| 10 | `.github/ISSUE_TEMPLATE/task.yml` | 3.9 | R3 |
| 11 | `.github/ISSUE_TEMPLATE/config.yml` | 3.9 | R3 |
| 12 | `CODEOWNERS` (repo root) | 3.10 | R3 |
| 13 | `.github/dependabot.yml` | 3.13 | R1 support |
| 14 | `docs/README.md` + `.gitkeep` placeholders | 3.11 | R2 skeleton |
| 15 | `.git/info/exclude` entry for `AGENTS.md` | 2.4 | not committed |

`CODEOWNERS` sits at the repo root, matching the one precedent in the workspace (`SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS`). GitHub also accepts `/.github/CODEOWNERS` and `/docs/CODEOWNERS`; root is used so the file is visible next to `CONTRIBUTING.md`, which is how G1 routes it (`CODEOWNERS:3-4`, `CONTRIBUTING.md:75`).

### 3.2 `README.md` - sections in order

Order follows the workspace precedent blocks (G1 `README.md:1-46` header, `:113-149` structure, `:151-158` members, `:160-177` team, `:179-184` academic context; CPD1 `README.md:284-319` structure, `:323-341` team) plus the master plan R2 requirement "title block, status, overview, structure, team, links" (`:68`).

1. **Title block** - centered `<h1>`, working title line, course + department + institution line (pattern: G1 `README.md:1-6`).
2. **Navigation row** - centered anchor links to the major sections (pattern: G1 `README.md:8-22`).
3. **Badges** - Status, Course, Institution, Stack, License (pattern: G1 `README.md:24-30`).
4. **Contents** - bullet list of every section plus the `CONTRIBUTING.md` link (pattern: G1 `README.md:34-45`).
5. **Status** - honest in-progress statement: what exists today (foundation files, skeleton), what is next. Phase 0 requires the docs to read as visible, honest "in progress" (master plan `:234`).
6. **Overview** - what the merged system is: RENTRACK (rental, occupancy, billing) + DORMCARE (condition, damage, maintenance), two apps and two databases joined by REST (source: `DBMS/Project/README.md:7-11`, master plan `:31`).
7. **Integration model** - the four events (`inspection-requests`, `verified-charges`, `space-restrictions`, `space-clearances`), scalar cross-system references, no shared tables (master plan `:31`).
8. **Repository structure** - the tree from section 3.0 as a fenced `text` block with per-folder comments (pattern: G1 `README.md:115-149`).
9. **For members: start here** - read `CONTRIBUTING.md` first, find your path owner in `CODEOWNERS`, contract is frozen, evidence rule (pattern: G1 `README.md:151-158`).
10. **Contributing** - link to `CONTRIBUTING.md` (G1 `README.md:42`).
11. **Team** - two tables, one per subgroup, with GitHub handles (pattern: G1 `README.md:160-177`):

| Member | Group | GitHub |
|---|---|---|
| ALFEREZ, Rey Lawrence P. | 4 RENTRACK | @renceeyy |
| ORTIZ, Carl Kristian R. | 4 RENTRACK, repo admin | @cikeyz |
| PATANAO, Xian Zheniel Asha R. | 4 RENTRACK | @zeyniel |
| PAULO, Alfonso Leon A. | 4 RENTRACK | @AlfonsoPaulo |
| ESPINA, Ma. Kristina M. | 5 DORMCARE | @Martina22O |
| GONZAGA, Vince Harvey P. | 5 DORMCARE | @vinxbee |
| JALANDONI, Mark I. | 5 DORMCARE | @jalandonimark |
| MANGLICMOT, Leonard D. | 5 DORMCARE | @leonardmanglicmot |

Names from `DBMS/Project/GROUP-LIST.md:6-7`. Handles verified live on 2026-10-02 (all eight resolve to existing GitHub users) and all eight are already collaborators on `cikeyz/SPPQ-OBE-Syllabus`.

12. **Academic context** - course, instructor, section, working-title notice (pattern: G1 `README.md:179-184`). Instructor: Engr. Florinda Hortal Oquindo (workspace `DBMS/AGENTS.md`, Course Identity).

### 3.3 `LICENSE.md` - type

Type: **restricted academic license, all rights reserved**, not an OSI license. Precedent: `SPPQ/Projects/G1-OBE-Syllabus/LICENSE.md` (134 lines, 11 sections) and CPD1's own description "Restricted academic license: all rights reserved, future IP reserved" (`CPD1/README.md:315`).

Action: copy `SPPQ/Projects/G1-OBE-Syllabus/LICENSE.md` as the template and change only:

- Copyright holder list (`:3-7`): replace the twelve G1 names with the eight merged-project authors: Carl Kristian R. Ortiz, Rey Lawrence P. Alferez, Xian Zheniel Asha R. Patanao, Alfonso Leon A. Paulo, Ma. Kristina M. Espina, Vince Harvey P. Gonzaga, Mark I. Jalandoni, Leonard D. Manglicmot.
- Course/project identification (`:9-13`): CMPE 401 Database Management Systems, the merged RENTRACK + DORMCARE project (working title), BSCpE 4-6, PUP Manila.
- Contact block (`:129-134`): unchanged, Carl as project leader.

Keep all 11 section headers as-is: The Work, Ownership and Status (RA 8293 + PUP MO 031 s. 2013), Grant of Limited Permission, Restrictions (incl. the patent-disclosure rationale at `:64-68`), Reservation of Rights, Contributions, Third-Party Materials, Termination, No Warranty, Governing Law, Contact.

Deliberate divergence to note: `gh repo create --license` offers only SPDX keywords (verified in `gh repo create --help`: "For license keywords to use with --license, run `gh license list`"). Do not pass `--license`; write `LICENSE.md` by hand as above. Consequence: GitHub will show the license as `NOASSERTION`, exactly as it does for G1 (probed 2026-10-02).

### 3.4 `CONTRIBUTING.md` - sections

Skeleton follows G1's `CONTRIBUTING.md` section order (`:9-91`) with CPD1's branching and commit tables (`:36-66`). Required content from master plan R2: branches, conventional commits, PR flow, one-writer-per-folder (`:68`).

```markdown
# Contributing to RENTRACK-DORMCARE

Standard operating procedure for all eight members of Groups 4 and 5.
Read once before your first edit, then use it as a checklist.

> Group-facing source of truth for how this repo runs. If anything here is
> unclear or contradicts how the repo behaves, tell Carl so it can be fixed.

## 0. Read these first
| Document | Why |
|---|---|
| `README.md` | what the merged system is, who owns what |
| `docs/01-requirements/rtm.md` | your requirement IDs |
| `contracts/openapi.yaml` | frozen integration contract |
(keep the table format of G1 CONTRIBUTING.md:9-17)

## 1. Repository map
Table: path, what it is, rule. One row per top-level folder of the tree in
README section 8, plus a "read-only, never edit" row for the historical
folders outside the repo (01-RENTRACK-Group4/, 02-DORMCARE-Group5/,
03-Joint-Concept/). Pattern: CPD1 CONTRIBUTING.md:9-18, G1 CONTRIBUTING.md:20-33.

## 2. One writer per folder
Each path has exactly one authoring owner, listed in CODEOWNERS. You write in
your folder; everyone else reviews it. A thing two people own is a thing
nobody owns (docs/roles.md:35). Exceptions: contracts/ is single-owned by the
repo admin (master plan:284); integration code that spans rentrack/ and
dormcare/ gets one reviewer from each subgroup (master plan:222).

## 3. Branching
Never commit directly to main. One branch per small task, merged within 3 days.

| Prefix | Use for | Example |
|---|---|---|
| `feat/` | a feature | `feat/ck-billing-run` |
| `fix/` | a defect | `fix/rp-bed-capacity-409` |
| `docs/` | documentation | `docs/vh-merge-log-update` |
| `test/` | tests and evidence | `test/zs-occupancy-sql` |

Append your initials (ck, rl, xp, ap, me, vg, mj, lm). Add a scope on the PR
title when it helps routing: `feat(billing): ...`.
Pattern: G1 CONTRIBUTING.md:42-55. CPD1 also allows `refactor/`
(CPD1 CONTRIBUTING.md:45); add it only if the team wants it.

## 4. Commit messages (conventional commits)
Format: `type: active-voice description`. Types: feat, fix, docs, refactor,
test, chore. Active voice, present tense; the title states what the change
does. One artifact or one feature per PR. Commits inside the branch can be
messy; squash-merge erases them, the PR title is what survives.
Pattern: CPD1 CONTRIBUTING.md:51-66, G1 CONTRIBUTING.md:58-63.

## 5. Pull request and review protocol
1. Branch off a fresh main; push; open a PR against main with the template.
2. Get one approval from the path owner in CODEOWNERS. No self-approval.
3. Integration code (contracts/ touched, or both rentrack/ and dormcare/
   changed): one reviewer from each subgroup.
4. Carl merges, squash only, branch deleted after merge.
5. Pull main before starting anything new.
Pattern: G1 CONTRIBUTING.md:72-79, CPD1 CONTRIBUTING.md:103-114.

## 6. The contract is frozen
contracts/openapi.yaml and the Zod set change only through a dedicated PR that
names both subgroup reviewers and bumps the version. Never inside a feature PR.
Pattern: G1 CONTRIBUTING.md:26 (docs/contract row), master plan :103-110 and
freeze gate G2 (master plan:246-247).

## 7. Evidence rule
Done means I can see it: pushed commit, rendered diagram, DDL applied on a
clean PG16, seeds re-run, test output captured. Exit code 0 is not evidence;
the observed output is. Paste it in the PR.
Source: master plan:223.

## 8. Onboarding drill
Always branch off fresh main; never work on main; never `push --force`; never
commit node_modules/, .env, credentials, or large binaries; if conflicted or
lost, stop and ask instead of rewriting history.
Pattern: G1 CONTRIBUTING.md:82-84. Git-history rules also workspace
CLAUDE.md:74 (no reset --hard, no clean -fd, no force-push to main).

## 9. Line endings and file hygiene
.gitattributes enforces LF for all text on every platform. Do not fight it.
Do not commit editors, virtual environments, logs, temps, dumps, or memory
files. If your change list shows something unfamiliar, leave it uncommitted
and ask Carl.
Pattern: CPD1 CONTRIBUTING.md:117-122, G1 CONTRIBUTING.md:88-91.

## 10. Quick checklist for a typical contribution
1-9, same shape as CPD1 CONTRIBUTING.md:125-135 (pull main, branch, edit,
mirror any paired file, conventional commit, open PR, approval, squash-merge,
pull main).
```

Deliberate divergences from the precedents, so nobody thinks they were overlooked:

- No `CHANGELOG.md` line in the checklist. G1 requires one (`pull_request_template.md:19`, `CONTRIBUTING.md:78`); this project skips the CHANGELOG file in favor of git tags/releases (master plan `:154`).
- No review-bot step. CPD1 has the Jules bot (`CONTRIBUTING.md:108`) and G1 says "wait for the review bot" (`:76`); no bot configuration exists for this repo (not found). Leave the step out until a bot is actually added.
- No semantic document versioning section. That belongs to CPD1's manuscript (`CONTRIBUTING.md:24-32`), not to this repo; tags mark milestones instead (G1 `CONTRIBUTING.md:36-38`).
- No `CODE_OF_CONDUCT` file: a contributing line covers it (master plan `:154`).

### 3.5 `.gitignore` - full entry list

Merge of `CPD1/.gitignore:1-33` and `SPPQ/Projects/G1-OBE-Syllabus/.gitignore:1-48`, plus the Windows/OneDrive, dump, and memory-file requirements from master plan R2 (`:68`) and D3 (`:50`).

```
# Operating system files
Thumbs.db
Desktop.ini
ehthumbs.db
*.lnk
.DS_Store

# Office lock files (OneDrive/Windows sync noise)
~$*

# Editors and IDEs
.vscode/
.idea/
*.swp
*~

# Node and Bun
node_modules/
dist/
build/
coverage/
.vite/
.cache/
*.local

# Python (reference tooling only)
__pycache__/
*.py[cod]
*$py.class
.venv/
.pytest_cache/

# Secrets and local config (never commit)
.env
.env.*
!.env.example
*.pem
*.key

# Dumps and database artifacts (never commit)
backups/
*.dump
*.pgdump
*.sql.gz
*.db
*.db-wal
*.db-shm
pgdata/

# Local logs and temporary caches
*.log
.temp/
.tmp/

# Agent and memory files (never inside this repo: workspace AGENTS.md:69)
AGENTS.md
MEMORY.md
JOURNAL.md
.agents/
**/.agents/

# Obsidian workspace config
.obsidian/
```

Why each block is here:

- `Thumbs.db`, `Desktop.ini`, `.DS_Store`: `CPD1/.gitignore:1-4`.
- `node_modules/`, `dist/`, `build/`, `coverage/`, `.vite/`, `*.local`: `G1 .gitignore:6-12`. `dist/` covers `rentrack/api/dist`, `rentrack/web/dist`, and their DORMCARE twins at any depth.
- `.env`, `.env.*`, `*.pem`, `*.key`: `G1 .gitignore:21-25`.
- **`.env.*` would also swallow `.env.example`, which R2 requires to be committed (`:68`). The `!.env.example` line after it is mandatory, not decoration.** This is a live defect in the G1 pattern (its `.env.*` at `:23` has no negation, which is why G1 has no `.env.example` file).
- Dumps: master plan R2 says "dumps" explicitly (`:68`); `backups/` is the dump folder the DevOps plan writes into and already marks gitignored (`16-DevOps-Deploy.md:35`). `*.db*` follows `G1 .gitignore:32-35`.
- `pgdata/`: the DevOps plan forbids running a live PG data directory inside OneDrive at all (`:43`); ignoring it stops an accidental `initdb` in the repo from ever being staged.
- `MEMORY.md`, `JOURNAL.md`, `AGENTS.md`, `.agents/`: `CPD1/.gitignore:22-27` and workspace `AGENTS.md:69`.
- OneDrive itself has no gitignore pattern. What gitignores do is keep sync churn (build output, dumps, env files) out of the sync set and out of the diff; the rest of the OneDrive handling is section 6.

### 3.6 `.gitattributes` - LF

Verbatim precedent, `SPPQ/Projects/G1-OBE-Syllabus/.gitattributes:1-4`:

```
# LF endings enforced for all text files on every platform.
* text=auto eol=lf
# SQLite databases are rebuilt cross-platform and never byte-identical.
*.db binary
```

Extended for this stack, because the DevOps plan requires LF specifically for `*.ts`, `*.sql`, `*.yaml`, `*.md` and states why: CRLF breaks Drizzle checksums and OpenAPI diffs (`16-DevOps-Deploy.md:43`):

```
# LF endings enforced for all text files on every platform.
* text=auto eol=lf

# Explicit for the formats whose line endings break tooling
# (Drizzle migration checksums, OpenAPI diffs): 16-DevOps-Deploy.md:43
*.ts text eol=lf
*.tsx text eol=lf
*.sql text eol=lf
*.yaml text eol=lf
*.yml text eol=lf
*.md text eol=lf
*.json text eol=lf
*.csv text eol=lf
*.dbml text eol=lf

# Binary
*.db binary
*.sqlite binary
*.pdf binary
*.png binary
*.jpg binary
*.docx binary
*.xlsx binary
*.pptx binary
*.zip binary
```

`.svg` is deliberately left as text so diagram diffs stay readable (master plan `:198` requires committed SVG renders with diffable sources).

### 3.7 `.env.example` - key list

Format precedent: `ALERTO/ALERTO-Codebase/gateway/.env.example:1-33` (header comment "NEVER commit a real .env", one commented block per variable, dev-local placeholder values, `openssl rand -hex 32` shown for generated values).

Naming authority and its conflict:

- Master plan O1 (`:132`) names `DATABASE_URL` (pooled), an UNPOOLED variant for migrations, and `TEST_DATABASE_URL`.
- Project docs name `DATABASE_URL_DIRECT` for migrations/batch seeds and forbid migrating over pooled (`16-DevOps-Deploy.md:19`; `11-Migrations-and-Seeds.md:11,31`).
- `DATABASE_URL_UNPOOLED` appears nowhere in `DBMS/` (searched 2026-10-02): not found.
- `TEST_DATABASE_URL` appears nowhere in `DBMS/` except the master plan: not found. The testing plan instead says "disposable PG16 schema" (`15-Testing-Plan.md:13`).

Decision needed at G1 (one line, one commit): pick `DATABASE_URL_UNPOOLED` or `DATABASE_URL_DIRECT`, then update the DevOps and Migrations docs in the same commit. The skeleton below uses the master plan's names and flags the alias.

```env
# RENTRACK + DORMCARE environment template. Copy to .env and adjust.
# NEVER commit a real .env. Values below are dev-local placeholders only.
# Format precedent: ALERTO-Codebase/gateway/.env.example

# ---------------------------------------------------------------- database
# Pooled string: app and demo traffic only, never migrations.
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/rentrack?sslmode=disable

# Unpooled/direct string: migrations, batch seeds, verify, pg_dump only.
# ALIAS DECISION PENDING (G1): project docs call this DATABASE_URL_DIRECT
# (16-DevOps-Deploy.md:19, 11-Migrations-and-Seeds.md:11,31).
DATABASE_URL_UNPOOLED=postgresql://postgres:postgres@127.0.0.1:5432/rentrack?sslmode=disable

# Dedicated test database for the Vitest + real PG16 suite.
# Source: master plan O1 (:132). Not referenced in the 18 RENTRACK docs.
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/rentrack_test?sslmode=disable

# ---------------------------------------------------------------- sessions
# 32 bytes minimum, random per environment; rotate if screen-shared
# (16-DevOps-Deploy.md:19). Generate: openssl rand -hex 32
SESSION_SECRET=replace-with-32-byte-random-hex

# ------------------------------------------------- service auth (HMAC-SHA256)
# Per-service secret, 5-minute skew, key id slot for rotation
# (05-API-Contract.md:23, 18-Merge-Readiness.md:25, 09-Data-Dictionary.md:156).
DORMCARE_HMAC_SECRET=replace-with-shared-hmac-secret
DORMCARE_HMAC_KEY_ID=kid-active-1
DORMCARE_BASE_URL=http://127.0.0.1:3001

# PROPOSED, not found in the source docs: the symmetric names the DORMCARE
# side needs to verify RENTRACK's outbound requests. Confirm at G2 (contract
# freeze) and add to both .env.example and the integration rules doc.
# RENTRACK_HMAC_SECRET=replace-with-shared-hmac-secret
# RENTRACK_HMAC_KEY_ID=kid-active-1
# RENTRACK_BASE_URL=http://127.0.0.1:3000

# ---------------------------------------------------------------- runtime
PORT=3000
NODE_ENV=development
OUTBOX_POLL_MS=2000
OUTBOX_BATCH=20
OUTBOX_MAX_ATTEMPTS=8

# ------------------------------------------- web build-time (VITE_ is public)
# Anything named VITE_ is baked into the bundle: never a secret, never a
# DATABASE_URL* (16-DevOps-Deploy.md:19).
VITE_API_BASE_URL=http://127.0.0.1:3000
VITE_DEMO_UNIT=1205
```

Everything above with a source citation is safe to commit. The commented `RENTRACK_*` block is the only invented material and it is explicitly labeled.

`.env` itself stays out of git (section 3.5). The defense machine carries its own `.env`, never shared (`16-DevOps-Deploy.md:17`).

### 3.8 `.github/pull_request_template.md` - text

Adapted from the workspace's only PR template, `SPPQ/Projects/G1-OBE-Syllabus/.github/pull_request_template.md:1-20`, with traceability and evidence fields the master plan requires (requirement IDs `:211`, evidence rule `:223`).

```markdown
## Problem

What is wrong or missing, in one or two sentences.

## Solution

What this PR changes, in one or two sentences.

## Traceability

- Requirement ID: FR-NNN / NFR-XXX-NNN / UC-NN / TC-NNN (or `none` for chore)
- RTM impact: new row / updated row / no change
- Subsystem: rentrack / dormcare / contracts / docs
- Contract impact: none / `contracts/openapi.yaml` touched (needs both subgroup reviewers)
- Docs updated: yes / no (which file)

## Verification (done means I can see it)

Paste the observed output: test run, SQL result with row counts, rendered
diagram link, DDL applied on a clean PG16. Exit code 0 is not evidence.

## Checklist

- [ ] Branch is fresh from `main` and named `feat/`, `fix/`, `docs/`, or `test/`
- [ ] PR title follows conventional commits
- [ ] One approval from the path owner in `CODEOWNERS` (no self-approval)
- [ ] Integration PR: one reviewer from each subgroup
- [ ] No `.env`, `node_modules/`, dumps, or memory files in the diff
- [ ] Ready for squash-merge, branch deleted after merge
```

Note the absent CHANGELOG item, explained in section 3.4.

### 3.9 Issue templates - three, plus config

No precedent exists in the workspace (not found), so these are written fresh in GitHub's issue-form YAML format. Placement: `.github/ISSUE_TEMPLATE/`.

**`.github/ISSUE_TEMPLATE/bug_report.yml`**

```yaml
name: Bug report
description: Something is broken in a subsystem, the contract, or the docs.
title: "fix: "
labels: ["bug"]
body:
  - type: dropdown
    id: subsystem
    attributes:
      label: Subsystem
      options: [rentrack, dormcare, contracts, docs, repo-setup]
    validations: { required: true }
  - type: textarea
    id: what-happened
    attributes:
      label: What happened
      description: Exact steps, exact input, exact expected result.
    validations: { required: true }
  - type: textarea
    id: observed
    attributes:
      label: Observed output
      description: Paste the real output (SQL result, test output, screenshot).
    validations: { required: true }
  - type: input
    id: requirement
    attributes:
      label: Requirement ID affected
      placeholder: FR-007 or none
  - type: dropdown
    id: severity
    attributes:
      label: Severity
      options: [S1 blocker, S2 high, S3 medium, S4 low]
    validations: { required: true }
```

Severity scale taken from the testing plan (`15-Testing-Plan.md:25-27`), so bug triage lands in the vocabulary the exit criteria already use.

**`.github/ISSUE_TEMPLATE/feature_request.yml`**

```yaml
name: Feature request
description: New or changed behavior. Scope changes go through the change log first.
title: "feat: "
labels: ["enhancement"]
body:
  - type: dropdown
    id: subsystem
    attributes:
      label: Subsystem
      options: [rentrack, dormcare, contracts, docs]
    validations: { required: true }
  - type: textarea
    id: problem
    attributes:
      label: Problem
    validations: { required: true }
  - type: textarea
    id: proposal
    attributes:
      label: Proposed behavior
      description: Acceptance criteria in plain sentences.
    validations: { required: true }
  - type: input
    id: requirement
    attributes:
      label: Requirement ID (or new)
      placeholder: FR-012 or new
  - type: dropdown
    id: moscow
    attributes:
      label: MoSCoW priority
      options: [Must, Should, Could, Won't]
  - type: checkboxes
    id: scope
    attributes:
      label: Scope check
      options:
        - label: This swaps something out of scope (nothing enters scope without a swap)
```

MoSCoW and the swap rule come from the scope-freeze method (master plan `:55`, `:241`, change-log rule `:79`).

**`.github/ISSUE_TEMPLATE/task.yml`**

```yaml
name: Task
description: Work item with an owner and a due date: docs, review, evidence, setup.
title: "chore: "
labels: ["documentation"]
body:
  - type: input
    id: owner
    attributes:
      label: Owner (GitHub handle)
    validations: { required: true }
  - type: input
    id: due
    attributes:
      label: Due date (YYYY-MM-DD)
      placeholder: "2026-10-05"
  - type: dropdown
    id: deliverable
    attributes:
      label: Deliverable ID (if any)
      options: [R1, R2, R3, P1-P6, Q1-Q3, D1-D8, C1-C4, A1-A3, T1-T3, O1-O2, X1, X2, none]
  - type: textarea
    id: done
    attributes:
      label: Definition of done
      description: What observable result closes this task.
    validations: { required: true }
```

**`.github/ISSUE_TEMPLATE/config.yml`**

```yaml
blank_issues_enabled: true
contact_links:
  - name: Contract change
    url: https://github.com/cikeyz/RENTRACK-DORMCARE/blob/main/contracts/openapi.yaml
    about: Never open a feature issue for a contract edit. Contract changes are their own PR with both subgroup reviewers.
```

The URL embeds the D2 name; update it if the repo is renamed.

### 3.10 `CODEOWNERS` - path rules for the two subgroups

Format and comment style from `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS:1-11`, catch-all from `:48`, the QA-owns-no-path note from `:50-54`.

```
# CODEOWNERS - one writer per folder, review routing by path.
#
# Subgroup membership: DBMS/Project/GROUP-LIST.md:6-7 (Groups 4 and 5, eight
# members). Handle verification: all eight resolved as GitHub users on
# 2026-10-02; the same handles were verified against the SPPQ-OBE-Syllabus
# collaborator list on 2026-09-28 (SPPQ CODEOWNERS:6-9).
#
# Format: /path/ @handle
# Precedent layout: SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS

# --- RENTRACK subsystem (Group 4) ------------------------------------------
/rentrack/          @cikeyz @renceeyy @zeyniel @AlfonsoPaulo

# --- DORMCARE subsystem (Group 5) -----------------------------------------
/dormcare/          @Martina22O @vinxbee @jalandonimark @leonardmanglicmot

# --- Integration contract (single owner: two subgroups must not drift) -----
/contracts/         @cikeyz

# --- QA and evidence -------------------------------------------------------
/docs/04-qa/        @AlfonsoPaulo

# --- Repo governance -------------------------------------------------------
/.github/           @cikeyz
/CODEOWNERS         @cikeyz
/CONTRIBUTING.md    @cikeyz
/LICENSE.md         @cikeyz

# Everything else (docs authored jointly until the P3 RACI lands).
*                   @cikeyz
```

Basis per rule, so each line is checkable:

- Subgroup paths and their member lists: master plan `:40` (Group 4 Alferez, Ortiz, Patanao, Paulo; Group 5 Espina, Gonzaga, Jalandoni, Manglicmot).
- `contracts/` single owner: risk RK3 mitigation "one owner for contracts" (master plan `:284`).
- `/docs/04-qa/` owned by Alfonso Paulo: he is the QA lead in the workspace precedent (`SPPQ CODEOWNERS:50`) and the QA sign-off role in `docs/roles.md:61` ("Alfonso Leon Paulo | QA lead, acceptance") and `docs/roles.md:98` ("Alfonso Paulo signs each screen against the PRD's acceptance criteria").
- Catch-all `* @cikeyz`: `SPPQ CODEOWNERS:48`.
- Everything under `docs/00-pm`, `docs/01-requirements`, `docs/02-data`, `docs/03-architecture`, `docs/05-ops`, `docs/06-presentations`, `docs/decisions` falls to the catch-all on purpose: the real per-path owners come from the P3 RACI (master plan `:77`), which does not exist yet. Re-derive CODEOWNERS when P3 lands rather than guessing today.

Mechanics to state in CONTRIBUTING: CODEOWNERS is what makes "one writer per folder" routable instead of tribal (`docs/roles.md:66`: "One owner per path, so review routing is unambiguous"). Enforcement, meaning "approval from a code owner is mandatory", requires the branch-protection rule in section 4.4; without it, CODEOWNERS is a review-routing convention only.

### 3.11 `docs/` skeleton

For Phase 0 (master plan `:234`):

1. Create every folder in the section 3.0 tree.
2. `docs/README.md`: a deliverable map table, one row per ID from the master plan catalog (R1-R3, P1-P6, Q1-Q3, D1-D8, C1-C4, A1-A3, T1-T3, O1-O2, X1-X2), with columns ID, artifact, path, status. Status starts as `not started` or `in progress`; nothing is marked done without evidence (`:299`).
3. `.gitkeep` in each empty folder.

Do not copy the 18 RENTRACK docs into the repo (`:187`). Do not create `MEMORY.md` or `JOURNAL.md` anywhere inside the repo (workspace `AGENTS.md:69`, `.gitignore` covers them anyway).

### 3.12 Labels - eight

The ten default GitHub labels are created automatically with the repo. Observed on `cikeyz/SPPQ-OBE-Syllabus` on 2026-10-02: `bug`, `accessibility`, `documentation`, `duplicate`, `enhancement`, `good first issue`, `help wanted`, `invalid`, `question`, `wontfix`. None of the existing repos has a single custom label (not found).

Eight project labels, chosen to route work by subsystem and by gate, not to duplicate the defaults:

| Label | Color | Description |
|---|---|---|
| `rentrack` | `00599C` | Group 4 subsystem: occupancy, billing, statements |
| `dormcare` | `7b1113` | Group 5 subsystem: assets, damage, maintenance |
| `contract` | `ca8a04` | Cross-system REST contract change (both subgroups review) |
| `data` | `336791` | ERD, schema, migrations, seeds, verify SQL |
| `blocked` | `d73a4a` | Waiting on a decision gate (D-series) or the prof |
| `qa` | `22c55e` | Tests, evidence packs, UAT |
| `decision` | `6f42c1` | Needs an ADR entry in docs/decisions/ |
| `security` | `b60205` | Auth, HMAC, secrets, RA 10173 items |

Create them (flags verified via `gh label create --help`):

```powershell
$Repo = "cikeyz/RENTRACK-DORMCARE"
gh label create rentrack  --repo $Repo --color 00599C --description "Group 4 subsystem: occupancy, billing, statements"
gh label create dormcare  --repo $Repo --color 7b1113 --description "Group 5 subsystem: assets, damage, maintenance"
gh label create contract  --repo $Repo --color ca8a04 --description "Cross-system REST contract change (both subgroups review)"
gh label create data      --repo $Repo --color 336791 --description "ERD, schema, migrations, seeds, verify SQL"
gh label create blocked   --repo $Repo --color d73a4a --description "Waiting on a decision gate (D-series) or the prof"
gh label create qa        --repo $Repo --color 22c55e --description "Tests, evidence packs, UAT"
gh label create decision  --repo $Repo --color 6f42c1 --description "Needs an ADR entry in docs/decisions/"
gh label create security  --repo $Repo --color b60205 --description "Auth, HMAC, secrets, RA 10173 items"
```

Verify with `gh label list --repo $Repo --limit 50` and count 18 (10 default + 8 new).

### 3.13 Milestones - six

One per gate from master plan section 6 (`:229-259`). Only G0 has a known date; D6 (course deadline) is still open (`:53`, `:261`), so the rest are created without `due_on`.

| Milestone | Due | Gate criterion (source) |
|---|---|---|
| `G0 - Oct 3 re-presentation` | 2026-10-03 | Successful re-presentation (`:229-236`) |
| `G1 - Scope and schema freeze` | open | MoSCoW pass with 60 percent Must ceiling, Won't list written (`:238-242`) |
| `G2 - Contracts frozen` | open | Migrations + seeds green on clean PG16, Zod + stub reviewed by both subgroups (`:244-247`) |
| `G3 - Integration proven` | open | Contract tests pass, live-switch checklist done (`:253`) |
| `G4 - Demo freeze` | open | UAT evidence captured, known bugs triaged, demo seeds stable (`:253`) |
| `G5 - Submission` | open, set from D6 | O2 manual, X2 deck, release tag `v1.0` (`:257-259`) |

```powershell
$Repo = "cikeyz/RENTRACK-DORMCARE"
gh api -X POST "repos/$Repo/milestones" -f title="G0 - Oct 3 re-presentation" -f due_on="2026-10-03T00:00:00Z" -f description="Gate G0: successful re-presentation. Phase 0 scope: ERD v1, damage flow, repo skeleton, charter/PRD v0.5."
gh api -X POST "repos/$Repo/milestones" -f title="G1 - Scope and schema freeze" -f description="Gate G1: MoSCoW pass with 60 percent Must ceiling, Won't list written, merged ERD + data dictionary reviewed line by line."
gh api -X POST "repos/$Repo/milestones" -f title="G2 - Contracts frozen"      -f description="Gate G2: migrations and seeds green on clean PG16, Zod + stub reviewed by both subgroups, contract frozen."
gh api -X POST "repos/$Repo/milestones" -f title="G3 - Integration proven"     -f description="Gate G3: contract tests pass, live-switch checklist executed with captured output."
gh api -X POST "repos/$Repo/milestones" -f title="G4 - Demo freeze"            -f description="Gate G4: UAT evidence captured, known bugs triaged, demo seeds stable."
gh api -X POST "repos/$Repo/milestones" -f title="G5 - Submission"             -f description="Gate G5: user manual, defense deck, release tag v1.0. Due date pending D6."
```

Verify: `gh api "repos/$Repo/milestones" --jq '.[] | {title, due_on, open: .open_issues}'` should return six rows.

### 3.14 Project board - columns

Board definition is fixed by R1: Backlog, Ready, In Progress, In Review, Done (master plan `:67`).

Precedent limitation: no project board exists on any workspace repo to copy (not found; `gh project list --owner cikeyz` fails, see below), so this is a new artifact.

Two route options:

1. **Web (recommended, no token scope changes).**
   - Open `https://github.com/cikeyz/RENTRACK-DORMCARE` > Projects tab > New project > Table.
   - Title: `RENTRACK-DORMCARE`.
   - The default `Status` field already ships with Backlog / Todo / In Progress / Done. Rename `Todo` to `Ready` and add `In Review` between `In Progress` and `Done`, so the final order is exactly Backlog > Ready > In Progress > In Review > Done.
   - Add the two optional views: `By subsystem` (group by a `Subsystem` single-select with values rentrack / dormcare / contracts / docs) and `By milestone` (group by Milestone, one column per G0-G5).
   - Seed one card per Phase 0 deliverable from R1-R3 and X1.

2. **CLI (needs a token scope refresh first).** Observed failure on 2026-10-02: `gh project list --owner cikeyz` returns `error: your authentication token is missing required scopes [read:project]`. Creating needs the `project` scope, so the first run is interactive and is Carl's to approve:

```powershell
gh auth refresh -h github.com -s project   # browser opens, Carl approves
$proj = gh project create --owner cikeyz --title "RENTRACK-DORMCARE" --format json | ConvertFrom-Json
$proj.url
# Then set the Status field options in the web UI: gh exposes field reads
# (gh project field-list <number> --owner cikeyz) but renaming/adding options
# is more reliable in the browser.
```

Do not treat a failed `gh project` call as a missing board: check the web URL first.

---

## 4. Settings checklist

Run against `$Repo = "cikeyz/RENTRACK-DORMCARE"` after section 2. Every item is either a verified command or a web step with the reason written down.

### 4.1 Merge behavior: squash only, delete branch

R1 requires squash-merge only (`:67`); the PR flow in `:222` says squash merge, delete branch. Precedent gap: `gh repo edit` exposes only `--enable-*` flags, no `--disable-*` (verified in `gh repo edit --help`), so turning merge-commit and rebase off needs the REST PATCH.

```powershell
$Repo = "cikeyz/RENTRACK-DORMCARE"
# gh -F does magic type conversion to JSON types (verified in `gh help api`),
# so false arrives as a JSON boolean, not the string "false".
gh api -X PATCH "repos/$Repo" `
  -F allow_squash_merge=true `
  -F allow_merge_commit=false `
  -F allow_rebase_merge=false `
  -F delete_branch_on_merge=true `
  --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge, default_branch}'
```

Expected: `true, false, false, true, "main"`. Precedent state to improve on: `SPPQ-OBE-Syllabus` has all three merge styles enabled and `delete_branch_on_merge: false` (probed 2026-10-02), while its CONTRIBUTING still mandates squash-only (`CONTRIBUTING.md:77`) - the setting does not currently enforce the documented rule there.

Also set: `gh repo edit $Repo --default-branch main` (flag verified), and `gh repo edit $Repo --enable-issues --enable-projects` (both flags verified; both are already true on the G1 precedent, probed `has_issues: true`, `has_projects: true`).

### 4.2 Dependabot

Docs say the feature set is not paywalled: "Dependabot security updates is available for the following repositories: All repositories on GitHub" (GitHub Docs, About Dependabot security updates, Free/Pro/Team version).

Steps:

1. **Enable the alerts toggle.** Web: Settings > Code security and analysis > Dependency graph > Dependabot alerts > Enable, then Dependabot security updates > Enable.
   CLI equivalent, documented endpoint (`PUT /repos/{owner}/{repo}/vulnerability-alerts` enables dependency alerts and the dependency graph; `GET` on the same path checks):
   ```powershell
   gh api -X PUT "repos/$Repo/vulnerability-alerts"   # expect 204
   gh api "repos/$Repo/vulnerability-alerts"          # expect 204 when enabled
   ```
   Neither command was executed in this session (both mutate repository state, and this runbook only writes one file). For reference, both existing repos currently report `Vulnerability alerts are disabled (HTTP 404)` on that GET, so this will be the first time the toggle is turned on for a `cikeyz` repo.
2. **Add `.github/dependabot.yml`** for version updates (the file is not what turns security updates on; settings do that):

```yaml
version: 2
updates:
  - package-ecosystem: "bun"
    directory: "/rentrack"
    schedule: { interval: "weekly" }
    open-pull-requests-limit: 5
    labels: ["rentrack", "chore"]
  - package-ecosystem: "bun"
    directory: "/dormcare"
    schedule: { interval: "weekly" }
    open-pull-requests-limit: 5
    labels: ["dormcare", "chore"]
```

Note: `package-ecosystem` value `bun` support must be confirmed against GitHub's supported-ecosystems list at execution time; if it is not listed, use `npm` (Bun reads `package.json` the same way). This is a "verify before claiming" item, not a claim. Frequency stays weekly so the eight-member team is not buried in PRs, and the freeze rule (`16-DevOps-Deploy.md:27`: no version bumps within 48h of defense) still applies.

### 4.3 Secret scanning on a private repo: expect a paywall, carry the compensating controls

Stance of record: "secret-scanning (paid for private; compensated by .gitignore + one-time key grep)" (master plan `:154`).

Attempt it anyway and record the real answer rather than trusting the note:

```powershell
gh repo edit $Repo --enable-secret-scanning                      # flag verified in gh repo edit --help
gh repo edit $Repo --enable-secret-scanning-push-protection      # requires the above first
```

If GitHub returns an upgrade/403 response, that confirms the master plan note and nothing is lost. Supporting signal: `security_and_analysis` is `null` on both existing private repos (probed), which is what an account without those features looks like.

Compensating controls, which run regardless:

1. `.gitignore` blocks `.env`, `.env.*`, `*.pem`, `*.key` (section 3.5), and `!.env.example` keeps the template committed.
2. One-time key grep before the first push and again before the defense:
   ```powershell
   git grep -I -nE "(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|postgres(ql)?://[^:]+:[^@]+@)"
   ```
   Expected output: no matches. A match is a stop-the-line finding, not a commit.
3. Secrets never move into files, logs, commits, or reports (workspace `CLAUDE.md:77`); never store them in memory files (workspace `AGENTS.md:66`).

### 4.4 Branch protection: attempt, and if unavailable, the convention rule

Documented constraint: "Protected branches are available in public repositories with GitHub Free ... also available in public and private repositories with GitHub Pro, GitHub Team, GitHub Enterprise Cloud" (GitHub Docs, About protected branches). The master plan therefore plans a convention instead of protection: "branch-protection workarounds (not available on free private repos; convention instead)" (`:154`), risk RK5 "No branch protection on free private repos; a bad push breaks main" (`:284`), and the PR flow note "No direct pushes to main by convention (branch protection unavailable on free private repos)" (`:222`).

Contradictory evidence, reported rather than resolved: on 2026-10-02 `cikeyz/SPPQ-OBE-Syllabus` (private, `private: true`) returned a live classic branch protection rule: `required_approving_review_count: 1`, `dismiss_stale_reviews: true`, `require_code_owner_reviews: false`, `required_conversation_resolution: true`, `enforce_admins: false`. `CPD1-ALERTO`, `ALERTO-Manuscript`, and `ALERTO-Codebase` all returned `Branch not protected (HTTP 404)`. The account tier could not be determined (`gh api user` returns `plan: null`; the billing endpoints need the `user` scope, which the current token lacks). So: at least one private repo on this account accepted a protection rule recently, and the docs still say private repos need a paid plan. Do not resolve this by assumption. Run the attempt, record the response, and take whichever path the response dictates.

**Attempt (only if Carl approves the setting change):**

```powershell
@'
{
  "required_status_checks": null,
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "dismiss_stale_reviews": true,
    "require_last_push_approval": false
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true
}
'@ | gh api -X PUT "repos/$Repo/branches/main/protection" --input -
```

This payload was not executed (it mutates repository settings, out of scope for a file-writing task). `--input -` with a JSON body is used deliberately: `gh` bracket-key field syntax (`-F 'a[b]=1'`) is unverified here, because a probe that mixes any `-f`/`-F` flag into a GET on the protection endpoint returns 404 regardless of key shape (tested with both a plain key and a bracket key on 2026-10-02). The web path is equivalent and unambiguous: Settings > Branches > Add branch protection rule, Branch name pattern `main`, Require a pull request before merging, Required approving reviews: 1, Dismiss stale pull request approvals, Require conversation resolution before merging, Do not allow force pushes, Do not allow deletions.

**Fallback if GitHub asks for an upgrade: the convention rule.** Put this text in `CONTRIBUTING.md` section 5 (it is the enforcement substitute, so it must live where members read the PR flow):

1. Nobody pushes to `main` directly. Nobody. Including the repo admin.
2. Every change lands through a PR with one approval from the path owner in `CODEOWNERS`.
3. Integration code (contract touched, or both subsystems changed) needs one reviewer from each subgroup.
4. Squash merge only, then delete the branch. Carl merges (G1 `CONTRIBUTING.md:77`).
5. `main` stays clean seed at all times: only reviewed migrations and seeds merge, never rehearse dirty on main (`16-DevOps-Deploy.md:15`).
6. If a direct push happens: revert it through a PR, log the event, and never rewrite history - no `reset --hard`, no `clean -fd`, no force-push to `main` (workspace `CLAUDE.md:74`).

Record the outcome of the attempt (protection active, or fallback active) in `DBMS/JOURNAL.md` in the same turn as setup, because it changes how much the team can rely on GitHub vs on each other.

### 4.5 Remaining settings, one line each

- Visibility: private, confirmed via `gh api repos/$Repo --jq .private` (D7, `:54`).
- Wikis: leave off (nothing in R1-R3 needs one); no source dictates this either way, so leave the default and do not enable.
- Discussions: off by default; not in R1-R3.
- Auto-merge: leave off. It needs required status checks, and there is no CI in R1-R3.
- Topics: `gh repo edit $Repo --add-topic dbms --add-topic postgresql --add-topic hono --add-topic drizzle` (optional; `--add-topic` verified in `gh repo edit --help`).
- GitHub Pages: off. The repo is private, and a public demo URL counts as patent-disclosure-relevant public disclosure per `LICENSE.md:64-68`.
- Template repo flag: off.

---

## 5. Collaborator invite workflow (8 members, Write, gated on Carl)

**Gate.** Invites do not run without Carl's explicit go: D7 is `[CARL]` (`:54`), workspace `AGENTS.md:114` records invites as gated, and nothing outward-facing is sent without approval (`CLAUDE.md:76`). Invites are outward-facing: they email eight people.

**Role.** Write for all eight. On a personal-account private repo there is no read-only collaborator to grant: GitHub Docs, "Permission levels for a personal account repository", states "In a private repository, repository owners can only grant write access to collaborators. Collaborators can't have read-only access to repositories owned by a personal account." That is why D2 notes prof read-only access would require a free GitHub Organization (`:49`). Prof access stays optional and only if asked (D7 `:54`, OQ-E `:309`).

**Handle status (probed 2026-10-02).** All eight resolve as GitHub users, and all eight are already collaborators on `cikeyz/SPPQ-OBE-Syllabus`, so the handles are proven to work with invitations, not merely guessable:

| # | Member | Group | Handle | Live check |
|---|---|---|---|---|
| 1 | Carl Kristian Ortiz | 4 | `cikeyz` | owner, no invite needed |
| 2 | Rey Lawrence Alferez | 4 | `renceeyy` | user exists, name `Rey Lawrence Alferez` |
| 3 | Xian Zheniel Asha Patanao | 4 | `zeyniel` | user exists, blank profile name |
| 4 | Alfonso Leon A. Paulo | 4 | `AlfonsoPaulo` | user exists, name `Alfonso` |
| 5 | Ma. Kristina M. Espina | 5 | `Martina22O` | user exists, blank profile name |
| 6 | Vince Harvey P. Gonzaga | 5 | `vinxbee` | user exists, name `Vince Harvey Gonzaga` |
| 7 | Mark I. Jalandoni | 5 | `jalandonimark` | user exists, blank profile name |
| 8 | Leonard D. Manglicmot | 5 | `leonardmanglicmot` | user exists, blank profile name |

Historical cross-check: `SPPQ CODEOWNERS:6-9` documents the same verification exercise on 2026-09-28 against the SPPQ collaborator list, including the three blank-profile accounts.

**Steps, in order:**

```powershell
$Repo = "cikeyz/RENTRACK-DORMCARE"
# 1. Carl says go. No command runs before that.
# 2. Invite the seven others (Carl is the owner).
foreach ($u in @('renceeyy','zeyniel','AlfonsoPaulo','Martina22O','vinxbee','jalandonimark','leonardmanglicmot')) {
  gh api -X PUT "repos/$Repo/collaborators/$u" -f permission=write --jq '{login: .user.login, role: .role, state: .state}'
}
# 3. Confirm state. Pending invitations are NOT in /collaborators until accepted.
gh api "repos/$Repo/collaborators"          --jq '.[].login'    # accepted members
gh api "repos/$Repo/invitations"            --jq '.[] | {login: .invitee.login, role: .permissions, state: .state}'  # outstanding
```

Expected: seven rows from step 2 with `role: write`; step 3's first call grows from `cikeyz` to eight logins as people accept. `gh api` PUT collaborator and the token's `repo` scope were confirmed sufficient for the equivalent SPPQ setup (that repo shows 12 collaborators, probed), but the PUT itself was not executed here.

**Timing recommendation:** send the invites after the first push (section 2.5) so the email lands on a repo that renders a README, and pair the invite with the team sync message already queued as master-plan action 2 (`:318`).

**If someone must be removed:** `gh api -X DELETE "repos/$Repo/collaborators/<login>"` - only on Carl's instruction, and never as cleanup side effect.

---

## 6. Windows / OneDrive mitigations

Primary source: `16-DevOps-Deploy.md:43` (section 10, OneDrive/Windows mitigations), plus D3's reconciliation of location choice (`:50`) and risk RK4 (`:283`).

| # | Mitigation | Source | How it lands in this runbook |
|---|---|---|---|
| 1 | Keep sync churn out of the repo: exclude `node_modules/`, `dist/`, `backups/`, `.env` | `16-DevOps-Deploy.md:43`, D3 `:50` | section 3.5 `.gitignore` |
| 2 | LF for `*.ts`, `*.sql`, `*.yaml`, `*.md`; CRLF breaks Drizzle checksums and OpenAPI diffs | `16-DevOps-Deploy.md:43` | section 3.6 `.gitattributes` |
| 3 | Never run a live PostgreSQL data directory inside OneDrive | `16-DevOps-Deploy.md:43` | `pgdata/` in `.gitignore` (3.5) + this rule in `docs/05-ops/deployment-runbook.md` when O1 is authored |
| 4 | Short root path; Windows long paths on; max 3-level nesting for seeds/fixtures | `16-DevOps-Deploy.md:43` | probed: `LongPathsEnabled = 1` already on; still run `git config --local core.longpaths true` in the new repo (probed: currently unset). The chosen root is 7 levels deep under `D:\OneDrive\Documents\University\4th-Year\1st-Sem\`, which is the D3 tradeoff for memory continuity (`:50`) |
| 5 | Fixed ports: PG 5432, api 3000, preview 4173; kill the prior process instead of re-porting | `16-DevOps-Deploy.md:43` | `.env.example` defaults (3.7) + runbook section |
| 6 | Antivirus/watch slowness: `vite build --no-cache` once, then restore | `16-DevOps-Deploy.md:43` | note in `docs/05-ops/deployment-runbook.md` |
| 7 | No global installs on the defense machine; lockfile + `bunx`/`node` only | `16-DevOps-Deploy.md:43` | CONTRIBUTING onboarding drill (3.4) |
| 8 | EPERM/EBUSY on rename during normal work: retry once, then report; during deletes/bulk moves never force, skip and list | `CLAUDE.md:117` | agent operating rule, no file change |
| 9 | Check for a nested repo before any recursive script | workspace `AGENTS.md:27` | section 2.3 (Option B nests three) |
| 10 | Alternative if OneDrive friction wins: host the repo outside OneDrive (example in the source: `C:\dev\rentrack`) | `16-DevOps-Deploy.md:43` | only with Carl's call, because D3 deliberately chose in-OneDrive for memory continuity (`:50`) |

Not in any source, offered as suggestions and labeled as such:

- Before `bun install` or a full build, pause OneDrive sync from the tray for the duration; this is the standard cure for EPERM on `node_modules` and is not documented in this workspace.
- `git config --local core.fsmonitor true` can cut `git status` latency on a synced tree; untested here, so do not add it without a before/after measurement.

After the first push, confirm nothing OneDrive-related leaked:

```powershell
git ls-files | Select-String -Pattern 'node_modules|(^|/)dist/|\.env$|MEMORY\.md|JOURNAL\.md|AGENTS\.md|Thumbs\.db'
# expected: no output
git ls-files --eol | Select-String -Pattern 'i/crlf'
# expected: no output (all text files index as i/lf or i/none)
```

---

## 7. Verification checklist - proof the repo is ready

Adapted from the master plan's Definition of Done for the repo: "remote exists, first commits pushed, all 8 invited, README renders, templates present, board seeded. Observed via the GitHub UI, not assumed" (`:295`), and "Every done claim includes: artifact inspected, command run, observed output, verification level" (`:299`).

Run top to bottom. Record the observed value next to each item.

### 7.1 Remote and history

| # | Check | Command | Expected observation |
|---|---|---|---|
| V1 | Remote exists | `git -C $RepoDir remote -v` | `origin git@github.com:cikeyz/<name>.git` fetch and push |
| V2 | Private | `gh api repos/cikeyz/<name> --jq '{private, visibility}'` | `true` and `"private"` |
| V3 | Default branch | `gh api repos/cikeyz/<name> --jq .default_branch` | `main` |
| V4 | First commit pushed | `gh api repos/cikeyz/<name>/commits/main --jq '.sha'` vs `git -C $RepoDir rev-parse HEAD` | the two SHAs are identical |
| V5 | Clean tree | `git -C $RepoDir status --porcelain` | empty output |

### 7.2 Files present and correct

| # | Check | Command | Expected observation |
|---|---|---|---|
| V6 | README renders | `gh api repos/cikeyz/<name>/readme --jq .name` then open the repo URL | `README.md` returned; the rendered page shows title block, Contents, structure tree, both subgroup tables |
| V7 | Foundation files exist | `gh api repos/cikeyz/<name>/contents/ --jq '.[].name'` | `README.md`, `LICENSE.md`, `CONTRIBUTING.md`, `.gitignore`, `.gitattributes`, `.env.example`, `CODEOWNERS`, `docs`, `contracts`, `rentrack`, `dormcare`, `scripts` |
| V8 | PR template | `gh api repos/cikeyz/<name>/contents/.github/pull_request_template.md --jq .name` | returns the file |
| V9 | Three issue templates | `gh api repos/cikeyz/<name>/contents/.github/ISSUE_TEMPLATE --jq '.[].name'` | `bug_report.yml`, `feature_request.yml`, `task.yml`, `config.yml` |
| V10 | Open the Issues > New issue UI | browser | all three templates are listed by name with their descriptions |
| V11 | `.gitignore` actually ignores | `git -C $RepoDir check-ignore -v .env node_modules MEMORY.md backups/x.dump` | four matching rules, one per path |
| V12 | `.env.example` is tracked (negation works) | `git -C $RepoDir ls-files .env.example` | `.env.example` listed |
| V13 | Nothing forbidden is tracked | `git -C $RepoDir ls-files \| Select-String 'node_modules\|\.env$\|MEMORY\.md\|JOURNAL\.md\|AGENTS\.md'` | no output |
| V14 | No CRLF in the index | `git -C $RepoDir ls-files --eol \| Select-String 'i/crlf'` | no output |
| V15 | License file | `gh api repos/cikeyz/<name>/contents/LICENSE.md --jq .name` | present (GitHub's license badge will read `NOASSERTION`, same as G1) |
| V16 | CODEOWNERS path rules | read `.github`/root `CODEOWNERS` on GitHub | the file appears in the repo root; paths resolve (GitHub shows no "invalid owner" markers for the eight handles) |

### 7.3 Collaboration kit

| # | Check | Command | Expected observation |
|---|---|---|---|
| V17 | Eight labels | `gh label list --repo cikeyz/<name> --limit 50` | 18 rows: 10 default + 8 new |
| V18 | Six milestones | `gh api repos/cikeyz/<name>/milestones --jq '.[].title'` | G0 through G5 |
| V19 | G0 due date | `gh api repos/cikeyz/<name>/milestones --jq '.[] \| select(.title\|startswith("G0")) \| .due_on'` | `2026-10-03T00:00:00Z` |
| V20 | Board columns | open the project URL | columns in order Backlog, Ready, In Progress, In Review, Done; at least the R1-R3 seed cards present |
| V21 | Collaborators | `gh api repos/cikeyz/<name>/collaborators --jq '.[].login'` | 8 logins, all Write (gated: only after Carl's go, section 5) |
| V22 | Outstanding invites | `gh api repos/cikeyz/<name>/invitations --jq '.[].invitee.login'` | the not-yet-accepted subset, or empty |

### 7.4 Settings

| # | Check | Command | Expected observation |
|---|---|---|---|
| V23 | Squash only | `gh api repos/cikeyz/<name> --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge}'` | `true, false, false, true` |
| V24 | Dependabot alerts | `gh api repos/cikeyz/<name>/vulnerability-alerts` | HTTP 204 (enabled); a 404 means step 4.2 was skipped |
| V25 | Secret scanning attempt recorded | `gh repo edit <name> --enable-secret-scanning` output | either enabled, or the recorded upgrade/403 message; either outcome is acceptable as long as it is written down (section 4.3) |
| V26 | Branch protection or convention | `gh api repos/cikeyz/<name>/branches/main/protection` | either a rule body (protection active) or `Branch not protected`; if the latter, `CONTRIBUTING.md` section 5 must contain the six-line convention rule (section 4.4) |
| V27 | Issues and projects on | `gh api repos/cikeyz/<name> --jq '{has_issues, has_projects}'` | `true, true` |

### 7.5 Behavioral smoke test (the only test that proves the convention works)

| # | Check | Command | Expected observation |
|---|---|---|---|
| V28 | A test branch and PR flow end to end | `git checkout -b docs/verify-r13; git commit --allow-empty -m "docs: verify PR flow"; git push -u origin docs/verify-r13` then open a PR, approve, squash-merge, delete branch | PR opens with the template's sections pre-filled; merge button offers squash only; branch disappears after merge |
| V29 | main still clean after the merge | `git checkout main; git pull; git log --oneline -3` | one new squash commit on main, history linear |

V28 must be run once before the team is told the repo is live. It is the difference between "settings look right" and "the flow works".

### 7.6 Same-turn housekeeping (workspace rules, not repo rules)

- Update `DBMS/MEMORY.md`: repo name, URL, topology option chosen, protection vs convention outcome, invite status (state change, same turn, workspace `AGENTS.md:53`).
- Append one line to `DBMS/JOURNAL.md` with the repo URL as evidence pointer (`:54-56`).
- Update the root `KANBAN.html` dbms-repo card in the same turn (`:58`, `:124`).

---

## 8. Open items and not-found register

| Item | Status | Owner |
|---|---|---|
| D1 topology (A vs B) | recommendation A, not yet approved | team + Carl (`:48`) |
| D2 repo name, owner account | proposal `RENTRACK-DORMCARE` on `cikeyz`; every command parameterized | Carl (`:49`) |
| D3 physical location | proposal `DBMS/Project/04-Joint-Project/`; conflicts with `16-DevOps-Deploy.md:43` "outside OneDrive" option | Carl (`:50`) |
| D6 deadline + rubric | unknown, only G0 can be dated | Carl, at Oct 3 (`:53`) |
| D7 invites | gated, workflow ready | Carl (`:54`) |
| `DATABASE_URL_UNPOOLED` vs `DATABASE_URL_DIRECT` | naming conflict between master plan O1 and project docs; resolve at G1 in one commit | team (sources: `:132`, `16-DevOps-Deploy.md:19`, `11-Migrations-and-Seeds.md:11,31`) |
| `TEST_DATABASE_URL` | named only in the master plan; no project doc references it | team (G1) |
| DORMCARE-side env names (`RENTRACK_BASE_URL`, `RENTRACK_HMAC_SECRET`, key ids) | not found in any source; proposed in `.env.example` as comments | team at G2 (`:247`) |
| Issue templates precedent | not found in workspace; written fresh in section 3.9 | - |
| `dependabot.yml` precedent | not found in workspace; written fresh in section 4.2 | - |
| `bun` package-ecosystem support in Dependabot | unverified; fall back to `npm` if not listed | verify at execution |
| Branch protection availability on this account | contradictory evidence (section 4.4); account tier undeterminable with current token scopes | resolve by attempting the PUT with Carl's approval |
| Account plan tier (Free vs Pro) | not determinable: `gh api user` returns `plan: null`; billing endpoints need the `user` scope | do not guess; the section 4.4 attempt settles what matters |
| CODEOWNERS owners for `docs/00-pm`, `01`, `02`, `03`, `05`, `06`, `decisions` | deferred to the P3 RACI (`:77`) | team, Phase 1 |
| Prof read-only access | needs a free GitHub Organization on a personal account | Carl, if the prof asks (`:49`, `:309`) |

---

## 9. Evidence log for this session (what was actually run, 2026-10-02)

Read-only probes, all executed before writing this file:

- `gh --version`, `gh auth status` -> 2.98.0, logged in as `cikeyz`, scopes `admin:public_key, gist, read:org, repo`, protocol ssh.
- `ssh -T git@github.com` -> authenticated as `cikeyz`.
- `git --version` -> 2.55.0.windows.3; `git config --global init.defaultBranch|core.autocrlf|core.longpaths` -> all unset; registry `LongPathsEnabled` = 1.
- `gh api repos/cikeyz/SPPQ-OBE-Syllabus` -> private, main, all three merge styles on, `delete_branch_on_merge: false`, `has_issues: true`, `has_projects: true`, `security_and_analysis: null`.
- `gh api .../branches/main/protection` on four repos -> rule present on `SPPQ-OBE-Syllabus` (1 approval, dismiss stale, conversation resolution on, code-owner reviews off, enforce_admins off); `Branch not protected` on `CPD1-ALERTO`, `ALERTO-Manuscript`, `ALERTO-Codebase`.
- `gh label list --repo cikeyz/SPPQ-OBE-Syllabus` -> 10 default labels only, no custom labels.
- `gh api .../milestones` on `SPPQ-OBE-Syllabus` and `CPD1-ALERTO` -> empty.
- `gh api repos/cikeyz/<both>/vulnerability-alerts` -> `Vulnerability alerts are disabled (HTTP 404)`.
- `gh api users/<handle>` for all eight handles -> all exist; four return display names.
- `gh api repos/cikeyz/SPPQ-OBE-Syllabus/collaborators` -> 12 logins including all eight project handles.
- `gh project list --owner cikeyz` -> `missing required scopes [read:project]`.
- `gh repo create --help`, `gh label create --help`, `gh project create --help`, `gh repo edit --help`, `gh help api` -> flag lists quoted in sections 2, 3.12, 3.14, 4.1.
- Mixed `-f`/`-F` with a GET on the protection endpoint -> 404 for plain and bracket keys alike (why section 4.4 uses `--input -`).
- Workspace searches: `*.md` recurse for `TEST_DATABASE_URL|DATABASE_URL_UNPOOLED|DATABASE_URL_DIRECT|HMAC_SECRET`; recurse for issue templates, `dependabot.yml`, `CODEOWNERS`, PR templates; `.env.example` recursion -> results as listed in section 0.
- `gh api user` -> `plan: null`; billing endpoints -> need `user` scope, so tier unknown.

Not run, by scope: any mutating command (repo create, settings PATCH, protection PUT, labels, milestones, invites, project create). Those commands are written out for execution on Carl's go.

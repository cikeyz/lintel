# Work Packages: Repo Foundation + PM Foundation (R1-R3, P1-P6)

File: `03-wp-pm-foundation.md` in `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/`
Parent plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (catalog section 3 lines 63-80; phases section 6 lines 227-261; next actions section 11 lines 315-321).
Companion: `14-phase0-runbook.md` in this folder (the Oct 3 sprint, which executes the Phase 0 slice of R1-R3).
Status: DRAFT, written Fri 2026-10-02. Nothing in this file is built yet.
Scope: the repository foundation (R1, R2, R3) and the project-management baseline (P1-P6) for the merged RENTRACK + DORMCARE project, broken into work packages a single owner can run.

---

## 0. How to read this file

- One block per work package: R1, R2, R3, P1, P2, P3, P4, P5, P6.
- Every block carries the same fields: identity line, definition of ready, exact section list with per-section content and source inputs, suggested owner, effort, dependencies, acceptance check, evidence to capture, definition of done, gate references.
- Effort unit: 1 unit = one half-day of focused work by one person (roughly 3-4 hours). Estimates are derived by this writer from the artifact scope. No effort estimate exists on file for these work packages: not found. Treat all estimates as planning numbers to confirm at the team sync.
- Owner tags: G4 = Group 4 (Alferez, Ortiz, Patanao, Paulo), G5 = Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot), shared = both groups. Names in parentheses are sourced candidates; an unsourced candidate is flagged.
- Sources: inline citations use `path:line` against workspace files. Claims without a line number are this writer's proposal and are marked as such.
- Missing evidence: wherever a required input does not exist in the workspace, the text says "not found" instead of guessing.
- The master plan fixes the "Must contain" list for every deliverable (R1-R3 at `MASTER-PLAN.md:67-69`, P1-P6 at `MASTER-PLAN.md:75-80`). This file mirrors those lists exactly and adds structure below them; it does not narrow them.
- Short forms: `MASTER-PLAN.md` = `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`; `14-phase0-runbook.md` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/14-phase0-runbook.md`; `Joint-Concept` = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`; `17-Schedule-Risks.md` = `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md`; `18-Merge-Readiness.md` = `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md`.

---

## 1. Global constraints that bind every work package

- Writing and repo conventions: no em dashes, no emoji in repo docs; kebab-case filenames; zero-padded numeric prefixes where order matters. Source: `MASTER-PLAN.md:219-220`.
- Conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`) and branch prefixes (`feat/`, `fix/`, `docs/`). Source: `MASTER-PLAN.md:221`; operating precedent `CPD1/CONTRIBUTING.md:36-65`.
- PR flow: branch -> PR -> minimum 1 reviewer (cross-subgroup for integration code) -> squash merge -> delete branch. No direct pushes to main by convention, because branch protection is unavailable on free private repos. Source: `MASTER-PLAN.md:222` and `:154`; working precedent `SPPQ/Projects/G1-OBE-Syllabus/CONTRIBUTING.md:72-78`.
- One writer per folder at a time (OneDrive lock avoidance), interim RENTRACK mapping: Alferez `01-db` + `05-seeds`, Ortiz `02-contracts`, Patanao `03-api`, Paulo `04-web`. Source: `17-Schedule-Risks.md:7`. The merged-repo mapping is re-expressed against the tree in `MASTER-PLAN.md:163-184` once D4 (entity cut) and P2/P3 land.
- "Done means I can see it": pushed commit, rendered diagram, DDL applied on clean PG16, seeds re-run, captured test output; exit code 0 is not evidence. Source: `MASTER-PLAN.md:223` and `:293-299`.
- No fabrication: every claim in a deliverable traces to a file, the IM, or a cited source. Source: `MASTER-PLAN.md:269`.
- Carl's gates: nothing sent outward, no invites, no public docs without his explicit go. Source: `MASTER-PLAN.md:271`.
- Memory and board: DBMS MEMORY + JOURNAL updated in the same turn as work; KANBAN cards updated when deliverable status changes. Source: `MASTER-PLAN.md:272`. Relevant cards now: `dbms-repo` open (`KANBAN.html:596-598`), `dbms-erd-merged` and `dbms-oct3-present` open (`KANBAN.html:588-595`), `dbms-plan` in progress (`KANBAN.html:585-587`).
- Agent artifact versions live in `_archives/versions/v{N}.md` with `_archives/VERSION-LOG.md`; newest version never overwrites an old one; canonical file gets the consolidated form plus a Review Log. Source: `DBMS/.agents/skills/dbms-activity/SKILL.md:17-29` and `:40-49`. The master plan adopts the same lifecycle (`MASTER-PLAN.md:267`).
- Evidence convention (T3, leaned on by every WP below): every executed check captures the output (SQL result, test report, screenshot pair), saved under `docs/04-qa/evidence/` or run logs. Source: `MASTER-PLAN.md:126`. For PM artifacts this file proposes `docs/00-pm/evidence/`; that path is a proposal, not a fixed format.

## 2. Gate legend (referenced by every work package)

Fixed by master plan section 6; do not renumber.

- G0 - successful re-presentation, Phase 0, Sat 2026-10-03. Source: `MASTER-PLAN.md:229`.
- G1 - scope + schema freeze, Phase 1, week of Oct 5. Source: `MASTER-PLAN.md:238`.
- G2 - contracts frozen, Phase 2, week of Oct 12. Source: `MASTER-PLAN.md:244`.
- G3 - integration proven, Phase 4, week of Nov 2. Source: `MASTER-PLAN.md:253`.
- G4 - demo freeze, Phase 4, week of Nov 2. Source: `MASTER-PLAN.md:253`.
- G5 - submission, Phase 5, submission week. Source: `MASTER-PLAN.md:257`.

Calendar anchoring is pending D6 (course deadline not on file; `MASTER-PLAN.md:261`, OQ-A `:305`). Every date-bearing artifact below is provisional until D6 is answered at Oct 3.

---

## 3. R1 - GitHub repo + settings

Identity: Phase P0/P1, Tier 1. Owner tag: G4 (Carl, repo owner per `14-phase0-runbook.md:48`). Effort: 1.5 units.

### Definition of ready

- D1, D2, D3, D7 decided or defaults accepted (one private repo; name + owner; physical location; visibility + invites). Source: `MASTER-PLAN.md:48-50,54`.
- Carl's explicit go to create the repo. Source: `MASTER-PLAN.md:320` item 4 ("Agent, on Carl's go"), `:271`.
- Target local path exists or can be created: `DBMS/Project/04-Joint-Project/` pending D3. Source: `MASTER-PLAN.md:50,161`.
- GitHub account and 2FA available to the creator; RK4 (OneDrive + git friction) known and mitigated. Source: `MASTER-PLAN.md:283`. Not found: any record of create rights beyond the `cikeyz` owner precedent (`MASTER-PLAN.md:49`).

### Exact configuration list (what must exist)

1. Repo record
   - Must contain: repository name (D2 proposal `RENTRACK-DORMCARE`; PascalCase precedent `CPD1-ALERTO`, `SPPQ-OBE-Syllabus`), owner account, private visibility, one-line description, default branch `main`, README shown on the repo home.
   - Source inputs: `MASTER-PLAN.md:49-50,54,67`; `ALERTO/README.md:20` (pushed repos are private).
2. Access and invites
   - Must contain: all 8 members invited with Write role, on Carl's go only; prof access optional and only if she asks; note that a personal private repo cannot grant read-only collaborator access, so a free GitHub Organization is required for read-only access.
   - Source inputs: `MASTER-PLAN.md:49,54`; OQ-E `:309`; invite gating `ALERTO/README.md:20`.
   - Flag: D7 says Write (`MASTER-PLAN.md:54`); the ALERTO precedent used Read (`ALERTO/README.md:20`). Follow D7 unless Carl changes it; record the choice.
3. Merge settings
   - Must contain: squash merge only; auto-delete branch on merge if the setting exists; written note that branch protection is unavailable, so protection is by convention only.
   - Source inputs: `MASTER-PLAN.md:67,154,222,284`.
4. Labels
   - Must contain: the label set installed and visible. The set is specified and implemented in R3 (catalog lists labels in both rows, `MASTER-PLAN.md:67` and `:69`; keep one implementation, R3, and one acceptance check so the rows do not diverge).
5. Milestones
   - Must contain: milestone names seeded from P2 (G0-G5 at minimum); dates filled once D6 confirms the deadline. Source: `MASTER-PLAN.md:229-259`; P2 below.
6. Projects board
   - Must contain: columns exactly `Backlog > Ready > In Progress > In Review > Done`. Source: `MASTER-PLAN.md:67`.
   - Must contain: cards seeded from the live DBMS board state (`KANBAN.html:582-598`), so the first board view is real. Source: `MASTER-PLAN.md:321` item 5 ("seed the board").
7. Security settings
   - Must contain: Dependabot security updates on. Source: `MASTER-PLAN.md:67`.
   - Explicit non-action: secret scanning is paid for private repos and is deliberately compensated by `.gitignore` plus a one-time key grep. Source: `MASTER-PLAN.md:154`.
8. Agent-context pointer (flagged; beyond the fixed catalog)
   - Must contain: a repo-local `AGENTS.md` pointer kept out of git via `.git/info/exclude`; MEMORY/JOURNAL never committed. Source: `MASTER-PLAN.md:188`; gitignore precedent `CPD1/.gitignore:22-27`.
9. Verification record
   - Must contain: the observable checks in Evidence below, with dates.

### Suggested owner

- G4 (Carl), as repo creator and gatekeeper; Group 5 is informed and invited, not an owner. Creation happens only on Carl's explicit go (`MASTER-PLAN.md:320`; `:271`).

### Effort

- 1.5 units: 0.5 creation + first push, 0.5 settings (merge/security/board/milestones), 0.5 verification + evidence.

### Dependencies

- Blocks: R2, R3, every P work package (P files live inside the repo), all builds.
- Blocked by: only D1-D3, D7, and Carl's go; no technical blockers.
- Related: RK4 mitigation (exclusions, LF, no live PG data dir in OneDrive, retry-once rule; `MASTER-PLAN.md:283`).

### Acceptance check

- The repo URL loads and the GitHub UI shows: private visibility, squash-only merge configuration, Dependabot updates on, the 5 board columns in exact order, the R3 label set, seeded milestones.
- Collaborator list matches the 8 members (`MASTER-PLAN.md:40`; `DBMS/Project/GROUP-LIST.md:6-7`), or shows invite states.
- First commit holds the R2 foundation files; `git remote -v` resolves; a fresh clone succeeds.
- Phase 0 minimum before the Oct 3 class window: repo exists, README renders, docs skeleton present, board seeded (`MASTER-PLAN.md:234`); fallback REPO-MVP allowed if approval slips (`14-phase0-runbook.md:86`).

### Evidence to capture

- Screenshots: repo home (private, README rendered), Settings merge options, Security Dependabot, Projects board columns, label list, milestone list, collaborator list.
- Terminal output: `git remote -v`, `git log --oneline -1` (first commit SHA), fresh `git clone` into a temp path.
- Collaborator verification method precedent: the SPPQ CODEOWNERS header documents an API check of the collaborator list (`SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS:6-9`); reuse it and record the date.
- Save under `docs/00-pm/evidence/r1-repo/` (proposed path; general rule T3 at `MASTER-PLAN.md:126`).

### Definition of done

- Mirror of `MASTER-PLAN.md:295`: remote exists, first commits pushed, all 8 invited, README renders, templates present, board seeded; observed via the GitHub UI, not assumed.
- Phase 0 slice: runbook repo-ready state (`14-phase0-runbook.md:48`).

### Gate references

- G0: repo visible in the Oct 3 presentation, or the pre-committed fallback (`MASTER-PLAN.md:234`; `14-phase0-runbook.md:86`).
- G1: full settings + board + milestones verified; evidence attached to the Phase 1 close.

---

## 4. R2 - Foundation files

Identity: Phase P0/P1, Tier 1. Owner tag: shared, single writer (candidate: Carl as repo owner; G5 reviews team list, license author list, DORMCARE naming). Effort: 2 units.

### Definition of ready

- R1 done, or the target path and repo name frozen (files can be drafted first but land only in the repo).
- D2 name decision (rename allowed after Oct 3 if the merged product gets a name; `MASTER-PLAN.md:49`).
- The repo tree from `MASTER-PLAN.md:163-184` accepted as the structure section source.
- Single writer named; one-writer-per-folder rule applies (`17-Schedule-Risks.md:7`).

### Exact file and section list

#### README.md (repo root)

Fixed section list from `MASTER-PLAN.md:68`: title block, status, overview, structure, team, links.

1. Title block
   - Must contain: H1 merged project name (currently `RENTRACK-DORMCARE`), one-line description of the combined ecosystem, course line (CMPE 401 DBMS, BSCpE 4-6, PUP Manila).
   - Source inputs: `SPPQ/Projects/G1-OBE-Syllabus/README.md:1-6`; `CPD1/README.md:1-7`; name `MASTER-PLAN.md:49`.
2. Status
   - Must contain: current stage and date; honest "in progress" wording, never presented as finished (`MASTER-PLAN.md:234`).
   - Source inputs: `CPD1/README.md:10` (status blockquote precedent); `SPPQ/Projects/G1-OBE-Syllabus/README.md:25` (status badge precedent; badges optional, no emoji per `MASTER-PLAN.md:219`).
3. Overview
   - Must contain: the problem in one paragraph (shared condo student units, variable occupancy, manual tracking fails) and the two-system answer (RENTRACK = occupancy + billing; DORMCARE = condition + damage + maintenance; REST only).
   - Source inputs: `Joint-Concept:17-27`; `Joint-Concept:280-286`.
4. Structure
   - Must contain: the repo tree exactly as decided in `MASTER-PLAN.md:163-184` (`docs/00-pm/`, `docs/01-requirements/`, `docs/02-data/`, `docs/03-architecture/`, `docs/04-qa/`, `docs/05-ops/`, `docs/06-presentations/`, `decisions/`, `contracts/`, `rentrack/`, `dormcare/`, `scripts/`); note the three historical folders stay outside the repo as the record.
   - Source inputs: `MASTER-PLAN.md:161-189`; SPPQ structure precedent `SPPQ/Projects/G1-OBE-Syllabus/README.md:113-149`.
5. Team
   - Must contain: all 8 members, group labels, and the fact that Carl leads and merges.
   - Source inputs: `MASTER-PLAN.md:40`; `DBMS/Project/README.md:9-10`; `DBMS/Project/GROUP-LIST.md:6-7`; merge-role precedent `SPPQ/Projects/G1-OBE-Syllabus/README.md:162`.
6. Links
   - Must contain: `CONTRIBUTING.md`, `LICENSE.md`, `docs/00-pm/`, `contracts/openapi.yaml` once it exists. Group-facing: no agent vocabulary, no private planning pointers.
   - Source inputs: `SPPQ/Projects/G1-OBE-Syllabus/README.md:42-44,151-158`; `MASTER-PLAN.md:271`.

Optional: Contents nav and shields badges (`SPPQ/Projects/G1-OBE-Syllabus/README.md:8-30,34-44`); A1-A6 acceptance table (`01-PRD.md:46-53`). Optional because the fixed list does not require them.

#### LICENSE.md (repo root)

Fixed requirement: restricted academic, all rights reserved, precedent. Source: `MASTER-PLAN.md:68`. Ready-to-adapt precedent: `SPPQ/Projects/G1-OBE-Syllabus/LICENSE.md:1-134`.

1. Title + copyright line: all 8 authors by full name (`DBMS/Project/GROUP-LIST.md:6-7`), year 2026, "All rights reserved." Source: `SPPQ/LICENSE.md:3-7`.
2. The Work: source code, schemas, migrations, API specs, docs, diagrams, demo materials. Source: `SPPQ/LICENSE.md:15-21`.
3. Ownership and Status: R.A. 8293 automatic copyright; unpublished academic work; PUP Memorandum Order No. 031, s. 2013 co-ownership clause. Source: `SPPQ/LICENSE.md:23-35`.
4. Grant of Limited Permission: view/clone/modify for project members, course faculty, panel evaluators only. Source: `SPPQ/LICENSE.md:37-47`.
5. Restrictions: no redistribution, no derivative distribution, no commercial use, no public disclosure outside official submissions, no reuse in other courses, no notice removal. Source: `SPPQ/LICENSE.md:49-68`. Decision for Carl: the patent-disclosure paragraph (`:63-68`) is hardware/IP oriented; keep, trim, or reword for a software-only project.
6. Remaining clauses: reservation of rights, contributions, third-party materials, termination, no warranty, governing law, contact = Carl Kristian R. Ortiz. Source: `SPPQ/LICENSE.md:70-134`.
   - Note: no DBMS license file exists anywhere in `DBMS/`: not found. This is an adaptation, not a copy of a DBMS artifact.

#### CONTRIBUTING.md (repo root)

Fixed requirement: branches, commits, PR flow, one-writer-per-folder. Source: `MASTER-PLAN.md:68`.

1. Title + scope note: applies to all 8 members; group-facing source of truth; tell Carl if it contradicts reality. Source: `CPD1/CONTRIBUTING.md:1-5`; `SPPQ/CONTRIBUTING.md:1-5`.
2. Repository map: one row per path with rules; the one-writer-per-folder rule and current owners. Source: `MASTER-PLAN.md:163-184`; `CPD1/CONTRIBUTING.md:9-20`; `SPPQ/CONTRIBUTING.md:20-33`; `17-Schedule-Risks.md:7`.
3. Branching: never commit directly to main; prefixes `feat/`, `fix/`, `docs/`, `refactor/`; one branch per task, short-lived. Source: `CPD1/CONTRIBUTING.md:36-47`; `SPPQ/CONTRIBUTING.md:42-54`; `MASTER-PLAN.md:222`.
4. Commits and PR titles: Conventional Commits types; active voice, present tense; title states what the change does. Source: `CPD1/CONTRIBUTING.md:51-65`; `SPPQ/CONTRIBUTING.md:58-62`; `MASTER-PLAN.md:221`.
5. PR and review flow: branch -> PR -> 1 reviewer minimum -> cross-subgroup for integration code -> squash -> delete -> pull main; no self-approval; convention replaces unavailable branch protection. Source: `MASTER-PLAN.md:222,154`; `SPPQ/CONTRIBUTING.md:72-78`; `CPD1/CONTRIBUTING.md:103-113`.
6. Contract and schema change rules: contract changes only via the contracts owner and with a re-freeze, never inside a feature PR; schema changes only via ordered migrations; scope changes only via P5. Source: `MASTER-PLAN.md:244`; `18-Merge-Readiness.md:19`; `17-Schedule-Risks.md:23`; adapted traceability precedent `SPPQ/CONTRIBUTING.md:66-68`.
7. Evidence and DoD rule: "done means I can see it"; each check captures output; reference the QA evidence convention. Source: `MASTER-PLAN.md:223,293-299`; `dbms-activity/SKILL.md:62-64`.
8. Line endings and hygiene: LF via `.gitattributes`; no build artifacts, `node_modules/`, `.env`, dumps; OneDrive lock retry-once rule. Source: `MASTER-PLAN.md:50,283`; `CPD1/CONTRIBUTING.md:117-121`; `SPPQ/CONTRIBUTING.md:88-91`.
9. Onboarding drill + quick checklist: the 6-9 step first-contribution checklist. Source: `CPD1/CONTRIBUTING.md:125-135`; `SPPQ/CONTRIBUTING.md:82-84`.
10. Code of conduct line: one line on expected conduct (a full CODE_OF_CONDUCT is deliberately skipped). Source: `MASTER-PLAN.md:154`.

#### .gitignore (repo root)

Fixed requirement: Node/Bun + Windows + env + dumps. Source: `MASTER-PLAN.md:68`. Mirrors `SPPQ/.gitignore:1-48` and `CPD1/.gitignore:1-33`.

1. OS files: `Thumbs.db`, `Desktop.ini`, `.DS_Store`.
2. Node/Bun: `node_modules/`, `dist/`, `build/`, `coverage/`, `.vite/`, `*.local`; commit lockfiles (reproducibility anchor, `17-Schedule-Risks.md:35`).
3. Secrets/env: `.env`, `.env.*`, `*.pem`, `*.key`; never a real value.
4. Logs/temp: `*.log`, `.temp/`, `.tmp/`.
5. DB dumps/data: `*.dump`, `*.sql.gz`; note that the live PostgreSQL data directory must never live inside OneDrive. Source: `MASTER-PLAN.md:50`.
6. Agent/memory: `.agents/`, `**/.agents/`, `AGENTS.md`, `MEMORY.md`, `JOURNAL.md`. Source: `MASTER-PLAN.md:188`; `CPD1/.gitignore:22-27`.
7. Editors + Obsidian: `.vscode/`, `.idea/`, `*.swp`, `.obsidian/`.
   - Source inputs: `SPPQ/.gitignore:1-48`; `CPD1/.gitignore:1-33`.

#### .gitattributes (repo root)

- Must contain: `* text=auto eol=lf` plus binary markers for real binary formats (SPPQ marks `*.db binary`; mark dump files if carried).
- Source inputs: `SPPQ/.gitattributes:1-4`; `MASTER-PLAN.md:50,68`.

#### .env.example (repo root)

Fixed requirement: placeholders only. Source: `MASTER-PLAN.md:68`.

1. Database group: `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (migrations), `TEST_DATABASE_URL`. Source: `MASTER-PLAN.md:132`.
2. Service auth group: `DORMCARE_BASE_URL`, `DORMCARE_HMAC_SECRET`, a keyId slot. Source: `18-Merge-Readiness.md:25` (live-switch), `:17` (scopes).
3. App/session group: session secret + HTTP port placeholders. Variable names are not fixed anywhere on file: not found. Fill from C2/O1 before this file is called complete.
4. Rules: header comment stating no real values ever; every line placeholder or empty.

### Suggested owner

- Shared, one writer. Candidate: Carl (owns repo and merge role). G5 reviews team section, license author list, DORMCARE naming. One-writer rule source: `17-Schedule-Risks.md:7`.

### Effort

- 2 units: 1 for README + CONTRIBUTING, 0.5 for LICENSE + the small files, 0.5 for review + evidence checks.

### Dependencies

- Depends on R1 (repo) and D2 (name) + D3 (location).
- CONTRIBUTING's folder mapping depends on P3 (final ownership) and the D4-trimmed structure; a v1 mapping using `17-Schedule-Risks.md:7` ships in Phase 0 and is reconciled at G1.
- If D1 flips to Option B (three repos), this file splits per `MASTER-PLAN.md:189`: not expected; defaults recommend Option A.

### Acceptance check

- All six files exist at the repo root and are committed.
- README renders with all six fixed sections visible; no raw-markdown artifacts.
- CONTRIBUTING contains all four fixed topics as its own sections: branches, commits, PR flow, one-writer-per-folder (`MASTER-PLAN.md:68`).
- `.gitattributes` present; `git check-attr eol -- <text file>` reports `lf`.
- `.env.example` has no real secrets: a pattern scan for `password`, `secret=`, `key=`, credentialed connection strings returns only placeholders.
- LICENSE.md names all 8 members and keeps the PUP co-ownership clause.

### Evidence to capture

- Rendered README screenshot.
- `git check-ignore -v node_modules/ dist/ .env` output.
- `git check-attr` LF probe.
- `.env.example` grep proof (placeholders only).
- License author-count check (8 names).
- Save under `docs/00-pm/evidence/r2-foundation/` (proposed path).

### Definition of done

- Every fixed section present; every check observed; files pushed; README renders (repo DoD row, `MASTER-PLAN.md:295`).
- Phase 0 slice: README + docs skeleton pushed (`MASTER-PLAN.md:234`); full polish completes in the week of Oct 5.

### Gate references

- G0: README + docs skeleton visible at the presentation (`MASTER-PLAN.md:234`).
- G1: all six files complete; CONTRIBUTING folder mapping matches the G1-frozen structure.

---

## 5. R3 - Collaboration kit

Identity: Phase P0/P1, Tier 1. Owner tag: G4 (Carl) implements; G5 confirms handles and paths; shared use. Effort: 1.5 units.

### Definition of ready

- R1 done (templates can be drafted first but land in the repo).
- R2 CONTRIBUTING drafted; the PR checklist wording must match the review flow (`MASTER-PLAN.md:222`).
- GitHub handles for all 8 members available. Not found in any DBMS file. Candidates recoverable from `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS`: `@cikeyz` Carl (`:14`), `@zeyniel` Xian Patanao (`:21`), `@renceeyy` Rey Lawrence Alferez (`:23`), `@vinxbee` Vince Harvey P. Gonzaga (`:26`), `@Martina22O` Maria Espina (`:27`), `@jalandonimark` Mark I. Jalandoni (`:34`), `@leonardmanglicmot` Leonard D. Manglicmot (`:35`). `Alfonso Paulo` appears as the bare name `AlfonsoPaulo` at `:50` without the @ form. Every handle must be re-verified against the merged repo's collaborator list before CODEOWNERS is finalized; verification method precedent: the SPPQ header comment records an API check dated 2026-09-28 (`SPPQ/CODEOWNERS:6-11`).

### Exact file and section list

1. `.github/pull_request_template.md`
   - Must contain sections: Problem; Solution; Scope (files/paths touched); Traceability (requirement ID or `none` for chore; RTM impact new/updated/no change; docs updated); Checklist (peer approval from path owner, no self-approval; cross-subgroup reviewer for integration code; change-log entry when scope moves; evidence attached; squash-merge ready).
   - Source inputs: `SPPQ/Projects/G1-OBE-Syllabus/.github/pull_request_template.md:1-20` (Problem/Solution/Traceability/Checklist precedent); `MASTER-PLAN.md:222`; T3 evidence rule `:126`.
2. `.github/ISSUE_TEMPLATE/bug_report.md`
   - Must contain: summary; steps to reproduce; expected vs actual; environment (commit SHA, PG16 version, browser/runtime); evidence (output/screenshot); severity label suggestion.
   - Source inputs: no issue-template precedent exists in any workspace repo: not found. GitHub-standard minimal template proposed here.
3. `.github/ISSUE_TEMPLATE/feature_request.md`
   - Must contain: problem; proposed behavior; acceptance criteria with FR/NFR ID (schema from `MASTER-PLAN.md:211`); scope impact + swap note (P5); suggested owner.
   - Source inputs: `MASTER-PLAN.md:211`; P5 below; no file precedent: not found.
4. `.github/ISSUE_TEMPLATE/task.md`
   - Must contain: task statement; definition of done; owner; due date; related WBS ID (P2) and milestone/gate (G0-G5).
   - Source inputs: P2 and P3 below.
5. `.github/CODEOWNERS`
   - Fixed requirement: per-subgroup paths. Source: `MASTER-PLAN.md:69`.
   - Must contain: default owner `* @cikeyz`; per-path owners for `rentrack/` (G4), `dormcare/` (G5), `contracts/` (contracts owner, candidate Carl per `17-Schedule-Risks.md:7`), `docs/00-pm/` (Carl), `docs/decisions/` (Carl), and the rule that integration-touching paths request one reviewer from each subgroup.
   - Must contain: header comment recording the verification date and method (mirror `SPPQ/CODEOWNERS:1-11`).
   - Source inputs: `SPPQ/CODEOWNERS:12-48` (per-path format); handle candidates above; location `.github/CODEOWNERS` per `MASTER-PLAN.md:167`; enforcement limitation: CODEOWNERS requests reviewers but cannot block merges without branch protection (`MASTER-PLAN.md:154,284`); peer approval is convention (`SPPQ/CONTRIBUTING.md:74-76`).
   - Note: final paths depend on P3 and the frozen tree; the Phase 0 version uses interim paths and is reconciled at G1.
6. Labels (~8)
   - Fixed count: about 8. Source: `MASTER-PLAN.md:69`. No label taxonomy exists in any workspace repo: not found.
   - Proposal (confirm with P3): `bug`, `feature`, `task`, `docs`, `blocked`, `rentrack`, `dormcare`, `contracts`, each with a one-line purpose and a color.
   - Must contain: the label set created in the repo, with descriptions.
7. Optional: `.github/ISSUE_TEMPLATE/config.yml` to route blank issues; not required by the fixed list.

### Suggested owner

- G4 (Carl) creates all files and labels; G5 confirms member handles and owned paths. Shared usage after landing.

### Effort

- 1.5 units: 0.5 templates, 0.5 labels + CODEOWNERS draft, 0.5 handle verification + test-PR evidence.

### Dependencies

- Depends on R1 (settings, collaborator list), R2 CONTRIBUTING (flow wording), P3 (final path ownership), verified handles.
- Reconciliation at G1 against the frozen tree (`MASTER-PLAN.md:238-242`).

### Acceptance check

- Creating a new issue shows the 3 template choices; creating a PR shows the template body.
- CODEOWNERS parses without GitHub errors; test PRs touching `rentrack/` and `dormcare/` each request the correct reviewer(s) (open and close draft test PRs to observe without merging).
- The 8 labels exist with descriptions.
- No handle in CODEOWNERS is unverified at G1; the header records who verified and when.

### Evidence to capture

- Screenshots: issue template chooser, PR template preview, CODEOWNERS review requests on the test PRs, label list.
- A note recording each member's verified handle with the check date (mirror `SPPQ/CODEOWNERS:6-11`).
- Save under `docs/00-pm/evidence/r3-collaboration/` (proposed path).

### Definition of done

- Templates present and observable in the GitHub UI; labels visible; CODEOWNERS verified (repo DoD row, `MASTER-PLAN.md:295`).
- Phase 0 slice: templates + provisional CODEOWNERS + the label set exist (`MASTER-PLAN.md:234`).

### Gate references

- G0: part of the repo-visible slice at the presentation.
- G1: final CODEOWNERS paths + labels confirmed against the frozen scope and structure.

---

## 6. P1 - Project Charter

Identity: Phase P1, Tier 1, basis PMBOK-derived (`MASTER-PLAN.md:75`). File: `docs/00-pm/charter.md` (tree row `MASTER-PLAN.md:169`). Owner tag: shared (PM drafts, G5 reviews, sign-off all 8 + instructor noted). Effort: 2 units.

### Definition of ready

- R1 + R2 done (docs tree exists).
- D4, D5, D6 status known: entity cut direction, damage-integration reading, deadline/rubric. If D6 is open, draft with a provisional marker + OQ-A pointer. Source: `MASTER-PLAN.md:51-53,261,305`.
- P4 seeded, or at least the RK1-RK10 list available for the top-5 copy. Source: `MASTER-PLAN.md:276-289`.
- P2 milestone list available for the milestone summary; if not, use G0-G5 (`MASTER-PLAN.md:229-259`) and reconcile.

### Exact section list (mirror of the fixed list at `MASTER-PLAN.md:75`)

1. Purpose
   - Must contain: one paragraph; what the merged ecosystem is and what problem it solves; course context (CMPE 401, merged Group 4 + Group 5 project).
   - Source inputs: `Joint-Concept:280-286`; `Joint-Concept:17-27`; `DBMS/Project/README.md:5-11`.
2. Objectives + measurable success criteria
   - Must contain RENTRACK must-survive as measurable criteria: 1205 split exact (1100/1400/500), 5550 statement trace, zero-duplicate billing runs, capacity + overlap rejection, move-out restriction/clearance flow, SUM(allocations) = charge total. Source: `MASTER-PLAN.md:32`; `01-PRD.md:46-53`.
   - Must contain DORMCARE must-survive: asset/condition records, workflow `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`, 4-way classification, move-in baseline vs move-out comparison, recurring-maintenance detection (3+ reports, same asset+category, 6 months), preventive schedules. Source: `MASTER-PLAN.md:33`; `Joint-Concept:135-180`.
   - Must contain delivery criteria mapped to G1-G5 (documentation baseline, frozen contracts, integration proven, demo, submission). Source: `MASTER-PLAN.md:238-259`.
   - Flag: rubric/deadline unknown (D6, `MASTER-PLAN.md:53,261`); mark success criteria "provisional pending OQ-A" until answered.
3. In/out scope
   - Must contain the in-scope list from `Joint-Concept:238-252` (landlord/admin accounts, flexible unit/room/bed structures, occupancy history, recurring rent, utility allocation, payments/statements, asset + condition records, damage reporting + inspection, repair + preventive maintenance, verified-charge integration, restriction/clearance, dashboards, REST integration).
   - Must contain the out-of-scope list from `Joint-Concept:263-270` and `01-PRD.md:42-44` (no marketplace, no IoT/smart meters, no automatic legal fault, no fairness claims, no replacing condo admin/agreements, no unjustified AI, no shared DB).
   - Must contain the master plan's deliberately-skipped list as an explicit Won't reference (IEEE 830 SRS, market analysis, load testing, payment gateway, e-signature, RLS, native enums, universal sharing rule). Source: `MASTER-PLAN.md:150-155`.
   - Must contain MoSCoW framing: Must <= 60 percent of effort; Won't list written; freeze at G1. Source: `MASTER-PLAN.md:55,241`.
4. Deliverables per subgroup
   - Must contain: RENTRACK subsystem (B1) and DORMCARE subsystem (B2) scope; shared contract package (C1-C4); shared docs. Source: `MASTER-PLAN.md:144-148`.
   - Must contain: merged-doc ownership split pending OQ-F for DORMCARE-side authoring. Source: `MASTER-PLAN.md:288,310`.
5. Milestone summary
   - Must contain: the G0-G5 table with dates/windows, entry and exit one-liners, owner. Source: `MASTER-PLAN.md:229-259`.
6. Roles + authority
   - Must contain: Carl as PM/leader and merge authority; subgroup leads; scope moves need instructor/Carl; internal corrections are the PM's. Source: `MASTER-PLAN.md:271,320`; format precedent `ALERTO/ALERTO-PM/Project-Charter.md:44-46`; detail deferred to P3.
7. Stakeholders
   - Must contain: Engr. Florinda Hortal Oquindo (course instructor, acceptance authority on the merge), the 8 members, PUP Manila. Source: `DBMS/MEMORY.md:33`; `MASTER-PLAN.md:13-18`.
8. Top risks
   - Must contain: top 5 risks copied by ID from P4 (RK1-RK10 seeded). Source: `MASTER-PLAN.md:276-289`; canonical text lives in P4.
9. Sign-off line
   - Must contain: sign-off table (role, name, signature, date) covering the PM, both subgroup leads, instructor (noted). Format: `ALERTO/ALERTO-PM/Project-Charter.md:48-53`.

### Suggested owner

- Shared. Draft: Carl (PM). Review: G5 lead checks every DORMCARE claim against `Group-5-DORMCARE-Proposal.md`; G4 lead checks A1-A6 wording. Sign-off: all 8; instructor noted.

### Effort

- 2 units: 1 drafting, 0.5 two-subgroup review, 0.5 sign-off + final commit.

### Dependencies

- Depends on R1/R2, D4/D5/D6, P4 seeds, P2 milestone list.
- Blocks: P2 (deliverables per subgroup feed the WBS), P3 (authority rows), P5 (scope baseline reference).

### Acceptance check

- All nine fixed sections present in order; no section empty.
- Every success criterion is measurable and traces to a source line (A1-A6, DORMCARE list, or a G-gate).
- In/out scope matches `Joint-Concept:236-270` with no unsourced additions.
- Sign-off table names every signer; status says draft until signatures land.
- Both subgroup leads have a review note on file.

### Evidence to capture

- Committed charter + two subgroup review notes + sign-off status line.
- The G1 freeze note referencing the charter scope section as the baseline.

### Definition of done

- Charter authored, reviewed by both subgroups, committed; sign-off table filled or explicitly "pending, owner + date"; linked from README and `docs/00-pm/`.
- Completion by G1 per the Phase 1 list (`MASTER-PLAN.md:240`).

### Gate references

- G1: charter complete; its scope section is the freeze reference; post-freeze changes route through P5 (`MASTER-PLAN.md:238-241`).
- G5: the charter's success criteria are the final submission checklist reference.

---

## 7. P2 - WBS + milestone schedule + gates

Identity: Phase P1, Tier 1, basis PMI 100 percent rule (`MASTER-PLAN.md:76`). File: `docs/00-pm/wbs-schedule.md` (tree row `MASTER-PLAN.md:169`). Owner tag: shared (G4 PM drafts; G5 supplies DORMCARE/B2 rows; both leads review). Effort: 3 units.

### Definition of ready

- P1 scope sections drafted (WBS rows trace to scope).
- D6 answered for the backward plan; until then use the provisional phase anchors (`MASTER-PLAN.md:238-259`) and mark them.
- Deliverable catalog read in full (`MASTER-PLAN.md:63-148`).

### Exact section list

1. Header
   - Must contain: version, date, owner, status, change-control pointer to P5.
2. WBS (exactly 2 levels; 100 percent rule)
   - Must contain: Level 1 = the ten catalog groups; Level 2 = every catalog artifact. Proposed skeleton (this writer's proposal; verify count at review):
     - 1.0 Repo foundation: 1.1 R1, 1.2 R2, 1.3 R3 (`MASTER-PLAN.md:65-69`).
     - 2.0 Project management: 2.1 P1 ... 2.6 P6 (`MASTER-PLAN.md:73-80`).
     - 3.0 Requirements: 3.1 Q1, 3.2 Q2, 3.3 Q3 (`MASTER-PLAN.md:84-88`).
     - 4.0 Data: 4.1 D1 ... 4.8 D8 (`MASTER-PLAN.md:92-101`).
     - 5.0 Contracts: 5.1 C1 ... 5.4 C4 (`MASTER-PLAN.md:105-110`).
     - 6.0 Architecture + security: 6.1 A1, 6.2 A2, 6.3 A3 (`MASTER-PLAN.md:114-118`).
     - 7.0 QA: 7.1 T1, 7.2 T2, 7.3 T3 (`MASTER-PLAN.md:122-126`).
     - 8.0 Ops + delivery: 8.1 O1, 8.2 O2 (`MASTER-PLAN.md:130-133`).
     - 9.0 Presentations: 9.1 X1, 9.2 X2 (`MASTER-PLAN.md:137-140`).
     - 10.0 Build: 10.1 B1, 10.2 B2, 10.3 B3 (`MASTER-PLAN.md:144-148`).
   - Count check: 10 Level 1 rows, 37 Level 2 rows (3+6+3+8+4+3+3+2+2+3). Compute by script, never eyeball (count rule derived from `MASTER-PLAN.md:199`).
   - Must contain per row: WBS ID, name, one-line description, owner column (ties to P3), estimate in half-day units, phase, DoD pointer.
3. Milestone schedule with gate criteria
   - Must contain one row per gate G0-G5: milestone name, phase, date/window, entry criteria, exit criteria, owner.
     - G0: re-presentation; entry = deck v2 + ERD v1 + damage flow v1 + repo ready; exit = presented, prof answers captured (`MASTER-PLAN.md:229-236`; `14-phase0-runbook.md:80-87`).
     - G1: scope + schema freeze; entry = Phase 1 completion list; exit = MoSCoW pass, Won't list written, scope frozen, changes only via change log (`MASTER-PLAN.md:238-242`).
     - G2: contracts frozen; entry = Zod schemas + stub running + both-subgroup review; exit = frozen (`MASTER-PLAN.md:244-247`).
     - G3: integration proven; entry = B3 contract tests, then live switch per the 5-item checklist; exit = proven (`MASTER-PLAN.md:249-253`; `18-Merge-Readiness.md:25-27`).
     - G4: demo freeze; entry = T1/T2 executed with evidence, RTM coverage reported, bugs triaged, demo seeds stable; exit = freeze (`MASTER-PLAN.md:253-256`).
     - G5: submission; entry = O2 + X2 + release tag `v1.0` + memory/board updates; exit = submitted (`MASTER-PLAN.md:257-260`).
4. Backward plan
   - Must contain: the deadline anchor (D6) with a worked backward chain to G1-G5; until D6 is answered, the provisional chain from `MASTER-PLAN.md:238-261` clearly marked; the rule "cut scope (not tests) if tight" (`MASTER-PLAN.md:261`).
5. Ownership + estimates
   - Must contain: owner per Level 2 row (or P3 pointer); per-row estimates.
6. Change control note
   - Must contain: "nothing enters scope without a swap" (`MASTER-PLAN.md:79`); scope freeze at G1; changes via P5 only.
7. Assumptions + unknowns
   - Must contain: deadline not on file (OQ-A, `MASTER-PLAN.md:305`); DORMCARE-side planning docs not authored (OQ-F, `:310`); Group 5 availability risk RK9 (`:288`).

### Suggested owner

- Shared: G4 PM drafts Levels 1-2 and the schedule; G5 adds/corrects every DORMCARE/B2 row; both leads review. Single writer on the file (`17-Schedule-Risks.md:7`).

### Effort

- 3 units: 1.5 WBS + estimates, 1 milestone/gate schedule, 0.5 review pass.

### Dependencies

- Depends on P1 (scope + deliverables), D6 (deadline), catalog (`MASTER-PLAN.md:63-148`).
- Blocks: P3 (RACI rows), P4 (gate-based review points), P6 (status references milestone IDs), R1 milestones (seeded from this file).

### Acceptance check

- Exactly 2 WBS levels; 37 Level 2 rows by count; every catalog artifact appears once; none twice.
- Every milestone maps to a gate G0-G5 with entry/exit criteria and an owner; no date presented as confirmed while D6 is open.
- Every Level 2 row has an owner tag or P3 pointer; estimates present.
- A row-count command output is captured (counts computed, not eyeballed; `MASTER-PLAN.md:199`).

### Evidence to capture

- Committed file + row-count command output + review notes from both leads.
- Gate table paste/screenshot used in the team sync.

### Definition of done

- Committed at `docs/00-pm/wbs-schedule.md`; row count verified; both leads' notes on file; G1 completion recorded (`MASTER-PLAN.md:240`).

### Gate references

- G1: schedule + gates are the Phase 1 record; scope freeze uses this file (`MASTER-PLAN.md:238-241`).
- G2-G5: milestone exit criteria here are the checklists used at those gates; P6 reports against them.

---

## 8. P3 - RACI + working agreement

Identity: Phase P1, Tier 1, basis Atlassian RACI (`MASTER-PLAN.md:77`). File: `docs/00-pm/raci.md` (tree row `MASTER-PLAN.md:169`). Owner tag: shared (PM drafts; subgroup leads confirm names; Carl owns authority lines). Effort: 2 units.

### Definition of ready

- P2 WBS drafted (rows to map).
- P1 authority section drafted.
- R3 CODEOWNERS provisional paths available.
- Member names/groups confirmed: `MASTER-PLAN.md:40`; `DBMS/Project/GROUP-LIST.md:6-7`.
- Not found: any Group 5 role assignments beyond membership; the Group 5 lead role is assumed by the runbook (`14-phase0-runbook.md:43`) but no name is on file.

### Exact section list

1. RACI table, 8-12 rows, one Accountable per row
   - Fixed row categories: gates, schema changes, contract changes, deploy, docs. Source: `MASTER-PLAN.md:77`.
   - Must contain columns: Activity/Package, Accountable (exactly one name), Responsible, Consulted, Informed. Format precedent: `ALERTO/ALERTO-PM/RACI.md:5-19`.
   - Proposed 12 rows (proposal; candidates sourced where shown; placeholders flagged):
     1. Gate decisions G0-G5 - A: Carl; R: Carl + subgroup leads; C: instructor; I: all 8. Source: `MASTER-PLAN.md:271,320`.
     2. Scope baseline + change control - A: Carl; R: P5 administrator; C: subgroup leads; I: team. Source: `MASTER-PLAN.md:79,241`.
     3. Merged ERD + schema D1-D4 - A: one data owner (RENTRACK candidate Alferez, owns `01-db` per `17-Schedule-Risks.md:7`; DORMCARE counterpart not found, fill from OQ-F); R: both data owners; C: contracts owner, QA; I: team.
     4. Contracts C1-C4 + freeze - A: Carl (contracts owner precedent, `17-Schedule-Risks.md:7`); R: contract owner; C: both subgroup leads; I: team. Freeze at G2 (`MASTER-PLAN.md:244`).
     5. RENTRACK build B1 - A: package owner named in P2 (folder structure from `17-Schedule-Risks.md:27`); R: Alferez/Patanao/Paulo per `17-Schedule-Risks.md:7`; C: contract owner; I: G5.
     6. DORMCARE build B2 - A: Group 5 lead (name not found); R: G5 members; C: contract owner; I: G4.
     7. Integration B3 + live switch - A: Carl (stub/live escalation owner, `18-Merge-Readiness.md:37-39`); R: one representative per subgroup; C: QA; I: team.
     8. Deploy O1 + release - A: deploy owner (not found; candidate Paulo as offline/venue owner, `17-Schedule-Risks.md:35`); R: deploy owner; C: Carl; I: team.
     9. QA + evidence T1-T3 - A: QA owner (not found); R: review pairs Alferez-Patanao and Ortiz-Paulo (`17-Schedule-Risks.md:27`); C: both leads; I: team.
     10. PM deliverables P1-P6 - A: Carl; R: PM + rotating scribe; C: subgroup leads; I: team.
     11. Repo governance R1-R3 + merges - A: Carl (merge precedent `SPPQ/Projects/G1-OBE-Syllabus/README.md:162`, `SPPQ/CONTRIBUTING.md:77`); R: repo owner; C: subgroup leads; I: team.
     12. Presentations + submission X1-X2, G5 - A: Carl; R: deck owner (`14-phase0-runbook.md:47`) + speakers; C: both groups; I: instructor.
2. Decision rule
   - Must contain: consensus first; the single Accountable decides when consensus stalls; scope-level moves need the instructor and Carl; internal corrections are the PM's; contract disputes resolved by the contract owner editing the frozen YAML + Zod and re-freezing (`18-Merge-Readiness.md:19`).
   - Source inputs: `MASTER-PLAN.md:271,320`; `ALERTO/ALERTO-PM/Project-Charter.md:44-46` (authority phrasing precedent).
3. Cadence
   - Must contain: session rhythm (the team planned about 3 sessions/week; `17-Schedule-Risks.md:3`), DBMS class days Thu + Sat (`DBMS/MEMORY.md:13`), one async written check-in per week, risk re-score per P4, status per P6, minutes per meeting.
   - Source inputs: cadence precedent `ALERTO/ALERTO-PM/Communication-Plan.md:5-14`; the merged team's actual meeting times are not on file: not found; proposal only.
4. Definition of Done (working agreement)
   - Must contain: the section 9 verification rule (`MASTER-PLAN.md:293-299`) plus per-type DoD lines: doc (reviewed + committed), schema (applies on clean PG16 with output), contract (lint + stub + contract test output), demo (rehearsed offline path).
   - Source inputs: `MASTER-PLAN.md:223,295-299`; T3 `:126`.
5. Review rules
   - Must contain: 1 reviewer minimum; cross-subgroup for integration; CODEOWNERS routing (R3); one writer per folder; no self-approval.
   - Source inputs: `MASTER-PLAN.md:222`; `17-Schedule-Risks.md:7`; `SPPQ/CONTRIBUTING.md:74-76`.
6. Escalation
   - Must contain: blocker -> owner -> Carl -> instructor; smallest-next-action phrasing, not status essays.
   - Source inputs: `ALERTO/ALERTO-PM/Communication-Plan.md:14` (precedent format); `MASTER-PLAN.md:271`.
7. Review log (optional, precedent `ALERTO/ALERTO-PM/RACI.md:30-34`)

### Suggested owner

- Shared. Draft: Carl (PM). Confirmation: both subgroup leads name their people for rows 3, 5, 6, 8, 9.

### Effort

- 2 units: 1 draft, 0.5 name-confirmation pass, 0.5 review + commit.

### Dependencies

- Depends on P2 (rows), P1 (authority), R3 (paths), member list.
- Blocks: P5 (who approves what), P6 (who reports what), R3 final CODEOWNERS.

### Acceptance check

- 8-12 rows; exactly one Accountable per row (check by reading or script, not assumption); all 8 members appear at least once across R/C/I columns.
- Fixed categories all present: gates, schema changes, contract changes, deploy, docs (`MASTER-PLAN.md:77`).
- Decision rule, cadence, DoD, review rules, and escalation present and consistent with P2/P4/P5/P6.
- No row has an empty or fabricated accountable name; placeholders are explicitly marked "not found - to be named".

### Evidence to capture

- Committed file + the one-accountable check output + review log line.

### Definition of done

- Committed at `docs/00-pm/raci.md`; no unresolved placeholder without an owner + date; both leads confirmed; G1 record (`MASTER-PLAN.md:240`).

### Gate references

- G1: RACI + working agreement complete; the decision rule and DoD become the operating standard for G2-G5.
- G2: the contract-change row is exercised at the contract freeze.
- G5: the submission row closes the project.

---

## 9. P4 - Risk register

Identity: Phase P1, Tier 1, basis standard (`MASTER-PLAN.md:78`). File: `docs/00-pm/risk-register.md` (tree row `MASTER-PLAN.md:169`). Owner tag: shared (PM owns the register; every row carries a named owner from either group). Effort: 2 units.

### Definition of ready

- Master plan section 8 available as the fixed seed (`MASTER-PLAN.md:276-289`).
- The RENTRACK top-8 risk list available for merge-in (`17-Schedule-Risks.md:33-35`).
- P1 top-risks section drafted (consistency: charter copies from this file).
- P2 gates available as review points.

### Exact section list

1. Header
   - Must contain: owner, status, review cadence, scope rule (project-level risks here; engineering open questions stay in their own docs), scoring scale.
   - Source inputs: format precedent `ALERTO/ALERTO-PM/Risk-Register.md:3-10`; scope rule wording precedent `:7`.
2. Scoring scale + bands (proposal; master plan does not fix a scale)
   - Must contain: likelihood 1-5 x impact 1-5 = exposure; bands Low 1-6, Medium 7-14, High 15-25. Proposal; precedent `ALERTO/ALERTO-PM/Risk-Register.md:8`.
3. Register table
   - Fixed columns (mirror `MASTER-PLAN.md:78` exactly): ID, risk, prob, impact, owner, mitigation, contingency, status.
   - Seed rows: RK1-RK10 from `MASTER-PLAN.md:276-289`, each mapped into the 8 columns, with owners proposed as follows (proposal; sourced candidates where shown): RK1 Carl; RK2 Carl asks the prof, team confirms; RK3 contracts owner (candidate Carl, `17-Schedule-Risks.md:7`) + both subgroup leads; RK4 repo owner/Carl; RK5 repo admin/Carl; RK6 subgroup leads; RK7 Carl as scope gatekeeper (`17-Schedule-Risks.md:35`); RK8 demo/offline owner (candidate Paulo, `17-Schedule-Risks.md:35`); RK9 Carl + Group 5 lead; RK10 Carl.
   - Merge-in rows from `17-Schedule-Risks.md:33-35` not already covered: Bun lab break (runtime fallback), double-run bugs, auth scope miss, venue network. Map each into an existing RK row where the content overlaps (RK7 scope creep, RK8 venue) or append as RK11+ with a note that the seed was section 8 plus the RENTRACK track-10 list.
   - Must contain per row: a trigger or check column entry inside the mitigation text (the master plan columns do not include a trigger column; the ALERTO precedent adds one, `ALERTO/ALERTO-PM/Risk-Register.md:10`; keep it inside mitigation/contingency text to stay within the fixed 8 columns).
4. Review cadence
   - Must contain: re-score at every gate G0-G5 and any week with a trigger event; silent rows stay silent on purpose. Precedent format: `ALERTO/ALERTO-PM/Risk-Register.md:6`.
5. Review log
   - Must contain: dated re-score entries with changes. Precedent: `ALERTO/ALERTO-PM/Risk-Register.md:34-41`.

### Suggested owner

- Shared. PM owns the file; each risk has one named owner. Draft: Carl; review: subgroup leads for their rows; Group 5 fills any DORMCARE-side risk owner gap (not found list applies).

### Effort

- 2 units: 1 seed + column filling, 0.5 review/owner confirmation, 0.5 cadence + review log setup.

### Dependencies

- Depends on `MASTER-PLAN.md:276-289` (fixed seeds), `17-Schedule-Risks.md:33-35` (merge-ins), P1 (top-5 copy), P2 (review points).
- Blocks: P1 top-risks section; P6 status risk section references IDs from here.

### Acceptance check

- The 8 fixed columns are present in the fixed order; no column dropped.
- 10 or more seed rows present and RK1-RK10 each appears once; merge-ins either mapped into an existing row (with the source noted) or appended with new IDs.
- Every row has a named owner (no "team", no "everyone"), a mitigation, a contingency, and a status.
- Review cadence names the gates; review log started with the first-issue entry.

### Evidence to capture

- Committed file + a row-count and RK-ID cross-check output (all 10 master-plan IDs present).
- Review log entry dated the first issue.

### Definition of done

- Committed at `docs/00-pm/risk-register.md`; seeded and reviewed; owners confirmed; P1's top-5 copy matches the IDs here; G1 record (`MASTER-PLAN.md:240`).

### Gate references

- G1: risk register complete for the freeze.
- G2-G5: re-scored at each gate; the register is a standing input to P6 status reports.

---

## 10. P5 - Change log + parking lot

Identity: Phase P1, Tier 2, basis PMI change control (`MASTER-PLAN.md:79`). File: `docs/00-pm/change-log.md` (tree row `MASTER-PLAN.md:169`). Owner tag: shared (PM administers; both groups submit requests). Effort: 1 unit.

### Definition of ready

- P1 scope baseline drafted (the freeze reference).
- P3 decision rule drafted (who approves what).
- Scope freeze G1 approaching (`MASTER-PLAN.md:238-241`); the log becomes mandatory at the freeze.

### Exact section list

1. Process (3 lines)
   - Must contain: (a) a change request states the change, the reason, and which baselines it touches; (b) impact assessed on scope and time in the same week; (c) the approver records the decision; no baseline edit without an entry. Adapted from `ALERTO/ALERTO-PM/Change-Log.md:7-10` and the master plan rule `:79`.
2. Swap rule
   - Must contain the verbatim rule: "nothing enters scope without a swap" (`MASTER-PLAN.md:79`), plus the MoSCoW Must <= 60 percent ceiling and the Won't list (`MASTER-PLAN.md:55,241`).
3. Change log table
   - Fixed minimum columns (mirror `MASTER-PLAN.md:79`): request, impact (days/scope), decision, date. Suggested additions (precedent `ALERTO/ALERTO-PM/Change-Log.md:12`): ID, requestor, status, refs. Additions are optional; the fixed four must exist.
4. Parking lot table
   - Must contain: idea, source, date parked, why parked (out of scope / needs swap / blocked), revisit trigger (gate or phase).
   - Seed items: the D4 entity-cut candidates not accepted, the "possible future enhancements" list (`Joint-Concept:256-261`), the deliberately-skipped list (`MASTER-PLAN.md:150-155`), and any Oct 3 prof suggestions that arrive late.
5. Escalation + authority note
   - Must contain: scope-level moves need the instructor and Carl; internal corrections are the PM's. Source: `ALERTO/ALERTO-PM/Change-Log.md:10`; `MASTER-PLAN.md:271,320`.
6. Review log (optional)

### Suggested owner

- Shared. PM administers and decides internal corrections; both subgroup leads submit requests; the instructor is the scope-level approver.

### Effort

- 1 unit: 0.5 process + tables, 0.5 parking-lot seeding and first entries.

### Dependencies

- Depends on P1 (scope), P3 (decision rule), G1 freeze date.
- Blocks: nothing hard; it is the gate every other baseline change routes through (P2 notes this).

### Acceptance check

- Process lines present; swap rule present verbatim with its source.
- Change log table has, at minimum, the four fixed columns; first entries recorded for any Phase 0/1 scope decisions already made (e.g., D4 candidate outcomes once decided).
- Parking lot has at least the three seeded source groups above, each with a revisit trigger.
- No change row has an empty decision column once the log is active (G1 onward).

### Evidence to capture

- Committed file; first entries with decision + date; parking-lot seed list; review log line.

### Definition of done

- Committed at `docs/00-pm/change-log.md`; process + swap rule + both tables present; first entries recorded; active from G1 (`MASTER-PLAN.md:241`).

### Gate references

- G1: the log becomes mandatory at scope freeze (`MASTER-PLAN.md:241`).
- G2-G5: every scope, contract, or schema move recorded here before it enters the baseline.

---

## 11. P6 - Minutes + status templates

Identity: Phase P1, Tier 2, basis capstone practice (`MASTER-PLAN.md:80`). Files (proposed): `docs/00-pm/templates/minutes-template.md`, `docs/00-pm/templates/status-template.md`; instances under `docs/00-pm/minutes/` and `docs/00-pm/status/` (proposed paths; the tree names only the `docs/00-pm/` folder, `MASTER-PLAN.md:169`). Owner tag: shared (PM owns templates; rotating scribe; status compiled by PM). Effort: 1 unit.

### Definition of ready

- P2 milestone IDs and P4 risk IDs exist (the templates reference them).
- P3 cadence decided (how often minutes and status run).
- P5 change IDs exist for any scope items noted in minutes.

### Exact section list

#### minutes-template.md

Fixed content list (mirror `MASTER-PLAN.md:80`): decisions, actions (who/what/due), risks, next. Header + parking additions proposed below.

1. Header
   - Must contain: date, start/end time, venue or channel, prepared by. Precedent: `CPM/Course-Materials/MoMs/MoM-September-07-2026.md:1-7`.
2. Attendees + absent
   - Must contain: names present, names absent; one line on quorum-relevant absences. Precedent format: `CPM/.../MoM-September-07-2026.md:17-27` (adapt from full-class to 8-person team).
3. Decisions
   - Must contain: numbered decisions; if a decision moves scope, the P5 change ID. Source: `MASTER-PLAN.md:80`.
4. Actions
   - Must contain: a who/what/due line per action (table or list). Source: `MASTER-PLAN.md:80`.
5. Risks
   - Must contain: new or changed risk IDs from P4. Source: `MASTER-PLAN.md:80`; `ALERTO/ALERTO-PM/Communication-Plan.md:21` (re-score touched rows).
6. Next
   - Must contain: next meeting, next milestone IDs from P2, upcoming gate. Source: `MASTER-PLAN.md:80`.
7. Parking additions (proposed)
   - Must contain: items to park, forwarded to P5. Precedent line: `ALERTO/ALERTO-PM/Communication-Plan.md:22` (five-line minutes template: date, attendees, decisions, blockers, next milestones).

#### status-template.md

Fixed content list (mirror `MASTER-PLAN.md:80`): one-page status (RAG).

1. Header
   - Must contain: date, period covered, compiler.
2. Overall RAG
   - Must contain: one Red/Amber/Green line with a one-sentence why. Source: `MASTER-PLAN.md:80`.
3. Done this period
   - Must contain: bullets, each with an evidence pointer. Precedent: `ALERTO/ALERTO-PM/Communication-Plan.md:19` (done, next, blocked, asks, four lines maximum plus the Gantt).
4. Next period
   - Must contain: bullets with milestone IDs and owners.
5. Blocked
   - Must contain: blocker + smallest next action + owner. Precedent: `ALERTO/ALERTO-PM/Communication-Plan.md:14`.
6. Asks / decisions needed
   - Must contain: the one thing needed from Carl or the instructor, with a due line.
7. Links
   - Must contain: repo/board link + the evidence folder pointer.

### Suggested owner

- Shared. PM owns both templates; meeting scribe rotates per P3; Carl compiles or reviews the outward status. No DBMS-specific minutes/status precedent exists: not found; the CPM MoM and the ALERTO communication plan are the nearest formats and are cited above.

### Effort

- 1 unit: 0.5 for both templates, 0.5 for the first real instances.

### Dependencies

- Depends on P2 (milestone IDs), P4 (risk IDs), P5 (change IDs), P3 (cadence).
- Blocks: nothing hard; feeds memory/board updates (`MASTER-PLAN.md:272`) and the G1-G5 record.

### Acceptance check

- Both templates exist with every fixed field present (minutes: decisions, actions who/what/due, risks, next; status: one page, RAG).
- One real minutes instance and one real status instance produced for the next actual meeting/check-in, linked from `docs/00-pm/`.
- Status fits one page when rendered.
- Minutes decisions and actions reference real IDs (P2/P4/P5) where applicable.

### Evidence to capture

- Committed templates; first minutes + status files; screenshot or render check of the one-page status.

### Definition of done

- Templates committed and used; first instances on file; the cadence from P3 running; G1 record (`MASTER-PLAN.md:240`).

### Gate references

- G1 onward: every gate review uses the status format; minutes are the meeting record that feeds P4/P5.
- G5: final status + minutes feed the closing memory/board update (`MASTER-PLAN.md:257-260`).

---

## 12. Effort roll-up and sequencing

Effort (half-day units, one person; estimates by this writer, nothing on file):

- R1: 1.5; R2: 2; R3: 1.5 = 5 units for the repo foundation.
- P1: 2; P2: 3; P3: 2; P4: 2; P5: 1; P6: 1 = 11 units for the PM baseline.
- Total: 16 units = 8 focused person-days across 8 people, i.e. about 1 focused day per person if spread evenly. Note the Phase 0 window is 1.5 calendar days total (`MASTER-PLAN.md:231`), so Phase 0 executes only a compressed slice (repo + README skeleton + provisional templates, `MASTER-PLAN.md:234`); the full baseline lands in the week of Oct 5 (`MASTER-PLAN.md:240`).

Critical path:

- Phase 0 (Oct 3): D1-D3 + D7 -> R1 -> R2 minimal -> R3 minimal; P1 v0.5 if time allows (`MASTER-PLAN.md:234`).
- Phase 1 (week of Oct 5): P1 -> P2 -> P3, with P4 seeded in parallel (no dependency on P3 for its content) and P5/P6 closing last (they reference P2/P3/P4).
- P4 can start as soon as the master plan seeds are available; do not serialize it behind P1/P2.
- R3 final CODEOWNERS and R2 CONTRIBUTING mapping close at G1 against the frozen structure.

Gate-to-WP completion map:

- G0: R1-R3 visible (minimum slice); P1 v0.5 optional.
- G1: P1-P6 complete; R1-R3 final; scope + schema freeze recorded.
- G2: P3 contract-change row exercised; P5 tracks contract freeze decisions.
- G3/G4: P6 status reports milestone exits; P4 re-scored.
- G5: P6 final status/minutes; P5 final log; charter success criteria become the submission checklist.

## 13. Open questions and not-found list

- Course deadline + rubric: not found (OQ-A, `MASTER-PLAN.md:305`); blocks the confirmed backward plan in P2 and the success-criteria finalization in P1.
- Group 5 role assignments and lead name: not found; needed for P3 rows 3, 5, 6, 8, 9 and R3 GROUP paths (OQ-F, `MASTER-PLAN.md:310`).
- DORMCARE-side planning docs: not authored yet (RK9, `MASTER-PLAN.md:288`; OQ-F `:310`); P1/P2 DORMCARE sections depend on them.
- Member GitHub handles: not found in DBMS files; candidates exist in `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS:14-40` and must be re-verified (`:50` for Alfonso Paulo).
- Labels taxonomy and issue templates: no precedent found in any workspace repo; R3 items are proposals.
- Minutes/status formats for DBMS: no precedent found; CPM MoM and ALERTO communication plan are the cited nearest formats.
- Effort estimates: no prior estimate on file; all numbers in this document are this writer's.
- Repo creation itself: still not started (`KANBAN.html:596-598`, `DBMS/MEMORY.md:8-9`); this document is a plan, not a build.

## Source index (workspace facts cited)

- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` - catalog `:63-148` (R1 `:67`, R2 `:68`, R3 `:69`; P1 `:75`, P2 `:76`, P3 `:77`, P4 `:78`, P5 `:79`, P6 `:80`); decisions D1-D8 `:46-55`; skipped list `:150-155`; repo tree `:161-189`; conventions `:219-223`; phases/gates `:229-261`; operating model `:265-272`; risks `:276-289`; DoD `:293-299`; open questions `:303-311`; next actions `:315-321`.
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/14-phase0-runbook.md` - roles `:40-50`, repo block `:65`, fallback `:86`, Oct 3 deliverable set `:80-87`.
- `CPD1/CONTRIBUTING.md` - repo map `:9-20`, branching `:36-47`, commits `:51-65`, PR protocol `:103-113`, hygiene `:117-121`, checklist `:125-135`.
- `CPD1/README.md` - title/badges `:1-45`, structure `:284-319`, license note `:315`.
- `CPD1/.gitignore` - agent/memory exclusions `:22-27`.
- `SPPQ/Projects/G1-OBE-Syllabus/README.md` - title block `:1-6`, badges `:8-30`, baseline/quality gates `:74-111`, structure `:113-149`, start-here `:151-158`, team + merge role `:160-177`.
- `SPPQ/Projects/G1-OBE-Syllabus/CONTRIBUTING.md` - branching `:42-54`, commits/PR titles `:58-62`, traceability `:66-68`, PR protocol `:72-78`, onboarding `:82-84`, hygiene `:88-91`.
- `SPPQ/Projects/G1-OBE-Syllabus/CODEOWNERS` - verification note `:6-11`, format `:12`, handle lines `:14-40`, no-path roles `:50-54`.
- `SPPQ/Projects/G1-OBE-Syllabus/LICENSE.md` - full clause set `:1-134`.
- `SPPQ/Projects/G1-OBE-Syllabus/.gitignore` - `:1-48`; `.gitattributes` - `:1-4`; `.github/pull_request_template.md` - `:1-20`.
- `ALERTO/README.md` - ground rules + remote state `:14-22`.
- `ALERTO/ALERTO-PM/Project-Charter.md` - header `:3`, sections `:5-46`, sign-off `:48-53`.
- `ALERTO/ALERTO-PM/RACI.md` - one-accountable rule `:5`, table `:7-19`, review log `:30-34`.
- `ALERTO/ALERTO-PM/Risk-Register.md` - rules/scoring `:3-10`, register `:12-32`, review log `:34-41`.
- `ALERTO/ALERTO-PM/Change-Log.md` - process `:7-10`, table `:12-23`, review log `:25-31`.
- `ALERTO/ALERTO-PM/Communication-Plan.md` - cadence `:5-14`, status format `:19`, minutes template `:22`.
- `CPM/Course-Materials/MoMs/MoM-September-07-2026.md` - meeting header `:1-7`, attendance format `:17-75`.
- `DBMS/MEMORY.md` - resume point `:7-9`, class days `:13`, project state `:21-24`.
- `DBMS/Project/README.md` - status `:3`, teams `:9-11`, next steps `:42-47`.
- `DBMS/Project/GROUP-LIST.md` - members `:6-7`.
- `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` - A1-A6 `:46-53`, out of scope `:42-44`.
- `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md` - ground rules `:5-7`, phases `:9-23`, ownership/pairs `:25-27`, risks `:33-35`.
- `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` - contract pack `:11-19`, live switch `:25-27`, fence `:29-31`, escalation `:37-39`.
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` - system split `:21-27`, damage workflow `:135-145`, classification `:147-154`, move-in/out `:156-164`, integration `:182-200`, entities `:215-234`, scope `:236-261`, skipped `:263-270`, defense `:280-286`.
- `KANBAN.html` - DBMS cards `:582-598`.
- `DBMS/.agents/skills/dbms-activity/SKILL.md` - versioning `:23-29`, verified execution `:62-64`.

(End of file)

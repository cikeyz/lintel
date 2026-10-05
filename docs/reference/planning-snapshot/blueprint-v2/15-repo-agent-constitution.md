# 15 - Repo Agent Constitution (spec for the repository's `AGENTS.md`)

Status: SPEC, awaiting Carl's approval. Nothing here has been created; the repository itself does not exist yet (master plan `:4`, `:333`).
Scope of this file: define the `AGENTS.md` that every coding agent must read and obey inside the merged RENTRACK + DORMCARE repository, covering seven deliverables: (1) source-of-truth precedence order, (2) before-implementing checklist, (3) prohibited behaviors, (4) file map of the docs set, (5) in-repo memory/progress protocol, (6) per-harness notes and harness neutrality, (7) definition of done for an agent task.
Alignment: the precedence order and canonical filenames are adopted from `02-doc-architecture-v2.md` (which at `:163` assigns exactly this enforcement job to the repo `AGENTS.md`); decision C1 in section 1.2 conflicts with report 12 and 02 L7-1 and needs Carl's ruling before repo creation.
Out of scope: the human team SOP (`CONTRIBUTING.md`, blueprint report 12 section 3.4) and the dev-standards file (separate sibling deliverable, see section 8).

Rules that govern the writing here: no em dashes, plain hyphens, no emoji (workspace `AGENTS.md:119-120`, master plan `:219`); every precedent claim carries a `path:line` citation read on 2026-10-02; anything I reasoned rather than read is marked `[INFERRED]`.

---

## 0. How to read the citations

`path:line` against files in this workspace. Short forms used below:

| Short form | Full path |
|---|---|
| master plan | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| report 12 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/12-repo-setup-runbook.md` |
| 02-doc-architecture | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` |
| workspace `AGENTS.md` | `AGENTS.md` (workspace root) |
| standing rules | `C:\Users\Carl\.claude\CLAUDE.md` |
| CPD1 CONTRIBUTING | `CPD1/CONTRIBUTING.md` |
| DBMS AGENTS.md | `DBMS/AGENTS.md` |

The precedent index at report 12 section 0 (`:15-49`) is the canonical list of borrowed sources for the repo foundation; this file reuses it rather than re-probing.

---

## 1. What the constitution is, where it lives, and one decision that must be made first

### 1.1 Role split between the three instruction files

- `AGENTS.md` (repo root) = the agent constitution: how an agent decides what is true, what it may not do, what it must update before calling work done. This file specs it.
- `CONTRIBUTING.md` (repo root) = the human team SOP: branches, commits, PR flow, one-writer-per-folder (master plan `:68`; report 12 section 3.4 `:273-368`). Group-facing source of truth, precedent wording at CPD1 CONTRIBUTING `:5`.
- dev-standards file (sibling blueprint deliverable) = the engineering quality bar: code style, test shape, review depth. Section 8 links it; the constitution summarizes it and never duplicates it.

[INFERRED] Rule for the overlap: wherever the constitution and `CONTRIBUTING.md` state the same rule (no direct pushes to main, evidence rule, contract freeze), the wording must be copied, not paraphrased. A divergence between the two is a defect: report to Carl (pattern: CPD1 CONTRIBUTING `:5`, "tell Carl so it can be fixed").

### 1.2 Decision C1: committed or local? (conflicts with report 12 and the doc-architecture sibling, must be resolved before repo creation)

Workspace precedent and the two existing blueprint specs keep agent files out of git:

- Workspace `AGENTS.md:69`: never create `MEMORY.md`/`JOURNAL.md` inside a git repo unless `.gitignore` covers them. It names only those two, not `AGENTS.md`.
- `CPD1/.gitignore:25` and `SPPQ/Projects/G1-OBE-Syllabus/.gitignore:45` also ignore `AGENTS.md`.
- `ALERTO/ALERTO-Manuscript/.git/info/exclude:8-9` carries the comment "local agent pointer (never commit)" above `AGENTS.md`.
- Master plan `:188` and report 12 `:161-169` adopt that pattern for this repo (pointer excluded via `.git/info/exclude`); report 12 `:437` puts `AGENTS.md` in `.gitignore`, and report 12 `:795` bans `MEMORY.md`/`JOURNAL.md` in-repo.
- `02-doc-architecture-v2.md:133` (L7-1) fixes the same: repo-local `AGENTS.md` pointer kept OUT of git; `:302` restates it in the repo-vs-workspace boundary; `:297` adds a group-facing rule, "no agent vocabulary, no private planning pointers" (from `03:164`).

The problem: those precedents all describe single-owner repos where Carl is the only agent operator, and the L7-1 "pointer" resolves to the workspace contract rather than a project constitution. The merged repo has eight members (master plan `:40`). An excluded `AGENTS.md` reaches no teammate's clone, so every teammate agent works with no constitution, and the file degrades into Carl's private notes. The workspace rule that motivates exclusion names `MEMORY.md` and `JOURNAL.md` only; a committed constitution breaks no written rule.

Recommendation: **commit `AGENTS.md`**, written in group-facing language so it satisfies the 02 `:297` "no agent vocabulary" intent (it is a project contract, not a personal prompt), and keep `MEMORY.md`, `JOURNAL.md`, `.agents/` ignored. Basis: the workspace's own file-role table calls `AGENTS.md` "static contract and local rules" (workspace `AGENTS.md:37`), and the constitution only does its job for eight members if a clone carries it. Required amendments if this is accepted:

1. Report 12 `:437`: drop the `AGENTS.md` line (or append `!AGENTS.md` after it).
2. Report 12 `:161-169` and master plan `:188`: drop the `.git/info/exclude` entry for `AGENTS.md`; that step becomes unnecessary.
3. Report 12 `:1118` (V13) and `:1083`: the "nothing forbidden is tracked" checks must stop treating `AGENTS.md` as forbidden.
4. `02-doc-architecture-v2.md:133` (L7-1) and `:302`: rewrite from "pointer, kept out of git" to "committed constitution"; L7-4 and the rest of the map are unaffected.

Fallback if Carl keeps the precedent (three files currently say he should): the constitution's content is unchanged and still applies inside Carl's sessions; the README must tell teammates to read it manually, section 6 below (workspace duties) still binds Carl's agents, and the file stays in `.git/info/exclude`. Either way, record the choice in `DBMS/MEMORY.md` in the same turn (workspace `AGENTS.md:53`).

A third option, noted for completeness `[INFERRED]`: commit `AGENTS.md` for the shared contract and keep an excluded personal overlay for workspace-only quirks. Rejected here as unrequested file sprawl unless Carl asks for it.

---

## 2. Deliverable 1 - source-of-truth precedence order

### 2.1 Adopted normative order (from the doc-architecture sibling)

`02-doc-architecture-v2.md` section 2 fixes this order and states at `:163` that "the repo-local `AGENTS.md` constitution will enforce this order top-down". This file therefore adopts it as the constitution's ladder rather than publishing a competing one. Reproduced from `02-doc-architecture-v2.md:165-174`:

1. Prof instruction and graded rubric once confirmed (D6, master plan `:53`).
2. ADRs in `docs/decisions/` once Accepted; a newer superseding ADR outranks the one it supersedes (master plan `:215`); Proposed ADRs outrank nothing until confirmed.
3. `docs/01-requirements/prd.md` for requirement text and `docs/01-requirements/rtm.md` for trace rows; on divergence PRD wins and the RTM is fixed.
4. `contracts/openapi.yaml` (post-G2 freeze) for wire behavior: paths, fields, codes, scopes. Code bows to the frozen YAML; YAML changes only via dedicated PR + version bump (report 12 `:338-342`).
5. Applied DDL on clean PG16 + `contracts/examples/1205-split.json` for data truth; the graded database and the golden numbers outrank any diagram (master plan `:297`).
6. `docs/02-data/data-dictionary.md` + `constraints-index.md` for column and constraint truth.
7. `docs/03-architecture/security-privacy.md` for auth, scope, audit, and secret rules.
8. `docs/05-ops/deployment-runbook.md` for environment, port, command, and rollback truth on defense day.
9. Application code and seeds. Code never silently redefines a doc; a code change that contradicts a doc above it is a defect, not a decision.
10. Presentations, the user manual, and brand docs. They explain the truth; they never set it.

Two standing side conditions from `02-doc-architecture-v2.md:163` and `:176`: the lower artifact is fixed in the same commit and the fix is logged in `docs/00-pm/change-log.md` after G1; and the tie-break trio (IM-first for course-content claims, no fabrication, counts computed by script) applies under the ladder.

### 2.2 Why this differs from the originally proposed ladder, recorded so nobody re-litigates

Given proposal: SRS/requirements > business rules/invariants > API contract > data specs > architecture > PRD > UI > code. Mapping onto the adopted order:

- **"SRS/requirements" survives at rank 3, with prof/rubric newly above it at rank 1.** Nothing outranks the grader; that rung was missing from the proposal and is the single most important addition.
- **"Business rules/invariants" do not get a standalone global rung.** Their in-repo homes split: rule text lives in the PRD acceptance criteria (A1-A6, AC-Dx, AC-Ix; rank 3), enforcement lives in `constraints-index.md` and applied DDL (ranks 5-6). The proposal's global "invariants above API" rank is replaced by 02's scoping: wire behavior is decided by the YAML (rank 4), data truth by applied DDL (rank 5). The scoping works because of the two-system model - separate apps, separate databases, REST only, scalar cross-system references, no shared tables (master plan `:31`) - so a boundary field and an internal column are different questions with different owners. A contract line that breaks a must-survive invariant (1205 split 1100/1400/500, 5550 statement, `SUM(allocations) = charge total`, append-only history, exclusion constraint; master plan `:32`, `:30`) is still fixed, not obeyed: it goes through the contract PR as a defect (section 4.1), because the PRD that defines those invariants outranks the YAML (rank 3 above rank 4).
- **"Architecture" is dissolved, not ranked.** Diagrams lose to applied DDL and the data dictionary whenever they disagree (ranks 5-6 outrank any diagram per 02-doc-architecture `:169-170`); architecture keeps one narrow rank, 7, only for auth/scope/audit/secrets. Recorded so no future editor re-adds architecture as a global tier.
- **"PRD" as a low standalone tier is reinterpreted.** The legacy group PRDs and proposals are source material superseded by the merged docs (master plan `:187`) and appear nowhere in 02's ladder: they are unranked evidence of intent for gaps the merged docs do not cover, above code only in practice.
- **"UI" survives at rank 10.** The proposed UI build specs (`docs/04-ui/`, `[PROPOSED]`, `02-doc-architecture-v2.md:104-108`) join that rank once accepted: they explain requirements, never outrank them.
- **"Code" survives at rank 9**, ahead only of explainers.
- **ADRs: the proposal had no decisions rung; the adopted order puts Accepted ADRs at rank 2**, matching this file's finding that ADRs are immutable and superseded only by a new ADR (master plan `:215`; `02-doc-architecture-v2.md:283`).

Ranking principle for future disputes, consistent with both: authority of origin first (grader, then accepted decisions, then what both groups signed), then how many people's work breaks if it is wrong, then specificity (the executable artifact beats the prose describing it).

### 2.3 Tie-break sub-rules

Adopted from `02-doc-architecture-v2.md:176`: IM-first for course-content claims only (scoped note: the IM-first rule at DBMS AGENTS.md `:32` governs graded course answers; it never decides a code dispute - `[INFERRED]` scope clarification, needed because 02 states the rule unscoped); no fabrication, every claim traces to a file, the IM, or a cited source (master plan `:269`); counts computed by script, never eyeballed (master plan `:199`).

Additions proposed by this file (not in 02, need team accept with the constitution):

1. **Narrower scope beats broader.** `contracts/integration-rules.md` on HMAC details beats a one-line HMAC mention in an architecture diagram.
2. **Within one rank, the artifact named by the owning deliverable ID is authority.** A mismatch inside a rank is a defect: fix both artifacts in one PR and note it in the RTM row (`:88`).
3. **ADRs change only by superseding ADR** (`:215`), including when they appear to conflict with ranks 3-6: supersede, never edit.
4. **Failing tests are never weakened to go green.** Resolve up the ladder: fix code, or change the doc through its owner after `:261` ("Cut scope (not tests)").
5. **If two artifacts disagree and neither can be traced to a higher rank, stop.** Surface the conflict to Carl/the team instead of picking silently (standing rules `:44`; workspace operating stance `AGENTS.md:5-7`).

---

## 3. Deliverable 2 - the before-implementing checklist

Nine steps, run in order, before any code change. This is the constitution's core loop; the PR template's Traceability section exists to prove steps 1-5 happened (report 12 `:582-588`).

| # | Step | Read / do | Anchor |
|---|---|---|---|
| 1 | Identify requirement IDs | Find your rows in `docs/01-requirements/rtm.md`; run `scripts/rtm-check.mjs` to catch duplicate, orphan, and coverage gaps (02-doc-architecture `:69`). No row for this behavior exists? Stop: new behavior enters through the change log first (`:79`), then gets an ID (`FR-NNN`, `NFR-<QUALITY>-NNN`, `UC-NN`, `TC-NNN`; IDs are stable, never recycled, `:211`; full scheme 02-doc-architecture `:184-190`). | Q3, `:88`, `:211` |
| 2 | Read the workflow | Read the main and alternate flow of the use case you touch in `docs/01-requirements/use-cases.md`, including the damage workflow `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` for anything condition-related (`:33`, `:87`). | Q2 |
| 3 | Read the affected entities | `docs/02-data/erd.md`, `data-dictionary.md` (field, type, nullable, default, constraints, key, description, example per column, `:203`), `constraints-index.md` (constraint -> business rule ID, `:97`). | D1, D2, D4 |
| 4 | Check the contract | `contracts/openapi.yaml`, `contracts/zod/`, `contracts/event-catalog.md`. If the change touches the boundary at all, stop: contract changes are their own dedicated PR with both subgroup reviewers and a version bump, never inside a feature PR (report 12 `:338-342`). | C1-C3 |
| 5 | Check the ADRs | Scan `docs/decisions/` for anything binding this change (stack lock, repo topology, session auth, centavo billing, damage baseline ownership; A2 list `:117`). A conflicting decision means a new ADR, not an argument in the PR (`:215`). | A2 |
| 6 | Write or update tests first | Test IDs embed the parent requirement (TC-007-1 tests FR-007, `:211`). Vitest against a real PG16/PGlite, no mocks for the DB layer (T1 `:124`). | T1 |
| 7 | Implement inside your boundary | Your subsystem only (`rentrack/` or `dormcare/`, CODEOWNERS route at report 12 `:744-775`), conventional commit (`:221`). | dev-standards file |
| 8 | Run validation and capture output | The five PR checks: `scripts/verify.sql` zero mismatch rows; migrations apply on a clean PG16; `scripts/check-contract-drift.ts` four assertions green; `scripts/rtm-check.mjs` coverage report; `openapi.yaml` lints (02-doc-architecture `:263`; master plan `:297-298`). Seeds reproduce the golden 1205 split (1100/1400/500) and the 5550 statement (`contracts/examples/1205-split.json`, `:99`). Exit code 0 is not evidence; the observed output is (`:223`, standing rules `:91`). | section 8 |
| 9 | Update docs if behavior changed | Fix the lower artifact in the same commit as the conflict resolution (02-doc-architecture `:163`): RTM row status, data dictionary, acceptance criteria, event catalog; log the change in `docs/00-pm/change-log.md` after G1 (`:79`, 02-doc-architecture `:285`). The PR template's "Docs updated: yes/no" field exists for exactly this (report 12 `:588`). | Q3, P5 |

Adapted, not new: steps 8-9 and the evidence rule come from the master plan's repo conventions (`:217-224`); the review shape adapts the workspace's multi-POV review loop (DBMS AGENTS.md `:33`) into the cross-subgroup review requirement for integration PRs (master plan `:222`). The checklist-as-a-gate itself is new (no workspace precedent for a formal pre-implement gate; CPD1's checklist at CONTRIBUTING `:125-135` is post-edit, not pre-implement).

---

## 4. Deliverable 3 - prohibited behaviors

Each line: the prohibition, then the source. Nothing here is a new rule; the consolidation is the new part.

### 4.1 Content prohibitions

1. **Do not invent business rules.** No threshold, workflow stage, fee, or acceptance criterion that is not in Q1, the RTM, or the constraint catalog. Fabrication rule of the project: "No fabrication. Every claim in a deliverable traces to a file, the IM, or a cited source" (`:269`).
2. **Do not add undocumented fields, tables, columns, endpoints, or event payloads.** The data dictionary (D2 `:95`) and `openapi.yaml` (C1 `:107`) are written first, in the same PR. An entity that appears in code but no requirement traces to it is an orphan by the DoD (`:296`).
3. **Do not change API or event schemas outside the contract PR.** No field added, renamed, retyped, or removed in `openapi.yaml`/Zod inside a feature PR; dedicated PR, both subgroup reviewers, version bump, after-or-through the G2 freeze (`:246-247`, report 12 `:338-342`).

### 4.2 Architecture prohibitions

4. **Do not bypass service boundaries.** No shared modules or cross-imports between `rentrack/` and `dormcare/`; no shared tables; scalar cross-system references only (`:31`).
5. **Do not touch the other system's database.** Two apps, two databases, REST only. The four events are the entire integration surface: `inspection-requests`, `verified-charges`, `space-restrictions`, `space-clearances` (`:31`).
6. **Do not weaken validation to make something pass.** Database constraints, Zod validation, argon2id hashing, HMAC-SHA256 verification with its 5-minute skew and key-id rotation slot, the exclusion constraint on bed-space, capacity and overlap rejection all stay exactly as specified (`:30`, `:32`; env names report 12 `:537-548`).
7. **Do not delete or rewrite history.** Data side: append-only history and the audit log are must-survive (`:32`). Git side: no `reset --hard`, no `clean -fd`, no history rewrites, no force-push to `main`, ever (standing rules `:74`); a bad direct push is reverted through a PR with the event logged, never by rewriting (report 12 `:999`).

### 4.3 Process prohibitions

8. **No secrets anywhere.** Not in code, commits, logs, docs, PR text, issues, or memory files (standing rules `:77`, `:81`, `:84`). `.env` stays untracked; `.env.example` carries placeholders only (`:68`). A found credential is reported and redacted, never moved (standing rules `:77`). Before the first push and again before the defense: the one-time key grep from report 12 `:957-961`, expected output: no matches.
9. **No direct pushes to `main`, no self-merge.** Every change lands through a PR with one approval from the CODEOWNERS path owner, no self-approval; integration PRs (contract touched, or both subsystems changed) get one reviewer from each subgroup (`:222`; CPD1 CONTRIBUTING `:109` "Do not merge your own PR"; fallback convention rule report 12 `:992-999`).
10. **Do not edit or commit the historical record.** `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, `03-Joint-Concept/` live outside the repo and stay untouched (`:161`, `:187`).
11. **Do not commit forbidden files.** `node_modules/`, `dist/`, dumps, `pgdata/`, `.env`, `MEMORY.md`, `JOURNAL.md`, `.agents/` (report 12 `:381-445`; workspace `AGENTS.md:69`; report 12 `:795`).
12. **Do not skip or soften gates.** No scope entry without a swap (`:79`, `:241`); no dependency version bumps within 48 hours of the defense (`16-DevOps-Deploy.md:27`, carried in report 12 `:939`); no claiming done without the four-part evidence (artifact inspected, command run, observed output, verification level; `:299`, standing rules `:98`).
13. **Do not claim unprobed facts.** No capability, flag, path, or API parameter stated without probing it first (standing rules `:99`, `:106`).
14. **Do not violate writing rules in repo docs.** No em dashes, no emoji, present tense for current state, identifiers preserved exactly (`:219-220`, workspace `AGENTS.md:119-123`).

---

## 5. Deliverable 4 - file map: which document answers which concern

Paths are repo-relative (repo root = `DBMS/Project/04-Joint-Project/`, master plan `:164`). Canonical filenames and owners are fixed by 02-doc-architecture section 1 (`:31-157`); this table indexes them by the question an agent arrives with. Folder tree from master plan section 4 (`:163-184`); deliverable IDs from the catalog (`:65-155`); `[PROPOSED]` names per 02 and not yet team-accepted.

| If the question is | Read | ID |
|---|---|---|
| What must the system do? | `docs/01-requirements/prd.md` | Q1 (`:86`) |
| How does the workflow branch? | `docs/01-requirements/use-cases.md` | Q2 (`:87`) |
| Which requirement does this code serve, and what tests cover it? | `docs/01-requirements/rtm.md` | Q3 (`:88`) |
| Is this rule an invariant? | `docs/02-data/constraints-index.md` + Q1 acceptance criteria | D4 (`:97`) |
| What does the data model look like, and why is it shaped this way? | `docs/02-data/erd.md`, `merge-log.md`, `data-dictionary.md`, `normalization.md` | D1-D3 (`:94-96`) |
| What does a table/column mean? | `docs/02-data/data-dictionary.md` | D2 (`:95`) |
| How does pre-move-in damage flow across systems? | `docs/02-data/damage-integration-flow.md` | D7 (`:100`) |
| What crosses the system boundary? | `contracts/openapi.yaml` | C1 (`:107`) |
| What does the runtime validator enforce? | `contracts/zod/` | C2 (`:108`) |
| What are the four events, and their idempotency/ordering rules? | `contracts/event-catalog.md` | C3 (`:109`) |
| How does HMAC signing, skew, retry, and reconcile work? | `contracts/integration-rules.md` | C4 (`:110`); name `[PROPOSED]`, fixed as L3-13 at 02-doc-architecture `:89` |
| How does the UI behave (routes, flows, role visibility)? | `docs/04-ui/page-map.md`, `flow-specs.md`, `role-visibility.md` | `[PROPOSED]` L4-1..L4-3, 02-doc-architecture `:104-108`; not accepted yet, and not in the master plan catalog |
| How is the system structured and deployed? | `docs/03-architecture/c4-context.md`, `c4-containers.md`, `deployment.md` | A1 (`:116`) |
| What are the security/privacy obligations? | `docs/03-architecture/security-privacy.md` | A3 (`:118`) |
| Why was this decided, and is it superseded? | `docs/decisions/` (`0001-...md`, log table in its README) | A2 (`:117`, `:215`) |
| How do we test, and what counts as evidence? | `docs/04-qa/test-plan.md`, `uat-scripts.md`, `evidence/` | T1-T3 (`:124-126`) |
| How do we run, deploy, back up, roll back? | `docs/05-ops/deployment-runbook.md` | O1 (`:132`) |
| Who owns what path? | `CODEOWNERS` + `docs/00-pm/` RACI once P3 lands (report 12 `:783`) | P3 (`:77`) |
| How do we run this repo (branch, commit, PR)? | `CONTRIBUTING.md` | R2 (`:68`) |
| How does an agent decide what is true? | `AGENTS.md` (this spec's target) | new |
| What is the engineering quality bar? | dev-standards file (section 8) | new, sibling |
| Where do deliverables stand? | `docs/README.md` deliverable map | report 12 `:792` |

Workspace-side, outside the repo, read-only for repo work:

- Plan of record: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (DBMS MEMORY `:39`).
- Blueprint layer: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` reports 01-14 plus V1-V3, and `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/` (this file, 02-doc-architecture, the business-rules and invariants books `08-business-rules.md` / `09-invariants.md` that feed the PRD and constraint catalog). Planning record, never committed (`02-doc-architecture-v2.md:303`).
- Historical sources: `DBMS/Project/01-RENTRACK-Group4/` (01-PRD through 18), `02-DORMCARE-Group5/`, `03-Joint-Concept/`.
- Course rules: `DBMS/Course-Materials/IM/`, skills `dbms-knowledge` / `dbms-activity` (DBMS AGENTS.md `:26-27`) - these govern graded course answers, not repo code (deliberate boundary, section 9).

---

## 6. Deliverable 5 - memory and progress protocol

### 6.1 What agents update inside the repo (committed, team-visible)

| Thing | When | Precedent |
|---|---|---|
| PR Traceability block (requirement ID, RTM impact, subsystem, contract impact, docs updated) | every PR | report 12 `:582-588` |
| `docs/01-requirements/rtm.md` row (status, test IDs, owner) | requirement or test changes | `:88` |
| `docs/README.md` deliverable status | artifact lands; "nothing is marked done without evidence" | report 12 `:792`, `:299` |
| `docs/00-pm/change-log.md` entry | anything entering scope (swap rule) | `:79`, `:241` |
| Evidence under `docs/04-qa/evidence/` | every executed check | `:126` |
| ADR in `docs/decisions/` | a decision is made | `:215` |
| Issue and project-board status | task moves state | `:67` |
| Contract version bump | contract change PR | `:107`, report 12 `:338-342` |

The repo has **no `MEMORY.md` and no `JOURNAL.md`**. That is deliberate: workspace `AGENTS.md:69` and report 12 `:795` forbid them in-repo, and `.gitignore` covers them anyway (report 12 `:436-441`).

### 6.2 What stays in the academic workspace

- `DBMS/MEMORY.md` + `DBMS/JOURNAL.md`: state changes and event lines, same turn as the work (workspace `AGENTS.md:53-56`). The repo lives at `DBMS/Project/04-Joint-Project/`, so DBMS is the memory home for repo work; workspace-level events go to the root trio (`:57`).
- Root `KANBAN.html`: deliverable status changes (`:58`, `:124`).
- Resume Point refresh at session end for every folder worked in (`:60`).
- `.commandcode/plans/`: plans of record; check before large work (`:47`).
- After repo setup: same-turn trio of updates - `DBMS/MEMORY.md` (repo URL, topology, protection outcome, invites), one `DBMS/JOURNAL.md` line with the repo URL as evidence, root KANBAN `dbms-repo` card (02-doc-architecture `:310`; report 12 `:1153-1157`).

### 6.3 Resume story for each kind of agent

- **Agent with workspace access** (this is the normal case): read root `AGENTS.md` + `MEMORY.md`, then `DBMS/AGENTS.md` + `DBMS/MEMORY.md` + newest `DBMS/JOURNAL.md` entries, then the plan (workspace `AGENTS.md:42-49`), then the repo's `AGENTS.md`.
- **Agent with repo access only** (a teammate's harness, or a CI-style agent): resume from `git log`, `docs/README.md` status column, `docs/01-requirements/rtm.md` status, open issues/board columns, and the PR template of the branch in flight. The constitution must therefore keep those four artifacts authoritative and current; anything only in workspace memory is invisible to such an agent `[INFERRED]`.
- **Never** carry secrets, tokens, or wholesale private content into any memory file (workspace `AGENTS.md:66`; standing rules `:77`).

---

## 7. Deliverable 6 - per-harness notes and harness neutrality

### 7.1 How each harness finds the file (adapted from workspace `AGENTS.md:75-83`)

| Harness | Context loading | Consequence for the repo constitution |
|---|---|---|
| Command Code | root file + `.commandcode/`; subdirectory `AGENTS.md` loads on demand when files there are read; `@path` imports expand (workspace `AGENTS.md:77`) | loads reliably once an agent touches repo files; `@` imports work but must never be required |
| Codex CLI | chains `AGENTS.md` project root down to working directory, concatenated (`:78`) | every line costs prompt space; keep the file short; workspace and repo files both appear, so the repo file may assume the workspace file's existence only in the pointer section |
| OpenCode | v1 uses only the nearest `AGENTS.md`, so a repo file hides the workspace root one; v2 merges root-ward (`:79`) | the repo file must be self-sufficient: an OpenCode v1 agent sees nothing else |
| Hermes | loads the `AGENTS.md` chain inside a git repo; outside one, only the working directory's file (`:80`) | the repo is a git repo, so the chain applies; `[INFERRED]` chain composition (repo root vs workspace root) unverified |
| ZCode | workspace-root `AGENTS.md` only, no nested scan, no imports (`:81`) | never sees the repo file; therefore no rule that exists only in the repo file may be a safety rule |
| Antigravity | workspace-root file plus `.agents/rules/` (`:82`) | same blind spot as ZCode; optional mitigation `[INFERRED]`: a one-line rule file under workspace `.agents/rules/` pointing at the repo constitution (workspace-side write, needs Carl's go) |
| Cline | project root `AGENTS.md` plus `.clinerules/` (`:83`) | same blind spot when "project root" resolves to the workspace root |

ALERTO precedent for nested repos: a tiny local `AGENTS.md` pointer kept out of git (workspace `AGENTS.md:85`, exclude file `ALERTO/ALERTO-Manuscript/.git/info/exclude:9`). That pattern serves single-owner repos; for this eight-member repo see decision C1 (section 1.2).

### 7.2 How the repo `AGENTS.md` stays harness-neutral

1. Plain markdown only. No `@` imports, no harness-specific directives, no tool invocation syntax. (DBMS AGENTS.md `:7` uses an `@./MEMORY.md` import with an escape-hatch note; the repo file has nothing to import, so it carries none.)
2. Self-sufficient: a reader who has never seen the workspace root file must be able to obey every rule (workspace `AGENTS.md:73`, `:79` - "subject files are self-sufficient by design").
3. Repo-relative paths in the body; absolute workspace paths confined to one clearly labeled "workspace-side pointers" block, so a teammate's clone stays coherent.
4. No rule whose violation is dangerous exists only in this file - the safety subset (secrets, history, direct pushes, evidence) is stated here in full precisely because ZCode/Antigravity/Cline agents may never read it. Carl's personal gates (outward sends, blast radius) stay in his standing rules and are referenced, not duplicated (standing rules `:3`, `:69-77`).
5. Size target `[INFERRED]`: about 120-160 lines. Codex concatenates files, so an oversized constitution taxes every session; depth lives in the linked documents, not in the constitution.

---

## 8. Deliverable 7 - definition of done for an agent task

Short form, for the bottom of the constitution's own section (about 8 lines):

1. Requirement IDs named in the PR traceability block; RTM row updated.
2. Tests written or updated before the change, green, output captured and pasted. Exit code 0 is not evidence (`:299`).
3. Validation run and observed: `verify.sql` zero mismatch rows, clean-PG16 migration apply, `check-contract-drift.ts` green, `rtm-check.mjs` coverage report, `openapi.yaml` lint, golden seeds (1205 split 1100/1400/500, 5550 statement) (`:297-298`; 02-doc-architecture `:263`).
4. Docs updated wherever behavior changed; change-log entry when scope moved.
5. One approval from the CODEOWNERS path owner (two reviewers, one per subgroup, for integration PRs); squash merge; branch deleted (`:222`).
6. Workspace duties same turn for agents hosted here: `DBMS/MEMORY.md`, `DBMS/JOURNAL.md`, `KANBAN.html` when status changed (workspace `AGENTS.md:53-58`).

Full bar (code style, test shape, review depth): the **dev-standards file**, a sibling deliverable in this V2 blueprint folder. Status on 2026-10-02: folder listing shows `01-` through `09-` and `11-` through `15-`; no dev-standards file is on disk yet, and no source names its number (searched: `dev-standards` matches only this file). `[INFERRED]` it arrives as a later sibling; the constitution must carry its final filename once it exists. Until then the constitution points at this section; once the repo exists, the same content should be referenced from `CONTRIBUTING.md` section 0's read-first table (report 12 `:286-292`). Related rule already fixed elsewhere: the per-artifact lifecycle (draft, verification, multi-POV critique, consolidation, final check) is L7-4 at 02-doc-architecture `:136`, and doc work follows it; dev-standards covers the code side.

---

## 9. Adapted from workspace precedent vs new

### 9.1 Adapted (keep the source, re-scope to the repo)

| Element | Precedent | What changes |
|---|---|---|
| Read-before-work path | workspace `AGENTS.md:42-49` | repo file first when inside the repo, then workspace trio |
| Self-sufficient local contract | workspace `AGENTS.md:73`; DBMS AGENTS.md `:4-6` | no MEMORY/JOURNAL line: those files do not exist in-repo |
| Evidence rule ("done means I can see it") | master plan `:223`, `:299`; standing rules `:88-102` | applied to code tasks: captured test/SQL output instead of rendered answers |
| Branching, conventional commits, PR protocol | CPD1 CONTRIBUTING `:36-47`, `:51-66`, `:103-114` (via report 12 `:273-368`) | already lands in `CONTRIBUTING.md`; constitution references, does not restate |
| One writer per folder / CODEOWNERS | SPPQ `docs/roles.md:35` pattern via report 12 `:300-305` | contracts single owner `@cikeyz` (report 12 `:762`) |
| Multi-POV review loop | DBMS AGENTS.md `:33` | becomes cross-subgroup PR review for integration code (`:222`) |
| Writing rules (hyphens, no emoji, present tense, preserve identifiers) | workspace `AGENTS.md:119-123` | copied verbatim into the constitution's style section |
| Nested-repo awareness, git-history rules, secrets rules | workspace `AGENTS.md:27`; standing rules `:74`, `:77` | restated in repo terms so teammates' agents get them |
| Citation discipline (`path:line`, not-found register) | report 12 `:13-49`, `:41-48` | constitution inherits the "mark what was not found" habit |

### 9.2 Deliberately not ported (or ported only in a narrowed scope)

- **IM-first answer priority** (DBMS AGENTS.md `:32`, `dbms-knowledge` skill): orders sources for graded course answers, not code. Ported only in the narrowed scope 02 itself adopts - IM-first for course-content claims such as defense talking points and the Module 7 mapping (02-doc-architecture `:176`); never as the decider for a code or contract dispute, where section 2's order rules. The constitution states both halves so no agent applies "IM first" to a billing bug.
- **Activity submission conventions** (file naming `ORTIZ_ACTIVITY-NN`, MD-only editing, DBMS AGENTS.md `:31`): submission mechanics for coursework, irrelevant to the repo. The MD-only habit survives only as 02 lifecycle rule 9 for doc work (02-doc-architecture `:289`).
- **The ALERTO local-pointer pattern** (workspace `AGENTS.md:85`): single-owner assumption; superseded by decision C1 (section 1.2).

### 9.3 New or first consolidated here

- The precedence ladder: **adopted** from 02-doc-architecture section 2 (`:161-176`) so the swarm ships one order, plus the mapping analysis (2.2) and five additional tie-break sub-rules (2.3) written in this file.
- The nine-step before-implementing checklist as a gate (section 3).
- The consolidated prohibition list (section 4) - every rule individually exists in precedents; no workspace or blueprint file collects them.
- The concern-to-question index over the canonical file map (section 5); the map itself is 02-doc-architecture's.
- The in-repo vs workspace memory split and the repo-only resume story (section 6).
- Decision C1 (committed vs excluded constitution) and the amendments it forces in report 12, master plan `:188`, and 02 `:133`/`:302` (section 1.2).
- The per-harness consequences table (section 7.1) - the harness table exists at workspace `AGENTS.md:75-83`, but its repo-specific consequences are new.
- The agent-task definition of done linked to the dev-standards file (section 8).

---

## 10. Proposed outline of the repo `AGENTS.md` (ready to write once C1 is decided)

Target: about 120-160 lines, plain markdown, hyphens only, no emoji, repo-relative paths.

1. **Purpose and audience** - what this file is; agents obey it, humans read `CONTRIBUTING.md`; a divergence between the two is reported to Carl. Includes the boundary note: activity conventions do not apply here, and IM-first applies only to course-content claims (section 9.2).
2. **Read these first** - five-item table: `README.md`, `docs/01-requirements/rtm.md`, `contracts/openapi.yaml`, `docs/decisions/`, `CONTRIBUTING.md` (pattern: report 12 `:286-292`).
3. **Source-of-truth precedence** - the adopted 10-rank order (section 2.1) plus tie-break sub-rules (2.3), condensed to one screen.
4. **Before you implement** - the nine-step checklist (section 3, one line per step).
5. **Prohibited** - the 14 prohibitions (section 4, one line each with inline citation).
6. **Where to look** - the file map (section 5, the concern-to-path table, trimmed).
7. **Progress and memory** - what to update in-repo (section 6.1); workspace duties only for agents hosted in Carl's workspace (section 6.2); never commit memory files or secrets.
8. **Definition of done** - section 8's six points plus the dev-standards link.
9. **Workspace-side pointers** - the one labeled block: plan of record, blueprint folder, historical sources, harness caveat (section 7.1 summary, one line).

---

## 11. Open items

| # | Item | Owner |
|---|---|---|
| C1 | Committed vs excluded `AGENTS.md`: if committed, four amendments (report 12 `:437`, report 12 `:161-169` + master plan `:188`, report 12 `:1118`/`:1083`, 02-doc-architecture `:133`/`:302`); if excluded, the README fallback in section 1.2 | Carl |
| C2 | Exact dev-standards filename for the section 8 link (not on disk in the V2 folder as of 2026-10-02) | V2 swarm index |
| C3 | `contracts/integration-rules.md` name is `[PROPOSED]` at 02-doc-architecture `:89`; needs team accept at G1 like every 02 proposal (`:16`) | team at G1 |
| C4 | Optional Antigravity `.agents/rules/` pointer (section 7.1) | Carl, only if Antigravity is used on this repo |
| C5 | Whether `CONTRIBUTING.md` section 0 gains an `AGENTS.md` row once C1 lands | repo admin at setup |
| C6 | Five additional tie-break sub-rules (section 2.3) are this file's proposals on top of 02 `:176`; accept or drop with the constitution | team at G1 |

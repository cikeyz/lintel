# AGENTS.md - Repository Agent Constitution

This file is the agent constitution for this repository. Coding agents obey it.
Humans read `CONTRIBUTING.md`; agents read both. Where this file and
`CONTRIBUTING.md` state the same rule, the wording must match; a divergence is
a defect and is reported to Carl.

Topology note: this repository follows the fused decision - one application,
one PostgreSQL database, one user interface. Planning documents that describe
two applications joined by REST are inputs, not the target. Current authoring
status lives in docs/README.md; authored documents do not imply a passed gate
or existing application/database implementation.

## Read These First

| Document | Why | Status |
|---|---|---|
| `README.md` | What the system is, the stack, the layout | exists |
| `CONTRIBUTING.md` | Branching, commits, PR flow, evidence rule | exists |
| `docs/01-requirements/prd.md` | Requirement text, scope, personas | authored (v0.2; G1 review pending) |
| `docs/01-requirements/rtm.md` | Requirement IDs and trace rows | authored (v0.2; G1 review pending) |
| `docs/01-requirements/use-cases.md` | Flows the system must support | authored (v0.2; G1 review pending) |
| `contracts/openapi.yaml` | The API contract | authored 1.18.0; independent review/G2 freeze pending |
| `docs/decisions/` | Accepted decisions that bind changes | authored; independent review pending |
| `docs/02-data/data-dictionary.md` | Column and constraint truth | reviewed v0.2; isolated PG16 foundation applied; formal gates pending |

## Source of Truth (highest wins)

1. Professor instruction and the graded rubric once confirmed. Nothing
   outranks the grader.
2. Accepted ADRs in `docs/decisions/`. A newer superseding ADR outranks the
   one it supersedes. Proposed ADRs outrank nothing.
3. `docs/01-requirements/prd.md` for requirement text and
   `docs/01-requirements/rtm.md` for trace rows. If they diverge, the PRD wins
   and the RTM is fixed. (Authored live files; G1 review pending.)
4. `contracts/openapi.yaml`, once frozen, for wire behavior: paths, fields,
   codes, scopes. Code bows to the frozen contract; it changes only through a
   dedicated PR plus a version bump. (Phase 1 file.)
5. Applied DDL on a clean PostgreSQL 16 instance plus the golden fixture for
   data truth. The graded database and golden numbers outrank any diagram.
6. `docs/02-data/data-dictionary.md` and `docs/02-data/constraints-index.md` for column and
   constraint truth. (Reviewed live files; isolated PG16 foundation evidence exists; formal gates pending.)
7. `docs/03-architecture/security-privacy.md` for auth, scope, audit, and
   secret rules. (Authored control plan; execution pending.)
8. `docs/08-operations/deployment-runbook.md` for environment, port, command,
   and rollback truth on defense day. (Authored; implementation commands pending.)
9. Application code and seeds. Code never silently redefines a doc above it; a
   code change that contradicts a higher document is a defect, not a decision.
10. Presentations, the user manual, and brand docs. They explain the truth;
    they never set it.

Side conditions: the lower artifact is fixed in the same commit as the change;
after the scope freeze, fixes are logged in `docs/00-pm/change-log.md`.
Tie-breaks: the course IM decides course-content claims, never code disputes (exception: for cardinality modeling, the course lesson deck at `docs/reference/course-slides/Lesson-02.md` Slide 7 outranks the IM);
no fabrication - every claim traces to a file or a cited source; counts are
computed by script, never eyeballed.

## Before You Implement

1. Identify the requirement IDs in `docs/01-requirements/rtm.md`. No
   row for the behavior? Stop: new behavior enters through the change log
   first, then gets an ID. IDs are stable and never recycled.
2. Read the use case you touch, including its alternate flows.
3. Read the affected entities: ERD, data dictionary, constraint catalog.
4. Check the contract. If the change touches a path, field, code, or scope,
   stop: contract changes are their own dedicated PR with a second reviewer and
   a version bump, never inside a feature PR.
5. Check `docs/decisions/` for anything binding the change. A conflicting
   decision means a new ADR, not an argument in the PR.
6. Write or update tests first. Test IDs embed the parent requirement. Database
   tests run against a real PostgreSQL instance, not mocks.
7. Implement inside your owned path only.
8. Run the validation set and capture the output. Exit code 0 is not evidence;
   the observed output is.
9. Update every doc the behavior change touches, in the same commit.

## Prohibited

1. Do not invent business rules. No threshold, workflow stage, fee, or
   acceptance criterion that is not in the requirements or the constraint
   catalog.
2. Do not add undocumented fields, tables, columns, endpoints, or event
   payloads. The data dictionary and the contract are written first, in the
   same PR.
3. Do not change API or schema contracts outside their dedicated PR, and never
   inside a feature PR.
4. Do not bypass module ownership. Migrations, seeds, schema, and contract
   files have one owner each; no orphan tables and no direct edits to applied
   migrations. A fix to shipped DDL is a new migration.
5. Do not weaken validation to make something pass. Database constraints, Zod
   validation, password hashing parameters, capacity checks, and overlap checks
   stay exactly as specified.
6. Do not delete or rewrite history. Data-side history and the audit log are
   append-only; corrections are reversals or new rows. Git-side: no
   `reset --hard`, no `clean -fd`, no history rewrites, no force-push to any
   branch.
7. No secrets anywhere: not in code, commits, logs, docs, PR text, issues, or
   memory files. `.env` stays untracked; `.env.example` carries placeholders
   only.
8. No direct commits or pushes to `main`, no self-merge or self-approval. Every change lands through a PR
   with one approval from the CODEOWNERS path owner.
9. Do not edit or commit the historical record. The frozen snapshots under
   `docs/reference/historical/` and the live source folders outside this
   repository stay untouched.
10. Do not commit forbidden files: `node_modules/`, build output, dumps, PG
    data directories, `.env`, `MEMORY.md`, `JOURNAL.md`, `.agents/`.
11. Do not skip or soften gates. No scope entry without a swap; no dependency
    version bumps within 48 hours of a defense; no claiming done without the
    observed evidence.
12. Do not claim unprobed facts. No capability, flag, path, or API parameter
    stated without probing it first.
13. Do not violate the writing rules in repo docs: no em dashes, no emoji,
    present tense for current state, identifiers preserved exactly.
14. Do not commit MEMORY.md or JOURNAL.md to version control. Local on-disk memory files at the repository root are permitted for agent continuity, but must remain gitignored and never committed.

## Where to Look

| Question | Read | Status |
|---|---|---|
| What must the system do? | `docs/01-requirements/prd.md` | authored (v0.2; G1 review pending) |
| Which requirement does this code serve? | `docs/01-requirements/rtm.md` | authored (v0.2; G1 review pending) |
| What flows must the system support? | `docs/01-requirements/use-cases.md` | authored (v0.2; G1 review pending) |
| What does the data model look like? | `docs/02-data/erd-draft.md` (target erd.md at freeze), `docs/02-data/damage-flow-draft.md` | exists (draft) |
| What does a table or column mean? | `docs/02-data/data-dictionary.md`, `docs/02-data/constraints-index.md` | reviewed v0.2; isolated PG16 foundation applied; formal gates pending |
| What is the API surface? | `contracts/openapi.yaml`, `docs/05-api/` | authored 1.18.0; app/ implements the routes listed in app/README.md |
| Why was this decided? | `docs/decisions/` | Phase 1 |
| How is the system structured? | `docs/03-architecture/` | authored target; not deployed |
| How do we test, and what is evidence? | `docs/07-testing/` | native PG16 foundation evidence; application acceptance pending |
| How do we run, deploy, roll back? | `docs/08-operations/` | DB commands exercised; no built app |
| What is the brand treatment and naming rule? | `docs/06-brand/brand-guide.md` | exists (locked 2026-10-02) |
| Where do scope-change fixes get logged? | `docs/00-pm/change-log.md` | exists (starter) |
| Who owns what path? | `.github/CODEOWNERS` | exists |
| How do we run this repo? | `CONTRIBUTING.md` | exists |
| Where do deliverables stand? | `docs/README.md` | exists |

## Progress and Memory

Update in-repo (committed, team-visible): the PR traceability block; the RTM row
when requirements or tests change; the `docs/README.md` status index when an
artifact lands; the change log when scope moves; evidence under
`docs/07-testing/evidence/`; an ADR when a decision is made; issue and board
status; the contract version on a contract PR.

Local on-disk `MEMORY.md` and `JOURNAL.md` at the repository root are
permitted for agent continuity, but must remain gitignored and never
committed (rule 14). Never carry secrets or private content into any
memory file.

## Definition of Done

1. Requirement IDs named in the PR traceability block; RTM row updated.
2. Tests written or updated before the change, green, with output captured and
   pasted.
3. Validation run and observed: migrations apply on a clean PostgreSQL 16,
   verify SQL reports zero mismatches, contract drift checks are green, seeds
   reproduce the golden numbers.
4. Docs updated wherever behavior changed; a change-log entry when scope moved.
5. One approval from the CODEOWNERS path owner; contract changes get a second
   reviewer; squash merge; branch deleted.
6. Hygiene verified: local memory files and temporary caches remain untracked; zero forbidden files in git status.

## Phase 1 Deliverables

Current state is in the layer READMEs and docs/README.md. The PM, requirement,
data, architecture, UI, QA plan, runbook and development artifacts are authored.
The existing draft ERD/damage names remain until an actual G1 freeze. The
dedicated API contract change is authored separately; freeze remains at G2. Formal G1/G2 sign-off, the user manual and defense/submission work remain pending.
The proposed isolated PG16 foundation has native evidence; no application acceptance is inferred.

The catalog below lists target artifacts, not a claim that every target path
exists or that a gate is passed:

- `docs/00-pm/charter.md`
- `docs/00-pm/wbs-schedule.md`
- `docs/00-pm/raci.md`
- `docs/00-pm/risk-register.md`
- `docs/00-pm/templates/`
- `docs/00-pm/minutes/`
- `docs/00-pm/status/`
- `docs/01-requirements/use-case-diagram.drawio`
- `docs/02-data/exports/`
- `docs/02-data/merge-log.md`
- `docs/02-data/damage-integration-flow.md`
- `docs/03-architecture/c4-context.md`
- `docs/03-architecture/c4-containers.md`
- `docs/03-architecture/deployment.md`
- `docs/04-ui/page-map.md`
- `docs/04-ui/flow-specs.md`
- `docs/04-ui/role-visibility.md`
- `docs/06-brand/naming-conventions.md`
- `docs/06-brand/logo-usage.md`
- `docs/06-brand/brand-decision.md`
- `docs/07-testing/test-plan.md`
- `docs/07-testing/uat-scripts.md`
- `docs/07-testing/evidence/`
- `docs/08-operations/user-manual.md`
- `docs/09-development/dev-standards.md`
- `docs/presentations/final-defense/`
- `contracts/zod/`
- `contracts/examples/`
- `docs/03-architecture/security-privacy.md`
- `docs/08-operations/deployment-runbook.md`
- `contracts/openapi.yaml`

## Harness Neutrality

This file is plain markdown, self-sufficient, and carries no imports or
harness-specific directives. Repo-relative paths are used throughout, with
repo-relative paths only. Agents whose harness does not load
nested files should be pointed at this file manually. A rule whose violation is
dangerous is stated here in full on purpose, because some harnesses never see
the workspace contract.

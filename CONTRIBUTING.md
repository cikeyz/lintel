# Contributing to the Merged Project

Standard operating procedure for all eight members of the merged team. Read it
once before your first edit, then use it as a checklist.

> Group-facing source of truth for how this repo runs. If anything here is
> unclear or contradicts how the repo actually behaves, tell Carl so it can be
> fixed.

---

## 0. Read These First

| Document | Why |
|---|---|
| `README.md` | What the fused system is, the stack, and the layout |
| `docs/01-requirements/rtm.md` | Your requirement IDs (authored v0.2; G1 review pending) |
| `contracts/openapi.yaml` | The API contract (authored 1.13.0; G2 freeze pending) |
| `docs/09-development/README.md` | Where the development standards will live |
| `AGENTS.md` | The rules an agent must follow in this repo |

---

## 1. Repository Map

| Path | What it is | Rules |
|---|---|---|
| `README.md` `LICENSE.md` `CONTRIBUTING.md` `AGENTS.md` | Foundation files | Governance; changes need Carl's review |
| `.github/` | PR template, issue forms, `.github/CODEOWNERS` | Repo governance |
| `docs/` | All project documentation, split by layer | One writer per folder; see `.github/CODEOWNERS` |
| `docs/00-pm/` ... `docs/09-development/` | PM, requirements, data, architecture, UI, API, brand, testing, operations, development | Authored layer by layer; stub READMEs list what is planned |
| `docs/decisions/` | Architecture decision records | ADRs are immutable once accepted; supersede, never edit |
| `docs/presentations/` | Representation and defense materials | Export PDFs alongside editable sources |
| `contracts/` | The API contract: `contracts/openapi.yaml`, `contracts/zod/`, fixtures | Frozen per version; dedicated PRs only |
| `db/` | Single-schema migrations, seeds, verify SQL | Migrations are ordered and immutable once applied |
| Historical source folders (frozen snapshots under `docs/reference/historical/`) | `docs/reference/historical/01-RENTRACK-Group4/`, `docs/reference/historical/02-DORMCARE-Group5/`, `docs/reference/historical/03-Joint-Concept/` | Read-only. Never edit, never commit |

---

## 2. One Writer Per Folder

Each path has exactly one authoring owner, listed in `.github/CODEOWNERS`. You
write in your folder; everyone else reviews it. A thing two people own is a
thing nobody owns. Integration changes that span modules get one reviewer from
each module. Owners for the docs layers beyond the catch-all land with the
Phase 1 RACI; until then `.github/CODEOWNERS` routes them to Carl.

---

## 3. Branching

No direct commits or pushes to `main`, no self-merge or self-approval. One branch per small task, merged within
3 days.

| Prefix | Use for | Example |
|---|---|---|
| `feat/` | a feature | `feat/ck-billing-run` |
| `fix/` | a defect | `fix/rp-bed-capacity-409` |
| `docs/` | documentation | `docs/vh-data-dictionary` |
| `test/` | tests and evidence | `test/ap-occupancy-sql` |

Append your initials: `ck`, `rl`, `xp`, `ap`, `me`, `vg`, `mj`, `lm`. Add a
scope in parentheses on the PR title when it helps routing:
`feat(billing): ...`.

---

## 4. Commit Messages (Conventional Commits)

Format: `type: active-voice description`. Types: `feat`, `fix`, `docs`,
`refactor`, `test`, `chore`. Active voice, present tense ("add", not "added").
The title states what the change does. One artifact or one feature per PR.
Commits inside the branch can be messy; squash-merge erases them, the PR title
is what survives.

---

## 5. Pull Request and Review Protocol

1. Branch off a fresh `main`, push, and open a PR against `main` with the
   template.
2. Get one approval from the path owner in `.github/CODEOWNERS`. No self-approval.
3. Contract changes (`contracts/openapi.yaml`, `contracts/zod/`) are their own
   dedicated PR with a second reviewer and a version bump. Never inside a
   feature PR.
4. Carl merges, squash only; the branch is deleted after merge.
5. Pull `main` before starting anything new.

---

## 6. The Contract Is Kept Whole

The API contract and its runtime Zod mirror change together, in the same
commit, through a dedicated PR. The contract is additive within a version:
optional fields, new endpoints, new enum values with a fallback. Renames,
removals, and retypes are a version bump, never an edit in place.

---

## 7. Evidence Rule

Done means it can be seen: pushed commit, captured test output, SQL result
with row counts, rendered diagram, migrations applied on a clean PostgreSQL 16.
Exit code 0 is not evidence; the observed output is. Paste it in the PR.

---

## 8. Onboarding Drill

The behaviors that prevent disasters: always branch off fresh `main`; never
work on `main`; never `push --force`; never commit `node_modules/`, `.env`,
credentials, dumps, large binaries, `MEMORY.md`, or `JOURNAL.md`; if conflicted or lost, stop and ask
instead of rewriting history. No `reset --hard`, no `clean -fd`, no history
rewrites.

---

## 9. Line Endings and File Hygiene

`.gitattributes` enforces LF for all text files on every platform. Do not fight
it. Do not commit editors, virtual environments, logs, temps, dumps, or memory
files. If your change list shows something unfamiliar, leave it uncommitted and
ask Carl.

---

## 10. Quick Checklist for a Typical Contribution

1. `main` pulled and up to date.
2. New branch: `feat/<what-you-are-doing>` with your initials.
3. Edit only inside your owned path.
4. Mirror every paired change in the same commit (contract plus Zod, migration
   plus data dictionary plus constraint catalog).
5. Commit with a conventional message.
6. Open a PR against `main`; fill in traceability and paste evidence.
7. One approval from the path owner; contract PRs get a second reviewer.
8. Carl squash-merges; branch deleted; pull `main`.

# DBMS Final Project - Merged RENTRACK + DORMCARE - Master Execution Plan

Version: v1.0 (2026-10-02). Status: DRAFT, awaiting Carl's approval.
This is the baseline of record for the merged project. Nothing has been built yet by design ("do not build anything yet").
Companion sources of record: `DBMS/Project/01-RENTRACK-Group4/` (01-PRD through 18-Merge-Readiness), `DBMS/Project/02-DORMCARE-Group5/`, `DBMS/Project/03-Joint-Concept/`.

---

## 1. Context and locked facts

### 1.1 What happened

- Proposal (RENTRACK Group 4 + DORMCARE Group 5) submitted Fri 2026-09-18.
- Presented in person to Engr. Florinda Hortal Oquindo on Sat 2026-09-26. Both accepted; merge allowed.
- Recorded feedback (source: `DBMS/MEMORY.md:7`, `KANBAN.html:590`, `DBMS/Project/README.md:44`):
  - "Trim/merge RENTRACK's 16 entities."
  - "Integrate pre-move-in damages into DORMCARE's contract/system."
- New deliverables from that meeting: combined ERD optimization, GitHub repo setup, re-presentation on Sat 2026-10-03 (SAT class window 4:30-6:00 PM / 6:00-9:00 PM).

### 1.2 Evidence gaps (read before trusting the "locked facts")

- There is no raw transcript, recording, photo, or class note of the Sep 26 session anywhere in `DBMS/`. Every comment above is Carl's recap (logged 2026-10-01). Treat exact wording as approximate.
- "Trim the 16 entities" has no stated target count.
- "Into DORMCARE's contract" is ambiguous: no Contract entity exists in any file from either group. Two readings: (a) the rental contract/tenancy object (pre-existing condition baseline attached to a tenancy), or (b) the merge/integration contract (REST events). Decide at Oct 3 or before.
- No formal project spec or rubric is on file. The syllabus lives inside the IM appendix (`Course-Materials/IM/MDs/09_Appendix-and-Certification-Forms.md`); it states only: Second Grading = class standing 70% + Project (Web Application) 30%. IM Module 8 names a final project (use case diagram, rubric: Identification 40% / Explanation 30% / Application 30%). Confirm the real rubric and final deadline with the prof.
- `18-Merge-Readiness.md:9` and `07-Decisions.md:15` still say the merge is unconfirmed. Stale. Update status lines when the merged doc set lands.

### 1.3 Locked decisions that survive the merge

- Stack (RENTRACK debates closed 2026-09-21): Bun + TypeScript + Hono; PostgreSQL 16 local as graded truth, Neon as demo face; Drizzle + Drizzle Kit with SQL migrations; React + Vite + Tailwind SPA; OpenAPI YAML as human contract authority + Zod as runtime authority; DB server sessions + argon2id; HMAC-SHA256 service auth between systems; TypeScript integer-centavo billing (Largest Remainder, tenancy_id ASC tiebreak).
- Integration model (joint concept sec 7 + `18-Merge-Readiness.md`): two separate apps and databases, REST only, scalar cross-system references, no shared tables. RENTRACK sends `inspection-requests`; DORMCARE returns `verified-charges`, `space-restrictions`, `space-clearances`.
- RENTRACK must-survive (from `01-PRD.md`, `05-API-Contract.md`): all of A1-A6 exactness (1205 split 1100/1400/500, 5550 statement, zero-dupe billing runs, capacity + overlap rejection, move-out restriction/clearance, SUM(allocations) = charge total), append-only history + audit log, exclusion constraint on bed-space stays, frozen /v1 contract.
- DORMCARE must-survive (from `Group-5-DORMCARE-Proposal.md`): asset/condition records, damage workflow `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`, 4-way classification (Normal Wear, Existing Damage, Tenant-Caused, Undetermined), move-in baseline vs move-out comparison, recurring-maintenance detection (3+ reports of same asset+category in 6 months), preventive schedules.
- Known defects to fix in merged docs (not in the submitted record): DORMCARE deck slides 6/7 duplicated; workflow first stage labeled "(DORMCARE)" vs the joint concept's "REPORTED"; `09-Data-Dictionary.md` OQ1-OQ8 open items; several cross-doc header/naming mismatches listed in `08`-`18`.

### 1.4 Scale facts

- RENTRACK: 16 graded entities + infra (sessions, audit_log, outbox, inbox, app_user) not intended for the graded ERD.
- DORMCARE: 14 entities per their slide 11 (Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History).
- Teams: Group 4 (Alferez, Ortiz, Patanao, Paulo), Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot). 8 people total.

---

## 2. Decisions needed before setup (D1-D8)

Each has a recommendation so execution can start on approval. Marked [CARL] if only Carl decides, [TEAM] if the merge team should confirm.

- D1 Repo topology [TEAM]. Option A (recommended): ONE private repo for the merged ecosystem (2 apps + shared contracts + shared docs). Single grade, single link for the prof, one home for the OpenAPI contract, CODEOWNERS per subgroup. Runtime separation (separate DBs, REST only) is unaffected; only the source home is shared. Option B: two app repos + a shared contracts repo (matches the older "separate repos" planning line, but costs sync overhead and 3 links). Recommend A; record as ADR 0002.
- D2 Repo name + owner [CARL]. Precedent: `cikeyz` personal account, PascalCase project names (`CPD1-ALERTO`, `SPPQ-OBE-Syllabus`). Proposal: `RENTRACK-DORMCARE` (rename later if the merged product gets a name on Oct 3). If the prof or the team needs read-only access, a free GitHub Organization is needed (personal private repos give collaborators write only).
- D3 Repo physical location [CARL]. Recommendation: inside the workspace at `DBMS/Project/04-Joint-Project/` (matches every existing repo living under OneDrive; keeps memory continuity). Mitigations from `16-DevOps-Deploy.md`: exclude `node_modules/`, `dist/`, dumps, `.env`; LF via `.gitattributes`; never run the live PG data directory inside OneDrive; repo-local `AGENTS.md` pointer kept out of git via `.git/info/exclude` (ALERTO pattern).
- D4 Entity cut target [TEAM]. No target count given by the prof. Process instead of a number: reduction candidates evaluated with the merge log (see 5.1), every cut must trace requirements; present the reduced count and rationale at Oct 3. Candidates to evaluate (none pre-decided): infra tables out of the graded ERD; Deposit/Settlement folded or kept; Rental Rate folded into Tenancy vs kept for rate history; Utility Charge / Allocation Rule / Utility Allocation consolidation; Billing Cycle derived vs kept; Occupancy History kept as history or view; Property level kept only if multi-building is in scope.
- D5 "Pre-move-in damages" interpretation [TEAM + prof]. Recommended reading: the move-in condition baseline (existing damage) is captured by DORMCARE on the asset/space at tenancy start, linked to the tenancy reference; RENTRACK stores the tenancy; the integration carries baseline references so move-out comparison and verified charges exclude pre-existing damage. Confirm at Oct 3.
- D6 Course deadline + rubric [CARL/prof]. Ask at Oct 3: submission date, expected deliverables, whether IM Module 2 (design project: ER diagram 20 / schema 15 / SQL 15 / documentation 10) and Module 8 (use case diagram) rubrics apply.
- D7 Visibility + invites [CARL]. Private repo; invite all 8 members (Write); invites only on Carl's go (workspace precedent: invites are gated). Prof access optional and only if asked.
- D8 Scope freeze method [TEAM]. MoSCoW with the DSDM ceiling: Must <= 60% of effort, Won't list written explicitly. Freeze at G1 (see section 6).

---

## 3. Deliverable catalog

Tier 1 = required to present/defend and to run the project. Tier 2 = professional baseline worth doing, cheap. "Basis" names the standard adopted.

### Repo foundation

| ID | Artifact | Must contain | Phase | Tier |
|---|---|---|---|---|
| R1 | GitHub repo + settings | private repo, squash-merge only, labels, milestones, Projects board (Backlog > Ready > In Progress > In Review > Done), Dependabot security updates on | P0 | 1 |
| R2 | Foundation files | `README.md` (workspace precedent style: title block, status, overview, structure, team, links), `LICENSE.md` (restricted academic, all rights reserved, precedent), `CONTRIBUTING.md` (branches, commits, PR flow, one-writer-per-folder), `.gitignore` (Node/Bun + Windows + env + dumps), `.gitattributes` (LF), `.env.example` (placeholders only) | P0 | 1 |
| R3 | Collaboration kit | PR template, 3 issue templates (bug/feature/task), `CODEOWNERS` (per-subgroup paths), ~8 labels | P0 | 1 |

### Project management (`docs/00-pm/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| P1 | Project Charter | purpose, objectives + measurable success criteria, in/out scope, deliverables per subgroup, milestone summary, roles + authority, stakeholders, top risks, sign-off line | P1 | 1 | PMBOK-derived |
| P2 | WBS + milestone schedule + gates | 2-level WBS, milestones with gate criteria, backward-planned from the confirmed deadline | P1 | 1 | PMI 100% rule |
| P3 | RACI + working agreement | 8-12 rows (gates, schema changes, contract changes, deploy, docs); one Accountable per row; cadence + decision rule + Definition of Done | P1 | 1 | Atlassian RACI |
| P4 | Risk register | ID, risk, prob, impact, owner, mitigation, contingency, status; seeded from section 8 | P1 | 1 | standard |
| P5 | Change log + parking lot | request, impact (days/scope), decision, date; "nothing enters scope without a swap" rule | P1 | 2 | PMI change control |
| P6 | Minutes + status templates | decisions, actions (who/what/due), risks, next; one-page status (RAG) | P1 | 2 | capstone practice |

### Requirements (`docs/01-requirements/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| Q1 | Merged PRD + SRS-lite (one document) | problem, goals, personas (3-4: landlord/admin, tenant, maintenance staff), numbered FR/NFR (FR-NNN, NFR-SEC-001...), acceptance criteria (RENTRACK A1-A6 + DORMCARE flows), non-goals, open questions with owners | P1 | 1 | Cagan-style PRD + IEEE 830/29148 trimmed |
| Q2 | Use cases + use case diagram | 4-6 sea-level use cases with main + alternate flows (cross-entity transactions: billing run, payment, move-out inspection, damage charge, restriction/clearance); use case diagram (IM Module 8 tie-in) | P1 | 1 | Cockburn |
| Q3 | RTM (live) | one row per requirement: ID, statement, MoSCoW, entities affected, constraint, test IDs, status, owner | P1 then maintained | 1 | NASA traceability |

### Data (`docs/02-data/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| D1 | Merged ERD package | Chen conceptual (for class) + crow's foot logical (industry), DBML as source of truth, committed SVG render, merge log (5.1), requirement trace annotations | P0/P1 | 1 | Elmasri/Visio practice |
| D2 | Merged data dictionary | per table: field, type, nullable, default, constraints, key, description, example; view + lookup documentation | P1 | 1 | standard columns |
| D3 | Normalization document | FD list, candidate keys, 1NF to 3NF/BCNF walkthrough per clustered area, denormalization decisions with reason + revisit trigger | P1 | 1 | academic standard |
| D4 | Constraint catalog + index plan | constraint name, type, table, columns, action, business rule ID; index, purpose, query supported | P1 | 1 | Postgres conventions |
| D5 | DDL + migrations | Drizzle-generated + hand SQL where needed, 001-00N ordered, rollback chain, comments | P2 | 1 | project 08/11 |
| D6 | Seed catalog + golden payload | deterministic seeds (seed_unit1205 first, then demo sec 13), row-count assertions, 1205-split.json golden | P2 | 1 | project 11 |
| D7 | Pre-move-in damage integration flow doc | baseline capture at move-in, tenancy linkage, move-out comparison, verified charge path, restriction/clearance state machine with fixed stage naming | P0/P1 | 1 | Oquindo item |
| D8 | Distributed systems mapping note | two-system REST integration mapped to IM Module 7 concepts (for the defense) | P1 | 2 | IM tie-in |

### Contracts (`contracts/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| C1 | `openapi.yaml` | versioned /v1 spec, all endpoints, error model (RFC 9457 problem+json), examples, security schemes | P1 | 1 | OpenAPI 3.1 |
| C2 | Zod schema set | runtime validation mirroring C1; single source via @hono/zod-openapi or hand-synced with a drift check | P2 | 1 | Drizzle/Hono practice |
| C3 | Event catalog + stub spec | the 4 integration events, idempotency + ordering rules, stub endpoints (`/__stub/...`), replay/stale semantics | P1 | 1 | project 18 |
| C4 | Integration rules doc | HMAC canonical string, clock skew, nonces, scopes, retry/dedup, reconcile job, env-only live-switch | P1 | 1 | project 05/18 |

### Architecture + security (`docs/03-architecture/`, `docs/decisions/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| A1 | C4 L1/L2 + deployment diagrams | Mermaid sources + rendered SVG, ecosystem context, per-system containers, local vs Neon deployment | P1 | 1 | C4 model |
| A2 | ADR set | `0001..NNNN` MADR-minimal; retroactive: stack lock, repo topology, REST integration style, session auth, Drizzle choice, local/Neon strategy, centavo billing, damage baseline ownership | P1 | 1 | MADR / Nygard |
| A3 | Security + privacy doc | OWASP Top 10 checklist applied, STRIDE-lite threat table, RA 10173 (PH DPA) notes: personal data inventory, retention, breach basics, PIA-lite; audit logging rules; secrets policy | P1 | 1 | OWASP + NPC |

### QA (`docs/04-qa/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| T1 | Test plan | scope + not tested, approach (Vitest + real PG16/PGlite, no mocks for DB), pass/fail criteria, responsibilities, risks; DB-specific suite: constraints, transactions, RI, seeds, migrations, concurrency | P1 | 1 | IEEE 829-lite |
| T2 | UAT scripts | 10-15 scenarios, Given-When-Then, exact data, expected result, role coverage, status columns | P1 | 1 | UAT templates |
| T3 | Evidence convention | every executed check captures output (SQL result, test report, screenshot pair UI + DB row); saved under `docs/04-qa/evidence/` or run logs | P1 | 1 | dbms-activity + verification rules |

### Ops + delivery (`docs/05-ops/`)

| ID | Artifact | Must contain | Phase | Tier | Basis |
|---|---|---|---|---|---|
| O1 | Deployment + runbook | topology, env vars (DATABASE_URL pooled / UNPOOLED for migrations / TEST_DATABASE_URL), warm-compute rule, backup/restore, rollback L1-L5 | P1 | 1 | project 16 |
| O2 | User manual + demo guide | landlord flows, demo script, seed reset, offline fixture, print statement | P2 | 1 | project 06/14 |

### Presentations

| ID | Artifact | Must contain | Phase | Tier |
|---|---|---|---|---|
| X1 | Oct 3 re-presentation deck (v2) | deduped DORMCARE content, entity optimization story + merge log highlights, pre-move-in damage integration flow, repo link, doc baseline | P0 | 1 |
| X2 | Final defense deck + demo script | architecture, ERD, normalization, live demo runs 1+2, Q&A prep (incl. Module 7 distributed tie-in) | P4/P5 | 1 |

### Build workstreams

| ID | Artifact | Must contain | Phase | Tier |
|---|---|---|---|---|
| B1 | RENTRACK subsystem | db (migrations), api (Hono), web (React SPA), seeds, tests per its 15-Testing-Plan | P2-P4 | 1 |
| B2 | DORMCARE subsystem | same shape for property care side, built by Group 5 against the frozen contract | P2-P4 | 1 |
| B3 | Integration | contract tests against stub, then live-switch checklist (signed YAML, 3 staging events, replay/stale checks, reconcile, rollback) | P3-P4 | 1 |

### Deliberately skipped (YAGNI, recorded so nobody re-litigates)

- Separate full IEEE 830 SRS (merged into Q1).
- Market/competitor analysis, business case, ROI, go-to-market.
- CODE_OF_CONDUCT (a CONTRIBUTING line covers it), CHANGELOG file (git tags/releases instead), commitlint/husky, branch-protection workarounds (not available on free private repos; convention instead), secret-scanning (paid for private; compensated by .gitignore + one-time key grep).
- Load testing, real payment gateway, e-signature, RLS, native enums, single universal sharing rule for utilities (out of scope per PRD).

---

## 4. Proposed repo structure and location

Location (pending D3): `DBMS/Project/04-Joint-Project/` becomes the repo root. Folders `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, `03-Joint-Concept/` stay outside the repo as the historical record.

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

Notes:
- The existing 18 RENTRACK docs are source material, not repo artifacts. Merged versions get authored under `docs/`; the originals stay untouched in `01-RENTRACK-Group4/`.
- Repo-local agent context: an `AGENTS.md` pointer kept out of git with `.git/info/exclude` (ALERTO pattern). Never commit MEMORY.md/JOURNAL.md; `.gitignore` will cover them anyway.
- If D1 chooses Option B, this tree splits into `rentrack/`, `dormcare/`, `contracts/` repos and `docs/` is duplicated per repo for PM/requirements. Option A is recommended.

---

## 5. Artifact standards (adopted)

### 5.1 ERD + merge log

- Dual notation: one Chen-style conceptual ERD for the class, one crow's foot logical ERD matching the DDL. Never mix notations in one diagram.
- Every diagram needs: title, date, legend, source file link. DBML (dbdiagram) is the logical source of truth; Mermaid for architecture/sequences; committed SVG renders.
- Merge log columns (one row per merge/demotion): Merge ID, from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, decided by/date, verification. Rules: no merge justified only by the target count; re-derive entity count by script, never eyeball; every relationship's cardinality and participation must survive; infra tables excluded from the conceptual ERD but present in DDL.

### 5.2 Data dictionary

Field, type (+precision), nullable, default, constraints (PK/FK/UNIQUE/CHECK), key role, description, example. Lookup values documented per column; one lookup table per value set, never a catch-all.

### 5.3 Normalization doc

Per clustered area: minimal FD set, candidate keys, then NF-by-NF "holds because / violated by / decomposed into". Denormalization entries name the redundant column, the query served, update mechanism, accepted anomaly, revisit trigger.

### 5.4 Requirement IDs

`FR-NNN` functional, `NFR-<QUALITY>-NNN` (SEC, PERF, INT...), `UC-NN`, `TC-NNN` (test IDs embed the parent: TC-007-1 tests FR-007). Stable, never recycled. RTM rows: requirement -> entities -> constraint -> test IDs -> status -> owner.

### 5.5 ADRs

MADR-minimal (context, drivers, options, outcome, consequences). Numbered, immutable, supersede via new ADR. `docs/decisions/` with a log table in its README.

### 5.6 Writing + repo conventions

- No em dashes anywhere Carl sees. Plain hyphens. No emoji in repo docs.
- kebab-case filenames, zero-padded numeric prefixes where order matters.
- Conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`. Branches `feat/...`, `fix/...`, `docs/...`.
- PR flow: branch -> PR -> 1 reviewer minimum (cross-subgroup for integration code) -> squash merge -> delete branch. No direct pushes to main by convention (branch protection unavailable on free private repos).
- "Done means I can see it": pushed commit, rendered diagram, DDL applied on a clean PG16, seeds re-run, test output captured. Exit code 0 is not evidence; the observed output is.

---

## 6. Phases and gates

### Phase 0 - Oct 3 sprint (today + tomorrow). Gate G0 = successful re-presentation

Reality check: today is Fri 2026-10-02 ~11:00 AM; the presentation is Sat 2026-10-03 afternoon. Only the presentable core is achievable. Do not overbuild.

- Fri afternoon: Carl approves this plan; lock D1-D5 defaults; team sync message (Group 4 + Group 5) with the Oct 3 agenda and the damage-integration question.
- Fri evening: ERD v1 merged draft (reduction candidates applied + merge log first pass) + damage integration flow v1 (D7). Repo created (R1-R3) with README + docs skeleton; Q1/P1 drafted as v0.5 (visible, honest "in progress").
- Sat morning: deck v2 (X1) with Group 5: dedupe slides 6/7, fix workflow stage naming, carry entity optimization + damage flow + repo link; rehearsal + export PDF.
- Sat class: present. Deliverables carried: optimized ERD story, pre-move-in damage flow, live repo, documentation baseline plan.

### Phase 1 - Documentation baseline (week of Oct 5). Gate G1 = scope + schema freeze

- Complete P1-P6, Q1-Q3, D1-D4, D7-D8, C1-C4, A1-A3, T1-T2, O1.
- MoSCoW pass with the 60% Must ceiling; Won't list written; scope frozen (changes only via change log).
- Merged ERD + data dictionary reviewed line by line against both subsystems' must-survive lists.

### Phase 2 - Data build (week of Oct 12). Gate G2 = contracts frozen

- B1/B2 db layers: migrations 001-00N, seeds, verify SQL (Q1-Q6 style), applied on clean PG16 with output captured.
- C2 Zod schemas + stub running; contract review by both subgroups; freeze.

### Phase 3 - Build + integration (weeks of Oct 19-26)

- B1/B2 api + web; B3 contract tests against stub, then live switch per the 5-item checklist.

### Phase 4 - Test + UAT (week of Nov 2). Gate G3 = integration proven, G4 = demo freeze

- T1/T2 executed with evidence; RTM coverage reported; known bugs triaged; demo seeds stable.

### Phase 5 - Delivery (submission week). Gate G5 = submission

- O2 user manual, X2 defense deck + demo script, release tag `v1.0`, final memory/board updates.

Calendar anchoring pending D6 (course deadline not on file). The prior planning estimate was ~4.5 weeks at ~3 sessions/week after the merge; re-plan backward from the prof's date once known. Cut scope (not tests) if tight.

---

## 7. Operating model (how we execute)

- Per-artifact lifecycle (adapted from dbms-activity): draft v1 -> direct verification against sources -> parallel multi-POV critique (3-5 independent reviewers) -> consolidation pass -> final check. Versioned; canonical file + `_archives/versions/` for the DBMS workspace side.
- Swarm sizing: 5-20 subagents depending on artifact; exploration agents for sources, a mix of deepseek-flash / mimo-flash / muse-spark for drafting and critique; one writer per file (the plan owner), subagents return text only. This plan was produced by 20 subagents: 6 explore + 14 research.
- No fabrication. Every claim in a deliverable traces to a file, the IM, or a cited source. Lesson already paid for in Activity 2.
- Course-content claims: IM-first priority (dbms-knowledge skill). Best-practice claims: standards cited in the artifact.
- Carl's gates: nothing sent outward, no invites, no public docs without his explicit go. Agent touches MD/code only; DOCX/PDF conversions only when asked.
- Memory/board: DBMS MEMORY + JOURNAL updated in the same turn as work; KANBAN cards updated when deliverable status changes.

---

## 8. Initial risk register

| ID | Risk | P | I | Mitigation |
|---|---|---|---|---|
| RK1 | Oct 3 sprint too small: ERD + deck + repo in ~1.5 days | H | M | Phase 0 scope cut to presentable core; docs shown as skeleton; full baseline lands P1 |
| RK2 | "Contract" wording + trim target ambiguous; wrong guess wastes ERD work | M | H | Ask prof at Oct 3; model both readings in the merge log; keep D5 explicit |
| RK3 | Two subgroups drift on the integration contract | M | H | Contract freeze gate G2, stub-first, contract tests, one owner for contracts |
| RK4 | OneDrive + git friction (file locks, CRLF) | M | M | Location mitigations (D3), .gitattributes LF, no build artifacts committed, retry-once rule |
| RK5 | No branch protection on free private repos; a bad push breaks main | M | M | Convention "PRs only", CODEOWNERS review requests, clean seed discipline on main |
| RK6 | Members' availability during midterms | H | M | Cross-train, no single-owner critical path, async updates, WBS ownership pairs |
| RK7 | Scope creep (prof ideas + team enthusiasm) | M | M | Change log + parking lot, MoSCoW 60% ceiling, Won't list |
| RK8 | Neon cold start / venue network at demo | M | H | Warm compute 5 min early, local PG16 fallback, dump within 1h pre-defense |
| RK9 | DORMCARE side lags (their planning set does not exist yet) | M | H | Share this plan + merged docs early; Group 5 documents their side against the frozen contract |
| RK10 | Graded rubric unknown; effort misdirected | M | M | D6: get the rubric at Oct 3; map deliverables to it immediately |

---

## 9. Definition of done + verification

- Repo: remote exists, first commits pushed, all 8 invited, README renders, templates present, board seeded. Observed via the GitHub UI, not assumed.
- ERD: renders in both notations; every entity appears in the data dictionary; merge log complete; requirement trace has no orphan entities.
- DDL: applies cleanly on a fresh PG16; seeds produce the exact 1205 numbers (1100/1400/500, 5550); verify SQL returns zero mismatch rows; migration down-chain works.
- Contracts: openapi.yaml validates (lint), stub responds, contract tests pass with captured output.
- Every "done" claim includes: artifact inspected, command run, observed output, verification level. "Ran it and checked the output content", not "exit code 0".

---

## 10. Open questions (owners)

- OQ-A Course deadline, rubric, expected deliverables. [Carl, at Oct 3]
- OQ-B "Into DORMCARE's contract": tenancy-object reading vs integration-contract reading. [Team + prof, Oct 3]
- OQ-C Trim target: count and which candidates the team accepts. [Team, Phase 0]
- OQ-D Repo name, owner account, physical location, invites. [Carl, D2/D3/D7]
- OQ-E Does the prof want repo access or a PDF walkthrough instead? [Carl, Oct 3]
- OQ-F DORMCARE-side planning docs: who authors them, against which template. [Team + Group 5]
- OQ-G The 8 open questions OQ1-OQ8 already logged in `09-Data-Dictionary.md` (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race). [Team, Phase 1]

---

## 11. Immediate next actions (on Carl's approval)

1. Carl reviews and approves/edits D1-D8. [Carl]
2. Send the team sync message: Oct 3 plan, damage-integration question, repo decisions. [Carl/agent draft]
3. Spawn Phase 0 swarm: ERD v1 (reduction + merge log) + damage flow + repo skeleton + charter/PRD v0.5 + deck v2 outline. [Agent]
4. Create repo at the decided path, push foundation files, seed the board. [Agent, on Carl's go]
5. Update KANBAN (dbms-repo note -> in progress once repo exists) and DBMS MEMORY/JOURNAL. [Agent]

## 12. Blueprint layer (added 2026-10-02, deep pass)

Granular execution layer lives in `.commandcode\plans\DBMS-MERGED-PROJECT-BLUEPRINT\`. Read it before executing any phase. Contents and verification status:

- 01-02: ERD merge maps (RENTRACK's 16 entities; DORMCARE's 14 + integration boundary). Adversarial review (V2) found 5 blockers and 12 majors, including a firm-keep vs UNDECIDED contradiction, the 2-level space hierarchy conflicting with billing/restriction grains, and candidates M02/M04/M06 breaking A3/A4/A6. Resolve these before any ERD freeze.
- 03-11: work-package books (PM foundation, requirements, data docs, data build, contracts, architecture/security, QA, ops/presentations, build workstreams) with per-section specs, source inputs, owners, estimates in half-day units, dependencies, acceptance checks, evidence rules.
- 12: repo setup runbook: two topology options, exact git/gh commands, file-by-file skeletons, settings checklist, gated invite workflow, 29-item verification checklist. V3 probed all commands as executable; four verification steps and a few details need the fixes listed in V3.
- 13: defect register, 101 items (V1 script-confirmed) mapped to absorbing deliverables across 15 subsystems.
- 14: Phase 0 Oct 3 runbook: hour-by-hour, owners, fallbacks, sync message, talk track, questions for the prof. V3 realism finding: feasible only if Group 5 delivers by 4:30 PM, not the 9:00 PM the draft message implied; add a sync-failure path.
- V1-V3: verification reports. V1 verdicts across the 14 writer reports: 5 clean, 8 minor slips, 1 major (report 11 misplaces the EXCLUDE constraint into migration 001; it ships in 003, and three defects propagate from that). Fix report 11 items when executing the build workstreams.
- Repo setup and Phase 0 execution stay gated on Carl's approval of D1-D8 and on Group 5's Oct 3 input.

---

## 13. Documentation architecture V2: brand + agentic layer (added 2026-10-02, second deep pass)

Granular layer in `.commandcode\plans\DBMS-MERGED-PROJECT-BLUEPRINT-V2\`. Index: 02-doc-architecture-v2.md (9-layer doc map, source-of-truth precedence, owners, lifecycle rules).

This pass closed the gaps against the full "start a software project" documentation union (49-item gap register in file 01):

- 03-06: fusion options analysis (A umbrella brand over two REST apps recommended, B single fused product, C shared DB variants), brand pack spec, 18 naming candidates with a 5-name shortlist (LEASECARE, RENTCARE, ALAGAUPA, RENTKEEP, CARETRACK), fused product brief with full roles/permissions matrices.
- 07-10: glossary (170 entries, 27 aliases, 14 conflict rulings), business rules catalog (143 rules, 108 flagged as invariants), INVARIANTS spec (28, with enforcement map), data ownership + shared identifier authority (30 entities, 11 crossing IDs, 8 anti-patterns).
- 11-13: workflow and state specs (7 RENTRACK flows, 8 DORMCARE/integration flows, state vocabularies, Mermaid diagram specs), UI/UX spec (19-screen inventory, wireframe specs for the 4 key screens, design and copy rules).
- 14-17: NFR spec (54 measurable), repo agent constitution (AGENTS.md: precedence, before-implementing checklist, 14 prohibitions), dev standards pack with DoD, task-grained implementation plan (13 epics, first 20 tasks in dependency order).
- V1-V3 verification: V1 found the gap register overstates 7 coverage rows and its proposed file numbers collide with the real roster (3 blockers); V2 found the repo AGENTS.md commit-vs-exclude conflict, mismatched merge gates, stale argon2id params in the standards file, and a missing BR-to-INV map (15 findings); V3 found the UI shell scope conflict (one shell vs two UIs) and the clearance-actor three-way split (2 blockers), plus branch-label gaps.

Open decisions raised by this pass:

- D9 Fusion branch: A (umbrella brand over two apps, REST - recommended by files 02 and 03) vs B (one fused product, single DB/UI) vs C (shared DB variants). Carl + team.
- D10 Brand name and timing: pick from the file 05 shortlist; decide whether the Oct 3 deck carries the new brand. Carl + team.
- D11 Consistency rulings from V1-V3 (each verifier file lists its own; the consolidation pass folds accepted ones in).

Before Phase 0 execution: run the consolidation pass (merge V1+V2 findings, fix stale dispositions, resolve numbering collisions) and apply Carl's D9-D11 answers.

---

## 14. D9 resolved, repo bootstrap, and branding wave (2026-10-02)

- D9 = B: ONE fused software (single app, single database, single UI). Carl: Engr. Oquindo approved the fused-as-one-software direction. This supersedes every branch-A passage in the V1 blueprint and V2 documentation architecture: the REST boundary, HMAC service auth, inbox/outbox bridge, frozen /v1 cross-system contract, and the two-app data ownership split all collapse into internal modules. The combined ERD becomes THE schema. The consolidation pass (next) reworks those documents.
- D10: no brand name existed; a 20-agent branding program (6 generation directions, 4 evaluations, 3 synthesis, 3 verification agents) produced a 9-name ballot: UPAYOS, AYOS, LEASECARE, KALUPA, SETTLE, PUGAD, UPAKEEP, RENTMEND, LEASETENDER. Poll package: `.commandcode\plans\DBMS-MERGED-PROJECT-BRANDING\15-shortlist-and-poll.md`. Cold-read and availability screens are PENDING before any winner locks; file 17 holds the post-lock rename runbook; the poll fixes from V2/V3 (collector name, deadline, product primer, order-bias control) still need applying before sending.
- Repo bootstrap: `DBMS/Project/04-Joint-Project/` created and initialized as the project repository (local only, no remote yet): branch main, 27 files, commit beb6c98 "chore: initialize repository skeleton", clean tree. `AGENTS.md` committed per Carl's ruling; README carries the [BRAND-NAME] placeholder; docs/ layer stubs exist. The scaffold agent flagged that the docs layer folder names should be reconciled with 02-doc-architecture-v2.md during consolidation.
- Next: consolidation pass (branch-B rework + V1/V2 findings + doc layer naming + poll fixes), then the Oct 3 sprint.

---

## 15. Consolidation layer: fused Lintel (2026-10-02)

- Brand locked: Lintel. Team decision (relayed with the brand guide 2026-10-02; the name did not come from the poll). Repo carries the guide: `DBMS/Project/04-Joint-Project/docs/06-brand/` (source xlsx plus markdown extract), committed `ebc88ff`; README, docs index, and brand stubs renamed. The poll is closed and archived; record at `.commandcode\plans\DBMS-MERGED-PROJECT-BRANDING\18-lintel-decided.md`. Open: module naming Option A (Lintel Rent / Lintel Care) vs B (Lintel Ledger / Lintel Upkeep); availability checks pending.
- Consolidation outputs: `.commandcode\plans\DBMS-MERGED-PROJECT-CONSOLIDATION\` files C01-C11 plus CV1-CV3. Headline: fused schema C01 = 25 domain tables + 5 infra (care side folded 14 into 9; all 20 merge-log rows ruled; every V2 blocker resolved); data build C02 = migrations 001-010 with the V1 fixes applied; contracts C03 = the application's own API only (HMAC, outbox, stub, live-switch retired; behavior remapped to internal operations); modules C04 (recommends Option B); workflows C05 (internal flows); architecture C06 (C4 plus ADR set v2); fix register C07 (154 rows); requirements C08 (BR-to-INV map added); implementation C09; Oct 3 runbook C10; UI/brand C11.
- Verifier debt to fix before execution: CV1 - the trim instruction is answered only on the care side; no requirement-preserving cut of RENTRACK's 16 survives on current artifacts (two conditional redesign candidates named); most dangerous flaw: space-scoped restrictions do not fit `occupancy_history` (tenancy_id NOT NULL); C02 alignment gaps (uuid vs BIGINT FKs, missing condition_record.tenancy_id, stale total_due views). CV2 - 20 live-leaks, 16 clustered in C05 (old cross-system semantics presented as live). CV3 - brand compliance clean; doc-layer naming conflict (keep the repo skeleton set, amend V2-02 and this plan); C07 target map mismatches 9 of 11 slots.
- Remote and naming locked (2026-10-02): private repo github.com/cikeyz/Lintel pushed (commits beb6c98 through 541f425), all 7 teammates invited with Write; module names locked to Option B: Lintel Ledger (rental/billing) and Lintel Upkeep (care).
- Fix wave, cleanup, and Oct 3 prep complete (2026-10-02/03): RV1 conditional-GO items applied (C07 now 169 rows), module names locked across all C-files, doc layers resolved; the repo gained the ERD draft (docs/02-data/erd.dbml, erd-draft.md, damage-flow-draft.md) and the deck source (docs/presentations/2026-10-03-representation/deck-source.md). Final verification: cleanup GO, ERD GO, deck source GO after the docs commit.
- Presentation rescheduled to Sat Oct 10 (Oct 3 class cancelled); deck source and ERD draft stay ready in the repo. Next: Phase 1 core docs (PRD, use cases + RTM, data dictionary, normalization, constraints index) on branch `feat/phase-1-core-docs`, then migrations and seeds. Known debt: C07 Group 11 OPEN rows (CV1 leftovers) and the trim-framing call for the deck.

---

## 16. Phase 1 documents merged (PR #1, 2026-10-03)

- PR github.com/cikeyz/Lintel/pull/1 squash-merged as `407a082` (13 files, +2928/-32); branch `feat/phase-1-core-docs` deleted. Contents: PRD (FR-001..FR-025), use cases, RTM (43 trace rows + 28-row BR coverage), data dictionary (25 domain + 5 infra + 3 views), normalization (with exhibits), constraints-index (168 constraints + 40 indexes + enforcement map), change-log starter, plus AGENTS/deck/README refreshes.
- Review pipeline as ordered by Carl: pre-PR 13 reviewers + 5 fixers + 2 verifiers + 2 closure fixers; post-PR 14 reviewers + 3 fixers + 4 greenlight checks. Verdict path: NO-GO -> conditional -> GREENLIGHT; all eight final STOP conditions closed at `162b4ca`.
- Residual work lives in C07 Group 12: 24 open PA rows (citext placement PA-01, demo-path rulings PA-02..PA-06 and PA-18, academic artifacts PA-09..PA-11, freeze vehicles PA-07/08, renames PA-22/23). Next wave: migrations 001-010 + seeds, then the October 10 deck.

---

## Standards referenced

PMBOK/PMI (charter, WBS, risk, change control), DSDM MoSCoW, IEEE 830 / ISO-IEC-IEEE 29148 (SRS content), IEEE 829/29119 (test docs), C4 model (architecture), MADR/Nygard (ADRs), OpenAPI 3.1 + RFC 9457 (API), OWASP Top 10 / ASVS-lite / STRIDE, RA 10173 + NPC circulars (PH privacy), PostgreSQL 16 docs + Drizzle docs (schema/migrations/testing), Conventional Commits, GitHub docs (repo/team features; branch protection limits on free private repos), Cockburn use cases, Cohn user stories, NASA traceability guidance.

## Source map (DBMS workspace)

- Locked facts: `DBMS/MEMORY.md:7,13,21-24`, `KANBAN.html:582-598`, `DBMS/Project/README.md:1-47`, `DBMS/JOURNAL.md:7`.
- RENTRACK detail: `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` through `18-Merge-Readiness.md`.
- DORMCARE detail: `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`; `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`.
- Course rules: `DBMS/Course-Materials/IM/MDs/09_Appendix-and-Certification-Forms.md`; `DBMS/.agents/skills/dbms-knowledge/SKILL.md`; `DBMS/.agents/skills/dbms-activity/SKILL.md`.
- Repo precedent: `CPD1/README.md`, `CPD1/CONTRIBUTING.md`, `CPD1/.gitignore`, `SPPQ/Projects/G1-OBE-Syllabus/`, `ALERTO/README.md`.

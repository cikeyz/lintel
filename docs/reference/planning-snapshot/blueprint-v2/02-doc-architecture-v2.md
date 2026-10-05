# 02 - Canonical Documentation Architecture V2 (Agentic-First)

## AMENDMENT 2026-10-02 (fix wave)

Doc-layer resolution. The layer names this file proposes or fixes - `docs/04-qa` (L5, lines 119-127), `docs/05-ops` (L6, lines 129-136), `docs/06-presentations` (L9, lines 165-166), and `docs/08-brand` (L8 proposal, lines 155-159) - are SUPERSEDED by the committed repo skeleton: `docs/04-ui`, `docs/05-api`, `docs/06-brand`, `docs/07-testing`, `docs/08-operations`, `docs/09-development`, plus unnumbered `docs/decisions/` and `docs/presentations/`. `docs/04-ui` (L4 proposal, lines 113-117) already matches the skeleton and stands as written.

- Canonical source: `DBMS/Project/04-Joint-Project/docs/README.md:15-22` (layer table) and the committed `docs/` directory listing, confirmed 2026-10-02.
- Mapping for readers of the superseded names: 04-qa -> 07-testing; 05-ops -> 08-operations; 06-presentations -> presentations/; 08-brand -> 06-brand; 04-ui unchanged; dev standards -> 09-development.
- The body below is left unedited as branch-A planning record. Where it names a superseded folder, this block governs.
- Recorded as closed row K-11 in `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C07-fix-register.md`. Note: `DBMS-MERGED-PROJECT-MASTER-PLAN.md:176-178` still prints the old 04-qa/05-ops/06-presentations rows and is outside this fix wave's write scope.

Status: DRAFT for Carl's review. Date: 2026-10-02. Updated 2026-10-02 (fix wave).
Parent of record: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (v1.0 DRAFT).
Detail sources: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/03-wp-pm-foundation.md`, `04-wp-requirements.md`, `05-wp-data-docs.md`, `06-wp-data-build.md`, `07-wp-contracts.md`, `08-wp-arch-security.md`, `09-wp-qa.md`, `10-wp-ops-presentations.md`, `11-wp-build-workstreams.md`, `12-repo-setup-runbook.md`.
Course context: `DBMS/.agents/skills/dbms-knowledge/SKILL.md` (IM-first source priority), `DBMS/.agents/skills/dbms-activity/SKILL.md` (versioned iteration lifecycle), workspace `AGENTS.md` (memory, writing, repo rules).
Scope of this file: the final canonical doc map for the project repository. It fixes filenames, owners, triggers, precedence, numbering, tree layout, coverage stances, lifecycle, and the repo-vs-workspace boundary. It authorizes no code and builds nothing.

Reuse rule used throughout: where the master plan or a blueprint report already fixes a filename or format, this file reuses it exactly and says "fixed" with the source line. Where no source fixes it, this file proposes a name and marks it `[PROPOSED]`, which needs a team accept before use. Anything absent from all sources is marked "not found".

---

## 0. How to read this file

- "Fixed" = the filename, format, or rule already exists in the master plan or a blueprint report. The citation follows. Do not rename without a master plan edit.
- `[PROPOSED]` = authored here, no source. Needs explicit accept at G1 (scope + schema freeze, master plan `:238-242`).
- "not found" = searched on 2026-10-02, absent. Never treated as a fact.
- Layer numbers (`L0`-`L8`) are this file's organizing device. Folder numbers (`docs/00-pm/` etc.) are fixed by the master plan tree (`MASTER-PLAN.md:163-184`) and reused exactly.
- Short citations: `MASTER-PLAN.md:NN` = the master plan; `03:NN` = blueprint `03-wp-pm-foundation.md`; `04`, `05`, `06`, `07`, `08`, `09`, `10`, `11`, `12` likewise.

---

## 1. Complete doc map by layer

One writer per file (master plan `:268`). Every doc below names its canonical filename, owner role, update trigger, and one-line purpose.

### L0 - Governance and product (repo root + decisions)

Fixed by master plan `:68` (R2 foundation list) and `:117` with `:215` (ADR set). File shapes from `12:3.2-3.6` and `08:2.1-2.3`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L0-1 | `README.md` | Carl (repo owner); G5 reviews team + DORMCARE naming (03:132) | Any rebrand, scope freeze, gate pass, or release tag | Group-facing front door: status, overview, structure, team, links. |
| L0-2 | `LICENSE.md` | Carl | Author list or course identification changes | Restricted academic license, all rights reserved, PUP co-ownership clause (12:3.3). |
| L0-3 | `CONTRIBUTING.md` | Carl; reconciled against P3 at G1 (03:233) | Any flow, path-ownership, or contract-freeze rule change | How the 8 members branch, commit, review, and merge. |
| L0-4 | `.gitignore` | Carl | Any new ignored class (dumps, tooling, memory files) | Keeps secrets, builds, dumps, and memory files out of git (12:3.5). |
| L0-5 | `.gitattributes` | Carl | Any new text/binary format | LF enforcement so Drizzle checksums and OpenAPI diffs stay stable (12:3.6). |
| L0-6 | `.env.example` | Carl, with contracts owner at G2 for HMAC names (12:512) | Any env var added, renamed, or aliased (`DATABASE_URL_UNPOOLED` vs `DATABASE_URL_DIRECT` decision, 12:512) | Placeholder-only env template; never a real value (12:3.7). |
| L0-7 | `docs/decisions/README.md` | Carl | Every ADR add or supersede | Log table of all ADRs: number, title, status, date (08:2.1). |
| L0-8 | `docs/decisions/0001-adopt-rentrack-stack.md` through `0009-repo-workspace-location.md` | Carl (0002/0008/0009 stay Proposed until D1/D3/D5 close, 08:2.3) | A locked decision changes, via a new superseding ADR only, never an edit (master plan `:215`) | Immutable record of the 9 locked/proposed decisions (08:2.3). |

### L1 - Project management (`docs/00-pm/`, fixed folder, master plan `:169`)

Fixed artifact list from master plan `:75-80`. Section detail from `03:6-11`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L1-1 | `docs/00-pm/charter.md` (fixed, 03:342) | Carl drafts; both subgroup leads review and sign (03:382) | D4/D5/D6 answer lands, or scope baseline moves via P5 | Purpose, measurable success criteria, in/out scope, deliverables, milestones, roles, risks, sign-off (master plan `:75`). |
| L1-2 | `docs/00-pm/wbs-schedule.md` (fixed, 03:420) | Carl drafts; G5 corrects every DORMCARE/B2 row (03:465) | Any catalog artifact added/cut, or deadline D6 answered | 2-level WBS (10 Level 1, 37 Level 2 rows) plus G0-G5 gate criteria and backward plan (03:432-454). |
| L1-3 | `docs/00-pm/raci.md` (fixed, 03:501) | Carl drafts; subgroup leads confirm named people (03:548) | Any responsibility gap, new path, or gate added | 8-12 RACI rows with one Accountable each, plus decision rule, cadence, DoD, escalation (03:513-544). |
| L1-4 | `docs/00-pm/risk-register.md` (fixed, 03:584) | Carl owns file; every row has one named owner (03:612) | Any gate review (re-score G0-G5) or trigger event (03:606) | RK1-RK10 seeds plus merge-ins, 8 fixed columns, mitigation + contingency per row (03:595-608). |
| L1-5 | `docs/00-pm/change-log.md` (fixed, 03:648) | Carl administers; both groups submit requests (03:673) | Any baseline change request after G1 freeze | Change requests with impact + decision + date, and the "nothing enters scope without a swap" rule (03:658-669). |
| L1-6 | `docs/00-pm/templates/minutes-template.md` `[PROPOSED path; fixed content list, 03:708]` | Carl (PM owns templates, scribe rotates, 03:760) | Cadence or attendee set changes | Decisions, actions (who/what/due), risks, next (03:718-736). |
| L1-7 | `docs/00-pm/templates/status-template.md` `[PROPOSED path; fixed content list, 03:708]` | Carl compiles or reviews outward status (03:760) | Reporting cadence changes | One-page RAG status: done, next, blocked, asks, links (03:741-754). |
| L1-8 | `docs/00-pm/minutes/<YYYY-MM-DD>-<topic>.md` `[PROPOSED]` | Rotating scribe | Every team meeting from G1 onward | Meeting record feeding P4 re-scores and P5 entries. |
| L1-9 | `docs/00-pm/status/<YYYY-MM-DD>-status.md` `[PROPOSED]` | Carl | Every gate review and weekly check-in | Standing input to memory/board updates. |

### L2 - Requirements and domain (`docs/01-requirements/`, fixed folder, master plan `:171`)

Fixed artifact list from master plan `:86-88`. Detail from `04:2.1-2.9`, `04:3-5`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L2-1 | `docs/01-requirements/prd.md` (fixed, 04:58) | Carl + Group 5 co-author for the DORMCARE block; Group 5 signs DORMCARE, Group 4 signs integration (04:68-70) | Any FR/NFR, scope, persona, or acceptance change before G1; via change log after | Merged PRD + SRS-lite: problem, goals, scope, personas, FR-001..FR-0NN, NFRs, data pointers, A1-A6 + AC-Dx + AC-Ix, open questions, glossary (04:221-236). |
| L2-2 | `docs/01-requirements/use-cases.md` (fixed, 04:59) | One named author + one diagram builder (04:68) | Any FR change that adds/removes an actor-facing flow | 4-6 sea-level use cases with main + alternate flows covering billing run, payment, move-out inspection, damage charge, restriction/clearance (04:302-320). |
| L2-3 | `docs/01-requirements/use-case-diagram.drawio` (fixed source, 04:60) | Diagram builder | Any UC add/remove or actor/boundary change | Editable diagram truth; draw.io recommended (04:330). |
| L2-4 | `docs/01-requirements/use-case-diagram.svg` (fixed render, 04:61) | Diagram builder | Same commit as L2-3 | Graded render artifact with title, date, legend, source link (04:329). |
| L2-5 | `docs/01-requirements/rtm.md` (fixed live matrix, 04:62) | Q1 writer maintains; updated in the same commit as the causing change (04:417) | Any FR/NFR, UC, test, MoSCoW, or scope-approved change | One row per requirement: ID, MoSCoW, entities, constraint, UC, acceptance, tests, status, owner (04:381-396). |
| L2-6 | `scripts/rtm-check.mjs` (fixed checker, 04:64) | Q1/Q3 owner | Any RTM column or ID-rule change | Parses Q1 headings vs RTM rows; prints dupes, orphans, coverage counts (04:427). |

### L3 - Engineering: data, API, architecture, security

Fixed folders: `docs/02-data/` (master plan `:171-173`), `contracts/` (master plan `:180`), `docs/03-architecture/` + `docs/decisions/` (master plan `:174-175,179`). Detail from `05`, `06`, `07`, `08`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L3-1 | `docs/02-data/erd.md` (fixed, 05:18) | Data owner (RENTRACK candidate Alferez per `17-Schedule-Risks.md:7`; DORMCARE counterpart not found, 03:519) | Any entity, relationship, cardinality, or participation change | Chen conceptual + crow's foot logical ERDs with inventories, trace annotations, golden cross-check (05:65-77). |
| L3-2 | `docs/02-data/merge-log.md` (fixed, 05:19) | Data owner | Every merge, demotion, rename, or cut evaluated | One row per merge/demotion with the 9 fixed columns; no merge justified by target count alone (05:79-88). |
| L3-3 | `docs/02-data/erd.dbml` `[PROPOSED, 05:62]` | Data owner | Same commit as any L3-1 diagram change | DBML logical source of truth feeding both renders. |
| L3-4 | `docs/02-data/exports/erd-conceptual.svg`, `docs/02-data/exports/erd-logical.svg` `[PROPOSED paths; committed renders fixed, master plan :198]` | Data owner | Same commit as L3-3 | Committed renders with tool + command + date provenance (05:76). |
| L3-5 | `docs/02-data/data-dictionary.md` (fixed, 05:20) | Data owner | Any column, type, default, or constraint change | Per-table field, type, nullable, default, constraints, key role, description, example (master plan `:95`). |
| L3-6 | `docs/02-data/normalization.md` (fixed, 05:21) | Data owner | Any FD, key, or denormalization change | FD list, candidate keys, 1NF to 3NF/BCNF walkthrough, denormalization reasons + revisit triggers (master plan `:96`). |
| L3-7 | `docs/02-data/constraints-index.md` (fixed columns, 05:382-385) | Data owner; verification run by anyone with local PG16 (05:447) | Any constraint, index, FK action, or append-only mechanism change | Constraint catalog + index plan with FK action policy and verification SQL pack (05:389-398). |
| L3-8 | `docs/02-data/damage-integration-flow.md` (fixed, 05:463) | Group 5 damage-flow owner writes; Ortiz reviews money side (05:507) | D5 reading confirmed at Oct 3, or any of the 4 event payloads change | Move-in baseline, tenancy linkage, move-out comparison, verified charge path, both state machines with fixed stage naming (05:465-482). |
| L3-9 | `docs/03-architecture/distributed-mapping.md` `[PROPOSED path; fixed deliverable D8, master plan :101]` | One writer, Group 4 side (05:559 and follow) | Contract freeze wording changes, or IM Module 7 emphasis shifts | Two-system REST mapped to IM Module 7 concepts with consistency model, failure table, and 10-question defense bank (05:523-539). |
| L3-10 | `contracts/openapi.yaml` (fixed, 07:38) | Contracts owner (candidate Carl per `17-Schedule-Risks.md:7`, 03:292); Group 5 signs verbatim scopes/codes (07:327) | Conflict adjudication H1-H17 first, then frozen at G2; post-freeze only via dedicated PR + version bump (12:338-342) | Human contract authority: 55 method+path pairs, error model, security schemes, examples (07:2.1-2.4). |
| L3-11 | `contracts/zod/` (fixed dir, 07:39) | Contracts owner | Any L3-10 schema change, same commit | Runtime Zod mirror + 4-assertion drift check (`scripts/check-contract-drift.ts`, 07:241-250). |
| L3-12 | `contracts/event-catalog.md` (fixed, 07:40) | Contracts owner | Any event field, ordering, retry, or scope change | 4 events with direction, fields, scopes, dedup, ordering, retry, success/failure codes (07:4.1). |
| L3-13 | `contracts/integration-rules.md` `[PROPOSED name; fixed deliverable C4, 07:41]` | Contracts owner | Any HMAC, skew, nonce, scope, rate-limit, reconcile, or env-switch change | HMAC canonical string, clock skew, nonces, scopes, retry/dedup, reconcile job, env-only live switch (07:5.1-5.2). |
| L3-14 | `contracts/examples/1205-split.json` (fixed golden, 07:176) | Contracts owner | Any billing-math or allocation-rule change | Byte-identical golden fixture proving A1/A2/A6 on both sides (07:404). |
| L3-15 | `docs/03-architecture/c4-context.md` (fixed, 08:34) | Architecture writer | Any system, person, or integration-edge change | DG-1 ecosystem context (L1) with the no-shared-DB fence visible (08:1.3). |
| L3-16 | `docs/03-architecture/c4-containers.md` (fixed, 08:34) | Architecture writer; DG-3 stays provisional until Group 5 supplies internals (08:116) | Any container, tech annotation, or DORMCARE internal confirmed | DG-2 RENTRACK containers + DG-3 DORMCARE containers (L2) (08:1.4-1.5). |
| L3-17 | `docs/03-architecture/deployment.md` (fixed, 08:35) | Architecture writer | Any host, port, DB topology, or fallback change | DG-4 local graded-truth + DG-5 Neon demo deployments (08:1.6-1.7). |
| L3-18 | `docs/03-architecture/security-privacy.md` (fixed, 08:376) | Security writer | Any auth, scope, rate-limit, header, audit, secret, or RA 10173 note change | OWASP Top 10 mapping, 28-row STRIDE-lite table, privacy notes, AR-1..AR-9, SP-1..SP-8 (08:3.1-3.6). |
| L3-19 | `rentrack/db/migrations/001-00N.sql` + `dormcare/db/migrations/001-00N.sql` (fixed order 001-00N, master plan `:98`; folder shape master plan `:181-182`; migration 001-006 RENTRACK list from `02-Architecture.md:19` via 11:29-60) | DB builders per subgroup | Any D1/D4 change, via ordered new migration only | Drizzle-generated + hand SQL, rollback chain, comments. DORMCARE set is greenfield (06:44). |
| L3-20 | `rentrack/seeds/`, `dormcare/seeds/` + `scripts/verify.sql` (fixed shapes, master plan `:98-99,183`) | Seed owners | Any seed row-count or golden-number change | Deterministic seeds (`seed_unit1205` first, then demo) with row-count assertions and Q1-Q6-style verify (06:34-40). |

### L4 - Workflows and UI (app-facing behavior specs)

No merged UI/workflow doc is fixed anywhere: not found in the master plan catalog or tree. Sources exist only as inputs: `14-Frontend-Plan.md` (12 pages, client contract per 11:10), `06-Demo-Plan.md` (demo runs per 10:62), `13-Auth-Security-Audit.md:69-73` (RBAC probe matrix per 09-report `10:1.3`). Three new files are proposed here; all need team accept before use.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L4-1 | `docs/04-ui/page-map.md` `[PROPOSED]` | Web owner (candidate Paulo per `17-Schedule-Risks.md:7`, via 10:36) | Any route, page, or role-visibility change | Page inventory per app: path, role allowed, data shown, contract operation consumed. |
| L4-2 | `docs/04-ui/flow-specs.md` `[PROPOSED]` | Web owner | Any wizard, form, or multi-step flow change | Billing-run wizard, payment record, damage report, move-out inspection flows with error states. |
| L4-3 | `docs/04-ui/role-visibility.md` `[PROPOSED]` | Web owner + QA owner | Any RBAC or scope-predicate change | Which roles see which pages and actions, mirroring the contract RBAC matrix. |

Placement note: `docs/04-ui/` is a new folder proposal. It needs a master plan tree edit (master plan `:171-178` fixes `docs/04-qa/` at the `04` slot). Alternative if the team rejects a new folder: keep L4-1..L4-3 under `docs/05-ops/` beside the user manual. Either way, L4 docs never duplicate the user manual (L6-2); L4 is build spec, L6-2 is end-user instruction.

### L5 - Testing (`docs/04-qa/`, fixed folder, master plan `:176`)

Fixed artifact list from master plan `:124-126`. Detail from `09:1.1-1.4`, `09:2-4`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L5-1 | `docs/04-qa/test-plan.md` (fixed, 09:35) | QA owner (candidate Alfonso Paulo per 12:781-783); reviewer pairs per `17-Schedule-Risks.md:27` | Any test basis, layer, environment, severity, or exit-criteria change | 12-section IEEE 829-lite plan inheriting all RENTRACK U-*/API-*/Q1-Q6 cases verbatim plus merged additions (09:43-56, 09:60-67). |
| L5-2 | `docs/04-qa/uat-scripts.md` (fixed name from catalog row T2, master plan `:125`) | QA owner | Any persona, flow, or demo-script change | 10-15 Given-When-Then scenarios with exact data, expected result, role coverage, status columns (master plan `:125`). No UAT source exists: greenfield (09:25). |
| L5-3 | `docs/04-qa/evidence/<run-label>/` (fixed convention, master plan `:126`) | Whoever executes the run | Every executed check, every gate | Output-captured proof per run: SQL results, test reports, screenshot pairs (UI + DB row), manifests (09:90-92, 09:section 4 per 09:27). |

### L6 - Operations (`docs/05-ops/`, fixed folder, master plan `:177`)

Fixed artifact list from master plan `:132-133`. Detail from `10:2.2-2.6`.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L6-1 | `docs/05-ops/deployment-runbook.md` (fixed, 10:62) | Ortiz + co-reader Patanao (10:35) | Any topology, env var, port, build command, backup, or rollback change | RS1-RS13: environments, branch rule, build/run catalog, dual-run rule, outbox, warm-compute, backups, rollback L1-L5, OneDrive mitigations, DORMCARE stub/live-switch ops (10:71-118). |
| L6-2 | `docs/05-ops/user-manual.md` (fixed, 10:36) | Paulo + co-reader Ortiz (10:36) | Any landlord-facing flow or demo-script change | Landlord flows, demo script, seed reset, offline fixture, print statement (master plan `:133`). |

### L7 - Execution and agentic (how agents work in the repo)

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L7-1 | `AGENTS.md` pointer (repo-local, kept OUT of git via `.git/info/exclude`, fixed pattern, master plan `:188`; precedent `ALERTO/ALERTO-Manuscript/.git/info/exclude` per 12:161) | Carl | Any workspace contract or harness behavior change | Resolves agent context inside the repo without committing it. |
| L7-2 | `docs/README.md` (fixed index role, 12:3.11) | Carl | Every deliverable add, close, or status change | Deliverable map: one row per catalog ID with path + status; Phase 0 skeleton seed. |
| L7-3 | `scripts/` runbooks-as-code: `verify.sql`, `reset-seed`, `check-contract-drift.ts`, `rtm-check.mjs` (fixed shapes, master plan `:183`; 07:241-250; 04:427) | Owners of the matching doc (data, contracts, requirements) | Any rule the script checks changes | Executable acceptance: counts computed by script, never eyeballed (master plan `:199`). |
| L7-4 | Per-artifact lifecycle rule (fixed, master plan `:267`; dbms-activity `SKILL.md:12-21`): draft v1, direct verification against sources, parallel multi-POV critique, consolidation, final check | Artifact writer | Every artifact, every phase | How every doc gets written and reviewed; versions live in workspace `_archives/versions/`, never overwritten. |

L7-4 is a rule, not a file. It is listed here because agentic execution needs one citable line for "how docs get made".

### L8 - Brand (the ONE new merged brand)

No brand doc is fixed anywhere: not found in the master plan, the tree (`:163-184`), or any blueprint report. The repo name itself is still the D2 proposal `RENTRACK-DORMCARE` pending a rename if the merged product gets a name at Oct 3 (master plan `:49`). Three new files are proposed here; all need Carl + team accept. They ship in the repo because the prof grades the presented identity.

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L8-1 | `docs/08-brand/brand-decision.md` `[PROPOSED]` | Carl | Oct 3 naming outcome, or any later rename | Records the ONE merged brand: name, why it won, what it replaced, rename checklist (repo, YAML title, decks, README). |
| L8-2 | `docs/08-brand/naming-conventions.md` `[PROPOSED]` | Carl | Any product/entity/code-name rule change | What the brand names (product, apps, docs) vs what it never renames (contract paths, DB codes, requirement IDs). |
| L8-3 | `docs/08-brand/logo-usage.md` `[PROPOSED]` | Carl + deck owner | Any logo, deck-cover, or title-slide change | Logo source file, where it appears (README badge, deck cover, manual header), and what stays text-only. |

Placement note: `docs/08-brand/` is a new folder proposal needing a master plan tree edit. Until accepted, L8-1 may live as a section of the charter scope (P1) and L8-3 inside the X1/X2 deck folders.

### L9 - Project management record and presentations (kept with L1 in the tree, shown separately for the defense)

| # | Canonical filename | Owner | Update trigger | Purpose |
|---|---|---|---|---|
| L9-1 | `docs/06-presentations/2026-10-03-representation/` (fixed dir, master plan `:178`; required-show ledger 10:44-54) | Carl with Group 5 (10:37) | Oct 3 feedback the night it lands | Deck v2 carrying exactly 5 items: entity optimization + merge log, deduped DORMCARE, damage flow, repo link, doc baseline (10:54). |
| L9-2 | `docs/06-presentations/final-defense/` (fixed dir, master plan `:178`) | All hands; Ortiz owns demo (10:38) | Any architecture, ERD, normalization, or demo-run change | Defense deck + demo script + Q&A prep including the Module 7 tie-in (master plan `:140`). |

---

## 2. Source-of-truth precedence order (for conflicts)

The repo-local `AGENTS.md` constitution will enforce this order top-down. Higher wins; the lower artifact is fixed in the same commit, and the fix is logged in `docs/00-pm/change-log.md` after G1.

1. Prof instruction and graded rubric once confirmed (D6, master plan `:53`; OQ-A `:305`). Nothing outranks the grader.
2. ADRs in `docs/decisions/` once Accepted. A newer superseding ADR outranks the one it supersedes (master plan `:215`). Proposed ADRs (0002/0008/0009) outrank nothing until confirmed.
3. `docs/01-requirements/prd.md` for requirement text and `docs/01-requirements/rtm.md` for trace rows. If PRD and RTM diverge, PRD wins and the RTM is fixed (04:386).
4. `contracts/openapi.yaml` (post-G2 freeze) for wire behavior: paths, fields, codes, scopes. Code bows to the frozen YAML; YAML changes only via dedicated PR + version bump (12:338-342).
5. Applied DDL on clean PG16 + `contracts/examples/1205-split.json` for data truth: the graded database and the golden numbers outrank any diagram (master plan `:293-299`; 07:404).
6. `docs/02-data/data-dictionary.md` + `constraints-index.md` for column and constraint truth. Where 08/09 disagree, the 09 names win per the canonical name ruling (05:39-41).
7. `docs/03-architecture/security-privacy.md` for auth, scope, audit, and secret rules; its claims cite workspace lines or carry "to verify at build" (08:378).
8. `docs/05-ops/deployment-runbook.md` for environment, port, command, and rollback truth on defense day.
9. Application code and seeds. Code never silently redefines a doc; a code-behavior change that contradicts a doc above it is a defect, not a decision.
10. Presentations, the user manual, and brand docs. They explain the truth; they never set it.

Tie-break rules: IM-first for course-content claims (dbms-knowledge `SKILL.md:12-18`); no fabrication, every claim traces to a file, the IM, or a cited source (master plan `:269`); counts computed by script, never eyeballed (master plan `:199`).

---

## 3. Requirements ID scheme and doc numbering/naming rules

### 3.1 Requirement IDs (fixed, master plan `:211`; applied detail 04:72-78)

- `FR-NNN`: functional, 3 digits, regex `^FR-\d{3}$`. FR-001..FR-008 are the 1:1 successors of RENTRACK FR1-FR8 (04:82-93). Skeleton runs to FR-025; approved count set at G1 (04:241).
- `NFR-<QUALITY>-NNN`: non-functional, QUALITY in SEC, COR, IDEM, INT, PRIV, USE, PERF, AVAIL, MAIN (04:74). Numeric targets with no source stay TBD, never invented (04:230).
- `UC-NN`: use cases, 6 frozen unless the prof confirms otherwise (04:316).
- `TC-NNN` with children `TC-NNN-n`: tests embed the parent requirement number (master plan `:211`; 04:180). Legacy RENTRACK names (`U-A1`, `API-MO-1`, `Q1a`) become aliases, migration decided at G2 (04:468).
- Stability: never reused, never renumbered. Withdrawn keeps its number with status Cut + reason. Replacement creates a new ID; old row becomes Superseded by new ID. Splits and merges recorded in RTM notes (04:76).
- Allocation: next free integer in merged-document order (RENTRACK, then DORMCARE, then integration). No reserved per-subsystem ranges (04:75).
- Vocabulary: MoSCoW (Must/Should/Could/Won't, Must at most 60 percent of effort per master plan `:55`); status closed set Draft, Approved, In progress, Implemented, Verified, Cut, Superseded (04:179).

### 3.2 Doc numbering and naming (fixed, master plan `:219-221`; 05:33-34)

- Folders: `docs/00-pm/`, `01-requirements/`, `02-data/`, `03-architecture/`, `04-qa/`, `05-ops/`, `06-presentations/`, plus `decisions/`, `contracts/`, `rentrack/`, `dormcare/`, `scripts/` (master plan `:163-184`). New folders (`docs/04-ui/`, `docs/08-brand/`, D8 path) need a master plan tree edit, not a silent add (05:519).
- Files: kebab-case; zero-padded numeric prefixes where order matters (`0001-...md` ADRs, `001-00N` migrations, `FR-NNN`); migration order is normative, 001 before 002 (11:31).
- Prose: no em dashes anywhere Carl sees, plain hyphens; no emoji in repo docs (master plan `:219`).
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`); branches `feat/`, `fix/`, `docs/`, `test/` with member initials (12:307-327).
- Diagrams: every diagram carries title, date, legend, source file link; DBML/Mermaid/draw.io source is truth, SVG is the committed render (master plan `:198`; 08:209-212).
- A-labels A1-A6 are kept unchanged; DORMCARE and integration acceptance use new AC-Dx/AC-Ix IDs so existing cross-doc references never break (04:153).

---

## 4. Repo `docs/` tree, both topology branches

### 4.1 Branch A - Umbrella brand over two apps (RECOMMENDED)

Two apps, two databases, REST only. One repo, one grade, one link, CODEOWNERS per subgroup. This matches the locked integration model (master plan `:31`), the D1 recommendation for Option A (master plan `:48`), and ADR 0002 (08:280-285). Runtime separation is unaffected; only the source home is shared.

```
04-Joint-Project/                      <- git repo root (pending D3, master plan :50)
  README.md  LICENSE.md  CONTRIBUTING.md
  CODEOWNERS                            <- repo root per 12:226
  .gitignore  .gitattributes  .env.example
  .github/                              <- pull_request_template.md, ISSUE_TEMPLATE/, dependabot.yml (12:207-224)
  docs/
    README.md                           <- L7-2 deliverable map
    00-pm/                              <- L1-1..L1-5 + templates/ + minutes/ + status/ + evidence/
    01-requirements/                    <- L2-1, L2-2, L2-5 + use-case-diagram.drawio/.svg + evidence/
    02-data/                            <- L3-1, L3-2, L3-3, L3-5..L3-8 + exports/ + evidence/
    03-architecture/                    <- L3-9, L3-15..L3-18
    decisions/                          <- L0-7, L0-8 (0001-0009)
    04-qa/                              <- L5-1..L5-3
    05-ops/                             <- L6-1, L6-2
    06-presentations/                   <- L9-1, L9-2
    04-ui/          [PROPOSED]           <- L4-1..L4-3 (or under 05-ops if rejected)
    08-brand/       [PROPOSED]           <- L8-1..L8-3 (or charter section + deck folders if rejected)
  contracts/                            <- L3-10..L3-14 (openapi.yaml, zod/, event-catalog.md,
                                           integration-rules.md, examples/1205-split.json)
  rentrack/                             <- db/ api/ web/ seeds/ (L3-19, L3-20 RENTRACK side)
  dormcare/                             <- db/ api/ web/ seeds/ (L3-19, L3-20 DORMCARE side)
  scripts/                              <- L7-3 (verify.sql, reset-seed, check-contract-drift.ts, rtm-check.mjs)
```

Per-app doc split inside the shared layers: `rentrack/` and `dormcare/` each own their build docs implicitly through code + seeds + tests; shared layers (`01-requirements/`, `02-data/`, `contracts/`, `03-architecture/`) carry per-system sections (RENTRACK block, DORMCARE block, integration block, as in 04:229). CODEOWNERS routes `/rentrack/` to Group 4, `/dormcare/` to Group 5, `/contracts/` to the single contracts owner (12:755-775).

### 4.2 Branch B - Single fused product (NOT recommended, recorded for the decision log)

One app, one database, one merged ERD, one SPA. Presented here so the team can see what it costs.

```
04-Joint-Project/
  README.md  LICENSE.md  CONTRIBUTING.md  CODEOWNERS
  .gitignore  .gitattributes  .env.example
  .github/
  docs/                                 <- same layers, but 02-data/ holds ONE fused ERD
                                           (no merge-log fence rows, no DORMCARE boundary inset)
  contracts/  [DELETE or SHRINK]        <- openapi.yaml becomes internal routes only;
                                           event-catalog.md, integration-rules.md, stub deleted
  app/                                  <- db/ api/ web/ seeds/ (single stack, no rentrack/dormcare split)
  scripts/
```

Cost of Branch B: it voids the locked REST-only integration model (master plan `:31`), deletes C3/C4 and the stub-first strategy both subgroups planned around (`18-Merge-Readiness.md:21-27` via 07:4.2-4.3), collapses the two-system defense story both groups were accepted on (master plan `:14`), and forces a rewrite of FR-007/FR-020..FR-024, the D7 flow doc, and the Module 7 mapping note. It also re-opens D5 ("pre-move-in damages into DORMCARE's contract/system") with nowhere to put the DORMCARE side. Recommendation stays Branch A. If the prof orders a fused product at Oct 3, record it as a superseding ADR and re-plan from Q1.

---

## 5. Coverage stances

### 5.1 CI/CD: minimal GitHub Actions, explicitly scoped

Stance: ship ONE minimal workflow, not a pipeline. Rationale: no CI pipeline is documented anywhere in the workspace (not found; 08:462 notes review is human-only), and the master plan only requires Dependabot security updates on (master plan `:67`) plus the drift/lint/verify checks below. A full pipeline (matrix builds, deploy-on-merge, preview environments) is overkill for a course project with a frozen-scope G1 and a demo-day defense.

Minimal workflow `.github/workflows/checks.yml` runs on every PR: (a) OpenAPI lint, zero errors (07:403); (b) `tsc --noEmit` on YAML-generated types (07:403); (c) `scripts/check-contract-drift.ts` 4 assertions green (07:407); (d) `scripts/rtm-check.mjs` coverage report (04:424-428); (e) migrations 001-00N apply clean on disposable PG16 + `db:verify` zero mismatches (master plan `:297`). Anything beyond this list (coverage gates, deploy jobs, review bots) is an explicit skip: no bot configuration exists for this repo (not found, 12:373), and the freeze rule bans version bumps within 48h of defense anyway (`16-DevOps-Deploy.md:27` via 10:91).

### 5.2 Agent evals: SKIP

Stance: no agent-eval harness, no eval docs, no eval gates. Rationale: the project has no AI features. Automation items are plain DB rules (recurring detection is 3+ reports same asset+category in 6 months, "simple DB rule, not AI" per 04:105), and "no unjustified AI" is an explicit non-goal carried into the charter scope (master plan `:34` records the Oquindo-item context; non-goals union at 04:212; charter out-of-scope at 03:363-364). An eval suite with nothing to evaluate is process theater. Revisit trigger: if any AI-assisted feature enters scope through the P5 change log, evals become a new deliverable with its own WBS row and owner at that time.

### 5.3 Observability and SLO: minimal, course scale

Stance: minimal built-in observability; no SLO doc, no monitoring stack, no alerting service. Rationale: the only alert surface on file is the outbox dead-letter alert log (`16-DevOps-Deploy.md:31` via 08:463); audit coverage is the audit_log table itself with admin-only paginated reads (08:513-523). Course scale (one demo, 8 members, disposable Neon branches) does not justify Prometheus/Grafana/uptime-SLO machinery, and no uptime or latency target exists in any source (not found; NFR-PERF-001 and NFR-AVAIL-001 stay TBD per 04:266-267).

What ships instead: (a) `GET /v1/health` smoke contract used by warm-up and pre-defense checks (07:151-161); (b) warm-compute T-5min read under 500ms captured twice as ops evidence, not as an SLO (10:104); (c) outbox worker status (unsent count, expect 0 pre-defense) and drain rehearsal (10:100-101); (d) audit_log as the security event record with AR-1..AR-9 rules (08:513-523). Revisit trigger: any production (non-demo) deployment decision.

---

## 6. Doc lifecycle rules

Fixed lifecycle (master plan `:267`; dbms-activity `SKILL.md:12-21,23-29,40-49`):

1. Draft v1, direct verification against sources, parallel multi-POV critique (3-5 reviewers: strict-professor, domain-expert, writing-quality, citation-checker, plus code-reviewer for codehec), consolidation into the canonical file, final check. Recorded in the review log / PR description (08:357).
2. Versions never overwrite on the workspace side: full copies in `_archives/versions/v{N}.md` with `_archives/VERSION-LOG.md`; canonical working MD receives the consolidated final plus a Review Log section (dbms-activity `SKILL.md:23-29,40-49`). Inside the repo, history is git history: squash-merge per PR, PR title survives (12:322-326).
3. ADRs are immutable once Accepted; corrections become a new ADR that supersedes (master plan `:215`; 08:250).
4. Requirement IDs never change (section 3.1); RTM updates land in the same commit as the causing change (04:417).
5. Freeze at G1: scope + schema frozen; post-freeze changes route through `docs/00-pm/change-log.md` before any baseline edit, MoSCoW 60 percent Must ceiling enforced, Won't list written (master plan `:238-242`; 03:656-669).
6. Contracts freeze at G2: YAML + Zod + stub reviewed by both subgroups, then frozen; post-freeze contract edits are dedicated PRs with both-subgroup reviewers + version bump, never inside a feature PR (12:338-342; 07:250).
7. Approvers: one reviewer minimum, cross-subgroup for integration code, no self-approval; CODEOWNERS routes, convention enforces (branch protection attempt recorded per 12:964-1001; fallback is the six-line convention rule in CONTRIBUTING section 5).
8. Evidence: every "done" claims artifact inspected, command run, observed output, verification level; exit code 0 alone is not evidence (master plan `:293-299`). Doc lifecycles close with the gate they belong to (G0 presentation slice per master plan `:234`; full baseline G1 per `:240`; contracts G2 per `:244-247`; integration G3, demo freeze G4 per `:253-256`; submission G5 per `:257-260`).
9. Agent touches MDs (and code files) only; never edits generated PDFs/DOCXs unprompted; conversions only on request (dbms-activity `SKILL.md:67-71`).

---

## 7. What ships in the repo vs what stays in the academic workspace

### 7.1 Ships in the repo (`04-Joint-Project/`, pending D3)

Everything in section 4.1: root foundation files, `docs/` layers L0-L6 + L8-L9 (minus `[PROPOSED]` items until accepted), `contracts/`, `rentrack/`, `dormcare/`, `scripts/`, `.github/` templates + workflow. Rule: group-facing only, no agent vocabulary, no private planning pointers (03:164).

### 7.2 Stays in the academic workspace (never committed)

- The 18 RENTRACK docs in `01-RENTRACK-Group4/`, the DORMCARE proposal in `02-DORMCARE-Group5/`, the joint concept in `03-Joint-Concept/`: source material and historical record, originals untouched (master plan `:187`). Merged versions are authored fresh under `docs/`.
- `MEMORY.md`, `JOURNAL.md`, repo-local `AGENTS.md` pointer (excluded via `.git/info/exclude` belt-and-braces over `.gitignore`, 12:159-169; workspace `AGENTS.md:69` forbids memory files inside a repo unless ignored).
- `.commandcode/plans/` (this file, the master plan, the V1 blueprint): planning record, not graded product.
- Course materials (`Course-Materials/IM/`, `PPT-Slides/`), class notes, quizzes, KANBAN board, Drive artifacts.
- Secrets (`.env`), live PG data directories, dumps (`backups/`), `node_modules/`, `dist/` (12:3.5).

### 7.3 Boundary crossings (deliberate, logged)

- Repo creation, invites (Write, all 8, only on Carl's go), and anything sent outward need Carl's explicit approval (master plan `:271`; 12:1015-1052).
- After setup: update `DBMS/MEMORY.md` (repo URL, topology, protection outcome, invites), append one `DBMS/JOURNAL.md` line with the repo URL, update the KANBAN `dbms-repo` card, all in the same turn (12:1153-1157).

---

## 8. Open items and not-found register

- D1 topology (recommend A), D2 name/owner (`RENTRACK-DORMCARE` on `cikeyz`), D3 location (`04-Joint-Project/` vs `C:\dev\rentrack` per `16-DevOps-Deploy.md:43`), D6 deadline + rubric, D7 invites gated, D4 cut target, D5 damage-reading (tenancy-object vs integration-contract, master plan `:24`), D8 freeze method (master plan `:44-55`; 12:1161-1180).
- `DATABASE_URL_UNPOOLED` vs `DATABASE_URL_DIRECT`: naming conflict, one-line one-commit fix at G1 (12:505-512).
- `docs/04-ui/`, `docs/08-brand/`, D8 path, `erd.dbml`, `exports/`, `integration-rules.md` name, L4/L8 files: proposals in this file, need team accept.
- No use-case doc, diagram, RTM, `FR-NNN`/`TC-NNN` IDs, UAT doc, DORMCARE test plan, CI config, second CODEOWNERS, Node/Bun `.env.example`, `openapi.yaml`/Zod/event-catalog artifacts exist yet: not found (04:36-43; 07:25-32; 09:24-31; 12:41-48).
- V1-report defect carried forward: report 11 misplaces the EXCLUDE constraint into migration 001; it ships in 003 (master plan `:332`). Fix when executing build workstreams.
- Phase 0 realism: feasible only if Group 5 delivers by 4:30 PM, not 9:00 PM; needs a sync-failure path (master plan `:331`).
- ERD adversarial blockers (firm-keep vs UNDECIDED contradiction, 2-level space hierarchy vs billing/restriction grains, M02/M04/M06 breaking A3/A4/A6): resolve before any ERD freeze (master plan `:327`).
- Group 5 lead name, role assignments, DORMCARE-side env names, account plan tier, `bun` Dependabot ecosystem support: not found (03:508-509; 12:1161-1180).

---

## Source index (evidence for coverage claims)

- Master plan catalog R1-R3 `:65-69`, P1-P6 `:73-80`, Q1-Q3 `:84-88`, D1-D8 `:92-101`, C1-C4 `:105-110`, A1-A3 `:114-118`, T1-T3 `:122-126`, O1-O2 `:130-133`, X1-X2 `:137-140`, B1-B3 `:144-148`, skipped list `:150-155`, tree `:161-189`, standards 5.1-5.6 `:193-224`, gates `:227-261`, operating model `:265-272`, risks `:276-289`, DoD `:293-299`, OQ `:303-311`.
- 03: R1 `:52-127`, R2 `:130-263`, R3 `:266-337`, P1 `:340-415`, P2 `:418-495`, P3 `:499-579`, P4 `:582-643`, P5 `:646-703`, P6 `:706-787`.
- 04: not-found register `:34-43`, paths `:54-64`, ID scheme `:72-78`, FR skeleton `:80-119`, A1-A6 map `:151-174`, Q1 spec `:215-294`, Q2 spec `:295-370`, Q3 spec `:371-445`, open questions `:454-476`.
- 05: target files `:16-25`, D1 `:54-120`, D4 `:380-454`, D7 `:457-514`, D8 `:517-559`.
- 06: D5/D6 definitions `:14-18`, locked conventions `:50-78`.
- 07: C1-C4 outputs `:34-43`, endpoint inventory `:45-163`, error model `:194-212`, C2 strategy `:214-250`, C3 catalog/stub `:252-318`, C4 rules/switch `:319-341`, conflicts `:343-396`, acceptance `:398-416`.
- 08: A1 diagrams `:23-237`, A2 ADRs `:240-370`, A3 security `:374-560`, conflicts `:564-574`.
- 09: T1 plan `:35-83`, DB matrix `:87-120`, gaps `:24-31`.
- 10: package summary `:31-40`, X1 ledger `:44-54`, O1 runbook `:58-120`.
- 11: B1-DB migrations `:29-60`, B1-API groups `:62-80`.
- 12: decisions `:52-62`, creation `:66-157`, file builds `:173-880`, settings `:885-1012`, invites `:1015-1055`, mitigations `:1058-1088`, verification `:1091-1157`.
- Skills: dbms-knowledge `SKILL.md:12-18` (IM-first), dbms-activity `SKILL.md:12-21` (lifecycle), `:23-29` (versioning), `:67-71` (MD-only rule).
- Workspace `AGENTS.md:27` (nested-repo check), `:69` (memory files in repos), `:85` (pointer pattern), `:119-120` (writing rules).

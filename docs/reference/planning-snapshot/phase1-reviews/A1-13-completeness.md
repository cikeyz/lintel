# A1-13 Completeness Review - Lintel Phase 1 Core Docs

Reviewer: 13 of 13. Lens: completeness against the doc architecture.
Date: 2026-10-03. Scope: read-only everywhere except this file.

## Review targets (the six Phase 1 docs, branch feat/phase-1-core-docs, commit fd147b4)

| # | File | Lines | Role |
|---|---|---|---|
| D1 | docs/01-requirements/prd.md | 171 | Fused PRD v0.1, 25 FRs, A1-A6 + AC-D rows, opens |
| D2 | docs/01-requirements/rtm.md | 101 | Traceability seed, FR + AC-A + CF rows, all candidate |
| D3 | docs/01-requirements/use-cases.md | 474 | UC-01..UC-06 plus diagram spec tied to IM Module 8 |
| D4 | docs/02-data/data-dictionary.md | 944 | 25 domain + 5 infra tables, 3 views, lookups, opens |
| D5 | docs/02-data/normalization.md | 460 | FD clusters, 1NF-3NF walks, BCNF check, 1205 example |
| D6 | docs/02-data/constraints-index.md | 454 | 168-constraint catalog, index plan, enforcement map, verify list |

Not in scope (pre-existing, read as context only): erd-draft.md, erd.dbml,
damage-flow-draft.md, brand-guide.md, deck-source.md, all layer README stubs.

## Authorities cross-checked

- Doc architecture: .commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md
  (AMENDMENT block lines 3-10 governs: canonical layers are the committed
  skeleton 00-pm, 01-requirements, 02-data, 03-architecture, 04-ui, 05-api,
  06-brand, 07-testing, 08-operations, 09-development, decisions/,
  presentations/. Body layer names 04-qa/05-ops/06-presentations/08-brand
  are superseded.)
- Work packages: .commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-C11
  (line counts verified on disk: C01 794, C02 734, C03 508, C04 474,
  C05 1663, C06 606, C07 247, C08 374, C09 749, C10 197, C11 225).
- Fix register C07 Group 11 (lines 228-244): 10 OPEN rows
  (CV1-06, CV1-07, CV1-08, CV1-09, CV1-10, CV1-13, CV1-14, CV1-15, XC-2, XC-4).

## 1. Layer coverage map (planned per stub README vs present)

| Layer | Planned documents | Present | Missing |
|---|---|---|---|
| 00-pm | charter, wbs-schedule, raci, risk-register, change-log, templates/, minutes/, status/ | none (stub only) | ALL 5 files + 3 subfolders |
| 01-requirements | prd, use-cases, diagram drawio+svg, rtm | prd, use-cases, rtm (D1-D3) | use-case-diagram.drawio + .svg (spec in D3 sec "diagram specification" is complete; drawing itself unmade) |
| 02-data | erd.md, erd.dbml, exports/, merge-log, data-dict, normalization, constraints-index, damage-integration-flow | data-dict, normalization, constraints-index (D4-D6) + erd.dbml + erd-draft.md + damage-flow-draft.md | merge-log.md; final erd.md + exports/ renders (draft exists); final damage-integration-flow.md (draft exists) |
| 03-architecture | c4-context, c4-containers, deployment, security-privacy | none (stub only; distributed-mapping honestly retired in stub) | ALL 4 files |
| 04-ui | page-map, flow-specs, role-visibility | none (stub only) | ALL 3 files |
| 05-api | endpoint inventory, error model, auth/scope matrix, examples | none (stub only; contracts/ holds placeholder README only) | ALL content + contracts/openapi.yaml + contracts/examples/1205-split.json |
| 06-brand | brand-guide (exists) + naming-conventions, logo-usage, brand-decision | brand-guide.md + xlsx (pre-existing) | 3 planned files (cosmetic) |
| 07-testing | test-plan, uat-scripts, evidence/ | none (stub only) | ALL content + scripts/verify.sql (scripts/ dir absent) |
| 08-operations | deployment-runbook, user-manual | none (stub only) | BOTH files (no PG16 truth on file in repo) |
| 09-development | dev-standards (+workflow, commands, env, DoD, artifact matrix) | none (stub only) | THE file (nothing ratifies migration authoring) |
| decisions/ | README log + numbered ADRs from 0001 | none (stub only) | ALL records (~9 locked/proposed decisions cited by D1-D6 have no repo home) |
| presentations/ | 2026-10-10 deck-source (exists), exported PDF, show ledger, final-defense/ | deck-source.md (pre-existing) | PDF export, show ledger, final-defense/ |

Score: the six docs cover 2 of 12 layers fully-or-nearly (01-requirements
minus diagram; 02-data minus merge-log/final renders). 8 layers are
stub-only. 06-brand and presentations/ are partially landed from earlier
commits. This is expected for a Phase 1 core-docs wave; the question is
what gates the next wave.

## 2. Gaps needed BEFORE the migrations wave (001-010 + seeds) can start

Findings use blocker (wave must not start), major (wave can start, cannot
be called done), minor (deferrable hygiene).

| ID | Sev | Gap | Why it gates migrations |
|---|---|---|---|
| F-01 | blocker | No freeze vehicle: docs/00-pm/change-log.md absent; all 25 FRs [CANDIDATE] until G1 (D1:8, D2:3-4); 10 C07 Group 11 OPEN rows + C01 OD-1..OD-13 + C08 open register (C1, C3-C6, OQ4/5/6/8, RQ-06/07/12, 27 gap invariants) unruled | Migrations 001-010 would encode open semantics (nullable tenancy_id CV1-01, rate CHECK CV1-08, asset_type CHECK CV1-09, source_event_id fate CV1-07, verified_charge.inspection_id nullability CV1-14, outbox fate XC-2/OD-9, lock order OQ8). DDL written before rulings is rework by construction. |
| F-02 | blocker | decisions/ empty: FLAG-01..FLAG-19, CV1-01 nullable ruling, OQ1/OQ7 rulings, Option B lock, fused-topology call live only in planning files outside the repo | The six docs cite these as decided; the repo has no ADR to point a migration PR at. At minimum the schema-affecting ADRs must land before migration 002. |
| F-03 | major | 09-development/dev-standards.md absent: C01 FLAG-19 names constraints-index as freeze owner, D6:41-45 calls its names "the proposed freeze set", FK policy D is [INF] (D6:46-50), citext-extension gap recorded (D6:259) | Migration authors have no ratified naming/rollback/Drizzle-vs-hand-SQL/verify-runner convention. Land as wave-kickoff item; do not write 001 without it. |
| F-04 | major | 07-testing/test-plan.md + scripts/verify.sql + evidence/ absent: Q1-Q11 and money gates live only in C02; D6 sec 5 is a checklist with empty boxes | Migrations cannot be proven. First files (001-003) can be authored, but no migration is done without the verify pack. scripts/ dir does not exist. |
| F-05 | major | 08-operations/deployment-runbook.md absent: no repo-local PG16 truth (ports, env vars, backup/restore, OneDrive mitigations) | Migrations have nowhere reproducible to run. Needed before first apply, not before first draft. |
| F-06 | major | 02-data/merge-log.md absent: fold justification for the 5 folds lives only as erd-draft.md sec 4 summary + C01 | Freeze auditability gap. Graded ERD defense needs one row per merge/demotion/rename/cut; the summary is not the log. |
| F-07 | major | Final 02-data renders absent: erd.md + exports/ SVGs (draft + DBML exist and agree); damage-integration-flow.md final (damage-flow-draft.md exists) | Drafts are sufficient to author from, but the freeze must bless one render pair. Rename-on-freeze, not rewrite. |
| F-08 | major | contracts/ empty: D4:802 states contracts/examples/1205-split.json "carries" the golden payload as present fact, but contracts/ holds only README.md; openapi.yaml absent | Seeds wave needs the golden fixture; migration 009 (verified_charge FK + damage-line key damage:<inspectionId>) needs the frozen key vocabulary. Fixture first, full YAML at G2. |

## 3. Safely deferred (do NOT hold the migrations wave)

| ID | Sev | Item | Reason |
|---|---|---|---|
| F-09 | minor | 03-architecture full layer (c4-context, c4-containers, deployment, security-privacy) | Needed for the API/build wave, not for DDL. Fused topology already constrains migrations via D1 sec 1. |
| F-10 | minor | 04-ui full layer (page-map, flow-specs, role-visibility) | Frontend wave only. RBAC-relevant predicates live in D2/D6 already. |
| F-11 | minor | 05-api human reference layer | Mirrors the contract at G2 freeze; contract does not exist yet. |
| F-12 | minor | 06-brand leftovers (naming-conventions, logo-usage, brand-decision) | Cosmetic. Brand-guide.md + Option B pick (verified live at brand-guide.md:65) suffice for now. Trademark watch-outs stay open per guide. |
| F-13 | minor | presentations/: exported PDF, required-show ledger, final-defense/ | Oct 10 deck refresh is a parallel track, not a migrations dependency. |
| F-14 | minor | 00-pm remainder (charter, wbs-schedule, raci, risk-register, minutes/, status/, templates/) | Change-log (F-01) is the gating piece; the rest support execution and can land alongside. |
| F-15 | minor | RTM owners TBD at G1; TC-NNN IDs at G2; DC-* tests proposed (D2:92-99) | Deferred by design, explicitly marked. No action until G1/G2/G3. |
| F-16 | minor | use-case-diagram.drawio + .svg unmade | Spec (D3:387-474) is complete and drawable; mechanical step, graded-completeness item, zero migrations impact. |
| F-17 | minor | Draft-vs-final names (erd-draft vs erd.md; damage-flow-draft vs damage-integration-flow) | Both sides exist (draft content vs README plan). Rename at freeze; not a content gap. |

## 4. Stale cross-reference sweep (all six docs)

File-existence and name-change checks. Every cited file was probed on disk;
line ranges spot-checked against real lengths (C01 794, C02 734, C07 247,
C08 374, C05 1663, 04-wp-requirements 489, 06-brief 497, 08-business-rules
264, 09-invariants 422, 14-nfr 298, 01-PRD 53, 03-Data-Model 37,
04-Billing-Math 35, 08-ERD 99, 09-DD 168, 11-Migrations 35, 12-Billing 59,
15-Testing 29, PROP 197, JOINT 286, IM-Mod8 143).

| ID | Location | Reference | Finding |
|---|---|---|---|
| S-01 | D4:802 | contracts/examples/1205-split.json "carries the five charges..." stated as fact | STALE-as-fact: file does not exist (contracts/ holds only README.md). Fix: reword to planned fixture per C02:395-405. Major for seeds (see F-08). |
| S-02 | D1:6 | docs/00-pm/change-log.md "(planned Phase 1 file, not yet landed...)" | HONEST forward ref, not stale. Keep; close by landing F-01. |
| S-03 | D3:390-392, D3:471 | use-case-diagram.drawio + .svg as "the separate planned..." | HONEST forward ref, not stale. Keep; close by drawing F-16. |
| S-04 | D4:6, D4:811, D4 secs T06/T10/T17/T23, D4:815-824 | C07 Group 11 cites (C07:228-244 and per-row lines :234-:243) | VERIFIED LIVE: all 10 rows present at the cited lines with matching IDs. Not stale. |
| S-05 | (none in six docs) | 2026-10-10 folder rename (2026-10-03-representation/ replaced by 2026-10-10-representation/ at fd147b4) | NO STALE REF inside the six docs: zero hits for either folder name. Adjacent staleness outside scope, read-only note: presentations/README.md still names the old 2026-10-03 folder, and deck-source.md line 1 title still reads "October 3". |
| S-06 | D4:795, D5:44, D5:368 | erd-draft.md secs 1 / 3.2 | VERIFIED LIVE: sec 1 at erd-draft.md:11, sec 3.2 at :254. |
| S-07 | D5:10-11 | docs/06-brand/brand-guide.md Option B pick | VERIFIED LIVE at brand-guide.md:65. |
| S-08 | D3:14 | IM Module 8 file | VERIFIED LIVE (143 lines). |
| S-09 | D1:155-170 source map (01PRD, JOINT, C03, C04, C08, C10, CV1, RV1, 06BRIEF, 08BR, 09INV, 14NFR, 04SPEC) | 13 short keys | ALL FILES EXIST. Boundary cites checked: 01PRD:48-53 in 53-line file live; JOINT:284-286 at EOF (286 lines) live; PROP cites within 197 lines live; C08 cites within 374 lines live; C05 cites within 1663 lines live. |
| S-10 | D6 source key (03/04/08/09/11/12/15/PRD/PROP/JOINT/C01/C02/C08/V2-09), D5 sec 0 key | RENTRACK short keys | ALL FILES EXIST. Boundary cites checked: 08:93-96 in 99-line file live; 09:164/166 in 168-line file live; 12:55 in 59-line file live; 04:35 in 35-line file live. |
| S-11 | D4:6 | "C07 Group 11" | AMBIGUOUS, minor: reads as class Group 11 (Lost-and-Found per GROUP-LIST.md) on first parse; means C07 fix-register Group 11. Suggest "C07 fix-register Group 11" once, then short form. |
| S-12 | D2:8-9 | bare "01-PRD.md:48-53" without folder prefix | IMPRECISE, minor: resolves only via surrounding sentence (Group4 file). Prefix the path as D1:157 does. |
| S-13 | whole six | old layer names (04-qa/05-ops/06-presentations/08-brand), two-app paths (rentrack//dormcare/), wire vocabulary as live design (HMAC/inbox/space_seq as current) | VERIFIED CLEAN: zero hits. Wire terms appear only as retired/deleted (D1:12, D4:30, D6:262). Fused naming (Lintel Ledger/Upkeep, damage: prefix, REPORTED, sessions) used consistently. |

No other stale references found. Line-level accuracy of every individual
:CITE was not exhaustively re-verified (planning files are outside write
scope and several are post-fix-wave edits); the sweep above covers
existence, name currency, and boundary overflow, which catches the
failure modes named in the brief.

## Verdict: PASS on content, NO-GO on wave entry

The six docs are complete for their scope and unusually honest about what
is open: every freeze blocker is marked inline, forward refs are labeled
planned except S-01, and the C07 Group 11 + rename checks come back clean.
As Phase 1 core requirements-and-data work, accept.

But the migrations wave must not start until F-01 and F-02 land: a
change-log plus the schema-affecting ADRs (or written equivalent) ruling
the 10 Group 11 rows, OD-1..OD-13, and the C08 open register. Writing
001-010 on candidate semantics guarantees rework. F-03 through F-08 can
land as wave-kickoff items in the order: dev-standards, runbook,
merge-log + final renders, verify pack, golden fixture. Everything in
section 3 stays deferred without risk.

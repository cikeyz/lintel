# 17 - Implementation Plan Spec: Backlog, Task Cards, and Agent Handoff Contract

Status: DRAFT v1.0, 2026-10-02. Writer agent, merged-project blueprint swarm V2.
Parent of record: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (v1.0 DRAFT, the baseline of record).
Purpose: the bridge from documents to coding agents. Defines the backlog structure (epics -> features -> tasks), the canonical task card (TASK-NNN), one fully worked card, the first 20 tasks in dependency order through gate G2, the agent handoff rules, and the RTM / change-log update contract.
Write scope: this file only. Nothing else was written. All other files are read-only inputs.

Authority rules for this file:

- No fabrication. Every source-derived element carries a `path:line` citation. Where no source exists, the element is marked `[PROPOSED]`, `[PLACEHOLDER]`, or "not found" per the V2 conventions (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md:15-17`).
- The master plan is the baseline of record for phases, gates, deliverable IDs, and locked decisions. Where a V1 blueprint line conflicts with it, the master plan wins and the conflict is flagged (example: gate numbering, `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/13-defect-register.md:197`).
- This file adds no requirements, entities, endpoints, schema objects, or estimates beyond those already on file. Task cards reference existing IDs; they do not mint requirement or test IDs.

## 0. How to read this file

### 0.1 Source keys used below

| Key | Path | Read status this pass |
|---|---|---|
| `MASTER` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` | full, 347 lines |
| `11-WBS` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/11-wp-build-workstreams.md` | full, 383 lines |
| `06-DATA` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/06-wp-data-build.md` | full, 533 lines |
| `04-REQ` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` | full, 489 lines |
| `13-DEFECT` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/13-defect-register.md` | full, 270 lines |
| `17-SCHED` | `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md` | full, 43 lines |
| `V2-02` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` | full, 341 lines |
| `V2-03` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` | full, 270 lines |
| `V2-05` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/05-naming-candidates.md` | full, 101 lines |
| `V2-08` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/08-business-rules.md` | full, 264 lines |
| `V2-09` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` | partial, 167 lines; file ends mid-write at `<!-- CONTINUE -->` (`V2-09:167`) |
| `V2-11` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/11-workflows-rentrack.md` | full, 334 lines |

### 0.2 What this file assumes

1. The merged project exists; the merge was confirmed 2026-09-26 (`MASTER:13-14`). The old "merge unconfirmed" lines are stale (`13-DEFECT:39-43`, `V2-09:7`).
2. Option A of the fusion analysis is the working architecture: one umbrella identity over two subsystem apps, two databases, REST only (`V2-03:60-66`, `V2-03:239-249`). If the team locks Option B or C instead, this spec is invalidated and re-planned from `V2-03:251-263`.
3. Repo topology is the master plan DEC-D1 recommendation: one private repo at `DBMS/Project/04-Joint-Project/` with `rentrack/`, `dormcare/`, `contracts/`, `docs/`, `scripts/` (`MASTER:48-50`, `MASTER:163-184`; pending Carl's DEC-D1..DEC-D3 sign-off; location tension tracked at `13-DEFECT:188`).
4. No brand name is locked. All user-facing names use the interim `RENTRACK-DORMCARE` or subsystem folder names; the rename is a cosmetic follow-up (`V2-05:86-89`, `V2-05:95`).
5. Nothing has been built yet by design (`MASTER:4`). Every task below is a plan, not a completion claim.

## 1. Foundations

### 1.1 Phase and gate scheme

This spec uses the master plan scheme exclusively: Phase 0 (G0) through Phase 5 (G5) (`MASTER:229-261`).

- G0: successful Oct 3 re-presentation (`MASTER:229`).
- G1: scope + schema freeze (`MASTER:238`).
- G2: contracts frozen, data build applied on clean PG16 (`MASTER:244-247`).
- G3: integration proven. G4: demo freeze. G5: submission (`MASTER:253-257`).

Known conflict: `17-SCHED:23` uses its own G0-G4 numbering (its G1 = contract freeze, G2 = billing golden, G3 = data freeze, G4 = demo freeze). `13-DEFECT:197` (SCH-01) rules the schemes incompatible. Resolution adopted here: master plan gates are authoritative; the `17-SCHED` gates survive as sub-criteria inside them, exactly as `11-WBS:315-322` maps them. Executing agents cite the master plan gate; boards and status reports may show the sub-criterion in parentheses.

### 1.2 Workstreams, owners, and review pairs

Build ownership comes from `17-SCHED:7,27` extended in `11-WBS:340-350`:

- B1-DB + B1-SEED: Alferez owns, Patanao reviews (Pair A).
- B1-API + B1-BILL + B1-AUTH: Patanao owns, Alferez reviews (Pair A).
- Contracts (C1-C4) + B3-STUB + B3-CT + B3-LIVE: Ortiz owns, Paulo reviews (Pair B); Ortiz is Group 5 liaison.
- B1-WEB: Paulo owns, Ortiz reviews (Pair B).
- B2-*: Group 5 owns; internal split [INFERRED], needs Group 5 planning (`11-WBS:348`; gap EG-02 `13-DEFECT:207`).
- Docs tasks (P/Q/DATA/A/ARCH/T/O/X): owners per the deliverable catalog and `04-REQ:66-70`; where no source names an owner, the card marks the owner `[PROPOSED: confirm in RACI]` and the RACI task (TASK-006) closes it.

Invariant rules that bind every writer:

- One writer per folder at a time (`17-SCHED:7`).
- One writer per file (`MASTER:268`).
- No two writers in one folder at once; handoff between sessions, never concurrent edits (`17-SCHED:7`).
- Every PR needs 1 reviewer minimum; integration code needs a cross-subgroup reviewer (`MASTER:222`).

### 1.3 ID disambiguation

The source set reuses an overlapping label space. This spec fixes these local readings so cards are unambiguous:

| Label in sources | Collision | Convention used in this file |
|---|---|---|
| `D1`-`D8` | Master plan decisions (`MASTER:44-55`) AND data deliverables (`MASTER:92-101`) AND V2 doc layers (`V2-02:18`) | Decisions are written `DEC-D1`..`DEC-D8`; data deliverables are written `DATA-D1`..`DATA-D8`; doc layers stay `L0`-`L9` |
| `P1`-`P6` | PM deliverables (`MASTER:73-80`) AND `17-SCHED` phases P0-P6 (`17-SCHED:11-23`) | PM deliverables written `PM-P1`..`PM-P6`; schedule phases referenced only as "17-SCHED P#" |
| `Q1`-`Q3` | Requirements artifacts (`MASTER:84-88`) AND verify-SQL names Q1-Q6 (`17-SCHED:13`, `15-Testing-Plan.md:19`) | Requirements artifacts `Q1`-`Q3` as-is; verify queries written `Q1a`, `Q1b`, `Q2`..`Q6` exactly as in `17-SCHED` and `06-DATA:347-385` |
| `A1`-`A6` | RENTRACK acceptance labels (`MASTER:32`) AND architecture deliverables A1-A3 (`MASTER:114-118`) | Acceptance labels stay `A1`-`A6`; architecture deliverables written `ARCH-A1`..`ARCH-A3` |
| `C1`-`C4` | Contract deliverables (`MASTER:105-110`) AND V2-08 conflict IDs C1-C13 (`V2-08:243-257`) | Contracts stay `C1`-`C4`; conflicts written `CONFLICT-C#` |
| `TASK-NNN` | New, defined by this spec | Planning ID only; never a requirement or test ID |
| `EPIC-NN` | New, defined by this spec | Backlog grouping ID only |

Requirement (`FR-NNN`), non-functional (`NFR-<QUALITY>-NNN`), use case (`UC-NN`), and test (`TC-NNN-n`) IDs are not redefined here. They are candidate IDs from `04-REQ` that freeze only at G1 (`04-REQ:13`, `04-REQ:241`), and card references to them carry `[candidate]` until then.

### 1.4 Placeholder discipline

Explicitly not yet real, and never to be quoted as existing IDs:

- `FR-001`..`FR-025`: candidate IDs, draft wording, freeze at G1 (`04-REQ:13`, `04-REQ:82-119`, `04-REQ:241`). Cards cite them with `[candidate, unfrozen]`.
- `NFR-*`: candidate list only; numeric targets are TBD, never invented (`04-REQ:253-267`).
- `UC-01`..`UC-08`: candidate set; final count frozen in the Q2 pass (`04-REQ:303`, `04-REQ:316`).
- `TC-NNN-n`: no test ID has been assigned anywhere. Existing names (`U-A1`, `API-MO-1`, `Q1a`) are the working aliases; the `TC-NNN-n` migration decision is RQ-11, needed by G2 (`04-REQ:180`, `04-REQ:468`). Cards write `[TC PLACEHOLDER: parent FR-NNN, assign at G2 per RQ-11]` and never invent a number.
- `AC-D1`..`AC-D6`, `AC-I1`..`AC-I4`: candidate acceptance criteria (`04-REQ:164-174`).
- `BR-*`: business rules from V2-08 are DRAFT; the file's own count fields are unresolved template placeholders (`V2-08:31`), so rule IDs may be cited one by one, never as counts.
- `INV-*`: invariants from V2-09 are DRAFT v1.0 and the file is incomplete (`V2-09:1-9`, `V2-09:167`). Cite only entries present in the read copy.
- `TASK-021` and beyond: not assigned. Numbering is assignment order, not execution order; dependencies control execution.
- Repo paths: the repo does not exist (DEC-D1/D2/D3 pending, `MASTER:48-50`); every repo path is provisional per `MASTER:163-184` and `V2-02:209-232`.
- DORMCARE size/effort estimates: all `[INFERRED]`; no Group 5 planning or estimate file exists (`11-WBS:21`, `11-WBS:193`, `13-DEFECT:207-208`).
- Effort estimates: no estimate file exists anywhere; the S/M/L scale is a session-count judgment, not sourced (`11-WBS:21`, EG-03 `13-DEFECT:208`).

### 1.5 Size scale

S = 1 session, M = 2-3 sessions, L = 4+ sessions, calibrated to `17-SCHED:3` ("D1-D14 about 4.5 weeks, ~3 sessions/week") via `11-WBS:21`. All sizes below are `[INFERRED]` unless the cited source states a session count (for example the schema lock at `06-DATA:504`).

## 2. Backlog structure

### 2.1 Epic register

Thirteen epics cover the whole merged project. `EPIC-00` through `EPIC-12` are new planning IDs defined here; the feature column reuses only existing catalog and WBS IDs.

| Epic | Name | Feature layer (existing IDs only) | Phase / gate | First tasks |
|---|---|---|---|---|
| EPIC-00 | Phase 0 delivery sprint | R1-R3, DATA-D1 (v1 slice), DATA-D7 (v1 slice), X1 | Phase 0 / G0 | TASK-001..004 |
| EPIC-01 | PM foundation | PM-P1..PM-P6 | Phase 1 / G1 | TASK-006 |
| EPIC-02 | Requirements | Q1, Q2, Q3 | Phase 1 / G1 | TASK-005, TASK-009, TASK-010 |
| EPIC-03 | Data documentation | DATA-D1..DATA-D4, DATA-D7, DATA-D8 | Phase 0-1 / G0-G1 | TASK-002, TASK-003, TASK-007, TASK-008 |
| EPIC-04 | Data build | DATA-D5, DATA-D6, B1-DB-01..07, B1-SEED-01..03, B2-DB-01..07 | Phase 2 / G2 | TASK-012..019 |
| EPIC-05 | Contracts and integration spec | C1, C2, C3, C4; B3-STUB design | Phase 1-2 / G2 | TASK-011, TASK-020 |
| EPIC-06 | Architecture and security | ARCH-A1, ARCH-A2, ARCH-A3 | Phase 1 / G1 | [TASK ID PENDING] |
| EPIC-07 | QA | T1, T2, T3 | Phase 1-4 / G1-G4 | [TASK ID PENDING] |
| EPIC-08 | Ops and delivery | O1, O2 | Phase 1, Phase 5 / G1, G5 | [TASK ID PENDING] |
| EPIC-09 | RENTRACK build | B1-API-01..10, B1-BILL-01..08, B1-AUTH-01..03, B1-WEB-01..13 | Phase 3-4 / G3-G4 | Phase 3 opening queue (sec 5.4) |
| EPIC-10 | DORMCARE build | B2-API-01..10, B2-WEB-01..12, B2-SEED-01..03 | Phase 3-4 / G3-G4 | Phase 3 opening queue; blocked on EG-02 |
| EPIC-11 | Integration execution | B3-STUB-01..03, B3-CT-01..06, B3-LIVE-01..05 | Phase 2-4 / G2-G4 | TASK-020 (stub start) |
| EPIC-12 | Gates, evidence, defense | X2, evidence packs, G3/G4/G5 gate checks | Phase 4-5 / G3-G5 | [TASK ID PENDING] |

Epic-to-phase notes:

- EPIC-01/02/03/06 all close at G1 (scope + schema freeze) per `MASTER:238-242`.
- EPIC-04 is the Phase 2 data-build week; its exit is the clean-PG16 + seeds + verify evidence set (`MASTER:244-247`, `06-DATA:485-496`).
- EPIC-05 straddles G1 authoring and the G2 freeze; contracts may not be edited inside feature PRs after G2 (`V2-02:286`).
- EPIC-07's T1-T3 authoring is Phase 1 but test execution produces the G3/G4 evidence (`MASTER:253-255`).
- EPIC-09/10/11 execute in Phases 3-4; the stub exists so B2 slippage never blocks B1 or the contract tests (`11-WBS:262`, `11-WBS:307`).

### 2.2 Feature layer and module WBS coverage

The feature layer does not invent a second WBS. Features are the existing IDs: deliverable-catalog rows from `MASTER:59-148` and module packages from `11-WBS` sections 1-3. Task cards reference them directly.

Module WBS audit (counts computed by script over `11-WBS` on 2026-10-02; command and result recorded in section 9):

| Module group | Unique package IDs | Count | Epic | First-task coverage |
|---|---|---|---|---|
| B1-DB | B1-DB-01..07 | 7 | EPIC-04 | TASK-012..017 (B1-DB-07 partly TASK-015/TASK-019; rate-limit backing deferred with the services/nonce lock, `06-DATA:242`) |
| B1-API | B1-API-01..10 | 10 | EPIC-09 | Phase 3 queue; B1-API-08/09 pair with EPIC-11 |
| B1-BILL | B1-BILL-01..08 | 8 | EPIC-09 | Phase 3 queue |
| B1-AUTH | B1-AUTH-01..03 | 3 | EPIC-09 | Auth DDL lands in TASK-016; route slice in the Phase 3 queue |
| B1-WEB | B1-WEB-01..13 | 13 | EPIC-09 | Phase 3 queue |
| B1-SEED | B1-SEED-01..03 | 3 | EPIC-04 | TASK-018 |
| B2-DB | B2-DB-01..07 | 7 | EPIC-04/10 | Blocked on Group 5 planning docs (EG-02); DDL shape `[INFERRED]` (`11-WBS:205`) |
| B2-API | B2-API-01..10 | 10 | EPIC-10 | Phase 3-4, Group 5 owned |
| B2-WEB | B2-WEB-01..12 | 12 | EPIC-10 | Phase 3-4, Group 5 owned |
| B2-SEED | B2-SEED-01..03 | 3 | EPIC-04/10 | After TASK-018; Group 5 owned |
| B3-STUB | B3-STUB-01..03 | 3 | EPIC-11 | TASK-020 starts B3-STUB-01 |
| B3-CT | B3-CT-01..06 | 6 | EPIC-11 | Phase 3-4 |
| B3-LIVE | B3-LIVE-01..05 | 5 | EPIC-11 | Phase 4; 5-item checklist `11-WBS:281-286` |
| Total | | 90 | | |

Also in the backlog as features without module IDs: the Phase 0 paper/deck items (R1-R3, X1) and the documentation deliverables (PM-P1..PM-P6, Q1-Q3, DATA-D1..DATA-D8, C1-C4, ARCH-A1..ARCH-A3, T1-T3, O1-O2, X2). Their definition and acceptance live in the catalog (`MASTER:59-148`) and the work-package books (blueprint files 03-10), and their tasks follow this spec's card format.

### 2.3 Task layer rules

- The task is the unit of assignment. One task equals one agent session equals one branch equals one PR.
- Every task card names exactly one epic and one or more feature IDs.
- Every task card carries a size, a dependency list, and a gate alignment.
- Tasks are sized so a card completes inside one session. If a card cannot, split it before assigning; never split silently mid-session.
- No task may require two folders at once. If a change spans `rentrack/db` and `rentrack/api`, split it into dependent tasks (one writer per folder, `17-SCHED:7`).
- The card's "Affected components" list is exhaustive. Touching anything outside it is scope creep (section 6.4).

### 2.4 Board and status mapping

Board columns per R1 (`MASTER:67`): Backlog -> Ready -> In Progress -> In Review -> Done.

| Event | Board column | RTM row status | Where the record lands |
|---|---|---|---|
| Card written and dependencies green | Ready | unchanged (Draft) | Backlog board + task card file |
| Agent session starts | In Progress | In progress (only if the row already exists) | Board + session log |
| PR opened | In Review | unchanged | PR description with evidence paths |
| PR merged and evidence captured | Done | Implemented | RTM same-commit update + evidence folder + workspace JOURNAL |
| Gate check re-run green at G1/G2/G4 | Done | Verified | Evidence manifest + rtm-check output |

Board `Done` is not RTM `Verified`. Verification is a gate action with saved output (`04-REQ:420-422`), never a merge side effect (`MASTER:299`).

## 3. Canonical task card format (TASK-NNN)

### 3.1 Template

```
## TASK-NNN - <verb-first title>

- Phase / gate:
- Epic / features:
- Depends on:
- Size: S | M | L ([INFERRED] unless a source session count is cited)
- Owner / reviewer:
- Goal: <one paragraph, outcome-shaped>
- Requirement / invariant refs: <FR-NNN [candidate], NFR-*, BR-*, INV-*, A# labels>
- Read first (in order): <ordered path list with line ranges>
- Affected components: <create / modify / read-only, exact paths>
- Constraints: <what must not change; schema/API/deps freeze rules>
- Acceptance checks: <check with command + expected observation + test alias + TC placeholder>
- Evidence to capture: <paths under docs/04-qa/evidence/<run-label>/>
- Defects / conflicts absorbed: <register IDs closed, carried, or deferred>
- Out of scope: <what a reader might expect but this task does not do>
```

Fields are mandatory unless marked. Extra optional fields: `Notes`, `Open questions this task must not answer`.

### 3.2 Field rules

1. Goal: one outcome, verifiable. No compound "and also" goals; split instead.
2. Requirement / invariant refs: cite only IDs that exist or are explicitly candidates. Use `04-REQ` for FR/NFR candidates, `V2-08` for `BR-*`, `V2-09` for `INV-*`, `A1`-`A6` for RENTRACK acceptance. Never restate a requirement in new words as if it were frozen.
3. Read first: ordered, minimal, and sufficient. Always include the governing gate line (`MASTER:229-261`), the relevant `V2-11` or `V2-08` sections for behavior, and the exact source docs named by the card. The agent reads these before touching files; if a listed doc contradicts the card, stop (section 6.3).
4. Affected components: exact repo paths, each marked create or modify. The repo tree is fixed at `MASTER:163-184`; new paths need a master plan tree edit or a `[PROPOSED]` mark plus team accept (`V2-02:194`).
5. Constraints: start from the standing defaults, then add task-specific limits.
   - Docs tasks: no code, no schema, no edits to the 18 RENTRACK originals or the DORMCARE proposal; originals stay untouched (`MASTER:187`).
   - Migration tasks: no API or route code; no schema object outside the migration's object list (`06-DATA:81-178`); migrations run on `DATABASE_URL_DIRECT` only, never pooled (`06-DATA:399`); applied migration files are immutable, fixes become new migrations (`06-DATA:404`); down-migrate only on a scratch/demo branch, never on local truth or Neon main (`06-DATA:211`); schema changes after G3 are new migrations plus a full re-run (`17-SCHED:23`).
   - Contract tasks: no endpoint or field invented beyond the frozen sources; every conflict adjudicated in writing first (`V2-02:168`, `V2-02:286`).
   - App tasks (Phase 3+): frozen `/v1` only; manual DTOs are banned and types generate from OpenAPI (`11-WBS:164`); never shared DB, never cross-repo schema imports (`17-SCHED:31`).
6. Acceptance checks: each check names the exact command or probe and the expected observation, plus the existing test alias where one exists. Test IDs are aliases until G2; `TC-NNN-n` is a placeholder assigned per RQ-11 (`04-REQ:468`). A check that cannot be observed is not a check.
7. Evidence: raw command output, SQL results, test reports, or render files saved under `docs/04-qa/evidence/<run-label>/` (`MASTER:126`, `V2-02:118`). Screenshots never stand alone (`06-DATA:483`). Counts come from scripts, never eyeballs (`MASTER:199`).
8. Size: S/M/L per section 1.5. If a source states a session count, cite it; otherwise mark `[INFERRED]`.

### 3.3 Acceptance check types

| Type | Applies to | Example form |
|---|---|---|
| File existence + content | Docs tasks | `Test-Path` plus a read-back of the exact section |
| Lint/parse | Contracts, diagrams | OpenAPI lint zero errors; SVG parses and is human-inspected |
| Apply + reset | Migrations | Migrate log on clean PG16; reset-reapply clean |
| Constraint probe | DB tasks | `pg_constraint` shows the named CHECK/EXCLUDE; violating insert aborts |
| Behavioral probe | API tasks | The 409/422/200 with exact error code and zero partial rows |
| Query assertion | Data tasks | Q1b/Q2/Q3/Q4b return zero rows; Q1a/Q4a/Q5/Q6 exact values |
| Gate pack | Gate tasks | All of the gate's criteria re-run green with outputs saved |

## 4. Worked example card (full)

This is TASK-014 from section 5.3, written in the canonical format. It is the occupancy capacity and overlap guard foundation, the task that the property-structure and occupancy work depends on.

```
## TASK-014 - Tenancy ranges, overlap exclusion, and occupancy guard foundation

- Phase / gate: Phase 2 / G2 (sub-criterion: 17-SCHED P1 exit, 17-SCHED:13).
- Epic / features: EPIC-04 / DATA-D5; B1-DB-03 (11-WBS:41-44).
- Depends on: TASK-007 (schema lock ruling table), TASK-008 (constraint catalog entries),
  TASK-012 (migration 001 gist), TASK-013 (migration 002 hierarchy).
- Size: M ([INFERRED]; 06-DATA:506 budgets 002+003 together at 2 revise-heavy sessions).
- Owner / reviewer: Alferez / Patanao (Pair A, 17-SCHED:27, 11-WBS:344).
- Goal: land the tenancy range model (tenant, rental rate, tenancy) with the exactly-one-level CHECK,
  the non-empty half-open stay, and the three partial EXCLUDE constraints, so overlapping stays on the
  same bed, room, or unit path are impossible at commit; stand up the capacity and occupancy probe
  queries (Q1a/Q1b) that the Phase 3 booking transaction will call. Close-never-in-place transfer
  semantics become enforceable at the schema level.
- Requirement / invariant refs:
  - FR-002 [candidate, unfrozen; 04-REQ:87] tenancy assign/transfer/close, history never updated in place.
  - INV-TEN-001 (exactly one space level), INV-TEN-002 (transfer one tx), INV-OCC-001 (capacity),
    INV-OCC-002 (no overlap), INV-OCC-004 (checks inside the write tx) (V2-09:22-25, V2-09:84-96).
  - BR-OCC-01/03/04/05/06/10/12 (V2-08:37-48); open items BR-TEN-03 noted below.
  - A4 over-capacity and overlap rejection (04-REQ:160); NFR-COR-002 is downstream (TASK-015).
- Read first (in order):
  1. MASTER:229-261 (gate definitions; G2 data-build exit).
  2. 06-DATA:130-151 (migration 003 object list, EXCLUDE specifics) and 06-DATA:249-275
     (btree_gist / EXCLUDE / DATERANGE section).
  3. 06-DATA:343-360 (Q1a/Q1b/Q4 expected results).
  4. V2-11:14-61 (W1 tenancy lifecycle: preconditions, error flows, postconditions).
  5. V2-08:37-60 (BR-OCC-* and BR-TEN-* testable rules).
  6. Source anchors once the repo exists: DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23
     (hierarchy + overlap rule), 08-ERD-and-DDL.md:43,91 (canonical DDL excerpt),
     09-Data-Dictionary.md:53 (tenancy model), 15-Testing-Plan.md:15,19 (API-OVL, API-TRF, Q1a/Q1b/Q4).
  7. 13-DEFECT:85-104 rows DM-05..DM-08 (name and state-model rulings this task consumes).
- Affected components:
  - Create: rentrack/db/migrations/003_tenancy_ranges.sql.
  - Create (probe additions): scripts/verify.sql capacity, overlap, and history sections; or a
    task-local probe file under rentrack/db/probes/ if verify.sql is not yet stood up.
  - Read-only: contracts/ (not frozen in this task), docs/02-data/constraints-index.md (entries added by TASK-008).
  - Not touched: any API/route file, any web file, docs/ prose beyond a one-line status note.
- Constraints:
  - No schema object outside tenant, rental_rate, tenancy, their CHECKs, the three EXCLUDEs, and the
    listed indexes (06-DATA:132-151).
  - Names and shapes come from the TASK-007 ruling table; do not re-litigate while coding. Canonical
    bed DDL text is quoted at 06-DATA:262 (attributed to 08-ERD-and-DDL.md:91):
    ALTER TABLE tenancy ADD CONSTRAINT no_overlap_bed EXCLUDE USING gist
    (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL);
    The room and unit partial equivalents are required (06-DATA:263); names recorded at scaffold and
    in DATA-D4.
  - Capacity is config only; the over-capacity check is a booking-transaction count, deliberately
    outside the EXCLUDE (06-DATA:120, V2-09:58). No capacity CHECK is added here.
  - Stay is DATERANGE with the '[)' convention and a lower bound (06-DATA:270-273). Never UPDATE a
    closed row in place; close upper(stay), open a new row.
  - Migrate on DIRECT only; never pooled (06-DATA:399). No down-migrate on local truth or Neon main
    (06-DATA:211).
  - No API behavior in this task; the 409 mapping and lock order are Phase 3 and OQ8 (13-DEFECT:233).
- Acceptance checks:
  1. db:migrate applies 001-003 in order on a clean PG16; migrate log captured; reset-reapply clean
     (17-SCHED:13).
  2. pg_constraint probe shows the one-level CHECK plus 3 EXCLUDEs after 003 (06-DATA:486).
  3. Overlap probe: an insert whose stay overlaps an existing same-bed stay aborts at commit with the
     exclusion violation and zero partial rows. Legacy alias: API-OVL-1 (15-Testing-Plan.md:15).
     [TC PLACEHOLDER: parent FR-002, assign at G2 per RQ-11].
  4. Transfer order probe: close-before-insert never self-trips the exclusion; legacy alias API-OVL-2.
  5. Capacity query Q1b: active-vs-capacity HAVING count > capacity returns 0 rows (06-DATA:354-355).
     [TC PLACEHOLDER: parent FR-001/FR-002 for the API-half, assign at G2].
  6. Occupancy query Q1a defined and runnable against seeded data: per-room counts for U-1205
     (master 4/4, bed2 1/1, bed3 1/1, unit 6) once TASK-018 seeds land (06-DATA:349-351).
     This check is linked, not local: it is verified in TASK-019 when the seed exists.
  7. Same-tenant overlap self-join returns 0 rows after the transfer fixture exists (Q4b,
     06-DATA:373-374); linked to TASK-018/019.
  8. bun test probe for the pure range helper, if the lock table adopts one; otherwise the SQL probes
     above are the acceptance.
- Evidence to capture: docs/04-qa/evidence/<run-label>/migrate.log, pg-constraint-003.txt,
  overlap-probe.txt, q1b-zero-rows.txt (raw outputs; counts by script).
- Defects / conflicts absorbed: DM-05 (space state model, adopt ruling), DM-06 (tenant contact split),
  DM-07 (rate shape), DM-08 (tenancy fields/status), DM-17 (capacity type), DM-18 (index plan
  reconciliation) (13-DEFECT:89-102); F4/F5/F12 from 06-DATA:462-470 per the ruling table;
  MIG-04 (TEN-1205-05 story conflict) is resolved at TASK-018, not here.
- Out of scope: the booking API 409 behavior (Phase 3, B1-API-03); restriction ingest (Phase 3,
  B1-API-09); seeds (TASK-018); billing schema (TASK-015). Open items this task must not answer:
  OQ8 booking lock order, RQ-15 expected_move_out field (04-REQ:472), which the card treats as an
  open conflict surfaced by TASK-007.
```

For contrast, the utility allocation card (TASK-015, migration 004) takes the same shape with refs `FR-004` [candidate], `BR-UTIL-01..17` (`V2-08:88-104`), `INV-ALLOC-001..004` and `INV-MONEY-001/002` (`V2-09:28-33`), tests `U-A1`, `U-REM-*`, `U-TIE`, `U-ZVAR-1`, `Q2` (`15-Testing-Plan.md:11,19`), and acceptance anchored on the 1205 split 1100/1400/500 plus the 120500c/6 remainder case (`06-DATA:306-313`).

## 5. First 20 tasks in dependency order

Dependency chain summary, highest level first:

```
TASK-001 -> TASK-002 -> TASK-005 -> TASK-007 -> TASK-008 -> TASK-012 -> TASK-013 -> TASK-014 -> TASK-015 -> TASK-018 -> TASK-019 -> TASK-020
TASK-003 -> TASK-004 -> TASK-005
TASK-005 -> TASK-006, TASK-009, TASK-010, TASK-011
TASK-012 -> TASK-016, TASK-017
TASK-015 -> TASK-018; TASK-016 -> TASK-018
TASK-011 -> TASK-020
```

Phase totals: Phase 0 = TASK-001..004; Phase 1 = TASK-005..011; Phase 2 = TASK-012..020. The nine Phase 2 tasks include the six migrations, the seeds, the verify pack, and the G2 freeze.

### 5.1 Phase 0 (G0): deliver the Oct 3 presentation slice

#### TASK-001 - Repository scaffold and foundation

- Phase / gate: Phase 0 / G0. Epic / features: EPIC-00 / R1, R2, R3 (`MASTER:63-69`).
- Depends on: Carl's approval of DEC-D1..DEC-D3 and explicit go for repo creation and pushes (`MASTER:317-321`).
- Size: L ([INFERRED]; report 12 holds the exact command set, `MASTER:329`).
- Owner / reviewer: Carl gated; agent executes; `[PROPOSED: repo owner Carl per DEC-D2]`.
- Goal: create the private repo at the decided path (recommendation `DBMS/Project/04-Joint-Project/`, DEC-D3; location tension OPS-01 `13-DEFECT:188`), apply foundation files, collaboration kit, settings, and the docs skeleton with the deliverable map, so every later artifact has a home and the Oct 3 deck can link a live repo.
- Refs: `MASTER:48-50` (decisions), `MASTER:63-69` (R1-R3 contents), `MASTER:163-189` (tree and exclusions), `MASTER:222` (PR flow), `MASTER:295` (done observed via GitHub UI), `V2-02:29-40` (file shapes), `V2-02:133-135` (`docs/README.md` map, agent pointer), `V2-02:307-310` (boundary crossings and same-turn workspace memory updates).
- Read first: `MASTER:44-69`, `MASTER:161-189`, `V2-02:29-56` and `V2-02:209-232`, the repo setup runbook report 12 (path above; its V3 fixes must be applied, `MASTER:331`), and `V2-02:314-323` (open items the scaffold must not pre-decide).
- Affected: repo root files `README.md`, `LICENSE.md`, `CONTRIBUTING.md`, `.gitignore`, `.gitattributes`, `.env.example`; `.github/` PR template, 3 issue templates, `CODEOWNERS`, labels; `docs/README.md`; `docs/` folder skeleton; repo-local `AGENTS.md` pointer excluded via `.git/info/exclude` (`MASTER:188`); `dormcare/`, `contracts/`, `scripts/` empty skeletons.
- Constraints: docs-meta task defaults (section 3.2.5); private repo only; invites gated on Carl, all 8 Write only when he says go (`MASTER:55`, `MASTER:271`); no secrets in `.env.example` (`06-DATA:405`); never commit memory files or planning docs (`MASTER:188`, `V2-02:299-310`).
- Acceptance: private repo exists; README renders; templates present; board columns seeded; first commits pushed; report 12's verification checklist walked with the V3-fixed steps; observed in the GitHub UI, not assumed (`MASTER:295`). No test ID applies; this is an operational gate check.
- Evidence: repo URL, `gh repo view` output, settings screenshots, board URL, checklist walk in `docs/00-pm/` or the workspace.
- Defects absorbed: MG-01..MG-05 are NOT edited in source; the new README and PM docs must not repeat the stale merge lines (`13-DEFECT:39-43`, `04-REQ:50`).

#### TASK-002 - Merged ERD v1 and merge log first pass

- Phase / gate: Phase 0 / G0. Epic / features: EPIC-00/EPIC-03 / DATA-D1 (`MASTER:94`).
- Depends on: TASK-001 (repo home). Drafting may start in parallel in the workspace; commits land after the skeleton.
- Size: M-L ([INFERRED]; Phase 0 scope cut applies, RK1 `MASTER:280`).
- Owner / reviewer: data owner `[PROPOSED: Alferez per 17-SCHED:7]`; Group 5 co-review for DORMCARE boundary content.
- Goal: deliver the Oct 3 ERD story: a merged ERD v1 with reduction candidates evaluated (none pre-decided), the merge log first pass with the fixed columns, and the dual-notation package stubbed for G1 completion. Adversarial blockers must be carried, not silently decided.
- Refs: `MASTER:94` (DATA-D1), `MASTER:197-199` (dual notation, merge log columns, infra excluded), `MASTER:234` (Phase 0 slice), DEC-D4 candidates `MASTER:51`, the five V2 blockers `MASTER:327` plus `V2-03:58`, the workflow grain needs `V2-11:23-24`.
- Read first: `MASTER:191-199`, blueprint `05-wp-data-docs`, `06-DATA:216-245` (stable-vs-revise register; folds must update merge log/dictionary/seeds), `V2-03:81-87` (Option A combined-ERD reading).
- Affected: `docs/02-data/erd.md`, `docs/02-data/merge-log.md`, `docs/02-data/erd.dbml` `[PROPOSED]`, `docs/02-data/exports/` renders `[PROPOSED paths]`.
- Constraints: no entity cut justified only by the target count (`MASTER:199`); infra tables stay out of the conceptual ERD but in DDL (`MASTER:199`); M02/M04/M06 must not be accepted without the replacement guards V2 demands (`V2-03:58`; the no-merge default keeps the table when a gate is unanswered, `V2-03:262`); originals untouched (`MASTER:187`).
- Acceptance: both notations render; merge log columns complete per `MASTER:199`; every proposed cut carries requirement trace and a V2 gate status; the Oct 3 deck can show the optimization story; no freeze claimed. No test ID; content review against sources.
- Evidence: rendered SVGs, merge-log rows, read-back notes; saved under the repo's data evidence folder when the repo exists.
- Defects absorbed: the "firm-keep vs UNDECIDED" contradiction and grain blockers are recorded, not resolved (`MASTER:327`); DM-03 common-area target decision carried (`13-DEFECT:87`).

#### TASK-003 - Damage integration flow v1 and Oct 3 question pack

- Phase / gate: Phase 0 / G0. Epic / features: EPIC-00/EPIC-03 / DATA-D7, DATA-D8 (D8 drafted later).
- Depends on: TASK-001; can start after the TASK-002 draft.
- Size: M ([INFERRED]).
- Owner / reviewer: Group 5 damage-flow owner writes; Ortiz reviews the money side (`V2-02:84`).
- Goal: deliver `docs/02-data/damage-integration-flow.md` v1: move-in baseline capture, tenancy linkage, move-out comparison, verified charge path, and the restriction/clearance state machine with one fixed stage vocabulary (REPORTED as the merged default, Group 5 confirmation pending), plus the question pack for the prof.
- Refs: `MASTER:100` (DATA-D7), `MASTER:234`, `04-REQ:47-50` (conflicts: expected move-out, stage naming, slide dupe, stale lines), CONFLICT-C2 (`V2-08:246`), `V2-03:86` (Reading A with B as carrier; baseline refs proposed), `13-DEFECT:54` (PD-02), `13-DEFECT:206` (EG-01, verbatim answers needed).
- Read first: `MASTER:22-26` and `MASTER:52` (DEC-D5 ambiguity), blueprint `05-wp-data-docs` D7 section, `V2-11:282-315` (move-out flow), `V2-08:151-188` (condition/damage/inspection rules), the DORMCARE proposal and joint concept sections cited in those rows.
- Affected: `docs/02-data/damage-integration-flow.md`; question list appended to the Oct 3 minutes or deck notes.
- Constraints: docs defaults; do not decide DEC-D5 unilaterally; model both readings until the prof rules; do not rename proposal/flag documents.
- Acceptance: all five workflow stages present with one vocabulary; baseline linkage reading (a) plus contract-carrier reading (b) both shown; each open question has owner and gate (`MASTER:305-311`); Group 5 sign-off line present or the fallback "draft pending Group 5 sign-off" marker attached (`04-REQ:70`).
- Evidence: the flow doc, the question pack, review notes.
- Defects absorbed: PD-02 carried to confirmation; IC-01 modeled both ways (`13-DEFECT:66`); EG-01 question scheduled.

#### TASK-004 - Oct 3 deck v2 and decision minutes

- Phase / gate: Phase 0 / G0. Epic / features: EPIC-00 / X1 (`MASTER:139`).
- Depends on: TASK-002 and TASK-003 (content), plus Group 5 delivery by the confirmed block (realism: Group 5 input needed by 4:30 PM, `MASTER:331`).
- Size: M ([INFERRED]; human-led with agent drafting).
- Owner / reviewer: Carl with Group 5 (deck); rotating scribe (minutes, `V2-02:55`).
- Goal: present the five required items (entity optimization + merge log highlights, deduped DORMCARE content, pre-move-in damage flow, repo link, doc baseline) and capture verbatim prof answers that unlock Phase 1.
- Refs: `MASTER:235` (deck scope), `V2-02:156` (required-show ledger), `13-DEFECT:53-56` (dedupe slides 6/7, stage naming, typo, hyphen style), `13-DEFECT:206` (record verbatim answers), `MASTER:305-311` (questions), `V2-03:262` (vocabulary freeze question).
- Read first: blueprint `14-phase0-runbook`, `V2-02:156`, `13-DEFECT:49-56`, `V2-03:102-106` (deck story).
- Affected: `docs/06-presentations/2026-10-03-representation/`; minutes file per the `V2-02:55` template.
- Constraints: no em dashes, plain hyphens, no emoji (`MASTER:219`); do not present a model change that is not locked (`V2-03:104-106`); do not reopen frozen stack decisions.
- Acceptance: deck exports; slides 6/7 deduped; workflow vocabulary consistent; minutes contain decisions, actions (who/what/due), risks, next (`V2-02:53`), and verbatim answers to OQ-A..OQ-E where given (`MASTER:305-309`); DEC-D1..DEC-D5 marked locked or defaulted.
- Evidence: PDF export, minutes file, updated decision log line.
- Defects absorbed: PD-01, PD-03, PD-04 (`13-DEFECT:53-56`); MG-01..05 remain source-file edits and are out of repo scope.

### 5.2 Phase 1 (G1): scope + documentation baseline

#### TASK-005 - Merged PRD and requirement ID allocation

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q1 (`MASTER:86`).
- Depends on: TASK-004 (prof answers), TASK-002 (entity context), TASK-003 (DEC-D5 reading).
- Size: M ([INFERRED]; `04-REQ:293` budgets 5.5-8.5 focused hours).
- Owner / reviewer: Q1 writer Carl plus a Group 5 co-author for the DORMCARE block; Group 5 signs DORMCARE, Group 4 signs integration (`04-REQ:68-70`).
- Goal: produce `docs/01-requirements/prd.md` v1: problem, goals, scope, personas, FR-001..FR-0NN allocated in merged order, NFRs, A1-A6 plus candidate AC-Dx/AC-Ix, non-goals, open questions with owners.
- Refs: `04-REQ:215-236` (section spec), `04-REQ:72-119` (ID scheme and first 25 candidates), the RQ table `04-REQ:456-476`.
- Read first: `04-REQ` sections 2.3-2.9 and 3; `MASTER:82-88`; source docs named in the placement map `04-REQ:184-213`.
- Affected: `docs/01-requirements/prd.md`; `docs/01-requirements/evidence/` read-backs.
- Constraints: FR-001..FR-025 are candidates until G1; one behavior per requirement; no invented numeric NFR targets (`04-REQ:230`); no repetition of stale merge lines; no marketplace/IoT/auto-legal/fairness/AI/shared-DB scope (`04-REQ:278`).
- Acceptance: the 11 checks at `04-REQ:269-281`, including contiguous `FR-NNN` headings, a source line on every requirement, A1-A6 once each, AC-D present, personas 3-4 with cited goals, non-goals complete, placement map walked. Reviews signed per `04-REQ:281`.
- Evidence: PRD file, source read-back notes, review signatures.

#### TASK-006 - PM foundation set

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 / PM-P1..PM-P4 (`MASTER:75-78`).
- Depends on: TASK-004 (deadline/rubric answers for P2 backward planning).
- Size: M ([INFERRED]; four artifacts, one pass each).
- Owner / reviewer: Carl drafts; subgroup leads confirm (`V2-02:48-51`).
- Goal: charter, 2-level WBS + milestone schedule with G0-G5 gate criteria, RACI with one Accountable per row, and the seeded risk register RK1-RK10; plus the change-log file skeleton with the "swap" rule.
- Refs: `MASTER:75-79`; risk seeds `MASTER:278-289`; RACI basis `MASTER:77`; D8 MoSCoW ceiling `MASTER:55`; change log `V2-02:52`.
- Read first: `MASTER:44-55`, `MASTER:73-80`, `MASTER:227-261`, `MASTER:276-289`, `V2-02:42-56`.
- Affected: `docs/00-pm/charter.md`, `wbs-schedule.md`, `raci.md`, `risk-register.md`, `change-log.md`, `templates/`.
- Constraints: docs defaults; the two incompatible gate schemes are reconciled in writing (SCH-01, `13-DEFECT:197`); no invented deadline (OQ-A remains open; plan backward only after D6, `MASTER:261`).
- Acceptance: charter has measurable success criteria and a sign-off line; WBS honors the 100 percent rule; RACI has 8-12 rows with one Accountable each; risk register carries probability, impact, owner, mitigation, contingency, status; change-log skeleton states the swap rule.
- Evidence: the five files; review notes.

#### TASK-007 - Schema lock session and ruling table

- Phase / gate: Phase 1 / G1 (critical path for Phase 2). Epic / features: EPIC-03 / DATA-D2/DATA-D4 prerequisites.
- Depends on: TASK-005 (FR wording), TASK-003/004 (prof answers), TASK-002 (ERD candidates).
- Size: M; `06-DATA:504` states one joint session for the lock table.
- Owner / reviewer: data owner + both subgroups; joint session per `06-DATA:504`.
- Goal: close the schema and naming locks the data build blocks on: adopt or reject each 09-validator ruling, decide every F-item from `06-DATA:457-477`, and resolve the OQ set touching DDL, producing one signed ruling table.
- Refs: `06-DATA:455-477` (F1-F19), `06-DATA:500-511` (the lock session is the critical path), `13-DEFECT:85-112` (DM-01..DM-28), OQ1/OQ2/OQ4/OQ5/OQ6/OQ7 (`13-DEFECT:226-232`), RQ list `04-REQ:456-476`.
- Read first: `06-DATA` section 4 and section 11; `13-DEFECT` section 4; the `09-Data-Dictionary.md` validator paragraph and OQ list cited by those rows; `V2-08:241-257` (conflict set).
- Affected: ruling table appended to `docs/02-data/merge-log.md` or a dedicated `docs/02-data/schema-lock.md` `[PROPOSED]`; ADR entries in `docs/decisions/` for decision-level locks (`MASTER:215`).
- Constraints: no DDL starts before this closes (`06-DATA:511`); every ruling cites the winning source; unresolved items keep a named owner and gate, never a silent default; entity folds must update the merge log, dictionary, constraint catalog, and seed counts (`06-DATA:245`).
- Acceptance: one form selected per F-item; F1-F19 closure count computed; OQ1/OQ2/OQ4-OQ7 closed or explicitly deferred with owner+gate; DM-01..DM-28 routing recorded; table signed by both subgroups.
- Evidence: signed ruling table, ADR links, script-computed closure list.

#### TASK-008 - Data dictionary, constraint catalog, and index plan

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-03 / DATA-D2, DATA-D4 (`MASTER:95-97`).
- Depends on: TASK-007 (locks), TASK-002.
- Size: M ([INFERRED]).
- Owner / reviewer: data owner; local-PG16 verifier for the constraint set (`V2-02:83`).
- Goal: write the field-level data dictionary and the constraint catalog + index plan matching the locked schema, so migrations 002-006 can be authored without interpretation.
- Refs: `MASTER:95-97` (columns and catalog columns), `06-DATA:481-489` (AC-D5.5), `06-DATA:263` (room/unit EXCLUDE names), DM-18 index reconciliation (`13-DEFECT:102`).
- Read first: `06-DATA` section 4, the TASK-007 ruling table, `V2-02:81-83`.
- Affected: `docs/02-data/data-dictionary.md`, `docs/02-data/constraints-index.md`, `docs/02-data/normalization.md` (DATA-D3, light pass at G1, deepened before defense).
- Constraints: docs defaults; names follow the lock table only; sample values regenerated from the seed of record, not copied from drifted examples (DM-20, `13-DEFECT:104`).
- Acceptance: every table and column documented with type/nullable/default/constraint/key/description/example; every CHECK/UNIQUE/EXCLUDE/FK named with the business-rule reference; every index names purpose and supported query; room/unit EXCLUDE names recorded; AC-D5.5 walked.
- Evidence: the two files, verification SQL pack output.

#### TASK-009 - Live RTM and checker script

- Phase / gate: Phase 1 / G1 (first report before G1 per `04-REQ:435`). Epic / features: EPIC-02 / Q3.
- Depends on: TASK-005; TASK-008 for entity columns (may start with TBD).
- Size: S-M ([INFERRED]; `04-REQ:443` budgets 2-3.5 hours).
- Owner / reviewer: Q1/Q3 owner; QA owner co-review (`04-REQ:417`).
- Goal: stand up `docs/01-requirements/rtm.md` with one row per requirement in the frozen columns, plus `scripts/rtm-check.mjs` that prints duplicates, orphans, unresolved UC/test references, and coverage counts.
- Refs: `04-REQ:377-396` (columns), `04-REQ:406-422` (population and maintenance), `04-REQ:424-428` (metrics and checker), `04-REQ:429-435` (acceptance).
- Read first: `04-REQ` section 5; the TASK-005 PRD; `V2-02:68-69`.
- Affected: `docs/01-requirements/rtm.md`, `scripts/rtm-check.mjs`, `docs/01-requirements/evidence/rtm-coverage-<date>.txt`.
- Constraints: IDs never change; the RTM never edits requirement text (PRD is authority, `V2-02:167`); test IDs are aliases until G2; rows with no test yet stay visibly incomplete, never zero-filled.
- Acceptance: every Q1 FR/NFR has exactly one row and vice versa; zero duplicates; regex-valid IDs; A1-A6 rows present with aliases; the checker prints counts (not just an exit code); first report committed before G1.
- Evidence: checker output file, RTM commit link.

#### TASK-010 - Use cases and use case diagram

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q2.
- Depends on: TASK-005 (FR IDs), TASK-008 (glossary terms).
- Size: M ([INFERRED]; `04-REQ:369` budgets 4-7 hours).
- Owner / reviewer: one named author + one diagram builder; cross-review by the other subgroup (`04-REQ:68`).
- Goal: author 4-6 sea-level use cases with main and alternate flows and build the draw.io diagram plus SVG, with the rubric evidence table and gap review.
- Refs: `04-REQ:299-349` (set, fields, diagram spec, rubric tie-in), `MASTER:87`, `04-REQ:351-360` (acceptance).
- Read first: `04-REQ` section 4; IM Module 8 sections cited at `04-REQ:335-339`; the frozen Q1 glossary.
- Affected: `docs/01-requirements/use-cases.md`, `use-case-diagram.drawio`, `use-case-diagram.svg`.
- Constraints: one notation per diagram; UC IDs are candidates until G1; every UC traces to at least one FR or is listed as non-UC with a reason.
- Acceptance: the 8 checks at `04-REQ:352-360`: count 4-6, all fields, traces, actor coverage, include/extend/generalization handling, rubric table, peer review cycle, style rules.
- Evidence: diagram render inspected, trace table, review note.

#### TASK-011 - Contracts v1: OpenAPI, event catalog, integration rules, Zod skeleton

- Phase / gate: Phase 1 authoring / freeze at G2. Epic / features: EPIC-05 / C1, C3, C4; C2 skeleton.
- Depends on: TASK-005 (FR-007/FR-020..FR-024 candidates), TASK-007 (schema shapes feeding payload fields), TASK-003 (event payload baseline refs).
- Size: L ([INFERRED]).
- Owner / reviewer: contracts owner Ortiz; Paulo reviews; Group 5 signs scopes and codes (`V2-02:86`, `11-WBS:346`).
- Goal: author `contracts/openapi.yaml` (versioned /v1, full endpoint inventory, RFC 9457 error model, security schemes), the 4-event catalog, and the integration rules (HMAC canonical string, skew, nonces, scopes, retry/dedup, reconcile, env-only live switch); resolve the IC-02..IC-10 conflicts in writing before freeze.
- Refs: `MASTER:105-110`; `V2-02:86-89` (55 method+path pairs, adjudication H1-H17, dedicated-PR freeze rule, drift check); `13-DEFECT:64-75` (header set, canonical string, scope map entry, Idempotency-Key scope, per-type ordering keys, state vocabulary, retry response, amount bound, cycle UQ, statement identity); `17-SCHED:15` (the blueprint P2 exit); `V2-08:130-149` (BR-INT rules).
- Read first: blueprint `07-wp-contracts`; `17-SCHED:15`; `13-DEFECT` section 3; `V2-11:317-334` (jobs and event-driven intakes); `V2-08:128-149`.
- Affected: `contracts/openapi.yaml`, `contracts/zod/`, `contracts/event-catalog.md`, `contracts/integration-rules.md` `[PROPOSED name]`, `contracts/examples/1205-split.json` (authored at TASK-018), `scripts/check-contract-drift.ts`.
- Constraints: no endpoint invention; every conflict adjudicated with a written winner per `V2-02:168`; scopes default-deny (`V2-08:139`); freeze is a dedicated PR with both-subgroup reviewers, never inside a feature PR (`V2-02:286`).
- Acceptance: YAML parses and lints; Zod accepts the golden fixture and rejects a bad-scope sample; 401/409-STALE/200-DUPLICATE error contracts present (`17-SCHED:15`); exactly 4 events (`V2-08:133`); IC-02..IC-10 each closed or escalated with owner.
- Evidence: lint output, drift-check output, conflict adjudication table.

### 5.3 Phase 2 (G2): data build and contract freeze

#### TASK-012 - Migration 001: btree_gist foundation

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-01.
- Depends on: TASK-007, TASK-008.
- Size: S ([INFERRED]; `06-DATA:505` groups 001+005+006 at one session).
- Owner / reviewer: Alferez / Patanao.
- Goal: ship the single-statement extension migration that migration 003 needs.
- Refs: `06-DATA:94-109`; `17-SCHED:13`; `06-DATA:251-258`.
- Read first: `06-DATA:94-109`; the TASK-007 ruling table.
- Affected: `rentrack/db/migrations/001_gist_first.sql`.
- Constraints: migration defaults (section 3.2.5); exactly one statement, no tables, no grants, no indexes (`06-DATA:98`); down last in the chain (`06-DATA:103`).
- Acceptance: migrate on DIRECT applies 001; `\dx` shows btree_gist (`06-DATA:109`); down-chain position verified at TASK-019.
- Evidence: migrate log, `\dx` output.

#### TASK-013 - Migration 002: property structure hierarchy

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-02.
- Depends on: TASK-012.
- Size: M ([INFERRED]; `06-DATA:506` budgets 002+003 at 2 sessions).
- Owner / reviewer: Alferez / Patanao.
- Goal: create property, unit, room, and bed space with the locked names, codes, capacity bounds, and intra-hierarchy integrity, forming the property structure every later object references.
- Refs: `06-DATA:111-128`; `11-WBS:37-40`; BR-OCC-01/02 (`V2-08:37-38`); DM-01..DM-05 consumers (`13-DEFECT:85-89`); unitCode pattern and capacity bounds noted in `11-WBS:38`.
- Read first: `06-DATA:111-128`, `06-DATA:216-245` (must-revise register rows for 002), the TASK-007 ruling table, `V2-11:63-103` (space status semantics; no stored occupancy status).
- Affected: `rentrack/db/migrations/002_hierarchy.sql`.
- Constraints: migration defaults; capacity is derived at unit level per the 09 ruling (`06-DATA:224`, F3); no status column where the lock removes it (F1/F5); no cross-level FK shortcuts.
- Acceptance: 001-002 apply and reset-reapply clean on empty PG16 (`17-SCHED:13`); schema probe shows the hierarchy FKs and CHECKs; no unit capacity column if the lock adopts derived capacity; codes pass the locked pattern.
- Evidence: migrate log, `pg_constraint`/`\d` transcripts.

#### TASK-014 - Tenancy ranges, overlap exclusion, and occupancy guard foundation

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-03.
- Depends on: TASK-012, TASK-013, TASK-007, TASK-008.
- Size: M ([INFERRED]).
- Owner / reviewer: Alferez / Patanao.
- Full card: section 4 (worked example). Acceptance summary: 001-003 apply and reset clean; `pg_constraint` shows one-level CHECK + 3 EXCLUDEs; the overlap insert aborts with zero partial rows (API-OVL-1 alias); Q1b returns zero rows; Q1a/Q4b are linked checks verified at TASK-018/019.
- Evidence: as listed in section 4.

#### TASK-015 - Migration 004: billing schema

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-04.
- Depends on: TASK-014.
- Size: L ([INFERRED]; `06-DATA:507` budgets 2-3 sessions; the largest DB package).
- Owner / reviewer: Alferez / Patanao.
- Goal: create cycle, bill, bill_item, utility_charge, allocation_rule, utility_allocation, payment, deposit_settlement, occupancy_history, and the derived views, with the idempotency UNIQUEs and scope guards chosen in the TASK-007 lock table.
- Refs: `06-DATA:153-178`; `11-WBS:45-48`; BR-BILL-01..17 (`V2-08:66-82`), BR-UTIL-01..17 (`V2-08:88-104`), BR-PAY-01..07 (`V2-08:110-116`); INV-MONEY/ALLOC/IMMUT (`V2-09:28-36`); CONFLICT-C3/C4/C7/C10 (`V2-08:247-254`).
- Read first: `06-DATA:153-178` and its section 4 rows for 004; the TASK-007 ruling table; `V2-11:105-155` (billing flow) and `V2-11:192-247` (allocation methods); `V2-08:62-116`.
- Affected: `rentrack/db/migrations/004_billing.sql`.
- Constraints: migration defaults; creation order fixed (`06-DATA:155`); views created last; balances never stored (`V2-08:71`); posted rows immutable (`V2-08:75`); F6/F7/F8/F9 forms per the lock table only; the zero-occupant vs zero-variance tension (CONFLICT-C4) needs a written ruling before the CHECK text is written.
- Acceptance: applies clean with capture; UQ probes reject duplicate (cycle, tenancy, item), (charge, tenancy), and transaction_reference; the scope CHECK probe rejects room scope without room_id; the Q2 zero-variance query runs and returns 0 rows once TASK-018 data exists (linked); view reads derive paid/partial/unpaid/overdue states.
- Evidence: migrate log, constraint transcript, probe outputs.

#### TASK-016 - Migration 005: outbox, inbox, sessions, and auth tables

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-05 plus the auth DDL slice of B1-AUTH.
- Depends on: TASK-012.
- Size: S-M ([INFERRED]; `06-DATA:505` groups 001+005+006 at one session).
- Owner / reviewer: Alferez / Patanao; auth shape co-reviewed by the API owner.
- Goal: create outbox, inbox, space_seq, sessions, app_user, the property-access grant table, and the service registry/nonce structures per the lock table, including the citext extension the user table needs.
- Refs: `06-DATA:180-192`; `11-WBS:49-51`; BR-INT-09/10/13/16 (`V2-08:140-147`), BR-AUTH-07..16 (`V2-08:223-232`), BR-AUTH-23 (`V2-08:239`); MIG-05 citext gap (`13-DEFECT:124`); DM-21 `app_user` canonical, DM-22 infra shapes, DM-23 uuid auth PKs, DM-24 display-label mapping, DM-25 dead-letter form (`13-DEFECT:105-109`).
- Read first: `06-DATA:180-192`; the TASK-007 ruling table; `13-DEFECT` section 4 rows DM-21..DM-26; `V2-08:213-239` (AUTH rules); `V2-11:329-334` (cross-cutting idempotency).
- Affected: `rentrack/db/migrations/005_outbox_inbox.sql`.
- Constraints: migration defaults; sessions adopt the 09+13 shape, never the stale 08 short form (`06-DATA:187`, `06-DATA:241`); `app_user` is canonical (`13-DEFECT:105`); outbox statuses in stored form with display labels documented separately (`13-DEFECT:108`); no `outbox_dead` table (`13-DEFECT:109`); citext added here, not in 001 (`13-DEFECT:124`).
- Acceptance: applies clean; inbox PK probe rejects a duplicate event_id; space_seq CHECK last_seq >= 1; sessions table carries the token hash only; `services`/`service_nonce` shipped or explicitly deferred per the lock (open at `06-DATA:242`); append-only expectations documented for inbox.
- Evidence: migrate log, constraint transcript, deferral note if applicable.

#### TASK-017 - Migration 006: append-only audit log

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D5; B1-DB-06.
- Depends on: TASK-012.
- Size: S ([INFERRED]).
- Owner / reviewer: Alferez / Patanao.
- Goal: create the audit_log in the 09 column shape with INSERT+SELECT privileges, a BEFORE UPDATE/DELETE trigger that raises, and TRUNCATE revoked; document the coupling rule (mutation + audit in one tx).
- Refs: `06-DATA:194-204`; `11-WBS:53-56`; INV-AUDIT-001 (`V2-09:46`); BR-AUTH-15/16 (`V2-08:231-232`); DM-22 (`13-DEFECT:106`).
- Read first: `06-DATA:194-204`; the TASK-007 ruling table; the trigger probe phrasing at `13-DEFECT:231`.
- Affected: `rentrack/db/migrations/006_audit.sql`.
- Constraints: migration defaults; adopt the 09 column set, discard the 08 short form (`06-DATA:199`); no secret material in before/after payloads.
- Acceptance: applies clean; UPDATE and DELETE on audit_log raise; TRUNCATE revoked; insert+select works for the app role; the trigger probe output is captured.
- Evidence: migrate log, trigger probe transcript, privilege check.

#### TASK-018 - Seeds and golden payload

- Phase / gate: Phase 2 / G2. Epic / features: EPIC-04 / DATA-D6; B1-SEED-01..03.
- Depends on: TASK-015, TASK-016, TASK-008.
- Size: M ([INFERRED]; `06-DATA:508` budgets seeds at 2 sessions).
- Owner / reviewer: Alferez / Patanao (A3 probe on each seed change, `17-SCHED:27`).
- Goal: build `seed_unit1205` and `seed_demo_sec13` exactly per the catalog, then the golden `1205-split.json`, with rerun safety and the row-count assertions.
- Refs: `06-DATA:279-339` (catalog, counts, golden), `11-WBS:183-187`, `17-SCHED:21` (P5 exit), MIG-02/03/04 fixes (`13-DEFECT:121-123`), DM-20 sample values (`13-DEFECT:104`), F12 tenant code, F13 five charges, F14 grid gate (`06-DATA:470-472`).
- Read first: `06-DATA:279-339`; the TASK-007 ruling table; `V2-11:105-155`; the Demo Plan (`06-Demo-Plan.md`) as cited.
- Affected: `rentrack/seeds/`, `contracts/examples/1205-split.json`, `scripts/verify.sql` fixtures.
- Constraints: seeds run on DIRECT; order fixed 001-006 -> 1205 -> sec13 -> verify (`06-DATA:281`); rerun-safe (reset-first or conflict-safe upserts per `06-DATA:283`); never hand-edit money (`06-DATA:415`); the 6/6 billing snapshot gate stays; the 4/6 vacancy moment is staged separately (F14, `06-DATA:314`).
- Acceptance: AC-D6.1 counts 1/1/3/6/6/6/6/1/5/23/6 and money 1100.00/1400.00/500.00/5550.00 (`06-DATA:490`); AC-D6.2 sec13 counts 4/6/14/14/14 and combined 5/9/20/20/20 with mid-cycle, carry-over, transfer, verified-damage, and restriction/clearance fixtures (`06-DATA:491`); golden JSON diffs clean (`06-DATA:492`); a second seed + billing inserts zero new rows (`06-DATA:494`).
- Evidence: seed logs, row-count query outputs, golden diff, rerun output.

#### TASK-019 - db:verify pack, clean-PG16 evidence run, down-chain rehearsal

- Phase / gate: Phase 2 / G2 (the G2 data exit). Epic / features: EPIC-04 / DATA-D5 end check; B1-DB-07 partial; Q1-Q6.
- Depends on: TASK-018.
- Size: M ([INFERRED]; `06-DATA:509` budgets verify at 1-2 sessions).
- Owner / reviewer: Alferez executes; Patanao reviews the money and capacity probes (Pair A).
- Goal: make `db:verify` carry all five checks (occupancy, money, history, replay, payments serialize; F15 resolution `06-DATA:473`), run the full clean-PG16 chain, and rehearse the down-chain on a scratch clone.
- Refs: `06-DATA:343-396` (Q1-Q6 with expected results), `06-DATA:485-496` (acceptance), `17-SCHED:13` (P1 exit probes), `15-Testing-Plan.md:27` (exit mapping).
- Read first: `06-DATA` sections 7 and 12; `17-SCHED:13,21,23`; the TASK-007 ruling table.
- Affected: `scripts/verify.sql`, `scripts/reset-seed`, `db:verify` wiring in the db package.
- Constraints: raw outputs saved before every rehearsal (`06-DATA:345`); never run down-migrate on local truth or Neon main (`06-DATA:487`); counts by script.
- Acceptance: Q1b/Q2/Q3/Q4b zero rows; Q1a exact (master 4/4, bed2 1/1, bed3 1/1, unit 6); Q4a 2+ rows with exactly one open; Q5 two-session FOR UPDATE proof with the second session demonstrably waiting; Q6 exactly one verified-charge item and restrict-then-clear order in audit (`06-DATA:347-385`); full reset-reapply; down-chain 006 -> 001 applies without error on the scratch branch (`06-DATA:487`).
- Evidence: `docs/04-qa/evidence/<run-label>/` files for each query plus the migrate/down logs; AC-D5.1-AC-D6.4 walked.

#### TASK-020 - Contract freeze, Zod drift check, stub standing, and the G2 gate pack

- Phase / gate: Phase 2 / G2 (gate exit). Epic / features: EPIC-05/EPIC-11 / C2; B3-STUB-01.
- Depends on: TASK-011 (contracts v1), TASK-019 (data evidence).
- Size: M ([INFERRED]).
- Owner / reviewer: Ortiz / Paulo; both subgroups review and sign the freeze (`MASTER:246`).
- Goal: freeze `contracts/` after both-subgroup review, land the Zod runtime mirror and the 4-assertion drift check, and stand up the stub app that signs HMAC and accepts/emits the four events, so contract tests and B1 demo work never wait on Group 5.
- Refs: `MASTER:244-247` (G2 criteria), `11-WBS:260-266` (stub scope), `11-WBS:268-275` (contract tests), `V2-02:86-89` and `V2-02:263` (drift check in CI), `17-SCHED:15` (the blueprint P2 exit), `17-SCHED:31` (stub and env-only switch).
- Read first: `MASTER:244-247`; TASK-011 outputs; `11-WBS` section 3.1; `V2-08:130-149`.
- Affected: `contracts/` (freeze commit), `contracts/zod/`, `scripts/check-contract-drift.ts`, stub app under `rentrack/api/` test-double or a `contracts/stub/` location per the lock `[PROPOSED: placement confirmed at the lock]`.
- Constraints: freeze is a dedicated PR with both-subgroup reviewers and a version bump; no behavior hidden in a freeze PR; the stub uses test secrets only, never live values; live switch stays env-only (`17-SCHED:31`).
- Acceptance: OpenAPI lint zero errors; Zod accepts golden and rejects a bad-scope sample; drift check's 4 assertions green; stub accepts an inspection request and emits charge/restriction/clearance with eventId/seq; a replay returns the original; G2 gate pack assembled (migration+seed+verify evidence from TASK-019 plus the freeze sign-off).
- Evidence: lint/drift outputs, stub request/response transcripts, signed freeze record, gate pack index.

### 5.4 Beyond TASK-020: Phase 3 opening queue

Listed for orientation only; no TASK numbers assigned yet. Ordered by dependency:

| Next slice | Feature | Gate dependency | Key refs |
|---|---|---|---|
| Auth routes and session middleware | B1-AUTH-01..03, B1-API-01 | G2 frozen contracts | `11-WBS:66-70`, `11-WBS:156-160` |
| Spaces CRUD + occupancy endpoint | B1-API-02, B1-WEB-04 | Same | `11-WBS:71-76`; capacity enforcement completes INV-OCC-001/004 |
| Tenancy assign/transfer/close | B1-API-03, B1-WEB-05 | Same; OQ8 lock order must be ruled at TASK-007 | `11-WBS:77-81`, `V2-11:14-61` |
| Billing core (remainder + five methods) | B1-BILL-02..05 | Same; B1-DB-04 | `11-WBS:124-137` |
| Billing runs + statements | B1-API-04/05, B1-WEB-06/07 | Same | `11-WBS:82-91`; A1/A2/A6 gates |
| Stub contract tests | B3-CT-01..06 | TASK-020 stub | `11-WBS:268-275` |
| DORMCARE kickoff | B2-* | Group 5 planning docs (EG-02) and the frozen contract | `11-WBS:191-252`, `MASTER:288` |

## 6. Agent handoff rules

### 6.1 One task per agent session

- A session takes exactly one TASK card. No bundling, no "while I am here" extras, even when adjacent (`MASTER:268` operating model; one writer per file).
- The session starts with the read-first list in order. Reading is not optional; the card's citations are the contract.
- If the card cannot finish in one session, split it first: create a follow-up card with the same epic/feature mapping and the remaining acceptance checks. Never leave a half-done card unrecorded.
- If a second task is genuinely blocked on the first within the same file, stop; the next session picks it up after the first merges (one writer per folder at a time, `17-SCHED:7`).

### 6.2 Ownership and file locks

- One writer per file. The card names the owner and reviewer; a second agent never edits the same file concurrently, even to "fix a typo".
- One writer per folder at a time (`17-SCHED:7`). Parallel tasks must touch disjoint folders; the epic register's parallel tracks were chosen for this.
- The reviewer is adversarial: a command run plus observed result, or a source read-back. "Looks fine" is not sign-off (`17-SCHED:7`, `MASTER:222`).

### 6.3 Stop on ambiguity

Stop and return BLOCKED, without guessing, when any of the following is true:

1. The task touches a row that is OPEN in a source register and the TASK-007 ruling table has no ruling for it. The live lists: CONFLICT-C1..C13 (`V2-08:243-257`), F1-F19 (`06-DATA:457-477`), OQ1-OQ8 (`13-DEFECT:226-233`), RQ-01..RQ-18 (`04-REQ:456-476`), DM-01..DM-28 (`13-DEFECT:85-112`).
2. Two sources disagree and the card does not name the winner. The precedence order is `V2-02:161-176`: prof/rubric, accepted ADRs, PRD, frozen contracts, applied DDL + golden, data dictionary, security doc, runbook, code, presentations.
3. The task would need a schema or API change outside its card. That is a new task proposal, not an improvisation.
4. The card's acceptance cannot be observed with the available tooling. Say so before building (workspace verification rule).
5. A prof answer is required (OQ-A/OQ-B/OQ-C/D6 family, `MASTER:305-311`). Record the exact question, do not default silently.
6. The task would have to edit one of the 18 RENTRACK originals or the DORMCARE proposal. Originals stay untouched (`MASTER:187`).

Two-strike rule: two failures with the same error on the same approach means change strategy or stop and report the blocker; never retry a consent-blocked or deterministic failure repeatedly (workspace AGENTS.md).

No-fabrication rule: every claim traces to a file, the IM, or a cited source. Missing facts are marked, never filled from memory (`MASTER:269`).

### 6.4 No scope creep

- The card's "Affected components" list is exhaustive. A better idea becomes a one-line proposal in the report, never an edit.
- Same for acceptance: do not add checks that the card does not name, and do not silently relax one.
- Scope changes route through the change log after G1 (section 7.3); nothing enters scope without a swap (`MASTER:79`).
- Test edits are scope. Post-freeze, any change invalidates the exit set and forces a full re-run (`17-SCHED:23` via `11-WBS:334`).
- If the task finds a defect in a register row not listed in its card, log it in the report under DEFECTS as carried; do not fix it in this session unless the card says so.

### 6.5 Report format

Every session ends with this block, pasted into the PR description and the session handoff:

```
TASK: TASK-NNN
STATUS: DONE | DONE-WITH-CAVEAT | BLOCKED
ARTIFACTS: <paths created/modified, one per line>
COMMANDS: <exact commands run>
OBSERVED: <what the output actually showed; key lines, not summaries>
EVIDENCE: <paths under docs/04-qa/evidence/<run-label>/>
RTM: <requirement IDs and status transitions made, or "none">
DEFECTS: <register IDs closed, raised, or carried, with one-line reason>
BLOCKERS: <decision ID + owner + gate, or "none">
SIZE ACTUAL: S | M | L (planned: X)
NEXT: <recommended next TASK ID or the dependency that must clear first>
```

Rules: exit code 0 is not evidence (`MASTER:299`); the OBSERVED line carries observed output content. A DONE-WITH-CAVEAT names the caveat and the gate it affects. A BLOCKED report names the exact decision ID and the owner who can clear it.

### 6.6 Verification levels

Use the same vocabulary in every report:

- "Applied and inspected": for docs and schema reads (file read back, render opened).
- "Ran it and checked the output content": for scripts, probes, tests (the level the master plan requires, `MASTER:299`).
- "Ran it, output not verifiable": permitted only with an explicit caveat and a follow-up check named.

A capability, flag, menu path, or API parameter is never claimed without a probe (workspace verification rule). For anything time-sensitive, run a real clock; never assume.

## 7. Task completion: RTM and change-log updates

### 7.1 The same-commit rule

- A completed task updates `docs/01-requirements/rtm.md` in the same commit as the change that caused it (`04-REQ:417`, `V2-02:284`).
- The RTM never edits requirement text. The PRD is authority; when they diverge, the PRD wins and the RTM is fixed (`V2-02:167`).
- IDs never change and are never reused (`04-REQ:76`).

### 7.2 Status transitions

Closed vocabulary (`04-REQ:179`): Draft -> Approved -> In progress -> Implemented -> Verified, plus Cut and Superseded. MoSCoW is scope; status is delivery; the two never substitute (`04-REQ:179`).

| Trigger | Transition | Who records |
|---|---|---|
| Requirement authored in the PRD | -> Draft | Q1 writer |
| G1 freeze passed | Draft -> Approved | Q1 writer at the freeze |
| Task session starts on a row | -> In progress | Executing agent |
| Task merged with evidence | In progress -> Implemented | Executing agent, same commit |
| Gate re-check green with saved output | Implemented -> Verified | Gate runner (not the implementer) |
| Withdrawn (scope decision) | -> Cut + reason, row kept | Q1 writer via change log |
| Replaced | old row -> Superseded by <new ID> | Q1 writer |

Additional rules:

- A test cannot exist without a parent requirement row (`04-REQ:412`); a failed verification returns the row to In progress with a defect reference (`04-REQ:420`).
- Test ID migration: existing aliases (`U-A1`, `API-MO-1`, `Q1a`) stay until the `TC-NNN-n` decision lands at G2 (RQ-11, `04-REQ:468`). Until then cards use `[TC PLACEHOLDER]`.
- Coverage reports are re-derived and saved at G1/G2/G4 with `scripts/rtm-check.mjs`; counts computed by script, never eyeballed (`04-REQ:426`, `04-REQ:413`).
- Requirement status changes caused by a task touch exactly the RTM column set defined at `04-REQ:381-396`; a task that touches no requirement row reports `RTM: none`.

### 7.3 Changelog versus delivery record

Two different records, never mixed:

- Delivery record (task completion): PR description + evidence folder + RTM status + board column. The change log is not touched.
- Baseline change (scope, requirement, schedule, contract after freeze): a row in `docs/00-pm/change-log.md` with request, impact (days/scope), decision, date, and the "nothing enters scope without a swap" rule (`MASTER:79`, `V2-02:52`). A task that discovers a needed baseline change stops first, raises the change-log row, and waits for the decision before editing the baseline (`MASTER:287` RK7 mitigation).
- After G1, scope is frozen; after G2, contracts freeze and edits are dedicated PRs with both-subgroup reviewers and a version bump (`V2-02:285-286`).
- After demo freeze (G4), only demo-critical fixes; any change invalidates the exit set until a full re-run (`17-SCHED:23`, `04-REQ:421`).

### 7.4 Completion flow, worked end to end

TASK-014 finishes:

1. Agent runs the migrate + probes; captures `overlap-probe.txt`, `q1b-zero-rows.txt`, and the migrate log.
2. PR description carries the section 6.5 report block; reviewer (Patanao) re-runs the overlap probe and checks the `pg_constraint` output.
3. On merge: RTM rows for FR-002 and the FR-001/FR-002 capacity checks move to Implemented (same commit); the board card goes Done; evidence lands under `docs/04-qa/evidence/phase2-<date>/`.
4. No change-log row is written: nothing in the baseline moved.
5. At the G2 gate pack (TASK-020), Q1b re-runs green with output saved; the RTM rows move to Verified, and the rtm-check coverage report is committed.
6. If instead the lock table had changed the capacity rule mid-task, step 1 would have stopped, a change-log row would be raised, and the card would resume only after the swap decision.

Workspace-side duty: when a deliverable status changes, update the workspace `KANBAN.html` and the DBMS `MEMORY.md`/`JOURNAL.md` in the same turn (workspace AGENTS.md write path). This is separate from the repo's RTM and change log.

## 8. Open items this spec does not resolve

- DEC-D1/D2/D3 (topology, name/owner, location) and DEC-D7 invites: `MASTER:48-50`, `MASTER:55`; gated on Carl.
- DEC-D5/D6, OQ-A..OQ-F: prof answers at Oct 3 (`MASTER:52-54`, `MASTER:305-310`).
- Entity trim target: no count given; process per `MASTER:51` (DEC-D4). The merge-log default keeps tables when a gate is unanswered (`V2-03:262`).
- Brand name: shortlist and decision process are separate (`V2-05:59-89`); nothing in this spec depends on it.
- DORMCARE-side planning docs and estimates: EG-02 (`13-DEFECT:207`); B2 tasks cannot start before those exist plus the frozen contract.
- Schema lock outcomes: every F-item, DM row, and OQ listed in TASK-007; this spec orders them but does not decide them.
- The exact TASK numbering beyond TASK-020; TASK-021+ are assigned when their epic reaches Ready.
- CI scope: the minimal workflow stance (`V2-02:259-263`) is proposed, not accepted; if rejected, the drift/RTM/verify checks still run manually at each gate.
- Course deadline (OQ-A): calendar anchoring of Phases 2-5 stays pending; this spec is dependency-ordered, not date-ordered.

## 9. Verification log for this pass

- Read in full (line counts observed): `MASTER` 347; `11-WBS` 383; `06-DATA` 533; `04-REQ` 489; `13-DEFECT` 270; `17-SCHED` 43; `V2-02` 341; `V2-03` 270; `V2-05` 101; `V2-08` 264; `V2-11` 334. `V2-09` read to 167 of an in-progress file (ends with `<!-- CONTINUE -->`); only the entries present were cited.
- Module package count by script: `Select-String` over `11-WBS` for `\b(B[123]-[A-Z]+-\d{2})\b`, unique set = 90 IDs, distributed as B1-DB 7, B1-API 10, B1-BILL 8, B1-AUTH 3, B1-WEB 13, B1-SEED 3, B2-DB 7, B2-API 10, B2-WEB 12, B2-SEED 3, B3-STUB 3, B3-CT 6, B3-LIVE 5. The epic register assigns every group exactly once.
- Candidate ID scan by script: `04-REQ` contains exactly 25 distinct `FR-\d{3}` tokens, `FR-001` through `FR-025`; it contains 3 `TC-\d{3}` tokens (`TC-001`, `TC-004`, `TC-022`) which are illustrative examples in the spec text, not assigned IDs; this file therefore treats all `TC-*` as placeholders.
- `V2-08:31` carries unresolved count placeholders (`{{TOTAL_RULES}}`, `{{TOTAL_INV}}`, `{{TOTAL_CONFLICTS}}`); no count from that file is quoted as computed.
- Not verified this pass: report 12's exact commands (read via `MASTER:329` and `V2-02` descriptions only); the DORMCARE proposal and joint concept primary text (their claims enter through `11-WBS`, `V2-03`, `V2-08`, and `17-SCHED` citations); the source docs' line numbers quoted inside blueprints (for example `08-ERD-and-DDL.md:91`), which executing agents must re-verify against the live files before quoting.
- No file other than this one was written. No source file was edited.


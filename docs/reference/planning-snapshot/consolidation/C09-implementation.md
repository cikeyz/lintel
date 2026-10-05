# C09 - Implementation Plan v2: Backlog, First 20 Tasks, Gates, Handoff (fused Lintel)

Status: DRAFT v1.0, 2026-10-03, writer agent, consolidation swarm.
Updated 2026-10-02 (fix wave): module display names locked (Lintel Ledger, Lintel Upkeep; Option B per `docs/06-brand/brand-guide.md:65`); B1-WEB-10 reconcile residue removed; canonical docs-layer names applied. Updated 2026-10-03 (RV1 RV-D11): sec 0.2 and sec 10 `C07:7` target-map flags closed against the rebuilt `C07:7-9` map; `C07` line/row counts refreshed (247 lines, 169 rows). Updated 2026-10-03 (Phase A review fixes): seven create items whose artifacts exist as v0.1 drafts now read verify-and-amend (TASK-003 damage flow, TASK-007 PRD, TASK-009 use cases, TASK-011 RTM, TASK-018 dictionary, TASK-019 catalog, TASK-033 normalization); TASK-004 and the Phase 0/G0 dates carry the Oct 10 reschedule. Updated 2026-10-03 (AV2 condition pass): TASK-007 goal and acceptance now own the shared-term glossary (A1-07 F-04). Updated 2026-10-03 (Phase B fixer): TASK-001 reframed to verify-and-amend for the existing `erd-draft.md` + `erd.dbml` (v0.1 base, amended in `0024eae`), with `exports/` the only create; TASK-004's path corrected to the tracked `docs/presentations/2026-10-10-representation/deck-source.md` (B1-11 F-01/F-02).
Write scope: this file only. Everything else read-only. No memory, JOURNAL, or KANBAN files touched (swarm write fence; same-turn workspace duties are assigned to executing agents inside the cards below, not performed here).
Context of record: ONE fused software named Lintel - one application, one PostgreSQL database, one UI (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:361`, `DBMS/Project/04-Joint-Project/README.md:68-71`, repo `AGENTS.md:8-11`). Branch-A planning (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` and `...-BLUEPRINT-V2/`) is superseded input: read for facts that survive fusion, never applied as the target topology. Superseded parent: `DBMS-MERGED-PROJECT-BLUEPRINT-V2/17-implementation-plan-spec.md` ("17" below).

## 0. How to read this file

### 0.1 Source keys

| Key | Path | Read status this pass |
|---|---|---|
| `MASTER` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` | sec. 3 catalog `:59-155`, gates `:227-261`, operating model `:265-272`, DoD `:293-299`, sec. 14 `:359-364` |
| `17` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/17-implementation-plan-spec.md` | full, 779 lines (superseded parent; structure and rules inherited where not contradicted) |
| `11-WBS` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/11-wp-build-workstreams.md` | full, 383 lines (module packages + gate mapping; B3 rows superseded) |
| `06-DATA` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/06-wp-data-build.md` | `:481-533` (acceptance, effort, open items) plus cited ranges via 17 |
| `04-REQ` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` | cited lines re-probed this pass: `:269-281`, `:293`, `:303`, `:316`, `:369`, `:377-396`, `:417`, `:424-435`, `:468`, `:472` |
| `17-SCHED` | `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md` | full, 43 lines, re-read this pass |
| `C01` | `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` | NOT on disk at write time (name per `C02-data-build.md:5`); verify before citing |
| `C02` | `.../DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` | headings + `:238-240`, `:407-412`, `:575-611`, `:642-655`, `:709-722` |
| `C03` | `.../C03-contracts.md` | headings + `:156-191`, `:480` |
| `C04` | `.../C04-modules-ownership.md` | `:38-84`, `:204-278` |
| `C05` | `.../C05-workflows.md` | headings (F1-F14, jobs, cross-cutting) |
| `C06` | `.../C06-architecture.md` | headings (C4 L1-L3, deployment, ADR set, security) |
| `C07` | `.../C07-fix-register.md` | full, 223 lines at read time; 247 lines and 169 rows after the 2026-10-03 registration pass (Group 11 added), re-read before citing |
| `C08` | `.../C08-requirements.md` | `:34-113`, `:342-374` |
| `C10` | `.../C10-phase0.md` | `:8-107` |
| `C11` | `.../C11-ui-brand.md` | headings |
| `AGENTS` | `DBMS/Project/04-Joint-Project/AGENTS.md` | full, 172 lines (committed repo constitution) |
| `CONTRIB` | `DBMS/Project/04-Joint-Project/CONTRIBUTING.md` | full, 137 lines |
| `REPO-DOCS` | `DBMS/Project/04-Joint-Project/docs/README.md` | full layer table |

Notation: `[INF]` planning inference, no source line; `[CANDIDATE]` ID unfrozen until G1 (`04-REQ:13`, `04-REQ:241`); `[PROPOSED]` needs one named owner's confirmation; "not found" = searched, absent, never treated as fact. ASCII only; no em dashes.

### 0.2 C-number index actually on disk (flag)

The consolidation set is C01-C11 by swarm instruction. Files observed in this folder on 2026-10-03 01:56: `C02-data-build.md`, `C03-contracts.md`, `C04-modules-ownership.md`, `C05-workflows.md`, `C06-architecture.md`, `C07-fix-register.md`, `C08-requirements.md`, `C10-phase0.md`, `C11-ui-brand.md`; `C01-fused-schema.md` planned (`C02:4`); `C09-implementation.md` is this file. RESOLVED 2026-10-02: `C07:7-9` now publishes the actual-filename target map, and `C07:9` carries the routing note explaining that pre-fix `APPLY->Cn` values name the topic owner from the old map, not the filename (CV3 X-01 fixed). Every read-first list below cites actual filenames, so this file works either way; cite C07 rows by ID, not by line number.

### 0.3 What this file assumes

1. D9 = B is locked: single app, single DB, single UI; REST boundary, HMAC service auth, inbox/outbox bridge, cross-system contract, and the two-app ownership split collapse into internal modules (`MASTER:361`). The repo constitution already states this topology (`AGENTS:8-11`).
2. The repo exists: `DBMS/Project/04-Joint-Project/`, branch main, 2 commits (`beb6c98`, `ebc88ff`), 29 tracked files, clean tree, no remote as observed 2026-10-03 (`C10:12`, `C10:98`); `AGENTS.md` committed per Carl's ruling (`MASTER:363`). "Create the repo" is done; no card re-does it.
3. Lintel is locked (`18-lintel-decided.md:3`). Module display names are locked, Option B (`DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md:65`, picked 2026-10-02): Lintel Ledger (rental/billing) and Lintel Upkeep (property care). Cards use those names; internal codes stay M-RENT / M-CARE (`C04:416-418`).
4. The consolidation C-files are PLAN documents. Deliverables land in the repo's `docs/` layers; cards read C-files and write repo docs. The C-files themselves are not repo deliverables.
5. Nothing in the build exists yet: no application code, no migrations, no seeds, no contract (`README:49-56` area, `C04:57`). Every card is a plan, not a completion claim.

## 1. What changed from the Branch-A plan (17), and why

| # | 17 behavior | v2 rule | Basis |
|---|---|---|---|
| 1 | Option A: umbrella brand over two apps, REST only (`17:36`) | One app; module folders `app/rent`, `app/care`, `app/core` `[PROPOSED layout: C04:73-84]` | `MASTER:361`, `C04:51-57` |
| 2 | 13 epics incl. EPIC-11 integration execution (stub, contract tests, live switch) (`17:127`) | 12 epics; EPIC-11 retired; its work becomes internal milestones or vanishes (sec 3.2) | `MASTER:361`, `C08:47-64`, `C03:192-233` |
| 3 | Sizes S/M/L with 16 of the first 20 cards M/L against a one-session rule (`V2-agentic-review.md:27`, R-07) | Every card in this file is S = one session; work that is bigger is split into dependent cards before Ready, never mid-session | `17:104-106`, `17:165-168`; split budgets cited per card |
| 4 | "No task may require two folders at once" violated by 5 cards (R-07) | The rule is scoped to concurrent writers: one card authors inside one folder (plus its evidence subfolder); two cards may serialize on the same folder via an explicit depends edge | `17-SCHED:7`, `C04:220` (CONTRIB `:40-46`) |
| 5 | Most cards omitted mandatory fields (Out of scope, Defects absorbed) (R-07) | All 14 template fields mandatory on every card (sec 4) | `V2-agentic-review.md:27` |
| 6 | First 20 never covered the Phase 1 deliverables that gate G1/G2 (EPIC-06/07/08/12 were `[TASK ID PENDING]`) (R-08) | Every G1-gating deliverable has an assigned TASK ID now: in the first 20 (sec 5) or in the Phase 1 queue with gate impact stated (sec 6.4); the plan never presents TASK-001..020 as G1- or G2-sufficient | `V2-agentic-review.md:28`, `MASTER:238-247` |
| 7 | Dependency summary omitted card edges (R-14) | Summary graph in sec 5.1 regenerated to match every card's Depends line exactly | `V2-agentic-review.md:34` |
| 8 | TASK-014-equivalent mixed a DB probe with the API 409 alias (R-15) | DB cards assert DB behavior only; HTTP codes are asserted by the route card (applied in TASK-039 notes) | `V2-agentic-review.md:35` |
| 9 | OPEN conflicts owned no task; C4 could be silently baked into the billing CHECK (R-02, R-03) | TASK-017 accepts only with every live conflict triaged (closed or deferred, owner + gate); C4 gets a written ruling before any billing CHECK text | `V2-agentic-review.md:22-23`, `C08:346-351` |
| 10 | Two different merge gates existed (R-04) | One per-PR gate list, sec 8.7, to be published verbatim in the repo DoD | `V2-agentic-review.md:24`, `AGENTS:143-154` |
| 11 | Repo card depended only on DEC-D1..D3 although the constitution decision was open (R-01) | Decision resolved: `AGENTS.md` committed (`MASTER:363`, `C07:217`); TASK-005 verifies the committed constitution instead of re-deciding | `V2-agentic-review.md:21` |
| 12 | Repo-count and workspace-boundary duties were missing (R-12, R-13) | TASK-005 carries both workspace duties explicitly | `V2-agentic-review.md:32-33` |
| 13 | Verification log described a superseded 08/09 state (R-09) | Fresh verification log, sec 11; counts re-checked against `C08:368` | `V2-agentic-review.md:29` |
| 14 | Evidence lived under `docs/04-qa/evidence/` (`17:204`, `17:223`) | Evidence lives under `docs/07-testing/evidence/` (scaffold scheme; repo constitution fixes this path) | `AGENTS:135`, `REPO-DOCS` layer table |
| 15 | Repo tree with `rentrack/`, `dormcare/`, `contracts/`, `docs/`, `scripts/` (`17:37`) | Fused tree as scaffolded: `db/`, `contracts/`, `docs/` layers, `.github/`; app module folders not created yet; `scripts/` not created yet | repo listing 2026-10-03, `C04:73-84` |

## 2. Foundations

### 2.1 Size scale and the one-session rule

S = one working session, M = 2-3, L = 4+ (`11-WBS:21`, calibrated to `17-SCHED:3`). Rules for this file:

1. Every card below is sized S. A card that cannot finish in one session is split into dependent cards before it reaches Ready; never split silently mid-session (`17:168`).
2. Sizing bases are cited where a source states a session budget: schema lock = 1 joint session (`06-DATA:504`); migrations 001+005+006 = 1 session (`06-DATA:505`); 002+003 = 2 sessions (`06-DATA:506`); 004 = 2-3 sessions (`06-DATA:507`); seeds = 2 sessions (`06-DATA:508`); verify = 1-2 sessions (`06-DATA:509`); end-to-end run = 1 session (`06-DATA:510`); PRD = 2-3 sessions (`04-REQ:293`); UC set = 4-7 h (`04-REQ:369`); rtm-check = 0.5-1 h (`04-REQ:443`).
3. `SIZE ACTUAL` in the session report is the feedback loop: an S card reported M means the next planning pass splits it (sec 8.5).
4. Where no source states a budget, the S rating is `[INF]` and the card names its own split trigger.

### 2.2 Modules (fused)

| Module | Code path `[PROPOSED: C04:73-84]` | Owns | Writer / reviewer |
|---|---|---|---|
| M-RENT rental/billing (Lintel Ledger) | `app/rent/` | space config, occupancy, tenancy, rent, utility allocation, payments, statements, ledgers (16 graded tables + money/history) | Group 4; M-CARE owner reviews seam-touching PRs (`C04:233`) |
| M-CARE property care (Lintel Upkeep) | `app/care/` | assets, condition, damage workflow, inspections, repairs, preventive maintenance, restriction/clearance truth (14 tables) | Group 5; M-RENT owner reviews seam PRs (`C04:234`) |
| M-CORE shared core | `app/core/` | auth, sessions, users and property grants, audit log, app shell, cross-module seam functions | shared, single named owner `[PROPOSED]` (`C04:235`) |
| data | `db/migrations/`, `db/seeds/`, `db/verify/` | one schema, one migration chain, one seed owner | single data owner (today `@cikeyz`), second reviewer when a migration touches both modules (`C04:236-237`) |
| contracts | `contracts/` | openapi.yaml + `zod/` + golden examples; internal HTTP API authority | single contract owner, second reviewer always (`C04:238`, `CONTRIB:83-96`) |
| docs | `docs/<layer>/` | one writer per layer (`CONTRIB:30`, `CONTRIB:42-46`); `docs/07-testing/` owned by `@AlfonsoPaulo` (`C04:240`) |

The seam (replaces the integration fabric): three M-CORE functions - request inspection at move-out, post verified charge into billing, restriction/clearance flip - all in-process, one transaction each (`C04:204-212`). HMAC, nonces, seq ordering, DUPLICATE_IGNORED envelopes, and reconcile pulls are wire artifacts that retire (`C04:212`).

### 2.3 Owners and review pairs

Inherited (`17-SCHED:27`, `11-WBS:344-349`, mapped to modules):

- Alferez: data build + seeds; reviews billing routes (Pair A with Patanao).
- Patanao: API + billing engine; reviews data build (Pair A).
- Ortiz: contracts + seam design + Phase 6 rehearsal; Group 5 liaison (Pair B with Paulo).
- Paulo: web + offline dist; reviews contracts (Pair B); QA lead / deck verifier (`C10:48`).
- Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot): M-CARE build; internal split `[INF]` - needs Group 5 planning (`11-WBS:348`, gap EG-02 `13-defect-register.md:207`).
- Carl: decision gate, repo admin, merge owner (`C10:42`, `CONTRIB:86`).
- Where no source names an owner: `[PROPOSED: confirm at TASK-015 RACI]`.

Standing binding rules: one writer per folder, handoff between sessions, adversarial review = command run plus observed result (`17-SCHED:7`); one approval from the CODEOWNERS path owner, no self-approval, contract PRs get a second reviewer (`CONTRIB:80-87`, `AGENTS:152-153`); seam PRs get one reviewer from each module (`CONTRIB:44-45`).

### 2.4 ID conventions

Inherited from `17:72-102` with fusion deltas:

- `TASK-NNN`, `EPIC-NN`: planning IDs defined by this file. Never requirement or test IDs (`17:83-84`).
- `FR-001..FR-025`: candidates, no renumbering; dispositions (kept / remap / retire) in `C08:91-105`. Cards cite `FR-NNN [CANDIDATE, C08 sec 1.5]`.
- `BR-*`: draft rules of `08-business-rules.md`; fusion retirements listed in `C08` Table C. Cards cite only BRs that survive fusion.
- `INV-*`: 28 invariants of `09-invariants.md`, now mapped to BRs in `C08` sec 2 (fills the missing BR-to-INV layer, R-05). Cite via `C08` sec 2.
- `A1-A6`: RENTRACK acceptance labels, preserved exactly, fused anchors in `C08:78-89`.
- `UC-NN`, `TC-NNN-n`, `NFR-*`, `AC-D*`: candidates as before; `TC-NNN-n` stays a placeholder until RQ-11 at G2 (`04-REQ:468`); cards write `[TC PLACEHOLDER: parent FR-NNN, assign at G2 per RQ-11]`.
- Conflict IDs: `C1..C6` open register lives in `C08:344-356`; branch-A `CONFLICT-C1..C13` (`V2-08:243-257`) applies only where `C07`/`C08` have not disposed it.

## 3. Backlog structure (epics -> features -> tasks)

### 3.1 Epic register (fused)

Same three-layer structure as `17:108-161`. `EPIC-NN` IDs are kept from 17 so cross-references survive; EPIC-11 is retired rather than renumbered.

| Epic | Name | Module focus | Feature layer (existing IDs only) | Phase / gate | First tasks |
|---|---|---|---|---|---|
| EPIC-00 | Phase 0 delivery sprint | all | R1-R3 (verified, not re-created), DATA-D1 slice, DATA-D7, X1 | Phase 0 / G0 | TASK-001..004 |
| EPIC-01 | PM foundation | M-CORE | PM-P1..PM-P6 (`MASTER:75-80`) | Phase 1 / G1 | TASK-013 |
| EPIC-02 | Requirements | M-CORE | Q1, Q2, Q3 (`MASTER:86-88`) | Phase 1 / G1 | TASK-007 |
| EPIC-03 | Data documentation | M-CORE (schema) | DATA-D1..D4, DATA-D7, DATA-D8 (`MASTER:94-101`) | Phase 0-1 / G0-G1 | TASK-001, 018, 019 |
| EPIC-04 | Data build | M-CORE (single schema) | DATA-D5, DATA-D6; migration packages B1-DB-01..07 plus the care migrations 007-010 of `C02` sec 3 | Phase 2 / G2 | TASK-037 |
| EPIC-05 | Internal API contract | M-CORE | C1, C2; C3/C4 reframed per `C03` sec 1.3 (no wire semantics) (`MASTER:107-110`) | Phase 1 author / G2 freeze | TASK-020 |
| EPIC-06 | Architecture and security | M-CORE | ARCH-A1, ARCH-A2, ARCH-A3 (`MASTER:116-118`) | Phase 1 / G1 | TASK-026 |
| EPIC-07 | QA | M-CORE | T1, T2, T3 (`MASTER:124-126`) | Phase 1-4 / G1-G4 | TASK-029 |
| EPIC-08 | Ops and delivery | M-CORE | O1, O2 (`MASTER:132-133`) | Phase 1, Phase 5 / G1, G5 | TASK-032 |
| EPIC-09 | Rental/billing module build (Lintel Ledger) | M-RENT | B1-API-01..10, B1-BILL-01..08, B1-AUTH-01..03, B1-WEB-01..13 (`11-WBS` sec 1) | Phase 3-4 / G3-G4 | Phase 3 orientation, sec 6.5 |
| EPIC-10 | Property care module build (Lintel Upkeep) | M-CARE | B2-DB/API/WEB/SEED rows (`11-WBS` sec 2), shape `[INF]` until Group 5 planning | Phase 3-4 / G3-G4 | Phase 3 orientation; blocked on EG-02 |
| EPIC-11 | RETIRED (was: integration execution) | - | B3-STUB-01..03, B3-CT-01..06, B3-LIVE-01..05 | - | none; see sec 3.2 |
| EPIC-12 | Gates, evidence, defense | all | X2, evidence packs, G1/G2/G3/G4/G5 gate checks | Phase 1-5 / G1-G5 | TASK-036 (G1), TASK-051 (G2); G3-G5 packs assigned at Ready |

### 3.2 Where the cross-system integration epics went

Branch-A built three integration artifacts: a stub server, an env-only live switch, and a Group-5 contract freeze with countersignature (`11-WBS:260-286`, `17-SCHED:31`, `MASTER:109-110,148`). Under D9=B (`MASTER:361`):

| Branch-A artifact | Fused disposition | Evidence |
|---|---|---|
| B3-STUB-01..03 stub test-double app | VANISHES. There is no peer service to double; the demo never waits on a second deployment (`C08:54`). | `C08:54`, `C03:192-217` |
| B3-LIVE-01..05 live-switch checklist (signed YAML, 3 staging events, replay/stale against live, reconcile, rollback) | VANISHES as a gate. Replay/idempotency/stale semantics survive as ordinary API behavior tests inside EPIC-07 (`C08:73-74`); rollback rehearsed is already the dump/restore gate (`C02` sec 8.2). | `C08:52-54`, `11-WBS:281-286` |
| Group-5 contract freeze + countersignature (C1-C4, `17:494`) | BECOMES an internal milestone inside EPIC-05: the single app's HTTP surface is authored, reviewed by both module owners, and frozen at G2 by a dedicated PR with version bump - no cross-organization exchange (`CONTRIB:83-85`, `C03:44-63`). | `CONTRIB:83-85`, `C03` sec 1 |
| B3-CT-01..06 contract tests against stub | BECOMES internal flow tests: the five A5-observable outcomes plus the seam functions run against the one app (`C08:88`, `C04:206-212`). | `C08:66-76` |
| Outbox/inbox bridge, seq ordering, reconcile job, HMAC, nonce store | RETIRED as cross-system machinery; survive only as notifications outbox (reminders) and in-process calls (`C08:47-64`, `C02:238`). | `C08:47-64` |

Net: no epic remains whose exit is "two systems agreed". G3 "integration proven" is redefined as cross-module flows proven inside one transaction boundary (sec 7).

### 3.3 Feature layer

No second WBS is invented (`17:140`). Features are the existing IDs: deliverable-catalog rows (`MASTER:59-148`) and module packages (`11-WBS` secs 1-3), reframed:

- B1-* packages map to M-RENT (EPIC-09) unchanged, except B1-API-08 (OUT to DORMCARE) and B1-API-09 (IN from DORMCARE), which become the seam functions of `C04` sec 2.6; B1-WEB-10 `/inbox` becomes the internal ops view with landlord read; admin manages the notification outbox and alerts, no reconcile capability (`C07` B-08 fix-back, corrected in this wave).
- B2-* packages map to M-CARE (EPIC-10); B2-DB-06 (integration outbox/inbox) narrows to the notifications outbox (`C02:238`).
- B3-* packages are retired with EPIC-11 (sec 3.2).
- Docs features (PM-P1..P6, Q1-Q3, DATA-D1..D8, C1-C4, ARCH-A1..A3, T1-T3, O1-O2, X1-X2) keep their catalog definitions; tasks follow sec 4.

### 3.4 Task layer rules (unchanged in substance, tightened)

Inherited from `17:163-170`, adjusted:

1. One task = one agent session = one branch = one PR (`17:165`; `MASTER:268`).
2. Every card names exactly one epic, one module, one or more feature IDs, a size (S only), dependencies, and a gate.
3. One card authors inside exactly one folder. Serialization across cards in one folder is an explicit depends edge ("folder lock"), not an excuse to write two folders in one session (fixes R-07 half of the rule; basis `17-SCHED:7`).
4. Evidence files go to that card's own run subfolder `docs/07-testing/evidence/<YYYY-MM-DD>-<TASK-ID>/`, so concurrent cards never share an evidence file `[INF: layout per B09:235-248, path per AGENTS:135]`.
5. The "Affected components" list is exhaustive; touching anything outside it is scope creep (sec 8.4).

### 3.5 Board and status mapping (kept from `17:172-184`)

Columns: Backlog -> Ready -> In Progress -> In Review -> Done (`MASTER:67`).

| Event | Board column | RTM row status | Record |
|---|---|---|---|
| Card written, dependencies green | Ready | unchanged (Draft) | backlog board + this file |
| Session starts | In Progress | In progress (if row exists) | board + session log |
| PR opened | In Review | unchanged | PR description with evidence paths |
| PR merged + evidence captured | Done | Implemented | same-commit RTM update + evidence folder + workspace JOURNAL |
| Gate re-check green (G1/G2/G4) | Done | Verified | evidence manifest + rtm-check output |

Board `Done` is not RTM `Verified` (`MASTER:299`, `04-REQ:420-422`).

## 4. Canonical task card format

All 14 fields mandatory (fixes R-07 field omissions). Same template as `17:190-207` plus `Module`:

```
## TASK-NNN - <verb-first title>

- Phase / gate:
- Epic / features:
- Module: M-RENT | M-CARE | M-CORE | data | contracts | docs
- Depends on: <card IDs, Carl gates, folder locks>
- Size: S (<basis or [INF]; split trigger if any>)
- Owner / reviewer:
- Goal: <one outcome, verifiable>
- Requirement / invariant refs: <FR/BR/INV/A labels, all [CANDIDATE] until G1>
- Read first (in order): <C-files and inherited sources with line ranges>
- Affected components: <create / modify, exact paths>
- Constraints: <what must not change>
- Acceptance checks: <command or probe + expected observation + test alias + TC placeholder>
- Evidence to capture: <docs/07-testing/evidence/<YYYY-MM-DD>-<TASK-ID>/ files>
- Defects / conflicts absorbed: <register IDs closed, carried, or deferred>
- Out of scope: <what a reader might expect but this card does not do>
```

Field rules inherited from `17:211-224` with these changes: read-first lists cite actual consolidation filenames (sec 0.2); affected paths use the fused scaffold tree; evidence path is `docs/07-testing/evidence/` (`AGENTS:135`); constraints start from the repo constitution (`AGENTS:74-111`) rather than 17's docs-task defaults.

## 5. First 20 tasks in dependency order

Phase totals: Phase 0 = TASK-001..004 (G0 inputs, executed against `C10`); Phase 1 = TASK-005..020. All S. This set does NOT close G1 or G2; secs 6.2-6.4 list the remaining G1-gating cards with assigned IDs and the gate-impact map.

### 5.1 Dependency summary (generated to match every card's Depends line; fixes R-14)

```
TASK-001 -> TASK-002 -> TASK-003 -> TASK-004
TASK-001 -> TASK-003                       (content; 003 also folder-locks after 002)
TASK-004 -> TASK-007, TASK-013, TASK-017
TASK-001 -> TASK-007                       (entity context; transitive via 004 as well)
TASK-005 (independent; gated on Carl's go)
TASK-006 (independent; gated on Carl's ruling)
TASK-007 -> TASK-008
TASK-008 -> TASK-009 -> TASK-010
TASK-008 -> TASK-011 -> TASK-012
TASK-008 -> TASK-017, TASK-020
TASK-002 -> TASK-017, TASK-003 -> TASK-017  (content + docs/02-data folder lock)
TASK-013 -> TASK-014 -> TASK-016
TASK-013 -> TASK-015
TASK-014 -> TASK-015, TASK-015 -> TASK-016  (docs/00-pm folder locks)
TASK-017 -> TASK-018 -> TASK-019            (019 folder-locks after 018)
TASK-017 -> TASK-020
```

Legend: `A -> B` means B cannot start until A merges. Folder-lock edges are named in the card's Depends line where they exist (one writer per folder, `17-SCHED:7`).

### 5.2 Phase 0 (G0): the Oct 10 presentation slice

All four cards execute against `C10` (the Phase 0 runbook of record for the fused deck); where `C10` already staged the artifact in the workspace, the card verifies, completes, and commits it rather than re-authoring.

#### TASK-001 - Land the merged ERD v1 package

- Phase / gate: Phase 0 / G0 (finalization continues into P1). Epic / features: EPIC-00, EPIC-03 / DATA-D1 (`MASTER:94`). Module: data.
- Depends on: nothing (first writer in `docs/02-data/`).
- Size: S [INF] with split trigger: Phase 0 scope cut to the presentable core (`MASTER:280` RK1; `C10` AS5 paper-only); if the dual-notation package overruns, split into (a) `erd.dbml` + Chen render, (b) crow's-foot render + trace annotations, before continuing.
- Owner / reviewer: ERD owner `[PROPOSED: Ortiz per C10:45]`; M-CARE reviewer for care entities `[PROPOSED: Group 5 lead per C10:44]`.
- Goal: the fused single-schema ERD as the schema of record - `erd.dbml` source, Chen conceptual render (class-facing), crow's-foot logical render, requirement-trace annotations - covering the 16 rental entities plus 14 care entities plus shared-core tables, with reduction candidates evaluated (none pre-decided) and infra tables excluded from the graded diagram but kept in the DDL plan.
- Requirement / invariant refs: FR-001..FR-025 [CANDIDATE, `C08:91-105`]; A1-A6 anchors [`C08:78-89`]. No IDs minted here (`17:12`).
- Read first: 1. `C10` sec 3.3 (what the deck's ERD story must be able to say). 2. `C01-fused-schema.md` when it lands (name per `C02:4`), else `C02` sec 2.2-2.4 (entity folding, module write ownership) and the `C01-FLAG` register at `C02` sec 10. 3. `C07` Group 1 (E-01..E-26: every ERD blocker this package must not repeat). 4. `MASTER:191-199` (dual notation, merge-log columns, infra exclusion). 5. The existing v0.1 base this card amends: `docs/02-data/erd-draft.md` and `docs/02-data/erd.dbml` (landed `c27ddca`, amended `0024eae`); `erd.md` is the freeze rename of the draft (PA-22), never a second document. 6. Superseded input: blueprint `01-erd-merge-map-rentrack.md`, `02-erd-merge-map-dormcare-integration.md`, `V2-erd-adversarial.md` (entity lists and candidates only).
- Affected: verify and amend `docs/02-data/erd-draft.md` and `docs/02-data/erd.dbml` (the v0.1 base; this card completes them to spec, never recreates them; `erd.md` is the freeze rename of the draft per PA-22); create `docs/02-data/exports/*.svg` `[PROPOSED path per MASTER:94]`; modify `docs/02-data/README.md` status line (repo duty, `AGENTS:133`).
- Constraints: no entity cut justified only by a target count (no count was given, `MASTER:51`); no fold accepted that a `C07` E-row shows breaking A3/A4/A6 guards (E-01..E-10) unless its replacement guard is designed and recorded; infra tables out of the graded diagram, in DDL (`MASTER:199`); DBML is the source of truth; entity counts computed by script (`MASTER:199`); historical source folders read-only (`CONTRIB:36`); no em dashes (`AGENTS:108-109`).
- Acceptance checks: 1. Both renders open in a viewer; node and edge counts printed by script, not eyeballed. 2. Script-derived before/after entity counts (16 + 14 inputs, `MASTER:38-39`) recorded in the PR body. 3. Every candidate cut carries a requirement trace line and a `C07` E-row disposition (resolved here, or "carried to TASK-017"). 4. `C10` slide 4-5 story is answerable from this package alone. No test ID applies; content review against sources.
- Evidence to capture: `docs/07-testing/evidence/<date>-TASK-001/erd-counts.txt` (script output), `erd-render-check.txt` (file sizes + viewer open note), PR body with both render paths.
- Defects / conflicts absorbed: E-01..E-26 carried or resolved per row (`C07` Group 1); DM-03 common-area target carried (`13-defect-register.md:87`).
- Out of scope: merge log (TASK-002), damage flow (TASK-003), DDL or migrations (Phase 2, TASK-037+), dictionary (TASK-018), any freeze claim.

#### TASK-002 - Merge log first pass

- Phase / gate: Phase 0 / G0 (closure continues at TASK-017). Epic / features: EPIC-00, EPIC-03 / DATA-D1 (`MASTER:94`). Module: data.
- Depends on: TASK-001 (content); folder lock after TASK-001 (`docs/02-data/`).
- Size: S [INF] - first pass only; full closure happens at the schema lock.
- Owner / reviewer: Group 4 lead `[PROPOSED per C10:43]`; reviewer M-CARE lead.
- Goal: `docs/02-data/merge-log.md` with the nine fixed columns and one row per reduction candidate, every row statused honestly (recommended / UNDECIDED / rejected with reason), so the Oct 10 deck can show the optimization method and the schema lock has a table to close.
- Requirement / invariant refs: FR candidates preserved per row (`C08` sec 1.5); no new IDs.
- Read first: `MASTER:197-199` (column set); `C10` sec 3.3 (candidate list the deck names); `C07` E-01 (firm-keep contradiction - do not repeat), E-06, E-21 (count math, invented precision); `C02` sec 2.2 (folding already decided for care entities).
- Affected: create `docs/02-data/merge-log.md`; modify `docs/02-data/README.md` status line.
- Constraints: statuses are evidence-backed; "firm keep" language is banned until a gate closes the row (`C07` E-01); infra and care folds that `C02` already settled cite `C02` rows instead of re-litigating; no entity deleted from the ERD without a row here.
- Acceptance checks: 1. Nine columns present per row (`MASTER:199`). 2. Every candidate named in `C10` sec 3.3 has a row; script-checked row count printed. 3. No row carries "firm keep" with an all-UNDECIDED decision table (`C07` E-01 check). 4. Read-back: each row's "decided by / date" is either filled or names an owner plus gate.
- Evidence to capture: `merge-log-rowcount.txt` (script), PR body with the column check.
- Defects / conflicts absorbed: E-01, E-06, E-21 closed or carried; DM-03 carried.
- Out of scope: deciding any row the schema lock owns (TASK-017), ERD geometry (TASK-001).

#### TASK-003 - Damage and condition flow v1 plus question list

- Phase / gate: Phase 0 / G0. Epic / features: EPIC-00, EPIC-03 / DATA-D7 (`MASTER:100`). Module: M-CARE (with M-RENT seam notes).
- Depends on: TASK-001 (content); folder lock after TASK-002 (`docs/02-data/`).
- Size: S [INF] with split trigger: one diagram plus 10-15 numbered steps cap (`C10` sec 3.4); if the question list alone overruns, split the question pack into TASK-004's minutes.
- Owner / reviewer: M-CARE damage-flow owner `[PROPOSED per C10:46]`; M-RENT reviewer for the money side (`V2-02:84` pattern).
- Goal: `docs/02-data/damage-integration-flow.md` v1 for the fused app: move-in baseline capture with tenancy linkage, move-out comparison, verified-charge path into the final statement, restriction/clearance state machine, one stage vocabulary (REPORTED canonical), classification rows (4), plus the numbered question list with owners and gates for the prof.
- Requirement / invariant refs: FR-007, FR-009..FR-023 [CANDIDATE, remapped per `C08:98-104`]; BR-DMG/BR-INSP/BR-RES survivors via `C08` Table A-C; A5 observable outcomes (`C08:88`).
- Read first: 1. `C10` sec 3.4 (what slide 7 must say) and sec 6 (questions on mic). 2. `C05` F7 (damage lifecycle), F8 (baseline capture), F9 (inspections), F13 (restriction/clearance), F14 (move-out charge path). 3. `C08` sec 1.3 remap rows (inspection, verified charge, restriction, clearance). 4. Superseded input: blueprint `05-wp-data-docs.md` D7 section; `V2-11:282-315`; `V2-08:151-188`.
- Affected: verify and amend `docs/02-data/damage-integration-flow.md` (target name; the existing draft `docs/02-data/damage-flow-draft.md` landed in `c27ddca` - this card completes it to spec, never recreates it); question list lives in this doc (lifted into the minutes by TASK-004).
- Constraints: under fusion "sent to RENTRACK" reads "flows to the billing side through the shared schema" - no events, no HMAC (`C10` sec 3.4); DEC-D5 (pre-move-in damage reading) is not decided by this card: model both readings until the prof rules (`MASTER:52`); stage names follow `C05` F7 (REPORTED canonical); historical sources read-only (`CONTRIB:36`).
- Acceptance checks: 1. One diagram + numbered steps present, stage chain REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (`C10:35`). 2. Baseline linkage reading (a) and contract-carrier reading (b) both shown for the D5 question. 3. Each open question carries owner + gate (`MASTER:305-311` map, updated with `C08` sec 6 rows). 4. Pre-existing damage never becomes a tenant charge, stated as a rule (`C10` sec 3.4). No test ID; content review.
- Evidence to capture: the doc, `questions-list.txt` with owners/gates, review note from the M-RENT reviewer.
- Defects / conflicts absorbed: PD-02 carried; C1 (expected_move_out) carried to TASK-017 (`C08:346`); EG-01 (verbatim answers) scheduled in TASK-004.
- Out of scope: deciding DEC-D5, the schema for care entities (TASK-001/018), the deck itself (TASK-004).

#### TASK-004 - Oct 10 deck v2 and decision minutes

- Phase / gate: Phase 0 / G0 (the gate itself). Epic / features: EPIC-00 / X1 (`MASTER:139`). Module: docs.
- Depends on: TASK-001, TASK-002, TASK-003 (content); `C10` (plan of record for the sprint).
- Size: S [INF] - human-led with agent drafting; deck already planned as 10 slides, cap 12 (`C10` sec 3.2).
- Owner / reviewer: Carl + one M-CARE member (deck); Paulo (content verifier: dedupe, stage names, fused content) (`C10:47-48`); rotating scribe (minutes).
- Goal: export the deck per `C10` sec 3 (Lintel brand block, single-schema ERD story, fixed damage content, repo status, doc baseline, asks) and capture verbatim prof answers plus decisions/actions/risks/next in the minutes file.
- Requirement / invariant refs: A1-A6 displayed only as worked example (`C10` slide 8); DEC-D* statuses recorded, not invented (`MASTER:305-311`).
- Read first: `C10` sec 3 (deck plan), sec 4 (hour-by-hour), sec 6 (questions), sec 7 (risks); `18-lintel-decided.md:14-25` (brand summary); `MASTER:235` (deck scope).
- Affected: verify and amend `docs/presentations/2026-10-10-representation/deck-source.md` (the tracked path, renamed from `2026-10-03-representation/` in `fd147b4` - this card completes it, never recreates it, and no other folder name is created) plus create the PDF export beside it (`2026-10-10-representation/deck-source.pdf`) and `docs/presentations/2026-10-10-minutes.md` `[PROPOSED paths; single folder to keep the writer rule]`; modify `docs/presentations/README.md` status.
- Constraints: no em dashes, no emoji (`MASTER:219`); one tagline, wordmark treatment only - no logo asset exists (`C10` sec 3.1); no model change presented that is not locked (`V2-03:104-106` pattern); slides 6/7 dedupe and stage-label defects fixed (`MASTER:34`); DEC-D5 labeled "recommended reading until the prof rules" (`C10` sec 1, `C07` P-02); never create the remote or push during the presentation (`C10` sec 3.5).
- Acceptance checks: 1. PDF export exists and opens; slide count <= 12. 2. Dedupe check: exactly one Damage Classification table (Paulo's verifier pass, `C10:48`). 3. Minutes contain decisions, actions (who/what/due), risks, next (`V2-02:53`) and verbatim answers to the `C10` sec 6 questions where given. 4. Every DEC-D* line marked locked / defaulted / recommended-pending. 5. Repo slide matches observed state (`C10` sec 3.5).
- Evidence to capture: PDF path, minutes path, verifier note; saved under the presentations folder plus an index line in `docs/07-testing/evidence/<date>-TASK-004/`.
- Defects / conflicts absorbed: PD-01, PD-03, PD-04 (slide defects) closed here; EG-01 closed if answers captured verbatim; P-01..P-04 (deadline/owner contradictions) are `C10`/`C01` items, carried not fixed.
- Out of scope: repo remote creation (TASK-005), the Phase 1 baseline documents, any freeze.

### 5.3 Phase 1 (G1): requirements, PM, data docs, contract start

#### TASK-005 - Repo remote, settings, foundation verification, workspace duties

- Phase / gate: Phase 1 / G1 (operational; unblocks team access). Epic / features: EPIC-00 (R1-R3 verification) / R1, R2, R3 (`MASTER:67-69`). Module: docs (governance files).
- Depends on: Carl's explicit go for remote creation and pushes (`C10:102`, `MASTER:271`). No card dependencies.
- Size: S [INF] - remote timeboxed 30 minutes (`C10:102`); the block runs the runbook with agent assist, human role is review plus Carl-gated settings and invites (fixes `C07` P-05 realism).
- Owner / reviewer: Carl (repo admin) with agent execution `[PROPOSED]`; reviewer: any subgroup lead for the checklist walk.
- Goal: private remote exists and matches the local tree, settings/labels/board verified, the 29-item setup checklist walked with corrected steps, the committed constitution verified in place, and the workspace-side duties done in the same turn - so every later card pushes against a real remote with the safety pointers current.
- Requirement / invariant refs: none (operational gate check; no test ID applies).
- Read first: 1. `C10` sec 3.5 (remote recommendation and conditions). 2. `C07` Group 6 R-01..R-09 (the corrected verification steps - execute these versions, not the runbook's originals) and P-05 (scope statement). 3. `C07` A-01/X-07 (constitution already committed; the excluded-pointer alternative is rejected). 4. `AGENTS` full (the committed constitution this card verifies). 5. `C07` A-12, A-13 (the two workspace duties below). 6. Superseded input: blueprint `12-repo-setup-runbook.md` with `C07` R-fixes applied.
- Affected: modify `.github/ISSUE_TEMPLATE/task.yml` (D1-D8 ambiguity, `C07` R-07), `.github/ISSUE_TEMPLATE/config.yml` (404 contract link, R-08), dependabot config if present (chore label, R-03), `.github/CODEOWNERS` (fill module slots per `C04:231-240` once TASK-015 confirms owners, or leave a `[PENDING RACI]` note) - all repo-side; plus same-turn workspace duties: workspace root `AGENTS.md` repo-count line updated from six to seven (`C07` A-13), a boundary line added to `DBMS/AGENTS.md` (course conventions do not govern repo code; read the repo constitution, `C07` A-12), a workspace `.agents/rules/` pointer to the repo safety subset (`C07` X-07), and the repo `AGENTS.md:167-168` plan pointers extended to name `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/` (fix-back for `C07` A-11: the constitution must point at the current planning layer).
- Constraints: no invites without Carl (D7, `MASTER:55`); private repo only; no secrets anywhere (`AGENTS` Prohibited 7); never commit memory files or planning docs (`AGENTS:110-111`, Prohibited 10); if Carl says no to the remote, the card closes as "local-only verified, remote deferred" with the deferred reason recorded - never push on a guess (`C10` sec 3.5 fallback).
- Acceptance checks: 1. `git remote -v` output captured (remote listed, or the deferral note). 2. `gh repo view` / settings output shows squash-only merge, private visibility. 3. Labels and project board columns observed in the GitHub UI, not assumed (`MASTER:295`). 4. Checklist walk with the `C07` R-01..R-09 corrected steps; each corrected step's actual output pasted (jq fields `.invitee.login` / `.permissions` per R-01; check-ignore on a created `node_modules` dir per R-01; etc.). 5. Workspace duties verified by grep: workspace `AGENTS.md` says seven repositories; `DBMS/AGENTS.md` carries the boundary line; `.agents/rules/` pointer exists; repo `AGENTS` pointers name the consolidation folder. 6. Constitution committed and identical to the file read (`git log --oneline -- AGENTS.md`).
- Evidence to capture: `docs/07-testing/evidence/<date>-TASK-005/repo-setup-walk.txt` (all command outputs), `settings-observed.txt`, workspace-duty grep outputs.
- Defects / conflicts absorbed: R-01..R-09 executed as corrected (report records "applied", branch-A runbook not edited); A-01 closed (verify only), A-12, A-13, A-11 fix-back, V1-13 (exclude-file wording: check the entry exists, do not claim single-line) closed; P-05 scope statement adopted.
- Out of scope: invites (Carl's, D7), org creation, branch-protection experimentation beyond one approved attempt (`16-dev-standards-dod.md:161` pattern), any docs-layer rename (TASK-006), CODEOWNERS module fills that need the RACI (follow-up after TASK-015).

#### TASK-006 - Docs-layer naming ruling and repo-side application

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 (governance) / P1-adjacent docs standard (`K05` `MASTER:363`). Module: docs.
- Depends on: Carl's ruling on scheme A (adopt scaffold numbers, amend the planning docs) vs scheme B (rename scaffold folders to the V2-02 numbers) (`C07` K-07, K-08, B-05).
- Size: S [INF] - either zero renames plus a record (scheme A) or one `git mv` batch plus README table fixes (scheme B).
- Owner / reviewer: Carl decides; agent applies `[PROPOSED]`; reviewer any lead.
- Goal: one docs-layer naming scheme recorded and applied in the repo, ending the double-numbered folders (04/05/06 exist twice with different meanings in scaffold vs V2-02) so no later card writes into a folder that will be renamed.
- Requirement / invariant refs: none.
- Read first: `C07` Group 9 (K-07..K-10) and B-05 (brand number); `REPO-DOCS` (current layer table); `V2-02:104-148`, `V2-02:194` (the competing scheme and its tree-edit rule); `C10` sec 3.5 (repo state).
- Affected: if scheme B: `docs/` folder renames via `git mv` plus `docs/README.md` and each moved `README.md` link fix, plus same-move updates to any pointer that names the old path (`AGENTS:135` evidence path, `AGENTS` Where-to-Look rows, `CONTRIB:31`); if scheme A: modify nothing in the repo except a record line in `docs/README.md` ("scheme adopted per ruling, date"). The planning-side amendment (V2-02, master tree) is OUT of this card: follow-up card in the consolidation register (`C07` K-07 disposition owner).
- Constraints: if renaming, sequence after Lintel content lands - it has (commit `ebc88ff`, `C07` K-10); never leave a broken link (`AGENTS:133` status index must stay true); one folder writer during the rename.
- Acceptance checks: 1. Ruling recorded with scheme letter, date, decider. 2. After application: script walks `docs/*/README.md` and prints zero broken relative links. 3. `docs/README.md` layer table matches the directory listing exactly (count by script). 4. If scheme B, `git log --follow` proves a rename, not delete-plus-add, for one sampled file.
- Evidence to capture: `docs/07-testing/evidence/<date>-TASK-006/layer-walk.txt` (listing vs table diff), ruling line.
- Defects / conflicts absorbed: K-07, K-08, K-09, K-10, B-05 closed or carried with owner (`C07` Group 9).
- Out of scope: amending V2-02 or the master tree (planning-side follow-up), any content rewrite inside layers, brand-folder content moves beyond the rename itself.

#### TASK-007 - PRD part 1: problem, scope, personas, questions

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q1 (`MASTER:86`). Module: docs.
- Depends on: TASK-004 (prof answers), TASK-001 (entity context).
- Size: S - part 1 of the 2-3 session PRD budget (`04-REQ:293`).
- Owner / reviewer: Q1 writer Carl + M-CARE co-author for the care block `[PROPOSED per 04-REQ:68-70]`; both module leads sign their blocks at freeze (`04-REQ:281`).
- Goal: `docs/01-requirements/prd.md` v1 structure landed: problem, goals, scope and non-goals (fused single app), personas 3-4 with cited goals, open questions with owners (OQ-A..OQ-F status, `C08` sec 6 rows), and the shared-term glossary (term, definition, owning doc) that use-case and RTM wording must match, so part 2 can allocate FRs into a finished frame.
- Requirement / invariant refs: none allocated yet (that is TASK-008); scope fence: no marketplace/IoT/auto-legal/fairness/AI/shared-DB-fence scope (`04-REQ:278` pattern, now fused: one DB is the target, not a violation).
- Read first: 1. `C08` sec 1.1 (what fusion changes in the requirement set) and sec 6 (open register). 2. `04-REQ` sec 2.3-2.6 (PRD section spec). 3. `C06` sec 1-2 (system context, for scope wording). 4. `C10` sec 6 (prof answers to fold in).
- Affected: verify and amend `docs/01-requirements/prd.md` (part 1 sections; landed as v0.1 in `fd147b4` - this card completes it to spec, never recreates it); modify `docs/01-requirements/README.md` status.
- Constraints: one behavior per requirement later; no invented numeric NFR targets (`04-REQ:230`); no stale merge/two-app lines (`17:356` pattern); every persona goal cites a source; the PRD never repeats retired cross-system requirements as if live (`C08` sec 1.2).
- Acceptance checks: 1. Sections present: problem, goals, scope, non-goals, personas 3-4 with cited goals, open questions with owner + gate, glossary term set (one definition per shared term, each naming its owning doc). 2. Read-back: no sentence contradicts `C08` sec 1.2 retirements (grep "HMAC", "inbox", "live switch" in the PRD returns only historical-context hits or zero). 3. Placement map walked: every source claim carries a `path:line` (`04-REQ:184-213` pattern). 4. Reviews scheduled per `04-REQ:281`.
- Evidence to capture: PRD file, `prd-part1-checks.txt` (section list + grep output).
- Defects / conflicts absorbed: RQ-06, RQ-07 (personas) surfaced with owners (`C08:352`); EG-01 answers folded if captured; A1-07 F-04 (glossary ownership) absorbed here - the shared-term set gets an owner and a home.
- Out of scope: FR/NFR/A1-A6 allocation (TASK-008), use cases (TASK-009), NFR numeric targets (never invented), any freeze.

#### TASK-008 - PRD part 2: FR/NFR allocation and A1-A6 anchors

- Phase / gate: Phase 1 / G1 (critical path: feeds TASK-009, 011, 017, 020). Epic / features: EPIC-02 / Q1. Module: docs.
- Depends on: TASK-007 (same file, sequential: one writer per file, `MASTER:268`).
- Size: S [INF] - the allocation half of the `04-REQ:293` budget; split trigger: if NFR block overruns, split NFRs into a third card before continuing.
- Owner / reviewer: same as TASK-007; M-CARE signs the care block.
- Goal: `docs/01-requirements/prd.md` completed with FR-001..FR-025 allocated in order using the `C08` dispositions (kept / remap / retire, no renumbering), the NFR block from `C08` sec 4, A1-A6 quoted exactly with their fused anchors, and candidate AC rows - the requirement baseline that G1 freezes.
- Requirement / invariant refs: FR-001..FR-025 [CANDIDATE, `C08:91-105`]; A1-A6 exact text (`C08:78-89`); NFR candidates per `C08:248-297`; AC-D1..D6 / AC-I1..I4 candidates (`04-REQ:164-174`).
- Read first: 1. `C08` sec 1.4 (A1-A6 preservation), sec 1.5 (FR dispositions), sec 4 (NFR deltas), sec 6. 2. `04-REQ:72-119` (ID scheme), `04-REQ:269-281` (acceptance checks). 3. `C05` (workflow behavior the FRs describe). 4. `C03` sec 1.2-1.3 (what the contract covers / no longer covers, for FR-007/020-024 wording).
- Affected: modify `docs/01-requirements/prd.md` (same file as TASK-007).
- Constraints: IDs never change or get reused (`04-REQ:76`); one behavior per requirement; no invented NFR numbers (`04-REQ:230`); retired service-auth machinery stays retired - FR-024 keeps only API idempotency (`C08:104`); every requirement line names its source (`04-REQ:269-281` check 2).
- Acceptance checks: 1. Contiguous `FR-001`..`FR-025` headings (or documented retirements in the disposition table) - script-checked. 2. A1-A6 appear exactly once each with unchanged numbers (`C08:78-89`). 3. Every requirement has a source line. 4. No NFR carries a number that no source states. 5. The 11 checks at `04-REQ:269-281` walked; failures listed, not silently passed. Test IDs remain aliases; `[TC PLACEHOLDER: parent FR-NNN, assign at G2 per RQ-11]`.
- Evidence to capture: `prd-alloc-checks.txt` (script counts: FR headings, A-labels, source-line coverage), review signatures.
- Defects / conflicts absorbed: FR-024 split executed per `C08:51`; C1/C3-C6 open rows recorded in the PRD open-questions block with owners (`C08:346-351`).
- Out of scope: RTM rows (TASK-011), freeze (TASK-036), any contract text (TASK-020).

#### TASK-009 - Use cases (prose)

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q2 (`MASTER:87`). Module: docs.
- Depends on: TASK-008 (FR IDs to trace against).
- Size: S [INF] - the source budget is 4-7 focused hours (`04-REQ:369`); split trigger: if the sixth UC overruns, split into two cards of three UCs before continuing.
- Owner / reviewer: one named author `[PROPOSED]` + cross-review by the other module (`04-REQ:68`).
- Goal: 4-6 sea-level use cases with main and alternate flows, covering the cross-module transactions the catalog names (billing run, payment, move-out inspection as fused, damage charge, restriction/clearance), each traced to at least one FR.
- Requirement / invariant refs: UC-01..UC-06 [CANDIDATE, frozen at the Q2 pass, `04-REQ:303`, `04-REQ:316`]; FR traces to `C08` dispositions.
- Read first: 1. `04-REQ` sec 4 (set, fields, rubric tie-in), `04-REQ:303`, `:316` (count rules). 2. `C05` F1-F14 (the fused workflows are the behavior source). 3. `C08` sec 1.3 (remapped flows). 4. The frozen Q1 glossary (TASK-007/008 output).
- Affected: verify and amend `docs/01-requirements/use-cases.md` (landed as v0.1 in `fd147b4` - this card completes it to spec, never recreates it); modify `docs/01-requirements/README.md` status.
- Constraints: one notation and sea-level altitude; every UC traces to an FR or is listed as non-UC with a reason (`04-REQ:303`); UC IDs are candidates until G1; no em dashes, names match the glossary (`04-REQ:360`).
- Acceptance checks: 1. Count 4-6 (script). 2. Every UC has main + alternate flows and at least one FR trace (walk `04-REQ:352-360` checks that apply to prose). 3. Actor coverage includes landlord, tenant, and the care-side actor per `C08` RQ-06/07 status. 4. Peer review note attached.
- Evidence to capture: `uc-count-trace.txt` (script: counts + orphan traces), review note.
- Defects / conflicts absorbed: RQ-07 (tenant damage reporting status) surfaced with its gate (`C08:352`).
- Out of scope: the diagram (TASK-010), RTM rows, any code.

#### TASK-010 - Use case diagram

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q2. Module: docs.
- Depends on: TASK-009 (content); folder lock: `docs/01-requirements/` after TASK-009.
- Size: S [INF].
- Owner / reviewer: diagram builder `[PROPOSED]`; cross-review by the other module (`04-REQ:68`).
- Goal: `use-case-diagram.drawio` plus exported SVG for the frozen UC set, one notation, with the rubric evidence table and gap review.
- Requirement / invariant refs: UC candidates as in TASK-009.
- Read first: `04-REQ:335-349` (diagram spec, IM Module 8 tie-in, rubric table), the TASK-009 file.
- Affected: create `docs/01-requirements/use-case-diagram.drawio`, `docs/01-requirements/use-case-diagram.svg`.
- Constraints: one notation per diagram; actors and UC names byte-identical to the prose file; no em dashes (`04-REQ:360`).
- Acceptance checks: 1. SVG opens; drawio parses (open in draw.io, note observed). 2. Every prose UC appears exactly once; script-counted cross-check against `use-cases.md` headings. 3. include/extend/generalization used only where `04-REQ:352-360` allows. 4. Gap review table present.
- Evidence to capture: `uc-diagram-parity.txt` (counts both sides), render-open note.
- Defects / conflicts absorbed: none new; carries TASK-009's open RQs.
- Out of scope: prose edits (route back to TASK-009 as a defect), any style change beyond the spec.

#### TASK-011 - RTM rows for the candidate requirement set

- Phase / gate: Phase 1 / G1 (first report required before G1, `04-REQ:435`). Epic / features: EPIC-02 / Q3 (`MASTER:88`). Module: docs.
- Depends on: TASK-008 (FR rows exist).
- Size: S [INF] - row transcription plus column discipline; checker is separate (TASK-012).
- Owner / reviewer: Q1/Q3 owner `[PROPOSED]`; QA owner co-review (`04-REQ:417`).
- Goal: `docs/01-requirements/rtm.md` with exactly one row per candidate requirement in the frozen 14-column set, A1-A6 rows with legacy aliases, visibly incomplete rows where no test exists yet.
- Requirement / invariant refs: all FR/NFR rows [CANDIDATE]; A1-A6 anchors; seed structure per `C08` sec 5.
- Read first: 1. `04-REQ:377-396` (columns), `04-REQ:406-422` (population, same-commit rule), `04-REQ:417`. 2. `C08` sec 5 (fused RTM seed structure). 3. The TASK-008 PRD.
- Affected: verify and amend `docs/01-requirements/rtm.md` (landed as v0.1 in `fd147b4` - this card completes it to spec, never recreates it); modify `docs/01-requirements/README.md` status.
- Constraints: IDs never change (`04-REQ:76`); the RTM never edits requirement text (PRD is authority, `AGENTS:30-32`); test IDs stay aliases until G2 (RQ-11, `04-REQ:468`); no zero-filled rows - a row without a test says so (`17:471` pattern).
- Acceptance checks: 1. Every Q1 FR/NFR has exactly one row and vice versa (script, counts printed). 2. Zero duplicate IDs (script). 3. A1-A6 rows present with legacy aliases (U-A1, U-A2, U-DUP-1, CAP-1/OVL-1, MO/RES, U-ZVAR-1 per `C08:84-89`). 4. Columns match `04-REQ:381-396` exactly.
- Evidence to capture: `rtm-seed-checks.txt` (script counts), PR body with row totals.
- Defects / conflicts absorbed: none new; open conflicts appear in the RTM's decision-ref column per `04-REQ:396`.
- Out of scope: the checker script (TASK-012), freeze, requirement text edits.

#### TASK-012 - rtm-check script

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-02 / Q3. Module: M-CORE (scripts).
- Depends on: TASK-011 (rows to check). Folder: `scripts/` (new folder; does not collide with `docs/`).
- Size: S - 0.5-1 h source budget (`04-REQ:443`).
- Owner / reviewer: Q3 owner + QA owner (`04-REQ:417`).
- Goal: `scripts/rtm-check.mjs` prints duplicates, orphans, unresolved UC/test references, and coverage counts as numbers, with a first green run committed before G1.
- Requirement / invariant refs: none (tooling).
- Read first: `04-REQ:424-435` (metrics, checker, acceptance), `V2-02:69` (script shape), `C08:368` (the BR/INV coverage counts this script must re-run at G1).
- Affected: create `scripts/rtm-check.mjs`, `scripts/README.md` `[PROPOSED]`; evidence file under `docs/07-testing/evidence/<date>-TASK-012/`.
- Constraints: counts by script, never eyeballed (`MASTER:199`); the script reads the RTM and PRD, never writes them; no dependencies beyond Node/Bun stdlib `[INF: keep it dependency-free until the scaffold adds tooling]`.
- Acceptance checks: 1. Run against the TASK-011 RTM: prints row count, FR count, duplicate count (0), orphan count (0), unresolved test refs (listed), coverage percent. 2. Output contains numbers, not just exit code (`04-REQ:426`). 3. A planted duplicate is detected in a throwaway copy, then the copy is discarded (negative check, one line in the report).
- Evidence to capture: `rtm-check-output.txt` (first green run), `rtm-check-negative.txt` (planted-dup detection).
- Defects / conflicts absorbed: R-05 fix-back: at G1 this script also re-runs the `C08` BR/INV coverage counts (extend at TASK-036, not here).
- Out of scope: CI wiring (no pipeline file exists; `C07` V1-09), RTM content changes.

#### TASK-013 - Project charter

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 / PM-P1 (`MASTER:75`). Module: docs.
- Depends on: TASK-004 (deadline and rubric answers, whatever was captured).
- Size: S [INF] - one artifact, one pass.
- Owner / reviewer: Carl drafts; subgroup leads confirm (`V2-02:48-51` pattern).
- Goal: `docs/00-pm/charter.md` with purpose, objectives and measurable success criteria, in/out scope (fused single app), deliverables per module, milestone summary pointing at G0-G5, roles and authority, stakeholders, top risks, and a sign-off line.
- Requirement / invariant refs: none (governance).
- Read first: `MASTER:75` (P1 contents), `MASTER:44-55` (decisions), `MASTER:227-261` (gates), `C06` sec 1 (locked context), `C04` sec 1 (what fusion changed).
- Affected: create `docs/00-pm/charter.md`; modify `docs/00-pm/README.md` status.
- Constraints: no invented deadline - OQ-A remains open; plan backward only after D6 (`MASTER:261`); scope statements must not resurrect two-app language; measurable criteria only, no fluff.
- Acceptance checks: 1. Every required P1 element present (walk `MASTER:75`). 2. Success criteria measurable (each has a number or an observable). 3. Sign-off line present. 4. Read-back: zero "two apps" / "REST integration" target statements (grep).
- Evidence to capture: `charter-check.txt` (section walk + grep), PR body.
- Defects / conflicts absorbed: P-04 (Phase 0 deliverable unowned) reflected: charter records what Phase 0 actually delivered vs planned (`C07` P-04, owner `C01`).
- Out of scope: WBS (TASK-014), RACI (TASK-015), any date the prof has not given.

#### TASK-014 - WBS and milestone schedule with gate criteria

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 / PM-P2 (`MASTER:76`). Module: docs.
- Depends on: TASK-013 (charter scope; same folder, sequential).
- Size: S [INF].
- Owner / reviewer: Carl `[PROPOSED]`; subgroup leads confirm.
- Goal: `docs/00-pm/wbs-schedule.md` - 2-level WBS honoring the 100% rule, milestones mapped to the G0-G5 gate criteria of this file (sec 7), backward-planned with the date marked pending D6.
- Requirement / invariant refs: none.
- Read first: this file sec 7 (gate criteria to embed); `MASTER:76` (PMI 100% rule), `MASTER:238-261` (phases); `C10` (what Phase 0 actually did).
- Affected: create `docs/00-pm/wbs-schedule.md`.
- Constraints: no invented deadline; every work package maps to an epic of sec 3.1; schedule rows cite the gate they exit (`MASTER:240-259`).
- Acceptance checks: 1. 100% rule: script counts leaf packages vs TASK IDs of this plan; every TASK-001..051 appears or is explicitly deferred with reason. 2. Every milestone names its gate and exit evidence. 3. Date columns say "pending D6" where unknown, never a guess.
- Evidence to capture: `wbs-task-coverage.txt` (script diff: WBS leaves vs this plan's TASK IDs).
- Defects / conflicts absorbed: none new; P-09 citation drifts are `C01`'s, carried.
- Out of scope: risk register (TASK-016), RACI (TASK-015), any date decision.

#### TASK-015 - RACI and working agreement

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 / PM-P3 (`MASTER:77`). Module: docs.
- Depends on: TASK-013; folder lock after TASK-014 (`docs/00-pm/`).
- Size: S [INF] - 8-12 rows plus cadence.
- Owner / reviewer: Carl with both module leads `[PROPOSED]`.
- Goal: `docs/00-pm/raci.md` with 8-12 rows (gates, schema changes, contract changes, deploy, docs), exactly one Accountable per row, plus the working agreement: cadence, decision rule, and Definition of Done pointer to `AGENTS:143-154` - resolving every `[PROPOSED: confirm at TASK-015 RACI]` owner mark in this plan's cards.
- Requirement / invariant refs: none.
- Read first: `MASTER:77` (RACI basis), `C04` sec 3.1-3.2 (folder-to-writer matrix to ratify), `CONTRIB:40-46`, `C07` G-11 (authority-table conflict: name P3 RACI as the winner).
- Affected: create `docs/00-pm/raci.md`.
- Constraints: one Accountable per row (no shared accountability); owners must be real people on file (`C07` P-02: no `[NAME]` placeholders at the end); the RACI supersedes the branch-A "authority table" idea (`C07` G-11).
- Acceptance checks: 1. 8-12 rows, one Accountable each (script check on the A column). 2. Every card-owner `[PROPOSED]` mark in sec 5 of this file has a corresponding named owner row. 3. Zero `[NAME]` / `[PLACEHOLDER]` tokens (grep). 4. CODEOWNERS fill note recorded as follow-up for TASK-005.
- Evidence to capture: `raci-checks.txt` (row counts, placeholder grep).
- Defects / conflicts absorbed: G-11 closed (RACI wins); P-02 partially closed (roles named here; the six-role question for the Oct 10 sprint remains `C01`'s).
- Out of scope: editing CODEOWNERS (follow-up card after this lands), risk register.

#### TASK-016 - Risk register and change-log skeleton

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-01 / PM-P4, PM-P5 (`MASTER:78-79`). Module: docs.
- Depends on: TASK-014; folder lock after TASK-015.
- Size: S [INF] - two small artifacts in one folder.
- Owner / reviewer: Carl `[PROPOSED]`; leads confirm risk owners.
- Goal: `docs/00-pm/risk-register.md` seeded with RK1-RK10 adapted to the fused topology, each with probability, impact, owner, mitigation, contingency, status; plus `docs/00-pm/change-log.md` carrying the swap rule ("nothing enters scope without a swap").
- Requirement / invariant refs: none.
- Read first: `MASTER:278-289` (RK seeds), `MASTER:79` (change-log rule), `V2-02:52` (change-log fields), `C04` sec 1 (fusion effects that change risks), `C07` Group 6 P-rows (schedule risks).
- Affected: create `docs/00-pm/risk-register.md`, `docs/00-pm/change-log.md`.
- Constraints: fused adaptations are marked `[INF]` (for example RK3 "two subgroups drift on the integration contract" becomes "module owners drift on the internal contract"; RK9 "DORMCARE side lags" becomes "M-CARE build lags"); seeded risks are not deleted, only restated with their source line; no invented probability precision - use H/M/L as the source does.
- Acceptance checks: 1. Every RK1-RK10 seed present or explicitly restated with fusion note and source line. 2. Each row has probability, impact, owner, mitigation, contingency, status (walk `MASTER:78`). 3. Change-log skeleton states the swap rule verbatim in substance and has the column set of `V2-02:52`. 4. Zero risks with no owner (script/grep).
- Evidence to capture: `risk-check.txt` (completeness walk), PR body.
- Defects / conflicts absorbed: none new; `C07` P-rows referenced, not fixed (owner `C01`).
- Out of scope: mitigations that require code or schedule changes, minutes templates (TASK-035).

#### TASK-017 - Schema lock session and ruling table

- Phase / gate: Phase 1 / G1 (critical path for all of Phase 2). Epic / features: EPIC-03 / DATA-D2, DATA-D4 prerequisites (`MASTER:95-97`). Module: data.
- Depends on: TASK-008 (FR wording), TASK-002 (candidate table), TASK-003 (flow + C1/C4 context), TASK-004 (prof answers); folder lock: `docs/02-data/` after TASK-003.
- Size: S - one joint session is the source-stated budget (`06-DATA:504`).
- Owner / reviewer: data owner plus both module leads; joint session (`06-DATA:504`). Pair A (Alferez/Patanao) facilitate.
- Goal: one signed ruling table at `docs/02-data/schema-lock.md` that closes every schema-blocking open item so migrations can be authored without interpretation: F-forms from the data build, every live conflict row in written form (including an explicit C4 ruling before any billing CHECK text), the naming questions (EXCLUDE names, tenant code format, cycle UQ), and the status/stage vocabularies.
- Requirement / invariant refs: consumes FR-001..FR-006 wording (CANDIDATE); BR-BILL/BR-UTIL/BR-OCC/BR-TEN survivors; INV candidates per `C08` sec 2; A4/A6 depend on the EXCLUDE and zero-variance rulings.
- Read first: 1. `C08` sec 6 (the live conflict register: C1, C3, C4, C5, C6, OQ4/5/6/8, RQ-06/07) and sec 2 (BR-to-INV map). 2. `C02` sec 9 (disagreement register 08 vs 09 vs 11), sec 10 (C01 adoption flags), sec 3.13 (renumbering invariants). 3. `06-DATA:455-477` (F1-F19), `06-DATA:500-511` (lock is the critical path). 4. `C05` (stage and state vocabularies). 5. `13-defect-register.md:85-112` (DM rows), `:226-233` (OQ set). 6. `V2-08:241-257` (conflict set, only where not disposed).
- Affected: create `docs/02-data/schema-lock.md` `[PROPOSED name per 17:442]`; create ADRs in `docs/decisions/` for decision-level locks `ONLY IF the session decides an architecture-level decision` - if any ADR is needed, this card stops and raises a follow-up card instead (folder discipline); modify `docs/02-data/merge-log.md` (close rows the session closes).
- Constraints: no DDL starts before this closes (`06-DATA:511`); every ruling cites the winning source; unresolved items keep a named owner and gate, never a silent default; C4 (zero-occupant vs zero-variance) must be decided in writing here - it gates the billing CHECK text (`V2-agentic-review.md:22-23`); cycle UQ follows `property_id + period_start`, not the stale `unitCode + yearMonth` (`C07` V1-02); stored status sets follow `C02` D-22 (display labels are not schema).
- Acceptance checks: 1. One form selected per F-item; closure count printed by script. 2. Every row of `C08` sec 6 is closed or explicitly deferred with owner + gate (walk, count printed) - this is the R-02 fix: the stop rule may not halt Phase 2 on a conflict this session owned. 3. C4 has a written ruling with rationale before any CHECK text exists. 4. EXCLUDE constraint names for room/unit recorded (`06-DATA:521` gap closed or explicitly deferred to TASK-037 with owner). 5. Tenant code format locked (one of `T-001`/`T-0001`/`T-01`, `06-DATA:470`). 6. Table signed by both module leads (signatures in the file).
- Evidence to capture: `docs/07-testing/evidence/<date>-TASK-017/lock-closure-counts.txt` (script), signed ruling table path, deferral list with owners.
- Defects / conflicts absorbed: C1, C3, C4, C5, C6 closed or deferred; OQ4/5/6/8 routed; F1-F19 closed; DM rows routed; V1-02 and V1-03 applied as rulings; A-02 and A-03 discharged for Phase 2.
- Out of scope: writing any migration, deciding the entity trim (that was TASK-001/002), care-table columns (need `C01`; those rows defer with owner `C01`), OpenAPI text (TASK-020).

#### TASK-018 - Data dictionary

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-03 / DATA-D2 (`MASTER:95`). Module: data.
- Depends on: TASK-017 (locks); folder lock: `docs/02-data/` (sequential with 019).
- Size: S [INF] with split trigger: if the care tables (14, `C04:105-137`) overrun, split into rental-half and care-half cards before continuing.
- Owner / reviewer: data owner; M-CARE reviewer for care tables (`V2-02:83` pattern).
- Goal: `docs/02-data/data-dictionary.md` documenting every table and column of the fused schema - field, type, nullable, default, constraints, key, description, example - using the locked rulings, with stored-vs-display status values correct and care columns flagged `[INF]` wherever `C01` has not yet ruled.
- Requirement / invariant refs: constraint entries reference surviving BR IDs and `C08` INV rows; no new IDs.
- Read first: 1. `C02` sec 2.2-2.4 (tables per module, care DDL status) and sec 3 (migration object lists). 2. `C01-fused-schema.md` when landed, else the `C01-FLAG` register (`C02` sec 10). 3. `C04` sec 2.2 (table inventory with code formats). 4. `TASK-017` ruling table. 5. `MASTER:95` (column set).
- Affected: verify and amend `docs/02-data/data-dictionary.md` (landed as v0.1 in `fd147b4` - this card completes it to spec, never recreates it); modify `docs/02-data/README.md` status.
- Constraints: names follow the lock table only; sample values regenerate from the seed of record, never copied from drifted examples (DM-20, `13-defect-register.md:104`); stored statuses per `C02` D-22; care gaps are flagged, not invented (`C04:107`: no columns exist yet for care entities).
- Acceptance checks: 1. Every table in `C02` sec 3 appears; every column row has all seven standard fields (script walk, counts printed). 2. Zero `[INF]` rows without a flag token (grep: every care-column line carries `[INF]` or a `C01` citation). 3. Status vocabularies match `C02` D-22 (stored pending/sent/failed/dead etc.). 4. AC-D5.5-adjacent spot check: dictionary names match the TASK-019 catalog rows for five sampled constraints.
- Evidence to capture: `dictionary-coverage.txt` (script counts vs `C02` object lists), sample-row read-back.
- Defects / conflicts absorbed: V1-03 applied (display labels not schema); DM-20 enforced; C01 dependencies flagged, not guessed.
- Out of scope: constraint prose (TASK-019), normalization (TASK-033), any DDL.

#### TASK-019 - Constraint catalog and index plan

- Phase / gate: Phase 1 / G1. Epic / features: EPIC-03 / DATA-D4 (`MASTER:97`). Module: data.
- Depends on: TASK-017; folder lock after TASK-018.
- Size: S [INF] with split trigger: if indexes overrun, split catalog and index plan into two cards.
- Owner / reviewer: data owner; Pair A reviewer for money/capacity rows.
- Goal: `docs/02-data/constraints-index.md` listing every CHECK / UNIQUE / EXCLUDE / FK with name, type, table, columns, action, and business-rule reference, plus every index with purpose and supported query - and carrying the BR-group -> INV cross-reference row set so PR descriptions can name the INV IDs they affect (the R-05 gap, published in `C08` sec 2, referenced here).
- Requirement / invariant refs: every surviving BR cited by ID; INV rows cited via `C08` sec 2 (28 rows); A4/A6 mapped to their EXCLUDE and zero-variance constraints.
- Read first: 1. `C02` sec 4 (btree_gist, EXCLUDE in 003, DATERANGE specifics) - note V1-01: EXCLUDEs live in 003, never 001. 2. `TASK-017` ruling table (names). 3. `C08` sec 2 (BR-to-INV map). 4. `06-DATA:489` (AC-D5.5 column set), `06-DATA:521` (EXCLUDE names gap).
- Affected: verify and amend `docs/02-data/constraints-index.md` (landed as v0.1 in `fd147b4` - complete it to spec, never recreate).
- Constraints: names come from the lock table; capacity checks are booking-transaction checks, not CHECK constraints (`06-DATA:143` pattern via `16-dev-standards-dod.md:89`); every index names a supported query, no speculative indexes; room/unit EXCLUDE names recorded here even if first written at migration time (then back-filled same commit).
- Acceptance checks: 1. Every constraint in the `C02` sec 3 object lists has a row (script count vs migration object counts, printed). 2. Every CHECK/EXCLUDE row carries a BR or INV reference (grep for empty ref cells = 0). 3. Every index row carries purpose + query. 4. EXCLUDE names recorded (gap closed or explicitly owned).
- Evidence to capture: `constraint-coverage.txt` (script), `index-query-walk.txt`.
- Defects / conflicts absorbed: V1-01 applied (EXCLUDE placement stated correctly); A-05 fix-back: this file points at the `C08` BR-to-INV map as the canonical table.
- Out of scope: writing the DDL, dictionary prose, normalization.

#### TASK-020 - openapi.yaml v1 part 1: components and auth group

- Phase / gate: Phase 1 authoring / freeze at G2. Epic / features: EPIC-05 / C1 (`MASTER:107`). Module: contracts.
- Depends on: TASK-008 (FR wording), TASK-017 (schema shapes feeding payload fields).
- Size: S [INF] - part 1 of the contract; the full 50-endpoint inventory (`C03:77`) is split across TASK-020..022, because one card cannot author all of it in one session (fixes the 17:L sizing violation at its root).
- Owner / reviewer: contract owner (`@cikeyz`, `C04:238`; `[PROPOSED: Ortiz per 17:494]`); second reviewer always (M-CARE or M-RENT lead, `CONTRIB:83-85`).
- Goal: `contracts/openapi.yaml` opened with info/servers, the RFC 9457 error model and frozen code enum, the session-auth security scheme (argon2id p=1, `C03` sec 4.2), pagination/identifier/money components (`C03` sec 4.3-4.6), and the auth endpoint group - transcribed from `C03`'s inventory, not invented.
- Requirement / invariant refs: FR-008 [CANDIDATE], FR-024 idempotency half [CANDIDATE]; NFR-IDEM-002; BR-AUTH survivors; A-labels untouched.
- Read first: 1. `C03` sec 1 (authority chain, what the contract covers), sec 2.2 (surviving inventory), sec 4 (cross-cutting mechanics), sec 6 (open decisions - stop if one blocks a component you must write), sec 7 (acceptance). 2. `C08` sec 1.2 (what must NOT reappear: service auth, seq, stale codes). 3. `CONTRIB:91-96` (contract kept whole, additive rules). 4. `AGENTS:33-35` (rank 4) + Before-Implement step 4 (`AGENTS:62-64`; contract changes are dedicated PRs).
- Affected: create `contracts/openapi.yaml`; modify `contracts/README.md` status.
- Constraints: the internal HTTP API's version prefix `/v1` is additive only, never rename/remove/retype (`16-dev-standards-dod.md:74`); no endpoint outside `C03` sec 2.2; every `C03` sec 6 open decision that this part touches is a stop, not a guess; one writer on `contracts/`; drift check comes later (TASK-025), not here.
- Acceptance checks: 1. YAML parses; OpenAPI lint runs (tool is `[TO-FILL-AT-SCAFFOLD]`, `16-dev-standards-dod.md:232` - if no tool is picked yet, `yamllint`-style parse check plus manual read-back, stated honestly in the report). 2. Error model contains the full code enum from `C03` sec 4.1 (walk). 3. Security scheme documents sessions + argon2id p=1, not the stale p=2/4 (`C07` A-06, `C02:240`). 4. Endpoint count in this part matches the `C03` inventory rows transcribed (count printed). 5. Grep for retired wire semantics: `nonce`, `STALE_REJECTED`, `DUPLICATE_IGNORED` return zero in the YAML (`C08:52`).
- Evidence to capture: `docs/07-testing/evidence/<date>-TASK-020/openapi-lint.txt`, `endpoint-count.txt`, grep output.
- Defects / conflicts absorbed: A-06 applied (p=1); G-04 in part: branch-A H-rows are already disposed by `C03` sec 5.4 - do not re-adjudicate here; C03 sec 6 open decisions carried with owner.
- Out of scope: Zod (TASK-023/024), remaining endpoint groups (TASK-021/022), freeze (TASK-051), drift script (TASK-025), any event catalog (retired with EPIC-11).

## 6. Beyond TASK-020

### 6.1 What "done" means for this set

TASK-001..020 do not close G1 and do not close G2. G1 needs TASK-005..036; G2 needs G1 plus TASK-037..051 (with Zod/drift from TASK-023..025). The queue below assigns every remaining Phase 1 and Phase 2 card an ID now, so no deliverable sits at `[TASK ID PENDING]` (the R-08 fix). Queue IDs are assignment order; the Phase column controls when they run (`17:99` rule kept).

### 6.2 Phase 1 remainder queue (all S; G1 exit depends on these)

| ID | Card | Folder | Depends | Gate | Notes |
|---|---|---|---|---|---|
| TASK-021 | openapi v1 part 2: rental/billing resource groups | `contracts/` | 020 | G1/G2 | transcribe `C03` sec 2.2 rows for spaces, tenancy, billing, statements, payments |
| TASK-022 | openapi v1 part 3: care surface + internal ops | `contracts/` | 021 | G1/G2 | BLOCKED until `C03:187` (M2 HTTP surface has no inventory) is answered - `C03` sec 6 open decision; if still open at G1, this card defers with owner and G2 impact recorded |
| TASK-023 | Zod mirror part 1: common, auth, spaces, tenancy | `contracts/zod/` | 021 | G2 | `16-dev-standards-dod.md:71` file split |
| TASK-024 | Zod mirror part 2: billing, payments, statements, ops | `contracts/zod/` | 023 | G2 | same |
| TASK-025 | `scripts/check-contract-drift.ts` (4 assertions) | `scripts/` | 024 | G2 | `16-dev-standards-dod.md:73` |
| TASK-026 | ARCH-A1: C4 L1/L2 deployment diagrams | `docs/03-architecture/` | 008 | G1 | content from `C06` sec 2-5 |
| TASK-027 | ARCH-A2: ADR set v2 | `docs/decisions/` | 004 | G1 | content from `C06` sec 6 + sec 8 register |
| TASK-028 | ARCH-A3: security + privacy doc | `docs/03-architecture/` | 026 (folder lock) | G1 | content from `C06` sec 7; argon2id p=1 |
| TASK-029 | T1: test plan | `docs/07-testing/` | 008, 009 | G1 | `C07` G-13: annotate provenance per sub-item |
| TASK-030 | T2: UAT scripts | `docs/07-testing/` | 029 | G1 | 10-15 scenarios, `MASTER:125` |
| TASK-031 | T3: evidence convention | `docs/07-testing/` | 029 | G1 | path is already `docs/07-testing/evidence/` (`AGENTS:135`) |
| TASK-032 | O1: deployment + runbook | `docs/08-operations/` | 014 | G1 | content from `C06` sec 5 + `16-DevOps` fused deltas |
| TASK-033 | D3: normalization document | `docs/02-data/` | 018 | G1 | verify and amend `docs/02-data/normalization.md` (landed as v0.1 in `fd147b4`; never recreate); light pass at G1, deepened before defense (`17:456` pattern) |
| TASK-034 | D8: IM Module 7 mapping note (fused rewrite) | `docs/02-data/` | 026 | G1 | [INF] the branch-A text answers "why not one shared DB" for two systems; fusion makes that the design, so the note must be re-authored, not inherited |
| TASK-035 | P6: minutes + status templates | `docs/00-pm/` | 016 | G1 | `MASTER:80` |
| TASK-036 | G1 freeze pass: MoSCoW 60% ceiling, Won't list, scope freeze PR, rtm-check coverage report (extended with the `C08` BR/INV counts) | `docs/01-requirements/` + evidence | 007-035 as landed | G1 exit | may split into two cards if one session overruns [INF]; gate pack for G1 |

### 6.3 Phase 2 queue (all S; runs after G1; G2 exit depends on these)

| ID | Card | Folder | Depends | Notes |
|---|---|---|---|---|
| TASK-037 | migration 001 `btree_gist` only | `db/migrations/` | 036 | EXCLUDE stays out of 001 (V1-01, `C07:58`); one statement (`06-DATA:98`) |
| TASK-038 | migration 002 hierarchy | `db/migrations/` | 037 | `C02:186`; 002+003 budget = 2 sessions (`06-DATA:506`) |
| TASK-039 | migration 003 tenancy ranges + all EXCLUDEs | `db/migrations/` | 038 | probe asserts DB exclusion + zero partial rows; the HTTP 409 is asserted by the route card later (R-15 fix) |
| TASK-040 | migration 004 billing part 1 (tables) | `db/migrations/` | 039 | 004 budget = 2-3 sessions (`06-DATA:507`) -> split; cycle UQ = `property_id + period_start` (V1-02) |
| TASK-041 | migration 004 part 2 (views, UQ probes, settlement) | `db/migrations/` | 040 | balances are views, never stored |
| TASK-042 | migration 005 sessions + notifications outbox | `db/migrations/` | 037 | stored statuses `pending/sent/failed/dead` (V1-03, `C02:238`); rate-limit tables deferred with owner (`06-DATA:242`) |
| TASK-043 | migration 006 audit | `db/migrations/` | 042 (folder lock) | trigger raises on UPDATE/DELETE |
| TASK-044 | care migrations 007-008 (assets, inspection) | `db/migrations/` | 043 + `C01` adoption flags cleared | [INF] shapes per `C02:249-259`, pending `C01` |
| TASK-045 | care migrations 009-010 (damage, maintenance) | `db/migrations/` | 044 | [INF] same |
| TASK-046 | `seed_unit1205` | `db/seeds/` | 041, 045 | counts + money per `C02:407-412`; seeds budget = 2 sessions (`06-DATA:508`) |
| TASK-047 | `seed_demo_sec13` | `db/seeds/` | 046 | care story rows included (fused demo) |
| TASK-048 | golden `contracts/examples/1205-split.json` | `contracts/examples/` | 047 | separate card: different folder from seeds |
| TASK-049 | `db:verify` pack: Q1-Q6 plus fused care checks | `db/verify/` | 048 | expected results per `C02` sec 6; verify budget 1-2 sessions, split allowed (`06-DATA:509`) |
| TASK-050 | clean-PG16 end-to-end evidence run + down-chain rehearsal on a scratch clone | `db/` + evidence | 049 | 1 session (`06-DATA:510`); never down-migrate local truth or Neon main (`06-DATA:487`) |
| TASK-051 | G2 freeze pack: contract freeze PR (both module reviewers, version bump), drift + lint green, gate-pack index | `contracts/` + evidence | 025, 050 | G2 exit; replaces branch-A "stub running" (`MASTER:247` wording) with "drift green" |

### 6.4 Gate-impact statement (the R-08 fix, stated plainly)

- G1 exit requires: TASK-005..016 (PM + access), 007..012 (requirements), 017..019 (data docs), 020..025 (contract authored; Zod + drift may land at G2 per catalog phase), 026..035 (architecture, QA, ops, D3/D8), 036 (freeze pass). Missing any one = G1 not passable; each has an ID above.
- G2 exit requires: G1 plus TASK-037..051 (data build evidence + contract freeze).
- G3-G5 cards (flow tests, module builds, rehearsals, defense packs) are assigned IDs when EPIC-07/09/10/12 reach Ready at G2, exactly as `17:626-638` deferred its Phase 3 queue; they are listed for orientation next.

### 6.5 Phase 3 orientation (no IDs yet; ordered by dependency)

| Slice | Features | Gate dependency |
|---|---|---|
| Auth + session routes | B1-API-01, B1-AUTH-01..03 | G2 frozen contract; argon2id p=1 |
| Spaces CRUD + occupancy | B1-API-02, B1-WEB-04 | same; capacity completes INV-OCC-001/004 |
| Tenancy assign/transfer/close | B1-API-03, B1-WEB-05 | same; OQ8 lock order ruled at TASK-017 |
| Billing core (remainder, five methods, run tx) | B1-BILL-02..06, B1-API-04 | same; migrations 004 landed |
| Statements, payments, history | B1-API-05..07, B1-WEB-07..09 | same |
| Seam functions + internal flow tests (replaces B3-CT) | `C04` sec 2.6 + EPIC-07 flow suite | G2; A5 outcomes per `C08:88` |
| Web shell + pages | B1-WEB-01..13 | contract Zod + generated types |
| Care module build | B2-* by Group 5 | G2 + `C03:187` care surface answered + EG-02 Group 5 planning |
| Rate-limit backing tables | B1-DB-07 remainder | deferred row (`06-DATA:242`) |
| Rehearsals M-1..M-7, G3/G4/G5 packs | EPIC-12 | `15-Testing-Plan.md:23,27-28` |

## 7. Gate mapping G0-G5 (fused topology)

Master plan gates remain authoritative (`MASTER:229-261`); `17-SCHED`'s own G0-G4 numbering stays a sub-criterion set exactly as `11-WBS:315-322` mapped it, because `13-defect-register.md:197` (SCH-01) rules the two schemes incompatible and the master wins (`17:52`). Fused adjustments are marked FUSED.

| Gate | Exit criteria (master + FUSED) | Branch-A content removed | Evidence home |
|---|---|---|---|
| G0 (`MASTER:229`) | Oct 10 re-presentation successful; deck carries Lintel + single-schema story + repo status + doc baseline; minutes capture verbatim answers (`C10` sec 3-4). FUSED: the two-system slides and REST mechanics are dropped (`C10:14`); the "merge-confirm unblocks scaffold" sub-criterion of `17-SCHED:23` is already satisfied (merge confirmed `MASTER:14` area; scaffold built `MASTER:363`). | Group 5 contract-proposal send, stub trigger discussion (`17-SCHED:31`) - no peer to notify. | `docs/presentations/` PDF + minutes; `docs/07-testing/evidence/<date>-TASK-004/` |
| G1 (`MASTER:238-242`) | P1-P6, Q1-Q3, DATA-D1-D4, D7-D8, C1-C4, A1-A3, T1-T2(+T3), O1 complete in the repo docs; MoSCoW 60% ceiling + Won't list written; ERD + dictionary reviewed line by line; scope frozen (change log only). FUSED: C1-C4 are the internal contract authored from `C03` (no Group-5 countersignature; both module owners review); D7 is the internal flow doc; D8 rewritten per TASK-034; freeze pass = TASK-036. | "Group 5 entity list + damage flow confirmed by Group 5 (OQ-F)" as a separate external artifact (`11-WBS:318`): care requirements now live in `C08`/`C05` and sign off through TASK-015's RACI. | rtm-check coverage output + freeze PR |
| G2 (`MASTER:244-247`) | Migrations + seeds + verify applied on clean PG16 with output captured; contracts frozen. FUSED: freeze = dedicated PR, both module reviewers, version bump (`CONTRIB:83-85`); drift check green; gate pack = TASK-051. Branch-A "C2 Zod schemas + stub running" (`MASTER:247`) becomes "Zod mirror + drift green" - no stub exists (sec 3.2). Sub-criteria: 17-SCHED "contract freeze pre-API-merge" maps here (no route code before freeze); 17-SCHED "billing golden" (`17-SCHED:17`) is the byte-identical money gate inside this pack. | Stub standing, live-switch readiness, 3 staging events (`11-WBS:319`). | migrate/seed/verify logs, freeze sign-off, lint + drift outputs |
| G3 (`MASTER:253-255`) | Cross-module flows proven with evidence; RTM coverage reported; bugs triaged; demo seeds stable. FUSED: "integration proven" = the A5 chain (tenancy close -> inspection row -> comparison -> verified charge -> final statement -> restriction -> clearance) runs green inside one app with one-tx proofs; idempotency/stale semantics proven as API behavior (`C08:73-74`). Data freeze holds: schema change = new migration + full re-run (`17-SCHED:23`). | B3-CT green against stub, B3-LIVE done or stub-certified (`11-WBS:320`). | flow-suite outputs under `docs/07-testing/evidence/` |
| G4 (`MASTER:253`) | Demo freeze: rehearsals M-1..M-7 green, exit items 1-8 (`15-Testing-Plan.md:27-28`) plus merged additions 9-13 (`16-dev-standards-dod.md:345`), zero open S1/S2, two consecutive clean rehearsals. FUSED: the network-off drill needs only static dist + local PG (no stub double, `17-SCHED:23` P6 wording adjusted); post-freeze changes invalidate exit items 1-5 until full re-run (`15-Testing-Plan.md:29` item 7). | Group-5-stub rehearsal dependency (`11-WBS:321`). | rehearsal logs, exit-item evidence manifest |
| G5 (`MASTER:257-259`) | Submission: O2 user manual, X2 defense deck + demo script, release tag `v1.0`, final memory/board updates, evidence pack in one folder. FUSED: placeholder sweep before the tag - grep both `[BRAND-NAME]` and `[BRAND]` returns zero in repo copy (`C07` BR3-08); evidence root is `docs/07-testing/evidence/`. | - | tag + evidence manifest + workspace memory updates |

Cut rule unchanged: cut scope, never gates; history screen first (`17-SCHED:3`, `MASTER:261`). Post-freeze change rule unchanged (`17-SCHED:23`).

## 8. Agent handoff rules (kept, with fused repo paths)

### 8.1 One task per session

Inherited from `17:642-647` unchanged: a session takes exactly one TASK card; no bundling; the session starts with the read-first list in order; if the card cannot finish in one session it was mis-sized - split it first into a follow-up card with the remaining acceptance checks and report `SIZE ACTUAL: M` so the plan learns; a second task blocked inside the same folder waits for the first merge (one writer per folder, `17-SCHED:7`).

### 8.2 Ownership and file locks (fused paths)

- One writer per file, one writer per folder at a time (`17-SCHED:7`, `CONTRIB:30`, `CONTRIB:40-46`). The folder-to-writer matrix is `C04:231-240`, ratifiable at TASK-015; until then CODEOWNERS routes docs layers to Carl (`CONTRIB:45-46`).
- Folder map for cards: `db/migrations/`, `db/seeds/`, `db/verify/`, `contracts/` (+ `zod/`, `examples/`), `app/rent/`, `app/care/`, `app/core/`, `scripts/`, `docs/<layer>/`, `.github/`, repo root. Historical sources `DBMS/Project/01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, `03-Joint-Concept/` are read-only, never edited (`CONTRIB:36`).
- Seam PRs (the three `C04` sec 2.6 functions) get one reviewer from each module (`CONTRIB:44-45`); contract PRs get a second reviewer (`AGENTS:152`); no self-approval ever (`CONTRIB:82`).
- Review is adversarial: command run plus observed result, or a source read-back. "Looks fine" is not sign-off (`17-SCHED:7`).

### 8.3 Stop on ambiguity

Inherited from `17:655-668`, registers updated to the consolidation set. Stop and return BLOCKED, without guessing, when:

1. The card touches a row still OPEN in a live register: `C07` OPEN rows; `C08` sec 6 (C1, C3-C6, OQ4/5/6/8, RQ-06/07, FR-025, gap INVs); `C02` sec 9 disagreements and sec 10 `C01-FLAG`s; `C03` sec 6 open decisions; `C11` sec 6 to-decide; `C06` sec 9 follow-ups. Branch-A registers (F1-F19 `06-DATA:457-477`, OQ1-OQ8 `13-defect-register.md:226-233`, RQ-01..18 `04-REQ:456-476`, DM rows `13-defect-register.md:85-112`, CONFLICT-C1..C13 `V2-08:243-257`) apply only where `C07`/`C08` have not disposed them - the `C07` disposition wins (`C07:9`).
2. Two sources disagree and the card names no winner. Precedence for repo artifacts: the repo constitution ladder, `AGENTS:24-47` (prof/rubric > accepted ADRs > PRD/RTM > frozen contract > applied DDL + golden > dictionary > security > runbook > code > presentations). For planning docs: `V2-02:161-176` with the D9=B decision (`MASTER:361`) above all branch-A two-app analyses.
3. The task would need a schema, contract, or cross-module behavior change outside its card: propose a new task, do not improvise (`AGENTS` Before-Implement 4, `17:661`).
4. The acceptance cannot be observed with available tooling: say so before building (`17:662`).
5. A prof answer is required: record the exact question, never default silently (`MASTER:305-311`, `C10` sec 6).
6. The task would edit a historical source folder or an original proposal: originals stay untouched (`CONTRIB:36`, `MASTER:187`).

Two-strike rule and no-fabrication rule inherited unchanged (`CLAUDE` workspace contract via `17:666-668`; `MASTER:269`).

### 8.4 No scope creep

Inherited from `17:670-676`: the Affected list is exhaustive; extra ideas become one-line proposals in the report; acceptance checks are never added or silently relaxed; scope changes route through `docs/00-pm/change-log.md` after G1 (swap rule, `MASTER:79`); test edits are scope and post-freeze changes invalidate the exit set (`17-SCHED:23`); defects found outside the card are logged as carried, not fixed.

### 8.5 Report format (kept)

Inherited from `17:680-696`, field-for-field, with paths updated:

```
TASK: TASK-NNN
STATUS: DONE | DONE-WITH-CAVEAT | BLOCKED
ARTIFACTS: <paths created/modified, one per line>
COMMANDS: <exact commands run>
OBSERVED: <what the output actually showed; key lines, not summaries>
EVIDENCE: <docs/07-testing/evidence/<YYYY-MM-DD>-<TASK-ID>/ paths>
RTM: <requirement IDs and status transitions made, or "none">
DEFECTS: <register IDs closed, raised, or carried, with one-line reason>
BLOCKERS: <decision ID + owner + gate, or "none">
SIZE ACTUAL: S | M | L (planned: S)
NEXT: <recommended next TASK ID or the dependency that must clear first>
```

Rules kept: exit code 0 is not evidence (`MASTER:299`); OBSERVED carries output content; DONE-WITH-CAVEAT names the caveat and gate; BLOCKED names decision ID + owner. SIZE ACTUAL: M or L on a planned-S card triggers a split proposal in the same report.

### 8.6 Verification levels (kept)

Inherited from `17:698-706`: "applied and inspected" (docs/schema reads), "ran it and checked the output content" (scripts, probes, tests - the level `MASTER:299` requires), "ran it, output not verifiable" only with a named follow-up. No capability, flag, path, or parameter claimed without probing it (`AGENTS` Prohibited 12).

### 8.7 One merge gate per PR (the R-04 fix)

Branch-A published two different gates (five PR checks in the constitution draft vs a four-command synthesis, `V2-agentic-review.md:24`). Until the repo DoD absorbs this list verbatim (follow-up inside TASK-005's constitution check or the G1 pass), the working list is:

| PR type | Gate (all must show captured output) |
|---|---|
| every PR | `bun install --frozen-lockfile`; `tsc --noEmit`; `bunx vitest run`; dual-run grep `from ["']bun:` and `Bun\.` returns nothing (`16-dev-standards-dod.md:240`, commands C1/C7/C9/C19) |
| + schema or seed PR | migrations apply on clean PG16, `db:verify` green, seeds reproduce golden numbers (`06-DATA:481-496`) |
| + contract PR | `check-contract-drift.ts` four assertions green; OpenAPI lint zero errors (`16-dev-standards-dod.md:232-233`) |
| + requirement PR | `scripts/rtm-check.mjs` green with counts printed (`04-REQ:424-428`) |
| + evidence-producing PR | observed output pasted in the PR (`CONTRIB:100-104`) |

Marked: the union itself is `[INF: synthesis adopted here from `16-dev-standards-dod.md:240` (labeled Inference there) plus the five-check list reported at `C07:99`; promote to `[LOCKED]` at the G1 constitution ratification].` Repo DoD `AGENTS:143-154` already covers the same ground at a higher level; where the two differ, `AGENTS` wins and this table is the per-PR routing detail.

## 9. Task completion: RTM, change log, and workspace duties (kept)

Inherited from `17:708-757` with fused paths:

- Same-commit rule: a completed task updates `docs/01-requirements/rtm.md` in the same commit as the change (`04-REQ:417`, `AGENTS:145`); the RTM never edits requirement text - the PRD wins (`AGENTS:30-32`); IDs never change (`04-REQ:76`).
- Status vocabulary: Draft -> Approved -> In progress -> Implemented -> Verified, plus Cut and Superseded (`04-REQ:179`); Board `Done` is Implemented, gate re-check is Verified (`17:726`).
- Test IDs: aliases stay until RQ-11 at G2; cards use `[TC PLACEHOLDER]` (`04-REQ:468`).
- Coverage reports: `scripts/rtm-check.mjs` re-run and saved at G1/G2/G4 with counts by script (`04-REQ:426`).
- Delivery record vs change log: task completion touches PR + evidence + RTM + board, never the change log; baseline changes write a `docs/00-pm/change-log.md` row before the baseline edits (`MASTER:79`, `MASTER:287` RK7). After G1 scope is frozen; after G2 contract edits are dedicated PRs (`CONTRIB:83-85`); after G4 only demo-critical fixes (`17-SCHED:23`).
- Workspace-side duty, every session, same turn (`AGENTS:139-141`): update `DBMS/MEMORY.md` (Resume Point), append one line to `DBMS/JOURNAL.md`, and update `KANBAN.html` when a deliverable status changes - excluded only while the swarm write fence holds; the first post-swarm session performs the pending updates.

## 10. Open items this file does not resolve

- C01 (`C01-fused-schema.md`) not on disk at write time: TASK-001/018/044/045 carry `C01` dependency flags; verify the file exists before trusting those refs.
- Stale `C07:7` target-map flag (sec 0.2): RESOLVED by the 2026-10-02 fix-wave rebuild of `C07:7-9` (actual filenames plus the routing note). No coordinator action left; cross-cite C07 by row ID (for example K-11, G-15..G-18), not by line number.
- Care-module HTTP surface has no inventory (`C03:187`): blocks TASK-022 and the care build slice.
- Care table columns do not exist yet (`C04:107`): TASK-018 flags them; TASK-044/045 cannot start before `C01` + `C02` care DDL adoption.
- EG-02: no Group 5 planning docs; EPIC-10 sizes all `[INF]` (`13-defect-register.md:207-208`).
- Effort estimates: no estimate file exists anywhere; S ratings rest on the cited session budgets plus `[INF]` (`11-WBS:21`).
- D6 / OQ-A course deadline and rubric: calendar anchoring of Phases 1-5 stays pending; this plan is dependency-ordered (`MASTER:261`).
- CI workflow: no pipeline file exists (`C07` V1-09, `C07` G-09); gate table sec 8.7 runs manually until S15 lands.
- CODEOWNERS module slots fill after TASK-015 (`C04:225`); TASK-005 leaves a `[PENDING RACI]` note if the RACI is not in yet.
- G3-G5 card IDs: assigned when EPIC-07/09/10/12 reach Ready (sec 6.5).

## 11. Verification log for this pass

- Read in full this pass: `17` (779 lines), `11-WBS` (383), `16-dev-standards-dod` (430), `V2-agentic-review` (55), `C07` (223 lines at read time; 247 lines / 169 rows after the 2026-10-03 registration pass), repo `AGENTS.md` (172), repo `CONTRIBUTING.md` (137), `17-SCHED` (43).
- Read in targeted ranges: `MASTER` `:59-155`, `:227-364`; `06-DATA` `:478-533`; `04-REQ` cited lines re-probed (`:269`, `:281`, `:293`, `:303`, `:316`, `:335-360`, `:369`, `:377-396`, `:417`, `:424-435`, `:468`, `:472`); `C02` headings + `:238-240`, `:407-412`, `:575-611`, `:642-655`, `:709-722`; `C03` headings + `:156-191`, `:480`; `C04` `:38-84`, `:204-278`; `C05`/`C06`/`C11` headings; `C08` `:34-113`, `:342-374`; `C10` `:8-107`; repo `README.md`, `docs/README.md`, `contracts/README.md`, `db/README.md`.
- Probes run (PowerShell, 2026-10-03): directory listing of the consolidation folder (files + sizes, sec 0.2); recursive listing of `DBMS/Project/04-Joint-Project` (fused tree: `.github/`, `contracts/`, `db/`, `docs/` with 12 layer folders, root governance files; no `app/`, `scripts/`, or `rentrack/`/`dormcare/`); `Select-String` over repo `AGENTS.md` + `CONTRIBUTING.md` for `argon2|p=2/4|merge gate|db:verify|rtm-check|drift` (one hit, `AGENTS:149`; no stale argon2id parameters in repo files); `git` state read via `C10:12` (2 commits, 29 files, no remote) - not re-run by this agent.
- Counts claimed by other files and adopted here, not recomputed: 08 = 143 BR / 108 INV-flagged, 09 = 28 INV / 422 lines (`C08:368` script check); `C03` inventory = 50 surviving endpoints (`C03:77`); epic count in sec 3.1 = 12 rows including one RETIRED (counted by eye over a 12-row table; script-check before quoting as computed).
- Line-count claims inherited from `17:773` were re-verified only for files re-read this pass (listed above); other `17` line counts were not re-checked.
- Not verified this pass: `C01` contents (file absent); `C05`/`C06`/`C11` body text (headings only - cards cite them as read-first targets for the executing agent, not as facts consumed here); branch-A source-document line numbers quoted inside blueprint files (executing agents must re-verify against live files before quoting); DORMCARE proposal primary text.
- No file other than this one was written. No source file, repo file, memory file, JOURNAL, or KANBAN was edited.

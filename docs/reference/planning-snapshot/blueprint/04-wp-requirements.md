# WP-04 - Requirements Work Packages (Q1, Q2, Q3) for the Merged RENTRACK + DORMCARE Project

Status: DRAFT for Carl's review. Date: 2026-10-02.
Baseline of record: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (v1.0 DRAFT). Q1-Q3 are defined at master plan lines 86-88; requirement ID rules at line 211; Phase 1 placement at lines 238-241; repo doc paths at lines 163-183.
Write scope: this file only. Everything else was read-only.

## 0. Reading key and conventions

- `[S]` = source-backed statement; a `path:line` citation follows.
- `[D]` = draft placeholder authored in this work package (proposed structure, IDs, candidate wording). Not approved; must survive the Q1/Q2/Q3 review passes before use.
- `[D-src]` = draft placeholder derived from a cited source (the source supports the idea; the merged wording does not exist yet).
- `[X]` = not found in any source read; treat as an open input, never as a fact.
- IDs proposed here (`FR-NNN`, `NFR-<QUALITY>-NNN`, `UC-NN`, `TC-NNN`) freeze only at gate G1 (master plan line 238).
- Formatting: plain hyphens, ASCII, no emoji. Global workspace rule; also master plan 5.6 lines 217-221.

## 1. Source scan: what exists, what does not

### 1.1 Sources read for this work package

| Source | Lines read | What it supplied |
|---|---|---|
| `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` | 1-335 | Q1-Q3 definitions (86-88), ID scheme (211), frozen facts (30-34), phases (229-261), open questions (303-311) |
| `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` | 1-53 | FR1-FR8 (26-33), A1-A6 (48-53), goals (15-22), users (11-13), non-goals (42-44), NFR bullets (36-40) |
| `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` | 1-32 | 4 integration endpoints (13-19), guards (23-27), flows (31-32), boundary (5) |
| `DBMS/Project/01-RENTRACK-Group4/07-Decisions.md` | 1-16 | locked stack (7-11), merge still-open line (15) |
| `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` | 1-168 | entity columns/constraints (29-160), statuses (19), OQ1-OQ8 (168), tenancy model (53), conflict (164) |
| `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` | 1-29 | test names U-*/API-*/Q1-Q6 (11-19), exit criteria (29) |
| `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` | 1-39 | contract proposal detail (11-19), stub (21-23), live switch (25-27), fence (29-35), escalation (37-39) |
| `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` | 1-37 | graded entity list (11-18), integrity rules (20-27) |
| `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` | 1-286 | settings/problem (13-19), DORMCARE flows (122-180), integration (182-200), automation (202-213), entities (215-234), scope/non-goals (236-270), demo (276-278) |
| `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` | 1-197 | workflow (53-71), classification dupes (75-102), move-in/out (105-119), recurring (123-137), preventive (141-148), 14 entities (152-169), scope/limits (173-193) |
| `DBMS/Course-Materials/IM/MDs/08_Module-8_Use-Case-Diagram-in-DBMS.md` | 1-143 | final project (86-92), rubric (122-126), learning objectives (9-14), DB tie (5), tools (43) |

### 1.2 Not-found register [X]

- No use case document, use case diagram, RTM, or traceability file exists anywhere under `DBMS/`. A recursive search for `*use-case*`, `*usecase*`, `*use_case*`, `*RTM*`, `*trace*` returned exactly one file: `DBMS/Course-Materials/IM/MDs/08_Module-8_Use-Case-Diagram-in-DBMS.md`.
- No `FR-NNN`, `NFR-*`, `TC-NNN`, or `UC-NN` identifiers exist in any of the three project source folders. A regex scan of `DBMS/Project/01-RENTRACK-Group4/*.md`, `DBMS/Project/02-DORMCARE-Group5/*.md`, `DBMS/Project/03-Joint-Concept/*.md` for `FR-[0-9]`, `NFR-`, `TC-[0-9]`, `UC-[0-9]` returned no matches. Existing IDs are unprefixed: `FR1`-`FR8` (`01-PRD.md:26-33`); test names are prose (`U-A1`, `API-MO-1`, `Q1a`, `Q2`, `15-Testing-Plan.md:11,15,19`).
- DORMCARE has no requirement IDs, no FR list, and no acceptance criteria. Its proposal carries flows, entities, scope, and limitations only.
- No persona section exists in the DORMCARE proposal; roles appear only inside flow bullets ("tenant or landlord", "landlord or authorized staff", `Group-5-DORMCARE-Proposal.md:67-71`).
- No quantitative NFR targets (latency, uptime, load, page budgets) exist in any source read.
- No formal project spec or rubric is on file beyond the IM module; the master plan itself flags this (line 25).
- The IM Module 8 rubric (`08_Module-8...:122-126`) is attached to Assessment 3, a case study that analyzes an existing diagram (lines 118-120). The IM does not state that this rubric governs the final project (lines 86-92). The master plan (line 25) applies it to the final project. Conflict flagged for D6 (master plan line 53).
- No merged PRD, use cases, or RTM file exists; `docs/01-requirements/` is a planned path only (master plan line 171). The repo itself does not exist yet (D1-D3 pending, master plan lines 48-50).

### 1.3 Source conflicts already visible (must be resolved in the Q1 pass)

1. `expected move-out` is required by `01-PRD.md:27` and `...Concept.md:60`, but the data dictionary explicitly removed it: `09-Data-Dictionary.md:164` says "tenancy (cancelled + closed_at, no reserved/expected_move_out)". FR-002 wording depends on the resolution.
2. Damage workflow first stage: the proposal shows `(DORMCARE) -> (VERIFIED) -> (FOR REPAIR) -> (REPAIRED) -> (CLOSED)` (`Group-5-DORMCARE-Proposal.md:58`) and even records the oddity in its own figure note ("The initial stage is labeled with the system name 'DORMCARE' rather than 'Reported' or 'Submitted'", line 65). The joint concept uses `REPORTED -> ...` (`...Concept.md:139`). Master plan line 34 flags this. Merged doc uses REPORTED.
3. DORMCARE slides 6 and 7 duplicate the damage classification table (`Group-5-DORMCARE-Proposal.md:75-87` and `:89-102`). Master plan line 34 flags this. Merged doc carries one classification section.
4. Status lines in `18-Merge-Readiness.md:9` and `07-Decisions.md:15` still say the merge is unconfirmed. Master plan line 26 calls this stale. The Q1 document control block should not repeat the stale claim.

## 2. Shared foundations (apply to Q1, Q2, Q3)

### 2.1 Output paths and artifacts [D, path basis master plan lines 163-183]

| Artifact | Path | Basis |
|---|---|---|
| Merged PRD + SRS-lite | `docs/01-requirements/prd.md` | master plan line 171 |
| Use cases (narratives) | `docs/01-requirements/use-cases.md` | master plan line 171 |
| Use case diagram source | `docs/01-requirements/use-case-diagram.drawio` | tool list IM Module 8 line 43; naming convention master plan 5.6 line 220 |
| Use case diagram render | `docs/01-requirements/use-case-diagram.svg` | render rule master plan 5.1 line 198 |
| RTM (live) | `docs/01-requirements/rtm.md` | master plan line 171 |
| Coverage evidence | `docs/01-requirements/evidence/rtm-coverage-<YYYY-MM-DD>.txt` | evidence convention master plan T3 line 126 |
| Checker script | `scripts/rtm-check.mjs` | repo scripts folder master plan line 183 |

### 2.2 Ownership and review [D]

- One writer per file (master plan operating model, line 268). Proposed: Q1 writer = Carl (Group 4) plus a Group 5 co-author for the DORMCARE block; Q2 writer = one named author with one diagram builder; Q3 = maintained by the Q1 writer.
- Review requirement: one Group 5 reviewer signs the DORMCARE block; one Group 4 reviewer signs the integration block. Basis: RACI P3 (master plan line 77), risk RK9 (line 288), OQ-F (line 310).
- Fallback if Group 5 is silent (mirrors `18-Merge-Readiness.md:37-39`): author the DORMCARE block from the proposal + joint concept, mark every entry "draft pending Group 5 sign-off", keep Group 4 signatures on RENTRACK and integration blocks.

### 2.3 Requirement ID scheme [D, conforming to master plan line 211]

1. Format: `FR-NNN` (3 digits, regex `^FR-\d{3}$`); `NFR-<QUALITY>-NNN` where QUALITY is one of SEC, COR, IDEM, INT, PRIV, USE, PERF, AVAIL, MAIN; `UC-NN`; `TC-NNN` with children `TC-NNN-n` (the parent requirement number is embedded, per master plan line 211).
2. Allocation: next free integer in merged-document order (RENTRACK block, then DORMCARE, then integration). No reserved ranges [D]. The Domain column in the RTM carries grouping; numbers stay monotonic because block ranges invite gaps and guessing.
3. Stability: never reused and never renumbered. A withdrawn requirement keeps its number, status Cut, and a reason. A replacement creates a new ID and the old row becomes Superseded by <new ID>. A split creates new IDs; the original records "parent of" in RTM notes. A merge keeps the surviving ID and supersedes the absorbed one in its own row.
4. Every FR/NFR has exactly one RTM row (Q3) and exactly one owner.
5. Rejected alternative [D]: fixed per-subsystem ID ranges. Rejected because the master plan mandates a flat stable sequence (line 211) and range overflow forces either gaps or renumbering.

### 2.4 The first 10 merged IDs, concretely

Statements for FR-001 to FR-008 are condensed, source-faithful restatements of RENTRACK FR1-FR8 [S]. Final merged wording is a Q1 editorial task [D]. FR-009 and FR-010 are draft placeholders [D-src]. This table is also the answer to "how existing RENTRACK FRs map into them": FR1 -> FR-001, ..., FR8 -> FR-008, 1:1.

| Merged ID | Domain | Merged requirement (status) | Maps from | Source |
|---|---|---|---|---|
| FR-001 | RENTRACK | Spaces: CRUD Property, Unit, Room, BedSpace with capacity per room/space. [S, wording D] | RENTRACK FR1 | `01-PRD.md:26` |
| FR-002 | RENTRACK | Tenancy: assign tenant to unit/room/bed with move-in, expected move-out, rate, deposit, status; close old row on transfer, never UPDATE history in place. [S, wording D; see conflict 1.3.1] | RENTRACK FR2 | `01-PRD.md:27` |
| FR-003 | RENTRACK | Rent: generate per active tenancy on billing date; multiple payments per bill; carried balances; transaction reference UNIQUE. [S, wording D] | RENTRACK FR3 | `01-PRD.md:28` |
| FR-004 | RENTRACK | Allocation: 3 scopes (unit/room/individual) x 5 methods (included/equal/room-based/occupancy-day/fixed); store rule_name + params per allocation row. [S, wording D] | RENTRACK FR4 | `01-PRD.md:29` |
| FR-005 | RENTRACK | Statements: per tenant per cycle, rent + each utility line with rule + previous balance = total due; balances derived by SUM, never typed. [S, wording D] | RENTRACK FR5 | `01-PRD.md:30` |
| FR-006 | RENTRACK | History: occupancy, billing, payment ledgers append-only. [S, wording D] | RENTRACK FR6 | `01-PRD.md:31` |
| FR-007 | RENTRACK | Integration umbrella: send inspection request on move-out; ingest verified charge to final statement; apply restriction/clearance to space availability; separate DBs, REST only. [S, wording D; split proposal in 2.5] | RENTRACK FR7 | `01-PRD.md:32` |
| FR-008 | RENTRACK | Auth: landlord/admin RBAC with per-property scope predicate; service auth for DORMCARE calls. [S, wording D] | RENTRACK FR8 | `01-PRD.md:33` |
| FR-009 | DORMCARE | Asset and condition records: register room-specific and shared assets (beds, cabinets, doors, windows, air conditioners, lights, outlets, refrigerators, tables, sinks); associate with unit, bedroom, or common area; store current and historical condition; keep repair/maintenance history without deleting records. [D-src] | No prior ID | `...Concept.md:128-133`; `Group-5-...Proposal.md:43-47` |
| FR-010 | DORMCARE | Damage reporting workflow: structured report (unit, room/common area, asset, issue category, description, date, optional photo); progression REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED; closed only after repair or authorized resolution. [D-src; stage name fixed per 1.3.2] | No prior ID | `...Concept.md:135-144`; `Group-5-...Proposal.md:53-71` |

### 2.5 Mapping skeleton continuation (FR-011 to FR-025) [D-src]

Candidate requirements, not approved text. Each will be authored, cited, and MoSCoW-rated in the Q1 pass.

| ID | Domain | Candidate requirement (placeholder) | Source anchors |
|---|---|---|---|
| FR-011 | DORMCARE | Damage classification: four values, Normal Wear, Existing Damage, Tenant-Caused Damage, Undetermined; tenant-caused is chargeable only after landlord/authorized verification. | `...Concept.md:147-154`; `Group-5-...Proposal.md:77-102` (dupe noted) |
| FR-012 | DORMCARE | Move-in baseline and move-out comparison: checklist by room/space and assigned assets; optional photos; baseline created at move-in; comparison at move-out; can identify which tenants occupied the space in the period. | `...Concept.md:156-164`; `Group-5-...Proposal.md:107-119` |
| FR-013 | DORMCARE | Recurring maintenance detection: same asset + issue category reported 3 or more times within 6 months flags the asset for landlord review (simple DB rule, not AI). | `...Concept.md:166-173`; `Group-5-...Proposal.md:123-137` |
| FR-014 | DORMCARE | Preventive maintenance: recurring schedules per landlord-managed asset; auto-generated upcoming tasks; overdue marking; completed records with next-due dates. | `...Concept.md:175-180`; `Group-5-...Proposal.md:141-148` |
| FR-015 | DORMCARE | Repairs: repair action and cost recorded against the damage report; repair history retained per asset. | `...Concept.md:143`; `Group-5-...Proposal.md:162,178` |
| FR-016 | DORMCARE | History and reporting: condition and repair history readable; basic dashboards and historical reports. | `...Concept.md:133`; `Group-5-...Proposal.md:181-182` |
| FR-017 | DORMCARE | Accounts and roles: landlord/admin accounts with basic role-based access. | `...Concept.md:241`; `Group-5-...Proposal.md:175` |
| FR-018 | DORMCARE | Verified charge production: landlord-verified chargeable damage becomes a verified charge sent to RENTRACK (amount, evidence, verification identity). | `...Concept.md:190-192`; `Group-5-...Proposal.md:117` |
| FR-019 | DORMCARE | Restriction and clearance decision: serious unresolved issue restricts the space; after repair and clearance the restriction lifts. | `...Concept.md:196-200`; `Group-5-...Proposal.md:168,180` |
| FR-020 | Integration | Inspection request (OUT): POST /v1/inspection-requests with tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, idempotencyKey; trigger is tenancy ending. | `05-API-Contract.md:13`; `18-Merge-Readiness.md:13` |
| FR-021 | Integration | Verified charge (IN): POST /v1/verified-charges appends exactly one Bill Item to the final statement; tenant-caused only; eventId and seq. | `05-API-Contract.md:17`; `18-Merge-Readiness.md:15` |
| FR-022 | Integration | Space restriction (IN): POST /v1/space-restrictions flips the space to RESTRICTED and blocks assignment with 409. | `05-API-Contract.md:18`; `18-Merge-Readiness.md:15` |
| FR-023 | Integration | Space clearance (IN): POST /v1/space-clearances returns the space to AVAILABLE. | `05-API-Contract.md:19`; `18-Merge-Readiness.md:15` |
| FR-024 | Integration | Guards: HMAC-SHA256 (timestamp + nonce + body), 5-minute skew, scopes, Idempotency-Key, inbox(event_id) dedup, last_seq ordering, stale 409, reconcile check. Classification as FR vs NFR-INT is open (RQ-10). | `05-API-Contract.md:23-27`; `18-Merge-Readiness.md:17` |
| FR-025 | RENTRACK | Candidate: overdue identification and reminder generation (outbox topic `reminder`). Scope confirmation needed (RQ-12). | `...Concept.md:207` item 14; `09-Data-Dictionary.md:150` |

Notes on FR-007: it stays as the RENTRACK-side umbrella. FR-020 to FR-023 are the event-level children; the RTM records "parent FR-007" in notes rather than inventing sub-ID syntax. A decision to instead keep FR-007 as the only integration row is RQ-03.

### 2.6 Entity-to-requirement cross-map (for RTM "entities affected") [D-src]

RENTRACK graded entities (16, `03-Data-Model.md:11-18`; infra excluded from the conceptual ERD per master plan line 199):

| Entity group | Entities | Primary FRs |
|---|---|---|
| Structure | Property, Unit, Room, Bed Space | FR-001 |
| People | Tenant, Tenancy, Rental Rate | FR-002, FR-008 |
| Billing | Billing Cycle, Bill, Bill Item | FR-003, FR-005 |
| Allocation | Utility Charge, Allocation Rule, Utility Allocation | FR-004, FR-005 |
| Money | Payment, Deposit/Settlement | FR-003, FR-005, FR-007, FR-018, FR-021 |
| History | Occupancy History | FR-006 |

DORMCARE entities (14, `Group-5-...Proposal.md:154-169`):

| Entity | FRs |
|---|---|
| Property Reference, Unit/Room Reference | Consumed as scalar refs by FR-020 (never copied, per `05-API-Contract.md:5` and `18-Merge-Readiness.md:31`) |
| Property Asset | FR-009 |
| Condition Record | FR-009, FR-012 |
| Damage Report | FR-010, FR-011 |
| Inspection | FR-012, FR-020 |
| Repair | FR-015 |
| Maintenance Schedule, Maintenance Task | FR-014 |
| Issue Category | FR-010, FR-011 (lookup) |
| Damage Classification | FR-011 (lookup) |
| Verified Charge | FR-018, FR-021 |
| Restriction/Clearance | FR-019, FR-022, FR-023 |
| Repair History | FR-015, FR-016 |

### 2.7 A1-A6 to requirement map [S labels + D mapping]

A-labels are established and referenced across `05`, `15`, `18`; keep them unchanged and add new AC IDs for DORMCARE and integration (RQ-04).

| Acceptance | Maps to FRs | Test anchors (existing names) | Source |
|---|---|---|---|
| A1 Unit 1205 split (1100/1400/500) | FR-004, FR-005 | U-A1, Q1a | `01-PRD.md:48`; `15-Testing-Plan.md:11,19` |
| A2 Statement 5550 trace | FR-005 (+ FR-003) | U-A2 | `01-PRD.md:49`; `15-Testing-Plan.md:11` |
| A3 Double run zero dupes | FR-003, FR-006 | U-DUP-1, U-DUP-2, Q3 | `01-PRD.md:50`; `15-Testing-Plan.md:11,19` |
| A4 Over-capacity and overlap rejected | FR-001, FR-002 | API-CAP-1..3, API-OVL-1..2, Q1b | `01-PRD.md:51`; `15-Testing-Plan.md:15,19` |
| A5 Move-out flow end to end | FR-007, FR-012, FR-018, FR-020, FR-021, FR-022, FR-023 | API-MO-1..3, API-RES-1..3, Q6 | `01-PRD.md:52`; `15-Testing-Plan.md:15,19` |
| A6 SUM(allocations) = charge total | FR-004 | U-ZVAR-1, Q2 | `01-PRD.md:53`; `15-Testing-Plan.md:11,19` |

DORMCARE-side acceptance candidates [D-src], to be authored in Q1:

| Candidate | Condition | Source |
|---|---|---|
| AC-D1 | All five workflow statuses reachable; closure blocked until repair or authorized resolution | `...Concept.md:143-144` |
| AC-D2 | All four classifications selectable and persisted | `...Concept.md:149-154` |
| AC-D3 | Move-in baseline exists before comparison; comparison output identifies differences; verified charge emitted when applicable | `...Concept.md:158-164` |
| AC-D4 | Flag fires at 3+ reports of same asset + category within 6 months; no flag below threshold | `...Concept.md:168` |
| AC-D5 | Task generated from schedule; overdue marked; next-due retained | `...Concept.md:177-180` |
| AC-D6 | Restricted space blocks assignment; clearance restores availability | `...Concept.md:196-200` |
| AC-I1..I4 | Integration event acceptance (one tx per ingest, duplicate replay DUPLICATE_IGNORED, stale 409, restriction 409 / clearance 201) | `05-API-Contract.md:23-27`; `15-Testing-Plan.md:15` |

### 2.8 Vocabulary [D]

- MoSCoW: Must / Should / Could / Won't; Must is capped at 60 percent of effort with the Won't list written explicitly (master plan D8, line 55).
- Status (closed set, used by Q3): Draft -> Approved -> In progress -> Implemented -> Verified, plus Cut and Superseded. MoSCoW is a scope decision; status is a delivery state; the two never substitute for each other.
- Test IDs: `TC-NNN-n` embeds the parent requirement number (master plan line 211); existing RENTRACK test names become legacy aliases (RQ-11).

### 2.9 Merged-document placement map

Where every source item lands. This doubles as the Q1 completeness checklist. Short references used in the table: `01-PRD.md` = `DBMS/Project/01-RENTRACK-Group4/01-PRD.md`; `...Concept.md` = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`; `Proposal` = `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`.

| Source item | Merged destination | Notes |
|---|---|---|
| RENTRACK FR1-FR8 (`01-PRD.md:26-33`) | prd.md 7.1, FR-001..FR-008 | 1:1 carry, editorial refinement only |
| RENTRACK A1-A6 (`01-PRD.md:48-53`) | prd.md 10.1, labels kept | Tests already reference the labels |
| RENTRACK objectives 1-6 (`01-PRD.md:15-22`) | prd.md 3 | Merge with DORMCARE purpose and automation list |
| RENTRACK NFR bullets (`01-PRD.md:36-40`) | prd.md 8 | Expanded into NFR IDs (3.5) |
| RENTRACK out-of-scope (`01-PRD.md:42-44`) | prd.md 4.2 | Combined with joint concept section 11 |
| Problem statement (`01-PRD.md:5-7`; `...Concept.md:17-19`) | prd.md 2 | One merged narrative |
| Users/roles (`01-PRD.md:11-13`) | prd.md 5 personas | Plus DORMCARE roles from proposal flows |
| DORMCARE assets/condition (`...Concept.md:128-133`) | prd.md 7.2, FR-009 | First DORMCARE ID |
| DORMCARE damage workflow (`...Concept.md:135-144`) | prd.md 7.2, FR-010 | Stage naming fixed |
| DORMCARE classification (`...Concept.md:147-154`) | prd.md 7.2, FR-011 | Dedupe proposal slides 6/7 |
| DORMCARE move-in/move-out (`...Concept.md:156-164`) | prd.md 7.2, FR-012 | Baseline ownership is D5 (master plan line 52) |
| DORMCARE recurring detection (`...Concept.md:166-173`) | prd.md 7.2, FR-013 | Threshold 3+ / 6 months survives verbatim |
| DORMCARE preventive (`...Concept.md:175-180`) | prd.md 7.2, FR-014 | Schedules and tasks |
| DORMCARE repairs/history/dashboards (`...Concept.md:143,133`; `Proposal:162,178-182`) | prd.md 7.2, FR-015, FR-016 | |
| DORMCARE accounts (`...Concept.md:241`) | prd.md 7.2, FR-017 | |
| DORMCARE verified charge production (`...Concept.md:190-192`) | prd.md 7.2, FR-018 | Producer side of FR-021 |
| DORMCARE restriction/clearance decision (`...Concept.md:196-200`) | prd.md 7.2, FR-019 | Producer side of FR-022/FR-023 |
| Integration endpoints (`05-API-Contract.md:13-19`) | prd.md 7.3, FR-020..FR-023 | Mirrors the 4 events in `18-Merge-Readiness.md:19` |
| Integration guards (`05-API-Contract.md:23-27`) | prd.md 7.3 FR-024 and 8 NFR-INT | Classification open (RQ-10) |
| Joint concept automation items 11-20 (`...Concept.md:204-213`) | prd.md 3 / 7 / 10 spans | Cross-check mapping: 11->FR-003, 12->FR-004, 13->FR-005, 14->FR-025, 15->FR-007/FR-020, 16->FR-014, 17->FR-013, 18->FR-019/FR-022, 19->FR-018/FR-021, 20->FR-006/FR-016 |
| Joint concept entities (`...Concept.md:215-234`) | prd.md 9 pointer + D1/D2 | Do not duplicate the data dictionary |
| Joint concept in-scope (`...Concept.md:238-252`) | prd.md 4.1 | Each line resolves to an FR or explicit Won't |
| Proposal in-scope (`Proposal:173-182`) | prd.md 4.1 | Same rule |
| Joint concept future items (`...Concept.md:254-261`) | prd.md 4.3 deferred | Not scheduled |
| Joint concept NOT list (`...Concept.md:263-270`); proposal limitations (`Proposal:186-193`); RENTRACK out-of-scope (`01-PRD.md:42-44`) | prd.md 4.2 non-goals | Union, deduped |
| Joint concept demo (`...Concept.md:276-278`) | pointer to X1/X2 and O2 | Not a PRD section; feeds the demo script |

## 3. Q1 - Merged PRD + SRS-lite (work package spec)

### 3.1 Objective and done definition

One document combining a Cagan-style PRD with a trimmed IEEE 830 / ISO-IEC-IEEE 29148 SRS (master plan line 86; the separate full SRS is deliberately skipped, line 152). Done means: all sections in 3.2 present; FR-001..FR-0NN allocated and source-cited; A1-A6 placed and mapped; DORMCARE acceptance authored; non-goals explicit; open questions with owners; every unsourced sentence marked [D]; reviewed and approved at gate G1.

### 3.2 Section-level spec (every section and what it must contain)

1. Document control. Title, version, status, date, authors (both groups), approval block, change log pointer (P5, master plan line 79), ID scheme summary, source map pointer. Do not repeat the stale "merge unconfirmed" line (1.3.4).
2. Problem statement. Merged narrative: variable occupancy arrangements, shared utilities, tenant balances, property condition across changing tenants (`01-PRD.md:5-7`; `...Concept.md:17-19`). Include the short "what problem are you actually solving" answer as a non-normative box (`...Concept.md:284-286`).
3. Goals and objectives. Merged measurable objectives: RENTRACK objectives 1-6 (`01-PRD.md:15-22`), DORMCARE purpose (`...Concept.md:126`), automation list items 11-20 (`...Concept.md:204-213`). Each objective gets a measurable success criterion or an explicit TBD [D]; basis P1 (master plan line 75).
4. Scope. 4.1 In scope: union of `...Concept.md:238-252` and `Proposal:173-182`; 4.2 Out of scope / Won't: union of `01-PRD.md:42-44`, `...Concept.md:263-270`, `Proposal:186-193`, plus the never-shared-DB fence (`18-Merge-Readiness.md:31`); 4.3 Deferred: `...Concept.md:254-261`. Every Won't line names a reason and a revisit trigger [D].
5. Personas and roles. 3-4 personas plus external system actors (see 3.4).
6. System context and boundaries. Two apps, two databases, REST only, versioned /v1, scalar references, no shared tables (`...Concept.md:182-184`; `05-API-Contract.md:5`; `18-Merge-Readiness.md:31`). Pointer to the C4 context and container diagrams (master plan A1, line 116).
7. Functional requirements. 7.1 RENTRACK (FR-001..FR-008), 7.2 DORMCARE (FR-009..FR-019), 7.3 Integration (FR-020..FR-024, FR-025 candidate). Each requirement: ID, statement, rationale, source, MoSCoW, entities, acceptance link, notes. One behavior per requirement; avoid compound "and" unless atomic [D].
8. Non-functional requirements. Grouped by quality; NFR IDs; baseline candidates in 3.5. Numeric targets that no source states are TBD [X], never invented.
9. Data requirements. Pointer to D1 (merged ERD + merge log) and D2 (data dictionary); graded entity set with a count computed by script, never eyeballed (master plan 5.1 line 199); infra tables excluded from the conceptual ERD but present in the DDL (line 199).
10. Acceptance criteria. 10.1 A1-A6 (labels kept, `01-PRD.md:48-53`); 10.2 DORMCARE AC-D1..AC-D6 (2.7); 10.3 integration AC-I1..I4 (2.7); each names its expected evidence (master plan T3, line 126; `15-Testing-Plan.md:29`).
11. Open questions. Table: ID, question, owner, needed-by gate. Seed: section 7 of this file plus `09-Data-Dictionary.md:168` OQ1-OQ8 where they touch requirement wording.
12. Glossary. Space hierarchy (`...Concept.md:38-45`), tenancy terms (`09-Data-Dictionary.md:53`), allocation scopes and methods (`09-Data-Dictionary.md:11-13`), billing statuses (`09-Data-Dictionary.md:19`), DORMCARE workflow statuses (`...Concept.md:139`), classifications (`...Concept.md:149-154`).
13. Source map and traceability pointer. Source list; pointer to `rtm.md`; change log pointer.

Explicitly omitted: business case, market and competitor analysis, ROI (master plan line 153).

### 3.3 ID scheme applied

See 2.3, 2.4, 2.5. FR-001..FR-008 are the direct successors of RENTRACK FR1-FR8. The full candidate skeleton runs to FR-025 (2.5); the approved count is set at G1.

### 3.4 Personas (3-4) [D, goals source-backed]

1. Landlord / Property Owner-Operator (primary persona). Goals: configure spaces, rates, and rules; run billing; read statements and history (`01-PRD.md:11`); verify damage and authorize repair or resolution (`Proposal:69-71`); review recurring-maintenance flags (`Proposal:137`); configure preventive schedules (`Proposal:145`). Named primary user of both systems (`...Concept.md:25-26`).
2. Property Admin / Staff. Goals: same as landlord plus overrides, audit view, user management (`01-PRD.md:12`); grant and revoke per-property access (`09-Data-Dictionary.md:138`); act on reconciliation alerts (`18-Merge-Readiness.md:35`).
3. Tenant. Goals: read own statement only (`01-PRD.md:13`); submit a structured damage or issue report (`Proposal:67`; `...Concept.md:141`); receive the final statement with verified charge and deposit settlement (`...Concept.md:192`; `09-Data-Dictionary.md:114-116`).
4. Maintenance Staff (authorized). Goals: verify an issue (`Proposal:69`); record repair action and cost (`Proposal:70`); execute preventive tasks and mark overdue items (`Proposal:146-147`). Whether this is a distinct persona from persona 2 is open (RQ-06); sources say "landlord or authorized staff".

External system actors for Q2, not personas: RENTRACK system, DORMCARE system.
Do not add marketplace or applicant personas; explicitly out (`01-PRD.md:44`; `...Concept.md:265`).

### 3.5 NFR baseline candidates [D-src]

| ID (candidate) | Quality | Candidate content | Source |
|---|---|---|---|
| NFR-COR-001 | Correctness | Billing batch is one ACID unit (BEGIN/COMMIT/ROLLBACK) | `01-PRD.md:37` |
| NFR-COR-002 | Correctness | Integer-centavo money math, Largest Remainder, zero-variance SUM(alloc) = charge | `01-PRD.md:38`; `09-Data-Dictionary.md:15` |
| NFR-IDEM-001 | Idempotency | Idempotent runs: UNIQUE(cycle, tenancy, item) + Idempotency-Key + outbox/inbox | `01-PRD.md:39`; `05-API-Contract.md:24`; `09-Data-Dictionary.md:25` |
| NFR-SEC-001 | Security | User auth: argon2id, DB server sessions, lockout, CSRF cookie | `07-Decisions.md:9`; `09-Data-Dictionary.md:136-142` |
| NFR-SEC-002 | Security | Service auth: HMAC-SHA256, 5-minute skew, scopes, rate limits | `05-API-Contract.md:23`; `18-Merge-Readiness.md:17` |
| NFR-SEC-003 | Security | Append-only audit log with redaction rules | `09-Data-Dictionary.md:146` |
| NFR-INT-001 | Interoperability | Frozen /v1 OpenAPI + Zod; error model; ordering, dedup, stale, reconcile | `05-API-Contract.md:21-27`; `18-Merge-Readiness.md:19` |
| NFR-PRIV-001 | Privacy | RA 10173 notes: personal data inventory, retention, breach basics | master plan A3 line 118 (no project source; new [D]) |
| NFR-USE-001 | Usability | Offline-capable demo: static dist plus seeded fixture fallback | `01-PRD.md:40` |
| NFR-PERF-001 | Performance | TBD [X]: no latency or throughput target exists in any source | none |
| NFR-AVAIL-001 | Availability | TBD [X]: no uptime target exists in any source; warm-compute is demo ops, not an NFR | master plan O1 line 132 |

### 3.6 Q1 acceptance checks (runnable; observed output saved)

1. File exists and is non-empty: `Test-Path docs/01-requirements/prd.md`.
2. No em dashes: `Select-String -Path docs/01-requirements/prd.md -Pattern ([char]0x2014)` returns 0 matches.
3. ID discipline: headings matching `^### FR-\d{3}` are contiguous from FR-001 with 0 duplicates; count >= the frozen skeleton (25 candidates listed in 2.5; the approved count is set at G1).
4. Source discipline: every requirement block contains a `Source:` line matching `\.md:\d+`; 10 random blocks are read back against their cited lines.
5. A1-A6 appear exactly once each and each points to existing FR IDs.
6. AC-D1..AC-D6 present; each cites `...Concept.md` lines.
7. Personas: 3-4 entries; each has >= 2 goals; each goal line carries a source citation.
8. Non-goals contain, at minimum: marketplace, IoT/smart meters, automatic legal fault, fairness claims, replacing condo admin or agreements, unjustified AI, shared DB (`01-PRD.md:44`; `...Concept.md:265-270`).
9. Placement map 2.9 walked line by line: every source group lands in a section or is explicitly deferred.
10. No orphan: reverse check that each of FR1-FR8 is represented or explicitly cut with a merge-log entry (D1 artifact, master plan line 94).
11. Reviews: one Group 5 signature on the DORMCARE block; one Group 4 signature on the integration block; comments resolved and logged.

### 3.7 Q1 effort estimate [D, estimate only, not sourced]

| Activity | Estimate |
|---|---|
| Outline, section skeleton, ID allocation | 0.5-1 h |
| RENTRACK block port + reconcile against 01-PRD, 05, 09 (incl. conflict 1.3.1) | 1-1.5 h |
| DORMCARE block authoring with Group 5 (or fallback authoring) | 1.5-2 h |
| Integration block + NFR block | 1-1.5 h |
| Verification pass (checks 3.6, source read-backs) | 1-1.5 h |
| Cross-review + consolidation | 0.5-1 h |
| Total | 5.5-8.5 h focused, 2-3 sessions in Phase 1 (week of Oct 5, master plan line 238) |

## 4. Q2 - Use cases + use case diagram (work package spec)

### 4.1 Objective and outputs

4-6 sea-level use cases with main and alternate flows, covering cross-entity transactions (master plan line 87: billing run, payment, move-out inspection, damage charge, restriction/clearance). Outputs: `use-cases.md`, diagram source + SVG, rubric evidence table, revision log. Basis: Cockburn (master plan line 87) and IM Module 8.

### 4.2 Use case set [D]

Recommended 6; the final set is frozen in the Q2 pass (RQ-09). Every UC must trace to at least one FR from Q1.

| UC | Name | Actors | Covers FRs | Acceptance link | Source anchors |
|---|---|---|---|---|---|
| UC-01 | Configure property, spaces, rates, and allocation rules | Landlord (primary), Admin | FR-001, FR-004 | - | `01-PRD.md:26,29`; `...Concept.md:38-45,88-96` |
| UC-02 | Assign or transfer a tenant (capacity, overlap, restriction checks) | Landlord, Admin | FR-002 (+ FR-001) | A4 | `01-PRD.md:27`; `...Concept.md:59-64`; `09-Data-Dictionary.md:53` |
| UC-03 | Run the monthly billing cycle | Landlord (Admin) | FR-003, FR-004, FR-005 | A1, A2, A3, A6 | `01-PRD.md:28-30`; `...Concept.md:68-120` |
| UC-04 | Record a payment and view a statement | Admin/Staff (record), Tenant (view own) | FR-003, FR-005, FR-008 | - | `01-PRD.md:13,28,30`; `09-Data-Dictionary.md:87-100` |
| UC-05 | Report, verify, and process damage (classification, repair, recurring flag) | Tenant, Landlord, Maintenance Staff | FR-009, FR-010, FR-011, FR-013, FR-015 | AC-D1, AC-D2, AC-D4 | `...Concept.md:128-180`; `Proposal:43-148` |
| UC-06 | Move-out inspection, verified charge, restriction and clearance across systems | Landlord, RENTRACK (system), DORMCARE (system) | FR-007, FR-012, FR-018, FR-020..FR-023 | A5, AC-D3, AC-D6 | `...Concept.md:182-200`; `05-API-Contract.md:29-32` |
| UC-07 (optional) | Plan and execute preventive maintenance | Maintenance Staff, Landlord | FR-014 | AC-D5 | `...Concept.md:175-180` |
| UC-08 (optional) | Reconcile space status after missed webhooks | DORMCARE (system), Admin | FR-024 | AC-I1..I4 | `05-API-Contract.md:27`; `18-Merge-Readiness.md:35` |

Rule [D]: freeze at 6 unless the prof confirms a different ceiling; fold UC-07 into UC-05 and UC-08 into UC-06 first if the count must shrink.

### 4.3 Per-use-case fields (every UC gets all of these)

UC ID; name; scope (which system boundary); level (sea-level); primary actor; supporting actors; stakeholders and interests [D]; trigger; preconditions; success guarantee (postconditions); main success scenario, numbered steps; extensions / alternate flows with branch point and outcome (>= 1 per UC, recommended 2-3); special requirements (NFR refs); data touched (entities, and tables once D2 lands); requirement trace (FR IDs); open issues. Basis: Cockburn structure and IM Module 8 line 5 and line 13.

### 4.4 Use case diagram specification

- Human actors: Landlord / Owner, Property Admin / Staff, Tenant, Maintenance Staff [D].
- System actors: RENTRACK, DORMCARE (participate in UC-06 and UC-08) [D].
- Boundaries: one rectangle per system (RENTRACK, DORMCARE) plus an integration boundary for UC-06/UC-08 [D]. Integration UCs sit in the integration rectangle and associate to both system actors.
- Relationships: associations actor-UC; `<<include>>` for mandatory sub-steps (for example UC-03 includes "compute allocation shares"; UC-05 includes "classify damage"); `<<extend>>` for optional behavior (photo evidence, recurring-flag escalation, reminders); generalization for roles if Admin inherits Landlord capabilities (`01-PRD.md:12` says admin is landlord plus overrides) [D]. All three relationship types appear or their absence is justified in the explanation doc (IM Module 8 line 13).
- Notation discipline: never mix ERD notation into the use case diagram; one diagram, one notation [D].
- Metadata required on the render: title, date, legend, source file link (pattern from master plan 5.1 line 198).
- Tooling: Draw.io, Lucidchart, or Visio (IM Module 8 line 43). Recommended: draw.io for a committed XML source plus SVG render [D].
- File policy: source file is the editable truth, SVG is the graded/render artifact; both committed; no binary-only diagram without source.

### 4.5 Tie-in to the IM Module 8 rubric (Identification 40 / Explanation 30 / Application 30)

What the IM actually says [S]:
- Module 8 line 5: use case diagrams "help to identify the functionalities required from the system's perspective. This understanding is crucial for designing the database schema".
- Lines 9-14: learning objectives include identifying actors and use cases, creating the diagram, understanding include / extend / generalize, and applying it to database design.
- Lines 86-92 (Final Project): design a use case diagram for a complex system; submit and present; "explaining their thought process and design choices"; class feedback.
- Lines 118-120 (Assessment 3) plus lines 122-126 (Rubric): analyze an existing diagram and provide feedback; Identification (40 percent) "Correctly identify missing components"; Explanation (30 percent) "Provide a clear explanation of the missing components"; Application (30 percent) "Suggest appropriate changes or additions".

Discrepancy [S]: the rubric text belongs to Assessment 3, not explicitly to the Final Project; the master plan (line 25) applies it to the final project. Confirm with the prof (D6). Q2 should produce evidence for both readings:

| Criterion | Literal IM wording | Q2 evidence to produce | Where it lives |
|---|---|---|---|
| Identification (40) | Correctly identify missing components | Complete component inventory (actors, use cases, relationships, boundaries) plus a gap review: what v1 of the diagram missed, how it was found, what was added | `use-cases.md` section "Component inventory and gap review" |
| Explanation (30) | Provide a clear explanation of the missing components | Per-UC narrative, design-choice rationale, per-gap explanation (why it mattered, how it was fixed) | `use-cases.md` per-UC sections + presentation notes |
| Application (30) | Suggest appropriate changes or additions | Applied revisions (v1 -> v2) plus the trace from each UC to FRs and entities/tables, showing how the diagram informs the schema | Trace table in `use-cases.md`; diagram v2; D1/D2 links |

If the prof instead grades against the Final Project wording (lines 86-92), the same artifacts cover design, submission, presentation, and thought process. One deliverable, two readings.

### 4.6 Q2 acceptance checks

1. `docs/01-requirements/use-cases.md` exists; diagram source and SVG exist; SVG parses and is visually inspected by a human at least once (render opened).
2. UC count is 4-6; each has a main scenario and at least one alternate flow; each has all fields from 4.3.
3. Every UC traces to at least one existing FR ID; every FR-001..FR-025 is either covered by a UC or listed as non-UC with a reason (for example FR-006 is largely a data-retention rule).
4. Actors: at least 4 human plus 2 system; every actor participates in at least one UC; every UC has at least one actor.
5. Relationship usage: at least one include, at least one extend; generalization used or justified in writing.
6. Rubric table (4.5) complete; gap review lists at least 3 concrete gaps found and fixed [D] (mirrors the IM "missing components" wording).
7. Peer review executed per IM Module 8 lines 63-69 (exchange, feedback, revision), with a dated v1 -> v2 note.
8. No em dashes; names match the Q1 glossary (space hierarchy, statuses).

### 4.7 Q2 effort estimate [D, estimate only]

| Activity | Estimate |
|---|---|
| Use case authoring (6 UCs, main + alternates + fields) | 2-3 h |
| Diagram build, layout, render, legend | 1-2 h |
| Rubric evidence table + gap review + peer review loop | 1-2 h |
| Total | 4-7 h focused, Phase 1 (week of Oct 5) |

## 5. Q3 - RTM (work package spec)

### 5.1 Objective and file

One live traceability matrix, one row per requirement, maintained from Q1 freeze through delivery (master plan line 88). File: `docs/01-requirements/rtm.md`. Basis: NASA traceability guidance (master plan line 88).

### 5.2 RTM columns

Mandatory core comes from master plan line 88 (ID, statement, MoSCoW, entities affected, constraint, test IDs, status, owner). Recommended columns are marked [D].

| # | Column | Status | Notes |
|---|---|---|---|
| 1 | Req ID | mandatory | `FR-NNN` or `NFR-<QUALITY>-NNN`; primary key of the matrix; immutable |
| 2 | Type | recommended | FR / NFR |
| 3 | Domain | recommended | RENTRACK / DORMCARE / Integration / Shared |
| 4 | Statement + PRD anchor | mandatory | Short summary plus `prd.md#anchor`; the PRD is the authority, the summary is convenience; if they diverge, PRD wins and the RTM is fixed |
| 5 | Source | recommended | `path:line` for ported requirements; "authored" for new ones |
| 6 | MoSCoW | mandatory | Must / Should / Could / Won't; Won't rows stay with rationale |
| 7 | Entities affected | mandatory | Entity names from D2; TBD until D2 lands |
| 8 | Constraint / business rule | mandatory | FK, CHECK, UNIQUE, EXCLUDE, transaction rule, or policy rule; links to D4 constraint catalog |
| 9 | Use case(s) | recommended | `UC-NN` from Q2 |
| 10 | Acceptance criteria | recommended | A1-A6 / AC-Dx / AC-Ix |
| 11 | Test IDs | mandatory | `TC-NNN-n` plus legacy alias (`U-A1`, `API-MO-1`, `Q1a`); a test ID embeds its parent requirement number (master plan line 211) |
| 12 | Status | mandatory | Closed vocabulary from 2.8 |
| 13 | Owner | mandatory | Exactly one named person |
| 14 | Notes / decision refs | recommended | Parent-child links (for example FR-020 notes "parent FR-007"), ADR, change-log ID, supersedes/superseded-by |

Example rows [D, populated from sources only]:

| Req ID | Type | Domain | Statement ref | MoSCoW | Entities | Constraint | UC | AC | Tests | Status | Owner |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FR-001 | FR | RENTRACK | Spaces CRUD + capacity, prd 7.1 | TBD | Property, Unit, Room, Bed Space | capacity CHECK >= 1; one-level space per tenancy | UC-01, UC-02 | A4 | TC-001-1 (API-CAP-1) | Draft | TBD |
| FR-004 | FR | RENTRACK | 3 scopes x 5 methods, rule + params stored, prd 7.1 | TBD | Utility Charge, Allocation Rule, Utility Allocation | scope CHECK; room scope requires room_id; zero-variance SUM guard | UC-03 | A1, A6 | TC-004-1 (U-A1), TC-004-2 (U-ZVAR-1), TC-004-3 (Q2) | Draft | TBD |
| FR-022 | FR | Integration | Restriction ingest, prd 7.3 | TBD | Room, Bed Space, inbox, space_seq, audit_log | one tx; last_seq monotonic; 409 SPACE_RESTRICTED; stale reject | UC-06 | A5, AC-D6 | TC-022-1 (API-RES-1), TC-022-2 (API-RES-3) | Draft | TBD |

### 5.3 Population procedure

1. Freeze Q1 requirement IDs, then generate one empty RTM row per FR/NFR from the Q1 headings (script, not hand).
2. Fill entities and constraints from D2 and D4 when they land; mark TBD until then.
3. Map UC coverage from Q2 (column 9).
4. Map acceptance criteria A1-A6 and AC-Dx/AC-Ix (column 10).
5. Map tests: legacy names first (they exist in `15-Testing-Plan.md`), then assign `TC-NNN-n` as build tests land; rule: a test cannot exist without a parent requirement row.
6. First full check at G1; re-check at G2 and G4 (master plan phases, lines 244-255).

### 5.4 Maintenance rule

- Single writer (the Q1 owner) [D]. RTM updates land in the same commit as the change that caused them: Q1 statement or MoSCoW change, Q2 UC add/remove, test add/rename, or scope change approved via the P5 change log (master plan line 79).
- Statement changes: the PRD is edited first; the RTM row is updated in the same commit. The RTM never edits requirement text on its own.
- IDs never change. Withdrawal = status Cut with a reason, row kept. Replacement = new ID, old row Superseded by <new ID>. Splits record "parent of"; merges record the absorbed ID as Superseded.
- Status transitions are dated; a failed verification returns the row to In progress with a defect reference.
- Post-freeze change invalidates the affected test statuses (mirrors `15-Testing-Plan.md:29` item 7: "Post-freeze change invalidates 1-5; full re-run before tag moves").
- Coverage is re-derived and saved as evidence at every gate; counts are computed by script, never eyeballed (workspace verification rule; master plan 5.1 line 199).

### 5.5 Coverage metrics and checker

- Metrics: requirements total and per status; Must/Should/Could/Won't counts and Must share of effort (ceiling 60 percent, master plan line 55); requirements with at least one test; requirements with at least one UC; entities with at least one requirement; acceptance criteria fully mapped; orphan tests (tests with no parent requirement) = 0.
- Checker: one small script, `scripts/rtm-check.mjs` [D] (or a PowerShell equivalent if the repo prefers no Node at doc time), that parses Q1 headings and RTM rows and prints: duplicate IDs, rows missing from Q1, Q1 IDs missing a row, unresolved UC/test references, and the counts. No framework, no fixtures (keep it lazy). Output saved under `docs/01-requirements/evidence/`.

### 5.6 Q3 acceptance checks

1. Every Q1 FR/NFR ID has exactly one RTM row; every RTM row's ID exists in Q1; 0 duplicates; regex valid (`^FR-\d{3}$`, `^NFR-[A-Z]+-\d{3}$`).
2. A1-A6 rows present with their test anchors from `15-Testing-Plan.md`.
3. MoSCoW and status values are inside the closed vocabularies (2.8).
4. Coverage report produced by the checker and its printed counts shown (not just an exit code); Must share reported against the 60 percent ceiling.
5. First report committed before gate G1; re-runs at G2 and G4 saved.

### 5.7 Q3 effort estimate [D, estimate only]

| Activity | Estimate |
|---|---|
| Header, column spec, generated empty rows | 0.5 h |
| Populate entities, constraints, UC and test mappings (first pass) | 1-1.5 h |
| Checker script + first green run | 0.5-1 h |
| Total setup | 2-3.5 h; plus 10-15 minutes maintenance per requirement change |

## 6. Cross-WP dependencies and sequencing

- Q1 is the gate for both others: FR IDs and statements must exist before Q2 can trace UCs and Q3 can have rows. Earliest useful order: Q1 skeleton + first-10 IDs (same day), then Q3 empty-row generation, then Q2 authoring, then Q1 full approval at G1.
- Q3 depends on Q1 for rows, Q2 for the UC column, D2/D4 for entities and constraints, and the build for final test IDs.
- Q2 depends on Q1 for FR references and on the glossary for consistent terms.
- External blockers: D4 entity cut (affects entity columns and FR-009..FR-019 statement boundaries), D5 contract reading (affects FR-012, FR-018, FR-020 wording), D6 deadline and rubric (affects Q2 emphasis and Q1 deadline), Group 5 participation (DORMCARE block authorship; risk RK9, master plan line 288).
- If Group 5 is silent, the fallback in 2.2 keeps Q1/Q2/Q3 moving and labels the DORMCARE block draft-pending-signoff.

## 7. Consolidated open questions the requirements pass must resolve

| ID | Question | Owner | Needed by | Impact if unresolved |
|---|---|---|---|---|
| RQ-01 | D5: does "into DORMCARE's contract" mean the tenancy object reading or the integration-contract reading? | Team + prof (master plan D5 line 52, OQ-B line 306) | Oct 3 | FR-012/FR-018/FR-020 wording, baseline ownership |
| RQ-02 | Which entity baseline and trim target apply (RENTRACK 16 vs DORMCARE 14 vs merged count)? | Team (D4 line 51, OQ-C line 307) | Oct 3 / G1 | FR-009..FR-019 entity lists, data requirements section |
| RQ-03 | Is FR-007 kept as one umbrella row or split into FR-020..FR-023 children? | Q1 writer | G1 | RTM granularity, A5 test mapping |
| RQ-04 | Keep A1-A6 labels and add AC-Dx/AC-Ix, or renumber everything into AC-NNN? | Q1 writer + team | G1 | Breaks existing cross-doc references if renamed |
| RQ-05 | Who authors and signs the DORMCARE acceptance criteria (no source set exists)? | Group 5 + Q1 writer | G1 | Q1 cannot be called done; Q3 rows stay empty |
| RQ-06 | Is Maintenance Staff a distinct persona, or a role of Property Admin/Staff? | Team | G1 | Persona count (3 vs 4), Q2 actor list |
| RQ-07 | Does tenant damage reporting belong in the merged tenant persona scope? | Team | G1 | Persona 3 goals, UC-05 actor list |
| RQ-08 | What numeric NFR targets (performance, availability) does the prof or team require? None exist in sources. | Carl / team | G1 | NFR-PERF-001 and NFR-AVAIL-001 stay TBD |
| RQ-09 | Use case ceiling: exactly 4-6, and which 6? Diagram: one merged or two subsystem diagrams? | Q2 writer + prof (D6 line 53) | Oct 3 / G1 | Q2 set composition; rubric emphasis |
| RQ-10 | Are integration guards a functional requirement (FR-024) or an NFR-INT, or both? | Q1 writer | G1 | ID allocation, test ownership |
| RQ-11 | Migrate existing test names (U-A1, API-MO-1, Q1a) into TC-NNN-n, or keep both forever? | Q3 owner + QA owner | G2 | RTM test column integrity |
| RQ-12 | Are overdue reminders (joint concept item 14) in scope? The RENTRACK PRD never lists reminders as an FR. | Team | G1 | FR-025 survives or is cut; MoSCoW |
| RQ-13 | How is the Must <= 60 percent ceiling measured (requirement count or effort points)? | Team (D8 line 55) | G1 | MoSCoW pass cannot be verified |
| RQ-14 | Rubric application: does the prof grade the final project with the Assessment 3 rubric wording (lines 122-126), the Final Project wording (lines 86-92), or both? | Carl (D6 line 53) | Oct 3 | Q2 evidence packaging |
| RQ-15 | Reconciling conflict 1.3.1: is expected move-out in the merged tenancy model (FR-002) or dropped (`09:164`)? | Q1 writer + data owner | G1 | FR-002 and FR-020 payload wording |
| RQ-16 | OQ1-OQ8 from `09-Data-Dictionary.md:168` that touch requirement wording: rate time-range (FR-002/FR-004), rule selection priority (FR-004), charge freeze (FR-005), damage path (FR-007/FR-021), cycle lifecycle (FR-003), booking race (FR-002/FR-022) | Team (OQ-G line 311) | G1 | Requirement statements may need amendment |
| RQ-17 | Does the merged PRD need prof-visible DORMCARE co-authorship, and what happens to the "two separate systems" framing in a single graded document? | Carl / Group 5 | G1 | Authorship block, framing of section 6 |
| RQ-18 | Is the Q2 diagram required in Chen/ERD style alongside, or is the UML use case diagram standalone (IM Module 8 says UML-style actors and relationships)? | Q2 writer + prof | G1 | Diagram tooling and notation section |

## 8. Verification log for this report

- Read (full files, line counts observed): master plan (335 lines), `01-PRD.md` (53), `05-API-Contract.md` (32), `07-Decisions.md` (16), `09-Data-Dictionary.md` (168), `15-Testing-Plan.md` (29), `18-Merge-Readiness.md` (39), `03-Data-Model.md` (37), joint concept (286), DORMCARE proposal (197), IM Module 8 (143).
- Search run: recursive `Get-ChildItem -Include *use-case*,*usecase*,*use_case*,*RTM*,*trace*` under `DBMS/` returned exactly 1 file (the IM module). Regex scan `FR-[0-9]|NFR-|TC-[0-9]|UC-[0-9]` across the three project folders returned 0 matches. Both observations are the basis for the not-found register (1.2).
- Directory check: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` existed and was empty before this file was written.
- Limits: DORMCARE deck images/PDF were not read (markdown only); no repo exists yet, so no path in section 2.1 could be verified on disk; effort estimates in 3.7, 4.7, 5.7 are this agent's, not sourced; every statement marked [D] or [D-src] is a placeholder, not an approved requirement.

## 9. Immediate next actions for this work package

1. Carl reviews section 2.3-2.5 (ID scheme + first 10 + skeleton) and the persona list (3.4); approve or edit before Oct 3.
2. Confirm RQ-01, RQ-02, RQ-09, RQ-14 with the prof on Sat 2026-10-03; record answers in the Phase 0 minutes (P6, master plan line 80).
3. On approval, generate `prd.md` from 3.2 + 2.9, `rtm.md` from 5.2 (empty rows), and the Q2 outline; keep all three at v0.5 and visibly "in progress" for the Oct 3 re-presentation (master plan Phase 0, lines 229-236).


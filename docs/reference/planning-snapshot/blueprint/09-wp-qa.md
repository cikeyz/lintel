# 09 - QA Work Packages (T1 Test Plan, T2 UAT Scripts, T3 Evidence Convention)

Status: DRAFT 2026-10-02. Writer agent, deep-planning swarm.
Scope: QA deliverables only - test plan structure, DB test matrix, UAT scenario list, evidence convention, severity + exit criteria, Vitest + real-Postgres strategy, RTM linkage rules. Build workstreams, ERD, repo, ops are owned by other blueprint files.
Authority rule: every item cites its source file + line. Effort values are [INFERRED] in all cases (no estimate file exists in either group's record). Anything marked [INFERRED] is planning judgment by this agent, not approved scope.

Primary sources read:
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (T1-T3 definitions, phases/gates, RTM, done rules)
- `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` (existing test plan: layers, unit/API/SQL cases, severity, exit)
- `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` (FR1-FR8, acceptance A1-A6)
- `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md` (scopes, methods, exactness rules, worked examples)
- `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` (migrations, seeds, verify queries, rollback)
- `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` (boundary, 4 endpoints, guards, flows)
- `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md`, `10-API-Spec.md`, `13-Auth-Security-Audit.md`, `14-Frontend-Plan.md`, `16-DevOps-Deploy.md`, `17-Schedule-Risks.md`, `18-Merge-Readiness.md` (demo runs, error codes, RBAC matrix, UI evidence wiring, build gates, ownership, stub)
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (DORMCARE workflows, classification, entities)
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (integration steps 1-10, demo scenario)
- `DBMS/.agents/skills/dbms-activity/SKILL.md` (execute-against-real-engine evidence rule)

Notation used below:
- [SOURCED] = traceable to a line in a cited file.
- [INFERRED] = no source line exists; planning judgment by this agent. Do not treat as approved scope.
- Effort scale: S = 1 session, M = 2-3 sessions, L = 4+ sessions, calibrated to `17-Schedule-Risks.md:3` ("~3 sessions/week, D1-D14 about 4.5 weeks").

Gaps found while reading (stated, not filled from memory):
- UAT: grep `UAT|user acceptance` across `DBMS/` returned no matches. No UAT document, scenario, or template exists anywhere in the record ("not found"). T2 is greenfield; only its one-line definition exists (`MASTER-PLAN.md:125`).
- Test isolation options: no file evaluates transaction-rollback, schema-per-test, or PGlite. The only mention of PGlite anywhere in the workspace is `MASTER-PLAN.md:124` ("Vitest + real PG16/PGlite, no mocks for DB"), with no further detail ("not found"). Section 7 below is therefore analysis, not quotation.
- Evidence convention detail: only the one-line T3 row exists (`MASTER-PLAN.md:126`). No naming scheme, manifest format, or directory layout is documented anywhere ("not found").
- `docs/04-qa/` does not exist yet: nothing has been built (`MASTER-PLAN.md:4`); the folder appears only in the proposed tree (`MASTER-PLAN.md:176`).
- DORMCARE-side test plan: does not exist ("not found"). Group 5's planning set is an open risk (`MASTER-PLAN.md:288` RK9) and its authorship is an open question (`MASTER-PLAN.md:310` OQ-F). Every DORMCARE-side test ID below is provisional until that plan lands.
- Course rubric / graded exit criteria: not on file (`MASTER-PLAN.md:25`, OQ-A at `MASTER-PLAN.md:305`). Exit criteria below are project-internal, pending the prof's rubric.
- Sibling blueprint files at read time: `01`, `02`, `11`, `14` present in this folder; `03-08`, `10`, `12`, `13` not yet present. Cross-references below point at source docs only, so this file stands alone.

---

## 1. T1 - Test plan (`docs/04-qa/test-plan.md`)

Basis: IEEE 829-lite per `MASTER-PLAN.md:124`. Must carry RENTRACK's existing plan content (it is not rewritten from scratch) plus merged-project additions. The RENTRACK source of record is `15-Testing-Plan.md`, which names itself as gated-on-merge planning doc (`15-Testing-Plan.md:3`).

### 1.1 Section list with content requirements

Twelve sections. Each row: what the section must contain, where the content comes from, and the acceptance check for that section.

| # | Section | Must contain | Source material | Acceptance check |
|---|---|---|---|---|
| 1 | Identification + versioning | Doc version, date, frozen commit field (blank until G4), author/reviewer, change-history pointer to RTM/change log; rule that names freeze with `01-db` migrations + `02-contracts/openapi.yaml` and this doc updates in the same commit | `15-Testing-Plan.md:7` (name-freeze rule), `MASTER-PLAN.md:211` (ID stability) | Version + frozen-commit field exist; freeze rule restated verbatim |
| 2 | Scope in / out | In: RENTRACK A1-A6, FR1-FR8, DORMCARE must-survive flows, 4 REST integration events, RBAC matrix, seeds/migrations. Out (explicit): load testing, payment gateway, e-signature, RLS, native enums (`MASTER-PLAN.md:155`); marketplace/IoT/auto-legal/fairness/shared-DB/AI (`01-PRD.md:42-44`) | `MASTER-PLAN.md:124`, `01-PRD.md:42-44` | Both lists written; every "not tested" item has a one-line reason |
| 3 | Test basis (what we test against) | Frozen inputs list: PRD A1-A6 (`01-PRD.md:46-53`), billing math (`04-Billing-Math.md`), API contract (`05-API-Contract.md`) + `openapi.yaml`, migrations/seeds (`11-Migrations-and-Seeds.md`), DORMCARE proposal + joint concept sections 6-7 | `15-Testing-Plan.md:7`, `MASTER-PLAN.md:124` | Every basis doc named with path; stale docs (`18-Merge-Readiness.md:9`, `07-Decisions.md:15` per `MASTER-PLAN.md:26`) flagged, not quoted |
| 4 | Approach + layers | The 4 existing layers verbatim: Vitest billing-core + pure logic; Vitest + Hono `app.request()` routes with no live server; psql acceptance SQL; browser demo rehearsal only (`15-Testing-Plan.md:7`). Merged additions: stub contract tests, UAT scripts, DORMCARE-side suites. Standing laws: one assertion per acceptance claim, screenshots never count alone, integer centavos / NUMERIC(12,2), Largest Remainder tiebreak `tenancy_id ASC`, billing run one ACID unit, each ingest one tx | `15-Testing-Plan.md:7` | All 4 original layers present + merged additions; both laws restated |
| 5 | Environment + data | Local PG16 as graded authority (`16-DevOps-Deploy.md:11`); env names `DATABASE_URL` pooled / `DATABASE_URL_DIRECT` for migrations + batch seeds / `TEST_DATABASE_URL` (`MASTER-PLAN.md:132`, `11-Migrations-and-Seeds.md:31`); seed order migrations 001-006 -> `db:seed:1205` -> `db:seed:sec13` -> `db:verify` (`16-DevOps-Deploy.md:27`); fixture refs `U-1205`, `U-1205-*`, `TEN-1205-*` (`15-Testing-Plan.md:7`); reset rule: snapshot restore or seed rerun only, never hand-edit money (`15-Testing-Plan.md:23` M-5) | `MASTER-PLAN.md:124`, `16-DevOps-Deploy.md:27` | Env var names match exactly; reset rule stated; test DB named separately from demo DB |
| 6 | DB-specific suite | The six required groups from `MASTER-PLAN.md:124`: constraints (one-level CHECK, 3 partial EXCLUDEs, scope CHECK, UQs), transactions (billing tx, payment `SELECT FOR UPDATE`, ingest one-tx), RI (FK chain 002->003->004 per `11-Migrations-and-Seeds.md:7`), seeds (row-count assertions, `11-Migrations-and-Seeds.md:23-27`), migrations (up/down chain 004->001, `11-Migrations-and-Seeds.md:7`), concurrency (two-session Q5 + `pg_locks`, `15-Testing-Plan.md:19`) | `MASTER-PLAN.md:124` | All six groups present with at least one named test each |
| 7 | Test case catalog + matrix | Pointer to the full matrix (section 2 of this file, to be embedded as an appendix of `test-plan.md`); ID scheme `TC-NNN` embedding the parent requirement (`MASTER-PLAN.md:211`); inherited IDs `U-*`, `API-*`, `Q1-Q6` listed with their source lines | `MASTER-PLAN.md:211`, `15-Testing-Plan.md:11,15,19` | Every A1-A6 row in section 2 has non-empty tool + evidence cells |
| 8 | UAT | Pointer to `docs/04-qa/uat-scripts.md` (T2), role coverage table (landlord, admin, tenant, DORMCARE service, worker: `13-Auth-Security-Audit.md:7`), execution window in Phase 4 | `MASTER-PLAN.md:125,255` | Every role appears in at least one scenario in section 3 |
| 9 | Severity + defect handling | S1-S4 definitions, triage rules, defect ledger location, closure rule (failing-test rerun + touched acceptance SQL) | `15-Testing-Plan.md:27` | Section 5 of this file reproduced without loss |
| 10 | Entry / exit criteria | Entry: migrations apply clean on empty PG16, both seeds load, `db:verify` green (`16-DevOps-Deploy.md:51`). Exit: the 8 inherited items (`15-Testing-Plan.md:29`) + merged additions (section 6 of this file) | `15-Testing-Plan.md:29` | All 8 inherited items present verbatim; additions marked as merged |
| 11 | Evidence | Pointer to T3 convention (`docs/04-qa/evidence/`), manifest required per run, screenshot-pair rule | `MASTER-PLAN.md:126` | Every test class maps to exactly one evidence artifact type |
| 12 | Responsibilities + risks | One writer per folder (`17-Schedule-Risks.md:7`), reviewer pairs A/B (`17-Schedule-Risks.md:27`), RACI row for QA (`MASTER-PLAN.md:77` P3), risks: DORMCARE plan absence (`MASTER-PLAN.md:288`), OneDrive locks (`MASTER-PLAN.md:283` RK4), unknown rubric (`MASTER-PLAN.md:289` RK10) | `MASTER-PLAN.md:124` (responsibilities, risks) | Owner named or explicitly "TBD via RACI"; at least the 3 risks above listed |

### 1.2 Content carried verbatim from the RENTRACK plan

Do not rewrite, drop, or renumber these; the merged plan inherits them and adds beside them. [SOURCED]

- Rules block: one assertion per acceptance claim; screenshots never count alone; money law; tx law; name freeze; fixture refs; 4 test layers (`15-Testing-Plan.md:7`).
- Unit catalog: `U-A1`, `U-A2`, `U-REM-1/2/3`, `U-TIE`, `U-VAC-1/2`, `U-MID-1/2`, `U-FIX-1/2/3`, `U-DUP-1/2`, `U-ZVAR-1`, `U-SCOPE-1`, `U-STATE-1` with exact expected values (`15-Testing-Plan.md:11`).
- API catalog: `API-CAP-1/2/3`, `API-OVL-1/2`, `API-TRF-1/2`, `API-MO-1/2/3`, `API-RES-1/2/3`, `API-IDEM-1/2`, `API-AUTH-1/2/3`, `API-RL-1`, `API-CC-1` (`15-Testing-Plan.md:15`).
- SQL acceptance: `Q1a`, `Q1b`, `Q2`, `Q3`, `Q4` (`Q4a`/`Q4b`), `Q5`, `Q6` with exact expected rows (`15-Testing-Plan.md:19`); run before every rehearsal + defense, raw output saved (`15-Testing-Plan.md:17`).
- Rehearsal checklist M-1..M-7 (`15-Testing-Plan.md:23`), including the M-6 source-tension rule: the illustrative 4/6 grid cannot coexist with the 6-occupant billing snapshot in one cycle; assert Q1a at 6 immediately before billing. Note the stale conflict: `17-Schedule-Risks.md:13` still says "partial 4/6" as a P1 exit; `11-Migrations-and-Seeds.md:33` rules the gate stays 6 and asks to align 06/17 wording. The merged plan must state the ruling once, in section 5 of `test-plan.md`. [SOURCED]
- Severity block and the 8 exit items (`15-Testing-Plan.md:27,29`).

### 1.3 Content the merged plan must add [INFERRED, grounded as cited]

- DORMCARE flow tests (section 2.5 below): damage workflow, 4-way classification, move-in baseline vs move-out comparison, recurring detection (3+ reports same asset + category in 6 months, `Group-5-DORMCARE-Proposal.md:129`), preventive schedules (`Group-5-DORMCARE-Proposal.md:145-148`), asset/condition records (`Group-5-DORMCARE-Proposal.md:47`).
- Integration contract tests against the DORMCARE stub: `18-Merge-Readiness.md:21-23` defines the stub (Hono test double, HMAC signing, `/__stub/emit-charge|restriction|clearance`, `/__stub/state`), and `17-Schedule-Risks.md:31` defines the live-switch criterion (their service accepts our inspection, our verifier accepts 3 sample events).
- Cross-system auth tests: HMAC 401 paths, scope 403 paths, skew > 5 min (`05-API-Contract.md:23`, codes at `10-API-Spec.md:37`).
- Role/RBAC probe matrix: 4 cases per role (in-scope allow, cross-scope deny, escalation deny, auth-state deny) already designed at `13-Auth-Security-Audit.md:69-73` - the test plan adopts it as a suite rather than leaving it a design note.
- UAT suite pointer (T2) and evidence convention pointer (T3).
- Merged severity example rows: contract code/body divergence = S2, cross-system data leak = S1 (extends `15-Testing-Plan.md:27`).

### 1.4 T1 acceptance checks + effort

- All 12 sections present with the required content; sections 1.2 items all traceable by line cite; grep for each inherited test ID in `test-plan.md` returns a hit.
- Every "not tested" entry has a reason; every basis doc has a path.
- Critique pass per `MASTER-PLAN.md:267` (draft -> direct verification -> 3-5 reviewers -> consolidation -> final check) completed and logged.
- Effort: [INFERRED] M (author 2-3 sessions, review pass 1 session; approx 8-12 h total). Phase P1 (`MASTER-PLAN.md:240`).

---

## 2. DB test matrix

Legend:
- Tools: **T1-unit** = Vitest, billing-core/pure logic, no DB (`15-Testing-Plan.md:9`); **T2-api** = Vitest + Hono `app.request()` against a disposable PG16 schema, stub signs HMAC via the same verifier middleware (`15-Testing-Plan.md:13`); **T3-sql** = psql acceptance SQL / `bun run db:verify` (`15-Testing-Plan.md:17`, `16-DevOps-Deploy.md:27`); **T4-browser** = browser UAT / demo rehearsal (`15-Testing-Plan.md:7`); **T5-stub** = contract tests against the DORMCARE stub (`18-Merge-Readiness.md:21`).
- IDs: existing IDs are [SOURCED] from `15-Testing-Plan.md`; IDs marked **new** are proposed here and must be added when `test-plan.md` is authored.
- Evidence paths are relative to `docs/04-qa/evidence/<run-label>/` (convention in section 4).

### 2.1 A1 - Unit 1205 split (source: `01-PRD.md:48`, worked math `04-Billing-Math.md:32-33`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| U-A1 [SOURCED `15-Testing-Plan.md:11`] | seed_unit1205 loaded: 6 actives, CHG-EL-COMMON 3000.00 unit, CHG-AC-BR1 2400.00 room, CHG-AC-BR2 900.00 room | Run billing for CYC-2026-09 | common 500.00 x6; master AC 600.00 x4; bed2 AC 900.00 x1; tenant totals 1100.00 / 1400.00 / 500.00; allocations sum 6300.00 | T1-unit | `vitest-unit.txt` + `sql/a1-split-allocations.txt` |
| Q1a [SOURCED `15-Testing-Plan.md:19`] | seed_unit1205 committed | Run occupancy snapshot query for U-1205 | master 4/4, bed2 1/1, bed3 1/1, unit total 6 | T3-sql | `sql/q1a-occupancy.txt` |
| new: A1-UI-01 | Same seed, billing run completed | Open `/occupancy` grid and billing run result page | Grid shows 6/6 for U-1205; run result shows the 1100/1400/500 split table (defense wiring at `14-Frontend-Plan.md:53`) | T4-browser | `screenshots/a1-ui-grid.png` paired with `screenshots/a1-db-alloc.png` |
| new: A1-E2E-01 (see UAT-04) | Landlord session on seeded data | Run the cycle from the UI wizard, then read statements | Same numbers visible in UI and SQL; see section 3 UAT-04 | T4-browser + T3-sql | UAT status row + pair above |

### 2.2 A2 - Statement 5550 trace (source: `01-PRD.md:49`, math `04-Billing-Math.md:34`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| U-A2 [SOURCED `15-Testing-Plan.md:11`] | master tenant TEN-1205-01 statement built | Compute statement lines | 4000 + 500 + 600 + 200 + 250 + 0 = 5550.00; every line carries `allocation_rule_id` + inputs snapshot; totals SUM-derived, never typed (`01-PRD.md:30`) | T1-unit | `vitest-unit.txt` |
| new: A2-SQL-01 | seed_unit1205 with bills | `db:verify` money check (5550 exact, `11-Migrations-and-Seeds.md:33`) | statement total for TEN-1205-01 = 5550.00; sum of its bill_items = total_due | T3-sql | `sql/a2-statement-5550.txt` |
| new: A2-UI-01 | Statement rendered | Open `/statements/:tenancyId/:cycleId`, expand each line | Trace box 4000+500+600+200+250+0=5550 with rule per line; print sheet renders the same trace (`14-Frontend-Plan.md:45,53`) | T4-browser | pair: `screenshots/a2-ui-statement.png` + `screenshots/a2-db-items.png` |

### 2.3 A3 - Double billing run yields zero dupes (source: `01-PRD.md:50`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| U-DUP-1 [SOURCED `15-Testing-Plan.md:11`] | one cycle + run key already run | Run again same cycle + key | zero new rows; DUPLICATE_IGNORED per item; identical counts; one bill per (cycle, tenancy) via UQ (`11-Migrations-and-Seeds.md:17`) | T1-unit | `vitest-unit.txt` |
| U-DUP-2 [SOURCED `15-Testing-Plan.md:11`] | two concurrent runs | Race them | one writer commits; loser DUPLICATE_IGNORED via UQ; no crash, no partial bill | T1-unit | `vitest-unit.txt` |
| Q3 [SOURCED `15-Testing-Plan.md:19`] | double run executed | Dup-group queries on bill_item (cycle,tenancy,item), allocation (charge,tenancy), inbox event_id | all 0 rows | T3-sql | `sql/q3-idempotency.txt` (counts before + after) |
| new: A3-API-01 | POST /v1/billing/runs with Idempotency-Key completed | Re-POST same key | 200 DUPLICATE_IGNORED, original resultId, bill/balance unchanged (`10-API-Spec.md:23,37`) | T2-api | `vitest-api.txt` |
| new: A3-UI-01 | wizard run done | Double-click run / run again from UI | dupes-skipped badge, counts unchanged on screen (`14-Frontend-Plan.md:53`) | T4-browser | screenshot pair + `sql/q3-idempotency.txt` |

### 2.4 A4 - Over-capacity and overlap rejection (source: `01-PRD.md:51`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| API-CAP-1 [SOURCED `15-Testing-Plan.md:15`] | room at capacity | assign into it | 409, no row, response names the room | T2-api | `vitest-api.txt` |
| API-CAP-2 [SOURCED `15-Testing-Plan.md:15`] | slot freed by close/transfer | next assign | 201; ended/restricted tenancies never counted | T2-api | `vitest-api.txt` |
| API-CAP-3 [SOURCED `15-Testing-Plan.md:15`] | one slot left, two concurrent assigns | race | exactly one 201 and one 409 (check inside tx) | T2-api | `vitest-api.txt` |
| API-OVL-1 [SOURCED `15-Testing-Plan.md:15`] | tenancy on bed with stay range | insert overlapping same-bed stay | 409 via EXCLUDE constraint, no partial rows (`11-Migrations-and-Seeds.md:15`) | T2-api | `vitest-api.txt` |
| API-OVL-2 [SOURCED `15-Testing-Plan.md:15`] | transfer closes old row before new insert | sequential + concurrent transfers | never self-trips the EXCLUDE | T2-api | `vitest-api.txt` |
| Q1b [SOURCED `15-Testing-Plan.md:19`] | seeded data | over-capacity HAVING count > capacity query | 0 rows | T3-sql | `sql/q1b-overcapacity.txt` |
| new: A4-DB-01 | direct SQL insert attempt | insert 7th occupant into 6-cap unit; insert overlapping stay bypassing app | both rejected by DB (CHECK / EXCLUDE), error text captured; matches P1 exit at `17-Schedule-Risks.md:13` | T3-sql | `sql/a4-db-rejects.txt` |
| new: A4-UI-01 | assign form open | submit over-capacity / overlapping assignment | inline 409 with server reason verbatim, values preserved (`14-Frontend-Plan.md:11`) | T4-browser | screenshot pair |

### 2.5 A5 - Move-out flow end to end (source: `01-PRD.md:52`, contract flows `05-API-Contract.md:31-32`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| API-MO-1 [SOURCED `15-Testing-Plan.md:15`] | tenancy closing, HMAC + key valid | POST /v1/inspection-requests | 201, inspectionId PENDING, outbox row written; same-key retry 200 DUPLICATE_IGNORED same id (`05-API-Contract.md:13`) | T5-stub + T2-api | `vitest-api.txt` |
| API-MO-2 [SOURCED `15-Testing-Plan.md:15`] | verified charge delivered | POST /v1/verified-charges | exactly one item on final statement + audit row + balance up; duplicate eventId 200 DUPLICATE_IGNORED, still one item (`05-API-Contract.md:17`) | T5-stub + T2-api | `vitest-api.txt` + `sql/q6-audit.txt` |
| API-MO-3 [SOURCED `15-Testing-Plan.md:15`] | bad tenancyId / inspectionId | POST verified-charges | 4xx, full ROLLBACK, zero rows + zero audit | T2-api | `vitest-api.txt` |
| API-RES-1/2/3 [SOURCED `15-Testing-Plan.md:15`] | restriction posted; clearance posted; stale seq post-clearance | assign attempts + stale event | restrict -> RESTRICTED + audit + assign 409; clearance -> AVAILABLE + assign 201; stale -> 409 STALE_REJECTED, state unchanged, no audit flip (`05-API-Contract.md:18-19`, `25`) | T5-stub + T2-api | `vitest-api.txt` |
| API-IDEM-1/2 [SOURCED `15-Testing-Plan.md:15`] | replay eventId; post stale seq/older occurredAt | re-POST | 200 DUPLICATE_IGNORED original body, state unchanged; 409 STALE_REJECTED, last_seq never backward (`05-API-Contract.md:24-25`) | T2-api | `vitest-api.txt` |
| Q4 (Q4a/Q4b) [SOURCED `15-Testing-Plan.md:19`] | tenant transferred | history rows ordered move_in; overlap self-join `a.stay && b.stay` | history 2+ rows, exactly one open (upper NULL); overlap query 0 rows | T3-sql | `sql/q4-history.txt` |
| Q6 [SOURCED `15-Testing-Plan.md:19`] | move-out with duplicate callback replayed | count verified_charge items + read audit_log | exactly one item on ending tenancy; audit_log RESTRICT then CLEAR in order, append-only | T3-sql | `sql/q6-audit.txt` |
| new: A5-UI-01 | close tenancy from UI | observe inbox page then final statement | outbox/inbox rows visible with eventId/seq/status; final statement shows verified charge as individual line with evidence ref (`14-Frontend-Plan.md:11,53`) | T4-browser | screenshot pair (UI inbox + DB inbox row) |

### 2.6 A6 - SUM(allocations) = charge total (source: `01-PRD.md:53`, invariant `04-Billing-Math.md:27`)

| Test ID | Given | When | Then (expected result) | Tool | Evidence artifact |
|---|---|---|---|---|---|
| U-ZVAR-1 [SOURCED `15-Testing-Plan.md:11`] | allocations patched +1c over | commit the run | guard fires, full ROLLBACK, zero rows, error surfaced, row counts both sides unchanged | T1-unit (DB-backed) | `vitest-unit.txt` |
| Q2 [SOURCED `15-Testing-Plan.md:19`] | any seeded cycle with charges | per-charge total vs SUM(allocations) HAVING mismatch (also catches unallocated charges) | 0 rows | T3-sql | `sql/q2-zero-variance.txt` |
| new: A6-UI-01 | run result page | read verify badge; force a mismatch in a scratch copy | badge green on real run; MISMATCH guard renders do-not-print on broken copy (`14-Frontend-Plan.md:45,53`) | T4-browser | screenshot pair |

### 2.7 Supporting tests (FR4 methods, edge rules) - all [SOURCED `15-Testing-Plan.md:11`]

Carried as-is, mapped to requirements rather than acceptances: `U-REM-1/2/3` + `U-TIE` (Largest Remainder exactness, `04-Billing-Math.md:24,35`); `U-VAC-1/2` (vacancy + restricted exclusion, `04-Billing-Math.md:25`); `U-MID-1/2` (occupancy-day vs equal, daterange `[)` pinned); `U-FIX-1/2/3` (fixed sums + pct, `04-Billing-Math.md:19`); `U-SCOPE-1` (room charge never in unit denominator, `04-Billing-Math.md:11`); `U-STATE-1` (paid/partial/unpaid/overdue boundary, `04-Billing-Math.md:28`). Plus `API-AUTH-1/2/3`, `API-RL-1`, `API-CC-1`, `API-TRF-1/2` (`15-Testing-Plan.md:15`). All T1-unit or T2-api; evidence `vitest-unit.txt` / `vitest-api.txt`.

### 2.8 DORMCARE flows

Warning: DORMCARE has no test plan in the record ("not found"; risk `MASTER-PLAN.md:288`, authorship `MASTER-PLAN.md:310`). Every row below is [INFERRED] by mirroring RENTRACK's test shape onto the DORMCARE requirements, and must be re-based on Group 5's plan when it lands. Requirement text is [SOURCED] as cited.

| ID (proposed) | Flow (source) | Given | When | Then (expected) | Tool | Evidence artifact |
|---|---|---|---|---|---|---|
| DC-UNIT-01 | Asset + condition records kept historically, never deleted (`Group-5-DORMCARE-Proposal.md:47`) | asset registered on a unit/room, condition record at move-in | add a later condition record + repair | both records still present; history query returns all snapshots in order | T1-unit + T3-sql | `dormcare/vitest-unit.txt`, `dormcare/sql/condition-history.txt` |
| DC-UNIT-02 | Workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (`RENTRACK...Concept.md:139`; note the proposal's first stage is labeled "(DORMCARE)" at `Group-5-DORMCARE-Proposal.md:58`, naming defect tracked at `MASTER-PLAN.md:34`) | report created | advance through each status; attempt an illegal jump (e.g. REPORTED -> REPAIRED) | legal transitions persist with audit; illegal transition rejected, state unchanged | T1-unit + T2-api | `dormcare/vitest-api.txt` |
| DC-UNIT-03 | 4-way classification Normal Wear / Existing Damage / Tenant-Caused / Undetermined (`Group-5-DORMCARE-Proposal.md:79-84`) | report verified | classify each of the 4 values | each persists; only tenant-caused may become chargeable; non-chargeable is rejected at the RENTRACK boundary with 422 (`10-API-Spec.md:33`) | T2-api | `dormcare/vitest-api.txt` + `vitest-api.txt` |
| DC-UNIT-04 | Move-in baseline vs move-out comparison (`Group-5-DORMCARE-Proposal.md:109-117`) | baseline recorded at move-in for the space | run move-out inspection request | comparison shows pre-existing damage excluded from the charge set; only new tenant-caused damage verified as chargeable | T2-api + T3-sql | `dormcare/sql/baseline-comparison.txt` |
| DC-UNIT-05 | Recurring maintenance: same asset + issue category 3+ times in 6 months flags the asset (`Group-5-DORMCARE-Proposal.md:129`) | 2 prior reports on same asset + category inside 6 months | insert the 3rd | asset flagged for landlord review; a report on a different category or outside 6 months does NOT flag | T1-unit + T3-sql | `dormcare/sql/recurring-flag.txt` |
| DC-UNIT-06 | Preventive schedules: auto-generate tasks, mark overdue, keep next-due (`Group-5-DORMCARE-Proposal.md:145-148`) | schedule configured for an asset | run the generator past the due date | task auto-created; overdue task marked; completed task records next-due date | T1-unit | `dormcare/vitest-unit.txt` |
| DC-API-01 (cross-app) | Move-out integration steps 1-5 (`RENTRACK...Concept.md:186-192`; endpoints `05-API-Contract.md:13,17`) | RENTRACK closing tenancy | full handoff: inspection request out -> DORMCARE compare/verify -> verified charge in | 201 inspectionId; charge lands once on final statement; balances updated; audit rows on both sides (`API-MO-1/2` cover the RENTRACK half) | T5-stub + T2-api | `vitest-api.txt`, `sql/q6-audit.txt`, UAT-09 status row |
| DC-API-02 (cross-app) | Restriction integration steps 6-10 (`RENTRACK...Concept.md:194-200`) | serious issue recorded in DORMCARE | restriction -> attempt assign -> repair -> clearance -> assign | restrict 201 flips RESTRICTED; assign 409 SPACE_RESTRICTED; clearance 201 -> AVAILABLE; assign 201 (`API-RES-1/2/3` cover RENTRACK half) | T5-stub + T2-api | `vitest-api.txt`, UAT-10 status row |
| DC-API-03 (cross-app) | Idempotency + ordering guards (`05-API-Contract.md:24-25`) | same eventId replayed; stale seq posted | re-POST / stale POST | 200 DUPLICATE_IGNORED original; 409 STALE_REJECTED, state unchanged (`API-IDEM-1/2` already assert the receiving side) | T5-stub + T2-api | `vitest-api.txt` |
| DC-API-04 (cross-app) | Live-switch criterion (`17-Schedule-Risks.md:31`) | Group 5 service live (env-only switch) | their service accepts our inspection request; our verifier accepts 3 sample events | both directions succeed with signed HMAC; stub swapped by env var only, no code change | T5-stub + T2-api | `integration/live-switch-checklist.md` + raw responses |

### 2.9 Matrix acceptance checks + effort

- Every A1-A6 has at least: 1 unit/API test, 1 SQL acceptance artifact, 1 UI evidence pair, 1 UAT scenario cross-reference. Verified by reading the four tables above against `01-PRD.md:46-53`.
- Every row has non-empty Given/When/Then/Tool/Evidence cells; no row cites a line that does not contain the claim (spot-check by opening each cited line).
- DORMCARE rows are all flagged provisional until Group 5's plan lands; none of them silently inherits a "must pass" exit status before that.
- Effort: [INFERRED] M to fold this matrix into `test-plan.md` as an appendix (1-2 sessions once the RENTRACK IDs are copy-pasted, ~4-6 h; the DORMCARE rows double after Group 5's plan arrives).

---

## 3. T2 - UAT scenario list (`docs/04-qa/uat-scripts.md`)

Format requirements from `MASTER-PLAN.md:125`: 10-15 scenarios, Given-When-Then, exact data, expected result, role coverage, status columns. [SOURCED]

Script template per scenario (one file section each, status column `Not run | Pass | Fail | Blocked`):
- ID + name; Actor (role per `13-Auth-Security-Audit.md:7`: landlord, admin, tenant, service DORMCARE, system worker; DORMCARE side: landlord/maintenance admin per `RENTRACK...Concept.md:26`)
- Preconditions (exact seed refs `U-1205` / `TEN-1205-*`, cycle `CYC-2026-09`, committed SHA)
- Given-When-Then steps with exact values (money in centavos/PHP as printed)
- Expected result (numbers, status codes, state names)
- Evidence required (which artifact from section 4 proves it)
- Status + executor + date

The 15 scenarios below (target range 10-15, at the cap to cover both subsystems; [INFERRED] selections, flows and figures [SOURCED] as cited):

| ID | Name | Actor | Preconditions | Flow covered | Cross-app |
|---|---|---|---|---|---|
| UAT-01 | Configure the space hierarchy | landlord | seeded PROP-GUADALUPE-01; empty target unit | create unit -> rooms -> bed spaces via `/spaces`; set capacity + AC flags; FR1 (`01-PRD.md:26`) | no |
| UAT-02 | Assign a tenant and hit both booking guards | landlord | U-1205 full at 6/6 | assign 7th tenant (expect 409 CAPACITY); attempt overlapping stay on an occupied bed (expect 409 OVERLAP); free a slot by close, assign succeeds (201); A4 (`01-PRD.md:51`) | no |
| UAT-03 | Transfer a tenant, history survives | landlord | TEN-1205-01 active on BR1-B1 | transfer to another bed; old row end-dated (never UPDATE), new row open; `/history` shows 2+ rows ordered move_in, exactly one open; FR2 (`01-PRD.md:27`) | no |
| UAT-04 | Run the month and read the statement | landlord | seed_unit1205, CYC-2026-09, charges entered | run billing from `/billing`; occupancy grid 6/6; split 1100/1400/500; statement 5550 trace with rule per line; A1 + A2 (`01-PRD.md:48-49`) | no |
| UAT-05 | Run the month twice | landlord | UAT-04 completed | run again with same Idempotency-Key; dupes-skipped on screen; row counts identical; Q3 zero rows; A3 (`01-PRD.md:50`) | no |
| UAT-06 | Pay a bill in two parts and watch status derive | landlord (then tenant read) | bill 5550.00 unpaid | two payments with distinct txn refs; status paid/partial then paid; duplicate txn ref rejected 409; states per `04-Billing-Math.md:28` | no |
| UAT-07 | Tenant sees only their own money | tenant (T-0001) | tenant account exists | login -> statements list shows own rows only; attempt other tenant's statement (404/403), attempt a write (403); FR8 (`01-PRD.md:33`) + `13-Auth-Security-Audit.md:73` | no |
| UAT-08 | Admin guardrails | admin | two landlord properties P-A/P-B, live + revoked sessions | audit read 200; audit UPDATE attempt raises trigger; last-admin demote 409; revoked session 401; missing CSRF 403; `13-Auth-Security-Audit.md:73` | no |
| UAT-09 | Move-out handoff (inspection -> verified charge) | landlord + service DORMCARE (stub) | tenancy ending, stub running (`18-Merge-Readiness.md:23`) | close tenancy -> outbox inspection row -> stub receives -> verified charge emitted -> one item on final statement + audit row; duplicate eventId replay = 200 no change; A5 (`01-PRD.md:52`), steps 1-5 (`RENTRACK...Concept.md:186-192`) | YES (out + in) |
| UAT-10 | Restriction blocks, clearance restores | landlord + service DORMCARE (stub) | bed available, stub running | emit restriction -> space RESTRICTED -> assign attempt 409 -> repair -> emit clearance -> AVAILABLE -> assign 201; stale seq 409 in between; steps 6-10 (`RENTRACK...Concept.md:194-200`) | YES (in) |
| UAT-11 | Damage report to closed case | DORMCARE landlord/maintenance admin | asset registered, condition baseline exists | create report -> verify -> for repair -> repaired -> closed; illegal jump rejected; 4-way classification recorded; `Group-5-DORMCARE-Proposal.md:57-84` | no (DORMCARE-side) |
| UAT-12 | Pre-existing damage is not charged | DORMCARE admin + tenant context | move-in baseline records existing damage | move-out comparison excludes baseline damage; only newly verified tenant-caused amount sent; RENTRACK shows it as individual line with evidence ref; Oquindo feedback item via `MASTER-PLAN.md:52` D5, flow `Group-5-DORMCARE-Proposal.md:109-117` | YES (in) |
| UAT-13 | Recurring problem flags the asset | DORMCARE admin | 2 reports same asset + category within 6 months | 3rd report triggers landlord-review flag; different category does not; `Group-5-DORMCARE-Proposal.md:129` | no |
| UAT-14 | Preventive maintenance generates and ages tasks | DORMCARE admin | schedule configured | generator creates upcoming task; overdue marked after due date; completion writes next-due; `Group-5-DORMCARE-Proposal.md:145-148` | no |
| UAT-15 | Service auth failures are loud and safe | service DORMCARE (negative path) | valid + invalid credentials ready | missing/wrong HMAC 401; skew > 5 min 401; charges-scope credential on restrictions 403; rate-limit burst 429 with zero state change; `05-API-Contract.md:23`, `10-API-Spec.md:11,37`, `15-Testing-Plan.md:15` (API-AUTH-1/2, API-RL-1) | YES (in, negative) |

Role coverage check: landlord (01-06, 09, 10), admin (08), tenant (07), service DORMCARE (09, 10, 12, 15), DORMCARE admin (11-14), worker (implicit in 09 outbox delivery - make it explicit in the script's expected results). All five RENTRACK roles from `13-Auth-Security-Audit.md:7` covered.

### 3.1 T2 acceptance checks + effort

- 15 scenarios (within the 10-15 requirement at `MASTER-PLAN.md:125`); each has actor, preconditions with exact seed refs, GWT steps, expected result, evidence pointer, status column.
- At least 4 cross-app scenarios (UAT-09, 10, 12, 15) covering both REST directions (`05-API-Contract.md:11-19`).
- Every scenario maps to at least one section 2 test ID and one RTM requirement row (section 8 rules).
- Dry-run: each script executed once on seeded data before G4, statuses recorded (execution is Phase 4, `MASTER-PLAN.md:255`).
- Effort: [INFERRED] M to author (2-3 sessions, ~6-9 h); [INFERRED] M to dry-run and capture evidence (2-3 sessions). Phase P1 authoring, P4 execution (`MASTER-PLAN.md:240,255`).

---

## 4. T3 - Evidence convention (`docs/04-qa/evidence/`)

Basis: `MASTER-PLAN.md:126` (every executed check captures output: SQL result, test report, screenshot pair UI + DB row, saved under `docs/04-qa/evidence/` or run logs); "exit code 0 is not evidence; the observed output is" (`MASTER-PLAN.md:223`); every done claim carries artifact + command + observed output + verification level (`MASTER-PLAN.md:299`); execute against a real engine and capture the actual output as proof (`dbms-activity/SKILL.md:63`, artifacts = md + sources + executed output at `dbms-activity/SKILL.md:58`); screenshots never count alone (`15-Testing-Plan.md:7`).

### 4.1 Directory layout + naming [INFERRED, constrained by the cites above]

```
docs/04-qa/evidence/
  index.md                       <- manifest, one row per executed check (see 4.5)
  <YYYY-MM-DD>-<run-label>/      <- one folder per run (e.g. 2026-11-05-g3-exit)
    commit.txt                   <- git rev-parse HEAD + `git status --short`
    environment.txt              <- PG version, node/bun version, DATABASE_URL host (no secrets), seed order state
    vitest-unit.txt              <- full stdout of `bunx vitest run`
    vitest-api.txt               <- full stdout of the API suite
    db-verify.txt                <- full stdout of `bun run db:verify`
    sql/                         <- q1a-occupancy.txt ... q6-audit.txt, one file per acceptance query
    screenshots/<test-id>-ui.png and <test-id>-db.png   <- strict pairs, same test-id
    uat/UAT-NN-status.md         <- one status file per scenario run
    defects.md                   <- only for runs with failures: ID, severity, repro, artifact link
```

Naming: `<test-id>_<artifact>_<YYYYMMDD>.<ext>` for loose files; pairs share the test-id prefix so a UI shot without its DB shot is visible as an orphan by filename alone.

### 4.2 SQL output capture rules [SOURCED + INFERRED]

- Run acceptance SQL through psql with a header block echoed first: test ID (Q1a, A2-SQL-01...), expected result (e.g. "expect 0 rows" / "expect 5550.00"), full command, database name, `select version()`, `now()`, git SHA. Basis: `15-Testing-Plan.md:17` (psql before every rehearsal + defense, save raw output) and `MASTER-PLAN.md:299`.
- Save raw output unedited. PASS/FAIL verdicts go in `index.md`, never by editing the captured file.
- Zero-row queries must show the expectation line plus the literal empty result; exact-value queries must show the value line.
- Required set at every exit: Q1a, Q1b, Q2, Q3, Q4a, Q4b, Q5, Q6 (`15-Testing-Plan.md:19,29`) + A2 5550 check (`11-Migrations-and-Seeds.md:33`).
- Q5 (concurrency) capture includes the `pg_locks` proof that the second session waited (`15-Testing-Plan.md:19`).

### 4.3 Test report capture rules [SOURCED]

- Full stdout of `bunx vitest run` saved per run, unfiltered - exit 8 of `15-Testing-Plan.md:29` requires test output in the evidence pack, and exit 2 requires all `U-*` green.
- Include `bun run typecheck`/`test` gate output when claimed as a merge gate (`16-DevOps-Deploy.md:23,27`).
- Failing runs are captured too, filed under the defect ID; "closed only with failing-test rerun + touched acceptance SQL" (`15-Testing-Plan.md:27`) means a closed defect links: failing capture, fix commit, passing rerun, re-run acceptance SQL output.

### 4.4 UI + DB screenshot pair rules [SOURCED]

- A pair = one UI capture + one DB-row capture of the same assertion, taken in the same run, same test-id prefix. Screenshots never count alone (`15-Testing-Plan.md:7`): the pair must be backed by a SQL file or test report that shows the same value.
- Pair coverage required at exit (mirrors the defense wiring at `14-Frontend-Plan.md:53`): A1 grid + run result vs allocation rows; A2 statement trace (and print sheet) vs bill_items; A3 dupes-skipped vs Q3 counts; A4 inline 409 vs zero inserted row; A5 inbox rows + final statement line vs inbox/audit rows; A6 verify badge vs Q2 output.
- Captures must show enough context to be self-describing: URL or page title, the exact figure, and (for DB shots) the query or psql prompt line. Filesystem dates plus `environment.txt` supply the when.
- M-5 rule applies to every capture session: reset between runs is snapshot restore or seed rerun only; any manual touch of money during a capture run is logged as a defect even if the run recovers (`15-Testing-Plan.md:23`).

### 4.5 Manifest (`evidence/index.md`) format [INFERRED]

Columns: test ID | requirement (A1-A6 / FR-NNN / DC-*) | tool | command run | artifact paths (relative) | verdict PASS/FAIL | executor | date | commit SHA. One row per executed check; the manifest is the RTM's status input (section 8) and the file an examiner opens first.

### 4.6 Explicitly prohibited [SOURCED]

- Claiming done from exit code 0 alone (`MASTER-PLAN.md:223,299`).
- Screenshot-only proof (`15-Testing-Plan.md:7`).
- Passing on a stale commit: "stale-commit-only pass does not count" (`15-Testing-Plan.md:27`).
- Hand-edited money or hand-edited raw outputs (`15-Testing-Plan.md:23` M-5; raw-output rule in 4.2).
- Secrets in any capture: env dump shows host + var names only; `DATABASE_URL`/HMAC secrets never appear (`16-DevOps-Deploy.md:19` forbids secrets in logs/docs).

### 4.7 T3 acceptance checks + effort

- `docs/04-qa/evidence/` exists with `index.md` + the run-folder skeleton; one seeded dry run produces a complete pack (commit.txt, environment.txt, at least one vitest file, one SQL file, one screenshot pair).
- Orphan check passes: every `screenshots/*-ui.png` has a `*-db.png` with the same test-id, and every manifest row points at files that exist.
- Effort: [INFERRED] S to write the convention + scaffold (1 session, ~2-3 h); [INFERRED] S per run to fill it (30-60 min per full run once habitual). Phase P1 scaffold, P4 fills (`MASTER-PLAN.md:240,255`).

---

## 5. Severity levels and defect handling

Inherited verbatim from `15-Testing-Plan.md:27` [SOURCED], extended for the merged system [INFERRED additions marked]:

| Level | Definition (inherited) | Merged-project examples |
|---|---|---|
| S1 blocker | wrong money, data loss/corruption, cross-tenant/property leak, missing/wrong auth, any A1-A6 path dead; fix immediately, no defense until closed | any of the above; cross-system leak (DORMCARE event writes wrong tenancy); HMAC bypass accepting unsigned ingest |
| S2 high | acceptance feature fails under demo conditions, contract code/body diverges, ROLLBACK incomplete; fix before exit | DORMCARE flow (workflow, classification, baseline comparison, recurring flag) failing under demo conditions; openapi.yaml vs Zod drift; stub/live response shape divergence |
| S3 medium | off-script edges, degraded UX, missing rule name on report line, non-blocking format; fix if time else list with owner + impact | UAT step wording/UX issues; inbox display missing eventId column |
| S4 low cosmetic | cosmetic | label text, spacing, badge wording (including the "(DORMCARE)" stage label, `MASTER-PLAN.md:34`) |

Triage rules [SOURCED `15-Testing-Plan.md:27`]: money is always S1; red A1-A6 is at least S2; a pass on a stale commit does not count; a defect closes only with a failing-test rerun plus the touched acceptance SQL.

Handling [SOURCED + INFERRED]: defect ledger lives in `docs/04-qa/evidence/<run>/defects.md` plus the manifest's FAIL rows; S3/S4 accepted at exit must be listed with owner + impact (`15-Testing-Plan.md:29` item 6). Defect IDs: `D-NNN`, stable, referenced from the RTM status column (section 8).

Acceptance checks: every defect row has severity, repro command, artifact link, and (when closed) rerun artifacts. Effort: [INFERRED] S (part of each run, no separate authoring).

---

## 6. Exit criteria

Entry criteria [SOURCED `16-DevOps-Deploy.md:51`]: main clean with `rg bun:` clean; migrations applied; both seeds loaded; `db:verify` green; api health 200; web dist preview works; worker drained.

Inherited exit criteria, all on a frozen commit, verbatim from `15-Testing-Plan.md:29` [SOURCED]:
1. A1-A6 green with named evidence (A1 U-A1+Q1a; A2 U-A2; A3 U-DUP-1+Q3; A4 CAP-1+OVL-1+Q1b; A5 MO-1/2+RES-1/2+Q6; A6 U-ZVAR-1+Q2).
2. `bunx vitest run` all `U-*` green.
3. API suite green including 401/403/409/429 paths.
4. Q1b/Q2/Q3/Q4b zero rows; Q1a/Q4a/Q5/Q6 exact.
5. Two consecutive full demos with no manual DB fixes (M-7).
6. Zero open S1/S2; S3/S4 listed with owner + impact.
7. Any post-freeze change invalidates 1-5; full re-run before the tag moves.
8. Evidence pack in one folder: test output, Q1-Q6 raw, screenshots, timings.

Merged-project additions [INFERRED, each grounded]:
9. DORMCARE-side flows (DC-UNIT-01..06) executed green, or explicitly waived in writing with the reason (Group 5 plan absence, `MASTER-PLAN.md:288`) - a silent skip is not an exit.
10. Cross-app suite green against the stub (DC-API-01..03, `18-Merge-Readiness.md:21`), and live-switch criterion met if the peer is live (`17-Schedule-Risks.md:31`).
11. UAT: all 15 scenarios executed, statuses recorded, zero FAIL on A1-A6-linked scenarios (T2, `MASTER-PLAN.md:125,255`).
12. RTM coverage reported: every Must requirement has >= 1 passing test and >= 1 evidence artifact; report attached at G4 (`MASTER-PLAN.md:255`).
13. Evidence manifest complete: no orphan screenshot pairs, no missing `commit.txt` for a cited run (section 4).

Gate mapping: items 1-8 gate G3 (integration proven) and G4 (demo freeze) in Phase 4 (`MASTER-PLAN.md:255`); the rubric-derived exit, if the prof's differs, replaces these only after OQ-A is answered (`MASTER-PLAN.md:305`).

Acceptance checks: a reviewer can tick items 1-13 by opening the evidence folder alone, with no oral confirmation. Effort: [INFERRED] L overall for full execution + pack (4+ sessions across Phase 4); each individual item is S-M.

---

## 7. Vitest + real-Postgres strategy (beginner team)

Fixed constraints from the record [SOURCED]:
- "no mocks for DB"; approach = Vitest + real PG16/PGlite (`MASTER-PLAN.md:124`).
- Local plain PG16 is the graded authority; Neon is the demo face only (`16-DevOps-Deploy.md:11`, `MASTER-PLAN.md:30`).
- The existing plan already names the API layer's isolation unit: "Vitest + Hono app.request(), disposable PG16 schema" (`15-Testing-Plan.md:13`).
- The system under test commits by design: billing run is one ACID unit, BEGIN/COMMIT once, ROLLBACK on variance (`15-Testing-Plan.md:7`; tx sketch at `08-ERD-and-DDL.md:99`); each ingest is one tx (`05-API-Contract.md:26`).
- Concurrency must be observable on a real server: two sessions, `SELECT FOR UPDATE` blocking, `pg_locks` proof (`15-Testing-Plan.md:19`; `11-Migrations-and-Seeds.md:33`).
- Real extensions are required: `btree_gist` before the EXCLUDE constraints (`11-Migrations-and-Seeds.md:11`), three partial GiST EXCLUDEs on daterange (`11-Migrations-and-Seeds.md:15`).
- Env name already reserved: `TEST_DATABASE_URL` (`MASTER-PLAN.md:132`).
- Team: 8 members, mixed availability (`MASTER-PLAN.md:40`, RK6 at `MASTER-PLAN.md:285`).

### 7.1 The three options compared

| Option | How it would work here | Fits the record? | Cost for a beginner team |
|---|---|---|---|
| A. Transaction rollback per test | open tx, run, roll back; no persistent rows | No as a general harness [INFERRED]: the app commits on purpose (billing tx, ingest tx), `app.request()` calls take their own pooled connections so a harness-level tx cannot span them, and Q5/`pg_locks` need real committed sessions across two connections (`15-Testing-Plan.md:19`). Also cannot exercise the migration up/down chain (`11-Migrations-and-Seeds.md:7`) | Low setup, high confusion: tests would have to fight the SUT's own tx handling; debugging rolled-back state is the classic beginner trap |
| B. Schema-per-test on real PG16 | one test DB; migrations applied once to a template; each test file gets a disposable schema/DB (clone or `CREATE SCHEMA` + `search_path`), dropped on teardown | Yes [SOURCED]: it is literally what the plan already says ("disposable PG16 schema", `15-Testing-Plan.md:13`); keeps graded-truth engine (`16-DevOps-Deploy.md:11`), extensions (`11-Migrations-and-Seeds.md:11`), real commits, 2-session concurrency, and psql acceptance on the same engine (`15-Testing-Plan.md:17`) | One-time plumbing (per-file DB URL or search_path); template clone makes per-test cost low; suite should run serially per file to avoid cross-talk |
| C. PGlite | embedded in-process Postgres for tests | Only mentioned once in the whole workspace, with no evaluation (`MASTER-PLAN.md:124`; search for PGlite/schema-per-test/rollback-evaluation = "not found") [SOURCED absence]. Parity with graded local PG16 - especially `btree_gist`, GiST EXCLUDEs, daterange, and `pg_locks` behavior - is unverified in this record | Zero server setup is attractive, but every acceptance artifact is psql against real PG (`15-Testing-Plan.md:17`) and the defense runs on local/Neon PG16 (`16-DevOps-Deploy.md:11`); running the suite twice to prove parity doubles the maintenance a beginner team cannot afford |

### 7.2 Recommendation [INFERRED]

Adopt B (schema-per-test on real PG16) as the default harness, keep A's spirit only where it is free (pure billing-core math tests that need no DB at all, `15-Testing-Plan.md:9`), and defer C.

Reasons, in order:
1. It is the strategy the existing plan already names (`15-Testing-Plan.md:13`), so nothing has to be re-argued with Group 4.
2. Graded truth is local PG16; a test harness on the same engine removes a whole class of "passes in tests, fails in demo" bugs, which is the failure mode that would actually sink the defense (`MASTER-PLAN.md:223`).
3. The DB-specific suite in `MASTER-PLAN.md:124` (constraints, transactions, RI, seeds, migrations, concurrency) cannot be honestly tested on anything weaker than a real server: EXCLUDE constraints need `btree_gist` (`11-Migrations-and-Seeds.md:11`), concurrency needs `pg_locks` (`15-Testing-Plan.md:19`), migrations need an empty database (`16-DevOps-Deploy.md:51`).
4. Beginners understand "fresh database per test file" without learning transaction-isolation subtleties; option A requires understanding connection pooling, autocommit, and why nested tx breaks - knowledge the team does not need for this project.
5. PGlite stays on the deferred list: evaluate it later only if a documented parity check proves extension + constraint behavior identical, then use it solely for the fast inner dev loop, never for acceptance evidence.

Concrete recipe [INFERRED, names from cited lines]:
1. `TEST_DATABASE_URL` points at a disposable database; `DATABASE_URL_DIRECT` runs migrations into a template DB once per suite (`11-Migrations-and-Seeds.md:11` DIRECT-only rule).
2. Per test file: clone the template (or `CREATE SCHEMA t_<file>` + `SET search_path`), point the Hono app's pool at it, run, drop. Teardown must run even on failure.
3. API tests use Hono `app.request()` - no live server (`15-Testing-Plan.md:7,13`).
4. Concurrency tests (Q5, API-CAP-3, U-DUP-2) opt out of rollback-style isolation and run against one cloned DB with two real clients.
5. psql acceptance (Q1-Q6) runs against the seeded clone, output captured per section 4; `bun run db:verify` output saved alongside (`16-DevOps-Deploy.md:27`).
6. Merge gate stays the documented one: `bun install --frozen-lockfile`; typecheck + test (`16-DevOps-Deploy.md:23`).

Acceptance checks: (a) a suite run produces zero rows in the template DB afterwards (no leakage - assert with a row-count probe); (b) the same test file passes twice in a row from a clean template; (c) Q5 shows `pg_locks` blocking proof in captured output; (d) no test connects to the demo/graded database. Effort: [INFERRED] M (2-3 sessions, ~6-9 h including the leakage probe).

---

## 8. RTM linkage rules

Row shape is fixed by `MASTER-PLAN.md:88`: one row per requirement with ID, statement, MoSCoW, entities affected, constraint, test IDs, status, owner. ID scheme from `MASTER-PLAN.md:211`: `FR-NNN`, `NFR-<QUALITY>-NNN`, `UC-NN`, `TC-NNN` where the test ID embeds the parent; stable, never recycled.

Rules [INFERRED, each grounded]:
1. Every acceptance A1-A6 gets an `FR`/`UC` row in the merged PRD (`MASTER-PLAN.md:86` requires acceptance criteria including A1-A6 and DORMCARE flows) and lists at least: one unit/API test ID, one SQL artifact ID, one UAT scenario ID (mirrors exit item 1 at `15-Testing-Plan.md:29`).
2. Every test ID appears in exactly the RTM rows it verifies; a test with no requirement row is an orphan and gets deleted or a requirement is written - no free-floating tests (`TC-NNN` embeds the parent, `MASTER-PLAN.md:211`).
3. No Must-have requirement ships without at least one executed, passing test; the G4 report is computed from the RTM, not eyeballed (`MASTER-PLAN.md:255` "RTM coverage reported"; count-by-script rule from `MASTER-PLAN.md:199` "never eyeball").
4. Entities and constraints columns are filled from the data docs: each requirement names the tables it touches and the constraint that enforces it (e.g. A4 -> `tenancy` EXCLUDE + capacity tx check, `11-Migrations-and-Seeds.md:15`; A6 -> UQ(charge,tenancy) + in-tx zero-variance, `11-Migrations-and-Seeds.md:17`).
5. Status values (one vocabulary for RTM + manifest + UAT): `not-written | written | automated | executed-pass | executed-fail | blocked | waived`. `waived` requires a written reason (used only for item 9 of section 6).
6. The evidence path is part of the row: status `executed-pass` without a manifest row pointing at a real file is treated as `not-written` (`MASTER-PLAN.md:299`).
7. Change control: test IDs and requirement IDs freeze with migrations + `openapi.yaml` and update in the same commit (`15-Testing-Plan.md:7`); renames are forbidden after freeze - new tests get new IDs (`MASTER-PLAN.md:211`).
8. DORMCARE rows stay `not-written` until Group 5's plan lands; do not pre-fill them with inferred IDs (`MASTER-PLAN.md:288,310`).
9. Coverage report format: rows grouped by requirement with counts (tests written / executed-pass / evidence files), produced by script over `rtm.md` + `evidence/index.md`.

Acceptance checks: script asserts (a) zero orphan test IDs, (b) zero Must rows with empty test IDs, (c) every `executed-pass` resolves to an existing evidence file, (d) A1-A6 each show >= 3 linked artifacts (unit/API, SQL, UAT). Effort: [INFERRED] S to set up + S per audit run (~1-2 h each).

---

## 9. Work package summary - acceptance checks and effort

| WP | Output | Key acceptance checks | Effort [INFERRED] | Phase / gate |
|---|---|---|---|---|
| T1 | `docs/04-qa/test-plan.md` | 12 sections per 1.1; inherited catalog intact (1.2); merged additions present (1.3); critique pass logged | M (8-12 h) | P1 / G1 (`MASTER-PLAN.md:240`) |
| Matrix | test-plan appendix (section 2) | every A1-A6 row has tool + evidence; DORMCARE rows flagged provisional; no bad line cites | M (4-6 h) | P1 |
| T2 | `docs/04-qa/uat-scripts.md` | 15 scenarios with actor/preconditions/GWT/expected/status; >= 4 cross-app; role coverage complete | M to author (6-9 h) + M to dry-run (6-9 h) | P1 author / P4 execute (`MASTER-PLAN.md:255`) |
| T3 | evidence convention + `docs/04-qa/evidence/` | scaffold + one complete dry-run pack; orphan-pair check passes | S (2-3 h) + S per run | P1 scaffold / P4 fill |
| Harness | schema-per-test Vitest setup | leakage probe zero rows; repeat-run green; Q5 `pg_locks` proof; never touches demo DB | M (6-9 h) | P2-P3 |
| Severity/exit | sections 5-6 of test-plan | 13 exit items tickable from the evidence folder alone | S (fold into T1) | P4 / G3+G4 |
| RTM rules | `rtm.md` + coverage script | 4 script assertions in section 8 pass | S + S per audit | P1 rule, P4 report |
| Full execution | final evidence pack | items 1-13 of section 6 on a frozen commit | L (4+ sessions) | P4 / G3-G4 |

Totals [INFERRED]: authoring side ~3 sessions (T1 + matrix + T2 + T3 + RTM rule), execution side ~4-6 sessions (harness, dry-run, UAT, exit pack). No estimate file exists in either group's record ("not found"); calibrate against `17-Schedule-Risks.md:3` (~3 sessions/week) and cut scope, never tests (`MASTER-PLAN.md:261`).

---

## 10. Risks and open questions

Risks [SOURCED cites, mitigation INFERRED]:
- R-QA1 DORMCARE has no planning set: DC rows cannot be finalized; mitigation - ship RENTRACK-side T1/T2 first, mark DC sections provisional, re-base when Group 5 lands (`MASTER-PLAN.md:288`, OQ-F `MASTER-PLAN.md:310`).
- R-QA2 Unknown graded rubric: internal exit criteria may not match the prof's; mitigation - answer OQ-A at Oct 3 before locking exit wording (`MASTER-PLAN.md:25,305`).
- R-QA3 Source conflict on the occupancy gate (4/6 vs 6): `17-Schedule-Risks.md:13` says 4/6, `11-Migrations-and-Seeds.md:33` rules gate stays 6; mitigation - state the ruling once in test-plan section 5 and fix the stale wording (`11-Migrations-and-Seeds.md:33` asks for exactly this).
- R-QA4 Evidence capture friction on OneDrive (locks/CRLF when many captures land at once); mitigation - one runner per run folder, retry-once rule (`MASTER-PLAN.md:283` RK4).
- R-QA5 Two subgroups drift on contract, so integration tests go green against a stale stub; mitigation - contract freeze at G2, stub-first, one contract owner (`MASTER-PLAN.md:282` RK3).

Open questions:
- OQ-QA1 Does the prof expect a specific test-document format (IEEE 829 vs IM Module 8 style)? [Carl, at Oct 3; depends on OQ-A]
- OQ-QA2 Who executes UAT - both subgroups jointly or one pair? [TBD via RACI, `MASTER-PLAN.md:77`]
- OQ-QA3 Are DORMCARE-side DC IDs accepted as provisional, or must T1 wait for Group 5's plan? [Team, Phase 1]

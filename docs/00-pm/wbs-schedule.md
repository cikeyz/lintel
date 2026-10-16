# Lintel WBS and Milestone Schedule

Version: 0.1. Date: 2026-10-13. Owner: Carl Kristian Ortiz.
Status: provisional dependency plan; deadline, rubric, and member availability are unconfirmed. Changes enter change-log.md.

## Two-level WBS

The catalog retains its stable artifact IDs. The old two-system C3/C4 and B3 packages are re-scoped to internal seams and contract rules, not implemented as a transport bridge. Estimates are proposed half-day units of effort, not elapsed dates or assigned member commitments. Existing documents still need review; zero means the artifact already exists and only operational verification remains.

| WBS | Artifact | Deliverable / scope | Accountable | Estimate | Phase | Completion evidence |
|---|---|---|---|---|---|---|
| 1.0 | Repo foundation | Repository and collaboration rules | Carl | - | P0 | 1.1-1.3 |
| 1.1 | R1 | Repo settings and current remote verification | Carl | 0.5 | P0/P1 | Observed settings, branch, and tree |
| 1.2 | R2 | Foundation documents and environment template | Carl | 0.5 | P0/P1 | Paired status and hygiene checks |
| 1.3 | R3 | PR/issue forms and path ownership | Carl | 0.5 | P0/P1 | Independent routing review |
| 2.0 | PM | P1-P6 and working cadence | Carl | - | P1 | 2.1-2.6 |
| 2.1 | P1 | Charter and measurable objectives | Carl | 1 | P1 | Reviewed charter |
| 2.2 | P2 | WBS, gates, and relative schedule | Carl | 1.5 | P1 | Scripted catalog coverage and estimates |
| 2.3 | P3 | RACI, path ownership, and working agreement | Carl | 1 | P1 | One A per row; accepted task writers |
| 2.4 | P4 | Scored risks and contingency owners | Carl | 1 | P1 | Risk-score output and review log |
| 2.5 | P5 | Append-only change log and parking lot | Carl | 0.5 | P1 | Decisions linked to changes |
| 2.6 | P6 | Minutes/status templates and current record | Carl | 0.5 | P1 | True status; no invented approvals |
| 3.0 | Requirements | Q1-Q3 and traceability | Carl | - | P1 | 3.1-3.3 |
| 3.1 | Q1 | PRD, glossary, FR/NFR, priorities | Carl | 1 | P1 | Requirement and ruling consistency |
| 3.2 | Q2 | Use cases and actor diagram | Carl | 1 | P1 | Alternate flows and rendered diagram |
| 3.3 | Q3 | RTM and coverage checker | Carl | 1.5 | P1 | IDs, owners, BR links, test-spec coverage |
| 4.0 | Data | D1-D8, one PostgreSQL schema | Carl | - | P1/P2 | 4.1-4.8 |
| 4.1 | D1 | ERD, merge log, Chen/logical exports | Carl | 2 | P1 | Count, key/cardinality, provenance checks |
| 4.2 | D2 | Field-level dictionary | Carl | 1 | P1 | DBML/dictionary parity |
| 4.3 | D3 | Normalization and FD evidence | Carl | 0.5 | P1 | Keys, FDs, and deliberate snapshots reviewed |
| 4.4 | D4 | Named constraints and query indexes | Carl | 1 | P1 | References and migration placement checked |
| 4.5 | D5 | Ordered migrations and schema mirror | Carl | 5 | P2 | Clean PG16 apply and reverse-chain drill |
| 4.6 | D6 | Deterministic seeds and golden fixture | Carl | 3 | P2 | Row counts, A1/A2 money, rerun evidence |
| 4.7 | D7 | Internal damage and restriction flow | Carl | 1 | P1 | Baseline and final-charge trace |
| 4.8 | D8 | Course Module 7 mapping note | Carl | 0.5 | P1 | Fused topology explained honestly |
| 5.0 | Contract | C1-C4, internal HTTP only | Carl | - | P1/P2 | 5.1-5.4 |
| 5.1 | C1 | OpenAPI and endpoint inventory | Carl | 2.5 | P1 | Dedicated PR and both module reviews |
| 5.2 | C2 | Zod mirror and drift checks | Carl | 2 | P1/P2 | Schemas, routes, fixtures agree |
| 5.3 | C3 | Internal seam specification | Carl | 0.5 | P1 | Same-transaction boundaries; no wire events |
| 5.4 | C4 | Session/error/idempotency wire rules | Carl | 0.5 | P1 | Consistent API/security documents |
| 6.0 | Architecture | A1-A3 | Carl | - | P1 | 6.1-6.3 |
| 6.1 | A1 | Context, containers, deployment | Carl | 1 | P1 | Sources and renderable diagrams |
| 6.2 | A2 | ADR set and current ruling authority | Carl | 1.5 | P1 | Accepted/proposed status distinguished |
| 6.3 | A3 | Security, scope, audit, privacy | Carl | 1.5 | P1 | Role matrix and controls mapped |
| 7.0 | QA | T1-T3 | Alfonso | - | P1/P3/P4 | 7.1-7.3 |
| 7.1 | T1 | Test plan and acceptance test specs | Alfonso | 1.5 | P1 | All anchors and rollback/race cases specified |
| 7.2 | T2 | UAT scripts | Alfonso | 1 | P1/P3 | Exact inputs and expected output; execution later |
| 7.3 | T3 | Evidence convention and manifest | Alfonso | 0.5 | P1 | Reproducible output and honest status |
| 8.0 | Operations | O1-O2 | Carl | - | P1/P5 | 8.1-8.2 |
| 8.1 | O1 | Environment, deploy, restore, rollback | Carl | 1 | P1 | Planned vs probed command inventory |
| 8.2 | O2 | User manual and demo guide | Carl | 1.5 | P5 | Verified UI steps and recovery guide |
| 9.0 | Presentations | X1-X2 | Carl | - | P0/P4/P5 | 9.1-9.2 |
| 9.1 | X1 | Re-presentation and actual answer capture | Carl | 1 | P0, deferred | Real session evidence and minutes |
| 9.2 | X2 | Defense deck, demo script, submission | Carl | 2 | P4/P5 | Two rehearsal outputs; submission receipt |
| 10.0 | Build | B1-B3, modules in one app | Carl | - | P2-P4 | 10.1-10.3 |
| 10.1 | B1 | Ledger routes, billing engine, UI | Carl | 10 | P2-P4 | A1-A4/A6 and role/concurrency evidence |
| 10.2 | B2 | Upkeep routes and UI | Carl | 8 | P2-P4 | AC-D1..AC-D6 and condition/repair history |
| 10.3 | B3 | In-process seam execution and rehearsals | Carl | 4 | P3/P4 | A5 chain, atomic rollback, two rehearsals |

Compute group count, leaf count, and effort from this table in the PM evidence check. The fixed catalog has 10 groups and 37 leaves. Do not count grouping rows or requirement aliases as extra effort.

## Gates and dependencies

| Gate | Entry | Exit | Owner | Window |
|---|---|---|---|---|
| G0 | Existing ERD/deck/damage draft and questions | Actual presentation and answer capture | Carl | Postponed; new date unconfirmed. CONT-01 authorizes continuation. |
| G1 | Requirements/data drafts and continuation authority | PM, requirements, data, contract authoring, architecture, test/UAT/evidence plan, and runbook reviewed; traceability and Must ceiling checked; scope/schema freeze recorded | Carl | Current authoring, then independent review |
| G2 | Reviewed G1 and dedicated contract review | Migrate/seed/verify on clean PG16; YAML/Zod drift green; contract freeze with second reviewer and version | Carl | After G1 |
| G3 | G2 data/contract | Cross-module A5 and care flows executed; coverage and bug triage captured | Carl | After G2 |
| G4 | G3 evidence and stable demo seed | Zero S1/S2; two consecutive clean rehearsals; offline/restore proof | Carl | Before defense |
| G5 | G4 and confirmed submission instructions | Manual, final deck, evidence package, release tag, and actual submission | Carl | Deadline unconfirmed |

Critical chain: schema rulings -> reviewed G1 -> migration/seed/contract G2 -> routes/UI and A5 G3 -> two rehearsals G4 -> submission G5. Architecture, PM, test specifications, and contract authoring can progress independently during the current authoring stage. Database or API correctness is never inferred from a document check.

## Backward plan

Let D be the confirmed submission date and S the confirmed working-session capacity. Until D and S exist, the backward plan is a dependency chain, not a calendar promise:

1. Reserve submission packaging at D and one final working session for O2/X2 and evidence collation.
2. Reserve two consecutive clean rehearsal sessions before packaging, plus a recovery buffer. No dependency bumps in the 48 hours before defense.
3. Place G3 before rehearsals, allowing defect fixes and a repeat of affected checks.
4. Place G2 before route implementation merges; budget clean apply, deterministic seeding, verification, and restore rehearsal.
5. Place G1 review before migration authoring. Use the leaf estimates and actual team availability to assign dates backward through the critical chain.

Carl records the resulting dates and effort calculation in the change log when the course date arrives. If the chain does not fit, cut or swap scope through the PRD/RTM process; preserve the correctness, review, and evidence gates.

## Assumptions and ready tasks

The canonical docs layers are the existing committed folder scheme. The stack and local-PG16 truth remain inherited decisions. No member availability, care lead, presentation date, rubric weight, or final due date is assumed. A task reaches Ready only with a named writer/reviewer, requirement IDs or an operational exemption, allowed paths, concrete output, and observed acceptance checks.

Next data-build task after G1 review: migration 001 with btree_gist, then hierarchy 002, tenancy guards 003, billing/views 004, identity/session prerequisites 005, audit 006, and care 007-010. Use the reviewed live catalog; never execute the frozen planning snapshot verbatim.

Sources: ../reference/planning-snapshot/DBMS-MERGED-PROJECT-MASTER-PLAN.md sections 3 and 6; ../reference/planning-snapshot/consolidation/C09-implementation.md sections 5-7; charter.md; raci.md; risk-register.md; minutes/2026-10-13-continuation.md.


Current implementation proposal: D5/D6/T3 has an isolated 001-014 PG16 foundation
and native evidence after the merged technical schema review. Formal G1/G2
freeze and human/module sign-off are still unrecorded. This preparatory candidate
does not waive the critical-chain gates or mark B1/B2 routes, billing generation,
scheduler, UI or defense rehearsal complete; see the current status record.

# Lintel Project Charter

Version: 0.1. Date: 2026-10-13. Owner: Carl Kristian Ortiz.
Status: authored baseline for review. Work is authorized by CONT-01; team and instructor sign-off remain unrecorded.

## Purpose

Lintel is the merged CMPE 401 Database Management Systems project of Groups 4 and 5, BSCpE 4-6, PUP Manila. One application, one PostgreSQL 16 database, and one UI connect rental and billing records with property condition and maintenance records. The system helps a landlord explain occupancy, each tenant's charges, historical condition, and whether a space is ready for assignment.

## Objectives and measurable success

| Objective | Required observation | Authority |
|---|---|---|
| Reproduce utility allocation | A1 totals 1100/1400/500; A6 reports zero charge-allocation mismatches. | PRD A1, A6; FR-004 |
| Explain a statement | 4000 + 500 + 600 + 200 + 250 + 0 = 5550, with the rule and inputs per utility line. | PRD A2; FR-005 |
| Preserve rerun and occupancy correctness | A second billing run inserts zero duplicate rows; capacity and overlap attempts are rejected without partial writes. | PRD A3, A4 |
| Prove the internal move-out chain | Inspection, baseline comparison, authorized tenant-caused charge, final statement, restriction, and clearance have captured transaction evidence. | PRD A5; FR-007, FR-012, FR-018..FR-023 |
| Preserve care records | The five damage stages and four classifications work; baseline and repair history remain available. | AC-D1..AC-D3; FR-009..FR-012, FR-015 |
| Prove maintenance behavior | Three same-asset/category reports in six months trigger review; schedules produce tasks and overdue is derived. | AC-D4, AC-D5; FR-013, FR-014 |
| Deliver a reviewable and reproducible project | G1 documentation, G2 clean-PG16 data and contract evidence, G3 flows, G4 rehearsals, and G5 submission artifacts are indexed. | wbs-schedule.md |

These are project criteria from the PRD, not claimed grading weights. The rubric and deadline remain unconfirmed.

## Scope

Lintel Ledger covers spaces, versioned rates, tenancy and transfers, recurring rent, exact utility allocation, payments, statements, deposit settlement, and append-only occupancy and money history. Lintel Upkeep covers assets, conditions, inspections, damage classification and verification, repairs, preventive tasks, recurring issue detection, and restriction/clearance. Shared core covers the three-role account model, property scope, sessions, audit, and the internal transaction seams. The requirements remain the PRD and RTM; this charter adds no feature.

Won't: marketplace or public booking, IoT or smart meters, payment gateway, utility-provider import, electronic agreements, AI fault assignment, legal-responsibility automation, portfolio forecasting, and a second application/database or cross-system event bridge. No universal fairness claim is made for an allocation method.

MoSCoW priorities and effort are recorded with the requirement baseline. G1 requires a script-computed Must ceiling of 60 percent and an explicit Won't list. Unknown estimates or missing reviews do not count as a passed gate.

## Deliverables and responsibility

| Area | Deliverables | Current accountable owner |
|---|---|---|
| Ledger / Group 4 | Rental and billing requirements, data build, routes, billing engine, UI, seeds, and evidence. | Carl; existing execution pairs in raci.md |
| Upkeep / Group 5 | Care requirements, assets/conditions, damage/inspection/repair and maintenance flows, and evidence. | Carl until a named care writer is accepted |
| Shared | PM, API contract, architecture, security, deployment, schema integration, and presentation records. | Carl |
| QA | Test plan, UAT, captured outputs, and evidence index. | Alfonso Paulo |

One writer owns a path at a time. Membership is not proof of an accepted assignment; the Group 5 internal split is an explicit staffing risk.

## Milestones

| Gate | Exit | Schedule state |
|---|---|---|
| G0 | Presentation and actual answer capture. | Postponed; CONT-01 authorizes continuing without declaring it passed. |
| G1 | Reviewed scope/schema and complete authoring pack, coverage and priorities checked. | Current work; relative schedule only. |
| G2 | Migrations, deterministic seeds and verification on clean PG16; API contract frozen with both reviewers. | After G1 review. |
| G3 | Cross-module flows and RTM evidence proven. | After G2. |
| G4 | Zero S1/S2 issues and two consecutive clean rehearsals, including offline recovery. | Before defense. |
| G5 | Submission package, manual, deck, evidence, and release tag. | Deadline unconfirmed. |

## Authority and stakeholders

Carl is PM, repository administrator, and merge authority. Alfonso is the current QA path owner. Group 4 execution pairs are Rey Alferez with Xian Patanao for data/API review, and Carl with Alfonso for contracts/UI review. Group 5 membership is Ma. Kristina Espina, Vince Gonzaga, Mark Jalandoni, and Leonard Manglicmot; no subgroup lead or internal path split is confirmed by the sources.

Engr. Florinda Hortal Oquindo sets the course rubric and deadline. The eight members and PUP Manila are stakeholders. Internal authoring decisions follow the user's autonomous-work instruction; they do not substitute for instructor answers or reviewer approvals. CONTRIBUTING.md remains the merge procedure.

## Top risks and sign-off

Current top risks: RK2 (instructor interpretation), RK6 (availability), RK9 (care ownership), RK10 (rubric/deadline), and RK13 (scope leakage). See risk-register.md for scores and controls.

| Role | Name | Signature / date |
|---|---|---|
| PM / repository owner | Carl Kristian Ortiz | Not recorded |
| Ledger review representative | Group 4, named reviewer at PR review | Not recorded |
| Upkeep review representative | Group 5, named reviewer at PR review | Not recorded |
| QA | Alfonso Leon Paulo | Not recorded |
| Instructor, noted | Engr. Florinda Hortal Oquindo | Not recorded |

Sources: ../01-requirements/prd.md; ../01-requirements/rtm.md; ../../README.md; ../../.github/CODEOWNERS; ../reference/planning-snapshot/blueprint/03-wp-pm-foundation.md section 6; ../reference/planning-snapshot/consolidation/C09-implementation.md sections 2.3 and 7; minutes/2026-10-13-continuation.md.

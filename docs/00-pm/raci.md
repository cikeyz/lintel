# Lintel RACI and Working Agreement

Version: 0.1. Date: 2026-10-13. Owner: Carl Kristian Ortiz.
Status: authoring baseline for review. Current accountability follows CODEOWNERS; execution roles follow the planning record. No new assignment is claimed as accepted.

## RACI

A = one accountable person. R = execution role or named source-backed pair. C = consulted. I = informed. A and R may be the same person; A is not permission to self-approve a PR.

| Activity | Accountable | Responsible | Consulted | Informed |
|---|---|---|---|---|
| Gate decision and course coordination | Carl Kristian Ortiz | Carl | Instructor; both module review representatives | All eight members |
| Scope and change control | Carl Kristian Ortiz | Carl | Module writers; Alfonso | Team |
| Data model, migrations, and seeds | Carl Kristian Ortiz | Rey Alferez; Xian Patanao reviews | Care writer; Alfonso | Team |
| API contract and freeze | Carl Kristian Ortiz | Carl; Alfonso reviews | One representative from each module | Team |
| Ledger backend and billing engine | Carl Kristian Ortiz | Xian Patanao; Rey Alferez reviews | Carl; Alfonso | Group 5 |
| Upkeep implementation | Carl Kristian Ortiz | Group 5; one named writer before a task reaches Ready | Ledger writer; Alfonso | Group 4 |
| Shared auth, audit, and internal seams | Carl Kristian Ortiz | Carl; one writer named per task | Both module writers; Alfonso | Team |
| UI and deployment/recovery | Carl Kristian Ortiz | Alfonso Paulo | Xian; Carl | Team |
| QA, UAT, and evidence | Alfonso Leon Paulo | Alfonso; implementation writer captures output | Both module writers; Carl | Team |
| PM documents and status | Carl Kristian Ortiz | Carl; task writer records decisions | Team | Instructor when requested |
| Repo governance and merges | Carl Kristian Ortiz | Carl | Independent path reviewer | Team |
| Presentations and submission | Carl Kristian Ortiz | Carl; speakers and scribe named when rescheduled | Both groups; Alfonso | Instructor |

Carl remains the accountable care owner while the Group 5 authoring split is unconfirmed. This closes an ownerless planning row without fabricating a subgroup lead. Group 5 membership alone does not authorize concurrent writes to the same folder.

## Path ownership

The active routing file is ../../.github/CODEOWNERS: Carl owns governance, contracts, db, and docs; Alfonso owns docs/07-testing. Application paths do not exist yet. Before an application task reaches Ready, name its sole writer, allowed paths, and independent reviewer in the task card. A future path split is a reviewed CODEOWNERS change, not an implied assignment here.

## Decisions, cadence, and escalation

Discuss a disagreement using the PRD, accepted ADRs, and constraint catalog. The one accountable owner records an internal ruling if consensus stalls. Course criteria come from the instructor. New scope enters the append-only change log with an equal-work swap; API and schema contracts use dedicated PRs.

Proposed planning cadence: three working sessions per week and one written status update weekly. This is a scheduling assumption, not a statement of member availability. Every working session ends with observed work, evidence, blockers, and the next action. Every gate or triggered risk gets a re-score. The continuation record is asynchronous; it establishes no meeting attendance.

Escalate a blocker to the task writer, then the accountable owner, then Carl. Carl takes course-content questions to the instructor. Report the smallest next action with an owner and dependency. Stop only the dependent task; continue independent authorized work.

## Review and definition of done

No direct commits or pushes to main, no self-merge or self-approval. Every change lands through a PR with one approval from the CODEOWNERS path owner. Contract changes get a second reviewer; seam changes get a reviewer from each module. Carl merges, squash only; the branch is deleted after merge.

Documents have source links, truthful status, consistency checks, and independent review. Schema work names requirement IDs and applies to clean PostgreSQL 16 with captured output before a built claim. Contract work publishes YAML and matching Zod together, plus drift evidence. Demo work has two consecutive rehearsals and the offline path. All paired documents change in the same commit. Exit code 0 alone is not evidence.

Sources: ../../CONTRIBUTING.md sections 2, 5, and 7; ../../.github/CODEOWNERS; ../reference/planning-snapshot/consolidation/C09-implementation.md section 2.3; ../reference/planning-snapshot/blueprint/03-wp-pm-foundation.md section 8; minutes/2026-10-13-continuation.md.

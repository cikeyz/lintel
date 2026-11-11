# Documentation

Index of the documentation tree for the fused project. Current records are
the [PM baseline](00-pm/README.md) and [2026-11-02 status](00-pm/status/2026-11-02.md).
Requirements and data documents are v0.2 authored internal choices. PM/schema PRs receive technical review and merge under the user's one-turn admin authorization; the dedicated API review also passes. See the status record for live PR links and [review evidence](07-testing/evidence/2026-10-13-pr-review/README.md). The October 10 presentation is postponed with authority
to continue; G0 is deferred and G1 is not passed. Rubric and deadline remain
unconfirmed. Nothing is marked verified without observed evidence.

## Current implementation and gate index

The [November 11 database audit](02-data/database-audit-2026-11-11.md) reviews the current schema, financial invariants, query plans and operations on isolated PG16. It records additional findings and experimental optimization results; it does not change the implementation or establish a formal gate outcome.

The first [ADR0039 integrity corrections](decisions/0039-database-integrity-and-rule-serialization.md) use migrations 023-025 with unchanged table/column/FK counts. [Native and upgrade evidence](../db/evidence/2026-11-11-integrity/README.md) records execution separately from review/gate acceptance; the dependent application lock adoption has [284-test and HTTP-race evidence](../app/evidence/2026-11-11-allocation-locking/README.md) on the upgraded PG16 template. [Schema simplification alternatives](02-data/schema-simplification-proposal.md) remain proposed. [ADR0040](decisions/0040-allocation-rule-write-entry.md) adds migration 026 to reject unsupported rule writes before tuple locking; its [review-fix evidence](../db/evidence/2026-11-11-rule-write-boundary/README.md) records the reproduced deadlocks and corrected checks.

Counts and results below name their source run. Earlier feature evidence retains
its own commit and totals; those totals are not cumulative acceptance results.

| Artifact group | State | Evidence / next gate |
|---|---|---|
| PM and requirements | Authored baseline with technical review; G1 freeze unrecorded | [November 2 status and review packet](00-pm/status/2026-11-02.md); rubric and deadline unconfirmed |
| Schema/dictionary/catalog | Migrations 001-026; 37 tables, 326 columns, 81 FKs | [Scripted baseline and full CI manifest](07-testing/evidence/2026-11-02-standing-status/README.md); formal freeze pending |
| ERD/use-case/C4/damage exports | Rendered documentation exists | Live ERD model includes billing_run_reversal; rendered exports need refresh and inspection before G1 |
| ADRs | Decisions recorded through ADR0040 | [Decision index](decisions/README.md); independent module acceptance remains separate |
| API YAML/Zod and prose | Contract 1.18.0; 154 schemas, 56 regressions, 112 route pairs | [Stay-credit evidence](07-testing/evidence/2026-10-21-stay-credit/README.md), [current CI manifest](07-testing/evidence/2026-11-02-standing-status/README.md); G2 freeze and second review pending |
| Shared core and administration | Sessions, CSRF, scope, replay, users/grants, password routes and cleanup worker | [App inventory](../app/README.md); latest October full local suite is 282 tests on PG16 |
| Ledger | Space/tenancy/billing reads and writes, billing runs and reversal, payments, settlements, refunds and statements | [App inventory](../app/README.md); unresolved rulings remain explicit there; full UAT pending |
| Upkeep | Asset, report, repair, inspection, charge and maintenance flows | [App inventory](../app/README.md); evidence upload/read remains unbuilt |
| Maintenance controls and Manila dates | Task edit/cancel/reopen; bill and maintenance overdue use the Manila date | [Task UI](07-testing/evidence/2026-10-21-ui-maintenance-task-edit/README.md), [bill status](07-testing/evidence/2026-10-21-manila-bill-status/README.md), [task overdue](07-testing/evidence/2026-10-21-task-overdue-manila/README.md) |
| Statements and tenant receipts | Property address and stay space; tenant own-payment reads and printable receipt | [Statement UI](07-testing/evidence/2026-10-21-ui-statement-address/README.md), [receipt UI](07-testing/evidence/2026-10-21-ui-tenant-receipts/README.md), [landmark fix](07-testing/evidence/2026-10-21-ui-receipt-not-found-landmark/README.md) |
| Staff Stays (ADR0037) | List/detail, property and status filters, bill/inspection/deposit and transfer links | [Stays evidence](07-testing/evidence/2026-10-21-ui-stays/README.md); merged PRs #119/#121/#124/#125 |
| Stay credit (ADR0038) | Derived unused credit on staff stays and staff/tenant statements | [Evidence](07-testing/evidence/2026-10-21-stay-credit/README.md); merged PRs #127-#130; credit forward already exists under ADR0021 |
| Bill action layout | Buttons stack at 1024; latest October web suite is 213 tests | [Evidence](07-testing/evidence/2026-10-21-bill-actions/README.md): 139 a11y scans, 10 keyboard checks, zero failing; separate Payments gap remains a cosmetic follow-up |
| Frontend page resilience | Hyphen wrapping, shared billing refresh and safe route error recovery | [November 11 regression evidence](07-testing/evidence/2026-11-11-web-resilience/README.md); browser fixtures do not establish UAT or database acceptance |
| Frontend usability follow-ups | Eight areas implemented; no formal UAT claim | [Display rules](04-ui/usability-batch.md), [evidence](07-testing/evidence/2026-11-11-web-usability/README.md) |
| CI and quota controls | PR #78 path selection, no duplicate push trigger, concurrency cancellation remain present; Actions executes again November 2 | [Current validation manifest](07-testing/evidence/2026-11-02-standing-status/README.md); full manual dispatch runs every job |
| Deployment and release | Demo container stack exists; latest release v0.16.0 | [Runbook](08-operations/deployment-runbook.md), [release catalog](releases.md); PRs #119-#131 remain Unreleased |
| G1/G2 | Formal freezes and independent sign-offs remain unrecorded | [Review packet](00-pm/status/2026-11-02.md#gate-review-packet-and-uat-sequence) |
| G3 | Routes/UI and automated flow subsets exist; full UAT and gate exit pending | [UAT scripts](07-testing/uat-scripts.md); execution follows G2; FR-025 worker is a known blocker for UAT-09 |
| G4/G5 | Defense rehearsals and submission remain pending | Two clean rehearsals, offline/restore proof, manual/deck and confirmed submission instructions remain required |

| Layer | Purpose |
|---|---|
| [`00-pm/`](00-pm/README.md) | Project management records and cadence |
| [`01-requirements/`](01-requirements/README.md) | Requirements, use cases, traceability |
| [`02-data/`](02-data/README.md) | ERD, data dictionary, constraints, normalization |
| [`03-architecture/`](03-architecture/README.md) | System structure, deployment, security |
| [`04-ui/`](04-ui/README.md) | Pages, flows, role visibility |
| [`05-api/`](05-api/README.md) | Human API reference mirroring the contract |
| [`06-brand/`](06-brand/README.md) | The Lintel brand guide and naming rules; the logo and colour exploration in [`06-brand/identity/`](06-brand/identity/README.md) (three finalists, none chosen) |
| [`07-testing/`](07-testing/README.md) | Test plan, UAT scripts, evidence |
| [`08-operations/`](08-operations/README.md) | Deployment runbook, user manual |
| [`09-development/`](09-development/README.md) | Development standards and definition of done |
| [`decisions/`](decisions/README.md) | Architecture decision records |
| [`presentations/`](presentations/README.md) | Representation and defense materials |
| [`reference/`](reference/README.md) | Vendored source-of-truth evidence pack |

The wire-level API authority lives in `contracts/`; the `05-api/` layer explains
it for humans. The brand is Lintel (locked 2026-10-02): the source workbook and
its markdown extract live in `06-brand/`.

Current implementation: [database commands](../db/README.md), [ADR0019](decisions/0019-pg16-foundation.md), [PG16 evidence](07-testing/evidence/2026-10-13-pg16-foundation/README.md).

Database foundation: [PR6](https://github.com/cikeyz/Lintel/pull/6) merged to main as 8a5c89d; no independent review is recorded for the merge. Database source and observed runs are captured in the PG16 evidence package; formal review/freeze remains pending.

Application foundation: [app commands](../app/README.md) and [app evidence](07-testing/evidence/2026-10-17-app-foundation/README.md); [PR7](https://github.com/cikeyz/Lintel/pull/7) merged to main as c173982. No independent review or approval is recorded for the merge.

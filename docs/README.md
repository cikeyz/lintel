# Documentation

Index of the documentation tree for the fused project. Current records are
the [PM baseline](00-pm/README.md) and [2026-10-17 status](00-pm/status/2026-10-17.md).
Requirements and data documents are v0.2 authored internal choices. PM/schema PRs receive technical review and merge under the user's one-turn admin authorization; the dedicated API review also passes. See the status record for live PR links and [review evidence](07-testing/evidence/2026-10-13-pr-review/README.md). The October 10 presentation is postponed with authority
to continue; G0 is deferred and G1 is not passed. Rubric and deadline remain
unconfirmed. Nothing is marked verified without observed evidence.

## Current authoring index

| Artifact group | State | Evidence / next gate |
|---|---|---|
| PM P1-P6 | Technically reviewed; PR3 merged | PM validation; one-turn admin exception; no team sign-off claimed |
| PRD/RTM/UC/NFR/BR | v0.2 authored | Stable IDs, named accountability, planned tests and live BR links |
| Schema/dictionary/catalog | Reviewed PR4 model; isolated PG16 foundation proposed | SR-01..SR-34; 30 tables/293 columns/68 FKs match native SQL; formal freeze pending |
| ERD/use-case/C4/damage exports | Rendered documentation | Live sources and Graphviz provenance; not UAT |
| ADRs | Inherited/delegated decisions recorded | Immutable records; no invented professor/team sign-off |
| Security/UI/QA/runbook/dev standards | Authored; DB commands/probes exercised | Native evidence is linked; application controls, UI and UAT remain pending |
| API YAML/Zod and prose | Initial1.0.0 technically reviewed in dedicated change |146 schemas/17 contract regressions pass; G2 freeze/module review remain separate |
| G1 | Technical review complete; freeze unrecorded | No independent human/module or instructor sign-off is fabricated |
| G2 database portion | Proposed candidate exercised on isolated PG16 | 28 native tests, fixture SQL/replay and Drizzle parity; formal gate/contract freeze remain pending |
| App shared core | Proposed candidate exercised on native PG16 | 33 app-core cases: health, login/logout/me, session/CSRF, role guard, scope predicate, problems, headers, audit redaction, replay store; precedes the G2 freeze that NFR-API-001 requires |
| G3-G5 | Not executed | Feature routes, UI, flows, rehearsals and submission follow their gates |

| Layer | Purpose |
|---|---|
| [`00-pm/`](00-pm/README.md) | Project management records and cadence |
| [`01-requirements/`](01-requirements/README.md) | Requirements, use cases, traceability |
| [`02-data/`](02-data/README.md) | ERD, data dictionary, constraints, normalization |
| [`03-architecture/`](03-architecture/README.md) | System structure, deployment, security |
| [`04-ui/`](04-ui/README.md) | Pages, flows, role visibility |
| [`05-api/`](05-api/README.md) | Human API reference mirroring the contract |
| [`06-brand/`](06-brand/README.md) | The Lintel brand guide and naming rules |
| [`07-testing/`](07-testing/README.md) | Test plan, UAT scripts, evidence |
| [`08-operations/`](08-operations/README.md) | Deployment runbook, user manual |
| [`09-development/`](09-development/README.md) | Development standards and definition of done |
| [`decisions/`](decisions/README.md) | Architecture decision records |
| [`presentations/`](presentations/README.md) | Representation and defense materials |
| [`reference/`](reference/README.md) | Vendored source-of-truth evidence pack |

The wire-level API authority lives in `contracts/`; the `05-api/` layer explains
it for humans. The brand is Lintel (locked 2026-10-02): the source workbook and
its markdown extract live in `06-brand/`.

Current implementation: [database commands](../db/README.md), [ADR0019](decisions/0019-pg16-foundation.md), [PG16 evidence](07-testing/evidence/2026-10-13-pg16-foundation/README.md). The one-turn admin exception for PR3-PR5 does not self-approve this new candidate.

Database foundation: main 8a5c89d carries the [PR6](https://github.com/cikeyz/Lintel/pull/6) database source; GitHub shows PR6 closed without a merge or review record. Database source and observed runs are captured in the PG16 evidence package; formal review/freeze remains pending.

Application foundation candidate: [app commands](../app/README.md) and [app evidence](07-testing/evidence/2026-10-17-app-foundation/README.md), on branch feat/ck-app-foundation as [draft PR7](https://github.com/cikeyz/Lintel/pull/7). No review, approval or freeze is recorded for it.

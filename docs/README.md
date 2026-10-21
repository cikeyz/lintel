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
| Schema/dictionary/catalog | Reviewed PR4 model; isolated PG16 foundation proposed | SR-01..SR-34; 36 tables/318 columns/79 FKs match native SQL (015 adds the ADR0021 credit tables, 016 the ADR0022 refund tables, 017 the ADR0023 charged-report links); formal freeze pending |
| ERD/use-case/C4/damage exports | Rendered documentation | Live sources and Graphviz provenance; not UAT |
| ADRs | Inherited/delegated decisions recorded | Immutable records; no invented professor/team sign-off |
| Security/UI/QA/runbook/dev standards | Authored; DB commands/probes exercised | Native evidence is linked; application controls, UI and UAT remain pending |
| API YAML/Zod and prose | 1.18.0 dedicated change for the ADR0038 unused credit of a stay on every Tenancy and Statement (1.17.0 for the ADR0037 property code, tenant name and transfer pair on every Tenancy; 1.16.0 for the ADR0036 maintenance task overdue on the Asia/Manila date; 1.15.0 for the ADR0035 bill status on the Asia/Manila date; 1.14.0 for the ADR0034 tenant payment read; 1.13.0 for the ADR0033 statement address and stay space; 1.12.0 for the ADR0027 billing run answers and the ADR0032 run guards and reversal; 1.11.0 for the ADR0031 maintenance task edit, cancel and reopen; 1.10.0 for the ADR0030 dashboard billing figures; 1.9.0 for the ADR0029 payment OR number, method and statement names; 1.8.0 for the ADR0025 tenancy transfer; 1.7.0 for the ADR0024 inspection perform write; 1.6.0 for the ADR0023 verified-charge write; 1.5.0 for the tenant credit refund read; 1.4.0 for ADR0022; 1.3.0 for ADR0021; 1.2.0 for ADR0020; 1.1.0 for the 2026-10-17 CK rulings; 1.0.0 technically reviewed) | 154 schemas/48 contract regressions/112 route pairs pass on main `4484fb0` after the 1.11.0 to 1.14.0 merges (`npm --prefix contracts run check` and `npm --prefix contracts test`, local run 2026-10-21, recorded on the PR); latest per-change [evidence](07-testing/evidence/2026-10-20-tenant-receipt/README.md); G2 freeze/module review remain separate |
| G1 | Technical review complete; freeze unrecorded | No independent human/module or instructor sign-off is fabricated |
| G2 database portion | On main 8a5c89d (PR6); exercised on isolated PG16 | 28 native tests, fixture SQL/replay and Drizzle parity; formal gate/contract freeze remain pending |
| App shared core | On main c173982 (PR7); no independent review recorded | 33 app-core cases on native PG16: health, login/logout/me, session/CSRF, role guard, scope predicate, problems, headers, audit redaction, replay store |
| Admin user/grant and password routes | List, create, patch (LAST_ADMIN), grant create, list and revocation; password change, admin reset and token reset on native PG16 | 71 app cases pass; duplicates are 409 DUPLICATE_RESOURCE, the password policy applies to creation, change and reset ([create evidence](07-testing/evidence/2026-10-17-duplicate-create-routes/README.md), [password evidence](07-testing/evidence/2026-10-17-password-change-reset/README.md)) |
| Session cleanup worker and renewal rotation | app/worker.ts and the rotation guard on native PG16 | 74 app cases pass; rotation after 60 minutes sends a fresh cookie and keeps the absolute expiry ([cleanup evidence](07-testing/evidence/2026-10-17-session-cleanup/README.md), [rotation evidence](07-testing/evidence/2026-10-17-session-renewal-rotation/README.md)) |
| Ledger property routes | GET/POST /v1/properties and GET/PATCH /v1/properties/{id} on native PG16 | 59 app cases pass; duplicate property code is 409 DUPLICATE_RESOURCE ([evidence](07-testing/evidence/2026-10-17-duplicate-create-routes/README.md)) |
| Ledger room and occupancy reads | GET /v1/units/{unitCode}/rooms and GET /v1/occupancy on native PG16 | 53 app cases pass; unit and bed-space reads wait on an availability derivation ([evidence](07-testing/evidence/2026-10-17-ledger-space-reads/README.md)) |
| Ledger tenancy and tenant reads | Tenancy list/detail/history/deposit settlements and tenant list/detail on native PG16 | 61 app cases pass ([evidence](07-testing/evidence/2026-10-17-ledger-tenancy-reads/README.md)) |
| Ledger billing reads | Rates, allocation rules, billing cycles, utility charges, allocations and payments on native PG16 | 68 app cases pass; billing run reads wait on a run/cycle distinction ([evidence](07-testing/evidence/2026-10-17-ledger-billing-reads/README.md)) |
| Upkeep reads (B2 start) | Issue categories, assets, repair history, condition records, damage reports and repairs on native PG16 | 7 Upkeep cases pass; inspection, maintenance and verified-charge reads wait on filter/field rulings ([evidence](07-testing/evidence/2026-10-17-upkeep-reads/README.md)) |
| Ledger unit and cycle create | POST /v1/properties/{id}/units and POST /v1/billing/cycles on native PG16 | 87 app cases pass; payment create waits on an overpayment ruling ([evidence](07-testing/evidence/2026-10-17-ledger-unit-cycle-create/README.md)) |
| Ledger unit and bed-space reads | Unit list/detail, room detail, bed-space list/detail with derived availability on native PG16 | 99 app cases pass ([evidence](07-testing/evidence/2026-10-17-ledger-unit-bed-reads/README.md)) |
| Ledger space writes | Room and bed-space create and the unit, room and bed patches with DUPLICATE_RESOURCE and CAPACITY_EXCEEDED on native PG16 | 104 app cases pass ([evidence](07-testing/evidence/2026-10-17-ledger-space-writes/README.md)) |
| Ledger history and run reads | Billing runs as posted cycles and occupancy/payment history with Asia/Manila inclusive dates on native PG16 | 108 app cases pass ([evidence](07-testing/evidence/2026-10-17-ledger-history-run-reads/README.md)) |
| Upkeep asset, condition and category writes (B2) | POST /v1/issue-categories, POST /v1/assets, PATCH /v1/assets/{assetCode} and POST /v1/condition-records on native PG16 | 106 app cases pass; evidence refs wait on an evidence store ([evidence](07-testing/evidence/2026-10-17-upkeep-asset-writes/README.md)) |
| Ledger rate and rule writes | POST/PATCH /v1/rental-rates and /v1/allocation-rules on native PG16 | 110 app cases pass; a rule consumed by a posted cycle is 422 ([evidence](07-testing/evidence/2026-10-17-ledger-rate-rule-writes/README.md)) |
| Ledger tenancy assign and close | POST /v1/tenancies and POST /v1/tenancies/{id}/close on native PG16 | 127 app cases pass; transfer waits on a history-event ruling ([evidence](07-testing/evidence/2026-10-17-ledger-tenancy-assign-close/README.md)) |
| ADR0020 D10 password and session adjustments | Case-folded common list, new-equals-current 400, reset token revokes sessions and clears lockout, self change clears a pending token, lockout counts PATCH /v1/auth/me failures, token reset and self change buckets on native PG16 | 132 app cases pass ([evidence](07-testing/evidence/2026-10-17-auth-d10-adjustments/README.md)) |
| Ledger statement and bill reads | Statements and bills with derived balances and previous balance, tenant self scope, billing history on native PG16 | 137 app cases pass ([evidence](07-testing/evidence/2026-10-17-ledger-statement-reads/README.md)) |
| Ledger payment create | POST /v1/payments with 409 ALREADY_PAID (ADR0020 D5), 409 DUPLICATE_RESOURCE and the payments bucket on native PG16 | 142 app cases pass; credit forward deferred ([evidence](07-testing/evidence/2026-10-17-ledger-payment-create/README.md)) |
| Upkeep damage workflow (B2) | GET /v1/report-context and damage report filing, verify, transition and repair create on native PG16 | 114 app cases pass; server-generated report codes and staff report context wait on a ruling ([evidence](07-testing/evidence/2026-10-17-upkeep-damage-workflow/README.md)) |
| Upkeep inspection, verified-charge and maintenance reads | GET /v1/inspections (+detail, verified charge), /v1/maintenance-schedules, /v1/maintenance-tasks, /v1/recurring-maintenance (ADR0020 D7/D8) on native PG16 | 157 app cases pass ([evidence](07-testing/evidence/2026-10-17-upkeep-inspection-maintenance-reads/README.md)) |
| Ledger deposit settlements and bill adjustments | POST /v1/tenancies/{id}/deposit-settlements and POST /v1/bills/{id}/adjustments on native PG16 | 161 app cases pass; conservation failures are 422 FR-007 and negative adjustments are unbounded (gap) ([evidence](07-testing/evidence/2026-10-17-ledger-deposit-adjustment/README.md)) |
| Ledger tenant registration and utility charge create | POST /v1/tenants and POST /v1/utility-charges on native PG16 | 166 app cases pass; a posted cycle is 422 FR-004 ([evidence](07-testing/evidence/2026-10-17-ledger-tenant-charge-create/README.md)) |
| Credit forward database (ADR0021) | Migration 015: payment_credit, credit_application, credit columns on v_bill_paid, credit-aware payment and deposit guards on native PG16 | 28 native cases, 13/24 verify assertions, Drizzle mirror clean ([evidence](07-testing/evidence/2026-10-17-credit-forward-db/README.md)) |
| Web SPA foundation | web/: tokens, shared components, beam shell with role-aware navigation, sign-in, property, unit, room/bed and occupancy screens on the real API | 27 web cases pass; every screen scores 98.5 or more with zero Critical in the critique loop ([evidence](07-testing/evidence/2026-10-17-ui-foundation/README.md), [design language](04-ui/design-language.md)) |
| Web statements and payment entry | Tenant statements and statement detail (375 checked), staff bills with status filter, bill detail and POST /v1/payments entry with CSRF and Idempotency-Key | 34 web cases pass; every screen scores 98.5 or more with zero Critical ([evidence](07-testing/evidence/2026-10-17-ui-statements-payments/README.md)) |
| Web staff inspections and damage charge | Inspections list and detail with condition comparison, damage charge panel and Record damage charge dialog (ADR0023, contract 1.6.0), staff only, checked at 1280, 1024 and 375 | 66 web cases pass; every screen scores 98.5 or more with zero Critical ([evidence](07-testing/evidence/2026-10-17-ui-inspections/README.md)) |
| Web accessibility and phone width | axe-core and keyboard scan over every screen and role in CI (job web-a11y) on the real API and PostgreSQL 16; bills and properties lists at 375; menu, dialog focus, skip link and tab fixes | 53 scans with no axe finding and 6 of 6 keyboard checks pass; 86 web cases pass ([evidence](07-testing/evidence/2026-10-19-ui-a11y/README.md)) |
| Web dashboard, deposit, adjustment, password and print | Staff dashboard (start page), deposit entry, bill adjustment, own password change, printable A4 statement and 80 mm or A4 payment receipt on existing routes, checked at 1280, 1024 and 375 | 102 web cases pass; every screen scores 98.5 or more with zero Critical ([evidence](07-testing/evidence/2026-10-19-ui-missing-screens/README.md)) |
| Web theme and brand drop-in | Every web colour as a role variable in one tokens file, inactive Narra Evergreen and Narra & Gold themes behind a one-line switch, WCAG AA contrast test over every theme, BrandMark slot and web/public/brand/ icons and manifest (placeholder wordmark; no palette or logo chosen) | 98 web cases pass; below the beam every screen is pixel-identical to main; every screen scores 98.5 or more with zero Critical ([evidence](07-testing/evidence/2026-10-19-ui-theme-dropin/README.md), [design language](04-ui/design-language.md#theme-and-brand-swap)) |
| G3-G5 | Not executed | Feature routes, UI, flows, rehearsals and submission follow their gates |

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

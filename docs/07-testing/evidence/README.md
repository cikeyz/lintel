# Lintel Evidence Convention

Each executed run has one dated folder and a manifest: commit/base, exact commands, environment/runtime/PG versions, synthetic fixture and clock, expected/observed output, exit status, defects and limitations. Keep raw SQL/test output and a screenshot plus matching DB row where UI behavior is claimed. Capture both sessions/pg_locks for races and before/after counts for rollbacks. Never record secrets, dumps, real tenant data or raw credential/cookie bodies.

The [November 2 standing-status manifest](2026-11-02-standing-status/README.md) records the current main full GitHub Actions validation, recovery from the October quota blocker, retained CI budget controls and reconciliation of the last agent handoff. Formal freezes and UAT acceptance remain separate.

Authored test cases and UAT are not executed evidence. Parser/render/model/contract tests do not prove PostgreSQL transactions or role enforcement. A merged PR is not automatically Verified in RTM.

Current executed authoring checks: [PM foundation](2026-10-13-pm-foundation/validation.txt), [schema authoring](2026-10-13-schema-authoring/README.md), and [API contract](2026-10-13-api-contract/README.md). Model/render, validator and Node22 contract shape/drift/golden evidence is captured. The subsequent [PG16 foundation](2026-10-13-pg16-foundation/README.md) captures clean SQL apply, native regressions, concurrency/reverse and fixture checks. Application acceptance, formal gate sign-off and defense rehearsals remain G2-G4 work.

The [application foundation](2026-10-17-app-foundation/README.md) captures the shared-core Vitest suite on a cloned native PG16 database, a served-process probe and two mutation controls. It is not feature-route, role-matrix or UAT acceptance.

The [Ledger property reads](2026-10-17-ledger-property-reads/README.md) record captures the scoped property list/detail suite and a scope-predicate mutation control.

The [Ledger room and occupancy reads](2026-10-17-ledger-space-reads/README.md) record captures the room list and occupancy suite with current-stay and scope mutation controls.

The [Ledger tenancy and tenant reads](2026-10-17-ledger-tenancy-reads/README.md) record captures the tenancy, history, deposit settlement and SR-33 tenant suite with scope, centavo and tenant-predicate mutation controls.

The [session renewal rotation](2026-10-17-session-renewal-rotation/README.md) record captures rotation after 60 minutes on the next authenticated response, CSRF re-read, concurrency and four mutation controls.
The [Ledger unit and cycle create](2026-10-17-ledger-unit-cycle-create/README.md) record captures unit and billing cycle creation with DUPLICATE_RESOURCE, replay, a create race and three mutation controls.
The [Ledger rate and rule writes](2026-10-17-ledger-rate-rule-writes/README.md) record captures rental rate and allocation rule create and patch, the cases failing on main, and four mutation controls.

The [Upkeep reads](2026-10-17-upkeep-reads/README.md) record captures the asset, category, condition record, damage report and repair suite with staff-scope and tenant own-submission mutation controls.

The [password change and reset](2026-10-17-password-change-reset/README.md) record captures PATCH /v1/auth/me, the admin reset with issue-time session revocation, the single-use token reset and three mutation controls.

The [duplicate-guarded create routes](2026-10-17-duplicate-create-routes/README.md) record captures user, grant and property creation with DUPLICATE_RESOURCE, the password policy and three mutation controls. The [API contract 1.1.0](2026-10-17-contract-1.1.0/README.md) record captures the contract change for the 2026-10-17 rulings. The [API contract 1.2.0](2026-10-17-contract-1.2.0/README.md) record captures the ADR0020 contract change with red-before and green regressions.

The [Ledger billing reads](2026-10-17-ledger-billing-reads/README.md) record captures the rate, rule, cycle, charge, allocation and payment suite with scope and basis-point mutation controls.

The [session cleanup](2026-10-17-session-cleanup/README.md) record captures the worker suite, a once-mode probe and two mutation controls.

The [user and grant admin](2026-10-17-user-grant-admin/README.md) record captures the admin user/grant routes, the LAST_ADMIN race and two mutation controls.

The [database URL adapter](2026-10-17-db-url-adapter/README.md) captures the DATABASE_URL_UNPOOLED fix in db/pg.py: red and green adapter tests and the full migrate/seed/verify chain over a local URL.

The subsequent [PR review](2026-10-13-pr-review/README.md) captures the review findings, regression-first failures, corrected contract and current checks. Earlier output remains historical evidence for its recorded tree.

The [Ledger unit and bed-space reads](2026-10-17-ledger-unit-bed-reads/README.md) record captures the ADR0020 D1 availability suite with red-before output and four mutation controls.

The [Ledger space writes](2026-10-17-ledger-space-writes/README.md) record captures room and bed-space create and the space patches with DUPLICATE_RESOURCE, CAPACITY_EXCEEDED, races and four mutation controls.

The [Ledger history and run reads](2026-10-17-ledger-history-run-reads/README.md) record captures the billing run, occupancy history and payment history suite with Manila date boundaries and four mutation controls.

The [Ledger tenancy assign and close](2026-10-17-ledger-tenancy-assign-close/README.md) record captures assign and close with the 409 guard codes, a last-slot race, the cases failing on main and five mutation controls.

The [ADR0020 D10 password and session adjustments](2026-10-17-auth-d10-adjustments/README.md) record captures the case-folded common-password match, the new-equals-current rejection, reset-token session revocation and lockout clearing, the lockout count on PATCH /v1/auth/me, the two buckets, the cases failing on main and nine mutation controls.

The [Ledger statement and bill reads](2026-10-17-ledger-statement-reads/README.md) record captures statements with derived previous balance, tenant self scope, the statements bucket, billing history and four mutation controls.

The [Ledger payment create](2026-10-17-ledger-payment-create/README.md) record captures POST /v1/payments with ALREADY_PAID, DUPLICATE_RESOURCE, concurrent payments, the payments bucket, the cases failing on main and seven mutation controls.

The [Upkeep inspection, verified-charge and maintenance reads](2026-10-17-upkeep-inspection-maintenance-reads/README.md) record captures the inspection, verified-charge, schedule, task and recurring flag reads with derived overdue and the six-month window, the cases failing on main and nine mutation controls.
The [Ledger deposit settlement and bill adjustments](2026-10-17-ledger-deposit-adjustment/README.md) record captures the deposit pool lifecycle with ALREADY_PAID and FR-007 conservation answers, signed adjustment lines, the cases failing on main and three mutation controls.
The [Ledger tenant registration and utility charge create](2026-10-17-ledger-tenant-charge-create/README.md) record captures POST /v1/tenants and POST /v1/utility-charges with scope-first 404, ancestry 400, DUPLICATE_RESOURCE, the posted-cycle 422 FR-004 answer, the cases failing on main and five mutation controls.
The [credit forward database](2026-10-17-credit-forward-db/README.md) record captures migration 015 (ADR0021): clean apply, 13/24 verify assertions, 28 native behavior cases with the reverse chain, the Drizzle mirror, the cases failing on main and four mutation controls.
The [contract 1.3.0](2026-10-17-contract-1.3.0/README.md) record captures the ADR0021 wire change (overpayment 201 with credit, credit figures on Payment and Statement), the regressions red before and green after, the checker and the application suite.
The [UI foundation](2026-10-17-ui-foundation/README.md) record captures the web/ typecheck, tests, contract type drift check and build, and the critique-loop screenshots and scores of the sign-in, property, unit, occupancy and account screens against the real API on a seeded PG16 database.
The [UI statements and payment entry](2026-10-17-ui-statements-payments/README.md) record captures the tenant statement screens, the staff bill list and bill detail, and payment entry with the 409 refusal and a recorded payment, with critique scores before and after.
The [UI overpayment credit](2026-10-17-ui-credit-forward/README.md) record captures payment entry under contract 1.3.0 (the credit carried forward instead of the 409 refusal) and the statement credit lines, with critique scores before and after.
The [credit forward application](2026-10-17-credit-forward/README.md) record captures POST /v1/payments accepting an overpayment as credit and the credit-aware deposit apply (ADR0021): the cases failing on main, four killed mutation controls and one dropped equivalent mutant, and the full app suite.
The [dashboard and audit-log read](2026-10-17-dashboard-audit-log/README.md) record captures GET /v1/dashboard/summary and GET /v1/audit-log: the cases failing on main, nine killed mutation controls and the full app suite.
The [credit refund database](2026-10-17-credit-refund-db/README.md) record captures migration 016 (ADR0022): clean apply, 14/25 verify assertions, 31 native behavior cases with the reverse chain through 016, the Drizzle mirror, 173 app cases on 016, the cases failing on main and six mutation controls.
The [contract 1.4.0](2026-10-17-contract-1.4.0/README.md) record captures the ADR0022 wire change (credit refund list and payout routes, CreditRefund schemas, Statement.creditRefundOwedCentavos), the regressions red before and green after, the checker and the application suite.
The [UI credit refund](2026-10-17-ui-credit-refund/README.md) record captures the tenant refund owed line, the staff credit refund panel and payout dialog under contract 1.4.0, with critique scores before and after.
The [credit refund application](2026-10-17-credit-refund/README.md) record captures GET /v1/tenancies/{id}/credit-refunds and POST /v1/credit-refunds/{id}/payout (ADR0022): the cases failing before the routes, six killed mutation controls and the full app suite.
The [tenant refund read](2026-10-17-tenant-refund-read/README.md) record captures contract 1.5.0 (a tenant reads the credit refunds of its own stays; the payout stays staff only) with its regressions red before and green after, the application tenant read (cases failing before, four killed mutations), the application suite in one process, and the tenant statement refund screens with critique scores before and after.

The [verified-charge write](2026-10-17-verified-charge-write/README.md) record captures ADR0023: migration 017 (clean apply, 14/26 verify assertions, native behavior cases with the reverse chain through 017, the Drizzle mirror, the backfill rehearsal, cases failing on main and six mutation controls), then contract 1.6.0 and the route.

The [tenancy transfer](2026-10-19-tenancy-transfer/README.md) record captures ADR0025: migration 018 (clean apply with 14/26 verify assertions, the native behavior cases with the reverse chain through 018, the Drizzle mirror and the cases failing on main), then the contract and the route.

The [docker demo](2026-10-19-docker-demo/README.md) record captures ADR0026 without containers: the migrate step on an empty and a migrated database, the demo seed (loaded, skipped, refused on the fixture), its money facts, the entrypoint production refusal, the smoke test against the image's runtime layout and screenshots of the served SPA; the image build and Compose run are the CI docker job.

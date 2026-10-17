# API Contract 1.3.0 Evidence - 2026-10-17

Branch docs/contract-1.3.0 from main with ADR0021 and migration 015, merged
with main a53d8f1 before capture. Executor: Debian 13 aarch64, Node 22, the
locked contract tooling (npm ci --prefix contracts --ignore-scripts) and
PostgreSQL 16.15 from the PGDG apt repository on a local port. Values are
synthetic. No secret is recorded.

## Files

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | npm --prefix contracts test with the new and changed regressions against the 1.2.0 YAML/Zod/routes/golden/wire rules: 2 failed (TC-NFR-API-001-CONTRACT-06, TC-FR-003-CONTRACT-01), 22 passed |
| [contract-tests-green.txt](contract-tests-green.txt) | npm --prefix contracts test after the 1.3.0 change: 24 passed |
| [contract-check.json](contract-check.json) | npm --prefix contracts run check: passed, no errors, 147 schemas, 106 method/path pairs, 50 baseline pairs, golden 5 charges/23 allocations |
| [typecheck.txt](typecheck.txt) | npm --prefix contracts run typecheck: tsc exit 0 |
| [app-suite.txt](app-suite.txt) | Application strict tsc exit 0 and the suite on PostgreSQL 16 with the 1.3.0 inventory: 27 files, 166 passed |

## Scope and limits

1.3.0 applies ADR0021: an overpayment on POST /v1/payments is 201 CREATED with
credit on the tenancy's next bill instead of 409 ALREADY_PAID (a duplicate
transactionReference stays 409 DUPLICATE_RESOURCE, answered first);
Payment.creditForwardedCentavos and Statement.creditAppliedCentavos and
creditForwardedCentavos are required nonnegative integers; wire-rules.md
states consumption order and the balance identity. Generation regenerated
openapi.yaml and endpoint-inventory.md from zod/index.ts and routes.json; the
checker found no drift. Because the application validates every response
against these schemas, the three payment and statement reads now project the
migration 015 columns (the read side of the wire change only); the
POST /v1/payments behavior change lands in the app/rent PR. After
merging main 6756795 (the web/ UI foundation), web/src/api/schema.d.ts was
regenerated with `npm --prefix web run contract:types`: `contract:check`
reports inSync, web tsc exits 0 and the web suite passes 27 cases. Shape and drift
tests do not exercise routes. No review, approval or gate is recorded by this
evidence.

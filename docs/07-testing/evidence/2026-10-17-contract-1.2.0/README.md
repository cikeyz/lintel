# API Contract 1.2.0 Evidence - 2026-10-17

Branch docs/ck-contract-1.2.0 from main with ADR0020. Executor: Debian 13
aarch64, Node 22, the locked contract tooling (npm ci --prefix contracts
--ignore-scripts). Values are synthetic. No secret is recorded.

## Files

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | npm --prefix contracts test with the three new regressions against the 1.1.0 YAML/Zod/routes: 3 failed, 19 passed |
| [contract-tests-green.txt](contract-tests-green.txt) | npm --prefix contracts test after the 1.2.0 change: 22 passed |
| [contract-check.json](contract-check.json) | npm --prefix contracts run check: passed, no errors, 147 schemas, 106 method/path pairs, 50 baseline pairs, golden 5 charges/23 allocations |
| [typecheck.txt](typecheck.txt) | npm --prefix contracts run typecheck: tsc exit 0 |
| [app-suite.txt](app-suite.txt) | Application typecheck and suite on PostgreSQL 16 with the 1.2.0 inventory |

## Scope and limits

1.2.0 applies ADR0020: MaintenanceQuery (propertyCode, assetCode) on the three
maintenance reads, a nullable VerifiedCharge billNumber, and the wire-rules
text for availability, history dates, billing runs, previous balance,
overpayment, space-write conflicts, the immutable property code and the care
filters. Generation regenerated openapi.yaml and endpoint-inventory.md from
zod/index.ts and routes.json; the checker found no drift. Shape and drift
tests do not exercise routes or PostgreSQL behavior. No review, approval or
gate is recorded by this evidence.

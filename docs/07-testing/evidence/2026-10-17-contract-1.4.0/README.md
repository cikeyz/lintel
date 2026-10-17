# API Contract 1.4.0 Evidence - 2026-10-17

Branch docs/contract-1.4.0 from main with ADR0022 (#48) and migration 016
(#49), merged with main 7ec2589 before capture. Executor: Debian 13 aarch64,
Node 22, the locked contract tooling (npm ci --prefix contracts
--ignore-scripts) and PostgreSQL 16.15 from the PGDG apt repository on a local
port. Values are synthetic. No secret is recorded.

## Files

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | npm --prefix contracts test with the 1.4.0 regressions against the 1.3.0 YAML, Zod, routes, golden example, wire rules and generator from main 7ec2589 (git worktree, tests from this branch): 3 failed (TC-NFR-API-001-CONTRACT-07 version 1.3.0 instead of 1.4.0, TC-FR-007-CONTRACT-01 no CreditRefund schema, TC-FR-003-CONTRACT-01 the strict 1.3.0 Statement rejects creditRefundOwedCentavos), 23 passed |
| [contract-tests-green.txt](contract-tests-green.txt) | npm --prefix contracts test after the 1.4.0 change: 26 passed |
| [contract-check.json](contract-check.json) | npm --prefix contracts run check: passed, no errors, 150 schemas, 108 method/path pairs, 50 baseline pairs, golden 5 charges/23 allocations |
| [typecheck.txt](typecheck.txt) | npm --prefix contracts run typecheck: tsc exit 0 |
| [app-suite.txt](app-suite.txt) | Application strict tsc exit 0 and the suite on PostgreSQL 16 with the 1.4.0 inventory, in four groups for the sandbox time limit: 29 files, 173 passed |

## Scope and limits

1.4.0 applies ADR0022: credit still left after a closed stay's bills and its
deposit settlement is a refund owed to the tenant. It adds
GET /v1/tenancies/{id}/credit-refunds (CreditRefundPage, admin and landlord,
property scope) and POST /v1/credit-refunds/{id}/payout (CreditRefundPayout
body, idempotent, CSRF and Origin checked, 201 MutationResult), the
CreditRefund and CreditRefundPayout schemas, and the required nonnegative
Statement.creditRefundOwedCentavos. The refund owed is outside the balance and
the total due. Because the application validates every response against these
schemas, the statement reads now project the owed refunds from
v_credit_refund (migration 016); the two new routes are implemented in the
app/rent PR, not here. web/src/api/schema.d.ts is regenerated and
`npm --prefix web run contract:check` reports inSync; the web change and its
critique loop are recorded in
[2026-10-17-ui-credit-refund](../2026-10-17-ui-credit-refund/README.md).
Shape and drift tests do not exercise routes. No review, approval or gate is
recorded by this evidence.

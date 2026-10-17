# Tenant Credit Refund Read Evidence - 2026-10-17

Requested by CK 2026-10-17: contract 1.4.0 gave tenants no refund read, so a
refund vanished from the tenant's statement once it was paid out. Contract
1.5.0 lets a tenant read the credit refunds of its own stays, owed and paid,
on the existing GET /v1/tenancies/{id}/credit-refunds (roles admin, landlord
and tenant; scope property_or_self, as the statement reads). The payout stays
staff only.

Executor: Debian 13 aarch64, Node 22, the locked contract and application
tooling, PostgreSQL 16.15 from the PGDG apt repository on a local port with
migrations 001 to 016 and the 001_core1205 seed in the template. Values are
synthetic. No secret, cookie, token, password or connection string is
recorded.

## Contract 1.5.0 (branch docs/contract-1.5.0 from main 7e90894)

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | npm --prefix contracts test with the 1.5.0 regressions against the 1.4.0 YAML, routes, inventory and wire rules of main 7e90894: 2 failed (TC-NFR-API-001-CONTRACT-08 version 1.4.0 instead of 1.5.0, TC-FR-007-CONTRACT-02 roles admin and landlord only), 26 passed |
| [contract-tests-green.txt](contract-tests-green.txt) | npm --prefix contracts test after the 1.5.0 change: 28 passed |
| [contract-check.json](contract-check.json) | npm --prefix contracts run check: passed, no errors, 150 schemas, 108 method/path pairs, 50 baseline pairs |
| [contract-typecheck.txt](contract-typecheck.txt) | npm --prefix contracts run typecheck: tsc exit 0 |
| [web-contract-types.txt](web-contract-types.txt) | npm --prefix web run contract:check: inSync (1.5.0 changes route metadata only, so web/src/api/schema.d.ts is unchanged) |
| [app-suite-contract.txt](app-suite-contract.txt) | Application strict tsc exit 0 and the whole suite in one vitest process (as CI) with the 1.5.0 inventory: 30 files, 176 passed |

What 1.5.0 changes: the list route's x-roles gain tenant, x-property-scope
becomes property_or_self and x-requirements add FR-005 and FR-008; wire-rules.md
"Rulings applied in 1.5.0" states the tenant predicate (only tenancies of the
caller's own tenant record; another tenant's, unknown or hidden tenancy is the
same 404) and that the payout stays staff only. No path, field, schema or
Problem code is added or removed. Because app/ takes its role guards from
contracts/routes.json, TC-NFR-API-001-APP-01 reads 1.5.0 and the tenant line
of TC-FR-007-APP-06 reads 404 until app/rent resolves the tenant's own
tenancy (next PR). Shape and drift tests do not exercise routes. No review,
approval or gate is recorded by this evidence.

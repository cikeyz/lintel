# Ledger Tenancy and Tenant Read Evidence - 2026-10-17

Branch feat/ck-ledger-tenancy-reads from main 5234850. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 8 files, 61 cases pass, including TC-FR-002-APP-04..10 and TC-FR-006-APP-01 |
| [mutation-controls.txt](mutation-controls.txt) | Replacing the staff predicate with TRUE fails 6 of 8 tenancy cases; dropping the x100 centavo factor fails the deposit cases; reducing the SR-33 tenant predicate to the registration property fails both tenant cases |

## Coverage and limits

Tenancies: landlord scope by the property of the space leg, creation/key
order, bed/room/unit space legs, stay bounds, planning move-out, deposit in
centavos (1500.50 reads 150050), status/unitCode/tenantId/propertyCode
filters after scope kept in Link, identical 404 for ungranted and unknown
codes, tenant 403, no session 401, malformed code 400. History: assign,
move_out (written by the database close flow) and restrict rows in order,
public snapshot without private ids, restrictedAt re-rendered as UTC.
Deposit settlements: hold, apply linked to the final bill and refund. Tenants
(SR-33): registration property or linked stay in scope, registry-only tenants,
the propertyCode filter by the same rule, tenant self read and 404 for any
other tenant. A grant revoked mid-session takes effect on the next read.
Not covered: /v1/history reads (date filter semantics not documented; see
app/README.md gaps), tenancy and tenant writes, and UAT. No review, approval
or gate is recorded by this evidence.

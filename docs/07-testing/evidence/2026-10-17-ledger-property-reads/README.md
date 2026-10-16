# Ledger Property Read Evidence - 2026-10-17

Branch feat/ck-ledger-property-reads from main 0aa417f. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 6 files, 48 cases pass, including TC-FR-001-APP-01..04 |
| [mutation-controls.txt](mutation-controls.txt) | Replacing the staff property predicate with TRUE fails all four property cases (landlord sees 4 properties instead of 2; ungranted detail returns 200) |

## Coverage and limits

GET /v1/properties: admin all properties, landlord current grants, creation/key
order, PropertyPage shape, Link and X-Total-Count including a kept filter,
propertyCode filter after scope, strict query. GET /v1/properties/{id}: in-scope
200, identical 404 for ungranted and unknown codes with no fields, tenant 403,
no session 401, malformed code 400, and a grant revoked mid-session taking
effect on the next read. Not covered: property create/patch (no contract 409
code; see app/README.md gaps), units/rooms/beds, and UAT. No review, approval
or gate is recorded by this evidence.

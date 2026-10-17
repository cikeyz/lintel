# Ledger Tenant Registration and Utility Charge Create Evidence - 2026-10-17

Branch feat/ck-ledger-tenant-charge-create (route commit b68b1bd from main
78693d5), merged with main 19cb350 before capture (later main merges are
checked by CI on the PR head). Executor: Debian 13 aarch64, Node 22,
PostgreSQL 16.15 from the PGDG apt repository on a local port; the suite
clones a local migrated core1205 template. Values are synthetic. No secret,
cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 27 files, 166 cases pass (four shards, totals summed by script), including TC-FR-002-APP-21..22 and TC-FR-004-APP-21..23 |
| [failing-on-main.txt](failing-on-main.txt) | The five new cases against main's app/core/app.ts (the two routes unmounted): all five fail (404 where 201, 400 or 422 is expected) |
| [mutation-controls.txt](mutation-controls.txt) | Five controls, each failing at least one new case: the staff predicate dropped from the registration property lookup (an ungranted property leaks a 409), the posted-cycle refusal disabled (guard_charge answers 500 instead of 422 FR-004), the room-in-unit ancestry check removed (500 instead of 400), the uq_tenant_email mapping removed (500 instead of 409) and the staff predicate dropped from the charge cycle lookup (400 instead of 404) |

## Coverage and limits

Tenant registration: a landlord registers a tenant under a granted property
(201 CREATED, resultId the tenantCode), reads it back through GET
/v1/tenants/{id}, and the TENANT_CREATE audit row carries the property and
redacts fullName, contactPhone and contactEmail; replay is 200
DUPLICATE_IGNORED and a changed body on the same key is 422 KEY_REUSE with no
new row; a registration without contacts succeeds. An ungranted property is
the same 404 as an unknown one; a taken tenantCode or contactEmail is 409
DUPLICATE_RESOURCE naming the field without echoing the other tenant; an
invalid email and a missing Idempotency-Key are 400; tenant role 403; two
concurrent registrations of one code commit one (201 and 409). Utility charge
create: unit, room and individual charges on an open cycle are 201 CREATED
with three CHARGE_CREATE audit rows and read back through GET
/v1/utility-charges with the target leg and centavo amount (stored as
NUMERIC 1200.00, created_by set); replay and KEY_REUSE write nothing. Out of
scope or unknown cycle, unit, room and tenancy are 404 before any other
answer (including a taken chargeCode behind a hidden cycle); a unit outside
the cycle property, a room outside the unit, a tenancy outside the unit and a
tenancy whose stay starts after the period are 400 on the field; a duplicate
chargeCode is 409; tenant 403; a bad utility type, zero amount, USD and a room
target without roomCode are 400; a posted cycle is 422 UNPROCESSABLE rule
FR-004 with no row and no audit, and the same key on an open cycle then
succeeds. Not covered: charge allocation by a billing run, the 30/min
payments/tenancy/rules bucket (not applied; app/README.md gaps) and UAT. No
review, approval or gate is recorded by this evidence.

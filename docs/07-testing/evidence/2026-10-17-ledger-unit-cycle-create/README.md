# Ledger Unit and Billing Cycle Create Evidence - 2026-10-17

Branch feat/ck-ledger-unit-cycle-create from main f2bd310, merged with main
ed41feb before capture. Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15
from the PGDG apt repository on 127.0.0.1:5432; the suite clones a local
migrated core1205 template. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 13 files, 87 cases pass, including TC-FR-001-APP-09..11 and TC-FR-003-APP-04..06 |
| [mutation-controls.txt](mutation-controls.txt) | Disabling the cycle date field checks fails TC-FR-003-APP-06 (the CHECK surfaces as 500); removing ON CONFLICT from the unit insert fails the duplicate and race cases; dropping the staff predicate from the unit-create lookup fails TC-FR-001-APP-10 |

## Coverage and limits

Unit create: landlord on a granted property, 201 MutationResult, one row and
one UNIT_CREATE audit row, same-key replay 200 DUPLICATE_IGNORED with no new
write, changed body 422 KEY_REUSE, duplicate code 409 DUPLICATE_RESOURCE naming
unitCode with no other property disclosed, out-of-scope and unknown property
the same 404 before the duplicate answer, tenant 403, strict body and required
Idempotency-Key, and a two-actor create race committing one unit. Billing cycle
create: open cycle row and CYCLE_CREATE audit, replay, duplicate cycleCode and
duplicate property/periodStart each 409 naming the field, the same period on
another property allowed, scope 404 first, inconsistent dates 400 with field
details and no row, dueDate equal to billingDate accepted. Not covered:
payment create (overpayment answer not ruled), room/bed create and the space
patches (duplicate answer not ruled; see app/README.md gaps), and UAT. No
review, approval or gate is recorded by this evidence.

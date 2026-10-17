# Credit Forward Database Evidence (Migration 015) - 2026-10-17

Branch feat/db-credit-forward from main 41da5a5 with the ADR0021 branch merged.
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on a local port. The native behavior suite ran through a local
stand-in for the isolated test container (docker inspect/exec mapped onto the
local server, scratch databases named lintel_test_*); CI runs the same suite in
the pinned container. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [clean-apply.json](clean-apply.json) | `python db/cli.py migrate` on an empty database: 001-015 applied, exit 0 |
| [verify-core.json](verify-core.json) | After the core and extra seeds: 13 assertions, no mismatch (the 13th is the BR-PAY-06 credit-consumption check) |
| [verify-care.json](verify-care.json) | After the move-out and transfer seeds: 24 assertions, no mismatch |
| [db-contract-tests.txt](db-contract-tests.txt) | DatabaseContractTests over the URL: 2 pass (32 tables, 302 columns, 72 FKs; catalog names) |
| [db-behavior-tests.txt](db-behavior-tests.txt) | DatabaseBehaviorTests: 28 pass, including TC-FR-003-PG16-04/05, the changed TC-FR-005-PG16-01, the real bill-lock race (TC-FR-003-PG16-02) and the explicit reverse chain through 015 (TC-FR-006-PG16-03) |
| [drizzle-check.json](drizzle-check.json) | `npm --prefix db run typecheck` exit 0; `npm --prefix db run check`: 32 tables, 302 columns, 3 views, 72 FKs, no mismatch |
| [document-model.json](document-model.json) | `python scripts/check_baseline.py`: passed, 32 tables/302 columns/72 FKs |
| [failing-on-main.txt](failing-on-main.txt) | The two new cases and the changed FR-005 case against migrations 001-014: all three fail (SQLSTATE 23514 from guard_payment) |
| [mutation-controls.txt](mutation-controls.txt) | Four controls on 015, each failing at least one case: newest credit consumed first, consumption not capped at the bill's due, deposit apply ignoring consumed credit, credit_forwarded left out of the balance |

## Coverage and limits

As the application role, a 6000.00 payment on the 5550.00 golden bill is kept
whole, stores 450.00 as payment_credit, and the bill reads 0.00 paid. A later
bill header consumes nothing until its lines post; a 300.00 line takes 300.00
and a further 500.00 line the remaining 150.00 (balance 350.00, partial); the
earlier bill's balance is 0.00 so the ADR0020 D4 previous balance counts the
credit once; no other tenancy's bill gets credit; an overpayment of the last
bill stays open. Two credits are consumed oldest first (50.00 then 50.00 of
70.00). A deposit apply one centavo above the credit-aware due is refused
(23514) and the exact due is accepted. Both tables are append-only, and the
app role cannot delete. Not covered here: the HTTP route (app/rent PR),
concurrent credit consumption across two bills of one tenancy (serialized by
the per-tenancy advisory lock; not raced in a test), and the open items in
ADR0021. The graded diagram exports in docs/02-data/exports were not
regenerated for the two new tables. No review, approval or gate is recorded by
this evidence.

# Ledger Statement and Bill Read Evidence - 2026-10-17

Branch feat/ck-ledger-statement-reads, merged with main 73bb3da before
capture. Executor: Debian 13 aarch64 (2 CPUs shared with other work), Node 22,
PostgreSQL 16 from the PGDG apt repository on a local port; the suite
clones a local migrated core1205 template and runs as three Vitest shards.
Values are synthetic. No secret, cookie, token or connection string is
recorded.

## Files

| File | Command and observation |
|---|---|
| [red-before.txt](red-before.txt) | The new suite with the routes unmounted (main's app/rent/billing-routes.ts): 5 failed of 5 |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose in three shards: 21 files, 132 cases pass, including TC-FR-005-APP-02..04, TC-NFR-SEC-005-APP-02 and TC-FR-006-APP-05 |
| [mutation-controls.txt](mutation-controls.txt) | Four controls, each failing at least one new case: previous balance across every earlier bill, the tenant self predicate replaced by TRUE, totalDue without the previous balance, and the statements bucket removed |

## Coverage and limits

ADR0020 D4 and BR-PAY-04/05: a partly paid bill with a negative adjustment
line (billed 90000, paid 40000, balance 50000, partial), the next bill
carrying 50000 as previous balance (total due 150000) while the same tenant's
bill on another tenancy is not carried, a paid bill and an overdue bill, and
the core September bill's five stored lines summing to 555000 with allocation
inputs; because the whole suite shares one database clone and
billing-reads.test.ts records payments on that bill, its balance is checked as
billed minus paid minus deposit applied rather than a fixed figure (CI on the
first merged head failed on the fixed figure). A tenant sees only its own bills across properties; staff see bills by
tenancy property; GET /v1/tenants/{id}/statements requires the tenant to be
visible first; billingCycleId, tenancyId, status and issue-date filters; from
after to 400; same 404 when hidden; bill list tenant 403; the 61st statement
read in a minute is 429 with Retry-After for that user only; billing history
on the issue date. Not covered: damage lines (no verified-charge fixture in
this suite) and UAT. No review, approval or gate is recorded by this evidence.

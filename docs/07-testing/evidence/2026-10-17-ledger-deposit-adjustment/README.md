# Ledger Deposit Settlement and Bill Adjustment Evidence - 2026-10-17

Branch feat/ck-ledger-deposit-adjustment from main 73bb3da, merged with main
78693d5 and 11a8a14 before capture (later main merges are checked by CI on the PR head).
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16 from the PGDG apt
repository on a local port; the suite clones a local migrated core1205
template. Values are synthetic. No secret, cookie, token or connection string
is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 26 files, 161 cases pass (three shards, totals summed by script), including TC-FR-007-APP-03..04 and TC-FR-006-APP-06..07 |
| [failing-on-main.txt](failing-on-main.txt) | The four new cases against main's app (the two routes unmounted): all four fail (404 where 201 or 400 is expected) |
| [mutation-controls.txt](mutation-controls.txt) | Three controls, each failing at least one new case: the staff property predicate dropped from the adjustment bill lookup (an out-of-scope bill gets a line), the remaining-due check before a deposit apply disabled (guard_deposit answers 500 instead of 409 ALREADY_PAID), and the held-balance check disabled (500 instead of 422 FR-007) |

## Coverage and limits

Deposit settlement: a landlord holds 4000.00 on a tenancy (201 POSTED,
resultId the tenancy code), replays it (200 DUPLICATE_IGNORED) and reuses the
key with another body (422 KEY_REUSE) with one row; an apply one centavo above
the final bill's remaining due is 409 ALREADY_PAID on amountCentavos; 1500.00
applied leaves the final bill paid (v_bill_paid balance 0.00) and a further
apply is 409 ALREADY_PAID; a refund above the held balance and a settlement of
an unreconciled pool are 422 UNPROCESSABLE rule FR-007; refund 2500.00 and the
zero settlement close the pool, after which a hold is 422 FR-007; the read
lists the four rows in order and four DEPOSIT_SETTLEMENT audit rows exist.
Scope: an ungranted tenancy is the same 404 as an unknown one, a bill outside
scope is 404, a regular bill or another tenancy's final bill is 400 on
billNumber, zero amounts, a nonzero settlement and a refund naming a bill are
400, tenant 403, and only the one intended hold is written. Adjustment: a
-500.00 then +250.50 line append adj:1 and adj:2 after the stored rent line
(the derived billed and balance 3750.50), replay returns the same resultId
without a second line, two BILL_ADJUSTMENT audit rows; an out-of-scope bill
is the same 404 as an unknown one, zero or fractional amounts, an empty reason
and USD are 400, tenant 403, nothing written. Not covered: a negative
adjustment that pushes a balance below zero (accepted; app/README.md gaps),
concurrent deposit postings on one tenancy, the payments/tenancy/rules bucket
(not applied to these routes) and UAT. No review, approval or gate is recorded
by this evidence.

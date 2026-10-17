# Ledger Payment Create Evidence - 2026-10-17

Branch feat/ck-ledger-payment-create from main 73bb3da, merged with main
f914f7e and c8ab477 before capture (later main merges are checked by CI on the PR head).
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on a local port; the suite clones a local migrated core1205
template. Values are synthetic. No secret, cookie, token or connection string
is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 23 files, 142 cases pass (four shards, totals summed by script), including TC-FR-003-APP-21..24 and TC-NFR-SEC-005-APP-12 |
| [failing-on-main.txt](failing-on-main.txt) | The five new cases against main's app (the route unmounted): all five fail with 404 |
| [mutation-controls.txt](mutation-controls.txt) | Seven controls, each failing its case: amount check and guard mapping removed (500), deposit_apply not counted with the guard mapping removed (500), duplicate check removed (ALREADY_PAID answers first), scope predicate dropped (out-of-scope bill reaches the conflict), route bill lock and guard mapping removed (the race surfaces as 500), unique-key race mapping removed (500), payments bucket removed |

The route amount check, the route bill lock and guard_payment (migration 004,
which also locks the bill and re-checks the due) overlap by design. A single
mutation that removes only the route check, only the deposit_apply term or
only the route lock is masked by the guard and its 409 mapping, so those
controls pair the route mutation with the guard mapping removal; the pairing
shows each layer carries the case.

## Coverage and limits

Create: a landlord on a granted bill records 3000.00 then 2550.00 on a 5550.00
bill (201 CREATED, resultId the transactionReference, resource payment), the
NUMERIC row, the PAYMENT_CREATE audit row with the bill's property and the
remaining due before and after in centavos, GET /v1/payments read back,
replay 200 DUPLICATE_IGNORED and KEY_REUSE with zero new rows. Overpayment:
one centavo above the remaining due is 409 ALREADY_PAID on amountCentavos with
no payment or audit row and nothing cached (the same key with the exact due
then succeeds); a fully paid bill refuses 1 centavo; a final bill with a
400.00 deposit_apply accepts 600.00 and refuses 600.01. Duplicate: a taken
reference is 409 DUPLICATE_RESOURCE naming transactionReference, before the
amount check (also with an overpaying amount) and across bills, without the
other bill's number; a bill outside the landlord's grants is the same 404 as
an unknown bill even with a taken reference; tenant 403; currency USD, zero
amount, an extra paidAt field and a missing Idempotency-Key are 400; admin
reaches any property. Concurrency: 3000 + 2550 in parallel both commit (5550);
two 3000 payments on 5550 commit one and the other is 409 ALREADY_PAID; one
reference sent to two bills in parallel commits once and the other is 409
DUPLICATE_RESOURCE. Bucket: 30 requests per user then 429 with Retry-After and
no write, another user unaffected, restored after one minute on an injected
clock. Not covered: credit forward (BR-PAY-06, deferred by ADR0020 D5), the
shared-or-separate reading of the payments/tenancy/rules bucket (app/README.md
gaps) and UAT. No review, approval or gate is recorded by this evidence.

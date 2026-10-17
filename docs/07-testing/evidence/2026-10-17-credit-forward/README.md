# Credit Forward Application Evidence - 2026-10-17

Branch feat/rent-credit-forward after merging main 676ac19 (contract 1.3.0
and its web screens). Debian 13 aarch64, Node 22, PostgreSQL 16.15 (PGDG apt)
on a local port; the app suite clones a template built with migrations 001 to
015 and seed 001_core1205, as the CI app job does. Values are synthetic. No
secret, cookie, token, password or connection string is recorded.

## What changed in app/

- POST /v1/payments (ADR0021 D6): an amount above the remaining due
  (v_bill_paid.balance), including any payment on a fully paid bill, is 201
  CREATED with the usual MutationResult. The payment keeps its full amount;
  the migration 015 trigger stores the excess as payment_credit and offers it
  to the tenancy's later bills. A taken transactionReference stays 409
  DUPLICATE_RESOURCE, answered before any amount handling. The audit row
  records remainingBeforeCentavos, remainingAfterCentavos (read back from
  v_bill_paid, never negative) and creditCentavos.
- Deposit apply (ADR0021 D8): the remaining due of the final bill is read from
  v_bill_paid, so credit the bill already consumed lowers what an apply may
  cover; above it stays 409 ALREADY_PAID.

## Files

| File | Observation |
|---|---|
| [app-credit-green.txt](app-credit-green.txt) | payment-credit.test.ts and payment-writes.test.ts on this branch: 7 cases pass |
| [app-credit-red-before.txt](app-credit-red-before.txt) | The same tests with main's payment and deposit routes: 4 fail (TC-FR-003-APP-24, -25, -26, TC-FR-007-APP-05), 3 pass |
| [mutations.json](mutations.json) | Five mutation controls on the branch routes; four killed, one dropped (below) |
| [app-suite.txt](app-suite.txt) | Full app suite in six shards: 28 files, 168 cases pass |
| [typecheck.txt](typecheck.txt) | Strict tsc exit 0 |

## Test IDs

- TC-FR-003-APP-25 (new): overpayment 201, full amount kept, excess as credit,
  bill reads 0 and paid, a payment on a fully paid bill is all credit, audit
  figures, replay zero-write, duplicate reference 409 first with no credit.
- TC-FR-003-APP-26 (new): consumption oldest first up to each later bill's due,
  at once for an existing bill and when a later bill gains a line; statements
  show credit applied and forwarded; previous balance counts it once; another
  tenancy gets nothing; an exact payment writes no credit.
- TC-FR-007-APP-05 (new): deposit apply reads the credit-aware remaining due.
- TC-FR-003-APP-24 (updated): two concurrent 3000 payments on 5550 both commit
  with one 450.00 credit.
- TC-FR-003-APP-22 (retired): the 409 ALREADY_PAID overpayment refusal no
  longer exists under ADR0021.

## Mutation controls

| Mutation | Killed by |
|---|---|
| M1 restore the overpayment refusal | APP-24, APP-25, APP-26, FR-007-APP-05 |
| M2 deposit apply ignores consumed credit | FR-007-APP-05 |
| M3 audit creditCentavos always 0 | APP-25 |
| M4 audit remainingAfter = remaining - amount | APP-25 |
| M5 drop the duplicate-reference pre-check | survived; dropped |

M5 is dropped as an equivalent mutant, not as a gap: without the pre-check the
INSERT hits uq_payment_transaction_reference inside the savepoint, the route
maps 23505 on that constraint to the same 409 DUPLICATE_RESOURCE with the same
details, and the AFTER INSERT credit trigger never runs because the row is
never inserted. No observable answer, row or audit differs, so no test can
kill it; the pre-check only saves a failed insert.

## Limits

TC-FR-007-APP-05 fails before mainly because the overpayment step is refused
on main; M2 is the control that isolates the deposit read. The ADR0021 open
items (credit left at tenancy close, deposit ordering, credit across
tenancies, open credit in v_tenant_balance) are recorded in app/README.md and
not built. No independent review is recorded.

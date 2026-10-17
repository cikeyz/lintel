# Credit Refund Application Evidence - 2026-10-17

Branch feat/rent-credit-refund after merging main b42f2c8 (contract 1.4.0
and the web refund screens, #50). Executor: Debian 13 aarch64, Node 22, the
locked application dependencies and PostgreSQL 16.15 from the PGDG apt
repository on a local port, with a core-seeded template database (migrations
001 to 016) cloned once per vitest run. Values are synthetic. No secret, cookie,
token, password or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-credit-red-before.txt](app-credit-red-before.txt) | app/tests/credit-refund.test.ts from this branch run against the tree before the route commit (24f2d99, contract 1.4.0 without the routes): 3 failed. TC-FR-007-APP-06 and APP-08 get 404 on GET /v1/tenancies/{id}/credit-refunds; APP-07 expects 403 FORBIDDEN_ROLE and gets 404 on the payout route |
| [app-credit-green.txt](app-credit-green.txt) | The same file on this branch: 3 passed |
| [mutations.json](mutations.json) | Six mutations of app/rent/credit-refund-routes.ts and app/rent/statement-routes.ts, each run against the file and restored: 6 killed |
| [typecheck.txt](typecheck.txt) | npm --prefix app run typecheck: tsc exit 0 |
| [app-suite.txt](app-suite.txt) | Full application suite in one vitest process, as CI runs it: 30 files, 176 passed |

The first CI run of this PR failed: the fixture codes of
app/tests/credit-refund.test.ts (PROP-CR-A, TEN-CR-1) collided with
care-reads.test.ts, because the whole suite shares one clone and the local
runs had split the two files into separate processes. The fixtures now use the
CRF prefix, and every file below was captured after the rename, with the suite
run in one process.

## Cases

- TC-FR-007-APP-06: the close offsets open credit against the stay's unpaid
  earlier bill (ADR0022 D2); no refund before the settlement marker; at the
  marker the credit left is REFUND-TEN-CRF-1-1, owed, listed for staff and shown
  as Statement.creditRefundOwedCentavos to staff and tenant, outside balance
  and total due; tenant 403, out-of-scope 404 and unknown tenancy 404 on the
  list.
- TC-FR-007-APP-07: payout 201 POSTED makes the refund paid with its
  reference and writes the CREDIT_REFUND_PAYOUT audit (owed before, paid and
  reference after); same-key replay 200 with no second row; a changed body is
  422 KEY_REUSE; a second payout 409 ALREADY_PAID; a taken reference 409
  DUPLICATE_RESOURCE on transactionReference, answered before the paid check;
  tenant 403; out-of-scope and unknown refund 404; a later overpayment on the
  settled, ended stay is a further refund (REFUND-TEN-CRF-1-2) in creation
  order.
- TC-FR-007-APP-08: credit reaches the final bill before the deposit (D3):
  a deposit apply above the credit-aware due is 409 ALREADY_PAID, the exact
  due is 201, and a settlement with no credit left writes no refund.

## Mutations

| Mutation | Change | Killed by |
|---|---|---|
| M1 | Payout lookup drops the staff property predicate | TC-FR-007-APP-07 |
| M2 | ALREADY_PAID answered before the taken-reference check | TC-FR-007-APP-07 |
| M3 | Refund list ordered newest first | TC-FR-007-APP-07 |
| M4 | Statement refund owed also sums paid refunds | TC-FR-007-APP-07 |
| M5 | Audit records status paid before the payout | TC-FR-007-APP-07 |
| M6 | List reads refunds without the staff scope check | TC-FR-007-APP-06 |

## Scope and limits

The concurrent-writer mapping (a savepoint insert losing
uq_credit_refund_payout_reference or pk_credit_refund_payout) is not exercised
by a concurrent test; the database side is covered by the migration 016
native cases. The ADR0022 open items (credit across tenancies, partial payout,
a line posted after a refund, payout deadline and interest, payout method,
cancelled stays) are listed in app/README.md and are not built. No review,
approval or gate is recorded by this evidence.

# ADR0021 - Overpayment Becomes Credit on the Next Bill

Status: Accepted 2026-10-17 (decided by CK 2026-10-17). CK's ruling, in his
words: an overpayment should "become credit on the next bill". The storage,
consumption and wire details below are designed by Hark from the existing
documents to carry out that ruling; no independent review is recorded by this
ADR. The first two open items below (credit left at tenancy close, and the
order of credit and deposit) are resolved by
[ADR0022](0022-credit-refund-at-move-out.md) (decided by CK 2026-10-17); every
ruling here stays in force.

Supersedes, in part: ADR0020 D5, for the overpayment answer only. A payment
larger than the bill's remaining due is no longer 409 ALREADY_PAID. The rest of
D5 stays in force: a duplicate transactionReference is 409 DUPLICATE_RESOURCE
and is answered first, before any amount handling, with zero writes.

## Context

BR-PAY-06 says an overpayment becomes credit forward for the tenant rather than
a negative balance. BR-PAY-04 and normalization.md keep money derived: no
stored balance, no UPDATE of a bill, carried balances flow forward. ADR0020 D5
deferred credit forward because no document defined a credit store or the bill
that consumes it, and answered every overpayment with 409 ALREADY_PAID.
guard_payment (migration 004) rejects a payment above the remaining due, and
ADR0020 D4 defines the previous balance of a statement as the summed balance of
the same tenancy's bills issued earlier (issue_date, then creation order).

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Scope of the credit | The credit belongs to the tenancy of the overpaid bill and is consumed only by bills of that same tenancy. | CK ruling ("the next bill" of the same tenancy, per the request recorded in this ADR); BR-PAY-06 |
| D2 | What is stored | The payment row keeps the full amount received under its unique transactionReference. A new table payment_credit holds one row per overpaying payment: the part above the bill's remaining due at insert time (amount > 0). A new table credit_application records each consumption: credit, consuming bill, amount > 0. Both are append-only, like payment and deposit_settlement. Migration 015 adds them in a dedicated database PR. | BR-PAY-02 (one payment row per reference), BR-PAY-04 (derived money, no balance UPDATE), INV-IMMUT-001, AGENTS.md (a fix to shipped DDL is a new migration) |
| D3 | Which bill consumes it | Oldest credit first (credit creation order). Each credit goes to the tenancy's bills issued after the bill it came from, in statement order (issue_date, then bill_id, the ADR0020 D4 order), and each consuming bill takes at most its remaining due. Consumption happens when the credit is created (a later bill may already exist) and whenever a bill of the tenancy gains a positive line. A credit with no later bill that has a due stays open. | CK ruling ("next bill"); BR-PAY-06 (never a negative balance); ADR0020 D4 order |
| D4 | Derived bill money | v_bill_paid keeps its columns and adds credit_applied and credit_forwarded. balance = billed - paid + credit_forwarded - deposit_applied - credit_applied, so an overpaid bill reads 0.00 and paid, never negative. status is paid when paid - credit_forwarded + deposit_applied + credit_applied reaches billed, partial when that sum is above zero, otherwise overdue or unpaid as before. | BR-PAY-04, BR-PAY-05, BR-PAY-06, INV-DERIV-001 |
| D5 | Statement and previous balance | The statement shows the credit as two figures, not as a stored line: creditForwardedCentavos on the overpaid bill and creditAppliedCentavos on each consuming bill; both are already inside balanceCentavos. previousBalanceCentavos keeps the ADR0020 D4 definition (summed balance of earlier bills of the tenancy); because the overpaid bill reads 0 and the consuming bill's own balance is reduced, the credit is counted once. No bill_item is written for a credit: a stored line is a charge or an audited adjustment with its own provenance (ADR0017), and a credit is neither. | ADR0020 D4, ADR0017 (stored line provenance), BR-STMT-03 |
| D6 | POST /v1/payments | A payment above the remaining due, including any payment on a fully paid bill, is 201 CREATED with the usual MutationResult. The excess is stored as credit in the same transaction. The audit row records the remaining due before and after and creditCentavos. Payment reads add creditForwardedCentavos (the part of that payment carried forward). This is a wire change: contract 1.3.0, in its own PR. | CK ruling; BR-PAY-06; wire-rules.md Payments |
| D7 | Concurrency | Every credit decision for one tenancy runs under a transaction advisory lock on the tenancy, taken after the SR-10 row locks and never before them: the payment trigger takes it after the BR-PAY-03 bill lock, guard_deposit after the tenancy and final bill locks, and the line trigger after the caller's bill lock when the tenancy has a credit. Consumption reads later bills without locking them, so a caller that prelocks a bill (migration 014) keeps its order. | BR-PAY-03, SR-10 lock order, migration 014 |
| D8 | Deposit apply | guard_deposit reads the final bill's remaining due from v_bill_paid, so credit already consumed by the final bill lowers what a deposit apply may cover. A deposit apply above that due stays refused (the ADR0020 D5 answer carried over by the deposit route). | SR-08, BR-TEN-05 |

## Open items (not settled by any document; not invented here)

- Credit left when the tenancy closes: a credit with no later bill of the
  tenancy, for example an overpaid final bill, stays open. No document says
  whether it is refunded, moved to another tenancy of the same tenant or
  offset against the deposit, and no route pays it out.
- Deposit interplay: credit is consumed by the final bill as soon as the bill
  has a due, which happens before any deposit apply; no document orders the
  two, and a deposit refund does not include open credit.
- A negative adjustment posted after a credit was consumed can leave the
  consuming bill below zero; adjustment bounds were already an open gap
  (app/README.md).
- Credit across tenancies of the same tenant: BR-PAY-06 says "for the tenant";
  CK's ruling names the next bill, read here as the same tenancy's. Moving a
  credit between tenancies is not built.
- v_tenant_balance keeps summing bill balances; open (unconsumed) credit is not
  subtracted there, and no route reads the open credit of a tenancy.
- Overpayment on a bill of an open (not yet posted) cycle is accepted like any
  other payment; no document restricts it.

## Consequences

Migration 015 (payment_credit, credit_application, the v_bill_paid columns, the
guard changes and the credit functions) lands first in a dedicated database PR
with the verify assertions and the Drizzle mirror. Contract 1.3.0 then
publishes the wire change (201 for an overpayment, creditForwardedCentavos on
Payment, creditAppliedCentavos and creditForwardedCentavos on Statement). The
app/rent PR implements it. ALREADY_PAID stays in the error catalog for the
deposit apply.

Sources: docs/01-requirements/business-rules.md (BR-PAY-02..06, BR-TEN-05),
docs/02-data/normalization.md (credit forward, never an UPDATE),
docs/02-data/schema-rulings.md (SR-08), docs/decisions/0020-delegated-gap-rulings.md
(D4, D5), db/migrations/004 and 012, contracts/wire-rules.md (Payments).

# ADR0022 - Leftover Credit at Move-Out Is Refunded to the Tenant

Status: Accepted 2026-10-17 (decided by CK 2026-10-17, legal basis researched
by Hark). CK's ruling, in his words: "it'll be refunded of course, but consult
Philippine laws please". The ordering, storage and wire details below are
designed by Hark from the existing documents and the primary legal texts cited
in this record to carry out that ruling. No independent review is recorded by
this ADR.

Not legal advice; for the course project. The legal texts are cited so that a
reader can check the reasoning behind the product rule; this record makes no
legal claim beyond the quoted primary texts.

Resolves: the first two ADR0021 open items (credit left when the tenancy
closes; the order of credit and deposit on the final bill). The rest of
ADR0021 stays in force, including D3 (while a tenancy is active, credit goes
only to the tenancy's later bills).

## Context

ADR0021 stores an overpayment as payment_credit of the overpaid bill's tenancy
and consumes it with credit_application rows on the tenancy's later bills
(migration 015). A credit with no later bill that has a due, for example an
overpaid final bill, stays open, and no route pays it out. Tenancy close
(POST /v1/tenancies/{id}/close, UC-04) ends the stay and creates the final bill
header; the final bill then receives its closing lines (the verified damage
charge after the move-out inspection, BR-INSP-04). The deposit pool is posted
separately (POST /v1/tenancies/{id}/deposit-settlements: deposit_hold,
deposit_apply on the final bill, refund, then the zero settlement marker;
BR-TEN-05, SR-08, golden hold 4000 = apply 1500 + refund 2500).

## Legal basis (primary texts)

| Source | Text relied on | Use in this record |
|---|---|---|
| Civil Code (RA 386) Art. 22, https://lawphil.net/statutes/repacts/ra1949/ra_386_1949.html | "Every person who through an act of performance by another, or any other means, acquires or comes into possession of something at the expense of the latter without just or legal ground, shall return the same to him." | Credit no bill of the tenancy can absorb is held without a legal ground once the lease money is settled, so it is returned to the tenant (D1, D4). |
| Civil Code Art. 2154, same URL | "If something is received when there is no right to demand it, and it was unduly delivered through mistake, the obligation to return it arises." | Supports D1 where the overpayment was a mistake. An intentional advance is covered by Art. 22 instead; the rule does not depend on telling the two apart. |
| Civil Code Art. 1278, same URL | "Compensation shall take place when two persons, in their own right, are creditors and debtors of each other." | Lessor and tenant owe each other money at move-out: the tenant owes unpaid bills, the lessor owes the unused credit (D2). |
| Civil Code Art. 1279, same URL | Requisites: each party bound principally and a principal creditor of the other; both debts sums of money; both due; both "liquidated and demandable"; no third-party retention or controversy. | Only posted bill lines of the same tenancy are offset: a posted line is a fixed sum the lessor can demand. A damage report that is not a posted verified charge is not offset (D2). |
| Civil Code Art. 1290, same URL | "When all the requisites mentioned in article 1279 are present, compensation takes effect by operation of law, and extinguishes both debts to the concurrent amount, even though the creditors and debtors are not aware of the compensation." | The offset in D2 is automatic: no staff action, no tenant request. |
| Rent Control Act of 2009 (RA 9653) Sec. 7, https://lawphil.net/statutes/repacts/ra2009/ra_9653_2009.html | The lessor cannot demand "more than two (2) months deposit which shall be kept in a bank under the lessor's account name"; interest "shall be returned to the lessee at the expiration of the lease contract"; on unpaid rent or utility bills or destroyed house components the deposits and interests "shall be forfeited in favor of the latter in the amount commensurate to the pecuniary damage done by the former." | The deposit is its own pot with its own forfeiture rule (D3). Credit is not deposit: it is never forfeited and never counted as deposit. |
| RA 9653 Sec. 5 and Sec. 6, same URL | Sec. 5 covers residential units at P1.00 to P10,000.00 monthly rent in NCR and highly urbanized cities and P1.00 to P5,000.00 elsewhere, as of the Act's effectivity; Sec. 6 lets HUDCC continue the regulation and set the units covered. | Sec. 7 applies only to covered units (D3). |
| National Human Settlements Board Resolution No. 2024-01, https://dhsud.gov.ph/wp-content/uploads/Laws_Issuances/07_NHSB/NHSB%20Resolution%202024-01%20(Rent%20Control%202025-2026).pdf | Issued under RA 9653 Sec. 6 (HUDCC functions now with DHSUD, RA 11201): continues rental regulation "for any residential unit with monthly rental rate of PHP 10,000 and below" from January 1, 2025 to December 31, 2026; it does not apply to new residential units constructed after the resolution's approval. | Whether a given Lintel stay falls under Sec. 7 depends on its rent and on the regulation in force on the day (D3). |

Correction to the research brief: the brief named RA 11571 as the rent-control
extension. The primary text of RA 11571 (https://lawphil.net/statutes/repacts/ra2021/ra_11571_2021.html)
is the "JCEC Enhancement Act" on the Joint Congressional Energy Commission and
does not touch rent control. The extension relied on here is NHSB Resolution
No. 2024-01 above.

Not adopted: no primary text read for this record sets a deadline for returning
credit or the deposit. Secondary websites state a one-month deposit-return
rule; that rule is not in the text of RA 9653 Sec. 7, so this record does not
adopt it as law and the product sets no deadline (open item).

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Who owns leftover credit | Credit is the tenant's money. It is never forfeited, never expires and is never moved into the deposit pool. What the tenancy's bills cannot absorb is refunded to the tenant. | CK ruling; Civil Code Art. 22, Art. 2154; BR-PAY-06 (credit, never a negative balance) |
| D2 | Offset at close (credit first) | When a tenancy ends (status active to ended, the close route), every open credit of the tenancy is applied to that tenancy's bills that still have a remaining due, oldest bill first in statement order (issue_date, then bill_id; ADR0020 D4), oldest credit first (credit creation order), each bill up to its remaining due. From then on the same rule runs whenever a bill of the ended tenancy gains a positive line (for example the verified damage charge on the final bill) and whenever a new credit arises on it. Only bills of the same tenancy are offset; a damage report that is not a posted line is not. | Civil Code Arts. 1278, 1279, 1290 (compensation by operation of law between the same two parties, liquidated and demandable sums); ADR0021 D1 (credit belongs to the tenancy); ADR0020 D4 order |
| D3 | Deposit after credit | The deposit settlement runs as it does today (BR-TEN-05, SR-08), against what is still owed after D2: a deposit apply reads the credit-aware remaining due of the final bill (ADR0021 D8, unchanged), so on the final bill credit is consumed before the deposit. Credit and deposit stay separate pots: a deposit refund never includes credit, and a credit refund never draws on the deposit. RA 9653 Sec. 7 governs the deposit (bank-kept, interest returned, forfeited only in the amount of pecuniary damage) for units it covers, which depends on the rent ceiling in force (NHSB Resolution No. 2024-01); the Civil Code rule in D1 and D2 applies to credit regardless of coverage. | RA 9653 Secs. 5, 6, 7; NHSB Resolution No. 2024-01; BR-TEN-05; SR-08 |
| D4 | Refund owed | When the ended tenancy's deposit pool carries its settlement marker (deposit_settlement kind settlement, posted after close or before it), the open credit left after D2 becomes one refund owed to the tenant: an append-only credit_refund row with public code REFUND-<tenancyCode>-<n> (n counts the tenancy's refunds from 1) and the credit parts it takes. A credit that arises after that (an overpayment on a bill of the settled, ended tenancy) is offset by D2 and any rest becomes a further refund. A tenancy with no deposit still closes its money side with the zero settlement marker, which guard_deposit accepts on an empty pool. The refund waits for the marker, not for the close, because the final bill keeps receiving liquidated lines after the close (the damage charge after the move-out inspection), and D2 must reach them first. | CK ruling; D1, D2; UC-04 (closing lines after close); SR-08 (settlement closes a reconciled pool) |
| D5 | Payout | Staff (admin on any property, a landlord on a current grant) record the payout of a whole refund with a transaction reference. The payout is an append-only row; the refund status is derived: owed until a payout row exists, then paid. A taken payout reference is 409 DUPLICATE_RESOURCE naming transactionReference, answered first with no write (the ADR0021 rule for payments); a second payout of the same refund is 409 ALREADY_PAID. The recorder must hold a current staff grant on the tenancy's property (lintel_require_staff). | CK ruling ("payout recorded by staff with a transaction reference"); BR-PAY-02 pattern; INV-IMMUT-001; ADR0021 D6 order |
| D6 | Storage | Migration 016, in a dedicated database PR: credit_refund (refund_id, refund_code unique, tenancy_id, amount > 0, created_at), credit_refund_part (refund, payment_credit, amount > 0), credit_refund_payout (refund_id as key, transaction_reference unique, recorded_by, paid_at), all append-only; v_credit_refund derives status owed or paid. Open credit of a payment_credit is its amount minus its credit_application rows minus its credit_refund_part rows. No stored balance and no UPDATE. | BR-PAY-04, INV-DERIV-001, INV-IMMUT-001; AGENTS.md (a fix to shipped DDL is a new migration) |
| D7 | Wire | Contract 1.4.0, in its own PR: GET /v1/tenancies/{id}/credit-refunds (staff, a page of CreditRefund in creation order), POST /v1/credit-refunds/{id}/payout (staff, body transactionReference, 201 MutationResult code POSTED, resultId the refund code), and Statement.creditRefundOwedCentavos (refunds of the bill's tenancy still owed, 0 when none) so the tenant sees the money due back. | CK ruling; ADR0018 (contract changes are dedicated) |
| D8 | Concurrency | Every step above runs under the ADR0021 D7 tenancy credit lock, taken after the SR-10 row locks: the close takes it after the close route's tenancy lock, the settlement marker after guard_deposit's tenancy lock, payments and lines as in ADR0021. The refund code counter is read under that lock. A concurrent second payout of one refund is stopped by the payout key. | ADR0021 D7; SR-10 |

## Open items (not settled by any document; not invented here)

- Credit across tenancies of the same tenant: BR-PAY-06 says "for the tenant";
  ADR0021 D1 keeps credit inside its tenancy and no document says a refund may
  instead move to the tenant's other or next tenancy. Not built.
- Partial payout of a refund is not modeled; a payout pays the whole refund.
- A positive line posted on a bill of the ended tenancy after a refund was
  recorded is not offset against that refund (the refund would need a
  reversal row, which no document defines); the line stays owed on its bill.
- No deadline for paying a refund out, and no interest on credit (Civil Code
  Art. 2159 concerns bad-faith acceptance of an undue payment; no document
  applies it here).
- Payout method (cash, bank transfer, e-wallet) is not recorded beyond the
  transaction reference.
- A cancelled tenancy never reaches the ended status, so its credit is never
  offset or refunded by this rule; no document says what a cancelled stay's
  money side is.
- Carried over from ADR0021 and unchanged: a negative adjustment after a
  credit was consumed can leave the consuming bill below zero;
  v_tenant_balance does not subtract open credit; overpayment on an open cycle
  is accepted.

## Consequences

Migration 016 lands first in a dedicated database PR with the verify
assertions, the Drizzle mirror, the ERD, data dictionary and constraint catalog
rows and the check_baseline placement range. Contract 1.4.0 then publishes the
refund read, the payout write and Statement.creditRefundOwedCentavos; web
changes that depend on the regenerated contract types land in that PR. The
app/rent PR implements the routes with tests. The golden numbers do not change:
the 003_move_out fixture has no credit, so D2 and D4 write nothing there.

Sources: the legal texts and URLs in the table above; CK's ruling of
2026-10-17; docs/decisions/0021-overpayment-credit-forward.md (D1, D3, D7, D8,
open items); docs/decisions/0020-delegated-gap-rulings.md (D4, D5);
docs/01-requirements/business-rules.md (BR-PAY-02, BR-PAY-04, BR-PAY-06,
BR-TEN-05, BR-INSP-04); docs/02-data/schema-rulings.md (SR-08, SR-10, SR-17);
docs/01-requirements/use-cases.md (UC-04); db/migrations/004, 008 and 015.

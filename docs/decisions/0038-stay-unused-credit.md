# ADR0038 - Unused Credit of a Stay as One Figure

Status: Accepted 2026-10-21 (decided by Hark under delegation from CK
2026-10-21). CK asked that a stay's unused credit be shown as one figure, on
the stay page and, where the role visibility and the requirements allow it, to
the tenant where its own stays and statements appear. CK delegated the open
rulings to Hark, with the instruction that no business rule is invented: where
the requirements, business rules, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the source;
where they are silent, it takes the narrowest reading and lists the point under
Open items. No independent review is recorded by this ADR.

Supersedes: nothing. Resolves the ADR0021 open item "no route reads the open
credit of a tenancy" (repeated in the ADR0022 carried-over items, app/README.md
and web/README.md gaps). Every ADR0021, ADR0022 and ADR0025 ruling stays in
force.

## Context

What the documents and the applied DDL already say:

- BR-PAY-06 and ADR0021 D1, D2: an overpayment becomes credit of the overpaid
  bill's tenancy, stored as one payment_credit row per overpaying payment (the
  part above the remaining due); each consumption by a bill of the same tenancy
  is a credit_application row (migration 015). Both are append-only; no
  balance is stored (BR-PAY-04, INV-DERIV-001).
- ADR0022 D2, D4, D6: at close the open credit is offset against the tenancy's
  bills with a remaining due; once the ended tenancy's deposit pool carries its
  settlement marker, what is left becomes a credit_refund owed to the tenant,
  and credit_refund_part records the part of each payment credit the refund
  took (migration 016). "Open credit of a payment_credit is its amount minus
  its credit_application rows minus its credit_refund_part rows";
  lintel_credit_open(payment_id) in migration 016 computes exactly that, and
  db/verify/001_core.sql asserts it is never below zero.
- ADR0025 D8 and wire-rules.md (What a transfer writes): on a transfer the
  credit stays with the old tenancy and is offset or refunded there; it is
  never carried to the new stay.
- Contract 1.17.0: Tenancy (GET /v1/tenancies/{id} and each GET /v1/tenancies
  item) is admin and landlord, property scope. Statement (GET /v1/statements,
  /v1/statements/{id}, /v1/tenants/{id}/statements, /v1/bills, /v1/bills/{id},
  /v1/history/billing) is admin, landlord and tenant, property_or_self, and
  already carries one figure of the bill's tenancy read at request time,
  creditRefundOwedCentavos (contract 1.4.0). Money on the wire is integer
  centavos with currency PHP (wire-rules.md, Authority, identifiers and money).
- The security capability matrix gives a tenant "Read statements/balance: own
  tenancy only"; role-visibility.md gives a tenant its own statements and
  balance, and no stay page (the /stays routes answer a tenant "Not
  available", ADR0037 D1). BR-STMT-04: a tenant reads only its own statement,
  with the scope predicate in the same SQL as the read.

What is missing: no read returns the credit a stay still holds. Staff can only
add up "carried forward" and "credit applied" across every bill and subtract
the refunds, and a tenant cannot see it at all until a refund is written.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | The figure | The unused credit of a tenancy is the unapplied credit it still holds: the sum, over the tenancy's payment_credit rows, of each credit's amount minus its credit_application rows (credit applied to bills) minus its credit_refund_part rows (credit turned into a refund), that is the sum of lintel_credit_open over the tenancy's credits. It is integer centavos, PHP, never below zero, and 0 when the tenancy has no credit. It is derived on every read; nothing is stored. | ADR0021 D2; ADR0022 D6 (open credit defined in those words); migration 016 lintel_credit_open; BR-PAY-04; INV-DERIV-001 |
| D2 | What it is not | A refund already written (owed or paid) is no longer credit: it leaves the figure when the refund row is written and is shown by the refund reads and Statement.creditRefundOwedCentavos, as today. The figure is not part of balanceCentavos, previousBalanceCentavos or totalDueCentavos, and v_tenant_balance and the dashboard figures are unchanged. | ADR0022 D4, D7; wire-rules.md (Refund on the statement; Dashboard billing) |
| D3 | Wire (contract 1.18.0) | Two required integer fields, both named creditBalanceCentavos (the wire money rule: integer centavos with the Centavos suffix, currency PHP from the record's currency): Tenancy.creditBalanceCentavos on GET /v1/tenancies/{id} and every GET /v1/tenancies item, the figure of that tenancy; Statement.creditBalanceCentavos on every statement read, the figure of the bill's tenancy at the time of the read, as creditRefundOwedCentavos already is. No path, query parameter, role, scope or Problem code changes. | wire-rules.md money rule; contract 1.4.0 precedent (Statement.creditRefundOwedCentavos); AGENTS.md prohibited 2 and 3 (contract first, in its own PR) |
| D4 | No migration | The figure reads tables of migrations 015 and 016 through the existing lintel_credit_open function in the same statement as the scoped read. No view is added; migration 023 is not used. | migrations 015, 016; ADR0037 D9 precedent |
| D5 | Where it appears | (a) The staff stay page (/stays/:tenancyCode) shows it among the stay's facts as "Unused credit", always: the amount when above zero, and "None" when it is 0. (b) The statement view shows it when it is above zero, outside the totals and labelled as not part of the total due: on /statements/:billNumber for the tenant and on /bills/:billNumber for staff, since both render the same statement. The Stays list, the tenant /statements list and the print views do not show it. | CK's request; ADR0037 D6 (stay page facts); role-visibility.md |
| D6 | Who sees it | Admin on any stay and a landlord on stays of granted properties, through the unchanged Tenancy and statement scopes. A tenant sees it only for its own stays and only through its own statements (the capability matrix row "statements/balance, own tenancy only"; BR-STMT-04); a tenant still has no Tenancy read and no stay page. Another tenant's stay, an unknown code and a hidden code stay the same 404. | security-privacy.md capability matrix; BR-STMT-04; ADR0037 D1; role-visibility.md |
| D7 | Transfers and other stays | Each stay shows only its own figure. After a transfer the old stay keeps its credit and shows it; the new stay starts with none of it. No figure sums credit across a transfer pair or across the tenant's stays. | ADR0021 D1; ADR0025 D8; ADR0022 open item on credit across tenancies |

## Open items (recorded, not invented)

- A cancelled tenancy never reaches ended, so credit it holds is never offset
  or refunded (ADR0022 open item); its stay page and statements keep showing
  that figure with no rule that resolves it.
- The figure on a statement is the stay's credit at the time of the read, not
  at the bill's issue date, as creditRefundOwedCentavos already is; no
  document defines an as-of figure.
- The printable statement does not show the figure; no document says whether a
  printed statement should.
- No figure totals a tenant's credit across stays, and v_tenant_balance does
  not subtract open credit (ADR0021 open item, unchanged).
- A negative adjustment after a credit was consumed can still push a bill
  below zero (ADR0021 open item, unchanged); that implied credit is not part of
  this figure, which counts payment credit only.

## Consequences

Contract 1.18.0 (a dedicated PR) adds the two fields in YAML and Zod,
publishes D1 to D3 in wire-rules.md, returns them from
app/rent/tenancy-routes.ts and app/rent/statement-routes.ts so the app suite
stays green, and regenerates the web contract types. The app PR adds
PostgreSQL 16 tests for the figure (credit applied, refunds, transfer, scope)
on both reads. The web PR shows the figure on the stay page and the statement
view, with the role-visibility, page-map, test-case and RTM rows and the
critique evidence. The golden numbers do not change.

Sources: CK's request and delegation of 2026-10-21;
docs/decisions/0021-overpayment-credit-forward.md (D1, D2, open items),
0022-credit-refund-at-move-out.md (D2, D4, D6, D7, open items),
0025-tenancy-transfer.md (D8), 0037-staff-stays-screens.md (D1, D6, D9);
db/migrations/015_credit_forward.sql and 016_credit_refund.sql;
db/verify/001_core.sql; contracts/openapi.yaml (Tenancy, TenancyPage,
Statement) and contracts/wire-rules.md; docs/01-requirements/business-rules.md
(BR-PAY-04, BR-PAY-06, BR-STMT-04); docs/03-architecture/security-privacy.md;
docs/04-ui/role-visibility.md and page-map.md; app/README.md and web/README.md
gaps.

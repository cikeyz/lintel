# ADR0034 - Tenant Payment List and Acknowledgement Receipt

Status: Accepted 2026-10-20 (decided by Hark under delegation from CK
2026-10-20). CK reported that a tenant cannot see the OR number or the payment
method of its own payments and has no printable receipt, and delegated the
rulings to Hark, with the instruction that nothing is invented beyond what
this ADR states: where the requirements, business rules, schema rulings,
applied DDL, the published contract or an accepted ADR already decide a point,
this ADR follows it and names the source; where they are silent, it takes the
narrowest reading and lists the point under Open items. No independent review
is recorded by this ADR.

Supersedes: the ADR0029 open item "The tenant does not see OR numbers or
methods: the payment reads are staff only (D11), and the statement carries
totals, not payments. No document asks for a tenant payment list." ADR0029
D11 is superseded in part: GET /v1/payments admits the tenant role for the
payments of its own bills; GET /v1/history/payments stays staff only. Every
other ADR0029 ruling (format, uniqueness, method list, no edit, null for older
payments, audit, statement names) stays in force.

## Context

What the tenant-facing reads return on main cd2867d (contract 1.10.0):

- GET /v1/statements, GET /v1/statements/{id} and GET /v1/tenants/{id}/statements
  (roles admin, landlord, tenant; scope property_or_self) return Statement:
  bill money totals (billedCentavos, paidCentavos and the credit and balance
  figures), the lines, propertyName and tenantName. Statement carries no
  payment rows, so no transactionReference, officialReceiptNumber or
  paymentMethod (contracts/openapi.yaml, components.schemas.Statement).
- GET /v1/payments and GET /v1/history/payments return Payment, which carries
  officialReceiptNumber and paymentMethod (ADR0029 D11, contract 1.9.0), but
  both are roles admin and landlord, scope property. A tenant there is 403
  FORBIDDEN_ROLE (app/tests/billing-reads.test.ts,
  app/tests/payment-receipt.test.ts).
- docs/04-ui/role-visibility.md: the payment receipt
  (/bills/:billNumber/receipts/:reference) and the payment method and OR
  number are "not shown" to a tenant because the payment reads are staff only.

So the answer to "do the tenant reads already return the two fields" is no:
the fields exist only on staff reads. A web-only change cannot show them.

What the documents say about a tenant and payments:

- docs/03-architecture/security-privacy.md, capability matrix: "Read
  statements/balance: All properties / Granted properties / Own tenancy only";
  personal data row "Money tied to tenant: immutable bill/payment/deposit
  history; scoped statements".
- FR-005: "balance subtracts payments and deposit_apply independently".
  UC-08: the tenant reads its own statement, with "derived totals, line
  rules/inputs, history and next actions". BR-STMT-04: "A tenant reads only
  its own statement ... the scope predicate is in the same SQL as the read."
  BR-AUTH-01: tenant "read own statement only".
- PRD persona 3 (tenant): "read own statement and balance only".
- Contract 1.5.0 (wire-rules.md, Rulings applied in 1.5.0) is the precedent:
  a tenant was admitted to an existing staff read (GET
  /v1/tenancies/{id}/credit-refunds) with scope property_or_self because the
  credit refunds of its own stays are part of its own statement and balance;
  no path, field, schema or Problem code was added.

The payments of a bill are the rows that make up the paidCentavos figure of
the tenant's own statement. Reading them is reading its own balance in
detail, the row the security matrix already grants, and nothing else.

External fact used for D8 (as in ADR0029): under the Ease of Paying Taxes Act
(RA 11976) and BIR Revenue Regulations No. 7-2024, the invoice is the primary
evidence of a sale of services and an official receipt is a supplementary
document (RR 7-2024,
https://bir-cdn.bir.gov.ph/BIR/pdf/RR%20No.7-%202024.pdf; transitory rules
amended by RR 11-2024). A BIR receipt or invoice carries registration data
(the seller's TIN and registered name and address, the authority to print or
the registered system, a serial number range) that Lintel does not hold.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | What is added | (a) A tenant reads the payments recorded on bills of its own tenant record, with the existing Payment shape, so it sees each payment's OR number and method; (b) a tenant payments page in the web listing them; (c) a printable acknowledgement receipt for one payment, for the tenant and, with the same document, for staff. No new field, table, column, path, schema or Problem code. No migration: migration 023 stays unused. The wire change is contract 1.14.0 in its own PR. Requirement trace: FR-003, FR-005 and FR-008 (UC-08, BR-STMT-04); no new requirement ID. | CK's report 2026-10-20; security-privacy.md capability matrix; contract 1.5.0 precedent; AGENTS.md prohibited 2 and 3 |
| D2 | Which read | GET /v1/payments gains the tenant role: roles admin, landlord, tenant; x-property-scope property_or_self; x-requirements FR-003, FR-005, FR-008 (FR-005 and FR-008 added as in 1.5.0). The response stays PaymentPage in creation order, paged as today. No single-payment path is added: the receipt finds its payment in the bill's list (D9), as the staff receipt does. | contract 1.5.0 pattern; AGENTS.md prohibited 2 (no undocumented endpoint) |
| D3 | Tenant scope | A tenant-role account reads only payments whose bill belongs to a tenancy of its own tenant record (tenancy.tenant_id equals the caller's tenant link), and the predicate is in the same SQL as the read. A billId resolves only among the caller's own bills and a tenancyId only among its own tenancies; another tenant's bill or tenancy, an unknown code and a code the caller cannot see are the same 404 with no fields. With no filter the answer is every payment of every stay of the caller, ended stays included. Staff scope is unchanged (admin any property, landlord on a current grant). | BR-STMT-04; BR-AUTH-03; app/rent/statement-routes.ts billScope (the tenant predicate of the statement reads); wire-rules.md 1.5.0 |
| D4 | What the tenant sees | The whole Payment as staff see it: billNumber, transactionReference, amountCentavos, creditForwardedCentavos, currency, paidAt, createdAt, officialReceiptNumber and paymentMethod. Every field is about money the tenant itself paid on its own bill: the reference is the tenant's own transfer or receipt reference (as the payout reference is in 1.5.0), and the credit forwarded already appears on its statement. No recorder, private key or other tenant's row is on the wire. Null fields read "Not recorded" (ADR0029 D10). | ADR0029 D10, D11; security-privacy.md (scoped DTOs, money tied to tenant) |
| D5 | What stays staff only | POST /v1/payments (recording a payment), GET /v1/history/payments (a property-wide history read with propertyCode and date filters) and POST /v1/credit-refunds/{id}/payout keep roles admin and landlord; a tenant there is still 403 FORBIDDEN_ROLE. | BR-AUTH-01 (tenant reads only); contract 1.8.0 roles; ADR0020 D2 history reads |
| D6 | Rate limit | Unchanged. GET /v1/payments has no per-user bucket today (only the all-route IP bucket of NFR-SEC-005), for staff and now for the tenant alike; the statements bucket is not extended to it. | NFR-SEC-005 (no bucket is invented); app/core/rate-limit.ts |
| D7 | The receipt document | The printable receipt for one payment is titled "Acknowledgement receipt" and states under the title: "Acknowledgement of payment received. This is not a BIR official receipt or invoice." It shows the property name, the tenant's name, the amount, the method, the transaction reference, the date received, the bill, stay and cycle codes, the OR number as recorded by staff (labelled "OR number on file", "Not recorded" when null), and the bill's balance when printed. The same document serves staff on /bills/:billNumber/receipts/:reference (its title changes from "Payment receipt"), so staff and tenant never print two different documents for one payment. | ADR0029 Open items (Lintel does not print as or claim to be a BIR invoice or receipt); CK's instruction 2026-10-20 |
| D8 | BIR compliance | Out of scope. Lintel does not issue, number or print BIR official receipts or invoices; it holds no TIN, registered business name or address, authority to print, accreditation, serial range, VAT or withholding data, and no requirement asks for them. The OR number is a fact staff copy from a receipt the landlord issued outside Lintel (ADR0029 D2, D3). A landlord who must issue a BIR receipt or invoice does so outside Lintel. | RR 7-2024 and RR 11-2024 (Context); ADR0029 Open items; AGENTS.md prohibited 1 |
| D9 | Web screens | Tenant: a Payments entry in the tenant navigation opens /payments, a list of the caller's payments (date received, bill, amount, method, OR number and a Receipt link), newest first by paidAt, read from GET /v1/payments; at 375 px each payment is one stacked row with no sideways scroll. The receipt opens at /payments/:billNumber/receipts/:reference outside the app shell behind the tenant role guard, as /statements/:billNumber/print is; it reads GET /v1/payments?billId and GET /v1/statements/{id} (for the names and balance), both server scoped. A4 is the default paper; the 80 mm roll stays available. The statement screens (/statements, /statements/:billNumber and its print view) are not changed by this record. Staff: unchanged except the receipt title and statement (D7). | role-visibility.md (print views outside the shell behind the same session and role guard); page-map.md; lintel-ui-quality |
| D10 | Audit | None. Reads write no audit row, as for every other read. | BR-AUTH-16 (audit of writes) |

## Open items

- No document asks for a tenant payment list in words; D1 reads the security
  matrix row "Read statements/balance: own tenancy only" and FR-005 as
  covering the payments that make up the tenant's own balance. A reviewer who
  reads the matrix more narrowly would revert D2.
- The tenant payments page and the statement screens are not linked to each
  other by this record (the statement screens are being changed by another
  workstream on 2026-10-20). A link from a statement to its payments is a
  later web change.
- No single-payment read exists (D2): the receipt reads the bill's payment
  list and picks the payment by its transactionReference. A bill with more
  than the page limit of payments is read across pages.
- The receipt reads the names and the balance when printed (ADR0029 open
  item on names at read time): a reprint shows current names and the current
  balance of the bill, not the balance right after that payment.
- GET /v1/payments keeps no per-user rate bucket (D6). NFR-SEC-005 gives
  statements 60/min; whether a tenant's payment read should share that bucket
  is not stated.
- BIR compliance is out of scope (D8). If CK or the course wants a document
  that is a BIR invoice or official receipt, that needs registration data and
  a separate decision.
- The tenant sees the transactionReference staff typed (D4). For a cash
  payment staff may have typed an internal note-like reference; ADR0029 D2
  allows any text, and nothing hides it from the tenant.
- Credit refund payouts (ADR0022) and the deposit apply are not payments and
  get no acknowledgement receipt.
- The change log swap rule ("Nothing enters scope without a swap") is not
  applied: the change widens an existing read for an existing role row and
  adds no Must item.

## Consequences

Three PRs follow this record, stacked: the contract PR (contract 1.14.0:
GET /v1/payments roles admin, landlord and tenant, scope property_or_self,
requirements FR-003, FR-005 and FR-008; wire-rules.md "Rulings applied in
1.14.0"; no schema change, so the web contract types do not change); the app
PR (the D3 tenant predicate and filters on real PostgreSQL 16, with tests for
the tenant's own list, the billId and tenancyId filters, another tenant's
codes as 404, the null fields of older payments, and the staff-only routes
still 403); and the web PR (the tenant payments page, the tenant receipt
route, the acknowledgement title and BIR statement on the shared receipt, the
print stylesheet, and the critique at 1280, 1024 and 375). No migration; the
golden numbers and the fixtures in db/seeds do not change.

Sources: CK's report and delegation (2026-10-20); contracts/openapi.yaml
1.10.0 (Payment, PaymentPage, Statement, GET /v1/payments, GET
/v1/history/payments, the statement reads); contracts/routes.json;
contracts/wire-rules.md (Rulings applied in 1.5.0 and 1.9.0);
docs/01-requirements/prd.md (persona 3, FR-003, FR-005, FR-008);
docs/01-requirements/business-rules.md (BR-STMT-04, BR-AUTH-01, BR-AUTH-03,
BR-AUTH-16); docs/01-requirements/use-cases.md (UC-08);
docs/01-requirements/nfr.md (NFR-SEC-005);
docs/03-architecture/security-privacy.md (capability matrix, personal data);
docs/04-ui/role-visibility.md; docs/04-ui/page-map.md; docs/decisions/0029;
app/rent/billing-routes.ts and app/rent/statement-routes.ts;
app/core/rate-limit.ts; BIR RR 7-2024 and RR 11-2024 (external, D8).

# ADR0029 - Payment Receipt Number, Payment Method and Statement Names

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK
2026-10-19). CK approved two additions so that printed bills and receipts
read correctly at the defense: (A) a payment records an official receipt (OR)
number and a payment method, and (B) a statement shows the property name and
the tenant's name. CK delegated the open rulings to Hark, with the instruction
that nothing is invented beyond what this ADR states: where the requirements,
business rules, schema rulings, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the source;
where they are silent, it takes the narrowest reading and lists the point
under Open items. No independent review is recorded by this ADR.

Supersedes: nothing. Every earlier ruling on payments (ADR0020 D5, ADR0021)
and statements (ADR0020 D4, ADR0022) stays in force.

## Context

What the documents already say:

- FR-003: "multiple payments per bill; carried balances; transaction
  reference unique". BR-PAY-01: payments are append-only, amount > 0.
  BR-PAY-02: "transaction_reference is UNIQUE and acts as the payment
  endpoint idempotency key; a duplicate reference is rejected." UC-03:
  "An in-scope bill exists, amount is positive and transaction_reference is
  unique." Migration 004: payment (payment_id, bill_id, amount,
  transaction_reference UNIQUE, paid_at, created_at); the money guards refuse
  any UPDATE or DELETE of a payment (constraints-index.md, "posted
  bill/item/allocation/payment immutability").
- Contract 1.8.0: CreatePayment {billNumber, transactionReference,
  amountCentavos, currency}; Payment {billNumber, transactionReference,
  amountCentavos, creditForwardedCentavos, currency, paidAt, createdAt};
  POST /v1/payments answers 409 DUPLICATE_RESOURCE naming transactionReference
  for a taken reference (1.1.0) and resultId is the transactionReference.
  GET /v1/payments and GET /v1/history/payments are staff only.
- FR-005 and UC-08: a statement is one bill with its lines, derived totals
  and status; BR-STMT-04: "A tenant reads only its own statement; a landlord
  reads in-scope properties; an admin reads any; the scope predicate is in
  the same SQL as the read." Statement (contract 1.8.0) carries billNumber,
  cycleCode, tenancyCode and money; it carries no name.
- property.property_name (migration 002, NOT NULL) and tenant.full_name
  (migration 003, NOT NULL) exist. security-privacy.md lists "Tenant
  name/contact" with purpose "tenant, occupancy and billing identity",
  "scoped DTOs".
- docs/04-ui/role-visibility.md: the printable statement is staff on
  /bills/:billNumber/print and the tenant on own statements at
  /statements/:billNumber/print; the payment receipt is staff only.

What the documents do not say: no requirement, business rule, use case, NFR,
schema ruling, data dictionary row or contract field mentions an official
receipt, a receipt number, BIR, or a payment method (searched
docs/01-requirements, docs/02-data, contracts and docs/decisions on
2026-10-19; the only mentions of GCash, Maya and BIR records are the branding
market survey in docs/reference/planning-snapshot/branding/01-landscape.md,
which is an input, not a requirement). The statement name fields are likewise
not specified. Every ruling below is therefore a choice, grounded where a
source exists.

External fact used for D3: under the Ease of Paying Taxes Act (RA 11976) and
BIR Revenue Regulations No. 7-2024, the invoice is the primary evidence of a
sale of goods or services; a taxpayer "may issue Official Receipt, Collection
Receipt or Payment Receipt as supplementary document showing proof of
payment" (RR 7-2024, https://bir-cdn.bir.gov.ph/BIR/pdf/RR%20No.7-%202024.pdf;
transitory rules amended by RR 11-2024). Lintel makes no tax-compliance
claim; this fact only explains why the number is not forced.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | What is added | Two payment facts (an OR number and a payment method) and two statement facts (the property name and the tenant's name). Requirement trace: FR-003 and UC-03 for the payment facts, FR-005, UC-08 and BR-STMT-04 for the statement facts; no new requirement ID. The schema change is migration 019 and the wire change is contract 1.9.0, each in its own PR. | CK's request 2026-10-19; AGENTS.md prohibited 2 and 3 (fields are written in the data dictionary and contract first, in a dedicated PR) |
| D2 | Transaction reference is unchanged | transactionReference stays required, unique across all payments, the idempotency anchor, the MutationResult resultId and the receipt link key. The OR number is a separate fact: the number of the receipt document the landlord issues, not the reference of the transfer. Staff may enter the same text in both (for a cash payment the receipt is often the only reference); nothing refuses that. | FR-003, BR-PAY-02, UC-03; contract 1.1.0 and 1.3.0 payment rulings |
| D3 | OR number required or optional | Optional. CreatePayment.officialReceiptNumber may be absent or null; when absent nothing is stored. A required number would force staff to type a number for a payment for which no receipt was issued (the receipt is a supplementary document the landlord may issue, RR 7-2024), which would put invented values into an append-only money table. | RR 7-2024 (see Context); AGENTS.md prohibited 1 (no invented values); BR-PAY-01 (append-only) |
| D4 | OR number format and length | 1 to 20 characters: uppercase letters A to Z, digits 0 to 9 and hyphens, starting with a letter or a digit (pattern `^[0-9A-Z][0-9A-Z-]{0,19}$`). It is stored as text, exactly as sent, so leading zeros are kept (0001234 and 1234 are different numbers). A value outside the pattern, including lowercase letters, spaces and an empty string, is 400 INVALID_INPUT on officialReceiptNumber from the contract body guard; there is no 422 for the number, because every malformed body in this contract is a wire-shape 400. The web form trims the entry and turns letters to uppercase before it sends. The database repeats the pattern as a CHECK. | wire-rules.md (body 400 before any domain answer); the transactionReference and code precedents (text, exact match); the length bound is a choice (Open items) |
| D5 | OR number uniqueness | Unique per property among the payments that carry a number: a number already recorded on a payment of any bill of the same property (through bill, tenancy and space, the scope leg) is 409 DUPLICATE_RESOURCE naming officialReceiptNumber, detail "A payment with this OR number is already recorded for this property." The same number at two different properties is allowed: OR series are issued per business, and two landlords on one Lintel install may both have receipt 0001. Global uniqueness would refuse that; the schema has no issuer or landlord entity to scope by, so the property, the narrowest issuer-like scope the schema models, is the scope. Migration 019 enforces it with a BEFORE INSERT trigger on payment that takes a transaction advisory lock on (property, number), so two concurrent payments with one number at one property answer one 201 and one 409, and raises SQLSTATE 23505 (unique_violation) with the name uq_payment_official_receipt_property, which the route maps to the same 409. The property is not copied onto payment (it stays derived through the bill, BR-OCC-01 style), so the rule is a trigger and not a table constraint. | wire-rules.md 1.1.0 (a create that collides with a unique business key is 409 DUPLICATE_RESOURCE naming the field); BR-AUTH-03 scope leg; constraints-index.md section 4 (cross-row predicates run inside transactions, not a fake CHECK) |
| D6 | Order of answers on POST /v1/payments | Unchanged up to the bill lock: payments bucket 429, role 403, Origin and CSRF 403, body 400 (now including paymentMethod and officialReceiptNumber), Idempotency-Key 400, bill under scope 404, bill row lock. Then a taken transactionReference 409, then a taken OR number at the bill's property 409, then the insert. A refusal writes nothing (no payment, credit, audit row or replay record). A same-key, same-body replay is 200 DUPLICATE_IGNORED; the same key with another OR number or method is 422 KEY_REUSE (the digest covers the whole body). | ADR0020 D5 and ADR0021 order; wire-rules.md; SR-27 |
| D7 | Payment method | Required on every new payment. A closed list: cash, gcash, maya, bank_transfer, check, other (display labels Cash, GCash, Maya, Bank transfer, Check, Other). A closed list, not free text, because the method is printed on receipts and read back on lists, so one spelling per method is needed; the database repeats the list as a CHECK. The four named rails are the common ways rent is paid in the Philippine boarding market the project surveyed (cash, the GCash and Maya wallets, a bank transfer and a check); other covers the rest (a card, another wallet, a remittance centre) without a free-text detail, and the transactionReference still identifies the transfer. Adding a value later is an additive contract change (a new enum value with a fallback). The method is required because, unlike the receipt, every payment has a method staff can see when they record it; the route never guesses one. | CONTRIBUTING.md section 6 (new enum values with a fallback are additive); branding landscape survey (GCash, Maya as local rails; input only); D3 reasoning |
| D8 | Storage | Migration 019 adds payment.official_receipt_number text NULL and payment.payment_method text NULL with CHECKs ck_payment_official_receipt_number (NULL or the D4 pattern) and ck_payment_method (NULL or the D7 list), plus the D5 trigger and an index on official_receipt_number. Both columns stay nullable so every existing row stays valid and the fixture seeds (001 to 004, which insert payments in SQL) apply unchanged; the route always writes a method. No backfill. | AGENTS.md prohibited 4 (a fix to shipped DDL is a new migration); db/seeds unchanged (golden numbers) |
| D9 | No edit after the fact | No route edits the OR number or the method, and none is added: payment rows are immutable (migration 004 money guards refuse UPDATE). A wrong OR number or method recorded through the route stays as recorded; the correction path is an open item. | BR-PAY-01 (append-only); constraints-index.md payment immutability |
| D10 | Payments recorded before migration 019 | officialReceiptNumber and paymentMethod read null. The web shows "Not recorded" for each. A payment recorded after 019 with no OR number also reads null and shows the same. Nothing is inferred from the transactionReference (a reference that looks like OR-0001 is not copied into the number). | D3; AGENTS.md prohibited 1 |
| D11 | Payment reads | Payment gains officialReceiptNumber (string or null) and paymentMethod (one of the D7 values or null), both always present. They are returned on GET /v1/payments and GET /v1/history/payments, which stay staff only (admin any property, landlord on a current grant). A tenant still reads no payment list. | contract 1.8.0 roles for the payment reads; BR-STMT-04 |
| D12 | Audit | PAYMENT_CREATE after gains officialReceiptNumber (the number or null) and paymentMethod. | BR-AUTH-16; the existing PAYMENT_CREATE row (app/README.md) |
| D13 | Statement names | Statement gains propertyName (property.property_name of the bill's stay space, through the scope leg) and tenantName (tenant.full_name of the bill's tenancy), both always present and non-empty, on every read that returns a Statement: GET /v1/statements, /v1/statements/{id}, /v1/tenants/{id}/statements, /v1/bills, /v1/bills/{id} and /v1/history/billing. The names are read when the statement is read; they are not copied onto the bill. No other personal field is added: no tenant contact, no address, and no other tenant's name (utility lines keep their codes and inputs only). | FR-005, UC-08; security-privacy.md (tenant name for billing identity, scoped DTOs, minimal personal data) |
| D14 | Who sees the names | The existing statement scope decides it, unchanged: a tenant reads only bills of its own tenant record, so a tenant sees its own name and the property of its own stay, never another tenant's statement (404); a landlord reads statements of granted properties; an admin reads any. Staff can already read tenant names through the tenant reads (SR-33), so the name adds no new viewer. The printed statement shows both names for staff and tenant; the staff payment receipt shows both (it reads the bill). | BR-STMT-04; role-visibility.md; app/README.md statement scope |
| D15 | Rate limit | Unchanged: the payments bucket and the statements bucket. | NFR-SEC-005 |

## Open items

- The OR number is optional (D3). No document says whether a property must
  issue a receipt for every payment; a landlord who must can only be reminded
  by the form, not refused.
- RR 7-2024 makes the invoice the primary BIR document and the OR a
  supplementary proof of payment. Lintel records the number staff enter; it
  does not issue, print as, or claim to be a BIR invoice or receipt, and it
  holds no ATP or serial-range data. A field for an invoice number, if ever
  wanted, is a separate decision.
- The 20-character length and the uppercase-letter, digit and hyphen pattern
  (D4) are a choice; no document fixes a receipt number format. A number with
  a slash or a space cannot be entered.
- Uniqueness is per property (D5). A landlord whose one receipt series covers
  two properties is not protected against reusing a number across them; the
  schema has no issuer entity to scope by.
- The method list is closed (D7). other has no free-text detail; a later
  value (for example card) needs a contract minor version.
- No correction path (D9): payments are immutable and there is no payment
  reversal route, so a wrong OR number or method cannot be fixed in the app.
- Payments recorded before migration 019, and the payments in the fixture
  seeds, have no OR number or method (D10); nothing backfills them.
- The tenant does not see OR numbers or methods: the payment reads are staff
  only (D11), and the statement carries totals, not payments. No document asks
  for a tenant payment list.
- Names are read at statement read time (D13): a reprint after a tenant's
  name or the property name changes shows the new name. No document says
  whether a statement should keep the name as issued.
- The statement does not show the property address or the space (unit, room
  or bed); CK asked for the property name and the tenant's name only.
- Credit refund payouts (ADR0022) keep their transactionReference only; no
  OR number or method is recorded for money paid back to a tenant.
- The deposit apply (deposit_settlement, kind deposit_apply) is not a payment
  row and gets neither field.
- The change log swap rule ("Nothing enters scope without a swap") is not
  applied: CK approved the addition, and no Must item is swapped out.

## Consequences

Three PRs follow this record, stacked: the contract and schema PR (contract
1.9.0: CreatePayment gains the optional officialReceiptNumber and the required
paymentMethod, Payment gains both as nullable fields, Statement gains
propertyName and tenantName; migration 019; the data dictionary, constraint
catalog, ERD and Drizzle mirror; the regenerated web contract types); the app
PR (D4 to D6, D11 to D14 on real PostgreSQL 16 with tests for each 201, 400,
409, the concurrent OR pair, the replay, the null reads of older payments and
the statement names under each role's scope; the demo seed records ORs and
methods through the route); and the web PR (the record-payment dialog, the
payment lists, the statement and print views). The golden numbers and the
fixtures in db/seeds do not change.

Sources: CK's request and delegation (2026-10-19); contracts/openapi.yaml
1.8.0 (CreatePayment, Payment, Statement, POST /v1/payments, the payment and
statement reads); contracts/wire-rules.md; docs/01-requirements/prd.md
(FR-003, FR-005); docs/01-requirements/business-rules.md (BR-PAY-01,
BR-PAY-02, BR-STMT-04, BR-AUTH-16); docs/01-requirements/use-cases.md (UC-03,
UC-08); docs/01-requirements/nfr.md (NFR-SEC-005);
docs/02-data/data-dictionary.md (T14 payment); docs/02-data/constraints-index.md;
db/migrations/002_spaces.sql, 003_tenancy.sql and 004_billing.sql;
docs/03-architecture/security-privacy.md (personal data);
docs/04-ui/role-visibility.md; docs/decisions/0020, 0021 and 0022;
app/README.md; BIR RR 7-2024 and RR 11-2024 (external, D3 and Open items).

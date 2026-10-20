# ADR0033 - Property Address and Stay Space on a Statement

Status: Accepted 2026-10-20 (decided by Hark under delegation from CK
2026-10-20). CK asked that a printed statement identify the place it bills:
ADR0029 added the property name and the tenant's name, and this record adds
the property address and the unit, room and bed the bill covers. CK delegated
the open rulings to Hark, with the instruction that nothing is invented beyond
what this ADR states: where the requirements, business rules, schema rulings,
applied DDL, the published contract or an accepted ADR already decide a point,
this ADR follows it and names the source; where they are silent, it takes the
narrowest reading and lists the point under Open items. No independent review
is recorded by this ADR.

Supersedes: nothing. ADR0029 D13 and D14 stay in force; this record closes
the ADR0029 open item "The statement does not show the property address or
the space (unit, room or bed)".

## Context

What the documents already say:

- FR-005 and UC-08: a statement is one bill with its lines, derived totals
  and status, read inside scoped SQL. BR-STMT-04: "A tenant reads only its own
  statement; a landlord reads in-scope properties; an admin reads any; the
  scope predicate is in the same SQL as the read." BR-STMT-05: bill numbers
  and visible codes (BILL-..., U-1205, TEN-1205-03) are display labels, never
  authorization inputs.
- Migration 002 already stores everything needed: property.address_line and
  property.city (both text NOT NULL), rental_unit.unit_code, room.room_code
  and room.room_label (NOT NULL), bed_space.space_code and
  bed_space.space_label (NOT NULL). data-dictionary.md T01 describes
  address_line as the street address. No column is missing, so no migration
  is needed.
- Migration 003: a tenancy holds exactly one space leg (ck_tenancy_one_level:
  num_nonnulls(unit_id, room_id, bed_space_id) = 1). A bill belongs to one
  tenancy (bill.tenancy_id). The statement read already joins the tenancy's
  space ancestry (TENANCY_SPACE in app/rent/tenancy-routes.ts: bed, room of
  the room or bed leg, unit, property) to reach the property for scope and
  for propertyName.
- ADR0025 D2: a transfer never changes a tenancy's space; it ends the old
  stay and opens a new tenancy row. guard_tenancy refuses any change of the
  space columns. So the bill's tenancy names exactly one space for the whole
  life of the bill: a final bill of a transferred stay names the old space,
  and the new stay's bills name the new one.
- The contract already names the three grains with the discriminated `space`
  shape (kind unit with unitCode, kind room with roomCode, kind bed with
  spaceCode) on tenancy writes and reads, and the property address as
  addressLine and city on Property.
- ADR0029 D13 added propertyName and tenantName, read at statement read time,
  and said "No other personal field is added: no tenant contact, no address".
  That sentence refers to the tenant's personal data; the property address
  is not personal data (security-privacy.md lists tenant name and contact as
  the personal data; the property is the landlord's business premises).
- docs/04-ui/role-visibility.md: the statement is shown to staff on
  /bills/:billNumber, to the tenant on /statements/:billNumber, and printed on
  /bills/:billNumber/print and /statements/:billNumber/print.

What the documents do not say: no requirement, business rule, use case or
contract field says which place details a statement shows. Every ruling below
is a choice, grounded where a source exists.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | What is added | Two property facts (the street address and the city) and the space of the bill's stay (unit, and room and bed where the stay has them). Requirement trace: FR-005, UC-08 and BR-STMT-04; no new requirement ID. The wire change is contract 1.13.0 in its own PR. | CK's request 2026-10-20; AGENTS.md prohibited 2 and 3 |
| D2 | No migration | Migration 022 is not used. property.address_line, property.city, room.room_label and bed_space.space_label exist and are NOT NULL; nothing is copied onto bill. The demo seed already gives each demo property a fictional address and city and each room and bed a label; the four fixture seeds keep their synthetic values. The golden numbers do not change. | db/migrations/002_spaces.sql; app/demo/seed-demo.ts; db/seeds |
| D3 | Address fields | Statement gains propertyAddressLine (property.address_line) and propertyCity (property.city), both required, non-empty strings, for the property reached through the bill's tenancy and its space (the same join that gives propertyName). | Property.addressLine and Property.city (contract 1.0.0 naming); ADR0029 D13 (same leg) |
| D4 | Which space | The space of the bill's tenancy, which is the stay the bill covers. It is never the tenant's current stay and never another tenancy: a final bill of a transferred stay names the old space (ADR0025 D2). | migration 003 (one leg per tenancy); ADR0025 D2 |
| D5 | Space shape | Statement gains stay, an object discriminated by kind, matching the grain of the tenancy's leg: kind unit {unitCode}; kind room {unitCode, roomCode, roomLabel}; kind bed {unitCode, roomCode, roomLabel, spaceCode, spaceLabel}. Every field is required within its kind; no field is null. The codes are the public codes (BR-STMT-05: display labels, never authorization inputs); the labels are the stored room_label and space_label so the paper reads like the place ("Bedroom 1 (4-share, AC)", "Bed 2"). A unit has no label column, so the unit is shown by its code. The name stay is used because space is already the contract's request shape with one code per grain. | contract space union (kind, unitCode, roomCode, spaceCode); migration 002 columns; BR-STMT-05 |
| D6 | Read time | The address, codes and labels are read when the statement is read, as ADR0029 D13 reads the names; they are not copied onto bill. A reprint after the property address or a room or bed label changes shows the new value. | ADR0029 D13 precedent; AGENTS.md prohibited 2 (no undocumented copy column) |
| D7 | Every Statement read | All six reads that return Statement carry the fields: GET /v1/statements, /v1/statements/{id}, /v1/tenants/{id}/statements, /v1/bills, /v1/bills/{id} and /v1/history/billing. | ADR0029 D13 (same list) |
| D8 | Who sees them | The existing statement scope decides it, unchanged (BR-STMT-04): a tenant reads only bills of its own tenant record, so it sees the address and space of its own stays and never another tenant's (404); a landlord reads bills of granted properties; an admin reads any. Staff can already read a property's address (GET /v1/properties) and a tenancy's space (GET /v1/tenancies); a tenant learns only the address and space of the place it stays in. Utility lines keep their codes and inputs only; no other tenancy's space is added. No query filter, sort or Problem code is added. | BR-STMT-04; security-privacy.md (scoped DTOs, minimal personal data) |
| D9 | Screens | The staff bill page (/bills/:billNumber), the tenant statement page (/statements/:billNumber) and both printable statements show the address (address line, then city) and the space (unit, room label and bed label, with the codes beside them for staff). The statement list and the payment receipt are not changed. | role-visibility.md; ADR0029 D14 screens |
| D10 | Rate limit | Unchanged: the statements bucket. | NFR-SEC-005 |

## Open items

- The address is read at statement read time (D6): a reprint after the
  property moves or a room is relabelled shows the new value. No document says
  whether a statement should keep the place as issued; this matches the open
  item on names in ADR0029.
- A unit has no label column (D5), so a whole-unit stay is shown by its unit
  code. A unit label would need a migration and a separate decision.
- The address is one line and a city (migration 002); there is no barangay,
  province or postal code column, so the printed address is only as complete
  as staff typed address_line.
- The payment receipt (ADR0029) is not changed: it names the property but not
  its address or the space. No document asks for either on the receipt.
- The statement list (/statements, /bills) does not show the space; the
  detail and print views do.
- Migration 022 and its demo-seed values are not used (D2). Its number stays
  unused.
- The change log swap rule ("Nothing enters scope without a swap") is not
  applied: CK asked for the addition, and no Must item is swapped out.

## Consequences

Three PRs follow this record, stacked: the contract PR (contract 1.13.0:
Statement gains the required propertyAddressLine, propertyCity and stay;
wire-rules.md, the API reference, field mapping and the regenerated web
contract types; the statement read fills the fields in the same PR so every
response matches 1.13.0); the app PR (D3 to D8 on real PostgreSQL 16, with
tests for each grain, a transferred stay's final bill, a relabel read at read
time and each role's scope); and the web PR (the staff and tenant statement
pages and both printable statements). No migration; the golden numbers and
the fixtures in db/seeds do not change.

Sources: CK's request and delegation (2026-10-20); contracts/openapi.yaml
1.10.0 (Statement, Property, the space union); contracts/wire-rules.md;
docs/01-requirements/prd.md (FR-005); docs/01-requirements/business-rules.md
(BR-STMT-04, BR-STMT-05); docs/01-requirements/use-cases.md (UC-08);
docs/01-requirements/nfr.md (NFR-SEC-005); docs/02-data/data-dictionary.md
(T01 to T04, T07); db/migrations/002_spaces.sql and 003_tenancy.sql;
docs/03-architecture/security-privacy.md (personal data);
docs/04-ui/role-visibility.md; docs/decisions/0025 and 0029;
app/rent/statement-routes.ts and app/rent/tenancy-routes.ts (TENANCY_SPACE);
app/demo/seed-demo.ts.

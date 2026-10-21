# ADR0037 - Staff Stays List and Stay Detail

Status: Accepted 2026-10-21 (decided by Hark under delegation from CK
2026-10-21). CK asked for a staff Stays screen in web/: a list of stays
(tenancies) filterable by property and by current or ended status, and a stay
page that links to the stay's bills, its deposit page, its inspections and its
transfer. CK delegated the open rulings to Hark, with the instruction that no
business rule is invented: where the requirements, business rules, schema
rulings, applied DDL, the published contract or an accepted ADR already decide
a point, this ADR follows it and names the source; where they are silent, it
takes the narrowest reading and lists the point under Open items. No
independent review is recorded by this ADR.

Supersedes: nothing. Closes the web/README.md gap "No tenancy list or stay
screen exists in web/, so the deposit page is reached from a bill".

## Context

What the documents and the contract already say:

- FR-002: a tenancy assigns a tenant to a unit, room or bed space with a
  move-in date, rate, deposit and status; a transfer closes the old row and
  opens a new one. The glossary: a tenancy is "one stay at exactly one space
  level; a transfer closes one stay and creates another atomically".
- Contract 1.15.0 already publishes `GET /v1/tenancies` (TenancyQuery:
  propertyCode, status active, ended or cancelled, unitCode, tenantId; page
  and limit) and `GET /v1/tenancies/{id}`, roles admin and landlord, scope
  property, requirement FR-002. app/rent/tenancy-routes.ts implements both:
  the staff predicate runs on the property of the stay's one space leg in the
  same statement, and an unknown or out-of-scope code is the same 404.
- A Tenancy carries tenancyCode, tenantCode, rateCode, space (unit, room or
  bed by grain), moveIn, moveOut (null when open-ended), expectedMoveOut,
  depositAmountCentavos, currency, status and createdAt. It does not carry the
  property, the tenant's name, or the other stay of a transfer.
- The tenant's name is already readable by the same roles on
  `GET /v1/tenants/{id}` and `GET /v1/tenants` (Tenant.fullName). SR-33:
  staff read a tenant when its registration property or a linked tenancy's
  property is in their grants, so every tenant of a stay a caller can read is
  a tenant that caller can read. security-privacy.md lists tenant name and
  contact as personal data carried in scoped DTOs; ADR0029 D13 already adds
  tenantName to Statement on the same reasoning.
- ADR0025 D3 to D5 (migration 018): a transfer writes exactly one
  transfer_out history row on the old tenancy and one transfer_in row on the
  new one, in one transaction; the pair is not stored, it is the two rows that
  share recorded_at, belong to tenancies of one tenant, and the old stay's
  upper bound equals the new stay's lower bound. A deferred trigger refuses
  either leg alone at commit. ADR0025 D9: a transfer stays inside one
  property. ADR0025 D17: the 004_transfer seed predates the ruling and still
  records move_out/assign.
- Reads the stay page needs already exist: `GET /v1/bills?tenancyId`
  (BillQuery), `GET /v1/inspections?tenancyCode` (CareQuery), and the deposit
  page `/stays/:tenancyCode/deposit` with its reads.
- docs/04-ui/role-visibility.md: tenant pages are own statements, payments and
  reports; staff operational pages are landlord-scoped and admin. The deposit
  page row already reads "any stay / stays of granted properties / not shown".

What is missing: a list row cannot name the property (needed when the list
shows every property) or the tenant without a second read per row, and no
read says which stay a transfer came from or went to. Deriving the transfer
pair in the browser would mean reading the stay's history, every stay of the
tenant and each candidate's history, and repeating the ADR0025 D5 pairing rule
in page code; the server already holds the rule and the data.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Screens | Two staff screens: `/stays` (the list) and `/stays/:tenancyCode` (the stay). Admin sees any stay, landlord the stays of granted properties, tenant neither (the route answers "Not available", as the other staff routes do). Both are read-only: no assign, close or transfer control is added (none was asked for, and those writes have their own flows). | role-visibility.md; FR-002; security-privacy.md (scope in SQL, hiding a link is not authorization) |
| D2 | List filters | The list uses the published `GET /v1/tenancies` filters unchanged: propertyCode (a property choice with "All properties", as on /inspections) and status. "Current" sends status=active, "Ended" sends status=ended, "All" sends no status. No query parameter is added. A cancelled tenancy (allowed by ck_tenancy_status; no route writes it) is listed only under All, labelled Cancelled. "Current" is the stored status, not a date test: an active stay whose move-in is after today is listed under Current with its move-in date. | contracts/openapi.yaml TenancyQuery; migration 003 ck_tenancy_status; ADR0035 (current stays keep their existing predicate) |
| D3 | New Tenancy fields (contract 1.17.0) | Tenancy, on `GET /v1/tenancies/{id}` and in every `GET /v1/tenancies` item, gains four required fields: `propertyCode` (the property of the stay's one space leg, the property the scope predicate already uses), `tenantName` (tenant.full_name, the value Tenant.fullName already gives the same roles), `transferredFromTenancyCode` and `transferredToTenancyCode` (both nullable; D4). No path, query parameter, role, scope or Problem code changes; no other personal field (no contact phone or email) is added. | AGENTS.md prohibited 2 (contract first, same PR as the docs); SR-33; ADR0029 D13 precedent; BR-OCC-01 |
| D4 | Transfer pair | `transferredToTenancyCode` of stay A is the code of stay B when A has a transfer_out row, B has a transfer_in row with the same recorded_at, B belongs to A's tenant, and the upper bound of A's stay equals the lower bound of B's stay; `transferredFromTenancyCode` of B is A by the same test. Otherwise both are null. This is exactly the ADR0025 D5 pairing; nothing is stored. A stay closed by the close route and a later assign on the same day are not a pair (move_out and assign rows, not transfer rows). | ADR0025 D3, D4, D5; migration 018 pairing trigger; BR-OCC-10; BR-OCC-11 |
| D5 | Scope of the other stay | The other stay's code is returned only when its property is the stay's property. ADR0025 D9 keeps every transfer inside one property, so the scope that admits a stay admits its counterpart and the check never hides a real pair; it only guarantees that no code from a property outside the caller's grants reaches the wire. | ADR0025 D9; security-privacy.md (same 404, no out-of-scope data) |
| D6 | Stay page content | The stay page shows the Tenancy fields in words (tenant name with code, property, space, rate, move-in, move-out or expected move-out, deposit amount, status), then the stay's bills from `GET /v1/bills?tenancyId` (each linking to `/bills/:billNumber`), its inspections from `GET /v1/inspections?tenancyCode` (each linking to `/inspections/:inspectionCode`), a link to `/stays/:tenancyCode/deposit`, and, when D4 gives one, a link to the stay it was transferred from or to. Nothing else is computed in the page: no balance, no occupancy count, no history timeline. | FR-002, FR-005, FR-007, FR-012; ADR0025; existing BillQuery and CareQuery |
| D7 | Order and paging | The list keeps the route's order (created_at, then key) and reads every page, as the other staff lists do. | app/README.md Link header and paging; web/README.md |
| D8 | Navigation | A Stays entry is added to the staff navigation and owns `/stays`, so the deposit page (`/stays/:tenancyCode/deposit`) sits under Stays instead of Bills. | role-visibility.md; web/src/shell/nav.ts |
| D9 | No migration | Every value comes from existing columns: property.property_code (migration 002), tenant.full_name (002), tenancy.stay and tenant_id (003), occupancy_history.event and recorded_at (004, transfer events of 018). Migration 024 is not used. | db/migrations 002, 003, 004, 018 |

## Open items (recorded, not invented)

- The 004_transfer seed still records its transfer as move_out/assign
  (ADR0025 D17), so its two stays show no transfer link. The evidence for the
  link comes from a transfer posted through `POST /v1/tenancies/{id}/transfer`
  in the screenshot fixtures.
- TenancyQuery has no tenant-name or space search; the list is narrowed by
  property and status only.
- No tenant-facing stay screen exists; a tenant's own stays are visible only
  through its statements and payments.
- Assign, close and transfer have no web screen; the stay page does not offer
  them.
- The stay page does not show occupancy history (`GET /v1/tenancies/{id}/history`)
  or credit refunds; neither was asked for.

## Consequences

Contract 1.17.0 (a dedicated PR) adds the four fields to Tenancy in YAML and
Zod, publishes D2 to D5 in wire-rules.md and adds the fields to the route so
the app suite stays green; the web contract types are regenerated. The app PR
adds PostgreSQL 16 tests for the fields, the pair, the scope rule and the
filters. The web PR adds the two screens, the navigation entry, the
role-visibility and page-map rows, the test-case and RTM rows and the critique
evidence. The golden numbers do not change.

Sources: CK's delegation; contracts/openapi.yaml (GET /v1/tenancies,
GET /v1/tenancies/{id}, TenancyQuery, Tenancy, Tenant, BillQuery, CareQuery);
contracts/wire-rules.md; app/rent/tenancy-routes.ts; app/README.md;
docs/01-requirements/prd.md (FR-002, FR-005, FR-007, FR-012);
docs/01-requirements/glossary.md; docs/01-requirements/business-rules.md
(BR-OCC-01, BR-OCC-10, BR-OCC-11); docs/02-data/schema-rulings.md (SR-33);
docs/03-architecture/security-privacy.md; docs/04-ui/role-visibility.md;
docs/decisions/0025, 0029 and 0035; db/migrations 002, 003, 004 and 018;
web/README.md.

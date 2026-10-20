# Tenant payment list and acknowledgement receipt (ADR0034) - evidence

Date: 2026-10-20. Decided by Hark under delegation from CK (ADR0034). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; the local CI comment on each PR head is the record of the CI run.

## Contract 1.14.0

Finding: on main cd2867d the tenant-facing reads (`GET /v1/statements`,
`/v1/statements/{id}`, `/v1/tenants/{id}/statements`) return Statement, which
has no payment rows, so no `officialReceiptNumber` or `paymentMethod`. Both
fields exist only on Payment, and both payment reads were admin and landlord
only. A web-only change could not show them.

Change: `GET /v1/payments` admits the tenant role with scope
property_or_self and requirements FR-003, FR-005, FR-008 (contracts/routes.json,
regenerated contracts/openapi.yaml and endpoint-inventory.md);
wire-rules.md "Rulings applied in 1.14.0". No path, field, schema or Problem
code changes, so the web contract types are unchanged. No migration.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | TC-NFR-API-001-CONTRACT-14 and TC-FR-003-CONTRACT-03 fail against the 1.10.0 YAML and wire rules (version 1.10.0; roles admin, landlord) |
| [contract-green.txt](contract-green.txt) | the whole contract suite on the PR head: 42 of 42 pass |
| [contract-check.txt](contract-check.txt) | `npm --prefix contracts run check`: no errors, 150 schemas |

Interim app behaviour in the contract PR: the route still filters rows with
the staff predicate, so a tenant reads an empty page and a named bill or stay
is 404 (app/tests/billing-reads.test.ts and payment-receipt.test.ts carry that
interim expectation); the tenant predicate follows in the app PR.

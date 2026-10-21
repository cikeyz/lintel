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
| [contract-red-before.txt](contract-red-before.txt) | TC-NFR-API-001-CONTRACT-17 and TC-FR-003-CONTRACT-03 fail against the 1.10.0 YAML and wire rules (version 1.10.0; roles admin, landlord) |
| [contract-green.txt](contract-green.txt) | the whole contract suite on the PR head: 42 of 42 pass |
| [contract-check.txt](contract-check.txt) | `npm --prefix contracts run check`: no errors, 150 schemas |

Interim app behaviour in the contract PR: the route still filters rows with
the staff predicate, so a tenant reads an empty page and a named bill or stay
is 404 (app/tests/billing-reads.test.ts and payment-receipt.test.ts carry that
interim expectation); the tenant predicate follows in the app PR.

## App: the tenant payment predicate

Change: `GET /v1/payments` in app/rent/billing-routes.ts builds one
visibility predicate, `paymentScope(actor)`: staff through the bill's
property under current grants (unchanged), a tenant-role account through
`t.tenant_id` of its own tenant record (`FALSE` when the account has none).
The same predicate resolves the `billId` and `tenancyId` filters and filters
the rows, in the same SQL as the read (ADR0034 D3). Nothing else changes: no
new field, no audit row for the read (D10), the rate limit is unchanged (D6).

Tests (app/tests/tenant-payments.test.ts, on real PostgreSQL 16 with the
001_core1205 seed): TC-FR-003-APP-38 (a tenant reads every payment of its
own stays, ended stays included, never another tenant's), TC-FR-003-APP-39
(`billId` and `tenancyId` resolve only among its own bills and stays; another
tenant's, another property's and an unknown code are the same 404) and
TC-FR-008-APP-40 (`POST /v1/payments` and `GET /v1/history/payments` still
answer a tenant 403 and write nothing; the staff read is unchanged). The
interim expectations of the contract PR in billing-reads.test.ts
(TC-FR-003-APP-02) and payment-receipt.test.ts (TC-FR-003-APP-33) now expect
the tenant's own rows and the 404 of another tenant's bill.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | the three payment read files of this PR against app/rent/billing-routes.ts of the contract PR (9733d33; the file is unchanged up to the contract PR head c3f9e0f): 4 of 16 fail (TC-FR-003-APP-02, -33, -38, -39) |
| [app-mutation-controls.txt](app-mutation-controls.txt) | five mutations of the predicate, each applied alone: all five are killed (M1 widened to every row, M2 another tenant, M3 `billId` without the predicate, M4 `tenancyId` without the predicate, M5 rows under the staff predicate only) |
| [app-tenant-green.txt](app-tenant-green.txt) | the three files on the app PR head: 16 of 16 pass |

The whole app suite runs in the local CI app job; its result is in the PR's
local CI comment.

# Tenant Credit Refund Read Evidence - 2026-10-17

Requested by CK 2026-10-17: contract 1.4.0 gave tenants no refund read, so a
refund vanished from the tenant's statement once it was paid out. Contract
1.5.0 lets a tenant read the credit refunds of its own stays, owed and paid,
on the existing GET /v1/tenancies/{id}/credit-refunds (roles admin, landlord
and tenant; scope property_or_self, as the statement reads). The payout stays
staff only.

Executor: Debian 13 aarch64, Node 22, the locked contract and application
tooling, PostgreSQL 16.15 from the PGDG apt repository on a local port with
migrations 001 to 016 and the 001_core1205 seed in the template. Values are
synthetic. No secret, cookie, token, password or connection string is
recorded.

## Contract 1.5.0 (branch docs/contract-1.5.0 from main 7e90894)

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | npm --prefix contracts test with the 1.5.0 regressions against the 1.4.0 YAML, routes, inventory and wire rules of main 7e90894: 2 failed (TC-NFR-API-001-CONTRACT-08 version 1.4.0 instead of 1.5.0, TC-FR-007-CONTRACT-02 roles admin and landlord only), 26 passed |
| [contract-tests-green.txt](contract-tests-green.txt) | npm --prefix contracts test after the 1.5.0 change: 28 passed |
| [contract-check.json](contract-check.json) | npm --prefix contracts run check: passed, no errors, 150 schemas, 108 method/path pairs, 50 baseline pairs |
| [contract-typecheck.txt](contract-typecheck.txt) | npm --prefix contracts run typecheck: tsc exit 0 |
| [web-contract-types.txt](web-contract-types.txt) | npm --prefix web run contract:check: inSync (1.5.0 changes route metadata only, so web/src/api/schema.d.ts is unchanged) |
| [app-suite-contract.txt](app-suite-contract.txt) | Application strict tsc exit 0 and the whole suite in one vitest process (as CI) with the 1.5.0 inventory: 30 files, 176 passed |

What 1.5.0 changes: the list route's x-roles gain tenant, x-property-scope
becomes property_or_self and x-requirements add FR-005 and FR-008; wire-rules.md
"Rulings applied in 1.5.0" states the tenant predicate (only tenancies of the
caller's own tenant record; another tenant's, unknown or hidden tenancy is the
same 404) and that the payout stays staff only. No path, field, schema or
Problem code is added or removed. Because app/ takes its role guards from
contracts/routes.json, TC-NFR-API-001-APP-01 reads 1.5.0 and the tenant line
of TC-FR-007-APP-06 reads 404 until app/rent resolves the tenant's own
tenancy (next PR). Shape and drift tests do not exercise routes. No review,
approval or gate is recorded by this evidence.

## Application tenant read (branch feat/rent-tenant-refund-read on top of contract 1.5.0)

| File | Command and observation |
|---|---|
| [app-tenant-red-before.txt](app-tenant-red-before.txt) | npx vitest run tests/credit-refund.test.ts with the new cases against app/rent before the change (contract 1.5.0 inventory): 3 failed (TC-FR-007-APP-06 tenant list, TC-FR-007-APP-09, TC-FR-007-APP-10: the tenant got 404 on its own stay), 2 passed |
| [app-tenant-green.txt](app-tenant-green.txt) | The same file after the change: 5 passed |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Four mutations of the tenant predicate in app/rent/credit-refund-routes.ts, each run against the file and restored: all killed (tenant resolved under staff scope; own-tenant filter dropped; landlord routed to the tenant predicate; requested tenancy code ignored) |
| [app-suite.txt](app-suite.txt) | Application strict tsc exit 0 and the whole suite in one vitest process (as CI): 30 files, 178 passed |

What changed: GET /v1/tenancies/{id}/credit-refunds resolves the tenancy for a
tenant-role account only among the tenancies of its own tenant record
(tenancy.tenant_id equals the session's tenant link, read from the database);
staff keep the current-grant property predicate. Another tenant's stay, an
unknown code and a stay of another property are the same 404 with no fields.
The answer is the unchanged CreditRefundPage, owed and paid refunds with the
payout reference and date. The payout stays staff only (403 for a tenant,
with no write). Fixtures use the CRF prefix of the existing file and a
second tenant user for T-TEN-CRF-2.

## Web: tenant statements show refunds owed and paid (branch feat/web-tenant-refunds)

Same method as the [UI credit refund record](../2026-10-17-ui-credit-refund/README.md):
the SPA production bundle under vite preview with /v1 proxied to app/ from this
branch (contract 1.5.0 and the tenant read of #53), PostgreSQL 16.15 with
migrations 001 to 016 and the four seeds in a disposable database, the
synthetic accounts from web/e2e/seed-accounts.ts and headless Chromium through
playwright-core. Before the shots the same synthetic scenario was posted
through the API (overpayment on BILL-TEN-1205-03, close of TEN-1205-03, deposit
refund and settlement): REFUND-TEN-1205-03-1, 1,600.00 owed. In the full shot
sequence the earlier payment-credit-tenant shot adds a 5,800.00 overpayment on
the same ended stay, so a second refund is owed; the single-paid state was shot
from a fresh reset with only the payout (LINTEL_SHOTS override).

What changed in web/:

- Tenant statement detail: on a final statement, or when a refund is owed, the
  page reads GET /v1/tenancies/{id}/credit-refunds for the stay. While money is
  owed, "Refund owed to you" with the server's owed figure stays the focus and
  any paid refund is listed under it with its payout day and reference; once a
  single refund is paid, "Refund paid to you" keeps its figure with the day and
  the reference on its own line; several refunds are listed. A single owed
  refund is not listed twice. Staff see nothing new on the statement (their
  refund panel is unchanged).
- Tenant statements list: a "Credit refunds" table for the stays with a final
  statement or a refund owed, owed and paid in the server's order; the stay is
  named only when several stays share the table.
- References and codes never wrap mid-code; dates are the Asia/Manila day.
- web/e2e/screens.mjs: statements-refund and statements-refund-paid shots; the
  paid statement shot now waits for the reference and runs at all three widths.

| File | Observation |
|---|---|
| [web-tests-red-before.txt](web-tests-red-before.txt) | The new web cases against web/src before the change: 4 failed (two TC-FR-007-WEB-03, two TC-FR-007-WEB-04), 9 passed |
| [web-tests.txt](web-tests.txt) | Vitest verbose after: 9 files, 46 passed (TC-FR-007-WEB-03 statement refund states, TC-FR-007-WEB-04 statements list refunds) |
| [web-checks.txt](web-checks.txt) | Strict tsc exit 0; contract types inSync with 1.5.0 |
| [web-build.txt](web-build.txt) | Production build output |
| [scores.json](scores.json) | Critique scores and findings per screen per round |
| [screens-probe.json](screens-probe.json) | Final run (70 + 7 shots): no horizontal overflow, no clipped nav or button text; console errors only the expected signed-out 401 and not-found 404 |
| [before/](before/) | Round 1 and round 2 shots of the screens that changed |
| [after/](after/) | Final shots of every tenant refund state at 1280, 1024 and 375, plus two regression screens |

## Critique loop

| Screen | Widths | Round 1 | Round 2 | Final |
|---|---|---|---|---|
| Tenant statement, refund owed | 1280, 1024, 375 | 98.5 | 98.5 | 98.5 |
| Tenant statements list, refund owed | 1280, 1024, 375 | 95.5 | 97 | 98.5 |
| Tenant statement after the payout (one refund, paid) | 1280, 1024, 375 | 97 | 96 | 100 |
| Tenant statement, one paid and one owed | 1280, 1024, 375 | | | 98.5 |
| Tenant statements list after the payout | 1280, 1024, 375 | 97 | 98.5 | 100 |

No Critical in any round. Round 1 to 2: the owed amount is no longer repeated
in the page summary, the list page uses a table, and a single paid refund keeps
its figure. Round 2 to final: the payout reference no longer breaks mid-code
(High at 1024 and 375), the list copy no longer says "paid back" while a refund
is owed, and the Stay column appears only for several stays. Remaining
Mediums are listed in scores.json. No review, approval or gate is recorded by
this evidence.

# Production serving, container stack and demo seed (ADR0026) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK
([ADR0026](../../../decisions/0026-production-serving-and-demo-stack.md)).
Node 22, PostgreSQL 16.15 (local PGDG build, not the CI container).

The authoring executor has no Docker. The image build and the Compose stack
are exercised only by the CI `docker` job on the PR head, which is the record
of that run. This folder records a rehearsal of the same steps without
containers: the runtime layout of the image (app/ with production
dependencies after `npm prune --omit=dev`, db/schema.ts and db/package.json,
contracts/zod with contracts/package.json and routes.json, the built
web/dist), run through docker/entrypoint.sh, with docker/migrate.sh pointed at
a fresh local database.

| File | What it shows |
|---|---|
| [migrate.txt](migrate.txt) | docker/migrate.sh applies the 17 migrations on an empty schema, then exits 0 without writing on the second start. |
| [seed.txt](seed.txt) | The demo seed loads (2 properties, 4 units, 8 rooms, 16 beds, 12 tenants and stays, 6 posted cycles, 37 bills, 35 payments, 2 credits, 1 verified charge, 1 refund payout, 14 performed inspections, 3 maintenance tasks, 6 accounts), skips on the second start, and refuses a database that holds the core1205 fixture. |
| [money.txt](money.txt) | Bill status totals and the story bills from v_bill_paid: the August overpayment of TEN-DEMO-01 applied to September, the partial and the overdue September bills, the PHP 1,200 damage charge on the TEN-DEMO-04 final bill settled from the deposit, both settled deposit pools, the TEN-DEMO-10 credit refund paid with its reference, six posted cycles with their run keys, and the rent range (PHP 4,500 to 9,500). Overdue is derived from current_date (2026-10-19 here). |
| [entrypoint.txt](entrypoint.txt) | The entrypoint refuses NODE_ENV=production without SESSION_SECRET and IP_HASH_SALT (exit 1). |
| [smoke.txt](smoke.txt) | The server through the entrypoint on 0.0.0.0 with APP_WEB_ROOT, then docker/smoke.sh: health, the SPA index (text/html, no-cache, the CSP), the hashed script (immutable year-long cache), a client-route fallback, an unknown /v1 path as a problem document, and a demo landlord sign-in followed by GET /v1/properties with both demo properties. |
| bills.png, inspection-charged.png | The built SPA served by the Hono app, signed in as demo.landlord@example.test (1280 x 900): the bills list and the charged move-out inspection of TEN-DEMO-04. |
| tenant-statements.png | The same, signed in as demo.tenant10@example.test (moved out; statements paid). |

The only browser console error in the screenshot run is the expected 401 of
GET /v1/auth/me before sign-in.

## Application tests

app/tests/web-static.test.ts (TC-NFR-SEC-006-APP-03..09) on a clone of the
core1205 template: 7 of 7 pass. Together with tests/http-core.test.ts,
tests/auth-session.test.ts and tests/property-reads.test.ts (unchanged
behavior of config, headers and routing): 4 files, 36 of 36 pass. The full
suite, the app and web typechecks and the web build run in CI on the PR head.

## Not shown here

- The Docker build itself, Compose ordering (migrate, seed, worker, app) and
  the image health check: CI `docker` job only.
- A TLS deployment with NODE_ENV=production: not built (ADR0026, Not decided
  here).

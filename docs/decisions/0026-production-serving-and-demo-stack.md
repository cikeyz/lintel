# ADR0026 - Production Serving, Container Image and Demo Seed

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK). CK
delegated the deployability work to Hark on 2026-10-19 ("make it deployable
and demo-ready"); the architecture leaves production serving unspecified, so
this record decides it. Where an existing document already decides a point,
this ADR follows it and names the source. No independent review is recorded by
this ADR.
The consequence on the demo billing run is superseded by
[ADR0027](0027-billing-run.md) D15 (decided by Hark under delegation from CK
2026-10-19): the demo seed posts each cycle through POST /v1/billing/runs.
The demo maintenance SQL of D5 is superseded by
[ADR0028](0028-maintenance-writes.md) D13 (decided by Hark under delegation
from CK 2026-10-19): the demo seed writes schedules and tasks through the
maintenance routes.

Supersedes: nothing. Extends ADR0006 (local PostgreSQL truth, optional Neon
demo face), ADR0010 (one application, database and UI) and the deployment
design in [deployment.md](../03-architecture/deployment.md).

## Context

The SPA in web/ and the Hono application in app/ run as two processes in
development: Vite serves the bundle and proxies /v1 to the API so the browser
sees one origin. What already decides production serving:

- NFR-SEC-006 and security-privacy.md: the SPA is same-origin with the API in
  production, with no CORS and Cache-Control no-store on /v1.
- deployment.md: "The SPA and API use one origin"; API port 3000, PG 5432.
- app/core/config.ts: production (NODE_ENV=production) requires an https
  APP_ORIGIN and turns on the Secure `__Host-` session cookie and HSTS.
- app/core/db.ts: every pooled connection assumes the lintel_app role.
- db/README.md: `python db/cli.py migrate` applies the whole chain to an empty
  public schema only and never resets or resumes.

What is not decided anywhere: who serves the built files, how they are cached,
which address the server binds in a container, how a container gets its
secrets, how migrations run in a container stack, and what data a demo shows.
web/README.md listed "Production serving" as a gap. The graded fixtures
(db/seeds/001-004) carry synthetic non-login accounts and placeholder names;
they are golden test data, not a demonstration dataset.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Who serves the SPA | The Hono app serves the built bundle itself when APP_WEB_ROOT names the absolute web/dist directory (app/core/static.ts). The handler mounts after every /v1 route, so the API is unchanged: an unknown /v1 path stays the 404 NOT_FOUND problem and never falls back to the SPA. A GET or HEAD outside /v1 returns the named file when it exists inside the root; a missing file under /assets/ is 404 (a stale script reference never receives HTML); any other path returns index.html so client routes such as /bills/{billNumber} deep-link. Paths that resolve outside the root are never read. Only GET and HEAD reach the files. Without APP_WEB_ROOT the app serves no files, as before. A start with an APP_WEB_ROOT that has no index.html is a configuration error. A reverse proxy or a separate static server is not required. | NFR-SEC-006 (SPA same-origin, no CORS); deployment.md (one origin); ADR0010 (one application) |
| D2 | Cache headers | Files under /assets/ carry `Cache-Control: public, max-age=31536000, immutable` because the Vite build names them by content hash. index.html and the unhashed public files (mark.svg) carry `no-cache`, so a new release is picked up on the next load. /v1 keeps `no-store`. Every response keeps the existing hardening headers, including the Content-Security-Policy with no unsafe-inline; the production bundle has no inline script or style, which the CI smoke test and the evidence record check. | headers.ts; NFR-SEC-006; Vite build output (hashed names under assets/) |
| D3 | Bind address | APP_HOST sets the listen address. The default stays 127.0.0.1, so a plain `npm --prefix app start` is unchanged. The container image sets 0.0.0.0 because the port is reached through the container network, and docker-compose.yml publishes it on the host loopback only (127.0.0.1:3000). | app/README.md (binds 127.0.0.1); deployment.md (API port 3000) |
| D4 | Image, secrets and migrations | One multi-stage Dockerfile: `web` builds the SPA (`npm --prefix web run build`), `app` installs the locked dependencies, typechecks and prunes dev dependencies, `runtime` is the slim Node 22.21.1 image (pinned by digest, the CI runtime) that runs the app as the non-root node user with NODE_ENV=production, APP_HOST=0.0.0.0, APP_PORT=3000, APP_WEB_ROOT and a /v1/health health check, and `migrate` is the pinned PostgreSQL 16 image of CI plus Python that runs db/cli.py. The runtime runs TypeScript through tsx, the same path as `npm --prefix app start`; there is no second compile step to drift from CI. The entrypoint refuses to start when NODE_ENV=production and SESSION_SECRET or IP_HASH_SALT is missing; outside production it generates both for that container run only (never printed or stored, every session ends on restart). docker-compose.yml runs postgres:16 (pinned digest), a one-shot `migrate` that applies db/migrations only when the public schema is empty and otherwise succeeds without writing, the one-shot demo `seed` (D5), the session cleanup `worker` and the `app`. The compose stack serves plain HTTP on localhost, so it sets NODE_ENV=development and APP_ORIGIN=http://localhost:3000 (config.ts requires https in production). Its database is not published to the host and its password is a documented placeholder. The compose login is the postgres superuser; the application still assumes lintel_app on every connection (db.ts), so it runs with the lintel_app privileges. | config.ts; db.ts; db/README.md (migrate on an empty schema only, no reset); .env.example; AGENTS.md rule 7 (no secrets) |
| D5 | Demo dataset | app/demo/seed-demo.ts (`npm --prefix app run seed:demo`) loads a clearly fictional Metro Manila shared-condo dataset into an empty, freshly migrated database and skips a database that already has it; it refuses a database with any property, so it never mixes with the graded fixtures. It writes through the real routes, in process (createApp with the same guards, Zod bodies, scope, audit, idempotency and triggers), signed in as the demo staff and one tenant. Direct SQL is used only where no route exists, as the lintel_app role: the first admin account (no route creates the first user), the billing run of each cycle (POST /v1/billing/runs is not built: equal and room-based shares by Largest Remainder with tiebreak tenancy_id ascending, BR-UTIL-05/08/09, one regular bill per stay with its pinned rent and utility lines, then the cycle is posted and guard_cycle checks zero variance per charge), and maintenance schedules and tasks (their write routes are not built). The loader's rate limiter runs on a clock that advances one minute per request, so the per-minute buckets that protect the serving process (NFR-SEC-005) do not pace an offline load; nothing else is bypassed. Names use "Halimbawa", "Kunwari" and "Sample" (example, pretend, sample), addresses are marked fictional, emails use example.test (RFC 2606) and phones +63 900 000 01xx. Monthly rents stay at PHP 10,000 or less (the NCR coverage figure of RA 9653 Sec. 5 cited in ADR0022) and each deposit is one month (Sec. 7 allows at most two). Every demo account shares one documented demo-only password (README.md); LINTEL_DEMO_PASSWORD overrides it. | AGENTS.md rules 1 and 7 (no invented rules, no secrets); business-rules.md BR-UTIL-05/08/09/13, BR-BILL-15; ADR0021 (credit forward), ADR0022 (credit refund), ADR0023 (verified charge), ADR0024 (inspection perform) |
| D6 | CI evidence | A `docker` CI job runs `docker compose up --build`, waits for /v1/health, checks that `migrate` and `seed` exited 0, runs docker/smoke.sh (health, the SPA index and one hashed asset with their cache headers, a client-route fallback, an unknown /v1 path as a problem document, and a demo landlord sign-in followed by GET /v1/properties) and checks that the runtime image refuses NODE_ENV=production without secrets. The authoring sandbox has no Docker, so the image itself is proven only by CI. | AGENTS.md (evidence rule); CONTRIBUTING.md section 7 |

## Demo dataset contents

Two properties (PROP-DEMO-SMP in Manila, PROP-DEMO-KTP in Quezon City), four
units, eight rooms, sixteen bed spaces with a pinned rate each, twelve tenants
and twelve stays (TEN-DEMO-01 to 12; one starts on 2026-08-01), refrigerator,
aircon and bed assets with performed move-in inspections, unit-equal and
room-based rules per property, and three posted cycles per property (July,
August and September 2026) with their utility charges, 35 regular bills and
payments. The story: TEN-DEMO-01 overpays August by PHP 500 and the credit is
applied to September; TEN-DEMO-02 pays September in part; TEN-DEMO-07 leaves
September unpaid (overdue after 2026-10-05); TEN-DEMO-04 moves out on
2026-10-01 with a verified tenant-caused bed damage of PHP 1,200 charged on
the final bill, the deposit applies that amount, the rest is refunded and the
pool is settled; TEN-DEMO-10 moves out the same day after overpaying
September by PHP 1,000, the deposit is refunded in full and the leftover
credit becomes a refund owed, which the landlord pays out. A normal-wear
aircon report is repaired and closed, a tenant's refrigerator report waits
for verification, and aircon cleaning schedules carry one done, one pending
and one overdue task.

## Consequences

- One image serves the SPA and the API on one origin with the documented
  hardening headers; `docker compose up --build` gives a working demo at
  http://localhost:3000.
- The browser must use the exact APP_ORIGIN (http://localhost:3000 by
  default; http://127.0.0.1:3000 fails the Origin check unless APP_ORIGIN is
  changed).
- Rows written through the API carry the load time (payments, inspections,
  condition records); dates supplied by the dataset (stays, cycles, bills,
  report and repair times) carry their story dates.

## Not decided here

- TLS termination for a public deployment (a platform load balancer or a
  reverse proxy in front of the container). The image is ready for it:
  NODE_ENV=production, an https APP_ORIGIN and the two secrets from the
  platform's secret store.
- The Neon demo face (ADR0006) is unchanged; the image runs against any
  DATABASE_URL whose login can assume lintel_app.
- The demo billing run is seed SQL, not the billing engine. When
  POST /v1/billing/runs is built, the seed moves to the route and this ruling
  is updated by a superseding record.
- The demo dataset has no golden numbers and no verify assertions; the graded
  truth stays db/seeds/001-004 with db/verify.

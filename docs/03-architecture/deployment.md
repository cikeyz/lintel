# Lintel Deployment Design

Date: 2026-10-13, production serving added 2026-10-19 ([ADR0026](../decisions/0026-production-serving-and-demo-stack.md)). Status: one container image and a local Compose stack exist and are built and smoke-tested in CI; no public deployment exists.

Local PostgreSQL16 is graded truth. Development uses Bun/TypeScript; Node22 runs the submission/defense build. API port 3000, PG 5432 and Vite preview 4173 remain planned fixed ports. Current executor availability is recorded in evidence; it is not a defense-runtime claim.

The SPA and API use one origin: the Hono app serves the built web/dist bundle itself when APP_WEB_ROOT is set, after every /v1 route, with an index.html fallback for client routes outside /v1 and /assets/, immutable year-long caching for the content-hashed files under /assets/, no-cache for index.html and unhashed files, and no-store on /v1 (ADR0026 D1, D2). The server binds APP_HOST (default 127.0.0.1; 0.0.0.0 inside the container, published on host loopback only). Neon is an optional demo copy with pooled DATABASE_URL for app DML and DATABASE_URL_UNPOOLED for migrations/seeds/verify/dump. TEST_DATABASE_URL is a disposable separate PostgreSQL database. Production uses TLS, Secure session cookie and browser hardening. Private evidence resolves from EVIDENCE_ROOT through the same scoped API.

The source tree does not contain PG data, .env, private blobs, dumps, node_modules or dist. OneDrive users keep those outside synced/tracked source. The runbook publishes actual commands only after build scripts exist and are probed.

## Container image and local stack

The root Dockerfile has four stages (ADR0026 D4): web builds the SPA, app installs the locked dependencies, typechecks and drops dev dependencies, runtime is the slim Node 22.21.1 image that runs the app as the non-root node user with a /v1/health health check, and migrate is the pinned PostgreSQL 16 image plus Python for db/cli.py. docker-compose.yml runs postgres:16, a one-shot migrate (only on an empty public schema; never a reset), the one-shot fictional demo seed (app/demo/seed-demo.ts, ADR0026 D5), the session cleanup worker and the app on 127.0.0.1:3000. Production uses the same runtime image behind TLS with NODE_ENV=production, an https APP_ORIGIN and secrets from the environment; the entrypoint refuses production without SESSION_SECRET and IP_HASH_SALT.

| Container | Image target | Runs | Restarts |
|---|---|---|---|
| db | postgres:16 (pinned digest) | PostgreSQL 16, volume lintel-pg, not published | always on |
| migrate | migrate | docker/migrate.sh: python db/cli.py migrate on an empty schema | one-shot |
| seed | runtime | app/demo/seed-demo.ts (skipped with LINTEL_DEMO_SEED=0 or when loaded) | one-shot |
| worker | runtime | app/worker.ts session cleanup every 5 minutes | unless stopped |
| app | runtime | app/main.ts: SPA and /v1 API on port 3000 | unless stopped |

Source: ADR0006; ADR0026; .env.example; frozen C06 section5. See [deployment runbook](../08-operations/deployment-runbook.md).

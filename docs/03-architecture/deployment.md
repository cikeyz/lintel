# Lintel Deployment Design

Date: 2026-10-13. Status: authored target; no build or deployment exists.

Local PostgreSQL16 is graded truth. Development uses Bun/TypeScript; Node22 runs the submission/defense build. API port 3000, PG 5432 and Vite preview 4173 remain planned fixed ports. Current executor availability is recorded in evidence; it is not a defense-runtime claim.

The SPA and API use one origin. Neon is an optional demo copy with pooled DATABASE_URL for app DML and DATABASE_URL_UNPOOLED for migrations/seeds/verify/dump. TEST_DATABASE_URL is a disposable separate PostgreSQL database. Production uses TLS, Secure session cookie and browser hardening. Private evidence resolves from EVIDENCE_ROOT through the same scoped API.

The source tree does not contain PG data, .env, private blobs, dumps, node_modules or dist. OneDrive users keep those outside synced/tracked source. The runbook publishes actual commands only after build scripts exist and are probed.

Source: ADR0006; .env.example; frozen C06 section5. See [deployment runbook](../08-operations/deployment-runbook.md).

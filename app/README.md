# Application

The single Hono application for Lintel (ADR0010/0013): one process, one
PostgreSQL 16 database, one origin. This directory holds the shared core
(`app/core`). Ledger (`app/rent`) and Upkeep (`app/care`) route modules do not
exist yet. Status: foundation merged to main as c173982 (PR7); no independent
review is recorded for the merge, and G2 contract freeze and application
acceptance are not recorded.

## What the core provides

| Concern | File | Authority |
|---|---|---|
| Environment validation | core/config.ts | .env.example, SR-30 |
| Connection as the trusted `lintel_app` role through the Drizzle mirror | core/db.ts | db/schema.ts, migration 005 |
| Contract-bound routing: a handler mounts only on a `contracts/routes.json` pair; roles, Origin, CSRF and Idempotency-Key guards come from that inventory | core/http.ts | contracts/routes.json, wire-rules.md |
| Strict JSON bodies: content type, 262144-byte cap before parse, contract Zod schema; responses are checked against the contract response schema | core/http.ts | contracts/zod, BR-AUTH-05/19 |
| RFC 9457 problem documents | core/problem.ts | NFR-API-002 |
| Browser-hardening headers | core/headers.ts | NFR-SEC-006 |
| Argon2id hashing, two in flight, rehash on login | core/password.ts | BR-AUTH-07, NFR-SEC-001 |
| Database sessions, CSRF, rotation, eviction, uniform 401 | core/session.ts | BR-AUTH-11..14, NFR-SEC-002 |
| Current property scope and the staff SQL predicate | core/scope.ts | BR-AUTH-02/03, SR-10 |
| Login IP and all-route IP buckets; account lockout | core/rate-limit.ts | NFR-SEC-005, BR-AUTH-08 |
| Append-only redacted audit writer | core/audit.ts | BR-AUTH-15, NFR-SEC-007 |
| Domain Idempotency-Key replay store | core/idempotency.ts | FR-024, SR-27 |

Implemented contract routes: `GET /v1/health`, `POST /v1/auth/login`,
`POST /v1/auth/logout`, `GET /v1/auth/me`. Every other contract pair answers
404 until its module lands.

## Commands

Run from the repository root on Node 22 with a PostgreSQL 16 server.

```sh
npm ci --prefix app --ignore-scripts
npm --prefix app run typecheck
# TEST_DATABASE_URL names a disposable database migrated and seeded with
# 001_core1205 per db/README.md. The suite clones it (CREATE DATABASE ...
# TEMPLATE) and drops the clone; the template is never written.
TEST_DATABASE_URL=... npm --prefix app test
# Serve: DATABASE_URL, SESSION_SECRET, IP_HASH_SALT and APP_ORIGIN are required.
npm --prefix app start
```

The login role in `DATABASE_URL` must be able to assume `lintel_app`; every
pooled connection sets it as a startup parameter and fails to connect otherwise.
The server binds 127.0.0.1 on APP_PORT. The client address for rate buckets is
the socket peer; forwarded headers are not trusted.

## Implementation choices recorded for review

These fill gaps where the vendored documents state a constraint but not a
value. Each is a reviewable choice, not a new business rule.

- CSRF token: HMAC-SHA256 of the raw session token under SESSION_SECRET. Only
  its SHA-256 is stored, and GET /v1/auth/me can return it without a write.
- Content-Security-Policy: every resource class limited to 'self' with no
  unsafe-inline. The exact source text (13-Sec:67) is not vendored.
- HSTS value `max-age=31536000`, production only.
- Oversized bodies return 400 INVALID_INPUT; the contract declares no 413.
- revoke_reason values written: logout, rotated, evicted, expired.
- Lockout window: failures are counted from LOGIN_FAILURE audit rows in the
  last 15 minutes because app_user has no failure timestamp column.
- NFR-SEC-005 "5/15min per email" is applied as the BR-AUTH-08 account lockout;
  "20/15min per IP" is the login IP bucket. Buckets without a published value
  (me, logout) are not invented.
- Audit actor for an unauthenticated login failure: actor_type user with a null
  actor_id and the target account; the attempted email is not stored.
- Same-key requests are serialized with a transaction advisory lock before the
  business write; the partial unique index remains the final arbiter.
- Replay returns 200 with the original resultId/resource and code
  DUPLICATE_IGNORED; the KEY_REUSE problem carries rule FR-024.

## Not built here

Billing engine, Ledger/Upkeep routes, user/grant administration, password
change/reset and policy checks, session renewal rotation after 60 minutes, the
five-minute cleanup worker, the remaining rate buckets, evidence storage, UI and
UAT. See the [evidence record](../docs/07-testing/evidence/2026-10-17-app-foundation/README.md).

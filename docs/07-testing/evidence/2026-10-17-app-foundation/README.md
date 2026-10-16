# Application Foundation Evidence - 2026-10-17

Branch feat/ck-app-foundation from main 8a5c89d. Executor: Debian 13 aarch64,
Node v22.23.3, PostgreSQL 16.15 from the PGDG apt repository on 127.0.0.1:5432.
Docker is not available in this executor, so the db/tests native suite (which
requires the labelled isolated container) is not rerun here; its 2026-10-13
record stands for its tree. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [environment.json](environment.json) | Runtime, PG16 install, databases and pinned app dependencies |
| [db-build.txt](db-build.txt) | Fresh database: migrate 001-014, seeds 001-004; verify core 12/12 and care 23/23 with zero mismatches; every exit 0 |
| [test-template-build.txt](test-template-build.txt) | TEST_DATABASE_URL template: migrate plus 001_core1205 only |
| [app-install-typecheck.txt](app-install-typecheck.txt) | npm ci, strict tsc exit 0; npm audit: 0 runtime vulnerabilities, 3 dev-only advisories (vitest 3.2.4 tinypool/@vitest/mocker) |
| [app-tests.txt](app-tests.txt) | Vitest verbose: 3 files, 33 cases pass, exit 0 |
| [served-probe.txt](served-probe.txt) | npm --prefix app start over real HTTP: health 200 with the header set; login 401 INVALID_CREDENTIALS; login without Origin 403 CSRF_ORIGIN; me without cookie 401 SESSION_INVALID; an unimplemented contract pair 404 |
| [mutation-controls.txt](mutation-controls.txt) | Disabling the same-key lock fails TC-FR-024-APP-03 (201/500/500/500); disabling the Origin check fails TC-FR-008-APP-06; both pass after restore |
| [regression-checks.txt](regression-checks.txt) | Contract check 146 schemas/106 pairs, 17 contract tests, contract and db typecheck, Drizzle parity 30/293/68 with zero mismatches |
| [baseline.txt](baseline.txt) | scripts/check_baseline.py and its unit tests after the doc updates |

## How the app suite runs

The global setup reads TEST_DATABASE_URL, checks server_version_num 16, clones
the template with CREATE DATABASE ... TEMPLATE into lintel_app_test_<pid>_<ts>,
and drops the clone with FORCE after the run (zero clones remain afterwards).
The application under test connects as lintel_app through core/db.ts; fixtures
and probes use the login role. Each case gets its own client address so the
per-IP buckets do not couple cases; limits are not raised or disabled.

## Coverage and limits

Covered: health; login, logout and me; argon2id parameters, two in flight and
rehash; uniform INVALID_CREDENTIALS; lockout with Retry-After; hashed session
and CSRF storage; dev/production cookie attributes; idle, absolute, disabled
and role-change invalidation; five live sessions with audited eviction;
carried-cookie rotation and 60-second grace; exact Origin and CSRF token; the
login IP bucket with no writes on 429; FORBIDDEN_ROLE from contract roles;
current-grant scope and a zero-change out-of-scope write probe; RFC 9457
problems; header set and production-only HSTS; the 262144-byte cap including a
chunked body; 500 without SQL; redaction; lintel_app audit UPDATE/DELETE denial;
the domain replay store (replay, KEY_REUSE, four-way race, rollback after a
business write, actor scoping, auth-before-replay, restart, stored fact shape).

Not covered: any Ledger or Upkeep feature route, the four-case role matrix
(API-AUTH-3), password policy/change/reset, renewal rotation, the cleanup
worker, the remaining route buckets, evidence storage, Bun runtime, UI and UAT.
The FR-024 cases run through a test-only handler mounted on the contract route
POST /v1/properties; FR-001 property creation is not implemented. Mutation
control 1 also shows that without the lock a business unique constraint, not
the replay store, would answer a same-key race, so feature routes must use
runIdempotent.

Tests and implementation are authored together on this branch; the mutation
controls are the recorded red runs. No review, approval or gate is recorded by
this evidence.

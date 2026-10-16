# User and Grant Administration Evidence - 2026-10-17

Branch feat/ck-user-grant-admin from main 659e062. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432. TEST_DATABASE_URL names a local database migrated with
001-014 and seeded with 001_core1205; the suite clones and drops its own copy.
Values are synthetic. No secret, cookie, token or connection string is
recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 4 files, 41 cases pass (33 earlier cases plus TC-FR-008-APP-15..21 and TC-NFR-SEC-005-APP-01) |
| [mutation-controls.txt](mutation-controls.txt) | Removing the admin-row locks makes the concurrent mutual demotion return 200/200 (TC-FR-008-APP-21 fails); removing session revocation fails TC-FR-008-APP-16; both pass after restore |
| [regression-checks.txt](regression-checks.txt) | Contract check, 17 contract tests and scripts/check_baseline.py after the doc updates |

## Coverage

GET /v1/auth/users (contract page, creation/key order, Link, X-Total-Count,
strict query, no credential fields); PATCH /v1/auth/users/{id} (status and
role changes under ck_app_user_tenant_scope, unknown id or tenant code 404,
malformed id 400, no-op patch 400 with no audit, Idempotency-Key replay, CSRF,
role guard, atomic session revocation with access_changed, redacted audit);
LAST_ADMIN for demote, disable and tenant conversion of the last active admin,
with no write and no cached replay, and a lock-held race of two admins
demoting each other; GET and DELETE property grants (order, 404 for unknown
user, grant or property, replay versus a repeat under a new key, scope removed
at next login, revocation audit); the users/grants 20/min bucket per admin with
no write on 429. The existing TC-FR-008-APP-13 now exercises its test-only
handler on GET /v1/audit-log because GET /v1/auth/users has its real handler.

## Not covered

POST /v1/auth/users and POST /v1/auth/users/{id}/property-grants (see the
app/README.md gaps), password reset issue, the four-case role matrix
(API-AUTH-3) and UAT. Tests and implementation are authored together on this
branch; the mutation controls are the recorded red runs. No review, approval or
gate is recorded by this evidence.

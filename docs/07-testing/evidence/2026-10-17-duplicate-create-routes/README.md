# Duplicate-Guarded Create Routes Evidence - 2026-10-17

Branch feat/ck-duplicate-create-routes from main eb79ca9 (contract 1.1.0).
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on 127.0.0.1:5432; the suite clones a local migrated core1205
template. Values are synthetic. No secret, cookie, token or connection string
is recorded (one CSRF token in a mutation-control body is replaced with
[REDACTED]).

Rulings applied: CK, 2026-10-17 (contract 1.1.0 wire-rules.md): one 409 code
DUPLICATE_RESOURCE naming the clashing field, and the BR-AUTH-07 password
policy with the bundled SecLists top-10,000 list.

## Files

| File | Command and observation |
|---|---|
| [app-tests-red-before.txt](app-tests-red-before.txt) | The new cases on main eb79ca9 plus only the policy module: all 6 fail (the routes answer 404) |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 8 files, 59 cases pass on eb79ca9 (9 files, 67 cases after merging main 7b8ba3f), including TC-FR-001-APP-07/08, TC-FR-008-APP-25..28 and the TC-FR-024-APP-01..08 replay cases now driven through the real POST /v1/properties |
| [mutation-controls.txt](mutation-controls.txt) | Plain INSERT without ON CONFLICT turns the duplicate property into 500 INTERNAL; removing the policy call lets `unbelievable` through as 201; skipping session revocation on grant create leaves the old landlord session valid. Each fails its case |

## Coverage and limits

POST /v1/auth/users: admin-only, landlord and tenant creation with sign-in,
argon2id hash, tenant link and unknown tenant code 404, USER_CREATE audit
without email or password, duplicate email in another letter case 409 naming
email, a two-way concurrent create giving one 201 and one 409, and the policy
rejecting a common-list password, the account email and a short password with
a reason in details. POST /v1/auth/users/{id}/property-grants: scope widened
on the next sign-in, grantee sessions revoked, GRANT_CREATE audit, replay 200
DUPLICATE_IGNORED, a second grant 409 naming propertyCode, unknown user and
property 404, malformed UUID 400, landlord 403. POST /v1/properties: 201 and
read-back, PROPERTY_CREATE audit, duplicate code 409 naming propertyCode with
no stored values echoed, concurrent create one 201 and one 409, landlord 403,
empty name 400. PATCH /v1/properties/{id}: admin and granted landlord changes
with before/after audit, ungranted and unknown codes giving the same 404 with
no write, no-change and empty patches 400, a propertyCode in the body 400,
tenant 403.

The FR-024 replay harness no longer mounts a test handler on POST
/v1/properties; it drives the real route, with two test-only triggers on the
disposable clone for the delay and the failure-after-write cases.

Not covered: the property edit duplicate 409 (unreachable under contract 1.1.0;
see app/README.md, Gaps), password change and reset, renewal rotation, the
four-case role matrix and UAT. No line-coverage tool is installed in app/. No
review, approval or gate is recorded by this evidence.

# Password Change and Reset Evidence - 2026-10-17

Branch feat/ck-password-change-reset from main 8fe7225. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded.

Rulings applied (CK, 2026-10-17; contract 1.1.0 wire-rules.md): a policy
breach is 400 INVALID_INPUT with the password field and a reason in details,
and an admin reset revokes the target's sessions when the reset is issued.

## Files

| File | Command and observation |
|---|---|
| [app-tests-red-before.txt](app-tests-red-before.txt) | The new cases on the pre-change tree (PR17 head f66f248): all 4 fail (the three routes answer 404) |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 10 files, 71 cases pass, including TC-FR-008-APP-29..32 |
| [mutation-controls.txt](mutation-controls.txt) | Issuing a reset without revoking sessions leaves the target signed in; a password change without logout-everywhere revokes nothing; a token reset that does not clear the token accepts a second concurrent use. Each fails its case |

## Coverage and limits

PATCH /v1/auth/me: wrong current password 401 with no change; common-list and
email-equal new passwords 400 with newPassword and the reason, including the
resulting email when both change; CSRF required; success revokes both live
sessions as password_changed, sets a fresh cookie that reads /v1/auth/me,
old password no longer signs in; PASSWORD_CHANGE audit without the password.
Email change: taken email in another case 409 naming email, same email and
empty patches 400, success keeps the session and sends no cookie.
POST /v1/auth/users/{id}/password-reset: PasswordResetResult shape, 32-byte
token, about 15 minutes to expiry, the target's session revoked as
password_reset before any consumption, only the SHA-256 stored, no token in
audit, a second issue replacing the first, unknown user 404, landlord 403.
POST /v1/auth/password-reset: policy 400 leaves the token usable, Origin
required, two concurrent uses give one 200 and one 401, the new password
signs in, the token columns are cleared, reuse, expiry and an unknown token
are 401.

Not covered: renewal rotation, the open gaps in app/README.md (session effect
of consumption, lockout reset, reset/me rate buckets), the four-case role
matrix and UAT. No line-coverage tool is installed in app/. No review,
approval or gate is recorded by this evidence.

# ADR0020 D10 Password and Session Adjustments Evidence - 2026-10-17

Branch feat/ck-auth-d10-adjustments from main 73bb3da (later main merges are
checked by CI on the PR head). Executor: Debian 13 aarch64, Node 22,
PostgreSQL 16.15 from the PGDG apt repository on a local port; the suite clones
a local migrated core1205 template. Values are synthetic. No secret, cookie,
token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 21 files, 132 cases pass (four shards, totals summed by script), including TC-FR-008-APP-36..39 and TC-NFR-SEC-005-APP-11 |
| [failing-on-main.txt](failing-on-main.txt) | The five new cases against main's app/core: all five fail (a case-varied common password, a new password equal to the current one and both buckets are accepted; a token reset leaves the lockout and sessions; PATCH /v1/auth/me failures do not lock) |
| [mutation-controls.txt](mutation-controls.txt) | Nine controls, each failing its case: exact common-list match, new-equals-current accepted, token reset without session revocation, token reset without lockout clearing, self change keeping the reset token, lockout counting login failures only, PATCH /v1/auth/me ignoring the lock, and each bucket removed |

## Coverage and limits

Policy: 'Unbelievable', 'UNBELIEVABLE' and 'unBelievable' are rejected as
common on PATCH /v1/auth/me, user create (details path password) and token
reset, and the rejected reset leaves the token usable. A newPassword equal to
currentPassword is 400 on newPassword, with or without an email change, with no
write, no audit row and the session kept; an email-only change keeps the
session and sends no cookie. Token reset: two sessions opened after the issue
are revoked as password_reset, failed_login_count returns to 0 and the lock
clears, PASSWORD_RESET_COMPLETE carries meta.revokedSessions, and the new
password signs in at once. A self password change clears a pending token
(the token is then 401); an email-only change keeps it. Lockout: three login
failures plus two wrong current passwords lock the account; the audit rows are
LOGIN_FAILURE x3 and CURRENT_PASSWORD_FAILURE x2 (actor the user); the correct
current password then answers 429 ACCOUNT_LOCKED with Retry-After, login
answers 429, and the change succeeds once the lock expires. Buckets: 20 token
resets per client IP then 429 with no write, another IP unaffected, the same
IP restored after 15 minutes on an injected clock; 20 self changes per user
across two sessions and IPs then 429 with no write and sessions kept, another
user unaffected, restored after 15 minutes. Not covered: UAT and the remaining
route buckets. No review, approval or gate is recorded by this evidence.

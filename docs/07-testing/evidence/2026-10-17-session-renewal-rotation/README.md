# Session Renewal Rotation Evidence - 2026-10-17

Branch feat/ck-session-renewal-rotation from main e1233cd. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded (one
cookie fragment in a mutation-control message is replaced with [REDACTED]).
Session age is moved by updating sessions.created_at in the disposable clone.

Ruling applied (CK, 2026-10-17; contract 1.1.0 wire-rules.md): the next
authenticated response past 60 minutes sets a fresh session cookie, and the
client re-reads the CSRF token from GET /v1/auth/me.

## Files

| File | Command and observation |
|---|---|
| [app-tests-red-before.txt](app-tests-red-before.txt) | The new cases on main e1233cd: all 3 fail (no cookie is sent past 60 minutes) |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 11 files, 74 cases pass, including TC-FR-008-APP-33..35 |
| [mutation-controls.txt](mutation-controls.txt) | A successor with a new 8-hour expiry, a rotation UPDATE that does not claim the live row, rotation before the CSRF guard, and a rotated cookie appended next to the handler's cookie each fail their case. The unclaimed-row mutation first survived; the concurrency case was then strengthened with a user-scoped test trigger that holds the first rotation's row lock, and the rerun fails as recorded |

## Coverage and limits

No cookie at 59 minutes; at 61 minutes one Set-Cookie with the dev cookie
attributes and a Max-Age within the remaining absolute lifetime; the body's
csrfToken matches the new token; old row closed as rotated, successor linked
by rotated_from with the same expires_at; no second rotation on the new or the
grace-period cookie; the old cookie is 401 after the grace. A CSRF-failed 403
does not rotate; a PATCH past 60 minutes succeeds with the old CSRF token and
rotates; the old CSRF token then fails against the new session until /me is
re-read; a handler 404 carries the cookie; an idle-expired session is 401 with
no cookie. Three concurrent requests create exactly one successor and one
cookie; logout past 60 minutes only clears; a password change past 60 minutes
sends one cookie, its own.

Not covered: rotation audit (not documented; see app/README.md, Gaps), the
production __Host- cookie on a rotated response (the attribute builder is the
login one, covered by TC-FR-008-APP-12), the four-case role matrix and UAT.
No line-coverage tool is installed in app/. No review, approval or gate is
recorded by this evidence.

# Session Cleanup Worker Evidence - 2026-10-17

Branch feat/ck-session-cleanup-worker from main a5b0af1. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432. Values are synthetic; session rows inserted by the tests carry
random token hashes that are never used. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 5 files, 44 cases pass, including TC-FR-008-APP-22..24 |
| [worker-probe.txt](worker-probe.txt) | `npm --prefix app run worker -- --once` on a scratch clone with 612 idle-expired rows: closed 612, audit rows 500 and 112, second pass closes 0; without DATABASE_URL the worker exits 1 |
| [mutation-controls.txt](mutation-controls.txt) | Stopping after one batch fails TC-FR-008-APP-23 (500 of 1201); dropping the batch audit row fails TC-FR-008-APP-22/23; both pass after restore |

Contract tests and scripts/check_baseline.py were rerun after the doc updates
(17 contract tests pass; baseline passed with no errors).

## Coverage and limits

Covered: idle and absolute expiry, untouched live and already revoked rows,
revoke_reason expired, no deletion, one system audit row per non-empty batch,
none for an empty pass, the 500-row batch loop, two concurrent passes closing
each row once, once mode output and exit codes, the 5-minute interval constant.
Not covered: a long-running interval process over several ticks, renewal
rotation after 60 minutes (not built; see app/README.md gaps) and reminder
delivery. No review, approval or gate is recorded by this evidence.

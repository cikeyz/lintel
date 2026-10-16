# Ledger Room and Occupancy Read Evidence - 2026-10-17

Branch feat/ck-ledger-space-reads from main 550d2c4. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 7 files, 53 cases pass, including TC-FR-001-APP-05..06 and TC-FR-002-APP-01..03 |
| [mutation-controls.txt](mutation-controls.txt) | Counting every non-cancelled stay instead of current active stays fails TC-FR-002-APP-01; replacing the staff property predicate with TRUE fails TC-FR-001-APP-06 and TC-FR-002-APP-03 |

## Coverage and limits

GET /v1/units/{unitCode}/rooms: rooms of a scoped unit in creation/key order,
RoomPage shape, stored capacity, AC flag and restriction state with no
restriction reason, Link and X-Total-Count, identical 404 for ungranted and
unknown units, tenant 403, no session 401, malformed code and limit 400.
GET /v1/occupancy: one row per room with current occupants at room or bed
grain (ended, future and cancelled stays excluded; a unit-grain stay is in no
room), the core fixture reading 4/4, 1/1, 1/1 for U-1205, roomCode-only and
agreeing unitCode+roomCode queries, 400 for a disagreeing pair or a missing
ref, 404 before the agreement check for an out-of-scope ref, and a grant
revoked mid-session taking effect on the next read. Not covered: unit and
bed-space reads (availability derivation not documented; see app/README.md
gaps), space writes and UAT. No review, approval or gate is recorded by this
evidence.

# Ledger Unit and Bed-space Read Evidence - 2026-10-17

Branch feat/ck-ledger-unit-bed-reads, merged with main 5fab2bf (contract
1.2.0) before capture. Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15
from the PGDG apt repository on 127.0.0.1:5432; the suite clones a local
migrated core1205 template. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [red-before.txt](red-before.txt) | The new suite against main's app/rent/space-routes.ts: 5 failed of 5 (the routes answer 404) |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 15 files, 99 cases pass, including TC-FR-001-APP-12..16 |
| [mutation-controls.txt](mutation-controls.txt) | Four controls, each failing at least one new case: bed occupancy without room/unit-grain cover, no room-restriction override on beds, unit occupants without unit-grain stays, and the staff predicate dropped from the unit detail lookup |

## Coverage and limits

ADR0020 D1: unit capacity as the sum of room capacities, occupants across bed,
room and unit grains, vacant/occupied/restricted for units (restricted when
any room or bed is restricted, occupied when any current stay, partly filled
units occupied) and beds (bed or room restriction overrides, room-grain and
unit-grain stays occupy every covered bed); ended, future and cancelled stays
are not current; a unit with no rooms has capacity 0; unit detail embeds rooms
and beds in creation order; paging headers; same 404 for ungranted and unknown
codes; tenant 403; 401 without a session; malformed codes and unknown query
parameters 400. Not covered: the space writes and UAT. No review, approval or
gate is recorded by this evidence.

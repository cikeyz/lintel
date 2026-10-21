# Bill status on the Asia/Manila calendar date (ADR0035) - evidence

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0035). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container), server TimeZone
Etc/UTC. Each part lands in its own PR; the local CI comment on each PR head
is the record of the CI run.

## Contract 1.15.0 and migration 022

Finding: on main fa24763, v_bill_paid (migration 015) derives overdue from
the session's current_date, while the dashboard overdue figure and
`GET /v1/bills?pastDue=true` use `(now() AT TIME ZONE 'Asia/Manila')::date`
(ADR0030 D9). The runs below were made between about 01:50 and 03:00
Asia/Manila on 2026-10-21, when a UTC session is still on 2026-10-20.

Change: migration 022 replaces v_bill_paid with `CREATE OR REPLACE VIEW`
(same fourteen columns, money, status order and grants) whose overdue branch
compares the due date with the Asia/Manila date; its DOWN header restores the
migration 015 body. A catalog query after migrate finds no other view or
function deriving bill status from current_date (only lintel_guard_room, the
current-stay capacity guard, reads current_date). wire-rules.md "Rulings
applied in 1.15.0" publishes the status meaning; no path, field, schema, enum
value or Problem code changes, so the web contract types are unchanged.

| File | What it shows |
|---|---|
| [db-red-before.txt](db-red-before.txt) | TC-FR-005-PG16-03 on a template with the migration 022 DOWN applied (the migration 015 view): in a UTC session the bill due yesterday (Manila) reads unpaid; 1 failure |
| [db-behavior.txt](db-behavior.txt) | the behavior job on head 4d658ce: 51 tests, OK (1 skipped: the live URL adapter case), including TC-FR-005-PG16-03 and the explicit reverse chain TC-FR-006-PG16-03 through the 022 DOWN header |
| [database.txt](database.txt) | the database job on head 4d658ce: migrations 001 to 022, seeds, verify core and care with no mismatches, Drizzle mirror with no mismatches |
| [contract-red-before.txt](contract-red-before.txt) | this PR's contract suite on the ADR0035 record head 8d45d83 (contract 1.14.0): TC-NFR-API-001-CONTRACT-18 fails (version 1.14.0), 49 pass |

The contract suite on head 4d658ce passes 50 of 50 (local CI comment on the PR).

## App agreement tests (TC-FR-005-APP-12, TC-FR-016-APP-11)

The two cases run on PROP-DBB-D through the normal app connection and
through one whose session time zone puts current_date a day away from the
Asia/Manila date (UTC-12 before 20:00 Manila, UTC+14 after). No route, SQL
or contract change: every bill read takes its status from v_bill_paid.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | `app/tests/dashboard-billing.test.ts` on head 38abfc4 against a template with the migration 022 DOWN applied (the migration 015 view), run at 07:42 Asia/Manila on 2026-10-21 with server TimeZone Etc/UTC: TC-FR-005-APP-12 fails (the view and `GET /v1/bills` read the bill due yesterday, Manila, as unpaid) and TC-FR-016-APP-11 fails (that past-due bill reads unpaid, not overdue); the other 10 cases pass |

With migration 022 applied, the app suite on this PR's head is the record
(local CI comment on the PR).

# ADR0035 - Bill Status on the Asia/Manila Calendar Date

Status: Accepted 2026-10-21 (decided by Hark under delegation from CK
2026-10-21). CK asked that the ADR0030 open item on the derived bill status
be closed: a bill's overdue status and its past-due test should turn over on
the same day everywhere. CK delegated the ruling to Hark with the
instruction that no business rule is invented: where the requirements,
business rules, schema rulings, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the source;
where they are silent, it takes the narrowest reading and lists the point
under Open items. No independent review is recorded by this ADR.

Supersedes: nothing. It closes the first ADR0030 open item ("The derived
status in v_bill_paid (overdue versus unpaid) still follows the database
session's current_date (migration 015) ...") and extends ADR0030 D9 from the
past-due rule to the derived bill status. Every other ruling on bill money
(ADR0020 D4, ADR0021 D4, ADR0022, ADR0030 D3 to D7 and D12) stays in force,
including the order of the derived statuses (paid, then partial, then overdue
or unpaid).

## Context

What already decides these points:

- BR-PAY-05: "Payment status is derived on read: paid if paid >= due; partial
  if 0 < paid < due; unpaid if paid = 0 and now <= due; overdue if paid < due
  and now > due; the due-date boundary instant resolves per this formula."
  BR-PAY-07: "the clock moves unpaid to overdue on read". FR-005 and
  NFR-COR-004: the statuses are derived on read, never stored. The rule names
  "now" and a due date; it does not name a time zone.
- bill.due_date is a calendar date (migration 004; data-dictionary.md). The
  one derivation of the status is the view v_bill_paid (migration 004,
  replaced in migration 015 by ADR0021 D4): "WHEN current_date>b.due_date
  THEN 'overdue' ELSE 'unpaid'". current_date is the date in the database
  session's TimeZone setting, so the same instant reads a different day on a
  server set to UTC (the local CI PostgreSQL 16 reports TimeZone Etc/UTC) than in
  Manila. Between 00:00 and 08:00 Asia/Manila a UTC session is still on the
  previous day.
- ADR0020 D2: "the property operates in Manila"; history from/to are
  inclusive calendar dates in Asia/Manila. ADR0030 D9: "Past due" compares the
  due date with (now() AT TIME ZONE 'Asia/Manila')::date, "not the database
  session's current_date, so the day turns over at Manila midnight whatever
  the server's time zone. A bill due today is not past due (BR-PAY-05: now >
  due)." ADR0032 D1 applies the same Manila date to the billing-run date
  guard. The web shows dates in Asia/Manila.
- ADR0030, Open items: GET /v1/bills?status=overdue and the statement status
  can differ from the dashboard's past-due rule for the hours when the
  server's date and the Asia/Manila date differ; "Moving the status to the
  Manila day is a view migration and is not made here."
- Contract 1.14.0, wire-rules.md (Rulings applied in 1.10.0, Bill list
  filters): "status=overdue keeps its meaning, the derived status of the
  statement (nothing settled and the database current_date after the due
  date)." The status clock is therefore published wire behavior, and
  changing it is a contract change in its own PR (CONTRIBUTING.md section 6;
  AGENTS.md prohibited 3).
- Who reads the status: every statement and bill read
  (app/rent/statement-routes.ts: GET /v1/statements, /v1/statements/{id},
  /v1/tenants/{id}/statements, /v1/bills with its status filter, /v1/bills/{id},
  /v1/history/billing), the tenant's statement screens, the printable
  statement and the staff bill list (web/src/pages/Statements.tsx, Print.tsx,
  Bills.tsx). The dashboard's overdue figure and GET /v1/bills?pastDue=true
  already use the Manila date (app/rent/statement-routes.ts PAST_DUE,
  app/care/dashboard-routes.ts).

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | The day of "now" | Wherever a bill's status or past-due test compares "now" with the bill's due date, "now" is the Asia/Manila calendar date of the read, (now() AT TIME ZONE 'Asia/Manila')::date, never the database session's current_date. The day turns over at Asia/Manila midnight whatever the server's or the session's time zone. | BR-PAY-05; BR-PAY-07; ADR0020 D2 (the property operates in Manila); ADR0030 D9; ADR0032 D1 |
| D2 | The derived status | v_bill_paid keeps its four statuses and their order: paid when the settled sum reaches billed, partial when it is above zero, otherwise overdue when the Asia/Manila date is after due_date, else unpaid. Only the clock of the third branch changes. A bill due today (Manila) is unpaid, a bill due yesterday (Manila) with nothing settled is overdue, at every hour and in every session time zone. No column, money value or other branch changes. | BR-PAY-05 (now > due); ADR0021 D4 (status order); ADR0030 amendment design (b) (partial keeps precedence) |
| D3 | Past due | ADR0030 D5, D9 and D12 are unchanged: past due is balance above zero and due_date before the Asia/Manila date of the read, partly paid or not. With D2 a bill with nothing settled is past due exactly when its status is overdue, at every hour; a partly paid bill past its due date still reads partial and is past due. | ADR0030 D5, D9, D12 |
| D4 | Where it is applied | Once, in the view: a new migration replaces v_bill_paid with CREATE OR REPLACE VIEW (same columns, same order, same grants), so every read that takes the status from the view (statements, bills, the status filter, billing history, the web screens) follows D1 without an application change. Any other view or function that derives a bill's status from current_date is replaced in the same migration; the migration's DOWN restores the migration 015 body. Applied migrations are not edited (AGENTS.md prohibited 4). | AGENTS.md prohibited 4; CONTRIBUTING.md section 1 (migrations immutable once applied); ADR0030 Open items (a view migration) |
| D5 | Wire | The meaning of status=overdue and of Statement.status changes for the hours when the session date and the Asia/Manila date differ, so the change is published as a contract minor version in its own PR: wire-rules.md states the Manila date for the derived status. No path, field, schema, enum value or Problem code is added or removed. | wire-rules.md (Rulings applied in 1.10.0, Bill list filters); CONTRIBUTING.md section 6; AGENTS.md prohibited 3 |
| D6 | Requirement trace | FR-005 (derived statuses, BR-PAY-05, BR-PAY-07) for the view and the bill reads; FR-016 for the dashboard figure that must agree with them. No new requirement ID and no new business rule: BR-PAY-05 already defines the statuses, and this record only fixes which calendar day "now" is. | docs/01-requirements/rtm.md FR-005, FR-016 |

## Open items

- Other date rules still use the database session's current_date and are not
  bill status, so they are not changed here: a maintenance task is overdue
  when pending and due before current_date (ADR0028, wire-rules.md Task
  reads, app/care/inspection-maintenance-routes.ts), and a current stay is a
  stay containing current_date (ADR0020 D1, the migration 011/012 capacity
  guard, the space, dashboard occupancy and tenant report reads). Whether they
  should also turn over at Manila midnight needs its own ruling; the capacity
  guard is DDL.
- The application could set the session TimeZone to Asia/Manila on every
  connection instead, which would move every current_date rule at once. That
  is a server configuration choice that no document makes and that would
  change the rules above without a ruling, so it is not made here.
- The reminder worker is not built (ADR0027 D10 open item); when it is, it
  should read overdue from the view, not compute its own day.
- The data dictionary entry for v_bill_paid, the RTM rows and the test cases
  are updated by the contract and app PRs, not by this record.

## RTM and change log

- docs/00-pm/change-log.md gains one Scope row for this record (this PR) and
  one Contract row for contract 1.15.0 and the migration (the contract PR).
- docs/01-requirements/rtm.md: the FR-005 row gains the database boundary test
  of the view (contract PR) and the app agreement tests (app PR); the FR-016
  row gains the dashboard agreement test (app PR). The test IDs are given in
  those PRs.

## Consequences

- For the hours each day when the session date and the Asia/Manila date
  differ (00:00 to 08:00 Asia/Manila on a UTC server), a bill with nothing
  settled whose due date was the previous Manila day now reads overdue
  instead of unpaid, and status=overdue lists it. At every other hour nothing
  changes. On a server whose session time zone is already Asia/Manila nothing
  changes at all.
- Bill status, GET /v1/bills?status=overdue, GET /v1/bills?pastDue=true and
  the dashboard's overdue figure agree on the day at every hour; for a bill
  with nothing settled, overdue and past due are the same set.
- The golden numbers, the fixtures in db/seeds and the demo seed do not
  change: no stored value or money value changes, and only the status of a
  bill with nothing settled, on the first Manila day after its due date and
  during the hours named above, reads differently.
- (now() AT TIME ZONE 'Asia/Manila')::date is stable within a statement, as
  current_date is, so the view's plans and the money values are unchanged.
- Three PRs follow this record, stacked: this record; the contract PR
  (contract 1.15.0 and the view migration with a real DOWN, wire-rules.md,
  the version lines and histories, db/README.md, the data dictionary, the
  contract regressions and a database test that pins a bill due today in
  Manila while UTC is still the previous day); the app PR (tests proving the
  statement status, status=overdue, pastDue and the dashboard figure agree
  with the view at the Manila boundary). No web change: the web shows the
  status the server sends.

Sources: CK's request and delegation (2026-10-21);
docs/01-requirements/business-rules.md (BR-PAY-05, BR-PAY-07);
docs/01-requirements/prd.md (FR-005, FR-016); docs/01-requirements/nfr.md
(NFR-COR-004); db/migrations/004_billing.sql and 015_credit_forward.sql
(v_bill_paid); contracts/wire-rules.md (Rulings applied in 1.10.0, 1.11.0
and 1.12.0); app/rent/statement-routes.ts; app/care/dashboard-routes.ts;
app/care/inspection-maintenance-routes.ts; docs/decisions/0020, 0021, 0028,
0030 and 0032.

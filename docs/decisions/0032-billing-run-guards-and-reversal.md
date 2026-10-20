# ADR0032 - Billing Run Date Guard, Bill Numbers and Run Reversal

Status: Accepted 2026-10-20 (decided by Hark under delegation from CK
2026-10-20). CK asked that the open items of ADR0027 on `POST
/v1/billing/runs` be closed as far as the requirements support them: a
billing-date guard, the bill number collision of two cycles starting in the
same month, a reversal of a run that has no money applied, and rent proration
only if a document defines it. CK delegated the rulings to Hark with the
instruction that no business rule is invented: where the requirements,
business rules, schema rulings, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the source;
where they are silent, it takes the narrowest reading and lists the point
under Open items. No independent review is recorded by this ADR.

Supersedes, in part: ADR0027 D7 (the bill number of a cycle that does not
start on the first day of a month, D2 below), ADR0027 D2 (the order of
answers gains the date refusal, D1 below) and the ADR0027 open items "No date
guard", "Bill numbers follow the demo", "No reversal of a posted run" and
"The wire-rules.md text does not yet spell out D2, D3, D7 and D9". Every other
ADR0027 ruling stays in force, including D5 (full monthly rent, no
proration).

## Context

What already decides these points:

- BR-BILL-01: "Rent is generated per active tenancy on the configured billing
  date for the cycle, based on the tenancy agreement." FR-003: "Generate rent
  per active tenancy on the configured billing date". The billing date is a
  column of the cycle (billing_cycle.billing_date, "Billing run date",
  data-dictionary.md); BR-BILL-08 constrains it only by due_date >=
  billing_date. The demo and golden cycles bill in arrears: billing_date is
  the period's exclusive end (seed 001: period 2026-09-01 to 2026-10-01,
  billing date 2026-10-01; app/demo/seed-demo.ts MONTHS).
- ADR0030 D9: a date rule compares with the Asia/Manila calendar date of the
  request, (now() AT TIME ZONE 'Asia/Manila')::date, not the database
  session's current_date.
- BR-BILL-08: UQ(property_id, period_start), so a property has at most one
  cycle starting on a given day, but two cycles of one property may start in
  the same calendar month. ADR0027 D7 numbers a regular bill
  `BILL-<YYYY-MM of period_start>-<tenancyCode>`, so the second such cycle
  cannot bill a stay the first one billed (409). BR-STMT-05: "Bill numbers
  and visible codes (BILL-..., U-1205, TEN-1205-03) are display labels, never
  authorization inputs." No document fixes the format. The tenancy close
  numbers a final bill `FINAL-<cycleCode>-<tenancyCode>`
  (app/rent/tenancy-write-routes.ts). Cycle codes are unique
  (uq_billing_cycle_code) and match ^[A-Z][A-Z0-9-]*$ (contract PublicCode).
  A tenancy belongs to one property.
- FR-006: "Occupancy, billing, and payment ledgers are append-only;
  corrections are reversals or new rows". BR-BILL-10: "Posted financial
  records are immutable: corrections are reversals or new rows, never UPDATE
  of posted bill items or allocations." BR-BILL-11: bill, bill_item,
  utility_allocation and payment are append-only. BR-UTIL-17 and SR-07: any
  correction after posting is a reversal or new row and the original snapshot
  is retained. BR-BILL-07: item key adj:<n>; only kind adjustment may be
  negative. The bill adjustment route (`POST /v1/bills/{id}/adjustments`,
  wire-rules.md "Add corrections as audited nonzero adjustments") appends one
  adjustment line adj:<n>, n the bill's adjustment count plus one, under the
  bill row lock.
- Money that moves against a bill: a payment (BR-PAY-01..03), credit applied
  from an earlier overpayment (credit_application, ADR0021 D3, also written
  by the migration 015 trigger when the run inserts a line, ADR0027 D11) and
  a deposit apply (deposit_settlement kind deposit_apply, final bills only,
  SR-08). Balance and status are derived by v_bill_paid (ADR0021 D4).
- Migrations 012 and 013: a posted cycle refuses charge changes and new
  regular rent lines. ADR0027 D3: a run on a posted cycle is a zero-write
  existing result.
- Proration: BR-UTIL-10 prorates only occupancy_day utility shares ("mid-cycle
  move-in prorates"). No requirement, business rule, schema ruling or use
  case prorates rent; BR-BILL-01 and BR-TEN-04 bill the tenancy agreement's
  pinned rate, which is monthly_rent.
- NFR-SEC-005 and BR-AUTH-17: billing runs are limited to 5 per minute.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Billing-date guard | After the cycle row lock and the ADR0027 D3 posted-cycle answer, a run on an open cycle whose billing_date is after the Asia/Manila calendar date of the request is 422 UNPROCESSABLE with rule FR-003, a detail naming the billing date and details path cycleCode, answered before the ADR0027 D9 charge refusals and with zero writes. A run on or after the billing date is accepted, however late: no document refuses a late run. There is no separate period-start refusal: a cycle billed in arrears (every demo and golden cycle) is refused before its billing date, which is on or after the period's end, so its period has already run; a cycle configured to bill before its period starts (BR-BILL-08 allows it) runs on its billing date, because BR-BILL-01 ties generation to the configured billing date and to nothing else. The new ADR0027 D2 order is: core guards, billing runs bucket, cycle under scope (404, also before a replay), same-key replay or KEY_REUSE, cycle lock, posted cycle (200), billing date (422 FR-003), charge refusals (422 FR-004), taken bill number (409). | BR-BILL-01; FR-003; BR-BILL-08; data-dictionary.md billing_cycle.billing_date; ADR0030 D9 (Asia/Manila date of the request); wire-rules.md (422 carries the rule) |
| D2 | Bill number | A cycle whose period_start is the first day of a month keeps `BILL-<YYYY-MM of period_start>-<tenancyCode>` (every demo and golden cycle, so no existing number changes). A cycle whose period_start is any other day numbers its bills `BILL-<cycleCode>-<tenancyCode>`, the pattern of the final bill `FINAL-<cycleCode>-<tenancyCode>`. Because a property has one cycle per start day, only one cycle of a property can start on the first of a given month, cycle codes are unique and start with a letter while the month form starts with a digit, and a stay belongs to one property, two runs never produce the same number for one stay. The ADR0027 D7 409 DUPLICATE_RESOURCE naming cycleCode stays for a stay that already has a regular bill in the cycle, or a number already held by a row the run did not write. | BR-STMT-05 (bill numbers are display labels); BR-BILL-08 (UQ property_id, period_start); uq_bill_number; uq_billing_cycle_code; contract PublicCode pattern; tenancy close FINAL-<cycleCode>-<tenancyCode> |
| D3 | Reversal route | A posted run is reversed by `POST /v1/billing/runs/{id}/reversal`, id the cycleCode, body BillingRunReversal {reason} (a nonempty string, the Adjustment.reason shape). Roles admin and landlord, scope property (admin any property, a landlord on a current grant), Origin, CSRF and Idempotency-Key like every domain write, in the billing runs bucket (5 per minute per user, shared with the run). The answer is 201 MutationResult with resultId the cycleCode, resource billing_cycle and code POSTED (a reversal is posted rows, like an adjustment or a payout). This is a new path and schema: contract 1.12.0, in its own PR. Requirement trace FR-006 (corrections are reversals), FR-003, FR-024; no new requirement ID. | FR-006; BR-BILL-10; BR-UTIL-17; SR-07; NFR-SEC-005; ADR0027 D1 (route shape); AGENTS.md prohibited 2 and 3 |
| D4 | Order of answers on the reversal | Core guards (role, Origin, CSRF, body, Idempotency-Key); the billing runs bucket (429 RATE_LIMITED with Retry-After); the cycle under staff scope (an unknown or out-of-scope cycleCode is the same 404), also before a replay; a same-key replay (200 DUPLICATE_IGNORED) or 422 KEY_REUSE; the cycle row lock (FOR UPDATE, first); a cycle already reversed answers 200 MutationResult (resultId the cycleCode, resource billing_cycle, code POSTED, X-Idempotent-Replay false) with no write, no audit row and no replay record, the ADR0027 D3 pattern; an open cycle is 422 UNPROCESSABLE rule FR-006 (nothing is posted, so nothing is reversed); then the run's bills are locked in bill_id order; then money moved (D5) is 409 ALREADY_PAID naming cycleCode. A refusal writes nothing. | ADR0027 D2 and D3; wire-rules.md (scope before replay; 404 before any state answer); SR-10 and BR-BILL-13 (cycle, then bill locks) |
| D5 | When money has moved | The run's bills are the regular bills of the cycle (ADR0027 D4; a final bill that names the cycle is written by the tenancy close, not by the run, and is neither checked nor reversed). Money has moved when any of them has a payment row, a credit_application row (credit consumed by it, including credit the migration 015 trigger applied when the run wrote its lines) or a deposit_settlement row that links it. Then the reversal is refused (D4), because negating the bill would leave a payment, credit or deposit against a zero bill. | FR-003; BR-PAY-01..06; ADR0021 D3 and D4; ADR0027 D11; SR-08 |
| D6 | What the reversal writes | In one transaction: for each run bill in bill_id order whose run lines (item_key rent and util:<charge_id>) sum to a nonzero amount, one adjustment line with item_key adj:<n> (n the bill's adjustment count plus one, the adjustment route's rule), kind adjustment, amount the negated sum of those run lines, description "Billing run reversed: <reason>". A later adjustment, if any, is not negated: it is its own correction. Bills, run lines, allocations, their snapshots and the reminder outbox rows are kept (append-only); the cycle stays posted, so its charges stay locked (migrations 012 and 013) and a run on it keeps answering ADR0027 D3. One billing_run_reversal row records the cycle, the reason, the actor and the time (D8). One audit row BILLING_RUN_REVERSAL on target billing_cycle, targetId the cycleCode, the cycle's property, before {status: posted, reversed: false}, after {status: posted, reversed: true, billCount, lineCount, reversedCentavos, reason}. | FR-006; BR-BILL-07; BR-BILL-10; BR-BILL-11; BR-UTIL-17; SR-07; INV-IMMUT-001; BR-AUTH-16; adjustment route (adj:<n>) |
| D7 | Reads | BillingCycle (GET /v1/billing/cycles, GET /v1/billing/runs, GET /v1/billing/runs/{id}) gains the required, nullable reversedAt (date-time of the reversal, null when the run is not reversed). status keeps open and posted; a reversed run is posted with a reversedAt. Bills read as before: a reversed bill's billed is its run lines plus the negating line, so it reads zero billed and zero balance. | BR-BILL-06 (derived money); ADR0021 D4; contract BillingCycle |
| D8 | Storage | Migration 021, in the contract PR: table billing_run_reversal (cycle_id bigint primary key and foreign key to billing_cycle, reason text NOT NULL nonempty, reversed_by uuid NOT NULL foreign key to app_user, reversed_at timestamptz NOT NULL default now()), append-only like the other ledger tables; a guard trigger refuses (23514) a row for a cycle that is not posted or whose regular bills carry a payment, credit application or deposit settlement (D5), so the database holds the rule even outside the route; lintel_app may SELECT and INSERT. The primary key keeps one reversal per cycle. | AGENTS.md prohibited 2, 4 and 5; BR-BILL-11; INV-IMMUT-001; db/migrations 004, 015, 016 |
| D9 | Concurrency | The reversal takes the cycle lock first, then the bill locks in bill_id order, then reads money and writes. A concurrent second reversal waits on the cycle lock and gets the D4 already-reversed answer. A payment on a run bill takes the bill lock (guard_payment): if it commits first the reversal answers 409; if it waits on the reversal's bill lock it commits after the reversal (see Open items). A concurrent run waits on the cycle lock and answers ADR0027 D3. | BR-BILL-03; BR-BILL-13; SR-10; BR-PAY-03; ADR0027 D12 |
| D10 | Rent proration | Not defined by any document, so not built: ADR0027 D5 stays (full monthly rent of the pinned rate for every stay that overlaps the period). The point stays an open item. | BR-BILL-01; BR-TEN-04; BR-UTIL-10 (prorates utility shares only); AGENTS.md prohibited 1 |
| D11 | Wire rules | Contract 1.12.0 publishes in wire-rules.md the run answers ADR0027 D2 (as amended by D1), D3, D7 (as amended by D2) and D9, and the reversal answers D3 to D7 of this record. | ADR0027 open item (wire-rules.md does not spell out D2, D3, D7, D9) |

## Open items

- Rent proration (D10): a stay that starts or ends inside the period is
  billed the full monthly rent; a transfer or move-out inside the period
  bills two full rents for that month when both stays overlap it. A formula
  (days, a 30-day month, a minimum) needs a requirement first.
- A cycle billed in advance (billing_date before period_start) can be run
  before its period starts (D1). No document says whether advance billing is
  allowed; the cycle create route accepts it (BR-BILL-08 checks due_date >=
  billing_date only).
- A run posted long after its billing date is accepted (D1); no document
  sets a deadline.
- After a reversal the period cannot be billed again: the cycle stays posted,
  its charges stay locked, UQ(property_id, period_start) refuses a second
  cycle on the same start day, and uq_bill_cycle_tenancy_kind refuses a
  second regular bill. Rebilling a reversed period needs a rule (a
  replacement cycle, or reopening) that no document gives.
- A payment recorded on a reversed bill (including one that waited on the
  reversal's bill lock, D9) is accepted as an overpayment and becomes credit
  forward (ADR0021); no document says whether a payment on a reversed bill is
  refused.
- A reversed bill reads billed 0 and status paid (v_bill_paid: settled 0 >=
  billed 0); no document names a reversed status, and the statement reads do
  not show one. The bill's lines show the run lines and the negating line.
- The reminder outbox rows of a reversed run stay pending (D6); the worker,
  not built, must check the derived balance when it sends (the ADR0027 D10
  open item).
- The dashboard's latest posted cycle (ADR0030 D6) can be a reversed run; its
  billed and collected read zero.
- Partial reversal (one bill of a run) is the existing bill adjustment route;
  no per-bill reversal is added.
- Every other ADR0027 open item not closed above stays open (restriction read
  at run time, fixed shares without every occupant, occupancy_day
  days_total, unit-grain stays and room charges, zero allocation rows, the
  rent line wording, NFR-PERF-001).

## Consequences

Three PRs follow this record, stacked: the contract PR (contract 1.12.0 and
migration 021: the reversal path and BillingRunReversal schema, the required
nullable BillingCycle.reversedAt, wire-rules.md for D11, the billing_run_reversal
table and guard, the Drizzle mirror and data dictionary rows, and the minimal
app fill so every response matches 1.12.0); the app PR (D1 and D2 on the run,
the reversal rules D4 to D7, tests on real PostgreSQL 16 with red-before and
mutation controls; the existing run tests move their cycles to billing dates
already past); no web PR, because no staff billing-run screen exists (the
dashboard shows the latest run read-only and has no run control). The golden
numbers, the fixtures in db/seeds and the demo bill numbers do not change.

Sources: CK's request and delegation (2026-10-20);
docs/01-requirements/prd.md (FR-003, FR-006, FR-024);
docs/01-requirements/business-rules.md (BR-BILL-01, 07, 08, 10, 11, 13;
BR-UTIL-10, 17; BR-STMT-05; BR-TEN-04; BR-PAY-01..06; BR-AUTH-16, 17);
docs/01-requirements/nfr.md (NFR-SEC-005); docs/02-data/schema-rulings.md
(SR-07, SR-08, SR-10); docs/02-data/data-dictionary.md (billing_cycle);
db/migrations/004, 012, 013, 015 and 016; db/seeds/001_core1205.sql;
app/demo/seed-demo.ts; app/rent/billing-run-routes.ts,
deposit-adjustment-routes.ts and tenancy-write-routes.ts;
contracts/openapi.yaml 1.10.0; contracts/wire-rules.md;
docs/decisions/0021, 0027 and 0030.

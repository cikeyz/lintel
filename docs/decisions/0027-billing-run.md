# ADR0027 - The Billing Run

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK
2026-10-19). CK asked for `POST /v1/billing/runs` and delegated the open
implementation rulings to Hark, with the instruction that no business rule is
invented: where the requirements, business rules, schema rulings, applied DDL,
the published contract or an accepted ADR already decide a point, this ADR
follows it and names the source; where they are silent, it takes the narrowest
reading that matches the demo seed's run SQL (app/demo/seed-demo.ts
billingRun()) and the schema, and lists the point under Open items. No
independent review is recorded by this ADR.

Supersedes, in part: ADR0026's consequence "The demo billing run is seed SQL,
not the billing engine. When POST /v1/billing/runs is built, the seed moves to
the route and this ruling is updated by a superseding record." D15 below is
that record. Every other ADR0026 ruling stays in force.

## Context

The contract has published the run since 1.0.0: `POST /v1/billing/runs` with
body BillingRun (cycleCode), a MutationResult on 200 ("Original committed
minimal result, or existing posted cycle result, with zero new domain writes")
or 201, problems 400/401/403/404/409/422/429/500, roles admin and landlord,
scope property, requirements FR-003, FR-004, FR-005, FR-025 and FR-024,
x-idempotency committed-domain-key and x-origin-required true
(contracts/openapi.yaml, routes.json, endpoint-inventory.md). The route is not
built; the demo seed posts each cycle with direct SQL as lintel_app.

What already decides the run:

- ADR0020 D3: "A run is the one posting of a billing cycle: billing_cycle
  carries run_idempotency_key (UNIQUE) and posted_at, and a second run on a
  posted cycle is a zero-write existing result." wire-rules.md: "An
  already-posted billing cycle is a zero-write existing-result path, not a
  second audit or bill run."
- UC-02 (main flow): "Lock the cycle, then applicable rows in the shared
  order. Snapshot eligible period occupants and rule inputs; generate regular
  rent lines and exact utility allocations using integer centavos/Largest
  Remainder with tenancy_id ASC tie-break. Insert regular bills by (cycle,
  tenancy, kind), item/allocation unique keys, audit and reminder queue facts.
  Verify per-charge SUM equality before setting posted and committing."
  Alternate flows: "Posted rerun returns the existing result with zero writes.
  Missing/ambiguous rule, invalid fixed shares, positive zero-denominator
  charge or a one-cent mismatch rolls back the whole run. An empty scope with
  no charge creates no money rows."
- BR-BILL-01..05, 07, 13..15, 17; BR-UTIL-01..16; BR-TEN-04; BR-STMT-01;
  BR-AUTH-06, 16, 17; SR-03, SR-04, SR-10, SR-13, SR-17; NFR-SEC-005 (billing
  runs 5/min); NFR-TX-001; NFR-CONC-004.
- Migration 004: billing_cycle (status open/posted, run_idempotency_key
  UNIQUE, posted_at), bill (uq_bill_number, uq_bill_cycle_tenancy_kind),
  bill_item (uq_bill_item_key, item keys per BR-BILL-07), utility_allocation
  (inputs snapshot columns), guard_cycle (per-charge zero variance before
  posting), guard_allocation (recipient and single-rule checks), the outbox of
  migration 005 (topic reminder, UNIQUE event_key). Migrations 012/013 (a
  posted cycle refuses charge changes and new regular rent lines), 015 (open
  credit is applied to a new line's bill by the credit_item trigger,
  ADR0021) and 016 (ADR0022).
- Seed 001_core1205 (the run-1 snapshot): one regular bill per stay with the
  pinned rent and one line per positive allocation, a reminder outbox row per
  regular bill keyed `REMINDER:<cycle_id>:<tenancy_id>:<date>` with the date
  one day after the due date, then the posting.
- The demo seed's run SQL: recipients are the property's stays overlapping the
  period; equal and room-based shares by Largest Remainder over equal weights
  with leftover centavos by tenancy_id ascending; one regular bill per stay
  numbered `BILL-<YYYY-MM>-<tenancyCode>` with issue date the billing date and
  the cycle's due date; a rent line (`rent`, full monthly rent of the pinned
  rate, "Bed space rent, <Month YYYY>") and one utility line per positive
  allocation (`util:<charge_id>`, the charge description); then the posting.

Neither a migration nor a contract change is needed: the schema already holds
every column the run writes, and the published contract already declares the
path, body, statuses, Problem codes and MutationResult the route returns.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Route and result | The run is the published `POST /v1/billing/runs` with BillingRun {cycleCode}. A first run answers 201 MutationResult with resultId the cycleCode, resource billing_cycle and code POSTED. No new path, field, schema or Problem code; no migration. | contracts/openapi.yaml; ADR0020 D3 (the run is the cycle posting); MutationResult code enum (POSTED); AGENTS.md prohibited 2 and 3 |
| D2 | Order of answers | Role, Origin, CSRF, body and Idempotency-Key guards first; then the billing runs bucket (5 per minute per authenticated user, hit before the body is read, the payments precedent; 429 RATE_LIMITED with Retry-After); then the cycle under staff scope (an unknown or out-of-scope cycleCode is the same 404), checked before a replay as well, so a caller who lost the grant gets 404; then a same-key replay (200 DUPLICATE_IGNORED, X-Idempotent-Replay true) or 422 KEY_REUSE for a changed body; then the cycle row lock; then a posted cycle (D3); then the 422 refusals of D9 in charge order; then a taken bill number (D7). A refusal writes nothing: no allocation, bill, line, outbox row, posting, audit row or replay record. | wire-rules.md (scope before replay; 404 before any state answer; replay never 201); NFR-SEC-005 and BR-AUTH-17 (billing runs 5/min); app/README.md payments bucket precedent |
| D3 | Run on a posted cycle | After the cycle lock, a cycle that is already posted answers 200 MutationResult with resultId the cycleCode, resource billing_cycle and code POSTED, X-Idempotent-Replay false (it is not a same-key replay), and writes nothing: no audit row and no replay record, so the same key sent again gets the same 200 answer. This holds for a cycle posted by another key, another user or a seed. | ADR0020 D3; wire-rules.md (zero-write existing-result path, not a second audit); BR-BILL-03 (a second run sees the posted cycle and exits with zero writes); openapi.yaml 200 description |
| D4 | Who is billed | Every stay of the cycle's property whose stay overlaps the half-open period [period_start, period_end) and whose status is not cancelled, in tenancy_id order, gets exactly one regular bill. An ended stay that overlaps the period gets its regular bill as well; its final bill is not touched (final bills never copy regular money). A cancelled stay is excluded because a cancelled booking never occupied the space (guard_tenancy ignores it). | BR-BILL-01, BR-BILL-04, BR-OCC-12, BR-STMT-01, SR-17; guard_allocation and guard_charge (stay overlaps the period); demo run SQL (overlap, no status filter, no cancelled stay in the data) |
| D5 | Rent line | The rent line is the full monthly_rent of the stay's pinned rate (whether or not that rate is still active), item_key rent, kind rent, description "<Bed space / Room / Unit> rent, <Month YYYY>" from the stay's grain and the period_start month. No proration. A rent of zero writes no rent line (ck_bill_item_amount; the included-zero display-only rule). | BR-BILL-01, BR-BILL-07, BR-TEN-04, BR-UTIL-07; demo run SQL and seed 001 (full pinned rent) |
| D6 | Utility allocation | Each charge of the cycle, in charge_id order, needs exactly one active matching rule (property, unit or none, scope, utility type or none). Recipients follow the charge scope among the D4 stays: unit, every stay in the unit at any grain; room, the room- and bed-grain stays in that room; individual, the charge's tenancy only, one row with the full amount and occupant_count 1, whatever the method. In unit and room scope a stay whose space reads restricted at run time (ADR0020 D1: a bed when the bed or its room is restricted, a room when it is restricted, a unit when any room or bed in it is) is not a recipient and gets no allocation row; it keeps its rent line. Methods: equal and room_based, floor of total/N with the leftover centavos by Largest Remainder (equal weights, so tenancy_id ascending), occupant_count N; occupancy_day, weights are the stay's days inside the period (days_present) and days_total is their sum D over the recipients, exact shares total x days_present / D, floor plus Largest Remainder (largest fractional remainder, then tenancy_id ascending); fixed, params.fixedShares either all amountCentavos summing to the charge amount (stored as fixed_amount) or all pctBasisPoints summing to 10000 (shares total x bp / 10000 by Largest Remainder, stored as fixed_pct = bp / 100), each share naming a different eligible recipient; an eligible recipient without a share gets no row. A computed share of zero is stored as a zero allocation row (the demo SQL does the same) and gets no bill line. | BR-UTIL-01..05, 08..15, BR-UTIL-16, BR-BILL-14, BR-BILL-17, UC-02, SR-04; guard_allocation (recipient and single-rule checks, unit-grain stays cannot take a room charge); rule writes store fixedShares by tenancyCode (contract params); ADR0020 D1 and D11 (fixed_pct as basis points / 100); demo run SQL |
| D7 | Bill identity | Bill number `BILL-<YYYY-MM of period_start>-<tenancyCode>`, kind regular, issue date the cycle's billing_date, due date the cycle's due_date; lines in order rent, then `util:<charge_id>` per positive allocation in charge order with the charge description. A bill number that is already taken (a second cycle of the same property that starts in the same calendar month) or an existing regular bill for the stay in the cycle is 409 DUPLICATE_RESOURCE naming cycleCode, and the whole run rolls back. | demo run SQL (number, dates, lines); BR-BILL-04, BR-BILL-07; uq_bill_number, uq_bill_cycle_tenancy_kind; wire-rules.md 1.1.0 (a create that collides with a unique business key is 409 DUPLICATE_RESOURCE naming the field) |
| D8 | Posting | After the writes, the cycle is set to status posted with posted_at now() and run_idempotency_key the SHA-256 hex of the caller's user id, the canonical route and the Idempotency-Key, so no raw client value is stored and the UNIQUE key cannot clash across callers. guard_cycle re-checks the per-charge zero variance at this point. | ADR0020 D3; BR-BILL-05 (Idempotency-Key mapped to the cycle); BR-UTIL-06; guard_cycle; wire-rules.md (persist hashes) |
| D9 | Refusals | Each is 422 UNPROCESSABLE with rule FR-004, the reason and the chargeCode in detail and details path cycleCode, answered before any write: no active matching rule, more than one matching rule, an included rule matching a positive charge, invalid fixed shares (a mix of amounts and percentages, a wrong sum, a repeated tenancy, or a share for a stay that is not an eligible recipient), and a positive charge with no eligible recipient. | BR-UTIL-15, BR-UTIL-07, SR-04, BR-BILL-17, BR-BILL-15, BR-UTIL-13; UC-02 alternate flows; wire-rules.md (422 carries the rule) |
| D10 | Reminder queue facts | The run writes one outbox row per regular bill it creates: aggregate bill, topic reminder, event_key `REMINDER:<cycle_id>:<tenancy_id>:<due_date + 1 day>`, payload {bill_number}, status pending, ON CONFLICT DO NOTHING. Whether the bill is still unpaid on that day is for the reminder worker, which is not built. | UC-02 ("audit and reminder queue facts"); BR-BILL-12, BR-BILL-16, SR-13, BR-AUTH-16; FR-025; seed 001 (key format and date) |
| D11 | Credit forward | The run applies no credit itself. Each line insert fires the migration 015 credit_item trigger, which applies the tenancy's open credit to the new bill (ADR0021 D3) under the tenancy credit lock, taken after the cycle and bill locks. | ADR0021 D3, D7; migration 015; SR-10; BR-BILL-13 |
| D12 | Transaction and concurrency | One transaction holds the cycle lock (FOR UPDATE, first), the reads, the allocations, the bills and lines, the outbox rows, the posting and the audit row; any error rolls back every row (an unexpected failure is 500 INTERNAL). A concurrent run with another key waits on the cycle lock and then gets the D3 answer, so the cycle posts once. A concurrent same-key twin waits on the replay lock and replays. A utility charge created on the cycle while the run holds it waits on the cycle lock (guard_charge) and is refused once the cycle is posted (the existing 422 rule FR-004). | BR-BILL-02, BR-BILL-03, BR-BILL-13, NFR-TX-001, NFR-CONC-004; migrations 012 and 013; app/README.md utility charge create |
| D13 | Audit | One BILLING_RUN row on target billing_cycle with targetId the cycleCode and the cycle's property: before {status: open}, after {status: posted, billCount, lineCount, allocationCount, reminderCount, billedCentavos}. | BR-AUTH-16; the audit row of every other domain write |
| D14 | Empty scope | A cycle with stays and no charge posts rent-only bills. A cycle with no stay and no charge posts with no bill, line or allocation. A cycle with a positive charge and no eligible recipient is refused (D9). | BR-BILL-15, SR-04, UC-02 ("An empty scope with no charge creates no money rows") |
| D15 | Demo seed | app/demo/seed-demo.ts posts each cycle through `POST /v1/billing/runs` as the property's staff account instead of SQL. The demo data (equal and room_based rules, bed stays, no restriction) produces the same bills, numbers, lines and amounts as the SQL it replaces. | ADR0026 consequence (superseded in part above) |

## Open items

- Rent proration: a stay that starts or ends inside the period is billed the
  full monthly rent (D5). No document prorates rent; BR-UTIL-10 prorates only
  occupancy_day utility shares. A transfer or move-out inside the period
  therefore bills two full rents for that month if both stays overlap it.
- Restriction is read at run time (D6). BR-UTIL-16 says clearance restores
  eligibility "with no retroactive rebill", but no document says whether a
  space restricted for part of the period shares that period's charges.
- Bill numbers follow the demo (D7), so two cycles of one property that start
  in the same calendar month cannot both bill the same stay (409). No
  document fixes the bill number format.
- No date guard: a run may be posted before the billing date or long after it
  (the demo SQL has none). BR-BILL-01 says rent is generated "on the
  configured billing date" without saying whether an early run is refused.
- A reminder row is queued for every regular bill (D10), including one paid
  before its due date; the worker must check the derived status when it
  sends. The worker is not built, so the rows stay pending.
- Fixed shares: an eligible recipient without a share gets nothing (D6); no
  document says whether every occupant must hold a share. A rule write still
  does not validate shares (app/README.md gap).
- occupancy_day stores days_total as the recipients' summed days D, the
  denominator that makes the shares sum to the charge; BR-UTIL-10 names the
  snapshot without defining days_total.
- A unit-grain stay never takes a room charge (guard_allocation) and reads
  restricted when any room or bed of its unit is restricted (ADR0020 D1).
- Zero shares are stored as zero allocation rows (D6) while restricted stays
  get no row; BR-UTIL-16 says "zero goes to the restricted bed" without saying
  whether a row is written.
- No reversal of a posted run: corrections stay audited adjustments
  (BR-BILL-10, POST /v1/bills/{id}/adjustments).
- The rent line wording (D5) is a display label chosen to match the demo.
- NFR-PERF-001 (5 s for the 1205 seed on the defense laptop) is not measured
  by this ADR.
- The wire-rules.md text does not yet spell out D2, D3, D7 and D9; a later
  contract minor version may publish them without any path, field, schema or
  Problem code change.

## Consequences

No migration and no contract change. The app/rent PR builds the route with
tests on real PostgreSQL 16 for the first run, the replay, the posted-cycle
answer, scope, roles, wire errors, each 409 and 422, a concurrent pair, a
rollback and the audit row, and moves the demo seed to the route (D15). The
golden numbers and the fixtures in db/seeds do not change.

Sources: CK's request and delegation (2026-10-19); contracts/openapi.yaml
(POST /v1/billing/runs, BillingRun, MutationResult); contracts/wire-rules.md;
docs/01-requirements/prd.md (FR-003, FR-004, FR-005, FR-024, FR-025);
docs/01-requirements/business-rules.md (BR-BILL-01..17, BR-UTIL-01..17,
BR-TEN-04, BR-STMT-01, BR-AUTH-06, BR-AUTH-16, BR-AUTH-17);
docs/01-requirements/use-cases.md (UC-02); docs/01-requirements/nfr.md
(NFR-SEC-005, NFR-TX-001, NFR-CONC-004, NFR-PERF-001);
docs/02-data/schema-rulings.md (SR-03, SR-04, SR-10, SR-13, SR-17);
docs/02-data/data-dictionary.md (billing_cycle); db/migrations/004, 005, 012,
013, 015 and 016; db/seeds/001_core1205.sql; app/demo/seed-demo.ts;
docs/decisions/0020, 0021, 0022 and 0026; app/README.md.

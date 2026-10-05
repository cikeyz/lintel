# 11 - RENTRACK Workflows and State Spec (process truth for coding agents)

Scope: RENTRACK side only. DORMCARE internals are out of scope; DORMCARE appears here only as a REST peer. Each system keeps its own database and they integrate through REST only per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:44` and `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:184`.

Conventions for this file:

- Every flow element cites its source as `path:line`. Paths are workspace-relative from the `1st-Sem` root.
- `Inference:` marks anything the sources do not state outright. Coding agents must treat Inference blocks as decisions to confirm, not as graded requirements.
- `Not found:` marks a gap where no source decides the point.
- Money is integer centavos in code and `NUMERIC(12,2)` in DB, never float, per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:23` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`.
- The billing batch is one ACID unit (`BEGIN`/`COMMIT` once, `ROLLBACK` on failure) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:37` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
- History tables are append-only; corrections are reversals or new rows, never `UPDATE` of posted rows, per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`, `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:26`, and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`.

## W1 - Tenancy lifecycle (reserved / active / ending / ended; transfer closes old row and opens new)

- Trigger: landlord or staff assigns a tenant to a unit, room, or bed space per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`; or an existing tenant transfers rooms per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`; or a tenancy reaches its expected move-out date, which the scheduled scan detects per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:209`.
- Actors: landlord / property admin configures and assigns; admin / staff additionally performs overrides per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:11-12`. Tenant is read-only (own statements only) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:13`, so the tenant never transitions tenancy state directly.
- Preconditions (all must hold before an assignment or transfer insert):
  - The target space exists with a configured capacity per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26`.
  - Active occupant count is below capacity; capacity is checked as count of active stays vs capacity per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`, and occupancy beyond configured room or space capacity is prevented per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:64`.
  - No overlapping stay on the same bed: `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&)` aborts double booking at commit per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`.
  - The space is not maintenance-restricted; restriction state is joined before assignment per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`, and a restriction blocks re-assignment per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52`.
  - Exactly one tenancy level is set per row (`CHECK` one of unit / room / bed), unit derived by join, per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7`.
  - The row stores move-in date, expected move-out date, rental rate, deposit, and status per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:60`.
- Main flow:
  1. `reserved`: booking created for a future move-in. (Inference: no source names a tenancy-level `reserved` value; space-level `reserved if used` exists per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63`. Reserved tenancies hold no bed and are excluded from billing denominators and capacity counts the same as non-active rows.)
  2. `active`: tenancy starts at move-in; the tenant is counted in occupancy and billing denominators, which snapshot tenancies with `status active` overlapping the cycle per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`.
  3. `ending`: move-out is initiated (expected date reached or landlord ends the stay) and the inspection request is sent to DORMCARE per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`. (Inference: no source names an `ending` value; it exists to represent "stay closed for billing, final statement not yet settled".)
  4. `ended`: final statement including any verified DORMCARE charge is settled and the stay end date is closed per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:192`. Ended rows are never counted in occupancy per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` ("ended/restricted never counted").
  5. Transfer: close the old row by setting its stay end date and open a new row for the new space; history is preserved by closing plus opening, never by updating history in place, per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:9`. Each transfer leg is prorated by its own room for occupancy-day charges per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`.
- Alternate and error flows:
  - Assign into a full room: reject (409 in API tests), no row written, response names the room, per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-CAP-1). Over-capacity inserts are rejected for acceptance per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`.
  - Overlapping stay on the same bed: reject via `EXCLUDE` (409), no partial writes, per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-OVL-1). Overlapping bed stays are rejected for acceptance per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`.
  - Transfer closes before inserting so a transfer never self-trips the overlap guard, sequentially or concurrently, per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-OVL-2).
  - Transfer into a full room: reject (409), the old row stays open, no half-move, per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-TRF-2).
  - Assign into a restricted space: reject (409) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-RES-1) and the demo proof line per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:25`.
  - Last-slot race: the capacity check runs inside the transaction; one writer gets 201 and the other gets 409 per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-CAP-3). Capacity counts live outside the `EXCLUDE` constraint per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`, so this check must be in-transaction to be safe.
  - Close or transfer frees a slot and the next assignment succeeds (201) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-CAP-2).
- Postconditions:
  - A moved tenant has 2 or more tenancy rows ordered by move-in, with exactly one open (upper end NULL) row, per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q4) and the demo proof line per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:26`.
  - The closed row is otherwise byte-identical to what was originally written (append-only) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-TRF-1).
  - No two rows for the same tenant overlap in time (self-join on `stay && stay` returns zero rows) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q4).
- State transitions:
  - `reserved -> active` on move-in date reached or landlord confirms move-in. (Inference: confirming event not specified in sources.)
  - `reserved -> ended` on cancellation before move-in; the row is retained for history. (Inference: cancellation path not specified in sources.)
  - `active -> ending` on move-out initiation (expected date reached or landlord ends stay) plus inspection request sent per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`.
  - `active -> active` (new row) plus old `active -> ended` on transfer per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:9`.
  - `ending -> ended` on final statement settled including any verified charge per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:192`.
  - No transition out of `ended`; no transition writes into a closed row per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`.
- Mermaid to produce:
```mermaid
stateDiagram-v2
    [*] --> reserved : assign future stay
    reserved --> active : move-in reached
    reserved --> ended : cancelled before move-in
    active --> ending : move-out initiated + inspection requested
    active --> ended : transfer closes old row
    active --> active : transfer opens new row
    ending --> ended : final statement settled
    ended --> [*]
```

## W2 - Space status (available / occupied / reserved / maintenance-restricted) with unit / room / space capacity semantics

- Trigger: assignment, move-out, landlord reservation action, or DORMCARE restriction / clearance ingest per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32` and `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:195-200`.
- Actors: landlord / property admin and admin / staff per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:11-12`; DORMCARE as the REST source of restriction and clearance events per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`.
- Preconditions: the space hierarchy Property 1:N Unit 1:N Room 1:N BedSpace exists per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7`; each room or space has a configured capacity per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26` and `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:49-55`.
- Main flow (status is derived from tenancy rows plus restriction state, shown at unit and room or space level per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:62`):
  - `available`: no active tenancy on the bed or space and no restriction. (Naming note: the Concept lists `vacant` per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` while the API tests clear to `AVAILABLE` per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-RES-2); this spec uses `available` to mean vacant and ready.)
  - `occupied`: at least one active tenancy on the space. A unit can be partially occupied (for example Unit 1205 at 4/6 while the unit itself is not vacant) per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:66` and the demo grid line per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:17`.
  - `reserved`: held for a future occupant. (Inference: the Concept lists `reserved if used` per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` without defining who sets it or what it blocks; treat as landlord-held and excluded from assignment like occupied.)
  - `maintenance-restricted`: DORMCARE recorded a serious unresolved issue and sent a restriction; RENTRACK prevents the affected space from being marked available for a new tenant per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:195-198`. After repair and clearance, DORMCARE sends a clearance update and RENTRACK may return the space to available per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:199-200`.
- Capacity semantics at unit / room / space:
  - Each room and each bed space enforces its own capacity; the reference seed uses a solo studio cap 1, shared studio cap 2, 2BR caps 5 and 6, and 3BR cap 6 (master 4, Bed2 1, Bed3 1) per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:7-11`.
  - Unit occupancy is the roll-up of its rooms (for example Unit 1205 expects master 4/4, Bed2 1/1, Bed3 1/1, unit total 6) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q1a).
  - Over-capacity is checked by counting active stays against capacity, outside the `EXCLUDE` constraint, per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`; an active-vs-capacity query with `HAVING count > capacity` must return zero rows per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q1b), and occupancy is reported with `GROUP BY` unit and room active counts per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:30`.
  - Restricted beds are excluded from billing denominators the same as vacant beds per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25` and are never counted in occupancy per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-CAP-2).
  - (Inference: whether a unit-level cap is stored on the unit row or derived as the sum of room caps is not decided by the read sources; enforce room and space caps as the source of truth and derive the unit roll-up.)
- Alternate and error flows:
  - Restriction ingest moves the space to `maintenance-restricted` plus an audit row; assignment then fails 409 per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-RES-1).
  - Clearance ingest moves the space back to `available` plus an audit row; assignment then succeeds 201 per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-RES-2) and the demo proof line per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:25`.
  - Stale restriction (sequence at or below stored, or older `occurredAt` after a clearance) is rejected 409 `STALE_REJECTED`; the space stays available with no audit flip per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-RES-3).
  - Rehearsal ordering tension: the illustrative demo grid shows 4/6 with a master vacancy per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:17`, which cannot coexist with the six-occupant billing snapshot in one cycle; order the vacancy moment on another unit or before final assignment and assert Q1a at 6 immediately before billing per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:23` (M-6).
- Postconditions: restriction then clearance appears in order in the append-only audit log per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q6); occupancy queries show the restored availability per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:30`.
- State transitions:
  - `available -> occupied` on assignment per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`.
  - `available -> reserved` on landlord hold; `reserved -> available` on hold release. (Inference: hold and release events per the Inference note on `reserved` above.)
  - `available -> maintenance-restricted` or `occupied -> maintenance-restricted` on restriction ingest per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:195-198`.
  - `maintenance-restricted -> available` on clearance ingest per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:199-200`.
  - `occupied -> available` on move-out close of the last active tenancy per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:9`.
- Mermaid to produce:
```mermaid
stateDiagram-v2
    [*] --> available : space configured
    available --> occupied : tenant assigned
    available --> reserved : landlord hold
    reserved --> available : hold released
    available --> maintenance_restricted : restriction ingested
    occupied --> maintenance_restricted : restriction ingested
    maintenance_restricted --> available : clearance ingested
    occupied --> available : last tenancy closed
    available --> [*]
```

## W3 - Billing cycle flow (generate rent, add utility charges, allocate, statement, payments, carry balance) with idempotent re-run

- Trigger: the configured billing date for each active tenancy per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:72`; recurring rent generation is automation item 11 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:204`, and rent is generated per active tenancy on the billing date per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`.
- Actors: landlord / property admin runs billing and reads statements and history per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:11`; the batch itself runs as one system transaction per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
- Preconditions:
  - An open billing cycle row exists for the property and period.
  - The denominator snapshot is taken per run: active tenancies overlapping the cycle with `status active` on unrestricted beds; restricted beds are excluded per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`.
  - Each charge carries `charge_id, cycle_id, scope, room_id, total_c, method, params, rule_name, item_key` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`, with the scope `CHECK` (unit / room / individual) and room scope requiring `room_id` per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:22`.
- Main flow (single transaction, fixed lock order cycle, bill, items, allocations, outbox; HTTP and DORMCARE calls only from the outbox worker after `COMMIT`, never across the HTTP boundary) per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`:
  1. `BEGIN; SELECT cycle FOR UPDATE`; fast-path exit with zero writes if the cycle is already billed per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
  2. Generate rent per active tenancy per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`.
  3. Add utility charges with scope and method (see W5) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`.
  4. Allocate each charge with Largest Remainder exactness and store `rule_name` plus params per allocation row per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`; each allocation row carries its rule FK plus an inputs snapshot (occupant count, day weights, fixed amount or pct) per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`.
  5. `INSERT bill` plus `bill_item` under `UNIQUE(billing_cycle_id, tenancy_id, item_key)` plus `allocation` under `UNIQUE(utility_charge_id, tenancy_id)` plus outbox rows per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
  6. Zero-variance check per charge: `SUM(utility_allocation) = utility_charge` total, else `ROLLBACK` the whole batch per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:27` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27`.
  7. `UPDATE cycle status = billed; COMMIT` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
  8. Statement per tenant per cycle shows rent plus each utility line with its rule plus previous balance equals total due; balances are derived by `SUM`, never typed, per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`. Reference shape: 4000 rent + 500 shared + 600 room AC + 200 water + 250 internet + 0 previous = 5550 with a rule per line per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:49` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:55`.
  9. Payments apply against bills (see W6); valid unpaid balances carry to later statements per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:75`, flowing as the next cycle `previous balance` line per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`. The demo seeds one prior balance so carry-over shows without a second cycle per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:13`.
- Idempotent re-run behavior:
  - Cycle `FOR UPDATE` serializes concurrent runs; the second run sees `billed` and exits zero-write, which is acceptance A3 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:50` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`.
  - `UNIQUE` constraints catch strays per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`.
  - The API Idempotency-Key maps to `(key, cycle)`; a repeat returns the original result per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`, supported by `UNIQUE(cycle, tenancy, item)` plus Idempotency-Key plus outbox/inbox per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:39`.
  - Unit proof: run twice with the same cycle plus key yields zero new rows, `DUPLICATE_IGNORED` per item, identical counts, one bill per (cycle, tenancy) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-DUP-1); concurrent race yields one committer and one `DUPLICATE_IGNORED` loser with no partial bill per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-DUP-2).
  - SQL proof: duplicate groups on `bill_item (cycle, tenancy, item)`, `allocation (charge, tenancy)`, and inbox `event_id` must all be zero rows per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q3).
  - Demo proof: a second cycle run shows `DUPLICATE_IGNORED` with unchanged counts per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:23` (M-2), and double runs yield zero dupes per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:24`.
- Alternate and error flows:
  - Zero-variance failure: `ROLLBACK` the whole batch per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27`; a patched plus-1-centavo over-allocation must fire the guard with zero rows and a surfaced error per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-ZVAR-1).
  - Fixed-share validation failure (amounts do not sum to the charge total, or pct does not sum to 100): validation fails and the batch rolls back while the cycle stays open per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59` and `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-FIX-2).
  - Any exception, `CHECK`, `UNIQUE`, `EXCLUDE`, or variance failure rolls back per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
  - Overlap on insert aborts the batch per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`; over-capacity count check aborts per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`.
  - Zero-occupant cycle: bills nothing (see W5 vacancy guard), flagged landlord-absorbed, and the batch continues per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:31`.
  - A double run blocked on `FOR UPDATE` rolls back and returns the existing result per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`.
- Postconditions: exactly one bill per (cycle, tenancy) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-DUP-1); `SUM(allocations) = charge` total for every charge with zero mismatching rows for acceptance A6 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:53` and `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:31`; offline-capable demo falls back to a static web dist plus seeded fixtures per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:40`.
- Mermaid to produce:
```mermaid
flowchart TD
    A["Billing date reached"] --> B["BEGIN, lock cycle FOR UPDATE"]
    B --> C{"Already billed?"}
    C -->|Yes| D["Exit zero-write, return existing"]
    C -->|No| E["Snapshot active tenancies"]
    E --> F["Generate rent per tenancy"]
    F --> G["Add utility charges"]
    G --> H["Allocate with Largest Remainder"]
    H --> I["INSERT bill, items, allocations, outbox"]
    I --> J{"SUM alloc = charge for every charge?"}
    J -->|No| K["ROLLBACK whole batch"]
    J -->|Yes| L["UPDATE cycle billed, COMMIT"]
    L --> M["Statement per tenant"]
    M --> N["Payments applied"]
    N --> O["Unpaid carried as next previous balance"]
```

## W4 - Bill status (unpaid / partially paid / paid / overdue) as derived-only

- Trigger: any read of a bill or statement; status is calculated from billing and payment transactions rather than typed per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:70`, and balances are views (`SUM(bill items)` minus `SUM(payments)`) per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:25`. Paid, partial, unpaid, and overdue balances are tracked per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:73`.
- Actors: no writer; derivation happens on read for landlord, staff, or tenant (own bills) viewers per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:11-13`.
- Preconditions: bill items and payments exist as `SUM`-able rows; `due = SUM(items)`, `paid = SUM(payments)` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`.
- Main flow (definitions per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:28` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`):
  - `paid` if `paid >= due`.
  - `partially paid` (also called `partial`) if `0 < paid < due`.
  - `unpaid` if `paid = 0` and now is on or before the due date.
  - `overdue` if `paid < due` and now is past the due date.
- Alternate and error flows:
  - There are no status-write conflicts by construction: states are never stored, so no write path can leave a stale status per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:25`.
  - The clock alone moves `unpaid` to `overdue`; states need no writes per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:51`.
  - Exact due-date boundary instant is covered by unit test U-STATE-1 per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`. (Inference: the sources pin the boundary to "now vs due date" but do not state the comparison granularity; implementers must pick one and cover it with U-STATE-1.)
- Postconditions: every statement line and balance shown is `SUM`-derived per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`; no `UPDATE bill SET balance` ever runs per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`.
- State transitions (read-time, no writes):
  - `unpaid -> partially paid` when the first payment posts with `paid < due`.
  - `unpaid -> paid` when payments reach `due`.
  - `unpaid -> overdue` when the clock passes the due date with `paid < due` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:51`.
  - `partially paid -> paid` when payments reach `due`.
  - `partially paid -> overdue` when the clock passes the due date with `paid < due`.
- Mermaid to produce:
```mermaid
stateDiagram-v2
    [*] --> unpaid : bill issued, paid = 0
    unpaid --> partially_paid : first payment, paid LT due
    unpaid --> paid : payments reach due
    unpaid --> overdue : clock passes due date
    partially_paid --> paid : payments reach due
    partially_paid --> overdue : clock passes due date
    paid --> [*]
    overdue --> paid : late payments reach due
    note right of overdue : derived on read, no writes
```

## W5 - Utility allocation flow (five methods with vacancy and zero-occupant guards)

- Trigger: a utility charge for a (cycle, unit, scope) enters the billing run with its inputs per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`.
- Actors: landlord configures the method and rule; the system applies it consistently and transparently per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:80`. The project applies the landlord policy and makes no fairness claim per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:96`.
- Preconditions:
  - Scope is one of unit-shared (water, internet, common electricity; denominator all active occupants of the unit), room-shared (bedroom AC; denominator occupants of that room only), or individual (key replacement, verified DORMCARE damage; one tenant, never split) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:7-9`.
  - Scope `CHECK` holds and room scope carries `room_id` per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:22`; the DB also enforces room-iff-`room_id` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:35`.
  - Room and individual charges must never fall into the unit denominator per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:11`.
- Main flow by method (landlord-configured, rule stored per row, per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:13-19` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`):
  1. `included`: no separate charge; no items and no allocations; the statement logs `included in rent (0.00)` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  2. `equal`: total divided by the active count in scope; `base = floor(total_c / N)`, remainder `r = total_c - base * N`, distributed by Largest Remainder over equal weights, producing N allocation rows per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  3. `room-based`: identical to equal but the denominator M is the occupants of `charge.room_id`, producing M rows per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  4. `occupancy-day`: `exact[i] = total_c * d[i] / D`, floored, remainder by largest fraction; rows carry an `inputs_snapshot` of per-tenant days `d[i]` and total days D per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`. Mid-cycle move-ins are prorated by `d[i]` under this method while equal and room methods ignore days; the snapshot uses stay `OVERLAPS` cycle per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`. Weights 30:15 on 450.00 give 300.00 / 150.00 under occupancy-day vs 225.00 / 225.00 under equal per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-MID-1).
  5. `fixed`: configured amount or pct; amounts must sum to the charge total and pct must sum to 100 per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:19`. Amount shares apply exactly; pct shares use `exact = total * pct_bp / 10000` with floor plus Remainder; the snapshot stores `amount_c` or `pct_bp` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  - Canonical Largest Remainder (Hamilton): floor each share, distribute leftover cents by largest fractional remainder, tiebreak `tenancy_id ASC` so reruns are byte-identical, and assert `sum(shares) == total_c` per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:24` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:20-27`. Equal and room use weights 1 with denominator N or M; occupancy-day uses weights `d[i]` with denominator D; fixed pct uses weights `pct_bp` with denominator 10000 per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27`.
  - Worked reference (Unit 1205, 6 occupants): common 3000 / 6 = 500 each; master AC 2400 / 4 = 600 each; Bed2 AC 900 x 1; master tenant 1100, Bed2 tenant 1400, Bed3 tenant 500, per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48`, `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:32-33`, and `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:102-108`. Remainder case: 120500c / 6 = 20083c remainder 2, so two tenants get 20084c and four get 20083c; the float shortcut 200.83 x 6 = 1204.98 fails reconciliation by 2c per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:35`.
- Vacancy and zero-occupant guards:
  - Denominator is active occupants only per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25`.
  - If N == 0 or D == 0: write a zero-amount vacancy-flagged item, write no allocation rows, flag the cycle-unit vacant / landlord-absorbed, and `CONTINUE`; never divide and never roll back the batch on this path per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:31`. A zero-occupant cycle bills nothing, landlord-absorbed and flagged, per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25`.
  - Maintenance-restricted beds are excluded the same as vacant per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25`; the denominator snapshot excludes restricted beds per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`.
  - A single-occupant room charge allocates the full amount (individual-equivalent, keeping the room scope audit) per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:31`.
- Scope-leak guards (all per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:35` unless noted):
  - Allocation FKs plus `UQ (charge, tenancy)`.
  - App asserts before `INSERT`: a unit charge targets all unit actives; a room charge targets room actives only; an individual charge is exactly one row for the full total.
  - Denominator queries are scope-parameterized (unit / room / individual `WHERE`), never a global occupant list.
  - Row-count or sum mismatch aborts the charge and rolls back the batch.
  - Unit proof: a room charge denominator is room-only (Bed2 charge never reaches master or Bed3 occupants) while a unit charge reaches all 6 per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-SCOPE-1).
- Alternate and error flows:
  - Fixed sums mismatch (for example 200 + 300 against 600): rejected with full `ROLLBACK` and zero rows while the cycle stays open per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-FIX-2) and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`.
  - Pct shares must sum to 100 (60 + 40 accepted, 60 + 30 rejected) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11` (U-FIX-3).
  - Zero-variance failure on any charge rolls back the whole batch (see W3) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:27`.
  - Staggered move-ins (one mid-cycle) are seeded to prove occupancy-day vs equal per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:13`.
- Postconditions: every allocation row stores its rule plus inputs snapshot so statements reproduce per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`; every statement line derives from a stored rule per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:23`; `SUM(allocations) = charge` total for every charge per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:53`.
- Mermaid to produce:
```mermaid
flowchart TD
    A["Charge enters run with scope, method, total_c"] --> B{"Scope valid + room-iff-room_id?"}
    B -->|No| Z["Abort charge, ROLLBACK batch"]
    B -->|Yes| C["Snapshot denominator N/M/D"]
    C --> D{"N == 0 or D == 0?"}
    D -->|Yes| E["Zero-amount vacancy item, no allocations, flag, CONTINUE"]
    D -->|No| F{"Method?"}
    F -->|included| G["Log included in rent 0.00, no rows"]
    F -->|equal| H["floor + Remainder over N"]
    F -->|room| I["floor + Remainder over room M"]
    F -->|occupancy-day| J["weights d[i]/D + snapshot days"]
    F -->|fixed| K["Validate sums, apply amounts or pct"]
    H --> L["Assert scope targets + row counts"]
    I --> L
    J --> L
    K --> L
    L -->|Mismatch| Z
    L -->|OK| M{"SUM alloc = total?"}
    M -->|No| Z
    M -->|Yes| N["Write allocation rows with rule + snapshot"]
```

## W6 - Payment recording and reversal flow

- Trigger: a tenant pays against a bill; multiple payments per bill are recorded with a `UNIQUE` transaction reference per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`, and a complete payment history with transaction reference is kept per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:76`.
- Actors: landlord / property admin or admin / staff records the payment (tenant view is read-only per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:13`). (Inference: the sources do not state a tenant self-payment path; recording is a staff-side write until the contracts doc says otherwise.)
- Preconditions: the bill exists; the amount is greater than zero; the transaction reference is not already used per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`.
- Main flow (per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`):
  1. `BEGIN; SELECT bill FOR UPDATE` (serializes concurrent payments on the same bill).
  2. Recompute `due` and `paid` as `SUM`s (never trust a stored balance).
  3. `INSERT payment` with the `UNIQUE` transaction reference.
  4. `COMMIT`; `ROLLBACK` on duplicate reference or amount at or below zero.
- Alternate and error flows:
  - Duplicate transaction reference: `ROLLBACK`, no second row; the retry returns the original, never a second write, per the transaction law in `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:7`.
  - Concurrent payments on one bill: both serialize on `SELECT ... FOR UPDATE` with no lost update and the derived status stays correct per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-CC-1). The SQL proof runs two sessions where the second blocks on the first lock, then both commit and the bill reconciles (rollback variant leaves one payment and an unchanged balance) per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q5).
- Reversal flow:
  - Corrections are reversals or new rows, never `UPDATE` of posted items or allocations, per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7` and `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:26`.
  - (Inference: the exact reversal row shape is not specified in the read sources. Recommended: insert a compensating payment row referencing the original transaction reference plus an audit row, in its own transaction; never delete or edit the original payment. Confirm against the contracts and data-dictionary docs before coding.)
- Postconditions: overpayment becomes credit forward per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`; unpaid remainder flows as the next cycle `previous balance` line per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`; bill status recomputes correctly on read (see W4).
- Mermaid to produce:
```mermaid
flowchart TD
    A["Payment received with txn reference"] --> B["BEGIN, lock bill FOR UPDATE"]
    B --> C["Recompute due and paid as SUMs"]
    C --> D{"Amount GT 0 and ref unused?"}
    D -->|No| E["ROLLBACK, no row"]
    D -->|Yes| F["INSERT payment"]
    F --> G["COMMIT"]
    G --> H["Derived status updates on read"]
    H --> I{"Overpaid or underpaid?"}
    I -->|Overpaid| J["Credit forward"]
    I -->|Underpaid| K["Carry as next previous balance"]
    L["Reversal request"] --> M["INSERT compensating row + audit, never UPDATE original"]
```

## W7 - Move-out initiation (request to DORMCARE) from the RENTRACK side

- Trigger: RENTRACK detects that a tenancy is ending (expected move-out date reached via automation item 15 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:209`, or the landlord ends the stay).
- Actors: RENTRACK system plus landlord on the sending side; DORMCARE as the REST receiver that retrieves the unit / room / space reference and performs the condition comparison per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:188-189`. Service auth protects DORMCARE calls per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:33`.
- Preconditions: the tenancy is `active` or `ending` (see W1); the two systems hold separate databases and talk REST only per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:44`.
- Main flow:
  1. RENTRACK detects the ending tenancy and sends a move-out inspection request to DORMCARE per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:188` and `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`: `POST` inspection-requests with an Idempotency-Key returns 201 with an inspection id in `PENDING` state plus an outbox row; a same-key retry returns 200 `DUPLICATE_IGNORED` with the same id per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-MO-1).
  2. DORMCARE performs the condition comparison and the landlord verifies any chargeable damage per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:189-190`.
  3. DORMCARE sends the verified charge and reference back; RENTRACK ingests it to exactly one item on the final statement plus an audit row, and the balance rises; each ingest is one transaction per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-MO-2). A late verified damage charge lands as individual scope for the full total as a new item in the original or final cycle, in a separate transaction with inbox dedup, per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`. RENTRACK adds the approved charge to the final statement and records the settlement per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:192` and automation item 19 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:212`.
  4. If DORMCARE reports a serious unresolved issue, its restriction arrives and RENTRACK blocks the space from re-assignment; after repair the clearance restores it, per acceptance A5 in `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52` and `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:195-200`.
  5. The tenancy moves to `ended` with history preserved (see W1) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31` and automation item 20 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:213`.
- Alternate and error flows:
  - Duplicate verified-charge delivery (`eventId` already in inbox): returns 200 `DUPLICATE_IGNORED` with the original body and the bill and balance stay unchanged; exactly one verified-charge item exists on the ending tenancy per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-MO-2, API-IDEM-1) and `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q6).
  - Bad `tenancyId` or `inspectionId`: 4xx with `ROLLBACK`, zero rows and zero audit rows per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-MO-3).
  - Stale sequencing (`seq` at or below stored, or older `occurredAt`): 409 `STALE_REJECTED` for charges and restrictions; `last_seq` never moves backward per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-IDEM-2).
  - The demo never stalls on DORMCARE: the verified charge and one restriction / clearance pair are pre-staged per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:19`.
- Postconditions: acceptance A5 holds end to end (request sent, verified charge on the final statement, restriction blocks re-assignment, clearance restores it) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52`; the audit log shows restriction then clearance in order per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19` (Q6); historical occupancy, billing, and repair records are preserved per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:213`.
- Mermaid to produce:
```mermaid
flowchart TD
    A["RENTRACK detects ending tenancy"] --> B["POST inspection request + Idempotency-Key"]
    B --> C{"Same key seen?"}
    C -->|Yes| D["200 DUPLICATE_IGNORED, same inspection id"]
    C -->|No| E["201 PENDING + outbox row"]
    E --> F["DORMCARE inspects + landlord verifies"]
    F --> G["Verified charge callback"]
    G --> H{"eventId seen or stale seq?"}
    H -->|Yes| I["DUPLICATE_IGNORED or STALE_REJECTED, bill unchanged"]
    H -->|No| J["One item on final statement + audit, balance up"]
    J --> K{"Restriction attached?"}
    K -->|Yes| L["Space maintenance-restricted, blocks assignment"]
    K -->|No| M["Tenancy ended, history preserved"]
    L --> N["Clearance restores available"]
```

## Scheduled jobs list (RENTRACK side)

| Job | Trigger | Source | Notes |
|---|---|---|---|
| Monthly billing batch (rent plus utility allocation plus statements) | Configured billing date per active tenancy; cycle row open | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:72`; automation item 11 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:204`; run boundary per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39` | One ACID unit; HTTP and reminders only from the outbox worker after `COMMIT` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39` |
| Overdue scan plus reminder enqueue | Periodic scan for bills with `paid LT due` and now past due; outbox key is `(cycle, tenancy, date)` for exactly-once per day | `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:51`; automation item 14 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:207` | Read-only scan, no locks; the worker sends post-commit; (Inference: daily cadence follows from the per-date key, but no source states the schedule outright) |
| Expected move-out scan plus inspection requests | Periodic scan of expected move-out dates approaching or reached | Automation item 15 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:209`; request path per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32` | Feeds W7; (Inference: lead time and cadence are not specified in the read sources) |
| Preventive-maintenance task generation | Not found on the RENTRACK side | Automation item 16 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:210` | DORMCARE-owned; listed here only as a boundary so RENTRACK agents do not build it |
| Recurring-issue flagging | Not found on the RENTRACK side | Automation item 17 per `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:211` | DORMCARE-owned; boundary only |

Event-driven (not scheduled) RENTRACK intakes: verified-charge ingest, restriction ingest, and clearance ingest, each deduped by inbox `event_id` PK per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26` and sequenced with stale rejection per `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15` (API-IDEM-2).

## Cross-cutting rules for implementers

- Idempotency everywhere: `UNIQUE(billing_cycle_id, tenancy_id, item_key)` on bill items, `UNIQUE(utility_charge_id, tenancy_id)` on allocations, `UNIQUE` payment transaction reference, inbox `event_id` PK, per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26`; plus API Idempotency-Key mapping per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`.
- Occupancy and billing history reports plus payment ledgers stay append-only per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`; occupancy history and utility allocation are separate fact tables so status and shares are derived facts with their own keys, never columns on the space row, per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37`.
- Every statement line carries its rule plus params; the demo states this line aloud per `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md:23`.
- (End of file)

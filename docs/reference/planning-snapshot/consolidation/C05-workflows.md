# C05 - Lintel Fused Workflows (one app, internal flows)

Status: DRAFT v1.0, 2026-10-03. Writer agent, consolidation swarm.
Updated 2026-10-02 (fix wave): CV2 leak passages L-01..L-16 rewritten to
fused internal mechanics, plus the adjacent event-id dedup line in the jobs
note; no wire ordering, stale-sequence, reconcile, event-id, or scope
machinery remains as live text. Updated 2026-10-03 (RV fix pass): module map
relabeled to Lintel Ledger / Lintel Upkeep (0.4); F3.4 outbox step and diagram
note restated as the retained internal outbox row dispatched post-commit;
F14.4 provenance marked internal-only.
Write scope: this file only. Everything else was read-only.

## 0. Reading key

### 0.1 What this file is

This file fuses the Branch-A workflow specs into ONE application named Lintel
(single app, single database). All cross-system REST crossings in the inputs
become INTERNAL flows: same-transaction module operations plus internal domain
events. No HTTP, no HMAC, no second database on any path below.

### 0.2 Sources actually read (citation keys)

- `11v2` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/11-workflows-rentrack.md`
- `12v2` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/12-workflows-dormcare-integration.md`
- `API05` = `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md`
- `JOINT` = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- `07WP` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/07-wp-contracts.md` (lines 1-80 read only)
- `C01`, `C03`, `C08` = sibling consolidation files in this folder
  (`C01-fused-schema.md`, `C03-contracts.md`, `C08-requirements.md`), read in
  the fix wave for the internal-mechanics rulings

Source gap found during reading: the tasked input
`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/05-API-Contract.md` does not
exist on disk (the blueprint folder holds `05-wp-data-docs.md`, no
`05-API-Contract.md`). `API05` (the Group4 contract the blueprint work package
builds from, `07WP:13`) is used as the contract source instead.

### 0.3 Conventions

- Plain markdown, hyphens only, ASCII only, no em dash character by design.
- Prose transitions use `->`. Mermaid uses `-->`, matching prior practice.
- Every inherited element ends with a `file:line` citation. Line numbers refer
  to the files as read on 2026-10-02/03.
- `[INF]` marks a minimal working assumption no source states. Coding agents
  must treat `[INF]` blocks as decisions to confirm, not as graded requirements.
- Money is integer centavos in code and `NUMERIC(12,2)` in DB, never float
  (`11v2:10`).
- History tables are append-only; corrections are reversals or new rows, never
  `UPDATE` of posted rows (`11v2:12`).

### 0.4 Internal module map [INF]

All module and event names in this section are `[INF]`; no source names Lintel
internals. The canonical map is C04 section 2: Lintel Ledger (M-RENT), Lintel
Upkeep (M-CARE), and the shared core (M-CORE). The five flow groups below map
onto the two locked modules:

- Tenancy (Lintel Ledger): tenancy rows, assignment, transfer, move-out
  detection.
- Space (Lintel Ledger; restriction truth written by Lintel Upkeep): space
  hierarchy, capacity, availability, restriction enforcement.
- Billing (Lintel Ledger): cycles, rent, utility charges, allocation,
  statements, payments.
- Condition (Lintel Upkeep): damage reports, inspections, condition records,
  verified charges.
- Maintenance (Lintel Upkeep): repairs, repair history, preventive schedules
  and tasks, recurring-issue detection.

Cross-module communication uses internal domain events (same process, handled
in the same transaction unless stated otherwise) [INF]:

- `TenancyStarted`, `TenancyEndingDetected`, `TenancyEnded`
- `InspectionRequested`, `InspectionClosed`
- `DamageVerified`, `ChargeApproved`
- `SpaceRestricted`, `SpaceCleared`
- `BillingRunCompleted`

Where the inputs say `POST ... returns 201`, read `call module operation,
committed in one transaction` [INF]. Where the inputs say `409` or `422`,
read `service-layer rejection with the same code string` [INF]. Where the
inputs say `DUPLICATE_IGNORED`, read `idempotent re-handle returning the
original result with zero new domain writes` [INF].

### 0.5 Defects fixed or carried in this file

- DEF-1 (fixed): the proposal workflow string labels the damage entry stage
  with the system name `(DORMCARE) --> (VERIFIED) --> ...` (`12v2:35`). The
  joint concept uses the corrected vocabulary
  `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` (`JOINT:137-139`,
  cited at `12v2:35`). This file uses REPORTED everywhere, never the system
  name as a stage (`12v2:35`).
- DEF-2 (resolved as stored-vs-phase split): the RENTRACK dictionary stores
  tenancy status as `active/ended/cancelled` and settlement status as
  `open/settled` on two separate tables (`12v2:36`); the readiness catalog
  writes `tenancy active->ending->settled` (`12v2:36`). This file stores
  tenancy `active/ended/cancelled` default active and settlement
  `open/settled` (`12v2:36`), treats `ending` as an informal in-memory phase
  label for the tenancy-ending trigger rather than a stored value (`12v2:114`),
  and treats `settled` as a settlement-row status, not a tenancy status
  (`12v2:115`). `reserved` (pre-move-in hold) is likewise a phase label, not a
  stored CHECK value [INF, resolution proposed at `12v2:114-116`].
- DEF-3 (carried): proposal slides 6 and 7 carry identical classification
  tables (`12v2:37`). This file carries one classification table only, in F7
  (`12v2:37`).
- DEF-4 (carried): no DORMCARE column list, PK, FK, cardinality, type,
  nullable, default, CHECK, UNIQUE, or index was found for any DORMCARE entity
  (`12v2:38`). Unguarded shapes below stay marked `[INF]` (`12v2:38`).
- DEF-5 (frozen default): the proposal fixes recurring detection at 3 or more
  times within 6 months while the joint automation list calls thresholds
  configurable (`12v2:39`). This file freezes 3-in-6-months as the default
  rule; per-category override is an open gap (`12v2:39`).

---

## F1 - Tenancy lifecycle

### F1.1 Trigger

- Landlord or staff assigns a tenant to a unit, room, or bed space
  (`11v2:16`).
- An existing tenant transfers rooms (`11v2:16`).
- A tenancy reaches its expected move-out date, which the scheduled scan
  detects (`11v2:16`, grounded in `JOINT:209`).

### F1.2 Actors

- Landlord / property admin configures and assigns; admin / staff additionally
  performs overrides (`11v2:17`).
- Tenant is read-only (own statements only), so the tenant never transitions
  tenancy state directly (`11v2:17`).
- Tenancy module owns the rows and emits `TenancyStarted`,
  `TenancyEndingDetected`, `TenancyEnded` [INF] (`0.4`).

### F1.3 Preconditions (all must hold before an assignment or transfer insert)

- The target space exists with a configured capacity (`11v2:19`).
- Active occupant count is below capacity; capacity is checked as count of
  active stays vs capacity, and occupancy beyond configured room or space
  capacity is prevented (`11v2:20`).
- No overlapping stay on the same bed: the `EXCLUDE` overlap guard aborts
  double booking at commit (`11v2:21`).
- The space is not maintenance-restricted; restriction state is joined before
  assignment, and a restriction blocks re-assignment (`11v2:22`).
- Exactly one tenancy level is set per row (unit / room / bed), unit derived
  by join (`11v2:23`).
- The row stores move-in date, expected move-out date, rental rate, deposit,
  and status (`11v2:24`, grounded in `JOINT:60`).

### F1.4 Main flow

1. `reserved` (phase label, not stored): booking created for a future move-in;
   reserved rows hold no bed and are excluded from billing denominators and
   capacity counts the same as non-active rows [INF] (`11v2:26`).
2. `active`: tenancy starts at move-in; the tenant is counted in occupancy and
   billing denominators, which snapshot tenancies with active status
   overlapping the cycle (`11v2:27`).
3. `ending` (phase label, not stored): move-out is initiated (expected date
   reached or landlord ends the stay) and an internal `InspectionRequested`
   event is emitted to the Condition module [INF adapted from `11v2:28`;
   the input sends an inspection request outward, here it is internal].
4. `ended`: final statement including any verified Condition-module charge is
   settled and the stay end date is closed (`11v2:29`); ended rows are never
   counted in occupancy (`11v2:29`).
5. Transfer: close the old row by setting its stay end date and open a new row
   for the new space; history is preserved by closing plus opening, never by
   updating history in place (`11v2:30`). Each transfer leg is prorated by its
   own room for occupancy-day charges (`11v2:30`).

### F1.5 Alternate and error flows

- Assign into a full room: reject (409 code), no row written, response names
  the room (`11v2:32`).
- Overlapping stay on the same bed: reject via `EXCLUDE` (409 code), no
  partial writes (`11v2:33`).
- Transfer closes before inserting so a transfer never self-trips the overlap
  guard, sequentially or concurrently (`11v2:34`).
- Transfer into a full room: reject (409 code), the old row stays open, no
  half-move (`11v2:35`).
- Assign into a restricted space: reject (409 code) (`11v2:36`).
- Last-slot race: the capacity check runs inside the transaction; one writer
  gets 201 and the other gets 409 (`11v2:37`).
- Close or transfer frees a slot and the next assignment succeeds (201)
  (`11v2:38`).

### F1.6 Postconditions

- A moved tenant has 2 or more tenancy rows ordered by move-in, with exactly
  one open (upper end NULL) row (`11v2:40`).
- The closed row is otherwise byte-identical to what was originally written
  (append-only) (`11v2:41`).
- No two rows for the same tenant overlap in time (self-join on overlapping
  stays returns zero rows) (`11v2:42`).

### F1.7 State transitions

- `reserved` -> `active` on move-in date reached or landlord confirms move-in
  [INF] (`11v2:44`).
- `reserved` -> `ended` on cancellation before move-in; the row is retained
  for history [INF] (`11v2:45`).
- `active` -> `ending` on move-out initiation plus `InspectionRequested`
  emitted (`11v2:46`, internalized [INF]).
- `active` -> `active` (new row) plus old `active` -> `ended` on transfer
  (`11v2:47`).
- `ending` -> `ended` on final statement settled including any verified charge
  (`11v2:48`).
- No transition out of `ended`; no transition writes into a closed row
  (`11v2:49`).

### F1.8 Mermaid diagram spec

```mermaid
stateDiagram-v2
    [*] --> reserved : assign future stay
    reserved --> active : move-in reached
    reserved --> ended : cancelled before move-in
    active --> ending : move-out initiated + InspectionRequested emitted
    active --> ended : transfer closes old row
    active --> active : transfer opens new row
    ending --> ended : final statement settled
    ended --> [*]
```

(Diagram shape inherited from `11v2:51-61`; the inspection-request edge is
internal here [INF].)

---

## F2 - Occupancy and space status

### F2.1 Trigger

- Assignment, move-out, landlord reservation action, or internal
  `SpaceRestricted` / `SpaceCleared` events from the Maintenance module
  [INF adapted from `11v2:65`; the input ingests restriction / clearance from
  the REST peer, here they are domain events].

### F2.2 Actors

- Landlord / property admin and admin / staff (`11v2:66`).
- Maintenance module as the source of restriction and clearance assertions;
  Space module as the availability enforcer [INF adapted from `11v2:66`].

### F2.3 Preconditions

- The space hierarchy Property 1:N Unit 1:N Room 1:N BedSpace exists
  (`11v2:67`).
- Each room or space has a configured capacity (`11v2:67`).

### F2.4 Main flow (status is derived from tenancy rows plus restriction state, shown at unit and room or space level per `11v2:68`)

- `available`: no active tenancy on the bed or space and no restriction [naming
  note at `11v2:69`: the Concept lists `vacant` (`JOINT:63`) while the API
  tests clear to `AVAILABLE`; this spec uses `available` to mean vacant and
  ready (`11v2:69`)].
- `occupied`: at least one active tenancy on the space; a unit can be
  partially occupied (for example Unit 1205 at 4/6 while the unit itself is
  not vacant) (`11v2:70`).
- `reserved`: held for a future occupant; landlord-held and excluded from
  assignment like occupied [INF] (`11v2:71`).
- `maintenance-restricted`: Maintenance recorded a serious unresolved issue;
  Space prevents the affected space from being marked available for a new
  tenant (`11v2:72`, grounded in `JOINT:195-198`). After repair and clearance,
  Space may return the space to available (`11v2:72`, grounded in
  `JOINT:199-200`).

### F2.5 Capacity semantics at unit / room / space

- Each room and each bed space enforces its own capacity; the reference seed
  uses a solo studio cap 1, shared studio cap 2, 2BR caps 5 and 6, and 3BR
  cap 6 (master 4, Bed2 1, Bed3 1) (`11v2:74`).
- Unit occupancy is the roll-up of its rooms (Unit 1205 expects master 4/4,
  Bed2 1/1, Bed3 1/1, unit total 6) (`11v2:75`).
- Over-capacity is checked by counting active stays against capacity, outside
  the `EXCLUDE` constraint; an active-vs-capacity query with
  `HAVING count > capacity` must return zero rows (`11v2:76`).
- Restricted beds are excluded from billing denominators the same as vacant
  beds and are never counted in occupancy (`11v2:77`).
- Whether a unit-level cap is stored on the unit row or derived as the sum of
  room caps is undecided; enforce room and space caps as the source of truth
  and derive the unit roll-up [INF] (`11v2:78`).

### F2.6 Alternate and error flows

- Restriction applied: space moves to `maintenance-restricted` plus an audit
  row; assignment then fails 409 (`11v2:80`).
- Clearance applied: space moves back to `available` plus an audit row;
  assignment then succeeds 201 (`11v2:81`).
- Duplicate restriction re-apply: `SpaceRestricted` on an already
  `maintenance-restricted` space is idempotent, no second audit flip; the
  sequence and occurredAt staleness rule dies with the wire [INF adapted
  from `11v2:82`, where the input rejects a stale sequence 409
  `STALE_REJECTED`; state-precondition rule at `C03:273`].
- Rehearsal ordering tension: the illustrative demo grid shows 4/6 with a
  master vacancy, which cannot coexist with the six-occupant billing snapshot
  in one cycle; order the vacancy moment on another unit or before final
  assignment and assert the 6-count immediately before billing (`11v2:83`).

### F2.7 Postconditions

- Restriction then clearance appears in order in the append-only audit log
  (`11v2:84`).
- Occupancy queries show the restored availability (`11v2:84`).

### F2.8 State transitions

- `available` -> `occupied` on assignment (`11v2:86`).
- `available` -> `reserved` on landlord hold; `reserved` -> `available` on
  hold release [INF] (`11v2:87`).
- `available` -> `maintenance-restricted` or `occupied` ->
  `maintenance-restricted` on restriction (`11v2:88`).
- `maintenance-restricted` -> `available` on clearance (`11v2:89`).
- `occupied` -> `available` on move-out close of the last active tenancy
  (`11v2:90`).

### F2.9 Mermaid diagram spec

```mermaid
stateDiagram-v2
    [*] --> available : space configured
    available --> occupied : tenant assigned
    available --> reserved : landlord hold
    reserved --> available : hold released
    available --> maintenance_restricted : SpaceRestricted applied
    occupied --> maintenance_restricted : SpaceRestricted applied
    maintenance_restricted --> available : SpaceCleared applied
    occupied --> available : last tenancy closed
    available --> [*]
```

(Diagram shape inherited from `11v2:92-103`; ingest edges renamed to internal
events [INF].)

---

## F3 - Billing cycle

### F3.1 Trigger

- The configured billing date for each active tenancy (`11v2:107`, grounded in
  `JOINT:72`); recurring rent generation is automation item 11 (`11v2:107`,
  grounded in `JOINT:204`); rent is generated per active tenancy on the
  billing date (`11v2:107`).

### F3.2 Actors

- Landlord / property admin runs billing and reads statements and history
  (`11v2:108`).
- The batch itself runs as one system transaction (`11v2:108`).

### F3.3 Preconditions

- An open billing cycle row exists for the property and period (`11v2:110`).
- The denominator snapshot is taken per run: active tenancies overlapping the
  cycle on unrestricted beds; restricted beds are excluded (`11v2:111`).
- Each charge carries `charge_id, cycle_id, scope, room_id, total_c, method,
  params, rule_name, item_key`, with the scope CHECK (unit / room /
  individual) and room scope requiring `room_id` (`11v2:112`).

### F3.4 Main flow (single transaction, fixed lock order cycle, bill, items, allocations, outbox)

1. `BEGIN; SELECT cycle FOR UPDATE`; fast-path exit with zero writes if the
   cycle is already billed (`11v2:114`).
2. Generate rent per active tenancy (`11v2:115`).
3. Add utility charges with scope and method (see F5) (`11v2:116`).
4. Allocate each charge with Largest Remainder exactness and store `rule_name`
   plus params per allocation row; each allocation row carries its rule FK
   plus an inputs snapshot (occupant count, day weights, fixed amount or pct)
   (`11v2:117`).
5. `INSERT bill` plus `bill_item` under `UNIQUE(billing_cycle_id, tenancy_id,
   item_key)` plus `allocation` under `UNIQUE(utility_charge_id, tenancy_id)`
   plus the internal `outbox` reminder row (`11v2:118`, restated: the row is
   written in the transaction and dispatched post-commit by the internal worker
   [INF]; C02:238, C03:280).
6. Zero-variance check per charge: `SUM(utility_allocation) = utility_charge`
   total, else `ROLLBACK` the whole batch (`11v2:119`).
7. `UPDATE cycle status = billed; COMMIT` (`11v2:120`).
8. Statement per tenant per cycle shows rent plus each utility line with its
   rule plus previous balance equals total due; balances are derived by `SUM`,
   never typed (`11v2:121`). Reference shape: 4000 rent + 500 shared + 600
   room AC + 200 water + 250 internet + 0 previous = 5550 with a rule per line
   (`11v2:121`).
9. Payments apply against bills (see F6); valid unpaid balances carry to later
   statements (`11v2:122`, grounded in `JOINT:75`), flowing as the next cycle
   `previous balance` line (`11v2:122`).

Internal rule: no external call is made inside the billing transaction;
post-commit handlers (reminders, notifications) run only after `COMMIT`
[INF adapted from `11v2:113`, where the input keeps HTTP out of the
transaction via an outbox worker]. Opening the move-out inspection is not a
post-commit handler; it commits in the same transaction as the tenancy close
(`C03:258`).

### F3.5 Idempotent re-run behavior

- Cycle `FOR UPDATE` serializes concurrent runs; the second run sees `billed`
  and exits zero-write (`11v2:124`).
- `UNIQUE` constraints catch strays (`11v2:125`).
- The API Idempotency-Key maps to `(key, cycle)`; a repeat returns the
  original result (`11v2:126`).
- Proof shape: run twice with the same cycle plus key yields zero new rows,
  `DUPLICATE_IGNORED` per item, identical counts, one bill per (cycle,
  tenancy) (`11v2:127`); concurrent race yields one committer and one
  `DUPLICATE_IGNORED` loser with no partial bill (`11v2:127`).
- SQL proof: duplicate groups on `bill_item (cycle, tenancy, item)` and
  `allocation (charge, tenancy)` must both be zero rows (`11v2:128`; the
  event-inbox `event_id` group is retired with the wire, `C08:64`).

### F3.6 Alternate and error flows

- Zero-variance failure: `ROLLBACK` the whole batch (`11v2:131`).
- Fixed-share validation failure (amounts do not sum to the charge total, or
  pct does not sum to 100): validation fails and the batch rolls back while
  the cycle stays open (`11v2:132`).
- Any exception, `CHECK`, `UNIQUE`, `EXCLUDE`, or variance failure rolls back
  (`11v2:133`).
- Overlap on insert aborts the batch; over-capacity count check aborts
  (`11v2:134`).
- Zero-occupant cycle: bills nothing (see F5 vacancy guard), flagged
  landlord-absorbed, and the batch continues (`11v2:135`).
- A double run blocked on `FOR UPDATE` rolls back and returns the existing
  result (`11v2:136`).

### F3.7 Postconditions

- Exactly one bill per (cycle, tenancy) (`11v2:137`).
- `SUM(allocations) = charge` total for every charge with zero mismatching
  rows (`11v2:137`).

### F3.8 Mermaid diagram spec

```mermaid
flowchart TD
    A["Billing date reached"] --> B["BEGIN, lock cycle FOR UPDATE"]
    B --> C{"Already billed?"}
    C -->|Yes| D["Exit zero-write, return existing"]
    C -->|No| E["Snapshot active tenancies"]
    E --> F["Generate rent per tenancy"]
    F --> G["Add utility charges"]
    G --> H["Allocate with Largest Remainder"]
    H --> I["INSERT bill, items, allocations, outbox row"]
    I --> J{"SUM alloc = charge for every charge?"}
    J -->|No| K["ROLLBACK whole batch"]
    J -->|Yes| L["UPDATE cycle billed, COMMIT"]
    L --> M["Statement per tenant"]
    M --> N["Payments applied"]
    N --> O["Unpaid carried as next previous balance"]
```

(Diagram shape inherited from `11v2:139-155`; the outbox node is the retained
internal reminder row, written in the transaction and dispatched post-commit
[INF]; C03:280.)

---

## F4 - Bill status (derived-only)

### F4.1 Trigger

- Any read of a bill or statement; status is calculated from billing and
  payment transactions rather than typed (`11v2:159`), and balances are views
  (`SUM(bill items)` minus `SUM(payments)`) (`11v2:159`). Paid, partial,
  unpaid, and overdue balances are tracked (`11v2:159`, grounded in
  `JOINT:73`).

### F4.2 Actors

- No writer; derivation happens on read for landlord, staff, or tenant (own
  bills) viewers (`11v2:160`).

### F4.3 Preconditions

- Bill items and payments exist as `SUM`-able rows; `due = SUM(items)`,
  `paid = SUM(payments)` (`11v2:161`).

### F4.4 Main flow

- `paid` if `paid >= due` (`11v2:163`).
- `partially paid` (also called `partial`) if `0 < paid < due` (`11v2:164`).
- `unpaid` if `paid = 0` and now is on or before the due date (`11v2:165`).
- `overdue` if `paid < due` and now is past the due date (`11v2:166`).

### F4.5 Alternate and error flows

- There are no status-write conflicts by construction: states are never
  stored, so no write path can leave a stale status (`11v2:168`).
- The clock alone moves `unpaid` to `overdue`; states need no writes
  (`11v2:169`).
- The exact due-date boundary comparison granularity is not pinned by the
  sources; implementers must pick one and cover it with a boundary unit test
  [INF] (`11v2:170`).

### F4.6 Postconditions

- Every statement line and balance shown is `SUM`-derived (`11v2:171`); no
  `UPDATE bill SET balance` ever runs (`11v2:171`).

### F4.7 State transitions (read-time, no writes)

- `unpaid` -> `partially paid` when the first payment posts with `paid < due`
  (`11v2:174`).
- `unpaid` -> `paid` when payments reach `due` (`11v2:175`).
- `unpaid` -> `overdue` when the clock passes the due date with `paid < due`
  (`11v2:175`).
- `partially paid` -> `paid` when payments reach `due` (`11v2:176`).
- `partially paid` -> `overdue` when the clock passes the due date with
  `paid < due` (`11v2:177`).

### F4.8 Mermaid diagram spec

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

(Diagram shape inherited from `11v2:179-190`.)

---

## F5 - Utility allocation (five methods with vacancy and zero-occupant guards)

### F5.1 Trigger

- A utility charge for a (cycle, unit, scope) enters the billing run with its
  inputs (`11v2:194`).

### F5.2 Actors

- Landlord configures the method and rule; the system applies it consistently
  and transparently (`11v2:195`, grounded in `JOINT:80`). The project applies
  the landlord policy and makes no fairness claim (`11v2:195`, grounded in
  `JOINT:96`).

### F5.3 Preconditions

- Scope is one of unit-shared (water, internet, common electricity;
  denominator all active occupants of the unit), room-shared (bedroom AC;
  denominator occupants of that room only), or individual (key replacement,
  verified damage; one tenant, never split) (`11v2:197`).
- Scope CHECK holds and room scope carries `room_id`; the DB also enforces
  room-iff-`room_id` (`11v2:198`).
- Room and individual charges must never fall into the unit denominator
  (`11v2:199`).

### F5.4 Main flow by method (landlord-configured, rule stored per row)

1. `included`: no separate charge; no items and no allocations; the statement
   logs `included in rent (0.00)` (`11v2:201`).
2. `equal`: total divided by the active count in scope; `base =
   floor(total_c / N)`, remainder distributed by Largest Remainder over equal
   weights, producing N allocation rows (`11v2:202`).
3. `room-based`: identical to equal but the denominator M is the occupants of
   `charge.room_id`, producing M rows (`11v2:203`).
4. `occupancy-day`: `exact[i] = total_c * d[i] / D`, floored, remainder by
   largest fraction; rows carry an `inputs_snapshot` of per-tenant days
   `d[i]` and total days D (`11v2:204`). Mid-cycle move-ins are prorated by
   `d[i]` under this method while equal and room methods ignore days; the
   snapshot uses stay-overlaps-cycle (`11v2:204`). Weights 30:15 on 450.00
   give 300.00 / 150.00 under occupancy-day vs 225.00 / 225.00 under equal
   (`11v2:204`).
5. `fixed`: configured amount or pct; amounts must sum to the charge total and
   pct must sum to 100 (`11v2:205`). Amount shares apply exactly; pct shares
   use `exact = total * pct_bp / 10000` with floor plus Remainder; the
   snapshot stores `amount_c` or `pct_bp` (`11v2:205`).
- Canonical Largest Remainder (Hamilton): floor each share, distribute
  leftover cents by largest fractional remainder, tiebreak `tenancy_id ASC`
  so reruns are byte-identical, and assert `sum(shares) == total_c`
  (`11v2:206`). Equal and room use weights 1 with denominator N or M;
  occupancy-day uses weights `d[i]` with denominator D; fixed pct uses
  weights `pct_bp` with denominator 10000 (`11v2:206`).
- Worked reference (Unit 1205, 6 occupants): common 3000 / 6 = 500 each;
  master AC 2400 / 4 = 600 each; Bed2 AC 900 x 1; master tenant 1100, Bed2
  tenant 1400, Bed3 tenant 500 (`11v2:207`, grounded in `JOINT:102-108`).
  Remainder case: 120500c / 6 = 20083c remainder 2, so two tenants get 20084c
  and four get 20083c; the float shortcut 200.83 x 6 = 1204.98 fails
  reconciliation by 2c (`11v2:207`).

### F5.5 Vacancy and zero-occupant guards

- Denominator is active occupants only (`11v2:209`).
- If N == 0 or D == 0: write a zero-amount vacancy-flagged item, write no
  allocation rows, flag the cycle-unit vacant / landlord-absorbed, and
  `CONTINUE`; never divide and never roll back the batch on this path
  (`11v2:210`).
- Maintenance-restricted beds are excluded the same as vacant (`11v2:211`);
  the denominator snapshot excludes restricted beds (`11v2:211`).
- A single-occupant room charge allocates the full amount
  (individual-equivalent, keeping the room scope audit) (`11v2:212`).

### F5.6 Scope-leak guards

- Allocation FKs plus `UQ (charge, tenancy)` (`11v2:214`).
- App asserts before `INSERT`: a unit charge targets all unit actives; a room
  charge targets room actives only; an individual charge is exactly one row
  for the full total (`11v2:215`).
- Denominator queries are scope-parameterized (unit / room / individual
  `WHERE`), never a global occupant list (`11v2:216`).
- Row-count or sum mismatch aborts the charge and rolls back the batch
  (`11v2:217`).
- Proof shape: a room charge denominator is room-only (Bed2 charge never
  reaches master or Bed3 occupants) while a unit charge reaches all 6
  (`11v2:218`).

### F5.7 Alternate and error flows

- Fixed sums mismatch (for example 200 + 300 against 600): rejected with full
  `ROLLBACK` and zero rows while the cycle stays open (`11v2:220`).
- Pct shares must sum to 100 (60 + 40 accepted, 60 + 30 rejected)
  (`11v2:221`).
- Zero-variance failure on any charge rolls back the whole batch (see F3)
  (`11v2:222`).
- Staggered move-ins (one mid-cycle) are seeded to prove occupancy-day vs
  equal (`11v2:223`).

### F5.8 Postconditions

- Every allocation row stores its rule plus inputs snapshot so statements
  reproduce (`11v2:224`).
- Every statement line derives from a stored rule (`11v2:224`).
- `SUM(allocations) = charge` total for every charge (`11v2:224`).

### F5.9 Mermaid diagram spec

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

(Diagram shape inherited from `11v2:226-247`.)

---

## F6 - Payment recording and reversal

### F6.1 Trigger

- A tenant pays against a bill; multiple payments per bill are recorded with a
  `UNIQUE` transaction reference (`11v2:251`), and a complete payment history
  with transaction reference is kept (`11v2:251`, grounded in `JOINT:76`).

### F6.2 Actors

- Landlord / property admin or admin / staff records the payment (tenant view
  is read-only) (`11v2:252`). No tenant self-payment path is specified; until
  contracts say otherwise, recording is a staff-side write [INF] (`11v2:252`).

### F6.3 Preconditions

- The bill exists; the amount is greater than zero; the transaction reference
  is not already used (`11v2:253`).

### F6.4 Main flow

1. `BEGIN; SELECT bill FOR UPDATE` (serializes concurrent payments on the
   same bill) (`11v2:254`).
2. Recompute `due` and `paid` as `SUM`s (never trust a stored balance)
   (`11v2:254`).
3. `INSERT payment` with the `UNIQUE` transaction reference (`11v2:254`).
4. `COMMIT`; `ROLLBACK` on duplicate reference or amount at or below zero
   (`11v2:254`).

### F6.5 Alternate and error flows

- Duplicate transaction reference: `ROLLBACK`, no second row; the retry
  returns the original, never a second write (`11v2:260`).
- Concurrent payments on one bill: both serialize on `SELECT ... FOR UPDATE`
  with no lost update and the derived status stays correct (`11v2:261`).

### F6.6 Reversal flow

- Corrections are reversals or new rows, never `UPDATE` of posted items or
  allocations (`11v2:263`).
- Exact reversal row shape is unspecified in the read sources. Recommended:
  insert a compensating payment row referencing the original transaction
  reference plus an audit row, in its own transaction; never delete or edit
  the original payment. Confirm against the contracts and data-dictionary
  docs before coding [INF] (`11v2:264`).

### F6.7 Postconditions

- Overpayment becomes credit forward (`11v2:265`).
- Unpaid remainder flows as the next cycle `previous balance` line
  (`11v2:265`).
- Bill status recomputes correctly on read (see F4) (`11v2:265`).

### F6.8 Mermaid diagram spec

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

(Diagram shape inherited from `11v2:267-280`.)

---

## F7 - Damage lifecycle (REPORTED canonical)

### F7.1 Trigger

- A tenant or landlord submits a structured damage or issue report
  (`12v2:126`, grounded in `JOINT:141`).
- No other trigger is defined. Preventive-task findings that file a damage
  report are [INF] (`12v2:127`).

### F7.2 Actors

- Reporter: tenant or landlord (`12v2:131`).
- Verifier: landlord or authorized staff only (`12v2:132`).
- Repairer: unnamed in all sources; repair action and cost are recorded but
  the actor role is a gap (`12v2:133`).
- Closer: by default the landlord or authorized staff [INF] (`12v2:134`).

### F7.3 Preconditions

- The asset exists as a Property Asset row associated with a unit, bedroom, or
  common area (`12v2:138`).
- The space reference exists as a Unit or Room Reference row for the specific
  unit, room, or common area (`12v2:139`).
- The issue category exists as an Issue Category value; reports record issue
  category, and free-text policy is a gap because free text defeats the
  recurring count (`12v2:140`).
- No PK, cardinality, or participation was found for Damage Report, so the
  one-report-names-one-asset-one-space-one-category shape is [INF]
  (`12v2:141`).

### F7.4 State vocabulary (frozen)

Damage order: REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED
(`12v2:47`, grounded in `JOINT:139`; proposal variant with the DEF-1 defect
at `12v2:35`).

| State | Meaning | Allowed next |
|---|---|---|
| REPORTED | Structured report submitted, not yet verified (`12v2:51`) | VERIFIED, CLOSED [INF on CLOSED path, `12v2:51`] |
| VERIFIED | Landlord or authorized staff verified the issue (`12v2:52`) | FOR REPAIR, CLOSED (`12v2:52`) |
| FOR REPAIR | Verified issue assigned for repair action (`12v2:53`) | REPAIRED, CLOSED (`12v2:53`) |
| REPAIRED | Repair action and cost recorded (`12v2:54`) | CLOSED (`12v2:54`) |
| CLOSED | Terminal state after repair or authorized resolution (`12v2:55`) | none, terminal (`12v2:55`) |

- Report must record unit, room or common area, asset, issue category,
  description, date, and optional photo evidence (`12v2:51`).
- Classification must be set at or before VERIFIED [INF] (`12v2:52`).
- CLOSED from VERIFIED is allowed only via the
  authorized-resolution-without-repair path (`12v2:52`).
- Entry to FOR REPAIR implies a Repair row exists or an authorized resolution
  is recorded [INF] (`12v2:53`).
- Rejected: REPORTED -> FOR REPAIR and REPORTED -> REPAIRED (verification
  required first); VERIFIED -> REPAIRED skipping FOR REPAIR in the linear
  model; any backward transition to REPORTED; direct REPORTED -> CLOSED
  without verification or authorized resolution [INF] (`12v2:59-62`,
  `12v2:158`).

Classification table (single copy; slides 6 and 7 duplication noted at
`12v2:37`):

| Classification | Meaning | Charge consequence |
|---|---|---|
| Normal Wear | Deterioration not automatically attributed to a tenant (`12v2:101`) | Never chargeable [INF] (`12v2:101`) |
| Existing Damage | Condition already recorded before the current tenancy (`12v2:102`) | Excluded from move-out charges by baseline pointer [INF] (`12v2:102`) |
| Tenant-Caused Damage | Chargeable only after landlord or authorized verification under the rental agreement (`12v2:103`) | Only classification that becomes a verified charge (`12v2:103`) |
| Undetermined | Requires inspection before responsibility is recorded (`12v2:104`) | Held, never charged until reclassified [INF] (`12v2:104`) |

### F7.5 Main flow

1. Reporter files the report with unit, room or common area, asset, issue
   category, description, date, and optional photo evidence; system creates
   the report in REPORTED (`12v2:145`).
2. Landlord or authorized staff verifies the issue; system moves REPORTED ->
   VERIFIED and records the classification (`12v2:146`).
3. Verified issue is assigned for repair; system moves VERIFIED -> FOR REPAIR;
   repair action and cost are recorded (`12v2:147`).
4. Repair completes; system moves FOR REPAIR -> REPAIRED (`12v2:148`).
5. Case is closed only after repair or an authorized resolution; system moves
   REPAIRED -> CLOSED (`12v2:149`).

### F7.6 Alternate and error flows

- ALT-1a Undetermined at verification: requires inspection before
  responsibility is recorded; report stays VERIFIED (Undetermined) and spawns
  an inspection [INF]; no charge may be raised from this branch because only
  tenant-caused becomes a charge (`12v2:153`).
- ALT-1b Normal Wear at verification: not automatically attributed to a
  tenant; report may still proceed to FOR REPAIR for landlord-funded repair
  but never to a verified charge [INF] (`12v2:154`).
- ALT-1c Authorized resolution without repair: allowed transitions are
  VERIFIED -> CLOSED or FOR REPAIR -> CLOSED; resolution vocabulary is a gap
  (`12v2:155`).
- ALT-1d Existing Damage at verification: condition already recorded before
  the current tenancy; report must cite the prior Condition Record; if it
  cannot cite one, it stays Undetermined [INF] (`12v2:156`).
- ERR-1a Duplicate filing: no dedup or supersede rule was found; both reports
  enter REPORTED independently, a gap that risks inflating the recurring
  count (`12v2:157`).
- ERR-1b Unverified closure attempt (direct REPORTED -> CLOSED) is rejected
  [INF] (`12v2:158`).
- ERR-1c CLOSED without a Repair row and without cited resolution is rejected
  [INF] (`12v2:159`).

### F7.7 Postconditions

- Success: one Damage Report in CLOSED with a terminal classification, plus
  either a Repair row with action and cost or a cited authorized resolution
  (`12v2:163`).
- History preserved without deleting previous records (`12v2:164`).
- Downstream: a CLOSED or REPAIRED tenant-caused report with a recorded cost
  may feed F14 (verified charge) only after the authorization gate; only
  tenant-caused crosses (`12v2:165`).

### F7.8 Mermaid diagram spec

```mermaid
stateDiagram-v2
  [*] --> REPORTED: tenant or landlord submits structured report
  REPORTED --> VERIFIED: landlord or authorized staff verifies
  VERIFIED --> FOR_REPAIR: assign for repair
  FOR_REPAIR --> REPAIRED: record repair action and cost
  REPAIRED --> CLOSED: close after repair
  VERIFIED --> CLOSED: authorized resolution without repair
  FOR_REPAIR --> CLOSED: authorized resolution without repair
  VERIFIED --> VERIFIED: classify Undetermined, hold for inspection
```

(Diagram spec inherited from `12v2:173-183`; the two diagonal CLOSED arrows
implement the or-an-authorized-resolution clause, and the VERIFIED self-loop
implements Undetermined-requires-inspection, per `12v2:185`.)

---

## F8 - Move-in baseline capture (pre-move-in damages as existing-damage entries)

### F8.1 Trigger

- A new tenancy starts. The Tenancy module emits `TenancyStarted`; the
  Condition module opens the move-in baseline [INF] (`12v2:193` notes no
  move-in cross-boundary trigger was found in the two-app design; in one app
  the gap closes as an internal event, candidates recorded at `12v2:193`).

### F8.2 Actors

- Tenancy module as tenancy owner: owns tenancy lifecycle and dates, tenant
  identity, and space availability flag (`12v2:199`).
- Condition inspector: landlord or maintenance administrator, performing the
  move-in checklist (`12v2:200`, grounded in `JOINT:23-26`).
- Tenant: occupant whose tenancy bounds the baseline period; the database can
  identify which tenants occupied a room or bed space during the relevant
  period instead of relying only on current occupants (`12v2:201`).

### F8.3 Preconditions

- Tenancy row exists with move-in and expected move-out dates (`12v2:206`,
  grounded in `JOINT:60`) and a scalar tenancy id such as TEN-1205-03
  (`12v2:206`).
- Assets are registered per space with room-specific and shared coverage
  (`12v2:274`, grounded in `12v2:404` context).
- Baseline linkage columns (tenancy id stored on every Condition Record and
  Inspection) are a gap; without them Existing Damage versus Tenant-Caused
  Damage cannot be distinguished at move-out (`12v2:207`).

### F8.4 Main flow

1. Move-in baseline capture. Condition opens one Inspection of kind move-in
   for the tenancy plus space ref [INF on row shape] (`12v2:211`). Inspector
   completes the condition checklist by room or space and assigned assets,
   capturing many Condition Record rows, one per room or space plus assigned
   asset (`12v2:211`). Optional photos are taken for important condition
   records (`12v2:211`). The set becomes the baseline for future comparison
   (`12v2:211`).
2. Pre-move-in damages as existing-damage entries. Any damage observed before
   the tenant occupies the space is recorded as Condition Record baseline rows
   pointing at the prior state, and any Damage Report filed for the same
   observation is classified Existing Damage citing those rows [INF as the
   Reading A implementation] (`12v2:212`).
3. Active-tenancy notes. Any ad-hoc Condition Records append to history
   without altering the baseline set [INF] (`12v2:213`).

### F8.5 Alternate and error flows

- No baseline found at move-out: Existing Damage is unverifiable; the report
  must stay Undetermined rather than defaulting to Tenant-Caused [INF];
  baseline-completeness gate is a gap (`12v2:220`).
- Photo dispute: a disputed condition has no photo because photos are
  optional with no important-asset list; completeness bar is a gap
  (`12v2:226`).
- Wrong-baseline comparison: Condition Records without tenancy-period refs
  compare against the prior tenant baseline [INF as risk]; mitigation is
  storing the scalar tenancy id on every record (`12v2:225`).

### F8.6 Postconditions

- One move-in Inspection linked to the tenancy id plus a baseline Condition
  Record set; pre-move-in observations recorded as Existing Damage citing
  baseline rows (`12v2:211-212`).
- Baseline rows persist as history; repair and maintenance history is
  maintained without deleting previous records (`12v2:231`).

### F8.7 Mermaid diagram spec

```mermaid
flowchart TD
  A[Tenancy created with move-in and expected move-out dates] --> B[TenancyStarted event opens move-in Inspection]
  B --> C[Capture Condition Records per room-space plus asset with optional photos]
  C --> D[Baseline set linked to tenancy id]
  D --> E[Pre-move-in damages recorded as Existing Damage citing baseline rows]
  E --> F[Active tenancy: ad-hoc Condition Records append only]
```

(Step labels trace to `12v2:256`, internalized: no wire crossing [INF].)

---

## F9 - Periodic and move-out inspections

### F9.1 Trigger

- Periodic inspection: landlord schedule or tenant request; no source defines
  a periodic-inspection trigger, cadence is a gap (`12v2:194`).
- Move-out comparison: Tenancy detects that a tenancy is ending and emits
  `InspectionRequested` to Condition [INF adapted from `12v2:195`; the input
  sends a REST move-out inspection request, grounded in `JOINT:188`].

### F9.2 Actors

- Tenancy module as tenancy owner (`12v2:199`).
- Condition inspector: landlord or maintenance administrator (`12v2:200`).
- Tenant: occupant-period identification applies in shared rooms, not current
  occupants only (`12v2:201`).

### F9.3 Preconditions

- Tenancy ending with known tenancy id, tenant id, unit / room / space refs,
  expected move-out (`12v2:607`, internalized: the input carries these six
  refs plus idempotency key on the wire, `12v2:214`).
- A move-in baseline set already exists for the same tenancy and space
  (`12v2:207`); same-key retry returns the original inspection with no second
  inspection row (`12v2:214`).

### F9.4 Main flow

1. Tenancy emits `InspectionRequested`; Condition opens one move-out
   Inspection linked to the same tenancy id [INF adapted from `12v2:214`,
   where the input is a REST request returning inspection id with status
   PENDING].
2. Condition retrieves the relevant unit, room, or space reference and
   performs the condition comparison (`12v2:215`, grounded in `JOINT:189`):
   many final Condition Record rows compared against the F8 baseline set
   (`12v2:215`).
3. Shared-room attribution uses occupant-period identification, not current
   occupants only (`12v2:215`).
4. Classification and decision: Normal Wear stays non-chargeable, Existing
   Damage is excluded by baseline pointer, Tenant-Caused becomes chargeable
   only after verification, Undetermined is held for inspection (`12v2:216`).
   No-charge path still closes the Inspection and records final Condition
   Records [INF] (`12v2:216`); charge path continues to F14 (`12v2:216`).
5. If applicable, the verified damage charge is passed to Billing as
   `ChargeApproved` (`12v2:456`, grounded in `JOINT:164`).

### F9.5 Alternate and error flows

- No baseline found: comparison cannot exclude pre-existing items; affected
  reports stay Undetermined [INF] (`12v2:220`).
- No charge outcome: comparison finds only Normal Wear or Existing Damage;
  Inspection closes, final records persist, no charge emitted [INF]
  (`12v2:221`).
- Shared-space ambiguity: a common-area asset has no single tenancy;
  attribution method is a gap (`12v2:222`).
- Duplicate request: same-key retry returns the original inspection id with
  no second row (`12v2:214`).

### F9.6 Postconditions

- Success with charge: a move-out Inspection linked to the tenancy id, a
  final Condition Record set, a comparison result excluding pre-existing
  items, and one approved charge carrying inspection and tenancy ids
  (`12v2:229`).
- Success without charge: a closed Inspection plus final Condition Records
  and no charge event [INF] (`12v2:230`).
- Baseline rows and final rows persist as history (`12v2:231`).

### F9.7 State transitions

- Inspection: PENDING on creation via the tenancy request; terminal inspection
  states beyond PENDING are a gap (`12v2:106`, `12v2:235`).
- Condition Records: no status transitions; kinds BASELINE, FINAL, AD-HOC
  (AD-HOC and CURRENT-as-view are [INF]) (`12v2:69-76`).
- Damage Reports touched by the comparison follow F7 states (`12v2:237`).

### F9.8 Mermaid diagram spec

```mermaid
flowchart TD
  A[Tenancy ending detected] --> B[InspectionRequested event to Condition]
  B --> C[Move-out Inspection opened, PENDING]
  C --> D[Capture final Condition Records]
  D --> E[Compare baseline set versus final set]
  E --> F{Chargeable Tenant-Caused damage verified}
  F -->|yes| G[Emit ChargeApproved to Billing]
  F -->|no| H[Close Inspection with no charge]
```

(Diagram spec adapted from `12v2:241-254`; REST POST nodes replaced by the
internal event [INF].)

---

## F10 - Repair (corrective)

### F10.1 Trigger

- A Damage Report reaches VERIFIED or FOR REPAIR in F7; repair action and
  cost are recorded (`12v2:264`).
- Preventive-task findings that discover damage may also trigger this flow
  [INF] (`12v2:265`).

### F10.2 Actors

- Landlord or maintenance administrator as the Condition-side owner
  (`12v2:270`, grounded in `JOINT:23-26`).
- Repair actor is unnamed in all sources, a gap (`12v2:270`).
- Cost verifier: landlord verifies any chargeable damage at move-out and
  repair cost feeds verification [INF] (`12v2:271`).

### F10.3 Preconditions

- One Damage Report in VERIFIED with a classification set (`12v2:275`).
- The asset and space refs exist (`12v2:276`).
- History must remain append-only; repair and maintenance history is kept
  without deleting previous records (`12v2:277`).

### F10.4 Main flow

1. Repair is authorized from the VERIFIED report; system moves the report
   VERIFIED -> FOR REPAIR (`12v2:281`).
2. Repair is performed. Action text, cost, actor, and date are recorded on a
   Repair row for the damage report; Repair is defined as repair action and
   cost for a damage report (`12v2:282`). Column detail beyond action and
   cost is [INF] (`12v2:282`).
3. System moves the report FOR REPAIR -> REPAIRED (`12v2:283`).
4. Repair History is updated; Repair History is the complete log of all past
   repairs per asset (`12v2:284`). Whether History is a base table fed by
   same-transaction writes or a view over Repair plus Task completions is
   undecided; treat the History write as either a same-transaction insert or
   an automatic view refresh [INF] (`12v2:284`).
5. Report moves REPAIRED -> CLOSED after repair (`12v2:285`).

### F10.5 Alternate and error flows

- ALT-3a Authorized resolution without repair: closure cites an authorized
  resolution instead of a Repair row; resolution vocabulary is a gap
  (`12v2:289`).
- ALT-3b Repeat visits: one report needs many Repairs; one-report-to-many
  cardinality is [INF]; each visit appends a Repair row and the report stays
  FOR REPAIR until the final visit [INF] (`12v2:290`).
- ALT-3c Repair reveals a restrictable condition: if the issue is serious and
  unresolved, Maintenance raises `SpaceRestricted` in parallel via F13
  (`12v2:291`). Whether a Repair alone without a Damage Report can restrict
  is a gap (`12v2:291`).
- ERR-3a Cost divergence: no rule states whether Repair cost or the approved
  charge amount is source vs copy; until defined, the Billing-side charge
  amount is the money truth [INF]; reconciliation is a gap (`12v2:292`).
- ERR-3b Currency and units: the Billing side is integer centavos with PHP
  currency; no Condition-side cost type was found, so Condition must record
  integer centavos in PHP to protect the allocation invariant [INF as
  proposal] (`12v2:293`).
- ERR-3c Closure bypass: CLOSED without a Repair row and without cited
  approval evidence is rejected [INF]; approval-evidence requirement is a gap
  (`12v2:294`).
- ERR-3d Double counting with preventive work: a preventive task that finds
  damage may log the same physical work in three places with three costs;
  prevention rule is a gap pending the Task-versus-Repair line (`12v2:295`).

### F10.6 Postconditions

- Success: one or more Repair rows for the report, one Repair History entry
  set per asset, and the report in REPAIRED or CLOSED (`12v2:299`).
- Restriction truth updated if F13 was entered (`12v2:300`).
- Charge path armed: a repaired tenant-caused report with a recorded cost is
  eligible for F14 verification (`12v2:301`).

### F10.7 Mermaid diagram spec

```mermaid
flowchart TD
  A[Damage Report VERIFIED with classification] --> B[Authorize repair, move to FOR REPAIR]
  B --> C[Perform repair, record action and cost]
  C --> D[Append Repair History per asset]
  D --> E[Move report to REPAIRED]
  E --> F[Close report after repair]
  B --> G[Authorized resolution without repair, close directly]
  C --> H[Serious unresolved issue, raise SpaceRestricted in parallel]
```

(Diagram spec inherited from `12v2:310-318`.)

---

## F11 - Recurring-issue detection (3 reports, same asset plus category, 6 months)

### F11.1 Trigger

- Database rule evaluation over Damage Reports. The system identifies repeated
  problems using simple database rules, not artificial intelligence
  (`12v2:327`).
- Evaluation cadence is not defined in any source (gap); candidate cadences
  are on-report-insert or nightly batch [INF as options, to be decided]
  (`12v2:328`).

### F11.2 Actors

- System as detector: applies the rule and flags the asset for landlord
  review (`12v2:332`).
- Landlord as decider: decides whether to replace an asset rather than keep
  repairing it (`12v2:333`).
- Reporter discipline matters: reporters file with a keyable category because
  the rule needs one; category governance is a gap (`12v2:334`).

### F11.3 Preconditions

- Rule definition: same asset and issue category reported 3 or more times
  within 6 months (`12v2:338`).
- Reports carry asset plus category plus date; report fields include unit,
  room or common area, asset, issue category, description, date, optional
  photo (`12v2:339`).
- Issue Category exists as a lookup; Category answers what kind of problem
  while Classification answers whose responsibility; one lookup table per
  value set is required, never a catch-all (`12v2:340`).
- Asset identity is stable across tenancies, otherwise history breaks and the
  count splits [INF as risk]; per-space asset uniqueness rule is a gap
  (`12v2:341`).

### F11.4 Main flow

1. System counts reports grouped by asset plus issue category over a rolling
   6-month window; rule threshold is count at or above 3 (`12v2:345`).
2. On reaching 3, system flags the asset for landlord review (`12v2:346`).
3. Landlord reviews examples such as repeated clogged sink reports, recurring
   air-conditioner malfunction, repeated electrical outlet issues, or repeated
   door-lock or cabinet damage (`12v2:347`).
4. Landlord decides replace versus keep repairing; the rule exists to support
   this replace-versus-repair decision (`12v2:348`).

### F11.5 Alternate and error flows

- ALT-4a Below threshold: count is 1 or 2 in the window; no flag; count
  persists for future evaluation [INF] (`12v2:352`).
- ALT-4b Configurable threshold variant: the joint automation list calls
  thresholds configurable; if adopted, the same flow runs with a per-category
  threshold replacing the fixed 3; fixed-versus-configurable is a gap per
  DEF-5 (`12v2:353`).
- ERR-4a Free-text drift: reporters type variants for the same failure and
  the flag never fires because the category key differs; mitigation is a
  frozen category list with no free text [INF as proposal] (`12v2:354`).
- ERR-4b Asset-category mismatch: an electrical category applied to a bed
  asset suggests misclassification; no validation matrix was found; flag as
  suspect rather than counting it, handling is a gap (`12v2:355`).
- ERR-4c Duplicate inflation: duplicate reports for one incident inflate the
  count; dedup rule is a gap (`12v2:356`).
- ERR-4d Duplicate assets: two rows for one physical AC split the count and
  hide the replace signal; per-space uniqueness rule is a gap (`12v2:357`).
- ERR-4e Window-boundary off-by-one: exact 6-month boundary semantics are
  undefined (gap); until defined, use a rolling 183-day window with report
  date inclusive [INF as proposal] (`12v2:358`).

### F11.6 Postconditions

- Success: one flag per asset plus category reaching threshold, visible for
  landlord review (`12v2:362`).
- Decision recorded: replace or keep repairing, with the decision and date
  appended to history [INF] (`12v2:363`).
- No automatic work order is created by this flow in any source;
  auto-creation is a gap; the flag is review-only (`12v2:364`).

### F11.7 Mermaid diagram spec

```mermaid
flowchart TD
  A[Damage Report filed with asset plus category plus date] --> B[Count reports for same asset plus category in rolling 6 months]
  B --> C{Count at or above 3}
  C -->|no| D[No flag, count persists]
  C -->|yes| E[Flag asset for landlord review]
  E --> F[Landlord reviews repeat examples]
  F --> G{Replace versus keep repairing}
  G -->|replace| H[Record replace decision, schedule corrective work]
  G -->|repair| I[Continue repair flow per report]
```

(Diagram spec inherited from `12v2:372-382`; threshold and examples trace to
`12v2:384`.)

---

## F12 - Preventive maintenance scheduling

### F12.1 Trigger

- A recurring maintenance schedule exists for a landlord-managed asset
  (`12v2:393`).
- Time arrival: the schedule due date arrives and the system auto-generates
  the upcoming task (`12v2:393`); generation is also automation item 16
  (`12v2:393`, grounded in `JOINT:210`).

### F12.2 Actors

- Landlord or maintenance administrator: configures schedules and receives
  overdue attention flags (`12v2:397`).
- System as generator: auto-generates upcoming maintenance tasks
  (`12v2:398`).
- Task performer is unnamed, a gap (`12v2:399`).

### F12.3 Preconditions

- One Maintenance Schedule row per asset plus cadence, with frequency,
  next-due, and active flag [INF on columns, because no columns were found]
  (`12v2:403`).
- The asset is landlord-managed and associated with its space (`12v2:404`).
- Schedule-versus-Task separation holds: Schedule is the cadence, Task is the
  occurrence; overdue and next-due features require the pair (`12v2:405`).

### F12.4 Main flow

1. Landlord configures the recurring schedule for the asset (`12v2:409`).
2. System generates the upcoming task automatically as the due date
   approaches; Task is defined as the auto-generated occurrence of a schedule
   (`12v2:410`).
3. Task is performed and completion is recorded with next-due computation;
   completed maintenance records and next-due dates are kept (`12v2:411`).
4. Overdue tasks are marked for landlord attention (`12v2:412`).

### F12.5 Alternate and error flows

- ALT-5a Task finds damage: the performer discovers damage during preventive
  work; file a Damage Report in REPORTED and continue in F7 [INF]
  (`12v2:416`).
- ALT-5b Schedule edit mid-cycle: frequency changes with open tasks; no
  defined behavior was found, a gap (`12v2:417`).
- ERR-5a Next-due skew: no rule states whether next-due advances on
  completion date or on schedule date; rule is a gap (`12v2:418`).
- ERR-5b Overdue definition missing: how many days past due counts as overdue
  is undefined, a gap (`12v2:419`).
- ERR-5c Overdue blocking occupancy: whether an overdue task alone without a
  damage report can trigger a space restriction was not found; until defined,
  tasks alone do not restrict and only a serious unresolved issue restricts
  via F13 [INF as safe default] (`12v2:420`).
- ERR-5d Orphan tasks: schedule deleted or asset retired with open tasks; no
  cascade or cancel rule was found, a gap (`12v2:421`).
- ERR-5e Double counting: the same physical work logs as a Task completion
  plus a Damage Report plus a Repair with three costs; prevention requires the
  Task-versus-Repair line (Task is preventive and schedule-born, Repair is
  corrective and report-born); decision is a gap (`12v2:422`).

### F12.6 Postconditions

- Success: one completed Task row per occurrence, next-due advanced, overdue
  flags cleared, completed records retained (`12v2:426`).
- History preserved without deletion (`12v2:427`).
- No Billing-side effect on this flow alone; Billing is touched only if F13
  restriction is entered (`12v2:428`).

### F12.7 State notes

- Schedule active versus inactive [INF] (`12v2:432`).
- Task pending versus completed versus overdue [INF]; overdue threshold is a
  gap per ERR-5b (`12v2:433`).

### F12.8 Mermaid diagram spec

```mermaid
flowchart TD
  A[Configure recurring schedule per landlord-managed asset] --> B[Due date approaches, system auto-generates task]
  B --> C[Perform task, record completion and next-due date]
  C --> D{Task overdue}
  D -->|no| E[Retain completed record, await next cycle]
  D -->|yes| F[Mark overdue for landlord attention]
  F --> C
  C --> G{Damage found during task}
  G -->|yes| H[File Damage Report, enter F7]
  G -->|no| E
```

(Diagram spec inherited from `12v2:437-448`.)

---

## F13 - Restriction and clearance (maintenance-based availability)

### F13.1 Trigger

- Restriction: Maintenance records a serious unresolved issue in a room or
  unit (`12v2:530`, grounded in `JOINT:196`); internally this raises
  `SpaceRestricted` [INF] (`0.4`).
- Clearance: repair completes and Maintenance raises `SpaceCleared` [INF
  adapted from `12v2:531`, where the input sends a clearance update,
  grounded in `JOINT:199`].
- No other trigger is defined; whether an overdue preventive task alone can
  trigger restriction was not found, a gap (`12v2:532`).

### F13.2 Actors

- Maintenance module as condition truth: asserts whether a space is safe to
  occupy [INF adapted from `12v2:536`, where the input splits truth between
  two apps].
- Space module as availability enforcer: flips its own space status in one
  transaction with audit and prevents the affected rental space from being
  marked available for a new tenant [INF adapted from `12v2:537`, grounded in
  `JOINT:198`].
- Landlord as repair closer: completes repair and authorizes clearance [INF]
  (`12v2:538`).

### F13.3 Preconditions

- The space ref exists in one shared table (single app, no wire encoding);
  the grain rule survives: room-grain restriction blocks all bed spaces in
  that room while bed-grain blocks one [INF adapted from `12v2:542`].
- Space tracks restriction state plus reason plus timestamp per space; no
  ordering sequence store exists (the input's `last_dormcare_seq` and
  `space_seq` are dropped with the wire, `C01:750`, `C01:101`) [INF adapted
  from `12v2:543-544`].
- Module permission checks replace the wire scope
  `rentrack:restriction:write` [INF adapted from `12v2:545`].

### F13.4 Main flow

1. Maintenance records the serious issue and raises `SpaceRestricted`
   carrying the space ref and reason only; event id, sequence, and
   occurred-at die with the wire [INF adapted from `12v2:549`, where the
   input posts those extra fields].
2. Space applies it in one transaction: status flip to RESTRICTED plus
   history plus audit, or full ROLLBACK [INF adapted from `12v2:550`].
3. Space blocks assignment: subsequent assignment to the restricted space is
   rejected 409 SPACE_RESTRICTED (`12v2:551`).
4. Repair completes; Maintenance raises `SpaceCleared` with the space ref;
   the clearance precondition is state RESTRICTED, else rejected 409
   `SPACE_RESTRICTED` with zero writes [INF adapted from `12v2:552`, where
   the input requires a strictly greater sequence].
5. Space returns to AVAILABLE with the trail retained; restrict and clear
   events land in occupancy history (`12v2:553`, grounded in `JOINT:200`).

### F13.5 Alternate and error flows

- ALT-7a Room-grain versus bed-grain: room-grain blocks all bed spaces in
  that room, bed-grain blocks one [INF] (`12v2:557`).
- ALT-7b Consistency recovery: none needed. Restriction state, occupancy
  history, and audit are rows in one database written in one transaction; no
  cross-system event can be dropped and no reconcile job exists [INF adapted
  from `12v2:558`, where the input reconciles across the wire; the reconcile
  job is dead at `C03:291`].
- ERR-7a Duplicate restriction re-apply: `SpaceRestricted` on an already
  RESTRICTED space is idempotent with zero new writes [INF adapted from
  `12v2:559`, where the input rejects incoming sequence at or below stored
  with 409 `STALE_REJECTED`].
- ERR-7b Out-of-state clearance: `SpaceCleared` while the space is not
  RESTRICTED is rejected 409 `SPACE_RESTRICTED` with zero writes [INF
  adapted from `12v2:560`; state-precondition rule at `C03:273`].
- ERR-7c Replay: a repeated action is absorbed by the same state guard (a
  re-apply in the target state writes nothing); a user mutation retried with
  the same Idempotency-Key and same body returns the original result, while
  the same key with a different body is 422 `KEY_REUSE` [INF adapted from
  `12v2:561`, where the input replays by event id as 200
  `DUPLICATE_IGNORED`; `C03:271-272`].
- ERR-7d Unknown space ref returns 404 with no field values (`12v2:562`).
- ERR-7e Permission denial: a caller without the restriction-write
  permission returns 403 `FORBIDDEN` or `FORBIDDEN_ROLE` [INF adapted from
  `12v2:563`, where the input denies cross-scope credentials 403
  `SCOPE_DENIED`; `C03:306`].
- ERR-7f Serious undefined: which issues restrict versus merely warn was not
  found; until a severity rule exists, restriction issuance is landlord
  judgment, a gap (`12v2:564`).
- ERR-7g Restriction without clearance: the stored space state stays
  RESTRICTED until an explicit clearance action flips it; the row is the
  single truth, so no catch-up job is needed, and the admin override with
  reason plus audit is the escape path [INF adapted from `12v2:565`, where
  the input relies on the reconcile job; `C03:405`].
- ERR-7h Direct AVAILABLE patch: a direct write of a space to AVAILABLE
  while RESTRICTED returns 409; the M2 clearance operation or the admin
  override with reason plus audit are the ways back, not a webhook [INF
  adapted from `12v2:566`, where the input rejects PATCH as webhook-only;
  `C03:405`].

### F13.6 Postconditions

- Restricted success: space in RESTRICTED with reason and timestamp set,
  assignment blocked 409, restrict event in occupancy history [INF adapted
  from `12v2:570`].
- Cleared success: space in AVAILABLE with restriction fields nulled and
  trail retained, clear event in occupancy history (`12v2:571`, grounded in
  `JOINT:200`).

### F13.7 Mermaid diagram spec

```mermaid
stateDiagram-v2
  AVAILABLE --> RESTRICTED: SpaceRestricted applied
  RESTRICTED --> AVAILABLE: SpaceCleared applied
  RESTRICTED --> RESTRICTED: repeat apply, idempotent no-op
  AVAILABLE --> AVAILABLE: repeat clear, idempotent no-op
  state AVAILABLE {
    [*] --> clear: restriction_state clear
  }
  state RESTRICTED {
    [*] --> restricted: assignment 409 SPACE_RESTRICTED
  }
```

(Diagram spec inherited from `12v2:581-593`; POST edges renamed to internal
events and the guards are state preconditions, no sequence [INF].)

---

## F14 - Move-out charge to final statement path

### F14.1 Trigger

- Move-out comparison in F9 concludes that Tenant-Caused Damage is verified,
  or any verified tenant-caused repair cost becomes chargeable; the landlord
  verifies the chargeable damage (`12v2:456`, grounded in `JOINT:190`).
- Verified damage charge, if applicable, is passed to Billing (`12v2:456`,
  grounded in `JOINT:164`).
- Scope includes verified damage-charge handoff; handoff is automation item
  19 (`12v2:457`, grounded in `JOINT:212-213`).

### F14.2 Actors

- Verifier: landlord or authorized staff; verification identity is carried as
  verified-by, and verification is required before Tenant-Caused Damage
  becomes chargeable (`12v2:461`).
- Condition module as sender: passes the verified charge and reference to
  Billing [INF adapted from `12v2:462`, where the input sends across the
  wire, grounded in `JOINT:191`].
- Billing module as poster: adds the approved charge to the tenant final
  billing statement and records the settlement (`12v2:463`, grounded in
  `JOINT:192`).

### F14.3 Preconditions

- One move-out Inspection linked to the tenancy id with a completed
  baseline-versus-final comparison (`12v2:467`).
- At least one Damage Report classified Tenant-Caused Damage after
  verification (`12v2:468`).
- A recorded Repair cost exists where the charge is cost-based [INF as
  precondition, because whether Tenant-Caused requires a Repair cost row is
  undecided] (`12v2:469`).
- Tenancy exists and is ending; unknown tenancy is rejected 404 (`12v2:470`).
- Handoff carries the internal operation signature: inspection id, amount in
  centavos at or above 0, currency PHP, classification tenant-caused only,
  verified-by, and evidence refs, plus the user Idempotency-Key (`12v2:476`;
  signature per `C03:226`). Tenancy is read from the inspection FK; event
  id, sequence, and occurred-at die with the wire. HMAC and wire scopes do
  not apply in one app; the same checks run as an in-transaction
  authorization and validation step [INF adapted from `12v2:471`].

### F14.4 Main flow

1. Authorization gate. Landlord verifies the chargeable damage (`12v2:475`,
   grounded in `JOINT:190`) and sets classification Tenant-Caused Damage
   (`12v2:475`). Only tenant-caused crosses the gate; non-tenant-caused
   values are rejected at the gate and never posted [INF] (`12v2:475`).
2. Condition emits `ChargeApproved` with the F14.3 payload in one Billing
   transaction: bill item plus balance plus audit insert, or full ROLLBACK on
   validation fail [INF adapted from `12v2:477`]. Verified damage lands as a
   BillItem of kind damage on the final bill with the internal provenance
   column `source_event_id` (internal-only, no wire or inbox producer; CV1-07),
   then settles in the settlement table; bill item key uses
   `damage:<inspectionId>` (`12v2:477`). Verified damage bypasses the utility
   charge table and appends as damage items directly (`12v2:505`).
3. Billing returns applied; the approved charge appears on the tenant final
   statement (`12v2:478`, grounded in `JOINT:192`). Demo reference: one
   verified charge such as TEN-1205-03 75000c for a missing asset
   (`12v2:478`).

### F14.5 Alternate and error flows

- ALT-6a No charge outcome: comparison yields only Normal Wear or Existing
  Damage; no charge emitted and the Inspection closes [INF] (`12v2:482`).
- ALT-6b Zero-amount informational verification: amount 0 is allowed on one
  reading and rejected 422 on another; policy is a gap, do not freeze
  (`12v2:483`).
- ERR-6a Classification guard: charge classified anything other than
  tenant-caused is rejected 422 (`12v2:484`).
- ERR-6b Unknown tenancy: 404 (`12v2:485`).
- ERR-6c Amount guard: amount at or below 0 rejected 422 on the strict
  reading; see ALT-6b conflict (`12v2:486`).
- ERR-6d Repeat verification: one open verification per inspection; a
  superseding verification writes a new row (append-only), and one charge
  per inspection per tenant is held by the natural unique
  `UQ (inspection_id, tenancy_id)` on `verified_charge` (`12v2:487`; rule
  per `C03:274`, `C01:83`).
- ERR-6e Replay: same Idempotency-Key and same body returns 200
  `DUPLICATE_IGNORED` with the original result id and no second Bill Item;
  the same key with a different body is 422 `KEY_REUSE` (`12v2:488`;
  `C03:271`).
- ERR-6f Key reuse with different body returns 422 KEY_REUSE (`12v2:489`).
- ERR-6g Auth failures: bad timestamp, reused nonce, bad signature, or scope
  denial map to module permission denials with audit in one app [INF adapted
  from `12v2:490`].
- ERR-6h Evidence dangling: evidence refs cross with no evidence store or URL
  scheme found; Billing stores the refs for audit but cannot fetch without a
  scheme [INF as limitation]; registry definition is a gap (`12v2:491`).
- ERR-6i Line-item granularity: one total per inspection versus line items per
  asset is undecided (gap); the Billing append is one Bill Item per charge
  event (`12v2:492`).
- ERR-6j Void or refund path: no void or refund path was found (gap);
  corrections follow the reversals-only rule by analogy [INF] (`12v2:493`).

### F14.6 Postconditions

- Success: exactly one Bill Item of kind damage on the ending tenancy final
  statement per charge event, one audit row in the same transaction, and one
  settlement row recording the application (`12v2:497`; the fused schema has
  no event-log or dedup table, `C01:101`).
- Billing adds the approved charge to the final billing statement and records
  the settlement (`12v2:498`, grounded in `JOINT:192`).
- Failed handoffs write an audit refusal row with zero domain writes; the
  state guard plus `UQ (inspection_id, tenancy_id)` prevents a second charge
  (`12v2:499`).

### F14.7 State notes

- Damage Report must be VERIFIED or beyond with classification Tenant-Caused
  Damage (`12v2:503`).
- Inspection is the cited comparison context via inspection id (`12v2:504`).
- Billing rows follow Billing states: bill kind regular or final, bill item
  kind rent or utility or damage or adjustment, settlement status open or
  settled (`12v2:505`).

### F14.8 Mermaid diagram spec

```mermaid
flowchart TD
  A[Move-out comparison complete] --> B{Classification Tenant-Caused and landlord verified}
  B -->|no| C[No charge: close Inspection]
  B -->|yes| D[Authorization gate passes: tenant-caused only]
  D --> E[In-process call ChargeApproved: inspectionId plus amount plus classification plus verifiedBy plus evidenceIds]
  E --> F{Authorization plus classification plus amount checks}
  F -->|pass| G[One-tx append: BillItem damage plus audit plus settlement]
  G --> H[Applied, charge on final statement]
  F -->|unknown inspection or tenancy| I[Return 404]
  F -->|non-chargeable class or bad amount| J[Return 422]
  F -->|older verifiedAt for the same inspection| K[Supersede: new verification row, no stale 409]
  F -->|replay Idempotency-Key| L[Return 200 DUPLICATE_IGNORED, bill unchanged]
```

(Diagram spec inherited from `12v2:509-522`; POST edges replaced by the
internal call and the replay branch is keyed by Idempotency-Key, not an
event id [INF].)

### F14.9 End-to-end move-out order (internal sequence)

1. Tenancy detects the ending tenancy and emits `InspectionRequested`
   [INF adapted from `12v2:611`, where the input sends the request over REST,
   grounded in `JOINT:188`].
2. Condition retrieves the space ref and performs the comparison (F9)
   (`12v2:612`).
3. Landlord verifies any chargeable damage through the F14.4 gate,
   tenant-caused only (`12v2:613`).
4. Condition emits `ChargeApproved` to Billing [INF adapted from `12v2:614`,
   where the input posts verified-charges over REST, grounded in
   `JOINT:191`].
5. Billing adds the approved charge to the final statement and records the
   settlement; each handoff is one transaction or full ROLLBACK (`12v2:615`,
   grounded in `JOINT:192`).
6. Postconditions: closed move-out Inspection, final Condition Records, one
   damage Bill Item on the final statement per charge event, settlement rows
   recording deposit apply or refund (sample hold 4000.00, apply 1500.00,
   refund 2500.00), and preserved history (`12v2:619`).

---

## Scheduled jobs list (Lintel internal)

| Job | Trigger | Source | Notes |
|---|---|---|---|
| Monthly billing batch (rent plus utility allocation plus statements) | Configured billing date per active tenancy; cycle row open (`11v2:321`) | `JOINT:72`; automation item 11 (`JOINT:204`); run boundary (`11v2:321`) | One ACID unit; post-commit handlers only after `COMMIT` [INF adapted from `11v2:321`, where the input keeps HTTP and reminders in the outbox worker] |
| Overdue scan plus reminder enqueue | Periodic scan for bills with `paid < due` and now past due; dedup key is `(cycle, tenancy, date)` for exactly-once per day (`11v2:322`) | Automation item 14 (`JOINT:207`); scan rule (`11v2:322`) | Read-only scan, no locks; the worker sends post-commit; daily cadence follows from the per-date key but no source states the schedule outright [INF] (`11v2:322`) |
| Expected move-out scan plus internal inspection requests | Periodic scan of expected move-out dates approaching or reached (`11v2:323`) | Automation item 15 (`JOINT:209`); request path (`API05:13`, `API05:31`) | Feeds F9; lead time and cadence are not specified in the read sources [INF] (`11v2:323`) |
| Preventive-maintenance task generation | Schedule due date arrives per landlord-managed asset (`12v2:393`) | Automation item 16 (`JOINT:210`) | Maintenance-module job, not Billing; in one app this is simply the F12 generator on a schedule (`11v2:324` lists it as a boundary only in the two-app design) |
| Recurring-issue evaluation | Evaluation over Damage Reports; cadence undecided: on-report-insert or nightly batch [INF] (`12v2:328`) | Rule threshold (`12v2:338`); automation item 17 (`JOINT:211`) | Flag-only, no auto work order (`12v2:364`); in one app this is a Maintenance-module job (`11v2:325` lists it as a boundary only in the two-app design) |

Event-driven (not scheduled) internal handoffs: charge approval, restriction,
and clearance, each deduplicated by its natural DB unique or state guard (one
Bill Item per charge, one charge per inspection per tenant, restriction
state) [INF adapted from `11v2:327`, where the input dedupes REST intakes by
inbox `event_id` PK; `C03:272`, `C01:83`].

---

## Cross-cutting rules for implementers (internalized)

- Idempotency everywhere: `UNIQUE(billing_cycle_id, tenancy_id, item_key)` on
  bill items, `UNIQUE(utility_charge_id, tenancy_id)` on allocations,
  `UNIQUE` payment transaction reference, plus state guards on
  restriction/clearance and the mutation-replay rule (same Idempotency-Key
  plus same body replays; different body is 422 `KEY_REUSE`) [INF adapted
  from `11v2:331`, where the input also uses the inbox `event_id` PK; event
  dedup is replaced by natural DB uniques per `C08:73`, `C03:272`].
- Occupancy and billing history reports plus payment ledgers stay append-only
  (`11v2:332`); occupancy history and utility allocation are separate fact
  tables so status and shares are derived facts with their own keys, never
  columns on the space row (`11v2:332`).
- Every statement line carries its rule plus params (`11v2:333`).
- Boundary collapsed: one app, one database, scalar internal refs (unit code
  like U-1205, room code like U-1205-BR1, tenancy id like TEN-1205-03 per
  `API05:7`); no frozen cross-group types, no shared-table prohibition
  applies internally [INF adapted from `12v2:684`, which forbids shared tables
  between two groups].
- Auth collapsed: HMAC, skew, nonce, per-service secrets, and wire scopes do
  not apply between modules; they are replaced by role checks on the caller
  (landlord / staff / tenant-own) plus the F14.4 authorization gate [INF
  adapted from `API05:23` and `12v2:685`].
- Ordering is state-based, not sequence-based: restriction applies only from
  a clear state (or idempotent re-apply), clearance only from RESTRICTED,
  and out-of-state requests are rejected 409 `SPACE_RESTRICTED`; no
  `last_seq` store exists. Verified charges append in `verified_at` order
  under the one-open-verification-per-inspection rule, where a superseding
  write lands as a new row [INF adapted from `API05:25` and `12v2:687`,
  where the input orders by sequence and rejects stale rows; `C03:273-274`].
- Atomicity: each handoff is one transaction with ROLLBACK on validation fail
  [INF adapted from `API05:26` and `12v2:688`]; corrections are reversals and
  new rows, balances are SUM-recomputed on read (`12v2:688`).
- Tenancy-object versus integration-contract baseline refs, baseline
  completeness bar, serious threshold, and legal-agreement storage stay open
  prof questions (`12v2:700-703`); move-in trigger shape, tenancy linkage
  columns, baseline marker, evidence registry, inspection states, repair
  history shape, Task-versus-Repair accounting, category governance, asset
  identity, charge shape, and restriction shape stay open team decisions
  (`12v2:707-719`).

(End of file.)

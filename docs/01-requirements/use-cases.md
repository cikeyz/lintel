# Lintel Use Cases (fused single application)

Status: v0.1 draft, 2026-10-03. Rubric pending: the graded rubric for this
deliverable is not yet confirmed, so nothing here is claimed as rubric-final.
Scope: actor-facing use cases for the fused system (one app, one PostgreSQL
database, one UI), plus a use case diagram specification tied to IM Module 8
(`docs/reference/course-im/MDs/08_Module-8_Use-Case-Diagram-in-DBMS.md`).
Requirement IDs are the candidate IDs in `rtm.md`; IDs are stable and never
recycled.

Sources: `docs/reference/planning-snapshot/consolidation/C05-workflows.md`
(flow detail), `docs/reference/planning-snapshot/consolidation/C08-requirements.md`
(requirement deltas, A1-A6 preservation),
`docs/reference/planning-snapshot/consolidation/C01-fused-schema.md` (entities), and
`docs/reference/planning-snapshot/blueprint-v2/06-fused-product-brief.md`
section 3 (role names). Rubric: `docs/reference/course-im/MDs/08_Module-8_Use-Case-Diagram-in-DBMS.md`.
Marking: `[INF]` = planning inference no source states; `[CANDIDATE]` = unfrozen.
Modules: M1 = Lintel Ledger (rental/billing); M2 = Lintel Upkeep (property
care); Cross = M-CORE shared core and seams (`prd.md:17`).
ASCII only, hyphens only.

Role names follow the product brief section 3.1: landlord / property
owner-operator, admin / staff, tenant, maintenance administrator (proposed,
RQ-06). The service-principal actors of the two-app design (DORMCARE service,
RENTRACK service) retire under fusion; the flows they carried are internal
steps below (`C08:56`). The system worker is an in-process job runner, not a
user role (`06BRIEF:180`).

---

## UC-01 Assign occupancy to a space

- Requirement: FR-001, FR-002, FR-006 (see `rtm.md`).
- Actors: primary landlord / admin-staff. Secondary: none. Tenant is
  read-only and never transitions tenancy state (`C05:130`).

### Preconditions (`C05:135-148`)

1. The target space exists with a configured capacity.
2. Active occupant count is below capacity (count of active stays vs
   capacity).
3. No overlapping stay on the same bed (the EXCLUDE overlap guard).
4. The space is not maintenance-restricted; restriction state is joined
   before assignment.
5. Exactly one tenancy level is set per row (unit / room / bed).
6. The row stores move-in date, expected move-out date, rental rate,
   deposit, and status.

### Main flow (`C05:150-168`)

1. Operator picks property, unit, room, or bed space.
2. The transaction checks capacity against active stays inside the write
   transaction.
3. The overlap guard is evaluated for the target bed.
4. Restriction state is joined; a restricted space cannot be selected.
5. The tenancy row is inserted (`active` at move-in; tenancy.status CHECK in (active, ended, cancelled)). A `reserved` future booking is a phase label, not stored: no tenancy row exists before move-in, so it holds no bed and is excluded from capacity counts and billing denominators.
6. An `assign` row is appended to occupancy history in the same transaction.
7. Commit; the system emits `TenancyStarted`, which opens the move-in
   baseline inspection in Lintel Upkeep `[INF]` (F8, `C05:869-909`).

Transfer variant: close the old row by setting its stay end date, then open a
new row for the new space, sequentially (close before insert), each leg
prorated for occupancy-day charges. History is preserved by close plus open,
never by updating history in place (`C05:165-168`).

### Alternate and error flows (`C05:170-184`)

- Assign into a full room: reject, no row written, response names the room.
- Overlapping stay on the same bed: reject via EXCLUDE, no partial writes.
- Transfer into a full room: reject, the old row stays open, no half-move.
- Assign into a restricted space: reject with `SPACE_RESTRICTED`.
- Last-slot race: one writer commits, the other is rejected because the
  capacity check runs inside the transaction.
- Close or transfer frees a slot; the next assignment succeeds.

### Postconditions (`C05:186-193`)

- A moved tenant has 2 or more tenancy rows ordered by move-in, exactly one
  open (upper end NULL).
- The closed row is otherwise byte-identical to what was written
  (append-only).
- No two rows for the same tenant overlap in time.
- Occupancy status stays derived from tenancy rows plus restriction state,
  never typed (`C05:250-265`).

---

## UC-02 Run the billing cycle

- Requirement: FR-003, FR-004, FR-005, FR-025 (A1, A2, A3, A6 anchors).
- Actors: primary landlord / admin-staff. Secondary: system worker running
  the batch as one transaction (`C05:346-349`).

### Preconditions (`C05:351-358`)

1. An open billing cycle row exists for the property and period.
2. The denominator snapshot is taken per run: active tenancies overlapping
   the cycle on unrestricted beds; restricted beds excluded.
3. Each charge carries scope, room, total, method, params, rule name, and
   item key, with the scope CHECK (unit / room / individual) and room scope
   requiring `room_id`.

### Main flow (one transaction, fixed lock order) (`C05:360-392`)

1. `BEGIN; SELECT cycle FOR UPDATE`. If the cycle is already `posted`
   (`C01 FLAG-05`), exit with zero writes and return the existing result
   (`C05:362-363`).
2. Generate rent per active tenancy.
3. Add utility charges with scope and method (see UC-02A).
4. Allocate each charge with Largest Remainder exactness, tiebreak
   `tenancy_id ASC`, storing rule name plus an inputs snapshot on every
   allocation row.
5. Insert bill and bill item under `UNIQUE(bill_id, item_key)` (pre-fusion form (billing_cycle_id, tenancy_id, item_key) equivalent while bill keeps UQ (cycle_id, tenancy_id), C01:740), allocations under `UNIQUE(charge_id, tenancy_id)`,
   and the internal outbox reminder row written in this transaction and
   dispatched post-commit.
6. Zero-variance check per charge: `SUM(allocations) = charge` total, else
   `ROLLBACK` the whole batch.
7. Mark the cycle `posted` (`C01 FLAG-05`) and `COMMIT`. Cycle status
   vocabulary is open `[CANDIDATE]` (`C08:347`, open item C3: `billed` vs
   `open/posted`).
8. A statement is produced per tenant per cycle (see UC-02B).
9. Payments apply against bills (UC-03); unpaid balances carry to later
   statements as the next `previous balance` line.

No external call runs inside the billing transaction; reminders and
notifications run only after `COMMIT` (`C05:387-392`).

### Alternate and error flows (`C05:394-422`, `C05:586-621`)

- Zero-variance failure: `ROLLBACK` the whole batch.
- Fixed-share validation failure (amounts do not sum to the charge total, or
  pct does not sum to 100): validation fails, batch rolls back, cycle stays
  open.
- Any exception, CHECK, UNIQUE, EXCLUDE, or variance failure rolls back.
- Zero-occupant cycle: write a zero-amount vacancy-flagged item, write no
  allocation rows, flag the cycle-unit vacant / landlord-absorbed, continue.
  Never divide, never roll back on this path. Vacancy vs strict
  zero-variance is still open `[CANDIDATE]` (`C08:237`, C4).
- Rule selection fail-closed: zero or multiple matching rules fails the run
  before any write.
- Double run blocked on `FOR UPDATE`: the second run exits zero-write
  (A3 proof).

### Postconditions (`C05:424-428`, `C05:623-628`)

- Exactly one bill per (cycle, tenancy).
- `SUM(allocations) = charge` total for every charge, zero mismatching rows.
- Every allocation row stores its rule plus inputs snapshot so statements
  reproduce.
- Reminder row exists in the outbox for the post-commit worker.

### Included fragments

- UC-02A Allocate utility charge: scope (unit / room / individual) x method
  (included / equal / room_based / occupancy_day / fixed) with the vacancy
  guard and scope-leak asserts (`C05:528-653`).
- UC-02B Generate tenant statement: rent plus each utility line with its
  rule plus previous balance equals total due; balances derived by `SUM`,
  never typed (reference shape five stored lines 4000 + 500 + 600 + 200 + 250
  plus a display-only derived zero prev-balance line = 5550; the zero line is
  never a stored bill_item row per ck_bill_item_amount <> 0)
  (`C05:377-383`).

---

## UC-03 Record a payment

- Requirement: FR-003 (payment leg), FR-005 (derived balance).
- Actors: primary landlord / admin-staff. Tenant view is read-only; no
  tenant self-payment path is specified, so recording is a staff-side write
  `[INF]` (`C05:669-671`).

### Preconditions (`C05:673-676`)

1. The bill exists.
2. The amount is greater than zero.
3. The transaction reference is not already used.

### Main flow (`C05:678-686`)

1. `BEGIN; SELECT bill FOR UPDATE` (serializes concurrent payments on one
   bill).
2. Recompute `due` and `paid` as `SUM`s; never trust a stored balance.
3. Insert the payment with the `UNIQUE` transaction reference.
4. `COMMIT`.

### Alternate and error flows (`C05:688-703`)

- Duplicate transaction reference: `ROLLBACK`, no second row; the retry
  returns the original result, never a second write.
- Concurrent payments on one bill: both serialize on the row lock, no lost
  update, derived status stays correct.
- Amount at or below zero: `ROLLBACK`.
- Correction: insert a compensating payment row referencing the original
  transaction reference plus an audit row, in its own transaction; never
  `UPDATE` or delete a posted payment. Exact reversal shape is unconfirmed
  `[INF]` (`C05:696-703`).

### Postconditions (`C05:705-710`)

- Overpayment becomes credit forward.
- Unpaid remainder flows as the next cycle `previous balance` line.
- Bill status recomputes correctly on read: `paid`, `partially paid`,
  `unpaid`, `overdue` are derived from sums and the clock, never stored
  (`C05:476-507`).

---

## UC-04 Move-out inspection with verified charge

- Requirement: FR-007 (internal umbrella), FR-012, FR-018, FR-020, FR-021, FR-024.
  Carries the A5 observable outcomes (`C08:88`).
- Actors: primary landlord / admin-staff as verifier (landlord or
  authorized staff). Secondary: system worker running the expected move-out
  scan; condition inspector is landlord or maintenance administrator
  (`C05:958-963`).

### Preconditions (`C05:965-972`, `C05:1469-1485`)

1. A tenancy is ending with known tenancy id, tenant id, unit / room / space
   refs, and expected move-out date (the restored `expected_move_out` column
   is open `[CANDIDATE]`, `C08:346` C1).
2. A move-in baseline condition set already exists for the same tenancy and
   space.
3. At least one damage report classified Tenant-Caused after verification is
   required before any charge.

### Main flow (`C05:974-1004`, `C05:1487-1504`)

1. The tenancy ending is detected (scheduled scan or landlord action) and
   an `inspection` row of kind move-out is inserted in the same transaction
   as the tenancy ending step. Same-key retry returns the original
   inspection; no second row.
2. The inspector retrieves the space reference and captures final condition
   records.
3. Comparison: final records against the move-in baseline set. Shared-room
   attribution uses occupant-period identification, not current occupants
   only.
4. Classification decision: Normal Wear stays non-chargeable; Existing
   Damage is excluded by the baseline pointer; Tenant-Caused is chargeable
   only after verification; Undetermined is held for inspection.
5. Verification gate: landlord sets classification Tenant-Caused with
   `verified_by`, `verified_at`, and evidence refs. Only tenant-caused
   crosses the gate.
6. Billing append in one transaction: insert the `verified_charge` row
   (unique one charge per inspection per tenant) and exactly one bill item
   of kind damage with item key `damage:<inspectionId>`, plus audit and
   settlement rows, or full `ROLLBACK` on validation failure.
7. The charge appears on the tenant final statement; the tenancy final
   statement settles and the stay end date closes.

### Alternate and error flows (`C05:995-1003`, `C05:1506-1538`)

- No baseline found: comparison cannot exclude pre-existing items; affected
  reports stay Undetermined rather than defaulting to tenant-caused.
- No charge outcome: comparison finds only Normal Wear or Existing Damage;
  inspection closes, final records persist, no charge emitted.
- Classification other than tenant-caused: rejected, never posted.
- Unknown tenancy: rejected with no field values.
- Amount at or below zero: rejected; zero-amount policy is an open
  `[CANDIDATE]` conflict, do not freeze (`C08` open register, `C05:1510`).
- Repeat verification: one open verification per inspection; a superseding
  verification writes a new row (append-only); `UNIQUE (inspection_id,
  tenancy_id)` blocks a second charge.
- Replay (FR-024): same idempotency key plus same body returns the original result as
  200 with zero new domain writes; same key with a different body is rejected
  422 `KEY_REUSE`.
- Duplicate inspection request: returns the original inspection id.

### Postconditions (`C05:1006-1014`, `C05:1540-1550`)

- A closed move-out inspection linked to the tenancy id with a final
  condition record set and a comparison result excluding pre-existing items.
- Exactly one damage bill item per charge event on the final statement, one
  audit row in the same transaction, one settlement row recording the
  application.
- Baseline rows and final rows persist as history.
- A serious unresolved finding may trigger UC-06 restriction before
  clearance.

---

## UC-05 Report damage

- Requirement: FR-009, FR-010, FR-011, FR-015. Frozen workflow vocabulary:
  `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`
  (`C08:30`). Stored value is `FOR_REPAIR`; prose reads FOR REPAIR.
- Actors: reporter = tenant or landlord; verifier = landlord or authorized
  staff; repairer unnamed in all sources (gap); closer defaults to landlord
  or authorized staff `[INF]` (`C05:742-748`).

### Preconditions (`C05:750-761`)

1. The asset exists as a property asset row associated with a unit,
   bedroom, or common area.
2. The space reference exists as a unit, room, or bed space row.
3. The issue category exists as an issue category lookup value; reports key
   on category, not free text.

### Main flow (`C05:800-811`)

1. Reporter files the report with unit, room or common area, asset, issue
   category, description, date, and optional photo evidence; the system
   creates the report in `REPORTED`.
2. Landlord or authorized staff verifies the issue; the system moves
   `REPORTED -> VERIFIED` and records the 4-way classification.
3. The verified issue is assigned for repair; the system moves
   `VERIFIED -> FOR REPAIR` and records repair action and cost.
4. Repair completes; `FOR REPAIR -> REPAIRED`.
5. Case closes only after repair or an authorized resolution;
   `REPAIRED -> CLOSED`.

### Alternate and error flows (`C05:813-834`)

- Undetermined at verification: requires inspection before responsibility is
  recorded; report stays VERIFIED (Undetermined), spawns an inspection, and
  never becomes a charge.
- Normal Wear at verification: never attributed to a tenant; may still go to
  `FOR REPAIR` for landlord-funded repair but never to a verified charge.
- Existing Damage at verification: must cite a prior condition record, else
  it stays Undetermined.
- Authorized resolution without repair: allowed only `VERIFIED -> CLOSED`
  or `FOR REPAIR -> CLOSED`.
- Direct `REPORTED -> CLOSED`: rejected.
- `CLOSED` without a repair row and without cited resolution: rejected.
- Backward transitions to `REPORTED`: rejected.
- Duplicate filing: no dedup rule exists on file, a gap that risks
  inflating the recurring count.

### Postconditions (`C05:836-844`)

- One damage report in CLOSED with a terminal classification, plus either a
  repair row with action and cost or a cited authorized resolution.
- History preserved without deleting previous records.
- A CLOSED or REPAIRED tenant-caused report with recorded cost may feed the
  UC-04 verification gate.

---

## UC-06 Restrict or clear a space

- Requirement: FR-008, FR-017, FR-019, FR-022, FR-023 (A5; AC-D6 in `rtm.md` section 4).
- Actors: primary maintenance administrator (proposed role, RQ-06) records
  the serious unresolved issue; landlord as repair closer authorizes
  clearance; admin/staff manual override with reason plus audit is pending
  C07 B-01 OPEN, not settled (`C05:1404-1413`).

### Preconditions (`C05:1345-1355`)

1. The space ref exists (room or bed space row in the single schema).
2. Grain rule holds: room-grain restriction blocks all bed spaces in that
   room; bed-grain blocks one bed space.
3. The space row stores restriction state plus reason plus timestamp; no
   sequence store exists.
4. Module permission checks gate the write.

### Main flow (`C05:1357-1372`)

1. Maintenance records the serious issue and raises `SpaceRestricted`
   carrying the space ref and reason.
2. Space applies it in one transaction: state flip to RESTRICTED plus
   occupancy history restrict event plus audit row, or full `ROLLBACK`.
3. Assignment to the restricted space is rejected from then on.
4. Repair completes; Maintenance raises `SpaceCleared`. Clearance requires
   current state RESTRICTED, else rejected with zero writes.
5. Space returns to `clear` (restriction fields nulled) with the trail
   retained; restrict and clear events both land in occupancy history.

### Alternate and error flows (`C05:1374-1413`)

- Room-grain versus bed-grain: room-grain blocks every bed in the room,
  bed-grain blocks one.
- Duplicate restriction re-apply on an already restricted space:
  idempotent, zero new writes.
- Clearance while not restricted: rejected, zero writes.
- Unknown space ref: rejected with no field values.
- Caller without the restriction-write permission: denied.
- Direct write to `clear` while RESTRICTED: rejected; only the clearance
  operation is a settled way back, and the admin override with reason plus
  audit is pending C07 B-01 OPEN.
- Restriction without clearance: stored state stays RESTRICTED until an
  explicit clearance; no catch-up job exists.

### Postconditions (`C05:1415-1422`)

- Restricted success: space in RESTRICTED with reason and timestamp,
  assignment blocked, restrict event in occupancy history, audit row
  written.
- Cleared success: space in `clear` with restriction fields nulled, trail
  retained, clear event in occupancy history.
- Restriction and clearance appear in order in the append-only audit log.

---

## Use case diagram specification (drawn-able)

Tied to IM Module 8: identification of actors and use cases, relationships
(`include`, `extend`, generalization), and application to the system under
design. The rendered artifact is the separate planned
`use-case-diagram.drawio` (Phase 1 - planned) plus its committed `.svg`
(`docs/01-requirements/README.md`).

### Actor list

| # | Actor | Kind | Side | Use cases |
|---|---|---|---|---|
| A1 | Landlord / Property Owner-Operator | primary, human | left | UC-01, UC-02, UC-03, UC-04, UC-05 (report), UC-06 (clear) |
| A2 | Admin / Staff | primary, human | left | UC-01, UC-02, UC-03, UC-04, UC-06 (override pending C07 B-01 OPEN) |
| A3 | Tenant | primary, human | left | UC-05 (report) only; statements are a read view, not a use case here |
| A4 | Maintenance administrator (proposed, RQ-06) | primary, human | left | UC-04 (inspect), UC-06 (restrict) |
| A5 | System worker (in-process job runner) | secondary, system | right | UC-02 (billing batch), UC-04 (expected move-out scan) |

Retired actors, do not draw: DORMCARE service and RENTRACK service
principals (`C08:56`), and any cross-system REST peer.

### Use case list

| # | Use case | Primary actor | Requirement |
|---|---|---|---|
| UC-01 | Assign occupancy to a space | Landlord / Admin-staff | FR-001, FR-002, FR-006 |
| UC-02 | Run the billing cycle | Landlord / Admin-staff | FR-003, FR-004, FR-005, FR-025 |
| UC-03 | Record a payment | Landlord / Admin-staff | FR-003 |
| UC-04 | Move-out inspection with verified charge | Landlord / Admin-staff | FR-007, FR-012, FR-018, FR-020, FR-021, FR-024 |
| UC-05 | Report damage | Tenant / Landlord | FR-009, FR-010, FR-011, FR-015 |
| UC-06 | Restrict or clear a space | Maintenance administrator | FR-008, FR-017, FR-019, FR-022, FR-023 |

Scope note: FR-013 (recurring flag), FR-014 (preventive schedules), and FR-016 (history/reporting) are diagram-excluded in this cut: detection is a DB rule, tasks are worker-generated, and reporting is a read view, not an actor-facing flow. Every other FR is named in a UC requirement line above.

Included fragments (draw as ovals only if the diagram keeps them; otherwise
annotate in text):

| # | Fragment | Included by |
|---|---|---|
| UC-02A | Allocate utility charge | UC-02 `<<include>>` |
| UC-02B | Generate tenant statement | UC-02 `<<include>>` |
| UC-04A | Compare baseline vs final condition | UC-04 `<<include>>` |
| UC-04B | Append verified charge to final statement | UC-04 `<<extend>>` (extension-only fragment, not a base oval) |

### Include, extend, and generalization notes

| From | Relationship | To | Condition |
|---|---|---|---|
| UC-02 | `<<include>>` | UC-02A | Always: every cycle allocates every charge in the same transaction. |
| UC-02 | `<<include>>` | UC-02B | Always: statements follow the item writes in the same flow. |
| UC-04 | `<<include>>` | UC-04A | Always: a move-out inspection is a baseline-versus-final comparison. |
| UC-04B Append verified charge to final statement | `<<extend>>` | UC-04 | Only when classification is Tenant-Caused and verification passes. Draw the extension oval separate if the base diagram is crowded. |
| UC-06 | `<<extend>>` | UC-05 | Only when the reported issue is serious and unresolved, so it triggers restriction (`C05:1324-1331`). |
| UC-01 | association label `checks` | UC-06 state | Not a line: UC-01 reads the restriction state as a precondition, shown as a note, never actor-to-actor. |

Generalization: optional, draw only if RQ-06 resolves. If maintenance staff
is ruled a specialization of admin/staff rather than a distinct role, draw
actor generalization `Maintenance administrator -> Admin / Staff` with the
hollow-triangle arrow. Until RQ-06 closes, keep A4 as its own actor marked
proposed (`C08:352`).

Association rules: every actor-to-use-case line is a plain solid line with no
arrowhead. No line ever connects two actors. The system worker touches only
UC-02 and UC-04.

### Rubric mapping (IM Module 8, pending confirmation)

| Rubric line | Weight | How this spec supports it |
|---|---|---|
| Identification: correctly identify missing components | 40% | Actor list and use case list are closed enumerations; a reviewer can diff a drawn diagram against the two tables and name any missing actor, oval, or relationship. |
| Explanation: clear explanation of the missing components | 30% | Each use case carries actor, preconditions, main flow, alternate/error flows, postconditions; each relationship row states its condition and source. |
| Application: suggest appropriate changes or additions | 30% | Include/extend conditions, the RQ-06 generalization note, and the drawing rules below show exactly what to add and where when a component changes. |

### Drawing guidance

1. One system boundary rectangle labeled `Lintel (single application,
   single database)`. Everything inside is a use case oval; actors sit
   outside.
2. Human actors on the left, the system worker on the right. Stick figure
   plus the exact role name from the actor table.
3. Six base ovals on the main diagram; put UC-02A, UC-02B, UC-04A, and
   UC-04B on a detail diagram if the main one gets busy.
4. `<<include>>` arrows: dashed, open arrow, base to included fragment,
   label on the line. `<<extend>>` arrows: dashed, open arrow, extension to
   base, label on the line plus the condition in a note.
5. Diagram header: title, date, legend, and source link (this file), per the
   repo diagram rule in `docs/01-requirements/README.md`.
6. Common faults to avoid: actor-to-actor lines, solid arrows on
   include/extend, unlabeled relationships, use cases drawn as verbs on the
   actor, and service-principal actors left over from the two-app design.

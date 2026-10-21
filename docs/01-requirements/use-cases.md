# Lintel Use Cases

Version: 0.2. Date: 2026-10-13. Status: authored; G1 review pending and rubric unconfirmed.

Actors are landlord/admin/tenant and an internal system worker. No fourth maintenance role or service principal. UC-01..UC-06 keep their established IDs; UC-07/UC-08 make the existing maintenance/reporting/read goals explicit without adding scope. All flows follow [PRD](prd.md), [RTM](rtm.md), and [rulings](../02-data/schema-rulings.md).

## UC-01 Assign or transfer occupancy

- Requirement: FR-001, FR-002, FR-006.
- Actors: Landlord/admin.

### Preconditions

An in-scope tenant, rate and exactly one space level exist; the requested half-open stay has a start.

### Main flow

Authorize in scoped SQL; lock applicable tenant/unit/room/bed rows in SR-10 order. Check rate ancestry, capacity, all space grains and restriction. Insert active tenancy, assign history and pending move-in inspection atomically. Transfer closes the old stay before opening the new row and writes both history legs in the same transaction.

### Alternate and error flows

Full room, same-bed or cross-level overlap, restricted target, wrong rate ancestry or an overlapping stay for the same tenant reject with zero partial writes. In a last-slot race only one writer succeeds. A failed transfer leaves the old row open. Future reservation does not hold a slot in this baseline.

### Postconditions

One valid stay and its baseline-inspection header exist; old closed facts and history remain unchanged.

## UC-02 Run the billing cycle

- Requirement: FR-003, FR-004, FR-005, FR-025.
- Actors: Landlord/admin; internal worker after commit.

### Preconditions

The in-scope cycle is open and its positive charges have an eligible denominator and exactly one matching active rule.

### Main flow

Lock the cycle, then applicable rows in the shared order. Snapshot eligible period occupants and rule inputs; generate regular rent lines and exact utility allocations using integer centavos/Largest Remainder with tenancy_id ASC tie-break. Insert regular bills by (cycle, tenancy, kind), item/allocation unique keys, audit and reminder queue facts. Verify per-charge SUM equality before setting posted and committing.

### Alternate and error flows

Posted rerun returns the existing result with zero writes. Missing/ambiguous rule, invalid fixed shares, positive zero-denominator charge or a one-cent mismatch rolls back the whole run. An empty scope with no charge creates no money rows. Included/previous-balance zero is display-only. No HTTP call is held across the transaction.

### Postconditions

A1 1100/1400/500, A2 5550, A3 zero duplicates and A6 zero mismatches reproduce. Statement balance separately aggregates items, payments and deposit_apply; previous balance is not duplicated debt.

## UC-03 Record a payment

- Requirement: FR-003, FR-005, FR-006, FR-024.
- Actors: Landlord/admin.

### Preconditions

An in-scope bill exists, amount is positive and transaction_reference is unique.

### Main flow

Authorize, lock the bill, recompute due and existing payment/deposit credit sums, append payment and audit, and commit. Read status from the derived balance.

### Alternate and error flows

Duplicate reference or domain-key conflict adds no payment; same key/body returns original result as 200, changed body is 422 KEY_REUSE. Concurrent payments serialize; invalid input follows the validation rules with no partial writes. An amount above the remaining due, including a payment on a fully paid bill, is accepted: the payment keeps its full amount and the excess becomes credit for the same tenancy's later bills (BR-PAY-06, ADR0021).

### Postconditions

Multiple payments are retained, balance is derived, and Q5 observes the second writer wait then reconcile 3000 + 2550 = 5550.

## UC-04 Move out, compare and post verified damage

- Requirement: FR-007, FR-012, FR-018, FR-020, FR-021, FR-024.
- Actors: Landlord/admin.

### Preconditions

Actual authorized close identifies the tenancy and cycle; a performed move-in baseline is available for a chargeable comparison.

### Main flow

Close the active tenancy once, insert its unique move-out inspection, and create the unique final bill header if absent in that same transaction. The final bill does not copy regular rent/utilities. Record the final asset conditions and compare with the matching move-in baseline. Authorized verification records classification, attribution, actor/time and private evidence refs. A performed move-out inspection groups the eligible tenant-caused reports into one verified charge and one damage:<inspectionId> item; append audit and deposit lifecycle records atomically.

### Alternate and error flows

Without baseline, reports stay undetermined and no tenant charge posts. Normal wear/existing damage never posts a tenant charge; existing damage requires the baseline FK. Invalid tenancy/inspection/asset/scope, nonpositive amount or repeated posting rolls back or replays without a second item. Ongoing reports/repairs are allowed but non-inspection/mid-tenancy financial posting is excluded. A no-damage close still has a final header and retained conditions.

### Postconditions

Golden regular bill stays 5550. Final damage is 1500; hold 4000 = apply 1500 + refund 2500. Applying deposit credits the final bill once and does not create a payment duplicate. A5 connects this to UC-06.

## UC-05 Report, classify and resolve damage

- Requirement: FR-009, FR-010, FR-011, FR-015, FR-017.
- Actors: Tenant for own active tenancy; landlord/admin for verification/repair/closure.

### Preconditions

The unit/room/bed, optional asset and issue category are in the same authorized scope.

### Main flow

File structured report in REPORTED with optional private photo refs; server supplies reporter/tenancy attribution. Landlord/admin verifies it into VERIFIED with the four-way classification. Record repair action and cost, then FOR_REPAIR -> REPAIRED -> CLOSED. Keep condition, report and repair history.

### Alternate and error flows

Tenant cannot set verification/classification/cost/restriction or another tenancy. Missing baseline remains undetermined; an existing_damage classification without a matching baseline FK fails. REPORTED -> CLOSED and backward transitions fail. VERIFIED/FOR_REPAIR may close without repair only with authorized nonempty resolution_note, resolved_by and resolved_at. A duplicate domain-key replay does not inflate the recurring count.

### Postconditions

Closed case has a completed repair or a recorded authorized resolution. Tenant-caused move-out evidence may feed UC-04; no other classification can charge.

## UC-06 Restrict or clear a space

- Requirement: FR-008, FR-017, FR-019, FR-022, FR-023.
- Actors: Scoped landlord/admin; maintenance is a responsibility, not a fourth role.

### Preconditions

The room or bed is in scope and an authorized operator verifies the issue as unfit; a reason is supplied.

### Main flow

Acquire the shared unit/room/bed locks. Apply clear -> restricted with reason/time plus typed occupancy-history snapshot and audit in one transaction. Room restriction blocks every bed; bed restriction blocks its bed. After repair or an authorized resolution, explicit clearance sets clear and nulls reason/time while appending history/audit.

### Alternate and error flows

Out-of-scope is 404 before state disclosure. Assigning to a restricted target is 409. Duplicate restriction/key replay creates no second transition; clearing an already-clear target fails. Generic space PATCH cannot bypass the care operation; admin uses the same guards and audit, not a direct clear override. Vacant-space history has NULL tenancy but a validated snapshot.

### Postconditions

A5 observes RESTRICT then CLEAR in order and assignment restored after clearance; history is append-only.

## UC-07 Manage maintenance and review care history

- Requirement: FR-013, FR-014, FR-016.
- Actors: Landlord/admin; scheduler is an internal worker.

### Preconditions

The asset/category/schedule is in scope.

### Main flow

Configure recurring asset schedules and view historical reports. Generate one pending task per (schedule, due date); record completion and advance next due. Show overdue from due_date and pending state. The recurring query flags the asset/category at three reports in six months for review only.

### Alternate and error flows

Below threshold has no flag; replayed filing/task generation does not add duplicates. A task that discovers damage creates a report, not a second repair-cost row. Tenant has no configuration or cross-tenant history access.

### Postconditions

All dates/history persist; no automatic work order or fault judgment is introduced.

## UC-08 Read own statement or scoped dashboard

- Requirement: FR-005, FR-008, FR-016.
- Actors: Tenant self-scope; landlord property scope; admin all scope.

### Preconditions

A current valid session has the required read capability.

### Main flow

Fetch the authorized statement/dashboard inside scoped SQL and display derived totals, line rules/inputs, history and next actions. Tenant navigation shows own statements and own report filing/history only.

### Alternate and error flows

Unknown or out-of-scope object is 404 with no private fields; wrong capability is 403 and invalid session is uniform 401. Missing backend may show the labeled read-only offline fixture with identical golden values.

### Postconditions

No GET mutates. Read views do not store balances, availability or overdue state.

## Diagram and fragments

The [editable diagram](use-case-diagram.drawio) and [SVG](use-case-diagram.svg) show one Lintel boundary. Landlord/admin associate with UC-01..UC-08; tenant with report filing (UC-05) and own reads (UC-08); worker with billing/reminders (UC-02) and scheduled tasks (UC-07). Maintenance is not a separate actor.

UC-02 includes UC-02A Allocate utility charge and UC-02B Generate statement. UC-04 includes UC-04A Compare baseline; UC-04B Post verified charge extends UC-04 only after the tenant-caused/authorization gate. UC-06 may follow a verified unfit issue from UC-05; it is not an actor-to-actor line. Login/scope/idempotency are protected-flow rules, not extra user-facing business goals. FR-013/FR-014/FR-016 now appear in UC-07/UC-08 instead of silently falling out of the diagram.

Sources: frozen C05-workflows.md and C08-requirements.md; course Module 8 and Lesson-02 reference; current schema-rulings.md. The diagram is authored documentation, not UAT execution.

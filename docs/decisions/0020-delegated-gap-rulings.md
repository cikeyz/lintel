# ADR0020 - Rulings for the Open Application Gaps

Status: Accepted 2026-10-17 (decided by Hark under delegation from CK).
D5's overpayment answer (409 ALREADY_PAID, credit forward deferred) is
superseded by [ADR0021](0021-overpayment-credit-forward.md) (decided by CK
2026-10-17); the rest of D5 and every other ruling stay in force.
D8's reportCodes wording is superseded in part by
[ADR0023](0023-verified-charge-write.md) (decided by Hark under delegation
from CK 2026-10-17): reportCodes holds every report linked to the charge; the
billNumber half of D8 stays in force.
CK delegated the open implementation decisions listed in app/README.md on
2026-10-17 ("decide within the best capabilities with the given context").
Each ruling below prefers what the business rules, schema rulings, applied DDL
and contract already imply; where they are silent, the most conservative option
is taken and flagged. No independent review is recorded by this ADR.

Supersedes, in part: ADR0013 states that no application code exists yet. That
sentence is stale. app/core, app/rent (Lintel Ledger) and app/care (Lintel
Upkeep) exist on main and follow the ADR0013 ownership and transaction seams,
which remain in force.

## Context

app/README.md "Gaps that need a ruling" holds routes and behaviors that the
vendored documents constrain but do not fully specify: derived space
availability, history date filters, billing run reads, statement previous
balance, payment overpayment, duplicate answers on space writes, CareQuery
filters without a matching column, VerifiedCharge fields, property code edits
and several password/session details. Contract 1.1.0 is the current wire
version; migrations 001-014 are applied and are never edited.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Space availability | Derived on read, never stored. A current stay is a tenancy with status active whose stay contains the database current_date (the migration 011/012 capacity-guard predicate). A bed space reads restricted when the bed or its room is restricted; otherwise occupied when a current stay sits on the bed, on its room (room grain) or on its unit (unit grain); otherwise vacant. A unit reads restricted when any room or bed in it is restricted; otherwise occupied when it has any current stay at any grain; otherwise vacant. The enum has no partly-occupied value, so a partly filled unit (4/6) reads occupied and its partial state is reported through occupants and capacity. Unit capacity is the sum of room capacities; unit occupants count current stays at every grain. Rooms expose restrictionState only. | BR-OCC-02, BR-OCC-08 (restriction override), BR-OCC-09; guard_tenancy in migration 003 rejects a unit-grain stay when any room or bed is restricted and a bed stay when its room is restricted, and treats room and unit stays as overlapping their beds; wire-rules.md: unit capacity/availability derived, the unit has no restriction field |
| D2 | History from/to | Both bounds are inclusive calendar dates in Asia/Manila. Occupancy rows filter on recorded_at converted to an Asia/Manila date; billing rows (bills) on bill.issue_date; payment rows on paid_at converted to an Asia/Manila date. from after to is 400 INVALID_INPUT. tenancyId resolves under scope first (unknown or out of scope is 404); propertyCode narrows after scope. Occupancy restrict/clear rows without a tenancy are scoped by their snapshot property. | HistoryQuery declares from/to as dates; the property operates in Manila; BR-OCC-11 (each event carries its snapshot); BR-BILL-08 date convention for stored dates |
| D3 | Billing runs | A run is the one posting of a billing cycle: billing_cycle carries run_idempotency_key (UNIQUE) and posted_at, and a second run on a posted cycle is a zero-write existing result. GET /v1/billing/runs lists posted cycles with CycleQuery (status=open yields an empty page); GET /v1/billing/runs/{id} takes the cycle code and is 404 for an open, unknown or out-of-scope cycle. No run table is added and no path is removed. | BR-BILL-03, BR-BILL-05, BR-BILL-09; uq_billing_cycle_run_key; wire-rules.md: an already-posted cycle is a zero-write existing-result path |
| D4 | Statement previous balance | previousBalanceCentavos is the summed balance of the same tenancy's bills issued earlier than this bill (issue_date, then creation order); totalDueCentavos = balanceCentavos + previousBalanceCentavos. It is display-only and never stored. Other tenancies of the same tenant are not included. | BR-PAY-04, BR-STMT-03, SR-26, data-dictionary bill_item note (previous balance display-only) |
| D5 | Overpayment on POST /v1/payments | A payment larger than the bill's remaining due (billed minus payments minus deposit_apply), including any payment on a fully paid bill, is 409 ALREADY_PAID with details path amountCentavos and zero writes. Credit forward (BR-PAY-06) is deferred: it needs a stored credit and a rule for which later bill consumes it, neither of which any document defines, so a new migration would invent an undocumented table and rule. Flagged for the billing-engine work. A duplicate transactionReference stays 409 DUPLICATE_RESOURCE (contract 1.1.0) and is answered before the amount check. | UC-02 ("invalid/overpayment follows the existing ALREADY_PAID/validation rules with no partial writes"); guard_payment in migration 004; BR-PAY-02/03; AGENTS.md prohibits undocumented tables and rules |
| D6 | DUPLICATE_RESOURCE on space writes | 409 DUPLICATE_RESOURCE also answers room create (roomCode, roomLabel within the unit), bed-space create (spaceCode, spaceLabel within the room), unit patch (unitCode), room patch (roomLabel) and bed patch (spaceLabel). Scope 404 and role 403 come first; the unique key is the arbiter. A room capacity cut below current stays is 409 CAPACITY_EXCEEDED. | uq_room_code, uq_room_unit_label, uq_bed_space_code, uq_bed_space_room_label, uq_rental_unit_code; guard_room; the 1.1.0 duplicate ruling covers create and edit of unique business keys |
| D7 | CareQuery filters | Inspections, condition records and damage reports keep CareQuery (propertyCode, tenancyCode, assetCode); the inspection assetCode filter matches inspections with a condition record on that asset. Maintenance schedules, maintenance tasks and recurring flags use a new MaintenanceQuery (propertyCode, assetCode): no schedule, task or flag relates to a tenancy, so tenancyCode is removed from those three routes. | condition_record.inspection_id and asset_id (migration 008); maintenance_schedule and maintenance_task carry asset_id only (migration 010) |
| D8 | VerifiedCharge | reportCodes stays an array holding the stored report's code (empty when report_id is null); billNumber is nullable and is set once a damage bill line references the charge. | verified_charge.report_id (one, nullable), bill_item.verified_charge_id UNIQUE (SR-34) |
| D9 | Property code | Immutable after create; PatchProperty keeps no propertyCode. The 1.1.0 wording that names property edit as a duplicate-code case is corrected: a property patch cannot produce DUPLICATE_RESOURCE. | Public codes are stable identifiers (wire-rules.md, SR-31); PatchProperty in contract 1.1.0 |
| D10 | Password and session details | The common-password comparison folds letter case. A new password equal to the current one is 400 INVALID_INPUT on newPassword. An email-only change keeps sessions. Using a reset token revokes every live session of the user and clears failed_login_count and locked_until. A self password change clears any pending reset token. A wrong current password on PATCH /v1/auth/me counts toward the BR-AUTH-08 lockout, and a locked account answers 429 ACCOUNT_LOCKED there. Published buckets in the login style: POST /v1/auth/password-reset 20 per 15 minutes per client IP; PATCH /v1/auth/me 20 per 15 minutes per user. Renewal rotation writes no audit row (sessions.rotated_from keeps the chain). | BR-AUTH-07..10, BR-AUTH-12, NFR-SEC-001, NFR-SEC-005 (login 20/15min per IP is the model) |
| D11 | Earlier implementation choices | Confirmed: a landlord's grants are kept when the role changes (no rule removes them; sessions are revoked); a tenant record may link to more than one user; grants to admin or tenant users are allowed and have no effect on their scope; occupancy ref disagreement is 400; utility_allocation.fixed_pct is returned as basis points (fixed_pct * 100); cycle date CHECK breaks are 400 field errors. | app/README.md implementation choices; BR-AUTH-06, BR-AUTH-12; ck_utility_allocation_fixed_pct; BR-BILL-08 |

## Consequences

Contract 1.2.0 carries the wire-visible parts (D5 status text, D6, D7, D8, D9
and the D1/D2/D3/D4 semantics in wire-rules.md); the application PRs then build
the unblocked routes. D5 leaves BR-PAY-06 unimplemented and D7 removes one
filter from three routes; both are recorded in the change log. D10 adds two
published rate values to NFR-SEC-005.

Sources: app/README.md (Gaps), docs/01-requirements/business-rules.md,
docs/01-requirements/use-cases.md (UC-02), docs/02-data/schema-rulings.md,
docs/02-data/data-dictionary.md, db/migrations/003, 004, 008, 009, 010, 011,
contracts/wire-rules.md, contracts/zod/index.ts.

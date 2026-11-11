# Lintel Test-case ID Mapping

Date: 2026-10-13. Status: test specifications, not executable application tests. Requirement-qualified IDs are chosen under SR-25; legacy aliases stay stable. See test-plan.md for assertions and uat-scripts.md for exact scenarios. The application foundation section added 2026-10-17 lists executed shared-core cases; it does not execute the feature cases in the first table.

| Case ID | Parent | Stable aliases / test-plan specification | Type | UC / scenario | State |
|---|---|---|---|---|---|
| TC-FR-001-01 | FR-001 | API-CAP-1/2/3, API-OVL-1/2, Q1a, Q1b | Functional, DB/API as applicable | UC-01 | Specified; not executed |
| TC-FR-002-01 | FR-002 | API-TRF-1/2, Q4a, Q4b | Functional, DB/API as applicable | UC-01 | Specified; not executed |
| TC-FR-003-01 | FR-003 | U-DUP-1, U-DUP-2, Q3 | Functional, DB/API as applicable | UC-02 | Specified; not executed |
| TC-FR-004-01 | FR-004 | U-A1, U-SCOPE-1, U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2 | Functional, DB/API as applicable | UC-02 | Specified; not executed |
| TC-FR-005-01 | FR-005 | U-A2, U-STATE-1, Q2, Q5 | Functional, DB/API as applicable | UC-08 | Specified; not executed |
| TC-FR-006-01 | FR-006 | Q4a, Q4b, Q6 | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-008-01 | FR-008 | API-AUTH-3, API-RL-1, SEC-ROLE-MATRIX | Functional, DB/API as applicable | UC-08 | Specified; not executed |
| TC-FR-025-01 | FR-025 | REMINDER-DEDUP-1 | Functional, DB/API as applicable | UC-02 | Specified; not executed |
| TC-FR-009-01 | FR-009 | DC-UNIT-01 (proposed) | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-010-01 | FR-010 | DC-UNIT-02/03 (proposed) | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-011-01 | FR-011 | DC-UNIT-02 (proposed), UAT-11 (proposed) | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-012-01 | FR-012 | DC-UNIT-04 (proposed), UAT-12 (proposed) | Functional, DB/API as applicable | UC-04 | Specified; not executed |
| TC-FR-013-01 | FR-013 | DC-UNIT-05 (proposed), UAT-13 (proposed) | Functional, DB/API as applicable | UC-07 | Specified; not executed |
| TC-FR-014-01 | FR-014 | DC-UNIT-06 (proposed), UAT-14 (proposed) | Functional, DB/API as applicable | UC-07 | Specified; not executed |
| TC-FR-015-01 | FR-015 | DC-UNIT-01 (proposed) | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-016-01 | FR-016 | REPORT-HISTORY-1 | Functional, DB/API as applicable | UC-08 | Specified; not executed |
| TC-FR-017-01 | FR-017 | API-AUTH-3 | Functional, DB/API as applicable | UC-05 | Specified; not executed |
| TC-FR-007-01 | FR-007 | API-MO-1, API-MO-2, API-RES-1, API-RES-2, Q6 | Functional, DB/API as applicable | UC-04 | Specified; not executed |
| TC-FR-018-01 | FR-018 | API-MO-2 | Functional, DB/API as applicable | UC-04 | Specified; not executed |
| TC-FR-019-01 | FR-019 | API-RES-1, API-RES-2, U-VAC-2 | Functional, DB/API as applicable | UC-06 | Specified; not executed |
| TC-FR-020-01 | FR-020 | API-MO-1 (internal semantics) | Functional, DB/API as applicable | UC-04 | Specified; not executed |
| TC-FR-021-01 | FR-021 | API-MO-2, API-MO-3, Q6 | Functional, DB/API as applicable | UC-04 | Specified; not executed |
| TC-FR-022-01 | FR-022 | API-RES-1 | Functional, DB/API as applicable | UC-06 | Specified; not executed |
| TC-FR-023-01 | FR-023 | API-RES-2 | Functional, DB/API as applicable | UC-06 | Specified; not executed |
| TC-FR-024-01 | FR-024 | API-IDEM-KEY-1, API-IDEM-KEY-2, API-IDEM-KEY-RACE | Functional, DB/API as applicable | UC-04 | Specified; not executed |

## Contract authoring regressions

The cases below run in contracts/tests/contract.test.ts. CONTRACT-qualified IDs distinguish wire/tool checks from the application/PG16 cases above. Earlier source-local names remain aliases within that contract file and its historical evidence; they never mark the application cases Executed or Verified. The review regression output records the transition. No requirement or application-case ID is reassigned.

| Contract case ID | Earlier source-local alias | Assertion | Scope |
|---|---|---|---|
| TC-FR-004-CONTRACT-01 | TC-FR-004-01 in the contract source only | rejects fractional and overflowing centavos | Authoring regression only |
| TC-FR-008-CONTRACT-01 | TC-FR-008-01 in the contract source only | rejects the retired maintenance/service roles | Authoring regression only |
| TC-FR-010-CONTRACT-01 | TC-FR-010-01 in the contract source only | prevents reporter-supplied verification fields | Authoring regression only |
| TC-FR-002-CONTRACT-01 | TC-FR-002-01 in the contract source only | encodes exactly one requested space grain | Authoring regression only |
| TC-FR-014-CONTRACT-01 | TC-FR-014-01 in the contract source only | cannot store overdue as a task status | Authoring regression only |
| TC-FR-012-CONTRACT-01 | TC-FR-012-01 in the contract source only | accepts opaque evidence refs and rejects URLs/paths | Authoring regression only |
| TC-NFR-API-002-CONTRACT-01 | TC-NFR-API-002-01 in the contract source only | requires the violated rule on a 422 problem | Authoring regression only |
| TC-FR-004-CONTRACT-02 | TC-FR-004-02 in the contract source only | preserves individual-scope recipient shape | Authoring regression only |
| TC-NFR-API-001-CONTRACT-01 | TC-NFR-API-001-01 in the contract source only | checks authored schemas/routes/headers/golden fixture | Authoring regression only |
| TC-NFR-API-001-CONTRACT-02 | TC-NFR-API-001-02 in the contract source only | detects an independently edited YAML schema | Authoring regression only |
| TC-NFR-API-001-CONTRACT-03 | TC-NFR-API-001-03 in the contract source only | detects missing route and CSRF/idempotency headers | Authoring regression only |
| TC-FR-019-CONTRACT-01 | TC-FR-019-01 in the contract source only | restricts and clears only persisted room or bed targets | Authoring regression only |
| TC-FR-012-CONTRACT-02 | TC-FR-012-02 in the contract source only | allows the empty checklist when no registered assets apply | Authoring regression only |
| TC-FR-016-CONTRACT-01 | TC-FR-016-01 in the contract source only | requires the property for a single-property dashboard | Authoring regression only |
| TC-FR-016-CONTRACT-02 | none (added in contract 1.10.0) | the dashboard carries a required billing object: nonnegative bill counts and owed and overdue centavos, currency PHP, the latest posted cycle or null (ADR0030 D7) | Authoring regression only |
| TC-FR-005-CONTRACT-02 | none (added in contract 1.10.0) | GET /v1/bills takes the optional pastDue (true only) and propertyCode filters beside status (ADR0030 D12) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-14 | none (added in contract 1.11.0) | keeps the version 1.11.0 ADR0031 task edit, cancel and reopen rulings: the three operations are staff only, property scope, FR-014, committed-domain-key replay with Origin, CSRF and 200 MutationResult (the version assertion moved here from CONTRACT-13) | Authoring regression only |
| TC-FR-014-CONTRACT-03 | none (added in contract 1.11.0) | PatchMaintenanceTask takes dueDate only; CancelMaintenanceTask and ReopenMaintenanceTask take a required nonempty reason and nothing else; TaskStatus adds cancelled; MaintenanceTask requires the nullable cancelledAt and cancelReason (ADR0031 D4, D5, D7, D9) | Authoring regression only |
| TC-FR-006-CONTRACT-01 | none (added in contract 1.12.0) | POST /v1/billing/runs/{id}/reversal is a staff, property-scoped, idempotent write with Origin, CSRF and Idempotency-Key, body BillingRunReversal {reason} (nonempty, no other field) and a MutationResult; BillingCycle requires a nullable date-time reversedAt (ADR0032 D3, D7) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-15 | none (added in contract 1.12.0) | keeps the version 1.12.0 ADR0027 run answers (order, posted cycle, charge refusals, bill numbers) and the ADR0032 billing-date refusal, bill numbers and run reversal in wire-rules.md (the version assertion moved to CONTRACT-16; CONTRACT-14 keeps the 1.11.0 phrases and CONTRACT-13 the 1.10.0 phrases) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-16 | none (added in contract 1.13.0) | keeps the version 1.13.0 ADR0033 statement address and stay space rulings in wire-rules.md (the version assertion moved to CONTRACT-17; it had moved here from CONTRACT-15) | Authoring regression only |
| TC-FR-005-CONTRACT-03 | none (added in contract 1.13.0) | every Statement carries a nonempty propertyAddressLine and propertyCity and the stay of the bill by grain (unit; room with label; bed with room and bed labels), every field required within its kind (ADR0033 D3, D5) | Authoring regression only |
| TC-FR-003-CONTRACT-03 | none (added in contract 1.14.0) | GET /v1/payments admits admin, landlord and tenant with scope property_or_self (FR-003, FR-005, FR-008) and the same PaymentPage; POST /v1/payments and GET /v1/history/payments stay admin and landlord with scope property; Payment carries no recorder or private key (ADR0034 D2, D4, D5) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-17 | none (added in contract 1.14.0) | keeps the version 1.14.0 ADR0034 tenant payment read in wire-rules.md (own tenant record, same 404, ended stays included, staff-only writes and history, acknowledgement receipt that is not a BIR official receipt or invoice; the version assertion moved to CONTRACT-18) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-18 | none (added in contract 1.15.0) | keeps the version 1.15.0 ADR0035 bill status in wire-rules.md: overdue on the Asia/Manila calendar date of the read ((now() AT TIME ZONE 'Asia/Manila')::date), not the database session's current_date; due today unpaid, due yesterday overdue at every hour; the 1.10.0 status=overdue sentence no longer names the database current_date (the version assertion moved to CONTRACT-19) | Authoring regression only |
| TC-FR-005-CONTRACT-04 | none (added in contract 1.15.0) | Statement.status and the BillQuery status filter keep exactly paid, partial, unpaid and overdue; ADR0035 changes the day of the overdue branch, not the wire shape | Authoring regression only |
| TC-NFR-API-001-CONTRACT-19 | none (added in contract 1.16.0) | keeps the version 1.16.0 the ADR0036 task overdue in wire-rules.md: pending and due_date < (now() AT TIME ZONE 'Asia/Manila')::date, not the database session's current_date; due today not overdue, due yesterday overdue at every hour; current stays keep current_date; the 1.11.0 Task reads and 1.15.0 Agreement sentences no longer keep the task on the database current_date (the version assertion moved to CONTRACT-20 in 1.17.0) | Authoring regression only |
| TC-FR-014-CONTRACT-04 | none (added in contract 1.16.0) | MaintenanceTask.overdue stays a required boolean, TaskStatus stays pending, done and cancelled, and GET /v1/maintenance-tasks is the only operation whose response carries MaintenanceTask; ADR0036 changes the day, not the wire shape | Authoring regression only |
| TC-NFR-API-001-CONTRACT-20 | none (added in contract 1.17.0) | keeps the version 1.17.0 ADR0037 Tenancy fields in wire-rules.md: the ADR0025 D5 transfer pair, nothing stored, a close followed by an assign is not a pair, the other stay only inside the stay's property, the status filter on the stored status (the version assertion moved to CONTRACT-21 in 1.18.0) | Authoring regression only |
| TC-FR-002-CONTRACT-03 | none (added in contract 1.17.0) | Tenancy and every TenancyPage item carry the required propertyCode and tenantName and the required nullable transferredFromTenancyCode and transferredToTenancyCode, nothing else but creditBalanceCentavos (added in 1.18.0; no contact field); TenancyQuery keeps page, limit, propertyCode, status, unitCode and tenantId; roles admin and landlord | Authoring regression only |
| TC-NFR-API-001-CONTRACT-21 | none (added in contract 1.18.0) | version 1.18.0 publishes the ADR0038 unused credit in wire-rules.md: payment credit minus credit_application minus credit_refund_part, never below zero and 0 when none, outside balance, previous balance and total due, never summed across a transfer pair or the tenant's stays, a tenant reads it only through its own statements | Authoring regression only |
| TC-FR-003-CONTRACT-04 | none (added in contract 1.18.0) | Tenancy, every TenancyPage item, Statement and every StatementPage item carry the required integer creditBalanceCentavos with minimum 0 (a negative, fractional or missing value fails); the Tenancy reads stay admin and landlord and the statement reads admin, landlord and tenant with property_or_self | Authoring regression only |
| TC-FR-008-CONTRACT-02 | TC-FR-008-02 in the contract source only | detects removal of session authentication | Authoring regression only |
| TC-FR-008-CONTRACT-03 | TC-FR-008-03 in the contract source only | detects changes to required authentication header definitions | Authoring regression only |
| TC-NFR-API-001-CONTRACT-04 | TC-NFR-API-001-04 in the contract source only | detects changed query and required path parameters | Authoring regression only |
| TC-FR-008-CONTRACT-04 | none (added in contract 1.1.0) | accepts DUPLICATE_RESOURCE as a 409 problem that names the clashing field | Authoring regression only |
| TC-FR-008-CONTRACT-05 | none (added in contract 1.1.0) | allows the rotated session cookie on authenticated responses and detects its removal | Authoring regression only |
| TC-FR-018-CONTRACT-01 | none (added in contract 1.2.0) | allows a ready verified charge without a bill number and keeps reportCodes an array | Authoring regression only |
| TC-FR-014-CONTRACT-02 | none (added in contract 1.2.0) | maintenance reads filter by property and asset only; care reads keep tenancyCode | Authoring regression only |
| TC-NFR-API-001-CONTRACT-05 | none (added in contract 1.2.0) | keeps the ADR0020 wire rulings published in 1.2.0 (the version assertion moved to CONTRACT-06 in 1.3.0) | Authoring regression only |
| TC-NFR-API-001-CONTRACT-06 | none (added in contract 1.3.0) | publishes version 1.3.0 with the ADR0021 overpayment credit rulings | Authoring regression only |
| TC-FR-003-CONTRACT-01 | none (added in contract 1.3.0) | Payment and Statement carry the credit figures as required nonnegative integers | Authoring regression only |

Observed results are in [PR review evidence](evidence/2026-10-13-pr-review/README.md). Application and database cases above remain specified and unexecuted.

## Native PostgreSQL 16 foundation regressions

The cases below execute against real cloned PostgreSQL 16 databases in
db/tests/test_database.py. They are separate from the unexecuted application
cases above. Every case passes in the captured clean-build run. The primary
parent names the test; supporting care effects and SQL aliases are described
in the [execution record](evidence/2026-10-13-pg16-foundation/README.md).
Scope tests prove a SQL helper's current grants, not the HTTP role matrix.

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-001-PG16-01 | FR-001 | declared tables columns and fks exist | Executed on isolated PG16; passes |
| TC-FR-001-PG16-02 | FR-001 | bad capacity and restriction triples fail | Executed on isolated PG16; passes |
| TC-FR-001-PG16-03 | FR-001 | capacity can shrink after occupants leave | Executed on isolated PG16; passes |
| TC-FR-001-PG16-04 | FR-001 | last room slot serializes two bed writers | Executed on isolated PG16; passes |
| TC-FR-002-PG16-01 | FR-002 | overlap and cross level assignment fail | Executed on isolated PG16; passes |
| TC-FR-002-PG16-02 | FR-002 | transfer retains two nonoverlapping stays | Executed on isolated PG16; passes |
| TC-FR-002-PG16-03 | FR-002 | a transfer (close with lintel.transfer_from_tenancy_id, then insert) records one transfer_out on the old stay and one transfer_in on the new stay with the same recorded_at and both space snapshots, audits TRANSFER_OUT/TRANSFER_IN, writes INSP-OUT, the final header and INSP-IN, and leaves the old row's other fields byte-identical; a plain close keeps move_out (ADR0025 D2 to D6) | Executed on native PG16; passes |
| TC-FR-002-PG16-04 | FR-002 | a lone transfer leg never commits: a close with the setting and no insert, an insert that does not continue the closed stay or is for another tenant, an insert with no close, and direct transfer_out or transfer_in rows are refused with 23514 and write nothing; the old stay stays open (ADR0025 D4, BR-TEN-06) | Executed on native PG16; passes |
| TC-FR-003-PG16-01 | FR-003 | seed replay changes no domain rows | Executed on isolated PG16; passes |
| TC-FR-003-PG16-02 | FR-003 | real bill lock blocks second payment writer | Executed on isolated PG16; passes |
| TC-FR-003-PG16-03 | FR-003 | app role can lock and pay but never change bill | Executed on isolated PG16; passes |
| TC-FR-003-PG16-04 | FR-003 | overpayment becomes credit on the next bill (ADR0021): full payment kept, excess stored, consumed by later lines up to their due, open when no later bill | Executed on isolated PG16; passes |
| TC-FR-003-PG16-05 | FR-003 | oldest credit first; deposit apply reads the credit-aware remaining due | Executed on isolated PG16; passes |
| TC-FR-003-PG16-06 | FR-003 | payment.official_receipt_number and payment.payment_method are nullable text (a payment inserted without them reads NULL); the route's values are stored as given (leading zeros kept); ck_payment_method refuses a value outside cash, gcash, maya, bank_transfer, check, other and ck_payment_official_receipt_number refuses an empty, lowercase, hyphen-first, spaced or 21-character number with 23514 and nothing is written (migration 019, ADR0029 D4, D7, D8) | Executed on native PG16; passes |
| TC-FR-003-PG16-07 | FR-003 | an OR number already on a payment of the same property is refused with 23505 named uq_payment_official_receipt_property, also for the owner role; the same number on a payment of another property commits; payments without a number never clash (migration 019, ADR0029 D5) | Executed on native PG16; passes |
| TC-FR-003-PG16-08 | FR-003 | two concurrent payments with one OR number on two bills of one property: the second waits on the advisory lock, then fails 23505, and exactly one row is stored (migration 019, ADR0029 D5) | Executed on native PG16; passes |
| TC-FR-004-PG16-01 | FR-004 | golden allocation and statement | Executed on isolated PG16; passes |
| TC-FR-004-PG16-02 | FR-004 | transaction failure leaves no partial money | Executed on isolated PG16; passes |
| TC-FR-004-PG16-03 | FR-004 | nan is not money | Executed on isolated PG16; passes |
| TC-FR-004-PG16-04 | FR-004 | posted cycle accepts no new unallocated charge | Executed on isolated PG16; passes |
| TC-FR-004-PG16-05 | FR-004 | posted charge cannot move to open cycle | Executed on isolated PG16; passes |
| TC-FR-005-PG16-01 | FR-005 | payment view avoids joined sum fanout; a payment on a fully paid bill is carried forward as credit (ADR0021) | Executed on isolated PG16; passes |
| TC-FR-005-PG16-02 | FR-005 | posted regular rent accepts no new line | Executed on isolated PG16; passes |
| TC-FR-005-PG16-03 | FR-005 | v_bill_paid turns an unsettled bill overdue on the Asia/Manila calendar date (migration 022, ADR0035 D1, D2): read as lintel_app in a session time zone whose current_date is not the Manila date (UTC while it is still the previous day, from 00:00 to 08:00 Manila; UTC-12 until 20:00; UTC+14 from 18:00), a bill due today (Manila) reads unpaid and one due yesterday (Manila) reads overdue, the same as in an Asia/Manila session; the view keeps its fourteen columns in order and its definition no longer reads current_date | Executed on native PG16; passes |
| TC-FR-006-PG16-01 | FR-006 | named catalog and foreign key actions match | Executed on isolated PG16; passes |
| TC-FR-006-PG16-02 | FR-006 | money and history are append only | Executed on isolated PG16; passes |
| TC-FR-006-PG16-03 | FR-006 | explicit reverse chain on scratch only | Executed on isolated PG16; passes |
| TC-FR-006-PG16-04 | FR-006 | billing run reversal (migration 021, ADR0032 D5/D8): an open cycle, a caller without a staff grant, a blank reason and a run with a payment on one regular bill are refused; a granted landlord reverses the posted run once; a second reversal is a key conflict; append-only | Executed on native PG16; passes |
| TC-FR-007-PG16-01 | FR-007 | move out seed preserves regular and deposit credit | Executed on isolated PG16; passes |
| TC-FR-007-PG16-02 | FR-007 | restriction blocks assignment until audited clear | Executed on isolated PG16; passes |
| TC-FR-007-PG16-03 | FR-007 | close offsets open credit against the tenancy's unpaid bills oldest first (ADR0022 D2); the rest becomes a refund owed only at the settlement marker (D4); a later overpayment becomes a further refund; staff payout makes it paid; second payout, reused reference and non-staff recorder refused; append-only | Executed on isolated PG16; passes |
| TC-FR-007-PG16-04 | FR-007 | credit reaches the final bill's closing line before the deposit apply (ADR0022 D3); apply above the credit-aware due refused; no refund when no credit is left | Executed on isolated PG16; passes |
| TC-FR-007-PG16-05 | FR-007 | a pool settled before the close: credit stays open while active and becomes a refund at the close (ADR0022 D4) | Executed on isolated PG16; passes |
| TC-FR-018-PG16-01 | FR-018 | a new verified charge links its report_id at position 1 through the link trigger (ADR0023 D11); seed replay adds no link | Executed on native PG16; passes |
| TC-FR-018-PG16-02 | FR-018 | charged-report links take only verified tenant-caused reports of the charged inspection, once each, one per position, report_id only at position 1, position >= 1; links are append-only (ADR0023 D1) | Executed on native PG16; passes |
| TC-FR-018-PG16-03 | FR-018 | a verified tenant-caused report of the same tenancy filed outside the move-out inspection is not linkable (ADR0023 D1) | Executed on native PG16; passes |
| TC-FR-008-PG16-01 | FR-008 | three roles and real scope links only | Executed on isolated PG16; passes |
| TC-FR-008-PG16-02 | FR-008 | current staff grant is required | Executed on isolated PG16; passes |
| TC-FR-012-PG16-01 | FR-012 | baseline and inspection consistency | Executed on isolated PG16; passes |
| TC-FR-012-PG16-02 | FR-012 | incomplete move out checklist stays pending | Executed on isolated PG16; passes |
| TC-FR-014-PG16-01 | FR-014 | task rerun key and derived overdue | Executed on isolated PG16; passes |
| TC-FR-014-PG16-02 | FR-014 | maintenance_task.cancelled_at and cancel_reason are nullable; ck_maintenance_task_cancel refuses a cancelled task without a time or a non-blank reason, and a time or reason on a task that is not cancelled, with 23514; the owner role cancels a pending task with both (migration 020, ADR0031 D5, D10) | Executed on native PG16; passes |
| TC-FR-014-PG16-03 | FR-014 | lintel_guard_task (020): task_code, schedule_id, asset_id and created_at never change (55000); a pending task's due date moves; a status change keeps the due date; a done or cancelled task takes no change but a return to pending with the same due date (55000 otherwise; pending with completed_at set is 23514); reopen from done and from cancelled clears the state; DELETE stays 55000 (migration 020, ADR0031 D4, D7, D10) | Executed on native PG16; passes |
| TC-FR-021-PG16-01 | FR-021 | unverified damage and duplicate share fail | Executed on isolated PG16; passes |
| TC-FR-021-APP-01 | FR-021 | an ended tenancy without a final bill header is 422 rule FR-021 "final bill not issued"; nothing written (ADR0023 D4) | Executed on local PG16; passes |
| TC-FR-024-PG16-01 | FR-024 | durable audit key arbitrates body facts | Executed on isolated PG16; passes |

The read-only verification set separately records Q1a/Q1b, A1/A2/A6, Q2/Q3/Q4b,
Q10 and task/count assertions, then Q4a/Q6-Q9/Q11 and deposit/current-occupancy
facts. Q5's blocking observation is native TC-FR-003-PG16-02. SQL results and
seed replay do not execute U-DUP-1/2, every billing method, API-AUTH-3,
HTTP-key replay, the scheduler, reminder delivery or any browser UAT case.

## Application foundation regressions

The cases below run in app/tests through Hono request handling against a
cloned, migrated and core-seeded PostgreSQL 16 database; the app connects as
lintel_app. They cover the shared core only: health, login/logout/me, session,
CSRF, role guard, staff scope predicate, problem documents, headers, audit
redaction and the domain replay store. TC-FR-024-APP cases drive the real
POST /v1/properties route, with test-only triggers on the disposable clone for
the delay and failure-after-write cases. TC-FR-008-APP-15..21 and TC-NFR-SEC-005-APP-01 cover the
admin user/grant routes ([user and grant admin evidence](evidence/2026-10-17-user-grant-admin/README.md));
TC-FR-008-APP-22..24 cover the session cleanup worker ([session cleanup evidence](evidence/2026-10-17-session-cleanup/README.md));
TC-FR-001-APP-01..04 cover the Ledger property reads ([property read evidence](evidence/2026-10-17-ledger-property-reads/README.md));
TC-FR-001-APP-05..06 and TC-FR-002-APP-01..03 cover the Ledger room and occupancy reads ([space read evidence](evidence/2026-10-17-ledger-space-reads/README.md));
TC-FR-002-APP-04..10 and TC-FR-006-APP-01 cover the Ledger tenancy, tenant, history and deposit settlement reads ([tenancy read evidence](evidence/2026-10-17-ledger-tenancy-reads/README.md));
TC-FR-001-APP-07..08 and TC-FR-008-APP-25..28 cover user, grant and property creation with DUPLICATE_RESOURCE and the password policy ([create evidence](evidence/2026-10-17-duplicate-create-routes/README.md));
TC-FR-008-APP-29..32 cover password change, admin reset and token reset ([password evidence](evidence/2026-10-17-password-change-reset/README.md));
TC-FR-008-APP-33..35 cover renewal rotation after 60 minutes ([rotation evidence](evidence/2026-10-17-session-renewal-rotation/README.md));
TC-FR-008-APP-36..39 and TC-NFR-SEC-005-APP-11 cover the ADR0020 D10 password and session adjustments ([D10 evidence](evidence/2026-10-17-auth-d10-adjustments/README.md));
TC-FR-002-APP-11, TC-FR-003-APP-01..03, TC-FR-004-APP-01..02 and TC-FR-005-APP-01 cover the Ledger rate, rule, cycle, charge, allocation and payment reads ([billing read evidence](evidence/2026-10-17-ledger-billing-reads/README.md));
TC-FR-009-APP-01..02, TC-FR-010-APP-01..03, TC-FR-012-APP-01 and TC-FR-015-APP-01 cover the Upkeep asset, category, condition, damage report and repair reads ([Upkeep read evidence](evidence/2026-10-17-upkeep-reads/README.md));
TC-FR-001-APP-09..11 and TC-FR-003-APP-04..06 cover unit create and billing cycle create with DUPLICATE_RESOURCE ([create evidence](evidence/2026-10-17-ledger-unit-cycle-create/README.md));
TC-FR-001-APP-12..16 cover the unit, room and bed-space reads with derived availability ([availability evidence](evidence/2026-10-17-ledger-unit-bed-reads/README.md));
TC-FR-001-APP-17..21 cover room and bed-space create and the unit, room and bed-space patches ([space write evidence](evidence/2026-10-17-ledger-space-writes/README.md));
TC-FR-003-APP-07 and TC-FR-006-APP-02..04 cover the billing run reads and the occupancy and payment history reads ([history evidence](evidence/2026-10-17-ledger-history-run-reads/README.md));
TC-FR-009-APP-03..06, TC-FR-010-APP-04 and TC-FR-012-APP-02..03 cover the Upkeep asset, issue category and condition record writes ([Upkeep write evidence](evidence/2026-10-17-upkeep-asset-writes/README.md));
TC-FR-005-APP-02..04, TC-NFR-SEC-005-APP-02 and TC-FR-006-APP-05 cover the statement, bill and billing history reads ([statement evidence](evidence/2026-10-17-ledger-statement-reads/README.md));
TC-FR-002-APP-12..14 and TC-FR-004-APP-03..05 cover rental rate and allocation rule create and patch ([rate and rule write evidence](evidence/2026-10-17-ledger-rate-rule-writes/README.md));
TC-FR-002-APP-15..18 and TC-FR-007-APP-01..02 cover tenancy assign and close ([tenancy write evidence](evidence/2026-10-17-ledger-tenancy-assign-close/README.md));
TC-FR-002-APP-23..27 cover the tenancy transfer ([tenancy transfer evidence](evidence/2026-10-19-tenancy-transfer/README.md));
TC-FR-002-APP-28..31 cover the ADR0037 Tenancy property, tenant name and transfer pair ([stays evidence](evidence/2026-10-21-ui-stays/README.md));
TC-FR-003-APP-21..24 and TC-NFR-SEC-005-APP-12 cover payment create ([payment evidence](evidence/2026-10-17-ledger-payment-create/README.md); APP-22 retired and APP-24 updated by ADR0021);
TC-FR-003-APP-25..26 and TC-FR-007-APP-05 cover overpayment credit ([credit forward evidence](evidence/2026-10-17-credit-forward/README.md));
TC-FR-003-APP-27..32, TC-FR-004-APP-24..25, TC-FR-025-APP-01 and TC-NFR-SEC-005-APP-13 cover the billing run ([billing run evidence](evidence/2026-10-19-billing-run/README.md));
TC-FR-003-APP-45..46, TC-FR-006-APP-11..14 and TC-NFR-SEC-005-APP-14 cover the ADR0032 billing-date guard, bill numbers and run reversal ([billing guards evidence](evidence/2026-10-20-billing-guards/README.md); APP-32 re-scoped);
TC-FR-003-APP-47..50 cover the ADR0038 unused credit of a stay on the Tenancy and statement reads ([stay credit evidence](evidence/2026-10-21-stay-credit/README.md));
TC-FR-007-APP-06..08 cover the credit refund list and payout ([credit refund evidence](evidence/2026-10-17-credit-refund/README.md));
TC-FR-007-APP-09..10 cover the tenant credit refund read of contract 1.5.0 ([tenant refund read evidence](evidence/2026-10-17-tenant-refund-read/README.md));
TC-FR-018-APP-23..29 and TC-FR-021-APP-01 cover the verified-charge write ([verified-charge write evidence](evidence/2026-10-17-verified-charge-write/README.md));
TC-FR-012-APP-31..38 cover the inspection perform write and the one-record-per-asset condition answer ([inspection perform evidence](evidence/2026-10-17-inspection-perform/README.md));
TC-FR-010-APP-05..09, TC-FR-011-APP-01..02 and TC-FR-015-APP-02 cover the report context, damage filing, verification, transitions and repair create ([damage workflow evidence](evidence/2026-10-17-upkeep-damage-workflow/README.md));
TC-FR-012-APP-21..22, TC-FR-013-APP-21, TC-FR-014-APP-21..22 and TC-FR-018-APP-21..22 cover the inspection, verified-charge, maintenance and recurring reads ([Upkeep read evidence](evidence/2026-10-17-upkeep-inspection-maintenance-reads/README.md));
TC-FR-014-APP-23..29 cover the maintenance task create and complete and TC-FR-014-APP-30..36 the schedule create, patch and task generation ([maintenance write evidence](evidence/2026-10-19-maintenance-writes/README.md));
TC-FR-014-APP-45..46 cover the maintenance task overdue on the Asia/Manila date ([task overdue evidence](evidence/2026-10-21-task-overdue-manila/README.md));
TC-FR-007-APP-03..04 and TC-FR-006-APP-06..07 cover deposit settlement posting and bill adjustments ([deposit and adjustment evidence](evidence/2026-10-17-ledger-deposit-adjustment/README.md));
TC-FR-002-APP-21..22 and TC-FR-004-APP-21..23 cover tenant registration and utility charge create ([tenant and charge evidence](evidence/2026-10-17-ledger-tenant-charge-create/README.md));
TC-FR-016-APP-01..02 and TC-FR-006-APP-08..10 cover the property dashboard and the admin audit-log read ([dashboard and audit-log evidence](evidence/2026-10-17-dashboard-audit-log/README.md));
TC-FR-016-APP-03..10 and TC-FR-005-APP-06..07 cover the ADR0030 dashboard billing figures and the GET /v1/bills pastDue and propertyCode filters ([dashboard billing evidence](evidence/2026-10-19-dashboard-billing/README.md)).
TC-FR-005-APP-08..11 cover the ADR0033 statement property address and stay space ([statement address evidence](evidence/2026-10-20-statement-address/README.md)).
API-AUTH-3, the full four-case role matrix, every Ledger and Upkeep route and
UAT remain unexecuted. Observed output is in the
[app foundation evidence](evidence/2026-10-17-app-foundation/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-001-APP-01 | FR-001 | admin lists every property and a landlord only current grants, in creation order with paging headers | Executed on local PG16; passes |
| TC-FR-001-APP-02 | FR-001 | the propertyCode filter applies after scope: an ungranted code is an empty page, not a field leak | Executed on local PG16; passes |
| TC-FR-001-APP-03 | FR-001 | property detail: in scope 200, ungranted and unknown codes give the same 404, tenant gets 403 | Executed on local PG16; passes |
| TC-FR-001-APP-04 | FR-001 | a revoked grant removes the property from the next read on the existing landlord session | Executed on local PG16; passes |
| TC-FR-001-APP-05 | FR-001 | a unit lists its rooms in creation order with stored capacity, AC and restriction state, paged with headers | Executed on local PG16; passes |
| TC-FR-001-APP-06 | FR-001 | rooms of an ungranted or unknown unit are the same 404; tenant 403, no session 401, malformed code 400 | Executed on local PG16; passes |
| TC-FR-001-APP-07 | FR-001 | an admin creates a property; a duplicate code is 409 DUPLICATE_RESOURCE naming propertyCode; concurrent creates give one 201 | Executed on local PG16; passes |
| TC-FR-001-APP-08 | FR-001 | patch: admin any and landlord on a grant change name/address/city; ungranted equals unknown 404; no-change 400; the code cannot change | Executed on local PG16; passes |
| TC-FR-002-APP-01 | FR-002 | occupancy counts current active stays at room or bed grain against stored room capacity | Executed on local PG16; passes |
| TC-FR-002-APP-02 | FR-002 | occupancy by roomCode returns that room; unitCode and roomCode must agree | Executed on local PG16; passes |
| TC-FR-002-APP-03 | FR-002 | out-of-scope refs are 404 before the agreement check, and scope follows current grants | Executed on local PG16; passes |
| TC-FR-002-APP-04 | FR-002 | a landlord lists only tenancies in granted properties, in creation order, with the space leg, stay bounds and deposit in centavos | Executed on local PG16; passes |
| TC-FR-002-APP-05 | FR-002 | propertyCode, status, unitCode and tenantId filters apply after scope and are kept in Link | Executed on local PG16; passes |
| TC-FR-002-APP-06 | FR-002 | tenancy detail: in scope 200, ungranted and unknown codes the same 404, tenant 403, no session 401 | Executed on local PG16; passes |
| TC-FR-002-APP-07 | FR-002 | a revoked grant removes the tenancy, its history and its settlements from the next read on the existing session | Executed on local PG16; passes |
| TC-FR-002-APP-08 | FR-002 | a landlord lists tenants registered at, or with a stay in, a granted property; the propertyCode filter uses the same rule | Executed on local PG16; passes |
| TC-FR-002-APP-09 | FR-002 | tenant detail: staff by SR-33 scope, a tenant only its own record; everything else the same 404 | Executed on local PG16; passes |
| TC-FR-002-APP-10 | FR-002 | deposit settlements list hold, apply with its final bill and refund in centavos, scoped through the tenancy | Executed on local PG16; passes |
| TC-FR-006-APP-01 | FR-006 | history lists the stay events in order with the stored public snapshot and no private ids | Executed on local PG16; passes |
| TC-FR-001-APP-09 | FR-001 | a landlord creates a unit on a granted property: 201, one row, one audit row; the same key replays with no new write | Executed on local PG16; passes |
| TC-FR-001-APP-10 | FR-001 | a duplicate unit code is 409 DUPLICATE_RESOURCE naming unitCode only, after the 404 scope check | Executed on local PG16; passes |
| TC-FR-001-APP-11 | FR-001 | two concurrent creates of one unit code with different keys commit exactly one unit | Executed on local PG16; passes |
| TC-FR-003-APP-04 | FR-003 | a landlord creates an open cycle on a granted property: 201, row and audit; the same key replays | Executed on local PG16; passes |
| TC-FR-003-APP-05 | FR-003 | a duplicate cycle code or a second cycle for the same property and period start is 409 DUPLICATE_RESOURCE naming the field | Executed on local PG16; passes |
| TC-FR-003-APP-06 | FR-003 | scope is 404 first; inconsistent dates are 400 field errors with no row; tenant 403 | Executed on local PG16; passes |
| TC-FR-002-APP-12 | FR-002 | a landlord creates a rate on a granted bed, unit or room: 201, exact NUMERIC rent read back; same key replays, changed body is KEY_REUSE | Executed on local PG16; passes |
| TC-FR-002-APP-13 | FR-002 | rate create: duplicate code 409 naming rateCode; out-of-scope property or space 404 first; a space of another property 400; tenant 403 | Executed on local PG16; passes |
| TC-FR-002-APP-14 | FR-002 | rate patch toggles isActive on a pinned rate with before/after audit; no-change patch 400; out of scope 404 | Executed on local PG16; passes |
| TC-FR-004-APP-03 | FR-004 | a landlord creates a unit rule and a fixed rule whose share names an in-scope tenancy of the unit; params stored and read back as sent; room_based needs room scope | Executed on local PG16; passes |
| TC-FR-004-APP-04 | FR-004 | rule create: duplicate code 409 naming ruleCode; unit or share tenancy out of scope 404; outside the property or unit 400; tenant 403 | Executed on local PG16; passes |
| TC-FR-004-APP-05 | FR-004 | rule patch with audit; no change 400; room_based on unit scope 400; a rule consumed by a posted cycle is 422 UNPROCESSABLE FR-004 and unchanged | Executed on local PG16; passes |
| TC-FR-002-APP-15 | FR-002 | a landlord assigns a tenant to a bed: 201, active stay, assign history, pending move-in inspection and audit in one write; replay zero-write, changed body KEY_REUSE | Executed on local PG16; passes |
| TC-FR-002-APP-16 | FR-002 | assign: tenant, rate or space out of scope 404 first; a rate of another space or an inactive rate 400 on rateCode; duplicate code 409; tenant role 403; nothing written | Executed on local PG16; passes |
| TC-FR-002-APP-17 | FR-002 | guards answer 409 with zero partial rows: full room CAPACITY_EXCEEDED, same bed or same tenant OVERLAP_REJECTED, restricted room SPACE_RESTRICTED, unit without rooms CAPACITY_EXCEEDED | Executed on local PG16; passes |
| TC-FR-002-APP-21 | FR-002 | a landlord registers a tenant under a granted property: 201 CREATED, readable through registration scope, audit redacts fullName and contacts; replay DUPLICATE_IGNORED, changed body KEY_REUSE, zero writes; optional contacts may be omitted | Executed on local PG16; passes |
| TC-FR-002-APP-22 | FR-002 | registration: an ungranted or unknown property is the same 404 first; duplicate tenantCode or contactEmail 409 naming the field; invalid email or missing key 400; tenant 403; nothing written; two concurrent registrations of one code commit one | Executed on local PG16; passes |
| TC-FR-002-APP-18 | FR-002 | two concurrent assignments into the last slot of a room commit exactly one stay; the other is 409 CAPACITY_EXCEEDED | Executed on local PG16; passes |
| TC-FR-002-APP-23 | FR-002 | a landlord transfers a stay to a bed in another unit: 201 CREATED with the new tenancyCode; the old row is only end-dated; paired transfer_out/transfer_in history with one recorded_at, INSP-OUT, the final header and INSP-IN; TRANSFER_OUT/TRANSFER_IN by the caller and TENANCY_TRANSFER; no deposit row; replay zero-write, changed body KEY_REUSE (ADR0025) | Executed on local PG16; passes |
| TC-FR-002-APP-24 | FR-002 | transfer: old stay, cycle, rate or space out of scope 404 first; 400 on billingCycleCode, space in another property, the same space and rateCode; tenant 403; bad body or no key 400; nothing written | Executed on local PG16; passes |
| TC-FR-002-APP-25 | FR-002 | transfer: an ended stay 409 ALREADY_ENDED; transferDate on or before move-in 400; a taken tenancyCode 409 DUPLICATE_RESOURCE; nothing written | Executed on local PG16; passes |
| TC-FR-002-APP-26 | FR-002 | transfer booking guards answer 409 CAPACITY_EXCEEDED, OVERLAP_REJECTED or SPACE_RESTRICTED and leave the old stay open with zero partial rows (BR-TEN-06); a move inside a full room succeeds on the boundary day | Executed on local PG16; passes |
| TC-FR-002-APP-27 | FR-002 | two concurrent transfers into the last slot of a room commit exactly one; the other is 409 CAPACITY_EXCEEDED and its old stay stays open | Executed on local PG16; passes |
| TC-FR-002-APP-28 | FR-002 | every Tenancy on GET /v1/tenancies/{id} and in GET /v1/tenancies carries the stay's propertyCode (the property of its space leg, not the tenant's registration property) and tenantName at each grain; an untransferred stay has both transfer codes null; no contact field; scope unchanged (ADR0037 D3) | Executed on local PG16; passes |
| TC-FR-002-APP-29 | FR-002 | a transfer posted through the route links both stays: the old stay names the new one as transferredToTenancyCode and the new one names the old as transferredFromTenancyCode, on both reads and under status filters; a second transfer gives the middle stay both links (ADR0037 D4) | Executed on local PG16; passes |
| TC-FR-002-APP-30 | FR-002 | not a pair: a close and a same-day assign of the same tenant (move_out and assign rows) leave both links null; a transfer pair whose other stay is in another property returns no code from that property to any caller (ADR0037 D4, D5) | Executed on local PG16; passes |
| TC-FR-002-APP-31 | FR-002 | the Stays filters keep their published meaning: status active (a move-in after today included), ended, cancelled, or no status for every status, inside the property filter and the caller's scope; an ungranted property is an empty page; status=current is 400 (ADR0037 D2) | Executed on local PG16; passes |
| TC-FR-004-APP-21 | FR-004 | a landlord creates unit, room and individual charges on an open cycle: 201 CREATED with CHARGE_CREATE audit; each reads back through GET /v1/utility-charges with the target leg and centavo amount; replay zero-write, changed body KEY_REUSE | Executed on local PG16; passes |
| TC-FR-004-APP-22 | FR-004 | charge create: out-of-scope or unknown cycle, unit, room or tenancy 404 first; a unit outside the cycle property, a room outside the unit, a tenancy outside the unit or not overlapping the period 400 on the field; duplicate chargeCode 409; tenant 403; bad enum, zero amount or another currency 400; nothing written | Executed on local PG16; passes |
| TC-FR-004-APP-23 | FR-004 | a charge on a posted cycle is 422 UNPROCESSABLE rule FR-004 with zero writes; the refusal is not cached, so the same key on an open cycle then succeeds | Executed on local PG16; passes |
| TC-FR-004-APP-24 | FR-004 | run refusals: no matching rule, two matching rules, an included rule, invalid fixed shares and no eligible recipient are each 422 UNPROCESSABLE rule FR-004 naming the charge; nothing written and the cycle stays open (ADR0027 D9) | Executed on local PG16; passes |
| TC-FR-004-APP-25 | FR-004 | run methods: occupancy_day (days present over their sum), fixed amounts and fixed basis points by Largest Remainder with their input snapshots; a restricted bed is outside the shared denominators and keeps its rent; open credit is consumed by the new bill (ADR0021); the allocation read returns the basis points | Executed on local PG16; passes |
| TC-FR-003-APP-21 | FR-003 | a landlord records two partial payments that reach the full due; each is 201 with audit; replay is zero-write; a changed body is KEY_REUSE | Executed on local PG16; passes |
| TC-FR-003-APP-22 | FR-003 | (retired 2026-10-17 by ADR0021) an amount above the remaining due was 409 ALREADY_PAID; overpayment is now 201 with credit, see TC-FR-003-APP-25 | Retired; test removed |
| TC-FR-003-APP-23 | FR-003 | a duplicate transactionReference is 409 DUPLICATE_RESOURCE before the amount check; out-of-scope and unknown bills are 404 first; role and body errors write nothing | Executed on local PG16; passes |
| TC-FR-003-APP-24 | FR-003 | concurrent payments serialize on the bill lock (3000 + 2550 = 5550); two 3000 payments on 5550 both commit with one 450.00 credit (ADR0021); a concurrent duplicate reference on two bills commits one | Executed on local PG16; passes |
| TC-FR-003-APP-25 | FR-003 | an overpayment is 201 CREATED: full amount kept, excess stored as credit, bill reads 0 and paid; a payment on a fully paid bill is all credit; audit before/after and creditCentavos; replay zero-write; a duplicate reference stays 409 DUPLICATE_RESOURCE first with no credit | Executed on local PG16; passes |
| TC-FR-003-APP-26 | FR-003 | the tenancy's later bills consume the credit oldest first up to their due (an existing bill at once, a later bill when a line posts); statements show credit applied and forwarded; previous balance counts it once; another tenancy gets nothing | Executed on local PG16; passes |
| TC-FR-003-APP-27 | FR-003 | a landlord runs an open cycle: 201 POSTED with resultId the cycleCode; one regular bill BILL-<YYYY-MM>-<tenancyCode> per non-cancelled stay overlapping the period (a mid-period move-in pays the full pinned rent; an ended earlier stay and a cancelled booking get none) with one line per positive allocation; equal, room_based and individual shares by Largest Remainder (tenancy_id ascending) with occupant_count; zero variance per charge; cycle posted with a hashed run key; audit BILLING_RUN with counts; the statement reads the bill (ADR0027) | Executed on local PG16; passes |
| TC-FR-003-APP-28 | FR-003 | run replay: same key 200 DUPLICATE_IGNORED with X-Idempotent-Replay true; changed body KEY_REUSE; scope re-checked before a replay (404 after the grant goes); another key or user on a posted cycle, including the seed-posted CYC-2026-09, is 200 POSTED with replay false; an empty cycle posts with no bill; zero writes and no second audit | Executed on local PG16; passes |
| TC-FR-003-APP-29 | FR-003 | run: an unknown or out-of-scope cycle is the same 404; tenant 403; bad body, content type, Origin, CSRF token or missing key rejected; nothing written and the cycle stays open | Executed on local PG16; passes |
| TC-FR-003-APP-30 | FR-003 | two concurrent runs of one cycle post it once: one 201 and one 200 POSTED existing result; one set of bills and allocations and one audit row | Executed on local PG16; passes |
| TC-FR-003-APP-31 | FR-003 | a run that fails after partial writes rolls back every row (500 INTERNAL, cycle open, no audit or replay fact); the same key then posts the cycle | Executed on local PG16; passes |
| TC-FR-003-APP-32 | FR-003 | a bill number already held by a bill the run did not write is 409 DUPLICATE_RESOURCE naming cycleCode; the bills, lines and allocations already written roll back (re-scoped by ADR0032 D2: a second cycle starting in the same month no longer collides) | Executed on local PG16; passes |
| TC-FR-003-APP-33 | FR-003 | a payment stores its method and OR number as sent (leading zeros kept); GET /v1/payments, GET /v1/history/payments and the PAYMENT_CREATE audit row return both; a payment without a number, and one recorded before migration 019, reads null (ADR0029 D3, D10 to D12) | Executed on local PG16; passes |
| TC-FR-003-APP-34 | FR-003 | a missing or unknown paymentMethod and a malformed officialReceiptNumber (empty, lowercase, hyphen first, a space or slash, 21 characters, a number) are 400 INVALID_INPUT naming the field and write nothing; a 20-character number is accepted (ADR0029 D4, D7) | Executed on local PG16; passes |
| TC-FR-003-APP-35 | FR-003 | an OR number already recorded at the bill's property is 409 DUPLICATE_RESOURCE naming officialReceiptNumber; a taken transactionReference is answered first; an out-of-scope bill is 404 before either; another property may record the same number (ADR0029 D5, D6) | Executed on local PG16; passes |
| TC-FR-003-APP-36 | FR-003 | a same-key, same-body payment replay is 200 DUPLICATE_IGNORED; the same key with another OR number or method is 422 KEY_REUSE and writes nothing (ADR0029 D6) | Executed on local PG16; passes |
| TC-FR-003-APP-37 | FR-003 | two concurrent payments with one OR number on two bills of one property commit once and the other is 409 naming officialReceiptNumber; when another transaction holds the number, the migration 019 trigger refuses it after the pre-check and the route answers the same 409, not 500 (ADR0029 D5) | Executed on local PG16; passes |
| TC-FR-003-APP-38 | FR-003 | a tenant reads every payment of its own stays on GET /v1/payments, ended stays included, in creation order with the OR number and method (null for an older payment), paged as for staff; another tenant reads only its own and a tenant with no payment an empty page (ADR0034 D3, D4) | Executed on local PG16; passes |
| TC-FR-003-APP-39 | FR-003 | a tenant's billId and tenancyId filters resolve only among its own bills and stays; another tenant's bill, another property's bill, another tenant's stay and an unknown code are the same 404 with no fields (ADR0034 D3) | Executed on local PG16; passes |
| TC-FR-003-APP-45 | FR-003 | a run before the billing date (Asia/Manila date of the request, also on a connection whose session date is a day away) is 422 UNPROCESSABLE rule FR-003 naming the billing date, before the FR-004 charge refusals, with zero writes; a run on the billing date posts even when the period starts later (ADR0032 D1) | Executed on local PG16; passes |
| TC-FR-003-APP-46 | FR-003 | a second cycle of the property starting in the same month (not on the first) numbers its bills BILL-<cycleCode>-<tenancyCode> and posts; the first-of-month BILL-<YYYY-MM> numbers do not change (ADR0032 D2) | Executed on local PG16; passes |
| TC-FR-003-APP-47 | FR-003 | creditBalanceCentavos is 0 on a stay without credit, equals the overpaid part after an overpayment through POST /v1/payments and drops by what a later bill of the stay consumes (ADR0021 D3); it is outside balance and total due, every statement of the stay carries the figure at the time of the read, each stay carries only its own, and it matches the lintel_credit_open sum (ADR0038) | Executed on local PG16; passes |
| TC-FR-003-APP-48 | FR-003 | a tenant reads the figure on its own statement and its own statement list (GET /v1/statements); another tenant's statement or list is 404 and the Tenancy read is 403 FORBIDDEN_ROLE for a tenant; admin and a granted landlord read it on the Tenancy, the statement and GET /v1/bills; an ungranted landlord gets 404 (ADR0038) | Executed on local PG16; passes |
| TC-FR-003-APP-49 | FR-003 | a close with no remaining due keeps the credit on the stay; the zero settlement marker turns it into a credit refund, so the figure drops to 0 while the refund owed is shown apart (creditRefundOwedCentavos), and both are 0 after the payout (ADR0022 D2, D4; ADR0038) | Executed on local PG16; passes |
| TC-FR-003-APP-50 | FR-003 | after a transfer posted through the route the credit stays with the old stay (ADR0025 D8): the old stay shows it, the new stay shows 0, and nothing is summed across the pair (ADR0038) | Executed on local PG16; passes |
| TC-FR-012-APP-21 | FR-012 | inspections list by tenancy scope with CareQuery (propertyCode, tenancyCode, assetCode through a condition record); detail matches the contract (ADR0020 D7) | Executed on local PG16; passes |
| TC-FR-012-APP-22 | FR-012 | inspection reads: out-of-scope and unknown codes are the same 404; tenant 403; unknown query keys and malformed codes 400 | Executed on local PG16; passes |
| TC-FR-018-APP-21 | FR-018 | the verified charge of an inspection carries reportCodes (the stored report, or empty) and the billNumber of its damage line (ADR0020 D8) | Executed on local PG16; passes |
| TC-FR-018-APP-22 | FR-018 | verified-charge read: no charge, a move-in inspection, out-of-scope and unknown inspections are the same 404; tenant 403 | Executed on local PG16; passes |
| TC-FR-018-APP-23 | FR-018 | staff record one charge linked to every sent report: 201 resultId the inspection code, one canonical final damage line, the read lists the reports in sent order with evidence refs as given, audit VERIFIED_CHARGE_CREATE, same-key replay 200 and changed-body KEY_REUSE (ADR0023 D1/D6/D7/D11) | Executed on local PG16; passes |
| TC-FR-018-APP-24 | FR-018 | a second charge on the inspection is 409 DUPLICATE_RESOURCE naming inspectionCode; an out-of-scope inspection with a charge is 404 first (ADR0023 D5) | Executed on local PG16; passes |
| TC-FR-018-APP-25 | FR-018 | two concurrent posts on one inspection: one 201 and one 409; one charge, one damage line, one audit row; the 10,000,000 bound is accepted (ADR0023 D8/D10) | Executed on local PG16; passes |
| TC-FR-018-APP-26 | FR-018 | unknown and out-of-scope inspections are the same 404, tenant 403, missing CSRF 403; nothing written (FR-008) | Executed on local PG16; passes |
| TC-FR-018-APP-27 | FR-018 | a differing or unknown tenancyCode is 400 on tenancyCode before the guard refusals; amount outside 1..10,000,000 400; empty or repeated reportCodes 400 (ADR0023 D2/D8/D9) | Executed on local PG16; passes |
| TC-FR-018-APP-28 | FR-018 | each guard_verified condition (move-in inspection, move-out not performed, tenancy not ended, no baseline, no verified tenant-caused report) is 422 rule FR-018 with its reason; nothing written (ADR0023 D3) | Executed on local PG16; passes |
| TC-FR-018-APP-29 | FR-018 | every report code must be a verified tenant-caused report of the inspection: 422 naming the first offending code in sent order; unknown and outside-the-inspection codes share one detail (ADR0023 D1/D9) | Executed on local PG16; passes |
| TC-FR-012-APP-31 | FR-012 | staff perform a pending move-in inspection whose checklist was recorded through POST /v1/condition-records: 200 UPDATED with resultId the inspection code, the read shows performed by the caller, one INSPECTION_PERFORM audit row, same-key replay 200 DUPLICATE_IGNORED, changed body KEY_REUSE (ADR0024 D2/D8/D9) | Executed on local PG16; passes |
| TC-FR-012-APP-32 | FR-012 | move-out end to end with no SQL perform: move-in baseline performed through the API, stay closed through POST /v1/tenancies/{id}/close, the verified charge refused while the move-out inspection is pending, then performed and the charge recorded (ADR0024 D5, ADR0023 D3) | Executed on local PG16; passes |
| TC-FR-012-APP-33 | FR-012 | perform refusals before the checklist: unknown and out-of-scope inspections the same 404 with no fields, tenant 403, missing CSRF and a foreign Origin 403; nothing written (ADR0024 D2/D7) | Executed on local PG16; passes |
| TC-FR-012-APP-34 | FR-012 | perform body: a code sent twice 400 on conditionCodes; a missing array, an extra field and a malformed code 400; nothing written (ADR0024 D7) | Executed on local PG16; passes |
| TC-FR-012-APP-35 | FR-012, FR-020 | an inspection already performed is 422 rule FR-012; a move-out inspection on a stay that has not ended is 422 rule FR-020; nothing written (ADR0024 D5/D6) | Executed on local PG16; passes |
| TC-FR-012-APP-36 | FR-012 | the checklist must be exact: unknown and foreign codes 422 at conditionCodes.<index>, an unsent record, the missing applicable assets listed in details; assets registered after the request or retired before it are not required; an empty checklist passes when no asset applies (ADR0024 D3/D7) | Executed on local PG16; passes |
| TC-FR-012-APP-37 | FR-012 | a second condition record of one asset on one inspection is 409 DUPLICATE_RESOURCE naming assetCode, a stay-level record is unaffected, out of scope is 404 first; two records built directly are 422 at perform (ADR0024 D4) | Executed on local PG16; passes |
| TC-FR-012-APP-38 | FR-012 | two concurrent performs of one inspection: one 200 and one 422 already performed, one audit row; a record after the perform is 422 (ADR0024 D9) | Executed on local PG16; passes |
| TC-FR-014-APP-21 | FR-014 | schedules and tasks list by asset scope with propertyCode and assetCode; overdue is derived (pending and due before today), never stored | Executed on local PG16; passes |
| TC-FR-014-APP-22 | FR-014 | maintenance reads reject tenancyCode (MaintenanceQuery) and the tenant role; paging headers carry the filters | Executed on local PG16; passes |
| TC-FR-014-APP-23 | FR-014 | task create: a schedule-linked and an ad-hoc task are 201 CREATED with resultId the taskCode, pending, readable with derived overdue; the schedule does not move; one TASK_CREATE audit row; same-key replay 200 DUPLICATE_IGNORED with X-Idempotent-Replay true, changed body KEY_REUSE; a linked task on an inactive schedule is accepted (ADR0028 D7) | Executed on local PG16; passes |
| TC-FR-014-APP-24 | FR-014 | task create refusals: unknown or out-of-scope asset or schedule the same 404; a schedule of another asset 400 on scheduleCode; a taken taskCode 409 DUPLICATE_RESOURCE naming taskCode; a taken schedule due date 409 naming dueDate; tenant 403; bad body, missing key, CSRF, Origin and session rejected; nothing written (ADR0028 D3/D7) | Executed on local PG16; passes |
| TC-FR-014-APP-25 | FR-014 | complete: the task due on the schedule's next due date is 200 UPDATED, done with completed_at, and the schedule advances by its interval (2026-07-30 + 90 = 2026-10-28); one TASK_COMPLETE audit row with the next due date before and after; same-key replay 200 DUPLICATE_IGNORED; scope re-checked before a replay (404 after the grant goes) (ADR0028 D8) | Executed on local PG16; passes |
| TC-FR-014-APP-26 | FR-014 | complete advance rule: an earlier task leaves the schedule, a task made ahead moves it from its own due date, an ad-hoc task has no schedule effect, an inactive schedule still advances, an advance past 9999-12-31 is 422 rule FR-014 with nothing written (ADR0028 D8) | Executed on local PG16; passes |
| TC-FR-014-APP-27 | FR-014 | complete refusals: a done task 422 rule FR-014 "The task is already done."; unknown and out-of-scope tasks the same 404; tenant 403; malformed path code, missing key, CSRF and Origin rejected; nothing written; admin completes on any property (ADR0028 D2/D3/D8) | Executed on local PG16; passes |
| TC-FR-014-APP-28 | FR-014 | two concurrent completes of one task (the first held after its update): one 200 and one 422 already done; one audit row; the schedule advances once (ADR0028 D9) | Executed on local PG16; passes |
| TC-FR-014-APP-29 | FR-014 | a complete that fails after the task update rolls back every row (500 INTERNAL, task pending, schedule unmoved, no audit or replay fact); the same key then completes (ADR0028 D9) | Executed on local PG16; passes |
| TC-FR-014-APP-30 | FR-014 | schedule create: 201 CREATED with resultId the scheduleCode, active, readable, no task generated, one SCHEDULE_CREATE audit row; same-key replay 200 DUPLICATE_IGNORED with X-Idempotent-Replay true, changed body KEY_REUSE; a second schedule on the asset, a past date and a retired asset accepted (ADR0028 D4) | Executed on local PG16; passes |
| TC-FR-014-APP-31 | FR-014 | schedule create refusals: unknown and out-of-scope assets the same 404; a taken scheduleCode 409 DUPLICATE_RESOURCE naming scheduleCode; tenant 403; zero interval, bad date, extra field and missing key 400; CSRF and Origin 403; nothing written (ADR0028 D3/D4) | Executed on local PG16; passes |
| TC-FR-014-APP-32 | FR-014 | schedule patch: interval, next due date and active flag 200 UPDATED with updated_at moved and a SCHEDULE_UPDATE audit row with before and after; existing tasks not re-dated; reactivation allowed; a no-change or empty patch, a zero interval and an extra field 400; 404 scope; tenant 403; replay 200 DUPLICATE_IGNORED (ADR0028 D5) | Executed on local PG16; passes |
| TC-FR-014-APP-33 | FR-014 | generate: one pending task at the next due date coded TASK-<scheduleCode>-<YYYY-MM-DD>, 200 CREATED, the schedule unchanged, one TASK_GENERATE audit row, replay 200 DUPLICATE_IGNORED; generate, complete and generate walks 2026-07-30 then 2026-10-28; a retired asset's schedule generates (ADR0028 D6) | Executed on local PG16; passes |
| TC-FR-014-APP-34 | FR-014 | generate refusals: a second generate and a date that already has a hand-made task 409 DUPLICATE_RESOURCE naming scheduleCode; the generated code already taken 409; an inactive schedule 422 rule FR-014; 404 scope; tenant 403; path code, missing key, CSRF and Origin answers; nothing written (ADR0028 D6) | Executed on local PG16; passes |
| TC-FR-014-APP-35 | FR-014 | two concurrent generates of one schedule (the first held after its insert) create one task: one 200 and one 409, one audit row; a generate that meets an uncommitted deactivation waits and answers 422 (ADR0028 D9) | Executed on local PG16; passes |
| TC-FR-014-APP-36 | FR-014 | a generate that fails after its task insert rolls back (500 INTERNAL, no task, no audit or replay fact) and the same key then generates; after the grant goes, replays of committed create, patch and generate keys are 404 (ADR0028 D3/D9) | Executed on local PG16; passes |
| TC-FR-014-APP-37 | FR-014 | staff move a pending task's due date: 200 UPDATED, the read shows the date and the derived overdue, the schedule is unchanged, audit TASK_UPDATE; a same-key replay is 200 DUPLICATE_IGNORED; a changed body is KEY_REUSE; scope is re-checked before a replay (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-38 | FR-014 | edit refusals: a patch that changes nothing 400; a done or cancelled task 422 rule FR-014; a schedule date that already has a task 409 naming dueDate; unknown and out-of-scope 404; tenant 403; extra fields, a bad date, a missing key and a missing CSRF token rejected; nothing is written (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-39 | FR-014 | staff cancel a pending task with a reason: 200 UPDATED, the read shows cancelled with cancelledAt and cancelReason and never overdue, the schedule is unchanged, generate on that date stays 409, complete is 422, audit TASK_CANCEL; a same-key replay is 200 DUPLICATE_IGNORED (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-40 | FR-014 | cancel refusals: a blank or missing reason 400; a cancelled task 422 already cancelled; a done task 422; unknown and out-of-scope 404; tenant 403; nothing is written (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-41 | FR-014 | reopening a done task: 200 UPDATED, pending with completedAt null, the advanced schedule stays, completing again does not advance it twice, audit TASK_REOPEN keeps the completion (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-42 | FR-014 | reopening a cancelled task clears the cancellation and keeps the date; a pending task is 422 already pending; a blank reason 400; unknown, out-of-scope and tenant refused; nothing is written by a refusal (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-43 | FR-014 | a concurrent cancel and complete of one task change it once: one 200 and one 422; one audit row (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-44 | FR-014 | a failure after the task update rolls back every row (500, task unchanged, no audit or replay fact); once the cause is gone the same key cancels (ADR0031, app/tests/maintenance-task-edit.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-45 | FR-014 | MaintenanceTask.overdue on GET /v1/maintenance-tasks follows the Asia/Manila calendar date (ADR0036 D1, D2): through the normal app connection and each app connection whose session time zone puts current_date on another day than Manila at the hour of the run (UTC before 08:00 Manila, UTC-12 before 20:00, UTC+14 from 18:00), a pending task due yesterday (Manila) is overdue, one due today or tomorrow is not, a done or cancelled task due yesterday is not, with the propertyCode and assetCode filters and another property (app/tests/maintenance-task-overdue-manila.test.ts) | Executed on local PG16; passes |
| TC-FR-014-APP-46 | FR-014 | on the same connections, a pending task and an unsettled bill due on the same Asia/Manila day turn over together: the overdue tasks' due dates equal the due dates of status=overdue and pastDue=true (yesterday, Manila), and on today (Manila) the task is not overdue and the bill reads unpaid (ADR0036 with ADR0035, app/tests/maintenance-task-overdue-manila.test.ts) | Executed on local PG16; passes |
| TC-FR-013-APP-21 | FR-013 | an asset and category with 3 or more reports in the trailing six months is flagged; fewer in the window is not; scope and filters apply | Executed on local PG16; passes |
| TC-FR-007-APP-01 | FR-007 | close: 200 CLOSED; stay ends at moveOut with move_out history, pending move-out inspection and final bill header in one write; replay zero-write; second close 409 ALREADY_ENDED; bed free from moveOut | Executed on local PG16; passes |
| TC-FR-007-APP-02 | FR-007 | close: tenancy or cycle out of scope 404 first; a cycle of another property 400; moveOut not after moveIn 400; tenant 403; nothing written | Executed on local PG16; passes |
| TC-FR-007-APP-03 | FR-007 | hold 4000, apply 1500 to the final bill, refund 2500 and settle: each 201 POSTED with audit; replay and KEY_REUSE; apply above the remaining due 409 ALREADY_PAID; an outflow above the held balance, an unreconciled settlement and any write after settlement 422 UNPROCESSABLE FR-007 | Executed on local PG16; passes |
| TC-FR-007-APP-05 | FR-007 | a deposit apply reads the credit-aware remaining due of the final bill: above it 409 ALREADY_PAID with no write, the exact due 201 and the bill paid (ADR0021 D8) | Executed on local PG16; passes |
| TC-FR-007-APP-04 | FR-007 | deposit settlement: tenancy or bill out of scope 404 first; a regular bill or another tenancy's final bill 400 on billNumber; zero, nonzero settlement or a refund with billNumber 400; tenant 403; nothing written | Executed on local PG16; passes |
| TC-FR-007-APP-06 | FR-007 | close offsets open credit against the unpaid earlier bill (ADR0022 D2); at the settlement marker the credit left is a refund owed, listed for staff and for the tenant of the stay (contract 1.5.0; was tenant 403 under 1.4.0) and shown as Statement.creditRefundOwedCentavos outside balance and total due; out-of-scope and unknown tenancy 404 on the list | Executed on local PG16; passes |
| TC-FR-007-APP-07 | FR-007 | refund payout: 201 POSTED, refund paid with its reference and audit; replay zero-write, changed body KEY_REUSE; taken reference 409 DUPLICATE_RESOURCE before 409 ALREADY_PAID; tenant 403; out-of-scope and unknown 404; a later overpayment on the settled stay is a further refund | Executed on local PG16; passes |
| TC-FR-007-APP-08 | FR-007 | credit reaches the final bill before the deposit (ADR0022 D3): apply above the credit-aware due 409 ALREADY_PAID, the exact due 201; a settlement with no credit left writes no refund | Executed on local PG16; passes |
| TC-FR-007-APP-09 | FR-007 | contract 1.5.0: a tenant reads every credit refund of its own stay in creation order, paid ones with the payout reference and date and the owed one with nulls, the same rows staff read and only the CreditRefund fields; paging; its own stay with no refund is an empty page | Executed on local PG16; passes |
| TC-FR-007-APP-10 | FR-007 | contract 1.5.0 scope denial: another tenant's stay on the same property, an unknown stay and a stay of another property are the same 404 for a tenant with nothing naming the hidden refunds; out-of-scope landlord still 404; a tenant's payout of its own owed refund 403 with no write | Executed on local PG16; passes |
| TC-FR-002-APP-11 | FR-002 | rates list by property scope with the pinned space leg, rent in centavos and active flag; detail is 404 out of scope | Executed on local PG16; passes |
| TC-FR-003-APP-01 | FR-003 | cycles list by property scope with period, billing and due dates and status, filtered by propertyCode and status | Executed on local PG16; passes |
| TC-FR-003-APP-02 | FR-003 | payments list by scope with bill number, unique reference, centavo amount and paid time; billId and tenancyId resolve under scope | Executed on local PG16; passes |
| TC-FR-003-APP-03 | FR-003 | a revoked grant removes rates, rules, cycles, charges and payments from the next read on the existing session | Executed on local PG16; passes |
| TC-FR-004-APP-01 | FR-004 | rules list by property scope with scope, method, utility type, stored params and active flag | Executed on local PG16; passes |
| TC-FR-004-APP-02 | FR-004 | charges list with the unit, room and individual targets and amounts in centavos; billingCycleId resolves under scope and keeps only that cycle's charges on an all-property read | Executed on local PG16; passes |
| TC-FR-005-APP-01 | FR-005 | allocations of a charge carry tenancy, rule, method, centavo amount and the stored rule inputs | Executed on local PG16; passes |
| TC-FR-009-APP-01 | FR-009 | assets list by property scope with their unit, room and bed legs, filtered by unitCode and roomCode | Executed on local PG16; passes |
| TC-FR-009-APP-02 | FR-009 | asset detail and repair history: in scope 200, ungranted and unknown the same 404; repair cost in centavos | Executed on local PG16; passes |
| TC-FR-009-APP-03 | FR-009 | a landlord registers unit, room and bed assets on a granted property with audit; a bed without roomCode takes its room; replay writes nothing | Executed on local PG16; passes |
| TC-FR-009-APP-04 | FR-009 | asset create: every body code 404 out of scope before ancestry 400 and duplicate assetCode 409; tenant 403; nothing written | Executed on local PG16; passes |
| TC-FR-009-APP-05 | FR-009 | two concurrent creates of one asset code commit exactly one asset | Executed on local PG16; passes |
| TC-FR-009-APP-06 | FR-009 | asset patch changes the description and retires or restores the asset with before/after audit; a no-change patch is 400; scope 404 | Executed on local PG16; passes |
| TC-FR-010-APP-01 | FR-010 | every role reads the issue category lookup in creation order | Executed on local PG16; passes |
| TC-FR-010-APP-02 | FR-010 | staff list damage reports by property scope with codes for every link, verification and attachments | Executed on local PG16; passes |
| TC-FR-010-APP-03 | FR-010 | a tenant reads only its own submissions; another tenant on the same stay unit sees none | Executed on local PG16; passes |
| TC-FR-010-APP-04 | FR-010 | an admin creates an issue category with audit and replay; landlord and tenant 403; duplicate categoryCode 409 | Executed on local PG16; passes |
| TC-FR-010-APP-05 | FR-010 | a tenant reads its report context and files for its own stay; the server supplies reporter and tenancy; REPORTED and undetermined; replay writes nothing | Executed on local PG16; passes |
| TC-FR-010-APP-06 | FR-010 | tenant filing refusals: space, stay, asset and evidence outside its stay 404; verification fields 400; missing reportCode 400; staff-only routes 403 | Executed on local PG16; passes |
| TC-FR-010-APP-07 | FR-010 | staff file inside property scope: 404 before ancestry 400 and duplicate reportCode 409 | Executed on local PG16; passes |
| TC-FR-010-APP-08 | FR-010 | VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED; REPAIRED needs a completed repair; skipped, backward and unresolved closures 422 FR-010 | Executed on local PG16; passes |
| TC-FR-010-APP-09 | FR-010 | closure without repair only with a resolution note (CLOSED-only, not blank); a held-lock concurrent transition applies once | Executed on local PG16; passes |
| TC-FR-011-APP-01 | FR-011 | staff verify into each of the four classifications with verifier and time; chargeable classes against the performed baseline | Executed on local PG16; passes |
| TC-FR-011-APP-02 | FR-011 | verification refusals: second verify and chargeable classes without tenancy or baseline 422; disagreeing refs 400; scope 404 | Executed on local PG16; passes |
| TC-FR-012-APP-01 | FR-012 | condition records list inspection-linked and ad-hoc baselines by scope, with the care filters after scope | Executed on local PG16; passes |
| TC-FR-012-APP-02 | FR-012 | staff record inspection-linked (tenancy from the inspection), tenancy-linked and ad-hoc conditions; recordedBy is the caller; audit per record | Executed on local PG16; passes |
| TC-FR-012-APP-03 | FR-012 | condition refusals: out-of-scope codes and evidence refs 404, inspection/tenancy and asset/tenancy disagreement 400, performed checklist 422 FR-012, duplicate 409, tenant 403 | Executed on local PG16; passes |
| TC-FR-015-APP-01 | FR-015 | repairs of a report list in order with cost in centavos; scope comes from current grants | Executed on local PG16; passes |
| TC-FR-015-APP-02 | FR-015 | staff record a repair with centavo cost and recorder; replay adds no row; currency, cost and scope checked | Executed on local PG16; passes |
| TC-FR-008-APP-01 | FR-008 | login issues a hashed-only session, contract body and strict dev cookie | Executed on local PG16; passes |
| TC-FR-008-APP-02 | FR-008 | wrong password, unknown email and disabled account give one uniform 401 | Executed on local PG16; passes |
| TC-FR-008-APP-03 | FR-008 | five failures in 15 minutes lock the account with Retry-After; success resets | Executed on local PG16; passes |
| TC-FR-008-APP-04 | FR-008 | every invalid session state is the same 401 SESSION_INVALID | Executed on local PG16; passes |
| TC-FR-008-APP-05 | FR-008 | me returns current scope from grants or tenant link, and the session CSRF token | Executed on local PG16; passes |
| TC-FR-008-APP-06 | FR-008 | unsafe requests need the exact Origin and the session CSRF token | Executed on local PG16; passes |
| TC-FR-008-APP-07 | FR-008 | a sixth live session evicts the oldest and audits the eviction | Executed on local PG16; passes |
| TC-FR-008-APP-08 | FR-008 | carried-cookie login rotates the session with a 60-second grace | Executed on local PG16; passes |
| TC-FR-008-APP-09 | FR-008 | login is rate limited per IP at 20 per 15 minutes with no writes on 429 | Executed on local PG16; passes |
| TC-FR-008-APP-10 | FR-008 | hashes use argon2id v19 m=65536 t=3 p=1 with 16-byte salt and 32-byte tag, two in flight | Executed on local PG16; passes |
| TC-FR-008-APP-11 | FR-008 | login rehashes a stored hash whose parameters differ from the locked set | Executed on local PG16; passes |
| TC-FR-008-APP-12 | FR-008 | cookies are host-prefixed and Secure in production | Executed on local PG16; passes |
| TC-FR-008-APP-13 | FR-008 | an admin-only contract route (the real GET /v1/audit-log, 200 for admin) answers 403 FORBIDDEN_ROLE to landlord and tenant | Executed on local PG16; passes |
| TC-FR-008-APP-14 | FR-008 | the staff predicate limits reads and writes to current grants in the same SQL | Executed on local PG16; passes |
| TC-FR-008-APP-15 | FR-008 | the admin user list is a contract page in stable creation order with Link and X-Total-Count | Executed on local PG16; passes |
| TC-FR-008-APP-16 | FR-008 | disabling a user commits the change, its audit and the revocation of every live session at once | Executed on local PG16; passes |
| TC-FR-008-APP-17 | FR-008 | role changes follow the tenant-link CHECK; unknown ids, unknown tenant codes and no-op patches change nothing | Executed on local PG16; passes |
| TC-FR-008-APP-18 | FR-008 | user and grant writes need the CSRF token and an Idempotency-Key; landlord and tenant get 403 | Executed on local PG16; passes |
| TC-FR-008-APP-19 | FR-008 | grant list and revocation: revoked property leaves scope, sessions are revoked, replay and repeat are distinct | Executed on local PG16; passes |
| TC-FR-008-APP-20 | FR-008 | the last active admin cannot be demoted or disabled; the refusal writes and caches nothing | Executed on local PG16; passes |
| TC-FR-008-APP-21 | FR-008 | two admins demoting each other concurrently leave exactly one active admin | Executed on local PG16; passes |
| TC-FR-008-APP-22 | FR-008 | a cleanup pass closes idle- and absolute-expired live rows as expired, touches nothing else, and audits its count | Executed on local PG16; passes |
| TC-FR-008-APP-23 | FR-008 | the cleanup backlog is processed in batches of 500 with one audit row each; two concurrent passes close each row once | Executed on local PG16; passes |
| TC-FR-008-APP-24 | FR-008 | the worker once mode runs one pass, prints its count and exits 0; it refuses to start without DATABASE_URL | Executed on local PG16; passes |
| TC-FR-008-APP-25 | FR-008 | an admin creates landlord and tenant users who can sign in; the audit row carries no credential | Executed on local PG16; passes |
| TC-FR-008-APP-26 | FR-008 | a duplicate email in any letter case is 409 DUPLICATE_RESOURCE naming email; concurrent creates give one 201 and one 409 | Executed on local PG16; passes |
| TC-FR-008-APP-27 | FR-008 | the BR-AUTH-07 policy rejects a common-list, email-equal or short password with 400 INVALID_INPUT and a reason | Executed on local PG16; passes |
| TC-FR-008-APP-28 | FR-008 | a grant widens landlord scope, revokes live sessions and is audited; replay is 200 and a second grant is 409 | Executed on local PG16; passes |
| TC-FR-008-APP-29 | FR-008 | a password change verifies the current password, applies the policy, logs out everywhere and issues a fresh session | Executed on local PG16; passes |
| TC-FR-008-APP-30 | FR-008 | an email change keeps the session; a taken email is 409 DUPLICATE_RESOURCE naming email; a no-op patch is 400 | Executed on local PG16; passes |
| TC-FR-008-APP-31 | FR-008 | issuing a reset returns a one-time 256-bit token, stores only its hash and revokes the target sessions at issue time | Executed on local PG16; passes |
| TC-FR-008-APP-32 | FR-008 | the token resets once within 15 minutes under the policy; reuse, expiry and a concurrent second use are 401 | Executed on local PG16; passes |
| TC-FR-008-APP-33 | FR-008 | the first authenticated response past 60 minutes rotates once, keeps the absolute expiry, and /me returns the new CSRF token | Executed on local PG16; passes |
| TC-FR-008-APP-34 | FR-008 | an unsafe request rotates after its guards pass; the client must re-read the CSRF token; problem responses rotate, 401 and guard 403 do not | Executed on local PG16; passes |
| TC-FR-008-APP-35 | FR-008 | concurrent requests rotate exactly once; logout never rotates; a password change sends only its own fresh cookie | Executed on local PG16; passes |
| TC-FR-008-APP-36 | FR-008 | the common-password comparison folds letter case on user create, password change and token reset (ADR0020 D10) | Executed on local PG16; passes |
| TC-FR-008-APP-37 | FR-008 | a new password equal to the current one is 400 INVALID_INPUT on newPassword with no write; an email-only change keeps sessions | Executed on local PG16; passes |
| TC-FR-008-APP-38 | FR-008 | using a reset token revokes every live session and clears the lockout; a self password change clears a pending reset token | Executed on local PG16; passes |
| TC-FR-008-APP-39 | FR-008 | a wrong current password on PATCH /v1/auth/me counts toward the lockout; a locked account answers 429 ACCOUNT_LOCKED there and at login | Executed on local PG16; passes |
| TC-FR-008-APP-40 | FR-008 | with the tenant role on GET /v1/payments, POST /v1/payments and GET /v1/history/payments still answer a tenant 403 and write nothing; the landlord's list and 404s are unchanged; no session is 401 (ADR0034 D5) | Executed on local PG16; passes |
| TC-FR-024-APP-01 | FR-024 | same key and same body replays the original result as 200 with zero new writes | Executed on local PG16; passes |
| TC-FR-024-APP-02 | FR-024 | same key with a different body is 422 KEY_REUSE with a rule and no writes | Executed on local PG16; passes |
| TC-FR-024-APP-03 | FR-024 | concurrent requests with one key commit exactly one business row and one fact | Executed on local PG16; passes |
| TC-FR-024-APP-04 | FR-024 | a failure after the business write rolls everything back and is not cached | Executed on local PG16; passes |
| TC-FR-024-APP-05 | FR-024 | the key is required and scoped to the authenticated actor | Executed on local PG16; passes |
| TC-FR-024-APP-06 | FR-024 | replay authenticates and authorizes first; failed checks never reach the store | Executed on local PG16; passes |
| TC-FR-024-APP-07 | FR-024 | replay facts hold digests and minimal result IDs only, and the business audit is redacted | Executed on local PG16; passes |
| TC-FR-024-APP-08 | FR-024 | replay survives an application restart: a new app instance and pool return the original result | Executed on local PG16; passes |
| TC-FR-024-APP-09 | FR-024 | X-Idempotent-Replay is "false" on the first commit and "true" on a same-key replay, on a 201 route (property create) and a 200 route (property patch); a KEY_REUSE refusal, a read and an auth route carry none | Executed on local PG16; passes |
| TC-FR-024-APP-10 | FR-024 | every committed-domain-key route in routes.json answers a MutationResult, so the shared response writer sets the header on every one | Executed on local PG16; passes |
| TC-FR-025-APP-01 | FR-025 | the billing run queues one pending reminder outbox row per regular bill, event key REMINDER:<cycle_id>:<tenancy_id>:<due date + 1>, payload the bill number (ADR0027 D10) | Executed on local PG16; passes |
| TC-NFR-API-001-APP-01 | NFR-API-001 | only contract routes mount, with guards taken from routes.json | Executed on local PG16; passes |
| TC-NFR-API-002-APP-01 | NFR-API-002 | unknown routes and undeclared methods are 404 NOT_FOUND problems | Executed on local PG16; passes |
| TC-NFR-API-002-APP-02 | NFR-API-002 | unknown keys, bad JSON, wrong type and oversize bodies are 400 INVALID_INPUT | Executed on local PG16; passes |
| TC-NFR-API-002-APP-03 | NFR-API-002 | unhandled failures are 500 INTERNAL with no SQL text | Executed on local PG16; passes |
| TC-NFR-AVAIL-003-APP-01 | NFR-AVAIL-003 | health is ok only when the database answers as lintel_app | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-01 | NFR-SEC-005 | the users/grants bucket allows 20 per minute per admin, then 429 with Retry-After and no write | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-12 | NFR-SEC-005 | POST /v1/payments allows 30 per minute per user, then 429 with Retry-After and no write; another user is unaffected; the window resets | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-13 | NFR-SEC-005 | POST /v1/billing/runs allows 5 per minute per user, then 429 with Retry-After and no write; another user is unaffected | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-14 | NFR-SEC-005 | POST /v1/billing/runs/{id}/reversal shares the billing runs bucket with the run: 5 per minute per user across both, then 429 with Retry-After and no write; another user is unaffected (ADR0032 D3) | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-11 | NFR-SEC-005 | token reset allows 20 per 15 minutes per client IP and self change 20 per 15 minutes per user; 429 writes nothing; the window resets (ADR0020 D10) | Executed on local PG16; passes |
| TC-NFR-SEC-006-APP-01 | NFR-SEC-006 | success, problem and unauthenticated /v1 responses carry the full header set | Executed on local PG16; passes |
| TC-NFR-SEC-006-APP-02 | NFR-SEC-006 | HSTS is sent only when production TLS is configured | Executed on local PG16; passes |
| TC-NFR-SEC-007-APP-01 | NFR-SEC-007 | redaction masks credentials, tokens, cookies and personal contact fields at any depth | Executed on local PG16; passes |
| TC-NFR-SEC-007-APP-02 | NFR-SEC-007 | the app connection is lintel_app: audit rows insert redacted and never update or delete | Executed on local PG16; passes |
| TC-NFR-SEC-008-APP-01 | NFR-SEC-008 | configuration requires env secrets and rejects a short SESSION_SECRET | Executed on local PG16; passes |
| TC-NFR-SEC-008-APP-02 | NFR-SEC-008 | the unhandled-error log line carries no driver message, SQL or parameters | Executed on local PG16; passes |
| TC-FR-001-APP-12 | FR-001 | units list in creation order with summed capacity, current occupants at every grain and derived availability | Executed on local PG16; passes |
| TC-FR-001-APP-13 | FR-001 | unit detail embeds rooms in creation order and each room its bed spaces with availability | Executed on local PG16; passes |
| TC-FR-001-APP-14 | FR-001 | unit reads: ungranted or unknown is the same 404; tenant 403; no session 401; malformed code 400 | Executed on local PG16; passes |
| TC-FR-001-APP-15 | FR-001 | a bed is occupied by its own, its room-grain or its unit-grain current stay; ended, future and cancelled stays leave it vacant | Executed on local PG16; passes |
| TC-FR-001-APP-16 | FR-001 | room detail embeds its beds; the bed list pages in creation order; out-of-scope or unknown is the same 404 | Executed on local PG16; passes |
| TC-FR-001-APP-17 | FR-001 | a landlord creates a room in a granted unit: 201, stored fields, hasAc default false, one audit row; the same key replays | Executed on local PG16; passes |
| TC-FR-001-APP-18 | FR-001 | a duplicate room code or a duplicate label in the same unit is 409 naming the field, after scope 404; bad bodies 400; tenant 403 | Executed on local PG16; passes |
| TC-FR-001-APP-19 | FR-001 | bed-space create: 201 and audit; duplicate code or label in the room 409 naming the field; scope 404; a create race commits one bed | Executed on local PG16; passes |
| TC-FR-001-APP-20 | FR-001 | a unit rename updates the code with a before/after audit; a taken code is 409 unitCode; no change 400; scope 404; a rename race commits one | Executed on local PG16; passes |
| TC-FR-001-APP-21 | FR-001 | room and bed patches: fields change with audit; a taken label is 409; a capacity cut below current stays is 409 CAPACITY_EXCEEDED; no change 400 | Executed on local PG16; passes |
| TC-FR-003-APP-07 | FR-003 | runs are posted cycles: open cycles are excluded from the list and 404 on detail; scope and role as for cycles | Executed on local PG16; passes |
| TC-FR-006-APP-02 | FR-006 | occupancy history filters on the Asia/Manila date of recorded_at with both bounds inclusive, includes restrict/clear rows, and scopes by snapshot property | Executed on local PG16; passes |
| TC-FR-006-APP-03 | FR-006 | payment history filters on the Asia/Manila date of paid_at, inclusive; tenancyId and propertyCode narrow after scope | Executed on local PG16; passes |
| TC-FR-006-APP-04 | FR-006 | history reads: from after to is 400; an unknown or out-of-scope tenancyId is the same 404; tenant 403; malformed dates 400 | Executed on local PG16; passes |
| TC-FR-005-APP-02 | FR-005 | a statement carries its stored lines and SUM-derived money; previous balance is the earlier bills of the same tenancy only | Executed on local PG16; passes |
| TC-FR-005-APP-03 | FR-005 | statement lists: staff by tenancy property, a tenant only its own bills; tenancyId and issue-date filters; same 404 when hidden | Executed on local PG16; passes |
| TC-FR-005-APP-04 | FR-005 | bill list: staff only, billingCycleId resolves under scope, status is the derived status | Executed on local PG16; passes |
| TC-FR-005-APP-05 | FR-005 | every statement read (statement and bill detail and lists, tenant statements, billing history) carries propertyName and tenantName read at request time; a tenant reads only its own, another tenant's statement is the same 404 and leaks no name (ADR0029 D13, D14) | Executed on local PG16; passes |
| TC-FR-005-APP-06 | FR-005 | bill list ADR0030 D12 filters: pastDue=true keeps the past-due bills in scope (balance above zero, due before the Asia/Manila date, partly paid or not), propertyCode narrows after scope (an ungranted or unknown code is an empty page), both combine with status, and the Link header carries them | Executed on local PG16; passes |
| TC-FR-005-APP-07 | FR-005 | bill list ADR0030 D12 refusals: pastDue other than true and a malformed propertyCode are 400 INVALID_INPUT; the list stays staff only with the new filters (tenant 403, signed out 401) | Executed on local PG16; passes |
| TC-FR-005-APP-08 | FR-005 | a statement carries the property address and the space of its own stay at the stay's grain (bed with room and bed labels, room with its label, whole unit by code), no null fields of a finer grain (ADR0033 D3 to D5) | Executed on local PG16; passes |
| TC-FR-005-APP-09 | FR-005 | all six statement reads carry the place under the unchanged scope; a tenant sees only its own stays' address and space, another tenant's or property's statement is the same 404 with nothing leaked; each bill shows its own stay only (ADR0033 D7, D8) | Executed on local PG16; passes |
| TC-FR-005-APP-10 | FR-005 | after a transfer (POST /v1/tenancies/{id}/transfer) the old stay's final bill and earlier bill name the old bed and the new stay's bill names the new bed; the tenant reads both (ADR0033 D4, ADR0025 D2) | Executed on local PG16; passes |
| TC-FR-005-APP-11 | FR-005 | the address and labels are read at request time (a changed address and room label show on the next read), the read writes nothing and bill has no copied place column (ADR0033 D6) | Executed on local PG16; passes |
| TC-FR-005-APP-12 | FR-005 | through the normal app connection and one whose session date is a day away from the Asia/Manila date, the derived status of PROP-DBB-D's bills is the same on GET /v1/bills, status=overdue and status=unpaid, GET /v1/statements/{id}, GET /v1/bills/{id} and GET /v1/history/billing, and equals v_bill_paid read on that connection: due yesterday (Manila) unpaid reads overdue, due today reads unpaid (ADR0035 D1, D2; migration 022) | Executed on local PG16; passes |
| TC-NFR-SEC-005-APP-02 | NFR-SEC-005 | statement and bill reads share the 60 per minute statements bucket per user; the 61st is 429 with Retry-After | Executed on local PG16; passes |
| TC-FR-006-APP-05 | FR-006 | billing history filters on the bill issue date with both bounds inclusive; tenancyId and propertyCode narrow after scope | Executed on local PG16; passes |
| TC-FR-006-APP-06 | FR-006 | adjustments append signed adj:<n> lines to a posted bill with audit; the derived balance follows; the same key replays without a second line | Executed on local PG16; passes |
| TC-FR-006-APP-07 | FR-006 | adjustment: out-of-scope or unknown bill the same 404; zero or fractional amount, empty reason or another currency 400; tenant 403; nothing written | Executed on local PG16; passes |
| TC-FR-006-APP-08 | FR-006 | audit-log read: admin pages rows in creation order with Link and X-Total-Count; entries carry AuditEntry fields only (no session, role or IP fingerprint); landlord and tenant 403 | Executed on local PG16; passes |
| TC-FR-006-APP-09 | FR-006 | audit-log from/to are instants with an offset, half-open [from, to); from later than to 400 on to; equal bounds empty; a bound without an offset or an invalid actorId 400 | Executed on local PG16; passes |
| TC-FR-006-APP-10 | FR-006 | audit-log returns trigger-written rows as stored: system actor, property, the stored numeric target id (recorded gap) | Executed on local PG16; passes |
| TC-FR-006-APP-11 | FR-006 | reversal of a posted run with no money moved: 201 POSTED; one adj:<n> line per run bill negating only its rent and util lines (a later adjustment stays); bills, lines, allocations and reminder rows kept; cycle stays posted; one billing_run_reversal row and one BILLING_RUN_REVERSAL audit row; reads carry reversedAt; a final bill naming the cycle is untouched (ADR0032 D4 to D8) | Executed on local PG16; passes |
| TC-FR-006-APP-12 | FR-006 | a run already reversed answers 200 POSTED with replay false and no write; a same-key replay is 200 DUPLICATE_IGNORED and a changed body KEY_REUSE; a run on the reversed cycle is still the 200 posted answer; an empty run reverses with zero lines (ADR0032 D4) | Executed on local PG16; passes |
| TC-FR-006-APP-13 | FR-006 | reversal refusals write nothing: unknown and out-of-scope the same 404; tenant 403; open cycle 422 rule FR-006; a payment or consumed credit on a run bill 409 ALREADY_PAID naming cycleCode; blank, missing or extra body fields, a bad path code, Origin, CSRF or a missing key rejected (ADR0032 D4, D5) | Executed on local PG16; passes |
| TC-FR-006-APP-14 | FR-006 | two concurrent reversals of one run reverse it once: one 201 and one 200 POSTED; one negating line per bill, one reversal row, one audit row (ADR0032 D9) | Executed on local PG16; passes |
| TC-FR-016-APP-01 | FR-016 | dashboard of a granted property: units in creation order with room capacity and current occupants (ended and future stays excluded), pending inspections and maintenance tasks, restricted rooms and beds counted by their own state | Executed on local PG16; passes |
| TC-FR-016-APP-02 | FR-016 | dashboard: ungranted or unknown propertyCode the same 404; missing propertyCode 400; tenant 403; signed out 401; admin reads any property | Executed on local PG16; passes |
| TC-FR-016-APP-03 | FR-016 | dashboard billing fixture: the bills read through v_bill_paid as the statement reads derive them (a payment with the overpaid part carried forward as credit and applied to the next bill, a negative adjustment, a verified damage charge on a final bill, a deposit apply, a bill below zero, due two days before the Asia/Manila date overdue and due two days after it unpaid) (ADR0030 D3) | Executed on local PG16; passes |
| TC-FR-016-APP-04 | FR-016 | a landlord's dashboard billing: still owed sums and counts balances above zero over regular and final bills of open and posted cycles (a bill below zero is not netted); overdue counts every bill past its due date with a balance above zero, partly paid or not (ADR0030 D5 as amended); latestCycle is the latest posted cycle (a later open cycle is skipped) with its bills, billed and collected = billed - balance (ADR0030 D4 to D7) | Executed on local PG16; passes |
| TC-FR-016-APP-05 | FR-016 | the dashboard figures agree with the statement reads: still owed with the positive balances on GET /v1/bills?propertyCode and overdue with GET /v1/bills?pastDue=true&propertyCode, bill for bill (ADR0030 D5, D12) | Executed on local PG16; passes |
| TC-FR-016-APP-06 | FR-016 | each property reads only its own bills: an admin reads another property's figures; a property with no posted cycle reads latestCycle null and still owes its open-cycle bill (ADR0030 D2, D6) | Executed on local PG16; passes |
| TC-FR-016-APP-07 | FR-016 | property-wide money stays staff only: an ungranted property is the same 404 with no figure; a tenant 403; signed out 401 (ADR0030 D8) | Executed on local PG16; passes |
| TC-FR-016-APP-08 | FR-016 | the dashboard read writes nothing (audit, bill and payment counts unchanged); posting a later cycle makes it the latest run result (ADR0030 D6, D10) | Executed on local PG16; passes |
| TC-FR-016-APP-09 | FR-016 | a partly paid bill past its due date counts in the dashboard's overdue figure while its statement still reads partial (status=overdue is unchanged); a partly paid bill not yet due is still owed but not overdue (ADR0030 amendment, D5) | Executed on local PG16; passes |
| TC-FR-016-APP-10 | FR-016 | overdue turns over on the Asia/Manila date: through an app connection whose session date is a day away from the Asia/Manila date, a bill due yesterday (Manila) counts, one due today does not, and GET /v1/bills?pastDue=true lists the same bills (ADR0030 D9) | Executed on local PG16; passes |
| TC-FR-016-APP-11 | FR-016 | at the Asia/Manila day boundary, on both connections, the dashboard overdueBills and overdueCentavos equal GET /v1/bills?pastDue=true; every unsettled past-due bill reads overdue and the partly paid one partial; status=overdue is exactly the unsettled part of the past-due set; a bill due today is in neither (ADR0035 D3, ADR0030 D5, D9, D12) | Executed on local PG16; passes |

## Web inspection and damage charge cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
responses (web/tests/inspections.test.tsx, web/tests/inspection-guard.test.tsx,
web/tests/inspection-perform.test.tsx and web/tests/nav.test.ts). Screens were also checked against the real API on
PostgreSQL 16 in the critique loop. Observed output is in the
[UI inspection evidence](evidence/2026-10-17-ui-inspections/README.md) and,
for TC-FR-012-WEB-03..06, the [inspection perform evidence](evidence/2026-10-17-inspection-perform/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-012-WEB-01 | FR-012 | the staff inspection list shows the API's inspections, sends the CareQuery filters (codes trimmed and upper-cased, kept in the address), refuses a malformed code before any request and shows the empty state for no match | Executed in web/ (Vitest); passes |
| TC-FR-012-WEB-02 | FR-012 | a move-out inspection shows each asset's move-in record beside its move-out record and lists only the reports filed on that inspection | Executed in web/ (Vitest); passes |
| TC-FR-012-WEB-03 | FR-012 | a pending inspection shows staff a checklist of the applicable assets (unit-level items and the stay's own room or bed, registered by the request and not retired by then) with each one's state; Mark inspection performed stays off until each has a record; Record condition posts code COND-<inspectionCode>-<assetCode> with CSRF and an Idempotency-Key | Executed in web/ (Vitest); passes |
| TC-FR-012-WEB-04 | FR-012 | Mark inspection performed posts every condition code of the inspection with CSRF and one key; the page shows the performed inspection without a reload, and on a move-out the damage charge action appears | Executed in web/ (Vitest); passes |
| TC-FR-012-WEB-05 | FR-012 | each perform and record refusal (422 already performed, stay not ended, incomplete with the missing assets, unsent record; 404 scope; 409 second record of an asset) shows the server reason and the fix with no second send; a network failure keeps the action and reuses the key; when another session performs first, the page keeps the explanation above the performed view | Executed in web/ (Vitest); passes |
| TC-FR-012-WEB-06 | FR-012 | a performed inspection shows its records with no checklist action, and a tenant session gets no checklist, record or perform action | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-01 | FR-018 | a recorded charge shows its amount, linked report codes and final bill link and offers no second charge; a pending inspection or one without a verified tenant-caused report offers no record action | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-02 | FR-018 | the record dialog offers only verified tenant-caused reports of the inspection and stay, checks reports, amount bound and evidence pattern before sending, then posts the contract body in listed order with CSRF and an Idempotency-Key | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-03 | FR-018 | each refusal (404, 400 tenancyCode and field paths, 409 duplicate, 422 guard reasons, report code and FR-021 final bill) shows the server reason and the fix and keeps the entry; a 409 offers the recorded charge instead of a retry; the corrected retry reuses the key | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-04 | FR-018 | Inspections is a staff navigation item only and is active on an inspection page | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-05 | FR-018 | a tenant never sees the damage charge: the route answers not available with no inspection request, and the panel renders and reads nothing for a tenant session | Executed in web/ (Vitest); passes |

## Database adapter regressions

The cases below run in db/tests/test_pg_adapter.py. Cases 01-05 check the
libpq environment the adapter builds; case 06 connects through real psql to the
database named by DATABASE_URL_UNPOOLED. Observed output is in the
[database URL adapter evidence](evidence/2026-10-17-db-url-adapter/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-NFR-MAIN-005-PG-01 | NFR-MAIN-005 | the URL maps to libpq host, port, user, password, database and TLS variables, never a URL in PGDATABASE or argv | Executed; passes |
| TC-NFR-MAIN-005-PG-02 | NFR-MAIN-005 | inherited PG target variables cannot redirect the URL target | Executed; passes |
| TC-NFR-MAIN-005-PG-03 | NFR-MAIN-005 | multi-host and IPv6 host lists keep their order and ports | Executed; passes |
| TC-NFR-MAIN-005-PG-04 | NFR-MAIN-005 | non-postgres URLs and unsupported parameters fail without echoing the secret | Executed; passes |
| TC-NFR-MAIN-005-PG-05 | NFR-MAIN-005 | no target is still refused | Executed; passes |
| TC-NFR-MAIN-005-PG-06 | NFR-MAIN-005 | psql connects to the URL database as the URL user on PG16 | Executed on local PG16; passes |

## Web dashboard, deposit, adjustment, password and print cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
responses (web/tests/dashboard.test.tsx, web/tests/deposit-adjustment.test.tsx,
web/tests/password-change.test.tsx, web/tests/print.test.tsx and
web/tests/nav.test.ts). Screens were also checked against the real API on
PostgreSQL 16 in the critique loop. Observed output is in the
[missing screens evidence](evidence/2026-10-19-ui-missing-screens/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-016-WEB-01 | FR-016 | the dashboard sentence comes from the summary numbers; the summary, inspections and maintenance tasks are read for the property; the one filled action goes to the one pending inspection; only pending inspections and tasks are listed, overdue as text; a scope 404 shows the problem with a way back | Executed in web/ (Vitest); passes |
| TC-FR-016-WEB-02 | FR-016 | staff land on the dashboard; tenants have no dashboard link | Executed in web/ (Vitest); passes |
| TC-FR-016-WEB-03 | FR-016 | dashboard billing figures (ADR0030): the header sentence states the money still owed on how many bills (or that nothing is owed) from the server figures; Waiting on you leads with the overdue bills, the amount unpaid and a secondary link to /bills?status=overdue (none when nothing is overdue); the latest billing run table shows the cycle, its period (exclusive end), due date, bills, billed and collected as sent; no posted cycle shows the empty state; the inspection keeps the one filled action | Executed in web/ (Vitest); passes |
| TC-FR-007-WEB-05 | FR-007 | the page names the stay's tenant (tenantName, contract 1.17.0) above its code; the still-held figure is the sum of the server's entries; a refund posts kind, centavos and PHP with CSRF and an Idempotency-Key; an outflow above the held deposit and a settlement while deposit is held are refused before sending; a reconciled settlement sends amount 0 | Executed in web/ (Vitest); passes |
| TC-FR-007-WEB-06 | FR-007 | 409 ALREADY_PAID on an apply lands on the amount with the final bill's due and the retry reuses the key; a 422 rule FR-007 refusal shows plain copy and the server reason; a settled deposit hides the action | Executed in web/ (Vitest); passes |
| TC-FR-007-WEB-07 | FR-007 | the deposit page sits under Stays in the navigation (ADR0037 D8): Stays is the active section on /stays, on a stay page and on its deposit page, a bill page stays under Bills, and the tenant navigation has no Stays entry (web/tests/nav.test.ts) | Executed in web/ (Vitest); passes |
| TC-FR-006-WEB-01 | FR-006 | Post adjustment sends a signed nonzero amount and the reason; a field refusal keeps the entry and the retry reuses the key; the bill refetches | Executed in web/ (Vitest); passes |
| TC-FR-008-WEB-02 | FR-008 | the password form refuses a short, email-equal, unchanged or mismatched password without sending; the server's common-password refusal (400 INVALID_INPUT on newPassword) shows plain copy on the field; PATCH /v1/auth/me carries the CSRF token | Executed in web/ (Vitest); passes |
| TC-FR-008-WEB-03 | FR-008 | a wrong current password lands on its field; ACCOUNT_LOCKED says how long from Retry-After | Executed in web/ (Vitest); passes |
| TC-FR-008-WEB-04 | FR-008 | a changed password re-reads GET /v1/auth/me for the new CSRF token, clears the fields and confirms | Executed in web/ (Vitest); passes |
| TC-FR-005-WEB-03 | FR-005 | the printable statement shows the server figures on the A4 sheet under a text wordmark with no drawn mark, Asia/Manila dates and tabular PHP; a statement whose lines do not add up offers no Print | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-03 | FR-003 | the payment receipt prints one payment on the 80 mm roll by default and A4 on request, with the paid time on the Asia/Manila clock; an unknown reference says so | Executed in web/ (Vitest); passes |

## Web maintenance cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
responses (web/tests/maintenance.test.tsx, web/tests/maintenance-guard.test.tsx
and web/tests/nav.test.ts). The screens use the ADR0028 routes as built; no
contract change. Screens were also checked against the real API on
PostgreSQL 16 in the critique loop. Observed output is in the
[maintenance screens evidence](evidence/2026-10-19-ui-maintenance/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-014-WEB-01 | FR-014 | the route refusals read as plain copy: complete 422 rule FR-014 already done and advance past 9999-12-31, 404; generate 409 DUPLICATE_RESOURCE (a task for the date exists, the generated code is taken), 422 inactive, 404; schedule 409 on scheduleCode, 404, 400 "The patch changes nothing" | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-02 | FR-014 | the schedule patch carries only the changed fields and nothing when no value differs; interval and date checks follow the contract bounds; the complete dialog states the ADR0028 D8 effect (advance by the interval from the task's due date, unchanged for an earlier task, refused past 9999-12-31, none for an ad-hoc task); a task already on a schedule's next due date is found | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-03 | FR-014 | the complete hook posts no body with the CSRF token and the dialog's Idempotency-Key, then reads the task lists, the schedules and the dashboard again; a 403 CSRF_TOKEN re-reads GET /v1/auth/me once and sends again with the new token and the same key; no other refusal is retried | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-04 | FR-014 | the task list reads GET /v1/maintenance-tasks with the address filters, shows pending tasks by default with Overdue as text, completes one through the dialog and confirms it; a 422 already done shows the copy and offers Close only; a done task shows its completion day and no control | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-05 | FR-014 | Save changes stays off until a schedule field differs and the PATCH carries only that field with a key; generate 409 and 422 inactive read as copy; Generate task is replaced by a link to the task already on the next due date and hidden on an inactive schedule; New schedule sends the contract body, a taken code lands on the code field and the corrected retry reuses the dialog's key | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-06 | FR-014 | Maintenance is in the staff navigation only and is the active section on the schedules page | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-07 | FR-014 | a tenant opening /maintenance or /maintenance/schedules sees "not available", no Maintenance link and no control, and nothing is read from the maintenance routes | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-08 | FR-014 | each pending task on the dashboard links to the task list for its asset, the dashboard has no Complete control and keeps at most one filled action | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-09 | FR-014 | the ADR0031 refusals read as plain copy: edit 400 no change, 409 date taken, 422 not pending, 404; cancel 422 already cancelled and done; reopen 422 already pending; complete 422 cancelled; a blank reason is refused in the page; a cancelled task reads Cancelled with its day, the Cancelled view narrows the list and the header sentence counts cancelled tasks (ADR0031, web/tests/maintenance-task-edit.test.tsx) | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-10 | FR-014 | a pending row offers Complete, Edit due date and Cancel task; a done or cancelled row offers only Reopen; a cancelled row shows its reason; no row action is a filled button; the Cancelled and Done views have their own empty states; a long task code breaks only after its hyphens (ADR0031 D15, web/tests/maintenance-task-edit.test.tsx) | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-11 | FR-014 | Save due date stays off until the date differs; the PATCH carries dueDate only with the CSRF token and one Idempotency-Key reused after a refusal; the dialog says the schedule keeps its next due date; a 409 lands on the date field; a 422 is final with Close only (ADR0031 D4, web/tests/maintenance-task-edit.test.tsx) | Executed in web/ (Vitest); passes |
| TC-FR-014-WEB-12 | FR-014 | Keep task closes without a write; a blank reason is refused in the page; cancel posts {reason} with the CSRF token and a key and says when generating that date stays blocked; reopen of a done task says the completion clears and the advanced schedule stays, and posts {reason}; cancel and reopen 422 are final copy (ADR0031 D5..D8, web/tests/maintenance-task-edit.test.tsx) | Executed in web/ (Vitest); passes |

## Web payment OR number, method and statement name cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
1.9.0 responses (web/tests/payment-or.test.tsx; TC-FR-003-WEB-01 and -02 in
web/tests/payment.test.tsx now choose a method). The screens use ADR0029 as
built in contract 1.9.0, migration 019 and the app rules; no contract change.
Screens were also checked against the real API on PostgreSQL 16 in the
critique loop. Observed output is in the
[payment OR evidence](evidence/2026-10-19-ui-payments-or/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-003-WEB-04 | FR-003 | the page checks the OR number with the contract pattern (empty allowed; 21 characters, a leading hyphen, a space, a slash or an underscore refused with plain copy), sends it trimmed in capitals with leading zeros kept, labels the six methods Cash, GCash, Maya, Bank transfer, Check, Other in contract order, reads null as Not recorded, and maps 409 DUPLICATE_RESOURCE on officialReceiptNumber to "That OR number is already used for this property.", 409 on transactionReference to the reference copy and 400 INVALID_INPUT paths to plain field copy | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-05 | FR-003 | Record payment turns the OR number to capitals as typed, refuses a malformed OR number or a missing method before sending, posts paymentMethod and the trimmed officialReceiptNumber with CSRF and an Idempotency-Key and leaves the number out when the field is empty; a 409 on the OR number lands on that field with the server reason, keeps every value, clears when the field is edited, and the corrected retry reuses the key | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-06 | FR-003 | a 400 on officialReceiptNumber or paymentMethod shows plain copy on the field, never the raw validation message; a refusal naming no payment field keeps the general notice; a 403 CSRF_TOKEN re-reads GET /v1/auth/me once and sends again with the new token and the same key | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-07 | FR-003 | the bill's payment list shows each payment's method and OR number and Not recorded for a payment recorded without them; the receipt prints the OR number with its title, the issuing property under the wordmark, the method and the tenant's name, and Not recorded for an older payment | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-08 | FR-003 | a tenant's Payments page lists its own payments newest first (time received, then time recorded) with the bill, the method, the OR number on file and Not recorded for an older payment, and links each receipt; one block per payment on a phone; an empty page invites the next step and a refusal shows as a notice (ADR0034) | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-09 | FR-003 | the tenant prints its own payment on A4 by default (80 mm on request), titled "Acknowledgement receipt" with the ADR0034 D7 notice "Acknowledgement of payment received. This is not a BIR official receipt or invoice." and "OR number on file" (Not recorded when none); another tenant's bill (server 404) and an unknown reference say not found with the way back to payments; staff print the same document from the bill, 80 mm by default (ADR0034 D7 to D9) | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-10 | FR-003 | the tenant nav has a Payments section, active on a receipt; staff navs have no /payments and keep payments on the bill (ADR0034) | Executed in web/ (Vitest); passes |
| TC-FR-005-WEB-04 | FR-005 | staff see the tenant's name and the property on the bill; a tenant sees the property of its own statement (GET /v1/statements/{id}) and not its own name repeated on screen; the printed statement shows Billed to and Property for the tenant and for staff | Executed in web/ (Vitest); passes |
| TC-FR-005-WEB-05 | FR-005 | the tenant's statement list names no property when every statement is at one property and names it under each statement when the stays span two | Executed in web/ (Vitest); passes |
| TC-FR-005-WEB-07 | FR-005 | the bill and statement pages list the property address and the space of the bill's own stay in words by grain (bed, room, whole unit) from the server's labels and codes; staff also see the code of the finest level, a tenant does not (ADR0033) | Executed in web/ (Vitest); passes |
| TC-FR-005-WEB-08 | FR-005 | the printed statement carries the address and the space for staff and tenant alike (ADR0033) | Executed in web/ (Vitest); passes |

## Web stays cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
1.17.0 responses (web/tests/stays.test.tsx). The screens use ADR0037 as built
in contract 1.17.0 and the app route; no contract change. Screens were also
checked against the real API on PostgreSQL 16 in the critique loop, with the
transfer pair posted through the route by web/e2e/seed-transfer.ts. Observed
output is in the [Stays screens evidence](evidence/2026-10-21-ui-stays/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-002-WEB-01 | FR-002 | /stays opens on Current and reads GET /v1/tenancies with status=active; Ended sends status=ended and All sends no status (never status=current); the list keeps the route's order, links each stay to /stays/:tenancyCode, puts the space leg in words by grain (bed, room, whole unit), shows the move-out, the expected move-out or Open, and a Status column (Current, Ended, Cancelled) on All only; the tab is read from the address (ADR0037 D2, D7) | Executed in web/ (Vitest); passes |
| TC-FR-002-WEB-02 | FR-002 | the property choice sends propertyCode with the status, the header names the property and the property column shows only when more than one property can appear; an empty page says when a stay is listed; the list has no write control (ADR0037 D1, D2) | Executed in web/ (Vitest); passes |
| TC-FR-002-WEB-03 | FR-002 | the stay page shows the Tenancy in words (tenant name with code, property, space, rate, move-in, move-out or expected move-out, agreed deposit, status) with a sentence from the stored dates, the stay's bills from GET /v1/bills?tenancyId and inspections from GET /v1/inspections?tenancyCode each linking to its page, the deposit link and the Transferred from or Transferred to link only when the server names one; a server 404 reads Stay not found with the way back and reads no bills or inspections; no write control (ADR0037 D4, D6) | Executed in web/ (Vitest); passes |
| TC-FR-002-WEB-04 | FR-002 | a tenant opening /stays or a stay page sees "not available", no Stays link, and nothing is read from /v1/tenancies (ADR0037 D1) | Executed in web/ (Vitest); passes |

## Web stay credit cases

The cases below run in web/ with Vitest and jsdom against stubbed contract
1.18.0 responses (web/tests/stays.test.tsx and web/tests/statement.test.tsx).
web/e2e/a11y.mjs (CI job web-a11y) also posts an overpayment on
BILL-TEN-1205-03 after its other scans and scans the stay page, the staff bill
and the tenant statement with the credit shown. Observed output and the
critique loop are in the
[stay credit evidence](evidence/2026-10-21-stay-credit/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-003-WEB-11 | FR-003 | the staff stay page shows the server's creditBalanceCentavos as "Unused credit" with what it means when above zero, and "None" (not a zero amount) at zero (ADR0038 D5) | Executed in web/ (Vitest); passes |
| TC-FR-003-WEB-12 | FR-003 | the statement view hides the unused credit at zero; above zero it shows the figure in its own region headed by an h2, outside the lines and totals table, with the total due unchanged, in the tenant's and the staff wording (ADR0038 D5) | Executed in web/ (Vitest); passes |

## Web accessibility cases

The cases below run in web/ with Vitest and jsdom (web/tests/a11y.test.tsx).
The live axe-core and keyboard scan (web/e2e/a11y.mjs, CI job web-a11y) runs
against the real API on PostgreSQL 16. The live nfr.md has no accessibility
requirement, so the cases trace to NFR-USE-001 and the design-language.md
quality floor. Observed output is in the
[UI accessibility evidence](evidence/2026-10-19-ui-a11y/README.md).

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-NFR-USE-001-WEB-02 | NFR-USE-001 | below 768px the bills page lists each bill as a block with its code whole and no table; at desktop width the table keeps bill and stay codes unbroken; the active status tab controls a real tab panel | Executed in web/ (Vitest); passes |
| TC-NFR-USE-001-WEB-03 | NFR-USE-001 | a dialog takes focus on open and returns it to the button that opened it; when that button is gone after the write, focus goes to the page content (#main) | Executed in web/ (Vitest); passes |
| TC-NFR-USE-001-WEB-04 | NFR-USE-001 | the open account menu leaves the page in the accessibility tree (no aria-hidden on the root) and stays inside its trigger's landmark | Executed in web/ (Vitest); passes |

## Frontend resilience regression (2026-11-11)

| Case ID | Parent | Assertion | State |
|---|---|---|---|
| TC-FR-003-WEB-13 | FR-003 | A successful payment invalidates cached stay credit, stay bills, filtered Stays, dashboard, refunds and tenant payments | Executed in web/ (Vitest); passes |
| TC-FR-018-WEB-06 | FR-018 | Long final bill and report codes preserve their full text and allow breaks after each hyphen | Executed in web/ (Vitest); passes |
| TC-NFR-USE-002-WEB-02 | NFR-USE-002 | A page render exception hides raw details, keeps staff navigation and permits navigation to Account; sign-in and print failures each retain one main landmark | Executed in web/ (Vitest); passes |

[Observed evidence](evidence/2026-11-11-web-resilience/README.md). These
regressions do not execute PostgreSQL or full UAT.

## Frontend usability follow-ups (2026-11-11)

| Case ID | Parent | Assertion | Execution |
|---|---|---|---|
| TC-FR-002-WEB-05 | FR-002 | A unit stay links by the public unit code | Vitest |
| TC-FR-003-WEB-14 | FR-003 | Sign in, warm the stay cache, pay, verify bill totals and refreshed stay credit; duplicate refusal preserves input and focuses its field | Chromium against disposable demo API/PG16 |
| TC-FR-005-WEB-09 | FR-005 | Outstanding-first ordering, tenant links, explicit past-due filters and compact phone bills | Vitest |
| TC-FR-005-WEB-10 | FR-005 | Due date hierarchy, closed technical references, staff record links and credit outside arithmetic | Vitest |
| TC-FR-012-WEB-07 | FR-012 | Code-on-blur, URL/back-forward synchronization without duplicate history entries, Clear filters and invalid drafts | Vitest |
| TC-FR-014-WEB-13 | FR-014 | Asset name before code, overdue-first order, days late and phone More menu | Vitest |
| TC-FR-016-WEB-04 | FR-016 | One zero-inspection message and latest-run net balance from server sums | Vitest |
| TC-NFR-USE-001-WEB-05 | NFR-USE-001 | Named, focusable table scroll areas | Vitest and axe-core |
| TC-NFR-USE-002-WEB-03 | NFR-USE-002 | First invalid field receives focus and an identical server refusal appears once | Vitest |

Existing TC-FR-018-WEB-02 also asserts the amount-bearing charge button.
[Evidence and observed verdicts](evidence/2026-11-11-web-usability/README.md)
record commands and limits. Automated checks do not constitute formal UAT.

# Lintel Test-case ID Mapping

Date: 2026-10-13. Status: test specifications, not executable application tests. Requirement-qualified IDs are chosen under SR-25; legacy aliases stay stable. See test-plan.md for assertions and uat-scripts.md for exact scenarios.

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
| TC-FR-008-CONTRACT-02 | TC-FR-008-02 in the contract source only | detects removal of session authentication | Authoring regression only |
| TC-FR-008-CONTRACT-03 | TC-FR-008-03 in the contract source only | detects changes to required authentication header definitions | Authoring regression only |
| TC-NFR-API-001-CONTRACT-04 | TC-NFR-API-001-04 in the contract source only | detects changed query and required path parameters | Authoring regression only |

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
| TC-FR-003-PG16-01 | FR-003 | seed replay changes no domain rows | Executed on isolated PG16; passes |
| TC-FR-003-PG16-02 | FR-003 | real bill lock blocks second payment writer | Executed on isolated PG16; passes |
| TC-FR-003-PG16-03 | FR-003 | app role can lock and pay but never change bill | Executed on isolated PG16; passes |
| TC-FR-004-PG16-01 | FR-004 | golden allocation and statement | Executed on isolated PG16; passes |
| TC-FR-004-PG16-02 | FR-004 | transaction failure leaves no partial money | Executed on isolated PG16; passes |
| TC-FR-004-PG16-03 | FR-004 | nan is not money | Executed on isolated PG16; passes |
| TC-FR-004-PG16-04 | FR-004 | posted cycle accepts no new unallocated charge | Executed on isolated PG16; passes |
| TC-FR-004-PG16-05 | FR-004 | posted charge cannot move to open cycle | Executed on isolated PG16; passes |
| TC-FR-005-PG16-01 | FR-005 | payment view avoids joined sum fanout | Executed on isolated PG16; passes |
| TC-FR-005-PG16-02 | FR-005 | posted regular rent accepts no new line | Executed on isolated PG16; passes |
| TC-FR-006-PG16-01 | FR-006 | named catalog and foreign key actions match | Executed on isolated PG16; passes |
| TC-FR-006-PG16-02 | FR-006 | money and history are append only | Executed on isolated PG16; passes |
| TC-FR-006-PG16-03 | FR-006 | explicit reverse chain on scratch only | Executed on isolated PG16; passes |
| TC-FR-007-PG16-01 | FR-007 | move out seed preserves regular and deposit credit | Executed on isolated PG16; passes |
| TC-FR-007-PG16-02 | FR-007 | restriction blocks assignment until audited clear | Executed on isolated PG16; passes |
| TC-FR-008-PG16-01 | FR-008 | three roles and real scope links only | Executed on isolated PG16; passes |
| TC-FR-008-PG16-02 | FR-008 | current staff grant is required | Executed on isolated PG16; passes |
| TC-FR-012-PG16-01 | FR-012 | baseline and inspection consistency | Executed on isolated PG16; passes |
| TC-FR-012-PG16-02 | FR-012 | incomplete move out checklist stays pending | Executed on isolated PG16; passes |
| TC-FR-014-PG16-01 | FR-014 | task rerun key and derived overdue | Executed on isolated PG16; passes |
| TC-FR-021-PG16-01 | FR-021 | unverified damage and duplicate share fail | Executed on isolated PG16; passes |
| TC-FR-024-PG16-01 | FR-024 | durable audit key arbitrates body facts | Executed on isolated PG16; passes |

The read-only verification set separately records Q1a/Q1b, A1/A2/A6, Q2/Q3/Q4b,
Q10 and task/count assertions, then Q4a/Q6-Q9/Q11 and deposit/current-occupancy
facts. Q5's blocking observation is native TC-FR-003-PG16-02. SQL results and
seed replay do not execute U-DUP-1/2, every billing method, API-AUTH-3,
HTTP-key replay, the scheduler, reminder delivery or any browser UAT case.

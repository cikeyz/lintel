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

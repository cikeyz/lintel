# Lintel Test Plan

Date: 2026-10-13. QA owner: Alfonso Paulo. Status: authored test specifications; G1 review pending. Application/database suites are not implemented or executed. The only executed checks in this authoring change are document/model/contract tooling checks indexed under evidence/.

## Basis and environments

Use PRD A1-A6, AC-D1..AC-D6, live FR/NFR/BR rows, use cases, schema rulings and the dedicated OpenAPI/Zod contract. Keep the frozen source aliases as trace labels; new case IDs embed the parent requirement. Tests come before the affected application/migration implementation. No database behavior test uses a mock or in-memory substitute: use a real clean PostgreSQL16 with a separate TEST_DATABASE_URL.

Layers: pure integer-centavo billing tests; Hono route tests with real PG16; psql acceptance/privilege/transaction tests; browser UAT and two complete rehearsals. Document-parser tests prove consistency only, not capacity, authorization or SQL enforcement. Node22 and Bun compatibility are verified when app code exists.

## Required acceptance and regression probes

| Parent / stable aliases | Exact check and expected observation | Execution gate |
|---|---|---|
| FR-004 / U-A1, Q1a | September1205 snapshot: six occupants, master4/4, BR2/BR3 each1/1; core totals1100/1400/500; three-charge sum6300 and five-charge sum9000 | G2-G3 |
| FR-005 / U-A2 | Five nonzero stored lines4000+500+600+200+250; display-only previous0; statement5550; rule/inputs reproduce every utility line | G2-G3 |
| FR-003 / U-DUP-1/2, Q3 | Sequential and concurrent regular reruns have unchanged bill/item/allocation counts; final identity includes kind; duplicate groups zero | G2-G3 |
| FR-001/002 / CAP-1, OVL-1, API-CAP-1..3, API-OVL-1/2, Q1b/Q4b | Capacity/full/restricted/same-bed and cross-level overlap reject atomically; last-slot concurrent writers give one success/one409; failed transfer leaves old stay open | G2-G3 |
| FR-004 / U-REM-1..3, U-TIE | 100000c/3 =>33334/33333/33333;120500c/6=>20084 twice/20083 four times;10000c weights1:2=>3333/6667; input reordering is identical | G3 |
| FR-004 / U-ZVAR-1, Q2 | Inject one centavo after allocation: full rollback including audit/outbox, cycle open, zero partial rows. Every charge mismatch query returns zero after successful post | G2-G3 |
| FR-004 / U-SCOPE-1, U-VAC-1/2, U-MID-1/2, U-FIX-1..3 | Room scope never leaks; positive vacant/restricted denominator fails closed; no-charge vacancy writes no money.45000c weights30:15=>30000/15000; fixed25000+35000 on60000 succeeds,20000+30000 fails;60+40percent succeeds,60+30 fails | G3 |
| FR-004 / API-IND-1 | Individual90000c targets its persisted in-scope tenancy: exactly one90000c allocation. Missing/wrong-unit target rejects; a restart still reproduces recipient and full sum | G3 |
| FR-003 / Q5, API-CC-1 | SessionB demonstrably waits on sessionA's bill lock;3000 then2550 recorded;5550 paid/balance0. Rollback variant leaves only committed payment | G3 |
| FR-007/012/018..023 / MO-1/2, API-MO-1..3, RES-1/2, Q6-Q9 | Actual close inserts unique inspection and final header alongside regular5550. Performed baseline/inspection plus tenant-caused report posts one1500 damage line; hold4000/apply1500/refund2500; no duplicate payment. Restrict/clear have ordered append-only history/audit. Bad refs/classification have zero partial rows | G2-G3 |
| FR-008 / API-AUTH-3, SEC-ROLE-MATRIX | For each of three roles: in-scope allowed, cross-scope404/no fields, capability escalation403, invalid auth401; direct SQL proves zero out-of-scope changes. Tenant may file own reports only; secondary IDs and private refs are tested | G3-G4 |
| FR-024 / API-IDEM-KEY-1/2/RACE | Same key/body after process restart returns original minimal result200 and unchanged domain counts; changed body422 KEY_REUSE; concurrent same-key race commits once; revocation/out-of-scope is rechecked before replay | G3 |
| FR-010/011/012 / DC-UNIT-02..04 | All five stages/four classifications persist; no baseline=>undetermined; existing_damage requires matching real baseline FK; closure without repair requires recorded authorized resolution; tenant cannot verify | G3 |
| FR-009/015/016 / DC-UNIT-01, REPORT-HISTORY-1 | Baseline/repair history survives asset retirement and later observations. No hard delete; derived report view uses actual source IDs | G3 |
| FR-013 / DC-UNIT-05, Q10 | Same asset/category count2 within six months has no flag;3 has flag; boundary and unrelated-category cases do not alter threshold | G3 |
| FR-014 / DC-UNIT-06, Q11 | Scheduler rerun creates one task per schedule/due date; done state/time retained; overdue derived only for pending past due | G3 |
| FR-025 / REMINDER-DEDUP-1, UAT-09 | Same cycle/tenancy/date queues one event_key; worker retry/dead-letter transitions recorded; test sink sends no real email/message | G3 |
| FR-006/008 / AUDIT-PRIVILEGE-1 | App-role UPDATE/DELETE on audit/history fails and TRUNCATE is denied; redaction excludes credential/token/full PII bodies; error response has no SQL | G2-G3 |

NFR rows in nfr.md add session/cookie/CSRF/lockout/rate/header, performance-target, privacy and runtime requirements by stable ID. Their verification methods are executable acceptance specifications for the implementation task, not a claim that a suite exists now. API-RL-1 uses the user-route buckets; API-AUTH-1/2, API-IDEM-1/2 and service stale-sequence tests retire.

## Execution, evidence and severity

The implemented test function name embeds its parent FR/NFR and maps the legacy alias in the case manifest. One assertion backs each claim. Every run captures base/head commit, command, runtime/PG version, synthetic fixture/as-of clock, before/after counts, exact output, exit status and limitations. Save both sessions for races and injected-failure locations for rollback tests. A screenshot alone is insufficient.

S1: wrong money, data loss, scope leak, missing auth. S2: acceptance failure, contract drift or incomplete rollback. S3: off-script degradation with owner/impact; S4: cosmetic. No G4 exit with open S1/S2. A closed defect has the failing check rerun and the relevant acceptance SQL. Post-freeze changes invalidate affected evidence; rerun before declaring done.

G2 requires clean apply/seed/verify plus reverse-chain rehearsal and contract freeze; G3 requires actual route/flow coverage and triage; G4 requires two consecutive complete clean rehearsals, exact A1-A6/care behavior and network-off/local-restore proof. No gate is waived because a document or tool test passes.

Sources: [PRD](../01-requirements/prd.md), [RTM](../01-requirements/rtm.md), [NFR](../01-requirements/nfr.md), [rulings](../02-data/schema-rulings.md), frozen 15-Testing-Plan.md and C02 section6. See [UAT scripts](uat-scripts.md), [case-ID mapping](test-cases.md) and [evidence convention](evidence/README.md).

## Observed database subset

The proposed PG16 foundation supplies 28 native tests and read-only fixture
assertions in db/verify. Their IDs and limits are in test-cases.md, with raw
[evidence](evidence/2026-10-13-pg16-foundation/README.md). Q5 and the last-room-slot
race observe real blocking sessions. Q4a retains two stays, one open. Q11 checks
care FK integrity; FR-014 task uniqueness/overdue has a separate assertion.
All 30 table-row fingerprints remain unchanged on seed replay after transfer.

These observations do not execute the existing API/UAT cases. The integer
allocation engine (all methods, remainder/vacancy/mid-cycle), Hono scope/auth,
HTTP-key replay, scheduler, outbox worker and full audit redaction remain G3
work. Formal G1/G2 freeze is not substituted by scratch SQL results.

# 14 - NFR Specification - Merged RENTRACK + DORMCARE (Blueprint V2)

Status: DRAFT for review (V2 blueprint). Date: 2026-10-02. Writer: documentation-architecture swarm, NFR writer.
Write scope: this file only. All sources were read-only.
Role: work-package spec for the Non-functional requirements section of the merged Q1 PRD + SRS-lite (MP:86; WP04:230 item 8). It fixes the NFR register, measurable targets, verification methods, the testability verdict per NFR, and the survival map of RENTRACK's existing NFR bullets. It supersedes the NFR candidate table in WP04:255-267 by resolving its TBD placeholders with concrete, right-sized targets.

## 0. Conventions

Citation short names (all paths relative to `D:\OneDrive\Documents\University\4th-Year\1st-Sem`):

- `01-PRD` = DBMS/Project/01-RENTRACK-Group4/01-PRD.md
- `02-Arch` = DBMS/Project/01-RENTRACK-Group4/02-Architecture.md
- `05-API` = DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md
- `09-DD` = DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md
- `10-Spec` = DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md
- `13-Sec` = DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md
- `14-FE` = DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md
- `15-QA` = DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md
- `16-Ops` = DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md
- `17-Sched` = DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md
- `Concept` = DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md
- `MP` = .commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md
- `WP04` = .commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md
- `WP08` = .commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/08-wp-arch-security.md

Marker legend, applied inline:

- `[S]` sourced statement; the citation supports it.
- `[D]` authored draft target or wording. Used where no source states the number; requires team ratification at G1 (see OQ-N1).
- `[I]` inference or explicit V2 reclassification, reasoned from cited sources.

ID scheme: `NFR-<FAMILY>-NNN`, matching MP:211 and WP04:74. Families used here: COR, IDEM, TX, CONC, AVAIL, PERF, SEC, PRIV, MAIN, USE, A11Y, COMP, INT. WP04:74 proposed COR, IDEM, INT, SEC, PRIV, USE, PERF, AVAIL, MAIN; this spec adds TX, CONC, A11Y, COMP [D] because transactional integrity, concurrency, accessibility and browser targets are named qualities of the merged scope. Family additions freeze with the Q1 pass at G1.

Testability verdicts (the "Timeline" column):

- `G1` = verifiable at the docs/scope freeze (MP:238-241).
- `G2` = verifiable at the data/contract freeze (MP:244-247).
- `G3` = verifiable in the test/UAT window with the existing suites (MP:253-255; 15-QA:29 exit criteria).
- `G4` = verifiable only under rehearsal/demo conditions (15-QA:23; 17-Sched:23).
- `Aspirational` = kept for real deployment or future work; cannot be verified before the class defense and must not block G4.

Course timeline: no calendar deadline is on file (17-Sched:1). "Course timeline" here means the phase gates G1-G4 (MP:238-255) and P0-P6 (17-Sched:11-23), not dates.

## 1. Document scope: what the NFR document must and must not be

The merged NFR section must, for every NFR:

1. state a measurable target or an exact predicate (numbers where a quality has a number, "zero rows" style predicates otherwise);
2. name a verification method that can actually run in this course;
3. carry a testability verdict with the gate where it lands;
4. cite a source line, or carry a `[D]` marker.

It must not contain: uptime SLAs, p95/p99 latency SLOs, RTO/RPO targets, auto-scaling or HA requirements, load-test targets, or monitoring/alerting promises beyond the outbox dead-letter log. The prototype runs on demand for a class demo; availability here means demo continuity (3.5), not a service contract. Section 6 lists the exclusions so nobody re-litigates them.

## 2. Governing stance: correctness over performance

`01-PRD:37` states "Correctness over speed. Billing batch is one ACID unit". V2 keeps this as the top rule of the register, not as a tunable trade-off: where a performance target conflicts with exactness (for example an optimization that skips the zero-variance guard or merges a transaction), the exactness NFR wins and the performance row is reported as missed, not met. Every number in 3.6 is a rehearsal measurement on the demo machine, not a service commitment [I]. The golden money numbers and the A1-A6 acceptance set (01-PRD:48-53) are correctness gates; timing never substitutes for them.

## 3. NFR register

### 3.1 Correctness and money exactness - NFR-COR

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-COR-001 | Money is integer centavos in application code and `NUMERIC(12,2)` in PostgreSQL; no floating-point arithmetic in billing or balances; maximum representable amount 9,999,999,999.99; the float counterexample 333.33 x 3 = 999.99 must fail exactness. (15-QA:7; 09-DD:5,15) | Read billing-core money paths; run U-REM-1 (float must fail); inspect DB column types; grep for float operations in money code. | G3 |
| NFR-COR-002 | Per-charge allocation exactness: `SUM(allocation.amount) = charge.amount` for every charge, zero mismatch rows, including zero unallocated charges; Largest Remainder with tenancy_id ASC tiebreak; 1205.00/6 yields two rows at 200.84 and four at 200.83; 1000.00/3 yields 333.34, 333.33, 333.33. (01-PRD:38; 15-QA:7,11; 09-DD:15) | U-ZVAR-1 (patched +1 centavo over-allocation: guard fires, ROLLBACK, zero rows on both sides), U-REM-1..3, U-TIE; then psql Q2 expects 0 mismatch rows. | G2-G3 |
| NFR-COR-003 | Golden acceptance numbers reproduce exactly: Unit 1205 split 1100.00 / 1400.00 / 500.00; master statement 5550.00 = 4000 + 500 + 600 + 200 + 250 + 0 with a stored rule and inputs snapshot on every line; contract fixture `1205-split.json` byte-identical on both sides. (01-PRD:48-49; 15-QA:11; 10-Spec:49; MP:32) | U-A1, U-A2, psql Q1a, fixture diff; read the statement render line by line. | G2 |
| NFR-COR-004 | Balances and statuses are always derived by SUM over bills and payments, never stored or typed; paid, partial, unpaid and overdue are computed on read, including the exact due-date boundary instant. (01-PRD:30; 09-DD:19) | Schema review (no balance column on bill or tenancy); U-STATE-1 boundary test; Q5 reconciliation (bill 5550.00 paid, balance 0.00, status paid). | G3 |

### 3.2 Idempotency - NFR-IDEM

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-IDEM-001 | Double billing run yields zero duplicates: running the same cycle with the same Idempotency-Key leaves bill, bill_item and utility_allocation counts unchanged; each duplicate item reports DUPLICATE_IGNORED; exactly one bill per (cycle, tenancy). (01-PRD:39,50; 15-QA:11) | U-DUP-1 count before/after; psql Q3 duplicate groups expect 0 rows; A3 evidence captured. | G3 |
| NFR-IDEM-002 | Every mutation (billing run, assign/transfer/close, payment, all inbound events) requires an Idempotency-Key; same key + same body replays the original result (HTTP 200, DUPLICATE_IGNORED); same key + different body returns 422 KEY_REUSE; a retried inbound event returns the stored original and performs zero new writes. (10-Spec:45; 05-API:24) | API-IDEM-1/2, API-MO-1; row-count probe on replay; contract tests. | G3 |
| NFR-IDEM-003 | Database uniqueness is the last line of defense: UQ bill(cycle_id, tenancy_id), UQ utility_allocation(charge_id, tenancy_id), UQ bill_item(bill_id, item_key), UQ billing_cycle.run_idempotency_key, PK inbox.event_id, UQ payment.transaction_reference, UQ outbox.event_key; a concurrent duplicate race leaves one committed writer and one dedup response, never a partial bill. (09-DD:25,150,152) | Migration inspection; U-DUP-2 concurrent race test; Q3 zero groups. | G2-G3 |

### 3.3 Transactional integrity - NFR-TX

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-TX-001 | The billing run is one ACID unit: exactly one BEGIN/COMMIT; bill + bill items + allocations + outbox rows + audit row commit together; any validation failure or zero-variance trip rolls back all of them, leaving zero rows written on either side of the check. (01-PRD:37; 15-QA:7,11; 13-Sec:53) | U-ZVAR-1 row counts both sides; rollback case in the API suite; code review for a single transaction boundary. | G3 |
| NFR-TX-002 | Each DORMCARE ingest is one transaction: domain mutation + inbox record + audit commit together; validation failure = full ROLLBACK with zero domain rows and zero audit rows; the inbox write-on-refusal row is the only allowed write on a rejected event. (05-API:26; 09-DD:160; 15-QA:15) | API-MO-3 (bad ids: 4xx, zero rows, zero audit), API-RES-3; direct row counts. | G3 |
| NFR-TX-003 | Payment transaction: BEGIN, SELECT bill FOR UPDATE, INSERT payment + audit, COMMIT; on failure either one payment or none, balance unchanged; transfer is one transaction that closes the old row before opening the new one. (09-DD:98; 02-Arch:29; 15-QA:15) | Q5 rollback variant; API-TRF-1/2; API-CC-1. | G3 |
| NFR-TX-004 | No database transaction is ever held across an HTTP call: outbound sends happen outside the transaction (outbox), inbound verification completes before the ingest transaction opens. (13-Sec:53; 16-Ops:31; 02-Arch:28) | Code review of billing, worker and ingest paths; worker sends only after commit. | G3 |

### 3.4 Concurrency - NFR-CONC

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-CONC-001 | Concurrent payments against one bill serialize via SELECT FOR UPDATE: the second session blocks until the first commits; both payments are recorded; `SUM(payments)` matches the bill and the derived status is correct; no lost update. (15-QA:19; 09-DD:98) | Q5 two-session psql probe with pg_locks showing B waited; reconcile 5550.00 paid, balance 0.00. | G3 |
| NFR-CONC-002 | Overlapping stays for the same bed are impossible: EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE bed_space_id IS NOT NULL; a violation returns 409 OVERLAP_REJECTED with no partial rows; transfers close before insert in one transaction so sequential and concurrent cases never self-trip. (09-DD:53; 15-QA:15,19) | API-OVL-1/2; Q4b overlap self-join expects 0 rows; P1 exit check on an empty PG16. | G2-G3 |
| NFR-CONC-003 | Last-slot capacity race: two concurrent assignments to the last slot produce exactly one 201 and one 409; the capacity check runs inside the booking transaction; no cycle ends over capacity. (15-QA:15,19) | API-CAP-3; Q1b over-capacity HAVING expects 0 rows. | G3 |
| NFR-CONC-004 | Billing run locks the cycle row (scope join + FOR UPDATE) before snapshotting actives; concurrent runs on one cycle serialize; duplicate runs stay dedup-safe. (13-Sec:31; 02-Arch:28; 15-QA:11) | U-DUP-2 concurrent race; review of the canonical predicate; the billing-runs 5/min limit keeps practice serialized. | G3 |

Booking lock order (capacity vs restriction predicates) is still an open question (09-DD:168, OQ8); see OQ-N8.

### 3.5 Availability and offline demo - NFR-AVAIL

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-AVAIL-001 | Offline-capable demo: the built static dist runs with no network and a frozen fixture reproducing A1/A2 exactly (1100/1400/500, 5550); fixture mode triggers when GET /v1/health fails twice or ?fixture=1, shows the OFFLINE FIXTURE MODE banner, and disables writes. (01-PRD:40; 14-FE:41) | Network-off drill; fixture-parity build check (fixture totals vs seed SQL, mismatch fails); screenshots. | G4 |
| NFR-AVAIL-002 | Local PostgreSQL 16 fallback: identical seed and unchanged demo script; switching to localhost needs only a VITE_API_BASE_URL change; ports are never re-assigned on defense day (PG 5432, api 3000, preview 4173). (16-Ops:43,47) | L5 network-off drill; two consecutive full rehearsals with no manual DB fixes. | G4 |
| NFR-AVAIL-003 | Neon demo face stays warm: at T-5 min, GET /v1/health plus one occupancy read complete under 500 ms; a 60 s ping loop runs until demo start; batch, seeds and verify use the direct string, demo traffic uses pooled. (16-Ops:39) | Timed warm read with recorded duration; pre-defense checklist item. | G4 |
| NFR-AVAIL-004 | Backup and restore: pg_dump -Fc within 1 hour before defense (no dump, no demo), maximum 3 dumps in a gitignored backups/ folder; an L1 restore re-verifies the money gate in under 2 minutes (zero mismatch rows, 1205 numbers exact). (16-Ops:35,47) | Dump file listing plus restore drill with post-restore gate output. | G4 |
| NFR-AVAIL-005 | The demo never blocks on the peer or the network: DORMCARE stub with pre-staged run-2 events; worker stopped during scripted runs except the one live retry line; reconcile check before new assignment. (16-Ops:31; 17-Sched:31,35; 05-API:27) | Group-5-unreachable rehearsal; worker status shows 0 unsent pre-defense; inbox page shows event states. | G4 |

No uptime percentage is specified; see section 6. V2 reclassifies the warm-compute rule (which WP04:267 called "demo ops, not an NFR") as NFR-AVAIL-003 [I]: for this prototype, availability is demo continuity, and this rule is measurable.

### 3.6 Performance - NFR-PERF

No source states a latency or throughput target (WP04:266); every number below is `[D]` authored to be testable in class, and ratification is OQ-N1. All measurements are warm runs on the defense laptop with the defense runtime (node 22 per 16-Ops:23).

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-PERF-001 `[D]` | Billing run for seed_unit1205 completes within 5 s wall clock from request to 201 on the defense laptop (node 22, local PG16, warm), for the full 1205 seed. | Stopwatch or server duration log during rehearsal M-4; timing recorded in the evidence pack (15-QA:23 requires timings logged). | G4 |
| NFR-PERF-002 `[D]` | The acceptance SQL suite (Q1-Q6) completes within 15 s for the full seed set on local PG16; `db:verify` runs as one green command pre-defense. | Timed `db:verify` run with raw Q1-Q6 output saved (16-Ops:27; 15-QA:19). | G3-G4 |
| NFR-PERF-003 | Demo pacing: the 60-second defense script is delivered in 55-65 s; two full rehearsals complete under 10 minutes combined. (17-Sched:23) | Stopwatch during the two P6 rehearsals; drivers and timings logged. | G4 |
| NFR-PERF-004 | Aspirational: beyond the course, the same billing run target holds at 10x seed (about 60 tenancies) and with 25 concurrent sessions; no load test is run in this course. | Not verified in the course; would require the deliberately skipped load test (MP:154-155). | Aspirational |

Miss on NFR-PERF-001 or 002 is a performance defect, never an A1-A6 exactness failure; the run output stays correct.

### 3.7 Security - NFR-SEC

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-SEC-001 | Passwords use argon2id PHC v19, m=65536 KiB, t=3, p=1, salt 16 B, tag 32 B; benchmark median 150-600 ms on the slowest team machine under Node 22; over 600 ms step down the published ladder, under 100 ms raise t; rehash on login when params differ; policy 12-128 characters, any characters, no composition or expiry rules, reject password equal to email and reject the top-10k breached list offline; maximum 2 in-flight hashes. (13-Sec:11) | Benchmark script output captured on the slowest machine; tests for policy and rehash path. | G3 |
| NFR-SEC-002 | Sessions: raw token `rt_s_` + base64url(32 B) returned once, sha256 stored only; idle 30 min sliding, absolute 8 h, maximum 5 live per user; rotation on carried-cookie login and role/scope change; 60 s grace; single 401 SESSION_INVALID on any failure; cleanup worker every 5 min, batch 500; cookie `__Host-rt_session` in production (HttpOnly, Secure, SameSite=Strict); CSRF token double-submit on unsafe methods with exact-Origin check. (13-Sec:17-21,63) | Session lifecycle tests; cleanup audit count; cookie attribute assertions; CSRF 403 tests. | G3 |
| NFR-SEC-003 | Authorization: every scoped read/write applies the per-property predicate (or self-tenant for tenants) inside the same SQL statement as the operation, no check-then-use and no post-load filter; out-of-scope existing object = 404 with no field values; wrong capability = 403; tenant sees own statements only; last active admin demote/disable = 409. (13-Sec:23-31) | 4-case-per-role matrix (in-scope allow, cross-scope deny, escalation deny, auth-state deny) via HTTP plus a direct-SQL probe proving zero out-of-scope rows changed; re-run after any scope or route change. | G3, regression at G4 |
| NFR-SEC-004 | Service auth: HMAC-SHA256 over the LF-joined canonical string (kid, service, timestamp, nonce, METHOD, path?query, sha256Hex(rawBody)); reject clock skew over 300 s with TIMESTAMP_SKEW, reused nonce with REPLAY_DETECTED, bad signature with SIGNATURE_INVALID, unknown kid 401; constant-time compare; raw-body verify before parse; 256 KiB cap; default-deny scope map (`dormcare:charges:write`, `rentrack:restriction:write`). (13-Sec:35-37; 05-API:23) | API-AUTH-1 (missing or wrong signature 401; skew over 5 min 401 even with a valid scope), API-AUTH-2 (scope cross-denial 403), boundary test at exactly 300 s. | G3 |
| NFR-SEC-005 | Rate limits (register of record 13-Sec:47): login 5/15 min per email plus 20/15 min per IP with lockout doubling to 30 min; statements 60/min; billing runs 5/min; payments and tenancy writes 30/min; rules 30/min; users and grants 20/min; audit 30/min; inbound service 120/min; all-routes IP 600/min; every exceed = 429 + Retry-After; never disabled for demo; login counters restart-safe. (13-Sec:47) | API-RL-1 burst then window-reset tests (no state change on 429; 2xx restored after the window). | G3 |
| NFR-SEC-006 | Browser hardening: CSP default-src self with no unsafe-inline; script, style, font, img and connect restricted per 13-Sec:67; nosniff; Referrer no-referrer; COOP same-origin; X-Frame DENY; Cache-Control no-store on /v1; no CORS wildcard; SPA same-origin with the API in production; React escaping plus lint ban on dangerouslySetInnerHTML and innerHTML; CSV export prefixes equals, plus, minus and at-sign; no GET mutates. (13-Sec:63-67) | Response header assertions in the API test client; lint rule present and passing; CSV injection test row. | G3 |
| NFR-SEC-007 | Audit log is append-only and complete: app role INSERT + SELECT only; BEFORE UPDATE/DELETE trigger raises; TRUNCATE revoked; logged classes cover auth, users/grants, inventory, tenancy, billing runs, payments, service events and ops; before/after redacted (no hashes, tokens, signatures, full bodies); reads admin-only; every mutation commits its audit row in the same transaction. (13-Sec:51-55) | Direct-SQL UPDATE attempt raises; Q6 audit order check; trigger and redaction exercised in the matrix; billing and payment tx coupling reviewed. | G2-G3 |
| NFR-SEC-008 | Secrets never move: no secret in git, code, migrations, audit rows, logs, docs or transcripts; .env gitignored, .env.example placeholders only; the web bundle carries VITE_* values only; logger redacts Authorization, Cookie and X-RT-Signature; one 2-slot kid rotation drill executed. (13-Sec:57-59,39; 16-Ops:19) | One-time key grep over the repo; logger redaction test; rotation drill steps observed; bundle inspection for secrets. | G4 |

Rate-limit conflict: 10-Spec:11 lists different numbers (login 10/min per IP, ingest 60/min, statements 120/min). This spec adopts 13-Sec:47 (the PIN document); OQ-N2 tracks the fix.

### 3.8 Privacy - NFR-PRIV (A3 reference, no duplication)

The detail lives in the A3 artifact `docs/03-architecture/security-privacy.md` (spec in WP08 section 3.4). This register states only the measurable NFR-level obligations and points at A3 for inventory rows, retention periods and playbook steps.

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-PRIV-001 | A personal data inventory exists before any build step touches personal data: one row per element covering tenant contacts, user credential fields, session records, money tied to a tenant, damage photos and evidence IDs, and audit rows, each with storage location, purpose and lawful basis; fixtures use seed codes only (for example TEN-1205-03), never real personal data. (MP:118; WP08:470-481; 13-Sec:3) | A3 inventory read and checked against WP08 section 3.4; fixture scan for real-looking personal data. | G1 |
| NFR-PRIV-002 | Retention and disposal follow the A3 retention table: history and audit append-only (no deletes), users never deleted, session cleanup every 5 min, nonce prune older than 10 min, backups maximum 3 and removed after grades post; the ip_hash retention period is an open gap that must be closed at G1. (WP08:484-494) | A3 retention table present with a disposal action per element; cleanup audit counts observed; backups listing. | G1-G2 |
| NFR-PRIV-003 | Breach basics: the A3 leak playbook exists (HMAC key rotation and peer switch; user credential reset plus revoke all sessions; audit exposure-window query and report); any credential pasted into a chat or transcript is burned and rotated before demo. Statutory notification timing and recipients stay marked "to verify at build" and are aspirational for the course. (13-Sec:59; WP08:496-500) | Playbook read-through once; burn rule confirmed; statutory details flagged, never asserted as legal fact. | G2 for the playbook; Aspirational for statutory notification |
| NFR-PRIV-004 | Minimum necessary cross-system data: events carry only tenancyId, tenantId, unitCode, roomCode and spaceCode, plus evidenceIds on verified charges; never full tenant PII, never internal PKs; no shared tables at any layer. (WP08:508; 05-API:13,17; MP:31) | Contract review of all 4 event schemas against the payload lists; schema name inspection. | G2 |

### 3.9 Maintainability - NFR-MAIN

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-MAIN-001 | One writer per folder at a time: 01-db/ and 05-seeds/ Alferez; 02-contracts/ Ortiz; 03-api/ Patanao; 04-web/ Paulo; handoff between sessions; no two writers in one folder concurrently; PR plus 1 reviewer minimum, cross-subgroup for integration code. (17-Sched:7; MP:222,268) | Git history review at each gate; PR list; CODEOWNERS file present. | Continuous, checked G2 and G4 |
| NFR-MAIN-002 | Migration discipline: migrations 001-006 apply and reset-reapply clean on an empty PG16; any schema change after G3 requires a new migration plus a full test re-run; migrations run on the direct connection string only, never pooled; LF enforced via .gitattributes (CRLF breaks Drizzle checksums). (17-Sched:13,23; 16-Ops:15,19,43) | Clean-DB migrate, reset and re-apply evidence; checksum check; command log. | G2-G3 |
| NFR-MAIN-003 | Dual-runtime: every 03-api and billing-core file runs under both bun and node >= 22; no bun:* imports, Bun.* APIs or bun:test in shipped code; rg gate clean on every merge; frozen lockfile install; submit and defense run on node 22. (16-Ops:23; 17-Sched:17) | P6 both-runtimes matrix; rg command output; `node ./dist/index.js` health smoke returns 200. | G4 |
| NFR-MAIN-004 | Naming and versioning discipline: names follow 02-Arch, 03-Data-Model and 04-Billing-Math; the contract is additive-only inside /v1 and a breaking change moves to /v2; doc updates land in the same commit as the change; every scope, contract or stack change gets a dated decision line. (15-QA:7; 10-Spec:7; 17-Sched:1) | Contract diff review; commit inspection; decisions log read. | Continuous, checked G2 |
| NFR-MAIN-005 | Reproducible setup: fixed ports (PG 5432, api 3000, preview 4173); fixed seed order (001-006, then seed_unit1205, then seed_demo_sec13); one documented defense serve chain; no global installs on the defense machine; node_modules/, dist/, backups/ and .env excluded from sync. (16-Ops:15,27,43) | Fresh-machine rehearsal before defense; checklist items all green. | G4 |

### 3.10 Usability - NFR-USE

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-USE-001 `[D]` | The 12 SPA pages (login, dashboard, occupancy, spaces, tenancy, billing, statement detail, payments, history, inbox, audit, users; list at 14-FE:11, count at 14-FE:49) each render usable content within 2.5 s of navigation on the demo laptop, warm, and each shows loading and disabled states for slow mutations. | Stopwatch walkthrough on M-2/M-3; all 12 pages opened; timings noted. | G4 |
| NFR-USE-002 | Error clarity: every 409/422 shows the server reason verbatim plus a fix action; 401 routes to /login; 403 routes to an out-of-scope page; no stack traces or raw SQL are ever shown; forms preserve entered values after a 409. (14-FE:33,49; 10-Spec:37) | UAT scripts walking each error class (CAPACITY, OVERLAP, RESTRICTED, STALE, KEY_REUSE); screenshots. | G4 |
| NFR-USE-003 | Print statement: ?print=1 hides navigation and chrome; 11 pt black-on-white; 1 px black table borders; thead repeats; rows do not break; header carries property, tenant, cycle, statement number and generated-at; trace box and footer carry previous balance, total due in words, payment instructions, the SUM-derived note and the evidence reference; one statement per print; screen and print totals are verified equal pre-defense; when `SUM(lines) != total` the page renders MISMATCH-do-not-print instead of printing. (14-FE:45) | A2 print sheet produced in rehearsal; screen and print totals compared and recorded; mismatch path exercised once. | G4 |
| NFR-USE-004 | Tenant experience is statements-only: the tenant navigation collapses to own statements and no mutating controls render for the tenant role; landlord and admin see the operational pages. (14-FE:7,11; 01-PRD:13) | Role walkthrough with a tenant session; no write affordance found; server-side enforcement checked separately by NFR-SEC-003. | G4 |

### 3.11 Accessibility - NFR-A11Y

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-A11Y-001 | Status is never conveyed by color alone: every status chip carries a text label paired with its color token (AVAILABLE, paid, APPLIED, SENT, ACKED, PENDING, partial, overdue, RESTRICTED, DUPLICATE_IGNORED, and so on). (14-FE:37) | Manual scan of every status render site; screenshot check; token list review. | G4 |
| NFR-A11Y-002 `[D]` | Accessibility basics on the three critical flows (login, billing run, statement print): full keyboard operability, visible 2 px focus ring, semantic table headers on grid and statement, per-route page title, readable print at 11 pt, no hover-only affordances. | Manual keyboard pass plus tab-order check on the three flows; table markup review. Focus-ring value sourced (14-FE:37); the rest is authored. | G4 |
| NFR-A11Y-003 | Aspirational: full WCAG 2.1 AA conformance and a formal audit are not in the course; if time remains after G3, spot-check contrast (body text at least 4.5:1) on the statement and occupancy grid. | Only if run: contrast spot check recorded; otherwise recorded as not tested. No accessibility spec exists in the sources. | Aspirational |

### 3.12 Browser and display compatibility - NFR-COMP

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-COMP-001 `[D]` | Browser targets: latest stable Edge and Chrome on the Windows defense laptop (primary), latest Firefox on one teammate machine (secondary); Safari, iOS browsers and IE are out of scope; the build targets modern evergreen browsers, with no polyfill commitment. | M-1 pre-flight smoke of the three critical flows on the primary browser; one Firefox spot check; browser versions recorded in the rehearsal log. | G4 |
| NFR-COMP-002 `[D]` | Display targets: the demo works on a 1280x720 projector minimum; core tables do not scroll horizontally at 1280 px wide; print fits A4 and Letter with one statement per page. | Rehearsal resize check at 1280x720; print preview at A4 and Letter. Print basis 14-FE:45; viewport numbers authored. | G4 |

### 3.13 Integration reliability - NFR-INT

| ID | Statement (numbers) | Verification method | Timeline |
|---|---|---|---|
| NFR-INT-001 | The integration contract is frozen and versioned: all paths under /v1; additive-only changes; OpenAPI YAML as human authority plus Zod as runtime mirror with a drift check; code imports generated types only; a breaking change moves to /v2 with old /v1 read-only for one defense cycle. (10-Spec:7; 05-API:7) | Contract lint; Zod drift check; review at the G2 freeze. | G2 |
| NFR-INT-002 | Ordering: last_seq per space_ref is monotonic and never moves backward; incoming seq <= stored or occurredAt older than stored returns 409 STALE_REJECTED with zero writes; clearance requires a strictly greater seq. (05-API:25; 09-DD:152,154) | API-RES-3, API-IDEM-2; Q3; state-unchanged row counts. | G3 |
| NFR-INT-003 | Delivery reliability: outbox rows retry the same event_key with backoff 5 s, 30 s, 2 min, 10 min, 30 min, 1 h, 2 h, 4 h plus 10 percent jitter, maximum 8 attempts then dead plus an alert log; worker shows 0 unsent before defense; reconcile checks DORMCARE space status before a new assignment and nightly. (16-Ops:31; 09-DD:150; 05-API:27) | Worker drain and status output; pre-staged retry line in the demo; reconcile trigger on the inbox page. | G4 |
| NFR-INT-004 | Error semantics: stable string codes; one ErrorEnvelope shape on every failure; 200 on dedup replay and never 201 on dedup; no 200 carrying a newly created resource; the retryable flag is correct. (10-Spec:37) | API suite error-path assertions; contract tests against the stub. | G3 |

Boundary note: whether the guards are FR-024, NFR-INT, or both is open (WP04:467, RQ-10). This spec asserts only the non-functional reliability properties; the exact payload and protocol semantics stay in the frozen contract.

## 4. Survival map: existing 01-PRD NFRs to merged IDs

Every NFR bullet in `01-PRD.md` section 5 (lines 36-40) survives. None are dropped.

| 01-PRD line | Original bullet (condensed) | Verdict | Merged IDs | Notes |
|---|---|---|---|---|
| 01-PRD:37 | Correctness over speed; billing batch is one ACID unit (BEGIN/COMMIT/ROLLBACK) | Survives, expanded | Stance (section 2) + NFR-TX-001, NFR-TX-003; new siblings NFR-TX-002, NFR-TX-004 | The ACID law is kept verbatim; ingest and payment/transfer atomicity are formalized from 05-API:26 and 09-DD:98. |
| 01-PRD:38 | Integer centavo money math, Largest Remainder, zero-variance SUM(alloc) = charge | Survives 1:1, expanded | NFR-COR-001, NFR-COR-002; new NFR-COR-003, NFR-COR-004 | Tiebreak and the 1205/6 example are pinned in 09-DD:15 and 15-QA:11; golden fixture and derived balances are new rows. |
| 01-PRD:39 | Idempotent runs: UNIQUE(cycle, tenancy, item) + Idempotency-Key + outbox/inbox | Survives, expanded | NFR-IDEM-001, NFR-IDEM-002, NFR-IDEM-003; delivery side NFR-INT-003 | All three mechanisms kept; replay, KEY_REUSE and concurrent-race semantics added (10-Spec:45). |
| 01-PRD:40 | Offline-capable demo: static web dist plus seeded fixture fallback | Survives, expanded | NFR-AVAIL-001, NFR-AVAIL-002; new NFR-AVAIL-003 to NFR-AVAIL-005 | Local PG fallback is explicit; warm-up, backup/restore and demo continuity are new merged additions (16-Ops). |

New merged additions with no 01-PRD NFR ancestor:

- NFR-CONC-001 to 004: concurrency was only implied by acceptance A4/A6; the FOR UPDATE and EXCLUDE mechanisms are now NFRs (15-QA:15,19).
- NFR-PERF-001 to 004: WP04:266 recorded no latency or throughput target in any source; all numbers here are authored [D].
- NFR-SEC-001 to 008: 01-PRD FR8 only stated that RBAC exists; the measurable security controls come from 13-Sec.
- NFR-PRIV-001 to 004: new, from MP:118 and WP08 section 3.4.
- NFR-MAIN-001 to 005: new, from 17-Sched:7 and 16-Ops.
- NFR-USE-001 to 004: 01-PRD:40 covered offline only; routes, error UX, print and tenant view come from 14-FE.
- NFR-A11Y-001 to 003 and NFR-COMP-001 to 002: new families, no ancestor.
- NFR-INT-001 to 004: guards were partially present in 01-PRD:39; the contract, ordering, delivery and error semantics are the merged formalization.
- NFR-AVAIL-003 to 005: new demo-continuity rows from 16-Ops.

## 5. WP-04 candidate reconciliation

WP04:255-267 proposed 11 candidates, two of them TBD. This register resolves them as follows; the resolution freezes at G1.

| WP04 candidate | Final IDs | Disposition |
|---|---|---|
| NFR-COR-001 (ACID) | NFR-TX-001, NFR-TX-004 | The ACID half moved to the transaction family; the "correctness over speed" stance is section 2. |
| NFR-COR-002 (centavo) | NFR-COR-002, NFR-COR-003, NFR-COR-004 | Split; golden numbers and derived balances became their own rows. |
| NFR-IDEM-001 | NFR-IDEM-001, NFR-IDEM-002, NFR-IDEM-003 | Split into run-level, key-level and constraint-level guarantees. |
| NFR-SEC-001 (user auth) | NFR-SEC-001, NFR-SEC-002 | Split into password hashing and session lifecycle. |
| NFR-SEC-002 (service auth) | NFR-SEC-004, NFR-SEC-005 | Split into HMAC verification and rate limits. |
| NFR-SEC-003 (audit) | NFR-SEC-007, NFR-SEC-006 | Audit kept; header/CSRF/XSS hardening added as a separate row. |
| NFR-INT-001 | NFR-INT-001 to NFR-INT-004 | Expanded into contract, ordering, delivery and error rows. |
| NFR-PRIV-001 | NFR-PRIV-001 to NFR-PRIV-004 | Expanded; detail delegated to A3, not duplicated. |
| NFR-USE-001 (offline) | NFR-AVAIL-001, NFR-AVAIL-002, NFR-USE-004 | Availability split from usability; tenant view added to USE. |
| NFR-PERF-001 (TBD) | NFR-PERF-001 to NFR-PERF-004 | TBD closed by authored, rehearsal-testable targets [D]; ratification is OQ-N1. |
| NFR-AVAIL-001 (TBD) | NFR-AVAIL-001 to NFR-AVAIL-005 | TBD closed by demo-continuity rows; the WP04:267 note that warm-compute is "not an NFR" is reclassified [I] (see 3.5). |

## 6. Explicitly excluded (no SLO theater)

Recorded so nobody re-litigates:

- No uptime percentage or SLA. The prototype runs on demand for a class demo; NFR-AVAIL covers continuity instead.
- No p95/p99 latency SLOs. The only latency numbers are the authored rehearsal targets (3.6) and the sourced sub-500 ms warm read (16-Ops:39).
- No auto-scaling, HA, multi-region or failover targets.
- No load or stress testing beyond demo scale (MP:155 lists load testing as deliberately skipped); NFR-PERF-004 is explicitly aspirational.
- No RTO/RPO enterprise numbers; the backup rule is dump within 1 h pre-defense and an L1 restore under 2 min (16-Ops:35,47).
- No monitoring/alerting story beyond the outbox dead-letter alert log (WP08:463, A09 gap).
- No WCAG certification (NFR-A11Y-003 aspirational) and no formal accessibility audit.
- No NPC PIA filing or registration; statutory specifics stay "to verify at build" (WP08:511).
- No encryption-at-rest commitment; the sources do not state one (WP08:456).
- No payment-gateway availability; online payments are out of scope (01-PRD:44; Concept:256).

## 7. Open questions

| ID | Question | Owner | Needed by | Impact if unresolved |
|---|---|---|---|---|
| OQ-N1 | Ratify the authored numeric targets (PERF-001 to 004, USE-001, A11Y-002, COMP-001/002) or replace them with team or prof numbers. | Team | G1 | The NFR section cannot be approved with unratified [D] targets; this closes WP04:465 RQ-08 in proposal form. |
| OQ-N2 | Rate-limit register conflict: 10-Spec:11 versus 13-Sec:47. This spec adopts 13-Sec; 10 must be corrected. | Q1 writer + security owner | G1 | The merged doc would show two different limit tables. |
| OQ-N3 | FR-024 versus NFR-INT boundary for the integration guards (WP04:467 RQ-10). | Q1 writer | G1 | Duplicate or missing IDs in the RTM; test ownership ambiguity. |
| OQ-N4 | ip_hash retention period is not stated anywhere (WP08:492). | Privacy owner | G1 | NFR-PRIV-002 cannot pass; retention table has a hole. |
| OQ-N5 | The one-writer rule is a process control; keep it in the NFR register, in CONTRIBUTING only, or both. | Team | G1 | Duplicated or orphaned rule if not decided. Recommendation: register plus CONTRIBUTING mirror. |
| OQ-N6 | DORMCARE-side NFR ownership: Group 5 has no planning set (MP:288). Do they accept this register for platform NFRs, or author their own list? | Group 5 + Q1 writer | G1 | DORMCARE-block review gap; RK9. |
| OQ-N7 | Confirm the no-SLO stance (demo continuity instead of uptime numbers) matches the prof's expectations. | Carl, at Oct 3 | Oct 3 | NFR framing may need an uptime figure the sources cannot support. |
| OQ-N8 | Booking lock order (capacity versus restriction predicates, 09-DD:168 OQ8). | Data owner | G1 | NFR-CONC-003 evidence path stays unverified. |

## 8. Acceptance checks for the NFR document

1. ID discipline: every ID matches `^NFR-[A-Z]+-\d{3}$`; per-family sequences are contiguous from 001; zero duplicates. Check by script, counts printed, never eyeballed.
2. Completeness: every row has a statement, a verification method and a timeline verdict; script reports zero rows missing any field.
3. Source discipline: every statement carries at least one `path:line` citation or a `[D]` marker; a scripted count of uncited rows returns 0. Ten random rows are read back against their cited lines.
4. Survival map: all 4 bullets from 01-PRD:36-40 appear with a verdict and merged IDs; all 10 WP04:255-267 candidates are addressed.
5. No number contradicts a cited source; the 10 highest-risk numeric claims (300 s skew, 30 min/8 h sessions, sub-500 ms warm read, 5550.00, 1100/1400/500, 200.84/200.83, 150-600 ms, 5/15 min, 256 KiB, 12 pages) are read back one by one.
6. Style gate: no em dash, no emoji (scripted grep, zero matches).
7. Review: team ratification of [D] targets at G1 (OQ-N1); Group 5 sign-off if any DORMCARE-side row is edited (OQ-N6); one RTM row per NFR in Q3 (MP:88).

## 9. Effort estimate to apply this spec into Q1

Estimates are this writer's, not sourced:

| Activity | Estimate |
|---|---|
| Port the register into the Q1 section 8 tables | 45-60 min |
| Run the checks in section 8 (script + read-backs) | 30-45 min |
| Team ratification of [D] targets + consolidation | 30-45 min |
| Total | 1.75-2.5 h focused, inside Phase 1 (MP:238-241) |

## 10. Verification log for this spec

Sources read (full files unless noted):

- `01-PRD` (53 lines), `02-Arch` (36), `05-API` (32), `09-DD` (168), `10-Spec` (49), `13-Sec` (77), `14-FE` (53), `15-QA` (29), `16-Ops` (51), `17-Sched` (43), `Concept` (286), `MP` (347), `WP08` (585), `WP04` (read through its end; sections 2-5 and the NFR candidates used).

Observations that shaped this spec:

- `01-PRD:36-40` contains 4 NFR bullets; all 4 survive with expansions (section 4).
- `WP04:266-267` marks PERF and AVAIL as TBD; this spec closes both with authored or demo-continuity targets.
- Conflict found and flagged: `10-Spec:11` versus `13-Sec:47` rate-limit numbers (OQ-N2).
- Conflict found and flagged: `02-Arch:13` and `16-Ops:23` still carry the stale argon2id p=2/4 value; `13-Sec:11` pins p=1. This spec cites the PIN.
- No numeric NFR target exists anywhere in the RENTRACK sources for latency, throughput or uptime; every such number here is `[D]` and ratified at G1.

No files other than this one were written. This spec is a draft; nothing in it is an approved requirement until the Q1 pass at G1.

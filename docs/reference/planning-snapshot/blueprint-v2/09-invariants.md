# 09 - INVARIANTS - Hard guardrails for coding agents (merged RENTRACK + DORMCARE)

Status: DRAFT v1.0, 2026-10-02. Writer agent, merged-project blueprint swarm V2.
Scope: binary, testable invariants of the merged RENTRACK + DORMCARE ecosystem. Each entry states the rule, why it exists (source path:line), where it is enforced (DB constraint / service assertion / test), and the failure mode if broken. Section 3 maps invariants to enforcement layers. Section 4 is the merge-gate checklist for agents.
Authority: every invariant cites source `path:line`; no source, no invariant. Where the sources do not decide the enforcement mechanism, the line is marked `Design assignment:` and is a build decision to record, not a quoted rule. `[INFERENCE]` marks planning judgment; `Not found:` marks a real gap.
Conventions: paths are workspace-relative from the `1st-Sem` root. `->` is an ASCII arrow. Money is integer centavos in code and `NUMERIC(12,2)` in DB. Stay ranges are `[)` (move-in inclusive, move-out exclusive). Test IDs are the existing RENTRACK plan IDs (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md`); IDs marked "(proposed)" come from the V1 blueprint QA matrix (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md`) and are not yet in an approved test plan.
Merge status: this spec assumes the merged execution recorded in `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:13-18`. The stale "merge unconfirmed" lines (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:9`, `DBMS/Project/01-RENTRACK-Group4/07-Decisions.md:15`, flagged at `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:26`) do not change any invariant below.

Sources read for this file (primary): `DBMS/Project/01-RENTRACK-Group4/01-PRD.md`, `03-Data-Model.md`, `04-Billing-Math.md`, `05-API-Contract.md`, `08-ERD-and-DDL.md`, `09-Data-Dictionary.md`, `11-Migrations-and-Seeds.md`, `12-Billing-Engine.md`, `13-Auth-Security-Audit.md`, `15-Testing-Plan.md`, `18-Merge-Readiness.md`; `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`; `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`; `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`. Supporting (test IDs, boundary analysis only): `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md`, `02-erd-merge-map-dormcare-integration.md`. Not read (parallel writer): `08-business-rules.md`.

---

## 1. Index

Each invariant is one binary check. Primary layer is the first place it must hold; every invariant also has a test in the merge gate (section 4).

| ID | Rule in one line | Primary layer |
|---|---|---|
| INV-OCC-001 | Occupancy never exceeds configured space capacity | Service check in booking tx |
| INV-OCC-002 | No two stays overlap on the same space | DB EXCLUDE |
| INV-OCC-003 | Restricted space unavailable until explicit clearance | Service check in ingest + booking tx |
| INV-OCC-004 | Capacity/restriction checks run in the same tx as the write | Service check in booking tx |
| INV-TEN-001 | Exactly one space level per tenancy row | DB CHECK |
| INV-TEN-002 | Transfer is one tx: close old, then open new; no half-move | Service tx |
| INV-HIST-001 | Closed tenancy rows are never mutated except the closing bound | Service + test (no trigger named) |
| INV-HIST-002 | occupancy_history is append-only, one event per state change | DB INSERT-only (trigger/REVOKE by design) |
| INV-HIST-003 | DORMCARE condition/repair history is never deleted | DORMCARE DB/process |
| INV-MONEY-001 | Money is integer centavos in code, NUMERIC(12,2) in DB, no float | Code types + DB type |
| INV-MONEY-002 | Largest Remainder with tenancy_id ASC tiebreak; deterministic reruns | Pure function + tests |
| INV-ALLOC-001 | SUM(allocations) = charge total exactly, else rollback | Service check in billing tx |
| INV-ALLOC-002 | Every allocation stores the rule and inputs used | DB FK/NOT NULL + test |
| INV-ALLOC-003 | Scope isolation: room/individual never leak into unit denominator | DB CHECK + service assert |
| INV-ALLOC-004 | Zero-occupant scope bills nothing and never divides | Service guard |
| INV-DERIV-001 | Statuses and balances are derived on read, never typed | DB views (no columns) |
| INV-IMMUT-001 | Posted financial rows are INSERT-only; corrections via reversal | DB privileges/trigger (by design) + service |
| INV-IDEM-001 | Billing reruns and payment replays write zero new rows | DB UNIQUEs + cycle lock |
| INV-INT-001 | No cross-system direct DB access; REST only | Architecture + review + contract tests |
| INV-INT-002 | No shared tables, branches, SQL users, or serial PKs | Architecture + review |
| INV-INT-003 | Verified charge requires DORMCARE provenance; tenant-caused only | Contract + ingest service + UQ |
| INV-INT-004 | Integration intake is idempotent by eventId | DB PK + service tx |
| INV-INT-005 | Seq never regresses; stale rejected 409; clearance is explicit | DB space_seq + service tx |
| INV-DMG-001 | Pre-existing damage is never auto-attributed to current tenant | DORMCARE baseline comparison + tests |
| INV-DMG-002 | Damage charge only after authorized verification | DORMCARE state machine + contract gate |
| INV-TX-001 | Billing run is one ACID unit; each ingest is one tx; no tx across HTTP | Service tx boundaries |
| INV-TX-002 | Outbound HTTP only from the outbox worker after COMMIT | Outbox pattern + test |
| INV-AUDIT-001 | audit_log is append-only and tamper-proof | DB trigger + privileges |

---

## 2. Invariants

### Occupancy and space (OCC)

#### INV-OCC-001 - Capacity is never exceeded

- Statement: for every unit, room, and bed space, the count of active tenancies must never exceed that space's configured capacity; an assignment that would exceed it is rejected (409 at the API), the transaction aborts, and zero rows are written.
- Why: capacity per space is a requirement (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26`); occupancy beyond configured capacity is explicitly prevented (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:64`); over-capacity insert rejection is acceptance A4 (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`); capacity counts live outside the EXCLUDE constraint (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`); capacity is config only, the check is a booking-tx count (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:13`).
- Enforced at: service assertion inside the booking transaction (count active stays vs capacity) plus tests `API-CAP-1`, `API-CAP-2`, `API-CAP-3` and SQL `Q1b` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15,19`). Not a DB CHECK because it is a cross-row aggregate and the sources explicitly rule out a capacity CHECK.
- Failure mode: double-booked or overfull space; wrong billing denominator; acceptance A4 fails; defense path dead.

#### INV-OCC-002 - No overlapping stays on the same space

- Statement: for any two tenancy rows that share the same `bed_space_id` (and the room/unit-path equivalents), their `stay` dateranges must not overlap; an overlapping insert aborts at commit with the overlap rejected (409), writing no rows.
- Why: overlap guard is `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&)` plus `btree_gist` first in migration 001 (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`); three partial EXCLUDEs ship in 003 (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`); DDL excerpt `no_overlap_bed` (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43,91`); acceptance A4 rejects overlapping bed stays (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`).
- Enforced at: DB EXCLUDE constraint (defense for every writer including direct SQL) plus tests `API-OVL-1`, `API-OVL-2`, `Q4b` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15,19`).
- Failure mode: two tenants booked into one bed; billing and damage attribution wrong; A4 fails.

#### INV-OCC-003 - Restricted spaces stay unavailable until explicit clearance

- Statement: a space in restricted state must reject new assignments (409 SPACE_RESTRICTED) and must be excluded from occupancy counts and billing denominators until an explicit clearance event flips it back to available; no time-based or implicit expiry exists.
- Why: restriction flow steps 6-10 (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:196-200`); FR7 applies restriction/clearance to space availability (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`); A5 requires the block and restore (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52`); assignment joins restriction state before insert (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`); RESTRICTED plus 409 on assign, clearance returns AVAILABLE (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:15`); endpoints (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:18-19`); restricted beds excluded like vacant (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25`).
- Enforced at: ingest transaction flips restriction state + audit; booking transaction joins that state; tests `API-RES-1`, `API-RES-2`, `API-RES-3`, billing `U-VAC-2` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11,15`).
- Failure mode: a damaged or unsafe space is re-let; billing uses a stale denominator; A5 fails.

#### INV-OCC-004 - Booking checks run inside the write transaction

- Statement: capacity and restriction checks must execute in the same transaction as the assignment write; for two concurrent assignments into the last free slot, exactly one commits (201) and the other is rejected (409) with zero rows.
- Why: capacity counts are outside the EXCLUDE constraint and must be tx checks (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`); last-slot race test expects exactly one 201 and one 409 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`, API-CAP-3); the booking-race lock order is still open as OQ8 (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:166`).
- Enforced at: service check inside the assignment tx; test `API-CAP-3`; lock order must be resolved when OQ8 is closed (see section 5).
- Failure mode: last-slot race double-books; occupancy becomes nondeterministic under concurrency.

### Tenancy structure and lifecycle (TEN)

#### INV-TEN-001 - Exactly one space level per tenancy row

- Statement: every tenancy row sets exactly one of `unit_id`, `room_id`, `bed_space_id`; never zero, never two; unit occupancy is derived by join and never stored redundantly on the row.
- Why: hierarchy rule, exactly one level set with CHECK, unit derived by join (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7`); DDL `tenancy_one_level CHECK (num_nonnulls(...) = 1)` (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43,90`); migration constraint (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`); dictionary `CHECK exactly one set` (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:53`).
- Enforced at: DB CHECK constraint; verified by constraint probe and API tests that insert zero/two levels.
- Failure mode: ambiguous space grain; FK targets wrong; billing scope picks the wrong denominator.

#### INV-TEN-002 - Transfer is atomic: close old, then open new; no half-move

- Statement: a transfer closes the old row (sets its stay upper bound) and opens the new row in one transaction; if the new leg cannot be written (full room, restricted space), the old row remains open and zero new rows are written.
- Why: transfer closes old row and opens a new row, history preserved (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`, `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:9`); each leg prorated, EXCLUDE blocks overlap (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:59`); append-only history plus paired rows (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128`); tests API-TRF-1, API-TRF-2 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`).
- Enforced at: service transaction (close-then-open ordering) plus the EXCLUDE guard; tests `API-TRF-1`, `API-TRF-2`.
- Failure mode: half-moved tenant (old closed, new missing); double occupancy or gap in billing.

### Historical records (HIST)

#### INV-HIST-001 - Closed tenancy rows are never overwritten

- Statement: once a tenancy row is closed, no field of that row may change; the closing operation may set only the stay upper bound and the closed status/timestamp, and every other field remains byte-identical to what was written.
- Why: FR2, close old row, never UPDATE history in place (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`); history preserved by closing the stay end date and opening a new row (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:9`); append-only list and transfer rule, never UPDATE (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:5,128`); API-TRF-1 asserts old fields otherwise byte-identical (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`).
- Enforced at: service close-then-open discipline plus test `API-TRF-1`. Not found: the sources name no trigger or privilege that blocks re-writes of a closed tenancy row; `Design assignment:` add a BEFORE UPDATE guard on closed rows (or column-level privileges) in the merged build and record it in the constraint catalog.
- Failure mode: rewritten tenancy history; impossible to prove who occupied a space; damage attribution and statements lose their trail.

#### INV-HIST-002 - Occupancy history is append-only events

- Statement: `occupancy_history` receives one append-only row for every assign, transfer_out, transfer_in, move_out, restrict, and clear event; rows are never updated and never deleted; this table is the proof of who occupied a space at a point in time.
- Why: E16 occupancy_history is an append-only fact table (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:61`); dictionary columns, writers, transfer event pair, samples (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:118-128`); append-only designation (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:5`); FR6 ledgers append-only (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`); occupant-period identification for shared rooms (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:119`).
- Enforced at: INSERT-only policy (corrections are new rows). `Design assignment:` enforce with the same trigger/REVOKE pattern as `audit_log` (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:51`); tests `Q4a`, `Q4b`, `Q6` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19`).
- Failure mode: erased occupancy trail; cannot identify occupants during a damage window; A5 history proof fails.

#### INV-HIST-003 - DORMCARE condition and repair history is never deleted

- Statement: DORMCARE condition records and repair/maintenance history are append-only; a new record is added instead of deleting or overwriting a previous one.
- Why: system maintains repair and maintenance history without deleting previous records (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:47`); same rule in the joint concept (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:133`); preserve historical occupancy, billing, condition, and repair records (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:213`); DORMCARE must-survive list (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:33`).
- Enforced at: DORMCARE-side DB/process (no hard delete, `ON DELETE RESTRICT` or equivalent), DORMCARE-side tests. DORMCARE has no test plan in the record yet (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:29,161`); the closest proposed case is DC-UNIT-01 (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:165`). A silent skip is not a pass: author or waive in writing.
- Failure mode: Existing Damage comparison becomes unverifiable; recurring-maintenance detection (3 reports in 6 months) breaks; cross-tenant accountability lost.

### Money and rounding (MONEY)

#### INV-MONEY-001 - Centavo-exact money, never float

- Statement: every money value is an integer count of centavos in code and `NUMERIC(12,2)` in the DB; no floating-point value or operation ever touches money at any step; conversion happens only at the DB boundary (write `c/100.0`, read `ROUND(x*100)`).
- Why: integer centavos in code, `NUMERIC(12,2)` in DB, never float (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:23`); same law in the billing engine (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`); NFR (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:38`); DDL convention (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:5`); money bounds and adjustment exception (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:15`); float shortcut failure example (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:35`).
- Enforced at: code type discipline (integer `_c` fields) plus DB column type and CHECK; tests `U-A1`, `U-A2`, `U-REM-1` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`). Partial by nature: the DB cannot forbid a float in application code; the test suite and review are the fence.
- Failure mode: cent drift (`200.83 x 6 = 1204.98` vs `1205.00`); reconciliation fails; money defects are S1 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:27`).

#### INV-MONEY-002 - Largest Remainder with the documented tiebreak

- Statement: every split uses Largest Remainder: floor each share, assign leftover cents by largest fractional remainder, break ties by `tenancy_id ASC`; identical inputs produce byte-identical output regardless of input order; SUM(shares) equals the total exactly.
- Why: algorithm, tiebreak, and guarantee (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:24`); canonical function and postcondition, tiebreak means byte-identical reruns (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:19-27`); remainder example two 20084c and four 20083c (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:35`); tests `U-REM-1`, `U-REM-2`, `U-REM-3`, `U-TIE` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`).
- Enforced at: billing-core pure function with a postcondition assert; tests `U-REM-*` and `U-TIE`. Not DB-enforceable: this is a determinism and ordering property of code.
- Failure mode: non-deterministic or unfair splits; a rerun of the same cycle produces different (still summing) rows; the golden fixture stops reproducing (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:19`).

### Allocation correctness (ALLOC)

#### INV-ALLOC-001 - Allocations sum exactly to the charge; zero variance or rollback

- Statement: for every utility charge, SUM of its allocation amounts equals the charge total exactly, and no charge is left unallocated; any mismatch aborts the whole billing batch with ROLLBACK.
- Why: acceptance A6 (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:53`); zero-variance invariant per charge in one tx, else ROLLBACK (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:27`); post-condition in the engine and tx boundary (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27,39`); in-tx or ROLLBACK (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:17`); hardening guidance `SUM(allocation) = charge.amount` in-tx (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:15`); SQL `Q2` expects zero mismatch rows and catches unallocated charges (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19`).
- Enforced at: service assertion after inserts, inside the billing transaction, plus test `U-ZVAR-1` and SQL `Q2`. Not declarative: a group-sum across rows is not a plain CHECK.
- Failure mode: billing total disagrees with its parts; statements wrong; S1 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:27`).

#### INV-ALLOC-002 - Every allocation retains the rule used

- Statement: every `utility_allocation` row stores the `allocation_rule_id` it used plus the inputs snapshot (occupant count, day weights, fixed amount/pct; rule_name and params) sufficient to recompute the share and show the rule on the statement.
- Why: FR4, store `rule_name` + params per allocation row (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`); allocation carries `allocation_rule_id` FK + inputs snapshot (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`); methods configured with rule stored per row (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:13`); engine inputs and per-method snapshots (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11,15`); dictionary snapshot columns (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:83`); record the rule used so a statement can show the derivation (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:96`).
- Enforced at: DB FK NOT NULL plus snapshot columns/JSONB; test `U-A2` asserts every statement line carries rule + inputs (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`).
- Failure mode: unexplainable charge; tenant cannot trace the split; acceptance A2 trace fails.

#### INV-ALLOC-003 - Scope isolation: room and individual charges never enter the unit denominator

- Statement: unit-scope charges divide only across unit actives; room-scope charges only across that room's actives; individual charges produce exactly one allocation row equal to the full total; a room or individual amount never appears in a unit denominator.
- Why: guard, room and individual charges must never fall into the unit denominator (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:11`); scope enum semantics and `room_id` NOT NULL iff room (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:11`); app asserts before INSERT and scope-parameterized denominators (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:35`); DB CHECK scope + room-iff-room_id (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`, `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:17`); test `U-SCOPE-1` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`).
- Enforced at: DB CHECK on scope + room reference, plus service assertions and scope-parameterized queries; test `U-SCOPE-1`.
- Failure mode: a tenant pays for another room's AC or another tenant's individual charge; disputes; acceptance A1 fails.

#### INV-ALLOC-004 - Zero-occupant scope bills nothing and never divides

- Statement: when a scope has zero active occupants or zero total days, the run writes a zero-amount vacancy-flag item, writes no allocation rows, flags the cycle landlord-absorbed, and continues; it never divides and never rolls back the batch; restricted beds are excluded exactly like vacant beds.
- Why: vacancy rule, denominator counts active occupants only, zero-occupant cycle bills nothing and is flagged (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:25`); engine zero guard, never divide, never ROLLBACK (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:31`); tests `U-VAC-1`, `U-VAC-2` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11`).
- Enforced at: service guard in the billing engine plus tests `U-VAC-1`, `U-VAC-2`.
- Failure mode: division by zero aborts a whole batch, or phantom allocation rows appear for empty scopes.

### Derived values (DERIV)

#### INV-DERIV-001 - Payment status and balances are derived, never typed

- Statement: paid/partial/unpaid/overdue states, tenant balances, and space occupancy/availability are computed on read from SUMs and active-stay counts; no stored balance or payment-status column exists; the system never issues `UPDATE bill SET balance`; carried balances enter later cycles as a new `prev-balance` item; overpayment becomes credit forward.
- Why: FR5, balances derived by SUM, never typed (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`); payment status calculated from billing and payment transactions rather than manually typed (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:70`); states from SUM (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:28`); derived on read and no `UPDATE bill SET balance`, overpayment credit forward (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7,47`); derived-on-read list and totals-derived note (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:19,65`); view definitions `v_bill_paid` / `v_tenant_balance` (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:71-75`); states as views (`DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:25`).
- Enforced at: DB views (structure makes the typed value impossible) plus tests `U-STATE-1` and `Q5` payment reconcile (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11,19`).
- Failure mode: a stored balance drifts from its transactions; silent money error; wrong dunning/reminder decisions; S1.

### Posted-record immutability (IMMUT)

#### INV-IMMUT-001 - Posted financial records are immutable except via reversal

- Statement: posted `bill`, `bill_item`, `utility_allocation`, and `payment` rows are INSERT-only; corrections are new reversal/adjustment rows (adjustment kind, negative amount where allowed), never UPDATE or DELETE of the original.
- Why: FR6, billing and payment ledgers append-only (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`); corrections are reversals/new rows, never UPDATE posted allocations (`DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:26`); reversal/new row only, never UPDATE posted items or allocations (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`); append-only list and adjustment rules (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:5,15`); allocation reversals only (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`); adjustment `bill_item` supports negatives while `amount <> 0` (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`).
- Enforced at: INSERT-only policy, plus `Design assignment:` mirror the audit pattern (`REVOKE UPDATE/DELETE`, or a BEFORE UPDATE/DELETE trigger) on the four tables and record it in the constraint catalog; tests must include a reversal path and a direct UPDATE attempt that fails.
- Failure mode: financial history rewritten; statements no longer reproducible; audit cannot reconstruct what was posted.

### Idempotency of internal writes (IDEM)

#### INV-IDEM-001 - Billing reruns and payment replays write zero new rows

- Statement: re-running a posted billing cycle or replaying a payment reference creates zero new rows: one bill per (cycle, tenancy); one item per (cycle, tenancy, item_key); one allocation per (charge, tenancy); payment `transaction_reference` unique; the cycle carries a run idempotency key; a second run sees the cycle posted and exits with zero writes.
- Why: NFR, idempotent runs with UNIQUE(cycle, tenancy, item) + Idempotency-Key + outbox/inbox (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:39`); acceptance A3, double billing run yields zero dupes (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:50`); migration UQ forms (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:17`); dictionary idempotency keys incl. cycle run key (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:25`); double-run safety, cycle `FOR UPDATE`, Idempotency-Key mapping (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`); tests `U-DUP-1`, `U-DUP-2`, SQL `Q3` (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11,19`).
- Enforced at: DB UNIQUE constraints (hard guard for every writer) plus cycle row lock and API Idempotency-Key mapping; tests `U-DUP-1`, `U-DUP-2`, `Q3`.
- Failure mode: a tenant is double-billed or a payment double-counted; acceptance A3 fails; S1.

### Integration boundary (INT)

#### INV-INT-001 - No cross-system direct DB access; REST only

- Statement: no process on either side may open a database connection, foreign table, FDW, or direct SELECT against the other system's database; all cross-system reads and writes go through the versioned REST contract.
- Why: each group maintains its own application and database, integration through REST rather than direct edits of one shared database (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:184`); separate DBs, REST only, no direct SELECT (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:31`); boundary rules (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:7`); DORMCARE is a REST peer, never a shared table (`DBMS/Project/01-RENTRACK-Group4/02-Architecture.md:3`).
- Enforced at: architecture plus separate credentials and repos; review/CI scan for cross-imports and cross-DB URLs; contract tests run against the stub only (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:21`). Not DB-enforceable: two independently deployed systems cannot fence each other at the database level.
- Failure mode: hidden coupling and undocumented mutations; independent defendability lost; violates FR7 and the out-of-scope line (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:44`).

#### INV-INT-002 - No shared tables between the systems

- Statement: there is no shared table, no shared Postgres/Neon branch, no cross-group SQL user, no foreign table, and no shared serial PK between RENTRACK and DORMCARE; every cross-system reference is a scalar string code (`unitCode`, `roomCode`, `spaceCode`, `tenancyId`).
- Why: never-shared-DB fence, non-negotiable (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:31`); scalar string refs, frozen YAML-generated types only (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:7`); integration model, two systems, no shared tables (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`); no shared DB with DORMCARE (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:44`).
- Enforced at: architecture and code review; contract tests assert scalar-only payloads; repo and infra review. Not DB-enforceable; this is a topology property of two independently deployed systems.
- Failure mode: the merge fence collapses; grading, ownership, and independent defense story break.

#### INV-INT-003 - Verified charges require DORMCARE provenance and tenant-caused classification

- Statement: RENTRACK accepts a damage charge only with the full DORMCARE provenance payload (inspectionId, tenancyId, amountCentavos, currency PHP, classification tenant-caused, verifiedBy, verifiedAt, evidenceIds, eventId, seq) and appends exactly one Bill Item to the final statement; absent evidence or any classification other than tenant-caused is rejected with zero writes; an older verifiedAt/seq for the same inspectionId is rejected 409 STALE_REJECTED.
- Why: endpoint body and tenant-caused-only rule (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:17`); one Bill Item per verified charge, older verifiedAt rejected, fields incl. `amountCentavos>=0`, `verifiedBy`, `verifiedAt`, `evidenceIds` (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:15`); FR7 ingest verified charge to final statement (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:32`); DORMCARE sends the verified charge and reference back, RENTRACK adds the approved charge to the final statement (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:191-192`); damage BillItem carries `source_event_id` (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:114`); tests API-MO-2, API-MO-3 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`).
- Enforced at: OpenAPI + Zod contract validation, ingest service transaction, and DB idempotency constraints; tests `API-MO-2`, `API-MO-3`, `API-IDEM-2`.
- Failure mode: an unverified, misclassified, or fabricated charge lands on a tenant statement; S1.

#### INV-INT-004 - Integration intake is idempotent by eventId

- Statement: every inbound integration event is deduplicated by `eventId` (inbox primary key); a duplicate returns 200 with the stored original result and performs zero further writes; each ingest is one transaction that fully rolls back on validation failure.
- Why: Idempotency-Key and inbox(event_id) dedup, retry returns 200 original DUPLICATE_IGNORED (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:24`); guards in YAML+Zod, never double-post (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:17`); inbox protocol including stored result (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:152`); inbox event_id PK is the DORMCARE dedup (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`); test API-IDEM-1 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`).
- Enforced at: DB primary key `inbox.event_id` plus stored result JSONB and the one-tx ingest service; tests `API-IDEM-1`, `DC-API-03` (proposed).
- Failure mode: duplicate damage charge or duplicate restriction flip; A5 fails; S1.

#### INV-INT-005 - Ordering never regresses; clearance is explicit

- Statement: per-space `last_seq` and `last_occurred_at` are monotonic; an incoming event whose seq is at or below stored, or whose occurredAt is older than stored, is rejected 409 STALE_REJECTED with zero writes; a restricted space returns to available only on an explicit newer clearance event.
- Why: ordering guard (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:25`); `space_seq` protocol (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:154`); restriction protocol in one tx, reject seq <= stored or older occurredAt with 409 (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:23`); guards (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:17`); tests API-RES-3, API-IDEM-2 (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:15`).
- Enforced at: DB `space_seq` row updated compare-and-set inside the ingest transaction; tests `API-RES-3`, `API-IDEM-2`.
- Failure mode: a stale clearance resurrects a blocked space; restrict/clear order is corrupted; safety issue.

### Damage and condition (DMG)

#### INV-DMG-001 - Pre-existing damage is never auto-attributed to the current tenant

- Statement: Existing Damage is defined only as a condition recorded before the current tenancy (a move-in baseline); it must never be attributed to or charged to the current tenant; without baseline evidence an item cannot be classified Existing and stays Undetermined pending inspection; move-out comparison excludes baseline items from the charge set.
- Why: Existing Damage means condition already recorded before the current tenancy (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:82,97`, `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:152`); move-in baseline checklist creates the baseline, move-out compares initial vs final (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:109-117`); the DB identifies occupants during the relevant period instead of only current occupants (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:119`); prof feedback item and recommended reading D5, baseline captured at tenancy start and pre-existing damage excluded, confirm at Oct 3 (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:52`); the tenancy-contract vs integration-contract reading is open as OQ-B (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:306`).
- Status: D5 recommendation pending prof confirmation; the invariant stands as the baseline either way (the alternative reading does not remove the exclusion rule, it only changes where the baseline reference travels).
- Enforced at: DORMCARE baseline comparison plus provenance evidence on the verified charge (baseline reference must be resolvable); tests UAT-12 and DC-UNIT-04 (proposed) (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:168,212`).
- Failure mode: a tenant is charged for the prior occupant's damage; fails the explicit prof feedback item; trust and grade damage.

#### INV-DMG-002 - Damage charges exist only after authorized verification

- Statement: a damage charge may be created only after the case passes the authorized verification step (workflow reaches VERIFIED with verifiedBy and verifiedAt recorded); only classification tenant-caused may become chargeable; a case closes only after repair or an authorized resolution. Workflow vocabulary is REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED.
- Why: tenant or landlord submits, landlord or authorized staff verifies, repair action and cost recorded, case closed only after repair or authorized resolution (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:67-71`, `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:141-145`); Tenant-Caused Damage may become chargeable only after landlord/authorized verification (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:83`, `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:153`); only tenant-caused crosses to RENTRACK (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:15`); workflow must-survive (`DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:33`); the proposal's first-stage "(DORMCARE)" label is a known defect and REPORTED wins (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:34`).
- Enforced at: DORMCARE status machine (legal transitions only) plus classification gate; RENTRACK ingest rejects any non-tenant-caused classification (INV-INT-003); tests DC-UNIT-02, DC-UNIT-03 (proposed) and UAT-11 (proposed) (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:166-167,211`).
- Failure mode: a charge is extracted from a tenant without verification; legal and fairness violation; the project's stated limitation is broken (`DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:192`).

### Transaction boundaries (TX)

#### INV-TX-001 - Billing runs and ingests are single transactions; no tx across HTTP

- Statement: the billing run is one ACID unit (BEGIN, lock cycle, snapshot, insert bill + items + allocations + outbox, zero-variance check, one COMMIT); any validation, CHECK, UNIQUE, EXCLUDE, or variance failure rolls back the entire batch; each integration ingest is likewise one transaction; no DB transaction is ever held across an HTTP call.
- Why: billing batch is one ACID unit with BEGIN/COMMIT/ROLLBACK (`DBMS/Project/01-RENTRACK-Group4/01-PRD.md:37`); run tx boundary, lock order, rollback on any failure, HTTP only after COMMIT (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`); each ingest is one tx, rollback on validation fail (`DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:26`); one-tx-or-ROLLBACK, never hold tx across HTTP (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:17`); coupling rules (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:53`); architecture flow (`DBMS/Project/01-RENTRACK-Group4/02-Architecture.md:28`).
- Enforced at: service transaction boundaries; tests `U-ZVAR-1`, `U-FIX-2` rollback proof, `Q5` with rollback variant (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:11,19`). Not DB-enforceable: transaction scope is a code property.
- Failure mode: partial batches, orphan items/allocation mismatch, locks held across network calls, rollback leaves half a statement.

#### INV-TX-002 - Outbound HTTP only from the outbox worker after COMMIT

- Statement: outbound HTTP (inspection requests, reminders, DORMCARE calls) is sent only by the outbox worker after the writing transaction commits; `outbox.event_key` is unique, giving exactly-once per event (per day for reminders); failures retry from the outbox, never from inside a transaction.
- Why: HTTP/DORMCARE/reminders only from the outbox worker after COMMIT, lock order ends with outbox (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`); reminder job inserts outbox with `ON CONFLICT DO NOTHING` per (cycle, tenancy, date) (`DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:51`); worker loop, retry backoff, event_key (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:150`); outbox retries outside the billing tx (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:35`); never hold tx across HTTP (`DBMS/Project/01-RENTRACK-Group4/02-Architecture.md:28`).
- Enforced at: outbox pattern plus DB `event_key` unique; test UAT-09 asserts the outbox row is written in-tx and delivered after commit (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:209`).
- Failure mode: an inspection request is sent for a rolled-back tenancy; duplicate reminders; a stuck transaction holds locks.

### Audit (AUDIT)

#### INV-AUDIT-001 - audit_log is append-only and tamper-proof

- Statement: `audit_log` accepts INSERT and SELECT only for the app role; UPDATE and DELETE raise via trigger; TRUNCATE is revoked; before/after images never contain hashes, tokens, signatures, or full bodies; financial and ingest mutations commit their audit row in the same transaction.
- Why: audit_log append-only enforcement, trigger raises, TRUNCATE revoked, redaction rules (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:51`); coupling to billing/payment/ingest in one tx (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:53`); dictionary enforcement and column rules (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:146`); migration 006 append-only trigger + REVOKE (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:19`); infra definition (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:63`).
- Enforced at: DB trigger plus privilege revocation, same-tx inserts; tests `Q6` audit ordering (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19`), UAT-08 direct UPDATE raises (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:208`).
- Failure mode: tamperable history; no forensic trail for money or access events; S1.

---

## 3. Enforcement map: DB constraints vs service assertions vs tests

### 3.1 The three layers

1. DB constraint layer: single-row and set-relational predicates enforced for every writer, including direct SQL: PK, FK, UNIQUE, CHECK, EXCLUDE, NOT NULL, trigger, REVOKE, and structural absence of a column (views instead of stored values). Prefer this layer whenever the sources express the rule relationally.
2. Service assertion layer: checks that need cross-row aggregates or cross-table state, executed in the same transaction as the write: count active stays vs capacity, SUM(allocations) vs charge, restriction-state join before assignment, provenance validation on ingest. These cannot be a plain CHECK; a constraint trigger is possible in Postgres but the sources specify in-tx application checks, and the app is the fence (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:73`).
3. Test layer: properties that no single deployment can enforce: determinism (Largest Remainder ordering), transaction rollback behavior, byte-identical history, cross-system topology (no shared tables, no direct DB access), post-commit HTTP timing. Tests are the only executable proof for these; "exit code 0 is not evidence" (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:223,299`).

Placement rule: if the rule can be expressed as a constraint, it must live in the DB even when the service also checks it (defense in depth). Every invariant keeps at least one executable test regardless of layer. Where this file says `Design assignment:`, the merged build picks the mechanism, records it in the constraint catalog, and adds the missing test; no invariant ships without a named enforcement.

### 3.2 Where each invariant lives

| ID | DB constraint layer | Service assertion layer | Test evidence | DB-only possible |
|---|---|---|---|---|
| INV-OCC-001 | none (cross-row aggregate; capacity CHECK explicitly ruled out) | booking tx: count active stays vs capacity | API-CAP-1/2/3, Q1b | No |
| INV-OCC-002 | EXCLUDE `no_overlap_bed` + room/unit partials; btree_gist in 001 | none needed | API-OVL-1/2, Q4b | Yes |
| INV-OCC-003 | none | ingest tx flip + booking tx restriction join | API-RES-1/2/3, UAT-10, U-VAC-2 | No |
| INV-OCC-004 | none | booking tx check + lock (lock order OQ8 open) | API-CAP-3 | No |
| INV-TEN-001 | CHECK `num_nonnulls(...) = 1` | none | constraint probe | Yes |
| INV-TEN-002 | EXCLUDE catches overlap; ordering is service | transfer tx close-then-open | API-TRF-1/2 | Partial |
| INV-HIST-001 | none named in sources (tenancy close is an UPDATE) | close-then-open discipline | API-TRF-1 byte-identical assert | No; add trigger by design |
| INV-HIST-002 | INSERT-only policy (trigger/REVOKE by design) | append event on every state change | Q4a/Q4b/Q6 | Yes if trigger added |
| INV-HIST-003 | DORMCARE-side no-delete (design) | DORMCARE append writes | DORMCARE suite (not yet authored) | Yes on DORMCARE side by design |
| INV-MONEY-001 | NUMERIC(12,2), CHECK bounds, adjustment exception | integer types, conversion only at boundary | U-A1/A2, A2-SQL-01 | Partial |
| INV-MONEY-002 | none | billing-core function + postcondition assert | U-REM-1/2/3, U-TIE | No |
| INV-ALLOC-001 | none (group-sum not declarative) | billing tx SUM assert; Q2 monitor | U-ZVAR-1, Q2 | No (deferred trigger possible by design) |
| INV-ALLOC-002 | FK NOT NULL + snapshot NOT NULL | store fields on every row | U-A2 rule-per-line | Yes for shape; No for reproducibility |
| INV-ALLOC-003 | CHECK scope + room-iff-room_id | scope-parameterized denominator + pre-insert asserts | U-SCOPE-1 | Partial |
| INV-ALLOC-004 | none | zero guard in billing engine | U-VAC-1/2 | No |
| INV-DERIV-001 | views + no stored column | none (read path) | U-STATE-1, Q5 | Yes structurally |
| INV-IMMUT-001 | design: REVOKE/trigger; adjustment CHECK | service never UPDATEs posted rows | reversal test + direct UPDATE probe | Yes if trigger added |
| INV-IDEM-001 | UNIQUE bill / bill_item / allocation / payment ref / cycle run key | cycle FOR UPDATE + Idempotency-Key exit | U-DUP-1/2, Q3 | Yes for dupes; Partial for exit path |
| INV-INT-001 | none | none | review + contract tests; nothing DB-provable | No |
| INV-INT-002 | none | none | review/scan + contract tests | No |
| INV-INT-003 | bill_item UQ + source_event_id | Zod + ingest validation + evidence check | API-MO-2/3 | Partial |
| INV-INT-004 | inbox.event_id PK + stored result JSONB | one-tx ingest | API-IDEM-1, DC-API-03 | Yes for dedup; service for replay |
| INV-INT-005 | space_seq monotonic row | compare-and-set ingest tx | API-RES-3, API-IDEM-2 | Yes |
| INV-DMG-001 | none | DORMCARE baseline comparison + provenance gate | UAT-12, DC-UNIT-04 (proposed) | No |
| INV-DMG-002 | DORMCARE CHECK status/classification enums | transition rules + verified fields | DC-UNIT-02/03 (proposed), UAT-11 | Partial |
| INV-TX-001 | none | explicit tx boundaries | U-ZVAR-1, U-FIX-2, Q5 | No |
| INV-TX-002 | outbox.event_key UQ | worker sends only post-commit | UAT-09 | Partial |
| INV-AUDIT-001 | trigger + REVOKE | same-tx audit insert | Q6, UAT-08 | Yes |

### 3.3 What cannot be DB-enforced, and why

- Cross-row aggregates: capacity (INV-OCC-001), zero variance (INV-ALLOC-001), derived balances (INV-DERIV-001 as writes). Postgres CHECK cannot reference other rows; the sources put these in the transaction or in views.
- Concurrency and transaction scope: last-slot race (INV-OCC-004), ACID batch (INV-TX-001), post-commit delivery (INV-TX-002). These are properties of code paths over time, proven by two-session tests and `pg_locks` evidence (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:19`, Q5).
- Determinism: the Largest Remainder tiebreak (INV-MONEY-002) is a code ordering property; the DB can hold the output but cannot prove byte-identical reruns.
- Cross-system topology: no direct DB access (INV-INT-001) and no shared tables (INV-INT-002) span two independently deployed systems; enforced by repo/credential/review discipline and asserted by contract tests that only use the REST surface.
- Historical semantics: pre-existing damage exclusion (INV-DMG-001) depends on condition-history meaning across tenancies, not on a relational predicate; enforced by the DORMCARE comparison workflow and its tests.
- Process timing: outbox-only HTTP (INV-TX-002) is a call-graph property; a lint/review rule plus a test that the worker, not the request path, performs the POST is the strongest available fence.

---

## 4. Merge-gate checklist for agents

Standing rule: a PR cannot merge unless every invariant attached to the surface it touches is verified with captured evidence. Evidence means the artifact inspected, the command run, the observed output, and the verification level; "exit code 0" alone is not evidence (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:223,299`). A pass on a stale commit does not count; a post-freeze change invalidates the acceptance re-run (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:27,29`).

### A. Any PR (no exceptions)

- [ ] INV-INT-001, INV-INT-002: no cross-system DB URL/credential, no cross-group import, no shared table or branch; contract payloads carry scalar codes only (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:31`).
- [ ] INV-IMMUT-001: no hand-edited posted money; resets are snapshot restore or seed rerun only (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:23`, M-5).
- [ ] No secrets in code, migrations, audit rows, logs, docs, or transcripts (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:9,59`).
- [ ] PR description names the INV IDs it affects and the evidence artifact for each.

### B. PR touches migrations, DDL, or constraints

- [ ] INV-OCC-002: EXCLUDE constraints present on bed/room/unit paths; `btree_gist` in 001, EXCLUDEs in 003 (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`); direct SQL overlapping insert rejected (A4-DB probe, `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:131`).
- [ ] INV-TEN-001: `tenancy_one_level` CHECK present; zero/two-level inserts rejected.
- [ ] INV-ALLOC-002, INV-ALLOC-003: allocation FK/NOT NULL snapshot columns; scope CHECK + room-iff-room_id.
- [ ] INV-IDEM-001: all five UNIQUE/PK guards present (bill, bill_item, allocation, payment ref, cycle run key).
- [ ] INV-DERIV-001: derived views exist; no stored balance/status column was added (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:71-75`).
- [ ] INV-AUDIT-001: append-only trigger and REVOKE survive; INV-HIST-002, INV-IMMUT-001: if triggers/privileges were added by design, show the constraint catalog entry.
- [ ] Up/down migration chain re-verified; schema applied on a clean PG16; constraint probe output captured.

### C. PR touches booking, tenancy, transfer, or space state

- [ ] INV-OCC-001, INV-OCC-003, INV-OCC-004: run `API-CAP-1/2/3`, `API-RES-1/2/3`, `Q1b`; for the race, capture the two-session outcome.
- [ ] INV-OCC-002, INV-TEN-002: run `API-OVL-1/2`, `API-TRF-1/2`, `Q4b`.
- [ ] INV-HIST-001, INV-HIST-002: run `Q4a/Q4b`; show the closed row byte-identical outside the closing bound and the occupancy_history event pair.
- [ ] Invariants in scope: INV-OCC-001..004, INV-TEN-001/002, INV-HIST-001/002.

### D. PR touches billing, allocation, money, or rounding

- [ ] INV-MONEY-001/002: run `U-A1`, `U-A2`, `U-REM-1/2/3`, `U-TIE`; centavo asserts, no float anywhere in the path.
- [ ] INV-ALLOC-001: run `U-ZVAR-1` (patched mismatch rolls back) and `Q2` (zero mismatch rows); INV-ALLOC-002: `U-A2` shows rule + inputs per line.
- [ ] INV-ALLOC-003/004: run `U-SCOPE-1`, `U-VAC-1/2`.
- [ ] INV-DERIV-001: run `U-STATE-1`; no new write path updates a derived value.
- [ ] INV-IMMUT-001: reversal path test passes; a direct UPDATE/DELETE probe on a posted row fails.
- [ ] INV-IDEM-001: double run leaves zero dupes (`U-DUP-1/2`, `Q3`); second run exits without writes.
- [ ] INV-TX-001/002: rollback variant of `Q5` leaves no partial batch; outbox row is written in-tx and sent after commit.
- [ ] Money defects are S1: any red money path blocks the merge (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:27`).

### E. PR touches payments

- [ ] INV-DERIV-001: paid/partial/unpaid/overdue still derived; no stored balance.
- [ ] INV-IDEM-001: duplicate `transaction_reference` rejected; multiple payments per bill still allowed (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:57`).
- [ ] INV-TX-001: `SELECT bill FOR UPDATE` path unchanged; run `Q5` incl. rollback variant.
- [ ] INV-IMMUT-001: payments INSERT-only.

### F. PR touches integration endpoints, contracts, or events

- [ ] INV-INT-003: verified-charge payload fields and tenant-caused-only gate unchanged; `API-MO-2/3` green; exactly one Bill Item per charge.
- [ ] INV-INT-004: `API-IDEM-1` replay returns stored original; no second item or flip; `DC-API-03` (proposed).
- [ ] INV-INT-005: `API-IDEM-2`, `API-RES-3` stale rejection green; `space_seq` never moves backward.
- [ ] INV-INT-001/002: stub contract tests only; no live DB link; replay/stale/live-switch checklist items 1-5 if switching live (`DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:27`).
- [ ] INV-TX-001: each ingest still one tx; failure rolls back zero rows + zero audit (`API-MO-3`).
- [ ] Any new inbound route needs a scope-map entry and a contract change first (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:37`).

### G. PR touches DORMCARE damage, condition, inspection, or verified charges

- [ ] INV-DMG-002: workflow transitions legal only; only VERIFIED + tenant-caused can produce a charge; `DC-UNIT-02/03` (proposed), `UAT-11`.
- [ ] INV-DMG-001: baseline comparison excludes pre-existing damage; `UAT-12`, `DC-UNIT-04` (proposed); pre-existing items carry no chargeable classification.
- [ ] INV-HIST-003: condition/repair history append-only; no delete path.
- [ ] INV-INT-003/004: the RENTRACK side of the handoff still enforces provenance and eventId dedup.
- [ ] Workflow vocabulary frozen as REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED before DDL (source ruling `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:34`); no new stage name may enter without a contract + docs change.

### H. PR touches audit, logging, auth, or sessions

- [ ] INV-AUDIT-001: direct `UPDATE`/`DELETE` on `audit_log` raises; TRUNCATE still revoked; no secrets in before/after (`UAT-08` probe, `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:208`).
- [ ] INV-TX-001: mutation + audit commit in the same tx for billing, payment, and ingest (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:53`).
- [ ] If `scope.ts`, the route map, or session handling changed, re-run the 4-case-per-role probe matrix (`DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:69-73`).

### I. PR touches seeds, demo fixtures, or reset scripts

- [ ] INV-MONEY-001/002: seeded 1205 output reproduces 1100/1400/500 and the 5550 statement exactly; remainder case two 20084c + four 20083c (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23`).
- [ ] INV-ALLOC-001: `Q2` zero rows after seeding and after billing.
- [ ] INV-IDEM-001: second seed + billing run inserts zero new rows (`DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:27`).
- [ ] INV-DERIV-001, INV-IMMUT-001: no hand-edit of money; reset is drop/recreate/migrate or seed rerun (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:23`, M-5).

### J. Exit re-run (before G3/G4 and any tag move)

- [ ] All A1-A6 with named evidence (`DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:29`): A1 `U-A1`+`Q1a`; A2 `U-A2`; A3 `U-DUP-1`+`Q3`; A4 `CAP-1`+`OVL-1`+`Q1b`; A5 `MO-1/2`+`RES-1/2`+`Q6`; A6 `U-ZVAR-1`+`Q2`.
- [ ] Invariant spot-check by ID with a script, not by eyeball: grep every `INV-` ID used in the PR against this file and confirm each has green evidence.

---

## 5. Open decisions that can change an invariant

These are recorded so agents do not silently resolve them; each can shift an enforcement detail without removing the invariant itself.

1. D5 / OQ-B, pre-move-in damage reading: tenancy-object baseline vs integration-contract fields; confirm with the prof at Oct 3 (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:52,306`). Affects INV-DMG-001 wiring, not its rule.
2. Workflow stage naming: proposal's first stage "(DORMCARE)" vs REPORTED; adopt REPORTED per the must-survive list and the V1 boundary analysis (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:33,34`; `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md:356`). Affects INV-DMG-002 vocabulary.
3. OQ4 charge freeze, OQ5 deposit lifecycle, OQ6 damage path, OQ7 cycle lifecycle, OQ8 booking race, logged in `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:166`; OQ4 and OQ6 touch INV-IMMUT-001 and INV-INT-003; OQ8 touches INV-OCC-004 lock order.
4. DORMCARE-side test plan does not exist yet (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:29,161`); every DC-* test cited here is proposed. Author it or waive in writing before G3 exit (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/09-wp-qa.md:327`).
5. Merge confirmation: this file assumes the merged execution; the stale unconfirmed lines (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:26`) are documentation debt, not an invariant change.
6. "Trim the 16 entities" target is undefined (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:23`). If any merge/demotion removes a table that carries an INV (e.g. Occupancy History as a view, Infrastructure demotion, DORMCARE 14-entity cuts), the invariant must survive the merge log check: requirements preserved, keys/cardinalities preserved, verification recorded (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199`). No invariant below may be dropped just to hit a count.


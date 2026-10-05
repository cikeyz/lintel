# 06 - Work Package: Database Build Preparation (D5 DDL + Migrations, D6 Seeds + Golden Payload)

Source plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`. This file is the granular build-prep package for data deliverables D5 (DDL + migrations) and D6 (seed catalog + golden payload). Everything else in this task is read-only. Status: planning only, nothing built yet (master plan sec 1, lines 3-4: "Nothing has been built yet by design").

Primary sources read for this package:
- `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` (16 graded entities, migration order, DDL excerpts)
- `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` (migrations 001-006 detail, seeds, workflow, verify, rollback)
- `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` (field-level expansion, validator rulings, open questions OQ1-OQ8)
- `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md` (scopes, methods, exactness, worked 1205 numbers)
- `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md` (money representation, Largest Remainder, tx boundary)
- `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` (branch rule, env vars, build commands, backup/restore, warm rule, rollback)
- `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` (unit, API, SQL acceptance Q1-Q6, rehearsal checklist, exit criteria)

Related master-plan anchors:
- D5/D6 definitions: master plan lines 98-99 (D5 "Drizzle-generated + hand SQL where needed, 001-00N ordered, rollback chain, comments", D6 "deterministic seeds (seed_unit1205 first, then demo sec 13), row-count assertions, 1205-split.json golden", both Phase P2, Tier 1).
- Phase 2 gate G2: master plan lines 244-247 (migrations 001-00N, seeds, verify SQL Q1-Q6 style, applied on clean PG16 with output captured; C2 Zod + stub; contract freeze).
- DDL done criteria: master plan lines 297, 299 (DDL applies cleanly on fresh PG16; seeds produce exact 1205 numbers 1100/1400/500, 5550; verify SQL zero mismatch rows; migration down-chain works).
- Repo tree placement: master plan lines 181-183 (rentrack/ and dormcare/ each carry db/, api/, web/, seeds/; scripts/ holds verify.sql, reset-seed, drift checks; contracts/examples/ holds 1205-split.json).

Conventions used below: `08` = 08-ERD-and-DDL.md, `09` = 09-Data-Dictionary.md, `11` = 11-Migrations-and-Seeds.md, `04` = 04-Billing-Math.md, `12` = 12-Billing-Engine.md, `15` = 15-Testing-Plan.md, `16` = 16-DevOps-Deploy.md. Line numbers refer to the files as read on 2026-10-02.

---

## 1. Scope and non-goals

### 1.1 In scope (D5)

- Ordered migration set 001-006 for the RENTRACK side, with per-migration object list, dependencies, and reverse (down) order.
- btree_gist and EXCLUDE constraint specifics, DATERANGE conventions.
- Money and timestamptz conventions already locked.
- Drizzle workflow policy: what is generated, what is hand-written, which command runs in which environment.
- Rollback chain and which levels are demo-only vs main-safe.

### 1.2 In scope (D6)

- Seed catalog: seed_unit1205 exact row counts and expected money numbers (1100/1400/500 and 5550 statement), seed_demo_sec13 contents and combined totals.
- Golden payload: 1205-split.json contents and placement.
- Verify-SQL set (Q1-Q6 equivalents) with exact expected results.
- Reset, dump, warm, and freeze gates before demo.
- Branch workflow for demo databases (git + Neon).

### 1.3 Non-goals

- No DORMCARE-side DDL in this package. DORMCARE entity list (14 entities per their slide 11) is recorded at master plan lines 38-39, but no DORMCARE migration set exists on file. Flagged as gap in sec 11.
- No ERD optimization decisions. Entity cut candidates live in master plan sec 2 D4 (lines 51, D4 row) and sec 5.1 (line 199). This package records which migration parts are stable vs must be revised after that optimization (sec 4).
- No actual scaffold, no SQL execution. All commands below are planned commands from `11` sec 3 and `16` sec 6, not run results.

---

## 2. Locked conventions (do not relitigate in D5/D6)

### 2.1 Primary keys and external references

- Internal PK: `BIGINT GENERATED ALWAYS AS IDENTITY`, per `08` line 5 and `11` line 13. `09` sec 7 R4 (line 160) confirms graded PKs stay bigint; uuid applies only to users/sessions rows per doc 13.
- External REST refs are scalar string codes as `TEXT UNIQUE NOT NULL`, per `08` line 5: `U-1205`, `U-1205-BR1`, `U-1205-BR1-B2`, `TEN-1205-03`. Scalar-only cross-system refs are also the locked integration model (master plan lines 30-31).

### 2.2 Money (locked)

- DB: `NUMERIC(12,2)` with `CHECK >= 0`, never float. Code: integer centavos. Source: `08` line 5, `04` lines 23-24, `12` lines 5-7, `09` line 5, `15` line 7.
- Conversion only at write (`c/100.0`) and read (`ROUND(x*100)`), per `12` line 7.
- Max bound 9,999,999,999.99 recorded at `09` line 15.
- Balances and states derived on read, never stored: `due = SUM(items)`, `paid = SUM(payments)`; paid if paid >= due; partial if 0 < paid < due; unpaid if paid = 0 and now <= due date; overdue if paid < due and now > due date. Source: `12` lines 5-7, `04` line 28, `08` lines 67-76 (views), `09` lines 19, 98.
- Corrections are reversals or new rows, never UPDATE of posted allocations or items. Source: `04` line 26, `12` lines 7, 27, `09` line 5.
- Largest Remainder (Hamilton) with tiebreak `tenancy_id ASC` guarantees `SUM(shares) = total`. Source: `04` lines 23-24, `12` lines 17-27, `09` line 15.
- Single exception to non-negative: `09` line 15 and `09` line 71 record `bill_item` kind `adjustment` allows negative reversals (`amount <> 0`). This disagrees with `08` line 49 (`CHECK >= 0` on all bill_item amounts). Flagged in sec 11, item F9. Lock one form before scaffold.

### 2.3 Timestamps (locked)

- All timestamps `TIMESTAMPTZ`, UTC stored, Asia/Manila display. Source: `08` line 5, `09` line 5, `09` lines 93-96 (paid_at, created_at `DEFAULT now()`).
- `created_at DEFAULT now()` everywhere; `updated_at` only on mutable config tables, per `09` line 5.
- Stay bounds use `DATERANGE` with `'[)'` convention (move-in inclusive, move-out exclusive); unbounded upper = open-ended. Source: `09` lines 21, 53, `08` line 43. Cycle `period_start` inclusive, `period_end` exclusive, per `09` line 21; `08` line 45 uses DATE `period_start/end` with `CHECK start <= end`.
- Test U-MID-2 in `15` line 11 pins the `'[)'` convention ("test fails first if convention changes").

### 2.4 Enums and codes (locked shape, values pending merge)

- Enums as `TEXT + CHECK`, per `08` line 5 and `09` line 5. No native Postgres enums (master plan line 155 lists native enums as deliberately skipped).
- Status value sets are NOT yet unified across 08/09. See disagreement register sec 11 (items F1, F5). Do not freeze enum value lists until the validator rulings (09 sec 7, lines 162-168) are adopted or rejected.

---

## 3. Migration 001-006 granular spec

Authority chain: `08` sec 0 (lines 7-14) locks the order; `11` sec 1 (lines 7-19) is the detailed expansion and explicitly states "`08` is authority, 09/03/12 deltas flagged" (`11` line 5). Where `11` adds fields beyond `08`, the added field is marked below as "(11-add)" or "(09-add)"; those are the unstable parts (see sec 4).

### 3.1 Dependency map

- 001 has no dependencies. Everything EXCLUDE-related depends on 001.
- 002 depends on nothing except 001 ordering (tables only reference each other intra-file: property -> rental_unit -> room -> bed_space).
- 003 depends on 001 (gist opclass for EXCLUDE) + 002 (FK targets for tenancy space refs). Stated at `11` lines 7, 15.
- 004 depends on 003 (bill, allocation, settlement FK tenancy) and 002 (charge FK unit/room, cycle scoping). Stated at `11` line 7.
- 005/006 depend on nothing in 001-004 DDL ("Nothing in 001-004 depends on 005/006 DDL", `11` line 7). 005/006 are infra (outbox/inbox/sessions/audit) consumed by billing/integration behavior, not by table FKs.
- Down-chain is strictly reverse: 004 -> 003 -> 002 -> 001 for the graded set (`11` line 7); full chain 006 -> 005 -> 004 -> 003 -> 002 -> 001 when infra ships (derived from `11` lines 11-19 ordering + `08` lines 7-14).

### 3.2 Migration 001: `001_gist_first.sql`

Contents (`08` line 9, `11` line 11):
- Exactly one statement: `CREATE EXTENSION IF NOT EXISTS btree_gist;`
- No tables, no grants, no indexes. Stated at `11` line 11.
- Purpose: provides the gist opclass for `bigint =` used by the three partial EXCLUDE constraints in 003. Without it, 003 fails at CREATE time. Stated at `11` line 7 ("003 fails at CREATE without it").

Dependencies: none.

Down: `DROP EXTENSION IF EXISTS btree_gist;`, valid only after 004-002 are down, so 001 goes last in the down-chain (`11` line 11).

Drizzle note: hand-written extension SQL journaled first (`11` line 11).

Stability: STABLE. No ERD optimization touches this file. No 08/09 disagreement on it.

Acceptance: after migrate, `verify \dx` shows btree_gist (`11` line 11: "`bun run db:migrate` on DATABASE_URL_DIRECT only never pooled, verify `\dx`").

### 3.3 Migration 002: `002_hierarchy.sql` (property -> rental_unit -> room -> bed_space)

Object list (`08` lines 31-37, expanded at `11` line 13):

- `property`: `property_id` BIGINT identity PK; `property_code` TEXT UQ (example `PROP-GUADALUPE-01`); `name` TEXT NOT NULL; `address` TEXT NOT NULL; `created_at`. Per `08` line 31, `11` line 13.
- `rental_unit` (SQL name for entity "unit", to avoid keyword confusion, `08` line 33): `unit_id` PK; `property_id` FK NOT NULL; `unit_code` TEXT UQ (`U-1205`); `unit_no` TEXT NOT NULL; `capacity` INT `CHECK > 0`; `status` CHECK (`AVAILABLE`, `OCCUPIED`, `RESTRICTED`, `MAINTENANCE`); `created_at`; UQ (`property_id`, `unit_no`); index (`property_id`). Per `08` line 33, `11` line 13.
- `room`: `room_id` PK; `unit_id` FK NOT NULL; `room_code` TEXT UQ (`U-1205-BR1`); `room_no` TEXT NOT NULL; `room_type` CHECK (`studio`, `bedroom`, `common`); `capacity` INT `CHECK > 0`; `has_ac` BOOLEAN DEFAULT false; `status` same enum; `created_at`; UQ (`unit_id`, `room_no`); index (`unit_id`). Per `08` line 35, `11` line 13.
- `bed_space`: `bed_space_id` PK; `room_id` FK NOT NULL; `space_code` TEXT UQ (`U-1205-BR1-B2`); `bed_label` TEXT NOT NULL; `status` same enum; `created_at`; UQ (`room_id`, `bed_label`); index (`room_id`, `status`). Per `08` line 37, `11` line 13.

Conventions inside 002 (`11` line 13): BIGINT identity PKs; scalar string codes as only external refs; TEXT+CHECK enums; `created_at` everywhere; plain FKs, no cascade. Capacity is config only; over-capacity is a booking-tx count-vs-capacity check (A4), not a CHECK constraint.

Dependencies: 001 ordering only (no gist objects in 002 itself, but file order fixed 001 -> 002).

Down: DROP in reverse intra-file order: `bed_space`, `room`, `rental_unit`, `property` (`11` line 13).

Drizzle note: author SQL, migrate on DIRECT; TS schema mirrors after (`11` line 13: "author SQL, migrate DIRECT; TS schema mirrors after").

Stability: MUST BE REVISED after ERD optimization. Every field-name and state-model disagreement between 08 and 09 lands in this file (see sec 4 table, rows 002-a through 002-d). The 09 validator (`09` line 164) explicitly says 08 needs a backfill pass for these names before scaffold.

### 3.4 Migration 003: `003_tenancy_ranges.sql` (tenant, rate, tenancy + EXCLUDE)

Object list (`08` lines 39-43, expanded at `11` line 15):

- `tenant`: `tenant_id` PK; `tenant_code` TEXT UQ (`T-001`); `full_name` TEXT NOT NULL; `contact` TEXT; `created_at`. Per `08` line 39, `11` line 15.
- `rental_rate`: `rate_id` PK; `amount` NUMERIC(12,2) `CHECK >= 0`; `currency` DEFAULT `PHP` `CHECK = 'PHP'`; `effective` DATERANGE NOT NULL `CHECK NOT isempty`; `note` TEXT; `created_at`. New row on rate change; tenancies pin `rate_id`. Per `08` line 41, `11` line 15.
- `tenancy`: `tenancy_id` PK; `tenancy_code` TEXT UQ (`TEN-1205-03`); `tenant_id` FK NOT NULL; `rate_id` FK NOT NULL; space refs `unit_id` / `room_id` / `bed_space_id` BIGINT FK NULL with `CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1)`; `stay` DATERANGE NOT NULL with `CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay))`; `status` CHECK (`active`, `ended`, `reserved`) DEFAULT `active`; `deposit` NUMERIC(12,2) DEFAULT 0 `CHECK >= 0`; `expected_move_out` DATE; `created_at`. Per `08` line 43, `11` line 15. Whole-studio solo uses one Room row of type `studio`; whole-unit uses the `unit_id` path (`08` line 43).
- Constraints on tenancy:
  - `tenancy_one_level CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1)` (`08` line 90, `11` line 15).
  - Lower-bound + non-empty CHECK on `stay` (`08` line 43, `11` line 15).
  - Three partial EXCLUDEs, one per space level: `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL)` plus room-path and unit-path equivalents (`08` lines 43, 91; `11` line 15). DDL excerpt for the bed path at `08` line 91.
- Indexes: GiST (`bed_space_id`, `stay`) + room/unit variants; btree (`status`, `tenant_id`, `room_id`, `bed_space_id`) (`08` line 43, `11` line 15; `09` line 53 lists GiST (`room_id`,`stay`), (`unit_id`,`stay`) and btree (`tenant_id`,`status`)).

Behavioral rules attached to 003 (not constraints): per-level double-book rejected at COMMIT (A4); cross-level overlap, capacity counts, and DORMCARE restriction blocks stay booking-tx checks outside the constraint (`11` line 15; `08` line 43: "Capacity counts and DORMCARE restriction blocks are tx checks outside the constraint"). History pattern: close `upper(stay)`, open new row on transfer, never UPDATE (`08` line 43, `11` line 15).

Dependencies: 001 (gist opclass) + 002 (FK targets). Stated at `11` lines 7, 15.

Down: DROP `tenancy`, `rental_rate`, `tenant`, only after 004 is down (`11` line 15).

Verify probe for 003 alone: overlap probe Q4 zero rows + `pg_constraint` shows one-level CHECK + 3 EXCLUDEs (`11` line 15).

Stability: MUST BE REVISED. Rate shape, tenancy status set, deposit column, tenant contact columns, and restriction interplay all disagree across 08/09 (sec 4 rows 003-a through 003-e). The space-state question (status enum vs restriction triple) also changes booking-tx checks even if the EXCLUDE text itself is stable.

### 3.5 Migration 004: `004_billing.sql` (cycle -> bill -> payment/bill_item -> charge -> rule -> allocation -> settlement -> history -> views)

This is the largest file. Object creation order inside the file is fixed (`11` line 7: "cycle -> bill -> payment/bill_item; charge + rule -> allocation; views last").

Object list (`08` lines 45-61, expanded at `11` line 17):

- `billing_cycle`: `cycle_id` PK; `cycle_code` TEXT UQ (`CYC-2026-09`); `period_start` / `period_end` DATE with `CHECK start <= end`; `status` CHECK (`open`, `locked`, `posted`) DEFAULT `open`; `locked_at`; `created_at`. Run locks the row `SELECT ... FOR UPDATE` in one tx. Per `08` line 45. 09-adds recorded at `11` line 17: `property_id` FK, billing/due dates, `run_idempotency_key` UQ, UQ (`property`, `period_start`).
- `bill` (header per tenancy per cycle): `bill_id` PK; `cycle_id` FK NOT NULL; `tenancy_id` FK NOT NULL; `total_due` NUMERIC(12,2) DEFAULT 0 `CHECK >= 0`; `due_date` DATE NOT NULL; `created_at`. UQ (`cycle_id`, `tenancy_id`) = one bill per tenancy per cycle (A3). Status derived on read. Per `08` lines 47, 93. 09-adds at `11` line 17: `bill_number` UQ, `kind` (`regular`/`final`), `issue_date`.
- `bill_item` (idempotent line): `bill_item_id` PK; `bill_id` FK NOT NULL; `cycle_id` FK NOT NULL; `tenancy_id` FK NOT NULL; `item_key` TEXT NOT NULL (`rent`, `util:CHG-EL-COMMON`, `verified:INSP-09-114`, `prev-balance`); `amount` NUMERIC(12,2) `CHECK >= 0`; `source_ref` TEXT; `created_at`. UQ (`cycle_id`, `tenancy_id`, `item_key`) = double-run guard (A3). Per `08` lines 49, 94. 09-adds at `11` line 17: `kind`/`description`/`allocation_id`-FK/`source_event_id`, negatives-for-adjustment. UQ-form conflict flagged, see sec 11 item F6.
- `utility_charge` (landlord bill to split): `charge_id` PK; `charge_code` TEXT UQ (`CHG-EL-COMMON`); `cycle_id` FK NOT NULL; `unit_id` FK NOT NULL; `room_id` FK NULL; `scope` CHECK (`unit`, `room`, `individual`); `total` NUMERIC(12,2) `CHECK >= 0`; `description` TEXT NOT NULL; `created_at`. Guard `CHECK ((scope='room' AND room_id IS NOT NULL) OR scope<>'room')`. Per `08` lines 51, 95 (excerpt form). 09-adds at `11` line 17: `utility_type`, `amount` (rename of `total`), `created_by`.
- `allocation_rule`: `rule_id` PK; `rule_name` TEXT NOT NULL; `method` CHECK (`included`, `equal`, `room_based`, `occupancy_day`, `fixed`); `params` JSONB DEFAULT `'{}'`; `created_at`. UQ (`rule_name`, `method`). Fixed validated in code. Per `08` lines 52, 95 (excerpt lists the UQ). 09-adds at `11` line 17: property/unit scope, `utility_type`, `is_active`, room_based guard.
- `utility_allocation` (3NF fact): `allocation_id` PK; `charge_id` FK NOT NULL; `tenancy_id` FK NOT NULL; `rule_id` FK NOT NULL; `amount` NUMERIC(12,2) `CHECK >= 0`; `inputs` JSONB NOT NULL snapshot (occupant_count, day weights, fixed amount/pct); `created_at`. UQ (`charge_id`, `tenancy_id`). Zero-variance per charge in one tx or ROLLBACK (A6). Reversals only. Per `08` lines 53, 95. 09 alternative at `11` line 17: typed columns instead of JSONB inputs (occupant_count, days_present/days_total, fixed_amount, fixed_pct). Lock one shape before scaffold.
- `payment`: `payment_id` PK; `bill_id` FK NOT NULL; `amount` NUMERIC(12,2) `CHECK > 0`; `transaction_reference` TEXT UNIQUE NOT NULL; `paid_at` DEFAULT now(); `created_at`. Multiple per bill. Tx: `SELECT bill FOR UPDATE`, INSERT, COMMIT. Per `08` lines 54, 96; `09` lines 87-100 (full column table); `12` sec 9 (lines 45-47).
- `deposit_settlement`: `settlement_id` PK; `tenancy_id` FK NOT NULL; `bill_id` FK NULL; `amount` NUMERIC(12,2); `kind` CHECK (`deposit_hold`, `deposit_apply`, `settlement`, `refund`); `created_at`. Verified DORMCARE damage lands as BillItem on final statement, settled here (A5). Per `08` line 59. NOTE: `11` line 17 truncates mid-column-list at 2000 chars ("kind CHECK ... (line truncated to 2000 chars)"). The full settlement shape (with `status` open/settled) lives at `09` lines 102-116. Flagged as tooling truncation, not a content conflict; use 09 sec 6.2 as the column authority until re-read.
- `occupancy_history` (append-only fact): `history_id` PK; `tenancy_id` FK NOT NULL; `event` CHECK (`assign`, `transfer_out`, `transfer_in`, `move_out`, `restrict`, `clear`); `space_snapshot` JSONB NOT NULL; `recorded_at` DEFAULT now(). Per `08` line 61; `09` lines 118-130 (full table + transfer sample rows).
- Derived views (created last in 004): `v_bill_paid` and `v_tenant_balance`, full text at `08` lines 67-76. Status derivation comment at `08` line 71.

Idempotency UNIQUEs in 004 (excerpts at `08` lines 93-96): UQ bill (`cycle_id`, `tenancy_id`); UQ bill_item (`cycle_id`, `tenancy_id`, `item_key`); UQ allocation (`charge_id`, `tenancy_id`); UQ payment (`transaction_reference`).

Billing tx boundary (behavioral, not DDL): `BEGIN; SELECT cycle FOR UPDATE; snapshot occupants; INSERT bill + items + allocations + outbox; verify SUM(alloc)=charge; COMMIT; ROLLBACK on mismatch. Never hold tx across HTTP.` Source: `08` line 99, `12` sec 7 (lines 37-39), `11` line 17 context.

Dependencies: 003 (tenancy FKs) + 002 (unit/room FKs) + 001 (no direct gist use in 004, but file order fixed).

Down: full 004 down before 003 down. Intra-file reverse: views, history, settlement, payment, allocation, rule, charge, bill_item, bill, cycle. Intra-file order is derived from the creation order at `11` line 7, not stated verbatim; confirm at scaffold.

Stability: MUST BE REVISED. This file carries the most 08/09 deltas (sec 4 rows 004-a through 004-g). The UQ-form choice, allocation snapshot shape, bill total stored-vs-derived, and cycle status set all change DDL text.

### 3.6 Migration 005: `005_outbox_inbox.sql` (+ sessions)

Contents (`08` line 63 infra paragraph, `11` line 19, `09` secs 7.2-7.4 lines 140-154):

- `outbox`: `outbox_id` PK, `aggregate` TEXT, `event_key` TEXT UQ, `payload` JSONB, `status` (pending/sent/failed/dead), `attempts`, `next_attempt_at`, `sent_at`, `created_at`. Per `11` line 19 and `09` line 150. `08` line 63 gives the short form (`aggregate`, `event_key` UQ, `payload`, `sent_at` NULL, `created_at`).
- `inbox`: `event_id` TEXT PK, `seq` (`CHECK >= 1` per `09` line 152), `space_ref` TEXT nullable, `occurred_at`, `payload` JSONB, `status` (processed/rejected_stale/failed), `result` JSONB, `received_at`. Per `11` line 19 and `09` line 152. `08` line 63 short form: `event_id` PK, `seq` BIGINT, `space_ref`, `payload`, `received_at`.
- `space_seq`: `space_ref` PK, `last_seq` BIGINT monotonic, `last_occurred_at`. Per `11` line 19 and `09` line 154.
- Sessions per doc 13 sec 3, shipped in 005. Full session column list at `09` lines 140-142 (uuid PK, token_hash, csrf, scope, idle/absolute expiry, rotation, revoke reasons, 5-live cap, cookie names). `08` line 63 short form (`session_id` PK, user_id, role CHECK, scope, expires_at, revoked_at NULL) is stale and superseded. See sec 11 item F11 and `09` line 160 (R2 ruling: "08 infra paragraph stale, superseded by this section + 13").
- Adjacent registries noted at `09` line 156 but not expanded: `services` registry and `service_nonce`. Decide at scaffold whether they ship in 005 or a later migration. Not found as DDL anywhere on file.

Down: DROP sessions/inbox/space_seq/outbox reverse order. Demo-branch down-migrate policy applies (sec 9).

Stability: PARTLY STABLE (outbox/inbox/space_seq shapes agreed between 11 and 09) except sessions (must adopt 09+13 shape, discard 08 short form) and the services/nonce question (open).

### 3.7 Migration 006: `006_audit.sql`

Contents (`08` line 63 infra paragraph, `11` line 19, `09` lines 144-146):

- `audit_log`: append-only; app role gets INSERT+SELECT only; BEFORE UPDATE/DELETE trigger RAISES; TRUNCATE revoked. Full column list at `09` lines 144-146 (`id` bigserial PK, created_at, actor_type/actor_id/actor_role, session_id, kid, action, target_type/target_id, property_id, before/after JSONB redacted, ip_hash, meta JSONB).
- `08` line 63 short form (`audit_id` PK, actor, action, target, before_row/after_row JSONB, created_at; index created_at) is stale per `09` line 160 R2 ruling.
- Coupling rule: billing run commits bill+items+allocs+outbox+audit in one tx; payment + audit one tx; ingest mutation + audit one tx; auth events post-commit singles; never hold tx across HTTP (`09` line 146).

Down: DROP trigger + table. 006 is first in the full down-chain.

Stability: MUST BE REVISED (adopt 09 column set + trigger/revoke form; discard 08 short form). Small file, one-pass fix.

### 3.8 Rollback order summary

- Up: 001 -> 002 -> 003 -> 004 -> 005 -> 006.
- Down (graded only): 004 -> 003 -> 002 -> 001 (`11` line 7).
- Down (full): 006 -> 005 -> 004 -> 003 -> 002 -> 001, with 001 last (`11` line 11).
- Policy constraint: down-migrate on demo branch only; never on local truth or Neon main mid-defense (`11` lines 19, 31; `16` lines 46-47). Every migration header states its reverse one-liner (`11` line 31).
- L1-L5 rollback ladder (seed bad, migration bad, api build bad, Neon branch bad, no network) at `11` line 35 and `16` sec 11 (lines 46-47). L2 is the migration-bad path: down one version demo-branch only + restore dump + re-migrate known-good.

---

## 4. Stable vs must-revise register (post-ERD-optimization)

Rule: STABLE parts can be authored now; MUST-REVISE parts wait for the merged ERD + validator-ruling adoption (09 sec 7 lines 162-168) and the OQ1-OQ8 resolutions (09 lines 168, OQ list). The 09 validator explicitly requires an 08 backfill pass before scaffold (`09` line 164).

| Migration | Part | Verdict | Reason / pointer |
|---|---|---|---|
| 001 | whole file | STABLE | single extension statement, no disagreement (`08` line 9, `11` line 11) |
| 002 | property columns (name/address vs property_name/address_line/city) | MUST-REVISE | `08` line 31 vs `09` line 31; validator rules 09 names win (`09` line 164) |
| 002 | unit shape (unit_no + stored capacity + status vs derived capacity, no status/unit_no) | MUST-REVISE | `08` line 33 vs `09` line 35; validator rules derived capacity, no status (`09` line 164) |
| 002 | room columns (room_no/room_type/common vs room_label/room_kind, restriction triple, no common) | MUST-REVISE | `08` line 35 vs `09` line 39; validator rules 09 names + restriction triple (`09` line 164) |
| 002 | bed columns (bed_label vs space_label, restriction triple, capacity question) | MUST-REVISE | `08` line 37 vs `09` line 43; validator rules 09 (`09` line 164) |
| 002 | space state model (status enum incl RESTRICTED on every level vs restriction_state + restricted_at/reason/last_seq, inbox-only writer, occupancy derived from stays) | MUST-REVISE | `08` lines 33-37 vs `09` lines 23, 39-43; delta logged at `11` line 9; blocks booking-tx checks and U-VAC/API-RES tests |
| 003 | tenant contacts (single contact TEXT vs split phone/email + partial UQ) | MUST-REVISE | `08` line 39 vs `09` line 49; validator rules 09 (`09` line 164) |
| 003 | rate shape (amount/effective daterange vs monthly_rent/is_active + property+space scope) | MUST-REVISE | `08` line 41 vs `09` lines 55-57; delta at `11` line 9; open OQ1 (rate time-range, `09` line 168) |
| 003 | tenancy status + deposit + dates (reserved/deposit/expected_move_out vs cancelled/deposit_amount/closed_at) | MUST-REVISE | `08` line 43 vs `09` line 53; deltas at `11` line 9; validator rules 09 (`09` line 164) |
| 003 | EXCLUDE text (3 partial gist excludes) + one-level CHECK + stay bounds | STABLE in text, UNSTABLE in interplay | constraint text agreed (`08` line 91, `11` line 15, `09` line 53); restriction-block interplay still tx-side and model-dependent |
| 004 | cycle (cycle_code + locked vs property-scoped + run_idempotency_key; status open/locked/posted vs open/posted) | MUST-REVISE | `08` line 45 vs `09` line 63; deltas at `11` lines 9, 17; open OQ7 (cycle lifecycle, `09` line 168) |
| 004 | bill (total_due stored vs totals derived + bill_number/kind/issue_date) | MUST-REVISE | `08` line 47 vs `09` line 67; delta at `11` line 9 |
| 004 | bill_item (UQ form + kind/description/allocation-FK/source_event + negatives) | MUST-REVISE | `08` line 49 vs `09` line 71; UQ-form conflict `11` line 9; open OQ6 (damage path, `09` line 168) |
| 004 | charge (total vs amount + utility_type/created_by; room-iff guard agreed) | MUST-REVISE (rename + adds) | `08` line 51 vs `09` line 75; delta at `11` line 9; open OQ4 (charge freeze, `09` line 168) |
| 004 | rule (name+method UQ vs property/unit/type/scope + is_active + room_based guard) | MUST-REVISE | `08` line 52 vs `09` line 79; delta at `11` line 9; open OQ2 (rule selection, `09` line 168) |
| 004 | allocation (JSONB inputs vs typed snapshot columns) | MUST-REVISE (lock one shape) | `08` line 53 vs `09` line 83; delta at `11` line 9 |
| 004 | views v_bill_paid + v_tenant_balance | STABLE in logic, REVISE identifiers if bill shape changes | view text at `08` lines 67-76; derived-status logic reaffirmed at `12` lines 5-7, `09` lines 19, 98 |
| 004 | settlement full columns (status open/settled, amount sign) | ADOPT 09 (11 truncated) | `11` line 17 truncated; authority `09` lines 102-116; open OQ5 (deposit lifecycle, `09` line 168) |
| 005 | outbox/inbox/space_seq | STABLE | 11 and 09 agree (`11` line 19, `09` lines 150-154) |
| 005 | sessions | MUST-REVISE (adopt 09+13, discard 08 short form) | `08` line 63 vs `09` lines 140-142; ruling R2/R3 at `09` line 160 |
| 005 | services registry + service_nonce | OPEN (not found as DDL) | noted at `09` line 156 only; decide at scaffold |
| 006 | audit_log | MUST-REVISE (adopt 09 column set + trigger/revoke) | `08` line 63 vs `09` lines 144-146; ruling R2 at `09` line 160 |

ERD-optimization interaction: the prof's "trim/merge the 16 entities" (master plan lines 15-16) can only shrink or fold graded tables in 002-004. 001/005/006 are infra and out of the graded ERD by design (master plan line 199: "infra tables excluded from the conceptual ERD but present in DDL"). Planned fold candidates (Deposit/Settlement, Rental Rate, Utility Charge/Rule/Allocation, Billing Cycle derived-vs-kept, Occupancy History kept-vs-view, Property level) are listed at master plan line 51 (D4). Each accepted fold deletes or merges a 002-004 object above and must update the merge log (master plan line 199), the data dictionary, the constraint catalog, and the seed counts in sec 6.

---

## 5. btree_gist, EXCLUDE, and DATERANGE specifics

### 5.1 btree_gist

- Statement: `CREATE EXTENSION IF NOT EXISTS btree_gist;` as the entire 001 (`08` line 9, `11` line 11).
- Why: the three EXCLUDE constraints in 003 need the gist opclass for `bigint =` (tenancy space refs are BIGINT FKs). `11` line 7 states 003 fails at CREATE without it.
- Drizzle: hand-written extension SQL journaled first (`11` line 11).
- Verify: `\dx` after migrate (`11` line 11).
- Env rule: migrate on DIRECT only, never pooled (`11` lines 11, 31; `16` lines 27, 39).
- Down position: last (`11` line 11).

### 5.2 EXCLUDE constraints (003)

- Canonical bed-path text (`08` line 91): `ALTER TABLE tenancy ADD CONSTRAINT no_overlap_bed EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL);`
- The room-path and unit-path partial equivalents are required but their constraint names are not on file. `08` line 43 and `11` line 15 require them ("plus equivalent partial excludes for room/unit paths", "three partial EXCLUDEs"); `09` line 53 confirms the GiST index variants. Name them at scaffold (suggested `no_overlap_room`, `no_overlap_unit`) and record the choice in the constraint catalog (master-plan D4 deliverable, line 97).
- Semantics: same-bed overlapping stays rejected at COMMIT (A4). Cross-level overlap, capacity counts, and restriction blocks are NOT in the constraint; they are booking-tx checks (`11` line 15, `08` line 43).
- Tests that pin this: API-OVL-1 (overlapping same-bed stay 409 via EXCLUDE, `15` line 15), API-OVL-2 (transfer close-before-insert never self-trips, `15` line 15), Q4 overlap self-join zero rows (`15` line 19).
- Verify probe after 003: Q4 overlap probe zero rows + `pg_constraint` shows one-level CHECK + 3 EXCLUDEs (`11` line 15).

### 5.3 DATERANGE specifics

- Column: `tenancy.stay` DATERANGE NOT NULL with `CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay))` (`08` line 43).
- Convention `'[)'` throughout (`09` line 21). Lower bound always set; unbounded upper = open-ended (`09` lines 21, 53).
- Rate `effective` DATERANGE in 08 (`08` line 41) vs `is_active` bool in 09 (`09` lines 17, 57). Unresolved OQ1 (`09` line 168). The stay convention itself is stable; the rate convention is not.
- Transfer pattern: close `upper(stay)` on old row + open new row, never UPDATE (`08` line 43, `11` line 15, `09` lines 53, 128).
- Seed stays: September billing stays are `daterange('2026-09-01','2026-10-01','[)')` (`08` line 80, `11` line 23). Demo sec13 adds one mid-cycle 2026-09-15 move-in for the occupancy-day vs equal proof (`11` line 25) and one room transfer (close upper + open new, history 2+ rows, `11` line 25).
- Overlap self-join check form: `a.stay && b.stay` same tenant, expect 0 rows (`15` line 19; `11` line 33: "same-tenant overlap self-join (stay &&) 0 rows").

---

## 6. Seed catalog (D6)

Order fixed, never out of order: migrations 001-006 -> db:seed:1205 -> db:seed:sec13 -> db:verify green (`11` line 31; `16` lines 15, 27). Both seeds target `CYC-2026-09`, daterange 2026-09-01/2026-10-01, period [2026-09-01, 2026-10-01) (`11` line 21).

Rerun safety: same natural codes every run; reset-first (TRUNCATE cascade + re-seed + re-run billing) is the demo default; upsert alternative is `ON CONFLICT DO NOTHING` (dims, charges, tenancies) or `DO UPDATE` versioned fields only; billing inserts rely on hard UNIQUEs, never app checks (`11` line 27).

### 6.1 seed_unit1205 (billing proof, full 6, split 4-1-1)

Build the full 6-occupant snapshot that the money gates assert on. Source lines: `11` line 23 (counts), `08` lines 80-82 (example rows + totals), `04` lines 32-35 (worked split + statement + remainder), `12` lines 53-55 (centavo worked split).

Row counts (exact, from `11` line 23):

- 1 property: `PROP-GUADALUPE-01`.
- 1 unit: `U-1205`, no 1205, cap 6, OCCUPIED (08-shape status; 09-shape drops status, see sec 11 F1).
- 3 rooms: `BR1` master cap 4 AC true; `BR2` cap 1 AC true; `BR3` cap 1 AC false. Room codes `U-1205-BR1/BR2/BR3` (`08` line 80, `11` line 23).
- 6 beds: `BR1-B1..B4` + `BR2-B1` + `BR3-B1` (`11` line 23).
- 6 tenants: `T-01..T-06` (`11` line 23; note code-format disagreement with `T-001` at `08` line 39 and `T-0001` at `09` line 49, see sec 11 F12).
- 6 rates: one row per tenancy, 4000-4200 PHP, effective September daterange (`11` line 23).
- 6 tenancies: `TEN-1205-01..04` on BR1 B1..B4 + `TEN-1205-05` on BR2-B1 + `TEN-1205-06` on BR3-B1; bed_space path (`num_nonnulls = 1`); stay [2026-09-01, 2026-10-01); active; deposit + expected_move_out set (`11` line 23).
- 1 cycle: `CYC-2026-09`, 2026-09-01/30, locked at run (`11` line 23; locked-status wording vs 09 open/posted, see sec 11 F5).
- 5 charges, all on cycle + unit U-1205 (`11` line 23): `CHG-EL-COMMON` unit 3000.00 + `CHG-AC-BR1` room BR1 2400.00 + `CHG-AC-BR2` room BR2 900.00 + `CHG-WA-UNIT` unit 1200.00 (200.00 x6) + `CHG-NET-UNIT` unit 1500.00 (250.00 x6). The 08 example (`08` line 82) names only the first three charges; the water/internet charges are added by `11` line 23 to support the 5550 statement lines.
- 3 rules: equal/unit + equal/room + individual; each allocation stores `rule_id` + inputs (`11` line 23).
- 23 allocations: common 500.00 x6 + master AC 600.00 x4 + Bed2 AC 900.00 x1 + water 200.00 x6 + internet 250.00 x6 (`11` line 23). Arithmetic: 6 + 4 + 1 + 6 + 6 = 23.
- 6 bills: one per (cycle, tenancy) UQ (`11` line 23).
- TEN-1205-01 statement items, 6 lines (`11` line 23): rent 4000.00 + util common 500.00 + util master AC 600.00 + util water 200.00 + util internet 250.00 + prev-balance 0.00, each with `item_key` under UQ.
- Remainder case baked into the seed narrative: 120500c/6 = 20083c rem 2; two tenancies get 20084c, four get 20083c; tiebreak id ASC; float 200.83x6 = 1204.98 fails by 2c (`08` line 82, `11` line 23, `04` line 35, `12` line 55).

Expected money numbers (asserted by verify, `11` line 33; `15` lines 11, 19):

- Master tenant (BR1): 500 + 600 = 1100.00.
- BR2 tenant: 500 + 900 = 1400.00.
- BR3 tenant: 500 + 0 = 500.00.
- Statement TEN-1205-01: 4000 + 500 + 600 + 200 + 250 + 0 = 5550.00 with rule_id + inputs per line (`08` line 82: "with rule_id + inputs per line (A2)").
- Allocations sum 6300.00 (unit-test U-A1 pins this: `15` line 11).

Grid note (known staging conflict): the seed plants 6/6 for billing proof; the 4/6-with-master-vacancy grid is staged by ending one BR1 tenancy `upper(stay)` before the occupancy query, yielding the first transfer_out/move_out history row (`11` line 23). This display moment cannot coexist with the six-occupant billing snapshot in one cycle; order separately, gate stays 6 (`11` line 33; `15` lines 19 M-6, 23). Do not regress the gate to 4/6.

### 6.2 seed_demo_sec13 (remaining 4 units, staggered + carry-over + DORMCARE pre-stage)

Source: `11` line 25 (full paragraph), `11` line 27 (rerun/branch notes), `15` lines 21-23 (M-3 run 2, Q6).

Contents:

- 4 units: `U-STU-SOLO` cap 1 AC; `U-STU-SHRD` cap 2; `U-2BR-05` cap 5 (BR1 4 + BR2 1); `U-2BR-06` cap 6 (BR1 4 + BR2 2) (`11` line 25).
- 6 rooms: solo 1 studio; shared 1 studio; 2BR-05 2 rooms; 2BR-06 2 rooms; master AC true, small mixed (`11` line 25).
- 14 beds: 1 + 2 + 5 + 6 (`11` line 25).
- 14 tenants + 14 tenancies, full fill: `TEN-SOLO-01`, `TEN-SHRD-01..02`, `TEN-2BR05-01..05`, `TEN-2BR06-01..06` (`11` line 25).
- Stagger cases inside the 14: one mid-cycle 2026-09-15 move-in (occupancy-day vs equal proof); one prev-balance > 0 item (carry-over); one room transfer (close upper old bed + open new row, never UPDATE; history 2+ rows transfer_out/transfer_in ordered by move_in) (`11` line 25).
- Run-2 charges: per unit, one cycle: one unit common + one room AC per AC room, same equal rules (`11` line 25).
- Verified DORMCARE damage (pre-staged, landlord-verified, one tx + audit): as `verified:<INSP-ref>` individual item on the moving-out tenant final statement (`11` line 25; `15` line 15 API-MO-2 pins "exactly one item on final statement + audit row").
- DORMCARE pre-stage so the demo never stalls (`11` line 25): one restriction/clearance pair pre-staged in inbox + applied to one bed (restrict sets RESTRICTED, excluded from denominator like vacant; clear returns AVAILABLE); replay original event_id/seq returns original; stale seq gets 409; retry gets 200 original.
- Full-fill counts for sec13 alone (`11` line 25): 4 units / 6 rooms / 14 beds / 14 tenants / 14 tenancies / 1 shared cycle / 6+ charges / allocations per charge / 14 bills / transferred tenant 2+ history rows.
- Combined 5-unit totals (`11` line 25): 5 units / 9 rooms / 20 beds / 20 tenants / 20 tenancies full fill. Zero-dupes proof counts after second seed + billing (`11` line 27): 20 tenancies, 6+14 bills, items/allocs unchanged.

### 6.3 Golden payload: 1205-split.json

- Placement: `contracts/examples/1205-split.json` (master plan line 183: "contracts/ <- openapi.yaml, zod/, event-catalog.md, examples/1205-split.json"; D6 line 99: "1205-split.json golden").
- What it must contain (derived from `08` line 82 + `11` line 23 + `04` lines 32-35; no existing JSON file on record, so this is a build spec, not a quote):
  - Cycle `CYC-2026-09`, unit `U-1205`, the 5 charges with totals, the 23 allocations with per-tenancy shares, the three asserted per-tenant totals (1100.00 / 1400.00 / 500.00), the TEN-1205-01 6-line statement summing to 5550.00, the remainder case (120500c/6 -> two 20084c + four 20083c, tiebreak tenancy_id ASC), and the method/rule per line (equal/unit, equal/room, individual).
  - Row-count assertions alongside (sec 6.1 counts) so `db:verify` and `db:seed` can diff golden vs live.
- Not found on file: no existing 1205-split.json exists in `01-RENTRACK-Group4/`. Stated as not found.

---

## 7. Verify-SQL set (Q1-Q6 equivalents with expected results)

Runner: `db:verify` (planned npm/bun script; commands at `16` line 27: "`db:verify` (occupancy+money+history+replay)"). Save raw outputs before every rehearsal + defense (`15` line 19: "save raw output"). `11` sec 3 lines 31-33 define the 5-check gate `db:verify` must carry (occupancy, money, history, replay, payments-serialize; notes the `16` sec 6 four-name vs sec-12 five-check wording drift). `15` sec 3 line 19 defines Q1-Q6 with pass rules ("Q1b/Q2/Q3/Q4b zero rows; Q1a/Q4a/Q5/Q6 exact").

### Q1a occupancy (A1/A4 input)

- Query: per-room room_code/capacity/occupants for U-1205 (`15` line 19).
- Expect: master 4/4, bed2 1/1, bed3 1/1, unit total 6 (`15` line 19; `11` line 33: "U-1205 billing snapshot master 4/4 bed2 1/1 bed3 1/1 unit total 6").
- Gate stays 6 even though a 4/6 vacancy grid moment is staged separately (`11` line 33; `15` line 23 M-6).

### Q1b over-capacity (A4)

- Query: active-vs-capacity HAVING count > capacity (`15` line 19; `11` line 33: "over-capacity HAVING count > capacity 0 rows").
- Expect: 0 rows.

### Q2 zero-variance (A6)

- Query: per-charge total vs SUM(alloc) HAVING mismatch; also catches unallocated charges (`15` line 19; `11` line 33: "per-charge SUM != total + unallocated check 0 rows").
- Expect: 0 rows.
- Money gates alongside Q2 (`11` line 33): 1205 1100/1400/500 exact; 5550 exact.

### Q3 idempotency after double run (A3/replay)

- Queries: dup groups on bill_item (cycle,tenancy,item), allocation (charge,tenancy), inbox event_id (`15` line 19; `11` line 33).
- Expect: all 0 rows.
- UQ-form caveat: the grouped columns above follow the 08/03 UQ form. If the 09 UQ form (bill_id,item_key) is adopted (sec 11 F6), the bill_item dup-group columns change to (bill_id,item_key). Lock the form first, then freeze the Q3 text.
- Replay wording rule (`11` line 33): same-key replay is dedup 200 original (15 API-IDEM-1); hard 409 only for stale seq / older occurredAt (API-IDEM-2); no new rows either path. `06`-style "rejected" wording is scoped to the stale path only.

### Q4 history (A5 transfer)

- Queries: moved-tenant rows ordered by move_in (expect 2+, exactly one open with upper NULL active); same-tenant overlap self-join `a.stay && b.stay` (expect 0 rows) (`15` line 19; `11` line 33).
- Transfer sample rows: `09` lines 128-130 (transfer_out + transfer_in pair with space snapshots).

### Q5 FOR UPDATE concurrency (IM Mod5)

- Script: two sessions SELECT bill FOR UPDATE (B blocks on A lock, pg_locks visible); A inserts 3000.00 commits; B unblocks inserts 2550.00 commits; reconcile bill 5550.00 paid, balance 0.00, status paid, B demonstrably waited (`15` line 19; `11` line 33).
- Rollback variant: second fails -> ROLLBACK -> one payment, balance unchanged (`11` line 33; `15` line 19 context).
- Note: `11` line 33 records that `16` sec 6 names 4 checks while the sec-12 checklist requires 5 including payments-serialize. Carry all 5 in `db:verify`.

### Q6 A5 audit (verified charge + restrict/clear order)

- Query: exactly one verified_charge item on the ending tenancy (dup callback causes no count change); audit_log shows RESTRICT then CLEAR in order, append-only (`15` line 19; `11` line 33 context via API-MO-2/API-RES-1/2).
- DORMCARE pre-stage dependency: sec 6.2 restriction/clearance pair.

### Unit-test companions (not SQL, but gate-linked)

- `15` line 11 lists the Vitest companions that must stay green alongside Q1-Q6: U-A1 split, U-A2 statement, U-REM-1/2/3 remainder, U-TIE ordering, U-VAC-1/2 vacancy, U-MID-1/2 mid-cycle, U-FIX-1/2/3 fixed, U-DUP-1/2 double-run, U-ZVAR-1 zero-variance ROLLBACK, U-SCOPE-1 scope leak, U-STATE-1 derived states.
- Exit-criteria mapping at `15` line 27: A1 needs U-A1+Q1a; A2 needs U-A2; A3 needs U-DUP-1+Q3; A4 needs CAP-1+OVL-1+Q1b; A5 needs MO-1/2+RES-1/2+Q6; A6 needs U-ZVAR-1+Q2.

---

## 8. Drizzle workflow policy (generate vs migrate vs push per environment)

Policy assembled from `11` lines 11, 13, 31 and `16` lines 27, 39. Nothing below was executed; these are planned commands.

- Authoring: hand-write SQL for 001 (extension) and for gist/EXCLUDE/trigger objects; Drizzle Kit journals it first (`11` line 11). For 002-004, `11` line 13 states "author SQL, migrate DIRECT; TS schema mirrors after", meaning SQL leads and the TS schema follows. This is the reverse of a generate-first flow; record the choice in an ADR (stack-lock ADR already covers "Drizzle choice" per master plan line 117, but the SQL-first nuance is not on file).
- `db:migrate` (drizzle-kit): runs on DATABASE_URL_DIRECT (session/direct string) only, never pooled (`11` lines 11, 31; `16` lines 27, 39: "Batch/seeds/verify on DIRECT (session) string; demo traffic pooled; never migrate over pooled").
- `db:seed:1205` then `db:seed:sec13`: batch seeds on DIRECT (`11` line 31; `16` line 15: "batch + seeds direct/session").
- `db:verify`: runs on DIRECT for gating (`11` line 31).
- Pooled `DATABASE_URL`: app + demo traffic only (`11` line 31; `16` line 39).
- `drizzle-kit push` (prototype push without journal): not authorized anywhere on file. Not found as an allowed command. Policy: never push to shared branches (Neon main, demo branches under gate); local throwaway experimentation only, and even then prefer migrate-from-clean. Record this ban in CONTRIBUTING.
- Applied files immutable; fixes become new migrations (`11` line 11).
- Env vars (names only, per `16` lines 17-19): DATABASE_URL (pooled demo / local dev), DATABASE_URL_DIRECT (migrations + batch seeds only), TEST_DATABASE_URL (named in master plan line 131 O1; not expanded in 16, flag as wire-up item), SESSION_SECRET 32B+, DORMCARE_HMAC_SECRET, DORMCARE_BASE_URL, PORT 3000, NODE_ENV, OUTBOX_* knobs, VITE_API_BASE_URL, VITE_DEMO_UNIT default 1205. Never secrets or DATABASE_URL* in web bundle, logs, or committed docs (`16` line 19).
- Dual-run gate on every merge + pre-defense (`16` lines 23-24): bun install --frozen-lockfile; typecheck + test; node v22.x; node ./dist/index.js smoke GET /v1/health 200; rg `from ["']bun:` and `Bun\.` clean (no bun:* imports, no Bun.* APIs, no bun:test in shipped code).

---

## 9. Reset, dump, warm, and freeze gates before demo

### 9.1 Reset

- Procedure: drop + recreate + migrate 001-006 + verify (`11` line 31: "Reset: drop + recreate + migrate 001-006 + verify").
- Between runs: snapshot restore or seed rerun only, never hand-edit money; any manual touch logged as defect even if the run recovers (`15` line 23 M-5; `11` line 31: "never hand-edit money").
- Rerun guards re-asserted after reset: UQ bill(cycle,tenancy) / UQ bill_item / UQ allocation(charge,tenancy) + zero-variance in-tx or ROLLBACK / UQ payment(transaction_reference) + SELECT bill FOR UPDATE / UQ outbox(event_key) + inbox(event_id PK) + space_seq ordering (`11` line 27).

### 9.2 Dump gate (no dump, no demo)

- `pg_dump -Fc` on local + neon-direct (never pooled) into `backups/` (gitignored, max 3 files, date+branch names) within 1h pre-defense (`16` lines 33-35; `11` line 35).
- Restore: `pg_restore -c` + `db:verify` re-gate; post-restore money gate is mismatch 0 rows + 1205 1100/1400/500 + 5550 (`11` line 35; `16` line 35).
- Retention: keep defense-day dump until grades post; delete rehearsal dumps with branches (`16` line 35; `11` line 35).

### 9.3 Warm-compute gate (T-5min)

- Neon suspends idle; cold start costs demo seconds. At T-5min: GET /v1/health + one occupancy read on the demo branch, confirm <500ms, 60s ping loop until start (`16` lines 37-39; `11` line 31: "Warm T-5min ... confirm <500ms, 60s ping loop until start").

### 9.4 Freeze gate (48h)

- No `bun add` / version bumps within 48h of defense; seed-data or copy fixes only (`11` line 31; `16` line 27).
- Post-freeze change invalidates the exit set; full re-run before the tag moves (`15` line 27 item 7).

### 9.5 Pre-defense checklist (all green or stop)

- Full list at `16` lines 49-51: main clean + rg bun: clean; Neon demo branch from main migrated direct; seeds in order; db:verify green (partial occupancy, money zero rows, history 2+, replay rejected, payments serialize); pg_dump recorded; api boots node ./dist/index.js /v1/health 200; web dist preview grid+statement+history; worker drained zero then stopped; warm loop T-5 one sub-500ms read; rollback copies present (prior dists, dump, local fallback seeded).

---

## 10. Branch workflow for demo databases (git + Neon)

Source: `11` line 31 (branch lifecycle paragraph), `16` sec 3 (lines 13-15), `16` sec 11 (lines 46-47), rehearsal checklist `15` lines 21-23.

- Main invariant: git main always clean seed (only reviewed migrations + seeds merge; never rehearse dirty on main). Neon main branch mirrors clean seed (`16` lines 13-15; `11` line 31).
- Rehearsal = git demo branch + Neon `demo-YYYYMMDD-initials` branched from Neon main (`11` line 31; `16` line 15).
- Run order on the branch: migrate -> seed 1205 then sec13 -> rehearse -> pg_dump -> demo -> delete Neon branch within 24h post-defense (`11` line 31; `16` lines 13-15).
- Post-demo fixes land on main via PR only (`11` line 31).
- Demo-eligibility gate on every branch: migrations 001-006 -> db:seed:1205 -> db:seed:sec13 -> db:verify green (`11` line 31: "Run order fixed never out of order").
- Failure paths: L4 Neon branch bad = abandon, fresh `demo-*-b` from main, migrate+seed+verify (~5min), switch URLs, re-warm, delete broken (`11` line 35; `16` line 47). L5 no network = local PG16 truth with identical seed, VITE_API_BASE_URL to localhost, unchanged script, state fallback aloud (`11` line 35; `16` line 47).
- Naming: rehearsal/demo branches `demo-YYYYMMDD-initials`; retry branch appends `-b` (`11` line 35: "fresh demo-*-b from main").
- Deletion: delete Neon branch within 24h post-defense; delete demo-* except the kept dump record; post-incident log the fired level in group chat and merge only the fix to main (`11` line 35; `16` line 47).
- Worker posture during scripted runs: worker STOPPED during scripted Run 1/2 clicks, RUNNING only for the one live retry line; pre-staged charge + restriction/clearance means demo never blocks on network (`16` lines 29-31).

---

## 11. Disagreement register: every place 08, 09, 11 disagree

`11` line 9 already logs the delta set ("Known deltas to lock before scaffold (08 vs 09/03/12)"). `09` sec 7 validator (lines 162-164) rules that 09 names win for the listed objects and orders an 08 backfill pass before scaffold. Each item below names the files + lines on both sides and the ruling or open status. Nothing here is resolved by this package; each needs an explicit lock decision at scaffold (G1 scope+schema freeze, master plan line 240).

- F1 Space state model. 08 (lines 33-37): `status` enum with AVAILABLE/OCCUPIED/RESTRICTED/MAINTENANCE on unit, room, and bed_space. 09 (lines 19, 23, 39-43): `restriction_state` clear/restricted + `restricted_at`/`restriction_reason`/`last_dormcare_seq`, inbox-only writer, occupancy derived from stays. Delta logged at `11` line 9. Validator does not explicitly rule on status-vs-restriction_state beyond listing 09 wins for room/bed shapes (`09` line 164); the state-model choice is the highest-risk lock in D5 because it changes 002 DDL, booking-tx checks, denominator queries (12 sec 2 line 11: "bed unrestricted"), and U-VAC/API-RES tests.
- F2 Field names, hierarchy. 08 (lines 31-37): `name`/`address`, `unit_no`, `room_no`/`room_type`, `bed_label`. 09 (lines 31-43): `property_name`/`address_line`/`city`, no `unit_no`, `room_label`/`room_kind`, `space_label`. Delta logged at `11` line 9. Validator rules 09 names win (`09` line 164).
- F3 Unit capacity + status. 08 (line 33): stored `capacity` + `status` on unit. 09 (line 35): capacity derived = SUM room capacities, never stored; no status/unit_no columns. Delta logged at `11` line 9. Validator rules 09 (`09` line 164). Affects Q1b denominator source.
- F4 Rate shape. 08 (line 41): `amount` + `effective` DATERANGE. 09 (lines 17, 55-57): `monthly_rent` + `is_active` + property/space scope columns; tenancy pins rate_id; change = new row + old is_active=false. Delta logged at `11` line 9. Open OQ1 (`09` line 168: is_active bool vs effective daterange for mid-cycle move-in and retroactive correction).
- F5 Tenancy status + deposit + dates; cycle status. 08 tenancy (line 43): status active/ended/reserved + `deposit` + `expected_move_out`. 09 tenancy (line 53): status active/ended/cancelled + `deposit_amount` + `closed_at`, no reserved/expected_move_out. 08 cycle (line 45): status open/locked/posted + `cycle_code` + `locked_at`. 09 cycle (line 63): property-scoped + `run_idempotency_key` + status open/posted only. Deltas logged at `11` line 9. Validator rules 09 for tenancy and cycle (`09` line 164). Open OQ7 (cycle lifecycle: is locked real, `09` line 168).
- F6 Bill_item idempotency UQ form. 08 (line 49) + 03-side: UQ (cycle_id, tenancy_id, item_key). 09 (lines 25, 71): UQ (bill_id, item_key) with normalized bill_id FK + kind enum. `11` line 9 notes both forms and calls them "equivalent while bill stays UQ cycle/tenancy". Lock one form; Q3 dup-group columns follow the choice (sec 7).
- F7 Bill totals. 08 (line 47): `total_due` stored on bill. 09 (line 67): totals derived, never typed (+ bill_number, kind regular/final). Delta logged at `11` line 9. Affects views (08 sec 2) and Q5 reconcile wording.
- F8 Allocation snapshot shape. 08 (line 53): JSONB `inputs` snapshot. 09 (line 83): typed columns (occupant_count, days_present/days_total, fixed_amount, fixed_pct). Delta logged at `11` line 9. Validator lists allocation typed-columns as 09 win (`09` line 164). Affects U-A2 ("every line allocation_rule_id + inputs snapshot", `15` line 11) wording.
- F9 Bill_item amount sign. 08 (line 49): CHECK >= 0. 09 (lines 15, 71): kind=adjustment allows negatives (amount <> 0 AND (kind=adjustment OR amount > 0)). Validator lists the 09 bill_item shape as win (`09` line 164). Lock before CHECK authoring.
- F10 Charge/rule scoping columns. 08 charge (line 51): `total` + scope + room-iff guard only. 09 charge (line 75): `amount` + `utility_type` + `created_by`. 08 rule (line 52): UQ (rule_name, method). 09 rule (line 79): property/unit scope + utility_type + is_active + room_based guard (method<>room_based OR scope=room per `09` lines 79, 164 context; also `11` line 17). Deltas logged at `11` line 9. Open OQ2 (rule selection priority, `09` line 168) and OQ4 (charge freeze, `09` line 168).
- F11 Infra short forms vs expanded forms. 08 (line 63): one-line outbox/inbox/sessions/audit_log shapes. 09 (lines 134-154) + doc 13: full app_user/sessions/audit/outbox/inbox/space_seq shapes. `09` line 160 R2 rules the 08 infra paragraph stale and superseded. `09` line 160 R1 rules table name `app_user` canonical; R3 rules sessions ship in 005 and audit in 006 (doc 13's "007" is numbering drift); R5 pins argon2id p=1 over doc 02's p=2/4; R7 rules dead-letter as outbox status + alert line (no separate outbox_dead table); R8 rules cookie `__Host-rt_session` prod / `rt_session_dev` dev.
- F12 Tenant code format. 08 (line 39): `T-001`. 09 (line 49): `T-0001`. 11 seed (line 23): `T-01..T-06`. Three formats on file; lock one before seeds.
- F13 Seed charge count. 08 (line 82): 3 charges (common + 2 AC). 11 (line 23): 5 charges (adds water + internet for the 5550 statement). Not a contradiction once read together (11 extends 08), but the golden payload must carry all 5 or the 5550 cannot reconcile.
- F14 Grid count. 11 (line 23) plants 6/6; the 4/6 vacancy grid is a staged display moment. 11 (line 33) and 15 M-6 (line 23) resolve the conflict: order separately, gate stays 6. Flagged so nobody regresses the gate to 4/6.
- F15 Verify-count wording. 16 sec 6 names 4 checks; the sec-12 checklist requires 5 including payments-serialize. Logged at `11` line 33. Ruling in this package: db:verify carries all 5 (sec 7).
- F16 Replay wording. 06-style "rejected" vs 15 API-IDEM-1/2 distinction (200 dedup same-key vs 409 stale). Resolved at `11` line 33: scope "rejected" to the stale path only. Repeated in sec 7 Q3.
- F17 Truncation (tooling, not content). `11` line 17 deposit_settlement entry truncates mid-list. Authority for settlement columns is `09` lines 102-116 until re-read.
- F18 Method label spelling. 08/11/04 use `room_based` and `occupancy_day` in method CHECK lists (`08` line 52, `11` lines 17, 23, `04` line 18); 09 (line 13) uses `room_based` but `occupancy_day` vs hyphenated `occupancy-day` appears across 12 (`12` line 15: `occupancy_day`) and 09 rule samples. Minor, but CHECK text must match exactly; lock underscores.
- F19 OQ1-OQ8 ownership. The 8 open questions are logged at `09` line 168 (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race) and referenced from the master plan line 311 (OQ-G). Unsolved on file; each maps to a DDL lock in sec 4. Do not scaffold 002-004 until OQ1, OQ2, OQ4-OQ7 are ruled.

---

## 12. Acceptance checks (D5/D6 done criteria)

Each check names the evidence artifact (master-plan rule: "Done means I can see it", lines 223, 295-299; `15` line 7: "One assertion per acceptance claim; screenshots never count alone").

- AC-D5.1 Migrations apply cleanly on a fresh PG16 from 001 to 006 with captured output (psql log or migrate log). Source: master plan line 297; `11` line 31 run order.
- AC-D5.2 `\dx` shows btree_gist; `pg_constraint` shows one-level CHECK + 3 EXCLUDEs after 003 (`11` lines 11, 15).
- AC-D5.3 Down-chain verified on a scratch branch/clone: 006 -> 001 reverse applies without error; 001 drops last. Demo-branch-only rule observed (`11` lines 11, 31). Never run down on local truth or Neon main.
- AC-D5.4 Every migration header carries its reverse one-liner (`11` line 31).
- AC-D5.5 Constraint catalog + index plan (D4 companion, master plan line 97) lists every CHECK/UNIQUE/EXCLUDE/FK in 001-006 with name, type, table, columns, action, business rule ID, plus every index with purpose and supported query. Names for the room/unit EXCLUDEs recorded here (sec 5.2).
- AC-D6.1 `db:seed:1205` produces the exact sec-6.1 row counts (1/1/3/6/6/6/6/1/5/23/6) and money numbers 1100.00 / 1400.00 / 500.00 / 5550.00 (`11` line 23; `08` line 82; `04` lines 32-35).
- AC-D6.2 `db:seed:sec13` produces the sec-6.2 counts (4/6/14/14/14, combined 5/9/20/20/20) with the stagger cases present (mid-cycle 09-15, carry-over, transfer 2+ history rows, verified damage item, restriction/clearance pair) (`11` line 25).
- AC-D6.3 Golden `contracts/examples/1205-split.json` exists and diffs clean against live seed output (totals + remainder case + per-line rule refs).
- AC-D6.4 `db:verify` green: Q1b/Q2/Q3/Q4-overlap zero rows; Q1a/Q4-transfer-count/Q5/Q6 exact (`15` line 19; `11` line 33). Raw outputs saved (`15` line 19).
- AC-D6.5 Double-run proof: second seed + billing inserts 0 new rows (20 tenancies, 20 bills, items/allocs unchanged); allocation HAVING mismatch 0 rows; moved tenant still 2+ rows; same-key retry returns original, stale seq 409, bills/balances unchanged (`11` lines 27, 33).
- AC-D6.6 Dump + warm + freeze gates observed: pg_dump within 1h pre-defense recorded; T-5min sub-500ms warm read logged; 48h dependency freeze intact (`16` lines 33-39; `11` lines 31, 35).
- AC-D6.7 Exit-criteria linkage intact: A1-A6 mapped to U-*/Q* evidence per `15` line 27; two consecutive full rehearsals with no manual DB fixes (`15` line 23 M-7); zero open S1/S2 (`15` line 27).

---

## 13. Effort estimates (new planning judgment, not sourced)

Basis: Phase 2 is the "week of Oct 12" data-build week (master plan lines 244-247); prior planning estimate was ~4.5 weeks at ~3 sessions/week after the merge (master plan line 261). Estimates below assume the F1-F11 locks are decided at G1 and two people pair on DDL while one owns seeds. If locks slip, add one session per open F-item.

- Lock session (adopt/reject 09 validator rulings + OQ1/OQ2/OQ4-OQ7): 1 joint session, both subgroups. Output: ruling table signed in merge log.
- 001 + 005 + 006 (stable/small): 1 session. Mostly transcription + trigger/revoke verification.
- 002 + 003 (revise-heavy): 2 sessions. Field renames, state-model adoption, EXCLUDE naming, constraint catalog entries.
- 004 (largest): 2-3 sessions. UQ-form lock, snapshot-shape lock, bill-derived logic, views, settlement backfill from 09.
- Seeds (1205 + sec13 + golden JSON + row-count asserts): 2 sessions. Includes remainder/tiebreak fixtures and DORMCARE pre-stage rows.
- Verify SQL (Q1-Q6 text + saved-output harness + double-run/concurrency scripts): 1-2 sessions.
- Clean-PG16 end-to-end (migrate + seed + verify + down-chain on scratch + dump/restore rehearsal): 1 session. Must produce captured logs for AC-D5.1-AC-D6.4.
- Total: 8-10 working sessions across 2-3 people inside the Phase 2 week. Critical path is the lock session; no DDL transcription starts before it.

---

## 14. Open questions and gaps for the G1 freeze

- OQ1-OQ8 from `09` line 168 (rate range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race). Master plan OQ-G (line 311) assigns them to the team in Phase 1.
- DORMCARE-side migration set: not found. Their 14-entity list is at master plan lines 38-39; no 001-00N plan exists on file.
- TEST_DATABASE_URL wiring: named in master plan O1 (line 131) but not expanded in `16`. Confirm at scaffold whether disposable-schema API tests (`15` line 15: "disposable PG16 schema") use it.
- `services` registry + `service_nonce` DDL: noted at `09` line 156, DDL not found. Decide 005 vs later migration.
- Room/unit EXCLUDE constraint names: not found (sec 5.2). Name at scaffold.
- 1205-split.json: not found on file (sec 6.3). Author in D6.
- Exact-wording risk on all prof-feedback items: master plan lines 20-26 (no transcript; trim target and contract reading ambiguous). The D5/D6 impact is bounded (folds only touch 002-004 objects), but the lock session must re-derive counts by script per master plan line 199.

---

## 15. What to hand the builders

- This file (06) + the locked ruling table from the lock session (sec 13) + the constraint catalog D4.
- File order for the build PR(s): 001 -> 002 -> 003 -> 004 -> 005 -> 006, then seeds (1205, sec13), then golden JSON, then verify SQL, then the clean-PG16 evidence run. One-writer-per-folder per CONTRIBUTING precedent (master plan line 68).
- Reviewers check F1-F19 closure line by line; any post-freeze change follows the change log + parking lot (master plan lines 79, 287 RK7) and invalidates AC-D5.1-AC-D6.7 until re-run (`15` line 27 item 7).

(End of file)

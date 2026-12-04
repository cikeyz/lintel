# Lintel Database Query Optimization and Migration Checksum Guard

- **Document Version:** 1.1.0
- **Date:** December 3, 2026
- **Task ID:** BE-L2 (Issue #141)
- **Author:** Ma. Kristina M. Espina (Backend Lead)
- **Scope:** 32-Table Database Architecture Performance Baseline and Migration Checksum Verification

---

## 1. Executive Summary

Following the merge of Foundation PR #147 consolidating the Lintel database into 32 application base tables (27 domain tables and 5 infrastructure tables), this audit establishes:
1. Systematic performance benchmarking and query execution plan analysis (`EXPLAIN (ANALYZE, BUFFERS)`) for financial balance views and upkeep task queries.
2. Verification of existing index coverage demonstrating that core financial and upkeep queries operate well below the 15ms response target without requiring Migration 029.
3. Tamper-evident migration checksum verification (`scripts/verify_migration_checksums.py`, `db/schema_migrations.json`, and `lintel_meta.schema_migrations`) enforced by `db/pg.py` across the ordered migration chain (currently 001–028, extensible to future migrations).
4. Hardened runtime integration across fresh installations, verified legacy database upgrades, atomic migration recording, PostgreSQL advisory-lock concurrency protection, and Docker startup (`Dockerfile` and `docker/migrate.sh`).

---

## 2. Scoped Query Audit

### 2.1 Financial and Upkeep Views

The application uses four database views to maintain consistent calculations across billing, payments, credits, refunds, and damage repairs:

- **`v_bill_paid`**: Computes billed amount, payments applied, deposit deductions, credit applications, and credit forwards per bill. It derives bill status (`paid`, `partial`, `unpaid`, `overdue` relative to Asia/Manila current date) and remaining balance.
- **`v_tenant_balance`**: Aggregates balances from `v_bill_paid` grouped by `tenancy_id`.
- **`v_credit_refund`**: Resolves credit refund entries, payout tracking, and transaction references.
- **`v_repair_history`**: Links upkeep tasks of category `damage_repair` with damage reports and property assets.

### 2.2 Data Scoping Keys and Conservation Invariant

- **Indexed Scoping Keys**: Database views and tables expose indexed foreign keys (`tenancy_id` via `ix_bill_tenancy_id` and `ix_credit_refund_tenancy_id`; `property_id` / `unit_id` via `rental_unit` and `property_asset`) so application-layer queries can filter efficiently by tenant or property scope. Access control and role authorization are enforced in the application layer (Hono route handlers and property/tenancy scope checks), not by the SQL views themselves.
- **Conservation of Value**: The balance equation:
  $$\text{balance} = \text{billed} - \text{paid} + \text{credit\_forwarded} - \text{deposit\_applied} - \text{credit\_applied}$$
  maintains integer centavo totals without floating-point rounding drift.

---

## 3. Query Execution Benchmarks (EXPLAIN ANALYZE)

All queries were benchmarked on a seeded PostgreSQL 16 database (`lintel-ci-pg16`) running seeds `001_core1205` and `002_extra_demo`.

| Query Target | Execution Time | Planning Time | Shared Buffers Hit | Index Used | Performance vs 15ms Floor |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`v_bill_paid` (by `bill_id = 1`)** | **5.498 ms** | 14.798 ms | 13 | `pk_bill`, `uq_bill_item_key`, `ix_payment_bill_id`, `ix_credit_use_bill_id` | **2.7x faster** |
| **`v_bill_paid` (by `tenancy_id = 1`)** | **0.681 ms** | 2.395 ms | 7 | `ix_bill_tenancy_id`, `ix_payment_bill_id`, `ix_credit_use_bill_id` | **22.0x faster** |
| **`v_tenant_balance` (by `tenancy_id = 1`)** | **1.883 ms** | 6.897 ms | 7 | `ix_bill_tenancy_id`, `uq_bill_item_key`, `ix_deposit_settlement_bill_id` | **7.9x faster** |
| **`v_credit_refund` (by `tenancy_id = 1`)** | **0.060 ms** | 1.223 ms | 5 | `ix_credit_refund_tenancy_id` | **250x faster** |
| **`v_repair_history` (by `report_id = 1`)** | **0.320 ms** | 4.787 ms | 4 | `ix_upkeep_task_report_id`, `pk_damage_report` | **46.8x faster** |
| **`upkeep_task` (pending overdue)** | **0.200 ms** | 1.382 ms | 2 | `ix_upkeep_task_due_date` (partial) | **75.0x faster** |
| **`upkeep_task` (by report)** | **0.224 ms** | 0.648 ms | 4 | `ix_upkeep_task_report_id` | **66.9x faster** |
| **`credit_use` (by `bill_id`)** | **0.075 ms** | 0.566 ms | 5 | `ix_credit_use_bill_id` | **200x faster** |
| **`credit_use` (by `payment_id`)** | **0.090 ms** | 0.486 ms | 5 | `ix_credit_use_payment_id` | **166x faster** |
| **`credit_use` (by `refund_id`)** | **0.088 ms** | 0.535 ms | 5 | `ix_credit_use_refund_id` | **170x faster** |
| **`payment` (by `bill_id`)** | **0.062 ms** | 0.372 ms | 5 | `ix_payment_bill_id` | **241x faster** |

### Execution Plan Details

```
v_bill_paid (WHERE bill_id = 1)
Nested Loop Left Join  (cost=16.74..51.22 rows=1 width=320) (actual time=4.702..4.776 rows=1 loops=1)
  Buffers: shared hit=13
  ->  Index Scan using pk_bill on bill b (actual time=0.239..0.273 rows=1 loops=1)
  ->  Bitmap Heap Scan on bill_item using uq_bill_item_key (actual time=0.257..0.258 rows=5 loops=1)
  ->  Bitmap Heap Scan on payment using ix_payment_bill_id
  ->  Bitmap Heap Scan on deposit_settlement using ix_deposit_settlement_bill_id
  ->  Bitmap Heap Scan on credit_use using ix_credit_use_bill_id
Total Execution Time: 5.498 ms
```

---

## 4. Index Coverage and Optimization Analysis

### 4.1 Index Justifications

1. **`ix_upkeep_task_due_date` (`due_date` WHERE `status = 'pending'`)**:
   - Filtered partial index targeting overdue upkeep task queries.
   - Eliminates full table scans when retrieving pending maintenance or repair tasks by due date.
2. **`ix_upkeep_task_report_id` (`report_id` WHERE `report_id IS NOT NULL`)**:
   - Accelerates `v_repair_history` joins and report-scoped repair lookups.
3. **`ix_credit_use_payment_id`, `ix_credit_use_bill_id`, `ix_credit_use_refund_id`**:
   - Indexed foreign keys supporting polymorphic credit consumption (`bill_apply` and `refund_part`).
4. **`uq_bill_item_key` (`bill_id, item_key`)**:
   - Unique composite index enabling index-backed scans when summing billed line items in `v_bill_paid`.

### 4.2 Migration 029 Assessment

Because all benchmarked financial and upkeep queries execute between 0.06ms and 5.5ms (below the 15ms target floor), **no new database migration (029) is required**. Adding redundant indexes would increase write overhead on payment and upkeep inserts without measurable read benefit.

---

## 5. Migration Checksum Guard Architecture

To detect unintended edits, renaming, deletion, or out-of-order injection across SQL migrations:

1. **Deterministic Hashing**:
   - Line endings are normalized (`\r\n` to `\n`) before computing SHA-256 digests, ensuring identical hashes across Windows, Linux, and macOS.
2. **Recorded Manifest (`db/schema_migrations.json`)**:
   - Records every committed migration's version, filename, byte size, and SHA-256 hex digest.
   - `db/pg.py` validates the complete manifest against on-disk migrations before applying any pending migration.
3. **Dedicated Metadata Schema (`lintel_meta.schema_migrations`)**:
   - Applied migrations are recorded in `lintel_meta.schema_migrations` (`version`, `name`, `checksum`, `applied_at`, `source`) with check constraints enforcing valid 3-digit versions, 64-character lowercase hex SHA-256 digests, unique filenames, and `source IN ('applied', 'baselined_legacy')`.
   - Isolating metadata outside `public` preserves the 32 application base tables defined in the approved architecture and Drizzle schema mirror.
4. **Atomic Execution and Concurrency Safety**:
   - `db/pg.py` holds a session-level PostgreSQL advisory lock (`pg_advisory_lock`) across the entire `migrate()` execution so concurrent runners serialize cleanly without duplicate DDL or race conditions.
   - Each pending migration and its `INSERT INTO lintel_meta.schema_migrations` statement execute inside a single PostgreSQL transaction (injecting the `INSERT` before the migration's final top-level `COMMIT;`, or wrapping transactionless SQL in `BEGIN; ... COMMIT;`). If a migration fails, both its DDL and checksum record roll back completely.
5. **Tamper-Evident Verification CLI (`scripts/verify_migration_checksums.py`)**:
   - Default mode performs manifest-only verification against `db/migrations/`.
   - `--check-db` (or `--database <name>`) additionally verifies live PostgreSQL `lintel_meta.schema_migrations`, returning nonzero exit codes on mismatches, renamed migrations, unexpected recorded versions, non-contiguous history gaps, invalid metadata, uninitialized metadata, or pending unapplied migrations.
   - Human-readable output, `--json` output, and process exit codes report consistent statuses (`passed`, `pending`, `uninitialized`, `failed`, `error`).

---

## 6. Safe Legacy Baseline Policy and Trust Boundary

Existing pre-checksum databases (where `lintel_meta.schema_migrations` does not yet exist and `public` already contains tables) are **never** inferred from the presence of one or two tables:

- **Strict Fingerprint Validation**: Before baselining, `db/pg.py` inspects the exact set of `public` tables, exact set of `public` views (`v_bill_paid`, `v_credit_refund`, `v_repair_history`, `v_tenant_balance`), required post-consolidation columns, the `a_lock_allocation_configuration` trigger, and `lintel_app` role privileges.
- **Supported Verified Legacy Milestones**:
  - **Milestone 028** (exact 32-table consolidated schema + 4 views + 026–028 columns/privileges): baselines `001`–`028` atomically with `source = 'baselined_legacy'`.
  - **Milestone 026** (exact 37-table pre-consolidation schema + 4 views + 023–026 triggers/privileges): baselines `001`–`026` atomically with `source = 'baselined_legacy'`, then applies `027` and `028` atomically with `source = 'applied'`.
- **Rejection of Ambiguous or Partial Databases**: Any database that is partially migrated (for example, 001–003, 001–025, or 001–027), missing required objects/privileges, or contains unexpected tables in `public` is refused without creating `lintel_meta.schema_migrations` or modifying data. Similarly, if `lintel_meta.schema_migrations` already exists with zero rows on a non-empty database, `migrate()` rejects it as uninitialized metadata.
- **Explicit Trust Boundary**: `source = 'baselined_legacy'` documents that checksums were anchored to the verified repository migration files at upgrade time; it does not retroactively attest to the exact SQL bytes originally executed before checksum tracking existed. All subsequent migrations are recorded with `source = 'applied'`, and all future runs verify both `baselined_legacy` and `applied` entries against disk and manifest.

---

## 7. Docker Runtime Integration

The `migrate` build stage in `Dockerfile` packages `db/cli.py`, `db/pg.py`, `db/schema_migrations.json`, `db/migrations/`, and `scripts/verify_migration_checksums.py`.

On every stack startup, `docker/migrate.sh` executes:

```sh
python3 db/cli.py migrate
python3 scripts/verify_migration_checksums.py --check-db --json
```

- **Fresh databases**: validate the manifest, apply all ordered migrations atomically, record checksums (`source = 'applied'`), and verify database integrity before `seed` and `app` start.
- **Existing verified databases**: validate recorded checksums (or safely baseline a verified legacy 026/028 schema without data loss), apply any new pending migrations, and verify full parity on repeated startups.
- **Tampered, ambiguous, or partially migrated databases**: exit nonzero and block `seed`, `worker`, and `app` from starting against an unverified schema.

---

## 8. Future Migration Workflow

The runner and verification CLI do not hardcode a fixed migration count. To introduce a new migration (for example, `029_<feature>.sql`):

1. Create `db/migrations/029_<feature>.sql` following contiguous numbering (`001..NNN`) with a single top-level `BEGIN; ... COMMIT;` block (or unwrapped transactional SQL) and `-- DOWN:` headers.
2. Add the `029_<feature>.sql` entry (version, filename, byte size, and normalized LF SHA-256 digest) to `db/schema_migrations.json` and update `total_migrations`.
3. Verify manifest parity locally with `python scripts/verify_migration_checksums.py`.
4. Apply the pending migration on a test database with `python db/cli.py migrate` and confirm full database parity with `python scripts/verify_migration_checksums.py --check-db`.
5. Never edit or rename previously applied historical migrations (`001`–`028`); always author a new forward migration instead.

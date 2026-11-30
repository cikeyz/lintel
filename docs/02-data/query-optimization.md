# Lintel Database Query Optimization and Migration Checksum Guard

**Document Version:** 1.0.0  
**Date:** December 1, 2026  
**Task ID:** BE-L2 (Issue #141)  
**Author:** Ma. Kristina M. Espina (Backend Lead)  
**Scope:** 32-Table Database Architecture Performance Baseline and Cryptographic Integrity  

---

## 1. Executive Summary

Following the merge of Foundation PR #147 consolidating the Lintel database into 32 tables (27 domain tables and 5 infrastructure tables), this audit establishes:
1. Systematic performance benchmarking and query execution plan analysis (`EXPLAIN (ANALYZE, BUFFERS)`) for all financial balance views and upkeep task queries.
2. Verification of targeted index coverage ensuring every core path operates well below the mandated 15ms response floor.
3. Cryptographic migration checksum protection (`scripts/verify_migration_checksums.py`, `db/schema_migrations.json`, and `lintel_meta.schema_migrations`) guaranteeing historical immutability across all 28 migrations.
4. Comprehensive verification across fresh installations, legacy database upgrades, historical migration tampering detection, future migration compatibility, and container runtime integration.

---

## 2. Scoped Query Audit

### 2.1 Financial Views

The application relies on four primary database views to maintain zero-loss mathematical consistency across billing, payments, credits, and refunds:

- **`v_bill_paid`**: Computes billed amount, payments applied, deposit deductions, credit applications, and credit forwards per bill. It derives bill status (`paid`, `partial`, `unpaid`, `overdue` relative to Asia/Manila current date) and remaining balance.
- **`v_tenant_balance`**: Aggregates balances from `v_bill_paid` grouped by `tenancy_id`, ensuring tenant ownership scoping.
- **`v_credit_refund`**: Resolves credit refund entries, payout tracking, and transaction references.
- **`v_repair_history`**: Links upkeep tasks of category `damage_repair` with damage reports and property assets.

### 2.2 Scoping and Authorization Guarantees

- **Tenancy Scoping**: Every balance calculation isolates tenant data through `tenancy_id` foreign keys indexed via `ix_bill_tenancy_id` and `ix_credit_refund_tenancy_id`.
- **Property Scoping**: Staff authorization checks filter through `rental_unit.property_id` and `property_asset.unit_id`.
- **Conservation of Value**: The balance equation:
  $$\text{balance} = \text{billed} - \text{paid} + \text{credit\_forwarded} - \text{deposit\_applied} - \text{credit\_applied}$$
  strictly guarantees that credits and partial payments conserve centavo totals without rounding drift.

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
   - Filtered partial index specifically targeting the billing and upkeep dispatch workers.
   - Eliminates table scans when finding overdue maintenance or repair tasks.
2. **`ix_upkeep_task_report_id` (`report_id` WHERE `report_id IS NOT NULL`)**:
   - Accelerates `v_repair_history` joins and staff report verification queries.
3. **`ix_credit_use_payment_id`, `ix_credit_use_bill_id`, `ix_credit_use_refund_id`**:
   - Indexed foreign keys powering polymorphic credit consumption (`bill_apply` vs `refund_part`).
4. **`uq_bill_item_key` (`bill_id, item_key`)**:
   - Unique composite index providing fast index scans when computing billed sums in `v_bill_paid`.

### 4.2 Migration Assessment

Because all tested financial and upkeep queries execute between 0.06ms and 5.5ms (comfortably surpassing the 15ms target floor), **no new database migration (029) is required**. Adding redundant indexes would add write overhead during payment and upkeep inserts without measurable read gain.

---

## 5. Migration Checksum Guard Architecture

To protect migration history from unintended edits or tampering:

1. **Deterministic Hashing**:
   - Line endings are normalized (`\r\n` to `\n`) before computing SHA-256 hashes, ensuring byte-identical results across Windows, Linux, and macOS environments.
2. **Recorded Manifest (`db/schema_migrations.json`)**:
   - Authoritative baseline documenting all 28 migration files, versions, filenames, byte sizes, and SHA-256 hex digests.
3. **Dedicated Metadata Schema (`lintel_meta.schema_migrations`)**:
   - Applied migrations are recorded in `lintel_meta.schema_migrations` (`version`, `name`, `checksum`, `applied_at`, `source`).
   - Residing outside the `public` schema preserves strict parity with the 32 application base tables defined in DBML.
4. **Automated Verification Script (`scripts/verify_migration_checksums.py`)**:
   - Compares on-disk SQL files against the manifest and live database.
   - Detects modified, missing, or unrecorded migrations.
   - Supports `--check-db`, `--manifest`, `--json`, and `--evidence`.
5. **Legacy Upgrade Trust Boundary**:
   - When migrating an existing database that already contains application tables, migrations are baselined with `source = 'baselined_legacy'`.
   - This records the state without re-running historical DDL, prevents application record loss, and explicitly distinguishes legacy unverified migrations from newly applied ones (`source = 'applied'`).
6. **Future Migration Compatibility**:
   - When a new migration (e.g. 029) is authored, authors add the SQL file to `db/migrations/`, test it through `db.pg.migrate()`, and update `db/schema_migrations.json`.
   - The runner dynamically processes unapplied migrations in sequential order.

# ADR0042 - Upkeep Task Consolidation: Unifying Repairs and Maintenance Tasks

Status: accepted for implementation under Backend Lead Ma. Kristina M. Espina Phase 3 architecture direction.

Requirements: FR-009, FR-010, FR-011, FR-014, FR-015; UC-05, UC-06; BR-DMG-01..09, BR-MNT-01..12. Amends ADR0028, ADR0031, and ADR0036.

## Problem

The original Care domain split work orders across two parallel base tables:
1. `repair`: tracked corrective repair actions, costs, timestamps, and recorded actors tied to `damage_report`.
2. `maintenance_task`: tracked routine preventive maintenance tasks tied to `property_asset` and optional `maintenance_schedule`, with due dates, completion lifecycle, cancel/reopen tracking, and audit logging.

Both tables represented work performed on property physical assets. Maintaining two separate work-order tables created redundant workflow logic, duplicated dashboard query pipelines, and increased overall table count. Previous proposals to merge these tables attempted to force non-null `asset_id` by using arbitrary queries (`LIMIT 1`), which violated relational integrity by inventing historical associations.

## Decision

Migration 028 consolidates `repair` and `maintenance_task` into a single, unified `upkeep_task` domain table with the following architectural rules:

1. **Polymorphic Task Classification (`task_type`):**
   - Classified by discriminator `task_type IN ('routine_maintenance', 'damage_repair')`.
   - `task_code` serves as a durable public business identifier (`uq_upkeep_task_code`), using `'MTASK-' || task_id` or `'REP-' || task_id` for migrated damage repairs.

2. **Nullability and Relationship Invariants:**
   - For `task_type = 'routine_maintenance'`:
     - `asset_id` is mandatory (`NOT NULL`).
     - `due_date` is mandatory (`NOT NULL`).
     - `schedule_id` is optional (`NULL` for ad-hoc routine maintenance).
     - `report_id` must be `NULL`.
   - For `task_type = 'damage_repair'`:
     - `report_id` is mandatory (`NOT NULL`).
     - `schedule_id` must be `NULL`.
     - `asset_id` is nullable. If the associated `damage_report` references an asset, `upkeep_task.asset_id` authenticates that reference directly. If the damage report is spatial-only (unit, room, or bed-space), `asset_id` remains authentic `NULL`. Zero synthetic asset associations are created.

3. **Lifecycle, Status, and Immutability Preservation:**
   - Absorbs all status and cancel/reopen semantics established in ADR0031:
     - `status IN ('pending', 'done', 'cancelled')`.
     - Cancel requires non-blank `cancel_reason` and `cancelled_at`.
     - Completion requires `completed_at` (representing `repaired_at` for damage repairs).
     - Immutability guards prevent modifying `task_code`, creation timestamps, or historical asset links.
     - Reopen restores `status = 'pending'` without altering the original due date.

4. **Compatibility View (`v_repair_history`):**
   - Preserves `v_repair_history` as an authoritative compatibility view over `upkeep_task WHERE task_type = 'damage_repair'`.
   - Exposes `task_id AS repair_id`, `report_id`, `asset_id`, `asset_code`, `report_code`, `action_description AS action`, `cost`, `completed_at AS repaired_at`, and `recorded_by`.

## Verification and Safety

- Existing damage repairs and maintenance tasks are migrated completely with zero data loss or loss of precision.
- Foreign key integrity is fully maintained with cascade update and restrict delete constraints.
- Test suites across Care reads, report writes, maintenance writes, and dashboard queries operate consistently against the unified schema.

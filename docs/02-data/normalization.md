# Lintel Normalization (32-Table Baseline)

Status: Reconciled with the approved 32-table, 4-view PostgreSQL 16 baseline (migrations 001-028, ADR0041, ADR0042).
Date: 2026-12-04.
Sources of truth: [erd.dbml](erd.dbml), [data-dictionary.md](data-dictionary.md), [constraints-index.md](constraints-index.md), [schema-rulings.md](schema-rulings.md), [ADR0041](../decisions/0041-financial-core-consolidation.md), [ADR0042](../decisions/0042-upkeep-task-consolidation.md), and `db/migrations/001..028`.
Companion diagrams: [erd-chen.svg](exports/erd-chen.svg) (27 domain entities + dashed `v_repair_history`), [erd-logical.svg](exports/erd-logical.svg) (32 tables + 4 views), and [erd-draft.md](erd-draft.md).
Product: Lintel, one application, one PostgreSQL 16 database, one UI. Modules: Lintel Ledger (rental and billing) and Lintel Upkeep (condition and maintenance).
ASCII only, hyphens only, no em dash by design.

## 0. Scope, inventory, and notation

Baseline inventory (verified by `scripts/check_baseline.py` and `scripts/render_models.py` against `db/migrations/001..028`):
- **32 base tables**: 27 domain tables (`T01`-`T27`) + 5 infrastructure tables (`I01`-`I05`: `app_user`, `user_property_access`, `sessions`, `outbox`, `audit_log`).
  - **Lintel Ledger (18 domain tables)**: `property` (T01), `rental_unit` (T02), `room` (T03), `bed_space` (T04), `tenant` (T05), `rental_rate` (T06), `tenancy` (T07), `billing_cycle` (T08), `bill` (T09), `bill_item` (T10), `utility_charge` (T11), `allocation_rule` (T12), `utility_allocation` (T13), `payment` (T14), `deposit_settlement` (T15), `occupancy_history` (T16), `credit_use` (T25), `credit_refund` (T26).
  - **Lintel Upkeep (9 domain tables)**: `property_asset` (T17), `issue_category` (T18), `inspection` (T19), `condition_record` (T20), `damage_report` (T21), `upkeep_task` (T22), `verified_charge` (T23), `maintenance_schedule` (T24), `verified_charge_report` (T27).
- **4 derived views**: `v_bill_paid`, `v_tenant_balance`, `v_repair_history`, `v_credit_refund`.
- **323 columns, 79 foreign keys**.

Normal-form definitions used in this document:
- **1NF**: every attribute stores atomic values; no repeating attribute groups; each row is uniquely identifiable.
- **2NF**: 1NF holds and no non-prime attribute is functionally dependent on a proper subset of any candidate key.
- **3NF**: 2NF holds and no non-prime attribute is transitively dependent on a candidate key through another non-key determinant.
- **BCNF**: for every non-trivial functional dependency `X -> Y`, `X` is a superkey.

FD notation: `X -> Y` means `X` functionally determines `Y`. Candidate keys are listed per table, primary key first. Where the approved schema intentionally trades strict 3NF/BCNF purity for single-table subtype ergonomics, query efficiency, or audit snapshots, the exception is stated explicitly rather than claimed as strictly normalized.

## 1. Summary of the five approved consolidations (37 to 32 tables)

Migrations 027 (ADR0041) and 028 (ADR0042) consolidated the prior 37-table schema down to 32 base tables without dropping any required feature, precision guarantee, or view contract:

| # | Migration / ADR | Consolidated target | Retired table(s) | Structural pattern | Normalization impact |
|---|---|---|---|---|---|
| 1 | 027 / ADR0041 | `payment` (T14) | `payment_credit` | 1:1 optional extension folded inline (`credit_forwarded_amount`) | Strict 3NF preserved; removed redundant `tenancy_id` that had lived on `payment_credit`. |
| 2 | 027 / ADR0041 | `credit_use` (T25) | `credit_application`, `credit_refund_part` | Unified append-only consumption ledger with `use_kind` discriminator + exclusive-arc FKs (`bill_id` XOR `refund_id`) | 3NF holds on values; exclusive-arc nullability enforced by `ck_credit_use_polymorphic`. |
| 3 | 027 / ADR0041 | `credit_refund` (T26) | `credit_refund_payout` | 1:1 optional payout lifecycle folded inline (`status`, `transaction_reference`, `paid_at`, `payout_recorded_by`) | 3NF with intentional nullable payout columns while `status = 'owed'`, guarded by `ck_credit_refund_payout_state` and lifecycle trigger. |
| 4 | 027 / ADR0041 | `billing_cycle` (T08) | `billing_run_reversal` | 1:1 optional reversal metadata folded inline (`status = 'reversed'`, `reversal_reason`, `reversed_by`, `reversed_at`) | 3NF with intentional nullable reversal columns while `status <> 'reversed'`, guarded by `ck_billing_cycle_reversal_state` and deferred offset trigger. |
| 5 | 028 / ADR0042 | `upkeep_task` (T22) | `repair`, `maintenance_task` | Single-table subtype (`task_type IN ('routine_maintenance', 'damage_repair')`) with spatial context | 1NF and 2NF hold; intentional 3NF exceptions for denormalized spatial legs (`unit_id`, `room_id`, `bed_space_id`) and subtype-conditioned NULLs, enforced by `lintel_guard_upkeep_task()`. |

Net table delta:
- Financial core (027): `-5` retired (`payment_credit`, `credit_application`, `credit_refund_part`, `credit_refund_payout`, `billing_run_reversal`) `+1` new (`credit_use`) = `-4` tables.
- Upkeep core (028): `-2` retired (`repair`, `maintenance_task`) `+1` new (`upkeep_task`) = `-1` table.
- Total: `37 - 4 - 1 = 32` base tables (27 domain + 5 infra), 4 compatibility/derived views preserved.

## 2. Detailed normalization proofs for the five consolidated entities

### 2.1 `payment` (T14) - Consolidated payment and credit-forward origin

Candidate keys:
- `payment_id` (PK)
- `transaction_reference` (UQ)
- Note: `official_receipt_number` is unique per property when non-NULL (enforced by trigger), not a globally unique single-column key.

Functional dependencies:
- `payment_id -> bill_id, amount, transaction_reference, paid_at, created_at, official_receipt_number, payment_method, credit_forwarded_amount`
- `transaction_reference -> payment_id`
- Cross-relation derivation: `payment_id -> bill_id -> tenancy_id` (tenancy is never stored on `payment`).
- `bill_id` does not determine `payment_id`: one bill accepts multiple partial or full payments.

Walkthrough:
- **1NF**: Holds. Every column is atomic (`numeric(12,2)`, `text`, `timestamptz`). Multiple payments against a bill are stored as separate rows, never repeating columns.
- **2NF**: Holds. All candidate keys (`payment_id`, `transaction_reference`) are single-column; no partial dependency is possible.
- **3NF**: Holds.
  - `credit_forwarded_amount` is an immutable receipt-time fact calculated by `lintel_guard_payment()` (`max(0, amount - bill_balance_at_receipt)`) when the payment is inserted. Because later adjustments or applications can alter bill balances, `credit_forwarded_amount` cannot be recomputed from current state; it depends directly and solely on `payment_id`.
  - No running balance, open credit, or paid status is stored on `payment`. Open credit is derived on read via `lintel_credit_open(payment_id) = payment.credit_forwarded_amount - SUM(credit_use.amount)`.
  - Folding `payment_credit` into `payment` removed the retired table's redundant `tenancy_id` column, eliminating a cross-table transitive dependency (`payment_id -> bill_id -> tenancy_id`).

Verdict: **In 3NF (and BCNF)**.

### 2.2 `credit_use` (T25) - Unified credit consumption ledger

Candidate keys:
- `use_id` (PK)
- `(refund_id, payment_id)` (partial UQ `uq_credit_use_refund_payment` where `use_kind = 'refund_part'`)
- Note: For `use_kind = 'bill_apply'`, one payment's credit may be applied across multiple bills or in multiple steps to the same bill, so `(bill_id, payment_id)` is intentionally not unique.

Functional dependencies:
- `use_id -> payment_id, use_kind, bill_id, refund_id, amount, created_at`
- On the `refund_part` subset: `(refund_id, payment_id) -> use_id, use_kind, bill_id, amount, created_at`

Walkthrough:
- **1NF**: Holds. Each row represents one atomic credit consumption event (either applying credit to a bill or funding a refund).
- **2NF**: Holds. The primary key `use_id` is single-column. On the `refund_part` subset, `amount` and `created_at` depend on the full composite key `(refund_id, payment_id)` because one refund can draw from multiple source payments and one payment can fund multiple refunds.
- **3NF**: Holds on attribute values, with one **intentional exclusive-arc subtype pattern**:
  - `ck_credit_use_polymorphic` enforces `(use_kind = 'bill_apply' AND bill_id IS NOT NULL AND refund_id IS NULL) OR (use_kind = 'refund_part' AND refund_id IS NOT NULL AND bill_id IS NULL)`.
  - `use_kind` governs which target FK is populated (a structural nullability rule), not a value-to-value transitive dependency.
  - No cumulative used or remaining credit total is stored. `lintel_guard_credit_use()` locks the parent `payment` row (`FOR UPDATE`), verifies same-tenancy lineage across `payment -> bill` and the target `bill` or `credit_refund`, and rejects any insert where `SUM(amount) > payment.credit_forwarded_amount`.
  - Append-only enforcement (`append_credit_use`) prevents UPDATE/DELETE/TRUNCATE anomalies.

Verdict: **In 3NF (and BCNF)** with documented exclusive-arc subtype nullability.

### 2.3 `credit_refund` (T26) - Consolidated refund obligation and payout

Candidate keys:
- `refund_id` (PK)
- `refund_code` (UQ)
- `transaction_reference` (partial UQ `uq_credit_refund_tx_ref` where `transaction_reference IS NOT NULL`)

Functional dependencies:
- `refund_id -> refund_code, tenancy_id, amount, created_at, status, transaction_reference, paid_at, payout_recorded_by`
- `refund_code -> refund_id`
- On paid rows (`transaction_reference IS NOT NULL`): `transaction_reference -> refund_id`

Walkthrough:
- **1NF**: Holds. All columns are atomic; funding breakdown across source payments lives in `credit_use` (`use_kind = 'refund_part'`), not as repeating columns on `credit_refund`.
- **2NF**: Holds. All candidate keys are single-column.
- **3NF**: Holds with **intentional 1:1 optional-extension inlining**:
  - `ck_credit_refund_payout_state` enforces that `status = 'owed'` if and only if `transaction_reference`, `paid_at`, and `payout_recorded_by` are all NULL, and `status = 'paid'` if and only if all three are non-NULL.
  - Under strict theoretical decomposition, a nullable 1:1 payout group could sit in a separate table (the retired `credit_refund_payout`). Inlining it avoids an extra join for every refund read while keeping all non-key values functionally dependent on `refund_id`.
  - State integrity is enforced by `lintel_guard_credit_refund_lifecycle()`: core identity (`refund_id`, `refund_code`, `tenancy_id`, `amount`, `created_at`) is immutable, only the one-way `owed -> paid` transition is allowed, and paid rows are immutable thereafter.
  - `v_credit_refund` preserves the historical view contract over `credit_refund`.

Verdict: **In 3NF** with documented intentional 1:1 optional-payout inlining (nullable payout columns while `status = 'owed'`).

### 2.4 `billing_cycle` (T08) - Consolidated billing period and run reversal

Candidate keys:
- `cycle_id` (PK)
- `cycle_code` (UQ)
- `(property_id, period_start)` (UQ)
- `run_idempotency_key` (UQ when non-NULL)

Functional dependencies:
- `cycle_id -> property_id, cycle_code, period_start, period_end, billing_date, due_date, status, run_idempotency_key, posted_at, created_at, reversal_reason, reversed_by, reversed_at`
- `cycle_code -> cycle_id`
- `(property_id, period_start) -> cycle_id`
- When non-NULL: `run_idempotency_key -> cycle_id`

Walkthrough:
- **1NF**: Holds. All columns are atomic; bills and utility charges for the cycle live in child tables (`bill`, `utility_charge`).
- **2NF**: Holds. On the composite candidate key `(property_id, period_start)`, every non-key attribute (`period_end`, `billing_date`, `due_date`, `status`, `posted_at`, reversal fields) depends on both the property and the specific period start, never on `property_id` or `period_start` alone.
- **3NF**: Holds with **intentional 1:1 optional-extension inlining**:
  - `ck_billing_cycle_reversal_state` enforces `status <> 'reversed'` if and only if `reversal_reason`, `reversed_by`, and `reversed_at` are all NULL, and `status = 'reversed'` if and only if all three are non-NULL.
  - Reversal metadata is a 0..1 lifecycle fact of a posted billing cycle. Inlining the retired `billing_run_reversal` table eliminates a 1:1 side-table while preserving every guard: `lintel_guard_cycle()` permits reversal only from `posted` when no payment, credit application, or deposit settlement exists against regular bills, and the deferred constraint trigger `check_cycle_reversal_offsets` verifies exact negating `bill_item` adjustment rows before commit.

Verdict: **In 3NF** with documented intentional 1:1 optional-reversal inlining (nullable reversal columns while `status <> 'reversed'`).

### 2.5 `upkeep_task` (T22) - Unified routine maintenance and damage repair work order

Candidate keys:
- `task_id` (PK)
- `task_code` (UQ)
- `(schedule_id, due_date)` (partial UQ `uq_upkeep_task_schedule_due` where `schedule_id IS NOT NULL`)

Functional dependencies:
- `task_id -> task_type, task_code, unit_id, room_id, bed_space_id, asset_id, report_id, schedule_id, action_description, cost, due_date, status, completed_at, recorded_by, cancelled_at, cancel_reason, created_at, updated_at`
- `task_code -> task_id`
- On scheduled rows (`schedule_id IS NOT NULL`): `(schedule_id, due_date) -> task_id`
- **Cross-entity dependencies present in the stored shape (intentional exceptions)**:
  - When `task_type = 'routine_maintenance'` and `asset_id IS NOT NULL`: `asset_id -> (unit_id, room_id, bed_space_id)` via `property_asset`.
  - When `task_type = 'damage_repair'` and `report_id IS NOT NULL`: `report_id -> (unit_id, room_id, bed_space_id)` via `damage_report`.
  - When `schedule_id IS NOT NULL`: `schedule_id -> asset_id` via `maintenance_schedule`.

Walkthrough:
- **1NF**: Holds. Every column is atomic. Spatial-only damage repairs (where `damage_report.asset_id` is NULL) keep `upkeep_task.asset_id = NULL` rather than fabricating synthetic assets.
- **2NF**: Holds. `task_id` and `task_code` are single-column keys. On the scheduled subset `(schedule_id, due_date)`, `status`, `completed_at`, `cancelled_at`, `cancel_reason`, and `action_description` depend on the full pair (one schedule generates many dated tasks).
- **3NF**: **Does not satisfy strict 3NF due to three documented, trigger-enforced design exceptions**:
  1. **Denormalized spatial context (`unit_id`, `room_id`, `bed_space_id`)**: These columns are transitively determined by `asset_id` (for `routine_maintenance`) or `report_id` (for `damage_repair`). They are retained directly on `upkeep_task` to support uniform unit/room work-order indexing (`ix_upkeep_task_unit_room`) and property-scoped dashboards without branching joins across `property_asset` and `damage_report`. Update anomalies are prevented by `lintel_guard_upkeep_task()`, which enforces exact spatial agreement on insert and forbids any subsequent mutation of `unit_id`, `room_id`, `bed_space_id`, `asset_id`, `report_id`, or `schedule_id`.
  2. **Schedule-to-asset provenance (`schedule_id -> asset_id`)**: Both FKs are stored so ad-hoc routine tasks (`schedule_id IS NULL`) still carry `asset_id NOT NULL`. When `schedule_id` is present, `lintel_guard_upkeep_task()` enforces `maintenance_schedule.asset_id = upkeep_task.asset_id`.
  3. **Single-table inheritance (STI) subtype nullability**: `ck_upkeep_task_type_invariants` enforces `(task_type = 'routine_maintenance' AND asset_id IS NOT NULL AND due_date IS NOT NULL AND report_id IS NULL) OR (task_type = 'damage_repair' AND report_id IS NOT NULL AND schedule_id IS NULL)`. Likewise, `ck_upkeep_task_cancel` couples `status = 'cancelled'` with `(cancelled_at, cancel_reason)` and `ck_upkeep_task_completion` couples `status = 'done'` with `completed_at`.
  - `v_repair_history` is maintained as a derived compatibility view filtering `WHERE task_type = 'damage_repair'`.

Verdict: **In 2NF; intentional controlled 3NF exceptions** (denormalized spatial context, schedule-asset link, and STI subtype columns), all guarded against drift by `CHECK` constraints and `lintel_guard_upkeep_task()`.

## 3. Normalization across the remaining domain clusters

### 3.1 Spatial hierarchy (`property`, `rental_unit`, `room`, `bed_space`)

Candidate keys:
- `property` (T01): `property_id` (PK), `property_code` (UQ).
- `rental_unit` (T02): `unit_id` (PK), `unit_code` (UQ).
- `room` (T03): `room_id` (PK), `room_code` (UQ), `(unit_id, room_label)` (UQ).
- `bed_space` (T04): `bed_space_id` (PK), `space_code` (UQ), `(room_id, space_label)` (UQ).

Functional dependencies:
- `property_id -> property_code, property_name, address_line, city, created_at, updated_at`
- `unit_id -> property_id, unit_code, created_at, updated_at`
- `room_id -> unit_id, room_code, room_label, room_kind, capacity, has_ac, restriction_state, restricted_at, restriction_reason, created_at, updated_at`
- `bed_space_id -> room_id, space_code, space_label, restriction_state, restricted_at, restriction_reason, created_at, updated_at`
- Cross-relation chain: `bed_space_id -> room_id -> unit_id -> property_id` (resolved by join; no ancestor attributes duplicated).

Walkthrough:
- **1NF**: Holds. One row per physical grain; no repeating room or bed lists.
- **2NF**: Holds. Single-column PKs and full-pair composite alternate keys `(unit_id, room_label)` and `(room_id, space_label)`.
- **3NF**: Holds. Unit capacity is derived as `SUM(room.capacity)`, never stored. Occupancy state (vacant/occupied) is derived from active `tenancy` rows, never stored. Restriction triple (`restriction_state`, `restricted_at`, `restriction_reason`) is guarded by CHECK so `clear` forces NULL timestamp/reason and `restricted` requires both. Parentage anchors (`unit.property_id`, `room.unit_id`, `bed_space.room_id`) are immutable (migration 024).

Verdict: **In 3NF (and BCNF)**.

### 3.2 Tenancy, rate, deposit, and occupancy history (`tenant`, `rental_rate`, `tenancy`, `deposit_settlement`, `occupancy_history`)

Candidate keys:
- `tenant` (T05): `tenant_id` (PK), `tenant_code` (UQ), `contact_email` (partial UQ when non-NULL).
- `rental_rate` (T06): `rate_id` (PK), `rate_code` (UQ).
- `tenancy` (T07): `tenancy_id` (PK), `tenancy_code` (UQ).
- `deposit_settlement` (T15): `settlement_id` (PK).
- `occupancy_history` (T16): `history_id` (PK).

Functional dependencies:
- `tenant_id -> registration_property_id, tenant_code, full_name, contact_phone, contact_email, created_at, updated_at`
- `rate_id -> rate_code, property_id, unit_id, room_id, bed_space_id, monthly_rent, is_active, created_at, updated_at`
- `tenancy_id -> tenancy_code, tenant_id, rate_id, unit_id, room_id, bed_space_id, stay, status, deposit_amount, expected_move_out, closed_at, created_at`
- `settlement_id -> tenancy_id, bill_id, amount, kind, status, created_at`
- `history_id -> tenancy_id, event, space_snapshot, recorded_at`

Walkthrough:
- **1NF**: Holds. Contacts are atomic (`contact_phone`, `contact_email`); `tenancy.stay` is a single PostgreSQL `daterange` (`[)` half-open). `occupancy_history.space_snapshot` is a bounded `jsonb` audit snapshot (see Section 5).
- **2NF**: Holds. All candidate keys are single-column.
- **3NF**:
  - `tenant`, `tenancy`, `deposit_settlement`, `occupancy_history`: In 3NF. `tenancy` stores `rate_id` (pinned FK) rather than copying `monthly_rent`, preventing stale amounts when new rates are added. Deposit lifecycle events (`deposit_hold`, `deposit_apply`, `settlement`, `refund`) live in `deposit_settlement` rather than flattened columns on `tenancy`.
  - **Deliberate 3NF fix 1 (`occupancy_history`)**: Occupancy and restriction transitions (`assign`, `transfer_out`, `transfer_in`, `move_out`, `restrict`, `clear`) are append-only facts in their own relation rather than status columns on space rows, preventing update and deletion anomalies across transfers.
  - **Intentional exception on `rental_rate.property_id`**: `rental_rate` enforces `num_nonnulls(unit_id, room_id, bed_space_id) = 1` and also stores `property_id` (which is derivable from the chosen space leg) as a direct property-scope anchor; consistency is enforced by trigger.

Verdict: **In 3NF** (with `rental_rate.property_id` and `occupancy_history.space_snapshot` noted as intentional scope/snapshot choices in Section 5).

### 3.3 Billing statements (`bill`, `bill_item`)

Candidate keys:
- `bill` (T09): `bill_id` (PK), `bill_number` (UQ), `(cycle_id, tenancy_id, kind)` (UQ; SR-17).
- `bill_item` (T10): `item_id` (PK), `(bill_id, item_key)` (UQ), `allocation_id` (partial UQ when non-NULL; SR-34), `verified_charge_id` (partial UQ when non-NULL; migration 009).

Functional dependencies:
- `bill_id -> bill_number, cycle_id, tenancy_id, kind, issue_date, due_date, created_at`
- `(cycle_id, tenancy_id, kind) -> bill_id`
- `bill_number -> bill_id`
- `(bill_id, item_key) -> item_id, kind, description, amount, allocation_id, verified_charge_id, created_at`
- `item_id -> bill_id, item_key, kind, description, amount, allocation_id, verified_charge_id, created_at`

Walkthrough:
- **1NF**: Holds. One row per statement line (`item_key` vocabulary: `rent`, `util:<charge_id>`, `damage:<inspectionId>`, `adj:<n>`).
- **2NF**: Holds. Every non-key attribute on `bill` depends on the full `(cycle_id, tenancy_id, kind)` key (a tenancy can have both a `regular` and a `final` bill in the same cycle). Every non-key attribute on `bill_item` depends on the full `(bill_id, item_key)` pair.
- **3NF**: Holds.
  - **Transitive dependency removed (`bill_item`)**: Earlier drafts stored `cycle_id` and `tenancy_id` directly on `bill_item`, which were transitively dependent via `bill_id -> (cycle_id, tenancy_id)`. Removing both columns eliminates disagreement anomalies between a bill header and its lines while preserving idempotency via `UQ(bill_id, item_key)`.
  - **No stored total**: `bill` stores no `total_due` or `balance`. Totals and payment status are derived on read in `v_bill_paid`.
  - **Canonical 1:1 charge link**: `bill_item.verified_charge_id` is the sole canonical 1:1 link to `verified_charge` (no circular backlink column on `verified_charge`).
  - **Frozen line amounts**: `bill_item.amount` is a frozen statement fact at insert; subsequent corrections are separate `adjustment` rows, never in-place updates.

Verdict: **In 3NF (and BCNF)**.

### 3.4 Utility charges, rules, and allocations (`utility_charge`, `allocation_rule`, `utility_allocation`)

Candidate keys:
- `utility_charge` (T11): `charge_id` (PK), `charge_code` (UQ).
- `allocation_rule` (T12): `rule_id` (PK), `rule_code` (UQ).
- `utility_allocation` (T13): `allocation_id` (PK), `(charge_id, tenancy_id)` (UQ).

Functional dependencies:
- `charge_id -> charge_code, cycle_id, unit_id, room_id, tenancy_id, scope, utility_type, description, amount, created_by, created_at`
- `rule_id -> rule_code, rule_name, property_id, unit_id, scope, method, utility_type, params, is_active, created_at, updated_at`
- `(charge_id, tenancy_id) -> allocation_id, allocation_rule_id, amount, occupant_count, days_present, days_total, fixed_amount, fixed_pct, created_at`

Walkthrough:
- **1NF**: Holds. One row per share; calculation snapshot fields are atomic (`allocation_rule.params` is bounded `jsonb` configuration).
- **2NF / 3NF**:
  - **Deliberate 3NF fix 2 (`utility_allocation`)**: Shares are stored as facts keyed by `(charge_id, tenancy_id)` rather than repeating tenant columns on `utility_charge` or space rows. Keeping `utility_charge.amount` separate from `utility_allocation.amount` enables the transactional zero-variance invariant `SUM(allocation.amount) = charge.amount` using Largest Remainder integer-centavo allocation (tie-break `tenancy_id ASC`).
  - **Controlled snapshot redundancy (`utility_allocation.allocation_rule_id`)**: Because one rule is selected per charge at billing time, `charge_id -> allocation_rule_id` holds operationally across all shares of a charge. Storing `allocation_rule_id` on each share row is a **controlled 2NF/BCNF provenance redundancy** (so each share carries its exact rule reference alongside its frozen run-time inputs `occupant_count`, `days_present`, `days_total`, `fixed_amount`, `fixed_pct`, which cannot be recomputed once tenancies or rules change).
  - **Scope-leg ancestry on `utility_charge`**: `room_id` (when `scope = 'room'`) determines `unit_id`, and `allocation_rule.unit_id` (when non-NULL) determines `property_id`; both are intentional scope anchors guarded by triggers and property-configuration locks (ADR0039/0040).

Verdict: **In 3NF on declared keys**, with documented controlled provenance redundancy on `utility_allocation.allocation_rule_id` and scope-anchor FKs on `utility_charge`/`allocation_rule`.

### 3.5 Property care, inspections, damage, and verified charges (`property_asset`, `issue_category`, `inspection`, `condition_record`, `damage_report`, `verified_charge`, `maintenance_schedule`, `verified_charge_report`)

Candidate keys:
- `property_asset` (T17): `asset_id` (PK), `asset_code` (UQ).
- `issue_category` (T18): `issue_category_id` (PK), `category_code` (UQ).
- `inspection` (T19): `inspection_id` (PK), `inspection_code` (UQ), `(tenancy_id, kind)` (UQ).
- `condition_record` (T20): `condition_id` (PK), `condition_code` (UQ).
- `damage_report` (T21): `report_id` (PK), `report_code` (UQ).
- `verified_charge` (T23): `verified_charge_id` (PK), `(inspection_id, tenancy_id)` (UQ).
- `maintenance_schedule` (T24): `schedule_id` (PK), `schedule_code` (UQ).
- `verified_charge_report` (T27): `(verified_charge_id, report_id)` (composite PK), `(verified_charge_id, position)` (UQ).

Functional dependencies:
- `asset_id -> asset_code, unit_id, room_id, bed_space_id, retired_at, asset_type, description, installed_at, created_at, updated_at`
- `issue_category_id -> category_code, name, description, created_at`
- `inspection_id -> inspection_code, tenancy_id, kind, status, requested_at, performed_at, performed_by, created_at`; `(tenancy_id, kind) -> inspection_id`
- `condition_id -> condition_code, asset_id, inspection_id, tenancy_id, condition_state, notes, attachment_refs, recorded_by, recorded_at`
- `report_id -> report_code, unit_id, room_id, bed_space_id, tenancy_id, inspection_id, baseline_condition_id, attachment_refs, asset_id, issue_category_id, classification, description, status, reported_by, reported_at, verified_by, verified_at, resolution_note, resolved_by, resolved_at, created_at, updated_at`
- `verified_charge_id -> inspection_id, report_id, tenancy_id, amount, classification_snapshot, verified_by, verified_at, state, evidence_refs, created_at`; `(inspection_id, tenancy_id) -> verified_charge_id`
- `schedule_id -> schedule_code, asset_id, interval_days, next_due_date, is_active, created_at, updated_at`
- `(verified_charge_id, report_id) -> position, created_at`; `(verified_charge_id, position) -> report_id, created_at`

Walkthrough:
- **1NF**: Holds across all scalar columns. `attachment_refs` and `evidence_refs` (`text[]`) store opaque `EV-UUID` tokens rather than a separate attachment entity (documented boundary exception in Section 5).
- **2NF**: Holds on all declared keys. On `verified_charge_report`, `position` and `created_at` depend on the full `(verified_charge_id, report_id)` composite primary key. On `inspection`, all attributes depend on the full `(tenancy_id, kind)` pair (each tenancy has at most one `move_in` and one `move_out` inspection).
- **3NF**:
  - `issue_category`, `inspection`, `maintenance_schedule`, `verified_charge_report`: In strict 3NF (and BCNF).
  - **Intentional design exceptions**:
    - `property_asset` and `damage_report` store optional `room_id` and `bed_space_id` alongside mandatory `unit_id` (where `bed_space_id -> room_id -> unit_id`). This provides explicit multi-grain location attribution and is guarded against ancestry drift by triggers (`lintel_guard_report`, migration 024).
    - `condition_record` stores both `inspection_id` (nullable) and `tenancy_id` (nullable, mandatory when `inspection_id` is set). When `inspection_id` is present, `inspection_id -> tenancy_id` holds via `inspection`, enforced equal by trigger; keeping `tenancy_id` allows ad-hoc observations without an inspection.
    - `verified_charge` stores `tenancy_id` alongside `inspection_id` (where `inspection_id -> tenancy_id` holds via `inspection`, enforced equal by trigger) to express the explicit `UQ(inspection_id, tenancy_id)` guard. It also retains `report_id` as the position-1 anchor alongside `verified_charge_report` (ADR0023 D1), synchronized by `guard_verified_report`.

Verdict: **`issue_category`, `inspection`, `maintenance_schedule`, and `verified_charge_report` are in 3NF/BCNF**; `property_asset`, `condition_record`, `damage_report`, and `verified_charge` have documented, trigger-guarded controlled redundancies (Section 5).

### 3.6 Infrastructure tables (`app_user`, `user_property_access`, `sessions`, `outbox`, `audit_log`)

Excluded from the conceptual Chen ERD; included in the logical ERD (`erd-logical.svg`):
- `app_user` (I01): PK `id`, UQ `email`. Single-column keys; `role = 'tenant'` iff `tenant_id IS NOT NULL` (CHECK). In 3NF.
- `user_property_access` (I02): Composite PK `(user_id, property_id)`. `granted_by` and `granted_at` depend on the full pair. In 3NF/BCNF.
- `sessions` (I03): PK `id`, UQ `token_hash`. Intentionally snapshots `role` and `scope` (`jsonb`) at login for fast request-time authorization checks without re-evaluating grants on every request (controlled auth-session snapshot).
- `outbox` (I04): PK `outbox_id`, UQ `event_key`. `payload` is a bounded `jsonb` reminder envelope. In 3NF on relational attributes.
- `audit_log` (I05): PK `id`. Append-only procedural audit trail with redacted `before_row`, `after_row`, and `meta` (`jsonb`).

## 4. Derived-data policy: four views, no stored balances

No balance, bill total, payment status, open credit, unit capacity, or repair history table is stored. All four operational views are computed on read:

1. **`v_bill_paid`** (migration 027): Aggregates `bill_item`, `payment` (both `amount` and `credit_forwarded_amount`), `deposit_settlement` (`kind = 'deposit_apply'`), and `credit_use` (`use_kind = 'bill_apply'`) separately per `bill_id` before joining to `bill`. Computes `balance = billed - paid + credit_forwarded - deposit_applied - credit_applied` and derives `status` (`paid`, `partial`, `overdue`, `unpaid`) using the `Asia/Manila` calendar date.
2. **`v_tenant_balance`** (migration 027): Aggregates `v_bill_paid.balance` by `tenancy_id` across `tenancy`.
3. **`v_repair_history`** (migration 028): Projects `upkeep_task` filtered to `WHERE task_type = 'damage_repair'`, joined to `damage_report` and left-joined to `property_asset`, preserving the compatibility columns `repair_id` (`task_id`), `action` (`action_description`), `cost`, `repaired_at` (`completed_at`), `recorded_by`, and `created_at`.
4. **`v_credit_refund`** (migration 027): Projects `credit_refund` directly (exposing `payout_recorded_by AS recorded_by`) to preserve the compatibility view contract after folding `credit_refund_payout` into `credit_refund`.

Other derived-on-read metrics kept out of base tables:
- Unit capacity: `SUM(room.capacity)`.
- Space occupancy (vacant/occupied): derived from active `tenancy` rows vs capacity, overridden by `restriction_state`.
- Maintenance overdue: `upkeep_task.due_date < current_date AND status = 'pending'`.
- Recurring damage detection: query over `damage_report` (same asset and category, 3 or more reports in 6 months).

## 5. Registry of intentional design exceptions

To avoid claiming normalization properties unsupported by the actual SQL catalog, every deliberate departure from textbook 3NF/BCNF is listed here with its database-level enforcement:

| Table(s) | Departure | Normal form affected | Rationale | Enforcement mechanism |
|---|---|---|---|---|
| `upkeep_task` | Stores `unit_id`, `room_id`, `bed_space_id` derivable from `asset_id` or `report_id`; stores `asset_id` derivable from `schedule_id` | 3NF / BCNF | Uniform spatial indexing (`ix_upkeep_task_unit_room`) and single-table work-order queries | `lintel_guard_upkeep_task()` trigger (auto-fill, mismatch rejection, post-insert immutability) |
| `upkeep_task`, `credit_use` | Single-table subtype / exclusive-arc discriminator with subtype-conditioned NULLs | Strict subtype purity | Consolidates closely related lifecycles (`repair` + `maintenance_task`; `credit_application` + `credit_refund_part`) | `ck_upkeep_task_type_invariants`, `ck_credit_use_polymorphic` |
| `credit_refund`, `billing_cycle` | Optional 1:1 lifecycle columns (`paid` payout fields; `reversed` cycle fields) folded inline | Strict 1:1 decomposition | Eliminates two sparse 1:1 side-tables (`credit_refund_payout`, `billing_run_reversal`) | `ck_credit_refund_payout_state`, `lintel_guard_credit_refund_lifecycle()`, `ck_billing_cycle_reversal_state`, `lintel_guard_cycle()`, `check_cycle_reversal_offsets` |
| `property_asset`, `damage_report`, `rental_rate`, `utility_charge`, `allocation_rule` | Redundant ancestor scope FKs (`unit_id` beside `room_id`/`bed_space_id`; `property_id` beside `unit_id`) | 3NF / BCNF | Direct property/unit scoping without recursive ancestry joins | Scoped SQL triggers (`lintel_guard_report`, migration 024 immutable ancestry) |
| `utility_allocation` | `allocation_rule_id` repeated per share row of a charge | 2NF / BCNF (under one-rule-per-charge invariant) | Per-share audit provenance alongside frozen run-time calculation inputs | Billing transaction fail-closed rule selection + configuration lock (ADR0039/0040) |
| `verified_charge`, `condition_record` | `tenancy_id` stored beside `inspection_id`; `verified_charge.report_id` kept beside `verified_charge_report` | 3NF / BCNF | Supports `UQ(inspection_id, tenancy_id)`, ad-hoc vacant observations, and ADR0023 position-1 compatibility | `guard_verified_report` and inspection/tenancy equality triggers |
| `condition_record`, `damage_report`, `verified_charge` | `attachment_refs` / `evidence_refs` as `text[]` | Strict 1NF (array column) | Opaque `EV-UUID` tokens with no per-file metadata entity in v1 scope; decompose to an attachment table if file metadata/lifecycle is added | Schema ruling SR-29; never accepted as an authorization key |
| `allocation_rule`, `occupancy_history`, `sessions`, `outbox`, `audit_log` | Bounded `jsonb` columns (`params`, `space_snapshot`, `scope`, `payload`, `before_row`, `after_row`, `meta`) | Strict 1NF (semi-structured column) | Procedural configuration, snapshots, and redacted audit/replay envelopes rather than relational business entities | Application and SQL guard checks; not a second domain ledger |

## 6. Worked normalization example: Unit 1205

Setup: Unit `U-1205` has rooms `BR1` (capacity 4, AC), `BR2` (capacity 1, AC), and `BR3` (capacity 1, no AC), with six `bed_space` rows and six active `tenancy` rows in a September `billing_cycle` `[2026-09-01, 2026-10-01)`.

1. `utility_charge` stores each charge total once: `CHG-EL-COMMON` 3000.00 (unit), `CHG-AC-BR1` 2400.00 (room BR1), `CHG-AC-BR2` 900.00 (room BR2), `CHG-WA-UNIT` 1200.00 (unit), `CHG-NET-UNIT` 1500.00 (unit).
2. `utility_allocation` stores one share per `(charge_id, tenancy_id)`: common electricity 500.00 x 6; BR1 AC 600.00 x 4; BR2 AC 900.00 x 1; water 200.00 x 6; internet 250.00 x 6. Zero-variance invariant holds for every charge (`SUM(allocation.amount) = charge.amount`).
3. Per-tenant electricity/AC subtotals: BR1 tenant 1100.00 (500 + 600), BR2 tenant 1400.00 (500 + 900), BR3 tenant 500.00 (no AC share).
4. `bill` and `bill_item` for `TEN-1205-01`: five stored lines (rent 4000.00 + common 500.00 + BR1 AC 600.00 + water 200.00 + internet 250.00) sum to 5550.00 in `v_bill_paid` with no stored bill total.
5. Overpayment and credit flow (consolidated 32-table path): if `TEN-1205-01` pays 6000.00 on the 5550.00 bill, one `payment` row records `amount = 6000.00` and `credit_forwarded_amount = 450.00`. `v_bill_paid` derives `balance = 5550 - 6000 + 450 = 0.00` and `status = 'paid'`. When the next bill posts, `lintel_apply_credit()` inserts a `credit_use` row (`use_kind = 'bill_apply'`, `amount = 450.00`) referencing that `payment_id` and the new `bill_id`. If the tenancy ends with unused credit after deposit settlement, `lintel_refund_credit()` inserts a `credit_refund` (`status = 'owed'`) and a `credit_use` row (`use_kind = 'refund_part'`), and payout later transitions that same `credit_refund` row to `status = 'paid'` with `transaction_reference`, `paid_at`, and `payout_recorded_by`.
6. Largest Remainder centavo tiebreak: `120500c / 6 = 20083c` remainder `2c`; the two lowest `tenancy_id` rows receive `20084c` (200.84) and four receive `20083c` (200.83), preserving exact reconciliation.

## 7. UNF to 3NF exhibits (before/after)

Exhibit A - Tenancy stay history:
- **Before (UNF)**: `tenant_stay(tenant_id, tenant_code, full_name, stay1_space, stay1_period, stay2_space, stay2_period, ...)` - repeating stay groups; transfers overwrite history.
- **After (3NF)**: `tenant` + `rental_rate` + `tenancy` + `deposit_settlement` + `occupancy_history`. One row per stay; transfer closes the old stay and inserts a new row; deposit lifecycle is a child relation.

Exhibit B - Statement lines and balances:
- **Before (UNF)**: `bill_flat(bill_id, cycle_id, tenancy_id, rent_amount, util1_amount, util2_amount, damage_amount, total_due, paid_amount, balance)` - repeating line columns plus stored derived totals that drift on adjustments.
- **After (3NF)**: `billing_cycle` + `bill` (keyed `(cycle_id, tenancy_id, kind)`) + `bill_item` (keyed `(bill_id, item_key)`) + `payment` (with `credit_forwarded_amount`) + `credit_use` + derived views `v_bill_paid` and `v_tenant_balance`.

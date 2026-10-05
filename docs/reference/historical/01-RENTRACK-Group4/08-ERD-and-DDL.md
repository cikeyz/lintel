# 08 - ERD and DDL Draft Plan - RENTRACK (Postgres 16)

Source: `01-PRD.md`, `02-Architecture.md`, `03-Data-Model.md`, `04-Billing-Math.md`, Proposal Slide 4, Joint-Concept sec 5/9. IM Mod2 (ERD, keys, 1NF-3NF), Mod4 (SQL), Mod5 (ACID, locks). Planning only, no scaffold yet.

Conventions: internal PK `BIGINT GENERATED ALWAYS AS IDENTITY`; external REST refs are scalar string codes (`U-1205`, `U-1205-BR1`, `U-1205-BR1-B2`, `TEN-1205-03`) as `TEXT UNIQUE NOT NULL`. Money `NUMERIC(12,2) CHECK >= 0`, never float. Time `TIMESTAMPTZ`. Stay `DATERANGE`. Balances and status are views, never stored.

## 0. Migration order (locked)

- `001_gist_first.sql`: `CREATE EXTENSION IF NOT EXISTS btree_gist;` before any EXCLUDE. No tables.
- `002_hierarchy.sql`: Property, Unit, Room, BedSpace + codes.
- `003_tenancy_ranges.sql`: Tenant, Rate, Tenancy + EXCLUDE + one-level CHECK.
- `004_billing.sql`: Cycle, Bill, Bill Item, Charge, Rule, Allocation + idempotency UNIQUEs + views.
- `005_outbox_inbox.sql`: outbox, inbox, sessions.
- `006_audit.sql`: audit_log + append-only triggers/revokes.

## 1. ERD spec (16 graded entities)

Hierarchy: `Property 1:N Unit 1:N Room 1:N BedSpace`. `Tenant 1:N Tenancy`. `Tenancy` points to exactly one space level. Unit derived by join, never stored.

```text
Property -> Unit -> Room -> BedSpace
Tenant -> Tenancy -> (Unit | Room | BedSpace)
RentalRate -> Tenancy (rate FK)
BillingCycle -> Bill -> BillItem
UtilityCharge -> UtilityAllocation (rule FK + snapshot)
Bill + Payment -> v_balance (view)
Tenancy -> OccupancyHistory (fact)
Tenancy -> DepositSettlement
```

E01 property: `property_id PK, property_code TEXT UNIQUE NOT NULL` (`PROP-GUADALUPE-01`), `name TEXT NOT NULL`, `address TEXT NOT NULL`, `created_at`.

E02 unit (SQL name `rental_unit` to avoid keyword confusion): `unit_id PK, property_id FK NOT NULL, unit_code TEXT UNIQUE NOT NULL` (`U-1205`), `unit_no TEXT NOT NULL`, `capacity INT CHECK > 0`, `status CHECK IN ('AVAILABLE','OCCUPIED','RESTRICTED','MAINTENANCE')`, `created_at`. UNIQUE(property_id, unit_no). Index (property_id).

E03 room (bedroom + studio space): `room_id PK, unit_id FK NOT NULL, room_code TEXT UNIQUE NOT NULL` (`U-1205-BR1`), `room_no TEXT NOT NULL`, `room_type CHECK IN ('studio','bedroom','common')`, `capacity INT CHECK > 0`, `has_ac BOOLEAN DEFAULT false`, `status` same enum, `created_at`. UNIQUE(unit_id, room_no). Index (unit_id).

E04 bed_space: `bed_space_id PK, room_id FK NOT NULL, space_code TEXT UNIQUE NOT NULL` (`U-1205-BR1-B2`), `bed_label TEXT NOT NULL`, `status` same enum, `created_at`. UNIQUE(room_id, bed_label). Index (room_id, status).

E05 tenant: `tenant_id PK, tenant_code TEXT UNIQUE NOT NULL` (`T-001`), `full_name TEXT NOT NULL`, `contact TEXT`, `created_at`.

E06 rental_rate: `rate_id PK, amount NUMERIC(12,2) CHECK >= 0`, `currency TEXT DEFAULT 'PHP' CHECK = 'PHP'`, `effective DATERANGE NOT NULL CHECK NOT isempty`, `note TEXT`, `created_at`.

E07 tenancy (occupancy record): `tenancy_id PK, tenancy_code TEXT UNIQUE NOT NULL` (`TEN-1205-03`), `tenant_id FK NOT NULL`, `rate_id FK NOT NULL`, space refs `unit_id/room_id/bed_space_id FK NULL` with `CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1)`, `stay DATERANGE NOT NULL CHECK (lower(stay) IS NOT NULL AND NOT isempty(stay))`, `status CHECK IN ('active','ended','reserved') DEFAULT 'active'`, `deposit NUMERIC(12,2) DEFAULT 0 CHECK >= 0`, `expected_move_out DATE`, `created_at`. Whole-studio solo uses one Room row of type `studio`; whole-unit uses `unit_id` path. Overlap guard: `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL)` plus equivalent partial excludes for room/unit paths. Capacity counts and DORMCARE restriction blocks are tx checks outside the constraint. History: close `upper(stay)`, open new row on transfer, never UPDATE. Indexes: GiST (bed_space_id, stay); btree (status, tenant_id, room_id, bed_space_id).

E08 billing_cycle: `cycle_id PK, cycle_code TEXT UNIQUE NOT NULL` (`CYC-2026-09`), `period_start/end DATE CHECK start <= end`, `status CHECK IN ('open','locked','posted') DEFAULT 'open'`, `locked_at`, `created_at`. Run locks row `SELECT ... FOR UPDATE` in one tx.

E09 bill (header per tenancy per cycle): `bill_id PK, cycle_id FK NOT NULL, tenancy_id FK NOT NULL, total_due NUMERIC(12,2) DEFAULT 0 CHECK >= 0`, `due_date DATE NOT NULL`, `created_at`. UNIQUE(cycle_id, tenancy_id). Status derived on read.

E10 bill_item (idempotent line): `bill_item_id PK, bill_id FK NOT NULL, cycle_id FK NOT NULL, tenancy_id FK NOT NULL, item_key TEXT NOT NULL` (`rent`, `util:CHG-EL-COMMON`, `verified:INSP-09-114`, `prev-balance`), `amount NUMERIC(12,2) CHECK >= 0`, `source_ref TEXT`, `created_at`. UNIQUE(cycle_id, tenancy_id, item_key) = double-run guard (A3).

E11 utility_charge (landlord bill to split): `charge_id PK, charge_code TEXT UNIQUE NOT NULL` (`CHG-EL-COMMON`), `cycle_id FK NOT NULL, unit_id FK NOT NULL, room_id FK NULL`, `scope CHECK IN ('unit','room','individual')`, `total NUMERIC(12,2) CHECK >= 0`, `description TEXT NOT NULL`, `created_at`. Guard `CHECK ((scope='room' AND room_id IS NOT NULL) OR scope<>'room')`.

E12 allocation_rule: `rule_id PK, rule_name TEXT NOT NULL`, `method CHECK IN ('included','equal','room_based','occupancy_day','fixed')`, `params JSONB DEFAULT '{}'`, `created_at`. UNIQUE(rule_name, method). Fixed validated in code.

E13 utility_allocation (3NF fact): `allocation_id PK, charge_id FK NOT NULL, tenancy_id FK NOT NULL, rule_id FK NOT NULL, amount NUMERIC(12,2) CHECK >= 0`, `inputs JSONB NOT NULL` (occupant_count, day weights, fixed amount/pct), `created_at`. UNIQUE(charge_id, tenancy_id). Zero-variance per charge in one tx or ROLLBACK (A6). Reversals only.

E14 payment: `payment_id PK, bill_id FK NOT NULL`, `amount NUMERIC(12,2) CHECK > 0`, `transaction_reference TEXT UNIQUE NOT NULL`, `paid_at DEFAULT now()`, `created_at`. Multiple per bill. Tx: `SELECT bill FOR UPDATE`, INSERT, COMMIT.

E15 deposit_settlement: `settlement_id PK, tenancy_id FK NOT NULL, bill_id FK NULL`, `amount NUMERIC(12,2)`, `kind CHECK IN ('deposit_hold','deposit_apply','settlement','refund')`, `created_at`. Verified DORMCARE damage lands as BillItem on final statement, settled here (A5).

E16 occupancy_history (append-only fact): `history_id PK, tenancy_id FK NOT NULL`, `event CHECK IN ('assign','transfer_out','transfer_in','move_out','restrict','clear')`, `space_snapshot JSONB NOT NULL`, `recorded_at DEFAULT now()`.

Infra (not graded): `outbox(outbox_id PK, aggregate TEXT, event_key TEXT UNIQUE, payload JSONB, sent_at NULL, created_at)`, `inbox(event_id TEXT PK, seq BIGINT, space_ref TEXT, payload JSONB, received_at)` + `space_seq(space_ref PK, last_seq BIGINT)` for 409 ordering, `app_session(session_id PK, user_id, role CHECK landlord/admin/tenant, scope, expires_at, revoked_at NULL)`, `audit_log(audit_id PK, actor, action, target, before_row JSONB, after_row JSONB, created_at)` append-only, index (created_at).

## 2. Derived views

```sql
CREATE VIEW v_bill_paid AS
SELECT b.bill_id, b.total_due, COALESCE(SUM(p.amount),0)::NUMERIC(12,2) AS paid
FROM bill b LEFT JOIN payment p ON p.bill_id = b.bill_id GROUP BY b.bill_id;
-- status: paid if paid >= due; partial if 0 < paid < due; unpaid if paid = 0 and now <= due; overdue if paid < due and now > due
CREATE VIEW v_tenant_balance AS
SELECT tenancy_id, SUM(total_due)::NUMERIC(12,2) AS billed,
  (SELECT COALESCE(SUM(p.amount),0) FROM payment p JOIN bill b USING (bill_id) WHERE b.tenancy_id = t.tenancy_id)::NUMERIC(12,2) AS paid
FROM bill t GROUP BY tenancy_id;
```

## 3. Unit 1205 example rows (A1/A2)

`PROP-GUADALUPE-01 / U-1205` cap 6. Rooms: `U-1205-BR1` master cap 4 AC true; `U-1205-BR2` cap 1 AC true; `U-1205-BR3` cap 1 AC false. Tenancies `TEN-1205-01..06`, September stay `daterange('2026-09-01','2026-10-01','[)')`.

Charges: `CHG-EL-COMMON` unit 3000.00; `CHG-AC-BR1` room BR1 2400.00; `CHG-AC-BR2` room BR2 900.00. Allocations: common 500.00 x6; master AC 600.00 x4; BR2 AC 900 x1. Totals: master 1100.00, BR2 1400.00, BR3 500.00 (A1). Statement TEN-1205-01: 4000 + 500 + 600 + 200 + 250 + 0 = 5550.00 with rule_id + inputs per line (A2). Remainder: 120500c/6 = 20083c rem 2, two get 20084c, four 20083c.

## 4. DDL excerpts

```sql
-- 001_gist_first.sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
-- 003_tenancy_ranges.sql
ALTER TABLE tenancy ADD CONSTRAINT tenancy_one_level CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1);
ALTER TABLE tenancy ADD CONSTRAINT no_overlap_bed EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL);
-- 004_billing.sql
ALTER TABLE bill ADD CONSTRAINT uq_bill_cycle_tenancy UNIQUE (cycle_id, tenancy_id);
ALTER TABLE bill_item ADD CONSTRAINT uq_billitem_idem UNIQUE (cycle_id, tenancy_id, item_key);
ALTER TABLE utility_allocation ADD CONSTRAINT uq_alloc_idem UNIQUE (charge_id, tenancy_id);
ALTER TABLE payment ADD CONSTRAINT uq_payment_ref UNIQUE (transaction_reference);
```

Billing tx: `BEGIN; SELECT cycle FOR UPDATE; snapshot occupants; INSERT bill + items + allocations + outbox; verify SUM(alloc)=charge; COMMIT;` ROLLBACK on mismatch. Never hold tx across HTTP.

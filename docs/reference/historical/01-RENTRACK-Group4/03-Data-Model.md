# RENTRACK Data Model - Group 4

Source: Proposal Slide 4, Concept sec 5/9. IM Mod2 (ERD, keys, 1NF-3NF), Mod3 (TCL), Mod5 (ACID, locks).

## 1. Hierarchy

Property 1:N Unit 1:N Room 1:N BedSpace. Tenant 1:N Tenancy. Tenancy links Tenant to a space (unit OR room OR bed) with exactly one level set per row (CHECK), unit derived by join, never stored redundantly.

Tenancy columns: tenancy_id PK, tenant_id FK, space refs (nullable room_id / bed_space_id with CHECK one-level), stay daterange, status, rental rate FK, deposit, created_at. History preserved by closing stay end date and opening a new row on transfer.

## 2. Entities (16, Concept sec 9 left column)

Structure: Property, Unit, Room/Space, Bed/Rental Space.
People: Tenant, Tenancy, Rental Rate.
Billing: Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation.
Money/history: Payment, Deposit/Settlement, Occupancy History.

Plus infra (not graded entities): sessions, audit_log, outbox, inbox.

## 3. Integrity rules

- PK/FK everywhere; NOT NULL on required refs; CHECK(scope IN ('unit','room','individual')); room scope requires room_id.
- Overlap guard: EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) + btree_gist first (001 migration). Stops double-booked bed at commit. Capacity counts and DORMCARE restriction blocks live outside the constraint (count active stays vs capacity; join restriction state before assignment).
- Allocation audit: Utility Allocation carries allocation_rule_id FK + inputs snapshot (occupant count, day weights, fixed amount/pct) so statements reproduce.
- Money: NUMERIC(12,2) in DB, integer centavos in code. Balances as views: SUM(bill items) minus SUM(payments). States paid/partial/unpaid/overdue derived on read.
- Idempotency: UNIQUE(billing_cycle_id, tenancy_id, item_key) on Bill Item; UNIQUE(utility_charge_id, tenancy_id) on Allocation; payment.transaction_reference UNIQUE; inbox(event_id) PK.
- Sessions: id PK, user_id FK, role, scope, expires_at, revoked_at. Audit_log append-only.

## 4. Indexes (minimum)

- tenancy(space refs, status, stay) GiST for EXCLUDE + active lookups.
- bill_item(bill_id), allocation(charge_id, tenancy_id), payment(bill_id).
- sessions(id, expires_at), audit_log(created_at).

## 5. Normalization note

Occupancy History and Utility Allocation are separate fact tables (3NF fix): status and shares are derived facts with their own keys, never columns on the space row. This avoids insertion/deletion/update anomalies per Lesson-02 Slide 13.

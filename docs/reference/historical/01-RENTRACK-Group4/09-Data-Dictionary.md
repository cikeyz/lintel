# 09 - RENTRACK Data Dictionary - Group 4

Companion to `03-Data-Model.md` (design) and `08-ERD-and-DDL.md` (DDL). Field-level expansion of all 16 graded entities + infra. Sections 1-5 from deepseek track 2 (intact). Section 6 expanded by DD-RERUN-A swarm (muse-spark, payment + settlement + history specialists, cross-verified vs 08). Section 7 expanded by DD-RERUN-B (deepseek, user + session + audit + messaging specialists). Validator DD-RERUN-C reports appended as sections 8 (mismatch rulings applied below) and 9 (open questions).

DB target: Postgres 16. Migrations 001-006. Money `NUMERIC(12,2)` in DB, integer centavos in code. Timestamps `timestamptz` UTC, display Asia/Manila. Enums as `TEXT + CHECK`. `created_at DEFAULT now()` everywhere; `updated_at` only on mutable config tables. Append-only: bill, bill_item, utility_allocation, payment, occupancy_history, audit_log (INSERT only, corrections are new rows).

Writers legend: LANDLORD = app CRUD; BILLING = billing run; PAYMENT = payment endpoint; MOVEOUT = move-out service; INGEST = DORMCARE inbound; AUTH = login/logout; WORKER = outbox worker; SEED = seeds.

## 1. Domain rules

Scope enum (`utility_charge.scope`, `allocation_rule.scope`): `unit` (all active occupants, `room_id` NULL), `room` (one room only, `room_id` NOT NULL, never leaks to unit denominator), `individual` (exactly one allocation row = full amount).

Method enum (`allocation_rule.method`): `included` (no rows, excluded from zero-variance), `equal` (total / active count, snapshot `occupant_count`), `room_based` (same over `charge.room_id`, distinct label for statement honesty), `occupancy_day` (total x days_present / days_total, snapshot both), `fixed` (configured amount or pct; amounts sum to charge, pct sums to 100). Rule selection: unique active rule matching (property, unit, utility_type, scope); zero or multiple matches fails the run before any write.

Money: max 9,999,999,999.99; non-negative except `bill_item` kind `adjustment` (negative reversals allowed, `amount <> 0`). Largest Remainder tiebreak `tenancy_id ASC` (1205.00/6 = two at 200.84, four at 200.83). Zero-variance: per charge `SUM(allocation) = charge.amount` in-tx or ROLLBACK (A6).

Rates: tenancy pins `rate_id` at creation; rate change = new row + old `is_active=false`; existing tenancies keep old row. Deposit is a tenancy term, not a rate.

Stored statuses: tenancy `active/ended/cancelled`; room + bed `restriction_state clear/restricted`; cycle `open/posted`; outbox `pending/sent/failed/dead`; inbox `processed/rejected_stale/failed`; settlement `open/settled`; roles `landlord/admin/tenant`. Derived on read, never stored: bill paid/partial/unpaid/overdue from SUMs; space vacant/occupied from active count vs capacity with restriction override; tenant balance = SUM(items) - SUM(payments).

Dates: `stay` daterange `'[)'` (move-in inclusive, move-out exclusive); unbounded upper = open-ended. Cycle `period_start` inclusive, `period_end` exclusive.

Restriction protocol: ingest sets `restriction_state='restricted'` + `restricted_at` + reason + `last_dormcare_seq` + history + audit in one tx; assignment to restricted space 409 (A5); clearance flips back (fields nulled, trail stays). Reject `seq <=` stored or older `occurredAt` with 409 STALE_REJECTED, no writes.

Idempotency: UQ `bill(cycle_id,tenancy_id)` + UQ `utility_allocation(charge_id,tenancy_id)` + UQ `bill_item(bill_id,item_key)` (A3); UQ `billing_cycle.run_idempotency_key`; PK `inbox.event_id`; UQ `payment.transaction_reference`.

## 2. Structure

### property (building, hierarchy root)

`property_id` bigint PK identity; `property_code` text UQ (`PROP-001`); `property_name` text; `address_line` text; `city` text; `created_at`, `updated_at`. Writes: LANDLORD, SEED. Sample: `1 | PROP-001 | Sunrise Residences | 1205 Tala Ave | Manila`.

### unit (condo unit; capacity derived = SUM room capacities, never stored)

`unit_id` PK; `property_id` FK; `unit_code` text UQ (`U-1205`); `created_at`, `updated_at`. Writes: LANDLORD, SEED. Sample: `1 | 1 | U-1205`.

### room (bedroom or studio; capacity = configured max)

`room_id` PK; `unit_id` FK; `room_code` text UQ (`U-1205-BR1`); `room_label` text (UQ with unit); `room_kind` CHECK studio/bedroom default bedroom; `capacity` smallint CHECK >= 1; `has_ac` bool default false; `restriction_state` CHECK clear/restricted default clear (INGEST writes these three only); `restricted_at`, `restriction_reason`, `last_dormcare_seq`; `created_at`, `updated_at`. Samples: `1 | 1 | U-1205-BR1 | Master Bedroom | bedroom | 4 | true | clear`; BR2 cap 1 AC true; BR3 cap 1 AC false.

### bed_space (one occupant by definition, no capacity column)

`bed_space_id` PK; `room_id` FK; `space_code` text UQ (`U-1205-BR1-B1`); `space_label` text (UQ with room); restriction triple same as room; `created_at`, `updated_at`. Samples: BR1 B1-B4, BR2 B1, BR3 B1.

## 3. People and agreements

### tenant

`tenant_id` PK; `tenant_code` text UQ (`T-0001`); `full_name` text; `contact_phone` text; `contact_email` text nullable UQ-when-present; `created_at`, `updated_at`. Writes: LANDLORD, SEED.

### tenancy (occupancy record, exactly one space level per row)

`tenancy_id` PK; `tenancy_code` text UQ (`TEN-1205-03`); `tenant_id` FK; `unit_id/room_id/bed_space_id` FK nullable with CHECK exactly one set; `stay` daterange `'[)'` unbounded-upper = open-ended; `status` CHECK active/ended/cancelled default active; `rate_id` FK (pinned agreement snapshot); `deposit_amount` NUMERIC CHECK >= 0 default 0; `closed_at` nullable; `created_at`. EXCLUDE gist `(bed_space_id WITH =, stay WITH &&) WHERE bed_space_id IS NOT NULL` (+ room/unit-path partials); indexes GiST (room_id,stay), (unit_id,stay), btree (tenant_id,status). Capacity + restriction enforced in booking tx outside constraint. Transfer = close old (set upper) + open new row, never UPDATE. Samples: `TEN-1205-01 | T-0001 | bed BR1-B1 | [2026-06-01,2027-05-31) | active | rate 4000 | deposit 4000`; `TEN-1205-05` mid-cycle move-in 2026-10-16.

### rental_rate (config snapshot, immutable in practice)

`rate_id` PK; `property_id` FK; `unit_id/room_id/bed_space_id` nullable same one-level CK; `monthly_rent` NUMERIC CHECK >= 0; `is_active` bool default true; `created_at`, `updated_at`. Edits insert new rows. Sample: master-bed 4000.00 active.

## 4. Billing

### billing_cycle (monthly run scope, locked first in run tx)

`cycle_id` PK; `property_id` FK; `period_start` inclusive / `period_end` exclusive DATE; `billing_date`, `due_date` (CK due >= billing); `status` CHECK open/posted default open; `run_idempotency_key` text nullable UQ; `posted_at` nullable; `created_at`. UQ (property_id, period_start). Sample: Oct 2026, billing 10-01, due 10-05, posted.

### bill (one per tenancy per cycle; totals derived, never typed)

`bill_id` PK; `bill_number` text UQ (`BILL-2026-10-TEN-1205-01`); `cycle_id` FK; `tenancy_id` FK; `kind` CHECK regular/final default regular; `issue_date`, `due_date`; `created_at`. UQ (cycle_id, tenancy_id). Writes: BILLING; MOVEOUT creates `final` if none.

### bill_item (statement line)

`item_id` PK; `bill_id` FK; `item_key` text (`rent` | `util:<charge_id>` | `damage:<inspectionId>` | `adj:<n>`); `kind` CHECK rent/utility/damage/adjustment; `description` text; `amount` NUMERIC CHECK amount <> 0 AND (kind=adjustment OR amount > 0); `allocation_id` FK nullable with CK kind=utility iff set; `source_event_id` text nullable (inbox ref for damage); `created_at`. UQ (bill_id, item_key). Sample bill (5550.00): rent 4000.00; common share 500.00 alloc ref; master AC 600.00; water 200.00; internet 250.00. Damage sample: 1500.00 source evt ref.

### utility_charge (landlord-entered household charge; DORMCARE verified charges bypass this table and append as damage items directly)

`charge_id` PK; `cycle_id` FK; `unit_id` FK (every charge unit-targeted); `scope` CHECK unit/room/individual; `room_id` FK nullable with CK scope=room iff set; `utility_type` CHECK electricity/water/internet/aircon/damage/other; `description` text; `amount` NUMERIC CHECK > 0; `created_by` FK app_user nullable; `created_at`. Samples: common electricity 3000.00 unit; master AC 2400.00 room BR1; Bed2 AC 900.00 room BR2; water 1200.00; internet 1500.00.

### allocation_rule (split policy, one active per property/unit/type/scope)

`rule_id` PK; `rule_name` text; `property_id` FK; `unit_id` FK nullable (NULL = property default); `scope` CHECK; `method` CHECK 5 values; `utility_type` nullable (NULL = any); `params` JSONB default '{}' (fixed: fixedAmount or fixedPct; CK method<>fixed OR params has fixed key); `is_active` bool default true; `created_at`, `updated_at`. CK method<>room_based OR scope=room. Samples: unit-equal, room-equal aircon, occupancy-day, fixed-individual.

### utility_allocation (one share per tenancy per charge, BILLING insert-only)

`allocation_id` PK; `charge_id` FK; `tenancy_id` FK; `allocation_rule_id` FK; `amount` NUMERIC CHECK >= 0; `occupant_count` int nullable CK > 0; `days_present/days_total` int nullable; `fixed_amount` NUMERIC nullable; `fixed_pct` NUMERIC(5,2) nullable CK 0-100; `created_at`. UQ (charge_id, tenancy_id). Samples: common six rows 500.00 count 6; remainder case two rows 200.84 + four 200.83; mid-cycle occupancy-day sample 16/31 days on 1200.00 = 619.35.

## 5. Money and history (expanded DD-RERUN-A 2026-09-21)

### 6.1 payment (multiple per bill, append-only)

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| payment_id | BIGINT GENERATED ALWAYS AS IDENTITY | No | - | PK |
| bill_id | BIGINT | No | - | FK bill.bill_id |
| amount | NUMERIC(12,2) | No | - | CHECK > 0; centavos in code |
| transaction_reference | TEXT | No | - | UQ; payment endpoint idempotency key |
| paid_at | TIMESTAMPTZ | No | now() | UTC stored, Asia/Manila display |
| created_at | TIMESTAMPTZ | No | now() | insert time |

Keys: PK payment_id; FK bill_id; UQ transaction_reference; index (bill_id). Writers: PAYMENT. Tx: SELECT bill FOR UPDATE, INSERT payment, COMMIT. Status derived via v_bill_paid (paid >= due; partial 0 < paid < due; unpaid paid=0 and now <= due; overdue paid < due and now > due).

Samples on BILL-2026-10-TEN-1205-01 (5550.00 = 4000 + 500 + 600 + 200 + 250): `1 | 101 | 3000.00 | TXN-2026-10-120501-A | 2026-10-03 09:00+08`; `2 | 101 | 2550.00 | TXN-2026-10-120501-B | 2026-10-05 14:00+08`. Sum = paid. Dup reference rejected by UQ.

### 6.2 deposit_settlement (deposit lifecycle + final statement)

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| settlement_id | BIGINT GENERATED ALWAYS AS IDENTITY | No | - | PK |
| tenancy_id | BIGINT | No | - | FK tenancy |
| bill_id | BIGINT | Yes | NULL | FK bill; set on deposit_apply/settlement |
| amount | NUMERIC(12,2) | No | - | sign by kind |
| kind | TEXT | No | - | CHECK deposit_hold/deposit_apply/settlement/refund |
| status | TEXT | No | open | CHECK open/settled |
| created_at | TIMESTAMPTZ | No | now() | |

Keys: PK settlement_id; FKs tenancy_id, bill_id; index (tenancy_id), (bill_id) WHERE NOT NULL. Writers: MOVEOUT (final bill if none + settlement rows); BILLING owns final BillItem lines. Flow: verified DORMCARE damage lands as BillItem kind damage on final bill with source_event_id, then settles here.

Samples on TEN-1205-01 (deposit 4000.00): hold 4000.00 settled bill NULL; apply 1500.00 settled against final damage bill 201; refund 2500.00 settled bill NULL.

### 6.3 occupancy_history (append-only fact, 3NF)

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| history_id | BIGINT GENERATED ALWAYS AS IDENTITY | No | - | PK |
| tenancy_id | BIGINT | No | - | FK tenancy |
| event | TEXT | No | - | CHECK assign/transfer_out/transfer_in/move_out/restrict/clear |
| space_snapshot | JSONB | No | - | unit_code, room_code, space_code, stay bounds at event time |
| recorded_at | TIMESTAMPTZ | No | now() | ordering key |

Keys: PK history_id; FK tenancy_id; index (tenancy_id, recorded_at). Writers: LANDLORD (assign, transfer), MOVEOUT (move_out), INGEST (restrict, clear). Transfer = close old upper + open new row + paired transfer_out/transfer_in rows, never UPDATE. Q4: moved tenant 2+ rows ordered by recorded_at/lower(stay), zero overlapping stays (tenancy EXCLUDE + trail as proof).

Samples (T-0001 BR1-B1 to BR3-B1): `31 | TEN-1205-01 | transfer_out | {unit U-1205, room BR1, space BR1-B1, stay_lower 2026-06-01} | 2026-10-16 10:00+08`; `32 | TEN-1205-07 | transfer_in | {unit U-1205, room BR3, space BR3-B1, stay_lower 2026-10-16} | 2026-10-16 10:01+08`.

## 6. Infra (expanded DD-RERUN-B 2026-09-21; not graded, required for A3/A5)

### 7.1 app_user + user_property_access

`id` uuid PK; `email` citext NOT NULL UQ normalized (unknown user verifies dummy hash, no oracle); `password_hash` text argon2id PHC v19 m=65536 t=3 p=1 PIN, salt 16B tag 32B, rehash on login, async max 2 in-flight; `role` CHECK landlord/admin/tenant; `tenant_id` bigint nullable FK tenant with CHECK role=tenant iff set; `status` DEFAULT active CHECK active/disabled (disabled = ACCOUNT_LOCKED); `failed_login_count` DEFAULT 0 (5 in 15min lockout backoff); `locked_until` nullable; `last_login_at` nullable; `reset_token_hash` + `reset_expires_at` nullable (admin one-time reset, 256-bit hashed, TTL 15min, single use, sessions revoked, never logged); `created_at`, `updated_at`. No DELETE; last active admin demote/disable 409 LAST_ADMIN. Writers: AUTH (counters, lockout, rehash, reset consume), ADMIN (create/update/role/disable, reset issue), SEED (demo users, DEMO_SEED_PASSWORD only).

`user_property_access`: `user_id` uuid FK app_user, `property_id` bigint FK property, `granted_by` uuid FK app_user, `granted_at` DEFAULT now(); PK (user_id, property_id). Landlord scope source, never request input. Writers: ADMIN (grant/revoke, audit before/after).

### 7.2 sessions (full lifecycle, matches 13-Auth sec 3)

`id` uuid PK; `token_hash` bytea NOT NULL UQ (sha256 of raw `rt_s_`+base64url(32B) 256-bit, returned once); `csrf_token_hash` bytea NOT NULL (separate 32B, X-CSRF-Token on unsafe methods); `user_id` uuid FK cascade; `role` CHECK snapshot; `scope` JSONB (all | properties ids | self tenantId, login snapshot); `created_at`; `last_seen_at` nullable (touch throttled 60s); `idle_expires_at` NOT NULL (PIN now+30min sliding); `expires_at` NOT NULL (PIN created+8h absolute); `rotated_from` uuid nullable FK sessions; `revoked_at` nullable + `revoke_reason` CHECK logout/logout_all/rotated/admin_revoke/password_change/user_disabled/scope_change/cleanup; `user_agent` nullable; `ip_hash` text nullable HMAC. Indexes (expires_at), (user_id) WHERE revoked_at IS NULL. Lifecycle: max 5 live per user (6th evicts oldest reason cleanup, audited); rotate on carried-cookie login, role/scope change, created>60min next request; 60s grace accepts just-rotated row; revoke on logout/all/admin/password/disabled/scope-change; cleanup worker 5min + opportunistic login (batch 500, audit count>0 actor system); any failure = single 401 SESSION_INVALID. Cookie `__Host-rt_session` prod (Secure HttpOnly SameSite=Strict) / `rt_session_dev` localhost. Writers: AUTH, ADMIN (admin_revoke), WORKER (cleanup), SEED (live/revoked/expired fixtures).

### 7.3 audit_log (append-only)

`id` bigserial PK; `created_at` DEFAULT now(); `actor_type` CHECK user/service/system; `actor_id` text nullable (user uuid / service id / NULL system); `actor_role` nullable (user only); `session_id` uuid nullable ref no cascade; `kid` text nullable with CHECK service rows carry kid; `action` text stable strings; `target_type/target_id` text nullable (codes are labels, never authz inputs); `property_id` bigint nullable scope key; `before/after` JSONB nullable redacted (never hashes/tokens/signatures/bodies; password change logs "changed"; secret.rotate logs kids only); `ip_hash` text HMAC; `meta` JSONB DEFAULT '{}' (requestId/cycleId/reason/counts, no secrets). Indexes (created_at), (target_type,target_id), (actor_type,actor_id), (property_id). Enforcement: app role INSERT+SELECT only, BEFORE UPDATE/DELETE trigger RAISEs, TRUNCATE revoked. Coupling: billing run commits bill+items+allocs+outbox+audit one tx; payment + audit one tx; ingest mutation + audit one tx; auth events post-commit singles; never hold tx across HTTP. Read admin-only paginated; no export without audit.export.

### 7.4 outbox + inbox + space_seq

outbox: `outbox_id` bigint PK identity; `aggregate` text (e.g. TEN-1205-06); `topic` CHECK inspection_request/reminder; `event_key` text UQ (outbound idempotency, reminder key = hash(cycle,tenancy,date)); `payload` JSONB; `status` DEFAULT pending CHECK pending/sent/failed/dead; `attempts` DEFAULT 0; `next_attempt_at` DEFAULT now(); `sent_at` nullable; `created_at`. Worker index (status, next_attempt_at); loop SELECT FOR UPDATE SKIP LOCKED batch, POST with event_key, 2xx sent, fail attempts++ backoff 5s/30s/2m/10m/30m/1h/2h/4h + 10% jitter, exhaust dead + alert. Writers: BILLING (in-run-tx insert), MOVEOUT (inspection row), WORKER, SEED (pre-stage; worker stopped during scripted runs).

inbox: `event_id` text PK (dedup proof); `seq` bigint CHECK >= 1; `space_ref` text nullable (restriction/clearance ordering key; NULL for verified-charges ordered per inspectionId/verifiedAt); `occurred_at` NOT NULL (stale compare); `payload` JSONB (256 KiB cap pre-parse); `status` CHECK processed/rejected_stale/failed; `result` JSONB nullable (stored original for DUPLICATE_IGNORED replay); `received_at` DEFAULT now(). Protocol: HMAC+scope before insert; dup event_id = 200 DUPLICATE_IGNORED stored result zero new writes; stale (seq <= last or occurred_at <= last) = 409 STALE_REJECTED; each event one tx or full ROLLBACK. Writers: INGEST, SEED (pre-staged run-2).

space_seq: `space_ref` text PK; `last_seq` bigint monotonic never backward; `last_occurred_at` nullable (required for older-occurredAt 409 rule). Writers: INGEST same-tx as flip.

Adjacent (13 sec 5, not expanded here): `services` registry (id, scopes[], kid_active, kid_next, auth_mode hmac/oauth2) and `service_nonce` (service_id, nonce PK, seen_at; prune < now-10min).

### Reconciliation flags from DD-RERUN-B (adopted)

R1 table name `app_user` canonical (matches 08 infra + writers legend; 13 prose says users). R2 08 infra paragraph stale, superseded by this section + 13. R3 sessions ship in 005, audit in 006 (13's "007" is numbering drift). R4 uuid for users/sessions rows per 13; graded PKs stay bigint per 08; `app_user.tenant_id` type confirmed at build vs tenant PK. R5 argon2id p=1 per 13 PIN (amendment over 02 p=2/4). R6 inbox write-on-refusal: inbox row is the written refusal/dedup record, zero domain writes; 14's APPLIED/DUPLICATE_IGNORED/STALE_REJECTED are display labels, not new DB values. R7 model dead as outbox status + alert line (no separate outbox_dead table); keep column `event_key`. R8 cookie `__Host-rt_session` prod / `rt_session_dev` dev (13 wins over 10's `sid` shorthand).

## 7. Validator report (DD-RERUN-C 2026-09-21)

Mismatch rulings applied in this doc: 09 names win for property (`property_name/address_line/city/updated_at`), unit (capacity derived, no status/unit_no), room (`room_label/room_kind`, restriction triple, no common), bed (`space_label`, no capacity), tenant (split phone/email, partial UQ), rate (property+space scope, monthly_rent, is_active versioning), tenancy (cancelled + closed_at, no reserved/expected_move_out), cycle (property-scoped, run_idempotency_key, open/posted only), bill (totals derived, bill_number, kind regular/final), bill_item (normalized bill_id FK, kind enum, negatives for adjustment), charge (utility_type, created_by, iff guard, amount > 0), rule (property/unit scoping, is_active, room_based guard), allocation (typed snapshot columns), settlement (status open/settled). Payment + occupancy_history confirmed consistent, no mismatch. Types: capacity smallint>=1, 09 code formats. 08-ERD-and-DDL needs a backfill pass for these names before scaffold (flagged, not silently rewritten).

IM trace: PK/FK/NOT NULL/TEXT+CHECK enums Mod2 + Mod4 DDL; candidate-key UQs Mod2; run-guard UQs Mod2 keys + Mod5 idempotency; one-level/iff guards Mod2 entity integrity + Mod4 CHECK; EXCLUDE gist + room/unit partials Mod4 range + Mod5 commit guard; stay '[)' + cycle bounds Mod4 range + Mod2 temporal; NUMERIC + centavos + Remainder Mod4 sums (algorithm web-only); zero-variance SUM in-tx Mod4 aggregation + Mod5 atomicity; derived views + states Mod4 views + Mod2 3NF; rate pin + transfer versioning Mod2 3NF + Mod3 TCL; append-only + trigger Mod5 recovery + durability; cycle/payment FOR UPDATE locks Mod5 2PL; occupancy-day arithmetic Mod4 (method set web-only config). Restriction protocol, auth/sessions, outbox/inbox/space_seq are web-only reliability/service patterns on Mod5 tx (no IM counterpart).

Open questions (max 8, unsolved): OQ1 rate time-range (is_active bool vs effective daterange for mid-cycle move-in TEN-1205-05 10-16 and retroactive correction; do old tenancies re-point). OQ2 rule selection (unit-specific vs property-default priority, or fail-closed on two matches). OQ3 contacts (phone/email required, format CHECK, email-UQ partial index). OQ4 charge freeze (post-posting amount immutable with reversal-only corrections; pre-post editor). OQ5 deposit lifecycle (open-settled transitions, partial apply/refund, amount sign/CHECK, settlement.bill_id vs final bill kind=final link). OQ6 damage path (verified charges bypass utility_charge as damage items: item_key `damage:<inspectionId>`, source_event_id to inbox wiring, final-bill creator when cycle posted). OQ7 cycle lifecycle (locked real state or open/posted only; posted_at/run_idempotency_key setter; zero-occupant landlord-absorbed recording). OQ8 booking race (capacity + restriction check lock order FOR UPDATE room/bed vs tenancy insert; 409-restricted vs 404-out-of-scope precedence).

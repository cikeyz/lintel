# Application

The single Hono application for Lintel (ADR0010/0013): one process, one
PostgreSQL 16 database, one origin. This directory holds the shared core
(`app/core`), the Lintel Ledger routes (`app/rent`) and the Lintel Upkeep
routes (`app/care`). Status: foundation merged to main as c173982 (PR7); no independent
review is recorded for the merge, and G2 contract freeze and application
acceptance are not recorded.

## What the core provides

ADR0039 coordinates allocation configuration with billing through migration 025's property transaction advisory lock. Billing takes the shared lock before planning; rule create/PATCH takes the exclusive lock before rule row locks, and PATCH re-reads after waiting. [HTTP-race and full application evidence](evidence/2026-11-11-allocation-locking/README.md) records 284 passing tests on the upgraded PG16 template, including the ADR0040/migration 026 rule-write permission boundary. Deploy the database's 023-026 integrity changes first. Public contract 1.18.0 remains unchanged; formal acceptance and independent review remain separate.

| Concern | File | Authority |
|---|---|---|
| Environment validation | core/config.ts | .env.example, SR-30 |
| Connection as the trusted `lintel_app` role through the Drizzle mirror | core/db.ts | db/schema.ts, migration 005 |
| Contract-bound routing: a handler mounts only on a `contracts/routes.json` pair; roles, Origin, CSRF and Idempotency-Key guards come from that inventory | core/http.ts | contracts/routes.json, wire-rules.md |
| Strict JSON bodies: content type, 262144-byte cap before parse, contract Zod schema; responses are checked against the contract response schema | core/http.ts | contracts/zod, BR-AUTH-05/19 |
| RFC 9457 problem documents | core/problem.ts | NFR-API-002 |
| Browser-hardening headers | core/headers.ts | NFR-SEC-006 |
| Argon2id hashing, two in flight, rehash on login | core/password.ts | BR-AUTH-07, NFR-SEC-001 |
| Database sessions, CSRF, rotation (carried-cookie login and renewal after 60 minutes), eviction, uniform 401 | core/session.ts, core/http.ts | BR-AUTH-11..14, NFR-SEC-002, contract 1.1.0 |
| Current property scope and the staff SQL predicate | core/scope.ts | BR-AUTH-02/03, SR-10 |
| Login IP, token reset IP, self change per user and all-route IP buckets; account lockout | core/rate-limit.ts | NFR-SEC-005, BR-AUTH-08, ADR0020 D10 |
| Append-only redacted audit writer | core/audit.ts | BR-AUTH-15, NFR-SEC-007 |
| Domain Idempotency-Key replay store | core/idempotency.ts | FR-024, SR-27 |
| Session cleanup worker: every 5 minutes, batches of 500, audited when a batch closes rows | core/session-cleanup.ts, worker.ts | BR-AUTH-12, NFR-SEC-002 |
| Password policy: 12 to 128 characters, not the account email, not in the bundled SecLists top-10,000 list; applied on user creation, password change and token reset | core/password-policy.ts, core/data/ | BR-AUTH-07, NFR-SEC-001, contract 1.1.0 |

Implemented contract routes: `GET /v1/health`, `POST /v1/auth/login`,
`POST /v1/auth/logout`, `GET /v1/auth/me`, `PATCH /v1/auth/me`,
`POST /v1/auth/password-reset`, and the admin user/grant routes in
core/admin-routes.ts: `POST /v1/auth/users`, `GET /v1/auth/users`,
`PATCH /v1/auth/users/{id}`, `POST /v1/auth/users/{id}/password-reset`,
`POST /v1/auth/users/{id}/property-grants`,
`GET /v1/auth/users/{id}/property-grants` and
`DELETE /v1/auth/users/{id}/property-grants/{propertyCode}`, and the Ledger
property routes in rent/property-routes.ts: `POST /v1/properties` (admin),
`GET /v1/properties` (scoped page
with the optional propertyCode filter applied after scope),
`GET /v1/properties/{id}` (the legacy id carries the public property code; an
ungranted or unknown code is the same 404) and `PATCH /v1/properties/{id}`
(admin any, landlord on a current grant), and the Ledger space reads in
rent/space-routes.ts: `GET /v1/units/{unitCode}/rooms` (rooms of a scoped unit
in creation order), `GET /v1/occupancy` (one row per room: stored capacity
and restriction state, current occupants), and the unit and bed-space reads
with derived availability (ADR0020 D1): `GET /v1/properties/{id}/units`,
`GET /v1/units/{unitCode}` (UnitDetail with rooms and their bed spaces),
`GET /v1/rooms/{roomCode}`, `GET /v1/rooms/{roomCode}/bed-spaces` and
`GET /v1/bed-spaces/{spaceCode}`, and the space writes in rent/space-writes.ts
(ADR0020 D6): `POST /v1/units/{unitCode}/rooms`,
`POST /v1/rooms/{roomCode}/bed-spaces`, `PATCH /v1/units/{unitCode}`,
`PATCH /v1/rooms/{roomCode}` and `PATCH /v1/bed-spaces/{spaceCode}`, and the Ledger tenancy and tenant
reads in rent/tenancy-routes.ts and rent/tenant-routes.ts:
`GET /v1/tenancies` (propertyCode, status, unitCode and tenantId filters after
scope), `GET /v1/tenancies/{id}`, `GET /v1/tenancies/{id}/history`,
`GET /v1/tenancies/{id}/deposit-settlements`, `GET /v1/tenants` and
`GET /v1/tenants/{id}`, and the Ledger billing reads in rent/billing-routes.ts:
`GET /v1/rental-rates` and `/v1/rental-rates/{rateCode}`,
`GET /v1/allocation-rules` and `/v1/allocation-rules/{ruleCode}`,
`GET /v1/billing/cycles`, `GET /v1/utility-charges`,
`GET /v1/utility-charges/{id}/allocations` and `GET /v1/payments`, the billing
run and history reads in rent/history-routes.ts (ADR0020 D2/D3):
`GET /v1/billing/runs`, `GET /v1/billing/runs/{id}`,
`GET /v1/history/occupancy` and `GET /v1/history/payments`, the statement and
bill reads in rent/statement-routes.ts (ADR0020 D4): `GET /v1/statements`,
`GET /v1/statements/{id}`, `GET /v1/tenants/{id}/statements`, `GET /v1/bills`,
`GET /v1/bills/{id}` and `GET /v1/history/billing`, the Ledger
writes `POST /v1/properties/{id}/units` and `POST /v1/billing/cycles`, the
billing run in rent/billing-run-routes.ts (ADR0027, ADR0032): `POST /v1/billing/runs`
and its reversal `POST /v1/billing/runs/{id}/reversal`, the
Ledger rate and rule writes in rent/rate-rule-routes.ts: `POST /v1/rental-rates`,
`PATCH /v1/rental-rates/{rateCode}`, `POST /v1/allocation-rules` and
`PATCH /v1/allocation-rules/{ruleCode}`, the Ledger tenancy writes in
rent/tenancy-write-routes.ts: `POST /v1/tenancies`,
`POST /v1/tenancies/{id}/close` and `POST /v1/tenancies/{id}/transfer`
(ADR0025), the Ledger payment create in
rent/payment-write-routes.ts: `POST /v1/payments` (ADR0020 D5), the Ledger
deposit settlement and bill adjustment posting in
rent/deposit-adjustment-routes.ts: `POST /v1/tenancies/{id}/deposit-settlements`
and `POST /v1/bills/{id}/adjustments`, the Ledger credit refunds in
rent/credit-refund-routes.ts (ADR0022): `GET /v1/tenancies/{id}/credit-refunds`
and `POST /v1/credit-refunds/{id}/payout`, the Ledger tenant registration and
utility charge create in rent/tenant-charge-write-routes.ts: `POST /v1/tenants`
and `POST /v1/utility-charges`, and the
first Upkeep reads in care/care-routes.ts: `GET /v1/issue-categories` (every
role), `GET /v1/assets`, `GET /v1/assets/{assetCode}`,
`GET /v1/assets/{assetCode}/repair-history`, `GET /v1/condition-records`,
`GET /v1/condition-records/{conditionCode}`, `GET /v1/damage-reports`,
`GET /v1/damage-reports/{reportCode}` and
`GET /v1/damage-reports/{reportCode}/repairs`, and the Upkeep writes in
care/asset-writes.ts: `POST /v1/issue-categories` (admin),
`POST /v1/assets`, `PATCH /v1/assets/{assetCode}` and
`POST /v1/condition-records`, and the damage workflow in
care/report-writes.ts: `GET /v1/report-context`, `POST /v1/damage-reports`,
`POST /v1/damage-reports/{reportCode}/verify`,
`POST /v1/damage-reports/{reportCode}/transition` and
`POST /v1/damage-reports/{reportCode}/repairs`, and the Upkeep reads in
care/inspection-maintenance-routes.ts (ADR0020 D7/D8): `GET /v1/inspections`,
`GET /v1/inspections/{inspectionCode}`,
`GET /v1/inspections/{inspectionCode}/verified-charge`,
`GET /v1/maintenance-schedules`, `GET /v1/maintenance-tasks` and
`GET /v1/recurring-maintenance`, and the verified-charge write in
care/verified-charge-routes.ts (ADR0023, the B3 seam):
`POST /v1/inspections/{inspectionCode}/verified-charge`, and the inspection
perform write in care/inspection-perform-routes.ts (ADR0024):
`POST /v1/inspections/{inspectionCode}/complete`, and the maintenance
writes in care/maintenance-write-routes.ts (ADR0028):
`POST /v1/maintenance-schedules`, `PATCH /v1/maintenance-schedules/{scheduleCode}`,
`POST /v1/maintenance-schedules/{scheduleCode}/generate`,
`POST /v1/maintenance-tasks` and `POST /v1/maintenance-tasks/{taskCode}/complete`, and the
ADR0031 task corrections in the same file: `PATCH /v1/maintenance-tasks/{taskCode}`,
`POST /v1/maintenance-tasks/{taskCode}/cancel` and
`POST /v1/maintenance-tasks/{taskCode}/reopen`. Every other contract pair
answers 404 until its module lands.

User/grant administration (FR-008, BR-AUTH-06/12, NFR-SEC-005): the last
active admin cannot be demoted or disabled (409 LAST_ADMIN; every active admin
row is locked in ascending id order before the check, so concurrent mutual
demotion leaves one admin). A role, status or grant change revokes the
target's live sessions in the same transaction as the change and its audit row
(security-privacy.md: role/scope changes revoke or rotate sessions). Lists use
offset paging in creation/key order with Link and X-Total-Count.

## Commands

Run from the repository root on Node 22 with a PostgreSQL 16 server.

```sh
npm ci --prefix app --ignore-scripts
npm --prefix app run typecheck
# TEST_DATABASE_URL names a disposable database migrated and seeded with
# 001_core1205 per db/README.md. The suite clones it (CREATE DATABASE ...
# TEMPLATE) and drops the clone; the template is never written.
TEST_DATABASE_URL=... npm --prefix app test
# Serve: DATABASE_URL, SESSION_SECRET, IP_HASH_SALT and APP_ORIGIN are required.
npm --prefix app start
# Worker: DATABASE_URL is required. Runs the session cleanup every 5 minutes;
# --once runs a single pass, prints {"task":"session-cleanup","closed":N,...}
# and exits.
npm --prefix app run worker
npm --prefix app run worker -- --once
```

The login role in `DATABASE_URL` must be able to assume `lintel_app`; every
pooled connection sets it as a startup parameter and fails to connect otherwise.
The server binds APP_HOST (default 127.0.0.1) on APP_PORT.

Production serving (ADR0026 D1, D2): with APP_WEB_ROOT set to the absolute
path of the built web/dist, core/static.ts serves the SPA from the same
process after every /v1 route. A file inside the root is returned as itself
(files under /assets/ with `Cache-Control: public, max-age=31536000, immutable`,
others with `no-cache`); a missing /assets/ file is the 404 problem; any other
GET or HEAD outside /v1 returns index.html (`no-cache`) for client routes; an
unknown /v1 path stays the 404 NOT_FOUND problem. A root without index.html
stops the start with a configuration error. Without APP_WEB_ROOT no file is
served. Tests: TC-NFR-SEC-006-APP-03..09 (tests/web-static.test.ts).

Demo dataset (ADR0026 D5): `npm --prefix app run seed:demo` with DATABASE_URL
naming a migrated database that has no property loads the fictional demo data
through the routes in process (demo/seed-demo.ts), including the billing run
of each cycle (`POST /v1/billing/runs`, ADR0027 D15) and the maintenance
schedules and tasks (ADR0028 D13: a 90-day schedule per aircon, a July task
created and completed, the October task generated, an overdue task created by
hand); direct SQL, as lintel_app, covers only the first admin, which no route
can create. LINTEL_DEMO_PASSWORD overrides the
documented demo-only password. It skips a database that already holds the demo
properties and refuses one with any other property. The client address for rate buckets is
the socket peer; forwarded headers are not trusted.

## Implementation choices recorded for review

These fill gaps where the vendored documents state a constraint but not a
value. Each is a reviewable choice, not a new business rule.

- CSRF token: HMAC-SHA256 of the raw session token under SESSION_SECRET. Only
  its SHA-256 is stored, and GET /v1/auth/me can return it without a write.
- Content-Security-Policy: every resource class limited to 'self' with no
  unsafe-inline. The exact source text (13-Sec:67) is not vendored.
- HSTS value `max-age=31536000`, production only.
- Oversized bodies return 400 INVALID_INPUT; the contract declares no 413.
- revoke_reason values written: logout, rotated, evicted, expired,
  access_changed, password_changed (PATCH /v1/auth/me with a new password) and
  password_reset (admin reset issued, and reset token used).
- Lockout window: failures are counted from LOGIN_FAILURE audit rows in the
  last 15 minutes because app_user has no failure timestamp column.
- NFR-SEC-005 "5/15min per email" is applied as the BR-AUTH-08 account lockout;
  "20/15min per IP" is the login IP bucket. ADR0020 D10 publishes
  POST /v1/auth/password-reset at 20 per 15 minutes per client IP and
  PATCH /v1/auth/me at 20 per 15 minutes per user; both are hit before the body
  is parsed (as login is), so any request, including a malformed one, uses
  capacity and a 429 writes nothing. Buckets without a published value
  (GET /v1/auth/me, logout) are not invented.
- Audit actor for an unauthenticated login failure: actor_type user with a null
  actor_id and the target account; the attempted email is not stored.
- Same-key requests are serialized with a transaction advisory lock before the
  business write; the partial unique index remains the final arbiter.
- Replay returns 200 with the original resultId/resource and code
  DUPLICATE_IGNORED; the KEY_REUSE problem carries rule FR-024. Every 200/201
  success of a committed-domain-key route (routes.json idempotent, 45 routes,
  all MutationResult) carries X-Idempotent-Replay: "true" on a replay and
  "false" on the first commit, set by the shared response writer
  (core/http.ts respond); problems, reads and auth routes carry none.
- Role/status/grant changes revoke the target's sessions rather than rotating
  them (an admin cannot hand the target a new cookie); the stored
  revoke_reason is access_changed.
- The users/grants bucket (20/min) is keyed by the authenticated admin and
  covers every mounted /v1/auth/users route, including user creation, grant
  creation and the admin password reset.
- MutationResult labels: user changes return resultId = user UUID with
  resource user; grant revocation returns resultId = `<user UUID>/<propertyCode>`
  with resource property_grant. Audit actions are USER_UPDATE and GRANT_REVOKE
  with redacted before/after snapshots (role, status, tenantCode; grant
  userId/propertyCode/grantedBy/grantedAt).
- Session cleanup closes rows past idle or absolute expiry with revoke_reason
  expired, the same operation as the login-time opportunistic cleanup; it
  never deletes session rows. Each batch that closes rows writes one system
  audit row SESSION_CLEANUP with meta.closed; concurrent passes share the
  backlog through FOR UPDATE SKIP LOCKED.
- Link header: first, prev (when page > 1), next (when page < last) and last,
  each `<path?page=N&limit=L>`.
- Current room occupants: tenancies with status active whose stay contains the
  database current_date, counted at room or bed grain
  (coalesce(t.room_id, b.room_id)); this is the predicate the room capacity
  guard uses in migrations 011/012. A unit-grain stay belongs to no room, so it
  is not counted in any room row.
- GET /v1/occupancy resolves each supplied ref under current scope first (an
  unknown or out-of-scope ref is 404); when both resolve and the room is not in
  the unit, the answer is 400 INVALID_INPUT with details path roomCode
  (wire-rules.md: supplied refs must agree; no status is published for the
  disagreement).
- A tenancy's property is the property of its one space leg; the unitCode
  filter matches every grain inside the unit (BR-OCC-01 derived membership).
  moveIn and moveOut are the lower and upper stay bounds (moveOut null when
  open-ended); expectedMoveOut is the planning column. Money columns convert to
  centavos in SQL as (amount * 100)::bigint.
- Tenant scope follows SR-33: staff need the registration property or a
  linked tenancy's property in current grants; a tenant-role account reads only
  the tenant record its app_user.tenant_id names. The GET /v1/tenants
  propertyCode filter applies the same rule to that one property, after scope.
- Tenancy history lists occupancy_history rows of the tenancy (including
  restrict/clear rows carrying it) in recorded order; the public snapshot drops
  the private ids and restrictedAt is re-rendered as UTC.
- Billing reads scope rates, rules and cycles by their property_id, a charge
  through its cycle, an allocation through its charge and a payment through
  bill, tenancy and space leg. A billingCycleId, billId or tenancyId filter
  resolves under scope first (unknown or out-of-scope is 404), like a path
  code. allocation_rule.params is returned as stored; no route writes it yet.
  utility_allocation.fixed_pct (a percent, CHECK 0-100) is returned as
  fixedPctBasisPoints = fixed_pct * 100.
- Unit and billing cycle create follow the property-create pattern: scope is
  checked inside the replay transaction (404 first), then the insert with
  ON CONFLICT DO NOTHING; a missed insert is 409 DUPLICATE_RESOURCE naming
  unitCode, cycleCode or periodStart (uq_billing_cycle_property_period). Audit
  actions are UNIT_CREATE and CYCLE_CREATE; MutationResult resource labels are
  unit and billing_cycle with the public code as resultId. The cycle CHECKs
  (period_start < period_end, due_date >= billing_date, BR-BILL-08) are
  answered as 400 INVALID_INPUT with details on periodEnd and dueDate, by
  analogy with the 1.1.0 password policy ruling (a field rule broken by the
  request is a 400 field error); no document names the code for these two
  CHECKs, so this is a reviewable choice.
- Rate and rule writes (FR-002, FR-004) run in the domain replay store. The
  body propertyCode, the space ref, unitCode and every fixed-share tenancyCode
  resolve under staff scope in the same statement (BR-AUTH-05); an unknown or
  out-of-scope code is the same 404 before any other answer. A code that
  resolves in scope but sits in another property than propertyCode (or, for a
  fixed share, outside the rule's unit) is 400 INVALID_INPUT on that field
  (wire-rules.md: supplied refs must agree; ADR0020 D11 confirms the
  occupancy 400). A duplicate rateCode or ruleCode is 409 DUPLICATE_RESOURCE
  through ON CONFLICT DO NOTHING on uq_rental_rate_code and
  uq_allocation_rule_code (wire-rules.md 1.1.0: a create that would collide
  with an existing unique business key; see Gaps for the enumerated list).
  Audit actions RATE_CREATE, RATE_UPDATE, RULE_CREATE and RULE_UPDATE;
  resource labels rental_rate and allocation_rule with the public code as
  resultId. Rent converts from centavos to NUMERIC(12,2) in SQL as
  centavos::numeric / 100 (no floating point). A rate patch toggles isActive
  only (PatchRate); BR-TEN-04 change = insert a new rate, then deactivate the
  old one. A rule patch compares the resulting ruleName, method, params and
  isActive with the stored row (canonical JSON) and rejects no change with 400.
  ck_allocation_rule_room_based is answered as 400 on method, like the cycle
  CHECKs. params is written as sent and read back as stored.
- Tenant registration (FR-002, ADR0016): registrationPropertyCode resolves
  under staff scope first (an ungranted or unknown code is the same 404). The
  insert runs in a savepoint; uq_tenant_code and uq_tenant_email (partial, on a
  non-null contact_email) answer 409 DUPLICATE_RESOURCE naming tenantCode or
  contactEmail. Audit action TENANT_CREATE with fullName and contacts redacted;
  resource label tenant with the tenantCode as resultId.
- Utility charge create (FR-004): billingCycleCode, target.unitCode and, by
  scope, target.roomCode or target.tenancyCode resolve under staff scope first
  (404). Codes that resolve but disagree are 400 INVALID_INPUT naming the
  field: a unit outside the cycle's property, a room outside the unit, a
  tenancy outside the unit, or a tenancy whose stay does not overlap the cycle
  period (guard_charge "FR-004 individual recipient mismatch"). The cycle row
  is locked and a posted cycle is 422 UNPROCESSABLE rule FR-004 before the
  insert (guard_charge 55000 "FR-004 posted charge is immutable"; the consumed
  rule precedent). A duplicate chargeCode is 409 DUPLICATE_RESOURCE through ON
  CONFLICT DO NOTHING on uq_utility_charge_code. created_by is the actor;
  amountCentavos converts to NUMERIC(12,2) in SQL. Audit action CHARGE_CREATE,
  resource label utility_charge with the chargeCode as resultId.
- Tenancy assign (FR-002, UC-01): the tenant (SR-33 staff scope), the rate
  and the space resolve under scope first (404). A rate that resolves but is
  inactive or pinned to another space is 400 on rateCode: guard_tenancy names
  both "rate must match selected space" and no 409 code fits. A duplicate
  tenancyCode is 409 DUPLICATE_RESOURCE (checked before the insert so a
  clashing code is not masked by a guard answer, then arbitrated by
  uq_tenancy_code). The insert runs in a savepoint inside the replay
  transaction; guard_tenancy failures map to 409 by SQLSTATE and the
  migration 003 message: 23P01 (same-tenant, same-space, cross-grain or
  EXCLUDE overlap) OVERLAP_REJECTED; "FR-001 room capacity exceeded" and
  "FR-001 unit has no derived capacity" (a unit with no rooms) CAPACITY_EXCEEDED;
  "FR-019 space is restricted" SPACE_RESTRICTED. The guard takes the SR-10
  locks, so a last-slot race commits one stay. lintel.actor_id is set for the
  transaction so lintel_tenancy_effects attributes its ASSIGN or MOVE_OUT
  audit row to the caller; the route also writes TENANCY_CREATE or
  TENANCY_CLOSE with the replay fact (two audit rows per write: the
  trigger's row carries the private tenancy id as target_id, as migration 008
  defines). resultId is the tenancy code, resource tenancy. No deposit_hold
  row is written: deposit settlement is its own route
  (POST /v1/tenancies/{id}/deposit-settlements) and the seeds insert the hold
  separately.
- Tenancy close (FR-007, FR-020, UC-04): the tenancy and the billing cycle
  resolve under scope (404); a cycle of another property is 400 on
  billingCycleCode (otherwise lintel_tenancy_effects raises 23514); the SR-10
  locks are taken in the 003_move_out seed order; a stay that is not active is
  409 ALREADY_ENDED; moveOut on or before the move-in day is 400 on moveOut
  (an empty half-open stay). The update sets the stay upper bound to moveOut
  and closed_at, and the trigger writes move_out history, INSP-OUT-<code> and
  the final bill header FINAL-<cycle>-<tenancy> (issue date moveOut, due date
  the cycle due date) when absent. Response 200 code CLOSED.
- Tenancy transfer (POST /v1/tenancies/{id}/transfer; FR-002, FR-006, FR-024;
  ADR0025, contract 1.8.0; BR-OCC-10, BR-TEN-06, UC-01, SR-10) runs in the
  domain replay store. The old stay, the billing cycle, the rate and the target
  space resolve under staff scope (404 first). Then 400 INVALID_INPUT on
  billingCycleCode (a cycle of another property), on space (a space in
  another property, or the old stay's own space), on rateCode (inactive or
  not pinned to the target). The tenant, both units in key order, their rooms
  and beds, then the old stay are locked (SR-10: both units before any close
  or insert); an old stay that is not active is 409 ALREADY_ENDED; a
  transferDate on or before the move-in day is 400 on transferDate; a taken
  tenancyCode is 409 DUPLICATE_RESOURCE. One savepoint sets
  lintel.billing_cycle_id and lintel.transfer_from_tenancy_id, ends the old
  stay at transferDate (status ended, closed_at; nothing else changes) and
  inserts the new stay for the same tenant from transferDate; migration 018
  then writes transfer_out and transfer_in instead of move_out and assign
  (audit TRANSFER_OUT and TRANSFER_IN by the caller), INSP-OUT and the final
  header FINAL-<cycle>-<old code> for the old stay and INSP-IN for the new
  one. A booking guard refusal on the new stay maps to the assign 409 codes
  and rolls both legs back, so the old stay stays open. The deposit pool and
  credit stay with the old tenancy (no deposit row is written or moved).
  201 MutationResult resultId = the new tenancyCode, resource tenancy, code
  CREATED; route audit TENANCY_TRANSFER on the new code with the old code,
  status and space before, and the body, moveOut and the effect codes after.
- A rule consumed by a posted cycle (an allocation of a posted cycle names it;
  guard_rule raises 55000 on any change) is answered as 422 UNPROCESSABLE with
  rule FR-004 before the update, so the trigger never surfaces as 500. No
  document names the status for this guard; this is a reviewable choice
  (BR-BILL-10/BR-UTIL-17 make the row immutable; 409 has no fitting guard
  code). guard_rule also blocks isActive on such a rule, so a consumed rule
  can never be deactivated (see Gaps).
- Upkeep rows are scoped by the property of the unit they hang off (asset,
  condition record through its asset, damage report, repair through its
  report). A tenant reads only the damage reports whose reported_by is its own
  user id (SR-12; security-privacy.md: own submissions only), so a report a
  landlord filed about the tenant's bed is not shown to the tenant. The issue
  category lookup is unscoped for every role (wire-rules.md: lookup names are
  not private care history). The AssetQuery and CareQuery code filters narrow
  the page after scope, like the propertyCode filter on properties.

- Duplicate creates (contract 1.1.0, CK ruling 2026-10-17): user create,
  grant create and property create answer 409 DUPLICATE_RESOURCE with the
  clashing field in details[].path (email, propertyCode) and no value of the
  existing row. The unique key (uq_app_user_email, pk_user_property_access,
  uq_property_code) is the arbiter through INSERT ... ON CONFLICT DO NOTHING, so
  two concurrent creates give one success and one 409 and the failed attempt
  writes and caches nothing. Order: role 403, body 400, password policy 400,
  unknown user/property/tenant 404, then 409.
- User create is an auth-lifecycle route (no Idempotency-Key per routes.json).
  The password is checked against the policy before hashing; the insert and its
  USER_CREATE audit row (role, status, tenantCode; no email or credential)
  commit in one transaction. resultId is the new user UUID, resource user.
- Password policy matching: the email comparison ignores letter case because
  app_user.email is citext; the common-list comparison folds letter case
  (ADR0020 D10; the bundled list has no upper-case entries, so the candidate is
  lower-cased before the lookup).
- Grant create locks the grantee row, writes granted_by as the acting admin,
  revokes the grantee's live sessions in the same transaction (a scope
  change, as for revocation) and audits GRANT_CREATE. resultId is
  `<user UUID>/<propertyCode>`, resource property_grant.
- Property create/patch run in the domain replay store. Create audits
  PROPERTY_CREATE; patch locks the row through the staff predicate in the same
  statement (an ungranted or unknown code is the same 404), rejects a patch that
  changes nothing with 400, and audits PROPERTY_UPDATE with before/after.
  resultId is the property code, resource property.

- Password change (PATCH /v1/auth/me, BR-AUTH-09): the current password is
  verified before anything else. A new password passes the policy against the
  resulting email; every live session of the user is then revoked
  (password_changed) and a fresh session is issued in one transaction, sent as
  Set-Cookie on the 200 response; the client re-reads csrfToken from
  GET /v1/auth/me. An email change checks uniqueness (409 DUPLICATE_RESOURCE
  naming email, also when a concurrent writer wins the unique key). A patch
  that changes neither is 400. One post-commit auth row PASSWORD_CHANGE or
  EMAIL_CHANGE records meta.changed and meta.revokedSessions, never the email or
  password. ADR0020 D10: a locked account (BR-AUTH-08) answers 429
  ACCOUNT_LOCKED before the current password is checked; a wrong current
  password is 401 INVALID_CREDENTIALS and counts toward the lockout (the
  lockout window counts LOGIN_FAILURE and CURRENT_PASSWORD_FAILURE audit rows;
  the latter names the authenticated user as actor); a newPassword equal to
  currentPassword is 400 INVALID_INPUT on newPassword, checked after the no-op
  check and before the policy; a password change clears reset_token_hash and
  reset_expires_at in the same UPDATE; an email-only change keeps sessions and
  any pending reset token. A correct current password does not reset
  failed_login_count (only a login success or a token reset does); no document
  says it should.
- Admin reset (POST /v1/auth/users/{id}/password-reset, BR-AUTH-10, CK ruling
  2026-10-17): the token is base64url of 32 random bytes with no prefix; only
  its SHA-256 hex is stored in app_user.reset_token_hash with
  reset_expires_at = now() + 15 minutes. The same transaction revokes every live
  session of the target (password_reset) and writes PASSWORD_RESET_ISSUE with
  meta.revokedSessions and meta.ttlMinutes; the raw token is only in the
  response body. A new issue replaces an earlier token.
- Token reset (POST /v1/auth/password-reset): an unknown, used, expired or
  disabled-account token is 401 INVALID_CREDENTIALS (the token is the
  credential; no other code fits). The policy runs against the account email
  before the token is spent, so a rejected password leaves the token usable.
  The new hash and the cleared token are written in one conditional UPDATE, so
  a concurrent second use finds no row. ADR0020 D10: the same UPDATE sets
  failed_login_count to 0 and locked_until to NULL, and the same transaction
  revokes every live session of the user with revoke_reason password_reset
  (sessions opened after the admin issue, with the old password). No session
  is issued; the user signs in. PASSWORD_RESET_COMPLETE is a post-commit auth
  row with meta.revokedSessions.

- Renewal rotation (BR-AUTH-12; CK ruling 2026-10-17, contract 1.1.0): a guard
  mounted after the session, CSRF, role and Idempotency-Key guards on every
  authenticated route except logout rotates a live session whose row is at
  least 60 minutes old (sessions.created_at). In its own transaction it closes
  the row as rotated (the 60-second grace then applies) and inserts a successor
  with rotated_from, the current scope snapshot and the original expires_at, so
  the 8-hour absolute lifetime never grows; the cookie Max-Age is the remaining
  lifetime. The handler runs on the new session, so a rotated GET /v1/auth/me
  returns the new CSRF token; the response, success or a handler problem,
  carries the cookie. A 401 or a guard 403 never rotates. The conditional
  UPDATE on the live row lets exactly one of several concurrent requests
  rotate; the others carry no cookie. When the handler sets its own session
  cookie (password change) only that cookie is sent.
- Upkeep writes (asset, condition record, issue category) follow the unit
  create pattern: every public code in the body resolves under current scope
  inside the replay transaction (an unknown or out-of-scope code is 404 first);
  codes that each resolve but do not share one space ancestry are 400
  INVALID_INPUT naming the field (as for GET /v1/occupancy); then the unique
  code through ON CONFLICT DO NOTHING is 409 DUPLICATE_RESOURCE naming
  categoryCode, assetCode or conditionCode. The 1.1.0 ruling's first sentence
  ("a create or edit that would collide with an existing unique business key
  returns 409 DUPLICATE_RESOURCE") is applied to these unique public codes;
  its list of routes does not name them. Audit actions are CATEGORY_CREATE,
  ASSET_CREATE, ASSET_UPDATE and CONDITION_CREATE; MutationResult resource
  labels are issue_category, asset and condition_record with the public code
  as resultId. An issue category audit row has no property.
- Asset create: a spaceCode without roomCode takes the bed's own room (the bed
  names its room; ck_property_asset_bed_scope needs both). Asset patch locks
  the row through the staff predicate, compares retiredAt as an instant (the
  same instant in another offset is no change), accepts retiredAt null to
  restore a retired asset (the contract allows null), and rejects a patch that
  changes nothing with 400.
- Condition record create: with inspectionCode and no tenancyCode, the
  inspection's tenancy is recorded (ck_condition_record_inspection_tenancy
  needs a tenancy with an inspection); both supplied and different is 400 on
  inspectionCode. An asset outside the tenancy's space is 400 on assetCode,
  using the applicability rule of lintel_guard_condition and
  lintel_guard_inspection (a unit stay covers the unit; a room stay unit-level
  items and its room; a bed stay unit-level items, its room's room-level items
  and its own bed), also for a tenancy-only record the trigger does not check.
  recorded_by is the caller and recorded_at the database time.
- Care domain-guard refusals (a performed inspection's immutable checklist,
  SQLSTATE 55000, and any 23514 care trigger the service checks did not catch
  first) answer 422 UNPROCESSABLE with the rule the guard enforces (FR-012 for
  condition records, FR-009 for assets). No document names the status or code
  for these; 422 is the contract's code that carries a rule. Reviewable choice.
  When the trigger message leads with a requirement ID (for example
  'FR-012 matching performed baseline required'), that ID is the rule.
- Damage filing (UC-05, BR-DMG-01, SR-12): a tenant files for its current
  stay (status active, stay containing current_date; lintel_guard_tenancy
  rules out a second overlapping stay). The server records the tenant's user
  as reported_by and the stay as the tenancy; a tenancyCode other than that
  stay, or a unit, room, bed or asset outside the stay's space (the condition
  applicability rule above), a retired asset, or a tenant with no current stay
  is the same 404 as an unknown code. Staff file inside their current property
  scope; a tenancy or asset outside the reported space is 400. A report starts
  REPORTED and undetermined; reportedAt defaults to the database time. Audit
  REPORT_CREATE; resource damage_report with the report code as resultId.
- GET /v1/report-context answers a tenant with a current stay: its codes, the
  non-retired assets of the stay space in creation order and every issue
  category. Staff, and a tenant with no current stay, get 404 (see Gaps).
- Verification (FR-011, BR-DMG-04..09) moves REPORTED to VERIFIED only, with
  verified_by the caller and verified_at the database time; a second
  verification is 422 rule FR-011 (no document describes reclassification).
  Body codes resolve under scope (404); a tenancy outside the reported space,
  a tenancy other than the one already on the report, or an inspection of
  another tenancy is 400. The report keeps the given inspection and baseline
  links. tenant_caused without a tenancy is 422 FR-011; existing_damage
  without baselineConditionCode is 422 FR-012; a chargeable class without the
  matching performed move-in baseline is refused by lintel_guard_report (422
  FR-012). Audit REPORT_VERIFY with before/after status, classification and
  link codes.
- Transitions (FR-010, BR-DMG-02/03) follow VERIFIED -> FOR_REPAIR or CLOSED,
  FOR_REPAIR -> REPAIRED or CLOSED, REPAIRED -> CLOSED, under a row lock so
  concurrent requests apply once. Any other move, including a repeat of the
  current status, is 422 FR-010. REPAIRED needs a repair with repairedAt;
  CLOSED needs one or a resolutionNote, which records resolved_by (the caller)
  and resolved_at. A resolutionNote with any status other than CLOSED, or a
  blank one, is 400. resultId is the report code; code CLOSED when closing,
  otherwise UPDATED. Audit REPORT_TRANSITION.
- Repair create (FR-015, BR-MNT-03) appends one repair row (cost from
  centavos, recorded_by the caller) under the report lock; the repair has no
  public code, so resultId is the report code with resource repair. Audit
  REPAIR_CREATE on the report.

- Unit and bed-space availability (ADR0020 D1) is computed in the read
  statement from current stays (status active, stay containing current_date).
  Bed: restricted when the bed or its room is restricted, else occupied when a
  current stay is on the bed, its room or its unit, else vacant. Unit:
  restricted when any of its rooms or beds is restricted, else occupied when
  any current stay at any grain exists, else vacant; capacity is the sum of
  room capacities and occupants count current stays at every grain. Unit
  detail embeds rooms in creation order and each room's beds in creation
  order; out-of-scope and unknown codes are the same 404.

- Space writes (ADR0020 D6) run in the domain replay store with scope checked
  in the locking read (404 before any conflict). Room and bed creates insert
  with ON CONFLICT DO NOTHING and name roomCode/spaceCode when the code exists,
  otherwise roomLabel/spaceLabel; patches run the UPDATE under a savepoint so
  a unique-key race maps to 409 DUPLICATE_RESOURCE (unitCode, roomLabel,
  spaceLabel) and guard_room's capacity rejection maps to 409
  CAPACITY_EXCEEDED, all without aborting the replay transaction. Audit
  actions ROOM_CREATE, BED_SPACE_CREATE, UNIT_UPDATE, ROOM_UPDATE and
  BED_SPACE_UPDATE carry before/after snapshots; resource labels are room,
  bed_space and unit with the public code as resultId (the new code on a unit
  rename). Creating a bed does not check the room capacity (no document ties
  bed count to capacity).

- Property dashboard (GET /v1/dashboard/summary, FR-016): propertyCode is
  required and resolved under the staff grant predicate (admin any property,
  landlord a current grant; ungranted or unknown is the same 404). occupancy
  has one row per unit in creation order: capacity is the sum of its room
  capacities and occupants counts current stays (status active, stay
  containing the database current_date, the ADR0020 D1 predicate) at every
  grain. pendingInspections counts inspections with status pending of the
  property's tenancies (through the tenancy's space leg);
  pendingMaintenanceTasks counts pending tasks on the property's assets,
  overdue or not. restrictedSpaces counts rooms and bed spaces whose own
  restriction_state is restricted; a clear bed under a restricted room is not
  counted again. No document defines these counts beyond the field names, so
  each is a reviewable choice. billing (ADR0030, contract 1.10.0) reads the
  property's bills, regular and final, of open and posted cycles, through the
  bill's tenancy and space leg, and takes every amount from v_bill_paid (the
  statement derivation; no second money formula): outstandingCentavos and
  outstandingBills sum and count the bills whose balance is above zero (a
  bill below zero after a negative adjustment is not netted);
  overdueCentavos and overdueBills sum and count the past-due bills (ADR0030
  D5 and D9 as amended: balance above zero and due_date before the
  Asia/Manila date of the read, (now() AT TIME ZONE 'Asia/Manila')::date,
  partly paid or not; the derived status is unchanged, so a partly paid bill
  past its due date still reads partial on its statement), the same
  predicate as GET /v1/bills?pastDue=true;
  latestCycle is the posted cycle with the greatest period_start, or null,
  with its bill count, billedCentavos (sum of billed) and collectedCentavos
  (sum of billed minus balance: payments net of the part carried forward,
  credit applied and deposit applied). Credit refunds owed (ADR0022) and
  deposits held are not read. The derived status turns overdue on the
  Asia/Manila date too since migration 022 (ADR0035, contract 1.15.0), so the
  statement status, status=overdue, pastDue and this figure agree at every
  hour; the remaining ADR0030 open items (collected versus cash received by
  date, the latest cycle by period, a bill below zero) are recorded there.
  GET /v1/bills takes the ADR0030 D12 filters: pastDue=true (the past-due
  predicate above) and propertyCode (narrows after scope; an ungranted or
  unknown code is an empty page); both combine with status by AND and ride
  on the Link header.

- Audit-log read (GET /v1/audit-log, FR-006/FR-008, admin only): offset pages
  in creation order (created_at, id) with Link and X-Total-Count. AuditQuery
  from and to are date-times with an offset, compared as instants half-open
  [from, to): from inclusive, to exclusive; from later than to is 400
  INVALID_INPUT on to (the ADR0020 D2 answer for history ranges) and equal
  bounds give an empty page. actorId matches actor_id (the acting user's UUID
  as text); system rows have a null actor and never match. Entries return the
  stored before/after and meta as written (the writer redacts them,
  core/audit.ts); session id, actor role and IP fingerprint are not part of
  AuditEntry and are not returned.

- Inspection, verified-charge and maintenance reads (ADR0020 D7/D8) are staff
  only. Inspections are scoped through tenancy and space leg; schedules, tasks
  and recurring flags through the asset's unit. CareQuery and MaintenanceQuery
  code filters narrow the page after scope (a code that matches nothing gives
  an empty page, as on the other care lists); the inspection assetCode filter
  matches inspections with a condition record on that asset. Inspections page
  in creation order, schedules in creation order, tasks by due date then
  creation, recurring flags by asset then category creation order. A task's
  overdue is computed as status pending and due_date before the Asia/Manila
  calendar date of the read, (now() AT TIME ZONE 'Asia/Manila')::date, not the
  database session's current_date (FR-014 AC-D5 says due_date < now; ADR0036,
  contract 1.16.0), so it turns over at Asia/Manila midnight on the same day as
  the bill status and past-due rule (ADR0035); a task due today is not yet
  overdue, and a done or cancelled task never is. A
  recurring flag is an (asset, issue category) pair with 3 or more damage
  reports whose reported_at lies in [now() - 6 months, now()] (BR-MNT-01,
  SR-15, the db/verify Q10 query); asOf is that now() and windowStart is asOf
  minus six months. The trailing-window anchor at the read time is a
  reviewable choice: no document says whether the window trails the read time
  or any past six-month span. Reports of every status count, as in Q10. The
  verified charge of an inspection follows D8 as superseded in part by ADR0023
  D11: reportCodes holds every report linked to the charge in
  verified_charge_report position order (the first is the stored report_id;
  empty when none is linked) and billNumber is the bill of the damage line that
  references the charge. lintel_post_verified_charge
  (migration 009) posts the line and sets state billed in the inserting
  transaction, so a stored charge always reads billed with a bill number;
  ready with a null billNumber is reachable only if that trigger changes. An
  inspection without a charge, a move-in inspection and an out-of-scope
  inspection are the same 404.

- Maintenance task writes (FR-014/FR-024, ADR0028, no contract change) are
  staff only (admin any property, landlord on a current grant of the asset's
  property) with Origin, CSRF and the Idempotency-Key replay store; the asset
  or task is resolved under scope before a replay as well (404). Task create
  (D7): the asset under scope (404), then the schedule when scheduleCode is
  sent (404), a schedule of another asset 400 on scheduleCode; the task starts
  pending with the sent dueDate (any date) and does not change the schedule;
  a taken taskCode is 409 DUPLICATE_RESOURCE naming taskCode, then a schedule
  that already has a task due that day 409 naming dueDate; 201 CREATED,
  resource maintenance_task, audit TASK_CREATE. Complete (D8) takes no body:
  the task under scope (404), locked FOR UPDATE; a done task 422 rule FR-014
  "The task is already done."; the task becomes done with completed_at the
  database now() (no note, cost, completion time or completer column; the
  completer is the audit actor). For a scheduled task the schedule is then
  locked FOR NO KEY UPDATE and, when the task's due date is on or after the
  schedule's next due date, next_due_date becomes due date + interval_days
  and updated_at now(); an earlier task leaves it unchanged; is_active does
  not matter; an advance past 9999-12-31 (the contract's four-digit year) is
  422 rule FR-014. Completing never creates the next task. 200 UPDATED with
  resultId the taskCode; audit TASK_COMPLETE with before {status pending,
  scheduleCode, nextDueDate} and after {status done, completedAt,
  scheduleCode, nextDueDate} (no nextDueDate for an ad-hoc task). Two
  concurrent completes complete once (one 200, one 422). A guard_task refusal
  the service did not catch first is 422 with rule FR-014.
- Maintenance task edit, cancel and reopen (FR-014/FR-024, ADR0031, contract
  1.11.0, migration 020) follow the same guards, scope (re-checked before a
  replay, 404) and replay store, and lock only the task row FOR UPDATE.
  Edit (PATCH, D4) takes dueDate only and only on a pending task (a done or
  cancelled task 422 rule FR-014 "Only a pending task can be edited."); a
  missing or unchanged dueDate is 400 "The patch changes nothing."; on a
  scheduled task a date that already has a task of the schedule is 409
  DUPLICATE_RESOURCE naming dueDate (also when a concurrent create or
  generate takes it first, 23505); the schedule never changes; audit
  TASK_UPDATE with before and after dueDate. Cancel (D5, D6) needs a reason
  that is not blank (400 on reason "The reason is blank."); only a pending
  task (422 "The task is already cancelled." or "A done task cannot be
  cancelled."); the task becomes cancelled with cancelled_at now() and
  cancel_reason, keeps its (schedule, due date) key, is never overdue, and the
  schedule never changes; audit TASK_CANCEL. Reopen (D7, D8) needs a reason
  with the same rule; a done or cancelled task returns to pending with the
  same due date (completed_at, cancelled_at and cancel_reason cleared; the
  reason is kept in the audit row only); a pending task is 422 "The task is
  already pending."; the schedule never changes, so an advance a completion
  made stays and completing the reopened task does not advance it twice;
  audit TASK_REOPEN with the cleared completion or cancellation as before.
  Complete refuses a cancelled task, 422 "The task is cancelled." (D6). Each
  answers 200 UPDATED with resultId the taskCode; two concurrent state changes
  of one task change it once (one 200, one 422).
- Maintenance schedule writes and generate (FR-014/FR-024, ADR0028 D4..D6)
  follow the same guards; the asset or schedule is resolved under scope before
  a replay as well. Schedule create: the asset under scope (404); several
  schedules per asset, any next due date and a retired asset are accepted; the
  schedule starts active and no task is generated; a taken scheduleCode is 409
  naming scheduleCode; 201 CREATED, resource maintenance_schedule, audit
  SCHEDULE_CREATE. Patch: the schedule locked FOR NO KEY UPDATE; intervalDays,
  nextDueDate and isActive; a body with no field or no changed value is 400
  "The patch changes nothing."; updated_at now(); existing tasks are never
  re-dated; 200 UPDATED, audit SCHEDULE_UPDATE with before and after.
  Generate takes no body: the schedule locked FOR NO KEY UPDATE; inactive 422
  rule FR-014 "The schedule is inactive."; a task already on the next due
  date (generated or hand-made) 409 DUPLICATE_RESOURCE naming scheduleCode;
  otherwise one pending task at the next due date coded
  TASK-<scheduleCode>-<YYYY-MM-DD> (a code already used by another task is the
  same 409 with "The generated task code is already taken."); the schedule is
  not changed (completion advances it); 200 CREATED with resultId the task
  code, audit TASK_GENERATE. A generate that meets an uncommitted
  deactivation waits for it and answers 422.

- Verified-charge write (POST /v1/inspections/{inspectionCode}/verified-charge,
  FR-018/FR-021/FR-024, ADR0023, contract 1.6.0) is staff only with Origin,
  CSRF and the Idempotency-Key replay store. Order of answers: core guards
  (role 403, CSRF/Origin 403, body 400 including the 1..10,000,000 amount
  bound), a code sent twice in reportCodes 400 on reportCodes; then in the
  transaction the inspection under staff scope (unknown or out of scope is the
  same 404), locked FOR UPDATE; a body tenancyCode that is not the
  inspection's tenancy 400 on tenancyCode; an existing charge 409
  DUPLICATE_RESOURCE naming inspectionCode; the guard_verified conditions as
  422 UNPROCESSABLE rule FR-018 with the reason (move-in inspection, move-out
  not performed, tenancy not ended, no performed move-in baseline, no verified
  tenant-caused report); each report code in sent order, 422 rule FR-018
  naming it in detail and details[].path reportCodes.<index> (an unknown code
  and a report outside the inspection or its tenancy share the detail "<code>
  is not a damage report of this inspection."; then "is not verified", then
  "is not classified tenant-caused"); no final bill header 422 rule FR-021
  "final bill not issued". A refusal throws inside the transaction: no charge,
  link, bill line, audit row or replay record is written. The insert stores
  report_id = the first sent code, verified_by = the caller, verified_at =
  now() and evidenceRefs as given; migration 009 posts the final damage line
  and migration 017 links report_id at position 1, the route the other codes
  at positions 2..n. uq_verified_charge_inspection_tenancy maps a concurrent
  second post to the same 409. 201 MutationResult resultId = inspectionCode,
  resource verified-charge, code CREATED; audit VERIFIED_CHARGE_CREATE on
  target verified_charge (target id the inspection code) with the tenancy,
  report codes, amount, evidence refs and bill number after. Any ADR0022 D2
  credit offset of the new damage line runs in the same transaction.

- Inspection perform (POST /v1/inspections/{inspectionCode}/complete, FR-012,
  FR-020, FR-024, ADR0024, contract 1.7.0) is staff only with Origin, CSRF and
  the Idempotency-Key replay store. It records no condition: the checklist is
  entered first through POST /v1/condition-records with inspectionCode, and
  conditionCodes must name exactly the inspection's records. Order of answers:
  core guards (role 403, CSRF/Origin 403, body 400), a code sent twice 400 on
  conditionCodes; then in the transaction the inspection under staff scope
  (unknown or out of scope is the same 404), locked FOR UPDATE and re-read;
  already performed 422 rule FR-012 "The inspection is already performed."; a
  move-out inspection whose tenancy has not ended 422 rule FR-020; each sent
  code in sent order that is not a record of this inspection and its tenancy
  422 rule FR-012 with details[].path conditionCodes.<index>; a record of the
  inspection that was not sent; an asset with two records; the applicable
  assets without a record (the lintel_guard_inspection rule at requested_at:
  the stay's space, registered by then and not retired by then), one details
  entry per asset in creation order. A move-out perform does not need a
  performed move-in baseline (lintel_guard_report and guard_verified require
  it where it matters). The update sets performed_by = the caller and
  performed_at = now(); guard_inspection rechecks it (55000 maps to the
  already-performed 422, 23514 to 422 with its rule). 200 MutationResult
  resultId = inspectionCode, resource inspection, code UPDATED; audit
  INSPECTION_PERFORM on target inspection (target id the inspection code) with
  before status pending and after status, performedAt, kind, tenancyCode and
  conditionCodes. A concurrent second perform waits on the lock and answers the
  already-performed 422. A refusal writes nothing. Condition record create
  (ADR0024 D4) refuses a second record of one asset on one inspection with 409
  DUPLICATE_RESOURCE naming assetCode, under the same inspection lock; a record
  with no inspection is unaffected.

- Payment create (POST /v1/payments, FR-003, UC-03, ADR0020 D5) runs in the
  domain replay store. The payments bucket (NFR-SEC-005, 30/min) is hit per
  authenticated user before the body is read. The bill resolves by billNumber
  under staff scope through tenancy and space leg (unknown or out of scope is
  the same 404 before any conflict); the bill row is locked FOR UPDATE
  (BR-PAY-03); a taken transactionReference (unique across all bills, BR-PAY-02)
  is 409 DUPLICATE_RESOURCE naming transactionReference, answered before any
  amount handling (ADR0021). An amount above the remaining due (v_bill_paid
  balance: billed minus payments plus credit forwarded minus deposit_apply
  minus credit applied), including a payment on a fully paid bill, is
  accepted (ADR0021 D6, contract 1.3.0): the payment keeps its full amount and
  the migration 015 trigger stores the excess as payment_credit of the bill's
  tenancy, consumed oldest first by its later bills up to their due. A
  refusal writes and caches nothing, so the same key with a corrected body
  then succeeds. The insert runs in a savepoint:
  uq_payment_transaction_reference maps a concurrent duplicate on another bill
  to 409 DUPLICATE_RESOURCE. paid_at is the database time (the
  contract body has no paid time). Audit PAYMENT_CREATE with the bill's
  property and before/after (remaining due before and after, read back from
  v_bill_paid and never negative, and creditCentavos);
  MutationResult resultId is the transactionReference, resource payment, code
  CREATED (201). ADR0029 (contract 1.9.0, migration 019): the body also
  carries a required paymentMethod (cash, gcash, maya, bank_transfer, check,
  other) and an optional officialReceiptNumber (1 to 20 uppercase letters,
  digits and hyphens); a missing or unknown method and a malformed number are
  400 from the body guard. After the transactionReference check, a number
  already recorded on a payment of the bill's property (through bill, tenancy
  and space) is 409 DUPLICATE_RESOURCE naming officialReceiptNumber; the
  migration 019 trigger guard_payment_receipt (23505
  uq_payment_official_receipt_property, under an advisory lock on property and
  number) maps a concurrent duplicate to the same 409. The same number at
  another property is accepted. Both values are stored as sent, returned on
  GET /v1/payments and GET /v1/history/payments (null for payments recorded
  without them) and added to the PAYMENT_CREATE after row. No route edits
  them (payments are immutable).

- Tenant payment read (GET /v1/payments for a tenant-role account; ADR0034,
  contract 1.14.0; FR-003, FR-005, FR-008, BR-STMT-04): a tenant reads only
  the payments on bills of its own tenant record (paymentScope in
  rent/billing-routes.ts, t.tenant_id in the same SQL as the read), every stay
  of its own, ended stays included, in creation order, with the OR number and
  method. billId and tenancyId resolve only among its own bills and stays;
  another tenant's, another property's and an unknown code are the same 404.
  Staff scope is unchanged. POST /v1/payments and GET /v1/history/payments
  stay staff only (403 for a tenant).

- Deposit settlement posting (POST /v1/tenancies/{id}/deposit-settlements;
  FR-002, FR-007, BR-TEN-05, wire-rules.md "Deposit kind determines
  direction") runs in the domain replay store. The tenancy resolves under
  staff scope (404 first); for deposit_apply the bill resolves under scope
  too (404), and a regular bill or a final bill of another tenancy is 400 on
  billNumber. The tenancy row is locked, then the bill, and the pool sums
  are read under those locks; guard_deposit (migration 004) stays the
  arbiter. Reviewable choices, each named because no document gives the
  status or code:
  - Pool-conservation failures (any write to a settled pool, an apply or
    refund above the held balance, a settlement of a pool whose held amount
    differs from applied plus refunded) are 422 UNPROCESSABLE with rule
    FR-007, the contract's code that carries a rule (the care guard
    precedent above).
  - A deposit_apply above the final bill's remaining due (v_bill_paid
    balance, so credit the bill already consumed counts, ADR0021 D8) is 409 ALREADY_PAID with details
    path amountCentavos, carrying over ADR0020 D5's answer for paying more
    than the remaining due; D5 rules POST /v1/payments, not deposit applies.
  - resultId is the tenancy code, resource deposit_settlement, code POSTED
    (201): deposit_settlement has no public code, so successive postings on
    one tenancy share the resultId and are told apart by
    GET /v1/tenancies/{id}/deposit-settlements. Audit DEPOSIT_SETTLEMENT
    on the tenancy with the held and applied-or-refunded pool in centavos
    before, and the body plus status after. settlement writes status
    settled; every other kind writes open.
- Credit refunds (ADR0022, contracts 1.4.0 and 1.5.0, migration 016): the database
  offsets a closed stay's open credit against its unpaid bills and, once the
  ended tenancy's deposit pool carries its settlement marker, writes the credit
  left as a credit_refund owed; app/ computes no money.
  GET /v1/tenancies/{id}/credit-refunds (contract 1.5.0, property_or_self)
  resolves the tenancy first (404 first): staff under current grants, a
  tenant-role account only among the tenancies of its own tenant record, so
  another tenant's, unknown or hidden tenancy is the same 404; it pages
  v_credit_refund in creation order (created_at, refund_id), owed and paid
  alike, with the payout reference and date (the tenant is the payee). POST /v1/credit-refunds/{id}/payout runs in the
  domain replay store: the refund resolves by refundCode under staff scope
  (unknown or out of scope is the same 404), a transactionReference already
  used by a refund payout is 409 DUPLICATE_RESOURCE naming
  transactionReference, answered before the paid check (the ADR0021 order for
  payments), and a paid refund is 409 ALREADY_PAID. The insert runs in a
  savepoint so a concurrent writer that wins uq_credit_refund_payout_reference
  or pk_credit_refund_payout maps to the same two answers;
  guard_credit_refund_payout re-checks the staff grant. resultId is the
  refundCode, resource credit_refund_payout, code POSTED (201). Audit
  CREDIT_REFUND_PAYOUT on the refund with status owed before and paid plus the
  reference after. Statement.creditRefundOwedCentavos sums the bill's tenancy
  refunds still owed and stays outside balance and total due.
- Bill adjustment (POST /v1/bills/{id}/adjustments; FR-006, BR-BILL-07/10/11,
  wire-rules.md "Add corrections as audited nonzero adjustments") runs in
  the domain replay store. The bill resolves by billNumber under staff scope
  (404), is locked FOR UPDATE, and one bill_item of kind adjustment is
  appended with item_key adj:<n> (n = adjustment lines already on the bill
  plus one; uq_bill_item_key is the arbiter); the reason is the line
  description and the signed nonzero amount the line amount. Posted lines
  are never edited. resultId is `<billNumber>/adj:<n>` (the composite
  precedent of grant revocation), resource bill_item, code POSTED (201).
  Audit BILL_ADJUSTMENT on the bill with the line after. Reviewable choice.

- Billing run (POST /v1/billing/runs; FR-003, FR-004, FR-005, FR-024,
  FR-025; ADR0027, ADR0020 D3; UC-02) runs in the domain replay store. The
  billing runs bucket (5 per minute per user, NFR-SEC-005) is hit before the
  body is read. The cycle resolves under staff scope before any replay
  (unknown and out of scope are the same 404), then again inside the
  transaction, where it is locked FOR UPDATE first. A posted cycle answers 200
  MutationResult code POSTED with X-Idempotent-Replay false and no write: no
  audit row and no replay fact (core/idempotency.ts ExistingOutcome), so a
  concurrent second run, a seed-posted cycle and a new key all get it. An open
  cycle whose billing_date is after (now() AT TIME ZONE 'Asia/Manila')::date
  is then 422 UNPROCESSABLE rule FR-003 with details path cycleCode
  ("Billing date <date>"), before any charge refusal and with no write
  (ADR0032 D1); a run on or after the billing date is accepted however late,
  and a cycle billed before its period starts runs on its billing date. Billed
  stays: every stay of the property overlapping the period whose status is
  not cancelled, in tenancy_id order. Each charge needs exactly one active
  matching rule; unit-scope recipients are the stays in the unit at any grain,
  room-scope the room- and bed-grain stays of the room, minus stays whose
  space reads restricted (ADR0020 D1); individual charges go whole to their
  tenancy. equal and room_based split by Largest Remainder over equal weights,
  occupancy_day over the days inside the period (days_total = their sum),
  fixed by params.fixedShares amounts (exact) or basis points (Largest
  Remainder); ties go to the lower tenancy_id. Every share is checked before
  the first write; a refusal is 422 UNPROCESSABLE rule FR-004 naming the
  charge (no rule, two rules, an included rule, invalid fixed shares, no
  eligible recipient). Then the allocations (with occupant_count, days or the
  fixed amount or percent), one regular bill per stay, numbered
  `BILL-<YYYY-MM>-<tenancyCode>` when the period starts on the first of a
  month and `BILL-<cycleCode>-<tenancyCode>` for any other start day (ADR0032
  D2), (issue billing_date, due due_date) with the full pinned rent
  ("Bed space rent, November 2026"; no line for a zero rent) and one
  `util:<charge_id>` line per positive share, a pending reminder outbox row
  per bill (`REMINDER:<cycle_id>:<tenancy_id>:<due_date + 1>`), and the
  posting with run_idempotency_key the SHA-256 of the user, route and key.
  A taken bill number (a number already held by a bill the run did not
  write, or a stay that already has a regular bill in the cycle) is 409
  DUPLICATE_RESOURCE naming cycleCode and rolls everything back. The
  migration 015 credit_item trigger applies open credit to the new bills.
  201 resultId the cycleCode, resource billing_cycle, code POSTED; audit
  BILLING_RUN with before status open and after status posted plus the bill,
  line, allocation and reminder counts and the billed centavos.
- Billing run reversal (POST /v1/billing/runs/{id}/reversal; FR-006, FR-003,
  FR-024; ADR0032 D3 to D9). Same bucket as the run (hit before the path
  code and body are read), then the path cycle code, the body
  BillingRunReversal {reason} (a reason that is blank after trimming is 400
  INVALID_INPUT on reason, because ck_billing_run_reversal_reason would
  refuse it), the cycle under staff scope before any replay (same 404), a
  same-key replay or KEY_REUSE. In the transaction: the cycle lock first,
  then, in a separate statement so a reversal committed while waiting is
  seen, whether the run is already reversed (200 POSTED existing result, no
  write); an open cycle is 422 UNPROCESSABLE rule FR-006 (details path
  cycleCode); then the cycle's regular bills are locked in bill_id order (a
  final bill naming the cycle is not part of the run); a payment, credit
  application or deposit settlement on any of them is 409 ALREADY_PAID
  (details path cycleCode). Then the billing_run_reversal row (its
  guard_billing_run_reversal trigger re-checks the posted cycle, the staff
  grant and the money) and, per bill whose rent and util:<charge_id> lines sum
  to a nonzero amount, one adjustment line adj:<n> (n the bill's adjustment
  count plus one) for the negated sum, described "Billing run reversed:
  <reason>". Later adjustments are not negated; nothing is updated or
  deleted; the cycle stays posted. 201 resultId the cycleCode, resource
  billing_cycle, code POSTED; audit BILLING_RUN_REVERSAL with before
  {status posted, reversed false} and after {status posted, reversed true,
  billCount, lineCount (negating lines), reversedCentavos, reason}. The
  BillingCycle reads carry reversedAt from billing_run_reversal.
- Billing runs (ADR0020 D3) are posted cycles: the list adds
  status = 'posted' to the CycleQuery filters and the detail takes the cycle
  code of a posted cycle (open, unknown and out-of-scope cycles are the same
  404). History (D2): from and to compare against
  (timestamp AT TIME ZONE 'Asia/Manila')::date, both inclusive; from after to
  is 400 with details path to; tenancyId resolves under scope first;
  occupancy rows are scoped by the propertyId in their stored snapshot, so
  restrict/clear rows without a tenancy are listed; rows page in creation
  order (recorded_at, history_id; payment created_at, payment_id).

- Statements (ADR0020 D4): one bill with its stored lines in creation order
  and billed/paid/deposit_apply/balance/status from v_bill_paid;
  previousBalanceCentavos sums v_bill_paid.balance over the same tenancy's
  bills with an earlier (issue_date, bill_id); totalDueCentavos adds it to the
  balance. Utility lines carry their allocation with the stored inputs;
  damage lines carry the inspection code and evidence refs of their verified
  charge. Staff see bills through the tenancy's property under current
  grants; a tenant sees bills of its own tenant record only. Every statement
  carries propertyName (the property of the stay's space) and tenantName (the
  bill's tenant's full name), read at request time (ADR0029 D13, D14); no
  contact or other tenant's name is returned. ADR0033 (contract 1.13.0, no
  migration): every statement also carries propertyAddressLine and
  propertyCity (property.address_line and city) and stay, the space of the
  bill's own tenancy by the grain of its one leg (unit {unitCode}; room
  {unitCode, roomCode, roomLabel}; bed {unitCode, roomCode, roomLabel,
  spaceCode, spaceLabel}), read at request time from the same tenancy-space
  join that scopes the read; a transferred stay's final bill names the old
  space (ADR0025 D2), and no other tenancy's space is returned.
  GET /v1/tenants/{id}/statements first requires the tenant to be visible
  under SR-33, then lists that tenant's bills in scope. StatementQuery
  from/to and the billing history filter on bill.issue_date, both inclusive.
  The five statement and bill routes share the published statements bucket
  (60 per minute per user, NFR-SEC-005); GET /v1/history/billing does not.

## Gaps that need a ruling

ADR0020 (accepted 2026-10-17, decided by Hark under delegation from CK) rules
every gap this section listed; contract 1.2.0 carries the wire-visible parts.
The rulings not yet implemented here are:


Open for the Ledger write routes and not covered by ADR0020:

- Duplicate rateCode and ruleCode answer 409 DUPLICATE_RESOURCE under the
  general 1.1.0 sentence (a create that collides with an existing unique
  business key), but the enumerated list in wire-rules.md names only user,
  grant, property, unit, cycle and payment creates. A ruling should confirm
  the general reading for rates, rules, tenants, tenancies and charges.
- guard_rule (migration 004) blocks every change, including isActive=false, on
  a rule that a posted cycle consumed, while BR-UTIL-15 needs exactly one
  active matching rule per charge. A consumed rule can therefore never be
  retired, and a new rule for the same (property, unit, utility type, scope)
  makes later runs fail closed. No document says how a consumed rule is
  superseded (a migration would be needed to let isActive change).
- Rule writes do not validate the fixed shares beyond scope and ancestry:
  BR-BILL-17 checks that amounts sum to the charge or percentages to 100 at
  run time, and no document says whether a rule write should also reject
  fixedShares on a non-fixed method, a mix of amount and percentage shares,
  a repeated tenancyCode or a share sum other than 100 percent.
- Transfer (ADR0025 open items, not built): moving the deposit hold or open
  credit to the new stay, transfers between properties and transfers to the
  same space (a mid-stay re-rate) are refused or not modeled; transferDate is
  not tied to the final bill's cycle nor bounded against today; the move-out
  and move-in inspections of a transfer are separate; the 004_transfer
  fixture still records move_out/assign; the NFR-SEC-005 30/min bucket is not
  applied, as for assign and close.
- Assign accepts any moveIn date and any expectedMoveOut: no document bounds
  expectedMoveOut against moveIn (planning data, SR-02) or says whether a
  future moveIn may hold a slot (UC-01 says future reservation does not hold a
  slot in this baseline, while guard_tenancy counts every non-cancelled
  overlapping stay).
- Close accepts a moveOut outside the named cycle's period; no document ties
  moveOut to the cycle that carries the final bill.
- NFR-SEC-005 names a 30/min payments/tenancy/rules bucket. It is built for
  `POST /v1/payments` only (bucket `writes`, keyed per authenticated user, the
  users/grants precedent); no document says whether payments, tenancy and rule
  writes share one 30/min budget or hold one each, so the rate, rule and
  tenancy writes do not use it yet (the remaining route buckets are not built;
  see Not built here).
- Audit-log targets: rows written by database triggers (ASSIGN and MOVE_OUT
  in migration 008, TRANSFER_OUT and TRANSFER_IN in 018, RESTRICT and CLEAR in 009, and the other trigger audits)
  store the private numeric row id in target_id, and some put a numeric
  report_id in meta. AuditEntry calls the field targetCode, but no document
  maps these ids to public codes, so the read returns them as stored; a
  mapping needs a ruling (or a migration that writes codes).
- Credit at move-out (ADR0022 open items, not built): credit stays inside its
  tenancy and is never moved to the same tenant's other or next tenancy; a
  payout pays the whole refund (no partial payout); a positive line posted on
  a bill of the ended tenancy after a refund was recorded is not offset
  against that refund (no reversal row is defined) and stays owed on its bill;
  no deadline for paying a refund out and no interest on credit; the payout
  method (cash, bank transfer, e-wallet) is not recorded beyond the
  transaction reference; a cancelled tenancy never reaches ended, so its
  credit is never offset or refunded. Carried over from ADR0021: a negative
  adjustment after a credit was consumed can leave the consuming bill below
  zero; v_tenant_balance does not subtract open credit (the unused credit is
  read as its own figure since ADR0038, contract 1.18.0); overpayment on an
  open cycle is accepted; the
  statement's creditAppliedCentavos does not name the bill the credit came
  from.
- Payment create: no document says whether a
  payment may be recorded on a bill of an open (not yet posted) cycle or on a
  final bill before move-out settlement; the route accepts any in-scope bill
  with a remaining due.
- Bill adjustment: no document bounds a negative adjustment, so one may push
  a bill's derived balance below zero (an implied credit that ADR0020 D5
  defers for payments, BR-PAY-06); no document says whether adjustments are
  allowed on a bill of an open cycle or on a fully paid bill. The route
  accepts any in-scope bill and any nonzero amount.
- Tenant registration and utility charge create do not use the NFR-SEC-005
  30/min payments/tenancy/rules bucket (neither route is named in it). A charge
  created while a billing run holds its cycle waits on the cycle lock
  (guard_charge) and is refused once the run posts the cycle (ADR0027 D12). No document defines a tenant update or
  deactivation route, so a mistyped registration cannot be corrected through
  the API.
- Deposit settlement and bill adjustment do not use the NFR-SEC-005
  30/min payments/tenancy/rules bucket: no document names either route in
  that bucket (see the bucket gap above).

- Billing run (ADR0027 open items, as narrowed by ADR0032): rent is never
  prorated, so a stay that starts, ends or transfers inside the period is
  billed the full monthly rent; restriction is read at run time; a reminder
  row is queued for every regular bill and the reminder worker that would
  check the derived status and send it is not built (a reversed run's rows
  stay pending); an eligible occupant without a fixed share gets nothing;
  zero shares are stored as zero allocation rows while restricted stays get
  none; NFR-PERF-001 is not measured. ADR0032 open items: a cycle billed in
  advance runs before its period starts; a late run has no deadline; a
  reversed period cannot be billed again; a payment on a reversed bill is
  accepted as overpayment credit; a reversed bill reads billed 0 and status
  paid; the dashboard's latest cycle can be a reversed run; there is no
  per-bill reversal (the bill adjustment route covers it). The deposit
  settlement clause of the reversal's money check cannot fire on a regular
  bill today (guard_deposit links only a deposit_apply to a final bill); it
  is kept because ADR0032 D5 names it.

Property code immutability (D9) and the confirmations in D11 match the
behavior already described above.

Upkeep gaps not covered by ADR0020:

- Evidence storage: SR-29 says opaque EV-UUID refs resolve under a private
  EVIDENCE_ROOT partitioned by property, and wire-rules.md says the upload
  must validate decoded media and scope before retaining it, but no document
  gives the on-disk layout, where the uploader or tenant ownership of a ref is
  recorded (no evidence table exists), the size or dimension limits, or how a
  read re-checks a tenant's access. `POST /v1/evidence` and
  `GET /v1/evidence/{evidenceRef}` are not built, so no ref can resolve under
  scope: a non-empty attachmentRefs on a condition record is 404, like any
  other unknown secondary code. The verified-charge write is the exception by
  ruling (ADR0023 D7): its evidenceRefs are stored as given, neither resolved
  nor scope-checked, until SR-29 lands.
- Verified-charge write (ADR0023 open items): no bound against recorded repair
  cost (the amount is only 1 to 10,000,000 centavos); a verified charge is
  append-only and no route corrects or reverses one (a wrong amount needs a
  reversal design no document gives); the NFR-SEC-005 30/min write bucket is
  not applied to it (no document names a bucket for care writes).
- conditionState is free text (the data dictionary freezes no vocabulary);
  it is not restricted beyond the schema. A pending inspection takes condition
  records whatever its tenancy's status (a move-out inspection only exists
  after the close; ADR0024 D5).
- Inspection perform (ADR0024 open items): a wrong entry on a pending
  checklist cannot be corrected through the API (condition records are
  append-only and a second record of the asset is 409); no route reads an
  inspection's applicable asset list (the web derives it and the server
  rechecks); the NFR-SEC-005 30/min bucket is not applied (no document names a
  bucket for care writes); performedBy has no readable name on the wire.
- Maintenance task writes (ADR0028 open items): completion records no note,
  cost or completion time (the complete takes no body and migration 010 has
  no column), so a late entry cannot be back-dated; the next due date runs
  from the completed task's due date, not the completion date, and only a
  task due on or after the next due date moves it (no document decides
  either); task edit, cancel and reopen are built under ADR0031, which closes
  this gap (its own open items: no reason length bound, an earlier completion
  is kept only in the admin audit log, cancel and reopen never move the
  schedule, a cancelled scheduled task keeps its date key); no NFR-SEC-005
  bucket for care writes; the web dashboard
  lists pending tasks but has no complete, generate or schedule screen.
  Generation is one task per call at the current next due date (no horizon,
  batch or scheduler worker); a second generate under a new key is 409, not a
  zero-write existing result (wire-rules.md publishes that answer for billing
  cycles only); the generated code format is a choice no document fixes;
  schedules on retired assets and hand-made tasks on inactive schedules are
  not refused.
- Payment OR number and method (ADR0029 open items): the OR number is
  optional, so a property that must issue a receipt for every payment is not
  enforced; Lintel records the number staff enter and makes no BIR invoice or
  receipt claim (RR 7-2024 makes the invoice the primary document); the
  20-character uppercase-letter, digit and hyphen format is a choice;
  uniqueness is per property, so one receipt series shared by two properties
  is not protected; the method list is closed and other has no detail; no
  route corrects a wrong number or method (payments are immutable and there is
  no reversal); payments recorded before migration 019 and the fixture seed
  payments read null; a tenant reads the payments of its own bills since
  ADR0034 (contract 1.14.0), and its printed receipt is an acknowledgement,
  not a BIR receipt; statement names are read at request time, so a reprint shows a
  changed name; credit refund payouts and deposit applies record no OR number
  or method.
- Statement address and stay space (ADR0033 open items): the address and the
  room and bed labels are read at request time, so a reprint shows a changed
  address or label; a whole-unit stay is named by its unit code (no unit
  label column); the address is one line and a city (no barangay, province or
  postal code column); the payment receipt and the statement lists carry no
  address or space.
- CreateDamageReport makes reportCode optional, but no document defines a
  server-generated report code (format, sequence or prefix), so a filing
  without reportCode is 400 INVALID_INPUT on reportCode until one is ruled.
- GET /v1/report-context takes no query and returns one required
  tenancyCode. For admin and landlord callers no stay is theirs and none can be
  named, so the route answers 404 for staff; whether staff should get a
  context (and for which stay) is not documented.
- No document says whether a repair may be recorded on a REPORTED (not yet
  verified) or CLOSED report, or whether a verified report may be
  reclassified; repairs are accepted in any status and reclassification is
  refused (422 FR-011).

## Not built here

Ledger routes other than the property routes, the room, occupancy, tenancy, tenant and billing reads, unit and cycle create, the rate and rule writes, the billing run, tenancy assign, close and transfer, payment create, deposit settlement posting and bill adjustments, tenant registration and utility charge create, Upkeep routes other than the asset, category, condition record, damage report, repair, inspection, verified-charge, maintenance schedule, maintenance task and recurring flag reads, the asset, category and condition record writes, the damage workflow writes, the verified-charge write, the inspection perform write and the maintenance writes, the remaining rate buckets, evidence storage, UI and
UAT. See the [evidence record](../docs/07-testing/evidence/2026-10-17-app-foundation/README.md).

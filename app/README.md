# Application

The single Hono application for Lintel (ADR0010/0013): one process, one
PostgreSQL 16 database, one origin. This directory holds the shared core
(`app/core`) and the first Lintel Ledger reads (`app/rent`); the Upkeep
(`app/care`) route module does not exist yet. Status: foundation merged to main as c173982 (PR7); no independent
review is recorded for the merge, and G2 contract freeze and application
acceptance are not recorded.

## What the core provides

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
| Login IP and all-route IP buckets; account lockout | core/rate-limit.ts | NFR-SEC-005, BR-AUTH-08 |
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
in creation order) and `GET /v1/occupancy` (one row per room: stored capacity
and restriction state, current occupants), and the Ledger tenancy and tenant
reads in rent/tenancy-routes.ts and rent/tenant-routes.ts:
`GET /v1/tenancies` (propertyCode, status, unitCode and tenantId filters after
scope), `GET /v1/tenancies/{id}`, `GET /v1/tenancies/{id}/history`,
`GET /v1/tenancies/{id}/deposit-settlements`, `GET /v1/tenants` and
`GET /v1/tenants/{id}`, and the Ledger billing reads in rent/billing-routes.ts:
`GET /v1/rental-rates` and `/v1/rental-rates/{rateCode}`,
`GET /v1/allocation-rules` and `/v1/allocation-rules/{ruleCode}`,
`GET /v1/billing/cycles`, `GET /v1/utility-charges`,
`GET /v1/utility-charges/{id}/allocations` and `GET /v1/payments`, the Ledger
writes `POST /v1/properties/{id}/units` and `POST /v1/billing/cycles`, the
Ledger rate and rule writes in rent/rate-rule-routes.ts: `POST /v1/rental-rates`,
`PATCH /v1/rental-rates/{rateCode}`, `POST /v1/allocation-rules` and
`PATCH /v1/allocation-rules/{ruleCode}`, and the
first Upkeep reads in care/care-routes.ts: `GET /v1/issue-categories` (every
role), `GET /v1/assets`, `GET /v1/assets/{assetCode}`,
`GET /v1/assets/{assetCode}/repair-history`, `GET /v1/condition-records`,
`GET /v1/condition-records/{conditionCode}`, `GET /v1/damage-reports`,
`GET /v1/damage-reports/{reportCode}` and
`GET /v1/damage-reports/{reportCode}/repairs`. Every other contract pair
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
The server binds 127.0.0.1 on APP_PORT. The client address for rate buckets is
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
  password_reset (admin reset issued).
- Lockout window: failures are counted from LOGIN_FAILURE audit rows in the
  last 15 minutes because app_user has no failure timestamp column.
- NFR-SEC-005 "5/15min per email" is applied as the BR-AUTH-08 account lockout;
  "20/15min per IP" is the login IP bucket. Buckets without a published value
  (me, logout) are not invented.
- Audit actor for an unauthenticated login failure: actor_type user with a null
  actor_id and the target account; the attempted email is not stored.
- Same-key requests are serialized with a transaction advisory lock before the
  business write; the partial unique index remains the final arbiter.
- Replay returns 200 with the original resultId/resource and code
  DUPLICATE_IGNORED; the KEY_REUSE problem carries rule FR-024.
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
  app_user.email is citext; the common-list comparison is exact against the
  bundled lines. Both are reviewable choices (see Gaps).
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
  password.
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
  a concurrent second use finds no row. No session is issued; the user signs in.
  PASSWORD_RESET_COMPLETE is a post-commit auth row.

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

## Gaps that need a ruling

- Property edit and DUPLICATE_RESOURCE: the ruling names a duplicate property
  code on property edit, but PatchProperty in contract 1.1.0 has no
  propertyCode field and property has no other unique business column, so a
  patch cannot produce that 409 (a body with propertyCode is 400 under the
  strict schema). Whether the code should become editable is not documented.
- No document says whether a grant may be given to an admin or tenant user
  (their scope does not read grants); grant create does not restrict the
  grantee's role (no rule invented).
- No document says whether the common-password comparison should fold letter
  case; it is exact. The bundled upstream file has 10,001 lines (one entry
  added upstream on 2026-09-08); only 10 entries are 12 or more characters, so
  the length rule already rejects the rest.
- No document says whether a landlord's property grants are removed or kept
  when the user becomes admin or tenant; PATCH keeps them (no rule invented).
- Renewal rotation is not audited: BR-AUTH-12 audits eviction but names no
  audit for rotation, and sessions.rotated_from records the chain. Whether
  rotation should write an auth audit row is not documented.
- PATCH /v1/auth/me with only an email change keeps the current sessions:
  BR-AUTH-09 names logout-everywhere for a password change only.
- POST /v1/auth/password-reset does not revoke sessions when the token is
  consumed (the ruling places revocation at issue time); no document says
  whether sessions created between issue and consumption should also close.
  It also leaves failed_login_count and locked_until as they are, and a self
  password change leaves a pending admin reset token in place; neither is
  documented.
- No document gives a rate bucket for PATCH /v1/auth/me or
  POST /v1/auth/password-reset (NFR-SEC-005 names none); none is invented.
  A wrong current password on PATCH /v1/auth/me is 401 INVALID_CREDENTIALS and
  is not counted toward the BR-AUTH-08 login lockout, which names login
  failures only.
- No document says whether a new password equal to the current one is a
  no-change patch; it is accepted.
- The unit reads (`GET /v1/properties/{id}/units`, `GET /v1/units/{unitCode}`)
  and the bed-space reads (`GET /v1/rooms/{roomCode}`, whose RoomDetail embeds
  BedSpace, `GET /v1/rooms/{roomCode}/bed-spaces`,
  `GET /v1/bed-spaces/{spaceCode}`) are not built. Unit and BedSpace carry a
  derived `availability` of vacant/occupied/restricted. BR-OCC-08 says only
  "active count vs capacity with restriction override". No document says
  (a) whether a partially filled unit (4/6) is vacant or occupied,
  (b) when a unit, which has no restriction field, is restricted (any
  restricted room or bed, or all), (c) whether a bed in a restricted room
  reads restricted (lintel_space_snapshot lets the room state override the
  bed), or (d) whether a bed under a room-grain or unit-grain stay reads
  occupied.
- The occupancy, billing and payment history reads (`GET /v1/history/occupancy`,
  `GET /v1/history/billing`, `GET /v1/history/payments`) are not built.
  HistoryQuery takes from/to as dates, but no document says which timestamp or
  date each history row is filtered on (recorded_at, issue date, paid_at),
  whether to is inclusive, or which time zone turns a timestamptz into a date.
- `GET /v1/billing/runs` and `GET /v1/billing/runs/{id}` are not built. Both
  return BillingCycle, as `GET /v1/billing/cycles` does, with the same
  CycleQuery; no document says whether the run list differs from the cycle list
  (for example only posted cycles) or what `{id}` names when it differs from a
  cycle code.
- `GET /v1/inspections`, `GET /v1/maintenance-schedules`,
  `GET /v1/maintenance-tasks` and `GET /v1/recurring-maintenance` are not
  built. They share CareQuery (propertyCode, tenancyCode, assetCode), but an
  inspection has no asset, and a schedule, task or recurring flag has no
  tenancy; no document says whether those filters match through a join (for
  example inspections with a condition record on the asset) or are rejected.
  `GET /v1/inspections/{inspectionCode}` would be buildable alone but is held
  with its list. `GET /v1/inspections/{inspectionCode}/verified-charge` is not
  built: VerifiedCharge has `reportCodes[]` while verified_charge stores one
  report_id, and `billNumber` is required while a `ready` charge has no bill.
- `POST /v1/payments` is not built. guard_payment rejects an amount above the
  remaining due (SQLSTATE 23514), BR-PAY-06 says an overpayment becomes credit
  forward, and UC-02 says invalid/overpayment "follows the existing
  ALREADY_PAID/validation rules" without saying which code answers an
  overpayment on a partly paid bill (409 ALREADY_PAID, 400 or 422) or whether
  credit forward replaces the rejection.
- Room and bed-space create and the unit, room and bed patches are not built:
  contract 1.1.0 lists DUPLICATE_RESOURCE for unit create but not for a
  duplicate room code or room label, bed code or bed label, nor for a unit
  rename, so the conflict answer for those writes is not ruled.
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
- NFR-SEC-005 names a 30/min payments/tenancy/rules bucket; it is not built
  for the rate and rule writes (the remaining route buckets are not built; see
  Not built here).
- No document says whether a tenant record may link to more than one user;
  no constraint prevents it and PATCH does not add one.

## Not built here

Billing engine, Ledger routes other than the property routes, the room, occupancy, tenancy, tenant and billing reads, unit and cycle create and the rate and rule writes, Upkeep routes other than the asset, category, condition record, damage report and repair reads, the remaining rate buckets, evidence storage, UI and
UAT. See the [evidence record](../docs/07-testing/evidence/2026-10-17-app-foundation/README.md).

# Lintel UAT End-to-end Scripts (draft)

Date: 2026-10-19. Status: DRAFT for review by the QA lead; not executed. Every Actual, Pass, Tester and Date cell is blank on purpose and is filled only by the tester at execution time. No row here is a result, a review or a sign-off.

Read with the [UAT plan](uat-plan.md) (scope, roles, environment, entry and exit criteria, severity) and the [traceability proposal](traceability-proposal.md). The QA lead's [existing UAT scenarios](../uat-scripts.md) UAT-01..UAT-15 are unchanged; steps here cite them where they exercise the same behavior.

## How to read a step

- Step ID: `UAT-D-<scenario>-<step>`. The `UAT-D` prefix keeps these draft steps apart from UAT-01..UAT-15 and from every `TC-` case ID; no existing ID is reused.
- Requirements: FR, AC, BR and NFR IDs from the [PRD](../../01-requirements/prd.md), the [RTM](../../01-requirements/rtm.md), the [business-rule register](../../01-requirements/business-rules.md) and the [NFR register](../../01-requirements/nfr.md).
- Linked test cases: existing IDs from [test-cases.md](../test-cases.md), legacy aliases from the RTM and test plan, and UAT-NN from uat-scripts.md. A blank cell means no existing case covers the step.
- Build: `Built` means the routes or screens the step needs are listed as built in app/README.md or web/README.md at origin/main 76b76fc; `Not built` means they are not. A step marked Not built is recorded as Blocked with the observed answer, never passed from the design.
- Driver: `Web:` is the browser SPA; `API:` is an HTTP client with the session cookie, the CSRF token from GET /v1/auth/me and one Idempotency-Key per write; `psql` and `Operator` steps run only on the disposable demo database.
- Money is shown in pesos as the screens show it; the wire carries integer centavos.

## Scenario index

| Scenario | Title | Roles | Steps | Not built steps |
|---|---|---|---|---|
| [UAT-D-01](#uat-d-01-sign-in-session-and-password) | Sign-in, session and password | Admin, landlord, tenant | 13 | 0 |
| [UAT-D-02](#uat-d-02-users-property-grants-and-the-last-admin) | Users, property grants and the last admin | Admin, landlord | 7 | 0 |
| [UAT-D-03](#uat-d-03-properties-units-rooms-bed-spaces-and-occupancy) | Properties, units, rooms, bed spaces and occupancy | Landlord | 6 | 0 |
| [UAT-D-04](#uat-d-04-tenancy-open-guards-and-transfer) | Tenancy open, guards and transfer | Landlord (two testers for the race) | 8 | 1 |
| [UAT-D-05](#uat-d-05-billing-cycles-utility-charges-and-bills) | Billing cycles, utility charges and bills | Landlord; tenant for the statement check | 10 | 4 |
| [UAT-D-06](#uat-d-06-payments-and-overpayment-credit-adr0021) | Payments and overpayment credit (ADR0021) | Landlord; tenant for the read-back | 10 | 0 |
| [UAT-D-07](#uat-d-07-tenant-statements-and-own-data-scope) | Tenant statements and own-data scope | Tenant | 5 | 0 |
| [UAT-D-08](#uat-d-08-move-in-baseline-tenancy-close-and-move-out-inspection) | Move-in baseline, tenancy close and move-out inspection | Landlord | 7 | 0 |
| [UAT-D-09](#uat-d-09-damage-reports-classification-workflow-and-repairs) | Damage reports, classification, workflow and repairs | Tenant, landlord | 8 | 0 |
| [UAT-D-10](#uat-d-10-verified-damage-charge-on-the-final-bill-adr0023-adr0024) | Verified damage charge on the final bill (ADR0023, ADR0024) | Landlord; tenant for the read-back | 7 | 0 |
| [UAT-D-11](#uat-d-11-deposit-settlement-and-credit-refund-adr0022) | Deposit settlement and credit refund (ADR0022) | Landlord, tenant | 7 | 0 |
| [UAT-D-12](#uat-d-12-restriction-and-clearance) | Restriction and clearance | Landlord, admin | 6 | 4 |
| [UAT-D-13](#uat-d-13-assets-preventive-maintenance-recurring-detection-and-dashboard) | Assets, preventive maintenance, recurring detection and dashboard | Landlord | 7 | 1 |
| [UAT-D-14](#uat-d-14-audit-log-and-append-only-history) | Audit log and append-only history | Admin; operator for the database step | 6 | 0 |
| [UAT-D-15](#uat-d-15-cross-role-scope-and-idempotency) | Cross-role scope and idempotency | Admin, landlord, tenant | 5 | 0 |
| [UAT-D-16](#uat-d-16-overdue-reminders) | Overdue reminders | System worker; landlord | 3 | 2 |
| [UAT-D-17](#uat-d-17-environment-continuity-and-display) | Environment, continuity and display | Operator, admin | 3 | 0 |

Totals (computed by check_uat_draft.py): 17 scenarios, 118 steps, 12 steps whose routes are not built.

## UAT-D-01 Sign-in, session and password

- Roles: Admin, landlord, tenant.
- Build readiness: Built: POST /v1/auth/login, /v1/auth/logout, GET and PATCH /v1/auth/me, the admin reset routes, web /sign-in and /account (app/README.md, web/README.md).
- Demo data: The three demo accounts (one admin, one landlord granted PROP-001, one tenant linked to a core tenant), plus one disposable account for the lockout step. Passwords are handed over out of band and never written here.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-01-01 | Built | Signed out; demo environment up and healthy (UAT-D-17-01). | Web: open /sign-in and sign in as the admin account. Open /account. In browser developer tools, inspect the session cookie. | Sign-in succeeds and lands on the staff home. /account shows role admin. The session cookie is HttpOnly and SameSite=Strict (Secure on HTTPS); no raw session token appears in the page or in local storage. | FR-008, BR-AUTH-01, BR-AUTH-11, BR-AUTH-22, NFR-SEC-002 | TC-FR-008-APP-01, TC-FR-008-APP-05, TC-FR-008-APP-12, TC-FR-008-WEB-01 |  |  |  |  |
| UAT-D-01-02 | Built | Signed out. | Web: sign in with a wrong password for a real account, then with an unknown email. | Both attempts show the same refusal with the same wording; nothing reveals whether the email exists. | FR-008, BR-AUTH-08 | TC-FR-008-APP-02 |  |  |  |  |
| UAT-D-01-03 | Built | Disposable account only (never a demo account); signed out. | Web: enter a wrong password five times within 15 minutes, then the correct password. | After the fifth failure the account is locked: the sixth attempt, even with the correct password, is refused as locked with a retry time (API 429 ACCOUNT_LOCKED with Retry-After). The lock clears after the stated time. | FR-008, BR-AUTH-08, BR-AUTH-17, NFR-SEC-005 | TC-FR-008-APP-03, TC-FR-008-APP-39 |  |  |  |  |
| UAT-D-01-04 | Built | Signed out; one browser profile per role. | Web: sign in as tenant, then as landlord, then as admin, each in its own profile. Compare the navigation. As tenant, type /bills and /inspections into the address bar. | Tenant navigation shows Statements and Account only; the staff addresses answer not available and make no staff request. Landlord and admin see Properties, Occupancy, Bills and Inspections. | FR-008, BR-AUTH-01, BR-AUTH-06, NFR-USE-004 | TC-FR-008-WEB-01, TC-FR-018-WEB-04, TC-FR-018-WEB-05 |  |  |  |  |
| UAT-D-01-05 | Built | Landlord signed in. | Web: delete the session cookie in developer tools (or leave the session idle for more than 30 minutes), then click any staff page. | The app returns to /sign-in. The API answers 401 SESSION_INVALID, the same answer for a missing, expired or revoked session. | FR-008, BR-AUTH-12, BR-AUTH-13, NFR-USE-002 | TC-FR-008-APP-04, TC-FR-008-APP-22 |  |  |  |  |
| UAT-D-01-06 | Built | Tenant signed in in two browser profiles (A and B). | In profile A, change the password (PATCH /v1/auth/me, through /account if the screen offers it). Try in turn: 11 characters, the account email, a common password in different letter case, the current password, then a valid new password with the correct current password. Then refresh profile B. | The four invalid choices are refused with 400 INVALID_INPUT and a reason, with no change. The valid change succeeds; profile A keeps a fresh session and profile B is signed out (401). | FR-008, BR-AUTH-07, BR-AUTH-09, NFR-SEC-001 | TC-FR-008-APP-27, TC-FR-008-APP-29, TC-FR-008-APP-36, TC-FR-008-APP-37 |  |  |  |  |
| UAT-D-01-07 | Built | Admin signed in; tenant signed in elsewhere. | API: admin issues a password reset for the tenant user (POST /v1/auth/users/{id}/password-reset). Use the token once on POST /v1/auth/password-reset with a valid new password, then use it a second time. | The token is shown once. Issue revokes the tenant's live sessions. The first use succeeds within 15 minutes; the second use is 401. The token never appears in the audit log. | FR-008, BR-AUTH-10 | TC-FR-008-APP-31, TC-FR-008-APP-32, TC-FR-008-APP-38 |  |  |  |  |
| UAT-D-01-08 | Built | Landlord signed in; an HTTP client with the landlord cookie. | API: send an unsafe request (for example POST /v1/payments) without X-CSRF-Token, then with the token but a foreign Origin header. | Both are 403 (CSRF_TOKEN, CSRF_ORIGIN) and nothing is written. | FR-008, BR-AUTH-14 | TC-FR-008-APP-06 |  |  |  |  |
| UAT-D-01-09 | Built | Any role signed in; developer tools open. | Inspect the response headers of a /v1 response and of the page. Register a test tenant whose name contains <script>alert(1)</script> (UAT-D-04-01) and open a page that shows the name. | Headers carry a CSP without unsafe-inline, nosniff, Referrer-Policy no-referrer, X-Frame-Options DENY and Cache-Control no-store on /v1; HSTS only on TLS. The name renders as plain text and no script runs. | FR-008, BR-AUTH-19, BR-AUTH-20, NFR-SEC-006 | TC-NFR-SEC-006-APP-01, TC-NFR-SEC-006-APP-02 |  |  |  |  |
| UAT-D-01-10 | Built | Admin signed in; the demo checkout open. | Check that .env is untracked (git status, git ls-files) and that .env.example holds placeholders only. Read the audit entry of a user create (UAT-D-02-01) on GET /v1/audit-log. | No secret is tracked or printed. The audit entry carries no password, hash, token or cookie. | FR-008, BR-AUTH-18, NFR-SEC-007, NFR-SEC-008 | TC-NFR-SEC-008-APP-01, TC-NFR-SEC-007-APP-01, TC-FR-008-APP-25 |  |  |  |  |
| UAT-D-01-11 | Built | Disposable landlord account; six browser profiles. | Sign the same account in from six profiles one after another, then refresh the first profile. | The sixth sign-in evicts the oldest session: the first profile is signed out (401) and the eviction is audited. | FR-008, BR-AUTH-12, NFR-SEC-002 | TC-FR-008-APP-07 |  |  |  |  |
| UAT-D-01-12 | Built | Disposable account; one client IP. | API: send 21 login attempts from one IP within 15 minutes. | The 21st is 429 with Retry-After and writes nothing. | FR-008, BR-AUTH-17, NFR-SEC-005 | TC-FR-008-APP-09 |  |  |  |  |
| UAT-D-01-13 | Built | Read-only database access on the disposable demo database (operator). | psql: read the password_hash prefix of one demo account (SELECT left(password_hash, 30) ...). | The prefix is $argon2id$v=19$m=65536,t=3,p=1. | FR-008, BR-AUTH-07, NFR-SEC-001 | TC-FR-008-APP-10 |  |  |  |  |

## UAT-D-02 Users, property grants and the last admin

- Roles: Admin, landlord.
- Build readiness: Built: GET/POST /v1/auth/users, PATCH /v1/auth/users/{id}, the property-grant routes (API only; no web user screen per web/README.md).
- Demo data: Admin account; PROP-001 from the core seed; a second property created in UAT-D-15-01.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-02-01 | Built | Admin signed in. | API: create a landlord user with a policy-compliant password supplied out of band. Repeat with the same email in different letter case. | First create is 201 and the user can sign in. The repeat is 409 DUPLICATE_RESOURCE naming email. | FR-008, BR-AUTH-01, BR-AUTH-07 | TC-FR-008-APP-25, TC-FR-008-APP-26 |  |  |  |  |
| UAT-D-02-02 | Built | New landlord signed in with no grant. | API: admin grants PROP-001 to the new landlord. The landlord refreshes /properties, signs in again and opens /properties. | The grant revokes the landlord's live sessions (refresh goes to sign-in). After sign-in /properties lists PROP-001 only. The grant is audited. | FR-008, BR-AUTH-02, BR-AUTH-06 | TC-FR-008-APP-28, TC-FR-001-APP-01 |  |  |  |  |
| UAT-D-02-03 | Built | UAT-D-02-02 done. | API: admin revokes the grant. The landlord signs in again and opens /properties and /properties/PROP-001. | The list is empty and the detail is the same not-found answer as an unknown code (404, no fields). | FR-008, BR-AUTH-03, BR-AUTH-04 | TC-FR-008-APP-19, TC-FR-001-APP-04, TC-FR-002-APP-07, TC-FR-003-APP-03 |  |  |  |  |
| UAT-D-02-04 | Built | Exactly one active admin. | API: the admin tries to demote itself to landlord, then to disable itself. | Both are refused with 409 LAST_ADMIN; nothing changes and nothing is cached. | FR-008, BR-AUTH-06 | TC-FR-008-APP-20, TC-FR-008-APP-21 |  |  |  |  |
| UAT-D-02-05 | Built | Admin signed in; the new landlord signed in elsewhere. | API: admin disables the new landlord; the landlord refreshes. | The landlord is signed out at once (401) and cannot sign in again; the change and the revocation are audited. | FR-008, BR-AUTH-12 | TC-FR-008-APP-16 |  |  |  |  |
| UAT-D-02-06 | Built | Admin signed in. | API: change a landlord user's role to tenant without a tenant code, then with an unknown tenant code. | Both are refused and nothing changes; a tenant user always links exactly one tenant. | FR-008, BR-AUTH-02 | TC-FR-008-APP-17 |  |  |  |  |
| UAT-D-02-07 | Built | Landlord and tenant signed in. | API: each calls GET /v1/audit-log and GET /v1/auth/users. | Both are 403 FORBIDDEN_ROLE for both roles. | FR-008, FR-017, BR-AUTH-06 | TC-FR-008-APP-13, TC-FR-008-APP-18, API-AUTH-3 |  |  |  |  |

## UAT-D-03 Properties, units, rooms, bed spaces and occupancy

- Roles: Landlord.
- Build readiness: Built: property, unit, room and bed-space reads and writes; GET /v1/occupancy; web /properties, /units/:unitCode, /occupancy.
- Demo data: Core seed: PROP-001, U-1205 with U-1205-BR1 (4 beds, AC), U-1205-BR2 (1 bed, AC), U-1205-BR3 (1 bed, no AC); extra demo units U-2101..U-2104. Core occupancy is read as of 2026-09-15.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-03-01 | Built | Landlord signed in with the PROP-001 grant. | Web: open /properties, then PROP-001. | PROP-001 lists its units with capacity shown; U-1205 capacity is 6 (4 + 1 + 1), derived from its rooms and not editable as a unit field. | FR-001, BR-OCC-01, BR-OCC-02 | TC-FR-001-APP-12, TC-FR-001-APP-13, TC-FR-001-WEB-01 |  |  |  |  |
| UAT-D-03-02 | Built | UAT-D-03-01 done. | Web: open /units/U-1205 and each room. | BR1 shows 4 bed spaces with AC, BR2 1 with AC, BR3 1 without AC. Each bed shows occupied or vacant, derived from current stays; at the seed date all six are occupied. | FR-001, BR-OCC-04, BR-OCC-08, BR-OCC-09 | TC-FR-001-APP-15, TC-FR-001-APP-16, TC-FR-002-APP-01, Q1a |  |  |  |  |
| UAT-D-03-03 | Built | UAT-D-03-01 done. | Web: open /occupancy and compare a full unit with a partly occupied extra demo unit. | Occupancy is shown per unit and per room; a partial unit shows its occupied count against its capacity (for example 4/6), never above capacity. | FR-001, BR-OCC-09 | TC-FR-002-APP-01, TC-FR-002-APP-02 |  |  |  |  |
| UAT-D-03-04 | Built | Landlord signed in; HTTP client with session cookie and CSRF token. | API: create a unit on PROP-001, a room with capacity 2 in it and two bed spaces, each with its own Idempotency-Key. Resend the room create with the same key and body, then with the same key and a changed body. Create a second unit with a taken code. | Each create is 201 with one row and one audit row. The same-key replay is 200 DUPLICATE_IGNORED with no new row; the changed body is 422 KEY_REUSE. The taken code is 409 DUPLICATE_RESOURCE naming unitCode. | FR-001, FR-024, BR-RES-04, NFR-IDEM-002 | TC-FR-001-APP-09, TC-FR-001-APP-10, TC-FR-001-APP-17, TC-FR-001-APP-19, TC-FR-024-APP-01, TC-FR-024-APP-02 |  |  |  |  |
| UAT-D-03-05 | Built | UAT-D-03-04 done; one tenancy assigned in the new room (UAT-D-04-03). | API: create a room with capacity 0; patch the occupied room's capacity below its current occupants. | Capacity 0 is 400 with no row. The capacity cut is 409 CAPACITY_EXCEEDED and the room is unchanged. | FR-001, BR-OCC-02, BR-OCC-03 | TC-FR-001-APP-18, TC-FR-001-APP-21, TC-FR-001-PG16-02, TC-FR-001-PG16-03 |  |  |  |  |
| UAT-D-03-06 | Built | Landlord signed in. | API: patch PROP-001 name and address; try to change the property code. Open a property code that exists but is not granted, and one that does not exist. | Name and address change with audit. The code cannot change (400). The ungranted and unknown codes give the same 404 with no fields. | FR-001, FR-008, BR-AUTH-04, BR-STMT-05 | TC-FR-001-APP-03, TC-FR-001-APP-08 |  |  |  |  |

## UAT-D-04 Tenancy open, guards and transfer

- Roles: Landlord (two testers for the race).
- Build readiness: Built: POST /v1/tenants, rate create and patch, POST /v1/tenancies. Not built: POST /v1/tenancies/{id}/transfer (app/README.md, Gaps).
- Demo data: A vacant bed space (the new room from UAT-D-03-04 or a vacant extra demo bed); a full room (U-1205-BR1 at the seed date).

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-04-01 | Built | Landlord signed in. | API: register a tenant on PROP-001 with separate phone and email. Register a second tenant with the same email. | First is 201 and readable; the audit redacts name and contacts. The duplicate email is 409 DUPLICATE_RESOURCE naming contactEmail. | FR-002, BR-TEN-07, NFR-SEC-007 | TC-FR-002-APP-21, TC-FR-002-APP-22 |  |  |  |  |
| UAT-D-04-02 | Built | A vacant bed space. | API: create a rental rate pinned to the vacant bed. | 201; the rent reads back exactly in centavos with the pinned space. | FR-002, BR-TEN-04 | TC-FR-002-APP-12, TC-FR-002-APP-13 |  |  |  |  |
| UAT-D-04-03 | Built | UAT-D-04-01 and UAT-D-04-02 done. | API: assign the new tenant to the vacant bed with moveIn, the rate and a deposit, leaving expectedMoveOut empty. Web: refresh /units/<unit>. | 201 with status active. One assign history event with a space snapshot, one pending move-in inspection and one audit row exist. The bed now reads occupied. | FR-002, BR-OCC-01, BR-OCC-11, BR-TEN-01, BR-TEN-02, BR-TEN-03 | TC-FR-002-APP-15, TC-FR-006-APP-01, UAT-04 |  |  |  |  |
| UAT-D-04-04 | Built | A full room and an occupied bed. | API: assign another tenant into the full room; into the occupied bed for an overlapping stay; at unit grain over the occupied unit. | Each is 409 (CAPACITY_EXCEEDED, OVERLAP_REJECTED, CAPACITY_EXCEEDED) and writes no tenancy, history or inspection row (counts before and after match). | FR-001, FR-002, BR-OCC-01, BR-OCC-03, BR-OCC-04, BR-OCC-05, BR-OCC-06, AC-A4 | TC-FR-002-APP-17, TC-FR-002-PG16-01, API-CAP-1, API-OVL-1, Q1b, UAT-04 |  |  |  |  |
| UAT-D-04-05 | Built | A bed whose stay ends on a known date D (closed in UAT-D-08-03). | API: assign a new stay on that bed starting exactly on D. | Accepted: the stay is half-open, so move-out day D is not counted twice. | FR-002, BR-OCC-12 | TC-FR-002-PG16-02, Q4a |  |  |  |  |
| UAT-D-04-06 | Built | A room with exactly one free slot; two testers with prepared requests. | API: both testers send an assignment into the last slot at the same moment. | Exactly one 201 and one 409 CAPACITY_EXCEEDED; the room is never over capacity. | FR-002, BR-OCC-06, NFR-CONC-003 | TC-FR-002-APP-18, TC-FR-001-PG16-04, UAT-04 |  |  |  |  |
| UAT-D-04-07 | Built | UAT-D-04-03 done. | API: set the pinned rate inactive (PATCH isActive false). Read the existing tenancy. Assign a new tenancy with the inactive rate. | The patch is audited; the existing tenancy keeps its pinned rate. The new assignment is 400 on rateCode. | FR-002, BR-TEN-04 | TC-FR-002-APP-14, TC-FR-002-APP-16 |  |  |  |  |
| UAT-D-04-08 | Not built | An active tenancy and a vacant target space; a full target room. | API: transfer the tenancy to the vacant space (POST /v1/tenancies/{id}/transfer); then transfer another tenancy into the full room. | The old stay is end-dated and a new stay opens, never edited in place, with paired history; the full-room transfer is 409 and leaves the old stay open. Route not built: record Blocked. | FR-002, FR-006, BR-OCC-10, BR-TEN-06 | API-TRF-1, Q4a, Q4b, UAT-04 |  |  |  |  |

## UAT-D-05 Billing cycles, utility charges and bills

- Roles: Landlord; tenant for the statement check.
- Build readiness: Built: cycle create, utility charge create, rule writes, billing run reads, statement and bill reads. Not built: the billing engine and POST /v1/billing/runs (app/README.md, Not built here). Run steps are Blocked; the seeded posted cycle CYC-2026-09 supports the read steps.
- Demo data: Core seed: CYC-2026-09 [2026-09-01, 2026-10-01) posted, five charges (common electricity 3000, BR1 AC 2400, BR2 AC 900, water 1200, internet 1500), regular bill BILL-TEN-1205-01.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-05-01 | Built | Landlord signed in. | API: create the next open cycle on PROP-001 with period, billing date and due date. Create a second cycle for the same period start. Create one with the due date before the billing date. | First is 201 with status open. The duplicate period is 409 DUPLICATE_RESOURCE; the bad dates are 400 with no row. | FR-003, BR-BILL-08, BR-BILL-09 | TC-FR-003-APP-04, TC-FR-003-APP-05, TC-FR-003-APP-06 |  |  |  |  |
| UAT-D-05-02 | Built | UAT-D-05-01 done. | API: add a unit, a room and an individual charge to the open cycle in centavos. Add a charge to posted CYC-2026-09. | The three are 201 and read back with their target and centavo amount. The posted-cycle charge is 422 rule FR-004 with no write. | FR-004, BR-UTIL-01, BR-UTIL-02, BR-UTIL-04 | TC-FR-004-APP-21, TC-FR-004-APP-22, TC-FR-004-APP-23, TC-FR-004-PG16-04 |  |  |  |  |
| UAT-D-05-03 | Built | Landlord signed in. | API: create a unit equal rule and a fixed rule; try room_based with unit scope; patch a rule consumed by CYC-2026-09. | Rules store method and params as sent. room_based on unit scope is 400. The consumed rule patch is 422 rule FR-004 and unchanged. | FR-004, BR-UTIL-02, BR-UTIL-09, BR-UTIL-15 | TC-FR-004-APP-03, TC-FR-004-APP-04, TC-FR-004-APP-05 |  |  |  |  |
| UAT-D-05-04 | Built | Seeded posted CYC-2026-09. | API: read the allocations of each charge (GET /v1/utility-charges/{id}/allocations). Add up per room. | Common electricity 3000 / 6 = 500 each; BR1 AC 2400 / 4 = 600 each; BR2 AC 900 to its one occupant. Core utility total per tenant: each BR1 tenant 1100 (500 + 600), the BR2 tenant 1400 (500 + 900), the BR3 tenant 500. Each allocation shows its rule and inputs (occupant count); only the six active occupants are counted. | FR-004, AC-A1, BR-OCC-07, BR-UTIL-03, BR-UTIL-08, BR-UTIL-12, BR-UTIL-14, BR-STMT-02 | U-A1, Q1a, TC-FR-004-PG16-01, TC-FR-005-APP-01, UAT-01 |  |  |  |  |
| UAT-D-05-05 | Built | Seeded BILL-TEN-1205-01. | Web (landlord): open /bills/BILL-TEN-1205-01. Web (the tenant of that bill, if a demo account links it, otherwise staff view): open the statement. | Five stored lines: rent 4000, common 500, AC 600, water 200, internet 250; previous balance 0 is display only; total 5550. The total is computed from the lines and no line is negative. | FR-005, AC-A2, BR-BILL-06, BR-BILL-07, BR-STMT-03, BR-UTIL-07 | U-A2, TC-FR-005-APP-02, TC-FR-004-PG16-01, UAT-02 |  |  |  |  |
| UAT-D-05-06 | Not built | Open cycle with charges and active tenancies (UAT-D-05-01, UAT-D-05-02). | API: run billing (POST /v1/billing/runs). Run it again, then replay the same Idempotency-Key with the same body and with a changed body. | One regular bill per active tenancy with rent from its pinned rate; the run is all-or-nothing. The rerun and the replay add no bill, item or allocation (counts unchanged, original ids returned); the changed body is 422 KEY_REUSE. Engine not built: record Blocked. | FR-003, AC-A3, BR-BILL-01, BR-BILL-02, BR-BILL-03, BR-BILL-04, BR-BILL-05, BR-BILL-13, NFR-IDEM-001, NFR-TX-001 | U-DUP-1, U-DUP-2, Q3, UAT-03 |  |  |  |  |
| UAT-D-05-07 | Not built | Open cycle with an occupancy_day charge (one mid-cycle move-in) and a fixed-share charge. | API: run billing; read each allocation. | occupancy_day shares follow days present over days total with the boundary day once; fixed amounts sum to the charge or percentages to 100 or the whole run rolls back; leftover centavos go by largest remainder with tenancy id as tie-break (for example 100000 / 3 = 33334, 33333, 33333). Engine not built: record Blocked. | FR-004, BR-BILL-17, BR-UTIL-05, BR-UTIL-10, BR-UTIL-11 | U-REM-1, U-TIE, U-FIX-1, U-MID-1 |  |  |  |  |
| UAT-D-05-08 | Not built | Open cycle with a positive charge on a vacant room, and a vacant room with no charge. | API: run billing. | The positive charge with zero eligible recipients fails the whole run before posting with no partial rows; the vacant room with no charge writes nothing; no division by zero occurs. Engine not built: record Blocked. | FR-004, AC-A6, BR-BILL-14, BR-BILL-15, BR-OCC-07, BR-UTIL-06, BR-UTIL-13 | U-ZVAR-1, U-VAC-1, Q2, TC-FR-004-PG16-02 |  |  |  |  |
| UAT-D-05-09 | Built | Seeded posted CYC-2026-09; operator shell on the demo database. | Run python db/cli.py verify --stage core and read the A6 result. | For every charge SUM(allocations) equals the charge total; zero mismatch rows. | FR-004, AC-A6, BR-UTIL-06, NFR-COR-002 | Q2, TC-FR-004-PG16-01 |  |  |  |  |
| UAT-D-05-10 | Not built | Billing engine source available. | Code review of the run transaction once the engine lands. | No HTTP or external call occurs inside the billing transaction; any notification is written in the transaction and sent only after commit. Engine not built: record Blocked. | FR-007, BR-BILL-12, NFR-TX-004 |  |  |  |  |  |

## UAT-D-06 Payments and overpayment credit (ADR0021)

- Roles: Landlord; tenant for the read-back.
- Build readiness: Built: POST /v1/payments with credit forward (contract 1.3.0), web /bills and /bills/:billNumber payment entry.
- Demo data: A demo bill with 5550 unpaid and a later bill of the same tenancy (prepared by the demo seed); a second tenancy for the isolation check. Transaction references are unique per run (for example UAT-<date>-<n>).

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-06-01 | Built | Landlord signed in. | Web: open /bills, filter unpaid, open the 5550 demo bill. | The bill shows 5550 due, status unpaid (or overdue after the due date), derived from its lines and payments. | FR-005, BR-BILL-06, BR-PAY-05 | TC-FR-005-APP-04, TC-FR-003-WEB-01 |  |  |  |  |
| UAT-D-06-02 | Built | UAT-D-06-01 done. | Web: record a payment of 3000 with a unique reference. | Recorded; the bill shows paid 3000, remaining 2550, status partial. One payment row and one audit row. | FR-003, BR-PAY-01, BR-PAY-04, BR-PAY-05 | TC-FR-003-APP-21, TC-FR-003-WEB-01 |  |  |  |  |
| UAT-D-06-03 | Built | UAT-D-06-02 done. | Web: record another payment reusing the same reference. | Refused with 409 DUPLICATE_RESOURCE naming transactionReference; the entered values stay in the form with the server reason and a fix; no payment is added. | FR-003, BR-PAY-02, NFR-USE-002 | TC-FR-003-APP-23, TC-FR-003-APP-25 |  |  |  |  |
| UAT-D-06-04 | Built | Remaining 2550; two testers with prepared payments of 1500 and 1050 and different references. | API: both send at the same moment. | Both commit, one after the other; the bill reads paid 5550, remaining 0, status paid; no lost update. | FR-003, BR-PAY-03, NFR-CONC-001, NFR-TX-003 | TC-FR-003-APP-24, TC-FR-003-PG16-02, Q5, UAT-06 |  |  |  |  |
| UAT-D-06-05 | Built | A demo bill with a known remaining due R and a later bill of the same tenancy. | Web: record a payment of R + 450. | Accepted (201): the payment keeps its full amount, the page says 450 is carried forward as credit to the next bill of the stay, and the bill reads 0 and paid. | FR-003, BR-PAY-06 | TC-FR-003-APP-25, TC-FR-003-WEB-02, TC-FR-003-PG16-04 |  |  |  |  |
| UAT-D-06-06 | Built | UAT-D-06-05 done. | Web: open the later bill of the same tenancy and the statements; open a bill of the other tenancy. | The later bill shows credit applied up to its due, oldest credit first; the statements show credit applied and credit carried forward; previous balance counts it once. The other tenancy gets no credit. | FR-003, FR-005, BR-PAY-06, BR-STMT-03 | TC-FR-003-APP-26, TC-FR-003-PG16-05, TC-FR-005-WEB-02 |  |  |  |  |
| UAT-D-06-07 | Built | A fully paid bill. | Web: record a payment of 100 on it. | Accepted; the whole 100 is credit carried forward and the bill stays paid at 0. | FR-003, BR-PAY-06 | TC-FR-003-APP-25, TC-FR-005-PG16-01 |  |  |  |  |
| UAT-D-06-08 | Built | Landlord; HTTP client. | API: resend a recorded payment with its Idempotency-Key and body; then the same key with a changed amount. | The replay is 200 with the original result and no second payment; the changed body is 422 KEY_REUSE. | FR-024, BR-RES-04, NFR-IDEM-002 | TC-FR-003-APP-21, TC-FR-024-APP-01, TC-FR-024-APP-02 |  |  |  |  |
| UAT-D-06-09 | Built | Landlord; HTTP client; scratch bill. | API: send 31 payment requests within one minute. | The 31st is 429 with Retry-After and writes nothing; another user is unaffected. | FR-003, BR-AUTH-17, NFR-SEC-005 | TC-NFR-SEC-005-APP-12 |  |  |  |  |
| UAT-D-06-10 | Built | Tenant signed in. | Web: look for any payment action. API: POST /v1/payments on the tenant's own bill. | No payment action exists for the tenant; the API answers 403 and writes nothing. | FR-008, BR-AUTH-06, NFR-USE-004 | TC-FR-003-APP-23 |  |  |  |  |

## UAT-D-07 Tenant statements and own-data scope

- Roles: Tenant.
- Build readiness: Built: GET /v1/statements and /v1/statements/{id}, web /statements and /statements/:billNumber. Print styles exist (lt-no-print); a print view is not listed in web/README.md.
- Demo data: The demo tenant account linked to a core tenant (the screen fixture links T-0003); one bill number of another tenant.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-07-01 | Built | Tenant signed in. | Web: open /statements. | Only the tenant's own bills are listed. | FR-005, FR-008, BR-AUTH-02, BR-STMT-04 | TC-FR-005-APP-03, TC-FR-005-WEB-01 |  |  |  |  |
| UAT-D-07-02 | Built | UAT-D-07-01 done. | Web: open one statement. | Lines show rent and each utility share with its rule and inputs in words; payments are listed; balance equals lines minus payments minus deposit applied; previous balance is display only and not added as a new charge. | FR-005, BR-PAY-04, BR-STMT-01, BR-STMT-02, BR-STMT-03, NFR-COR-004 | TC-FR-005-APP-02, TC-FR-005-WEB-01, U-STATE-1 |  |  |  |  |
| UAT-D-07-03 | Built | UAT-D-07-01 done; another tenant's bill number known. | Web: replace the bill number in the address with the other tenant's, then with a made-up one. | Both show the same not-found answer with no fields of the other bill. | FR-008, BR-AUTH-04, BR-STMT-05 | TC-FR-005-APP-03, UAT-07 |  |  |  |  |
| UAT-D-07-04 | Built | UAT-D-07-02 done. | Web: print the statement (browser print preview, or ?print=1 if offered). | Navigation and chrome are hidden; black on white; table borders and header repeat; fits A4. If no print view exists, record Blocked with the observed preview. | FR-005, NFR-USE-003 |  |  |  |  |  |
| UAT-D-07-05 | Built | Tenant; HTTP client. | API: send 61 statement reads within one minute. | The 61st is 429 with Retry-After. | FR-005, BR-AUTH-17, NFR-SEC-005 | TC-NFR-SEC-005-APP-02 |  |  |  |  |

## UAT-D-08 Move-in baseline, tenancy close and move-out inspection

- Roles: Landlord.
- Build readiness: Built: POST /v1/condition-records, POST /v1/inspections/{inspectionCode}/complete (ADR0024), POST /v1/tenancies/{id}/close, web /inspections and /inspections/:inspectionCode.
- Demo data: The tenancy opened in UAT-D-04-03 (pending move-in inspection); a demo tenancy prepared for a live move-out with a performed baseline and a regular bill; a cycle of the same property for the final bill.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-08-01 | Built | Pending move-in inspection from UAT-D-04-03. | Web: open the inspection. Record a condition for each listed asset. Watch Mark inspection performed before and after the last record; then press it. | The checklist lists the applicable assets. Mark inspection performed stays off until every asset has a record, then succeeds; the page shows the inspection performed by the signed-in user without a reload; one INSPECTION_PERFORM audit row. | FR-012, BR-COND-03, BR-INSP-02 | TC-FR-012-APP-31, TC-FR-012-WEB-03, TC-FR-012-WEB-04, TC-FR-012-PG16-01 |  |  |  |  |
| UAT-D-08-02 | Built | A pending inspection with one asset recorded; HTTP client. | API: record a second condition for the same asset; perform with one asset missing. | The second record is 409 DUPLICATE_RESOURCE naming assetCode. The incomplete perform is 422 listing the missing assets; the inspection stays pending. | FR-012, BR-INSP-02 | TC-FR-012-APP-36, TC-FR-012-APP-37, TC-FR-012-WEB-05, TC-FR-012-PG16-02 |  |  |  |  |
| UAT-D-08-03 | Built | The live move-out demo tenancy, active, with its regular bill. | API: close the tenancy (POST /v1/tenancies/{id}/close) with moveOut and the cycle. Web: open /inspections and the unit. | 200 CLOSED: status ended, a move_out history event, one pending move-out inspection INSP-OUT-<tenancyCode> and one final bill header, all in one write. The regular bill is unchanged. The bed is free from moveOut. | FR-007, FR-020, BR-BILL-04, BR-INSP-01, BR-INT-03, BR-STMT-01, BR-TEN-02, BR-TEN-03 | TC-FR-007-APP-01, TC-FR-012-APP-32, API-MO-1, UAT-05 |  |  |  |  |
| UAT-D-08-04 | Built | UAT-D-08-03 done. | API: replay the close with the same key and body; close again with a new key. | The replay is 200 with no write; the second close is 409 ALREADY_ENDED. | FR-007, FR-024 | TC-FR-007-APP-01, TC-FR-024-APP-01 |  |  |  |  |
| UAT-D-08-05 | Built | An inspection already performed; HTTP client. | API: perform it again. | 422 rule FR-012 (already performed); nothing written. | FR-012, FR-020, BR-INSP-02 | TC-FR-012-APP-35, TC-FR-012-APP-38 |  |  |  |  |
| UAT-D-08-06 | Built | UAT-D-08-03 done. | Web: open the move-out inspection; record each asset's move-out condition and mark it performed. API: read the occupancy history of the room for the stay period. | Each asset shows its move-in record beside its move-out record; the history lists every occupant of the room in the period, not only current ones. | FR-012, AC-D3, BR-COND-04, BR-COND-05, BR-INSP-05 | TC-FR-012-WEB-02, TC-FR-006-APP-02, UAT-12 |  |  |  |  |
| UAT-D-08-07 | Built | A tenancy with no performed move-in baseline and a report on it. | API: verify the report as tenant_caused, then as existing_damage. | Both chargeable classifications are refused (422) for lack of a baseline; the report stays undetermined. | FR-011, FR-012, BR-DMG-08, BR-INSP-05 | TC-FR-011-APP-02, UAT-12 |  |  |  |  |

## UAT-D-09 Damage reports, classification, workflow and repairs

- Roles: Tenant, landlord.
- Build readiness: Built: GET /v1/report-context, POST /v1/damage-reports, verify, transition and repair writes (API only; no web filing screen). Not built: evidence upload (POST /v1/evidence), so photos cannot be attached.
- Demo data: The demo tenant with an active stay; four reports filed during this scenario; a performed baseline on the stay.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-09-01 | Built | Tenant signed in; HTTP client. | API: read /v1/report-context; file a report for an asset of the own stay with category, description and a reportCode. | 201: status REPORTED, classification undetermined, reporter and tenancy set by the server; unit, room, asset, category, description and date stored. | FR-010, FR-017, BR-DMG-01 | TC-FR-010-APP-05, UAT-08 |  |  |  |  |
| UAT-D-09-02 | Built | Tenant signed in. | API: file for an asset outside the own stay; file with verification fields in the body; call the verify route. | Outside asset 404; verification fields 400; verify 403. Nothing written. | FR-008, FR-010, BR-AUTH-05 | TC-FR-010-APP-06, UAT-08 |  |  |  |  |
| UAT-D-09-03 | Built | Four REPORTED reports on the stay; landlord signed in. | API: verify one each as normal_wear, existing_damage, tenant_caused and undetermined. | Each persists with verifier and time. No classification is chosen by the system; normal wear and existing damage are not attributed to the tenant. | FR-011, AC-D2, BR-DMG-04, BR-DMG-05, BR-DMG-06, BR-DMG-07, BR-DMG-09 | TC-FR-011-APP-01, UAT-11 |  |  |  |  |
| UAT-D-09-04 | Built | UAT-D-09-03 done. | API: verify an already verified report again with another classification. | 422; the first verification stands. | FR-011, BR-DMG-07 | TC-FR-011-APP-02 |  |  |  |  |
| UAT-D-09-05 | Built | A VERIFIED report. | API: transition to FOR_REPAIR; try REPAIRED with no repair; record a repair with action and cost; transition to REPAIRED then CLOSED; try a backward step. | FOR_REPAIR accepted; REPAIRED without a completed repair 422; after the repair REPAIRED and CLOSED accepted; backward and skipped steps 422 rule FR-010. | FR-010, FR-015, AC-D1, BR-DMG-02, BR-DMG-03 | TC-FR-010-APP-08, UAT-11 |  |  |  |  |
| UAT-D-09-06 | Built | UAT-D-09-05 done. | API: read the report's repairs and the asset's repair history. | The repair shows its action and cost in centavos and recorder; it remains in the asset history. | FR-015, FR-016, BR-MNT-03 | TC-FR-015-APP-01, TC-FR-015-APP-02, TC-FR-009-APP-02 |  |  |  |  |
| UAT-D-09-07 | Built | A VERIFIED report with no repair. | API: transition to CLOSED with no resolution note, then with a blank note, then with a note. | No note and blank note are refused; with the note the report closes as an authorized resolution. | FR-010, BR-DMG-03 | TC-FR-010-APP-09 |  |  |  |  |
| UAT-D-09-08 | Built | Two demo tenants on one unit, one with reports. | API: the other tenant lists damage reports. | It sees only its own submissions. | FR-010, FR-008 | TC-FR-010-APP-03 |  |  |  |  |

## UAT-D-10 Verified damage charge on the final bill (ADR0023, ADR0024)

- Roles: Landlord; tenant for the read-back.
- Build readiness: Built: POST and GET /v1/inspections/{inspectionCode}/verified-charge, web damage charge panel and dialog.
- Demo data: The performed move-out inspection from UAT-D-08-06 with one verified tenant-caused report of that inspection, plus one normal_wear and one existing_damage report; an evidence reference of the EV- pattern (synthetic; storage is not built).

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-10-01 | Built | Performed move-out inspection with the reports above. | Web: open the inspection and Record damage charge. | The dialog offers only the verified tenant-caused report of this inspection and stay; normal wear, existing damage and undetermined reports are not offered. | FR-018, AC-D3, BR-DMG-05, BR-DMG-06, BR-DMG-07, BR-INSP-03 | TC-FR-018-WEB-01, TC-FR-018-WEB-02, UAT-05 |  |  |  |  |
| UAT-D-10-02 | Built | UAT-D-10-01 done. | Web: enter 1500.00, select the report, add the evidence reference, send. | Recorded: one charge with amount, linked report, verifier and evidence; exactly one damage:<inspection> line on the final bill; the panel shows the final bill link and offers no second charge; one VERIFIED_CHARGE_CREATE audit row. | FR-018, FR-021, AC-A5, BR-BILL-07, BR-DMG-10, BR-DMG-11, BR-INSP-04, BR-INT-04 | TC-FR-018-APP-23, TC-FR-021-PG16-01, API-MO-2, Q6 |  |  |  |  |
| UAT-D-10-03 | Built | UAT-D-10-02 done; HTTP client. | API: post a second charge on the same inspection; two testers post on a fresh inspection at the same moment. | The second charge is 409 DUPLICATE_RESOURCE naming inspectionCode and the page offers the recorded charge; the race gives one 201 and one 409 with one damage line. | FR-021, BR-INT-11 | TC-FR-018-APP-24, TC-FR-018-APP-25, TC-FR-018-WEB-03 |  |  |  |  |
| UAT-D-10-04 | Built | A pending move-out inspection, a move-in inspection, and a performed move-out with no verified tenant-caused report. | API: post a charge on each. | Each is 422 rule FR-018 with its reason (not performed, move-in, no verified tenant-caused report); nothing written. No mid-tenancy charge is possible. | FR-018, BR-DMG-12, BR-INSP-06, BR-INT-11 | TC-FR-018-APP-28, TC-FR-012-APP-32 |  |  |  |  |
| UAT-D-10-05 | Built | HTTP client. | API: post with an unknown inspection, an out-of-scope inspection, a differing tenancyCode, amount 0 and amount 10,000,001, and a report code from another inspection. Count charges and bill items before and after. | Unknown and out-of-scope are the same 404; tenancyCode 400; amounts 400; the foreign report 422 naming it. Counts unchanged. | FR-018, FR-021, BR-AUTH-05, BR-INSP-06 | TC-FR-018-APP-26, TC-FR-018-APP-27, TC-FR-018-APP-29 |  |  |  |  |
| UAT-D-10-06 | Built | UAT-D-10-02 done. | Web: open the regular bill and the final bill of the stay. | The regular bill is unchanged (5550 on the core example); the final bill carries the damage line without copying earlier rent or utilities. | FR-005, FR-007, AC-A5, BR-STMT-01 | TC-FR-007-PG16-01, API-MO-1, UAT-05 |  |  |  |  |
| UAT-D-10-07 | Built | The tenant of the stay signed in. | Web: open the final statement; try the inspection address. | The final statement shows the damage line; the inspection address answers not available and the damage charge panel never renders for the tenant. | FR-018, NFR-USE-004 | TC-FR-018-WEB-05 |  |  |  |  |

## UAT-D-11 Deposit settlement and credit refund (ADR0022)

- Roles: Landlord, tenant.
- Build readiness: Built: POST /v1/tenancies/{id}/deposit-settlements (API only), GET /v1/tenancies/{id}/credit-refunds, POST /v1/credit-refunds/{id}/payout, web credit refunds panel on the bill page and refund lines on tenant statements.
- Demo data: The closed stay from UAT-D-08-03 with a 4000 deposit and the 1500 damage line from UAT-D-10-02; a second closed demo stay with open credit and an unpaid earlier bill.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-11-01 | Built | Closed stay with final bill 1500 due; deposit 4000. | API: post a hold 4000, an apply 1500 to the final bill, a refund 2500 and the settlement marker. | Each is 201 POSTED with audit; held 4000 = applied 1500 + refunded 2500; the final bill reads 0 with no payment row added. | FR-007, BR-TEN-05, NFR-COR-004 | TC-FR-007-APP-03, TC-FR-007-PG16-01, UAT-05 |  |  |  |  |
| UAT-D-11-02 | Built | HTTP client. | API: apply more than the final bill's remaining due; post an outflow above the held balance; post anything after the settlement marker. | Above the due is 409 ALREADY_PAID; above the held balance and after settlement are 422 rule FR-007; nothing written. | FR-007, BR-TEN-05 | TC-FR-007-APP-03, TC-FR-007-APP-04, TC-FR-007-APP-05 |  |  |  |  |
| UAT-D-11-03 | Built | Second closed stay: open credit and an unpaid earlier bill (demo seed). | API: read both bills after the close. | The open credit was offset against the unpaid earlier bill, oldest first, at the close. | FR-007, BR-PAY-06 | TC-FR-007-APP-06, TC-FR-007-PG16-03 |  |  |  |  |
| UAT-D-11-04 | Built | A stay with credit left and a final bill due. | API: apply the deposit to the final bill for the full pre-credit amount, then for the credit-aware due. | Credit reaches the final bill before the deposit: the first apply is 409 ALREADY_PAID, the exact credit-aware due is 201. | FR-007, BR-PAY-06, BR-TEN-05 | TC-FR-007-APP-08, TC-FR-007-PG16-04 |  |  |  |  |
| UAT-D-11-05 | Built | A settled stay with credit left. | Web (landlord): open the final bill and its credit refunds panel. Web (tenant): open the statement. | Staff see REFUND-<tenancyCode>-<n> owed; the tenant sees the refund owed, shown outside balance and total due. | FR-005, FR-007, BR-PAY-06 | TC-FR-007-APP-06, TC-FR-007-WEB-01, TC-FR-007-WEB-03 |  |  |  |  |
| UAT-D-11-06 | Built | UAT-D-11-05 done. | Web (landlord): record the payout with a unique reference; record it again; record another refund with the taken reference. API (tenant): post a payout. | The payout is recorded, refund paid with reference and date; a second payout 409 ALREADY_PAID; the taken reference 409 DUPLICATE_RESOURCE; the tenant payout 403 with no write. | FR-007, BR-PAY-02, BR-PAY-06 | TC-FR-007-APP-07, TC-FR-007-APP-10, TC-FR-007-WEB-02 |  |  |  |  |
| UAT-D-11-07 | Built | Tenant signed in. | Web: open statements and the refunds table. API: read another tenant's stay refunds. | Own refunds show owed or paid with payout reference and date; the other stay is 404 with nothing naming its refunds. | FR-007, FR-008, BR-AUTH-04 | TC-FR-007-APP-09, TC-FR-007-APP-10, TC-FR-007-WEB-04 |  |  |  |  |

## UAT-D-12 Restriction and clearance

- Roles: Landlord, admin.
- Build readiness: Not built: POST /v1/care/restrictions and /v1/care/clearances (app/README.md, Not built here). Built: the assign guard answers 409 SPACE_RESTRICTED on a restricted room; the database restriction and clearance effects have PG16 evidence. The core seed has no restricted room or bed (web/README.md, Gaps).
- Demo data: A vacant bed or room with a verified unfit-for-occupancy issue (prepared by the demo seed or during UAT-D-09).

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-12-01 | Not built | Vacant bed with a verified unfit issue. | API: restrict the bed (POST /v1/care/restrictions) with a reason. Web: open the unit. | The bed reads restricted and is not offered as available; the flip, a restrict history event and an audit row commit together. Route not built: record Blocked. | FR-019, BR-MNT-06, BR-OCC-08, BR-RES-03, BR-RES-07, NFR-TX-002 | API-RES-1, TC-FR-007-PG16-02, UAT-15 |  |  |  |  |
| UAT-D-12-02 | Built | A restricted room or bed (demo seed or UAT-D-12-01). | API: assign a tenant to it. | 409 SPACE_RESTRICTED; no tenancy row. | FR-022, AC-D6, BR-INT-05, BR-RES-01 | TC-FR-002-APP-17, API-RES-1, UAT-15 |  |  |  |  |
| UAT-D-12-03 | Not built | A restricted bed in a room with a unit charge in an open cycle. | API: run billing. | The restricted bed is left out of the denominators and gets zero; the others' shares are recomputed. Engine not built: record Blocked. | FR-004, FR-019, BR-OCC-07, BR-RES-06, BR-UTIL-16 | U-VAC-2 |  |  |  |  |
| UAT-D-12-04 | Not built | Repair completed on the restricted bed. | API: clear it (POST /v1/care/clearances). Assign a tenant. | Restriction fields are nulled, the trail remains, and the assignment now succeeds; no retroactive rebill. Route not built: record Blocked. | FR-023, AC-D6, BR-INT-05, BR-RES-02, BR-RES-03 | API-RES-2, UAT-15 |  |  |  |  |
| UAT-D-12-05 | Not built | Landlord and admin signed in. | API: landlord attempts a manual restriction override; admin overrides with and without a reason. | Landlord refused; admin override only with a reason and an audit row. Route not built: record Blocked. | FR-008, FR-019, BR-RES-05 | SEC-ROLE-MATRIX |  |  |  |  |
| UAT-D-12-06 | Built | A restricted room or bed exists. | API: read GET /v1/dashboard/summary for the property. | Restricted rooms and beds are counted by their own state. | FR-016, FR-019 | TC-FR-016-APP-01 |  |  |  |  |

## UAT-D-13 Assets, preventive maintenance, recurring detection and dashboard

- Roles: Landlord.
- Build readiness: Built: asset create, patch and reads, maintenance schedule and task reads, GET /v1/recurring-maintenance, GET /v1/dashboard/summary (API only). Not built: maintenance schedule create, generate and task complete.
- Demo data: Extra demo seed: three reports on one asset and category (CAT-PLUMBING), one schedule, pending task TASK-EXTRA-01. Recurring and overdue reads use as-of 2026-09-30 in the seed catalog.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-13-01 | Built | Landlord signed in. | API: register a unit-level asset, a room asset and a bed asset (without roomCode). | Each is 201 with audit; the bed asset takes its room; each is associated with its unit, room or common area. | FR-009, BR-COND-01 | TC-FR-009-APP-03, TC-FR-009-APP-04, TC-FR-009-APP-05 |  |  |  |  |
| UAT-D-13-02 | Built | An asset with condition and repair history. | API: retire the asset (PATCH); read its detail and repair history. | Retired with before/after audit; earlier conditions and repairs stay readable; nothing is deleted. | FR-009, FR-016, BR-COND-02 | TC-FR-009-APP-06, TC-FR-009-APP-02, REPORT-HISTORY-1, UAT-15 |  |  |  |  |
| UAT-D-13-03 | Built | Extra demo seed. | API: read GET /v1/recurring-maintenance for PROP-001. | The asset with three reports of one category in six months is flagged for review; an asset with two is not; the flag creates no work order. | FR-013, AC-D4, BR-DMG-13, BR-MNT-01 | TC-FR-013-APP-21, Q10, UAT-13 |  |  |  |  |
| UAT-D-13-04 | Built | Extra demo seed. | API: read schedules and tasks. | TASK-EXTRA-01 is pending; overdue is shown only when pending and due before today, computed on read and never stored as a status. | FR-014, AC-D5, BR-MNT-02 | TC-FR-014-APP-21, TC-FR-014-PG16-01 |  |  |  |  |
| UAT-D-13-05 | Not built | An active schedule. | API: generate tasks twice for one due date; complete one task. | One task per schedule and due date; completion time and next due date retained. Routes not built: record Blocked. | FR-014, BR-MNT-02 | UAT-14, DC-UNIT-06 |  |  |  |  |
| UAT-D-13-06 | Built | Landlord signed in. | API: read GET /v1/dashboard/summary?propertyCode=PROP-001; repeat for an ungranted property. | Per-unit capacity and current occupants, pending inspections and pending tasks match the screens; the ungranted property is 404. | FR-016, BR-MNT-04 | TC-FR-016-APP-01, TC-FR-016-APP-02 |  |  |  |  |
| UAT-D-13-07 | Built | Demo running. | Observe the demo setup and the recurring flag explanation. | No hardware, meter or sensor is needed; the flag is a plain count rule, not AI. | FR-013, BR-MNT-05 |  |  |  |  |  |

## UAT-D-14 Audit log and append-only history

- Roles: Admin; operator for the database step.
- Build readiness: Built: GET /v1/audit-log (admin), the history reads, POST /v1/bills/{id}/adjustments (API only; no web audit screen).
- Demo data: Actions recorded earlier in this run (payment, close, charge, user create).

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-14-01 | Built | Admin signed in; earlier UAT actions done. | API: page GET /v1/audit-log over the run window. | Entries appear in creation order with actor, action and target; no password, token, cookie or full contact body appears. | FR-006, BR-AUTH-15, BR-AUTH-16, NFR-SEC-007 | TC-FR-006-APP-08, TC-FR-006-APP-09, TC-FR-006-APP-10, TC-NFR-SEC-007-APP-01 |  |  |  |  |
| UAT-D-14-02 | Built | Landlord signed in. | API: GET /v1/audit-log. | 403. | FR-006, FR-008 | TC-FR-006-APP-08 |  |  |  |  |
| UAT-D-14-03 | Built | Landlord signed in. | API: read occupancy history for the run dates with Asia/Manila from and to. | Stay events (assign, move_out, and restrict or clear where present) appear in order with their space snapshot; both date bounds are inclusive. | FR-006, BR-OCC-10, BR-OCC-11 | TC-FR-006-APP-01, TC-FR-006-APP-02 |  |  |  |  |
| UAT-D-14-04 | Built | Landlord signed in. | API: read payment history and billing history for the run dates. | Every payment from UAT-D-06 and every bill appear; nothing recorded earlier is missing or changed. | FR-006, BR-BILL-11 | TC-FR-006-APP-03, TC-FR-006-APP-05 |  |  |  |  |
| UAT-D-14-05 | Built | A posted bill. | API: post an adjustment of -200 with a reason; replay it. | A signed adj:<n> line is appended; posted lines are untouched; the derived balance follows; the replay adds no second line. | FR-006, BR-BILL-07, BR-BILL-10 | TC-FR-006-APP-06, TC-FR-006-APP-07 |  |  |  |  |
| UAT-D-14-06 | Built | Operator with psql as the application role on the disposable demo database only. | psql: try UPDATE and DELETE on audit_log, bill_item, payment, utility_allocation and occupancy_history; try TRUNCATE audit_log. | Every statement fails; row counts are unchanged. | FR-006, BR-AUTH-15, BR-BILL-11, BR-UTIL-17 | TC-FR-006-PG16-02, TC-NFR-SEC-007-APP-02, TC-FR-004-PG16-05, UAT-10 |  |  |  |  |

## UAT-D-15 Cross-role scope and idempotency

- Roles: Admin, landlord, tenant.
- Build readiness: Built for the routes named in each step.
- Demo data: A second property created by the admin in step 01 with one unit, one room and one bill-free tenancy; the landlord holds no grant on it.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-15-01 | Built | Admin signed in. | API: create property PROP-UAT-02 with a unit. Landlord: read it, list its units, and post a room into its unit; post a payment naming a bill of it in the body. | Every landlord request is the same 404 as an unknown code, with no fields; zero rows change in PROP-UAT-02. | FR-008, BR-AUTH-03, BR-AUTH-04, BR-AUTH-05 | TC-FR-001-APP-03, TC-FR-008-APP-14, API-AUTH-3, UAT-07 |  |  |  |  |
| UAT-D-15-02 | Built | One account per role. | For statements, payments and inspections, run the four cases per role: in-scope allowed, cross-scope 404, wrong capability 403, signed out 401. | All twelve role and route pairs answer as stated; a direct SQL count shows zero out-of-scope rows changed. | FR-008, FR-017, BR-AUTH-21, NFR-SEC-003 | SEC-ROLE-MATRIX, API-AUTH-3, UAT-07 |  |  |  |  |
| UAT-D-15-03 | Built | Landlord; a recorded create with its key. | Operator: restart the app process. API: replay the original request. | 200 with the original result and no new row. | FR-024, BR-RES-04 | TC-FR-024-APP-08, UAT-03 |  |  |  |  |
| UAT-D-15-04 | Built | Landlord; two clients. | API: send one create with the same key from both clients at the same moment. | Exactly one row and one replay fact. | FR-024, NFR-IDEM-002 | TC-FR-024-APP-03 |  |  |  |  |
| UAT-D-15-05 | Built | Any staff role. | Web: trigger a 409 and a 422 (UAT-D-06-03, UAT-D-10-03); API: an unknown route and a malformed body. | The web shows the server reason and a fix; the API answers problem documents (404 NOT_FOUND, 400 INVALID_INPUT) with no SQL or stack text. | FR-008, NFR-API-002, NFR-USE-002 | TC-NFR-API-002-APP-01, TC-NFR-API-002-APP-02, TC-NFR-API-002-APP-03, TC-FR-018-WEB-03 |  |  |  |  |

## UAT-D-16 Overdue reminders

- Roles: System worker; landlord.
- Build readiness: Not built: the reminder queue and worker (FR-025). Overdue status is derived on read and testable.
- Demo data: A demo bill past its due date and unpaid; an isolated notification sink.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-16-01 | Built | A bill past its due date with nothing paid. | Web (landlord): open /bills with the status filter. | The bill reads overdue with no write made to change it. | FR-005, FR-025, BR-PAY-05, BR-PAY-07 | TC-FR-005-APP-04, U-STATE-1 |  |  |  |  |
| UAT-D-16-02 | Not built | Reminder worker available; isolated sink. | Queue the overdue scan twice for the same cycle, tenancy and date. | One event_key; no second reminder. Worker not built: record Blocked. | FR-025, BR-BILL-16 | REMINDER-DEDUP-1, UAT-09 |  |  |  |  |
| UAT-D-16-03 | Not built | UAT-D-16-02 queued; sink set to fail. | Let the worker retry until dead-letter. | Retries with backoff then dead-letter with an alert; no real recipient message. Worker not built: record Blocked. | FR-025, BR-INT-18 | UAT-09 |  |  |  |  |

## UAT-D-17 Environment, continuity and display

- Roles: Operator, admin.
- Build readiness: Built: GET /v1/health, db/cli.py verify. The demo environment and seed come from the separate demo branch work; its README states the commands.
- Demo data: The demo environment as delivered by the demo seed work.

| Step ID | Build | Precondition | Steps | Expected result | Requirements | Linked test cases | Actual | Pass | Tester | Date |
|---|---|---|---|---|---|---|---|---|---|---|
| UAT-D-17-01 | Built | Demo environment started from a clean state. | API: GET /v1/health. Operator: python db/cli.py verify --stage core, then --stage care. | Health is ok as the application role; both verify stages pass, including A1, A2, A6 and the care assertions. | FR-004, FR-005, NFR-AVAIL-003, NFR-COR-003 | TC-NFR-AVAIL-003-APP-01, Q1a, Q2 |  |  |  |  |
| UAT-D-17-02 | Built | A pg_dump -Fc taken within the hour. | Operator: restore it to a fresh local PostgreSQL 16 and rerun verify; time the restore. | Restore and the money gate (Q1a, Q2, Q3) pass in under 2 minutes. | FR-006, NFR-AVAIL-004, NFR-AVAIL-006 |  |  |  |  |  |
| UAT-D-17-03 | Built | Projector or a 1280x720 window; Edge and Chrome. | Open properties, unit, bills, bill detail, inspection detail and a tenant statement. | Core tables do not scroll horizontally at 1280 px; text is legible on the projector. | NFR-COMP-001, NFR-COMP-002 |  |  |  |  |  |

## Recording rules

- Pass takes one of Pass, Fail or Blocked, written by the tester who ran the step. Blocked carries the observed answer (for example the 404 of a route that is not built) in Actual.
- A Fail opens a defect with the severity scale in the [UAT plan](uat-plan.md#7-defect-severity) and its ID goes in Actual.
- Evidence follows the [evidence convention](../evidence/README.md): one dated run folder with the commit, fixture, clock, observed output and before and after counts. A screenshot alone is not evidence.

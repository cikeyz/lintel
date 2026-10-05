# 07 - Work Packages: Integration Contracts (C1-C4)

File: `07-wp-contracts.md` in `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/`
Parent plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (deliverable catalog section 3, Contracts table lines 103-110)
Status: DRAFT, written Fri 2026-10-02. Nothing in this file is built yet.
Scope: granular work packages for C1 (`openapi.yaml`), C2 (Zod schema set), C3 (event catalog + stub spec), C4 (integration rules doc). Four work packages, one owner each, one acceptance gate each.

## 0. Sources read and citation keys

| Key | File |
|---|---|
| MASTER | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| 05 | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| 10 | `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md` |
| 13 | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| 18 | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` |
| 11 | `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` |
| 14 | `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md` |
| 16 | `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` |
| 13DD | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| JC | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |

Corroborating reads: `01-RENTRACK-Group4/` full-file list via glob; `02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` and `03-Joint-Concept/` grepped for paths and headers.

Not found (searched 2026-10-02, stated rather than guessed):

- `openapi.yaml`, any Zod schema file, any `event-catalog.md`, any `.yaml` file anywhere under `DBMS/`: not found. No contract artifact exists yet; C1-C3 start from zero.
- HTTP paths or header names in `02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`: not found (only prose: line 181 "REST API integration between the two systems").
- HTTP paths or header names in `03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`: not found (flows only, lines 188-199).
- RFC 9457 / `application/problem+json` inside 05, 10, 13, 18: not found. RFC 9457 appears only in the master plan C1 row (MASTER:107).
- Response body shapes for most of the 50 internal endpoints: not found in 10. Status codes are specified (10:17-37); field lists exist only for auth me (14:17) and the 4 integration events (05:13-19, 10:31-33, 18:13-15).
- Stub port number: not found. 18:21 says "separate port" with no value. Live API port is 3000 (16:43).

## 1. What C1-C4 produce

| WP | Artifact | Repo location | Phase / gate (MASTER:107-110, 244-247) |
|---|---|---|---|
| C1 | `openapi.yaml` OpenAPI 3.1 spec | `contracts/openapi.yaml` per MASTER:180 | P1, frozen at G2 |
| C2 | Zod schema set + drift check | `contracts/zod/` per MASTER:180 | P2, frozen at G2 |
| C3 | `event-catalog.md` + stub spec + stub tests | `contracts/event-catalog.md` per MASTER:180 | P1, stub running at G2 |
| C4 | Integration rules doc (HMAC, skew, nonce, scopes, retry, reconcile, live-switch) | `contracts/integration-rules.md` (new name, not named in sources) | P1 |

Path conflict to settle first: 10:3, 10:47, 14:41 and 18:7 all say `02-contracts/`; MASTER:180 says `contracts/`. One folder name only, decided at C1 kickoff, then corrected in 10/14/18 or in the repo tree. Recommendation: `contracts/` (matches the master plan repo tree that the repo will actually be built from).

## 2. WP-C1: `openapi.yaml`

### 2.1 Endpoint inventory to cover

55 method+path pairs are documented across 05 and 10: 53 RENTRACK-hosted (50 internal + 3 integration-IN) and 2 DORMCARE-hosted (integration-OUT, called by RENTRACK). Every row below is sourced; nothing is inferred.

Legend for the Request/Response columns: `10:41` = Zod component already named in 10's schema list; `new` = component must be authored in C1 because no field list exists in the sources.

#### A. RENTRACK internal - auth (5)

| Method | Path | Auth | Request | Response | Status | Src |
|---|---|---|---|---|---|---|
| POST | `/v1/auth/login` | none | `LoginRequest` (new; 14:17 gives `{email, password min 8}`, conflicts with 13:11 12-128 rule, see 6.2-N14) | sets `sid` cookie + CSRF token (10:17, 13:19); body shape new | 200/400/401/429 | 10:17 |
| POST | `/v1/auth/logout` | session | none | none | 204 | 10:17 |
| GET | `/v1/auth/me` | session | none | `{id, role, propertyScope}` (14:17) + CSRF token (13:19) | 200 | 10:17 |
| POST | `/v1/auth/users` | admin | `CreateUserRequest` (`auth.ts` 10:41) | `User` (`auth.ts` 10:41) | 201/400/401/403/409/422 | 10:17 |
| GET | `/v1/auth/users` | admin, paged | `PagedQuery` (10:41 `pagedQuery`) | `User[]` + page meta | 200 | 10:17 |

#### B. RENTRACK internal - spaces (17, FR1, scope predicate on all)

| Method | Path | Request | Response | Status / rule | Src |
|---|---|---|---|---|---|
| POST | `/v1/properties` | `CreateProperty` (new) | `Property` (new) | 201/409 dup | 10:19 |
| GET | `/v1/properties` | query (paged) | `Property[]` | 200 | 10:19 |
| GET | `/v1/properties/{id}` | path | `PropertyDetail` (new) | 200/404 | 10:19 |
| PATCH | `/v1/properties/{id}` | `UpdateProperty` (new) | `Property` | 200/409/422 | 10:19 |
| POST | `/v1/properties/{id}/units` | `CreateUnit` (`spaces.ts` 10:41; 14:17 unitSchema) | `Unit` | 201/409 dup unitCode | 10:19 |
| GET | `/v1/properties/{id}/units` | path + paged | `Unit[]` | 200 | 10:19 |
| GET | `/v1/units/{unitCode}` | path | `UnitDetail` (rooms, counts, restriction flags) | 200/404 | 10:19 |
| PATCH | `/v1/units/{unitCode}` | `UpdateUnit` (10:41 "4 updates") | `Unit` | 422 capacity lower bound vs active | 10:19 |
| POST | `/v1/units/{unitCode}/rooms` | `CreateRoom` (`spaces.ts`) | `Room` | 201, capacity>=1 | 10:19 |
| GET | `/v1/units/{unitCode}/rooms` | path + paged | `Room[]` | 200 | 10:19 |
| GET | `/v1/rooms/{roomCode}` | path | `RoomDetail` (new) | 200/404 | 10:19 |
| PATCH | `/v1/rooms/{roomCode}` | `UpdateRoom` | `Room` | 200/422 | 10:19 |
| POST | `/v1/rooms/{roomCode}/bed-spaces` | `CreateBedSpace` | `BedSpace` (AVAILABLE default) | 201 | 10:19 |
| GET | `/v1/rooms/{roomCode}/bed-spaces` | path + paged | `BedSpace[]` | 200 | 10:19 |
| GET | `/v1/bed-spaces/{spaceCode}` | path | `BedSpace` | 200/404 | 10:19 |
| PATCH | `/v1/bed-spaces/{spaceCode}` | `UpdateBedSpace` | `BedSpace` | 409 if AVAILABLE while RESTRICTED; clearance is webhook-only | 10:19 |
| GET | `/v1/occupancy` | query `unitCode` or `roomCode`, one required | `OccupancySnapshot` (10:41) | 200/400 | 10:19 |

#### C. RENTRACK internal - tenancy (9, FR2, append-only)

| Method | Path | Request | Response | Status / rule | Src |
|---|---|---|---|---|---|
| POST | `/v1/tenants` | `CreateTenant` (10:41) | `Tenant` (10:41) | 201 | 10:21 |
| GET | `/v1/tenants` | paged | `Tenant[]` | 200 | 10:21 |
| GET | `/v1/tenants/{id}` | path | `Tenant` | 200, landlord+ or self | 10:21 |
| POST | `/v1/tenancies` | `TenancyCreate` (10:41 `assign`, superRefine exactly-one-level) + `Idempotency-Key` header | `Tenancy` (10:41) | 201/409 overlap/capacity/RESTRICTED; pre-check DORMCARE status | 10:21 |
| GET | `/v1/tenancies` | query `status`,`unitCode`,`tenantId` | `Tenancy[]` | 200 | 10:21 |
| GET | `/v1/tenancies/{id}` | path | `Tenancy` | 200/404 | 10:21 |
| POST | `/v1/tenancies/{id}/transfer` | `Transfer` (10:41; 14:17 transferSchema) + key | `Tenancy` | 201/409 target full/restricted/overlap; one tx close-old+open-new | 10:21 |
| POST | `/v1/tenancies/{id}/close` | `Close` (10:41; 14:17 closeSchema) + key | `Tenancy` | 409 if ended; triggers outbox inspection row | 10:21 |
| GET | `/v1/tenancies/{id}/history` | path | `HistoryEntry[]` (10:41 `history`) | 200, append-only | 10:21 |

#### D. RENTRACK internal - billing (8, FR3/FR4, one ACID unit)

| Method | Path | Request | Response | Status / rule | Src |
|---|---|---|---|---|---|
| POST | `/v1/billing/runs` | `BillingRunCreate` (10:41 `run`) + key | `BillingRun` | 201; rerun 200 DUPLICATE_IGNORED via UNIQUE(cycle,tenancy,item) | 10:23 |
| GET | `/v1/billing/runs` | paged | `BillingRun[]` | 200 | 10:23 |
| GET | `/v1/billing/runs/{id}` | path | `BillingRun` + per-charge SUM check | 200/404 | 10:23 |
| POST | `/v1/billing/cycles` | `BillingCycle` create (10:41 `cycle`) | `BillingCycle` | 201/409 dup unitCode+yearMonth | 10:23 |
| GET | `/v1/billing/cycles` | paged | `BillingCycle[]` | 200 | 10:23 |
| POST | `/v1/utility-charges` | `UtilityCharge` create (10:41, superRefine room+fixed-sum) | `UtilityCharge` | 201/422 fixed sum or pct<>100 | 10:23 |
| GET | `/v1/utility-charges` | query `billingCycleId` | `UtilityCharge[]` | 200 | 10:23 |
| GET | `/v1/utility-charges/{id}/allocations` | path | `Allocation[]` (10:41 `allocation`, ruleName+inputs, SUM=total) | 200 | 10:23 |

#### E. RENTRACK internal - statements, payments, history, audit (15)

| Method | Path | Auth | Request | Response | Status / rule | Src |
|---|---|---|---|---|---|---|
| GET | `/v1/statements` | landlord scoped / tenant own | query `tenancyId`,`billingCycleId` | `Statement[]` (10:41 `statement`) | 200/403 | 10:25 |
| GET | `/v1/statements/{id}` | landlord/tenant own | path | `StatementDetail` (rent + lines with ruleName/scope + prev balance + totalDue; status computed) | 200/404 | 10:25 |
| GET | `/v1/tenants/{id}/statements` | landlord or self | query `from`,`to` | `Statement[]` | 200 | 10:25 |
| POST | `/v1/payments` | landlord scoped | `PaymentCreate` (10:41, txnRef UQ) + key | `Payment` (10:41) | 201/409 duplicate reference | 10:27 |
| GET | `/v1/payments` | landlord scoped | query `billId`,`tenancyId` | `Payment[]` | 200 | 10:27 |
| GET | `/v1/bills/{id}` | landlord/tenant own | path | `BillDetail` (10:41, items+payments+derived balance) | 200/404 | 10:27 |
| GET | `/v1/bills` | landlord scoped | query `tenancyId`,`billingCycleId`,`status` | `Bill[]` | 200 | 10:27 |
| GET | `/v1/history/occupancy` | landlord+ | query `unitCode`,`from`,`to` | `HistoryRow[]` (new) | 200 | 10:29 |
| GET | `/v1/history/billing` | landlord+ | same | `HistoryRow[]` | 200 | 10:29 |
| GET | `/v1/history/payments` | landlord+ | same | `HistoryRow[]` | 200 | 10:29 |
| GET | `/v1/audit-log` | admin only | query `from`,`to`,`actorId` | `AuditEntry` (13:51 column list) | 200/403 | 10:29 |

That is 11 rows; the group total is 11 statements/payments/history/audit rows plus 5 auth + 17 spaces + 9 tenancy + 8 billing = 50 internal endpoints.

#### F. Integration IN - RENTRACK-hosted, DORMCARE-signed (3)

| Method | Path | Scope | Request | Response | Status | Src |
|---|---|---|---|---|---|---|
| POST | `/v1/verified-charges` | `dormcare:charges:write` | `VerifiedCharge` (05:17, 10:33, 18:15): inspectionId, tenancyId, amountCentavos, currency PHP, classification tenant-caused only, verifiedBy, verifiedAt, evidenceIds, eventId, seq, key | 201, one tx appends BillItem to final statement; `InboxAck` (new) | 201/404 unknown tenancy/422 non-chargeable classification or amount<=0 (10:33) | 05:17, 10:33, 18:15 |
| POST | `/v1/space-restrictions` | `rentrack:restriction:write` | `SpaceRestriction`: spaceRef, reason, eventId, seq, occurredAt (05:18) | 201, RESTRICTED; `InboxAck` | 201/409 STALE_REJECTED; subsequent assign 409 SPACE_RESTRICTED | 05:18, 10:33, 18:15 |
| POST | `/v1/space-clearances` | `rentrack:restriction:write` | `SpaceClearance`: spaceRef, eventId, seq, occurredAt (05:19) | 201, AVAILABLE; `InboxAck` | 201/409 stale | 05:19, 10:33, 18:15 |

All three also require `Idempotency-Key` header + `eventId` + `seq` per 10:33, dedup on inbox `eventId` PK (10:45, 18:17), replay returns 200 DUPLICATE_IGNORED with original resultId (10:37).

#### G. Integration OUT - DORMCARE-hosted, RENTRACK-signed (2)

| Method | Path | Scope | Request | Response | Src |
|---|---|---|---|---|---|
| POST | `{dormcareBase}/v1/inspection-requests` | `rentrack:inspection:request` (10:11, 10:31) | `InspectionRequest` (05:13, 18:13): tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, idempotencyKey | 201 `{inspectionId, status: PENDING}`; same-key retry 200 `duplicate:true` (18:13) | 05:13, 10:31, 18:13 |
| GET | `{dormcareBase}/v1/spaces/{spaceCode}/status` | service auth | path param (named `spaceCode` in 10:31, `spaceRef` in 18:35, see 6.1-H11) | `DormcareSpaceStatus` / `statusResult` (10:41), body shape not found | 10:31, 18:35 |

OUT transport rules: HMAC signed by RENTRACK credential (10:31), outbox row + worker retry with same key, exponential backoff, never hold a tx across HTTP (10:45, 18:35). Called before each assignment and nightly (10:31, 18:35).

#### H. Documented elsewhere but ABSENT from 10's endpoint catalog (must be added to C1 or explicitly cut)

| Item | Referenced at | Missing from | Action |
|---|---|---|---|
| `GET /v1/health` | 11:31, 14:41, 16:23, 16:39, 16:51 | 10 entirely | Add to C1 as ops tag; used by warm-up, fixture trigger, pre-defense smoke |
| allocation-rules CRUD | 13:29 (RBAC row), 13:47 (rules 30/min), 13:55 (rule create/update/deactivate audit), 14:17 (catalog) | no path anywhere | Decide path (`/v1/allocation-rules` proposed) or record as Won't |
| statements export | 13:29, 13:47 ("export if built 10/hour") | 10 | Decide: add path or record "if built" as Won't |
| audit export | 13:55 ("no export without audit.export"), 13DD:146 | 10 | Same |
| PATCH on self (`PATCH me` allowlisted) | 13:29, 13:73 (PATCH me role rejected) | 10 | Add `PATCH /v1/auth/me` with allowlisted fields |
| admin one-time password reset token | 13:13 | 10 | Add `POST /v1/auth/users/{id}/password-reset` (path proposed) or record cut |
| admin reconcile trigger | 14:11 (inbox page) | 10 | Add or record cut |
| dashboard summary, inbox pending count, seeds active, occupancy units/rooms, available-spaces, rates | 14:17 (react-query keys) | 10 | Map each key to a real path or to an aggregation the SPA derives from existing GETs |
| CSV export of history | 14:11 | 10 | Add or record cut |

Unresolved count for C1: 9 rows above. Each needs a yes/no at contract review (gate G2) before the YAML freezes.

### 2.2 Request/response component inventory

Named Zod components already specified (10:41), grouped into 7 files: `common.ts` (errorEnvelope, pagedQuery, moneyCentavos, currency, scope/method/status/role/codeRefs regexes), `auth.ts` (login, session, actor, createUser, user), `spaces.ts` (create/get property, unit, room, bed + 4 updates + occupancySnapshot), `tenancy.ts` (createTenant, tenant, assign superRefine, tenancy, transfer, close, history), `billing.ts` (cycle, run, charge superRefine, utilityCharge, allocation, bill, billItem, billDetail, statement), `payments.ts` (create, payment), `integration.ts` (inspectionRequest, inspectionAck, verifiedCharge, restriction, clearance, statusResult, inboxEnvelope, dormcareSpaceStatus).

Components C1 must define on top of those:

- Schemas: `ErrorProblem` (see 2.4), `PageMeta`, `InspectionAck` (18:13 `duplicate:true` shape), `InboxAck` (201 applied vs 200 DUPLICATE_IGNORED with resultId, 10:37), `HealthResponse` (new, 16:23 smoke contract), plus every `new` row named in 2.1 (approximately 30 request/response schemas with no field list in the sources - these are the bulk of C1 effort).
- Parameters: `unitCode`, `roomCode`, `spaceCode`/`spaceRef` (one name, see 6.1-H11), `tenancyId`, `tenantId`, `billingCycleId`, `billId`, `page`, `limit<=100`, `from`, `to`, `status`, `actorId`, `propertyId`.
- Headers as parameters/responses: request `Idempotency-Key`, `X-RT-Kid`, `X-RT-Service`, `X-RT-Timestamp`, `X-RT-Nonce`, `X-RT-Signature` (13:35), `X-CSRF-Token` (13:19); response `Retry-After` (10:37, 13:45), `Link`, `X-Total-Count` (10:7), `Cache-Control: no-store` on `/v1` plus the rest of 13:67 (CSP, nosniff, Referrer-Policy, COOP, X-Frame-Options, HSTS).
- Security schemes: see 2.3.
- Responses: `Unauthorized`, `Forbidden`, `NotFound`, `Conflict` (oneOf over the 409 variants in 10:37), `Unprocessable`, `RateLimited`, `Internal`, `DuplicateIgnored` (200, not a problem doc), `StaleRejected` (409 with storedSeq/storedAt, 10:37).
- Examples: `examples/1205-split.json` golden (10:47, 18:19, MASTER:180), one example per integration event, one problem example per 4xx code.

### 2.3 OpenAPI 3.1 structural plan

- `openapi: 3.1.0` (basis: MASTER:107 "OpenAPI 3.1").
- `info`: title = repo/product name (pending D2 and the Oct 3 rename, MASTER:49); `version` = contract revision (starts `1.0.0`), distinct from the path version `/v1` which changes only on a breaking change (10:7); `description` = authority statement "human contract authority; runtime authority is the mirrored Zod set; additive-only inside /v1; breaking = /v2" (10:7, 18:19); `license` = the restricted academic LICENSE.md planned in R2 (MASTER:68), SPDX identifier to confirm at authoring.
- `servers`: two entries as variables - `RENTRACK_BASE_URL` and `DORMCARE_BASE_URL`. Values: RENTRACK `http://localhost:3000` (PORT default 3000, 16:19; fixed ports 16:43); DORMCARE `{{dormcareBaseUrl}}` with stub default `http://localhost:<stub-port>` (port value not found, 18:21) and live value only via env at switch time (18:25). Never hardcode the Group 5 URL in the YAML.
- `tags`: `auth`, `spaces`, `tenancy`, `billing`, `statements`, `payments`, `history`, `audit`, `integration-out` (DORMCARE-hosted, 2 paths), `integration-in` (RENTRACK-hosted, 3 paths), `ops` (health). Stub routes live in the stub's own spec section or a separate `contracts/stub.yaml`, never in the frozen signed `openapi.yaml` (the stub is throwaway, 18:21).
- `paths`: the 55 rows in 2.1 plus any of the 9 H-rows accepted. Every operation gets a stable `operationId` (used by generated types, 10:7), explicit `security`, explicit response map, and at least one example.
- `components/securitySchemes`:
  - `sessionCookie` - apiKey in cookie, name `__Host-rt_session` (13:19; 10:7 says only "Cookie: sid", see 6.1-H7).
  - `csrfHeader` - apiKey in header, name `X-CSRF-Token` (13:19, 13:63).
  - `serviceHmac` - apiKey in header naming `X-RT-Kid` as the identity header, with a `description` carrying the full signing algorithm (OpenAPI has no HMAC scheme type, so the canonical string and verification order from 13:35 belong in the description and in C4, not in the scheme object).
  - `security` defaults: no global default; each operation declares `[{sessionCookie, csrfHeader}]`, `[{serviceHmac}]`, or `[]`.
- `components/schemas`, `components/parameters`, `components/headers`, `components/responses`, `components/examples` as listed in 2.2.
- Vendor extensions kept minimal: `x-scopes` per integration operation (scope string from 10:11/13:37), `x-idempotency: required|optional|none` (10:45 rules). Nothing else.
- Deliberate omission: OpenAPI 3.1 `webhooks`. The 3 IN endpoints are ordinary POST paths that Group 5 will call and sign off by path (18:19); duplicating them under `webhooks` would create two sources for one contract. Not built unless the team asks.

### 2.4 Error model (RFC 9457)

Conflict to resolve first: MASTER:107 requires "error model (RFC 9457 problem+json)" while 10:35 defines `ErrorEnvelope{code,message,details?,retryable}`. Both can hold: RFC 9457 permits extension members, so the wire type is `application/problem+json` with `type`, `title`, `status`, `detail`, `instance` plus the three envelope members as extensions (`code`, `details`, `retryable`). Decision PD-1 in section 8: adopt that, and rename the Zod `errorEnvelope` to match, or keep `ErrorEnvelope` as the internal name and document it as the RFC 9457 profile. Pick one at C1 kickoff.

Mapping table (all codes from 10:37 unless noted):

| HTTP | `code` values | Extra members | Src |
|---|---|---|---|
| 400 | INVALID_INPUT | `details[]` field errors | 10:37 |
| 401 | UNAUTHENTICATED, plus granular UNKNOWN_KID / TIMESTAMP_SKEW / REPLAY_DETECTED / SIGNATURE_INVALID (13:35) and SESSION_INVALID (13:21, single code for all session failures) | never distinguish lived/expired/revoked for sessions | 10:37, 13:21, 13:35 |
| 403 | FORBIDDEN, FORBIDDEN_ROLE (13:27), SCOPE_DENIED (13:35), CSRF_ORIGIN, CSRF_TOKEN (13:63) | | 10:37, 13 |
| 404 | NOT_FOUND | out-of-scope object also 404, no field values (13:27) | 10:37 |
| 409 | CAPACITY_EXCEEDED, OVERLAP_REJECTED, SPACE_RESTRICTED, ALREADY_ENDED, ALREADY_PAID, STALE_REJECTED, LAST_ADMIN (13:29) | STALE_REJECTED carries `storedSeq`, `storedAt`; "refetch, never retry same seq" | 10:37, 13:29 |
| 200 (not an error) | DUPLICATE_IGNORED | success body with `resultId`, `duplicate: true` | 10:37, 18:13 |
| 422 | UNPROCESSABLE (with `rule`), KEY_REUSE (10:45) | `rule` from the 422 list in 10:37 | 10:37, 10:45 |
| 429 | RATE_LIMITED, ACCOUNT_LOCKED (13:13 - HTTP status for it not stated; propose 429) | `Retry-After` header required | 10:37, 13:13, 13:45 |
| 500 | INTERNAL | never leak SQL, audit logged, worker retry | 10:37 |

Skew note: "skew retry with fresh signature allowed" (10:37) must be documented as a client rule in C4, not as a response code.

## 3. WP-C2: Zod mirror strategy

### 3.1 Recommendation: hand-written Zod + hand-written YAML + deterministic drift check

This is option B. Reasons, all from the record:

1. It is already the documented decision: 10:39 says the Zod set "mirrors YAML 1:1, CI fails on drift".
2. YAML is the frozen, signed artifact: Group 5 receives three files and returns a signed checklist (18:11, 18:19); disputes are resolved by Group 4 editing YAML+Zod only (18:19). A YAML emitted from RENTRACK's route table is a build product that changes whenever the app changes, which is the wrong property for a signed baseline.
3. The master plan locks "OpenAPI YAML as human contract authority + Zod as runtime authority" (MASTER:30). Single-source generation makes Zod (or the route table) the authority and inverts that locked decision.
4. Repo layout puts contracts outside the app: `contracts/` sits next to `rentrack/` (MASTER:180-183). `@hono/zod-openapi` only emits a spec when routes are registered, so `contracts/openapi.yaml` would depend on importing RENTRACK's Hono app (and its env/DB boot) - a bad dependency for a file Group 5 reads independently.
5. `superRefine` rules already exist (exactly-one-level in tenancy, room+fixed-sum in charges, 10:41) and never reach JSON Schema. A docs-only layer stays necessary either way, so single-source does not eliminate hand-written documentation.

### 3.2 Tradeoffs

| | A: `@hono/zod-openapi` single source | B: hand-sync + drift check (recommended) |
|---|---|---|
| Drift | Impossible by construction | Possible between CI runs; caught by CI (10:39) |
| Authority | Zod/routes become source; YAML becomes output, inverting MASTER:30 | YAML stays human + frozen (10:3, 18:19) |
| Group 5 flow | They sign a file produced by the RENTRACK build | They sign a stable file they can diff (18:19) |
| Coupling | Contract package imports Hono + app boot | Contract package is framework-neutral, reads as plain files |
| Route coverage | Guaranteed (spec comes from routes) | Must be checked separately (see 3.3 check 2) |
| Business rules (`superRefine`) | Still invisible in the spec | Still invisible in the spec (equal) |
| Code volume | Fewer definitions, more framework config | More definitions, no framework in contracts |
| Failure mode | Spec regeneration churn in review diffs | Silent drift until CI runs |

If the team prefers A anyway: keep the generated YAML committed and frozen at G2, generate it in a standalone script that imports only route definitions (never DB/env), and still run check 2 below against the generated output. Do not let the app boot be a prerequisite for reading the contract.

### 3.3 Drift check (the one runnable check C2 leaves behind)

`scripts/check-contract-drift.ts`, run in CI and at G2 freeze. Four assertions, all must pass:

1. Structural: JSON Schema emitted from the Zod set (Zod v4 `z.toJSONSchema` or `zod-to-json-schema`) deep-equals `components/schemas` in `contracts/openapi.yaml`. Any diff fails.
2. Coverage: the set of `method + path` pairs in the YAML equals the set exported by a hand-maintained `contracts/zod/routes.ts` map. Catches "endpoint added to YAML but no schema" and the reverse.
3. Golden: `examples/1205-split.json` validates against both the YAML schema and the Zod set (10:47, 18:19).
4. Header lock: the header names appearing anywhere in the YAML equal the frozen list from section 6 (`Idempotency-Key`, `X-RT-*`, `X-CSRF-Token`, `Retry-After`, `Link`, `X-Total-Count`). This is the regression guard that stops the 05/10/13/18 naming splits from re-entering.

No test framework needed beyond the script exiting non-zero; wire it as one CI step (MASTER:247 "C2 Zod schemas + stub running; contract review by both subgroups; freeze").

## 4. WP-C3: event catalog + stub spec

### 4.1 Event catalog rows (4 events, per 18:19)

| Field | inspection.requested | charge.verified | space.restricted | space.cleared |
|---|---|---|---|---|
| Direction | OUT, RENTRACK -> DORMCARE | IN, DORMCARE -> RENTRACK | IN | IN |
| Endpoint | `POST {dormcareBase}/v1/inspection-requests` (10:31) | `POST /v1/verified-charges` (05:17, 10:33) | `POST /v1/space-restrictions` (05:18, 10:33) | `POST /v1/space-clearances` (05:19, 10:33) |
| Sender/transport | RENTRACK outbox row + worker, HTTP POST, HMAC (10:45, 18:35) | DORMCARE signed POST, inbox ingest (10:33) | same | same |
| Required fields | tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, idempotencyKey (05:13) | inspectionId, tenancyId, amountCentavos, currency PHP, classification (tenant-caused only), verifiedBy, verifiedAt, evidenceIds, eventId, seq, key (05:17, 10:33) | spaceRef, reason, eventId, seq, occurredAt (05:18) | spaceRef, eventId, seq, occurredAt (05:19) |
| Scope enforced | `rentrack:inspection:request` on the DORMCARE side (10:11, 10:31; DORMCARE enforces, 13:37) | `dormcare:charges:write` (10:33, 13:37) | `rentrack:restriction:write` (10:33, 13:37) | `rentrack:restriction:write` (10:33, 13:37) |
| Dedup key | Idempotency-Key, header per 10:7/18:17 vs body `idempotencyKey` per 05:13 - unresolved, see 6.2-N9 | inbox `eventId` PK (10:45, 18:17) + Idempotency-Key (10:33) | inbox `eventId` PK | inbox `eventId` PK |
| Ordering | none defined: field list carries no seq/eventId; ordering for this event is "not applicable, dedup by key only" | 18:15: older `verifiedAt` for same `inspectionId` -> 409 STALE_REJECTED. 10:45's `(spaceRef, seq, occurredAt)` rule does not apply (no spaceRef field). Conflict N10, resolve before freeze | `(spaceRef, seq, occurredAt)`, store last_seq + last_occurred_at per spaceRef, incoming seq <= stored or older occurredAt -> 409 STALE_REJECTED (10:45, 05:25, 18:17) | same, and clearance needs strictly greater seq (10:45) |
| Retry semantics | worker retries with the same key, exponential backoff, outside any billing tx; never hold tx across HTTP (10:45, 18:35) | inbound retry with same key/eventId -> 200 DUPLICATE_IGNORED with original resultId (10:37, 18:17) | same | same |
| Success | 201 `{inspectionId, status: PENDING}` (05:13, 10:31); replay 200 `duplicate:true` (18:13) | 201, one tx appends BillItem to final statement (10:33) | 201, space -> RESTRICTED (10:33) | 201, space -> AVAILABLE (10:33) |
| Failure codes | 400/401/403/429 from DORMCARE side (shape not specified) | 404 unknown tenancy, 422 non-chargeable classification or amount<=0 (10:33), 422 KEY_REUSE (10:45) | 409 STALE_REJECTED (with storedSeq/storedAt), 404 unknown spaceRef (13:31) | 409 STALE_REJECTED, 404 unknown spaceRef |
| State effect | tenancy `active -> ending` (18:19) | BillItem on final statement; corrections are reversals/new rows, balances SUM-recomputed on read (10:45) | space `AVAILABLE -> RESTRICTED`; subsequent assign 409 SPACE_RESTRICTED (18:15, 10:33) | space `RESTRICTED -> AVAILABLE` (18:19 state pair AVAILABLE<->RESTRICTED) |

Cross-event semantics the catalog must state once, normatively:

- `eventId` is a uuid (18:23); `seq` >= 1 and auto-increments per spaceRef on the sender (10:41, 18:23); `occurredAt` is set to now on emit (18:23).
- Storage: inbox PK `event_id` is the dedup proof (18:35); `last_seq` + `last_occurred_at` per spaceRef is the ordering proof (18:17).
- Each ingest is one tx (mutation + audit) or full ROLLBACK (05:26, 10:45, 18:15).
- Condition truth vs money truth: DORMCARE wins condition truth, RENTRACK wins posted-money truth, higher seq wins on reconcile (18:35).
- Corrections never mutate: reversal rows only (10:45).
- The catalog must also record the 4th naming issue: JSON field `eventId` vs SQL column `inbox(event_id)` (05:24, 18:17). Document both spellings so Zod and Drizzle do not drift.

### 4.2 Stub endpoints (`/__stub/...` and the two it must gain)

Specified in 18:21-23: Hono test double, RENTRACK-owned, throwaway at live-switch, same Bun+TS+Hono stack, separate port, in-memory store, never touches RENTRACK Postgres, signing identical to live (`hex(HMAC(secret, ts+"."+nonce+"."+rawBody))`), reads `DORMCARE_BASE_URL` + `DORMCARE_HMAC_SECRET` (same env names as live, so the switch is env-only).

| Method | Path | Behavior | Src |
|---|---|---|---|
| POST | `/v1/inspection-requests` | validate tenancyId, unitCode, roomCode, key; store by key; return `INSP-<shortuuid>` + PENDING; duplicate key returns the original with `duplicate:true` | 18:23 |
| POST | `/__stub/emit-charge` | signs with stub secret, POSTs RENTRACK `/v1/verified-charges`; eventId uuid, auto-inc seq per spaceRef, amountCentavos, tenant-caused, verifiedBy `stub-landlord`, evidence `EV-STUB-01` | 18:23 |
| POST | `/__stub/emit-restriction` | same signing, seq increments, occurredAt now | 18:23 |
| POST | `/__stub/emit-clearance` | same signing, seq increments | 18:23 |
| GET | `/__stub/state` | list of emitted eventId/seq/spaceRef for narration | 18:23 |
| POST | `/__stub/reset` | clears the stub only | 18:23 |
| GET | `/v1/spaces/{spaceCode}/status` | MISSING from 18's stub section but required: RENTRACK calls it before each assignment and nightly (10:31, 18:35), and A5/reconcile depend on it. Must be added to the stub, returning `DormcareSpaceStatus` (10:41) driven by the stub's in-memory restriction state | gap, 10:31, 18:35 |

Pre-staged demo pair (per Demo-Plan Run 2): one verified charge (e.g. TEN-1205-03 75000c missing asset) + one restriction/clearance pair on the Bed3 space, staged before the defense, emitted on cue (18:23).

### 4.3 Stub test plan

Contract tests run against the stub before any live wiring (MASTER:148, 249-251). Each case states expected output; capture the response body as evidence (MASTER:223, 299).

| ID | Case | Steps | Expected | Src |
|---|---|---|---|---|
| ST-01 | Charge happy path | `POST /__stub/emit-charge` | RENTRACK 201; BillItem on final statement; `/__stub/state` lists eventId/seq/spaceRef | 18:23, 18:27 |
| ST-02 | Replay dedup | emit the same eventId twice | second call 200 DUPLICATE_IGNORED; bill unchanged | 18:27, 10:37 |
| ST-03 | Stale seq | emit restriction with seq <= last_seq | 409 STALE_REJECTED carrying storedSeq/storedAt | 10:45, 10:37, 18:27 |
| ST-04 | Clearance strictly greater seq | clearance with seq == last_seq, then seq = last+1 | first 409, second 201 AVAILABLE | 10:45 |
| ST-05 | Scope denial | charges-scope credential against restrictions | 403 SCOPE_DENIED | 13:35, 13:73 |
| ST-06 | Unknown reference | emit restriction on unknown spaceRef | 404, no field values | 13:31, 13:73 |
| ST-07 | HMAC failures | ts > 300s; reused nonce; bad signature | 401 TIMESTAMP_SKEW; 401 REPLAY_DETECTED; 401 SIGNATURE_INVALID; each audited `service.auth_failure` | 13:35, 13:73 |
| ST-08 | Key reuse with different body | same Idempotency-Key, changed body | 422 KEY_REUSE | 10:45 |
| ST-09 | Inspection dedup | POST `/v1/inspection-requests` twice with same key | first 201 INSP-*, replay 200 `duplicate:true` with original id | 18:13, 18:23 |
| ST-10 | Reset isolation | `POST /__stub/reset` after emits | stub store empty; RENTRACK data untouched | 18:23 |
| ST-11 | A5 gate end-to-end | tenancy ending -> inspection request -> charge -> statement; then restriction -> assign attempt; then clearance | request sent, charge on final statement, assign 409, clearance 201 | 18:7 |
| ST-12 | Classification guard | emit a charge classified non-tenant-caused | 422 | 10:33 |
| ST-13 | Unknown tenancy | charge with unknown tenancyId | 404 | 10:33 |
| ST-14 | Amount guard | amountCentavos <= 0 | 422 (10:33) - note 18:15 says `>=0`, conflict N11 | 10:33, 18:15 |
| ST-15 | Reconcile path | stub reports RESTRICTED, RENTRACK local AVAILABLE, run pre-assignment GET | RENTRACK flips RESTRICTED + audit, blocks assignment | 18:35 |
| ST-16 | Fence | attempt any stub/RENTRACK DB cross-read | rejected, falls back to stub, audited (never touches RENTRACK Postgres) | 18:23, 18:31 |
| ST-17 | Ingest rate limit | exceed inbound service limit | 429 + Retry-After (limit value unresolved, N12) | 10:11, 13:47 |

## 5. WP-C4: integration rules doc

Sections: HMAC canonical string + header set (verbatim from 13:35), clock skew (5 min / 300s, consistent across 05:23, 10:11, 13:35, 18:17), nonce store + replay, scope map (13:37 default-deny), rate limits (13:47 single config module), idempotency + retry + ordering (10:45 normative list), outbox/inbox mechanics (10:45, 18:35), reconcile job (18:35), secret rotation 2-slot (13:39), OAuth2 migration map (13:43), live-switch procedure (18:25), never-shared-DB fence (18:31), escalation ladder if Group 5 is silent (18:39).

### 5.1 Live-switch checklist mapping (18:27, all five required)

| # | Checklist item (18:27) | WP that defines it | Artifact / evidence | Verification |
|---|---|---|---|---|
| 1 | Group 5 signed YAML checklist + verbatim scopes/codes | C1 + C4 | signed checklist file in `contracts/`; scope list = `dormcare:charges:write`, `rentrack:restriction:write`, `rentrack:inspection:request` (10:11 - note 05:23 and 18:17 list only two, conflict N8) | Group 5 signature present; code list byte-compared against YAML `x-scopes` |
| 2 | Three sample staging events accepted E2E (charge posts to final statement; restriction blocks 409; clearance restores 201; real eventId/seq/occurredAt passing HMAC+skew+seq) | C3 | captured 201/409/201 responses + DB row check for the BillItem | re-run of ST-01, ST-15, ST-11 against the live URL, output captured |
| 3 | Replay: same eventId 200 DUPLICATE_IGNORED (bill unchanged); older seq 409 STALE_REJECTED | C3 semantics | response bodies + statement diff before/after | ST-02 and ST-03 against live, evidence saved |
| 4 | Reconcile dry run matching states | C4 reconcile section | reconcile report: RENTRACK state vs DORMCARE `/v1/spaces/{ref}/status`, zero mismatches | dry run output with higher-seq-wins rule applied (18:35) |
| 5 | Rollback ready: revert two vars to stub, demo continues with zero code change | C4 env-only switch section | written rollback steps + one timed rehearsal | `.env` diff shows only the two vars changed; no branch/flag/`if stub` anywhere (18:25) |

### 5.2 Env-only switch contract

| Variable | Stub value | Live value | Source |
|---|---|---|---|
| `DORMCARE_BASE_URL` | stub localhost (port TBD, 18:21) | Group 5 URL | 18:23, 18:25, 16:19 |
| `DORMCARE_HMAC_SECRET` | stub secret | shared out-of-band (password manager, never chat/docs/commits, 13:39) | 18:23, 18:25, 16:19 |
| keyId slot | `dormcare-k1` active (13:35) | same two-slot rotation values `DORMCARE_KID_1/2` (13:59) | 13:39, 13:59 |

Naming mismatch to close: 18:25 calls the third item "keyId slot" while 13:59 names the env vars `DORMCARE_KID_1/2` and 16:19 lists only `DORMCARE_HMAC_SECRET` + `DORMCARE_BASE_URL`. C4 must publish one env list, and 16:19 updated to match.

## 6. Header and naming conflict register (05 / 10 / 13 / 18)

Every mismatch found, with file:line. "Recommended" lines are proposals for the contract freeze, not existing decisions.

### 6.1 Headers, cookies, signature material

| ID | Topic | Values found | Recommended |
|---|---|---|---|
| H1 | Service auth header prefix | `X-Service`, `X-Timestamp`, `X-Nonce`, `X-Signature` (10:7) vs `X-RT-Service`, `X-RT-Timestamp`, `X-RT-Nonce`, `X-RT-Signature` (13:35) vs `X-Rentrack-Timestamp`, `X-Rentrack-Nonce`, `X-Rentrack-Signature` (18:17); 05:23 names no headers at all | Adopt the `X-RT-*` set (13:35). It is the only one with a key-id header, one member (`X-RT-Signature`) already appears in the secrets-redaction rule (13:59), and 13 is the security authority. Update 10:7 and 18:17 |
| H2 | Key id transport | header `X-RT-Kid` (13:35) vs `Authorization Service keyId` (18:17) vs absent (10:7, 10:11 - per-service secret only, no kid) | `X-RT-Kid` only. Decide whether `Authorization` is also sent; if yes, document it as a duplicate or drop it |
| H3 | Signature canonical string | 05:23 "timestamp + nonce + body", separator and order unspecified vs 10:11 "timestamp + nonce + rawBody" vs 13:35 LF-joined `RT-HMAC-v1, kid, service, timestamp, nonce, METHOD, path?query, sha256Hex(rawBody)` vs 18:17 `HMAC-SHA256(timestamp+"."+nonce+"."+rawBody)` and 18:23 `hex(HMAC(secret, ts+"."+nonce+"."+rawBody))` | Adopt 13:35 (`RT-HMAC-v1` canonical). The 18 variant signs the raw body inside the HMAC while 13 signs its sha256 and covers method+path+version: these are not interoperable, one must win before Group 5 builds |
| H4 | Signature encoding | hex (13:35, 18:23); unspecified in 05:23 and 10:7 | hex, stated once in C4 |
| H5 | Timestamp format | unix seconds (13:35); unspecified in 05:23, 10:7, 10:11, 18:17 | unix seconds, explicit |
| H6 | Nonce format | 32 hex chars (13:35); unspecified in 05:23, 10:7, 10:11, 18:17 | 32 hex, explicit; nonce store + 10-min prune from 13:35 |
| H7 | Session cookie | `Cookie: sid` (10:7) vs `__Host-rt_session` prod / `rt_session_dev` dev, token prefix `rt_s_` (13:19) | 13:19 (`__Host-` prefix, HttpOnly, Secure, SameSite=Strict). 10:7 "sets sid" (10:17) is shorthand to be corrected |
| H8 | CSRF header | "CSRF header on mutation", unnamed (10:7) vs `X-CSRF-Token` (13:19, 13:63) | `X-CSRF-Token` |
| H9 | Idempotency transport | header `Idempotency-Key` global (10:7), required for runs/assign/transfer/close/payments/inbound (10:21, 10:23, 10:27, 10:33, 10:45), "Idempotency-Key OUT" (18:17), but body field `idempotencyKey` in 05:13, 05:17, 18:13 and in the frontend runSchema (14:17). 05:24 says header for billing runs only; 10:45 says all inbound webhooks need it while 18:17 says inbound dedup is `inbox(event_id)` only | Header `Idempotency-Key` is canonical; drop the body field or accept it as an alias with a documented precedence. State explicitly whether inbound requires the header in addition to `eventId` |
| H10 | Event id field name | `inbox(event_id)` snake (05:24, 18:17, 18:35) vs `eventId` camel in JSON (10:33, 10:41, 18:15, 18:19, 18:23) | JSON `eventId`, SQL column `event_id`, both written down in C3 so Zod and Drizzle stay aligned |
| H11 | Space reference name | `spaceCode` as a ref type and path param (10:7, 10:31) vs `spaceRef` in bodies, ordering, and the reconcile path (05:18, 05:19, 10:33, 10:45, 13:31, 13:73, 18:15, 18:17, 18:35). Mismatch exists inside 10 itself: 10:31 `{spaceCode}` vs 10:33/10:45 `spaceRef` | One wire name for the same identifier. Recommend `spaceRef` on integration surfaces (majority) and keep `spaceCode` only as the RENTRACK-internal bed-space label in 10:7, with one sentence defining their relation |
| H12 | Rate limit values (429 + `Retry-After` header shared, numbers disagree) | login 10/min/IP, ingest 60/min/service, statements 120/min/session, billing run 5/min/token (10:11) vs login IP 20/15min, login email 5/15min, inbound service 120/min burst 40, statements 60/min burst 10, billing-runs 5/min, me 120/min, logout 10/min, rules 30/min, users 20/min, audit 30/min, payments+tenancy 30/min, all-routes IP 600/min (13:47) | Adopt 13:47 (granular, one config module, 13:45). Only billing-run 5/min agrees today. Correct 10:11 |
| H13 | Scope list | three scopes incl. `rentrack:inspection:request` (10:11, 10:31) vs two scopes (05:23, 18:17) vs 13:37 which enforces the two inbound scopes and says the outbound request is signed by RENTRACK with DORMCARE enforcing its side | Keep all three and add `rentrack:inspection:request` to the Group 5 signed checklist (18:19), or drop it in writing. Must not stay ambiguous |
| H14 | 401 code granularity | single `401 UNAUTHENTICATED` covering bad HMAC, skew, nonce reuse (10:37) vs granular `UNKNOWN_KID`, `TIMESTAMP_SKEW`, `REPLAY_DETECTED`, `SIGNATURE_INVALID`, `403 SCOPE_DENIED` (13:35) vs short forms `SKEW`, `REPLAY`, `INVALID` used in 13's own test matrix (13:73) vs single `401 SESSION_INVALID` for every session failure (13:21) | One spelling set: use the full 13:35 names as `code`, keep `SESSION_INVALID` for session routes, fix 13:73's short forms so tests assert the real strings |
| H15 | 429 / lockout | `429 RATE_LIMITED` + `Retry-After` (10:11, 10:37) vs `429 + Retry-After; lockouts ACCOUNT_LOCKED` (13:45) with no HTTP status given for ACCOUNT_LOCKED (13:13) | 429 with `code: ACCOUNT_LOCKED` and `Retry-After`; document once |
| H16 | Response security headers | only `Link` + `X-Total-Count` in 10:7; full set CSP/nosniff/Referrer-Policy/COOP/X-Frame-Options/`Cache-Control: no-store`/HSTS in 13:67 | 13:67 is authoritative; C1 documents them under a shared response header component |
| H17 | Pagination style | offset `?page&limit<=100` + `Link`/`X-Total-Count`, stable order (10:7) vs cursor-paginated audit (14:11) | offset everywhere, or state cursor as an audit-only exception in C1 |

Consistent, no action: skew 5 min / 300s (05:23, 10:11, 10:37, 13:35, 18:17); signature hex encoding where specified (13:35, 18:23); `Retry-After` naming (10:11, 10:37, 13:13, 13:45); duplicate handling returns 200 with original result (05:24, 10:37, 18:13, 18:17).

### 6.2 Non-header mismatches touching 05 / 10 / 13 / 18

| ID | Mismatch | Locations | Note |
|---|---|---|---|
| N1 | Authority folder `02-contracts/` vs `contracts/` | 10:3, 10:47, 14:41, 18:7 vs MASTER:180 | pick one |
| N2 | `ErrorEnvelope` vs RFC 9457 problem+json | 10:35, 10:37 vs MASTER:107 | decision PD-1 |
| N3 | Inspection replay body `duplicate:true` vs `DUPLICATE_IGNORED` + `resultId` | 18:13 vs 10:37, 18:17 | one replay envelope |
| N4 | Billing rerun replay: 200 DUPLICATE_IGNORED via UNIQUE(cycle,tenancy,item) | 10:23 vs 10:37 ("no 201-on-dedup") | consistent, document |
| N5 | `rentrack:inspection:request` scope enforcement owner | 10:11/10:31 (DORMCARE side) vs 05:23/18:17 (absent) | covered by H13 |
| N6 | 409 code sets: `CAPACITY_EXCEEDED`/`OVERLAP_REJECTED`/`SPACE_RESTRICTED`/`ALREADY_ENDED`/`ALREADY_PAID`/`STALE_REJECTED`/`DUPLICATE_IGNORED` (10:37) vs `SPACE_RESTRICTED` on assign (18:15) vs `LAST_ADMIN` (13:29) vs `KEY_REUSE` at 422 (10:45) | 10:37, 13:29, 18:15 | union into one enum in C1 |
| N7 | Ordering rule for `charge.verified` | 18:15 (per inspectionId by verifiedAt) vs 10:45 (per spaceRef by seq/occurredAt) | charges carry no spaceRef; adopt 18:15 and state the exception |
| N8 | Scope count two vs three | 05:23, 18:17 vs 10:11 | = H13 |
| N9 | Idempotency key in body vs header | 05:13, 05:17, 18:13 vs 10:7, 18:17 | = H9 |
| N10 | `amountCentavos>=0` (18:15) vs `amount<=0` is 422 (10:33); Zod `moneyCentavos int>=0` (10:41) | 10:33, 10:41, 18:15 | decide whether a zero-value verified charge is legal |
| N11 | `spaceRef` triple vs `spaceCode` | = H11 | |
| N12 | Ingest rate limit 60/min vs 120/min | 10:11 vs 13:47 | = H12 |
| N13 | Stub `DORMCARE_HMAC_SECRET` (18:23, 16:19) vs keyId vars `DORMCARE_KID_1/2` (13:59) with the third switch item called "keyId slot" (18:25) | 13:59, 16:19, 18:23, 18:25 | publish one env list in C4 |
| N14 | Password length 12-128 (13:11) vs min 8 (14:17) | 13:11, 14:17 | 13:11 wins (PIN) |
| N15 | Field lists differ in completeness: 05:17 lists `idempotencyKey` in the charge body, 10:33 lists `key`, 18:15 lists `key` | 05:17, 10:33, 18:15 | one field name for the same thing |

### 6.3 Appendix: mismatches outside the four files (out of the requested scope, recorded for C1)

- `POST /v1/sessions` and `GET /v1/me` (14:17) vs `POST /v1/auth/login` and `GET /v1/auth/me` (10:17). The 10 paths win; 14 needs a correction pass.
- `GET /v1/health` used by ops and the frontend (11:31, 14:41, 16:23, 16:39, 16:51) is absent from 10.
- Frontend query keys with no documented path: dashboard summary, inbox pending count, seeds active, occupancy by unit/room, available-spaces, rates, allocation-rules catalog (14:17).
- Audit cursor pagination (14:11) vs offset pagination (10:7) - see H17.

## 7. Acceptance checks

| WP | Check | Pass condition | Verification level |
|---|---|---|---|
| C1 | Coverage | all 55 rows in 2.1 present as operations, plus a written yes/no for each of the 9 H-rows in 2.1-H | script diff of an expected path list against the YAML, output captured |
| C1 | Lint | spec validates against OpenAPI 3.1 (master plan says "openapi.yaml validates (lint)", MASTER:298; tool not chosen - pick one at kickoff) | lint output captured, zero errors |
| C1 | Types | generated types compile in the app; "code imports frozen YAML-generated types only" (10:7, 18:11) | `tsc --noEmit` clean, output captured |
| C1 | Examples | `examples/1205-split.json` validates against the YAML; 555000c statement line and 110000/140000/50000 tenant totals present (10:47, 18:19) | validator output |
| C1 | Error model | every 4xx/5xx response uses `application/problem+json` with `code` from the frozen enum; DUPLICATE_IGNORED documented as 200 | response component audit |
| C2 | Drift | all four assertions in 3.3 pass | script exit + printed diff summary |
| C2 | Strictness | Zod strict mode rejects unknown keys (13:27) | one negative test per request schema family |
| C2 | Business rules | superRefine cases green: exactly-one-level assign, room+fixed-sum, pct=100 (10:41) | focused unit tests |
| C2 | No forks | SPA re-exports contract Zod only (14:49) | grep for local schema definitions in `web/`, zero hits |
| C3 | Catalog completeness | 4 rows with every column in 4.1 filled, no "TBD" left unresolved | review pass by both subgroups |
| C3 | Stub runs | stub answers all 7 endpoints in 4.2 on its own port, in-memory only | curl transcript captured |
| C3 | Stub tests | ST-01..ST-17 green against the stub | test output captured (MASTER:126 evidence rule) |
| C4 | Header lock | C4 header list byte-equals the YAML header list (drift check 4) | script comparison |
| C4 | Live-switch rehearsal | 5-item checklist in 5.1 executed once against the stub-to-stub "fake live" setup; rollback to stub proven in under a minute with zero code change | timed run log |
| C4 | Env list | env names in C4 equal the ones in 16:19 after the N13 fix | grep comparison |

## 8. Effort estimates and sequencing

Estimates are planning judgment for the 8-person team, not values from any file. Ranges assume one owner per WP with a cross-subgroup reviewer.

| WP | Scope driver | Estimate | Depends on |
|---|---|---|---|
| C1 authoring | 55 defined operations + ~30 schemas with no field list in the sources + 9 open H-rows | 14-18 h | conflict decisions H1-H17, folder name (N1), PD-1 |
| C1 lint/types/examples wiring | generated types + golden validation | 3-4 h | C1 authoring |
| C2 Zod set | 7 files, mirrors 10:41 plus the new schemas | 8-12 h | C1 schema names frozen |
| C2 drift script | 4 assertions (3.3) | 3-4 h | C2 schemas + C4 header list |
| C3 catalog | 4 rows + normative semantics | 3-4 h | H9, H10, H11, N7, N10 resolved |
| C3 stub + tests | 7 endpoints + 17 test cases | 6-9 h | C3 catalog, integration schemas from C1/C2 |
| C4 rules doc | sections in 5 with env list | 4-6 h | H1-H6, H12, H13, N13 resolved |
| Conflict adjudication | section 6 decisions, one cross-group pass | 2-3 h | Group 5 availability (risk RK3, MASTER:282) |
| Total | | 43-60 h | |

Sequencing: conflict adjudication first (it unblocks all four), then C1 skeleton (info/servers/security/error model) -> C2 common+auth -> C3 catalog -> C4 -> C1 integration paths -> C2 integration schemas -> C3 stub -> C2 drift script -> full lint and freeze at G2 (MASTER:244-247).

## 9. Open decisions for this blueprint (owners)

- PD-1 Error model: RFC 9457 problem+json with `code` extension, or keep `ErrorEnvelope` as-is. Owner: Carl + Group 4. Blocks C1.
- PD-2 Header set: adopt 13:35 `X-RT-*` + `RT-HMAC-v1` canonical everywhere, or adopt 18:17's shorter variant. Owner: Group 4 lead with Group 5 sign-off. Blocks C1, C3, C4. Highest interop risk in the register.
- PD-3 Folder name: `contracts/` vs `02-contracts/`. Owner: repo owner. Blocks file placement only.
- PD-4 The 9 H-rows in 2.1-H: add or cut, each with a one-line reason in the change log (MASTER:80).
- PD-5 H9 idempotency transport: header-only, body-only, or alias. Owner: Group 4, confirmed by Group 5. Blocks C3.
- PD-6 H11 space reference wire name. Owner: Group 4. Blocks C1 integration paths and the DORMCARE status endpoint.
- PD-7 Scope list: two or three scopes on the signed checklist. Owner: Group 5 sign-off (18:19).

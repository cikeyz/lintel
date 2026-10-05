# C03 - Contract Spec v2 for Lintel (one fused application)

File: `C03-contracts.md` in `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/`
Status: DRAFT, written Sat 2026-10-03. Updated 2026-10-02 (fix wave). Nothing in this file is built.
Write scope: this file only. Everything else read-only.

Parent decisions this spec inherits:

- D9 = B: ONE fused software (single app, single database, single UI); Oquindo-approved. The same line states that the REST boundary, HMAC service auth, inbox/outbox bridge, frozen `/v1` cross-system contract, and two-app data ownership split all collapse into internal modules (`MSTR:361`).
- Brand: Lintel, LOCKED 2026-10-02 (`BRAND18:3`, `BRAND18:7`).
- Module names: LOCKED 2026-10-02 Option B: Lintel Ledger (rental/billing module, M1) and Lintel Upkeep (condition/maintenance module, M2). Updated 2026-10-02 (fix wave).
- Outbox stance (canonical): the outbox is RETAINED as an internal worker mechanism of the single app; only the cross-system bridge semantics are retired. Updated 2026-10-02 (fix wave).
- Workspace state: "Branch-A REST/HMAC docs are now superseded" (`MEM:7`).
- Branch-A planning read here as superseded input only: `DBMS-MERGED-PROJECT-BLUEPRINT/` and `DBMS-MERGED-PROJECT-BLUEPRINT-V2/`.

## 0. Sources, citation keys, markers

| Key | File |
|---|---|
| 10 | `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md` |
| 05 | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| 13 | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| 18 | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` |
| 07 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/07-wp-contracts.md` |
| MSTR | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| 03v2 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| 06v2 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/06-fused-product-brief.md` |
| 11v2 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/11-workflows-rentrack.md` |
| 12v2 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/12-workflows-dormcare-integration.md` |
| BRAND18 | `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/18-lintel-decided.md` |
| MEM | `DBMS/MEMORY.md` |
| REPO-C1 | `DBMS/Project/04-Joint-Project/contracts/README.md` |
| REPO-A5 | `DBMS/Project/04-Joint-Project/docs/05-api/README.md` |
| REPO-CON | `DBMS/Project/04-Joint-Project/AGENTS.md` |

Line numbers are as read on 2026-10-03. Re-verify an anchor if a source moves.

Markers:

- [INF] - inference by this writer, not stated by any cited source.
- [D] - proposed contract content, a decision for the contract review gate, not an existing decision.
- Plain text with a citation - sourced fact.

Conventions: plain markdown, hyphens only, no em dashes, no emoji (`MSTR:219`), ASCII only.

## 1. What survives: the application HTTP API keeps OpenAPI + Zod as contract authority

### 1.1 Authority chain (unchanged, re-scoped)

- Human authority: `contracts/openapi.yaml`. Runtime authority: `contracts/zod/`, mirroring the YAML 1:1 with CI failing on drift (`10:3`, `10:39`, `07:220`). The master plan locked "OpenAPI YAML as human contract authority + Zod as runtime authority" (`MSTR:30`) and lists C1/C2 that way (`MSTR:107-108`).
- Scope of the re-scope: the same README already records it - "Under the fused topology this contract describes the internal HTTP API of the single application rather than an inter-system boundary" (`REPO-C1:6-8`). `docs/05-api/` is the prose layer that mirrors the YAML and never outranks it (`REPO-A5:5-9`).
- Code may import only frozen YAML-generated types (`10:7`, `18:11`).
- Contract changes are their own PR with a second reviewer and a version bump, never inside a feature PR (`REPO-CON`, "Before You Implement" step 4; "Prohibited" item 3).
- Drift check stays: structural (Zod to JSON Schema deep-equals `components/schemas`), coverage (YAML method+path set equals the maintained route map), golden (`examples/1205-split.json` validates both sides), header lock (`07:245-248`). Section 4.5 shrinks the header-lock list.
- Nothing is authored yet in the repo (`REPO-C1:8`), and no `openapi.yaml` or Zod file existed when Branch-A was written (`07:27`), so v2 starts from zero, as v1 did.

### 1.2 What the contract covers

- The SPA-to-backend HTTP surface of the single app: 50 internal endpoints, section 2.2.
- Cross-cutting wire rules that still apply to one app: error model, session auth, pagination, versioning, headers, identifiers, money (section 4).

### 1.3 What the contract no longer covers

Everything in section 3.1. The inter-system half of the old deliverable set (C3 event catalog + stub spec, C4 integration rules doc, `MSTR:109-110`) is superseded by section 3 of this file.

## 2. Endpoint inventory v2

### 2.1 Counts

| Group | Branch-A count | Status under fusion | Source |
|---|---|---|---|
| Internal (SPA to backend) | 50 | survives, with rule-text edits in 2.4 | `07:128` |
| Integration IN (DORMCARE-signed, hosted here) | 3 | dead, remapped in 3.2 | `07:130-138` |
| Integration OUT (DORMCARE-hosted, signed here) | 2 | dead, remapped in 3.2 | `07:140-147` |
| Branch-A total | 55 method+path pairs | 50 survive, 5 die | `07:49` |

Unresolved Branch-A rows (9) get a disposition each in 2.4. Module alias (LOCKED 2026-10-02 Option B): M1 = Lintel Ledger (rental/billing), M2 = Lintel Upkeep (condition/maintenance); code identifiers (`m1.*`, `m2.*`, M1, M2) stay generic. The Lintel Upkeep (M2, property care module) HTTP surface does not exist in any source and must be authored before freeze (2.5).

### 2.2 Surviving inventory (50 endpoints)

Consolidated from `07:53-128`, which is the row-by-row reading of `10:17-29`. "Change" column states what fusion alters; "none" means the row carries over as written.

#### A. Auth (5), src `10:17`

| Method | Path | Auth | Status / rule | Change | Src |
|---|---|---|---|---|---|
| POST | `/v1/auth/login` | none | 200/400/401/429, sets session cookie + CSRF token | none | `10:17` |
| POST | `/v1/auth/logout` | session | 204, revokes | none | `10:17` |
| GET | `/v1/auth/me` | session | 200, `{id, role, propertyScope}` + CSRF token | none | `10:17` |
| POST | `/v1/auth/users` | admin | 201/400/401/403/409/422, 409 duplicate email | none | `10:17` |
| GET | `/v1/auth/users` | admin, paged | 200 | none | `10:17` |

#### B. Spaces (17, FR1, scope predicate on all), src `10:19`

| Method | Path | Status / rule | Change | Src |
|---|---|---|---|---|
| POST | `/v1/properties` | 201/409 dup | none | `10:19` |
| GET | `/v1/properties` | 200, scoped list | none | `10:19` |
| GET | `/v1/properties/{id}` | 200/404 | none | `10:19` |
| PATCH | `/v1/properties/{id}` | 200/409/422 | none | `10:19` |
| POST | `/v1/properties/{id}/units` | 201/409 dup unitCode | none | `10:19` |
| GET | `/v1/properties/{id}/units` | 200 | none | `10:19` |
| GET | `/v1/units/{unitCode}` | 200/404, detail includes rooms, counts, restriction flags | restriction flag now set by the Lintel Upkeep (M2) operation, still same row | `10:19` |
| PATCH | `/v1/units/{unitCode}` | 422 capacity lower bound vs active | none | `10:19` |
| POST | `/v1/units/{unitCode}/rooms` | 201, capacity>=1 | none | `10:19` |
| GET | `/v1/units/{unitCode}/rooms` | 200 | none | `10:19` |
| GET | `/v1/rooms/{roomCode}` | 200/404 | none | `10:19` |
| PATCH | `/v1/rooms/{roomCode}` | 200/422 | none | `10:19` |
| POST | `/v1/rooms/{roomCode}/bed-spaces` | 201, AVAILABLE default | none | `10:19` |
| GET | `/v1/rooms/{roomCode}/bed-spaces` | 200 | none | `10:19` |
| GET | `/v1/bed-spaces/{spaceCode}` | 200/404 | now also answers the old pre-assignment status GET (2.3) | `10:19` |
| PATCH | `/v1/bed-spaces/{spaceCode}` | 409 if AVAILABLE while RESTRICTED | rule survives; wording "clearance is webhook-only" dies, replaced by the Lintel Upkeep (M2) clearance operation plus admin override with reason + audit (`13:29`) | `10:19`, `13:29` |
| GET | `/v1/occupancy` | 200/400, `unitCode` or `roomCode` one required | none | `10:19` |

#### C. Tenancy (9, FR2, append-only), src `10:21`

| Method | Path | Status / rule | Change | Src |
|---|---|---|---|---|
| POST | `/v1/tenants` | 201 | none | `10:21` |
| GET | `/v1/tenants` | 200 | none | `10:21` |
| GET | `/v1/tenants/{id}` | 200, landlord+ or self | none | `10:21` |
| POST | `/v1/tenancies` | 201/409 overlap/capacity/RESTRICTED; Idempotency-Key required | "pre-check DORMCARE status" becomes a local read of the same DB row | `10:21` |
| GET | `/v1/tenancies` | 200, `status`/`unitCode`/`tenantId` | none | `10:21` |
| GET | `/v1/tenancies/{id}` | 200/404 | none | `10:21` |
| POST | `/v1/tenancies/{id}/transfer` | 201/409 target full/restricted/overlap; key required; one tx close-old + open-new | none | `10:21` |
| POST | `/v1/tenancies/{id}/close` | 409 if ended; key required | outbox inspection row + worker POST becomes an in-process Lintel Upkeep (M2) call inside the same tx (3.4) | `10:21` |
| GET | `/v1/tenancies/{id}/history` | 200, append-only | none | `10:21` |

#### D. Billing (8, FR3/FR4, one ACID unit), src `10:23`

| Method | Path | Status / rule | Change | Src |
|---|---|---|---|---|
| POST | `/v1/billing/runs` | 201; rerun 200 DUPLICATE_IGNORED via UNIQUE(cycle,tenancy,item); one tx | none | `10:23` |
| GET | `/v1/billing/runs` | 200 | none | `10:23` |
| GET | `/v1/billing/runs/{id}` | 200/404, per-charge SUM check | none | `10:23` |
| POST | `/v1/billing/cycles` | 201/409 dup unitCode+yearMonth | none | `10:23` |
| GET | `/v1/billing/cycles` | 200 | none | `10:23` |
| POST | `/v1/utility-charges` | 201/422 fixed sum or pct<>100 | none | `10:23` |
| GET | `/v1/utility-charges` | 200, `billingCycleId` | none | `10:23` |
| GET | `/v1/utility-charges/{id}/allocations` | 200, rule_name + inputs per row, SUM=total | none | `10:23` |

#### E. Statements, payments, history, audit (11), src `10:25-29`

| Method | Path | Auth | Status / rule | Change | Src |
|---|---|---|---|---|---|
| GET | `/v1/statements` | landlord scoped / tenant own | 200/403 | none | `10:25` |
| GET | `/v1/statements/{id}` | landlord/tenant own | 200/404, computed status | none | `10:25` |
| GET | `/v1/tenants/{id}/statements` | landlord or self | 200, `from`/`to` | none | `10:25` |
| POST | `/v1/payments` | landlord scoped | 201/409 duplicate transactionReference; key required; one tx | none | `10:27` |
| GET | `/v1/payments` | landlord scoped | 200, `billId`/`tenancyId` | none | `10:27` |
| GET | `/v1/bills/{id}` | landlord/tenant own | 200/404, items + payments + derived balance | none | `10:27` |
| GET | `/v1/bills` | landlord scoped | 200, `tenancyId`/`billingCycleId`/`status` | none | `10:27` |
| GET | `/v1/history/occupancy` | landlord+ | 200 | none | `10:29` |
| GET | `/v1/history/billing` | landlord+ | 200 | none | `10:29` |
| GET | `/v1/history/payments` | landlord+ | 200 | none | `10:29` |
| GET | `/v1/audit-log` | admin only | 200/403, `from`/`to`/`actorId` | none | `10:29` |

### 2.3 Dropped cross-system endpoints (5)

| Method | Path | Src | Why dead | Replacement |
|---|---|---|---|---|
| POST | `{dormcareBase}/v1/inspection-requests` | `10:31`, `05:13`, `18:13` | no peer process, no HTTP hop, no HMAC (`MSTR:361`, `03v2:120`) | internal operation `m2.inspections.openFromMoveOut` (3.2), event `tenancy.closing` (3.3) |
| GET | `{dormcareBase}/v1/spaces/{spaceCode}/status` | `10:31`, `18:35` | read of a row in the same database | already exposed as `GET /v1/bed-spaces/{spaceCode}` plus UnitDetail restriction flags (`10:19`); no new endpoint [INF] |
| POST | `/v1/verified-charges` | `10:33`, `05:17`, `18:15` | inbound wire ingest with HMAC scope and inbox dedup | internal operation `m2.damage.postVerifiedCharge` (3.2) as an authenticated M2 mutation |
| POST | `/v1/space-restrictions` | `10:33`, `05:18` | same | internal operation `m2.restrictions.apply` (3.2) |
| POST | `/v1/space-clearances` | `10:33`, `05:19` | same | internal operation `m2.restrictions.clear` (3.2) |

Notes:

- The four wire bodies carry `eventId`, `seq`, `occurredAt`, `idempotencyKey`, and `evidenceIds` (`05:13-19`, `10:33`). `eventId`/`seq`/`occurredAt` are ordering machinery for an unreliable transport (`10:45`) and die with it; `evidenceIds` is a real domain field and must move onto the M2 charge entity, where no source defines its host yet (`12v2:710`).
- The event catalog row set "4 events (inspection.requested OUT; charge.verified / space.restricted / space.cleared IN)" (`18:19`) is superseded by 3.3.

### 2.4 Branch-A unresolved rows (9) - dispositions

Rows are from `07:149-163`. Statuses: ADD (put in the YAML), CUT (record as won't), DEAD (fusion removed the need).

| Item | Src | Status | Replacement / reason |
|---|---|---|---|
| `GET /v1/health` | `07:153` | ADD | ops tag, used by warm-up and pre-defense smoke [D]; no fusion impact |
| allocation-rules CRUD | `07:154` | ADD | path `/v1/allocation-rules` [D]; RBAC row and audit verbs already assume it exists (`13:29`, `13:55`) |
| statements export | `07:155` | OPEN | keep "if built" wording with its 10/hour limit (`13:47`); decide at freeze [D] |
| audit export | `07:156` | OPEN | gated on `audit.export` (`13:55`); decide at freeze [D] |
| `PATCH /v1/auth/me` allowlisted | `07:157` | ADD | `13:29`, `13:73` already assume it |
| admin one-time password reset | `07:158` | ADD | path `/v1/auth/users/{id}/password-reset` [D]; behavior fixed at `13:13` |
| admin reconcile trigger | `07:159` | DEAD | the reconcile job itself dies (3.1); missed-webhook net no longer exists [INF] |
| dashboard / inbox-pending / seeds / occupancy / available-spaces / rates query keys | `07:160` | SPLIT | "inbox pending count" is DEAD (no inbox) [INF]; the rest map to existing GETs or to one new `GET /v1/dashboard/summary` [D] |
| CSV export of history | `07:161` | OPEN | prefer `Accept: text/csv` on the three existing history GETs over new paths [D] |

### 2.5 Gap: the M2 HTTP surface has no inventory

- No endpoint list, field list, or path exists for Property Care (assets, condition records, damage reports, inspections, repairs, schedules) in any source read. Branch-A itself recorded that field lists exist only for auth me and the 4 integration events (`07:31`), and that the 14 M2 entities have no columns yet (`06v2:152`, `03v2:141`).
- Consequence: the surviving 50 are the RENTRACK-derived surface. The fused contract cannot freeze until the M2 owner authors a parallel inventory under the same rules (section 4). Candidate paths such as `/v1/assets`, `/v1/condition-records`, `/v1/damage-reports`, `/v1/inspections`, `/v1/repairs`, `/v1/maintenance-schedules` are [D], derived from the flow list (`12v2:122-451`), not from any source, and must be reviewed, not assumed.

## 3. What dies with the REST boundary, and how the behavior is remapped

### 3.1 Dead inventory

| Element | Src |
|---|---|
| HMAC-SHA256 service auth, canonical string variants, 5-min skew, per-service secret | `10:11`, `13:35`, `18:17`, `05:23` |
| Service headers `X-Service`/`X-Timestamp`/`X-Nonce`/`X-Signature`, `X-RT-*`, `X-Rentrack-*`, `Authorization Service keyId` | `10:7`, `13:35`, `18:17` |
| Key id slots, rotation 2-slot procedure, kid env vars `DORMCARE_KID_1/2` | `13:35`, `13:39`, `13:59` |
| Nonce store, 10-min prune, replay detection | `13:35` |
| `services` registry row, `auth_mode hmac/oauth2` | `13:35`, `13:43` |
| OAuth2 client-credentials migration map | `13:43`, `13:77` |
| Service scopes `dormcare:charges:write`, `rentrack:restriction:write`, `rentrack:inspection:request`; default-deny scope map; `x-scopes` extension | `10:11`, `13:37`, `07:191` |
| Cross-system outbox/inbox bridge: outbox row + worker retry + backoff for HTTP, `inbox(event_id)` PK, DUPLICATE_IGNORED-on-replay of inbound | `10:45`, `18:17`, `05:24` |
| Ordering store `last_seq` + `last_occurred_at` per spaceRef, greater-than rule, 409 STALE_REJECTED for wire ordering | `10:45`, `18:17`, `12v2:646` |
| The 4 wire events and their catalog rows | `18:19`, `MSTR:109` |
| Stub double, 7 stub endpoints, ST-01..ST-17 stub tests | `18:21-23`, `07:279-317` |
| Live-switch checklist and env-only switch (`DORMCARE_BASE_URL`, `DORMCARE_HMAC_SECRET`) | `18:25-27`, `07:335-339` |
| Reconcile job: pre-assignment status pull, nightly compare, higher-seq-wins, condition-truth vs money-truth split | `18:35`, `05:27` |
| Never-shared-DB fence, scalar refs as a fence device, escalation ladder if Group 5 is silent | `18:31`, `18:39` |
| Inbound service rate limits (ingest 60/min or 120/min) | `10:11`, `13:47` |
| Service principal, `actor_type service` CHECK tied to kid, service rows in the audit log | `13:7`, `13:51`, `13:55` |
| Service cases in the authz test matrix (4 cases per role for service) | `13:73` |
| Statements "DORMCARE is a REST peer, separate DB" and "never import server code across groups" | `10:3`, `05:7`, `18:31` |
| Deliverables C3 stub half and C4 integration rules doc | `MSTR:109-110`, `03v2:133` |

### 3.2 Internal operations replacing the wire calls

All are in-process calls inside the one application; authentication is the session, authorization is the scope helper folded into the same SQL statement (`13:23-31`), and each carries an audit row as before (`13:53`).

| Old wire element | Src | Internal operation [D] | Module | Effect preserved |
|---|---|---|---|---|
| POST `{dormcareBase}/v1/inspection-requests` | `10:31`, `05:13` | `m2.inspections.openFromMoveOut(tenancyId, expectedMoveOut)` | Lintel Upkeep (M2) | returns inspection id, status PENDING; same-key retry becomes "already open for this tenancy", returns the existing id [INF] |
| GET `{dormcareBase}/v1/spaces/{spaceCode}/status` | `10:31` | `m1.spaces.readRestriction(spaceCode)` | M1 | local read; served by `GET /v1/bed-spaces/{spaceCode}` [INF] |
| POST `/v1/verified-charges` | `10:33`, `05:17` | `m2.damage.postVerifiedCharge(inspectionId, amountCentavos, classification, verifiedBy, evidenceIds)` | Lintel Upkeep (M2) writes, Lintel Ledger (M1) bills | one tx appends exactly one BillItem to the final statement (`10:33`); tenant-caused-only guard and amount>0 guard survive as 422 rules (`10:33`) |
| POST `/v1/space-restrictions` | `10:33`, `05:18` | `m2.restrictions.apply(spaceCode, reason)` | Lintel Upkeep (M2) owns, Lintel Ledger (M1) enforces | space to RESTRICTED plus occupancy_history plus audit in one tx (`12v2:669`, `12v2:657`); assignment attempt still 409 SPACE_RESTRICTED (`10:33`) |
| POST `/v1/space-clearances` | `10:33`, `05:19` | `m2.restrictions.clear(spaceCode)` | same | space to AVAILABLE plus history plus audit in one tx (`12v2:674`) |

Operations that were DORMCARE-internal and had no HTTP surface in the record now run in-app behind normal session auth [D]: baseline capture at move-in, `inspection.compare` (baseline vs final, `12v2:612`), the landlord damage-verification authorization gate (`12v2:613`, flow 6 at `12v2:452`), repair close, and the clearance decision that follows repair (`12v2:652`).

Admin escape hatch already specified survives unchanged: landlord read-only on restrictions/clearances, admin manual override with reason + audit (`13:29`).

### 3.3 Domain events replacing wire events

Model: synchronous in-process handlers for state changes, executed inside the same database transaction as the publisher; an outbox row only for side effects that leave the process [INF]. RULING (canonical outbox stance; Updated 2026-10-02 fix wave): the outbox is RETAINED as an internal worker mechanism of the single app; only the cross-system bridge semantics are retired. Event names are [D]; column/field naming follows the JSON `eventId` vs SQL `event_id` rule once, so Zod and Drizzle do not drift (`07:277`).

| Event [D] | Publisher | Subscriber(s) | Dispatch | Replaces | Src |
|---|---|---|---|---|---|
| `tenancy.closing` | M1 tenancy close | M2 inspection open | same tx | outbox inspection row + worker POST | `10:21`, `11v2:288` |
| `tenancy.closed` | M1 tenancy close | occupancy history append | same tx | HTTP-returned history | `11v2:292` |
| `billing.run.committed` | M1 billing run | statement visibility, reminder enqueue | post-commit | outbox worker after COMMIT | `11v2:321` |
| `payment.recorded` | M1 payment | audit row, balance display (read-time SUM) | same tx | unchanged | `10:45`, `13:53` |
| `damage.verified` | M2 verification gate | M1 BillItem append | same tx | inbound verified-charges ingest | `10:33`, `12v2:615` |
| `space.restricted` | M2 restriction | M1 availability guard read, occupancy history, dashboard | same tx | inbound space-restrictions ingest | `10:33`, `12v2:651` |
| `space.cleared` | M2 clearance | same consumers | same tx | inbound space-clearances ingest | `10:33`, `12v2:653` |
| `inspection.closed` | M2 inspection | settlement / final-statement posting | same tx | sequence step 5 of 8A | `12v2:615`, `12v2:619` |

Fan-out rule [INF]: one publisher, in-process subscribers, no retries, no ordering counters. A subscriber failure rolls the publisher back, which is exactly the "one tx or full ROLLBACK" behavior the wire ingest already required (`05:26`, `10:45`).

### 3.4 Transaction boundaries

| Operation | Boundary | Src | Change under fusion |
|---|---|---|---|
| Billing run | one tx: lock cycle, snapshot, centavo shares, INSERT Bill + Items + Allocations + outbox, COMMIT once | `10:23` | none; still the ACID unit and the graded zero-dupe gate (`18:7`) |
| Payment | SELECT bill FOR UPDATE, INSERT, COMMIT | `10:27` | none |
| Tenancy transfer | one tx: close old + open new | `10:21` | none |
| Tenancy close + inspection open | one tx: tenancy close + inspection PENDING + history | `10:21`, `10:45` | CHANGED [INF]: was close-tx plus outbox row plus a later HTTP POST outside any tx; the two halves now commit together (`03v2:154`) |
| Verified charge | one tx: BillItem + audit | `05:26`, `10:33` | widened [INF]: may now also write the M2 verification row in the same tx |
| Restriction / clearance | one tx: status flip + audit | `05:26` | widened [INF]: also writes occupancy_history in the same tx (`12v2:657`) |
| Auth events | post-commit single rows | `13:53` | none |
| "Never hold tx across HTTP" | rule text | `10:45`, `13:53` | vacuous [INF]: no outbound HTTP remains; keep as "no tx across browser waits or external calls" until one exists |

### 3.5 Idempotency that remains

| Need | Mechanism | Src | Status |
|---|---|---|---|
| Billing run rerun | Idempotency-Key header + UNIQUE(cycle,tenancy,item) + UNIQUE(charge,tenancy); rerun 200 DUPLICATE_IGNORED with original result id | `10:23`, `10:45`, `10:37` | SURVIVES unchanged; this is the named example in the task and the A3 gate (`18:7`) |
| Payments | Idempotency-Key + UNIQUE transactionReference, duplicate 409 | `10:27`, `10:45` | SURVIVES |
| Tenancy assign, transfer, close | Idempotency-Key required | `10:21`, `10:45` | SURVIVES; double-click protection from the SPA [INF] |
| Replay contract | same key + same body = 200 DUPLICATE_IGNORED with original result; same key + different body = 422 KEY_REUSE | `10:45` | SURVIVES as the general mutation-replay rule |
| Inbound dedup | inbox `eventId` PK | `10:45`, `18:17` | DEAD; replaced by natural DB uniques on the target rows (BillItem per inspection and charge, restriction state) [INF] |
| Wire ordering | `(spaceRef, seq, occurredAt)`, last_seq per space, clearance strictly greater | `10:45` | DEAD; replaced by state-machine preconditions: restrict only from AVAILABLE (or idempotent re-apply), clear only from RESTRICTED, else 409 [INF] |
| Verified-charge staleness | older `verifiedAt` for same inspectionId = 409 STALE_REJECTED | `18:15` | MODIFIED [INF]: becomes "one open verification per inspection; superseding writes a new row", pending the open charge-shape question (`12v2:717`) |
| Outbox same-key retry with backoff | worker retries outside the billing tx | `10:45`, `11v2:321` | DEAD for HTTP; retained only for post-commit side effects such as the reminder enqueue keyed `(cycle, tenancy, date)` for exactly-once per day (`11v2:322`) [INF] |
| Corrections | reversal rows and new rows only; balances recomputed by SUM on read | `10:45` | SURVIVES unchanged |

RULING (canonical outbox stance; Updated 2026-10-02 fix wave): the `outbox` table is RETAINED as an internal worker mechanism of the single app (post-commit side effects such as the reminder enqueue keyed `(cycle, tenancy, date)`); only the cross-system bridge semantics (HTTP send, inbox dedup, seq ordering) are retired. The prior conditional-drop sentence is superseded.

### 3.6 Guard-by-guard disposition

| Guard | Src | Disposition |
|---|---|---|
| Scope predicate inside every tx, no check-then-use | `13:23-31` | SURVIVES, unchanged; it protects M1 and M2 rows equally [INF] |
| IDOR rules: out-of-scope object = 404 with no field values | `13:27` | SURVIVES |
| Capacity lower bound vs active tenants = 422 | `10:19` | SURVIVES |
| Overlap rejection (EXCLUDE gist bed + stay) | `18:7` | SURVIVES |
| Space RESTRICTED blocks assignment = 409 | `10:33`, `18:15` | SURVIVES; enforcement point moves from wire ingest to the M2 operation writing the same row |
| Zero-variance allocation check | `18:7` | SURVIVES |
| HMAC skew, nonce, signature, scope enforcement | `13:35`, `13:37` | DEAD (3.1) |
| Pre-assignment status reconcile, nightly reconcile | `10:31`, `18:35` | DEAD (3.1); single row read replaces it [INF] |
| Never-shared-DB fence, no cross-group SQL | `18:31` | DEAD; superseded by module ownership in the repo constitution (`REPO-CON`, "Prohibited" item 4) |

## 4. Cross-cutting contract mechanics for one app

### 4.1 Error model

Decision [D]: adopt the RFC 9457 profile the master plan asks for (`MSTR:107`) over the flat envelope `ErrorEnvelope{code,message,details?,retryable}` (`10:35`), because RFC 9457 permits extension members (`07:196`, PD-1 at `07:438`). Wire type `application/problem+json` carrying `type`, `title`, `status`, `detail`, `instance` plus extensions `code`, `details`, `retryable`, and `rule` on 422. `DUPLICATE_IGNORED` stays a 200 success body with `resultId`, never a problem document (`10:37`, `07:207`).

Code enum after fusion (codes from `10:37` unless noted):

| HTTP | SURVIVES | DEAD | Src |
|---|---|---|---|
| 400 | INVALID_INPUT with `details[]` field errors | - | `10:37` |
| 401 | SESSION_INVALID only, one code for every session failure | UNAUTHENTICATED as an HMAC wrapper, UNKNOWN_KID, TIMESTAMP_SKEW, REPLAY_DETECTED, SIGNATURE_INVALID | `13:21`, `13:35`, `10:37` |
| 403 | FORBIDDEN, FORBIDDEN_ROLE, CSRF_ORIGIN, CSRF_TOKEN | SCOPE_DENIED | `13:27`, `13:63`, `13:35` |
| 404 | NOT_FOUND, including out-of-scope objects with no field values | - | `10:37`, `13:27` |
| 409 | CAPACITY_EXCEEDED, OVERLAP_REJECTED, SPACE_RESTRICTED, ALREADY_ENDED, ALREADY_PAID, LAST_ADMIN | STALE_REJECTED as a wire-ordering code (kept only if the superseded-verification check of 3.5 is kept), DUPLICATE_IGNORED moves to 200 | `10:37`, `13:29`, `18:15` |
| 422 | UNPROCESSABLE with `rule`, KEY_REUSE | codes that only described wire payloads (non-chargeable classification stays, it is a domain rule) | `10:37`, `10:45` |
| 429 | RATE_LIMITED with `Retry-After`, ACCOUNT_LOCKED with `Retry-After` | service ingest limit rows | `10:37`, `13:13`, `13:45` |
| 500 | INTERNAL, no SQL leaked, audit logged | - | `10:37` |

Rate-limit values: adopt the granular table in one config module (`13:47`, `13:45`) and drop the service rows, resolving Branch-A conflict H12 (`07:362`).

### 4.2 Session auth and argon2id

Survives as-is (all `13`):

- Passwords: Argon2id PHC v19, m=65536 KiB (64 MiB), t=3, p=1, salt 16B CSPRNG, tag 32B, PHC string storage, benchmark gate on the slowest machine with the step-down ladder, async API with max 2 in-flight hashes, rehash on login when parameters differ (`13:11`). The p=1 value is the PIN, narrowed from p=2/4 (`13:11`).
- Policy: 12-128 chars, no composition or expiry, reject password equals email, offline top-10k breached list (`13:11`). Password length conflict N14 resolved in favor of 13 (`07:388`).
- Login: IP bucket then account counter, citext email, fixed dummy hash for unknown users, ACCOUNT_LOCKED with Retry-After, 5 failures in 15 minutes locks with doubling backoff to 30 min, uniform INVALID_CREDENTIALS, audit rows (`13:13`).
- Sessions: `users`, `user_property_access`, `sessions` columns and indexes as specified; raw token `rt_s_` plus base64url(32B), sha256 stored only; cookie `__Host-rt_session` HttpOnly Secure SameSite=Strict in prod, `rt_session_dev` without Secure locally; separate hashed CSRF token returned at login and on GET me (`13:17`, `13:19`).
- Lifecycle: max 5 live sessions, rotation on carried-cookie login and on role/scope change with a 60 s grace, idle 30 min sliding, absolute 8 h, revoke reasons enumerated, cleanup worker every 5 min, single 401 SESSION_INVALID for any failure (`13:21`).
- Authorization: scope helper folded into the same SQL statement, scope type `all | properties-ids | self-tenantId`, RBAC matrix as written, canonical predicates per route group (`13:23-31`).
- CSRF: SameSite=Strict plus exact-Origin check on unsafe methods plus double-submit token; no CORS wildcard; SPA same-origin with the API (`13:63`). Response header set from `13:67`.
- Secrets: `DATABASE_URL`, `MIGRATE_DATABASE_URL`, `ARGON2_PEPPER` optional, `IP_HASH_SALT`, `DEMO_SEED_PASSWORD`; env-only, `.env.example` placeholders (`13:59`).

Changes under fusion [INF unless cited]:

- The `service` principal dies with HMAC (`13:7`). Audit `actor_type` keeps user and system for new rows; the CHECK that service rows carry a kid (`13:51`) has nothing left to enforce and should be dropped in the next migration [D].
- Middleware order loses the service-auth step; the rest of `13:47` stands. The "service routes exempt from CSRF" note (`13:63`) becomes vacuous.
- The service block of the test matrix (C1-C4 for service at `13:73`) is deleted; 12 remaining cases stand.
- Role enum stays `landlord|admin|tenant` (`13:7`). Whether M2 repair work needs a fourth actor (Maintenance proposed at `06v2:62`) is open (section 6, S2).
- The repo constitution's phrase "paths, fields, codes, and scopes" (`REPO-CON`, source-of-truth item 4) now means the session property scope only, not service scopes.

### 4.3 Pagination

Unchanged and binding (`10:7`): `?page&limit<=100`, `Link` plus `X-Total-Count`, stable order `(created_at, id)`, on every list endpoint. Applies to all 50 plus the additions in 2.4-2.5 [INF].

Conflict H17: audit-log cursor pagination (`07:367`) vs offset (`10:7`). Recommendation [D]: offset everywhere, one shared paged-query component; audit is admin-only and low volume (`13:47`), so cursors buy nothing. If the team keeps cursor for audit, state it as the single documented exception in the YAML.

### 4.4 Versioning

Survives as written (`10:7`): every path under `/v1/`, no unversioned paths; additive-only inside `/v1/` (optional fields, new endpoints, new enum members with fallback); never rename, remove, retype, or tighten inside `/v1/`; a breaking change means `/v2/` with old `/v1/` frozen read-only for one defense cycle. The surviving `/v1/` paths are the internal app API; the frozen cross-system `/v1` contract is superseded (Updated 2026-10-02 fix wave). Contract revision in `info.version` starts at `1.0.0` and is distinct from the path version (`07:181`).

One-app nuance [INF]: SPA and API deploy together, so client/server version skew is largely theoretical and `/v2/` will rarely be needed. Keep path versioning anyway: it costs one segment, it is the graded demonstration of versioned API design (`10:7`), and the freeze discipline is what makes the drift check meaningful. Paths are never branded (`06v2:116`), so the Lintel name stays out of the YAML paths.

### 4.5 Headers

SURVIVE:

- Request: `Idempotency-Key`, `X-CSRF-Token` (`10:7`, `13:19`).
- Response: `Retry-After`, `Link`, `X-Total-Count` (`10:7`, `10:37`, `13:45`), plus the full security set: CSP, nosniff, Referrer-Policy, COOP, X-Frame-Options DENY, `Cache-Control: no-store` on `/v1`, HSTS at TLS (`13:67`).
- Cookie: `__Host-rt_session` in prod (`13:19`); Branch-A conflict H7 resolved in favor of 13 (`07:357`).

DEAD: `X-Service`, `X-Timestamp`, `X-Nonce`, `X-Signature` (`10:7`), `X-RT-Kid`/`X-RT-Service`/`X-RT-Timestamp`/`X-RT-Nonce`/`X-RT-Signature` (`13:35`), `X-Rentrack-*` and `Authorization Service keyId` (`18:17`).

Drift-check consequence: assertion 4 of the drift script locks exactly the surviving list above (`07:248`), extended with the cookie name; all `X-RT-*` byte comparisons from `07:414` are removed.

### 4.6 Identifiers and money

- Public scalar codes stay the API's path identifiers: `unitCode` (U-1205), `roomCode` (U-1205-BR1), `spaceCode`, `tenancyId` (TEN-1205-03), `tenantId`; never internal integer PKs on the wire (`10:7`). The fence rationale dies (18:31) but the rule survives as API design: codes are stable labels and are never authorization inputs (`13:3`). Internal FKs are now real joins across the union schema (`03v2:120`, `03v2:140`).
- Wire name `spaceRef` dies with the integration surface; `spaceCode` is the single name for a bed space, closing Branch-A conflict H11 (`07:361`).
- Money: integer centavos on the wire (`amountCentavos`), `currency: PHP` only, never float (`10:7`); Largest Remainder with tenancy_id ASC tiebreak and the zero-variance check are billing-core concerns, and Zod validates shape only (`10:41`).
- Golden fixture: `examples/1205-split.json` still validates both the YAML and the Zod set, with the 555000c statement and the 110000/140000/50000 tenant totals (`10:47`, `18:19`, `07:405`).

## 5. Supersession table

Statuses: SURVIVES (unchanged), MODIFIED (kept, text or mechanics change), DEAD (no replacement needed), REPLACED (behavior continues under a new element), OPEN (decision pending, section 6).

### 5.1 Boundary, transport, auth

| Old contract element | Src | Status | Replacement |
|---|---|---|---|
| Two-app REST integration model | `MSTR:31`, `05:7` | DEAD | single app, single DB, single UI (`MSTR:361`) |
| HMAC-SHA256 service auth | `10:11`, `13:35` | DEAD | session auth (4.2) |
| Service scopes (3 strings) | `10:11`, `13:37` | DEAD | role + property scope helper (`13:23`) |
| HMAC canonical string and signature variants | `13:35`, `18:17`, `05:23` | DEAD | none (conflict H3 moot) |
| kid slots, rotation, `DORMCARE_KID_1/2` | `13:35`, `13:39`, `13:59` | DEAD | none |
| Nonce store and replay detection | `13:35` | DEAD | none |
| Services registry, `auth_mode` | `13:35` | DEAD | none |
| OAuth2 migration map | `13:43` | DEAD | none |
| Outbox row + worker HTTP retry | `10:45`, `11v2:321` | MODIFIED | post-commit outbox RETAINED only for non-HTTP side effects as the internal worker mechanism (canonical stance; Updated 2026-10-02 fix wave) [INF] (3.5) |
| Inbox `eventId` PK dedup | `10:45`, `18:17` | DEAD | natural DB uniques per target row [INF] (3.5) |
| `last_seq` / `last_occurred_at` ordering | `10:45`, `18:17` | DEAD | state-machine preconditions [INF] (3.5) |
| Reconcile job (pre-assignment + nightly) | `18:35`, `05:27` | DEAD | direct row read (2.3) |
| Never-shared-DB fence, no cross-group SQL | `18:31` | DEAD | module path ownership (`REPO-CON`) |
| Stub double + ST-01..ST-17 | `18:21-23`, `07:279-317` | DEAD | integration tests against the real modules [INF] |
| Live-switch checklist and 2 env vars | `18:25-27` | DEAD | none |
| Escalation ladder if Group 5 silent | `18:39` | DEAD | none |
| Service rate limits | `10:11`, `13:47` | DEAD | remaining limits per `13:47` (4.1) |
| Service principal and service audit actor | `13:7`, `13:51` | DEAD | user and system actors (4.2) |
| Service authz test cases | `13:73` | DEAD | remaining 12 cases (4.2) |

### 5.2 Endpoints and events

| Old contract element | Src | Status | Replacement |
|---|---|---|---|
| POST `{dormcareBase}/v1/inspection-requests` | `10:31`, `05:13` | REPLACED | `m2.inspections.openFromMoveOut` (3.2), event `tenancy.closing` (3.3) |
| GET `{dormcareBase}/v1/spaces/{spaceCode}/status` | `10:31`, `18:35` | DEAD | `GET /v1/bed-spaces/{spaceCode}` (`10:19`) |
| POST `/v1/verified-charges` | `10:33`, `05:17` | REPLACED | `m2.damage.postVerifiedCharge` (3.2) |
| POST `/v1/space-restrictions` | `10:33`, `05:18` | REPLACED | `m2.restrictions.apply` (3.2) |
| POST `/v1/space-clearances` | `10:33`, `05:19` | REPLACED | `m2.restrictions.clear` (3.2) |
| 50 internal endpoints | `10:17-29`, `07:128` | SURVIVES | carried into the YAML with 2.2 rule-text edits |
| "clearance is webhook-only" on bed-space PATCH | `10:19` | MODIFIED | M2 clearance operation plus admin override (`13:29`) |
| "pre-check DORMCARE status" on tenancy create | `10:21` | MODIFIED | local restriction read [INF] |
| event-catalog.md, 4 rows | `18:19`, `MSTR:109` | REPLACED | domain event list (3.3) |
| Wire fields `eventId`, `seq`, `occurredAt` | `10:33`, `05:18-19` | DEAD | audit rows and append-only history (`13:51`) |
| Wire field `idempotencyKey` in bodies | `05:13`, `05:17`, `18:13` | DEAD | header `Idempotency-Key` only (conflict H9 closed) |
| Field `evidenceIds` | `10:33` | MODIFIED | moves to the M2 charge entity; host still open (`12v2:710`) |
| `GET /v1/health` absent from catalog | `07:153` | OPEN -> ADD | ops path [D] (2.4) |
| allocation-rules CRUD | `07:154` | OPEN -> ADD | `/v1/allocation-rules` [D] (2.4) |
| statements export, audit export, CSV history export | `07:155-156`, `07:161` | OPEN | decide at freeze (2.4) |
| `PATCH /v1/auth/me`, admin password reset | `07:157-158` | OPEN -> ADD | new auth paths [D] (2.4) |
| admin reconcile trigger | `07:159` | DEAD | none (reconcile gone) |
| inbox pending count query key | `07:160` | DEAD | none; dashboard summary optional [D] |
| M2 HTTP surface | none | OPEN -> ADD | authored inventory under the same rules (2.5) |

### 5.3 Errors, headers, env, docs

| Old contract element | Src | Status | Replacement |
|---|---|---|---|
| `ErrorEnvelope{code,message,details?,retryable}` | `10:35` | MODIFIED | RFC 9457 problem+json profile with `code`/`details`/`retryable` extensions (4.1), PD-1 |
| 401 UNAUTHENTICATED (HMAC wrapper) | `10:37` | DEAD | 401 SESSION_INVALID (`13:21`) |
| Granular 401 codes + 403 SCOPE_DENIED | `13:35` | DEAD | none |
| 409 STALE_REJECTED (wire ordering) | `10:37`, `18:17` | MODIFIED | optional superseded-verification check (3.5), else cut |
| Service header set (three variants) | `10:7`, `13:35`, `18:17` | DEAD | surviving list in 4.5 |
| `Cookie: sid` shorthand | `10:7` | REPLACED | `__Host-rt_session` (`13:19`) |
| Unnamed "CSRF header" | `10:7` | REPLACED | `X-CSRF-Token` (`13:19`) |
| `DORMCARE_BASE_URL`, `DORMCARE_HMAC_SECRET`, `DORMCARE_KID_1/2` | `18:23`, `13:59` | DEAD | remaining env list per `13:59` |
| C4 integration rules doc | `MSTR:110` | DEAD | section 3 of this file |
| C3 stub spec half | `MSTR:109` | DEAD | 3.3 domain event list |
| C1/C2 deliverables | `MSTR:107-108` | SURVIVES | scoped to the internal API (1.1) |
| D8 distributed systems mapping note | `MSTR:101` | OPEN | no distribution left to map; likely rewrite or cut [INF] (section 6) |
| Contract folder `02-contracts/` vs `contracts/` | `07:375` | REPLACED | `contracts/`, confirmed by the repo (`REPO-C1:1`) |
| "code imports frozen YAML-generated types only" | `10:7`, `18:11` | SURVIVES | unchanged (1.1) |
| `x-idempotency` / `x-scopes` vendor extensions | `07:191` | MODIFIED | keep `x-idempotency`; drop `x-scopes` (no service scopes) [D] |

### 5.4 Branch-A conflict register disposition (H1-H17, N1-N15, PD-1..PD-7)

| ID | Topic (`07` line) | Disposition under fusion |
|---|---|---|
| H1 | service header prefix (`07:351`) | DEAD |
| H2 | key id transport (`07:352`) | DEAD |
| H3 | signature canonical string (`07:353`) | DEAD - highest interop risk in Branch-A evaporates |
| H4/H5/H6 | encoding, timestamp, nonce (`07:354-356`) | DEAD |
| H7 | session cookie (`07:357`) | RESOLVED: `__Host-rt_session` (`13:19`) |
| H8 | CSRF header (`07:358`) | RESOLVED: `X-CSRF-Token` |
| H9 | idempotency header vs body (`07:359`) | RESOLVED: header only; the body fields died with the wire events (PD-5 closed) |
| H10 | `eventId` vs `event_id` (`07:360`) | MODIFIED: one internal naming rule for domain events, JSON camelCase plus SQL snake_case, documented once in the event list (3.3) |
| H11 | `spaceRef` vs `spaceCode` (`07:361`) | RESOLVED: `spaceCode` only (4.6), PD-6 closed |
| H12 | rate limit numbers (`07:362`) | RESOLVED: `13:47` minus service rows |
| H13 | scope count two vs three (`07:363`) | DEAD (PD-7 closed) |
| H14 | 401 granularity (`07:364`) | RESOLVED: SESSION_INVALID only |
| H15 | 429 vs ACCOUNT_LOCKED (`07:365`) | SURVIVES as decided: 429 with `Retry-After` |
| H16 | response security headers (`07:366`) | SURVIVES: `13:67` authoritative |
| H17 | offset vs cursor pagination (`07:367`) | OPEN, recommendation offset (4.3) |
| N1 | contract folder (`07:375`) | RESOLVED: `contracts/` |
| N2 | ErrorEnvelope vs RFC 9457 (`07:376`) | OPEN -> recommendation problem+json profile (4.1), PD-1 |
| N3 | `duplicate:true` vs `DUPLICATE_IGNORED` (`07:377`) | both wire bodies dead; one replay envelope survives for mutations (3.5) |
| N4 | billing rerun 200 DUPLICATE_IGNORED (`07:378`) | SURVIVES |
| N5/N8 | scope enforcement owner, scope count (`07:379`, `07:382`) | DEAD |
| N6 | 409 code sets (`07:380`) | MODIFIED: union minus wire-ordering codes (4.1) |
| N7 | ordering for charge.verified (`07:381`) | MODIFIED: state check, not seq (3.5) |
| N9 | key in body vs header (`07:383`) | RESOLVED: header |
| N10 | `amountCentavos>=0` vs `<=0` 422 (`07:384`) | OPEN: zero-value charge policy, owner M2 (section 6, S3) |
| N11 | `spaceRef` triple vs `spaceCode` (`07:385`) | DEAD, same as H11 |
| N12 | ingest limit 60 vs 120 (`07:386`) | DEAD |
| N13 | env name list (`07:387`) | RESOLVED: shrink to `13:59` list |
| N14 | password 12-128 vs min 8 (`07:388`) | RESOLVED: `13:11` (PIN) |
| N15 | field name `idempotencyKey` vs `key` (`07:389`) | DEAD |
| PD-1 | error model (`07:438`) | OPEN -> recommendation 4.1 |
| PD-2 | HMAC header set (`07:439`) | DEAD, no longer a decision |
| PD-3 | folder name (`07:440`) | RESOLVED: `contracts/` |
| PD-4 | nine H-rows add or cut (`07:441`) | see 2.4 |
| PD-5 | idempotency transport (`07:442`) | RESOLVED: header only |
| PD-6 | space reference wire name (`07:443`) | RESOLVED: `spaceCode` |
| PD-7 | scope list (`07:444`) | DEAD |

## 6. Open decisions for this spec

| ID | Question | Owner | Blocks |
|---|---|---|---|
| S1 | Author the M2 endpoint inventory (2.5); no source defines paths or fields | M2 owner + contract owner | contract freeze |
| S2 | Does the role enum gain a maintenance actor, or does M2 work ride on landlord/admin? (`13:7` vs `06v2:62`) | team | RBAC matrix, session scope type |
| S3 | Verified charge shape: one total per inspection vs line items; zero-amount legal or 422 (`12v2:717`, `07:384`) | M2 owner | 4.1 code set, 3.5 dedup key |
| S4 | The 2.4 OPEN rows: statements export, audit export, CSV history export, dashboard summary | contract review at freeze | YAML completeness |
| S5 | Confirm PD-1: RFC 9457 profile and whether the Zod schema is renamed `problemEnvelope` | contract owner | 4.1, C2 |
| S6 | Keep or drop 409 STALE_REJECTED after the wire dies (3.5) | contract owner | 4.1 enum |
| S7 | CLOSED by the canonical stance (Updated 2026-10-02 fix wave): `outbox` RETAINED as the internal worker mechanism; only cross-system bridge semantics retired (3.5) | contract owner + ops | schema, job list |
| S8 | H17 pagination: offset everywhere, or cursor documented as audit-only | contract owner | 4.3 |
| S9 | D8 distributed systems mapping note: rewrite as "one-app module interactions", or cut (`MSTR:101`) | team | defense deck |

## 7. Acceptance checks for C03

| Check | Pass condition | Verification |
|---|---|---|
| Endpoint coverage | expected path list = 50 surviving rows (2.2) + the agreed ADD rows (2.4) + the frozen M2 inventory (2.5); zero paths contain `dormcareBase`, `verified-charges`, `space-restrictions`, `space-clearances`, `inspection-requests` | script diff of an expected path list against the YAML, output captured |
| Dead-identifier scan | `grep` for `X-RT-`, `X-Service`, `dormcare:`, `HMAC`, `inbox`, `STALE_REJECTED` (if S6 cuts it), `DORMCARE_BASE_URL` under `contracts/` returns zero hits | grep output captured |
| Drift check | the four assertions of `07:245-248` pass with the header list shrunk to 4.5 | script exit plus printed diff summary |
| Error model | every 4xx/5xx response uses `application/problem+json` with `code` from the frozen enum; 200 DUPLICATE_IGNORED documented as success | response component audit |
| Golden fixture | `examples/1205-split.json` validates against both YAML and Zod, 555000c statement and 110000/140000/50000 totals present | validator output (`07:405`) |
| Auth constants | argon2id constants match `13:11` exactly (m=65536, t=3, p=1) and the benchmark gate result is recorded as an architecture amendment | code/config grep plus recorded benchmark |
| Supersession completeness | every row of section 5 carries an explicit status, none left unresolved | review pass |

Done means: this file reviewed, section 6 answered, then the YAML and Zod set authored against section 2 and frozen at the contract gate.

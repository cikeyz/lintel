# 11 - Build Workstreams WBS (B1 RENTRACK, B2 DORMCARE, B3 Integration)

Status: DRAFT 2026-10-02. Writer agent, deep-planning swarm.
Scope: module-level WBS for B1, B2, B3 only. Docs, repo, QA plan, and ops runbooks are owned by other blueprint files, not here.
Authority rule: every item cites its source file + line. DORMCARE items with no Group 5 planning doc are flagged "needs Group 5 planning" and marked [INFERRED].

Primary sources read:
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (B1/B2/B3 definitions, phases, gates)
- `DBMS/Project/01-RENTRACK-Group4/02-Architecture.md` (stack, layout, data flow)
- `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md` (12 pages, client contract)
- `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md` (billing modules)
- `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` (acceptance hooks per package)
- `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md` (phases, ownership pairs, cut order, stub)
- `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md` (endpoint groups, Zod list, idempotency)
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (DORMCARE scope, entities, workflows)
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (two-system integration, entity table)

Notation used below:
- [SOURCED] = traceable to a line in a Group 4 / Group 5 / joint file.
- [INFERRED] = no source line exists; derived by mirroring the RENTRACK shape onto DORMCARE needs. Do not treat as approved scope.
- Effort values are [INFERRED] in all cases: no estimate file exists in either group's record ("not found": no estimate, story-point, or hour file was located in `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, or `03-Joint-Concept/`). Scale used: S = 1 session, M = 2-3 sessions, L = 4+ sessions, calibrated to `17-Schedule-Risks.md:3` ("D1-D14 about 4.5 weeks, ~3 sessions/week").

---

## 1. B1 - RENTRACK subsystem build

Build home per `02-Architecture.md:19-24`: `01-db/migrations`, `02-contracts`, `03-api`, `04-web`, `05-seeds`, `06-docs`. Merged repo will rename these to `rentrack/db|api|web|seeds` per `MASTER-PLAN.md:181-183`; package IDs below keep the old folder names in citations so reviewers can find them.

### 1.1 B1-DB - migrations and schema objects [SOURCED]

Source of record: `02-Architecture.md:19` and `17-Schedule-Risks.md:13` (P1 exit criteria). Order is normative: 001 before 002 before 003, etc.

- B1-DB-01 - Migration 001 gist + EXCLUDE foundation [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: enable `btree_gist`; bed-space stay EXCLUDE constraint (gist on bed + stay range); proof query that overlapping same-bed stay is rejected (A4/2 probe).
  - Acceptance: `001-006 apply + reset-reapply clean on empty PG16` (`17-Schedule-Risks.md:13`); EXCLUDE rejects overlap; `15-Testing-Plan.md:15` API-OVL-1 (409, no partials).
  - Effort: [INFERRED] M.
- B1-DB-02 - Migration 002 hierarchy (Property, Unit, Room, BedSpace) [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: one-level CHECKs (unit in property, room in unit, bed in room); capacity columns with lower-bound guards; `unitCode ^U-\d+$` pattern enforced at DB and Zod (`14-Frontend-Plan.md:17` unitSchema); capacity 1..12 unit, 1..6 room.
  - Acceptance: occupancy GROUP BY 1205-style partial 4/6 with zero over-cap rows (`17-Schedule-Risks.md:13`); Q1a/Q1b in `15-Testing-Plan.md:19`.
  - Effort: [INFERRED] M.
- B1-DB-03 - Migration 003 tenancy ranges [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: tenant table; tenancy with `stay daterange`, exactly-one-level CHECK (unit vs room vs bed), close-never-in-place (end-date + new row); transfer = one tx close-old + open-new.
  - Acceptance: API-TRF-1 old row byte-identical except end date, history 2+ rows ordered move_in (`15-Testing-Plan.md:15`); Q4a/Q4b overlap self-join zero rows (`15-Testing-Plan.md:19`).
  - Effort: [INFERRED] M.
- B1-DB-04 - Migration 004 billing (cycle, bill, bill_item, charge, allocation, rule+params) [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: billing_cycle (UQ unitCode+yearMonth); bill; bill_item UQ(cycle,tenancy,item); utility_charge with scope CHECK + room-iff-room_id; utility_allocation UQ(charge,tenancy) with rule_name + inputs_snapshot JSONB; balances as VIEWS `SUM(items)-SUM(payments)`, never stored (`17-Schedule-Risks.md:13`).
  - Acceptance: zero-variance HAVING query zero rows (`17-Schedule-Risks.md:13`); Q2 in `15-Testing-Plan.md:19`; U-ZVAR-1 rollback proof (`15-Testing-Plan.md:11`).
  - Effort: [INFERRED] L (largest DB package).
- B1-DB-05 - Migration 005 outbox + inbox [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: outbox (event_id PK, topic, payload, status PENDING/SENT/ACKED); inbox (event_id PK dedup, spaceRef, seq, occurredAt, status APPLIED/DUPLICATE_IGNORED/STALE_REJECTED); last_seq per space for ordering.
  - Acceptance: API-MO-1/API-IDEM-1/API-IDEM-2 in `15-Testing-Plan.md:15`; Q3 dup groups zero rows (`15-Testing-Plan.md:19`).
  - Effort: [INFERRED] S-M.
- B1-DB-06 - Migration 006 audit_log append-only [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`]
  - Work: audit_log (who, what, when, before/after); grep proof of no UPDATE/DELETE on bill_item/payment/audit_log, reversals only (`17-Schedule-Risks.md:13`).
  - Acceptance: Q6 exactly-one verified_charge item + RESTRICT-then-CLEAR order (`15-Testing-Plan.md:19`).
  - Effort: [INFERRED] S.
- B1-DB-07 - Views, indexes, rate-limit tables [SOURCED: `02-Architecture.md:36`, `10-API-Spec.md:11`]
  - Work: derived balance/state views (paid/partial/unpaid/overdue per `12-Billing-Engine.md:7`); occupancy count views; login/ingest rate-limit backing (10/min/IP login, 5/min/token billing run, 60/min/service ingest per `10-API-Spec.md:11`).
  - Acceptance: API-RL-1 429 with no state change (`15-Testing-Plan.md:15`); U-STATE-1 boundary test (`15-Testing-Plan.md:11`).
  - Effort: [INFERRED] S.

### 1.2 B1-API - Hono routes by endpoint group [SOURCED]

Contract authority: `02-contracts/openapi.yaml` (human) + `zod-schemas` (runtime) per `10-API-Spec.md:3` and `02-Architecture.md:12`. Global rules for all groups: `/v1/` only, scalar string refs, integer centavos on wire, `Idempotency-Key` required on all writes, ErrorEnvelope always, per `10-API-Spec.md:7` and `10-API-Spec.md:45`.

- B1-API-01 - Auth + session + users group [SOURCED: `10-API-Spec.md:17`, `10-API-Spec.md:41`]
  - Endpoints: `POST /v1/auth/login`, `POST /v1/auth/logout`, `GET /v1/auth/me`, `POST /v1/auth/users`, `GET /v1/auth/users`.
  - Modules: DB server sessions + argon2id (t=3, m=64 MiB, p=2/4) per `02-Architecture.md:13`; RBAC landlord|admin with per-property predicate inside tx, tenant read-only own bills per `10-API-Spec.md:11`; Zod `auth.ts` (login, session, actor, createUser, user) per `10-API-Spec.md:41`; rate limit login 10/min/IP; 409 dup email, 409 last-admin on deactivate.
  - Acceptance: API-AUTH-3 cross-property/cross-tenant 403 probes, API-RL-1 login burst 429 (`15-Testing-Plan.md:15`); tenant statements-only nav (`14-Frontend-Plan.md:11`).
  - Effort: [INFERRED] M.
- B1-API-02 - Spaces CRUD + occupancy group (FR1) [SOURCED: `10-API-Spec.md:19`, `10-API-Spec.md:41`]
  - Endpoints: `POST /v1/properties`, `GET /v1/properties`, `GET/PATCH /v1/properties/{id}`, `POST /v1/properties/{id}/units`, `GET /v1/properties/{id}/units`, `GET/PATCH /v1/units/{unitCode}`, `POST /v1/units/{unitCode}/rooms`, `GET /v1/units/{unitCode}/rooms`, `GET/PATCH /v1/rooms/{roomCode}`, `POST /v1/rooms/{roomCode}/bed-spaces`, `GET /v1/rooms/{roomCode}/bed-spaces`, `GET/PATCH /v1/bed-spaces/{spaceCode}`, `GET /v1/occupancy?unitCode=&roomCode=`.
  - Rules: scope predicate on all; status-to-RESTRICTED disabled (inbox-only); delete soft-blocked when active stays exist (409 + count); capacity lower-bound vs active else 422; `GET/PATCH bed-spaces` 409 if AVAILABLE while RESTRICTED, clearance webhook-only (all per `10-API-Spec.md:19` and `14-Frontend-Plan.md:11`).
  - Zod: `spaces.ts` per `10-API-Spec.md:41`.
  - Acceptance: API-CAP-1/2/3, Q1a/Q1b (`15-Testing-Plan.md:15,19`).
  - Effort: [INFERRED] M.
- B1-API-03 - Tenancy group (FR2, append-only) [SOURCED: `10-API-Spec.md:21`, `10-API-Spec.md:41`]
  - Endpoints: `POST /v1/tenants`, `GET /v1/tenants`, `GET /v1/tenants/{id}`, `POST /v1/tenancies` (key required, exactly-one-level CHECK, 409 overlap/capacity/RESTRICTED, pre-check DORMCARE status), `GET /v1/tenancies`, `GET /v1/tenancies/{id}`, `POST /v1/tenancies/{id}/transfer` (one tx), `POST /v1/tenancies/{id}/close` (triggers outbox inspection row, worker POSTs, never holds tx across HTTP), `GET /v1/tenancies/{id}/history`.
  - Zod: `tenancy.ts` (assign superRefine one-level) per `10-API-Spec.md:41`.
  - Acceptance: API-CAP, API-OVL, API-TRF, API-RES-1 (assign 409 while RESTRICTED) in `15-Testing-Plan.md:15`; A4 gate in `15-Testing-Plan.md:27`.
  - Effort: [INFERRED] M.
- B1-API-04 - Billing runs + cycles + charges + allocations group (FR3/FR4) [SOURCED: `10-API-Spec.md:23`, `10-API-Spec.md:41`]
  - Endpoints: `POST /v1/billing/runs` (key required; UNIQUE(cycle,tenancy,item); lock cycle, snapshot, INSERT Bill+Items+Allocations+outbox, COMMIT once), `GET /v1/billing/runs`, `GET /v1/billing/runs/{id}`, `POST /v1/billing/cycles` (409 dup unitCode+yearMonth), `GET /v1/billing/cycles`, `POST /v1/utility-charges` (scope CHECK, fixed sum/pct validated), `GET /v1/utility-charges`, `GET /v1/utility-charges/{id}/allocations`.
  - Zod: `billing.ts` (charge superRefine room+fixed-sum) per `10-API-Spec.md:41`.
  - Acceptance: G2 golden byte-identical 1205 1100/1400/500 + 5550 trace + remainder cases (`17-Schedule-Risks.md:17`); A3 double-run zero rows + 200 DUPLICATE_IGNORED (`15-Testing-Plan.md:11,19`).
  - Effort: [INFERRED] L (largest API package; owns billing-core wiring, sec 1.4).
- B1-API-05 - Statements group (FR5, derived, tenant-scoped) [SOURCED: `10-API-Spec.md:25`, `10-API-Spec.md:41`]
  - Endpoints: `GET /v1/statements`, `GET /v1/statements/{id}` (rent + lines with ruleName/scope + prev + totalDue; status computed), `GET /v1/tenants/{id}/statements`.
  - Zod: `statement with prev/total` in `billing.ts` per `10-API-Spec.md:41`.
  - Acceptance: U-A2 4000+500+600+200+250+0 = 5550.00 with rule+snapshot per line (`15-Testing-Plan.md:11`); print parity (`14-Frontend-Plan.md:45`).
  - Effort: [INFERRED] S.
- B1-API-06 - Payments + bills group (FR3/FR6) [SOURCED: `10-API-Spec.md:27`, `10-API-Spec.md:41`]
  - Endpoints: `POST /v1/payments` (key required; txnRef UNIQUE 409; SELECT bill FOR UPDATE), `GET /v1/payments`, `GET /v1/bills/{id}`, `GET /v1/bills`.
  - Zod: `payments.ts` per `10-API-Spec.md:41`.
  - Acceptance: Q5 FOR UPDATE concurrency + reconcile 5550 paid balance 0 (`15-Testing-Plan.md:19`); API-CC-1 concurrent payments (`15-Testing-Plan.md:15`).
  - Effort: [INFERRED] S-M.
- B1-API-07 - History + reports + audit group (FR6) [SOURCED: `10-API-Spec.md:29`]
  - Endpoints: `GET /v1/history/occupancy|billing|payments`, `GET /v1/audit-log` (admin only).
  - Acceptance: Q4 history 2+ rows ordered move_in (`15-Testing-Plan.md:19`); audit cursor pagination, no edit affordances (`14-Frontend-Plan.md:11`).
  - Effort: [INFERRED] S. Cut candidate: history screen is the FIRST cut under time pressure (see sec 5).
- B1-API-08 - OUT to DORMCARE (inspection request + status check) [SOURCED: `10-API-Spec.md:31`]
  - Endpoints (called OUT, owned by RENTRACK worker): `POST {dormcareBase}/v1/inspection-requests` (HMAC `rentrack:inspection:request`; tenancyId/tenantId/unitCode/roomCode/spaceCode/expectedMoveOut/idempotencyKey; 201 inspectionId PENDING; outbox + worker retry); `GET {dormcareBase}/v1/spaces/{spaceCode}/status` (before each assign + nightly reconcile).
  - Acceptance: API-MO-1 201 + outbox row, same-key retry 200 (`15-Testing-Plan.md:15`).
  - Effort: [INFERRED] S-M. Depends on B3 stub (sec 3.1).
- B1-API-09 - IN from DORMCARE (verified charges, restrictions, clearances) [SOURCED: `10-API-Spec.md:33`]
  - Endpoints: `POST /v1/verified-charges` (scope `dormcare:charges:write`; tenant-caused only; 422 otherwise; one tx appends BillItem to final statement), `POST /v1/space-restrictions` (scope `rentrack:restriction:write`; RESTRICTED; stale 409), `POST /v1/space-clearances` (AVAILABLE 201; stale 409).
  - Rules: HMAC + scope + Idempotency-Key + eventId + seq; inbox PK dedup; retry 200 DUPLICATE_IGNORED; ordering (spaceRef, seq, occurredAt), last_seq per space (`10-API-Spec.md:45`).
  - Zod: `integration.ts` (inspectionRequest/Ack, verifiedCharge literal tenant-caused, restriction, clearance, statusResult, inboxEnvelope) per `10-API-Spec.md:41`.
  - Acceptance: API-MO-2 exactly one item + dup no-count-change; API-RES-1/2/3; API-IDEM-1/2; API-AUTH-1/2 in `15-Testing-Plan.md:15`; Q6 (`15-Testing-Plan.md:19`).
  - Effort: [INFERRED] M.
- B1-API-10 - Cross-cutting: HMAC verifier middleware, idempotency filter, outbox worker, rate limits, error envelope [SOURCED: `10-API-Spec.md:37,45`, `02-Architecture.md:30`, `12-Billing-Engine.md:39`]
  - Work: HMAC-SHA256 over timestamp + nonce + rawBody, 5-min skew, per-service secret, scope strings (`10-API-Spec.md:11`); same-key-same-body replay original / same-key-different-body 422 KEY_REUSE; outbox worker retries OUT same-key exponential backoff, never holds tx across HTTP; 429 RATE_LIMITED + Retry-After; ErrorEnvelope codes incl. CAPACITY_EXCEEDED, OVERLAP_REJECTED, SPACE_RESTRICTED, STALE_REJECTED, DUPLICATE_IGNORED (200), 422 rule field (`10-API-Spec.md:37`).
  - Acceptance: full 401/403/409/429 path suite green (`15-Testing-Plan.md:27` item 3).
  - Effort: [INFERRED] M.

### 1.3 B1-BILL - billing engine modules (TypeScript canonical) [SOURCED]

Source of record: `12-Billing-Engine.md` (all sections) + P3 exit gate `17-Schedule-Risks.md:17`.

- B1-BILL-01 - Money + state derivation module [SOURCED: `12-Billing-Engine.md:7`]
  - Integer centavos only, no float at any step; DB NUMERIC(12,2) conversion only at write/read; due/sum-derived states (paid if paid >= due; partial; unpaid; overdue); corrections by reversal/new row only.
  - Acceptance: U-STATE-1 incl. exact due-date boundary (`15-Testing-Plan.md:11`).
  - Effort: [INFERRED] S.
- B1-BILL-02 - Charge input + denominator snapshot module [SOURCED: `12-Billing-Engine.md:11`]
  - Inputs `charge_id, cycle_id, scope, room_id, total_c, method, params, rule_name, item_key`; denominator = active tenancies overlapping cycle, bed unrestricted; restricted excluded same as vacant.
  - Effort: [INFERRED] S.
- B1-BILL-03 - Five allocation methods module [SOURCED: `12-Billing-Engine.md:15`]
  - `included` (no items, 0.00 log line); `equal` (floor + remainder, N rows); `room` (same, M rows); `occupancy_day` (exact/total/days weights + inputs_snapshot); `fixed` amount (exact, SUM validated) and pct (basis points /10000 + snapshot).
  - Acceptance: U-A1, U-MID-1/2, U-FIX-1/2/3, U-SCOPE-1 (`15-Testing-Plan.md:11`).
  - Effort: [INFERRED] M.
- B1-BILL-04 - Largest Remainder + tiebreak canonical function [SOURCED: `12-Billing-Engine.md:20-25`]
  - Pseudocode at lines 20-25; tiebreak `tenancy_id ASC` byte-identical reruns; post-condition SUM(shares) = total_c else ROLLBACK whole batch (A6).
  - Acceptance: U-REM-1/2/3, U-TIE, U-ZVAR-1, Q2 (`15-Testing-Plan.md:11,19`); worked examples `12-Billing-Engine.md:55` (1205 split, 5550 statement, 1000/3, 1205/6).
  - Effort: [INFERRED] S (small code, heavy test weight).
- B1-BILL-05 - Vacancy / zero guard + scope-leak guards [SOURCED: `12-Billing-Engine.md:29-35`]
  - N==0/D==0: zero-amount vacancy-flag item, no allocations, CONTINUE, never divide, never batch-ROLLBACK; single-occupant room = full amount; DB CHECK scope enum + room-iff-room_id; allocation FKs + UQ; app asserts denominator scope before INSERT; mismatch aborts charge and rolls back batch.
  - Acceptance: U-VAC-1/2, U-SCOPE-1 (`15-Testing-Plan.md:11`).
  - Effort: [INFERRED] S.
- B1-BILL-06 - Run transaction boundary module [SOURCED: `12-Billing-Engine.md:39`, `02-Architecture.md:28`]
  - `BEGIN; SELECT cycle FOR UPDATE;` fast-path exit if billed; snapshot; in-memory compute; INSERT bill + items + allocations + outbox; zero-variance check per charge; `UPDATE cycle billed; COMMIT;` lock order cycle/bill/items/allocations/outbox; HTTP only from worker after COMMIT.
  - Acceptance: A3 double-run zero rows (`15-Testing-Plan.md:11` U-DUP-1/2, `15-Testing-Plan.md:19` Q3).
  - Effort: [INFERRED] M.
- B1-BILL-07 - Payment path + overdue/reminder job [SOURCED: `12-Billing-Engine.md:47,52`]
  - Payment: `SELECT bill FOR UPDATE`, recompute SUMs, INSERT payment (txnRef UQ), COMMIT; multi-payments per bill; carry-forward prev-balance line; overpayment credit forward. Reminder: read-only scan, per-(cycle,tenancy,date) outbox `event_id=hash(...) ON CONFLICT DO NOTHING` exactly-once-per-day; worker sends post-commit.
  - Acceptance: Q5 concurrency + reconcile; API-CC-1 (`15-Testing-Plan.md:15,19`).
  - Effort: [INFERRED] S-M.
- B1-BILL-08 - Edge table behaviors (transfer, restriction, late charge, double-run, overlap, over-capacity, fixed mismatch) [SOURCED: `12-Billing-Engine.md:59`]
  - Each row in the edge table is a build-and-test unit; restriction excludes bed from N/M/D with no retroactive rebill; late verified damage = individual-scope new item in original/final cycle via separate tx with inbox dedup.
  - Acceptance: full U-* + API-* matrix maps to `15-Testing-Plan.md:27` exit item 1 (A1-A6 green with named evidence).
  - Effort: [INFERRED] M (mostly test-writing).

### 1.4 B1-AUTH - auth modules (split out for review clarity) [SOURCED]

Stack lock: `02-Architecture.md:13` (DB server sessions + argon2id; HMAC-SHA256 + timestamp + nonce; scope strings mirror future OAuth2).

- B1-AUTH-01 - Human session auth: argon2id hashing/verify, session table + httpOnly `sid` cookie + CSRF header on mutation, login rate limit, one-time reset token, deactivate-not-delete with 409 last-admin [SOURCED: `02-Architecture.md:13`, `10-API-Spec.md:11,17`, `14-Frontend-Plan.md:11` (`/users` rules)].
- B1-AUTH-02 - RBAC + per-property predicate in every tx: landlord|admin scoped, tenant own-only, cross-tenant/cross-property 403 probes [SOURCED: `10-API-Spec.md:11`, `15-Testing-Plan.md:15` API-AUTH-3].
- B1-AUTH-03 - Service HMAC auth: canonical string timestamp+nonce+rawBody, 5-min skew, per-service secret, nonce store, scope check (`dormcare:charges:write`, `rentrack:restriction:write`, `rentrack:inspection:request`) [SOURCED: `10-API-Spec.md:11`, `02-Architecture.md:13`].
- Acceptance (all three): API-AUTH-1/2/3 green (`15-Testing-Plan.md:15`); P3 exit RBAC probe tenant-A-denied-B + landlord-owned-only (`17-Schedule-Risks.md:17`).
- Effort: [INFERRED] M total for the three.

### 1.5 B1-WEB - frontend pages (12 routes, frozen) [SOURCED]

Build contract: `14-Frontend-Plan.md:7` (Vite SPA static dist, React 18 TS strict, React Query v5 server-only, Zustand UI-only, Hook Form + Zod every mutating form, TanStack Table v8 every grid, Tailwind tokens frozen, `formatPHP` display only, OpenAPI-generated types, manual DTOs banned). File map: `14-Frontend-Plan.md:49`. Page list + purpose from `14-Frontend-Plan.md:11`; columns per view `14-Frontend-Plan.md:25`; validation catalog `14-Frontend-Plan.md:21`; API client `14-Frontend-Plan.md:33`; tokens `14-Frontend-Plan.md:37`; offline fixture `14-Frontend-Plan.md:41`; print `14-Frontend-Plan.md:45`; defense wiring `14-Frontend-Plan.md:53`.

- B1-WEB-01 - `/login` (public, rate-limited, role redirect; 429 cooldown no-retry; drives `['me']` nav) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] S.
- B1-WEB-02 - `/` Dashboard (occupancy %, collection %, overdue, restricted, pending inbox; Run 1/2 entry; seed banner; reconcile->24h warning) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] M.
- B1-WEB-03 - `/occupancy` grid (unit+room live counts 4/6-style, vacancy + RESTRICTED flags; A4 proof; 409/422 link-back with highlightSpace) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] M.
- B1-WEB-04 - `/spaces` Units/Rooms/Beds CRUD (status-to-RESTRICTED disabled inbox-only with note; delete soft-blocked 409 + count; capacity-vs-active drawer) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] M.
- B1-WEB-05 - `/tenancy` assign/transfer/close (overlap/capacity/restriction inline errors values-preserved; available-spaces >15min stale recheck badge; close triggers inspection default true) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] M.
- B1-WEB-06 - `/billing` run wizard (step 1 charges scope+method; step 2 run auto Idempotency-Key double-click safe; A1 split + A3 dupes-skipped + zero-variance badge) [SOURCED: `14-Frontend-Plan.md:11,17`]. Effort: [INFERRED] M-L.
- B1-WEB-07 - `/statements/:tenancyId/:cycleId` (+5550 trace 4000+500+600+200+250+0, rule expandable per line, verified-charge line with evidence ref, immutable, print button; SUM(lines)!=total dev-overlay mismatch) [SOURCED: `14-Frontend-Plan.md:7,11,17,45`]. Effort: [INFERRED] M.
- B1-WEB-08 - `/payments` (multi per bill, txn-ref UQ, derived states with color token; payments drawer paidAt/method/txnRef/amount/recordedBy) [SOURCED: `14-Frontend-Plan.md:11,25`]. Effort: [INFERRED] S.
- B1-WEB-09 - `/history` (occupancy/billing/payments append-only tabs, URL-synced filters, CSV export) [SOURCED: `14-Frontend-Plan.md:11,25`]. Effort: [INFERRED] S. CUT FIRST under time pressure (see sec 5).
- B1-WEB-10 - `/inbox` DORMCARE ops (outbox PENDING/SENT/ACKED, inbox APPLIED/DUPLICATE_IGNORED/STALE_REJECTED, eventId/seq/status, raw JSON toggle, admin-only reconcile trigger reusing original eventIds) [SOURCED: `14-Frontend-Plan.md:11,25`]. Effort: [INFERRED] M (needs B3 stub to demo).
- B1-WEB-11 - `/audit` (admin, cursor-paginated before/after diff, no edit affordances) [SOURCED: `14-Frontend-Plan.md:11,25`]. Effort: [INFERRED] S.
- B1-WEB-12 - `/users` (admin; role enum, landlord propertyScope required, tenant tenantId required, deactivate-not-delete, 409 last-admin, one-time reset token) [SOURCED: `14-Frontend-Plan.md:11`]. Effort: [INFERRED] S.
- B1-WEB-13 - Shared shells and libs (routes/guards RequireRole/RequireScope, tenant statements-only nav, components OccupancyGrid/StatementTrace/StatusBadge/Money/Code/Tables, lib/api.ts + queryKeys + formatPHP, schemas re-export no forks, store/ui.ts Zustand slices per `14-Frontend-Plan.md:29`, tokens.css + print.css, `public/fixture/` 1205-split.json + statement-5550.json, `bun test fixture-parity` CI) [SOURCED: `14-Frontend-Plan.md:25,29,33,37,41,49`]. Effort: [INFERRED] M.
- B1-WEB exit criteria [SOURCED: `17-Schedule-Risks.md:19`]: grid 1205 4/6 partial master vacancy zero over-cap rows; statement 5550 rule-per-line; tenant view no mutating controls; vite build static dist loads API-stubbed.

### 1.6 B1-SEED - seeds and fixtures [SOURCED]

- B1-SEED-01 - `seed_unit1205` (6 actives; staggered incl. mid-cycle; one prior balance; one transfer; golden 1205 split + 5550 statement) [SOURCED: `02-Architecture.md:23`, `17-Schedule-Risks.md:21`, `10-API-Spec.md:49`].
- B1-SEED-02 - `seed_demo_sec13` (4 units one cycle common+room AC; move-out pre-staged charge; restriction-then-clearance; moved tenant 2+ history rows; 5 configs per `17-Schedule-Risks.md:21`) [SOURCED: `02-Architecture.md:23`, `17-Schedule-Risks.md:21`].
- B1-SEED-03 - Golden fixture `1205-split.json` + statement-5550.json + `public/fixture/` offline bundle + `fixture-parity` CI check [SOURCED: `02-Architecture.md:20`, `10-API-Spec.md:49`, `14-Frontend-Plan.md:41`].
- Exit [SOURCED: `17-Schedule-Risks.md:21`]: empty -> migrate -> seed -> both demo states one command chain; rerun safe (idempotent or reset-first); second seed+billing zero dup bills; Demo sec-4 queries scripted green.
- Effort: [INFERRED] M total.

---

## 2. B2 - DORMCARE subsystem build (Group 5 owned)

Shape warning: Group 5 has NO planning docs equivalent to RENTRACK's 02/10/12/14/15/17 on file ("not found": only `Group-5-DORMCARE-Proposal.md` slide transcription and the joint concept exist). Every package below is therefore [INFERRED] in structure (mirrored from the B1 shape) and [SOURCED] only in the business need it serves. Each item ends with "needs Group 5 planning" where no source doc exists. Group 5 authors their side against the frozen contract per `MASTER-PLAN.md:290` (RK9) and `17-Schedule-Risks.md:31`.

Business needs sourced from the proposal (slide:line):
- Asset/condition records: `Proposal.md:45-47` (register room-specific + shared assets, unit/bedroom/common-area association, current + historical condition, repair/maintenance history never deleted).
- Damage workflow REPORTED > VERIFIED > FOR REPAIR > REPAIRED > CLOSED: `Proposal.md:57-59` (note: first stage labeled "(DORMCARE)" in the deck - known defect per `MASTER-PLAN.md:34`; joint concept `Concept.md:139` says REPORTED; Group 5 to confirm naming), report fields unit/room/asset/category/description/date/photo in `Proposal.md:67-71`.
- 4-way classification: `Proposal.md:79-84` (duplicate slides 6/7 - known defect per `MASTER-PLAN.md:34`).
- Move-in baseline vs move-out comparison + RENTRACK-triggered inspection + verified charge: `Proposal.md:109-119`.
- Recurring-maintenance rule 3+ in 6 months: `Proposal.md:129-137`.
- Preventive schedules + auto tasks + overdue: `Proposal.md:144-148`.
- 14 entities: `Proposal.md:154-170`.
- Scope inclusions: `Proposal.md:175-182` (roles, asset/condition, damage/inspection, repair/preventive, verified-charge integration, restriction/clearance, REST integration, dashboards/reports).

### 2.1 B2-DB - migrations and schema objects [INFERRED structure; needs Group 5 planning]

- B2-DB-01 - Reference tables (Property Reference, Unit/Room Reference, Issue Category, Damage Classification) [SOURCED need: `Proposal.md:154-170` rows 1-2, 10-11; `Concept.md:217-234`]. Work [INFERRED]: scalar string codes compatible with RENTRACK refs (unitCode, roomCode, spaceCode per `10-API-Spec.md:7`); one lookup table per value set (adopt `MASTER-PLAN.md:202` rule); seed the 4 classifications + standard issue categories. Needs Group 5 planning (no DDL, dictionary, or normalization doc exists).
- B2-DB-02 - Asset + condition record tables (Property Asset, Condition Record) [SOURCED need: `Proposal.md:45-47`, `Proposal.md:109-113`]. Work [INFERRED]: asset (unit/room/common-area FK, type, install date); condition_record append-only snapshots (asset, inspected_at, condition, photo ref, inspection link); move-in baseline flag. Needs Group 5 planning.
- B2-DB-03 - Damage report + inspection tables (Damage Report, Inspection) [SOURCED need: `Proposal.md:67-71`, `Proposal.md:109-119`]. Work [INFERRED]: report (unit/room/asset/category/description/date/photo, status enum 5-stage, tenancy scalar ref TEN-xxx, occupancy-period denormalization for shared-room attribution per `Proposal.md:119`); inspection (move-in/move-out type, checklist lines, baseline-vs-final comparison view). Needs Group 5 planning.
- B2-DB-04 - Repair + history tables (Repair, Repair History) [SOURCED need: `Proposal.md:47`, `Proposal.md:154-170`]. Work [INFERRED]: repair (report FK, action, cost centavos, repaired_at, repaired_by); repair history as append-only view or table (decision open - Group 5 to choose, record as ADR). Needs Group 5 planning.
- B2-DB-05 - Maintenance tables (Maintenance Schedule, Maintenance Task) [SOURCED need: `Proposal.md:144-148`]. Work [INFERRED]: schedule (asset, cron/interval, next-due); task (auto-generated, due, completed_at, overdue derived on read mirroring B1-BILL-01). Needs Group 5 planning.
- B2-DB-06 - Integration outbox/inbox (Verified Charge, Restriction/Clearance table + event ledger) [SOURCED need: `Proposal.md:117-118`, `Proposal.md:180-181`]. Work [INFERRED, mirror B1-DB-05]: outbox for verified-charges/restrictions/clearances; inbox for inspection-requests; event_id PK dedup; per-space seq; status enums. Needs Group 5 planning.
- B2-DB-07 - Audit + roles tables [SOURCED need: `Proposal.md:175` (landlord/admin accounts + RBAC)]. Work [INFERRED, mirror B1-DB-06/07]: app_user/roles, session table if same stack, audit_log append-only. Needs Group 5 planning.
- B2-DB acceptance [INFERRED]: migrations apply + reset-reapply clean on PG16; EXCLUDE-style guards where applicable (Group 5 to name them); seed produces the recurring-maintenance and preventive fixtures below. Effort: [INFERRED] L total (same order as B1-DB).

### 2.2 B2-API - route groups [INFERRED structure; needs Group 5 planning]

Contract constraint [SOURCED]: DORMCARE exposes `POST {dormcareBase}/v1/inspection-requests` receiver and `GET {dormcareBase}/v1/spaces/{spaceCode}/status`, and calls RENTRACK's three IN endpoints, per `10-API-Spec.md:31-33`. All HMAC/idempotency/ordering rules in `10-API-Spec.md:45` apply symmetrically. Endpoint paths below are [INFERRED] except the two named in the RENTRACK spec.

- B2-API-01 - Auth + users (landlord/admin roles, maintenance-staff role if Group 5 keeps it) [SOURCED need: `Proposal.md:175`]. [INFERRED] endpoints mirroring B1-API-01. Needs Group 5 planning. Effort: [INFERRED] S-M.
- B2-API-02 - Assets + condition records CRUD [SOURCED need: `Proposal.md:45-47`]. [INFERRED] `POST/GET/PATCH /v1/assets`, `/v1/assets/{id}/condition-records`, move-in checklist submit. Needs Group 5 planning. Effort: [INFERRED] M.
- B2-API-03 - Damage reports + workflow transitions [SOURCED need: `Proposal.md:57-71`]. [INFERRED] `POST /v1/damage-reports`, `POST /v1/damage-reports/{id}/verify`, `/assign-repair`, `/complete-repair`, `/close`, each transition one tx + audit; only VERIFIED + tenant-caused + costed reports may originate a Verified Charge. Needs Group 5 planning. Effort: [INFERRED] M.
- B2-API-04 - Classification endpoint (4-way set/override with reason) [SOURCED need: `Proposal.md:79-84`]. [INFERRED] `POST /v1/damage-reports/{id}/classify {classification, reason}`; non-tenant-caused classifications never emit charges (mirrors RENTRACK 422 rule `10-API-Spec.md:33`). Needs Group 5 planning. Effort: [INFERRED] S.
- B2-API-05 - Inspections (move-in baseline capture; move-out compare; RENTRACK-triggered intake) [SOURCED need: `Proposal.md:109-119`]. Endpoints [PARTLY SOURCED]: `POST /v1/inspection-requests` receiver + `GET /v1/spaces/{spaceCode}/status` are named in `10-API-Spec.md:31`; checklist compare + photo refs are [INFERRED]. Needs Group 5 planning for the compare logic. Effort: [INFERRED] M.
- B2-API-06 - Repairs (action + cost record) [SOURCED need: `Proposal.md:69-71`]. [INFERRED] `POST /v1/damage-reports/{id}/repairs {action, costCentavos}`; cost stored integer centavos mirroring `12-Billing-Engine.md:7`. Needs Group 5 planning. Effort: [INFERRED] S.
- B2-API-07 - Maintenance schedules + auto task generation + overdue scan [SOURCED need: `Proposal.md:144-148`]. [INFERRED] `POST/GET /v1/maintenance-schedules`, `GET /v1/maintenance-tasks?overdue=`, generator job (cron or worker). Needs Group 5 planning. Effort: [INFERRED] M.
- B2-API-08 - Recurring-maintenance detection job (3+ same asset+category in 6 months flag for review) [SOURCED need: `Proposal.md:129-137`]. [INFERRED] read-only scan + flag row, threshold configurable (Group 5 to confirm configurability). Needs Group 5 planning. Effort: [INFERRED] S.
- B2-API-09 - OUT to RENTRACK (verified-charges, restrictions, clearances with HMAC + eventId + seq) [SOURCED need: `Proposal.md:117-118`, `Proposal.md:180-181`; shapes in `10-API-Spec.md:33`]. [INFERRED] worker + retry same-key backoff mirroring B1-API-10. Needs Group 5 planning for the worker. Effort: [INFERRED] M.
- B2-API-10 - Dashboards + historical reports (asset history, repair log, overdue tasks, restriction states) [SOURCED need: `Proposal.md:182`]. [INFERRED] read endpoints + aggregation views. Needs Group 5 planning. Effort: [INFERRED] S. Cut candidate (mirror of B1 history cut, sec 5).

### 2.3 B2-WEB - frontend pages [INFERRED; needs Group 5 planning]

No DORMCARE frontend plan exists ("not found"). List below mirrors the B1-WEB 12-page shape onto the proposal scope `Proposal.md:175-182` and is fully [INFERRED]. Group 5 may collapse pages; page count is not prescribed.

- B2-WEB-01 - Login + role landing [INFERRED; needs Group 5 planning]. Effort: [INFERRED] S.
- B2-WEB-02 - Dashboard (open reports, pending verification, overdue tasks, restricted spaces) [INFERRED from `Proposal.md:182`; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-03 - Asset register grid (per unit/room/common area, condition badges, repair-count flags) [INFERRED from `Proposal.md:45-47`; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-04 - Condition record timeline per asset (baseline vs latest, photos) [INFERRED from `Proposal.md:47`; needs Group 5 planning]. Effort: [INFERRED] S.
- B2-WEB-05 - Damage report list + submit form (unit/room/asset/category/description/date/photo fields per `Proposal.md:67-71`) [SOURCED fields; page itself INFERRED; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-06 - Verification + classification queue (4-way set, verify action) [INFERRED from `Proposal.md:67-84`; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-07 - Inspection pages (move-in checklist; move-out compare baseline-vs-final; RENTRACK-requested queue) [INFERRED from `Proposal.md:109-119`; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-08 - Repair record page (action + cost, per-report) [INFERRED from `Proposal.md:69-71`; needs Group 5 planning]. Effort: [INFERRED] S.
- B2-WEB-09 - Maintenance schedules + tasks (calendar/list, overdue highlight, next-due) [INFERRED from `Proposal.md:144-148`; needs Group 5 planning]. Effort: [INFERRED] M.
- B2-WEB-10 - Verified-charge outbox (sent/acked states, evidence refs, retry) [INFERRED mirror of B1-WEB-10; needs Group 5 planning]. Effort: [INFERRED] S-M.
- B2-WEB-11 - Restriction/clearance control (restricted list, restrict/clear actions, seq display) [INFERRED from `Proposal.md:180`; needs Group 5 planning]. Effort: [INFERRED] S.
- B2-WEB-12 - Reports/history (repair history per asset, recurring-maintenance flags, CSV export) [INFERRED from `Proposal.md:129-137`, `Proposal.md:182`; needs Group 5 planning]. Effort: [INFERRED] S. Cut candidate (sec 5).

### 2.4 B2-SEED - seeds and fixtures [INFERRED; needs Group 5 planning]

- B2-SEED-01 - Asset/condition fixture (sample unit with rooms/common areas, assets per room, move-in baselines with photos refs) [INFERRED from `Proposal.md:109-113`; needs Group 5 planning]. Effort: [INFERRED] S-M.
- B2-SEED-02 - Damage/inspection/repair flow fixture (one REPORTED > VERIFIED > FOR REPAIR > REPAIRED > CLOSED chain; one tenant-caused costed case matching the RENTRACK run-2 pre-staged charge in `17-Schedule-Risks.md:21`) [INFERRED; needs Group 5 planning]. Effort: [INFERRED] S.
- B2-SEED-03 - Recurring + preventive fixtures (asset with 3 reports same category in 6 months; overdue schedule + task) [INFERRED from `Proposal.md:129-148`; needs Group 5 planning]. Effort: [INFERRED] S.

---

## 3. B3 - integration workstream

Sources: `10-API-Spec.md:31-33,45` (shapes + idempotency/ordering), `02-Architecture.md:28-30` (flows, tx boundaries), `17-Schedule-Risks.md:31` (stub + live-switch criterion), `15-Testing-Plan.md:15` (MO/RES/IDEM/AUTH probes), `MASTER-PLAN.md:107-110` (C3/C4), `MASTER-PLAN.md:148` (B3 definition), `Concept.md:186-200` (move-out + restriction examples).

### 3.1 B3-STUB - stub integration [SOURCED]

Per `17-Schedule-Risks.md:31`: "frozen 05-API shapes need no wait; DORMCARE stub test-double under 03-api (small Hono app signing HMAC, emitting charge/restriction/clearance with eventId/seq, accepting inspection requests); seeds pre-stage run-2 events per Demo-Plan so demo never stalls".

- B3-STUB-01 - Build the stub app (small Hono app; signs HMAC with test secret; accepts inspection-requests; emits verified-charge + restriction + clearance with eventId/seq; serves space-status) [SOURCED: `17-Schedule-Risks.md:31`]. Effort: [INFERRED] S-M.
- B3-STUB-02 - Pre-stage run-2 events in seeds (move-out charge on final statement; restriction then clearance) [SOURCED: `17-Schedule-Risks.md:21`, `17-Schedule-Risks.md:31`]. Effort: [INFERRED] S.
- B3-STUB-03 - Env-only switch plumbing (base URL + secret from env; stub vs live selected by env, no code change) [SOURCED: `17-Schedule-Risks.md:31` ("live switch env-only")]. Effort: [INFERRED] S.

### 3.2 B3-CT - contract tests [SOURCED]

- B3-CT-01 - Outbound tests: close tenancy creates outbox inspection row; worker POST succeeds; same-key retry 200 DUPLICATE_IGNORED same id [SOURCED: `15-Testing-Plan.md:15` API-MO-1]. Effort: [INFERRED] S.
- B3-CT-02 - Inbound charge tests: verified-charge appends exactly one item to final statement + audit row + balance up; dup eventId 200 still one item; bad tenancyId/inspectionId 4xx zero rows + zero audit; 422 non-chargeable classification or amount<=0 [SOURCED: `15-Testing-Plan.md:15` API-MO-2/3; `10-API-Spec.md:33`]. Effort: [INFERRED] S-M.
- B3-CT-03 - Restriction/clearance state tests: restriction > RESTRICTED + audit then assign 409; clearance > AVAILABLE + audit then assign 201; stale seq/occurredAt post-clearance 409 STALE_REJECTED stays AVAILABLE no flip [SOURCED: `15-Testing-Plan.md:15` API-RES-1/2/3]. Effort: [INFERRED] S.
- B3-CT-04 - Idempotency + ordering + auth + rate-limit tests: replay eventId 200 original body bill/balance unchanged; seq<=stored or older occurredAt 409, last_seq never backward; missing/wrong HMAC 401; skew>5min 401; wrong scope 403; ingest burst 429 no state change [SOURCED: `15-Testing-Plan.md:15` API-IDEM-1/2, API-AUTH-1/2, API-RL-1]. Effort: [INFERRED] S-M.
- B3-CT-05 - SQL acceptance Q3 + Q6 on the integrated data (dup groups zero rows; exactly-one charge item; RESTRICT-then-CLEAR order) [SOURCED: `15-Testing-Plan.md:19`]. Effort: [INFERRED] S.
- B3-CT-06 - Zod/OpenAPI drift check (CI fails on drift; Zod accepts golden, rejects bad-scope sample; 401/409-STALE/200-DUPLICATE in YAML) [SOURCED: `10-API-Spec.md:41`, `17-Schedule-Risks.md:15`]. Effort: [INFERRED] S.

### 3.3 B3-LIVE - live switch (5-item checklist) [SOURCED]

Criterion per `17-Schedule-Risks.md:31`: "their service accepts our inspection + our verifier accepts 3 sample events". Checklist items below combine that line with `MASTER-PLAN.md:148` (signed YAML, 3 staging events, replay/stale checks, reconcile, rollback) and `15-Testing-Plan.md:23` (M-1 pre-flight: sync HMAC clocks).

- B3-LIVE-01 - Signed contract YAML exchanged and countersigned (frozen types acknowledged by both subgroups). Effort: [INFERRED] S.
- B3-LIVE-02 - 3 staging events accepted end to end (1 verified-charge + 1 restriction + 1 clearance, real service to real service). Effort: [INFERRED] S.
- B3-LIVE-03 - Replay + stale checks pass against live (duplicate eventId returns original; old seq rejected 409). Effort: [INFERRED] S.
- B3-LIVE-04 - Reconcile job run (`GET spaces/{spaceCode}/status` before assign + nightly; dashboard lastReconcileAt; >24h warning per `14-Frontend-Plan.md:11,17`) with zero unexplained diffs. Effort: [INFERRED] S.
- B3-LIVE-05 - Rollback rehearsed (env flip back to stub; documented, no code change; never shared DB / schema imports / cross-repo server imports per `17-Schedule-Risks.md:31`). Effort: [INFERRED] S.
- Live-switch rule: never shared DB, never cross-import schemas or servers [SOURCED: `17-Schedule-Risks.md:31`, `02-Architecture.md:34`].

---

## 4. Dependency graph between workstreams

Legend: A -> B means B is blocked until A lands. Intra-B1 follows `17-Schedule-Risks.md:11-24` phase order P0 > P1 > P2 > P3 > P4 > P5 > P6.

- B1-DB-01 > B1-DB-02 > B1-DB-03 > B1-DB-04 > B1-DB-05 > B1-DB-06 (migration order) [SOURCED: `02-Architecture.md:19`, `17-Schedule-Risks.md:13`].
- B1-DB (all) > B1-API-04 (billing routes) and B1-BILL-06 (run tx): engine coded against frozen schema [SOURCED: `17-Schedule-Risks.md:17` P3 reviewer flow; `15-Testing-Plan.md:7` names freeze rule].
- Contract freeze (B1-API Zod + openapi.yaml, P2 exit `17-Schedule-Risks.md:15`) > B1-API-03/04/08/09 and > B2-API-05/09 and > B3-STUB-01: stub built to frozen shapes, needs no Group 5 wait [SOURCED: `17-Schedule-Risks.md:15,31`].
- B1-BILL-04 (remainder) > B1-API-04 > B1-SEED-01 (golden fixture asserts engine output) [SOURCED: `17-Schedule-Risks.md:17` G2 golden; `10-API-Spec.md:49`].
- B1-API (all groups) > B1-WEB (all pages): frontend imports contract Zod + generated API types, manual DTOs banned [SOURCED: `14-Frontend-Plan.md:7`].
- B1-SEED-01/02 > B1-WEB demo pages + B3-CT (tests run on seeded states) [SOURCED: `17-Schedule-Risks.md:21`].
- B2-DB > B2-API > B2-WEB > B2-SEED [INFERRED order, mirrors B1; needs Group 5 planning to confirm].
- B1-API-08/09 + B2-API-05/09 > B3-CT (contract tests need both sides or the stub) [SOURCED: `15-Testing-Plan.md:15` header "DORMCARE stub signs HMAC via same verifier middleware"].
- B3-STUB-01 > B3-CT-01..06 > B3-LIVE-01..05 (stub first, live last) [SOURCED: `17-Schedule-Risks.md:31`].
- B3-LIVE-02 (3 staging events) is the merge gate unblock for the joint demo rehearsal M-2/M-3 [SOURCED: `15-Testing-Plan.md:23`].
- Cross-critical path (shortest demo-capable chain): B1-DB-01..04 > contract freeze > B1-BILL-03/04/06 > B1-API-04/08/09 > B3-STUB-01 > B3-CT-01..03 > B1-SEED-01 > B1-WEB-03/06/07 > rehearsal M-2 [INFERRED synthesis from the sourced edges above].
- Blocked-if-late branches (do not hold the critical path; stub covers): B2 full build, B1-WEB-09 history, B2-WEB-12 reports [SOURCED stub rationale: `17-Schedule-Risks.md:31`].

Critical-path note: the stub exists precisely so B2 slippage never blocks B1 demo or B3 tests [SOURCED: `17-Schedule-Risks.md:31`; risk RK9 `MASTER-PLAN.md:289`].

---

## 5. Gate mapping (G0-G5) and cut list

### 5.1 Gate mapping

RENTRACK gates G0-G4 from `17-Schedule-Risks.md:23` ("G0 merge-confirm unblocks scaffold; G1 contract freeze pre-API-merge; G2 billing golden; G3 data freeze post-seeds; G4 demo freeze D11"); merged gates G0-G5 from `MASTER-PLAN.md:229-260` (G0 re-presentation; G1 scope+schema freeze; G2 contracts frozen; G3 integration proven; G4 demo freeze; G5 submission). Mapping:

- G0 (merge-confirm / Oct 3 re-presentation): B1-DB none (scaffold unbuilt until confirm per `17-Schedule-Risks.md:31`); paper + fixtures only; B3-STUB design only.
- G1 (contract freeze pre-API-merge / scope+schema freeze): B1-DB-01..06 landed; B1-API contract YAML + Zod + event catalog + golden fixture landed (`17-Schedule-Risks.md:15`); B2 entity list + damage flow confirmed by Group 5 (open item OQ-F `MASTER-PLAN.md:311`).
- G2 (billing golden / contracts frozen): B1-BILL-01..08 + B1-API-04 green on byte-identical gate (`17-Schedule-Risks.md:17`); B1-SEED-01 golden; B3-STUB-01 running; B2-API-09 shapes acknowledged.
- G3 (data freeze post-seeds / integration proven): B1-SEED-01/02 + B2-SEED-01/02 landed; schema change = new migration + full rerun (`17-Schedule-Risks.md:23`); B3-CT-01..06 green; B3-LIVE-01..05 done or stub-certified for demo.
- G4 (demo freeze D11 / demo freeze): B1-WEB-01..12 built; rehearsals M-1..M-7 (`15-Testing-Plan.md:23`); demo-critical fixes only post-freeze (`17-Schedule-Risks.md:23`); exit criteria 1-8 (`15-Testing-Plan.md:27-28`).
- G5 (submission - merged plan only, no RENTRACK equivalent): B1+B2+B3 evidence pack + user manual + defense deck; owned by other blueprint files, listed here only so work packages trace to the final gate.

### 5.2 Cut list priority (tight time: cut scope, never gates)

- Rule [SOURCED: `17-Schedule-Risks.md:3`]: "Tight time: cut P4 scope first (drop history screen), never P1/P3 gates." Companion rule [SOURCED: `MASTER-PLAN.md:261`]: "Cut scope (not tests) if tight."
- Cut order (first to last):
  1. B1-WEB-09 `/history` + B1-API-07 history endpoints (CSV export, non-demo tabs) [SOURCED: `17-Schedule-Risks.md:3` names the history screen explicitly].
  2. B2-WEB-12 reports/history + B2-API-10 dashboards (non-demo aggregates) [INFERRED mirror; needs Group 5 planning to confirm].
  3. B1-WEB-11 `/audit` UI (keep the API + log; drop the browse page if needed) [INFERRED; audit log itself is must-survive per `MASTER-PLAN.md:32` so only the page is cuttable].
  4. B1-WEB-12 `/users` self-service extras (keep admin create/deactivate; cut reset-token UX if needed) [INFERRED].
  5. B2 preventive extras (auto-task calendar views; keep schedule + task tables and the generator) [INFERRED from `Proposal.md:144-148`; needs Group 5 planning].
  6. NEVER cut: B1-DB constraints, billing-core remainder/variance guards, idempotency/ordering, HMAC auth, A1-A6 evidence, Q1-Q6 SQL, two consecutive full rehearsals [SOURCED: `15-Testing-Plan.md:27-28` exit items; `17-Schedule-Risks.md:17` G2 gate].
- Post-freeze change rule [SOURCED: `15-Testing-Plan.md:27-28` item 7]: any post-freeze change invalidates exit items 1-5; full re-run before the tag moves.

---

## 6. Ownership pairs (from 17, extended to B2/B3)

Sourced core [SOURCED: `17-Schedule-Risks.md:7,27`]: one writer per folder (01-db/ + 05-seeds/ Alferez; 02-contracts/ Ortiz; 03-api/ Patanao; 04-web/ Paulo; no two writers in one folder at once); Pair A Alferez<->Patanao (data+money: A3/A4/A6 probes, not code reads); Pair B Ortiz<->Paulo (contract+UI: golden fixture through web); final gate full-team P6 rehearsal, each answers Q and A for a module they did not own.

Extension to the merged team [INFERRED assignments; needs Group 5 planning to confirm names and pairs]:

- B1-DB + B1-SEED: Alferez owns, Patanao reviews (Pair A) [SOURCED: `17-Schedule-Risks.md:27`].
- B1-API + B1-BILL + B1-AUTH: Patanao owns, Alferez reviews (Pair A) [SOURCED: `17-Schedule-Risks.md:27`].
- B1 contracts (YAML/Zod/events) + B3-STUB + B3-CT + B3-LIVE: Ortiz owns, Paulo reviews (Pair B); Ortiz also Group 5 liaison [SOURCED: `17-Schedule-Risks.md:27` plus liaison role `17-Schedule-Risks.md:35` risk 1/4 owner Ortiz].
- B1-WEB + offline dist + fixture-parity CI: Paulo owns, Ortiz reviews (Pair B) [SOURCED: `17-Schedule-Risks.md:27`].
- B2-DB + B2-API + B2-WEB + B2-SEED: Group 5 owns (Espina, Gonzaga, Jalandoni, Manglicmot per `Proposal.md:8-12`); internal pair split and folder assignments [INFERRED; needs Group 5 planning - no Group 5 ownership doc exists].
- B3-LIVE countersignature: one owner per side (RENTRACK: Ortiz; DORMCARE: [INFERRED; needs Group 5 planning]) with cross-subgroup reviewer on integration code per `MASTER-PLAN.md:222` (PR needs 1 reviewer minimum, cross-subgroup for integration code).
- Handoff rule carries over: no two writers in one folder at once; OneDrive locks cited in `17-Schedule-Risks.md:7` apply until the git repo replaces them as the home (D1 decision `MASTER-PLAN.md:48`).

---

## 7. Acceptance checks per package (trace to A1-A6 and Q1-Q6)

Full matrices live in `15-Testing-Plan.md:11,15,19,27-28`. This table maps each package to its check IDs so no package ships untested.

- B1-DB-01/02/03: API-CAP-1/2/3, API-OVL-1/2, API-TRF-1/2; Q1a exact, Q1b zero rows, Q4a/Q4b [SOURCED: `15-Testing-Plan.md:15,19`].
- B1-DB-04 + B1-BILL-03/04/05/06: U-A1, U-REM-1/2/3, U-TIE, U-VAC-1/2, U-MID-1/2, U-FIX-1/2/3, U-ZVAR-1, U-SCOPE-1; Q2 zero rows [SOURCED: `15-Testing-Plan.md:11,19`].
- B1-BILL-01/07 + B1-API-06: U-STATE-1, API-CC-1; Q5 exact reconcile [SOURCED: `15-Testing-Plan.md:11,15,19`].
- B1-API-01 + B1-AUTH-01/02/03: API-AUTH-1/2/3, API-RL-1 [SOURCED: `15-Testing-Plan.md:15`].
- B1-API-02/03: API-CAP, API-OVL, API-TRF, API-RES-1 (assign 409) [SOURCED: `15-Testing-Plan.md:15`].
- B1-API-04: U-DUP-1/2, Q3 zero rows (A3) [SOURCED: `15-Testing-Plan.md:11,19`].
- B1-API-05 + B1-WEB-07: U-A2 (5550), print parity, MISMATCH guard [SOURCED: `15-Testing-Plan.md:11`, `14-Frontend-Plan.md:45`].
- B1-API-08/09 + B3: API-MO-1/2/3, API-RES-1/2/3, API-IDEM-1/2; Q6 [SOURCED: `15-Testing-Plan.md:15,19`].
- B1-WEB-01..12: P4 exit (`17-Schedule-Risks.md:19`) + defense wiring A1-A6 (`14-Frontend-Plan.md:53`) + rehearsal M-2/M-3 (`15-Testing-Plan.md:23`).
- B1-SEED: P5 exit (`17-Schedule-Risks.md:21`); M-5 reset rule (snapshot restore or seed rerun only, never hand-edit money) [SOURCED: `15-Testing-Plan.md:23`].
- B2 packages: acceptance set [INFERRED; needs Group 5 planning]. Minimum mirrored bar proposed: unit tests for the 3-in-6-months rule and preventive generator; API tests for workflow transitions + classification gating (non-chargeable never emits); SQL checks for append-only condition/repair history; one rehearsal fixture completing the joint demo sec 13 flow (`Concept.md:278`). Group 5 to adopt or replace.
- B3: B3-CT-01..06 + B3-LIVE-01..05 (sec 3); gate G3 "integration proven" (`MASTER-PLAN.md:254`).
- Global exit: `15-Testing-Plan.md:27-28` items 1-8 (A1-A6 green with named evidence; vitest green; API suite green incl. 401/403/409/429; Q1b/Q2/Q3/Q4b zero rows + Q1a/Q4a/Q5/Q6 exact; two consecutive full demos no manual fixes; zero open S1/S2; evidence pack in one folder).

---

## 8. Open items this WBS does not resolve

- OQ-F: DORMCARE-side planning docs authorship and template [SOURCED: `MASTER-PLAN.md:311`]. Every B2 item flagged above is the input to that answer.
- Workflow stage name: "(DORMCARE)" vs "REPORTED" (`Proposal.md:57-65` vs `Concept.md:139`; defect logged `MASTER-PLAN.md:34`). Blocks B2-API-03 status enum.
- Slide 6/7 duplication (`Proposal.md:75-103`; defect `MASTER-PLAN.md:34`). Blocks nothing; cleanup before Oct 3 deck.
- "Pre-move-in damages into DORMCARE's contract" reading (tenancy-object vs integration-contract) [SOURCED: `MASTER-PLAN.md:22-24`]. Blocks B2-DB-02 baseline linkage design.
- Entity trim target and candidates (no count given) [SOURCED: `MASTER-PLAN.md:22,53`]. May renumber B1-DB/B2-DB packages once decided.
- Course deadline + rubric (D6) [SOURCED: `MASTER-PLAN.md:289` RK10]. Effort calibration above is sessions-based until a date exists.
- B2 stack lock: no Group 5 stack decision on file ("not found"). Assumed mirror of B1 (Bun/TS/Hono/PG16/Drizzle) for the estimates; Group 5 to confirm or replace.
- Repair History table vs view (B2-DB-04) and recurring-rule configurability (B2-API-08): Group 5 decisions, record as ADRs.

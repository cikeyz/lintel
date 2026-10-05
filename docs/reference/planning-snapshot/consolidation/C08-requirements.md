# C08 - Requirements v2 for the Fused App (Lintel) - Consolidation

Status: DRAFT v0.1, 2026-10-03. Writer: consolidation swarm, requirements agent (C08). Updated 2026-10-03 (RV2 M-5): the sec 6 candidate name row is closed as LOCKED 2026-10-02 Option B (brand + module alias, per C07 K-04 CLOSED and `C03:77`); no name ADR is pending. Write scope this pass: this file only, edited in place so no cited line numbers shift.
Scope: requirements spec deltas for ONE fused software, working name `Lintel`, single app, single database, single UI [given by the consolidation brief; the name does not appear in any V2 file, checked by grep].
Supersedes: Branch-A planning under `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` and `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/` is superseded input. In particular, the V2 recommendation of Option A (umbrella brand over two apps, `03FUSE:239-249`) is not the execution direction; the fused single-app shape follows `03FUSE:115-121` (Option B definition) and `06BRIEF:341-354` (Scenario B branch note), now directed by the consolidation brief [INF].
Write scope: this file only. Every other file was read-only.
Authority: claims cite `path:line`; reasoning not stated by a source is marked `[INF]`; unfrozen items are marked `[CANDIDATE]`. No em dashes, ASCII only.
Corpus note: the brief named `DBMS-MERGED-PROJECT-BLUEPRINT-V2\04-wp-requirements.md`; no such file exists in the V2 folder. The file lives at `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` and is cited as `04SPEC` (see verification log, section 7).

## 0. Source key and markers

| Short | Path |
|---|---|
| `08` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/08-business-rules.md` |
| `09` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` |
| `04SPEC` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` |
| `14NFR` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/14-nfr-spec.md` |
| `V2REV` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/V2-agentic-review.md` |
| `03FUSE` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| `06BRIEF` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/06-fused-product-brief.md` |
| `01PRD` | `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` |
| `09DD` | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| `13AUTH` | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| `15QA` | `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` |
| `02ARCH` | `DBMS/Project/01-RENTRACK-Group4/02-Architecture.md` |
| `16OPS` | `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` |

Markers: `[INF]` planning inference; `[CANDIDATE]` unfrozen, freeze at G1 unless noted; `[RETIRED]` removed by fusion; `[REMAP]` same intent, internal mechanism; `[GAP]` strict candidate with no 09 invariant row.

Frozen assets this file must not disturb (per `06BRIEF:360-362`): A1-A6 exactness and test anchors, the DORMCARE workflow vocabulary REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED, the 4-way classification, allocation 3 scopes x 5 methods, integer-centavo money with Largest Remainder and tenancy_id ASC tiebreak, append-only history plus audit.

---

## 1. Requirement-set deltas (fused single app)

### 1.1 What fusion changes in the requirement set

Under the fused shape: one application, one PostgreSQL database, one UI, one role/session model; former RENTRACK and DORMCARE entities join with real FKs in one schema (`03FUSE:119`). The REST boundary, HMAC service auth, inbox/outbox across systems, seq ordering, stub double, and reconcile job are deleted or reduced to in-process calls (`03FUSE:120`, `06BRIEF:343`). Every A1-A6 acceptance is preserved exactly (section 1.4).

Consequences for requirement text [INF]:
- FR-007 stops being a cross-system umbrella and becomes the internal move-out flow umbrella.
- FR-020..FR-023 stop being inbound/outbound events and become internal flow steps.
- FR-024 (guards) loses its service-auth subjects; user-facing idempotency survives as NFR-IDEM-002.
- FR-008 loses the service-auth clause; RBAC becomes single-app internal authorization.
- NFR-INT family retires as a cross-system quality; its error semantics survive as internal API requirements [CANDIDATE].

### 1.2 Removed requirements (no internal equivalent retained)

| Removed item | Original content | Evidence | Disposition |
|---|---|---|---|
| FR-024 service-auth half | HMAC-SHA256 canonical string, 5-minute skew, nonce replay store, per-service kid rotation (2-slot), service scope map, cross-scope 403 tests | `04SPEC:116`; `05-API` via `08:137-139,145,147`; NFR-SEC-004 `14NFR:130`; BR-INT-06/07/08/14/16 `08:137-139,145,147` | [RETIRED]. No service principals exist in one app. KEEP: API Idempotency-Key for user mutations (NFR-IDEM-002, `14NFR:75`). |
| Cross-system dedup/ordering | inbox(event_id) PK, stored-result replay, last_seq monotonic per space, stale 409, occurredAt comparison | `04SPEC:116`; BR-INT-09/10/13/15 `08:140-141,144,146`; NFR-INT-002 `14NFR:188` | [RETIRED]. In one DB a duplicate insert is prevented by UQ/PK and a stale write is excluded by row locks; no event ids or seq columns [INF]. Remap notes in 1.3. |
| Reconcile job | GET DORMCARE space status before assignment and nightly | `04SPEC:116`; BR-INT-12 `08:143`; NFR-INT-003 clause `14NFR:189` | [RETIRED]. No peer registry to drift from; the single DB is the source of truth [INF]. |
| Stub and live switch | DORMCARE stub with pre-staged events, live-switch checklist, sync-failure escalation | `14NFR:106`; `04SPEC` 2.1 contract artifacts; `03FUSE:133` | [RETIRED]. Demo no longer depends on a peer (`14NFR:106` is rewritten in section 4). |
| Outbound signing | Inspection requests signed by RENTRACK credential, verified on DORMCARE side | BR-INT-17 `08:148` | [RETIRED]. |
| Service principal role | `service DORMCARE` as an actor with scoped writes | BR-AUTH-01 `08:217`; `06BRIEF:179` | [RETIRED] as a principal; the in-process worker stays (`08:217`). |
| OAuth2-for-services target | HMAC to OAuth2 migration with unchanged scope strings | BR-AUTH-22 `08:238`; `13AUTH:43` | [RETIRED] service clause; DB sessions + argon2id clause stays policy. |
| Nonce store | service_nonce PK(service_id, nonce), prune now-10min, REPLAY_DETECTED | BR-AUTH-23 `08:239` | [RETIRED]. |
| NFR-SEC-004 | Service auth HMAC register row | `14NFR:130` | [RETIRED]. |
| NFR-SEC-005 inbound row | inbound service 120/min; nonce/session cleanup coupling | `14NFR:131` | [RETIRED]; user-route limits kept (section 4.3). |
| NFR-INT-001..004 | Frozen cross-system contract, ordering, delivery, error semantics | `14NFR:187-190` | [RETIRED] as cross-system rows; replacements in section 4.4. |
| NFR-AVAIL-005 peer clause | "never blocks on the peer or the network"; DORMCARE stub; worker stopped during scripted runs | `14NFR:106` | [RETIRED] peer clause; notification delivery row lives in NFR-TX-002. |
| Tests API-AUTH-1, API-AUTH-2, API-IDEM-1, API-IDEM-2, API-RES-3 | HMAC 401s, scope 403s, eventId replay, seq stale | `15QA:15` | [RETIRED]. KEEP: API-AUTH-3, API-RL-1, API-MO-1..3 (internal semantics), API-RES-1/2, Q6 (`15QA:15,19`). |
| Q3 inbox groups | dup groups on inbox event_id | `15QA:19` Q3 | [RETIRED] inbox group only; bill_item and allocation groups stay. |

### 1.3 Remapped to internal equivalents

| Item | Original (cross-system) | Fused internal equivalent | Evidence |
|---|---|---|---|
| Move-out inspection | FR-020 POST /v1/inspection-requests; trigger tenancy ending; returns inspectionId PENDING | Tenancy close inserts an Inspection row in the same tx (trigger rule); status PENDING -> comparison workflow. `expectedMoveOut` payload field is replaced by the tenancy row's dates (conflict C1 still open, `08:245`). | `04SPEC:112`; BR-INSP-01 `08:183`; `03FUSE:143` |
| Verified charge | FR-021 POST /v1/verified-charges appends exactly one Bill Item to the final statement; tenant-caused only | Internal verification gate writes a VerifiedCharge row and exactly one BillItem (`damage:<inspectionId>`, `09DD:73`) in the same tx. Provenance becomes real FKs (inspection, tenancy) plus verified_by / verified_at / evidence ids columns. | `04SPEC:113`; BR-INT-04 `08:135`; BR-DMG-10 `08:174`; `03FUSE:141-143` [INF for FK shape] |
| Space restriction / clearance | FR-022 / FR-023 POST routes flip RESTRICTED / AVAILABLE | Maintenance workflow actions update room/bed_space restriction fields in the same tx as history + audit; assignment joins the restriction state. | `04SPEC:114-115`; BR-INT-05 `08:136`; BR-RES-07 `08:211` |
| eventId idempotency | inbox(event_id) PK, DUPLICATE_IGNORED replay | Mutation-level idempotency: UQ bill/bill_item/allocation/payment-ref and state guards; user-facing API keeps Idempotency-Key semantics (same key + same body replays, same key + different body 422 KEY_REUSE). | `14NFR:75-76`; BR-BILL-05 `08:70`; `03FUSE:120` [INF] |
| Seq ordering / stale | space_seq compare-and-set; 409 STALE_REJECTED | `SELECT ... FOR UPDATE` on the space row serializes restriction/clearance and assignment; last-writer-wins is impossible because each mutation is one tx with audit. The seq/stale concepts retire. | BR-RES-04 `08:208`; `14NFR:92`; `03FUSE:156` [INF] |
| Outbox worker | cross-system sends after COMMIT | Retained for notifications only (overdue reminders, alert log) if FR-025 stays in scope; no cross-system event delivery. | BR-BILL-16 `08:81`; BR-INT-18 `08:149`; `14NFR:189` |
| RENTRACK FR-007 | Integration umbrella (send request, ingest charge, apply restriction) | Internal move-out flow umbrella across M1/M2: inspection -> comparison -> verified charge -> final statement -> restriction -> clearance. Same observable outcomes as A5. | `04SPEC:92`; A5 `01PRD:52` |

### 1.4 A1-A6 preservation (exact)

Acceptance text quoted from `01PRD:48-53`, first formatted line is the label. Test anchors from `15QA:29`. No fused change alters the numbers, labels, or expected evidence.

| Acceptance (exact) | Fused requirement anchor | Test anchors (unchanged) | Preserved |
|---|---|---|---|
| A1 Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500. | FR-004, FR-005 | U-A1 + Q1a | Yes, numbers untouched. |
| A2 Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line. | FR-005 (+ FR-003) | U-A2 | Yes. |
| A3 Double billing run yields zero dupes. | FR-003, FR-006 | U-DUP-1 + Q3 | Yes (inbox group of Q3 retired, bill/allocation groups unchanged). |
| A4 Over-capacity insert rejected; overlapping bed stay rejected. | FR-001, FR-002 | CAP-1 + OVL-1 + Q1b | Yes. |
| A5 Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it. | FR-007, FR-012, FR-018, FR-019, FR-020..FR-023 (fused remap) | MO-1/2 + RES-1/2 + Q6 | Observable outcomes preserved. The phrase "request sent" now reads "inspection row created in-app" (`03FUSE:120`, `03FUSE:143`); the label A5 and its anchors are unchanged. [INF] |
| A6 SUM(allocations) = charge total for every charge, zero rows mismatch. | FR-004 | U-ZVAR-1 + Q2 | Yes. |

### 1.5 FR-ID disposition table (candidate skeleton preserved)

IDs stay stable; no renumbering (`04SPEC:76`). Statuses are [CANDIDATE] until G1.

| FR | Fused disposition | Delta vs `04SPEC:86-117` |
|---|---|---|
| FR-001..FR-006 | Kept as-is | None. |
| FR-007 | [REMAP] internal move-out flow umbrella | Cross-system sentence removed; outcomes kept (1.3). |
| FR-008 | Kept minus service-auth clause | RBAC single-app; add maintenance role candidate. |
| FR-009..FR-019 | Kept | DORMCARE requirements become in-app module requirements; wording about "sends to RENTRACK" (FR-018) becomes "writes to ledger" [INF]. |
| FR-020 | [REMAP] inspection creation on tenancy end | Was OUT event. |
| FR-021 | [REMAP] verified charge -> bill item internal | Was IN event; tenant-caused gate kept. |
| FR-022 / FR-023 | [REMAP] restriction / clearance state transitions | Was IN events. |
| FR-024 | [RETIRE] service-auth half; keep API idempotency | Guards split per 1.2 / 1.3; ID stays with a rewritten statement [CANDIDATE]. |
| FR-025 | Kept [CANDIDATE] | Overdue reminders unchanged in intent; RQ-12 open (`04SPEC:469`). |

---

## 2. BR-to-INV mapping (the missing layer, V2REV R-05)

### 2.1 Reading key

Table A maps the 28 invariants of `09` (index `09:17-46`) to the business rules of `08` that enforce or feed them. Enforcement location follows `09` section 3.2 (`09:287-316`), compressed. Badge legend: `Y` = the mapped BR was flagged strict in `08`; `pol` = policy rule that nonetheless supports the INV. Table B lists strict candidates of `08` with no INV row in `09` (gap), each with a proposed fused invariant ID [CANDIDATE]. Table C lists BRs retired or remapped by fusion. Table D lists policy rules that need no invariant. Every one of the 143 BRs of `08` appears exactly once across A-D; section 2.5 reports the script check.

### 2.2 Table A - the 28 invariants and their BRs

| INV | Rule (short, `09`) | BRs mapped (from `08`) | Enforcement location (`09:287-316`) | Fused status |
|---|---|---|---|---|
| INV-OCC-001 | Capacity never exceeded | BR-OCC-03 Y, BR-OCC-06 Y, BR-OCC-07 Y, BR-TEN-06 Y, BR-OCC-02 Y | Service check in booking tx; tests API-CAP-1/2/3, Q1b | Kept; BR-OCC-02's CHECK half lives in DB (`09:293` note). |
| INV-OCC-002 | No overlapping stays on one space | BR-OCC-04 Y, BR-OCC-05 Y, BR-OCC-12 Y, BR-TEN-06 Y | DB EXCLUDE `no_overlap_bed` + partials; btree_gist in 001; tests API-OVL-1/2, Q4b | Kept unchanged. |
| INV-OCC-003 | Restricted space unavailable until explicit clearance | BR-RES-01 Y, BR-RES-02 Y, BR-RES-07 Y, BR-INT-05 Y, BR-UTIL-13 Y, BR-RES-04 Y, BR-RES-05 [GAP] | Service ingest tx flip + booking restriction join; tests API-RES-1/2, U-VAC-2 | Kept; BR-INT-05 becomes internal maintenance action; BR-RES-04's stale rule becomes row-lock serialization (1.3); BR-RES-05 authz has no INV (Table B). |
| INV-OCC-004 | Booking checks inside the write tx; last-slot race | BR-OCC-06 Y, BR-OCC-03 Y, BR-TEN-06 Y | Service booking tx check + lock; test API-CAP-3; OQ8 lock order open (`09:78`) | Kept; OQ8 still open. |
| INV-TEN-001 | Exactly one space level per tenancy row | BR-OCC-01 Y, BR-TEN-01 Y | DB CHECK `num_nonnulls(...) = 1`; constraint probe | Kept. |
| INV-TEN-002 | Transfer atomic: close old, then open new | BR-OCC-10 Y, BR-TEN-06 Y, BR-OCC-05 Y | EXCLUDE + transfer tx close-then-open; tests API-TRF-1/2 | Kept. |
| INV-HIST-001 | Closed tenancy rows never overwritten | BR-OCC-10 Y, BR-TEN-02 Y | Service discipline; trigger by design; test API-TRF-1 byte-identical | Kept; add BEFORE UPDATE guard by design (`09:295`). |
| INV-HIST-002 | occupancy_history append-only events | BR-OCC-11 Y, BR-OCC-10 Y, BR-BILL-11 Y, BR-RES-03 Y | INSERT-only policy; trigger/REVOKE by design; Q4a/Q4b/Q6 | Kept. |
| INV-HIST-003 | Condition/repair history never deleted | BR-COND-02 Y, BR-MNT-03 Y | Table policy + no delete path; tests to author (09:297 warns DORMCARE suite absent) | Kept; DORMCARE suite gap carries over (section 3, COR-08). |
| INV-MONEY-001 | Integer centavos, NUMERIC(12,2), never float | BR-UTIL-04 Y, BR-BILL-07 Y | Code types + DB type/CHECK; U-A1/A2, A2-SQL-01 | Kept. |
| INV-MONEY-002 | Largest Remainder, tenancy_id ASC, deterministic reruns | BR-UTIL-05 Y, BR-UTIL-06 Y | Pure function + postcondition; U-REM-1/2/3, U-TIE | Kept. |
| INV-ALLOC-001 | SUM(allocations) = charge exactly, else rollback | BR-UTIL-06 Y, BR-BILL-17 Y, BR-BILL-02 Y, BR-UTIL-15 Y, BR-BILL-14 Y | Service SUM assert in billing tx; U-ZVAR-1, Q2 | Kept; BR-UTIL-15 also flags Table B (no uniqueness INV). |
| INV-ALLOC-002 | Every allocation stores rule + inputs | BR-UTIL-01 Y, BR-UTIL-12 Y, BR-STMT-02 Y | DB FK NOT NULL + snapshots; U-A2 | Kept. |
| INV-ALLOC-003 | Scope isolation: room/individual never in unit denominator | BR-UTIL-02 Y, BR-UTIL-03 Y | DB CHECK scope + room-iff-room_id; service asserts; U-SCOPE-1 | Kept. |
| INV-ALLOC-004 | Zero-occupant scope bills nothing, never divides | BR-UTIL-13 Y, BR-BILL-14 Y, BR-BILL-15 pol, BR-RES-06 pol, BR-UTIL-16 pol | Service zero guard; U-VAC-1/2 | Kept but C4 OPEN: do not treat zero-variance and vacancy as settled (`V2REV:23`; section 3, COR-03). |
| INV-DERIV-001 | Statuses and balances derived on read, never typed | BR-OCC-08 Y, BR-BILL-06 Y, BR-PAY-04 Y, BR-PAY-05 Y, BR-PAY-07 Y, BR-STMT-03 Y, BR-STMT-01 Y | DB views + no stored column; U-STATE-1, Q5 | Kept. |
| INV-IMMUT-001 | Posted financial rows INSERT-only; corrections via reversal | BR-BILL-10 Y, BR-BILL-11 Y, BR-PAY-01 Y, BR-BILL-07 Y, BR-UTIL-17 pol | REVOKE/trigger by design + adjustment CHECK; reversal test + direct UPDATE probe | Kept. |
| INV-IDEM-001 | Billing reruns and payment replays write zero new rows | BR-BILL-05 Y, BR-BILL-03 Y, BR-BILL-04 Y, BR-BILL-08 Y, BR-BILL-13 Y, BR-BILL-16 Y, BR-PAY-02 Y, BR-PAY-03 Y, BR-BILL-01 Y | DB UNIQUEs + cycle FOR UPDATE; U-DUP-1/2, Q3 | Kept; now also the sole dedup layer (inbox retired). |
| INV-INT-001 | No cross-system direct DB access; REST only | BR-INT-01 Y | Architecture + review | [RETIRED] by fusion; replaced by single-schema FK integrity [INF]. |
| INV-INT-002 | No shared tables, branches, SQL users, serial PKs | BR-INT-01 Y | Architecture + review | [RETIRED]; the single schema is now the design. |
| INV-INT-003 | Verified charge provenance; tenant-caused only | BR-INT-04 Y, BR-DMG-07 Y, BR-DMG-10 Y, BR-INSP-03 Y, BR-DMG-09 Y | Contract + ingest service + UQ; API-MO-2/3 | [REMAP] internal: FK to inspection/tenancy + verified_by/verified_at + classification CHECK + exactly one bill item; enforcement moves DB + service tx [INF]. |
| INV-INT-004 | Intake idempotent by eventId | BR-INT-09 Y, BR-INT-13 Y, BR-INT-11 Y, BR-INT-15 Y | inbox PK + one-tx ingest; API-IDEM-1 | [RETIRED]; internal idempotency = INV-IDEM-001 + state guards (1.3). |
| INV-INT-005 | Ordering never regresses; clearance explicit | BR-INT-10 Y, BR-RES-04 Y, BR-RES-07 Y | space_seq compare-and-set; API-RES-3/IDEM-2 | [RETIRED] seq machinery; explicit clearance rule folded into INV-OCC-003; ordering = row locks + single tx [INF]. |
| INV-DMG-001 | Pre-existing damage never auto-attributed | BR-DMG-06 Y, BR-DMG-09 Y, BR-DMG-08 Y | Baseline comparison + provenance; UAT-12, DC-UNIT-04 (proposed) | Kept; baseline becomes FK columns (`03FUSE:143`). |
| INV-DMG-002 | Charge only after authorized verification; legal workflow | BR-DMG-03 Y, BR-DMG-04 Y, BR-DMG-05 Y, BR-DMG-07 Y, BR-DMG-08 Y, BR-DMG-09 Y, BR-DMG-10 Y, BR-INSP-03 Y | Status/classification CHECK + transition rules + verified fields; DC-UNIT-02/03 (proposed), UAT-11 | Kept; becomes the primary charge gate (INV-INT-003 folded in). |
| INV-TX-001 | Billing run and each ingest one ACID unit; no tx across HTTP | BR-BILL-02 Y, BR-BILL-12 Y, BR-BILL-13 Y, BR-BILL-17 Y, BR-PAY-03 Y, BR-RES-03 Y, BR-INT-11 Y, BR-AUTH-16 Y, BR-INSP-06 Y, BR-OCC-06 Y | Service tx boundaries; U-ZVAR-1, U-FIX-2, Q5 | Kept; "each ingest" reads "each internal flow" [INF]. |
| INV-TX-002 | Outbound HTTP only from the outbox worker after COMMIT | BR-BILL-12 Y, BR-BILL-16 Y, BR-INT-18 pol | outbox.event_key UQ; worker post-commit; UAT-09 | Kept for notifications (reminders, alerts) only; no cross-system sends. |
| INV-AUDIT-001 | audit_log append-only and tamper-proof | BR-AUTH-15 Y, BR-AUTH-16 Y, BR-BILL-11 Y, BR-RES-03 Y, BR-INT-11 Y | Trigger + REVOKE + same-tx insert; Q6, UAT-08 | Kept. |

### 2.3 Table B - strict candidates with no INV row in `09` [GAP]

These 27 rules are flagged `INV = Y` in `08` but map to none of the 28 invariants. Proposed fused invariants are [CANDIDATE]; assignment is [INF] until G1.

| BR (Y) | Rule (short, `08`) | Why no INV matches | Proposed fused INV [CANDIDATE] |
|---|---|---|---|
| BR-AUTH-01 | Principal set and role enum | No INV-AUTH family exists in `09` | INV-AUTH-001 principal/role integrity |
| BR-AUTH-02 | Landlord scope from grant table; tenant single tenant_id | Same | INV-AUTH-002 scope source |
| BR-AUTH-03 | Scope predicate in the same SQL as the read/write | Same | INV-AUTH-003 no check-then-use |
| BR-AUTH-04 | Out-of-scope = 404 no oracle; wrong capability = 403 | Same | INV-AUTH-004 denial semantics |
| BR-AUTH-05 | Secondary ids scoped; strict Zod | Same | INV-AUTH-005 body-id scoping |
| BR-AUTH-06 | RBAC matrix incl. LAST_ADMIN 409 | Same | INV-AUTH-006 role matrix |
| BR-AUTH-07 | argon2id PHC v19 m=65536 t=3 p=1; policy; rehash | Same (see correction COR-01) | INV-AUTH-007 password parameters |
| BR-AUTH-08 | Lockout 5/15min, backoff, uniform failures | Same | INV-AUTH-008 lockout |
| BR-AUTH-09 | Password change logs out everywhere | Same | INV-AUTH-009 session revocation |
| BR-AUTH-10 | Admin reset one-time token 15 min | Same | INV-AUTH-010 reset token |
| BR-AUTH-11 | Session token 256-bit, sha256 stored, cookie attrs | Same | INV-AUTH-011 token handling |
| BR-AUTH-12 | Session lifecycle: max 5, rotation, idle 30m, abs 8h | Same | INV-AUTH-012 lifecycle bounds |
| BR-AUTH-13 | Single 401 SESSION_INVALID | Same | INV-AUTH-013 uniform session failure |
| BR-AUTH-14 | CSRF double-submit + Origin check | Same | INV-AUTH-014 CSRF |
| BR-AUTH-17 | Rate limits per bucket, 429 + Retry-After | Same | INV-AUTH-015 rate limits |
| BR-AUTH-18 | Secrets only in env/.env, never git/logs | Same | INV-AUTH-016 secret containment |
| BR-AUTH-19 | Header hardening, JSON only, 256 KiB cap | Same | INV-AUTH-017 transport hardening |
| BR-AUTH-20 | React escaping, lint bans, CSV injection prefix | Same | INV-AUTH-018 output encoding |
| BR-STMT-04 | Scope predicate in the same SQL as the statement read | No SEC INV | INV-AUTH-003 (same rule, statement path) |
| BR-STMT-05 | Display codes never authorization inputs | No SEC INV | INV-AUTH-019 codes-are-labels |
| BR-RES-05 | Restriction writes RBAC-controlled | No SEC INV | INV-AUTH-020 restriction capability |
| BR-TEN-04 | Rate pinned per tenancy; change inserts new row | No rate-history INV | INV-RATE-001 rate versioning |
| BR-TEN-05 | Deposit lifecycle open/settled; CHECK >= 0 | No deposit INV | INV-DEP-001 deposit lifecycle |
| BR-UTIL-15 | Rule selection unique and fail-closed | No rule-selection INV | INV-ALLOC-005 rule selection uniqueness |
| BR-DMG-13 | Recurring threshold 3+ in 6 months flags asset | No maintenance INV | INV-MNT-001 recurring threshold |
| BR-MNT-01 | Same rule as BR-DMG-13 | Same | INV-MNT-001 |
| BR-INSP-01 | Tenancy ending triggers move-out inspection | No trigger INV | INV-INSP-001 inspection trigger |

### 2.4 Table C - retired or remapped BRs (fusion supersedes)

| BR | Rule (short) | Disposition |
|---|---|---|
| BR-INT-01 | Two DBs, REST only, scalar refs | [RETIRED] single DB + real FKs. |
| BR-INT-02 | Exactly four integration events at v1 | [RETIRED] event catalog gone; internal flows per FR-020..023 remap. |
| BR-INT-03 | Move-out inspection request payload and idempotency | [REMAP] internal inspection creation (1.3); payload fields become columns. |
| BR-INT-06 | HMAC canonical string, skew, per-service secret | [RETIRED]. |
| BR-INT-07 | Verify order and stable error codes | [RETIRED] except generic API error envelope [CANDIDATE, section 4.4]. |
| BR-INT-08 | Default-deny service scope map | [RETIRED]. |
| BR-INT-09 | Inbox(event_id) dedup | [RETIRED]; internal idempotency by INV-IDEM-001. |
| BR-INT-10 | last_seq monotonic ordering | [RETIRED]; row locks instead [INF]. |
| BR-INT-12 | Reconcile before assignment and nightly | [RETIRED]. |
| BR-INT-13 | Inbound/outbound dedup separation | [RETIRED]. |
| BR-INT-14 | Service credential scope separation | [RETIRED]. |
| BR-INT-15 | spaceRef validation and duplicate/stale codes | [RETIRED]; ordinary FK/validation moves in-app [INF]. |
| BR-INT-16 | 2-slot kid rotation for services | [RETIRED]. |
| BR-INT-17 | Outbound signing by RENTRACK credential | [RETIRED]. |

Non-Y and retired: BR-INT-12, BR-INT-17 (above). BR-AUTH-23 (Y) is retired with the nonce store; it is not a gap.

### 2.5 Table D - policy rules with no invariant requirement (by design)

These BRs are configurable policy, state transitions, or operational rules (`08:9`), so no INV applies. Grouped for completeness; every ID appears here or in Tables A-C.

- OCC: BR-OCC-09.
- TEN: BR-TEN-03 (open C1), BR-TEN-07.
- BILL: BR-BILL-09 (open C3). BR-BILL-15 (open C4) is counted once, as mapped policy in Table A; its C4 connection is carried there.
- UTIL: BR-UTIL-07, BR-UTIL-08, BR-UTIL-09, BR-UTIL-10, BR-UTIL-11, BR-UTIL-14, BR-UTIL-16, BR-UTIL-17 (method instances; still obey INV-ALLOC-001..004 and INV-MONEY-002 where applicable).
- PAY: BR-PAY-06.
- STMT: none outside Table B.
- COND: BR-COND-01, BR-COND-03, BR-COND-04, BR-COND-05.
- DMG: BR-DMG-01, BR-DMG-02, BR-DMG-11, BR-DMG-12 (open OQ6).
- INSP: BR-INSP-02, BR-INSP-04, BR-INSP-05.
- MNT: BR-MNT-02, BR-MNT-04, BR-MNT-05, BR-MNT-06.
- RES: BR-RES-06.
- AUTH: BR-AUTH-21 (process control), BR-AUTH-22 (DB sessions + argon2id clause kept; service clause retired).
- INT: BR-INT-18 (notification worker retry; supports INV-TX-002).

### 2.6 Coverage counts (script-computed)

Checker run after authoring (command and output in section 7). Observed:
- 28 of 28 INV IDs of `09` present in Table A (28 table rows).
- 143 of 143 BR IDs of `08` present across Tables A-D, zero missing: 69 mapped strict + 1 mapped policy (BR-BILL-15) + 27 gap strict + 12 retired strict + 2 retired policy + 32 policy = 143.
- 108 of 108 `INV = Y` rows of `08` accounted: 69 mapped + 27 gap + 12 retired = 108.
- Table B has 27 rows; Table C has 14 rows. Counts printed by the script, never eyeballed.

---

## 3. Corrections register

| ID | Stale or wrong claim | Correction | Evidence | Applied here / flagged |
|---|---|---|---|---|
| COR-01 | argon2id p=2/4 appears in `02ARCH:13`, `16OPS:23` (and V2 `16-dev-standards-dod.md:47`); verifiers flagged the stale value (`V2REV:26` R-06, `14NFR:295`). | Pin p=1 everywhere: m=65536 KiB, t=3, p=1, salt 16B, tag 32B, rehash on param change. | PIN source `13AUTH:11`; rule `08:223`; NFR row `14NFR:127` | Applied: sections 1, 4; the three carrier files are read-only here, flagged for the consolidation sweep. |
| COR-02 | `09` cites `09-Data-Dictionary.md:166` for OQ8 and the OQ list; the OQ paragraph starts at :168. | Correct both cites to :168. | `V2REV:30` R-10; probed: line 166 is the IM-trace paragraph, line 168 is "Open questions" | Flagged for the 09 consolidation file; cited correctly as `09DD:168` here. |
| COR-03 | `09` INV-ALLOC-004 states the zero-occupant vacancy exemption as strict while `08` C4 marks the same question OPEN (`V2REV:23` R-03). | Keep C4 OPEN in fused requirements: BR-BILL-14/15 and INV-ALLOC-004 stay [CANDIDATE] until a written charge-zeroed vs variance-exemption ruling; Q2 expectation unchanged pending the ruling. | `08:248`; `09:160-163`; `04-BM:25,27` via `V2REV:23` | Applied: Table A row INV-ALLOC-004; open list section 6. |
| COR-04 | BR-to-INV mapping missing; PR gate requires INV IDs no tracker collects (`V2REV:25` R-05). | Section 2 supplies the 28-row map plus gap list; RTM seed (section 5) carries an INV column; the consolidated PR template must carry an INV field. | `08:261`; `09:9,17-46,338`; `V2REV:25` | Applied (section 2, section 5). |
| COR-05 | Two normative merge gates exist (`V2REV:24` R-04). | Requirements-side: adopt one gate list that includes the INV check; the requirements RTM seed assumes the union gate. | `15-dev` 5 checks vs `16-dev-standards-dod` C1+C7+C9+C19 via `V2REV:24` | Flagged to the consolidation gate owner. |
| COR-06 | Rate-limit register conflict: 10-Spec:11 vs 13AUTH:47 (`14NFR:136`, OQ-N2). | Keep 13AUTH:47 for user-facing buckets; inbound-service row retires with fusion. | `14NFR:136`; `13AUTH:47` | Applied: section 4.3. |
| COR-07 | "Merge unconfirmed" stale lines (`18-Merge-Readiness:9`, `07-Decisions:15`; `04SPEC:50`) must not be repeated. | Fused frame supersedes; no merged-doc control block repeats the stale claim. | `04SPEC:50`; `V2REV:9` item 5 | Applied: header. |
| COR-08 | DORMCARE-side test plan does not exist; every DC-* test is proposed (`09:419`). | Keep all DC-* rows marked [CANDIDATE]; author or waive before G3. | `09:419`; `04SPEC:164-174` | Applied: section 5 seed rows. |
| COR-09 | Brief path `BLUEPRINT-V2\04-wp-requirements.md` does not exist. | Cite the real path `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` as `04SPEC`. | Directory probe, section 7 | Applied: source key. |
| COR-10 | V2 recommendation (Option A) conflicts with the consolidation direction (fused). | Record Option B/Scenario B as the execution shape; `03FUSE:239-249` and `06BRIEF:325-339` are superseded input. | Consolidation brief; `03FUSE:115-121`; `06BRIEF:341-354` | Applied: header, section 1. |

---

## 4. NFR deltas for one app

### 4.1 Register delta summary

Source register: `14NFR:59-190`. Keep = text survives with at most [INF] wording notes; Rewrite = the row's subject changed; Retire = row deleted.

| Family | Rows | Disposition |
|---|---|---|
| NFR-COR (money exactness) | 001..004 (`14NFR:65-68`) | Keep all. Fusion does not touch money math. |
| NFR-IDEM | 001..003 (`14NFR:74-76`) | Keep all. 002 wording: "all inbound events" -> "all mutations and internal flow triggers" [CANDIDATE]. |
| NFR-TX | 001,003,004 keep; 002 rewrite (`14NFR:82-85`) | TX-002 now covers notification sends only (reminders/alerts); no cross-system HTTP. |
| NFR-CONC | 001..004 (`14NFR:91-94`) | Keep; OQ-N8 booking lock order still open (`14NFR:96`). Payment FOR UPDATE unchanged. |
| NFR-AVAIL | 001..004 keep; 005 rewrite; add 006 [CANDIDATE] (`14NFR:102-106`) | No cross-system availability; single-DB story in 4.2. |
| NFR-PERF | 001..004 (`14NFR:116-119`) | Keep; timing now covers M1+M2 flows in one app [INF]. |
| NFR-SEC | 001,002,003,006,007 keep; 004 retire; 005,008 rewrite (`14NFR:127-134`) | Service-auth mechanics retire (COR/1.2); user-route limits keep. |
| NFR-PRIV | 001..003 keep; 004 rewrite (`14NFR:144-147`) | 004: cross-system minimum-necessary data -> module-level least-privilege read scoping [CANDIDATE]; payload law disappears with the wire. |
| NFR-MAIN | 001..005 (`14NFR:153-157`) | Keep; migration discipline now single-schema, module owners. |
| NFR-USE | 001..004 (`14NFR:163-166`) | Keep; one UI, role-based navigation; tenant statements-only unchanged. |
| NFR-A11Y | 001..003 (`14NFR:172-174`) | Keep. |
| NFR-COMP | 001..002 (`14NFR:180-181`) | Keep. |
| NFR-INT | 001..004 (`14NFR:187-190`) | Retire family as cross-system; replacements in 4.4. |

### 4.2 Single-DB availability, backup, recovery

- No cross-system availability requirement remains: there is no peer to reach, no stub, no live switch, no reconcile (`03FUSE:120`; `14NFR:106` rewritten).
- Continuity stays demo-scoped, matching `14NFR:53` and `14NFR:239`: NFR-AVAIL-001 offline fixture (frozen A1/A2 numbers) and NFR-AVAIL-002 local PG16 fallback survive unchanged.
- Backup/recovery (keep NFR-AVAIL-004, `14NFR:105`; `16OPS:35,47`): `pg_dump -Fc` within 1 hour before defense (no dump, no demo), maximum 3 dumps in a gitignored `backups/` folder, and an L1 restore re-verifying the money gate in under 2 minutes (zero mismatch rows, 1205 numbers exact).
- Single-DB story [INF]: the one database is now the single point of failure and the single unit of recovery; the dump now covers condition/damage/repair data as well as money data. The restore drill's acceptance check stays the money gate (`15QA:19` Q2; `01PRD:48-49`).
- New row [CANDIDATE], NFR-AVAIL-006: "single-DB restore completeness": after restore, Q1a/Q2/Q3 run green (occupancy snapshot, zero-variance, zero duplicate groups) before the demo may proceed. Evidence: restore drill output. Rationale: one DB carries both money and condition truth after fusion [INF].

### 4.3 Security and privacy deltas

- Retire NFR-SEC-004 wholly (HMAC, skew, nonce, kid, scope map).
- NFR-SEC-005: keep user-route buckets (login email/IP, statements, billing runs, payments/tenancy, rules, users/grants, audit, all-routes IP) per `13AUTH:47`; delete the inbound-service bucket. The 10-Spec vs 13-Sec conflict (`14NFR:136`) persists for user routes only [COR-06].
- NFR-SEC-008: keep the secret-containment rules; delete the DORMCARE kid rotation drill; keep secrets list minus `DORMCARE_KID_1/2`.
- NFR-SEC-001: p=1 per COR-01.
- NFR-PRIV-004 rewrite [CANDIDATE]: "internal least privilege: condition/damage/repair reads are scoped to operational roles; tenant reads stay statements-only; no module receives broader row access than its capability needs." This replaces the cross-system payload minimization law [INF].

### 4.4 Internal API and notification replacements for NFR-INT

[CANDIDATE] rows, freeze at G1:
- NFR-API-001: the SPA-facing API is versioned under `/v1`, additive-only within `/v1`, OpenAPI + Zod drift check (carried from NFR-INT-001 minus the "frozen inter-system" framing).
- NFR-API-002: one ErrorEnvelope on every failure with stable string codes; 200 on idempotent replay, never 201 on replay; retryable flag correct (carried from NFR-INT-004).
- NFR-TX-002 clause: notification delivery retries the same `event_key` with the documented backoff and dead-letters with an alert (carried from NFR-INT-003, `14NFR:189`; `08:149`).

### 4.5 Explicitly preserved non-negotiables

Money exactness: NFR-COR-001..004 (`14NFR:65-68`), INV-MONEY-001/002, INV-ALLOC-001..004, A1/A2/A6 numbers. Idempotency: NFR-IDEM-001..003 (`14NFR:74-76`), INV-IDEM-001, A3. Transaction integrity: NFR-TX-001/003/004, INV-TX-001. These are the first rows any fusion rewrite must keep byte-identical in target numbers [INF].

---

## 5. RTM seed structure (FR -> entity -> constraint -> test)

### 5.1 Columns

Follow `04SPEC:379-396` with the fused additions:
`Req ID | Type | Module (M1/M2/Cross) | Statement anchor | MoSCoW | Entities affected | Constraint / BR / INV | UC | AC | Test IDs (legacy alias kept) | Status | Owner`.
Mandatory INV column is new per COR-04. All rows below are [CANDIDATE]; MoSCoW and Owner are TBD at G1. Entities use the graded sets (`03FUSE:151-153`): M1 16 entities, M2 14 entities, single schema after fusion.

### 5.2 Seed rows - A1-A6 anchors (exactness preserved)

| Req ID | Module | Statement anchor | Entities | Constraint / BR / INV | AC | Test IDs | Status |
|---|---|---|---|---|---|---|---|
| FR-001 | M1 | Spaces CRUD + capacity (`04SPEC:86`) | Property, Unit, Room, BedSpace | BR-OCC-01/02/03, BR-RES-07; INV-OCC-001/002/003, INV-TEN-001 | A4 | API-CAP-1/2/3, API-OVL-1/2, Q1a, Q1b | [CANDIDATE] |
| FR-002 | M1 | Tenancy assign/transfer/close (`04SPEC:87`) | Tenancy, Tenant, RentalRate | BR-OCC-10, BR-TEN-01/02/06; INV-TEN-001/002, INV-HIST-001 | A4 | API-TRF-1/2, Q4a, Q4b | [CANDIDATE] |
| FR-003 | M1 | Rent generation + payments (`04SPEC:88`) | BillingCycle, Bill, BillItem, Payment | BR-BILL-01..05/08, BR-PAY-01/02/03; INV-IDEM-001, INV-TX-001, INV-DERIV-001 | A3 | U-DUP-1, U-DUP-2, Q3 | [CANDIDATE] |
| FR-004 | M1 | 3 scopes x 5 methods (`04SPEC:89`) | UtilityCharge, AllocationRule, UtilityAllocation | BR-UTIL-01..06/12/15, BR-BILL-14/15/17; INV-ALLOC-001..004, INV-MONEY-001/002 | A1, A6 | U-A1, U-SCOPE-1, U-REM-1/2/3, U-TIE, U-FIX-1/2/3, U-VAC-1/2, U-MID-1/2, U-ZVAR-1, Q2 | [CANDIDATE] |
| FR-005 | M1 | Statements, derived balances (`04SPEC:90`) | Bill, BillItem, Payment, UtilityAllocation | BR-STMT-01/02/03, BR-BILL-06/07, BR-PAY-04/05/07; INV-DERIV-001, INV-ALLOC-002 | A1, A2 | U-A2, U-STATE-1, Q2, Q5 | [CANDIDATE] |
| FR-006 | M1 | Append-only ledgers (`04SPEC:91`) | OccupancyHistory, Bill/BillItem/UtilityAllocation/Payment, AuditLog | BR-OCC-11, BR-BILL-10/11, BR-AUTH-15/16; INV-HIST-001/002, INV-IMMUT-001, INV-AUDIT-001 | A5 | Q4a, Q4b, Q6 | [CANDIDATE] |

### 5.3 Seed rows - key DORMCARE flows (fused, internal)

| Req ID | Module | Statement anchor | Entities | Constraint / BR / INV | AC | Test IDs | Status |
|---|---|---|---|---|---|---|---|
| FR-009 | M2 | Assets + condition history (`04SPEC:94`) | PropertyAsset, ConditionRecord | BR-COND-01/02; INV-HIST-003 | AC-D3 | DC case to author (proposed) | [CANDIDATE] |
| FR-010 | M2 | Damage workflow REPORTED -> ... -> CLOSED (`04SPEC:95`) | DamageReport | BR-DMG-01/02/03; INV-DMG-002 | AC-D1 | DC-UNIT-02/03 (proposed) | [CANDIDATE] |
| FR-011 | M2 | 4-way classification + tenant-caused gate (`04SPEC:103`) | DamageClassification, DamageReport | BR-DMG-04/05/06/07/08/09; INV-DMG-001/002 | AC-D2 | DC-UNIT-02 (proposed), UAT-11 (proposed) | [CANDIDATE] |
| FR-012 | M2 | Baseline + move-out comparison + period occupants (`04SPEC:104`) | ConditionRecord, Inspection, OccupancyHistory | BR-COND-03/04/05, BR-INSP-05; INV-DMG-001 | AC-D3 | DC-UNIT-04 (proposed), UAT-12 (proposed) | [CANDIDATE] |
| FR-013 | M2 | Recurring threshold 3+ / 6 months (`04SPEC:105`) | DamageReport, PropertyAsset | BR-DMG-13, BR-MNT-01; INV-MNT-001 [CANDIDATE, Table B] | AC-D4 | boundary probe to author | [CANDIDATE] |
| FR-014 | M2 | Preventive schedules/tasks (`04SPEC:106`) | MaintenanceSchedule, MaintenanceTask | BR-MNT-02 | AC-D5 | DC case to author (proposed) | [CANDIDATE] |
| FR-015 | M2 | Repair action + cost; history (`04SPEC:107`) | Repair, RepairHistory | BR-MNT-03, BR-DMG-03; INV-HIST-003 | AC-D1 | DC-UNIT-03 (proposed) | [CANDIDATE] |
| FR-018 | M2/Cross | Verification-gated charge (`04SPEC:110`) | VerifiedCharge, BillItem, Inspection | BR-DMG-07/10, BR-INSP-03; INV-DMG-002, INV-INT-003 remap | A5 | API-MO-2 | [CANDIDATE] |
| FR-019 | M2/Cross | Restriction / clearance state (`04SPEC:111`) | Room, BedSpace, OccupancyHistory, AuditLog | BR-RES-01..07; INV-OCC-003, INV-HIST-002, INV-AUDIT-001 | A5, AC-D6 | API-RES-1/2, U-VAC-2 | [CANDIDATE] |
| FR-020 | Cross | [REMAP] inspection created on tenancy end | Inspection, Tenancy | BR-INSP-01, BR-INT-03 remap; INV-INSP-001 [CANDIDATE] | A5 | API-MO-1 (internal semantics) | [CANDIDATE] |
| FR-021 | Cross | [REMAP] verified charge -> exactly one bill item | BillItem, VerifiedCharge, Inbox (retired) | BR-INT-04 remap, BR-DMG-10; INV-DMG-002, INV-IDEM-001 | A5 | API-MO-2/3, Q6 | [CANDIDATE] |
| FR-022 | Cross | [REMAP] restriction blocks assignment | Room, BedSpace | BR-RES-01; INV-OCC-003 | A5, AC-D6 | API-RES-1 | [CANDIDATE] |
| FR-023 | Cross | [REMAP] clearance restores availability | Room, BedSpace | BR-RES-02; INV-OCC-003 | A5, AC-D6 | API-RES-2 | [CANDIDATE] |
| FR-024 | Cross | [REWRITE] API idempotency kept; service guards retired | (guard surfaces) | NFR-IDEM-002; INV-IDEM-001; retired rows listed Table C | - | U-DUP-1/2, Q3 (inbox groups retired) | [CANDIDATE] |
| FR-025 | M1 | Overdue reminders (`04SPEC:117`) | Bill, Outbox | BR-BILL-16, BR-PAY-07; INV-TX-002 clause | - | reminder dedup probe to author | [CANDIDATE] |

Also seed (not shown in full; same shape): FR-007 (fused umbrella, A5), FR-008 (RBAC, section 2 Table B gap rows), FR-016 (history/reporting), FR-017 (accounts). Test ID policy: legacy names stay as aliases (`U-A1`, `API-MO-1`, `Q1a`; `04SPEC:180` RQ-11); new `TC-NNN-n` IDs embed the parent FR at G2.

---

## 6. Candidate and open register (unfrozen)

| ID | Item | Status | Owner / gate |
|---|---|---|---|
| C1 | expected_move_out: PRD/concept require, data dictionary removed (`08:245`); fused inspection row now needs the dates it carries [INF] | OPEN | Q1 writer + data owner, G1 |
| C3 | Cycle status vocabulary billed vs open/posted (`08:247`) | OPEN | OQ7, G1 |
| C4 | Zero-occupant charges vs strict zero-variance (`08:248`; `V2REV:23`); COR-03 | OPEN | written ruling before CHECK text |
| C5 | "AVAILABLE" wording vs derived vacant/occupied (`08:249`) | OPEN, terminology | G1 |
| C6 | Rule selection: fail-closed vs priority (`08:250`) | OPEN | OQ2, G1 |
| OQ4/OQ5/OQ6/OQ8 | Charge freeze, deposit lifecycle, damage path, booking race (`09DD:168`) | OPEN | data owner, G1 |
| RQ-06 / RQ-07 | Maintenance staff persona; tenant damage reporting (`04SPEC:463-464`) | OPEN | G1 |
| FR-025 | Overdue reminders in scope (`04SPEC:469` RQ-12) | [CANDIDATE] | G1 |
| Gap INVs | 27 strict BRs without an INV row (Table B) | [CANDIDATE] | freeze at G1 with the constraint catalog |
| Fused NFR-API-001/002, NFR-AVAIL-006 | internal API contract, error semantics, restore completeness | [CANDIDATE] | G1 |
| Name | `Lintel` is the consolidation brand, locked 2026-10-02 (`18-lintel-decided.md:3`); module names LOCKED 2026-10-02 Option B: M1 = Lintel Ledger (rental/billing), M2 = Lintel Upkeep (condition/maintenance), code identifiers stay generic | LOCKED 2026-10-02 | closed - alias line recorded at `C03:77`, pick at `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md:65`, register row C07 K-04 CLOSED |

---

## 7. Verification log

Read in full or in targeted range for this file: `08` (264 lines), `09` (422), `04SPEC` (489, the real path per COR-09), `14NFR` (298), `V2REV` (55), `03FUSE` sections 4 and the comparison table (lines 115-266), `06BRIEF` sections 2-4.5 (lines 125-424); probed source lines: `01PRD:36-53`, `15QA:7-29`, `13AUTH:9-12`, `02ARCH:10-15`, `16OPS:20-26`, `09DD:164-168`, V2 `16-dev-standards-dod.md:44-50`.

Probes run (PowerShell, this workspace):
- `Get-ChildItem` over `.commandcode\plans`: confirmed the consolidation folder exists and was empty before this file; `DBMS-MERGED-PROJECT-BLUEPRINT-V2` contains no `04-wp-requirements.md`; the file exists in `DBMS-MERGED-PROJECT-BLUEPRINT`.
- `Select-String "Lintel"` over all V2 files: zero matches; the name comes only from the consolidation brief.
- `Get-Content` slices for COR-01, COR-02: `02ARCH:13` and `16OPS:23` carry "p=2/4"; `13AUTH:11` carries "p=1 (PIN narrowed from p=2/4)"; V2 `16-dev-standards-dod.md:47` carries "p=2/4"; `09DD:166` is the IM-trace paragraph and `:168` starts the OQ list.
- BR-to-INV coverage checker (PowerShell, run against the final file): `08` unique BR IDs 143, Y-flagged 108; `09` unique INV IDs 28; BRs present in the Tables A-D region 143, missing NONE; INVs present 28, missing NONE; Table A rows 28; Table B rows 27; Table C rows 14; non-ASCII chars 0; em dash count 0. A standalone `rtm-check` style script (`04SPEC:427`) must re-run these counts at G1; do not trust this paragraph alone.

Limits and gaps:
- This is a planning artifact; no application repo or schema exists yet, so no probe can confirm fused DDL shapes proposed here [INF] sections. Table B proposed INVs are planning judgment, not sourced rules.
- DORMCARE primary sources were not re-read for this file; DORMCARE claims ride on `08`, `09`, `04SPEC` and `06BRIEF` citations.
- The consolidation brief is not on disk; "Lintel", the single-app direction, and the removal mandate are quoted from the task text, not from a file. If a consolidation master plan exists elsewhere, reconcile before G1.
- Every `DC-*` test reference is proposed (`09:419`); author or waive before G3.

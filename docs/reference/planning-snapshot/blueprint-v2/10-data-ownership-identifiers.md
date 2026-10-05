# 10 - Data Ownership and Shared Identifier Specification (RENTRACK + DORMCARE)

Status: DRAFT v1.0, written Fri 2026-10-02. Writer agent, documentation-architecture swarm (V2 blueprint).
Purpose: the single document that stops both sides, and their coding agents, from ever reaching into the wrong database, minting the wrong ID, or copying data until it drifts.
Scope: ownership table, shared identifier scheme, external reference rules, prohibited anti-patterns, review enforcement checklist, and every open question about IDs found in the sources.
Conformance: plain markdown, hyphens only, no emoji, no em dash. Inferences are marked "(inference)". Line numbers refer to the files as read on 2026-10-02.

---

## 0. Sources and citation keys

| Key | File |
|---|---|
| 03 | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |
| 05 | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| 08 | `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md` |
| 09 | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| 10 | `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md` |
| 11 | `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md` |
| 13 | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| 18 | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` |
| JC | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| D5 | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| BP02 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md` |
| BP07 | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/07-wp-contracts.md` |

Primary reads for this file: 05, 10, 18, 03, JC section 7, D5, BP02, BP07. Supporting greps: 08, 09, 11, 13 (identifier formats and open questions that live next door to 03).

Not found / not read, stated rather than guessed:

- `openapi.yaml`, any Zod schema file, any `event-catalog.md`: no contract artifact exists yet, C1-C3 start from zero (BP07:27). The identifier rules below are therefore the pre-contract authority.
- HTTP paths or ID field names inside D5: not found, D5 says only "REST API integration between the two systems" (D5:181).
- ID formats for any of the 14 DORMCARE entities: not found anywhere (D5:154-170 lists entities with no codes; BP02:353 states no PK, FK, cardinality or participation was found for any of the 14).
- DORMCARE-side planning docs (dictionary, API spec): do not exist yet, OQ-20 (BP02:571).
- `MASTER` (`.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`) was not read directly; where BP02/BP07 relay a master-plan line, this file cites the relay line.

---

## 1. The fence (baseline every rule below stands on)

- Two applications, two databases, REST only. "Each group should maintain its own application and database. Integration should happen through REST APIs rather than allowing both groups to directly edit one shared database." (JC:184)
- The never-shared-DB fence is non-negotiable: separate DBs and repos, REST only, no shared Postgres/Neon branch, no cross-group SQL user, no foreign table, no direct SELECT, scalar string refs only, never serial PKs, Drizzle models or migration files. Violation handling: reject path, fall back to stub, audit, escalate. (18:31)
- Scalar refs on the wire, never internal integer PKs. Ref formats named at the boundary: `unitCode` (U-1205), `roomCode` (U-1205-BR1), `spaceCode`, `tenancyId` (TEN-1205-03), `tenantId`. (05:7, 10:7)
- Never import server code across groups, only frozen YAML-generated types. (05:7, 18:11)
- The wire owns nothing: REST carries scalar refs and events only, never shared tables. (BP02:424)
- Truth split: DORMCARE wins condition truth, RENTRACK wins posted-money truth, higher seq wins on reconcile. (18:35)
- Contract authority is OpenAPI YAML (human) plus Zod (runtime); disputes are resolved by Group 4 editing YAML+Zod only, then re-freeze; `/v1/` unchanged unless breaking, then `/v2/`. (18:19, 10:7)

---

## 2. Ownership table

### 2.0 How to read the "may" column

- `reference only` - may store the code string as an opaque value (and a display copy where noted), never the row, never a foreign key, never a minted or reformatted value.
- `consume` - may receive data through a REST payload or event and act on it, and keep a local projection only if that projection has a named refresh path (section 4).
- `nothing` - no read, no write, no copy, no derived cache.

### 2.1 RENTRACK-owned entities (16 graded) - DORMCARE's permission

Entity list source: JC:219-234 left column, repeated at 03:11-16.

| Entity / data class | DORMCARE may | Evidence |
|---|---|---|
| Property | reference only (code + name in its own Property Reference table) | D5:156, JC:219; mirror limited to code + display name per BP02:69 (BP02's recommendation, not yet a decided row) |
| Unit | reference only (unitCode arrives on every inspection request) | D5:157, JC:220, 05:13 |
| Room/Space | reference only (roomCode) | JC:221, 05:13 |
| Bed/Rental Space | reference only (spaceCode / spaceRef, name unresolved, Q-ID-01) | JC:222, 05:13, 05:18 |
| Tenant | reference only (tenantId) | JC:223, 05:13 |
| Tenancy | reference only (tenancyId; which refs DORMCARE stores is open, Q-ID-11) | JC:224, 05:13, BP02:559 |
| Rental Rate | nothing | Money/terms live on RENTRACK (18:35); no payload carries rates to DORMCARE (endpoint inventory BP07:49-163) |
| Billing Cycle | nothing | same as above |
| Bill | nothing | posted-money truth is RENTRACK's (18:35) |
| Bill Item | nothing (except that a verified charge it sends becomes one item) | RENTRACK appends one Bill Item per charge (10:33); DORMCARE owns the verification record, RENTRACK owns the posted line (BP02:297) |
| Utility Charge | nothing | no crossing field exists (05:17 field list) |
| Allocation Rule | nothing | no crossing field exists |
| Utility Allocation | nothing | no crossing field exists |
| Payment | nothing | no crossing field exists; DORMCARE has no payment entity (D5:154-170) |
| Deposit/Settlement | nothing | no crossing field exists |
| Occupancy History | nothing | no crossing field exists |

No payload returns balances, bills or statements to DORMCARE: the only OUT endpoints are the inspection request and the space-status GET (10:31, BP07:144-145). (inference from the complete endpoint inventory at BP07:49-163)

### 2.2 RENTRACK infra - DORMCARE: nothing

`sessions`, `audit_log`, `outbox`, `inbox`, `app_user`, `space_seq` (03:18, 08:63, 09:148-154). DORMCARE's events enter `inbox` only through the REST ingest path (09:152, writers INGEST); DORMCARE never reads `inbox`, `outbox`, `space_seq` or `audit_log`. (inference from 18:31 plus the writer legend at 09:32)

### 2.3 DORMCARE-owned entities (14) - RENTRACK's permission

Entity list source: D5:154-170 (slide 11), repeated at JC:219-232 right column.

| Entity / data class | RENTRACK may | Evidence |
|---|---|---|
| Property Reference | nothing (RENTRACK's own Property is authoritative) | D5:156; RENTRACK configures structure itself (JC:242) |
| Unit / Room Reference | nothing | D5:157, same reason |
| Property Asset | nothing (no payload carries assets) | D5:158; RENTRACK receives only the verified outcome (18:15, BP02:160) |
| Condition Record | nothing | D5:159; baseline refs proposed but not yet a field (BP02:533, Q-ID-12) |
| Damage Report | nothing (RENTRACK never sees the report itself) | D5:160, BP02:160, 05:17 |
| Inspection | reference only (stores `inspectionId`, correlates later charge) + consume (PENDING status it gets back) | 05:13 response, 05:17, BP02:516-517 |
| Repair | nothing | D5:162, no crossing field |
| Maintenance Schedule | nothing | D5:163, no crossing field |
| Maintenance Task | nothing | D5:164, no crossing field |
| Issue Category | nothing | D5:165, no crossing field |
| Damage Classification | reference only as the literal `tenant-caused` gate on charges; the classification rows stay DORMCARE's | 05:17, 10:33 (non-tenant-caused = 422); classification ownership BP02:521 |
| Verified Charge | consume (posts one Bill Item, one tx + audit) | 10:33, 18:15, JC:191-192 |
| Restriction / Clearance | consume + local projection with refresh path (status flip, `last_seq`, audit) | 05:18-19, 10:33, 09:23, 09:39 |
| Repair History | nothing | D5:169, no crossing field |

### 2.4 Cross-boundary data classes

| Data class | Authoritative system | The other side may | Evidence |
|---|---|---|---|
| Location spine codes (property/unit/room/space codes) | RENTRACK | DORMCARE: reference only, stored verbatim | 08:5, 05:7, BP02:511-513 |
| Tenancy identity and dates (move-in, expected move-out) | RENTRACK | DORMCARE: reference only (`tenancyId`, `expectedMoveOut` on the request) | 05:13, BP02:514, JC:60 |
| Tenant identity | RENTRACK | DORMCARE: reference only (`tenantId`) | 05:13, BP02:510 |
| Condition truth (asset state, damage classification, repair completion, restriction cause) | DORMCARE | RENTRACK: consume events, project locally with seq + reconcile | 18:35, BP02:423, 09:23 |
| Space availability flag (AVAILABLE / RESTRICTED) | RENTRACK materialized, fed by DORMCARE events | DORMCARE: nothing (it never reads RENTRACK's flag; it sends its own truth) | 10:33, 09:39, BP02:527 |
| Posted money (bills, items, balances, settlement) | RENTRACK | DORMCARE: nothing | 18:35, JC:192 |
| Verified amount (charge proposal) | DORMCARE | RENTRACK: consume, becomes money only when posted | BP02:519, 10:33 |
| Event envelope (`eventId`, `seq`, `occurredAt`, idempotency key) | sender of each event | receiver: store dedup + ordering state only, never regenerate | 10:45, 09:152, 09:154 |
| Evidence refs (`evidenceIds`) | DORMCARE | RENTRACK: store opaque refs, cannot fetch until a registry exists (Q-ID-10) | 05:17, BP02:524, BP02:561 |
| Inspection identity (`inspectionId`) | DORMCARE on the live system (open: generator, Q-ID-06) | RENTRACK: reference only, correlates charge to statement | 05:13, BP02:188 |
| Contract (OpenAPI YAML + Zod) | Group 4 | Group 5: sign the checklist, never edit | 18:19, BP07:221 |
| Service identity and scopes (`kid`, scope strings) | Contract + RENTRACK-issued credentials; both sides enforce their own | each side: enforce, never widen unilaterally (scope count unresolved, Q-ID-24) | 10:11, BP07:262-263, 09:156 |

### 2.5 Authority summary

- RENTRACK authors: every structure code, tenant and tenancy identity, all money, the availability flag, the contract.
- DORMCARE authors: assets, condition, damage, classification, inspections, repairs, maintenance, evidence, restriction/clearance events, and its own internal IDs (formats still undefined).
- Neither authors the other's IDs, reads the other's tables, or edits the other's rows. (18:31, JC:184)

---

## 3. Shared identifier scheme

### 3.1 Who generates what

| ID class | Generated by | Never generated by | Evidence |
|---|---|---|---|
| `unitCode`, `roomCode`, `spaceCode` | RENTRACK at entity creation (writers LANDLORD, SEED) | DORMCARE; receiver rejects unknown codes with 404 | 09:32, 10:19 (409 dup unitCode), BP07:267 |
| `tenancyId` (tenancy_code) | RENTRACK at tenancy open | DORMCARE | 09:53, 05:13 |
| `tenantId` (tenant_code) | RENTRACK | DORMCARE | 09:49 |
| `propertyCode` | RENTRACK (format conflict, Q-ID-15) | DORMCARE | 09:31 |
| `inspectionId` | DORMCARE live; RENTRACK stub returns `INSP-<shortuuid>` until live-switch (format conflict, Q-ID-06/07) | RENTRACK on the live system | 18:13, 18:23, BP02:188 |
| `eventId` | sender of each event (uuid) | receiver | 18:23, BP07:272 |
| `seq` | sender, auto-increment per spaceRef, >= 1, never backward | receiver | 10:41, 18:23, 09:154 |
| Idempotency key | caller of each mutating request | callee | 10:45, 18:13 |
| DORMCARE internal IDs (asset, report, repair, schedule, task, evidence) | DORMCARE (formats undefined, Q-ID-13/14) | RENTRACK | D5:154-170, BP02:353 |
| RENTRACK internal codes (`CYC-`, `BILL-`, `CHG-`, `TXN-`, `ADJ`, rule/allocation/settlement/payment ids) | RENTRACK | DORMCARE (must never cross) | 09:63, 09:67, 09:71, 09:94, 09:114 |

Receiver-side existence checks are API responses, not cross-DB lookups: unknown `tenancyId` = 404 (10:33), unknown `spaceRef` = 404 (BP07:267).

### 3.2 Scalar formats already locked in the sources

| Level | Format | Example | Evidence |
|---|---|---|---|
| Property | `PROP-` + label | `PROP-001` (09) vs `PROP-GUADALUPE-01` (08/11), conflict Q-ID-15 | 09:31, 08:31, 11:13 |
| Unit | `U-` + label | `U-1205`; seed labels also `U-STU-SOLO`, `U-STU-SHRD`, `U-2BR-05`, `U-2BR-06` | 05:7, 10:7, 11:25 |
| Room | unit code + `-BR` + n | `U-1205-BR1` | 05:7, 08:35, 09:39 |
| Bed space | room code + `-B` + n | `U-1205-BR1-B2` (08 sample), `U-1205-BR1-B1` (09 sample) | 08:5, 08:37, 09:43 |
| Tenancy | `TEN-` + unit label + `-` + nn | `TEN-1205-03`; seeds also `TEN-SOLO-01`, `TEN-SHRD-01..02`, `TEN-2BR05-01..05`, `TEN-2BR06-01..06` | 05:7, 09:53, 11:25 |
| Tenant | `T-` + digits | `T-0001` (09) vs `T-001` (08) vs `T-01..T-06` (11 seeds), conflict Q-ID-16 | 09:49, 08:39, 11:23 |
| Bill | `BILL-<YYYY-MM>-<tenancy_code>` | `BILL-2026-10-TEN-1205-01` (internal, never crosses) | 09:67 |
| Cycle | `CYC-<YYYY-MM>` | `CYC-2026-09` (internal) | 11:17 |
| Charge | `CHG-<type>-<scope>` | `CHG-EL-COMMON` (internal) | 11:17, 09:71 |
| Payment ref | `TXN-<period>-<bill>-<suffix>` | `TXN-2026-10-120501-A` (internal) | 09:94, 09:100 |

Storage rule: codes are `TEXT UNIQUE NOT NULL`, internal PKs are `BIGINT GENERATED ALWAYS AS IDENTITY` (08:5). Codes are labels and are never authorization inputs (13:3, 09:146: "codes are labels, never authz inputs"). Ruling: "09 code formats" win where 08 and 09 disagree (09:164), so `PROP-001` / `T-0001` style is the dictionary-of-record; 08 and 11 have not been backfilled yet (09:164 flags 08 for a backfill pass). (inference on the seed mismatch: 11 predates the ruling)

### 3.3 ID prefixes for every entity that crosses the boundary

| Wire name | Prefix / format | Owner of the ID | Direction | Appears in | SQL column on receiver |
|---|---|---|---|---|---|
| `unitCode` | `U-<label>` | RENTRACK | OUT (request) | POST `/v1/inspection-requests` body (05:13) | held only inside DORMCARE reference tables, column undefined |
| `roomCode` | `U-<label>-BR<n>` | RENTRACK | OUT | same body (05:13) | undefined (D5 has no columns) |
| `spaceCode` | `U-<label>-BR<n>-B<n>` | RENTRACK | OUT | same body (05:13); path param on status GET (10:31) | `space_ref` style keys exist only on RENTRACK side (09:154) |
| `spaceRef` | format not found, triple vs single unresolved (Q-ID-02) | RENTRACK codes, asserted by DORMCARE | IN | `POST /v1/space-restrictions`, `/v1/space-clearances` bodies (05:18-19); status GET path (18:35) | `inbox.space_ref` (09:152), `space_seq.space_ref` (09:154), room/bed restriction triple (09:39, 09:43) |
| `tenancyId` | `TEN-<label>-<nn>` | RENTRACK | OUT, echoed IN | request body (05:13), charge body (05:17); also RENTRACK outbox aggregate (09:150) | validated by 404 lookup, stored inside payload JSON (09:152) |
| `tenantId` | `T-<digits>` (value shape open, Q-ID-18) | RENTRACK | OUT | request body (05:13) | payload JSON only |
| `inspectionId` | stub `INSP-<shortuuid>`; item-key sample implies `INSP-<n>-<n>`; live format open (Q-ID-06/07) | DORMCARE (live) | OUT response, echoed IN | response 201 `{inspectionId, status: PENDING}` (05:13), charge body (05:17) | `bill_item.item_key` = `damage:<inspectionId>` (09:71) |
| `evidenceIds` | `EV-...` only in stub sample `EV-STUB-01`; registry open (Q-ID-10) | DORMCARE | IN | charge body (05:17, 18:23) | stored as refs on Bill Item rows (BP02:488) |
| `eventId` | uuid | sender of the event | OUT + IN | all four events (18:23, BP07:261); JSON camelCase, SQL `event_id` | `inbox.event_id` TEXT PK (09:152) |
| `seq` | integer >= 1, monotonic per spaceRef | sender | OUT + IN | charge/restriction/clearance bodies (05:17-19); ordering key (10:45) | `inbox.seq` (09:152), `space_seq.last_seq` (09:154) |
| `occurredAt` | timestamp set to now on emit | sender | IN | restriction/clearance bodies (05:18-19) | `inbox.occurred_at` (09:152), `space_seq.last_occurred_at` (09:154) |
| Idempotency key | opaque string; transport unresolved, header `Idempotency-Key` vs body `idempotencyKey` (Q-ID-03) | caller | OUT + IN | 10:7 header vs 05:13/05:17 body | outbox `event_key` UQ for outbound (09:150) |
| `resultId` | original result id on replay | receiver | IN response | 200 `DUPLICATE_IGNORED` carries `resultId` (10:37) | `inbox.result` JSON (09:152) |
| service `kid` | `dormcare-k1` slot style | RENTRACK-issued credential | both directions | HMAC headers (BP07:352 relaying 13:35) | `services` registry (09:156) |

Prefixes that must never cross (reference class: nothing): `PROP-`, `CYC-`, `BILL-`, `CHG-`, `TXN-`, `ADJ`, rule/allocation/settlement/payment identifiers, session and audit ids, user/session uuids (09:136, 09:160), and every bigint identity PK (08:5, 10:7 "Never internal integer PKs", 18:31 "never serial PKs"). DORMCARE's own prefixes are not defined yet (Q-ID-13/14), so today the only safe rule is: anything DORMCARE invents stays inside DORMCARE until the YAML names it.

### 3.4 How IDs appear in integration payloads

- Wire shape is JSON with camelCase field names (`unitCode`, `tenancyId`, `inspectionId`, `eventId`, `spaceRef`); SQL columns are snake_case (`event_id`, `space_ref`, `tenancy_code`). Both spellings must be written down so Zod and Drizzle do not drift (BP07:277, H10 at BP07:360).
- Every reference is a scalar string in body and in path. Integers, floats and internal PKs are forbidden on the wire (10:7, 18:31). Money is the one numeric exception: integer centavos (`amountCentavos`) plus `currency: PHP`, never float (10:7).
- Exact field lists per event:

| Event | Endpoint | ID-bearing fields | Evidence |
|---|---|---|---|
| inspection.requested (OUT) | `POST {dormcareBase}/v1/inspection-requests` | `tenancyId`, `tenantId`, `unitCode`, `roomCode`, `spaceCode`, `idempotencyKey`; response `inspectionId`, `status: PENDING` | 05:13, 10:31, 18:13 |
| charge.verified (IN) | `POST /v1/verified-charges` | `inspectionId`, `tenancyId`, `evidenceIds`, `eventId`, `seq`, idempotency key | 05:17, 10:33, 18:15 |
| space.restricted (IN) | `POST /v1/space-restrictions` | `spaceRef`, `eventId`, `seq`, `occurredAt` | 05:18, 10:33 |
| space.cleared (IN) | `POST /v1/space-clearances` | `spaceRef`, `eventId`, `seq`, `occurredAt` | 05:19, 10:33 |
| status reconcile (pull) | `GET {dormcareBase}/v1/spaces/{spaceCode or spaceRef}/status` | path ref; returns `statusResult` / `dormcareSpaceStatus` (body shape not found) | 10:31, 10:41, 18:35, BP07:145 |

- Path params mirror the same refs: `/v1/units/{unitCode}`, `/v1/rooms/{roomCode}`, `/v1/bed-spaces/{spaceCode}`, `/v1/tenancies/{id}` (10:19, 10:21). Note `/v1/tenancies/{id}` is the one internal-looking path: its `{id}` must be the scalar tenancy code, not a bigint (inference from 10:7 plus 10:21; not stated explicitly - Q-ID-19).
- Validation lives in Zod `common.ts` as `codeRefs` regexes (10:41). The regex patterns themselves are not written anywhere in the sources (not found); authoring them in C2 is part of this spec's enforcement (section 6, E2).
- Rejections are ID-aware: 404 unknown tenancy (10:33), 404 unknown spaceRef (BP07:267), 409 STALE_REJECTED carries `storedSeq`/`storedAt` (10:37), 200 replay carries `resultId` and `duplicate: true` (10:37, 18:13).
- Refs are echoed verbatim: the charge body repeats the `tenancyId` and `inspectionId` RENTRACK issued/sent, never a reformatted variant (BP02:518, BP02:517).
- Golden and demo IDs to keep stable: statement `TEN-1205-01` totals 555000c (10:47); demo charge `TEN-1205-03` 75000c with evidence `EV-STUB-01` (18:23).

### 3.5 Format conflicts found (with rulings where one exists)

| # | Conflict | Sides | Status |
|---|---|---|---|
| C1 | Property code `PROP-001` vs `PROP-GUADALUPE-01` | 09:31 vs 08:31, 11:13 | Ruling exists: "09 code formats" win (09:164); 08 needs backfill (09:164), 11 seed not updated (inference) |
| C2 | Tenant code `T-0001` vs `T-001` vs `T-01` | 09:49 vs 08:39 vs 11:23 | Same ruling (09:164); seeds still off (inference) |
| C3 | Wire name `spaceCode` vs `spaceRef` (even inside 10: 10:31 vs 10:33) | 10:7, 10:31 vs 05:18, 10:33, 10:45, 18:35 | Unresolved, PD-6 / H11 (BP07:361, BP07:443) |
| C4 | Idempotency transport: header `Idempotency-Key` vs body `idempotencyKey` | 10:7, 10:45 vs 05:13, 05:17, 18:13 | Unresolved, PD-5 / H9 (BP07:359, BP07:442) |
| C5 | Key field named `key` vs `idempotencyKey` on the same charge endpoint | 10:33, 18:15 vs 05:17 | Unresolved, N15 (BP07:389) |
| C6 | `eventId` (JSON) vs `event_id` (SQL) | 10:33, 18:23 vs 09:152, 18:17 | Document both spellings, H10 (BP07:360) - ruling recommendation exists |
| C7 | Replay envelope: `duplicate: true` vs `DUPLICATE_IGNORED` + `resultId` | 18:13 vs 10:37, 18:17 | Unresolved, N3 (BP07:377) |
| C8 | `inspectionId` format: stub `INSP-<shortuuid>` vs item-key sample `verified:INSP-09-114` | 18:23 vs 08:49 | Unresolved, Q-ID-07 (found in this pass, not raised in BP02/BP07) |
| C9 | Charge ordering identity: per `inspectionId` + `verifiedAt` vs per `spaceRef` + `seq` | 18:15, 09:152 vs 10:45 | Unresolved, N7 (BP07:381) |
| C10 | Scope list two vs three (`rentrack:inspection:request` present or not) | 05:23, 18:17 vs 10:11 | Unresolved, H13 / PD-7 (BP07:363, BP07:444) |
| C11 | "Row ids uuid" vs bigint identity PKs | 13:3 vs 08:5 | Resolved: uuid only for users/sessions rows, graded PKs stay bigint (09:160 R4) |

---

## 4. External reference rules

### 4.1 DORMCARE storing RENTRACK references

1. Store codes as opaque text values exactly as received. Never a foreign key, never a dblink/foreign-table/linked-server path, never a query into RENTRACK's database. (18:31)
2. The five refs that arrive are `tenancyId`, `tenantId`, `unitCode`, `roomCode`, `spaceCode` plus `expectedMoveOut` (05:13). Which subset DORMCARE persists on Condition Record and Inspection is open (Q-ID-11, BP02:559).
3. Never mint, reformat, complete or infer a RENTRACK code. Format checks use the contract regexes only (10:41); existence checks happen on RENTRACK's side as 404 (10:33, BP07:267).
4. DORMCARE's Property Reference and Unit/Room Reference tables (D5:156-157) are mirrors keyed by RENTRACK codes. They may hold code + display name, refreshed from payloads; they are never authoritative and never a second registry for the same building (BP02:69 recommendation; code-drift risk named at BP02:72).
5. Rename protocol: none found (BP02:73, BP02:101). Until one exists, treat issued codes as immutable; a rename is a contract-level question, not a local UPDATE (inference).
6. If DORMCARE needs RENTRACK data that no payload carries (bills, balances, full property list), it must be added to the YAML contract first, never read directly. (18:31, inference)
7. Storing a RENTRACK ref implies a lifecycle obligation: when RENTRACK closes a tenancy and opens a new row on transfer (10:21), DORMCARE's stored `tenancyId` may point at the closed row. No notification of the new code was found (Q-ID-20, related to the move-in trigger gap at BP02:532).

### 4.2 RENTRACK storing DORMCARE references

1. Allowed stores, each with its refresh path:
   - `inbox.event_id` TEXT PK - dedup proof for every inbound event (09:152).
   - `space_seq.space_ref` + `last_seq` + `last_occurred_at` - ordering proof, written same-tx as the status flip (09:154, 09:23).
   - Room/bed restriction triple (`restriction_state`, `restricted_at`, `restriction_reason`, `last_dormcare_seq`) - INGEST is the only writer (09:39, 09:43, writer legend 09:32).
   - `bill_item.source_event_id` plus `item_key` = `damage:<inspectionId>` - ties a posted line to the DORMCARE event and inspection (09:71, 09:114).
   - `evidenceIds` - stored as opaque refs on Bill Item rows; registry undefined (BP02:488, Q-ID-10).
2. Validation of DORMCARE state happens through the API, never a direct read: `GET /v1/spaces/{ref}/status` before each assignment and nightly reconcile (10:31, 18:35).
3. Every copied field must be event-fed or reconcile-fed. Restriction state moves only via ordered events and the nightly compare where higher seq wins (09:23, 18:35). A copied field with no refresh path is a violation (anti-pattern AP-4).
4. RENTRACK never writes back into DORMCARE. Corrections arrive as new rows/events from the owner; RENTRACK's own corrections are reversals and new rows, balances recomputed by SUM on read (10:45).
5. DORMCARE IDs stored on RENTRACK rows are references, not keys: no business rule may depend on an inspectionId's format beyond matching it (inference from 18:31 plus 13:3 label rule).

### 4.3 Echo and correlation rules

- The receiver echoes sender-issued refs verbatim: `tenancyId` and `inspectionId` come back on the charge unchanged (BP02:517, BP02:518).
- Correlation paths: RENTRACK joins charge -> Bill Item via `inspectionId` in `item_key` and via `source_event_id` -> `inbox.event_id` (09:71); Bill Item -> statement via `bill_id` (09:71); inspection -> tenancy via the stored `tenancyId` on the request (05:13).
- No correlation step may require opening the other database. (18:31, inference)

### 4.4 Reference lifecycle rules

- IDs are minted once by the owner and never recycled or rewritten by the receiver (inference from 18:31 plus the append-only discipline at 09:30).
- Tenancy rows are append-only: transfer closes the old row and opens a new one, history never UPDATEs (09:53, 10:21). Whether the new row gets a fresh `tenancy_code` is not stated; the history sample shows `transfer_out` on `TEN-1205-01` and `transfer_in` on `TEN-1205-07`, which is consistent with a new code (09:130). Open: Q-ID-20.
- Event IDs are never reused; inbox PK enforces it (09:152). Seq never goes backward (09:154).

---

## 5. Prohibited anti-patterns

Each entry: the rule, the source, and how review detects it (checklist IDs in section 6).

| # | Anti-pattern | Why prohibited (evidence) | Detected by |
|---|---|---|---|
| AP-1 | Direct cross-DB writes or reads: connecting to the other system's Postgres/Neon, cross-group SQL user, linked server, foreign table, direct SELECT | Fence: separate DBs, REST only, no cross-group SQL user, no foreign table, no direct SELECT (18:31); JC:184 | E1 |
| AP-2 | Shared tables or shared schemas: one table (or schema/branch) that both groups write | "DORMCARE (Group 5) is a REST peer, never a shared table" (18:3); no shared Postgres/Neon branch (18:31); do not merge across DBs (BP02:68, BP02:93) | E1, E4 |
| AP-3 | ID generation outside the owner: minting `U-`/`TEN-`/`T-` codes on the DORMCARE side, minting `inspectionId`/`eventId`/`seq` on the receiving side, or re-deriving a code from another field | Scalar refs only and fence (05:7, 18:31); generator table in section 3.1; inspectionId ownership question shows why (BP02:188). Partly inference: no source sentence says "never mint a foreign ID" verbatim, but it is the direct reading of "scalar string refs only, never serial PKs" plus the fence | E2, E3, E7 |
| AP-4 | Denormalized copies that drift: storing foreign data with no named owner and no refresh path (event seq or reconcile), or dual-writing state that the owner also writes | Code-drift risk named (BP02:72); truth split requires one owner (18:35); allowed copies all carry refresh paths (09:23, 09:152, 09:154); Repair cost vs Verified Charge vs Bill Item divergence already flagged (BP02:206) | E4 |
| AP-5 | Internal integer/serial PKs, Drizzle models, or migration files crossing the boundary; bigint values where a code belongs | "Never internal integer PKs" (10:7); "never serial PKs, Drizzle models, migration files" (18:31) | E2, E6 |
| AP-6 | Using codes as authorization inputs (trusting `U-...`/`TEN-...` strings for access decisions) | Codes are labels, never authz inputs (13:3, 09:146); scope and property predicates decide (10:19, 13:7 via 10:11) | E9 |
| AP-7 | Mutating posted rows instead of issuing new events/rows: voiding a charge from DORMCARE, editing a Bill Item, rewriting history | Append-only and corrections-as-new-rows (10:45, 09:30); no void/refund path found, so none may be improvised (BP02:568) | E9 |
| AP-8 | Adding or renaming an ID field in code without the contract: new payload fields, renamed wire names, new prefixes outside `/v1/` additive rules | Additive-only inside `/v1/`, breaking = `/v2/`, disputes via Group 4 YAML+Zod only (10:7, 18:19) | E5, E8 |

---

## 6. How this document is enforced in review

Enforcement points (all pre-existing, this doc plugs into them):

- Contract freeze at gate G2: `openapi.yaml` frozen, Zod mirrors it, CI fails on drift (BP07:38, BP07:40, 10:39).
- Group 5 signed YAML checklist with verbatim scopes and codes before any live wiring (18:19, item 1 of the live-switch checklist at 18:27).
- Live-switch checklist, five items, all required (18:27, mapped at BP07:325-331).
- Violation handling baked into the fence: reject the path, fall back to the stub, audit, escalate (18:31).

### 6.1 Review checklist (run on every PR touching `contracts/`, integration code, migrations, or seed data)

| ID | Check | Method | Pass condition |
|---|---|---|---|
| E1 | Fence | grep/rg both repos for `dblink`, `postgres_fdw`, `FOREIGN TABLE`, connection strings pointing at the other side's database, shared schema names, `cross-db` aliases; review DB roles in migrations | zero hits; both sides connect only to their own DB (18:31) |
| E2 | ID purity in payloads | run the Zod integration schemas against fixtures: every code field must match its `codeRefs` regex (10:41); integer/uuid/bigint values for `unitCode`/`roomCode`/`spaceCode`/`tenancyId`/`tenantId` must fail; every field must exist in the YAML | fixtures pass, negative fixtures fail (inference: negative fixture set is this spec's addition to C2) |
| E3 | Owner-only writes | for each code column, compare the writer set against the owner table (section 3.1) and the writers legend (09:32); INGEST may write only the restriction triple and inbox/space_seq rows (09:39, 09:152, 09:154) | no column written by a non-owner writer |
| E4 | Copy registry | list every column whose value originates in the other system (section 4.1/4.2 allowed list); each row must name owner + refresh path (event seq or reconcile job) | any copy without a refresh path is a reject (AP-4) |
| E5 | One wire name per identifier | diff wire names in YAML against the resolution register: `spaceRef` vs `spaceCode` (PD-6), `key` vs `idempotencyKey` (N15), `eventId` vs `event_id` documented (H10) | no unresolved naming row ships in the frozen YAML (BP07:442-444) |
| E6 | Examples and golden data | validate `examples/1205-split.json` plus one example per integration event against the YAML and Zod (BP07:247) | no internal integer PK appears in any example (10:7) |
| E7 | Fence and reference tests | run the stub contract tests: ST-06 unknown reference 404, ST-09 inspection dedup, ST-13 unknown tenancy, ST-16 cross-read rejected and audited, ST-02 replay, ST-03 stale seq (BP07:306-316) | all green before freeze and before live-switch |
| E8 | Signed checklist | compare Group 5's signed checklist against the YAML: scope strings byte-for-byte, ID field list byte-for-byte (BP07:327) | signature present, byte-compare clean |
| E9 | PR question set (human review) | six questions per integration PR: (1) which side owns each new field, (2) who mints each new ID, (3) does any new column copy foreign data and what refreshes it, (4) does any code cross that the YAML does not name, (5) is any code used for authz, (6) is any posted row edited instead of appended | all six answered in the PR description with file:line citations |
| E10 | Violation handling | if any check fails: reject the change, fall back to the stub, write the audit row, escalate per the fence | documented per 18:31 |

### 6.2 Gate mapping

| Gate | What of this doc must be true | Source of the gate |
|---|---|---|
| C1/C2 authoring start | section 3 naming register resolved (PD-5, PD-6, N15) | BP07:434, BP07:442-443 |
| G2 contract freeze | E1-E7 green, no unresolved naming row, codeRefs regexes authored | BP07:38, BP07:243-250 |
| Group 5 sign-off | E8 done, scope count decision (PD-7) recorded | 18:19, BP07:444 |
| Live-switch | all five checklist items plus E1 green on live URL | 18:27 |
| Demo day | fence test ST-16 documented as designed; stub path unchanged | 18:31, 18:27 item 5 |

---

## 7. Open questions about IDs (exhaustive from the sources)

Grouped by who answers. Every entry cites what it is from; "found in this pass" means this file surfaced it, it was not raised in BP02/BP07.

### 7.1 Wire naming and transport (owner: Group 4, Group 5 sign-off)

| ID | Question | Evidence | Blocks |
|---|---|---|---|
| Q-ID-01 | One wire name for the space reference: `spaceCode` or `spaceRef`? The mismatch exists inside 10 itself. | 10:31 vs 10:33, 10:45, 18:35; H11 BP07:361 | C1 integration paths, status endpoint (PD-6 BP07:443) |
| Q-ID-03 | Idempotency transport: header `Idempotency-Key` only, body `idempotencyKey` only, or alias with precedence? And does inbound require the header in addition to `eventId`? | 10:7, 10:45 vs 05:13, 05:17, 18:13; H9 BP07:359 | C3 event catalog (PD-5 BP07:442) |
| Q-ID-05 | Same field named `key` (10:33, 18:15) vs `idempotencyKey` (05:17) on the charge body. | N15 BP07:389 | C1/C2 charge schema |
| Q-ID-08 | One replay envelope: `duplicate: true` (18:13) or 200 `DUPLICATE_IGNORED` with `resultId` (10:37)? | N3 BP07:377 | C1 responses, ST-09 |
| Q-ID-09 | Ordering identity for `charge.verified`: per `inspectionId` + `verifiedAt` (18:15, matches 09:152 where `space_ref` is NULL for charges) or per `spaceRef` + `seq` (10:45)? | N7 BP07:381, 09:152 | C3 catalog, inbox design |
| Q-ID-24 | Scope list: two scopes (05:23, 18:17) or three including `rentrack:inspection:request` (10:11, 10:31)? | H13 BP07:363, PD-7 BP07:444 | Group 5 signed checklist |

### 7.2 ID generation and ownership (owner: merge team)

| ID | Question | Evidence | Blocks |
|---|---|---|---|
| Q-ID-06 | Who mints `inspectionId` on the live system: DORMCARE, or does the RENTRACK stub's `INSP-<shortuuid>` behavior carry over? Live behavior must match the stub or replays will fork. | BP02:188, 18:23 | live-switch, idempotency semantics |
| Q-ID-07 | `inspectionId` format: stub `INSP-<shortuuid>` (18:23) vs item-key sample `verified:INSP-09-114` (08:49). Found in this pass. | 18:23, 08:49, 09:71 | bill_item `item_key` regex, golden examples |
| Q-ID-02 | `spaceRef` format and grain: triple (`unitCode` + `roomCode` + `spaceCode`) or one scalar? What grain does a restriction carry - room blocks all beds, bed blocks one? | BP02:326, BP02:569 (OQ-18); 05:18 | C1 restriction schema, reconcile queries |
| Q-ID-17 | Does `propertyCode` cross the boundary at all? DORMCARE has a Property Reference entity (D5:156) but no payload carries a property code (05:13 field list). Found in this pass. | D5:156, 05:13, BP02:63-70 | DORMCARE reference table keying |
| Q-ID-18 | What value does `tenantId` carry on the wire: `tenant_code` (`T-0001`) or an internal id? 10:7 lists it as a scalar string ref but never shows a value. Found in this pass. | 10:7, 09:49 | C1 charge/request schemas |
| Q-ID-19 | `/v1/tenancies/{id}`: is `{id}` the scalar tenancy code or a PK? (inference: must be the code per 10:7, not stated at 10:21). Found in this pass. | 10:7, 10:21 | C1 path parameters |

### 7.3 Reference storage and linkage (owner: merge team, prof for OQ-1)

| ID | Question | Evidence | Blocks |
|---|---|---|---|
| Q-ID-10 | Evidence registry: what `evidenceIds` point to (photo URLs, condition-record ids, report ids), where hosted, retention, who may fetch. Field crosses today with no store behind it. | BP02:561 (OQ-10), BP02:524, 05:17 | auditability of every charge |
| Q-ID-11 | Which scalar refs does DORMCARE persist on Condition Record and Inspection: `tenancyId` alone, or plus `tenantId` plus the space triple? | BP02:559 (OQ-8); request carries five (05:13) | DORMCARE DDL |
| Q-ID-12 | Baseline identity: flag on Condition Record, baseline Inspection ID pointer, or time-range query; plus the proposed `baselineInspectionId` / `baselineConditionIds` payload fields that do not exist yet. | BP02:560 (OQ-9), BP02:533 | D7 flow doc, C1/C3 if fields are added |
| Q-ID-20 | Tenancy transfer mints a new row (10:21) and history shows a new code (`TEN-1205-01` out, `TEN-1205-07` in, 09:130): how does DORMCARE learn the new `tenancyId`, and is there a move-in/tenancy-changed trigger at all? Move-in trigger gap: BP02:532, BP02:558 (OQ-7). Found in this pass as an ID-lifecycle consequence. | 09:130, 10:21, BP02:532, BP02:558 | Step 0 to Step 1 handoff, baseline capture |
| Q-ID-21 | Damage path wiring: `item_key` = `damage:<inspectionId>` and `source_event_id` -> inbox link are designed but still open questions in the dictionary (OQ6), including who creates the final bill when the cycle is already posted. | 09:71, 09:168 (OQ6), BP02:570 | billing ingest of charges |
| Q-ID-22 | Does a rename/subdivision of a space code have any protocol? Ordering covers seq staleness, not code renames. | BP02:73, BP02:101 | long-running restrictions across refactors |

### 7.4 DORMCARE-side formats (owner: Group 5)

| ID | Question | Evidence | Blocks |
|---|---|---|---|
| Q-ID-13 | Asset identity: code format, per-space uniqueness, shared vs private assignment, retire vs delete, duplicate handling. | BP02:567 (OQ-16), D5:47 | recurring-detection key (asset + category) |
| Q-ID-14 | No ID format exists for any of the 14 DORMCARE entities (asset, condition record, damage report, inspection, repair, schedule, task, category, classification, verified charge, restriction/clearance, repair history) - PK style, prefix, or uuid, nothing is defined. | D5:154-170, BP02:353, BP02:571 | DORMCARE DDL, any future field that names one of these on the wire |
| Q-ID-10b | `EV-` prefix exists only as a stub sample (`EV-STUB-01`); the real evidence id format is undefined. | 18:23, BP02:524 | same as Q-ID-10 |

### 7.5 Format conflicts inside the RENTRACK record (owner: Group 4)

| ID | Question | Evidence | Blocks |
|---|---|---|---|
| Q-ID-15 | Property code `PROP-001` vs `PROP-GUADALUPE-01`. Ruling "09 code formats" exists (09:164) but 08 and 11 still carry the old value; confirm the ruling and backfill. | 09:31, 08:31, 11:13, 09:164 | seeds, golden examples, any propertyCode payload (Q-ID-17) |
| Q-ID-16 | Tenant code `T-0001` vs `T-001` vs seed `T-01..T-06`. Same ruling, same backfill gap. | 09:49, 08:39, 11:23, 09:164 | seeds, `tenantId` wire value (Q-ID-18) |
| Q-ID-19b | Regexes for every code ref (`codeRefs` in Zod `common.ts`) are named but never written. Found in this pass: patterns are not in any source. | 10:41, BP07:27 (no contract artifacts exist) | E2 enforcement, C2 authoring |
| Q-ID-21b | Dictionary OQ1-OQ8 carryover: BP02 recorded that detail was missing from its four sources (BP02:570); the detail exists at 09:168. The ID-relevant one is OQ6 (damage path ids). The rest (rate time-range, rule priority, contacts, charge freeze, deposit lifecycle, cycle lifecycle, booking race) are not identifier questions. | 09:168, BP02:570 | dictionary freeze; recorded here so the carryover is not re-searched |

### 7.6 Adjacent value-vocabulary questions (not identifiers, listed so nothing ID-shaped is dropped)

- Damage workflow first stage `REPORTED` vs the system-name label; Inspection state machine beyond `PENDING`; authorized-resolution vocabulary. (BP02:562, OQ-11; 18:13, D5:58, JC:139)
- Classification as lookup table vs CHECK; who may set each value. (BP02:563, OQ-12)
- Restriction reason coded vs free text, and what `serious` means. (BP02:569, JC:196)
- Zero-amount verified charge policy (`amountCentavos >= 0` at 18:15 vs `amount <= 0` is 422 at 10:33). (BP07:384, N10)

---

## 8. Writer notes and limits

- Every sentence without a citation is analysis, an inference, or a proposal, and is marked as such. Where sources are silent, this file says not found rather than inventing formats, columns, or rules.
- Line numbers refer to the files as read on 2026-10-02. Re-verify anchors if a source moves.
- Q-ID-07, Q-ID-17, Q-ID-18, Q-ID-19, Q-ID-19b, Q-ID-20 and the Q-ID-14 gap statement were found during this pass; they are new rows, not restatements of BP02/BP07.
- Consumers of this file: C1 `openapi.yaml` and C2 Zod schemas (field names and prefixes, BP07:36-41), C3 event catalog (envelope identity semantics, BP07:254-277), C4 integration rules (fence and live-switch, BP07:321), the D1 merged ERD package (ownership columns and cross-boundary refs), and the D7 damage integration flow doc (tenancy linkage IDs).
- This file changed nothing outside its own path; workspace memory files were not touched because the swarm write fence allowed only this file.

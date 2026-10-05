# C04 - Module Boundaries and Ownership Spec for Lintel (fused single app)

Status: DRAFT v1.0, written Sat 2026-10-03. Updated 2026-10-02 (fix wave); updated 2026-10-03 (RV fix pass): outbox aligned to the retained internal worker stance (2.2.3, 6.2); source_event_id noted internal-only (6.2). Writer agent, consolidation swarm (C-series).
Write scope: this file only. Everything else read-only; no memory files touched because the swarm write fence allows only this path.
Context of record: ONE fused software named Lintel, one application, one PostgreSQL database, one user interface (`README:68-71`, `AGENTS:8`). The Branch-A blueprint folders (`.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` and `...-BLUEPRINT-V2/`) are superseded input: their two-app, REST-fence analysis is read for facts that survive fusion, not applied as target architecture.
Conformance: plain markdown, ASCII only, hyphens only, no emoji, no em dash. Analysis no source states is marked `[INF]`; proposals this file makes are marked `[D]`. Line numbers refer to files as read on 2026-10-03.

---

## 0. Reading key

### 0.1 Citation keys

| Key | File |
|---|---|
| `BG` | `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md` |
| `README` | `DBMS/Project/04-Joint-Project/README.md` |
| `AGENTS` | `DBMS/Project/04-Joint-Project/AGENTS.md` |
| `CONTRIB` | `DBMS/Project/04-Joint-Project/CONTRIBUTING.md` |
| `OWNERS` | `DBMS/Project/04-Joint-Project/.github/CODEOWNERS` |
| `DM03` | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |
| `API05` | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| `DD09` | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| `API10` | `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md` |
| `D5` | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| `OWN10` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/10-data-ownership-identifiers.md` |
| `BRIEF06` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/06-fused-product-brief.md` |
| `UI13` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/13-ui-ux-spec.md` |
| `FUS03` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| `DOC02` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` |

### 0.2 Markers

- `[INF]` - inference: a direct reading of cited sources that no source states verbatim.
- `[D]` - proposal: new content introduced here, ratifiable or rejectable by the team.
- Not-found claims say "not found" rather than guessing. Where a fact is relayed through a blueprint file instead of read at the origin, the relay line is cited (example: `08` DDL facts via `OWN10:168`).

### 0.3 At a glance

| Question | Answer | Status |
|---|---|---|
| Module count | 3: Lintel Ledger (rental/billing), Lintel Upkeep (property care), shared core (section 2) | Map `[D]`, contents sourced |
| Table split | 16 + infra (rental side) / 14 (care side) / auth-infra (shared) | Sourced (`DM03:11-18`, `D5:154-169`, `DD09:132-156`) |
| Ownership rule | One writer per folder, one owner per table, no orphan modules | Rule exists for folders (`CONTRIB:40-46`); module extension `[D]` |
| ID scheme | Locked scalar formats kept as-is; care-side formats still undefined (Q-ID-14) | Sourced (`OWN10:153-168`) + gap |
| Naming | LOCKED 2026-10-02 Option B: Lintel Ledger (rental/billing) + Lintel Upkeep (condition/maintenance) | Section 5; Updated 2026-10-02 (fix wave) |
| Old ownership table | Fence, wire, and mirror rows moot; minter, format, append-only, truth-split rows survive | Section 6 |

---

## 1. What fusion changed (baseline for every rule below)

- Fused decision: one application, one PostgreSQL database, one user interface, both modules joined by real foreign keys in a single schema instead of a REST boundary (`README:68-70`). Rental money truth and property condition truth remain separate module responsibilities inside that one database (`README:70-71`).
- Planning docs describing two applications joined by REST are inputs, not the target (`AGENTS:8-10`).
- Under the old Option B analysis (the shape now in force): the REST boundary, HMAC service auth, cross-system inbox/outbox, seq ordering, stub, and reconcile job are deleted or reduced to in-process calls (`FUS03:120`); mirror reference tables become direct FKs (`FUS03:140`); one transaction can now span tenancy, condition, and billing (`FUS03:154`); CODEOWNERS must be rewritten around modules instead of apps (`FUS03:126`).
- What does not change with fusion: the entity inventory, the scalar code formats, the append-only discipline, the money rules, and the truth split as a responsibility boundary (`README:70-71`). Those are consolidated in sections 2, 4, and 6.
- The repo today holds no application code: README, license, contributing guide, agent constitution, `.github/` kit, docs skeleton with stub READMEs, the locked brand guide, and placeholder `contracts/` and `db/` (`README:49-56`). Everything in sections 2-4 describes what Phase 1 scaffolds, not what exists.

---

## 2. Module map

### 2.1 Module model

| Module | Locked display name 2026-10-02 Option B (BG:65 open pick superseded by lock) | Purpose | Owns |
|---|---|---|---|
| M-RENT | Lintel Ledger (rental/billing module) | Space configuration, occupancy, tenancy, rent, utility allocation, payments, statements, ledgers | 16 graded tables + rent-side services + rent-side pages |
| M-CARE | Lintel Upkeep (property care module) | Assets, condition, damage workflow, inspections, repairs, preventive maintenance, restriction and clearance truth | 14 care tables + care services + care pages |
| M-CORE | shared core | Auth, sessions, users and property grants, audit log, app shell, cross-module service functions | auth/infra tables + shell and ops pages + the seams |

Provenance: the module split itself is sourced - M1 Rental and Billing, M2 Property Care, M3 Integration fabric (`BRIEF06:127-135`). Under fusion, M3 stops being a wire and becomes the shared core plus internal seams: M3 owned contract artifacts, not entities, and no tables and no UI (`BRIEF06:135,153`), so its successor inherits exactly the cross-module functions and the infra tables. `[INF]` for the rename M3 -> M-CORE.

Code path proposal `[D]`: one app tree with module folders, module-scoped:

```text
app/
  rent/     <- M-RENT services, routes, pages, module tests
  care/     <- M-CARE services, routes, pages, module tests
  core/     <- M-CORE auth, sessions, users, audit, shell, seams
db/migrations/ db/seeds/ db/verify/
contracts/  docs/
```

This extends the Branch-B sketch `app/ <- db/ api/ web/ seeds/ (single stack, no rentrack/dormcare split)` (`DOC02:249`) with a module layer, and fills the empty application-module slot in CODEOWNERS (`OWNERS:35-39`). Folder names stay generic and unbranded (section 5.4).

### 2.2 Tables per module

#### 2.2.1 M-RENT (Lintel Ledger): 16 graded entities + money/history

Structure (`DM03:13`, `DD09:29-43`):

| Table | Code column and format | Writers legend (`DD09:7`) |
|---|---|---|
| property | `property_code` `PROP-001` (`DD09:31`) | LANDLORD, SEED |
| unit | `unit_code` `U-1205` (`DD09:35`) | LANDLORD, SEED |
| room | `room_code` `U-1205-BR1` (`DD09:39`) | LANDLORD, SEED; restriction triple written by INGEST only (`DD09:39`) |
| bed_space | `space_code` `U-1205-BR1-B1` (`DD09:43`) | LANDLORD, SEED; restriction triple INGEST only |

People and agreements (`DM03:14`, `DD09:49-57`): tenant (`T-0001`), tenancy (`TEN-1205-03`, append-only transfer, one space level per row), rental_rate (versioned rows, `DD09:57`).

Billing (`DM03:15`, `DD09:63-83`): billing_cycle, bill (`BILL-<YYYY-MM>-<tenancy_code>`), bill_item (item_key `rent | util:<id> | damage:<inspectionId> | adj:<n>`, `DD09:71`), utility_charge, allocation_rule, utility_allocation.

Money and history (`DM03:16`, `DD09:87-130`): payment (`TXN-...` ref unique), deposit_settlement, occupancy_history (append-only, `DD09:128`).

#### 2.2.2 M-CARE (Lintel Upkeep): 14 entities

Source list `D5:154-169`, repeated at `BRIEF06:152`. No columns, keys, or cardinalities exist for any of them yet (`BRIEF06:152`, `OWN10:33`); the merged ERD designs them (`BRIEF06:152`).

| Entity | Planned role | Fusion effect |
|---|---|---|
| Property Reference | mirror keyed by rent codes (`OWN10:236`) | Collapses into FK to `property` `[INF]` (`FUS03:140`) |
| Unit / Room Reference | mirror (`OWN10:236`) | Collapses into FK to `unit`/`room`/`bed_space` `[INF]` (`FUS03:140`) |
| Property Asset | asset registry per space (`D5:158`) | Stays care-owned, FK to space tables `[INF]` |
| Condition Record | condition snapshot (`D5:159`) | care-owned; baseline link to tenancy becomes a real FK (`FUS03:143`) |
| Damage Report | structured issue report (`D5:160`) | care-owned |
| Inspection | move-in/move-out record (`D5:161`) | care-owned; `inspectionId` still mints here (section 4.4) |
| Repair | repair action and cost (`D5:162`) | care-owned |
| Maintenance Schedule | recurring schedule (`D5:163`) | care-owned |
| Maintenance Task | auto-generated task (`D5:164`) | care-owned |
| Issue Category | issue type lookup (`D5:165`) | care-owned |
| Damage Classification | 4-way classification (`D5:166`) | care-owned; the `tenant-caused` gate stays a care rule that rent enforces (`OWN10:104`) |
| Verified Charge | confirmed chargeable amount (`D5:167`) | care-owned; posting a bill item becomes an internal call into M-RENT (`OWN10:74`, `FUS03:120`) |
| Restriction / Clearance | space availability truth (`D5:168`) | care authors the truth; the written `restriction_state` columns live on `room`/`bed_space` in M-RENT (`DD09:39,43`) `[INF]` (writer becomes the care seam, section 2.6) |
| Repair History | log per asset (`D5:169`) | care-owned, append-only |

#### 2.2.3 M-CORE: infra tables

From `DD09:132-156`: `app_user`, `user_property_access`, `sessions`, `audit_log`, plus the retired wire machinery `inbox`, `space_seq`, `services`, `service_nonce` and the retained internal worker `outbox` (`DD09:148-156`).

Disposition of the wire tables under fusion `[D]`, pending an ADR:

- `inbox`/`space_seq` existed to carry events across two databases with dedup and ordering (`DD09:150-154`; deletion list at `FUS03:120`). With no second system, retire them as wire machinery; keep the idempotency discipline they enforced (section 4.1) as ordinary unique constraints and function-level keys (`API10:45`).
- `outbox` is RETAINED as the app's internal worker mechanism (notifications, retry, dead-letter); only the cross-system bridge is retired, not the table. Topic stays `reminder` only, and the billing tx keeps its outbox insert (C01:100, C02:238, C03:280).
- `services` + `service_nonce` (HMAC service registry) lose their boundary (`FUS03:134`: HMAC service-auth is deleted; single-app session auth must be designed fresh). Retire `[D]`.
- `audit_log` stays M-CORE, append-only, trigger-protected (`DD09:146`).
- The DB writers legend survives with one rename: `INGEST = DORMCARE inbound` (`DD09:7`) becomes the M-CARE seam writer, same columns, same one-tx-plus-audit rule (`DD09:23`). `[INF]`

No table is left unassigned: 16 + 14 graded + infra all map to exactly one module (section 3.2). `[INF]` that the count matches `16 + 14 + infra` per `FUS03:119`.

### 2.3 Services (API surface) per module

All paths are the planned OpenAPI surface (`API10:3` authority: `openapi.yaml` + Zod; contract not authored yet, `AGENTS` status table).

| Module | Endpoints | Evidence |
|---|---|---|
| M-CORE | `POST /v1/auth/login`, `POST /v1/auth/logout`, `GET /v1/auth/me`, `POST /v1/auth/users`, `GET /v1/auth/users` | `API10:17` |
| M-CORE | `GET /v1/audit-log` (admin) | `API10:29` |
| M-RENT | properties/units/rooms/bed-spaces CRUD + `GET /v1/occupancy` | `API10:19` |
| M-RENT | tenants, tenancies assign/transfer/close/history | `API10:21` |
| M-RENT | billing cycles, runs, utility-charges, allocations | `API10:23` |
| M-RENT | statements | `API10:25` |
| M-RENT | payments, bills | `API10:27` |
| M-RENT | history occupancy/billing/payments | `API10:29` |
| M-CARE | no endpoints authored yet; DORMCARE query keys, schemas, and OpenAPI paths belong to the contracts work and do not exist (`UI13:492`, `OWN10:34`) | gap |
| seam (old M3) | old OUT `POST {dormcareBase}/v1/inspection-requests` and status GET (`API10:31`); old IN `POST /v1/verified-charges`, `/v1/space-restrictions`, `/v1/space-clearances` (`API10:33`) | under fusion these become internal module routes or in-process calls `[INF]` (`FUS03:120`); keeping them as HTTP paths is a decision for the contract owner `[D]` |

Route count for the UI: 12 inherited + 7 care screens + 1 optional tenant screen = 19 or 20 (`UI13:311`).

### 2.4 Pages per module

Sidebar grouping of record (one shell, three groups) at `UI13:303`:

| Module | Pages | Evidence |
|---|---|---|
| M-CORE | `/login` (public, role redirect) | `UI13:274` |
| M-CORE | app shell: sidebar with module groups, property selector, user menu | `UI13:319` |
| M-CORE (Ops group) | `/inbox`, `/audit`, `/users` | `UI13:303` (Ops = Inbox, Audit, Users) |
| M-RENT | `/` Dashboard, `/occupancy`, `/spaces`, `/tenancy`, `/billing`, `/statements/:tenancyId/:cycleId`, `/payments`, `/history` | `UI13:303`, detail rows `UI13:275-282` |
| M-CARE | `/app/assets`, `/app/damage`, `/app/inspections`, `/app/repairs`, `/app/maintenance`, `/app/verified-charges`, `/app/restrictions` | `UI13:293-299` |
| M-RENT | optional `/tenants` gap screen (C2 open) | `UI13:58`, `UI13:311` |
| cross | Dashboard shows care tiles (pending damage reports, overdue maintenance) alongside rent tiles | `UI13:304` `[INF]` so Dashboard is shared content in a rent-grouped slot |
| tenant view | statements list plus one damage-submit form if C1 ratified; everything else hidden and server-enforced | `UI13:305` |

### 2.5 Flows per module

M-RENT flows (`UI13` section 2):

| Flow | Steps in brief | Evidence |
|---|---|---|
| Onboarding | login -> role redirect -> configure property, unit, room, beds, rates -> tenancy assign with 409 fix links | `UI13:65-84` |
| Occupancy board | unit/room/bed grid, restricted badge read-only, assign jumps to tenancy | `UI13:86-103` |
| Billing run | charges setup -> wizard with idempotency key -> run -> zero-variance check -> result table | `UI13:105-126` |
| Statements | list -> detail -> lines with rule and basis -> verified-charge line -> immutable print with MISMATCH guard | `UI13:128-148` |
| Payments | derived bill states -> record payment -> 409 DUPLICATE_TXN link | `UI13:150-166` |

M-CARE flows (`UI13` section 2):

| Flow | Steps in brief | Evidence |
|---|---|---|
| Damage intake | report form -> status REPORTED -> detail with status chain | `UI13:168-183` |
| Inspection | move-in baseline; move-out close triggers request -> inspection record -> baseline vs final compare | `UI13:185-200` |
| Repair | FOR REPAIR -> repair record with cost -> REPAIRED -> CLOSED, never delete prior records | `UI13:202-218` |
| Charge verification | classification -> tenant-caused only -> emit charge -> apply/duplicate/stale outcomes | `UI13:220-241` |
| Restriction and clearance | care records serious issue -> restriction applied -> assignment blocked 409 -> clearance -> AVAILABLE | `UI13:243-260` |

Cross-module loops (the two flows that justify the fusion):

| Loop | Steps | Evidence |
|---|---|---|
| Move-out loop | tenancy ending -> inspection compares against move-in baseline -> verified charge returns -> posted on final statement and settled | `BRIEF06:87` |
| Availability loop | serious unresolved issue -> restriction blocks reassignment -> repair and clearance -> space AVAILABLE | `BRIEF06:88` |

Under fusion both loops run in one database: one transaction can span tenancy + condition + billing (`FUS03:154`), and the previously forbidden "hold a tx across HTTP" constraint disappears with the HTTP hop (`API10:45` rule 4). Ordering guarantees that seq provided become ordinary write ordering inside the seam `[INF]`.

### 2.6 The seam (what replaces the integration fabric)

The seam is M-CORE code that used to be the wire. Three seam functions, all sourced from the four-event contract:

1. Request inspection at move-out: old OUT body carried `tenancyId`, `tenantId`, `unitCode`, `roomCode`, `spaceCode`, `expectedMoveOut` and returned `inspectionId` + `PENDING` (`API05:13`). Under fusion these stay the arguments passed from M-RENT into M-CARE, now as scalars or FKs `[INF]`.
2. Post verified charge into billing: care mints the charge; rent appends exactly one bill item to the final statement in one tx with audit (`OWN10:74`, `DD09:114`). Kept as a call, not an HTTP ingest `[INF]`.
3. Restriction / clearance flip: care authors truth; the `restriction_state` triple on `room`/`bed_space` plus `occupancy_history` rows are written by the seam writer in one tx with audit (`DD09:23`).

Guard behavior that must survive as function-level discipline `[D]`, evidence for each in brackets: idempotency keys on billing runs, assign/transfer/close, payments (`API10:45`); uniqueness as DB constraints (`DD09:25`); append-only corrections as new rows (`API10:45` rule 5); the `tenant-caused` gate on charges (`API10:33`). What can go: HMAC headers, nonce, kid, scope strings, STALE_REJECTED seq logic, DUPLICATE_IGNORED envelopes, reconcile pulls (`API10:33,45`; deletion scope at `FUS03:120,134`) `[INF]` each is a wire artifact.

---

## 3. Internal ownership rules

### 3.1 Rules already binding in the repo (read first)

- One writer per folder: each path has exactly one authoring owner in CODEOWNERS; "A thing two people own is a thing nobody owns"; integration changes that span modules get one reviewer from each module (`CONTRIB:40-46`).
- Module ownership may not be bypassed: "Do not bypass module ownership. Migrations, seeds, schema, and contract files have one owner each; no orphan tables and no direct edits to applied migrations. A fix to shipped DDL is a new migration." (`AGENTS:84-86`).
- No self-merge: every change lands through a PR with one approval from the CODEOWNERS path owner (`AGENTS:97-98`); no self-approval (`CONTRIB:82`); contract changes get a second reviewer (`AGENTS:152`, `CONTRIB:83-85`).
- Contract kept whole: openapi.yaml and Zod change together in one commit through a dedicated PR; additive within a version (`CONTRIB:91-96`).
- Migrations ordered and immutable once applied (`CONTRIB:35`); docs layers one writer per folder (`CONTRIB:30`); historical source folders read-only, never edited (`CONTRIB:36`, `README:108-110`).
- Current CODEOWNERS state: governance, `/contracts/`, `/db/`, `/docs/`, `/docs/decisions/`, `/docs/06-brand/`, catch-all all owned by `@cikeyz`; `/docs/07-testing/` by `@AlfonsoPaulo`; application-module slots empty pending the module map (`OWNERS:14-42`).

### 3.2 Folder-to-writer matrix for the fused app `[D]`

Proposal, filling `OWNERS:35-39` and rewriting app ownership around modules as `FUS03:126` requires:

| Path | Writer | Reviewer | Basis |
|---|---|---|---|
| `app/rent/` | Group 4 (former RENTRACK members) | M-CARE owner for seam-touching PRs | M1 owner Group 4 (`BRIEF06:131`) |
| `app/care/` | Group 5 (former DORMCARE members) | M-RENT owner for seam-touching PRs | M2 owner Group 5 (`BRIEF06:132`) |
| `app/core/` | shared, single named owner | repo admin | M3 shared, single contracts owner (`BRIEF06:133`) |
| `db/migrations/` | single data owner (today `@cikeyz`, `OWNERS:27`) | second reviewer when a migration touches both modules | one migration chain, no orphan DDL (`AGENTS:84-85`) |
| `db/seeds/` | single seed owner | data owner | seeds are paired with migrations (`CONTRIB:132-133`) |
| `contracts/` | single contract owner (today `@cikeyz`, `OWNERS:24`) | second reviewer always | one writer, no drift (`OWNERS:23`) |
| `docs/<layer>/` | one writer per layer | layer owner | `CONTRIB:30,42-46` |
| `docs/07-testing/` | `@AlfonsoPaulo` | - | existing owner (`OWNERS:31`) |

Rule of thumb: a PR edits only inside the author's owned path; a change spanning two modules is two-owner work and names both reviewers (`CONTRIB:44-45`).

### 3.3 Table ownership and the no-orphan rule `[D]`

- Every table maps to exactly one module (section 2.2). A new table enters with a named module owner in the same PR; a table with no module is a reject. This extends the written no-orphan-tables rule (`AGENTS:85`) to modules, which no source covers `[INF]`.
- No orphan module: every module folder has a CODEOWNERS entry before any code lands in it; CODEOWNERS and the module map update in the same PR `[D]`.
- Cross-module FK rule `[D]`: the FK lives in the referencing table's module (care -> rent FKs authored by M-CARE, e. inspection -> tenancy per `FUS03:143`), but the migration gets a review from the referenced table's owner.
- Writers legend becomes write-path ownership: LANDLORD/BILLING/PAYMENT/MOVEOUT/AUTH/WORKER/SEED (`DD09:7`) map to module service functions; no column is written by a path outside its module except the seam functions in section 2.6 `[INF]`.
- Append-only tables keep append-only: bill, bill_item, utility_allocation, payment, occupancy_history, audit_log, INSERT only, corrections are new rows (`DD09:5`).

### 3.4 Migration, seed, and contract discipline

- One migration chain, ordered, immutable once applied; a shipped-DDL fix is a new migration (`AGENTS:85-86`, `CONTRIB:35`).
- Paired artifacts land together: migration + data dictionary + constraint catalog in one commit (`CONTRIB:132-133`); contract + Zod in one commit (`CONTRIB:93-94`).
- Contract changes are their own dedicated PR with a second reviewer and a version bump, never inside a feature PR (`CONTRIB:83-85`, `AGENTS:93-94`).
- Seeds reproduce the golden numbers; evidence is observed output, not exit code 0 (`CONTRIB:100-104`).

### 3.5 Enforcement checklist for module PRs `[D]`

Adapted from the review checklist that the old ownership document defined for two systems (`OWN10:296-307`), reduced to what one app needs:

| ID | Check | Pass condition |
|---|---|---|
| M1 | Folder fence | diff touches only the author's owned path, or names both owners for a seam PR |
| M2 | Table ownership | every new/changed table names one module; no orphan tables (`AGENTS:85`) |
| M3 | ID purity | every code field matches its format in section 4; no bigint PK on any API surface (`API10:7`) |
| M4 | Append-only | no UPDATE/DELETE on append-only tables; corrections are new rows (`DD09:5`) |
| M5 | Paired artifacts | migration + dictionary + constraint catalog, or contract + Zod, in the same commit |
| M6 | Seam review | a PR touching section 2.6 functions gets one reviewer from each module (`CONTRIB:44-45`) |

---

## 4. Consolidated internal ID scheme

### 4.1 Principles (all sourced)

1. Codes are `TEXT UNIQUE NOT NULL`; internal PKs are `BIGINT GENERATED ALWAYS AS IDENTITY` (`OWN10:168`, relaying `08:5`).
2. Codes are labels, never authorization inputs (`DD09:146`, `OWN10:168` relaying `13:3`). Scope and property predicates decide access.
3. The API carries scalar strings; never internal integer PKs (`API10:7`).
4. Money is integer centavos on the wire with `currency: PHP`, never float; NUMERIC(12,2) in DB, centavos in code (`API10:7`, `DM03:25`).
5. One minter per code format: the owner in section 4.4 mints; nobody reformats or completes a code minted elsewhere (generator table `OWN10:138-149`, now read per module instead of per system `[INF]`).
6. Wire shape is JSON camelCase (`unitCode`, `tenancyId`) and SQL snake_case (`unit_code`, `tenancy_code`); both spellings get written down so Zod and Drizzle do not drift (`OWN10:193`).

### 4.2 Locked formats (the scalar formats already fixed)

| Level | Format | Example | Evidence |
|---|---|---|---|
| Property | `PROP-` + digits | `PROP-001` | `DD09:31`; ruling that `09` formats win at `DD09:164` |
| Unit | `U-` + label | `U-1205` | `API05:7`, `DD09:35` |
| Room | unit code + `-BR` + n | `U-1205-BR1` | `API05:7`, `DD09:39` |
| Bed space | room code + `-B` + n | `U-1205-BR1-B1` | `DD09:43` |
| Tenancy | `TEN-` + unit label + `-` + nn | `TEN-1205-03` | `API05:7`, `DD09:53` |
| Tenant | `T-` + digits | `T-0001` | `DD09:49`; ruling at `DD09:164` |
| Cycle | `CYC-<YYYY-MM>` | `CYC-2026-09` | `OWN10:164` relaying `11:17` |
| Bill | `BILL-<YYYY-MM>-<tenancy_code>` | `BILL-2026-10-TEN-1205-01` | `DD09:67` |
| Charge | `CHG-<type>-<scope>` | `CHG-EL-COMMON` | `OWN10:165` relaying `11:17`, `09:71` |
| Payment ref | `TXN-<period>-<bill>-<suffix>` | `TXN-2026-10-120501-A` | `DD09:94,100` |
| Event / evidence (wire artifacts) | `INSP-<...>`, `EV-STUB-01` | see 4.6 | `OWN10:180-181` |

Confirmed conflicts and rulings: property `PROP-001` vs `PROP-GUADALUPE-01`, tenant `T-0001` vs `T-001` vs seed `T-01..T-06` - the `09` formats rule, seeds and the `08`/`11` docs still need backfill (`OWN10:215-216`, `DD09:164`).

Golden IDs to keep stable: statement `TEN-1205-01` totals 555000c; demo charge on `TEN-1205-03` 75000c with evidence `EV-STUB-01` (`OWN10:209`).

### 4.3 Care-module formats: still undefined, with a `[D]` starting set

No ID format exists for any of the 14 care entities - PK style, prefix, or uuid, nothing is defined (`OWN10:363`, Q-ID-14). In one schema this gap lands in the same data dictionary that defines the rent side, so it must be closed before DDL. Proposed starting set `[D]`, deliberately mirroring the locked rent style; the merged dictionary pass (Q-ID-14) ratifies or replaces it:

| Entity | Proposed format | Example |
|---|---|---|
| Property Asset | `ASSET-` + space label + `-` + nn | `ASSET-U1205-01` |
| Condition Record | `COND-` + nn | `COND-0001` |
| Damage Report | `DMG-` + YYYY + `-` + nn | `DMG-2026-001` |
| Inspection | `INSP-` + nn (resolves Q-ID-07 stub-vs-sample conflict by choosing one) | `INSP-001` |
| Repair | `REP-` + nn | `REP-001` |
| Maintenance Schedule / Task | `SCHED-` + nn / `TASK-` + nn | `SCHED-01` |
| Verified Charge | `VC-` + nn | `VC-001` |
| Evidence | `EV-` + nn | `EV-001` |

Lookups (Issue Category, Damage Classification) are enumerated values, not codes (`D5:165-166`; classification mechanics open per `OWN10:378`). `[INF]`

### 4.4 Who mints what (consolidated generator table)

| ID class | Minted by | Module | Evidence |
|---|---|---|---|
| `propertyCode`, `unitCode`, `roomCode`, `spaceCode` | space-create services + SEED | M-RENT | `OWN10:140`, `DD09:31-43` |
| `tenantId` (`T-0001`), `tenancyId` (`TEN-...`) | tenant/tenancy services + SEED | M-RENT | `OWN10:141-142`, `DD09:49,53` |
| `CYC-`, `BILL-`, `CHG-`, `TXN-` and rule/allocation/settlement/payment ids | billing, payment, move-out services | M-RENT | `OWN10:149`, `DD09:63-114` |
| `inspectionId` | care inspection service (generator question Q-ID-06/07 open) | M-CARE | `OWN10:144`, `OWN10:340-341` |
| care internal ids (asset, report, repair, schedule, task, evidence) | care services; formats per 4.3 | M-CARE | `OWN10:148`, gap `OWN10:363` |
| session ids, user uuids, audit ids | auth/admin services | M-CORE | `DD09:136,142,146` |
| idempotency keys | caller of each mutating request | caller's module | `OWN10:147`, `API10:45` |

No module mints another module's format; a seam call passes codes through verbatim, never reformatted (`OWN10:208`). `[INF]` that this transfers unchanged from the cross-system rule to a module rule.

### 4.5 Where IDs appear in the app API

Path parameters (scalar codes, never bigints; `API10:7`, Q-ID-19 says `{id}` means the code, `OWN10:345`):

| Path | ID in path | Evidence |
|---|---|---|
| `GET/PATCH /v1/units/{unitCode}` | unit code | `API10:19` |
| `POST /v1/units/{unitCode}/rooms`, `GET /v1/units/{unitCode}/rooms` | unit code | `API10:19` |
| `GET/PATCH /v1/rooms/{roomCode}` | room code | `API10:19` |
| `POST /v1/rooms/{roomCode}/bed-spaces` | room code | `API10:19` |
| `GET/PATCH /v1/bed-spaces/{spaceCode}` | space code | `API10:19` |
| `GET/PATCH /v1/properties/{id}` | property id, scalar code form `[INF]` (value shape not shown at `API10:19`) | `API10:19` |
| `GET /v1/tenancies/{id}` | scalar tenancy code `[INF]` per `API10:7`; open Q-ID-19 (`OWN10:345`) | `API10:21` |
| `POST /v1/tenancies/{id}/transfer`, `/close` | tenancy code | `API10:21` |
| `GET /v1/tenancies/{id}/history` | tenancy code | `API10:21` |
| `GET /v1/tenants/{id}`, `/v1/tenants/{id}/statements` | tenant code or scalar ref `[INF]` (Q-ID-18 open, `OWN10:344`) | `API10:21,25` |
| `GET /v1/bills/{id}`, `GET /v1/billing/runs/{id}` | scalar bill/run ref `[INF]`; internal prefixes never crossed the old boundary (`OWN10:189`) but now the boundary is a module seam | `API10:23,27` |

Query parameters:

| Endpoint | ID params | Evidence |
|---|---|---|
| `GET /v1/occupancy?unitCode=&roomCode=` (one required) | unit/room codes | `API10:19` |
| `GET /v1/tenancies?status=&unitCode=&tenantId=` | unit code, tenant id | `API10:21` |
| `GET /v1/utility-charges?billingCycleId=` | cycle id | `API10:23` |
| `GET /v1/statements?tenancyId=&billingCycleId=` | tenancy id, cycle id | `API10:25` |
| `GET /v1/payments?billId=&tenancyId=`; `GET /v1/bills?tenancyId=&billingCycleId=&status=` | bill/tenancy/cycle ids | `API10:27` |
| `GET /v1/history/occupancy|billing|payments?unitCode=&from=&to=` | unit code | `API10:29` |

Request and response bodies: tenancy assign/transfer/close carry level ids plus `Idempotency-Key` (`API10:21`); billing run and charge bodies carry cycle/room ids and `totalCentavos` (`API10:23`); payment body carries `billId` and `transactionReference` unique (`API10:27`, `DD09:98`); the old integration bodies carried `tenancyId`, `tenantId`, `unitCode`, `roomCode`, `spaceCode`, `inspectionId`, `evidenceIds`, `eventId`, `seq` (`API05:13,17,18,19`) - under fusion those fields become internal call arguments or columns, and their fate follows the seam decision in 2.6 `[INF]`.

Validation: Zod `common.ts` holds `codeRefs` regexes for every code field; the patterns themselves are named but written nowhere (Q-ID-19b, `OWN10:372`) and must be authored with the contract (`API10:41`).

In the UI: codes, eventIds, txn refs, and spaceRefs render mono; money right-aligned tabular-nums (`UI13:410`); the statement route is `/statements/:tenancyId/:cycleId` (`UI13:280`); occupancy rows show `unitCode`/`roomCode`/`spaceCode` (`UI13:323-325`).

What must never appear on any API surface: internal integer PKs (`API10:7`), floats for money (`API10:7`), and any code used as an authorization input (`DD09:146`).

### 4.6 Open ID questions that survive fusion

| ID | Question | Still blocks? | Evidence |
|---|---|---|---|
| Q-ID-14 | No format for any of the 14 care entities | Yes: care DDL | `OWN10:363` |
| Q-ID-15 / 16 | `PROP-001` vs `PROP-GUADALUPE-01`; `T-0001` vs `T-001` vs seeds; ruling exists, backfill pending | Yes: seeds and golden data | `OWN10:215-216` |
| Q-ID-07 | `inspectionId` format: stub `INSP-<shortuuid>` vs sample `INSP-09-114` | Yes: item_key regex | `OWN10:341` |
| Q-ID-06 | Who mints `inspectionId` | Yes: seam design | `OWN10:340` |
| Q-ID-10 / 10b | Evidence registry: what `evidenceIds` point to, where hosted | Yes: becomes a table decision | `OWN10:351,364` |
| Q-ID-02 | `spaceRef` grain (triple vs scalar) | Now a schema question, still open | `OWN10:342` |
| Q-ID-19b | `codeRefs` regexes never written | Yes: contract authoring | `OWN10:372` |
| Q-ID-01, 03, 05, 08, 09, 24 | wire naming, idempotency transport, replay envelope, scope count | Mostly moot with the wire gone; the internal-API naming equivalents shrink to one contract-owner decision `[INF]` | `OWN10:329-334` |

---

## 5. Naming recommendation: Option A vs Option B

### 5.1 The options as the brand guide writes them

| Option | Rental/billing module | Condition/maintenance module | Guide's note |
|---|---|---|---|
| A (module style) | Lintel Rent | Lintel Care | Keeps the original RENTRACK / DORMCARE roles obvious (`BG:62`) |
| B (structural family) | Lintel Ledger | Lintel Upkeep | Reads as two halves of one product; supports the story (`BG:63`) |

LOCKED 2026-10-02 (fix wave): the team picked Option B. Repo and planning docs now use Lintel Ledger (rental/billing module) and Lintel Upkeep (property care module) as the display names. The generic terms remain only where a rule is deliberately module-generic (for example the module boundary rules in sections 3-4).

### 5.2 Locked 2026-10-02: Option B - Lintel Ledger + Lintel Upkeep

This was a recommendation; it is now LOCKED 2026-10-02 and binds display names (Updated 2026-10-02 fix wave). Code identifiers stay generic per 5.4. Reasons, strongest first:

1. The architecture now is one product with two halves, and B is the only option whose stated property matches that: "reads as two halves of one product; supports the story" (`BG:63`). A's stated value is continuity with the old two-system roles (`BG:62`), and that continuity is worth less after the fusion decision collapsed the apps (`README:68-71`, `AGENTS:8`).
2. Semantic fit to contents. The rental/billing module owns bills, payments, statements, and ledgers (`BRIEF06:131`); "Ledger" names that exactly. The care module owns condition, repairs, and preventive maintenance (`BRIEF06:132`); "Upkeep" names that. "Rent" is narrower than the module, which also owns occupancy, utility allocation, payments, statements, and history `[INF]`.
3. UI fit. The sidebar is one shell with three groups (`UI13:303`); a structural pair (Ledger / Upkeep) under one Lintel header reads as one product's areas, which is the fused story. Both options work here; B leans the way the decision already went `[INF]`.
4. Cost is low and equal. The naming choice touches display strings only: never migration filenames, OpenAPI paths, event names, database identifiers, or `.env` keys; brand lives in display strings and committed SVG assets (`BRIEF06:116` relaying `04v2:228`). So picking B cannot destabilize the ID scheme in section 4.

### 5.3 The case for Option A (why this is genuinely close)

- Panel continuity: an audience that already knows RENTRACK and DORMCARE maps "Rent" and "Care" faster than "Ledger" and "Upkeep"; "Care" even carries DORMCARE's word forward `[INF]`.
- Precision risk on B: "Ledger" can read as accounting-only, and "Upkeep" is informal relative to the guide's calm, understated personality (`BG:11`) `[INF]`.
- A also keeps authorship legible for grading, which the fusion otherwise weakens: both groups lose visible subsystem authorship under one app, so grading must distinguish contributions by module paths and commits (`FUS03:126`).

Change path: a rename now needs a new decision recorded where brand decisions live (the brand guide, `BG:3`, and an ADR per `AGENTS` source-of-truth item 2). The generic terms stay only for deliberately generic rules; named modules use Lintel Ledger / Lintel Upkeep.

### 5.4 Naming blast radius rule `[D]`

Under the locked Option B (2026-10-02): display names (sidebar labels, docs headings, deck) use Lintel Ledger / Lintel Upkeep; code identifiers stay generic and unbranded - folder names `rent`/`care`/`core`, table names, route paths, and ID prefixes keep the section 4 formats. This applies the standing brand rule (`BRIEF06:116`) to module naming, which no source covers `[INF]`.

---

## 6. The old cross-system ownership table: what is moot and what still applies

Source of the old table: `OWN10` sections 2-4 (permissions per system, generator table, reference rules), written for two apps and a REST fence that fusion repealed (`README:68-70`, `FUS03:120`).

### 6.1 Moot (retire with the fence)

| Old rule | Why it is moot | Evidence |
|---|---|---|
| The may-column permissions (`reference only` / `consume` / `nothing`) for 16 rent entities and 14 care entities | There is no second system to restrict; one team owns all rows (`FUS03:119,154`) | `OWN10:53-57,63-107` |
| Never-shared-DB fence: no cross-DB user, no foreign table, no direct SELECT, no shared Postgres branch | Repealed by the fused decision | `OWN10:42`, `README:68-70`, `FUS03:140` |
| Mirror reference tables (Property Reference, Unit/Room Reference) with code-drift risk and refresh paths | Become direct FKs to rent tables | `OWN10:236`, `FUS03:140` |
| Copy registry / refresh-path rule (AP-4: no copied field without event or reconcile refresh) | No copies left to drift once FKs are real | `OWN10:277`, `FUS03:155` |
| HMAC service auth, scopes (`dormcare:charges:write` etc.), kid rotation, service rate limits, `services`/`service_nonce` tables | No service boundary; single-app session auth must be designed fresh | `OWN10:124`, `API05:23`, `FUS03:134` |
| Event envelope ownership: `eventId`, `seq` monotonic per spaceRef, `occurredAt`, STALE_REJECTED, DUPLICATE_IGNORED replay | Wire ordering machinery deleted or reduced to in-process calls | `OWN10:120`, `API10:45`, `FUS03:120` |
| `inbox` / `space_seq` writer rules and the "DORMCARE never reads them" fence | Two-system plumbing; retire per 2.2.3 `[D]`; the retained outbox worker transfers to 6.2 | `OWN10:86`, `DD09:148-154` |
| Nightly reconcile pull `GET /v1/spaces/{ref}/status` before assignment | Nothing external to poll | `OWN10:249`, `API10:31` |
| Echo and correlation rules across systems (receiver echoes `tenancyId`/`inspectionId` verbatim) | No sender/receiver; codes still pass verbatim through the seam as a coding rule `[INF]` | `OWN10:256-258` |
| Group 5 signs the YAML contract checklist; contract disputes via Group 4 re-freeze | Contract becomes internal routes; the second-reviewer discipline survives (3.1), the cross-group sign-off does not `[INF]` | `OWN10:123`, `DOC02:247` |
| Prefixes that must never cross the boundary (`PROP-`, `CYC-`, `BILL-`, `CHG-`, `TXN-` ...) | As a *boundary* rule it is gone; as an internal-vs-display convention section 4.5 still keeps bigints off the API `[INF]` | `OWN10:189`, `API10:7` |
| Q-IDs about wire naming and transport (Q-ID-01, 03, 05, 08, 09, 24) | No wire left; absorb into one internal-contract naming decision `[INF]` | `OWN10:329-334` |

### 6.2 Still applies (transfers to module ownership)

| Old rule | How it survives | Evidence |
|---|---|---|
| One minter per ID format, nobody rewrites a foreign code | One minter per format, per module (section 4.4); seam passes codes verbatim | `OWN10:138-149,208` |
| Locked scalar formats + rulings (`09` wins over `08`/`11`) | Unchanged, with the same backfill debt (section 4.2) | `OWN10:153-168`, `DD09:164` |
| Codes are labels, never authz inputs | Unchanged; enforced by role and property predicates | `OWN10:168`, `DD09:146` |
| Scalar strings over integer PKs on the API; centavo money with `currency: PHP` | Unchanged for the internal app API (section 4.1) | `OWN10:194`, `API10:7` |
| Append-only history; corrections are new rows or reversals; balances recomputed by SUM | Unchanged (section 3.3) | `OWN10:251,262-264`, `DD09:5` |
| Truth split: money truth vs condition truth with one owner each | Survives as the module responsibility split: M-RENT owns posted money, M-CARE owns condition, inside one DB | `OWN10:46`, `README:70-71` |
| Tenancy rows append-only; transfer closes old + opens new | Unchanged | `OWN10:263`, `DD09:53,128` |
| Bill-item linkage `item_key = damage:<inspectionId>` + `source_event_id` | Survives as correlation, now a joinable internal provenance column instead of an event hop; internal-only, no wire or inbox producer (CV1-07) `[INF]` | `OWN10:247`, `DD09:71` |
| Damage charge gate: only `tenant-caused` becomes money, one bill item, one tx + audit | Survives as the seam contract (section 2.6) | `OWN10:74,104`, `API10:33` |
| Review discipline: owner-only writes, PR questions about who mints/owns each field | Becomes the module checklist M1-M6 (section 3.5) | `OWN10:300,306` |
| Storage discipline: TEXT UNIQUE codes, bigint identity PKs, timestamptz UTC, NUMERIC(12,2) | Unchanged in the single schema | `OWN10:168`, `DD09:5` |
| `outbox` reminder worker (notifications, retry, dead-letter) | Stays M-CORE infra as the app's internal worker mechanism; only the cross-system bridge (HTTP send, inbox dedup, seq) is retired | `DD09:150`, `C03:280`, section 2.2.3 |

### 6.3 Net restatement

The old table answered "which system may touch which row". The fused answer is "which module owns which table, and which seam function may write across the line" (sections 2 and 3). The permission matrix is replaced by module ownership plus the single-session RBAC matrix that the fused brief already records; under fusion the service-principal rows lose their wire meaning and permissions become internal authorization checks, a conversion with no source design that must be added to the open questions (`BRIEF06:287`, OQ-R3 at `BRIEF06:473`).

---

## 7. Writer notes and limits

- Verification performed for this file: every cited line was read in this session from the file named in section 0.1, except (a) DDL facts relayed through `OWN10:168` (origin `08-ERD-and-DDL.md` not read directly), (b) seeds facts relayed through `OWN10:164-165` (origin `11-Migrations-and-Seeds.md` not read directly), (c) `AGENTS:84-86` and `AGENTS:97-98` located by grep with content confirmed from the loaded file, (d) `D5` read at lines 130-199 only (entity table at 154-169, scope at 175-181). Line numbers refer to files as read on 2026-10-03.
- Not read, stated rather than guessed: `DBMS/Project/03-Joint-Concept/...` directly (joint-concept facts arrive via `BRIEF06` relays, cited as such); `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`; `01-RENTRACK-Group4/14-Frontend-Plan.md` (UI facts arrive via `UI13`, cited as such); the Branch-A blueprint V1 folder beyond the five V2 files named in section 0.1 (`OWN10`, `BRIEF06`, `UI13`, `FUS03`, `DOC02`).
- Every sentence without a citation is an `[INF]` or a `[D]`. Where sources are silent this file says not found or leaves the question open; no table, endpoint, column, or ID format is invented as fact.
- Counts: 16 rent entities (`DM03:11`), 14 care entities (`D5:154-169`), 12 inherited routes + 7 care routes + 1 optional = 19-20 (`UI13:311`). These are quoted from sources, not eyeballed here.
- Consumers of this file: the CODEOWNERS update when the module map lands (`OWNERS:35-39`), the merged ERD package (table-to-module column), contract authoring (section 4.5 path/query/body inventory), the naming ADR (section 5), and the Phase 1 RACI (`CONTRIB:45-46`).
- Open items this file does not close: Q-ID-14 care ID formats, the naming pick (section 5), the seam decision for old IN/OUT endpoints (section 2.6), OQ-R3 unified authorization design (`BRIEF06:473`), and the backfill of `08`/`11` to the `09` code rulings.

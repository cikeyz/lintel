# WP-data-docs - Work Packages for the Merged Data Documentation

Status: draft for the DBMS merged-project blueprint swarm. Date: 2026-10-02.
Scope: planning only, nothing in this file is built yet. Covers deliverables D1, D2, D3, D4, D7, D8 of `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` section 3 (`:94-101`).

Companion sources of record (read-only): `DBMS/Project/01-RENTRACK-Group4/` (03-Data-Model, 04-Billing-Math, 05-API-Contract, 08-ERD-and-DDL, 09-Data-Dictionary, 18-Merge-Readiness), `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`, `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`, `DBMS/Course-Materials/IM/MDs/` Modules 2, 5, 7.

---

## 0. Ground rules for all six work packages

### 0.1 ID collision warning

The master plan uses `D1-D8` twice: section 2 decisions (`:44-55`) and section 3 deliverable IDs (`:94-101`). In this document, `D1` through `D8` mean deliverables unless written as "decision D5" or "decision D3". Parse carefully in any downstream prompt.

### 0.2 Target files (fixed by the master plan tree, `:171-173`)

- `docs/02-data/erd.md`
- `docs/02-data/merge-log.md`
- `docs/02-data/data-dictionary.md`
- `docs/02-data/normalization.md`
- `docs/02-data/constraints-index.md`
- `docs/02-data/damage-integration-flow.md`

D8 (distributed systems mapping note) has no filename in the tree (`:171-178`); a target is proposed in section 6. DBML and SVG filenames are also not fixed (not found in the master plan); proposals appear in section 1.1.

### 0.3 Authoring conventions

- One writer per file; subagents return text only (`:268`).
- Carl's gates: nothing sent outward, no public docs, no invites without his explicit go (`:271`).
- No fabrication; every data claim traces to a file, the IM, or a cited source (`:269`).
- Course-content claims IM-first (`:270`; `DBMS/AGENTS.md` skills note).
- Plain markdown, hyphens only, no em dashes, no emoji (`:217-220`).
- kebab-case filenames, zero-padded numeric prefixes where order matters (`:220-221`).
- Requirement IDs: `FR-NNN`, `NFR-<QUALITY>-NNN`, `UC-NN`, `TC-NNN`; stable, never recycled; RTM rows requirement -> entities -> constraint -> test IDs -> status -> owner (`:211`).
- "Done means I can see it": pushed commit, rendered diagram, DDL applied on clean PG16, seeds re-run, output captured; exit code 0 is not evidence (`:223`, `:293-299`).
- Artifact lifecycle: draft v1 -> direct verification against sources -> multi-POV critique -> consolidation -> final check (`:267`).

### 0.4 Canonical name ruling (applies to every WP)

`09-Data-Dictionary.md` rules that 09 names win over 08 names and that 08 needs a backfill pass "before scaffold (flagged, not silently rewritten)" (`09:162-165`, specifically `09:164`). Every data artifact must use the 09 names. Backfill items are enumerated in section 2.4.

### 0.5 Effort scale and owner caveat

- Effort unit "U" = one focused writer pass by one person, about 2-4 hours, including self-verification. Estimates are planning estimates, not commitments.
- No owner assignments exist on file (not found). Names in each WP are candidate suggestions from the team roster (`:40`) to be confirmed at the Oct 3 sync; primary and reviewer should come from different subgroups for cross-boundary artifacts.

### 0.6 Dependency spine

D1 (names, entities, relationships) -> D2 (columns) and D4 (constraints/indexes); D3 consumes D1 names; D4 feeds D5 DDL (`:98`); D7 consumes contract events (`05-API-Contract.md`, `18-Merge-Readiness.md`) and feeds C3/B1/B2; D8 consumes C1/C4 and final integration behavior. Q1/RTM (`:86-88`) must land for real `FR-NNN` IDs; until then D1/D4 trace annotations are provisional and flagged.

---

## 1. D1 - Merged ERD package

Master plan definition (`:94`): "Chen conceptual (for class) + crow's foot logical (industry), DBML as source of truth, committed SVG render, merge log (5.1), requirement trace annotations." Phase P0/P1, Tier 1. v1 due Fri 2026-10-02 evening (`:234`); final by G1 (`:240`).

### 1.1 Files

- `docs/02-data/erd.md` (fixed, `:171`).
- `docs/02-data/merge-log.md` (fixed, `:172`).
- DBML source: proposed `docs/02-data/erd.dbml` (not found in master plan; proposal).
- SVG renders: proposed `docs/02-data/exports/erd-conceptual.svg` and `docs/02-data/exports/erd-logical.svg` (not fixed; proposal). Both must be committed (`:198`).

### 1.2 Required sections of `erd.md`

1. Header block: title, version, date, authors, status, source-file links. Every diagram needs title, date, legend, source file link (`:198`).
2. Notation and reading guide: dual-notation statement (one Chen conceptual for class, one crow's foot logical matching the DDL), legend for each, explicit rule that notations are never mixed in one diagram (`:197`).
3. Scope and boundary statement: RENTRACK graded entities vs DORMCARE entities vs infra; infra excluded from the conceptual ERD but present in the logical ERD and DDL (`:199`); cross-system references are scalar string codes with no FK lines (`18:29-31`; `05:7`).
4. Chen conceptual ERD (for class): entity sets, attributes (key underlined), relationship sets with cardinality and participation, weak/associative entities if any; DORMCARE side included per its re-derived entity list (their field schema is not on file; see 1.4).
5. Crow's foot logical ERD: all shipped tables including infra; PK/FK, cardinality, nullability; unique/exclusion constraints shown as annotations in the legend text.
6. Entity inventory table: entity | system | source ref | PK | natural code(s) | disposition (keep/merge/demote) | merge-log ID | requirements served.
7. Relationship inventory table: relationship | child -> parent | cardinality | participation (total/partial) | FK column(s) | note. The tenancy "exactly one space level" pattern must be shown as one relationship with a CHECK, not three independent mandatory FKs (`08:43`).
8. Requirement trace annotations: entity -> `FR-NNN` / A1-A6 / `UC-NN`; every entity has at least one requirement; no orphan entities (`:211`, `:296`).
9. Golden fixture cross-check: Unit 1205 rows (`08:78-82`) mapped onto the diagram; statement `5550.00` and split `1100/1400/500` reproduced by walking the diagram (`18:7`; `04:32-34`).
10. Render provenance: tool + command + date for each SVG; regeneration instructions.
11. Open items and version block.

### 1.3 Required sections of `merge-log.md`

Table columns, mirrored exactly from `:199`:
`Merge ID | from -> to | technique | reason | requirements preserved | keys/cardinalities preserved | risks | decided by/date | verification`

Rules the log must satisfy, mirrored from `:199`:
- No merge justified only by the target count.
- Re-derive entity count by script, never eyeball.
- Every relationship cardinality and participation must survive.
- Infra tables excluded from the conceptual ERD but present in DDL.

Minimum candidate rows (must be evaluated, none pre-decided), from `:51`:
1. Infra tables out of the graded ERD.
2. Deposit/Settlement folded or kept.
3. Rental Rate folded into Tenancy vs kept for rate history.
4. Utility Charge / Allocation Rule / Utility Allocation consolidation.
5. Billing Cycle derived vs kept.
6. Occupancy History kept as history or view.
7. Property level kept only if multi-building is in scope.

Additional rows the log needs (author-proposed, flagged as extensions):
- Backfill/correction rows with technique values such as `rename`, `drop redundant column`, `constraint change`, `view replacement`, covering the `09:164` ruling list (section 2.4) and the `08:49` vs `09:71` bill_item UQ change.
- DORMCARE consolidation candidates (proposals only): Repair History as view over Repair (`G5:162,169`); Property Reference and Unit/Room Reference as external-reference registries rather than full tables (`G5:156-157`); Maintenance Schedule vs Maintenance Task split (`G5:163-164`).
- A final entity count result line: exact script command and output, e.g. count of `Table` blocks in `erd.dbml`, compared to the DD table count and the applied-DDL table count.

### 1.4 Source inputs absorbed

RENTRACK 16 graded entities (`03:13-16`; specs `08:31-61`; DD `09:29-130`):

| # | Entity | Spec refs | D1 disposition notes |
|---|---|---|---|
| E01 | Property | `08:31`, `09:29-31` | Keep only if multi-building is in scope (candidate row 7, `:51`). |
| E02 | Unit | `08:33`, `09:33-35` | Capacity is derived from rooms, never stored (`09:33`). |
| E03 | Room/Space | `08:35`, `09:37-39` | Holds `room_label`/`room_kind` and the restriction triple; no `common` kind (`09:164`). |
| E04 | Bed/Rental Space | `08:37`, `09:41-43` | One occupant by definition, no capacity column (`09:41`). |
| E05 | Tenant | `08:39`, `09:47-49` | Split `contact_phone` / `contact_email`, partial UQ email (OQ3, `09:168`). |
| E06 | Rental Rate | `08:41`, `09:55-57` | Candidate row 3 (`:51`); representation open (OQ1 rate time-range, `09:168`). |
| E07 | Tenancy | `08:43`, `09:51-53`, `03:7-9` | `cancelled` + `closed_at`; no `reserved` / `expected_move_out` (`09:164`); EXCLUDE gist on bed+stay plus room/unit partials (`08:43`, `09:53`). |
| E08 | Billing Cycle | `08:45`, `09:59-63` | Candidate row 5; 09 wins: property-scoped, `run_idempotency_key`, `open/posted` only (`09:164`). |
| E09 | Bill | `08:47`, `09:65-67` | Totals derived, `bill_number`, `kind regular/final` (`09:164`). |
| E10 | Bill Item | `08:49`, `09:69-71` | UQ backfilled from `(cycle,tenancy,item_key)` to `(bill_id,item_key)` (`09:25`, `09:71`, `09:164`). |
| E11 | Utility Charge | `08:51`, `09:73-75` | Candidate row 4; adds `utility_type`, `created_by`, iff guard, `amount > 0` (`09:164`). |
| E12 | Allocation Rule | `08:53`, `09:77-79` | Candidate row 4; property/unit scoping, `is_active`; "one active rule" enforcement open (OQ2, `09:168`). |
| E13 | Utility Allocation | `08:55`, `09:81-83` | Candidate row 4; typed snapshot columns; 3NF fix, see D3. |
| E14 | Payment | `08:57`, `09:87-100` | UQ `transaction_reference`; append-only. |
| E15 | Deposit/Settlement | `08:59`, `09:102-116` | Candidate row 2; `status open/settled` (`09:164`); lifecycle open (OQ5, `09:168`). |
| E16 | Occupancy History | `08:61`, `09:118-130` | Candidate row 6; append-only 3NF fact, see D3. |

DORMCARE 14 entities (`:39`; purposes `G5:154-169`; names also at `concept:219-234`): Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History. Their field-level schema is not on file (not found; `:288` RK9). D1 v1 re-derives them from the proposal and the integration payloads (`18:13-15`, `05:13-19`) and marks them provisional; final rows require Group 5 input.

Infra absorbed into the logical ERD/DDL only: `app_user` + `user_property_access` (`09:136-138`), sessions (`09:140-142`), `audit_log` (`09:144-146`), `outbox` (`09:148-150`), `inbox` (`09:152`), `space_seq` (`09:154`), `services` + `service_nonce` (`09:156`). Note: the master plan's shorter infra list ("sessions, audit_log, outbox, inbox, app_user", `:38`) is superseded by 09 for the logical model; record the resolution in the merge log.

Existing fixes absorbed: the `09:164` name/constraint rulings; the `08:49` vs `09:71` idempotency UQ change; `bill.total_due` removal in favor of views (`08:47` vs `09:65-67`); tenancy `expected_move_out`/`reserved` removal (`08:43` vs `09:51-53`); DORMCARE defects: slides 6/7 duplicate classification (`:34`; `G5:77-101`) and workflow first stage "(DORMCARE)" vs canonical "REPORTED" (`:34`; `G5:58` vs `concept:139`); the four-event integration catalog and never-shared-DB fence (`18:13-19`, `18:29-31`).

### 1.5 Acceptance checks

- Both SVGs render and are visually distinguishable as Chen vs crow's foot; each carries title, date, legend, source link (`:198`).
- Entity count re-derived by script matches across `erd.dbml`, `erd.md` inventory, DD, and applied DDL. Suggested: `rg -c '^Table ' docs/02-data/erd.dbml`; `psql -c "select count(*) from information_schema.tables where table_schema='public'"`.
- No orphan entity: script join of D1 inventory against D2 table list and requirement annotations; zero rows on either side (`:296`).
- Merge log has one row per candidate and all 10 columns populated; count of rows equals candidates plus backfill rows; no reason cell contains only a target count (`:199`).
- No banned pre-backfill name in any artifact: `unit_no`, `room_no`, `bed_label`, `reserved`, `expected_move_out`, `total_due`, `locked` tenancy status (`09:162-164`).
- Cross-system checks: zero FK edges between RENTRACK and DORMCARE entities; cross refs are TEXT scalar codes (`18:29-31`).
- Infra tables absent from the Chen diagram, present in crow's foot and DBML.
- v1 check before the Oct 3 presentation (`:234-236`): reduction story + merge-log highlights presentable in the deck (`:139`).

### 1.6 Effort estimate

v1 (Oct 3): 2 U. Final P1: 3 U. Total: 5 U. Assumption: DBML tooling available or installable; Group 5 reviewer for DORMCARE rows in parallel.

### 1.7 Owner suggestion (proposal, confirm at Oct 3; no assignments on file)

Writer of record: Group 4 schema owner (this record points at Ortiz as the merged-plan gate; confirm). DORMCARE-entity reviewer: Group 5 nominee (Espina or Jalandoni suggested). Acceptance script run and logged by a second Group 4 member (Patanao suggested).

### 1.8 Risks and open items

- DORMCARE schema absent (RK9, `:288`): D1 v1's DORMCARE half is provisional; label it and re-verify when Group 5's docs land.
- OQ1 rate representation changes the E06/E07 shape; D1 must not silently pick a winner (`09:168`; candidate row 3, `:51`).
- `FR-NNN` IDs may not exist yet (Q1 pending, `:86`): trace annotations are provisional until RTM lands.
- OneDrive + render friction (RK4, `:283`).

---

## 2. D2 - Merged data dictionary

Master plan definition (`:95`): "per table: field, type, nullable, default, constraints, key, description, example; view + lookup documentation." Phase P1, Tier 1. Format fixed by section 5.2 (`:203`).

### 2.1 Exact column format (mirrored from `:203`, do not change without a master plan edit)

Per-table column table columns:
`Field | Type (+precision) | Nullable | Default | Constraints (PK/FK/UNIQUE/CHECK) | Key role | Description | Example`

Additional fixed requirement (`:203`): lookup values documented per column; one lookup table per value set, never a catch-all.

Proposed additions (flagged as proposals requiring a master plan amendment, not added silently): none required. If the author needs an "Index" or "Writers" column, put it outside the fixed column table as a per-table "Keys and writers" block, as 09 already does (`09:98`, `09:114`).

### 2.2 Required sections of `data-dictionary.md`

1. Header + conventions: Postgres 16, migrations 001-006, `NUMERIC(12,2)` DB / integer centavos code, `timestamptz` UTC stored / Asia-Manila display, enums as TEXT + CHECK, `created_at` everywhere, `updated_at` only on mutable config tables, append-only list (`09:5`).
2. Writers legend: LANDLORD, BILLING, PAYMENT, MOVEOUT, INGEST, AUTH, WORKER, SEED (`09:7`).
3. Table inventory: table | system (RENTRACK/DORMCARE/infra) | purpose | write modes | append-only | seed fixture.
4. Per-table blocks, one per table, each containing:
   - purpose line + source entity ref (E01-E16 or DORMCARE entity name);
   - the fixed 8-column field table (2.1);
   - keys block: PK, FKs, UQs, CHECKs, indexes (`09:98` and similar);
   - writers + lifecycle notes (insert-only? corrections as new rows?);
   - sample rows from the golden fixture (`08:78-82`; `09:100`, `09:116`, `09:130`);
   - open questions touching that table (OQ refs).
5. Views section: `v_bill_paid`, `v_tenant_balance` definitions and derived status outputs (`08:67-76`; `04:28`; `09:19`).
6. Lookup catalogs: one table per value set (list in 2.5).
7. Cross-system field mapping: inbound payload field -> local column (`amountCentavos` -> centavo amount logic; `eventId` -> `inbox.event_id`; `spaceRef` -> room/bed codes), sources `18:13-15`, `05:13-19`, landing columns `09:69-71`, `09:152`, `09:154`.
8. Infra tables section: same block template, marked not graded (`09:132-156`).
9. DORMCARE-side section: template plus the minimum fields derivable from the contract payloads (inspection, verified charge, restriction/clearance); explicitly marked "pending Group 5 planning set" (not found; `:288`).
10. Reconciliation log: the R1-R8 rulings (`09:158-160`), the `09:164` backfill list applied, and header/numbering drift fixes (09 has "6.x" under its section 5 and "7.x" under its section 6, `09:87-160`; master plan lists header/naming mismatches as a known defect, `:34`).
11. Open questions register: OQ1-OQ8 with owners/status (`09:168`).
12. Change log/version block.

### 2.3 Source inputs absorbed (tables and columns)

RENTRACK graded (16): property (`09:29-31`), unit (`09:33-35`), room (`09:37-39`), bed_space (`09:41-43`), tenant (`09:47-49`), tenancy (`09:51-53`), rental_rate (`09:55-57`), billing_cycle (`09:59-63`), bill (`09:65-67`), bill_item (`09:69-71`), utility_charge (`09:73-75`), allocation_rule (`09:77-79`), utility_allocation (`09:81-83`), payment (`09:87-100`), deposit_settlement (`09:102-116`), occupancy_history (`09:118-130`). DDL companions: `08:31-61`; design narrative `03:7-27`; billing math `04:5-28`.

Infra (9): `app_user`, `user_property_access` (`09:136-138`), sessions (`09:140-142`), `audit_log` (`09:144-146`), `outbox` (`09:148-150`), `inbox` (`09:152`), `space_seq` (`09:154`), `services`, `service_nonce` (`09:156`).

DORMCARE (14): entity names listed in section 1.4; fields not on file. D2 must ship the template plus contract-derived minimums and a clearly marked pending section; do not invent columns for their internal tables.

Fixes absorbed: everything in 2.4; reconciliation flags R1 (`app_user` canonical), R2 (08 infra stale), R3 (sessions 005, audit 006), R4 (uuid for users/sessions, bigint graded PKs), R5 (argon2id p=1), R6 (inbox refusal semantics), R7 (outbox `dead` status), R8 (cookie names) (`09:158-160`).

### 2.4 Backfill and fix checklist (each must be visible in the merged DD)

| Item | 08 says (pre-backfill) | 09 ruling to apply | Ref |
|---|---|---|---|
| property columns | `property_code, name, address` | `property_name, address_line, city, updated_at` | `08:31` vs `09:31`, `09:164` |
| unit | `unit_no`, `status`, capacity CHECK > 0 | no `unit_no`/`status`; capacity derived from rooms | `08:33` vs `09:33-35` |
| room | `room_no`, `room_type ('studio','bedroom','common')` | `room_label`, `room_kind ('studio','bedroom')`, restriction triple | `08:35` vs `09:37-39` |
| bed space | `bed_label`, no restriction fields | `space_label`, restriction triple, no capacity | `08:37` vs `09:41-43` |
| tenant | single `contact` | `contact_phone` + nullable `contact_email` (partial UQ) | `08:39` vs `09:47-49` |
| rental rate | `amount`, `effective` daterange | property + space scope, `monthly_rent`, `is_active` versioning; OQ1 open | `08:41` vs `09:55-57`, `09:168` |
| tenancy | `status` incl. `reserved`; `expected_move_out` | `active/ended/cancelled`; `closed_at` | `08:43` vs `09:51-53` |
| billing cycle | `status` incl. `locked`; run lock prose | `open/posted`; `run_idempotency_key`; property-scoped | `08:45` vs `09:59-63` |
| bill | stored `total_due` | totals derived, never typed; `bill_number`; `kind regular/final` | `08:47` vs `09:65-67` |
| bill_item | UQ `(cycle_id,tenancy_id,item_key)`; `source_ref` | UQ `(bill_id,item_key)`; `kind` enum; `allocation_id` iff utility; `source_event_id`; negatives only for adjustment | `08:49` vs `09:25`, `09:69-71` |
| utility charge | `charge_code`, `total` | `utility_type`, `created_by`, `amount > 0`, iff guard | `08:51` vs `09:73-75` |
| allocation rule | UQ `(rule_name, method)` | property/unit scoping, `is_active`, `method<>room_based OR scope=room`, `method<>fixed OR params has fixed key`; active-rule uniqueness open (OQ2) | `08:53` vs `09:77-79` |
| utility allocation | `inputs JSONB` | typed snapshot columns (`occupant_count`, `days_present/total`, `fixed_amount/pct`) | `08:55` vs `09:81-83` |
| settlement | `kind` only | adds `status open/settled`; lifecycle open (OQ5) | `08:59` vs `09:109-111` |
| payment | consistent | no change; keep samples | `09:164` |
| occupancy_history | consistent | no change; keep samples | `09:164` |
| header numbering | n/a | fix "6.x" under section 5 and "7.x" under section 6 | `09:85-160`, `:34` |

### 2.5 Lookup value sets (one lookup table each)

From `09` unless noted: utility scope `unit/room/individual` (`09:11`); allocation method `included/equal/room_based/occupancy_day/fixed` (`09:13`); room kind `studio/bedroom` (`09:39`); restriction state `clear/restricted` (`09:19`, `09:39`); tenancy status `active/ended/cancelled` (`09:19`, `09:53`); cycle status `open/posted` (`09:19`, `09:63`); bill kind `regular/final` (`09:67`); bill item kind `rent/utility/damage/adjustment` (`09:71`); utility type `electricity/water/internet/aircon/damage/other` (`09:75`); settlement kind `deposit_hold/deposit_apply/settlement/refund` (`09:109`); settlement status `open/settled` (`09:111`); occupancy event `assign/transfer_out/transfer_in/move_out/restrict/clear` (`09:124`); outbox status `pending/sent/failed/dead` and topic `inspection_request/reminder` (`09:150`); inbox status `processed/rejected_stale/failed` (`09:152`); user role `landlord/admin/tenant` (`09:19`, `09:136`); user status `active/disabled` (`09:136`); session revoke reasons (`09:142`); audit actor type `user/service/system` (`09:146`); service auth mode `hmac/oauth2` (`09:156`); DORMCARE classification `Normal Wear/Existing Damage/Tenant-Caused/Undetermined` (`concept:147-154`); DORMCARE workflow stages with canonical names (see D7); item_key patterns `rent`, `util:<charge>`, `damage:<inspectionId>`, `adj:<n>` (`09:71`; pattern, not enum). The doc must verify no value set is missing and no catch-all table exists (`:203`).

### 2.6 Sample data requirements

- Unit 1205: property/unit/rooms/beds/tenancies (`08:78-82`); charges 3000/2400/900; allocations 500 x6, 600 x4, 900 x1; per-tenant totals 1100/1400/500 (`08:82`; `04:32-33`).
- Statement `TEN-1205-01` = `4000 + 500 + 600 + 200 + 250 + 0 = 5550.00` with rule + inputs per line (`08:82`; `04:34`; `18:7` A2).
- Remainder case `120500c / 6 = 20083c rem 2` -> two at `20084c`, four at `20083c` (`04:35`; `18:7`).
- Mid-cycle occupancy-day sample 16/31 on 1200.00 = 619.35 (`09:83`).
- Payment samples and duplicate-ref rejection (`09:100`); deposit hold/apply/refund samples (`09:116`); transfer trail samples (`09:130`); damage sample 1500.00 with source event ref (`09:71`).

### 2.7 Acceptance checks

- Table count in the DD equals the DBML table count equals the applied-DDL table count (script output captured).
- Every column in the backfilled DDL appears in the DD with all 8 fixed fields filled; no blank "TBD" cells outside the explicitly marked DORMCARE-pending section.
- Every lookup value used in any example appears in exactly one lookup table; no catch-all.
- Sample rows recompute to the 1205 numbers; the recomputation is shown, not asserted.
- Grep for banned names from 2.4 returns zero hits.
- Every table block lists writers consistent with the `09:7` legend; infra marked not graded.
- The `09:164` ruling list fully applied; reconciliation log matches R1-R8 one for one.

### 2.8 Effort estimate

4 U (largest WP; about 25-30 tables plus views, lookups, and the cross-system mapping). Of this, about 1 U is the DORMCARE-pending template and needs a second pass when Group 5's set lands. Cross-check against the must-survive lists is part of the G1 review (`:242`).

### 2.9 Owner suggestion (proposal, confirm at Oct 3)

Writer of record: one Group 4 schema owner (Patanao suggested) with Group 5 section contributions for DORMCARE tables (Gonzaga suggested) merged by the writer; line-by-line G1 review includes both subgroups (`:242`). Carl (Ortiz) as merge editor if contributions arrive as separate texts.

### 2.10 Risks and open items

- DORMCARE fields missing (RK9): the pending section must never pretend to be final.
- OQ1-OQ8 unresolved (`09:168`): flag cells rather than inventing rulings; owner + status required.
- The 08 backfill pass must not silently rewrite historical docs; the merged DD is a new artifact, `01-RENTRACK-Group4/` stays untouched (`:187`).

---

## 3. D3 - Normalization document

Master plan definition (`:96`): "FD list, candidate keys, 1NF to 3NF/BCNF walkthrough per clustered area, denormalization decisions with reason + revisit trigger." Format fixed by section 5.3 (`:207`): "Per clustered area: minimal FD set, candidate keys, then NF-by-NF 'holds because / violated by / decomposed into'. Denormalization entries name the redundant column, the query served, update mechanism, accepted anomaly, revisit trigger." Phase P1, Tier 1. Course tie-in: IM Module 2 normalization objectives and assessment style (`02_Module-2_Introduction-to-Data-Modeling.md:26`, `:40`, `:124-128`, `:213-250`).

### 3.1 Required sections of `normalization.md`

1. Header + method: definitions of 1NF/2NF/3NF/BCNF as used by the course (`IM2:26`, `:124-128`), the "holds because / violated by / decomposed into" pattern, and the rule that every FD is either proven from the schema or tagged "asserted, to verify".
2. Relation inventory: one line per relation (all shipped tables; views marked as derived and excluded from NF claims).
3. Cluster A - occupancy.
4. Cluster B - billing/allocation.
5. Cluster C - damage lifecycle (RENTRACK consequence side + DORMCARE record side as far as it is on file).
6. Cross-cluster denormalization register (each entry with the five fixed parts).
7. Immutability and history policy: append-only list (`09:5`), reversals-only corrections, derived-on-read states (`09:19`) stated as the anomaly-prevention strategy.
8. Known 3NF fixes summary: `occupancy_history` and `utility_allocation` called out with before/after schemas (see 3.3).
9. Open questions touching normalization (OQ1-OQ8 implications, `09:168`).
10. Self-check and acceptance results.

### 3.2 Cluster A - occupancy (seed FD set to prove or correct)

Relations: property, unit, room, bed_space, tenant, tenancy, rental_rate, occupancy_history (`09:29-57`, `09:118-130`).

Seed minimal FDs (each must be tested for minimality and redundancy):
- `property_id -> property_code, property_name, address_line, city, created_at, updated_at`; `property_code -> property_id`.
- `unit_id -> property_id, unit_code`; `unit_code -> unit_id`; the old UQ `(property_id, unit_no)` is superseded by the 09 shape (`09:33-35`).
- `room_id -> unit_id, room_code, room_label, room_kind, capacity, has_ac, restriction_state, restricted_at, restriction_reason, last_dormcare_seq`; `room_code -> room_id`; UQ `(unit_id, room_label)` (`09:39`).
- `bed_space_id -> room_id, space_code, space_label, restriction triple`; `space_code -> bed_space_id`; UQ `(room_id, space_label)` (`09:43`).
- `tenant_id -> tenant_code, full_name, contact_phone, contact_email`; `tenant_code -> tenant_id` (`09:47-49`).
- `tenancy_id -> tenancy_code, tenant_id, rate_id, unit_id/room_id/bed_space_id, stay, status, deposit_amount, closed_at, created_at`; `tenancy_code -> tenancy_id` (`09:51-53`).
- `rate_id -> property_id, space refs, monthly_rent, is_active` (`09:55-57`).
- `history_id -> tenancy_id, event, space_snapshot, recorded_at` (`09:118-128`).

Candidate keys: surrogate PKs plus natural `*_code` UQs (both single-attribute and minimal); composite UQs `(unit_id, room_label)` and `(room_id, space_label)` are candidate keys for those relations and must be walked through 2NF (no non-prime attribute depends on only one component).

NF walk requirements:
- 1NF: scalar domains everywhere; exceptions flagged as deliberate: `space_snapshot JSONB` (`09:125`), `params JSONB` (`09:79`), typed snapshot values on allocation rows (`09:83`). JSONB is not strict 1NF; each gets a denormalization entry, not a silent pass.
- 2NF: all relations with surrogate single-attribute PKs have no partial-dependency surface; prove the composite-UQ relations have no non-prime attributes functionally dependent on a single component.
- 3NF: the tenancy history case. Pre-fix anti-pattern: one mutable tenancy row updated on transfer (assignment, stay, status, space columns updated in place) produces update anomalies; fix: close `upper(stay)` and open a new row, never UPDATE (`03:9`; `09:53`), plus paired `transfer_out`/`transfer_in` rows in `occupancy_history` (`09:124-130`). State the dependency made explicit: assigned space is a fact tied to a stay range, not a mutable attribute.
- Derived vs stored: space `vacant/occupied` derived from active count vs capacity with restriction override, never stored (`09:19`); room/bed `restriction_state` is the cached current value mirrored from DORMCARE, history lives in `occupancy_history` + `audit_log` (`09:123-128`); the cached triple is a denormalization entry (update mechanism = ingest + reconcile; accepted anomaly = stale window; revisit trigger = nonzero reconcile mismatch rate).

### 3.3 Cluster B - billing/allocation (seed FD set to prove or correct)

Relations: billing_cycle, bill, bill_item, utility_charge, allocation_rule, utility_allocation, payment, deposit_settlement (`09:59-116`).

Seed minimal FDs:
- `cycle_id -> property_id, period_start, period_end, billing_date, due_date, status, run_idempotency_key, posted_at, created_at`; `(property_id, period_start) -> cycle_id` (`09:59-63`).
- `bill_id -> bill_number, cycle_id, tenancy_id, kind, issue_date, due_date, created_at`; `(cycle_id, tenancy_id) -> bill_id` (`09:65-67`).
- `item_id -> bill_id, item_key, kind, description, amount, allocation_id, source_event_id, created_at`; `(bill_id, item_key) -> item_id` (`09:69-71`).
- `charge_id -> cycle_id, unit_id, scope, room_id, utility_type, description, amount, created_by, created_at` (`09:73-75`).
- `rule_id -> rule_name, property_id, unit_id, scope, method, utility_type, params, is_active` (`09:77-79`).
- `allocation_id -> charge_id, tenancy_id, rule_id, amount, occupant_count, days_present, days_total, fixed_amount, fixed_pct, created_at`; `(charge_id, tenancy_id) -> allocation_id` (`09:81-83`).
- `payment_id -> bill_id, amount, transaction_reference, paid_at`; `transaction_reference -> payment_id` (`09:87-100`).
- `settlement_id -> tenancy_id, bill_id, amount, kind, status, created_at` (`09:102-116`).

NF walk requirements:
- 2NF: the composite keys `(property_id, period_start)`, `(cycle_id, tenancy_id)`, `(bill_id, item_key)`, `(charge_id, tenancy_id)` are candidate keys; prove no non-prime attribute depends on one component alone.
- 3NF, the known fixes:
  - The `bill_item(cycle_id, tenancy_id)` columns in `08:49` are transitively determined by `bill_id` (`bill_id -> cycle_id, tenancy_id` via `bill`). The 09 ruling replaces the UQ with `(bill_id, item_key)` (`09:25`, `09:71`) and the merged schema drops the redundant columns; show before/after and state the anomaly removed (an item could otherwise disagree with its bill's cycle/tenancy).
  - `bill.total_due` stored (`08:47`) is derived from `SUM(bill_item.amount)`; drop it and use `v_bill_paid` / `v_tenant_balance` (`08:67-76`; `09:65-67`); statement: no update anomaly on item edits because totals are computed on read.
  - Derived bill states (`paid/partial/unpaid/overdue`) are read-time (`04:28`; `09:19`); state this as the 3NF-consistent choice versus a stored status column.
- The 3NF fix called out by name: `utility_allocation` as a separate fact table. Pre-fix anti-pattern: share amounts or occupant counts as columns on `utility_charge` or on a space row; each allocation row carries its own key + rule FK + typed inputs snapshot (`03:24`, `03:37`, `09:81-83`). Show `amount = f(charge.amount, rule.method, inputs)`; UQ `(charge_id, tenancy_id)` prevents duplicate shares (`08:55`); zero-variance `SUM(allocation) = charge.amount` per charge in one tx or ROLLBACK (`04:27`; `08:99`); Largest Remainder tiebreak `tenancy_id ASC` (`04:24`; `08:82`).
- `allocation_rule.params JSONB` and allocation snapshot values: 1NF exceptions with denormalization entries.
- Payment: `transaction_reference` natural key gives idempotency without duplicate-prevention app logic (`09:25`, `09:98`).
- Deposit/settlement: kind/status/amount-sign rules are only partly decided (OQ5, `09:168`); present the open FD question ("does `kind` determine the sign of `amount`?") as open, not resolved.

### 3.4 Cluster C - damage lifecycle (seed FD set to prove or correct)

RENTRACK side relations: `bill_item` (damage lines), `deposit_settlement`, `inbox`, `space_seq`, room/bed restriction triple, `occupancy_history`, `audit_log` (`09:69-71`, `09:102-116`, `09:123-154`).

Seed FDs:
- `event_id -> seq, space_ref, occurred_at, payload, status, result, received_at` (inbox PK; `09:152`).
- `space_ref -> last_seq, last_occurred_at` (space_seq PK; `09:154`).
- The restriction triple is functionally determined by the room/bed row (`09:39`, `09:43`).
- Damage item key uniqueness: `(bill_id, item_key)` with `item_key = damage:<inspectionId>` prevents duplicate posting per inspection on one bill (`09:71`; `18:15`).

DORMCARE side (from the record; field-level schema not on file, mark provisional): damage_report -> asset, issue category, description, date, status; inspection -> tenancy ref, type, baseline/final references; verified_charge -> inspection, tenancy, amount, classification, verifier, evidence; property_asset -> unit/room ref, condition state (`G5:154-169`; `concept:128-164`). Full FDs land when Group 5's schema lands.

NF walk requirements:
- Money and condition are split: classification and evidence stay in DORMCARE; RENTRACK stores only the money consequence as a `bill_item` line plus `source_event_id` -> `inbox` -> payload (`09:71`, `09:152`; `18:15`). Show the pre-fix anti-pattern: classification/evidence columns copied onto `bill_item` would create transitive dependencies on the inspection and duplicate DORMCARE truth.
- Restriction state: current value cached on the space row, history as `occupancy_history` restrict/clear events + `audit_log` (`09:123-128`, `09:146`); pre-fix anti-pattern: overwriting a single status column with no trail breaks the "who was there when" question (`concept:158`).
- Recurring maintenance detection (3+ reports of same asset + category in 6 months, `concept:168`, `G5:129`) must stay a derived query, not a stored counter; if a materialized flag is wanted, it is a denormalization entry with mechanism + revisit trigger.
- The workflow stages are values of a status attribute in DORMCARE, not separate entities; the canonical label set is fixed in D7 (`concept:139`; defect `:34`).

### 3.5 Denormalization register requirements

Every entry has exactly the five parts from `:207`: redundant column/artifact, query served, update mechanism, accepted anomaly, revisit trigger. Candidate entries the doc must adjudicate (include or explicitly reject, with reason): JSONB `params` (`09:79`); allocation typed snapshot columns (`09:83`); `space_snapshot` (`09:125`); versioned natural code columns as TEXT external refs (`08:5`); cached restriction triple (`09:39`); any stored totals or statuses that survive review (stored `total_due` is the prime removal candidate, `08:47`); `run_idempotency_key` nullable UQ (`09:63`).

### 3.6 Acceptance checks

- Each of the three clusters has: minimal FD set, candidate keys, and 1NF/2NF/3NF verdicts in the fixed "holds because / violated by / decomposed into" phrasing.
- `occupancy_history` and `utility_allocation` fixes each shown before/after, with the anomaly removed named (insertion/update/deletion).
- Every denormalization entry has all five required parts; count of entries equals the candidate list adjudicated.
- FD minimality check stated per FD (removal test), and any FD not provable from the schema is tagged "asserted, to verify".
- Relation inventory count matches DD/DBML table count; views excluded and marked derived.
- The `bill_item` 3NF case resolves to the 09 shape (`09:25`, `09:71`), consistent with D1's backfill row.
- No fabricated DORMCARE FDs: their section is explicitly provisional pending Group 5.
- IM tie-in: the doc can be used to answer the course's normalize-to-3NF assessment style (`IM2:213-250`).

### 3.7 Effort estimate

3 U. The two named fixes plus the bill_item case are the core; the denormalization register is the long tail.

### 3.8 Owner suggestion (proposal, confirm at Oct 3)

Writer: the member strongest in relational theory (suggest Jalandoni or Ortiz; no skill records on file). Reviewer: one from the other subgroup plus the D1 writer to keep names consistent.

### 3.9 Risks and open items

- OQ1 (rate) and OQ5 (deposit lifecycle) change FD statements; present both branches as open, do not decide (`09:168`).
- Course grading may expect only up to 3NF/BCNF per Module 2; BCNF claims need the "holds because" proof or should be omitted, not asserted (`IM2:250-268`).
- DORMCARE FDs cannot be final until their schema exists (RK9, `:288`).

---

## 4. D4 - Constraint catalog + index plan

Master plan definition (`:97`): "constraint name, type, table, columns, action, business rule ID; index, purpose, query supported." Phase P1, Tier 1. Feeds D5 DDL (`:98`).

### 4.1 Exact table columns (mirrored from `:97`, do not change without a master plan edit)

Constraint catalog columns: `constraint name | type | table | columns | action | business rule ID`.
Index plan columns: `index | purpose | query supported`.

Where an index definition needs its columns stated, put them in the purpose cell or name the index `<table>_<cols>_<type>`; do not add columns silently. If the author believes more columns are needed, propose a master plan amendment in the doc's open-items block.

### 4.2 Required sections of `constraints-index.md`

1. Header + scope: what counts as a constraint (PK, FK, UQ, CHECK, EXCLUDE, trigger, partial index), what is policy (NOT NULL, defaults), and the Postgres 16 target.
2. Constraint catalog table (fixed columns).
3. Index plan table (fixed columns).
4. FK action policy: on-delete/on-update behavior per FK. Not found in any source (no ON DELETE clauses are specified in `08`/`09` except session cascade `09:142` and audit no-cascade `09:146`); the doc must author a default (`NO ACTION` suggested) with rationale and call it a new decision.
5. Append-only enforcement: list of append-only tables (`09:5`) and the mechanism per table. Only `audit_log` has a documented mechanism (BEFORE UPDATE/DELETE trigger raises; TRUNCATE revoked, `09:146`); for `bill`, `bill_item`, `utility_allocation`, `payment`, `occupancy_history` the mechanism is not found, so the doc must mark each as "code discipline" or propose a trigger. This gap must be visible, not papered over.
6. Business rule ID mapping: constraints to A1-A6 / `FR-NNN` / IM anchors; infra constraints may use tagged policy IDs (proposal) with a note that Q1/RTM IDs are pending (`:88`).
7. Verification SQL pack: the exact queries used to prove the catalog against the live schema and to test the key constraints (see 4.5).
8. Open items: OQ2 active-rule uniqueness, OQ3 contact UQ, OQ5 settlement checks, OQ8 booking race (`09:168`).

### 4.3 Constraint inventory to absorb (checklist; cited in the catalog's business rule column)

Structural and identity:
- Named PKs on every table; `BIGINT GENERATED ALWAYS AS IDENTITY` for graded PKs, uuid for `app_user`/sessions (`09:158-160` R4).
- External codes as `TEXT UNIQUE NOT NULL`: `property_code`, `unit_code`, `room_code`, `space_code`, `tenant_code`, `tenancy_code`, `cycle_code`, `charge_code` (`08:5`, `08:31-57`); `transaction_reference` UQ (`08:57`); `bill_number` UQ (`09:67`).
- UQs: `(property_id, period_start)` cycle (`09:63`); `(cycle_id, tenancy_id)` bill (`08:47`, `09:67`); `(bill_id, item_key)` bill_item (09 ruling, `09:25`, `09:71`; supersedes `08:49`); `(charge_id, tenancy_id)` allocation (`08:55`, `09:83`); `(unit_id, room_label)` room and `(room_id, space_label)` bed (`09:39`, `09:43`); `(user_id, property_id)` access PK (`09:138`); `run_idempotency_key` nullable UQ (`09:63`); `inbox.event_id` PK dedup (`09:152`); services/space_seq PKs (`09:154`, `09:156`).
- Tenancy integrity: one-level `num_nonnulls(unit_id, room_id, bed_space_id) = 1` (`08:43`, `08:90`); `stay` lower not null + not empty (`08:43`); `deposit_amount >= 0`; status enum (`09:53`); `closed_at` lifecycle.
- Overlap guard: `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL)` after `CREATE EXTENSION btree_gist` (`08:9`, `08:91`; `03:23`); the room-path and unit-path partial excludes are claimed at `08:43` and `09:53` but do not appear in the DDL excerpt (`08:89-96`). The catalog must include all three and the verification pack must prove each, or record why only the bed-path constraint ships (gap, not found in DDL).
- Billing math guards: money checks (`04:21-28`); bill_item `amount <> 0 AND (kind='adjustment' OR amount > 0)` (`09:71`); charge `amount > 0` (`09:75`); allocation `amount >= 0`, `fixed_pct` 0-100, `occupant_count > 0` when present (`09:83`); zero-variance enforced in the billing tx with ROLLBACK (`04:27`, `08:99`) plus the verify query (`18:7` A6: `GROUP BY ... HAVING SUM(alloc) <> charge.amount` zero rows).
- Scope guards: utility scope enum and `room_id` iff scope='room' (`08:51`, `09:75`); rule `method <> room_based OR scope = room`; `method <> fixed OR params has fixed key` (`09:79`); bill_item `allocation_id` iff kind='utility' (`09:71`).
- Lifecycle guards: cycle `period_start <= period_end`, `due_date >= billing_date` (`08:45`, `09:63`); bill_item kind enum; `item_key` patterns (`09:71`); occupancy event enum (`09:124`); settlement kind/status (`09:109-111`); restriction state enum + triple (`09:39`, `09:43`).
- Infra guards: `app_user.email` citext UQ; role CHECK; role=tenant iff `tenant_id` set; status CHECK; lockout policy (`09:136`); session `revoke_reason` CHECK, `user_id` cascade (`09:142`); audit `actor_type` CHECK, kid rule, append-only trigger (`09:146`); inbox `seq >= 1` (`09:152`); outbox status/topic enums (`09:150`).
- Open enforcement items: active-rule uniqueness (OQ2: partial unique index vs fail-closed run check, `09:13`, `09:168`); tenant email partial UQ (OQ3, `09:49`); booking capacity/restriction race lock order (OQ8, `09:168`).

### 4.4 Index inventory to absorb (minimum set from sources)

- `tenancy` GiST `(bed_space_id, stay)`, `(room_id, stay)`, `(unit_id, stay)` for EXCLUDE + active lookups (`03:31`, `08:43`, `09:53`).
- `tenancy` btree `(tenant_id, status)` (`09:53`); `08:43` adds `(status, tenant_id, room_id, bed_space_id)`; reconcile which set ships in the catalog and why.
- `bill_item` `(bill_id)` (`03:32`).
- `utility_allocation` `(charge_id, tenancy_id)` (covered by UQ; `03:32`, `09:83`).
- `payment` `(bill_id)` (`03:32`, `09:98`).
- `deposit_settlement` `(tenancy_id)`, `(bill_id) WHERE bill_id IS NOT NULL` (`09:114`).
- `occupancy_history` `(tenancy_id, recorded_at)` (`09:128`).
- sessions `(expires_at)`, `(user_id) WHERE revoked_at IS NULL` (`09:142`).
- `audit_log` `(created_at)`, `(target_type, target_id)`, `(actor_type, actor_id)`, `(property_id)` (`09:146`; `08:63`).
- `outbox` worker index `(status, next_attempt_at)` (`09:150`).
- FK index policy: Postgres does not auto-index FKs; sources list only some. The catalog must enumerate an index for every FK that supports a known query and record deliberate omissions with a reason (full coverage is not found in `08`/`09`; treat the complete list as authored policy).
- Partial UQ candidates: active allocation rule `(property_id, unit_id, utility_type, scope) WHERE is_active` (OQ2 pending; `09:13`, `09:168`); tenant email partial UQ `WHERE contact_email IS NOT NULL` (OQ3; `09:49`).

Each index row needs a real query it supports, for example: active-occupant snapshot for the billing run (`03:24`, `04:24`), statement build by `(cycle_id, tenancy_id)` (`09:69`), overdue scan via `v_bill_paid` (`08:71`), outbox claim `SELECT ... FOR UPDATE SKIP LOCKED` (`09:150`), restriction lookup before assignment (`09:23`).

### 4.5 Acceptance checks

- Apply migrations 001-006 (`08:7-14`) on a clean PG16, then diff catalog against `pg_constraint` and against planned `pg_indexes`: zero missing, zero unexplained extras, output captured.
- Overlap test: inserting a second active stay on the same bed raises the exclusion error; room-path and unit-path effects checked per the 4.3 gap.
- Idempotency tests: duplicate `(bill_id, item_key)` rejected; duplicate `(charge_id, tenancy_id)` rejected; duplicate `transaction_reference` rejected; duplicate `inbox.event_id` produces zero new writes (`09:25`, `09:152`).
- Zero-variance test: a deliberately wrong split causes ROLLBACK; the verify query returns zero mismatch rows (`04:27`; `18:7`).
- Every constraint row has a business rule ID or a tagged policy ID; every index row has a non-empty purpose and query.
- Every FK has an explicit action value; every append-only table has an enforcement entry (trigger or documented code discipline).
- `EXPLAIN` (or equivalent) shows the planned index used for at least the billing-run and restriction-check queries; output captured.

### 4.6 Effort estimate

2.5 U, including writing and running the verification SQL pack against a local PG16. Re-run cost after any D1 backfill: 0.5 U.

### 4.7 Owner suggestion (proposal, confirm at Oct 3)

Writer: the member closest to the billing engine (suggest Paulo) or the DDL owner; Group 5 reviewer (suggest Manglicmot); the verification run executed by anyone with the local PG16 setup, output logged under `docs/04-qa/evidence/` conventions (`:126`).

### 4.8 Risks and open items

- Constraint names must be stable because D5 migrations and tests reference them; freeze at G1.
- OQ2/OQ3/OQ5/OQ8 unresolved: catalog rows for those guards land as "pending decision" rows, not invented indexes.
- The 08 DDL excerpt is incomplete relative to the `08:43` prose; do not treat the excerpt as the whole truth.

---

## 5. D7 - Pre-move-in damage integration flow doc

Master plan definition (`:100`): "baseline capture at move-in, tenancy linkage, move-out comparison, verified charge path, restriction/clearance state machine with fixed stage naming." Phase P0/P1, Tier 1, flagged as the Oquindo item (`:17`, `:24`, `:52`). v1 due Fri evening (`:234`).

### 5.1 File

`docs/02-data/damage-integration-flow.md` (fixed, `:173`).

### 5.2 Required sections

1. Purpose and provenance: the recorded requirement ("Integrate pre-move-in damages into DORMCARE's contract/system", `:17`; wording approximate per `:22`), the recommended reading from decision D5 (`:52`), and open interpretation OQ-B (`:306`).
2. Ownership and fence: RENTRACK owns tenancy + money; DORMCARE owns condition + classification + verification; separate DBs, REST only, scalar refs (`concept:182-184`; `18:29-31`; `05:7`).
3. Move-in baseline capture: who triggers (landlord/staff), checklist by room/space and assigned assets, optional photos, when captured relative to move-in, where stored (DORMCARE condition records, asset-linked), why the baseline makes pre-existing damage non-chargeable (`concept:156-164`; `G5:105-119`; classification "Existing Damage", `concept:152`).
4. Tenancy linkage: scalar reference model (`unitCode`/`roomCode`/`spaceCode`/`tenancyId`, `18:13`; `05:7`); how the baseline is tied to a tenancy. The contract currently has no move-in event; the 4-event catalog is `inspection.requested` OUT plus `charge.verified`, `space.restricted`, `space.cleared` IN (`18:19`). State both options honestly: (a) baseline capture is a DORMCARE-internal action keyed by the space + tenancy ref supplied at handover, or (b) a contract change request for a move-in event goes through change control; do not silently add an event to `/v1` (`18:19`).
5. Classification gate: the four classifications and their chargeability (`concept:147-154`; `G5:79-84`): Normal Wear not chargeable; Existing Damage (pre-move-in baseline) not chargeable; Tenant-Caused chargeable only after landlord/authorized verification, and the contract accepts only `classification tenant-caused` (`18:15`; `05:17`); Undetermined blocks until inspection.
6. Move-out comparison: RENTRACK detects tenancy ending and sends `POST /v1/inspection-requests` (fields `tenancyId/tenantId/unitCode/roomCode/spaceCode/expectedMoveOut/idempotencyKey`, 201 with `inspectionId PENDING`, `18:13`; `05:13`); DORMCARE compares baseline vs final per asset/space and returns only verified deltas (`concept:186-192`; `05:31`).
7. Verified charge path: `POST /v1/verified-charges` payload (`18:15`; `05:17`); RENTRACK appends one damage `bill_item` with `source_event_id` to the final statement (`09:71`, `09:67`), then settles via `deposit_settlement` (`09:114-116`); A5 behavior (`18:7`); idempotency (`inbox.event_id` PK) and stale rejection (`seq`/`occurredAt`, `09:152`; `18:15`); HMAC/scopes (`18:17`); OQ6 damage path open items (`09:168`).
8. Restriction/clearance state machines:
   - Damage workflow (DORMCARE side), fixed stage naming: `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` (`concept:139`). The Group 5 slide labels the first stage "(DORMCARE)" instead of REPORTED (`G5:58`; defect `:34`); this doc fixes REPORTED as canonical and notes the slide correction.
   - Space availability (cross-system): `AVAILABLE <-> RESTRICTED` driven by `space.restricted` / `space.cleared` events (`18:19`; `05:18-19`); RENTRACK blocks assignment with 409 `SPACE_RESTRICTED` (`18:15`; `09:23`); local state is the restriction triple + `space_seq` ordering (`09:39`, `09:43`, `09:154`); history in `occupancy_history` restrict/clear + `audit_log` (`09:124-128`, `09:146`); reconcile and missed-webhook handling (`18:33-35`).
   - Tenancy narrative mapping: `18:19` says "tenancy active->ending->settled", but the stored tenancy enum is `active/ended/cancelled` (`09:53`) and `settled` is a settlement status (`09:111`). The doc must publish the mapping table: "ending" = derived trigger condition (expected move-out / inspection requested), "settled" = settlement rows closed; no stored "ending" status exists. This is a reconciliation, not a new enum.
9. Transition table: every state x event x actor x guard x postcondition for both machines, including illegal-transition rejections, replay/stale handling, and who may act.
10. Baseline-vs-move-out worked example: asset | baseline condition | final condition | classification | chargeable? | evidence | resulting event. Use the demo scenario (simulated missing/damaged asset -> verified charge -> final statement; `concept:276-278`) and the stub pre-stage pair (verified charge 75000c on TEN-1205-03 + restriction/clearance on Bed3, `18:23`).
11. Failure and edge cases: no baseline (cannot attribute; Undetermined), late baseline, tenant dispute, partial charge, charge after cycle posted (final bill path, OQ6), duplicate/stale events, system down (retry via outbox `09:150`), stale restriction mirror (reconcile).
12. Open items: OQ5, OQ6 (`09:168`); OQ-B (`:306`); decision D5 confirmation (`:52`).
13. Acceptance and naming checklist.

### 5.3 Sources absorbed

- Joint concept sections 6.2-6.4 and 7 (`concept:135-164`, `:182-200`); Group 5 slides 5, 8, 11 (`G5:55-71`, `:105-119`, `:154-169`).
- Contract and guards: `05:9-27`; `18:13-19`, `:23`, `:33-35`.
- Local storage of consequences: `bill_item` damage line (`09:71`), `deposit_settlement` (`09:102-116`), `inbox`/`space_seq` (`09:152-154`), restriction triple (`09:39-43`), `occupancy_history` events (`09:124-128`), `audit_log` (`09:144-146`).
- Defect fixes: slide dedupe and workflow label (`:34`; `G5:77-101`, `G5:58`).

### 5.4 Acceptance checks

- All five required elements from `:100` have a dedicated section: baseline capture, tenancy linkage, move-out comparison, verified charge path, restriction/clearance state machine with fixed stage naming.
- Fixed naming: the string "(DORMCARE)" never appears as a stage label; REPORTED/VERIFIED/FOR REPAIR/REPAIRED/CLOSED appear exactly as canonical (`concept:139`); `AVAILABLE`/`RESTRICTED` consistent with `18:19`.
- Transition table has no undefined state or event, and every transition cites the contract field or local column it uses.
- Every payload field referenced exists in `05`/`18`; no invented endpoint or field.
- Classification gate: the doc shows Existing Damage cannot produce a charge and only tenant-caused verified charges post (`concept:152`, `18:15`).
- Money side consistent with D2/D4: damage posts as a `bill_item`, settlement kinds match `09:109-111`; worked example reproduces the demo numbers.
- v1 before Oct 3 presents the flow end to end (`:234`).

### 5.5 Effort estimate

v1: 1 U. Final P1: +1 U. Total 2 U.

### 5.6 Owner suggestion (proposal, confirm at Oct 3)

Writer: Group 5 damage-flow owner (suggest Espina or Gonzaga) since condition/classification is their domain, with RENTRACK-side review by Ortiz (money/consequence side) and the naming check done by both groups. Single writer of record merges the two halves.

### 5.7 Risks and open items

- OQ-B reading unresolved until Oct 3 (`:306`); document both readings in v1, do not pick silently.
- No move-in event exists in the frozen contract (`18:19`); any addition is a contract change, not a data-doc decision.
- Group 5's internal workflow model is not on file; the state machine uses the proposal text and must be re-verified against Group 5's own docs when they land (RK9, `:288`).

---

## 6. D8 - Distributed systems mapping note

Master plan definition (`:101`): "two-system REST integration mapped to IM Module 7 concepts (for the defense)." Phase P1, Tier 2. Target file: not found in the master plan tree (`:171-178`); proposal: `docs/03-architecture/distributed-mapping.md`, cross-linked from `docs/02-data/` if preferred. Any tree extension needs a master plan edit, not a silent add.

### 6.1 Required sections

1. Purpose and framing: the project is two autonomous systems with REST integration, not one distributed DBMS; the note maps it to Module 7 vocabulary for the defense (`IM7:12-17`).
2. Topology and autonomy: two nodes (RENTRACK DB, DORMCARE DB), separate schemas, no shared tables, scalar refs only (`18:29-31`; `concept:184`); link to A1 diagrams (`:116`).
3. Module 7 concept mapping table: for each concept below, IM source line, project realization, one-line defense statement.
   - Distributed database definition: data across locations working as one system (`IM7:5-6`); project contrast: deliberately federated peers, not one system.
   - Advantages/disadvantages (`IM7:21-23`): autonomy and independent defensibility vs consistency and duplicate-state complexity.
   - Fragmentation, horizontal/vertical (`IM7:37-38`, `:64`): functional/vertical fragmentation by domain (occupancy + money vs condition + maintenance); no horizontal fragments across systems; each DB is a full node.
   - Replication (`IM7:54`): no table replication; selective state replication of two facts (restriction state into the space row; verified charge into a bill item) with the authority split - DORMCARE is condition truth, RENTRACK is posted-money truth (`18:35`).
   - Distributed query processing (`IM7:40-41`, `:54`): no cross-system joins; the closest analogue is the reconcile job (`GET /v1/spaces/{spaceRef}/status`, nightly compare; `18:35`), plus local views (`08:67-76`).
   - Concurrency control and transaction management (`IM7:43-44`): local ACID + locks per system (`IM5:18-22`, `:55-58`); cross-system = at-least-once delivery with idempotency (inbox PK) + ordering (seq/last_occurred_at) + retries (outbox), explicitly not distributed 2PL or 2PC (`18:17`).
   - Security, privacy, reliability (`IM7:17`, `:29-31`): HMAC service auth, scopes, replay/skew rejection, audit; single-jurisdiction PH DPA note linking A3 (`:118`).
   - Google Spanner contrast (`IM7:25-27`, `:79`): Spanner = globally distributed, strong consistency via synchronized clocks; project = two nodes, opportunistic convergence, no clock dependency; honest contrast, no overclaiming.
4. Consistency model section: authority table (fact -> system of record), delivery semantics (at-least-once, ordered per space, stale-rejected), convergence window (reconcile cadence), and what eventual consistency means here per state pair (restriction in/out; charge check).
5. Failure-mode table: network down, duplicate event, stale event, missed webhook, partial failure mid-batch, system restarted; handling and local recovery mechanism for each (`18:15-17`, `:33-35`).
6. "Why not shared DB / why not 2PC" section: reading the fence as a design decision (`18:29-31`), with the Module 5 locks/2PL concepts as the local mechanism (`IM5:55-58`).
7. Defense Q&A bank: at least 10 questions with answer sketches (for example "Is this a distributed database?", "How do you avoid double-charging?", "What if DORMCARE is down during move-out?", "How do you know whose data is correct?", "What is the CAP tradeoff here?", "Why not use a shared Postgres?").
8. Glossary of the Module 7 terms as used in the note.
9. Acceptance results.

### 6.2 Sources absorbed

Integration behavior and guards: `18:13-19`, `:23`, `:29-35`; `05:5-27`. Local DB mechanisms used in the mapping: `inbox`/`space_seq`/`outbox` (`09:148-154`), restriction triple (`09:39-43`), `audit_log` (`09:144-146`), views (`08:67-76`). IM: `IM7` lines cited above, plus Module 5 for local concurrency (`IM5:18-22`, `:55-58`). Master plan: D8 row `:101`; the defense deck requirement and the Module 7 tie-in are both in the X2 row (`:140`).

### 6.3 Acceptance checks

- Every learning objective line from `IM7:12-17` maps to at least one project element with both citations.
- Every claim in the note cites either an IM line, a project doc line, or both; zero uncited project behavior claims.
- The mapping never claims the system is a single distributed DBMS; the autonomy framing is explicit.
- Q&A bank has at least 10 questions and the answers match the frozen contract behavior (`18:15-17`).
- One diagram reused or newly drawn (Mermaid or SVG) showing the two nodes and the 4 events; committed with title/date/legend/source link (`:198`).
- Can be walked through in under 5 minutes of the defense.

### 6.4 Effort estimate

1.5 U. Low technical risk; the only input risk is waiting on contract-freeze wording.

### 6.5 Owner suggestion (proposal, confirm at Oct 3)

Writer: a member who will also take the Module 7 defense question (suggest Alferez; no records on file), reviewed by one member from each subgroup so the wording survives cross-examination.

### 6.6 Risks and open items

- Contract wording may change before G2 (`:244-247`); the note must cite the frozen C1/C4 versions when available, otherwise cite `05`/`18` as planning drafts and re-verify at freeze.
- Overclaiming is the main risk: the note is a mapping, not a distributed-systems implementation.

---

## 7. Sequencing, gates, and ownership

### 7.1 Order of work against master plan phases

- Phase 0, Fri 2026-10-02 evening (`:234-235`): D1 v1 (reduction candidates applied + merge-log first pass) and D7 v1. These are the only data artifacts the Oct 3 sprint needs (`:139`).
- Phase 1, week of Oct 5 (`:240`): complete D1 final, D2, D3, D4, D7 final, D8. Gate G1 freezes scope + schema (`:240-242`); the merged ERD + DD get the line-by-line review against both must-survive lists (`:242`).
- Phase 2 (`:244-247`): D4 constraints become D5 migrations 001-00N; D6 seeds must reproduce the D2 sample numbers.
- Feed-back loop: any D1 backfill after D4 cataloging invalidates the catalog; re-run the 4.5 verification pack (0.5 U).

### 7.2 Dependency quick reference

- D1 -> D2 (table/column names), D1 -> D3 (relation names), D1 -> D4 (constraint targets).
- D2 -> D3 (columns for FD proofs).
- D4 -> D5 (DDL) and T1 (DB tests).
- D7 -> C3 (event catalog wording) and B1/B2 (ingest behavior).
- D8 -> X2 (defense deck and Q&A prep).
- Blocking unknowns: Q1/RTM IDs (`:88`), DORMCARE planning set (`:288`), decision D5 (`:52`), OQ1-OQ8 (`09:168`).

### 7.3 Effort rollup

| WP | Phase P0 | Phase P1 | Total U |
|---|---|---|---|
| D1 | 2 | 3 | 5 |
| D2 | 0 | 4 | 4 |
| D3 | 0 | 3 | 3 |
| D4 | 0 | 2.5 | 2.5 |
| D7 | 1 | 1 | 2 |
| D8 | 0 | 1.5 | 1.5 |
| Total | 3 | 15 | 18 |

Cross-verification (the multi-POV critique step, `:267`) adds roughly 20 percent, about 3.5 U, best spent on D1/D2/D4 where errors propagate.

### 7.4 Ownership matrix (suggestions only; no assignments on file)

| WP | Writer of record (suggested) | Cross-review (suggested) |
|---|---|---|
| D1 | Group 4 schema owner (Ortiz) | Group 5 (Espina or Jalandoni) for DORMCARE rows |
| D2 | Group 4 schema owner (Patanao) | Group 5 (Gonzaga) for DORMCARE tables; Ortiz merge edit |
| D3 | Theory-strong member (Jalandoni or Ortiz) | Other subgroup + D1 writer |
| D4 | Billing-close member (Paulo) | Group 5 (Manglicmot); verification run logged |
| D7 | Group 5 damage owner (Espina or Gonzaga) | Ortiz (RENTRACK side); naming check by both |
| D8 | Defense presenter (Alferez) | One member per subgroup |

Conflict rule: one writer per file (`:268`); contributors hand text to the writer, they do not edit the file.

---

## 8. Consolidated "not found", gaps, and open items

Not found in the sources read for this plan:
- DORMCARE field-level schema (not on file; `:288` RK9 names the gap). Only entity purposes (`G5:154-169`) and contract payload fields (`18:13-15`, `05:13-19`) exist.
- DORMCARE-side planning docs and their normalization inputs.
- D8 target filename in the master plan tree (`:171-178`).
- DBML and SVG filenames, and a DBML source for the DORMCARE side.
- FK on-delete/on-update actions (only session cascade `09:142` and audit no-cascade `09:146` are specified).
- Append-only enforcement mechanisms beyond `audit_log` (`09:146`); `09:5` lists five other append-only tables without a documented trigger.
- Owner assignments for D1-D8 artifacts.
- Formal rubric and deadline (OQ-A, `:305`), which bounds the effort estimates.

Open items with owners already logged elsewhere:
- Decision D5 interpretation and OQ-B (`:52`, `:306`): confirm at Oct 3 or before.
- OQ1-OQ8 data questions (`09:168`; master plan `:311`): team, Phase 1.
- Q1/RTM must exist before final trace annotations (`:86-88`).
- Entity cut target (OQ-C, `:307`): merged into the D1 merge-log candidate evaluation.

---

## 9. Source map used by this plan

- Master plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` sections 1-5, 9-11 (lines cited inline).
- RENTRACK: `01-PRD.md` (referenced), `03-Data-Model.md:7-37`, `04-Billing-Math.md:5-35`, `05-API-Contract.md:5-32`, `07-Decisions.md:15`, `08-ERD-and-DDL.md:5-99`, `09-Data-Dictionary.md:5-168`, `11-Migrations-and-Seeds.md` (referenced), `18-Merge-Readiness.md:5-39`.
- DORMCARE: `02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:55-169`.
- Joint concept: `03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:23-286`.
- Course: `DBMS/Course-Materials/IM/MDs/02_Module-2_Introduction-to-Data-Modeling.md:26,40,124-128,213-268`; `05_Module-5_DBMS-Transaction-Management.md:18-58`; `07_Module-7_Introduction-Distributed-Databases.md:5-80`.
- DBMS locals: `DBMS/AGENTS.md`; `DBMS/Project/README.md` (referenced by master plan).

End of WP-data-docs.


# RENTRACK 16-Entity ERD Merge Map (Pre-Trim Preparation)

Source context: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:15` records Engr. Oquindo feedback "Trim/merge RENTRACK's 16 entities" as Carl recap, and `:23` states "Trim the 16 entities has no stated target count".
Scope: RENTRACK only. DORMCARE entities are out of scope for this file.
Method: each entity below cites the file path and line number for every factual claim. Interpretive merge candidates are labeled Analysis. Where evidence does not decide a candidate, that is stated explicitly. No fabrication; "not found" marks missing evidence.
Master-plan merge-log standard applied: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199` requires columns Merge ID, from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, decided by/date, verification.

## 0. Entity count derivation and conventions

- Graded set is 16 entities per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:11`, structured as Structure (Property, Unit, Room/Space, Bed/Rental Space), People (Tenant, Tenancy, Rental Rate), Billing (Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation), Money/history (Payment, Deposit/Settlement, Occupancy History) per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:13-16`.
- ERD spec E01-E16 in `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:31-61` enumerates the same 16 with column lists; infra (outbox, inbox, space_seq, app_session, audit_log) is explicitly "not graded" per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:18` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:63`.
- Conventions for this file: internal PK `BIGINT GENERATED ALWAYS AS IDENTITY`, external REST refs scalar string codes (`U-1205`, `U-1205-BR1`, `TEN-1205-03`) as `TEXT UNIQUE NOT NULL`, money `NUMERIC(12,2) CHECK >= 0`, time `TIMESTAMPTZ`, stay `DATERANGE`, balances and status as views per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:5`.
- Cardinality notation: `1:N` means one parent to many children. Participation: "total" means every child row must reference a parent (FK NOT NULL); "partial" means the FK is nullable or conditional. Denormalized FKs are noted where the spec stores the same parent twice.
- Known naming drift: `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164` rules that 09 names win over 08 for property, unit, room, bed, tenant, rate, tenancy, cycle, bill, bill_item, charge, rule, allocation, settlement fields, and flags "08-ERD-and-DDL needs a backfill pass". `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9` lists the same deltas (space state model, field names, rate shape, tenancy status, billing header shape, idempotency UQ form, allocation snapshot shape). Any merge decision must first lock one name set; evidence does not decide which file the prof will grade from, stated explicitly.

## E01 Property (building, hierarchy root)

- Purpose: hierarchy root for scoping, per-property RBAC, and per-property billing runs. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:31` defines `property_id PK, property_code TEXT UNIQUE NOT NULL (PROP-GUADALUPE-01), name, address, created_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:31` expands to `property_id PK, property_code UQ (PROP-001), property_name, address_line, city, created_at, updated_at`, with writers LANDLORD and SEED.
- Requirements served:
  - FR1 Spaces CRUD Property per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26`.
  - FR8 per-property scope predicate per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:33`; API scope predicate on spaces CRUD per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`; `user_property_access (user_id, property_id)` is the landlord scope source per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:138`.
  - Billing scoping: cycle is property-scoped per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:63` with `UQ (property_id, period_start)`; rule has property default (`unit_id NULL = property default`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79`.
  - No direct A1-A6 acceptance line names Property; A1-A6 are unit-1205 and run-level checks per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48-53`.
- Relationships (cardinality and participation):
  - Property 1:N Unit. Each Unit has `property_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:33`; Unit side total, Property side partial (a Property may have zero Units in an empty seed, not found as an explicit rule so stated as not found for minimum-cardinality display). Hierarchy stated as `Property 1:N Unit 1:N Room 1:N BedSpace` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:18` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7`.
  - Property 1:N RentalRate via `rental_rate.property_id FK` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:57`. Participation not found in 08 (08 rate has no property FK per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:41`); this is a 08-vs-09 delta, so participation is not decided by evidence, stated explicitly.
  - Property 1:N BillingCycle via `billing_cycle.property_id FK` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:63`. 08 cycle has no property FK per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:45`; same delta caveat.
  - Property 1:N AllocationRule via `allocation_rule.property_id FK` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79`. Not found in 08 per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:53`; same delta caveat.
  - Property M:N AppUser via `user_property_access (user_id, property_id)` PK per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:138`. Infra, not graded.
- Merge / demotion / resolve candidates:
  - Analysis C-P01: attribute demotion Property -> Unit (drop Property table, keep `property_code` or address columns on Unit). Justification: single-building demo (only `PROP-GUADALUPE-01 / U-1205` in `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:80`) makes one hierarchy level look redundant; reduction candidate "Property level kept only if multi-building is in scope" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`.
  - Analysis C-P02: synonym merge of 08 `name/address` vs 09 `property_name/address_line/city` is a rename, not a count cut; justification is validator ruling `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`.
  - Where evidence does not decide: whether the course is single-building or multi-building is not found in PRD or data model; PRD objectives say "Property > Unit > Room > BedSpace > Tenant > Tenancy" per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:17`, which keeps Property in scope. Single-seed evidence (`DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:80`) does not decide the model scope. Stated explicitly as undecided.
- Exactly what breaks if merged:
  - FR8 per-property scoping loses its anchor; `user_property_access` FK target disappears per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:138`.
  - Billing-cycle uniqueness `UQ (property_id, period_start)` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:63` and property-default rules (`unit_id NULL = property default`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79` lose their parent key.
  - Objectives hierarchy "Property > Unit" per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:17` becomes unrepresentable.
- Verification: schema check that `rental_unit.property_id FK NOT NULL` and `UQ (property_id, unit_no)` exist per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:13`; API `POST /v1/properties` 201 and 409-dup plus scoped `GET /v1/properties` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`; seed count 1 property per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23`.

## E02 Unit (condo unit; SQL name rental_unit)

- Purpose: condo unit node; capacity enforcement point at unit level; billing denominator scope for unit-shared charges. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:33` defines `unit_id PK, property_id FK NOT NULL, unit_code UQ (U-1205), unit_no, capacity CHECK > 0, status enum, created_at`, SQL name `rental_unit`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:35` narrows to `unit_id PK, property_id FK, unit_code UQ (U-1205), created_at, updated_at`, with "capacity derived = SUM room capacities, never stored".
- Requirements served:
  - FR1 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26`; capacity detail `GET/PATCH /v1/units/{unitCode}` with "capacity lower bound vs active else 422" per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`.
  - FR4 unit-shared scope (water, internet, common electricity; denominator all active occupants of unit) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:7`.
  - A1 common 3000/6 = 500 each per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`; A4 over-capacity insert rejected per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`.
- Relationships:
  - Unit N:1 Property (total on Unit side) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:33`.
  - Unit 1:N Room via `room.unit_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:35`; Room side total.
  - Tenancy -> Unit (partial, conditional): `tenancy.unit_id FK NULL` with `CHECK (num_nonnulls(unit_id, room_id, bed_space_id) = 1)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`; exactly one level set per row per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7-9`; whole-unit path uses `unit_id` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`.
  - UtilityCharge -> Unit: `utility_charge.unit_id FK NOT NULL (every charge unit-targeted)` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:75`; also `charge cycle_id FK, unit_id FK` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`.
  - AllocationRule -> Unit nullable (`unit_id FK nullable, NULL = property default`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79`.
- Merge / demotion / resolve candidates:
  - Analysis C-U01: weak-entity resolution Unit into Property (Unit becomes multivalued attribute or code prefix `U-1205`). Justification: only one unit in the graded seed (`U-1205` cap 6 per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:80`) tempts a cut. Technique is weak-entity resolution (Unit has no independent key without Property in the `U-1205` code scheme).
  - Analysis C-U02: synonym merge of 08 `unit_no/capacity/status` vs 09 derived-capacity/no-status per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; this resolves a field delta, not a table cut.
  - Where evidence does not decide: 08 keeps stored `capacity` and `status` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:33` while 09 derives capacity and drops status per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:35`; which shape the trim keeps is undecided by evidence. Stated explicitly.
- Exactly what breaks if merged:
  - Unit-shared denominator (FR4) loses its grouping key; scope guard `scope CHECK + room FK when scope = room` per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:11` and `CHECK ((scope='room' AND room_id IS NOT NULL) OR scope<>'room')` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51` assume a unit root.
  - Whole-unit tenancy path (`unit_id` leg of the one-level CHECK) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` becomes unrepresentable; arrangements "solo studio, shared studio, private room, shared bedroom, bed space" per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:7` include whole-unit occupancy.
  - Charge targeting (`every charge unit-targeted`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:75` loses its mandatory FK.
  - A1 common split denominator (6 occupants of U-1205) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82` has no parent to group by.
- Verification: `UQ (property_id, unit_no)` and index on `property_id` per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:13`; occupancy A4 unit actives and over-capacity `HAVING count > capacity 0 rows` per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; `GET /v1/occupancy?unitCode=` derived counts per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`.

## E03 Room (bedroom or studio space)

- Purpose: bedroom or studio node; room-shared (AC) billing scope; capacity holder. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:35` defines `room_id PK, unit_id FK NOT NULL, room_code UQ (U-1205-BR1), room_no, room_type studio/bedroom/common, capacity CHECK > 0, has_ac, status enum, created_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:39` renames to `room_label, room_kind studio/bedroom`, keeps `capacity smallint >= 1, has_ac`, adds restriction triple (`restriction_state, restricted_at, restriction_reason, last_dormcare_seq`), samples BR1 cap 4 AC true, BR2 cap 1 AC true, BR3 cap 1 AC false.
- Requirements served:
  - FR1 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26`; `POST /v1/units/{unitCode}/rooms (capacity>=1)` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`.
  - FR4 room-shared scope (bedroom AC; denominator occupants of that room only) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:7`; room-based method "same over charge.room_id" per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:13`.
  - FR7/A5 restriction target: ingest sets `restriction_state restricted` on room or bed per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:23`; `GET /v1/units/{unitCode}` detail includes restriction flags per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`.
  - A1 master AC 2400/4 = 600 each and BR2 AC 900 x1 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`.
- Relationships:
  - Room N:1 Unit (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:35`; `UQ (unit_id, room_no)` and index on `unit_id` per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:13`.
  - Room 1:N BedSpace via `bed_space.room_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:37`.
  - Tenancy -> Room (partial, conditional) via nullable `room_id` under the one-level CHECK per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`; whole-studio solo uses one Room row of type studio per same line.
  - UtilityCharge -> Room nullable with `CHECK ((scope='room' AND room_id IS NOT NULL) OR scope<>'room')` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`; 09 form is `CK scope=room iff set` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:75`.
- Merge / demotion / resolve candidates:
  - Analysis C-R01: generalization Room + BedSpace into a single Space entity with `space_type` (room vs bed). Justification: both carry the same status/restriction triple in 09 (`DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:39-43`) and the same code-prefix scheme (`U-1205-BR1` vs `U-1205-BR1-B1`).
  - Analysis C-R02: weak-entity resolution Room into Unit (rooms as repeating attributes). Justification: only 3 rooms in seed (`BR1/BR2/BR3` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:80`).
  - Where evidence does not decide: whether studio-vs-bedroom distinction (`room_type`/`room_kind` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:35` and `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:39`) can collapse without losing the "whole-studio solo uses one Room row of type studio" rule per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`. Stated explicitly.
- Exactly what breaks if merged:
  - Room-shared billing scope loses its key; `room charge targets room actives only` app assert per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:35` and room denominator M per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15` have no parent.
  - Scope-leak guard (room charges must never fall into unit denominator) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:11` becomes unenforceable by FK.
  - Restriction granularity (room-level vs bed-level restrict) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:39-43` collapses; A5 "restriction blocks re-assignment" per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52` needs a target level.
  - 1205 AC split honesty ("distinct label for statement honesty" for room_based) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:13` loses its label source.
- Verification: `UQ (unit_id, room_no)` per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:13`; A1 room splits 600 x4 and 900 x1 per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:55`; restriction flip + 409 assign per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:33`; `GET /v1/occupancy?roomCode=` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`.

## E04 BedSpace (one occupant slot)

- Purpose: finest occupancy grain; double-booking guard target; move-out restriction target. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:37` defines `bed_space_id PK, room_id FK NOT NULL, space_code UQ (U-1205-BR1-B2), bed_label, status enum, created_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:43` renames label to `space_label`, states "one occupant by definition, no capacity column", same restriction triple as room, samples BR1 B1-B4, BR2 B1, BR3 B1.
- Requirements served:
  - FR1 and FR2 (assign tenant to bed) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:26-27`.
  - FR7/A5 restriction target per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:18-19` (spaceRef flip to RESTRICTED/AVAILABLE).
  - A4 overlapping bed stay rejected per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`, enforced by `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&) WHERE (bed_space_id IS NOT NULL)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:91` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:23`.
  - Billing denominator snapshot excludes restricted beds "same as vacant" per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11` and `:32`.
- Relationships:
  - BedSpace N:1 Room (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:37`; `UQ (room_id, bed_label)` and index `(room_id, status)` per same line.
  - Tenancy -> BedSpace (partial, conditional) via nullable `bed_space_id` under one-level CHECK per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`; EXCLUDE guard is bed-path only in 08 with "equivalent partial excludes for room/unit paths" claimed in same line; 11 confirms "three partial EXCLUDEs" per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`.
  - Inbox/space_seq ordering key `space_ref` is the external code for this row (`U-1205-BR1-B2` pattern) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:152` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:37`.
- Merge / demotion / resolve candidates:
  - Analysis C-B01: generalization with Room into Space (see C-R01). Justification identical.
  - Analysis C-B02: attribute demotion BedSpace -> Tenancy (bed label as a string column on Tenancy, no BedSpace table). Justification: tenancy already carries the space refs and the EXCLUDE could move to a text key.
  - Analysis C-B03: weak-entity resolution BedSpace into Room (beds as `bed_count` integer, no rows). Justification: "one occupant by definition" per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:43` suggests count semantics.
  - Where evidence does not decide: whether room/unit-path EXCLUDEs exist as DDL or only as tx checks; 08 claims partial excludes for room/unit paths per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` and 11 asserts three EXCLUDEs per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`, but no DDL text for the room/unit variants is shown in `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:89-91` (bed-path only). Stated explicitly.
- Exactly what breaks if merged:
  - A4 bed-overlap guard loses its `(bed_space_id, stay)` GiST key per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:91`; text-label equality cannot use the same gist opclass without a new design (not found).
  - Restriction targeting by `spaceCode` per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:18` loses its row; `GET {dormcareBase}/v1/spaces/{spaceCode}/status` reconcile per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:31` has no local join target.
  - Denominator exclusion ("Restricted beds excluded same as vacant") per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:32` loses its per-bed flag.
  - 1205 seed of 6 beds (BR1 B1-B4 + BR2 B1 + BR3 B1) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:43` and per-tenant totals 1100/1400/500 per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82` lose their grain.
- Verification: `pg_constraint` shows one-level CHECK + 3 EXCLUDEs and overlap probe Q4 zero rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15` and `:33`; `GET/PATCH /v1/bed-spaces/{spaceCode}` 409-while-RESTRICTED per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:19`; pre-assignment `GET spaces/{spaceRef}/status` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:31`.

## E05 Tenant (person)

- Purpose: person identity separate from occupancy; statement owner. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:39` defines `tenant_id PK, tenant_code UQ (T-001), full_name, contact, created_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:49` splits contact to `contact_phone, contact_email nullable UQ-when-present`.
- Requirements served:
  - FR2 assign tenant to space per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`.
  - FR5 per-tenant statements per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`; tenant-scoped `GET /v1/tenants/{id}/statements` and self-only rule per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:25`.
  - FR6 ledgers keyed by tenant history per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`.
  - No direct A-line names Tenant alone; A2 statement and A5 move-out flow traverse Tenant -> Tenancy per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:20-29`.
- Relationships:
  - Tenant 1:N Tenancy via `tenancy.tenant_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`; Tenancy side total, Tenant side partial (a Tenant row may exist before first assignment; minimum-cardinality display rule not found, stated as not found).
  - Tenant 1:N AppUser (tenant login) via `app_user.tenant_id FK nullable` with `CHECK role=tenant iff set` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:136`. Infra, not graded.
  - Inspection request carries both `tenancyId` and `tenantId` per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:13`.
- Merge / demotion / resolve candidates:
  - Analysis C-T01: synonym merge Tenant -> Tenancy (person columns folded into each Tenancy row). Justification: fewer tables; transfer history already opens a new Tenancy row per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`.
  - Where evidence does not decide: whether one person holds multiple tenancies over time (transfer case `TEN-1205-01` to `TEN-1205-07` for T-0001/T-001 per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:130` and `:53`) requires person identity to survive a merge; evidence shows the transfer pattern but no explicit "one tenant many tenancies" cardinality sentence beyond `Tenant 1:N Tenancy` in `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:18`. The need for a stable person key across transfers is analysis, stated explicitly as interpretive.
- Exactly what breaks if merged:
  - Transfer audit (close old upper + open new row + paired transfer_out/transfer_in) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128-130` loses the stable `tenant_id` linking the two rows; moved-tenant query "2+ rows ordered by recorded_at/lower(stay)" per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` has no grouping key.
  - Contact uniqueness (`email UQ-when-present`, OQ3 open) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:49` and `:168` duplicates per tenancy row and invites update anomalies (03 normalization note on avoiding update anomalies per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37`, applied by analogy).
  - Tenant self-scope (`tenant read-only own bills`) per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:11` and `app_user.tenant_id` link per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:136` lose their join.
- Verification: `POST /v1/tenants` + `GET /v1/tenants/{id}` landlord-or-self per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:21`; moved-tenant 2+ history rows check per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; contact UQ behavior per OQ3 `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` (open, so verification is blocked until decided, stated explicitly).

## E06 RentalRate (config snapshot, immutable in practice)

- Purpose: pinned rent agreement per tenancy; rate history via new rows. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:41` defines `rate_id PK, amount, currency PHP, effective DATERANGE NOT isempty, note, created_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:57` redefines as `rate_id PK, property_id FK, unit_id/room_id/bed_space_id nullable same one-level CK, monthly_rent, is_active bool, created_at, updated_at`, with rule "Edits insert new rows", sample master-bed 4000.00 active. Validator notes 09 wins per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`.
- Requirements served:
  - FR2 rate term at assignment per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27` ("with move-in, expected move-out, rate, deposit, status").
  - FR3 rent generation per active tenancy per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`; statement rent line 4000.00 per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`.
  - OQ1 open (is_active bool vs effective daterange for mid-cycle move-in TEN-1205-05 10-16 and retroactive correction) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.
- Relationships:
  - RentalRate 1:N Tenancy via `tenancy.rate_id FK NOT NULL` ("tenancy pins rate_id at creation") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:17` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`. Tenancy side total.
  - RentalRate N:1 Property/Space (09 only): `property_id FK` plus nullable space FKs with one-level CK per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:57`. Not found in 08; participation undecided, stated explicitly.
  - ERD line `RentalRate -> Tenancy (rate FK)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:23`.
- Merge / demotion / resolve candidates:
  - Analysis C-RR01: attribute demotion RentalRate -> Tenancy (store `monthly_rent` as a column on Tenancy, drop Rate table). Justification: reduction candidate "Rental Rate folded into Tenancy vs kept for rate history" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`; each tenancy pins one rate so the FK looks collapsible.
  - Analysis C-RR02: synonym merge of 08 `amount/effective` vs 09 `monthly_rent/is_active` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; rename only.
  - Where evidence does not decide: OQ1 (bool vs daterange versioning) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` must be answered before folding; if retroactive correction or mid-cycle re-pointing is required, a bare amount column is insufficient. Stated explicitly.
- Exactly what breaks if merged:
  - Rate history ("rate change = new row + old is_active=false; existing tenancies keep old row") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:17` loses its versioned row; concurrent tenancies sharing one rate duplicate the amount and invite update anomalies per the normalization note `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37` (by analogy).
  - Deposit-vs-rate separation ("Deposit is a tenancy term, not a rate") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:17` is the only explicit fold boundary; folding further erases it.
  - Statement rent-line reproducibility (rent 4000.00 with pinned rate) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71` depends on the pin; without it the rent source is "typed per tenancy" with no history.
- Verification: rate pin check (existing tenancies keep old row after rate change) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:17`; A2 rent line 4000.00 per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`; OQ1 resolution per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` (blocked until decided).

## E07 Tenancy (occupancy record, exactly one space level per row)

- Purpose: central occupancy fact linking person, space, rate, and stay period; anchor for bills, allocations, settlement, history. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` defines `tenancy_id PK, tenancy_code UQ (TEN-1205-03), tenant_id FK NOT NULL, rate_id FK NOT NULL, unit_id/room_id/bed_space_id FK NULL with CHECK num_nonnulls = 1, stay DATERANGE NOT NULL, status, deposit, expected_move_out, created_at`, plus EXCLUDE guards and no-UPDATE history rule. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:53` redefines status as `active/ended/cancelled`, adds `deposit_amount, closed_at`, drops `reserved/expected_move_out` per validator `:164`.
- Requirements served:
  - FR2 full (assign, move-in/out, rate, deposit, status, transfer close-old/open-new) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`.
  - FR3 rent per active tenancy per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`.
  - FR5 statements per tenant per cycle per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`.
  - FR7 inspection request carries tenancyId per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:13`; verified charge appends to final statement of the tenancy per `:17`.
  - A3 one bill per (cycle, tenancy) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47`; A4 overlap/capacity per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`; A5 move-out restriction/clearance per `:52`.
- Relationships:
  - Tenancy N:1 Tenant (total) and N:1 RentalRate (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`.
  - Tenancy N:1 Unit | Room | BedSpace (exactly one, conditional total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:7-9`; "Unit derived by join, never stored redundantly" per `:7` applies when the row uses room/bed path (unit reached via Room -> Unit).
  - Tenancy 1:N Bill (each bill has `tenancy_id FK NOT NULL`) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47`, with `UQ (cycle_id, tenancy_id)`.
  - Tenancy 1:N BillItem via denormalized `bill_item.tenancy_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49`.
  - Tenancy 1:N UtilityAllocation via `allocation.tenancy_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`.
  - Tenancy 1:N DepositSettlement via `settlement.tenancy_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59`.
  - Tenancy 1:N OccupancyHistory via `history.tenancy_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:61`.
  - Diagram summary `Tenant -> Tenancy -> (Unit | Room | BedSpace)` and `Tenancy -> OccupancyHistory (fact)`, `Tenancy -> DepositSettlement` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:20-29`.
- Merge / demotion / resolve candidates:
  - Analysis: Tenancy is the merge hub; no candidate proposes folding Tenancy into another table. Candidates C-RR01, C-T01, C-DS01 fold neighbors into Tenancy, not the reverse.
  - Where evidence does not decide: 08-vs-09 status and deposit-column shape (`reserved/expected_move_out` vs `cancelled/closed_at`, `deposit` vs `deposit_amount`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; the trim keeps one set but evidence does not pick it beyond the validator preference. Stated explicitly.
- Exactly what breaks if Tenancy itself is merged (hypothetical, not proposed):
  - Every downstream FK (bill, allocation, settlement, history) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47-61` loses its parent; idempotency keys `(cycle, tenancy, item)` per `:49` and `(charge, tenancy)` per `:55` lose the tenancy leg.
  - EXCLUDE overlap guard per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:91` and one-level CHECK per `:90` have no host table.
  - Transfer semantics (close upper + open new row, never UPDATE) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` become unrepresentable.
- Verification: one-level CHECK probe plus 3-EXCLUDE display per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15` and `:33`; `POST /v1/tenancies` 409 overlap/capacity/RESTRICTED and transfer/close flows per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:21`; A4 probes per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:51`.

## E08 BillingCycle (monthly run scope)

- Purpose: monthly run scope serialized by row lock; idempotency boundary. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:45` defines `cycle_id PK, cycle_code UQ (CYC-2026-09), period_start/end DATE CHECK start <= end, status open/locked/posted, locked_at, created_at`, with "Run locks row SELECT FOR UPDATE in one tx". `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:63` re-scopes to property (`property_id FK, UQ (property_id, period_start)`), status `open/posted`, adds `billing_date, due_date, run_idempotency_key UQ, posted_at`.
- Requirements served:
  - FR3 billing runs per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`; run tx `BEGIN; SELECT cycle FOR UPDATE` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39`.
  - A3 double run yields zero dupes per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:50`, via cycle lock plus `UQ (cycle, tenancy, item)` per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26` and second-sees-billed exit per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`.
  - OQ7 open (locked state, posted setter, zero-occupant recording) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.
- Relationships:
  - BillingCycle 1:N Bill via `bill.cycle_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47`.
  - BillingCycle 1:N BillItem via denormalized `bill_item.cycle_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49`.
  - BillingCycle 1:N UtilityCharge via `charge.cycle_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`.
  - BillingCycle N:1 Property (09 only) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:63`. Not found in 08.
  - Diagram `BillingCycle -> Bill -> BillItem` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:24`.
- Merge / demotion / resolve candidates:
  - Analysis C-CY01: attribute demotion BillingCycle -> Bill (cycle period columns folded into each Bill row, drop Cycle table). Justification: reduction candidate "Billing Cycle derived vs kept" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`; one cycle row fans out to many bills so the parent looks like overhead.
  - Where evidence does not decide: OQ7 (whether `locked` is a real state, who sets `posted_at/run_idempotency_key`, how zero-occupant cycles record) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`; without OQ7 the lock target for `SELECT cycle FOR UPDATE` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39` has no agreed replacement. Stated explicitly.
- Exactly what breaks if merged:
  - Run serialization loses its lock row; `SELECT cycle FOR UPDATE` per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:39` and "second sees billed and exits zero-write" per `:43` need a single row to contend on; per-bill locks do not serialize a batch.
  - Idempotency scope `(cycle, tenancy, item)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49` loses the cycle leg; `POST /v1/billing/runs` dedup and `409 dup unitCode+yearMonth` on cycle create per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:23` have no key.
  - Zero-occupant handling ("write zero-amount vacancy-flag item, no allocation rows, flag cycle_unit vacant") per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:32` loses the row that carries the flag.
  - 1205 seed cycle `CYC-2026-09 2026-09-01/30` per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23` has no host.
- Verification: cycle `FOR UPDATE` double-run test (second exits zero-write) per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:43`; `POST /v1/billing/cycles` 409-dup and `GET /v1/billing/runs/{id}` per-charge SUM check per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:23`; OQ7 answers per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.

## E09 Bill (header per tenancy per cycle)

- Purpose: one header per tenancy per cycle; groups statement lines; payment target. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47` defines `bill_id PK, cycle_id FK NOT NULL, tenancy_id FK NOT NULL, total_due DEFAULT 0 CHECK >= 0, due_date, created_at`, with `UQ (cycle_id, tenancy_id)` and "Status derived on read". `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:67` replaces stored total with derived totals, adds `bill_number UQ (BILL-2026-10-TEN-1205-01), kind regular/final, issue_date, due_date`.
- Requirements served:
  - FR3 (one bill per tenancy per cycle; multiple payments per bill) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`.
  - FR5 statements (rent + lines + previous balance = total due; balances derived by SUM) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:25`.
  - A2 statement 5550 trace per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:49`; A3 `UQ (cycle, tenancy)` guard per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26`; A5 final statement receives verified damage per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:17`.
  - Views `v_bill_paid` and `v_tenant_balance` derive paid/billed from Bill + Payment per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:67-76`.
- Relationships:
  - Bill N:1 BillingCycle (total) and N:1 Tenancy (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:47`.
  - Bill 1:N BillItem via `bill_item.bill_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49`.
  - Bill 1:N Payment via `payment.bill_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:57`; "Multiple per bill" per same line; tx `SELECT bill FOR UPDATE, INSERT payment, COMMIT` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:98`.
  - Bill 1:N DepositSettlement (partial, nullable) via `settlement.bill_id FK NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59`.
  - Diagram `Bill + Payment -> v_balance (view)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:26`.
- Merge / demotion / resolve candidates:
  - Analysis C-BL01: associative consolidation Bill + BillItem into a single Line table (header columns repeated per line). Justification: header carries only keys plus derived total, so it looks like overhead.
  - Analysis C-BL02: synonym merge of 08 stored `total_due` vs 09 derived totals per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; this is a column cut, not a table cut, and 09 already decides it (derived).
  - Where evidence does not decide: whether `kind regular/final` and `bill_number` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:67` are required for the A5 final-statement path, or whether finality can live on BillItem `item_key damage:<id>` alone; OQ6 (final-bill creator when cycle posted) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` leaves this open. Stated explicitly.
- Exactly what breaks if merged:
  - A3 header guard `UQ (cycle_id, tenancy_id)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:93` has no host; line-level UQ alone cannot prevent two headers for one tenancy-cycle.
  - Payment target disappears; payment tx locks `bill` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:98` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`; concurrency test "two sessions SELECT bill FOR UPDATE" per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` needs the row.
  - Derived views group by `bill_id`/`tenancy_id` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:67-76`; status paid/partial/unpaid/overdue per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:28` loses its grouping key.
  - Settlement link `settlement.bill_id` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59` dangles.
- Verification: `UQ (cycle_id, tenancy_id)` DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:93`; `GET /v1/bills/{id}` items + payments + derived balance per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:27`; payment serialization test (3000 + 2550 = 5550 balance 0 paid) per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` and samples per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:100`.

## E10 BillItem (idempotent statement line)

- Purpose: individual statement line with double-run guard and damage path. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49` defines `bill_item_id PK, bill_id FK NOT NULL, cycle_id FK NOT NULL, tenancy_id FK NOT NULL, item_key (rent, util:CHG-EL-COMMON, verified:INSP-09-114, prev-balance), amount CHECK >= 0, source_ref, created_at`, with `UQ (cycle_id, tenancy_id, item_key)` as double-run guard (A3). `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71` normalizes to `bill_id FK`, adds `kind rent/utility/damage/adjustment`, `description`, `allocation_id FK nullable with CK kind=utility iff set`, `source_event_id (inbox ref for damage)`, allows negative reversals (`amount <> 0 AND (kind=adjustment OR amount > 0)`), sample 5550 lines plus 1500.00 damage sample.
- Requirements served:
  - FR4 rule recorded per row (rule_name + params per allocation row) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`; statement shows "rule per line" per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`.
  - FR5 line detail per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:30`; `GET /v1/statements/{id}` rent + lines with ruleName/scope + prev + totalDue per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:25`.
  - FR7 verified charge "appends one Bill Item to final statement" per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:17` and per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:33` (one tx append, 404 unknown tenancy, 422 non-chargeable).
  - A2 5550 = 4000 + 500 + 600 + 200 + 250 + 0 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:49`; A3 `UQ (cycle, tenancy, item)` per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:26`; A5 damage on final statement per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59`.
- Relationships:
  - BillItem N:1 Bill (total) plus denormalized N:1 Cycle and N:1 Tenancy per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:49`. 09 normalizes to bill_id FK per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; UQ form differs (`bill_id,item_key` per `:25` vs `cycle,tenancy,item` per 08), flagged equivalent "while bill stays UQ cycle/tenancy" per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9`.
  - BillItem N:1 UtilityAllocation (partial, nullable) via `allocation_id FK nullable with CK kind=utility iff set` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`. Not found in 08.
  - BillItem N:1 Inbox event (partial, nullable) via `source_event_id` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`; damage `item_key damage:<inspectionId>` wiring is OQ6 per `:168`.
- Merge / demotion / resolve candidates:
  - Analysis C-BI01: associative consolidation BillItem -> UtilityAllocation (one line table serving both shares and statement lines). Justification: utility lines already carry `allocation_id` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`, so the join looks redundant.
  - Analysis C-BI02: attribute demotion of `prev-balance` and `included in rent (0.00)` log lines into Bill header. Justification: billing engine logs `included in rent (0.00)` with no rows for `included` method per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  - Where evidence does not decide: whether denormalized `(cycle_id, tenancy_id)` on the line is required for A3, or whether `(bill_id, item_key)` suffices; 09 and 11 state equivalence only while Bill keeps its UQ per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:25` and `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9`. If Bill is also cut, the equivalence collapses. Stated explicitly.
- Exactly what breaks if merged:
  - Non-utility lines (rent, prev-balance, damage, adjustment) lose their host; allocations only cover utility shares per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`, while damage bypasses `utility_charge` ("DORMCARE verified charges bypass this table and append as damage items directly") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:73`.
  - A3 line guard `UQ (cycle, tenancy, item_key)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:94` has no host; zero-dupe proof ("second seed + billing inserts 0 new rows", dup-group queries 0 rows) per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:27` and `:33` fails.
  - A2 trace (6-line 5550 with rule+params per line) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82` and adjustment reversals ("Corrections are reversals/new rows, never UPDATE posted allocations") per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:26` lose their append-only row.
  - DORMCARE charge path (one tx appends BillItem; older verifiedAt 409) per `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:15` has no target.
- Verification: `UQ (cycle, tenancy, item)` DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:94`; A2 5550 line sums per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:55`; replay check dup-group 0 rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; OQ6 wiring per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.

## E11 UtilityCharge (landlord-entered household charge to split)

- Purpose: the total to be split; zero-variance anchor. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51` defines `charge_id PK, charge_code UQ (CHG-EL-COMMON), cycle_id FK NOT NULL, unit_id FK NOT NULL, room_id FK NULL, scope unit/room/individual, total CHECK >= 0, description, created_at`, with room-iff-room guard. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:75` adds `utility_type electricity/water/internet/aircon/damage/other, amount, created_by FK app_user`, states DORMCARE verified charges bypass this table.
- Requirements served:
  - FR4 3 scopes x 5 methods per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`; scope enum and room-iff guard per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:11` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`.
  - A1 charge totals (common 3000, master AC 2400, BR2 AC 900) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`; A6 `SUM(allocations) = charge total, zero rows mismatch` per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:53` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`.
  - `POST /v1/utility-charges` (scope CHECK, room requires roomCode, fixed sum/pct validated) per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:23`.
- Relationships:
  - UtilityCharge N:1 BillingCycle (total) and N:1 Unit (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`.
  - UtilityCharge N:1 Room (partial, conditional on scope=room) per same line and guard.
  - UtilityCharge 1:N UtilityAllocation via `allocation.charge_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`.
  - Diagram `UtilityCharge -> UtilityAllocation (rule FK + snapshot)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:25`.
- Merge / demotion / resolve candidates:
  - Analysis C-UC01: associative consolidation UtilityCharge + UtilityAllocation into one Split table (total repeated per share row). Justification: reduction candidate "Utility Charge / Allocation Rule / Utility Allocation consolidation" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`.
  - Analysis C-UC02: synonym merge of 08 `total/description` vs 09 `amount/utility_type/created_by` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164`; rename only.
  - Where evidence does not decide: whether consolidation keeps the header total as a CHECK against the sum, or drops it and loses A6; engine requires "Post-condition per charge SUM = total else ROLLBACK whole batch" per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27`. A merged table without a stored total cannot express that CHECK. Stated explicitly.
- Exactly what breaks if merged:
  - A6 anchor disappears; verify "per-charge SUM != total 0 rows" per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` has no `total` to compare against.
  - Scope guard host disappears; `scope CHECK + room-iff-room_id` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51` and "room and individual charges must never fall into the unit denominator" per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:11` lose their row.
  - Charge-level idempotency and audit (`UQ (charge, tenancy)` on the child still needs the parent key) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:95` lose one leg.
  - 1205 charge seeds (5 charges incl. water 1200 and internet 1500) per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23` have no host.
- Verification: room-iff CHECK DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:51`; A6 HAVING-mismatch 0 rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; `GET /v1/utility-charges/{id}/allocations` SUM=total per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:23`.

## E12 AllocationRule (split policy, one active per property/unit/type/scope)

- Purpose: reusable split policy referenced by every share for statement reproducibility. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:53` defines `rule_id PK, rule_name, method included/equal/room_based/occupancy_day/fixed, params JSONB, created_at`, with `UQ (rule_name, method)` and "Fixed validated in code". `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79` adds `property_id FK, unit_id FK nullable, scope, utility_type nullable, is_active, CK method<>room_based OR scope=room`; samples unit-equal, room-equal aircon, occupancy-day, fixed-individual; "Rule selection: unique active rule matching (property, unit, utility_type, scope); zero or multiple matches fails the run" per `:13`.
- Requirements served:
  - FR4 full method set per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`; methods 1-5 defined per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:15-19` and engine detail per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15`.
  - FR5/A2 "rule per line" per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:82`; allocation carries `allocation_rule_id FK + inputs snapshot` per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`.
  - OQ2 open (unit-specific vs property-default priority, or fail-closed) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.
- Relationships:
  - AllocationRule 1:N UtilityAllocation via `allocation.rule_id FK NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`.
  - AllocationRule N:1 Property and N:1 Unit nullable (09 only) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79`. Not found in 08.
- Merge / demotion / resolve candidates:
  - Analysis C-AR01: attribute demotion AllocationRule -> UtilityAllocation (copy `method + params` onto each share row, drop Rule table). Justification: allocation already snapshots inputs per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`, so the rule looks duplicative.
  - Analysis C-AR02: attribute demotion AllocationRule -> UtilityCharge (policy lives on the charge). Justification: one charge uses one method per run per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:11`.
  - Where evidence does not decide: rule reuse across charges and cycles (one rule row referenced by many allocations) vs per-charge policy; 09 rule-selection uniqueness per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:13` implies reuse, but no charge-count-per-rule statistic is on file. OQ2 priority is also open per `:168`. Both stated explicitly as undecided.
- Exactly what breaks if merged:
  - Statement honesty ("rule recorded per charge" FR4 per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29`, "rule_name + params per allocation row" same line) loses its canonical parent; per-row copies can diverge across shares of one charge with no UQ to catch it.
  - Rule-selection fail-closed ("zero or multiple matches fails the run before any write") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:13` loses the table it queries.
  - `UQ (rule_name, method)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:53` and room_based guard (`CK method<>room_based OR scope=room`) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:79` have no host.
  - 1205 rules (equal/unit, equal/room, individual, 3 rows) per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23` have no host.
- Verification: `UQ (rule_name, method)` DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:53`; allocations query shows `rule_name + inputs per row, SUM=total` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:23`; OQ2 decision per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.

## E13 UtilityAllocation (one share per tenancy per charge, insert-only fact)

- Purpose: auditable share row making statements reproduce; 3NF fix for shares. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55` defines `allocation_id PK, charge_id FK NOT NULL, tenancy_id FK NOT NULL, rule_id FK NOT NULL, amount CHECK >= 0, inputs JSONB snapshot, created_at`, with `UQ (charge_id, tenancy_id)` and "Zero-variance per charge in one tx or ROLLBACK (A6). Reversals only." `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:83` replaces JSONB with typed columns (`occupant_count, days_present/days_total, fixed_amount, fixed_pct`), samples common six rows 500.00 count 6 and remainder two 200.84 + four 200.83.
- Requirements served:
  - FR4 shares with rule + snapshot per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:29` and `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24`.
  - FR6 append-only ledger per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`; append-only list includes utility_allocation per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:5`.
  - A1 per-tenant shares (500 x6, 600 x4, 900 x1) and A6 zero-variance per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48` and `:53`; Largest Remainder tiebreak `tenancy_id ASC` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:15` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:20-27`.
  - 3NF note: "Occupancy History and Utility Allocation are separate fact tables (3NF fix)" per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37`.
- Relationships:
  - UtilityAllocation N:1 UtilityCharge, N:1 Tenancy, N:1 AllocationRule (all total on the child side) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:55`.
  - UtilityAllocation 1:N BillItem (partial, optional) via `bill_item.allocation_id FK nullable` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`. Not found in 08.
  - Diagram `UtilityCharge -> UtilityAllocation (rule FK + snapshot)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:25`.
- Merge / demotion / resolve candidates:
  - Analysis C-UA01: associative consolidation into BillItem (shares live only as statement lines, drop Allocation table). Justification: `allocation_id` on the line per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71` suggests the line already points at the share.
  - Analysis C-UA02: synonym merge of 08 JSONB `inputs` vs 09 typed snapshot columns per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164` and `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9`; column-shape decision, not a table cut.
  - Where evidence does not decide: which snapshot shape survives (JSONB vs typed columns); validator prefers 09 per `:164` but the prof has not confirmed. Stated explicitly.
- Exactly what breaks if merged:
  - A6 per-charge SUM check loses its fact table; "SUM(allocation) = charge.amount in-tx or ROLLBACK" per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:15` and engine post-condition per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:27` cannot run on statement lines that also carry rent/damage/adjustments.
  - Reproducibility snapshot (occupant count, day weights, fixed amount/pct) per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:24` and per-charge method detail per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:15` lose their row; Largest Remainder audit (floor + remainder distribution) per `:20-27` cannot be re-derived from rounded lines.
  - Idempotency `UQ (charge_id, tenancy_id)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:95` has no host; 23-allocation seed set per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:23` has no host.
  - 3NF separation rationale per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37` is violated by folding facts into statement lines.
- Verification: `UQ (charge_id, tenancy_id)` DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:95`; A6 mismatch 0 rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; 1205 remainder case two 200.84 + four 200.83 per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:83` and `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:35`.

## E14 Payment (multiple per bill, append-only)

- Purpose: payment ledger; derived-balance input. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:57` defines `payment_id PK, bill_id FK NOT NULL, amount CHECK > 0, transaction_reference UQ, paid_at, created_at`, "Multiple per bill", tx `SELECT bill FOR UPDATE, INSERT, COMMIT`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:89-98` confirms columns and keys, samples two payments 3000.00 + 2550.00 on the 5550.00 bill.
- Requirements served:
  - FR3 multiple payments per bill, transaction reference UNIQUE per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28`.
  - FR5/FR6 balances derived (`due = SUM(items), paid = SUM(payments)`) per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`; status paid/partial/unpaid/overdue from SUMs per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:28`.
  - A2 balance proof (5550 billed, 3000 + 2550 paid = 0 balance paid) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:100` and concurrency gate per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`.
- Relationships:
  - Payment N:1 Bill (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:57`; index on `bill_id` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:98`.
  - No other FKs on Payment in either file (not found for any second parent; stated as not found).
- Merge / demotion / resolve candidates:
  - Analysis C-PY01: attribute demotion Payment -> Bill (payments as columns or JSONB array on Bill). Justification: fewer tables.
  - Where evidence does not decide: not applicable as a keep-decision; evidence affirmatively keeps Payment separate (multiple-per-bill + UQ + concurrency lock all require rows). The only open point is sample timestamps, not the table. Stated explicitly.
- Exactly what breaks if merged:
  - "Multiple per bill" per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:57` becomes unrepresentable in fixed columns; JSONB arrays lose `UQ (transaction_reference)` per `:96` and the dup-reference reject proof per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:100`.
  - Payment tx and concurrency gate ("two sessions SELECT bill FOR UPDATE, both commit; rollback variant") per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` lose the INSERT row the lock protects.
  - Views `v_bill_paid` / `v_tenant_balance` (`LEFT JOIN payment`, `SUM(p.amount)`) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:67-76` lose their source table.
  - `POST /v1/payments` (key required, txnRef UQ 409) and `GET /v1/payments?billId=` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:27` lose their resource.
- Verification: `UQ (transaction_reference)` DDL per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:96`; two-payment sample sum per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:100`; concurrency test per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; `POST /v1/payments` 409-dup per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:27`.

## E15 DepositSettlement (deposit lifecycle + final statement)

- Purpose: deposit hold/apply/refund lifecycle and final settlement. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59` defines `settlement_id PK, tenancy_id FK NOT NULL, bill_id FK NULL, amount, kind deposit_hold/deposit_apply/settlement/refund, created_at`, with "Verified DORMCARE damage lands as BillItem on final statement, settled here (A5)". `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:104-116` adds `status open/settled`, samples hold 4000.00 / apply 1500.00 against final damage bill 201 / refund 2500.00, writers MOVEOUT/BILLING.
- Requirements served:
  - FR2 deposit term per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27`; "Deposit is a tenancy term, not a rate" per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:17`.
  - FR3 carried balances per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:28` (partially; carried balance also flows as next-cycle prev-balance line per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:47`).
  - A5 move-out settle path per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52` and per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59`.
  - OQ5 open (open-settled transitions, partial apply/refund, amount sign/CHECK, settlement.bill_id vs final bill kind=final link) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.
- Relationships:
  - DepositSettlement N:1 Tenancy (total) and N:1 Bill partial-nullable per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:59`; indexes `(tenancy_id)` and `(bill_id) WHERE NOT NULL` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:114`.
  - Diagram `Tenancy -> DepositSettlement` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:28`.
  - Flow coupling: verified damage lands as BillItem kind damage with `source_event_id`, then settles here per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:114`.
- Merge / demotion / resolve candidates:
  - Analysis C-DS01: synonym merge / attribute demotion DepositSettlement -> Tenancy + BillItem (deposit as `tenancy.deposit_amount` plus `adjustment` lines, drop Settlement table). Justification: reduction candidate "Deposit/Settlement folded or kept" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`; tenancy already stores `deposit/deposit_amount` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43` and `:53`; bill_item already allows negative adjustments per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:71`.
  - Where evidence does not decide: OQ5 per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` (transitions, partial apply, sign convention, link to final bill) is fully open; without it neither the fold nor the keep can be verified. Stated explicitly.
- Exactly what breaks if merged:
  - Four-kind lifecycle (`deposit_hold/deposit_apply/settlement/refund`) with `status open/settled` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:104-114` collapses to a single amount with no state; partial apply + refund sample (4000 hold, 1500 apply, 2500 refund) per `:116` cannot be distinguished from a balance.
  - Final-bill linkage (`settlement.bill_id` set on apply/settlement) per same lines dangles; OQ6 final-bill creator question per `:168` gets harder, not easier.
  - MOVEOUT writer separation ("MOVEOUT final bill if none + settlement rows; BILLING owns final BillItem lines") per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:114` loses its table boundary.
- Verification: kind CHECK + status CHECK DDL per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:104-114`; hold/apply/refund sample walk per `:116`; OQ5 answers per `:168` (blocked until decided).

## E16 OccupancyHistory (append-only fact, 3NF)

- Purpose: occupancy event trail (assign, transfer, move-out, restrict, clear) with space snapshot. `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:61` defines `history_id PK, tenancy_id FK NOT NULL, event assign/transfer_out/transfer_in/move_out/restrict/clear, space_snapshot JSONB NOT NULL, recorded_at`. `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:120-130` confirms keys and index `(tenancy_id, recorded_at)`, writers LANDLORD/MOVEOUT/INGEST, transfer rule "never UPDATE", Q4 proof "2+ rows ordered by recorded_at/lower(stay), zero overlapping stays".
- Requirements served:
  - FR6 occupancy history append-only per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:31`; append-only list includes occupancy_history per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:5`.
  - FR2 transfer history (close old + open new, never UPDATE) per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:27` and `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`.
  - FR7 restriction trail (restrict/clear events from INGEST) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128` and protocol per `:23`.
  - A4 overlap proof support and A5 move-out trail per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`.
  - 3NF note per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37`.
- Relationships:
  - OccupancyHistory N:1 Tenancy (total) per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:61`.
  - Diagram `Tenancy -> OccupancyHistory (fact)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:27`.
  - No other parent FKs found (stated as not found).
- Merge / demotion / resolve candidates:
  - Analysis C-OH01: attribute demotion OccupancyHistory -> Tenancy (history as status-change columns or JSONB log on Tenancy). Justification: reduction candidate "Occupancy History kept as history or view" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`.
  - Analysis C-OH02: replace with a view over Tenancy stays (closed uppers imply transfers). Justification: transfer already closes `upper(stay)` per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:43`, so the trail looks derivable.
  - Where evidence does not decide: whether restrict/clear events (which change no stay bound) are derivable from stays alone; evidence shows they are separate events per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128` with `space_snapshot JSONB` per `:120-127`, which a stay-only view cannot reproduce. The view-replacement therefore fails on INGEST events by the files own definitions, but the prof has not ruled. Stated explicitly.
- Exactly what breaks if merged:
  - Transfer-out/transfer-in pairing (samples rows 31/32 for T-0001 BR1-B1 to BR3-B1) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:130` collapses; Q4 "moved tenant 2+ rows ordered" per `:128` and per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33` has no rows.
  - Restrict/clear trail (INGEST writer) per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128` disappears; restriction protocol audit ("history + audit in one tx") per `:23` loses the history half.
  - 3NF fact separation per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:37` is violated; `GET /v1/tenancies/{id}/history` and `GET /v1/history/occupancy` per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:21` and `:29` lose their source.
- Verification: index `(tenancy_id, recorded_at)` per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:128`; history gate (2+ rows, one open, zero self-overlap) per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; transfer sample rows per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:130`.

## Cross-entity candidate summary (techniques)

- Synonym merge (rename-only, no count cut): 08-vs-09 field names per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164` (property, unit, room, bed, tenant, rate, tenancy, cycle, bill, bill_item, charge, rule, allocation, settlement). Must land before any count cut per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9`.
- Attribute demotion (table -> columns on parent): C-P01 (Property -> Unit), C-RR01 (Rate -> Tenancy), C-CY01 (Cycle -> Bill), C-DS01 (Settlement -> Tenancy + BillItem), C-OH01 (History -> Tenancy), C-B02 (minor lines -> Bill), C-PY01 (Payment -> Bill, not recommended).
- Weak-entity resolution (child key depends on parent code): C-U01 (Unit -> Property), C-B03 (BedSpace -> Room as count), C-R02 (Room -> Unit).
- Associative consolidation (two tables sharing one grain into one): C-BL01 (Bill + BillItem), C-UC01 (Charge + Allocation), C-BI01 (BillItem + Allocation).
- Generalization (siblings under one supertype): C-R01/C-B01 (Room + BedSpace -> Space with space_type).
- Where evidence does not decide the technique choice for any row below, the table says so; the master plan forbids justifying a merge "only by the target count" per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199`.

## Proposed reduced entity set (range, not a single number)

- The prof gave no target count per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:23`; D4 prescribes process over number per `:51`. So this section proposes a range with conditions, not a verdict.
- Firm keep (10 entities, analysis): Tenant, Tenancy, BillingCycle, Bill, BillItem, UtilityCharge, UtilityAllocation, Payment, plus two of the four hierarchy levels. Reasoning: Tenancy hub, billing grain (Charge -> Allocation -> BillItem), money ledger (Payment), and person identity have no safe fold per the breakage notes above; hierarchy keeps at least the levels that carry distinct billing scopes (unit-shared vs room-shared) per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:7-11` and distinct restriction targets per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:39-43`.
- Conditional keep (up to 4 more, each gated):
  - Property (E01): keep iff multi-building scope or FR8 per-property predicate stays; else demote per C-P01. Gate: prof confirms scope.
  - Room vs BedSpace (E03/E04): keep both iff per-bed overlap guard (A4) and room-shared billing both stay; else generalize to Space per C-R01. Gate: A4 + A1 room-split must-survive per `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:48-51`.
  - RentalRate (E06): keep iff OQ1 requires versioned history; else demote per C-RR01. Gate: OQ1 answer per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`.
  - AllocationRule (E12): keep iff rule reuse + fail-closed selection stay; else demote per C-AR01/C-AR02. Gate: OQ2 answer per same line.
  - DepositSettlement (E15): keep iff OQ5 lifecycle states stay; else fold per C-DS01. Gate: OQ5 answer.
  - OccupancyHistory (E16): keep iff restrict/clear trail + transfer pairing stay; else view per C-OH02. Gate: FR6 + A5 evidence bar.
- Count range (analysis): 10 (firm) + 0-4 conditional = 10-14 graded entities if hierarchy keeps 2 levels and at least 0-2 of the conditional billing/history tables survive; 11-15 if hierarchy keeps 3 levels. The commonly quotable middle is 11-13. Evidence does not decide the final number; the gates above do. Stated explicitly.
- Infra stays out of the graded ERD but present in DDL per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199` and per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:18` (sessions, audit_log, outbox, inbox).

## Decision-table skeleton (candidate rows)

Columns per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199`: merge ID, from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, verification. Decided-by/date left blank for the Oct 3 gate.

| Merge ID | From -> to | Technique | Reason | Requirements preserved | Keys/cardinalities preserved | Risks | Verification |
|---|---|---|---|---|---|---|---|
| M01 | Property -> Unit (drop E01) | attribute demotion | single-building demo; address as unit columns | FR1 spaces; A1 splits regrouped by unit | UQ (property_id, unit_no) lost; 1:N Property:Unit collapses; user_property_access FK dangles | FR8 scope, cycle UQ (property_id, period_start), rule property-defaults break | POST /v1/properties flow per 10-API-Spec.md:19; cycle UQ probe; scope predicate test |
| M02 | Room + BedSpace -> Space (merge E03 + E04) | generalization | shared restriction triple and code prefix | FR1, FR4 room-shared, A1 AC splits, A4 overlap, A5 restrict | 1:N Room:BedSpace becomes self-FK; UQ (unit_id, room_no) + UQ (room_id, bed_label) remapped; EXCLUDE key rewritten | scope-leak guard, per-bed gist guard, restrict granularity weaken | A1 600 x4 / 900 x1 per 08-ERD-and-DDL.md:82; EXCLUDE probe per 11-Migrations-and-Seeds.md:33; 409-restrict per 10-API-Spec.md:33 |
| M03 | RentalRate -> Tenancy (drop E06) | attribute demotion | tenancy pins one rate | FR2 rate term, FR3 rent, A2 rent 4000 line | 1:N Rate:Tenancy collapses; rate history rows lost | OQ1 versioning, concurrent-tenancy rate sharing, deposit-vs-rate boundary | rate-pin test per 09-Data-Dictionary.md:17; A2 rent line; OQ1 answer per :168 |
| M04 | BillingCycle -> Bill (drop E08) | attribute demotion | period columns look repeatable | FR3 runs, A3 zero-dupes (claimed) | 1:N Cycle:Bill/BillItem/Charge collapses; UQ (cycle, tenancy, item) loses leg | run serialization lock, vacancy flag, yearMonth 409 all break | double-run zero-write per 12-Billing-Engine.md:43; POST billing/runs per 10-API-Spec.md:23; OQ7 per :168 |
| M05 | Bill + BillItem -> Line (merge E09 + E10) | associative consolidation | header looks thin | FR5 statements, A2 5550 (claimed) | 1:N Bill:Item collapses; UQ (cycle, tenancy) lost | payment lock target, status views, settlement link break | UQ DDL per 08-ERD-and-DDL.md:93; GET bills/{id} per 10-API-Spec.md:27; concurrency test per 11-Migrations-and-Seeds.md:33 |
| M06 | UtilityCharge + UtilityAllocation -> Split (merge E11 + E13) | associative consolidation | one grain temptation | FR4 scopes (claimed) | 1:N Charge:Allocation collapses; UQ (charge, tenancy) lost | A6 anchor, scope guard, remainder audit break | A6 0-rows per 11-Migrations-and-Seeds.md:33; allocations SUM view per 10-API-Spec.md:23 |
| M07 | AllocationRule -> Allocation/Charge (drop E12) | attribute demotion | snapshot already on row | FR4 methods (claimed) | 1:N Rule:Allocation collapses; UQ (rule_name, method) lost | rule reuse, fail-closed selection, statement honesty break | rule+inputs per row per 10-API-Spec.md:23; OQ2 per 09-Data-Dictionary.md:168 |
| M08 | DepositSettlement -> Tenancy + BillItem (drop E15) | synonym merge + attribute demotion | deposit already on tenancy; adjustments on lines | FR2 deposit, A5 settle (claimed) | 1:N Tenancy:Settlement + Bill link lost | 4-kind lifecycle, partial apply/refund, MOVEOUT boundary break | hold/apply/refund walk per 09-Data-Dictionary.md:116; OQ5 per :168 |
| M09 | OccupancyHistory -> Tenancy/view (drop E16) | attribute demotion / view | stays imply transfers | FR2 transfer, FR6 history (claimed) | 1:N Tenancy:History collapses | restrict/clear trail, transfer pairing, history endpoints break | 2+ rows gate per 11-Migrations-and-Seeds.md:33; history endpoints per 10-API-Spec.md:21,29 |
| M10 | Tenant -> Tenancy (drop E05) | synonym merge | person per row temptation | FR2 assign (claimed) | 1:N Tenant:Tenancy collapses; contact UQ lost | transfer linkage, update anomalies, tenant self-scope break | moved-tenant rows per 11-Migrations-and-Seeds.md:33; GET tenants/{id} per 10-API-Spec.md:21 |
| M11 | Payment -> Bill (drop E14) | attribute demotion | NOT RECOMMENDED; listed to reject | none preserved without redesign | 1:N Bill:Payment collapses; UQ (transaction_reference) lost | multi-pay, concurrency, views, payments API all break | UQ DDL per 08-ERD-and-DDL.md:96; concurrency per 11-Migrations-and-Seeds.md:33 |
| M12 | Unit/Room/BedSpace flatten (drop 1-2 levels) | weak-entity resolution | few seed rows | FR1 CRUD (claimed) | 1:N chain shortens; one-level CHECK legs removed | whole-unit/studio paths, AC scope honesty, EXCLUDE keys break | occupancy counts per 11-Migrations-and-Seeds.md:33; A1 splits per 08-ERD-and-DDL.md:82 |

- Status of every row above: UNDECIDED by evidence. Each needs the gate named in its Verification cell plus OQ answers `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` (OQ1 rate, OQ2 rule, OQ5 deposit, OQ6 damage path, OQ7 cycle, OQ8 booking race) and the Oct 3 scope answers (multi-building yes/no; target count) per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:23` and `:51`. Stated explicitly.

## Open evidence gaps (must resolve before merging)

- OQ1-OQ8 fully open per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168` (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race). No merge touching rate, rule, settlement, cycle, charge, or booking is verifiable until its OQ lands.
- 08-vs-09 name/shape deltas unresolved per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:164` and `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:9` (status enums, capacity stored vs derived, rate shape, tenancy status, cycle scope, bill totals, UQ forms, snapshot shape). Merge SQL cannot be written until one set locks.
- Room/unit-path EXCLUDE DDL text not found beyond the bed-path statement in `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:89-91`; 08 claims equivalents per `:43` and 11 claims three EXCLUDEs per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15`, but the two missing statements are not on file. Stated as not found.
- Minimum-cardinality display rules (may a Property have zero Units; may a Tenant exist with zero Tenancies) not found in any file read. Stated as not found.
- Charge freeze rule (OQ4: post-posting immutability) referenced only as an open question per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:168`; no invariant text found. Stated as not found.
- Prof trim target count not found per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:23`; "pre-move-in damages into DORMCARE contract" reading ambiguous per `:24`. Both gate the Oct 3 presentation, not this map.

## Verification checklist (per entity, minimum)

- Hierarchy: migration order 001 gist first, 002 hierarchy, 003 tenancy, 004 billing per `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md:9-14`; FK direction property -> unit -> room -> bed per `:10`; tenancy FKs + EXCLUDE depend on 001 + 002 per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:7`.
- Tenancy: one-level CHECK + 3 EXCLUDE display + overlap probe 0 rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:15` and `:33`; `POST /v1/tenancies` 409s per `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md:21`.
- Billing: A1 splits per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:55`; A2 5550 per same line; A3 dup-group 0 rows per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; A6 mismatch 0 rows per same line; Largest Remainder tiebreak per `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:20-27`.
- Money: NUMERIC in DB + centavos in code + views per `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:25` and `DBMS/Project/01-RENTRACK-Group4/12-Billing-Engine.md:7`; reversals only per `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md:26`.
- Integration: inspection request fields per `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md:13`; verified-charge append per `:17`; restriction/clearance per `:18-19`; HMAC + idempotency + ordering + atomicity per `:23-27`; stub switch is env-only per `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:25-27`.
- History: moved-tenant 2+ rows + one open + zero self-overlap per `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md:33`; samples per `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md:130`.
- Count: re-derive entity count by script per `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:199`; never eyeball.

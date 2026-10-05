# 07 - Project Glossary (RENTRACK + DORMCARE merged)

Version: v1.0 (2026-10-02). Status: draft for the merged blueprint V2.
Purpose: the shared vocabulary agents and humans use for the merged project. Every definition is one or two sentences and carries a `file:line` citation. Nothing here is invented; where a term is absent from the sources, the entry says "not found" and section 14 collects every such case.

## Sources (citation keys are exact file basenames)

| Cited as | Full path |
|---|---|
| `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| `01-PRD.md` | `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` |
| `03-Data-Model.md` | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |
| `04-Billing-Math.md` | `DBMS/Project/01-RENTRACK-Group4/04-Billing-Math.md` |
| `Group-5-DORMCARE-Proposal.md` | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| `DBMS-MERGED-PROJECT-MASTER-PLAN.md` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |

---

## 1. Systems and roles

| Term | Definition | Source |
|---|---|---|
| RENTRACK | The landlord-side system: shared-unit rental, occupancy, rent, utility billing, payments, balances, and tenant statements. Suggested title adds "for Student-Oriented Condominium Rentals". | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:25`, `:30` |
| DORMCARE | The property-care system: property condition, damage reports, inspections, repairs, maintenance, and verified damage charges. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:26`, `:124` |
| Two-system ecosystem | RENTRACK and DORMCARE as separate applications and databases that talk through REST, kept independently defendable. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:21`, `:184` |
| Landlord / property administrator | Primary RENTRACK user; configures spaces, rates, rules, runs billing, reads statements and history. | `01-PRD.md:11` |
| Admin / staff | RENTRACK secondary role with overrides, audit view, and user management. | `01-PRD.md:12` |
| Tenant | Person renting a unit, room, or bed space; in RENTRACK gets a read-only statement view of own bills only. | `01-PRD.md:13`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:42` |
| Maintenance administrator | Primary DORMCARE user. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:26` |
| Shared student accommodation | A condominium unit operated as shared housing for students, the domain both systems target. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:5`, `:11` |

## 2. Spatial structure

| Term | Definition | Source |
|---|---|---|
| Property | Top level of the rental hierarchy: the condominium building being managed. Listed as a RENTRACK entity and as DORMCARE's "Property Reference". | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:38`, `:219`, `Group-5-DORMCARE-Proposal.md:156` |
| Unit | One condominium dwelling inside a property (example: Unit 1205); the level at which unit-shared charges and full-unit tenancies attach. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:39`, `:66` |
| Room (bedroom or studio space) | A rentable subdivision inside a unit; occupancy is shown at both unit and room/space level and capacity is enforced per room. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:40`, `:62`, `01-PRD.md:26` |
| Common area | Living room, kitchen, and bathroom shared by all tenants of a unit; the usual target of unit-shared charges. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:15`, `04-Billing-Math.md:7` |
| Bed space / rental space | The smallest rentable level: an individual bed or designated spot inside a room, used when a tenant rents below room granularity. Canonical entity name is `BedSpace`. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:41`, `:45`, `03-Data-Model.md:7` |
| Space hierarchy | `Property 1:N Unit 1:N Room 1:N BedSpace`, with a tenancy linking a tenant to exactly one level. | `03-Data-Model.md:7`, `01-PRD.md:17` |
| Capacity | Configured maximum occupants for a room or rental space; over-capacity inserts must be rejected. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:64`, `01-PRD.md:51` |
| Unit configuration example | Worked hierarchy of unit types: solo studio, shared studio, 2-bedroom (4+1 or 4+2), 3-bedroom (4+1+1), with differing room capacities and AC arrangements. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:49` |
| Multi-arrangement occupancy | The rule that a tenant may rent an entire studio, share a studio, rent a private bedroom, share a bedroom, or occupy a specific bed space. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:45` |

## 3. People, tenancy, and occupancy

| Term | Definition | Source |
|---|---|---|
| Tenant | The renting person; modeled as its own entity, with `Tenant 1:N Tenancy`. | `03-Data-Model.md:7`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:42` |
| Tenancy | The record linking a tenant to exactly one space level (unit OR room OR bed) with a stay date range, rental rate, deposit, and status; history survives transfers by closing the old row and opening a new one. | `03-Data-Model.md:7`, `:9` |
| Tenancy columns | `tenancy_id PK, tenant_id FK, space refs (nullable room_id / bed_space_id with CHECK one-level), stay daterange, status, rental rate FK, deposit, created_at`. | `03-Data-Model.md:9` |
| Occupancy | Who occupies which space at a given time; the system must show it at unit level and at room/space level. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:62`, `01-PRD.md:18` |
| Occupancy record | Joint-concept phrasing used as a synonym for a tenancy row ("Tenancy or occupancy record"). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:43` |
| Occupancy status | Per-tenancy status stored at creation (move-in, expected move-out, rate, deposit, status). Named as a field; the allowed values are not enumerated. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:60`, `01-PRD.md:27` |
| Move-in date | Tenancy start date, captured with the move-in condition checklist by DORMCARE. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:60`, `:160` |
| Expected move-out date | Planned tenancy end date; drives move-out inspection requests and final statements. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:60`, `01-PRD.md:32` |
| Transfer | A tenant moving between spaces; historical room and bed-space assignments are preserved rather than rewritten. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:61`, `03-Data-Model.md:9` |
| Occupancy History | Separate fact table holding occupancy over time; a 3NF fix because status is a derived fact, not a column on the space row. | `03-Data-Model.md:37`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:234` |
| Vacancy | Zero active occupants in the applicable scope during a cycle; the denominator becomes empty and the cycle bills nothing (landlord-absorbed, flagged). | `04-Billing-Math.md:25` |
| Occupancy-day | The count of days a tenant occupied the applicable space during the billing cycle, used as a weight. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:93`, `04-Billing-Math.md:18` |
| Deposit | Money recorded per tenancy as a tenancy column; its lifecycle is one of the open questions (OQ-G). | `03-Data-Model.md:9`, `01-PRD.md:27`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:311` |
| Settlement | The move-out money step: after DORMCARE sends a verified charge, RENTRACK adds it to the final billing statement and records the settlement. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:192` |
| Deposit/Settlement | One combined name in the joint entity list; whether it is one entity or two is an open reduction candidate (decision D4). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:233`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:51` |

## 4. Billing, charges, and money

| Term | Definition | Source |
|---|---|---|
| Rental Rate | The rent amount attached to a tenancy (FK from tenancy); whether it stays a separate entity or folds into Tenancy is an open reduction candidate (D4). | `03-Data-Model.md:9`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:225`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:51` |
| Billing Cycle | The monthly period on which charges are generated; rent is generated per active tenancy on the configured billing date. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:226`, `:72`, `01-PRD.md:28` |
| Bill | The generated charge document for one tenant for one cycle; multiple payments may be recorded against one billing statement. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:227`, `:74`, `01-PRD.md:28` |
| Bill Item | One line inside a bill (rent, a utility share, a verified damage charge); unique per `(billing_cycle_id, tenancy_id, item_key)` so repeated runs cannot duplicate rows. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:228`, `03-Data-Model.md:26`, `01-PRD.md:39` |
| Utility Charge | The landlord-entered total for one shared cost in a cycle (example: common electricity PHP 3,000) before it is split across tenants. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:229`, `:104`, `04-Billing-Math.md:7` |
| Charge scope | Which population a charge is split among: unit-shared, room-shared, or individual. Stored as a CHECK of `scope IN ('unit','room','individual')`. | `01-PRD.md:29`, `03-Data-Model.md:22` |
| Unit-shared charge | Water, internet, common-area electricity; denominator is all active occupants of the unit. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:84`, `04-Billing-Math.md:7` |
| Room-shared charge | Bedroom air-conditioning or another room-specific charge; denominator is occupants of that room only. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:85`, `04-Billing-Math.md:8` |
| Individual charge | Key replacement, verified individual damage, special charge; assigned to one tenant and never split. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:86`, `04-Billing-Math.md:9` |
| Scope guard | Rule that room and individual charges must never fall into the unit denominator, enforced by scope CHECK plus a room FK when scope is room. | `04-Billing-Math.md:11`, `03-Data-Model.md:22` |
| Allocation Rule | The landlord-configured rule applied to a charge (scope + method + parameters); stored per allocation row so a statement can show how a charge was derived. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:96`, `:230`, `01-PRD.md:29` |
| Utility Allocation | One computed share row: which tenancy owes how much of which charge, carrying `allocation_rule_id` plus an inputs snapshot (occupant count, day weights, fixed amount/pct). | `03-Data-Model.md:24`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:231` |
| Allocation method: included | Included in rent, no separate tenant utility charge. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:90`, `04-Billing-Math.md:15` |
| Allocation method: equal | Divide the charge among active occupants in scope. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:91`, `04-Billing-Math.md:16` |
| Allocation method: room-based | Divide a room-specific charge only among occupants of that room. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:92`, `04-Billing-Math.md:17` |
| Occupancy-day allocation | Weight the charge by the number of days each tenant occupied the applicable space during the billing cycle: `total x days_present / total_days in scope`. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:93`, `04-Billing-Math.md:18` |
| Allocation method: fixed | A landlord-configured amount or percentage per tenant; amounts must sum to the charge total and percentages to 100. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:94`, `04-Billing-Math.md:19` |
| Statement (tenant billing statement) | Per-tenant, per-cycle rendering: rent plus each utility line with its rule plus previous balance equals total due (worked example totals PHP 5,550). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:110`, `:120`, `01-PRD.md:30` |
| Balance | Amount owed, derived by `SUM(bill items) - SUM(payments)` as a view; never typed by hand. | `03-Data-Model.md:25`, `01-PRD.md:30`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:206` |
| Carried balance | A valid unpaid balance carried forward to later statements when required. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:75`, `01-PRD.md:28` |
| Payment | Money received against a bill; several payments may apply to one bill and `payment.transaction_reference` is UNIQUE. | `01-PRD.md:28`, `03-Data-Model.md:26`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:232` |
| Transaction reference | Unique payment identifier used to keep the payment history and audit trail exact. | `01-PRD.md:28`, `03-Data-Model.md:26` |
| Payment status | Derived from billing and payment transactions rather than manually typed; states are paid, partial, unpaid, overdue (see section 8). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:70`, `04-Billing-Math.md:28` |
| Integer-centavo money math | Money handled as integer centavos in code and `NUMERIC(12,2)` in the database, never floating point. | `04-Billing-Math.md:23`, `01-PRD.md:38`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30` |
| Largest Remainder (Hamilton) | Floor every share, then distribute leftover cents by largest fractional remainder with `tenancy_id ASC` tiebreak, guaranteeing `SUM(shares) = total`. | `04-Billing-Math.md:24`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30` |
| Zero-variance invariant | Per charge, in one transaction, `SUM(utility_allocation)` equals the utility charge total or the transaction rolls back. | `04-Billing-Math.md:27`, `01-PRD.md:53` |
| Reversal | The only correction style for posted allocations: reverse and insert new rows, never UPDATE posted rows. | `04-Billing-Math.md:26` |
| Landlord-absorbed | What a zero-occupant billing cycle produces: nothing billed to tenants, flagged for the landlord. | `04-Billing-Math.md:25` |
| Maintenance-restricted bed (billing) | A bed excluded from the allocation denominator exactly like a vacant one. | `04-Billing-Math.md:25` |
| Unit 1205 worked example | Canonical demo numbers: common 3000/6=500, master AC 2400/4=600, Bed2 AC 900x1, per-tenant totals 1100/1400/500, statement 4000+500+600+200+250+0=5550. | `01-PRD.md:48`, `01-PRD.md:49`, `04-Billing-Math.md:32`, `04-Billing-Math.md:34` |

## 5. Property care: assets, condition, damage

| Term | Definition | Source |
|---|---|---|
| Property asset (asset) | A landlord-managed item such as a bed, cabinet, door, window, air conditioner, light, outlet, refrigerator, table, or sink, associated with a unit, bedroom, or common area. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:130`, `Group-5-DORMCARE-Proposal.md:47`, `Group-5-DORMCARE-Proposal.md:158` |
| Condition Record | Snapshot of an asset's or space's condition at a point in time; the system keeps current and historical records without deleting previous ones. | `Group-5-DORMCARE-Proposal.md:159`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:132` |
| Damage Report | Structured report of an issue or damage, recording unit, room/common area, asset, issue category, description, date, and optional photo evidence. | `Group-5-DORMCARE-Proposal.md:160`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:142` |
| Issue Category | Classification of issue types (plumbing, electrical, and similar); also one of the two keys in recurring-maintenance detection. | `Group-5-DORMCARE-Proposal.md:165`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:168` |
| Damage Classification | The four-way classification vocabulary: Normal Wear, Existing Damage, Tenant-Caused, Undetermined. | `Group-5-DORMCARE-Proposal.md:166`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:149` |
| Normal wear | Property deterioration not automatically attributed to a tenant. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:151`, `Group-5-DORMCARE-Proposal.md:81` |
| Existing damage | A condition already recorded before the current tenancy; the pre-existing baseline that move-out comparison must exclude from new charges. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:152`, `Group-5-DORMCARE-Proposal.md:82`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:52` |
| Tenant-caused damage | Damage that may become chargeable only after landlord or authorized verification under the rental agreement. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:153`, `Group-5-DORMCARE-Proposal.md:83` |
| Undetermined | Classification that requires an inspection before responsibility is recorded. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:154`, `Group-5-DORMCARE-Proposal.md:84` |
| Inspection | A recorded inspection event over an assigned space and its assets; DORMCARE's entity covers move-in or move-out inspection records. | `Group-5-DORMCARE-Proposal.md:161`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:224` |
| Move-in inspection / condition checklist | Condition checklist by room/space and assigned assets, with optional photos, creating the baseline for future comparison. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:160`, `Group-5-DORMCARE-Proposal.md:110`, `Group-5-DORMCARE-Proposal.md:112` |
| Move-out inspection | The request-and-compare step: RENTRACK requests it when a tenancy ends, DORMCARE compares initial and final condition, and a verified damage charge is sent back if applicable. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:162`, `:188`, `Group-5-DORMCARE-Proposal.md:115` |
| Periodic inspection | Not found in any of the six sources. The nearest scheduled concept is preventive maintenance and recurring-maintenance detection (section 7). | not found |
| Period-attribution rule | The reason condition history matters for shared rooms: the database can identify which tenants occupied a room or bed space during the relevant period instead of relying on current occupants. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:158`, `Group-5-DORMCARE-Proposal.md:119` |
| Verified Charge | The confirmed chargeable damage amount DORMCARE sends to RENTRACK after landlord/authorized verification; it lands on the tenant's final billing statement. | `Group-5-DORMCARE-Proposal.md:167`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:164`, `:191` |
| Repair | The repair action and cost recorded against a damage report. | `Group-5-DORMCARE-Proposal.md:162`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:144` |
| Repair History | Complete log of all past repairs per asset, preserved without deleting previous records. | `Group-5-DORMCARE-Proposal.md:169`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:133` |

## 6. Restriction and clearance

| Term | Definition | Source |
|---|---|---|
| Restriction | A maintenance restriction sent from DORMCARE to RENTRACK that prevents the affected rental space from being marked available for a new tenant while a serious issue is unresolved. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:197`, `:198` |
| Clearance | The update sent after repair and clearance, after which RENTRACK may return the space to AVAILABLE status. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:199`, `:200` |
| Restriction/Clearance (entity) | The joint DORMCARE entity name for the room/space availability status sent to RENTRACK. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:231`, `Group-5-DORMCARE-Proposal.md:168` |
| Maintenance-based restriction (scope) | Prototype scope item: maintenance-based room/space restriction and clearance. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:250`, `Group-5-DORMCARE-Proposal.md:180` |
| Restriction block (data rule) | Capacity counts and DORMCARE restriction blocks live outside the EXCLUDE constraint: count active stays vs capacity and join restriction state before assignment. | `03-Data-Model.md:23` |

## 7. Maintenance

| Term | Definition | Source |
|---|---|---|
| Recurring-maintenance rule | Detection rule: if the same asset and issue category are reported 3 or more times within 6 months, DORMCARE flags the asset for landlord review. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:168`, `Group-5-DORMCARE-Proposal.md:129` |
| Recurring-maintenance examples | Repeated clogged-sink reports, recurring air-conditioner malfunction, repeated outlet issues, repeated door-lock or cabinet damage. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:170`, `Group-5-DORMCARE-Proposal.md:132` |
| Replace-vs-repair decision | What recurring detection supports: the landlord decides whether to replace an asset rather than keep repairing it. | `Group-5-DORMCARE-Proposal.md:137` |
| Preventive maintenance | Configured recurring maintenance schedules for landlord-managed assets, with auto-generated upcoming tasks, overdue marking, completed records, and next-due dates. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:177`, `Group-5-DORMCARE-Proposal.md:145` |
| Maintenance Schedule | DORMCARE entity holding the recurring schedule for preventive maintenance. | `Group-5-DORMCARE-Proposal.md:163`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:226` |
| Maintenance Task | DORMCARE entity: an auto-generated task produced from a schedule; overdue tasks are marked. | `Group-5-DORMCARE-Proposal.md:164`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:179` |
| Threshold-based pattern flag | Core automation that flags recurring maintenance or damage patterns using configurable thresholds. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:210` |
| Simple database rules (not AI) | The stated implementation stance for detection: simple database rules, explicitly not artificial intelligence. | `Group-5-DORMCARE-Proposal.md:127`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:168` |

## 8. Status vocabularies

### 8.1 Damage workflow states

| State | Definition | Source |
|---|---|---|
| REPORTED | First stage: a tenant or landlord submits a structured damage/issue report. This is the canonical name of stage 1. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `:141`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:33` |
| VERIFIED | Second stage: landlord or authorized staff verifies the issue. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `:143` |
| FOR REPAIR | Third stage: the report awaits or is assigned to a repair action. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139` |
| REPAIRED | Fourth stage: repair action and cost are recorded. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `:144` |
| CLOSED | Fifth stage: the case is closed only after repair or an authorized resolution. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `:145` |
| Full flow | `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`. The DORMCARE deck renders stage 1 as `(DORMCARE)`, a known naming defect (see conflict C1). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`, `Group-5-DORMCARE-Proposal.md:58`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:34` |

### 8.2 Space / occupancy states

| State | Definition | Source |
|---|---|---|
| vacant | Space state meaning no occupant. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` |
| occupied | Space state meaning at least one occupant is assigned. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` |
| reserved (if used) | Optional space state, listed as "reserved if used", so it is conditional, not guaranteed in scope. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` |
| maintenance-restricted | Space state in which unresolved maintenance blocks new occupancy. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63`, `:211` |
| AVAILABLE | The status value a space returns to after repair and clearance (see conflict C3 on vacant vs AVAILABLE). | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:200` |

### 8.3 Bill / payment states

| State | Definition | Source |
|---|---|---|
| paid | `paid >= due`. | `04-Billing-Math.md:28` |
| partial (partially paid) | `0 < paid < due`; rendered as "partially paid" in the joint concept (see conflict C4). | `04-Billing-Math.md:28`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:73` |
| unpaid | `paid = 0 and now <= due date`. | `04-Billing-Math.md:28` |
| overdue | `paid < due and now > due date`. | `04-Billing-Math.md:28` |
| Derived on read | All four states are computed from `SUM(bill items) - SUM(payments)`, never stored as typed facts. | `03-Data-Model.md:25`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:70` |

### 8.4 Tenancy status

| State | Definition | Source |
|---|---|---|
| Tenancy `status` column | Exists on the tenancy row and is part of FR2 assignment. Allowed values are not found in any of the six sources. | `03-Data-Model.md:9`, `01-PRD.md:27` |
| Active tenancy | The state used by automation: rent is generated "for each active tenancy" and occupancy counts use active occupants. Exact enum label not found. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:70`, `04-Billing-Math.md:16` |

### 8.5 Maintenance task states

| State | Definition | Source |
|---|---|---|
| Upcoming | Auto-generated future task from a schedule. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:178`, `Group-5-DORMCARE-Proposal.md:146` |
| Overdue | Marked for landlord attention when past due. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:179`, `Group-5-DORMCARE-Proposal.md:147` |
| Completed / next-due | Completed maintenance records kept with next-due dates. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:180`, `Group-5-DORMCARE-Proposal.md:148` |

## 9. Integration and cross-system terms

| Term | Definition | Source |
|---|---|---|
| REST-only integration | The two systems integrate through REST APIs instead of editing one shared database, so each stays independently defendable. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:184`, `01-PRD.md:32` |
| Separate databases | Each group maintains its own application and database; no shared tables in the graded design. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:184`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31` |
| Scalar cross-system references | The linking rule: systems reference each other by scalar ids only, never by shared tables. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31` |
| Event: `inspection-requests` | The event RENTRACK sends when a tenancy is ending, asking DORMCARE to run the move-out condition comparison. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:188` |
| Event: `verified-charges` | The event DORMCARE returns carrying the verified charge and its reference so RENTRACK can post it to the final statement. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:191` |
| Event: `space-restrictions` | The event DORMCARE sends so RENTRACK blocks the affected rental space from being marked available. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:197` |
| Event: `space-clearances` | The event DORMCARE sends after repair, letting RENTRACK return the space to AVAILABLE. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:199` |
| Four integration events | The named set above: `inspection-requests`, `verified-charges`, `space-restrictions`, `space-clearances`. Deliverable C3 is the event catalog plus stub spec. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`, `:109` |
| Move-out integration flow | Five steps: RENTRACK detects tenancy ending and requests inspection; DORMCARE retrieves unit/room/space reference and compares; landlord verifies chargeable damage; DORMCARE returns verified charge; RENTRACK posts it to the final statement and records settlement. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:188` |
| Maintenance restriction flow | Five steps: DORMCARE records a serious unresolved issue, sends restriction, RENTRACK blocks availability, then after repair and clearance DORMCARE sends the clearance update and RENTRACK may restore AVAILABLE. | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:196` |
| Idempotency + ordering rules | Contract requirement for events: replays must be safe and ordering semantics defined, with replay/stale semantics specified. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:109` |
| Stub endpoints | `/__stub/...` endpoints used for contract tests before live integration. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:109`, `:148` |
| HMAC-SHA256 service auth | Service-to-service authentication between the systems: HMAC canonical string, clock skew, nonces, scopes, retry/dedup, reconcile job, env-only live-switch. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30`, `:110` |
| Reconcile job | Scheduled comparison that detects divergence between the two systems' records. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:110` |
| Live-switch | The controlled move from stub to real integration, gated by a checklist of signed YAML, staging events, replay/stale checks, reconcile, and rollback; the switch itself is env-only. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:148`, `:110` |
| Integration contract | The frozen agreement (OpenAPI YAML as human contract authority, Zod as runtime authority) both subgroups build against. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30`, `:247` |
| Damage integration flow (D7) | The deliverable that documents baseline capture at move-in, tenancy linkage, move-out comparison, verified charge path, and the restriction/clearance state machine with fixed stage naming. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:100` |
| Pre-move-in damage baseline (D5) | Recommended reading of the prof's "pre-move-in damages" feedback: DORMCARE captures the existing-damage baseline at tenancy start, linked to the tenancy reference, so move-out comparison and verified charges exclude pre-existing damage. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:52`, `:17` |
| Outbox / inbox | Infra tables for reliable cross-system messaging; `inbox(event_id)` PK is the dedup point. | `03-Data-Model.md:18`, `:26`, `01-PRD.md:39` |
| Idempotent billing runs | Repeated runs produce zero duplicate rows via `UNIQUE(cycle, tenancy, item)`, an `Idempotency-Key`, and outbox/inbox. | `01-PRD.md:39`, `:50` |

## 10. Technical and data-model terms

| Term | Definition | Source |
|---|---|---|
| One-level CHECK | Constraint that exactly one of `room_id` / `bed_space_id` is set per tenancy, with the unit derived by join and never stored redundantly. | `03-Data-Model.md:7`, `:22` |
| Overlap guard | `EXCLUDE USING gist (bed_space_id WITH =, stay WITH &&)` plus `btree_gist` in migration 001; stops double-booked beds at commit. | `03-Data-Model.md:23` |
| Capacity enforcement | Over-capacity inserts rejected by counting active stays against capacity, outside the EXCLUDE constraint. | `01-PRD.md:51`, `03-Data-Model.md:23` |
| Append-only history | Occupancy, billing, and payment ledgers are append-only; old rows are closed, never updated in place. | `01-PRD.md:31`, `01-PRD.md:27` |
| Audit log | Append-only log (`audit_log`, indexed on `created_at`) recording privileged actions. | `03-Data-Model.md:27` |
| ACID billing batch | The billing run is one `BEGIN/COMMIT/ROLLBACK` unit. | `01-PRD.md:37` |
| Sessions | Auth table: `id PK, user_id FK, role, scope, expires_at, revoked_at`. | `03-Data-Model.md:27` |
| RBAC with per-property scope predicate | RENTRACK authorization: role-based access plus a predicate restricting rows to the user's property. | `01-PRD.md:33` |
| Service auth | Credential mechanism for DORMCARE-facing calls from RENTRACK (HMAC-SHA256 in the locked stack). | `01-PRD.md:33`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30` |
| Infra tables | `sessions`, `audit_log`, `outbox`, `inbox` (plus `app_user` in the master plan's list): present in DDL but not intended for the graded ERD. | `03-Data-Model.md:18`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:38` |
| 16 RENTRACK entities | The graded entity count: Structure (Property, Unit, Room/Space, Bed/Rental Space), People (Tenant, Tenancy, Rental Rate), Billing (Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation), Money/history (Payment, Deposit/Settlement, Occupancy History). | `03-Data-Model.md:11`, `:13`, `:14`, `:15`, `:16`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:217` |
| 14 DORMCARE entities | Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History. | `Group-5-DORMCARE-Proposal.md:154`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:39` |
| A1-A6 acceptance criteria | RENTRACK must-pass list: 1205 split, 5550 statement trace, zero-dupe billing runs, capacity + overlap rejection, move-out restriction/clearance flow, `SUM(allocations) = charge total`. | `01-PRD.md:46`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:32` |
| Must-survive list | The features each subsystem may not lose in the merge (A1-A6 plus append-only/audit/exclusion/frozen contract for RENTRACK; asset/condition, workflow, 4-way classification, baseline comparison, recurring rule, preventive schedules for DORMCARE). | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:32`, `:33` |
| Frozen `/v1` contract | The RENTRACK API contract version that must not break. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:32` |
| Seeded fixture / offline demo | Static web dist plus seeded data so the demo runs without network. | `01-PRD.md:40` |
| Golden payload (`1205-split.json`) | The deterministic seed output asserting the exact 1205 split numbers. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:99`, `:297` |
| Normalization note | Occupancy History and Utility Allocation are separate fact tables (3NF fix) because status and shares are derived facts with their own keys. | `03-Data-Model.md:37` |

## 11. Planning and process terms (master plan)

| Term | Definition | Source |
|---|---|---|
| D1-D8 | The eight decisions required before setup: repo topology, repo name/owner, physical location, entity cut target, pre-move-in damage interpretation, deadline/rubric, visibility/invites, scope freeze method. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:44` |
| Gate G0-G5 | G0 successful Oct 3 re-presentation; G1 scope + schema freeze; G2 contracts frozen; G3 integration proven; G4 demo freeze; G5 submission. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:229`, `:238`, `:244`, `:253`, `:257` |
| Merge log | One row per entity merge/demotion with from/to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, decision, verification. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:199` |
| Entity trim / "Trim the 16 entities" | Prof feedback to reduce RENTRACK's 16 entities; no target count was given, so the process is candidate evaluation rather than a number. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:16`, `:23` |
| MoSCoW with 60% Must ceiling | Scope freeze method: Must at most 60% of effort, explicit Won't list, changes only through the change log. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:55`, `:241` |
| Defect register | The 101-item known-defect list mapped to absorbing deliverables across 15 subsystems (blueprint layer item 13). | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:330` |
| OQ1-OQ8 | Open data questions logged in `09-Data-Dictionary.md` (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race), tracked as OQ-G. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:311` |
| No fabrication rule | Every claim in a deliverable traces to a file, the IM, or a cited source. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:269` |
| Done means I can see it | Completion requires observed output (pushed commit, rendered diagram, DDL applied, seeds re-run, captured test output), not exit code 0. | `DBMS-MERGED-PROJECT-MASTER-PLAN.md:223`, `:299` |

---

## 12. Conflicts and canonical resolutions

Recommendations are recommendations, not facts found in the sources; each names the disagreement first.

| ID | Term in conflict | Sources that disagree | Canonical resolution recommendation |
|---|---|---|---|
| C1 | Damage workflow stage 1 name | `Group-5-DORMCARE-Proposal.md:58` renders stage 1 as `(DORMCARE)` and the deck note at `:65` admits it is labeled with the system name rather than "Reported" or "Submitted"; `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139` and `DBMS-MERGED-PROJECT-MASTER-PLAN.md:33` use `REPORTED`. Master plan already logs the defect at `:34`. | Canonical: `REPORTED`. Fix the deck wording; keep the five-stage list `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` everywhere including the state machine in D7. |
| C2 | Duplicated damage-classification content | Slides 6 and 7 of the deck are identical tables (`Group-5-DORMCARE-Proposal.md:79` and `:94`), logged as a defect at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:34`. | Canonical: one Damage Classification section. Keep a single 4-row table; the deck dedupe is already a Phase 0 task (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:235`). |
| C3 | Space availability naming: "vacant" vs "AVAILABLE" | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63` lists space states as vacant, occupied, reserved if used, maintenance-restricted; `:200` says the space returns to `AVAILABLE` status. | Canonical: one status enum with four values `AVAILABLE`, `OCCUPIED`, `RESERVED`, `MAINTENANCE_RESTRICTED`. Use "vacant" only as prose meaning "zero occupants" (as in `04-Billing-Math.md:25`), never as an enum value. |
| C4 | Payment status label: "partially paid" vs "partial" | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:73` says partially paid; `03-Data-Model.md:25` and `04-Billing-Math.md:28` say `partial`. | Canonical: enum value `partial`, display label "Partially paid". Same states, one spelling in code, one in UI copy. |
| C5 | Charge-scope naming: `unit`/`room`/`individual` vs "unit-shared"/"room-shared"/"individual" | `03-Data-Model.md:22` CHECK uses `('unit','room','individual')`; `01-PRD.md:29` and `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:84` use unit-shared, room-shared, individual. | Canonical: store the short enum (`unit`, `room`, `individual`), render the long label in docs and UI. Both names refer to the same three scopes. |
| C6 | Unit vs space granularity: DORMCARE's `Unit / Room Reference` collapses levels RENTRACK keeps separate | `Group-5-DORMCARE-Proposal.md:157` defines one entity for "specific unit, room, or common area"; `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:219`-`:222` and `03-Data-Model.md:7` keep Property, Unit, Room/Space, Bed/Rental Space as four levels. Common area also has no RENTRACK-side entity although it appears in `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:15`. | Canonical: RENTRACK's four-level hierarchy governs the merged ERD; DORMCARE keeps a reference entity but resolves it through scalar ids at the correct level (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`). Model the common area as a flagged Room subtype rather than a fifth level, and record the choice in the merge log. |
| C7 | `Property` vs `Property Reference` | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:219` lists `Property` (RENTRACK) against `Property Reference` (DORMCARE); `Group-5-DORMCARE-Proposal.md:156` keeps the Reference name. | Canonical: each system names its own entity (`Property` in RENTRACK, `Property Reference` in DORMCARE) because the databases are separate; the cross-system payload carries only the scalar id. Do not merge the names into one shared table. |
| C8 | "Existing Damage" vs "pre-move-in damages" | Prof feedback recorded as "Integrate pre-move-in damages into DORMCARE's contract/system" (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:17`); the classification vocabulary already has `Existing Damage` (`Group-5-DORMCARE-Proposal.md:82`). "Contract" is itself ambiguous: no Contract entity exists in any file from either group (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:24`). | Canonical: `Existing Damage` is the classification value; "pre-move-in damage baseline" is the process name for capturing it at tenancy start. Resolve the "contract" wording at the Oct 3 decision D5/OQ-B using the reading in `DBMS-MERGED-PROJECT-MASTER-PLAN.md:52`. |
| C9 | Bed space vs rental space vs "space" | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:41` says "Bed space or rental space"; `:222` names the entity `Bed/Rental Space`; `03-Data-Model.md:7` uses `BedSpace` and `bed_space_id`; `Group-5-DORMCARE-Proposal.md:119` says "room or bed space". | Canonical: entity `BedSpace` with column prefix `bed_space_`; "rental space" is the generic prose term for whatever level a tenancy attaches to; never write "space" alone in a spec without naming the level. |
| C10 | Restriction/Clearance as one entity vs two events | `Group-5-DORMCARE-Proposal.md:168` and `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:231` show one entity `Restriction/Clearance`; `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31` defines two events `space-restrictions` and `space-clearances`. | Canonical: one stored restriction record with a released/cleared end state (history preserved), two distinct integration events for the transitions. Document both event names in C3. |
| C11 | `Deposit/Settlement` as one entity vs two concepts | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:233` lists `Deposit/Settlement`; `03-Data-Model.md:9` models only a `deposit` column on tenancy; settlement appears as an action at `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:192`. Fold-or-keep is open decision D4 (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:51`) and deposit lifecycle is OQ-G (`:311`). | Canonical: pending D4. Recommended reading: keep `deposit` as a tenancy attribute, treat settlement as a state of the final bill/payment pair rather than a separate entity; record the decision in the merge log either way. |
| C12 | Inspection naming: prose vs event name | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:162` and `:188` say "move-out inspection request"; `Group-5-DORMCARE-Proposal.md:115` says it "can be triggered by RENTRACK"; `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31` names the event `inspection-requests`. | Canonical: event name `inspection-requests` in contracts and code; "move-out inspection request" in prose. Note the event is not inherently move-out-only in its name, so keep move-out as the trigger scenario in flows. |
| C13 | `Verified Charge` entity vs "verified damage charge" action | `Group-5-DORMCARE-Proposal.md:167` (entity), `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:164` (action), `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31` (event `verified-charges`). | Canonical: entity `Verified Charge`, event `verified-charges`, prose "verified damage charge". Same object at three layers; never invent a fourth name. |
| C14 | Entity-count disagreement | RENTRACK documents 16 graded entities (`03-Data-Model.md:11`, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:38`); prof feedback says trim them (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:16`) with no target count (`:23`). | Canonical: unresolved by design. The count is whatever the merge log produces; re-derive it by script, never by eye (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:199`). Do not quote "16" as the merged figure. |

## 13. Alias table (variant seen in sources -> canonical term)

| Variant(s) seen | Canonical term |
|---|---|
| "Tenancy or occupancy record" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:43`), "occupancy record" | Tenancy |
| "Bed space or rental space" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:41`), "Bed/Rental Space" (`:222`), "bed_space_id" (`03-Data-Model.md:9`), "bed space" (`Group-5-DORMCARE-Proposal.md:119`) | BedSpace |
| "Bedroom or studio space" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:40`), "Room/Space" (`:221`), "room" (`01-PRD.md:26`) | Room |
| "Property or condominium building" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:38`), "Property Reference" (`Group-5-DORMCARE-Proposal.md:156`) | Property (per system; reference-only across systems) |
| "Condominium unit" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:39`), "Unit / Room Reference" (`Group-5-DORMCARE-Proposal.md:157`) | Unit (the Room part of the DORMCARE name maps to Room) |
| "(DORMCARE)" as stage 1 (`Group-5-DORMCARE-Proposal.md:58`), "Submitted" (`:65`), "REPORTED" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`) | REPORTED |
| "Normal wear" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:151`), "Normal Wear" (`Group-5-DORMCARE-Proposal.md:81`) | Normal wear |
| "Tenant-caused damage" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:153`), "Tenant-Caused" (`Group-5-DORMCARE-Proposal.md:83`) | Tenant-caused damage |
| "Existing damage" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:152`), "pre-move-in damages" (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:17`), "baseline" (`Group-5-DORMCARE-Proposal.md:112`) | Existing damage (classification) / pre-move-in damage baseline (process) |
| "partially paid" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:73`), "partial" (`04-Billing-Math.md:28`) | partial (enum) / Partially paid (UI label) |
| "vacant" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63`), "AVAILABLE" (`:200`) | AVAILABLE (enum); "vacant" only as prose for zero occupants |
| "unit-shared" / "room-shared" / "individual" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:84`, `01-PRD.md:29`) vs `'unit'` / `'room'` / `'individual'` (`03-Data-Model.md:22`) | enum `unit`/`room`/`individual`, label unit-shared/room-shared/individual |
| "Tenant Billing Statement" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:110`), "billing statement" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:74`), "statement" (`01-PRD.md:30`), "Bill" entity (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:227`) | Bill (entity), statement (rendering of a bill) |
| "Verified damage charge" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:164`), "Verified Charge" (`Group-5-DORMCARE-Proposal.md:167`), event `verified-charges` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`) | Verified Charge (entity) / `verified-charges` (event) |
| "maintenance restriction" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:197`), "Restriction/Clearance" (`:231`), event `space-restrictions` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`) | Restriction (record) / `space-restrictions` (event) |
| "clearance update" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:199`), "clearance" (`:199`), event `space-clearances` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`) | Clearance / `space-clearances` (event) |
| "move-out inspection request" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:162`, `:188`), event `inspection-requests` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`) | `inspection-requests` (event) |
| "damage/issue report" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:141`), "Damage Report" (`Group-5-DORMCARE-Proposal.md:160`) | Damage Report |
| "Recurring Maintenance Detection" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:166`), "recurring-maintenance rule" (this document), "recurring maintenance" (`:210`) | Recurring-maintenance rule |
| "air-conditioning" / "AC" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:85`) vs "bedroom AC" (`04-Billing-Math.md:8`) | room-shared charge (scope), air conditioner (asset) |
| "master's bedroom" / "Master's BR" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:53`) | Master's bedroom (prose only; never an entity name) |
| "Landlord / property administrator" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:25`), "landlord" throughout | Landlord / property administrator |
| "Utility Charge" entity (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:229`) vs "charge" (`04-Billing-Math.md:7`) vs "common electricity" example (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:104`) | Utility Charge (entity); charge (instance) |
| "Allocation Rule" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:230`) vs "rule_name + params" (`01-PRD.md:29`) | Allocation Rule |
| "Utility Allocation" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:231`) vs "share" (`04-Billing-Math.md:24`) vs "allocation row" (`01-PRD.md:29`) | Utility Allocation |
| "Preventive Maintenance" (`Group-5-DORMCARE-Proposal.md:143`) vs "preventive-maintenance tasks" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:209`) | Preventive maintenance (program) / Maintenance Task (generated record) |
| "Trim/merge RENTRACK's 16 entities" (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:16`), "entity cut target" (`:51`) | Entity trim (decision D4 / OQ-C) |

## 14. Not-found register

Terms a reader may expect that are absent from these six sources. Each says "not found" rather than guessing.

| Expected term | Finding |
|---|---|
| Periodic inspection | not found. Only move-in and move-out inspections appear (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:160`, `:162`; `Group-5-DORMCARE-Proposal.md:161`). |
| Tenancy status enum values | not found. The column exists (`03-Data-Model.md:9`, `01-PRD.md:27`) but no source lists allowed values. |
| `Contract` entity | not found. Master plan states no Contract entity exists in any file from either group (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:24`). |
| Payment-gateway, marketplace, IoT/smart meter terms | explicitly out of scope, not modeled (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:265`, `:266`; `01-PRD.md:44`). |
| Universal fairness rule for utility sharing | explicitly declined: the project applies the landlord's configured policy and makes no fairness claim (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:96`, `:268`). |
| AI-based damage detection | explicitly excluded; detection uses simple database rules (`Group-5-DORMCARE-Proposal.md:127`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:270`). |
| Reserved-space as a guaranteed status | conditional only: "reserved if used" (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:63`), so no source commits to it. |
| `Common Area` entity | not found on either entity list; common areas appear in prose only (`RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:15`, `Group-5-DORMCARE-Proposal.md:24`) and inside DORMCARE's `Unit / Room Reference` (`Group-5-DORMCARE-Proposal.md:157`). See conflict C6. |

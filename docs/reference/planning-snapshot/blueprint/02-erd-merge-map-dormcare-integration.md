# ERD Merge Map: DORMCARE Integration (RENTRACK + DORMCARE)

Status: DRAFT v1.0, 2026-10-02. Writer agent, deep planning swarm.
Scope: DORMCARE 14-entity map, pre-move-in damage ambiguity, target flow, cross-boundary table, open questions.
Authority: this file cites only what was read. Every claim carries file path + line number. Unverified items are marked not found or inferred.

Sources read (only these four):

- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (cited as MASTER)
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (cited as DORMCARE-PROP)
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (cited as JOINT)
- `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` (cited as READINESS) and `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` (cited as API)

What was not read for this file: RENTRACK `01-PRD.md`, `09-Data-Dictionary.md` OQ1-OQ8 detail, DORMCARE deck source beyond the proposal MD, any transcript of the 2026-09-26 meeting. Where those would matter, this file says not found in the four sources and points to the holder.

Conformance: plain markdown, hyphens only, no emoji. No em dash character appears in this file by design. Source workflow strings that use ASCII arrows are quoted as `->`.

---

## 0. Baseline facts this map depends on

- The Sep 26 presentation happened and the merge was allowed. Recorded feedback is Carl's recap only, no raw transcript exists in `DBMS/`. (MASTER:13-18, MASTER:22)
- Exact prof wording is approximate. Two items: trim or merge RENTRACK's 16 entities, and integrate pre-move-in damages into DORMCARE's contract or system. (MASTER:15-17)
- No target entity count was given. (MASTER:23)
- No formal rubric or deadline is on file. Syllabus states Second Grading is class standing 70 percent plus Project Web Application 30 percent. IM Module 8 names a final project with use case diagram, rubric Identification 40 percent, Explanation 30 percent, Application 30 percent. (MASTER:25)
- Locked stack: Bun + TypeScript + Hono, PostgreSQL 16 local as graded truth with Neon as demo face, Drizzle + Drizzle Kit with SQL migrations, React + Vite + Tailwind SPA, OpenAPI YAML as human authority plus Zod as runtime authority, DB server sessions plus argon2id, HMAC-SHA256 service auth, TypeScript integer-centavo billing with Largest Remainder and tenancy_id ASC tiebreak. (MASTER:30)
- Integration model: two separate apps and databases, REST only, scalar cross-system references, no shared tables. RENTRACK sends inspection-requests. DORMCARE returns verified-charges, space-restrictions, space-clearances. (MASTER:31)
- RENTRACK must-survive: A1-A6 exactness (1205 split 1100/1400/500, 5550 statement, zero-dupe billing runs, capacity plus overlap rejection, move-out restriction/clearance, SUM allocations equals charge total), append-only history plus audit log, exclusion constraint on bed-space stays, frozen /v1 contract. (MASTER:32)
- DORMCARE must-survive: asset and condition records, damage workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED, 4-way classification (Normal Wear, Existing Damage, Tenant-Caused, Undetermined), move-in baseline vs move-out comparison, recurring-maintenance detection (3+ reports of same asset plus category in 6 months), preventive schedules. (MASTER:33)
- Known defects to fix in merged docs, not in the submitted record: DORMCARE deck slides 6 and 7 duplicated, workflow first stage labeled DORMCARE vs the joint concept REPORTED, `09-Data-Dictionary.md` OQ1-OQ8 open items, several cross-doc header and naming mismatches listed in `08` through `18`. (MASTER:34)
- Scale: RENTRACK 16 graded entities plus infra (sessions, audit_log, outbox, inbox, app_user) not intended for the graded ERD. (MASTER:38)
- Scale: DORMCARE 14 entities per their slide 11. (MASTER:39)
- Teams: Group 4 (Alferez, Ortiz, Patanao, Paulo), Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot). 8 people total. (MASTER:40)
- ERD standard: dual notation, one Chen-style conceptual ERD for class plus one crow's foot logical ERD matching DDL, never mixed in one diagram. Every diagram needs title, date, legend, source file link. DBML is the logical source of truth. Mermaid for architecture and sequences. Committed SVG renders. (MASTER:197-198)
- Merge log columns: Merge ID, from -> to, technique, reason, requirements preserved, keys and cardinalities preserved, risks, decided by and date, verification. Rules: no merge justified only by the target count, re-derive entity count by script never eyeball, every relationship cardinality and participation must survive, infra tables excluded from conceptual ERD but present in DDL. (MASTER:199)
- Data dictionary rule: field, type with precision, nullable, default, constraints (PK/FK/UNIQUE/CHECK), key role, description, example. Lookup values documented per column. One lookup table per value set, never a catch-all. (MASTER:203)
- Risk RK2 states the contract wording plus trim target is ambiguous and a wrong guess wastes ERD work. Mitigation is to ask the prof at Oct 3, model both readings in the merge log, keep D5 explicit. (MASTER:281)
- Open question OQ-B is the tenancy-object reading vs integration-contract reading. (MASTER:306)
- Open question OQ-G is the 8 open questions OQ1-OQ8 already logged in `09-Data-Dictionary.md` (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race). Detail of OQ1-OQ8 was not found in the four sources read for this file. (MASTER:311)

---

## 1. DORMCARE 14-entity map

### 1.0 How to read this section

- Purpose quotes `DORMCARE-PROP:152-170` slide 11 table, the only entity-definition source found in the four files.
- The joint concept repeats the same 14 names as the DORMCARE column of its suggested-entities table. (JOINT:217-234, DORMCARE column rows at JOINT:219-232)
- No column list, PK, FK, cardinality, participation, type, nullable, default, CHECK, UNIQUE, or index was found in the four sources for any DORMCARE entity. All relationships below are therefore split into evidenced (a sentence in a source says X belongs to Y) vs inferred (the minimal join the workflow implies, to be confirmed in the merged ERD package D1).
- RENTRACK counterpart names below come from the RENTRACK column of the same joint table. (JOINT:219-234)
- Merge fence: separate DBs and repos, REST only, no shared Postgres or Neon branch, no cross-group SQL user, no foreign table, no direct SELECT, scalar string refs only, never serial PKs or Drizzle models or migration files. (READINESS:31)
- Boundary types: scalar string refs such as unitCode like U-1205, roomCode like U-1205-BR1, tenancyId like TEN-1205-03. Versioned /v1. Never import server code across groups, only frozen YAML-generated types. (API:7)

### 1.1 Property Reference

- Purpose: reference to the condo building. (DORMCARE-PROP:156)
- Evidence for features and workflows:
  - Setting is condominium units rented to students, not a traditional dormitory. (DORMCARE-PROP:20)
  - Joint hierarchy starts at property or condominium building. (JOINT:38)
  - Demo scenario builds a sample property with several condo units (solo studio, shared studio, two-bedroom, three-bedroom). (JOINT:278)
  - Scope includes landlord and admin accounts and basic role-based access, but no property-creation workflow detail was found in the four sources. (DORMCARE-PROP:175)
- Relationships:
  - Evidenced parent: none stated explicitly. Not found in the four sources: PK, parent FK, or cardinality for Property Reference.
  - Inferred parent of Unit/Room Reference: the name plus the hierarchy property -> unit -> bedroom or studio space -> bed space (JOINT:36-44) implies one property has many units or rooms. Mark inferred, to confirm.
  - Inferred association: assets are associated with a unit, bedroom, or common area (DORMCARE-PROP:47, JOINT:131), so Property Reference is the top of that location chain. Mark inferred.
- Merge or re-scope candidates:
  - Counterpart is RENTRACK Property. (JOINT:219)
  - Do not merge into one shared table. The fence forbids shared tables. (READINESS:31)
  - Re-scope as read-only mirror: DORMCARE stores only propertyCode plus display name copied from RENTRACK at integration time. RENTRACK remains the property-structure authority (it configures unit, room, bed-space structures per JOINT:242, and manages occupancy per JOINT:59-66). DORMCARE needs just enough reference to attach assets and condition records.
  - Alternative if multi-building is out of scope: demote to a lookup or a single-row context. RENTRACK D4 already lists property level kept only if multi-building is in scope as an evaluation candidate. (MASTER:51) Apply the same test to DORMCARE.
- Integrity risks:
  - Code drift: two registries for the same building with no cross-DB FK. Mitigation is scalar-code discipline plus reconcile, per the fence (READINESS:31) and reconcile note (READINESS:35).
  - Orphan assets if a property code is renamed on one side. No rename protocol was found in the four sources.
  - Demo scope creep: single-property demo (JOINT:278) does not prove multi-property behavior.

### 1.2 Unit / Room Reference

- Purpose: reference to specific unit, room, or common area. (DORMCARE-PROP:157)
- Evidence for features and workflows:
  - One unit can have 1 to 6 tenants in different arrangements. (DORMCARE-PROP:21)
  - Rooms differ in capacity and amenities, even within the same unit. (DORMCARE-PROP:22)
  - All tenants share common areas: living room, kitchen, bathroom. (DORMCARE-PROP:24)
  - Damage reports record the unit, room or common area, asset, issue category, description, date, optional photo. (DORMCARE-PROP:68, JOINT:142)
  - Assets are associated with a unit, bedroom, or common area. (DORMCARE-PROP:47, JOINT:131)
  - Occupancy example: Unit 1205 may be 4 of 6 occupied even though the unit itself is not vacant. Master's bedroom has one available bed space while another private bedroom may already be full. (JOINT:66)
  - Space status vocabulary includes vacant, occupied, reserved if used, and maintenance-restricted spaces. (JOINT:63)
- Relationships:
  - Evidenced: asset-to-space association (DORMCARE-PROP:47), report-to-space fields (DORMCARE-PROP:68).
  - Inferred child of Property Reference, inferred parent of Property Asset, inferred location for Condition Record, Damage Report, Inspection, and Restriction/Clearance. All inferred, to confirm. Not found: whether common area is a row in this table with a type flag, or a separate structure.
  - Inferred link to RENTRACK tenancy context via scalar triple unitCode, roomCode, spaceCode carried on inspection requests. (API:13, READINESS:13) Mark inferred as the ERD-level FK substitute.
- Merge or re-scope candidates:
  - Counterparts are RENTRACK Unit, Room/Space, Bed/Rental Space. Three RENTRACK rows map to one DORMCARE row in the joint table layout. (JOINT:220-222)
  - Do not merge tables across DBs. (READINESS:31)
  - Re-scope options for the merged ERD package:
    - Option A (recommended): keep one DORMCARE reference table with a space-type discriminator (unit, bedroom, studio space, bed space, common area). Reason: DORMCARE workflows attach at mixed grains (room-specific vs unit-shared vs individual, see JOINT:84-86), so one reference with a type column is the smallest shape that covers all three charge scopes.
    - Option B: split into UnitRef and SpaceRef. Cost is an extra join on every damage, inspection, and restriction path. Only take if common-area logic needs different columns from bedroom logic. No evidence for different columns was found in the four sources.
  - RENTRACK D4 already flags Bed/Rental Space granularity and occupancy-history handling as evaluation points. (MASTER:51) Mirror that evaluation on this side so bed-space codes line up exactly.
- Integrity risks:
  - Grain mismatch: RENTRACK tracks bed-space stays with an exclusion constraint (MASTER:32, READINESS:7 line A4), DORMCARE slide 11 names only unit, room, or common area (DORMCARE-PROP:157). Bed-space damage attribution may have no home row. Verify before freezing D1.
  - Common-area tenancy linkage: a shared sink or living-room asset has no single tenancy. The proposal notes shared rooms need occupant-period identification instead of current occupants only. (DORMCARE-PROP:119) No occupant-period table is named in slide 11. (DORMCARE-PROP:154-170) Gap, see open questions.
  - Stale restriction: space code renamed or subdivided after a restriction is posted. Ordering and reconcile (READINESS:35, API:25-27) cover seq staleness but not code renames. Not found: rename protocol.

### 1.3 Property Asset

- Purpose: individual asset record such as bed, AC, door. (DORMCARE-PROP:158)
- Evidence for features and workflows:
  - System registers room-specific and shared assets such as beds, cabinets, doors, windows, air conditioners, lights, outlets, refrigerators, tables, sinks, and other landlord-managed property. (DORMCARE-PROP:47, JOINT:130)
  - Each asset is associated with a unit, bedroom, or common area. (DORMCARE-PROP:47, JOINT:131)
  - System stores current condition and historical condition records. (DORMCARE-PROP:47, JOINT:132)
  - Maintains repair and maintenance history without deleting previous records. (DORMCARE-PROP:47, JOINT:133)
  - Recurring detection keys on same asset plus issue category. (DORMCARE-PROP:129, JOINT:168)
  - Examples of repeat problems: clogged sink, AC malfunction, outlet issues, door-lock or cabinet damage. (DORMCARE-PROP:131-134, JOINT:170-173)
- Relationships:
  - Evidenced: asset belongs to a space (DORMCARE-PROP:47), asset has condition history (DORMCARE-PROP:47), asset is named on damage reports (DORMCARE-PROP:68).
  - Inferred: one asset has many Condition Records, many Damage Reports, many Repairs, many Maintenance Schedules and Tasks, many Repair History rows. All cardinalities inferred, to confirm. Not found: asset PK, asset code format, retire vs delete rule, shared-asset vs room-asset flag.
- Merge or re-scope candidates:
  - No RENTRACK counterpart exists in the joint table. The RENTRACK column has no asset row. (JOINT:217-234) Keep as DORMCARE-owned.
  - Do not fold into Condition Record. Asset is the identity, Condition Record is the snapshot. Folding destroys the recurring-detection key (asset plus category) and the replace-vs-repair decision the rule exists to support. (DORMCARE-PROP:137)
  - Re-scope check: define landlord-managed property boundary. Source asset list is open-ended with other landlord-managed property. (DORMCARE-PROP:47) Freeze an asset-type list or link to Issue Category, else free text will defeat the 3-in-6-months rule.
- Integrity risks:
  - Asset identity across tenancies: if assets are recreated per tenancy, history breaks and Existing Damage comparison fails. The history-without-deleting rule (DORMCARE-PROP:47) implies append-only, but no delete or retire rule was found.
  - Shared vs private misassignment: a common-area refrigerator assigned to one bedroom will misattribute damage. No assignment-validation rule was found.
  - Duplicate assets (two rows for one physical AC) will split the recurring count and hide the replace signal. Needs a per-space asset uniqueness rule, not found in the four sources.

### 1.4 Condition Record

- Purpose: snapshot of an asset's condition at a point in time. (DORMCARE-PROP:159)
- Evidence for features and workflows:
  - Stores current condition and historical condition records. (DORMCARE-PROP:47)
  - Move-in: condition checklist by room or space and assigned assets, optional photos for important condition records, creates the baseline for future comparison. (DORMCARE-PROP:109-112)
  - Move-out: comparison of initial and final condition. (DORMCARE-PROP:116, JOINT:163)
  - Joint version: record condition of assigned property at move-in and compare with condition at move-out. Useful for shared rooms because the DB can identify which tenants occupied a room or bed space during the relevant period. (JOINT:158)
  - Scope includes property asset and condition records. (DORMCARE-PROP:176)
- Relationships:
  - Evidenced: snapshot of an asset (DORMCARE-PROP:159), taken by room or space and assigned assets at move-in (DORMCARE-PROP:110).
  - Inferred: many records per asset ordered by time, one baseline subset per tenancy-period, one final subset per move-out Inspection, linked to Inspection (which inspection captured it) and to a tenancy-period reference (whose occupancy it baselines). All inferred, to confirm. Not found: baseline flag, photo-required vs optional asset list, tenancy linkage columns.
  - Inferred vs RENTRACK: no RENTRACK counterpart. RENTRACK owns the tenancy dates (move-in date, expected move-out date per JOINT:60) that give the baseline its time bounds.
- Merge or re-scope candidates:
  - Keep as a first-class entity. It is the pre-move-in damage home under Reading A (see section 2). Demoting it to a Damage Report attribute would erase the distinction between baseline state and reported incident.
  - Re-scope check: clarify three uses that are currently one name: (a) move-in baseline checklist rows, (b) move-out final-state rows, (c) ad-hoc condition notes between tenancies. If the merged dictionary gives all three the same columns, keep one table with a record-kind column. If photos or checklist semantics differ, split baseline vs inspection-result. No column evidence was found to decide this yet.
- Integrity risks:
  - Missing baseline: move-out comparison with no move-in rows cannot distinguish Existing Damage from Tenant-Caused Damage. The Existing Damage definition depends on condition already recorded before the current tenancy. (DORMCARE-PROP:82, DORMCARE-PROP:97, JOINT:152) No baseline-completeness gate was found.
  - Photo optionality: optional photos for important condition records (DORMCARE-PROP:111) with no list of which assets count as important. Disputes will hinge on undocumented state.
  - Current-condition derivation: stores current condition (DORMCARE-PROP:47) but no rule says whether current is a column on Property Asset or a latest-Condition-Record view. Dual-write risk if both.

### 1.5 Damage Report

- Purpose: structured report of an issue or damage. (DORMCARE-PROP:160)
- Evidence for features and workflows:
  - A tenant or landlord submits a structured damage or issue report. (DORMCARE-PROP:67, JOINT:141)
  - Report records unit, room or common area, asset, issue category, description, date, optional photo evidence. (DORMCARE-PROP:68, JOINT:142)
  - Landlord or authorized staff verifies the issue. (DORMCARE-PROP:69, JOINT:143)
  - Repair action and cost are recorded. (DORMCARE-PROP:70, JOINT:144)
  - Case closed only after repair or authorized resolution. (DORMCARE-PROP:71, JOINT:145)
  - Workflow string in proposal: system entry stage labeled DORMCARE, then VERIFIED, FOR REPAIR, REPAIRED, CLOSED. (DORMCARE-PROP:57-59) Joint version starts at REPORTED. (JOINT:139) Defect noted at MASTER:34.
- Relationships:
  - Evidenced fields: unit, room or common area, asset, issue category, description, date, photo. (DORMCARE-PROP:68)
  - Inferred: one report names one asset and one space and one category, carries one classification that starts as Undetermined and is later set, spawns zero or one Repair and zero or one Verified Charge, may trigger an Inspection. Cardinalities inferred, to confirm. Not found: reporter identity columns, status column values beyond the five stage names, photo storage.
- Merge or re-scope candidates:
  - Keep. No RENTRACK counterpart. RENTRACK only receives the verified outcome, never the report itself. (READINESS:15, API:17)
  - Do not split into Issue vs Damage tables. The source uses one structured report for both (DORMCARE-PROP:67), and the recurring rule counts reports regardless of damage severity (DORMCARE-PROP:129).
  - Re-scope check: pre-move-in baseline rows are Condition Records, not Damage Reports. Keep that boundary crisp or Existing Damage will be double-counted as both.
- Integrity risks:
  - First-stage naming drift: DORMCARE vs REPORTED. (DORMCARE-PROP:58 vs JOINT:139, flagged MASTER:34) Freeze one name in D7 flow doc (MASTER:100) before DDL, or status CHECK constraints will encode the wrong vocabulary.
  - Undetermined pile-up: Undetermined requires inspection before responsibility is recorded (DORMCARE-PROP:84, JOINT:154), but no inspection-SLA or auto-escalation was found.
  - Duplicate reports for one incident (tenant plus landlord both file) will inflate the recurring count. No dedup or supersede rule was found.

### 1.6 Inspection

- Purpose: move-in or move-out inspection record. (DORMCARE-PROP:161)
- Evidence for features and workflows:
  - Move-in checklist by room or space and assigned assets. (DORMCARE-PROP:110)
  - Move-out inspection request, can be triggered by RENTRACK. (DORMCARE-PROP:115)
  - Comparison of initial and final condition. (DORMCARE-PROP:116)
  - Verified damage charge if applicable sent to RENTRACK. (DORMCARE-PROP:117)
  - Joint move-out list: move-out inspection request, comparison, verified charge sent. (JOINT:162-164)
  - Integration: RENTRACK detects tenancy ending and sends move-out inspection request to DORMCARE. (JOINT:188) DORMCARE retrieves the relevant unit, room, or space reference and performs the condition comparison. (JOINT:189)
  - RENTRACK tracks expected move-out dates and requests inspections (automation item 15). (JOINT:209)
- Relationships:
  - Evidenced: inspection covers a space ref and compares baseline vs final (DORMCARE-PROP:115-116, JOINT:189), triggered with tenancy and space refs (API:13, JOINT:188).
  - Inferred: one Inspection per tenancy move-in plus one per move-out, each linking many Condition Records and zero or many Damage Reports, producing zero or one Verified Charge. All cardinalities inferred, to confirm. Not found: inspection PK format, inspector identity, inspection status values beyond PENDING on the RENTRACK-sent request (READINESS:13 says 201 inspectionId PENDING).
- Merge or re-scope candidates:
  - Keep. This is the cross-boundary hinge. RENTRACK owns the trigger (tenancy ending), DORMCARE owns the record and comparison.
  - Re-scope check: the RENTRACK-sent request returns inspectionId PENDING (READINESS:13, API:13), which implies Inspection has at least PENDING plus terminal states. Full state machine was not found. Define it in the D7 flow doc (MASTER:100) with fixed stage naming.
  - Do not merge Inspection with Condition Record. Inspection is the event, Condition Records are its rows.
- Integrity risks:
  - Move-in inspection has no defined cross-boundary trigger. Only move-out is specified (JOINT:187-193, API:31). If RENTRACK creates the tenancy but never tells DORMCARE, the baseline may never be captured. See open questions.
  - inspectionId ownership: RENTRACK-sent request returns an ID (READINESS:13). Which side generates it, DORMCARE or RENTRACK stub, determines idempotency semantics. Stub stores by key and returns INSP plus shortuuid. (READINESS:23) Live behavior must match or replays will fork.
  - Comparison without linkage: if Condition Records do not carry tenancy-period refs, the wrong baseline (prior tenant) will be compared. Not found: tenancy linkage on Condition Record or Inspection.

### 1.7 Repair

- Purpose: repair action and cost for a damage report. (DORMCARE-PROP:162)
- Evidence for features and workflows:
  - Repair action and cost are recorded. (DORMCARE-PROP:70, JOINT:144)
  - Case closed only after repair or authorized resolution. (DORMCARE-PROP:71, JOINT:145)
  - Scope includes repair and preventive-maintenance records. (DORMCARE-PROP:178)
  - History preserved without deleting. (DORMCARE-PROP:47)
- Relationships:
  - Evidenced: repair belongs to a damage report (DORMCARE-PROP:162), cost feeds verification.
  - Inferred: one Repair per Damage Report in the simple case, possibly many for repeat visits, each with action text, cost, actor, date, feeding one Repair History row and possibly one Verified Charge. All inferred, to confirm. Not found: repair status values, cost currency, partial-repair handling, warranty or rework linkage.
- Merge or re-scope candidates:
  - Keep separate from Repair History (action vs log, see 1.14) and from Maintenance Task (corrective vs preventive, see 1.9).
  - Re-scope check: authorized resolution without repair (DORMCARE-PROP:71 says repair or authorized resolution, JOINT:145 repeats) needs a resolution-kind column or non-repair closures will look like missing repairs. Not found: resolution vocabulary.
- Integrity risks:
  - Cost recorded twice: once on Repair, once on Verified Charge (amountCentavos per READINESS:15, API:17). No rule says which is source and which is copy. If they diverge, the tenant statement (RENTRACK Bill Item) and the maintenance history will disagree.
  - Closure bypass: CLOSED without a Repair row is allowed by the or-authorized-resolution clause but has no approval-evidence requirement in the four sources.
  - Currency and units: RENTRACK side is integer centavos with PHP currency (READINESS:15, API:17). No DORMCARE-side cost type was found. Freeze centavo integer on both sides or rounding will break the SUM allocations equals charge total invariant (MASTER:32).

### 1.8 Maintenance Schedule

- Purpose: recurring schedule for preventive maintenance. (DORMCARE-PROP:163)
- Evidence for features and workflows:
  - Configure recurring maintenance schedules for landlord-managed assets. (DORMCARE-PROP:145, JOINT:177)
  - System auto-generates upcoming maintenance tasks. (DORMCARE-PROP:146, JOINT:178)
  - Marks overdue maintenance for landlord attention. (DORMCARE-PROP:147, JOINT:179)
  - Keeps completed maintenance records and next-due dates. (DORMCARE-PROP:148, JOINT:180)
  - Automation includes generating preventive-maintenance tasks. (JOINT:210)
- Relationships:
  - Evidenced: schedule targets landlord-managed assets (DORMCARE-PROP:145), generates tasks (DORMCARE-PROP:146).
  - Inferred: one Schedule per asset plus cadence, has many Maintenance Tasks, carries frequency, next-due, active flag. All columns and cardinalities inferred, to confirm. Not found: frequency vocabulary, next-due update rule, owner of completion records.
- Merge or re-scope candidates:
  - Keep the Schedule plus Task pair. Do not collapse into one table. The pair separates cadence (schedule) from occurrence (task), which the overdue and next-due features require. (DORMCARE-PROP:147-148)
  - No RENTRACK counterpart. Keep DORMCARE-owned.
- Integrity risks:
  - Next-due skew: no rule says whether next-due advances on completion date or on schedule date. Late completion will either compress or drift the cadence.
  - Overdue definition missing: how many days past due counts as overdue, and whether overdue tasks can trigger space restrictions. Restriction flow keys on serious unresolved issue (JOINT:196), but serious is undefined.
  - Schedule edits mid-cycle: changing frequency with open tasks has no defined behavior. Not found.

### 1.9 Maintenance Task

- Purpose: auto-generated task from a schedule. (DORMCARE-PROP:164)
- Evidence: same preventive block as Schedule (DORMCARE-PROP:145-148, JOINT:177-180, JOINT:210). Task is the generated occurrence.
- Relationships:
  - Evidenced child of Maintenance Schedule. (DORMCARE-PROP:164)
  - Inferred: each Task names one asset and one due date, completes with a completion record that feeds Repair History and next-due computation. All inferred, to confirm. Not found: task status values, assignee, completion evidence.
- Merge or re-scope candidates:
  - Keep, but draw the Task vs Repair line in the dictionary: Task is preventive and schedule-born, Repair is corrective and report-born. Without that line, completion records will be double-counted in Repair History.
  - Alternative: unify completion logging in Repair History as the single append-only log (see 1.14), with Task and Repair as the two source kinds.
- Integrity risks:
  - Double counting: a preventive task that finds damage may also file a Damage Report and a Repair. Same physical work could log in three places with three costs.
  - Orphan tasks: schedule deleted or asset retired with open tasks. No cascade or cancel rule was found.
  - Overdue tasks blocking occupancy: whether a task alone (without a damage report) can cause a Restriction was not found.

### 1.10 Issue Category

- Purpose: classification of issue types such as plumbing, electrical. (DORMCARE-PROP:165)
- Evidence for features and workflows:
  - Report records issue category. (DORMCARE-PROP:68, JOINT:142)
  - Recurring rule keys on same asset and issue category reported 3 or more times within 6 months, flagged for landlord review. (DORMCARE-PROP:129, JOINT:168)
  - Examples imply categories behind sink, AC, outlet, lock and cabinet repeats, but no formal list is given. (DORMCARE-PROP:131-134)
- Relationships:
  - Evidenced lookup for Damage Report. (DORMCARE-PROP:68)
  - Inferred: one Category labels many Reports, pairs with asset in the recurring rule. Inferred, to confirm. Not found: category list, who maintains it, merge vs split policy.
- Merge or re-scope candidates:
  - Keep as a lookup table, separate from Damage Classification. Category answers what kind of problem, Classification answers whose responsibility. (DORMCARE-PROP:165 vs DORMCARE-PROP:166) The dictionary rule requires one lookup table per value set, never a catch-all. (MASTER:203) These are two value sets, so two tables.
  - Do not fold into free text on Damage Report. The recurring rule is a database rule (DORMCARE-PROP:127), which needs a keyable category.
- Integrity risks:
  - Free-text drift defeats the 3-in-6-months count. If reporters type plumbing vs pipe vs sink clog for the same failure, the flag never fires.
  - Asset-category mismatch: categories like electrical applied to a bed asset suggest misclassification. No validation matrix was found.
  - Threshold rigidity: 3 or more in 6 months (DORMCARE-PROP:129) with no per-category override. Joint automation calls thresholds configurable. (JOINT:211) Conflict to resolve: fixed 3 vs configurable.

### 1.11 Damage Classification

- Purpose: Normal wear, Existing, Tenant-caused, Undetermined. (DORMCARE-PROP:166)
- Evidence for features and workflows:
  - Full table: Normal Wear means deterioration not automatically attributed to a tenant. Existing Damage means condition already recorded before the current tenancy. Tenant-Caused Damage may become chargeable only after landlord or authorized verification. Undetermined requires inspection before responsibility is recorded. (DORMCARE-PROP:79-84, duplicated at DORMCARE-PROP:94-99, defect flagged MASTER:34)
  - Joint wording matches with rental-agreement qualifier on tenant-caused. (JOINT:149-154)
  - DORMCARE records and tracks the classification. (DORMCARE-PROP:86, repeated DORMCARE-PROP:101)
  - Only tenant-caused crosses to RENTRACK as a verified charge. (READINESS:15 says classification tenant-caused only, API:17 repeats)
- Relationships:
  - Evidenced attribute of the damage workflow, set at verification. (DORMCARE-PROP:69 plus DORMCARE-PROP:86)
  - Inferred: one Classification per Damage Report, mutable from Undetermined to a terminal value, with verification identity and timestamp. Inferred, to confirm. Not found: whether Classification is a lookup table or a CHECK on Damage Report, who may set each value, whether Tenant-Caused requires both verification and a Repair cost.
- Merge or re-scope candidates:
  - Keep, do not merge with Issue Category (see 1.10).
  - Re-scope decision for the merged ERD: lookup table vs CHECK constraint. The master dictionary rule says one lookup table per value set. (MASTER:203) Slide 11 lists Damage Classification as an entity on par with Issue Category. (DORMCARE-PROP:166) That points to a lookup table. A CHECK is cheaper but then adding a fifth value is a DDL change. Record as ADR with the merge log. (MASTER:199, MASTER:215)
- Integrity risks:
  - Existing Damage is only meaningful with a baseline. Definition depends on condition already recorded before the current tenancy. (DORMCARE-PROP:82) Missing baseline makes this value unverifiable. This is the core of the prof's pre-move-in item.
  - Charge gate bypass: if any classification other than tenant-caused can produce a Verified Charge, RENTRACK will post unapproved charges. The tenant-caused-only guard (READINESS:15, API:17) must be enforced in YAML plus Zod plus RENTRACK ingest validation (one-tx-or-ROLLBACK per READINESS:17, API:26).
  - Undetermined as a parking lot: reports stuck in Undetermined with no inspection have no escalation. Not found: SLA.

### 1.12 Verified Charge

- Purpose: confirmed chargeable amount sent to RENTRACK. (DORMCARE-PROP:167)
- Evidence for features and workflows:
  - Move-out verified damage charge if applicable sent to RENTRACK. (DORMCARE-PROP:117, JOINT:164)
  - Landlord verifies any chargeable damage. (JOINT:190)
  - DORMCARE sends the verified charge and reference back to RENTRACK. (JOINT:191)
  - RENTRACK adds the approved charge to the tenant's final billing statement and records the settlement. (JOINT:192)
  - Demo: DORMCARE records a missing or damaged asset, landlord verifies the charge, verified amount returns to RENTRACK for the final statement. (JOINT:278)
  - Scope includes verified damage-charge integration with RENTRACK. (DORMCARE-PROP:179)
  - RENTRACK appends one Bill Item to the final statement per charge, with stale rejection on older verifiedAt for the same inspectionId. (READINESS:15)
- Relationships:
  - Evidenced: derived from an Inspection plus verification, posted to a tenancy's final statement. (JOINT:191-192, READINESS:15)
  - Inferred: one Verified Charge per Inspection plus tenancy in the simple case, referencing evidence IDs (photos, condition-record IDs, report IDs). Evidence IDs field is named but its target list is undefined. (READINESS:15, API:17) Not found: charge PK, evidence-ID target registry, void or refund path.
- Merge or re-scope candidates:
  - Keep on DORMCARE as the verification record, do not treat RENTRACK Bill Item as its duplicate. Ownership split is explicit: DORMCARE wins condition truth, RENTRACK wins posted-money truth. (READINESS:35)
  - Re-scope check: whether Verified Charge needs line-item detail (one row per damaged asset) or one total per inspection. The RENTRACK append is one Bill Item per charge event (READINESS:15, API:17), which favors one total per event. If the defense needs per-asset transparency, add charge-line children. Not found: line-item requirement.
- Integrity risks:
  - Double post: same damage charged twice via retry. Mitigations on file: inbox event_id PK on all inbound with retry returning 200 DUPLICATE_IGNORED and never double-posting (READINESS:17, API:24), plus Idempotency-Key on billing runs (API:24). Must also hold for the live DORMCARE sender, not just the stub.
  - Stale charge: older verifiedAt for the same inspectionId must reject 409 STALE_REJECTED. (READINESS:15) Clock skew between systems is bounded by 5-minute rejection. (READINESS:17, API:23) Skew plus verifier delay could still disorder charges. Ordering rule stores last_seq plus last_occurred_at per spaceRef and rejects incoming at or below stored. (READINESS:17, API:25)
  - Amount type: amountCentavos at or above 0, currency PHP. (READINESS:15, API:17) Zero-amount charges (informational verification with no money) need a policy: post a zero Bill Item or suppress. Not found.
  - Evidence dangling: evidenceIds cross the wire (READINESS:15, API:17) but no evidence store or URL scheme was found. RENTRACK cannot audit what it cannot fetch.

### 1.13 Restriction / Clearance

- Purpose: room or space availability status sent to RENTRACK. (DORMCARE-PROP:168)
- Evidence for features and workflows:
  - Scope includes maintenance-based room or space restriction and clearance. (DORMCARE-PROP:180)
  - Integration: DORMCARE records a serious unresolved issue in a room or unit. (JOINT:196) Sends a maintenance restriction to RENTRACK. (JOINT:197) RENTRACK prevents the affected rental space from being marked available for a new tenant. (JOINT:198) After repair and clearance, DORMCARE sends a clearance update. (JOINT:199) RENTRACK may return the space to AVAILABLE status. (JOINT:200)
  - RENTRACK behavior: restriction flips space to RESTRICTED and assigns return 409 SPACE_RESTRICTED. Clearance returns space to AVAILABLE. (READINESS:15, API:18-19)
  - State machine effect recorded as AVAILABLE to RESTRICTED and tenancy active to ending to settled. (READINESS:19)
  - Space vocabulary includes maintenance-restricted. (JOINT:63)
  - Restrict rental-space availability while unresolved maintenance prevents occupancy (automation item). (JOINT:212)
- Relationships:
  - Evidenced: restriction references a space triple and carries reason, eventId, seq, occurredAt. Clearance carries spaceRef, eventId, seq, occurredAt. (READINESS:15, API:18-19)
  - Inferred: many status events per space ordered by seq and occurredAt, current status derived as latest event. Inferred, to confirm. Not found: whether Restriction/Clearance is one table with a kind column or two event kinds, whether reason is free text or coded, what serious means.
- Merge or re-scope candidates:
  - Keep as DORMCARE-owned events with RENTRACK-owned materialized status. RENTRACK flips its own space status on ingest in one tx with audit. (READINESS:17 says atomicity one-tx-or-ROLLBACK, API:26 repeats)
  - Do not merge into RENTRACK occupancy tables. The fence forbids it. (READINESS:31) Scalar spaceRef triple only. (READINESS:31, API:7)
  - Re-scope check: single Restriction/Clearance entity in the conceptual ERD (as slide 11 lists one row, DORMCARE-PROP:168) mapping to two REST endpoints in the logical contract (READINESS:15, API:18-19). That is legitimate: one concept, two events. Record the mapping in the merge log. (MASTER:199)
- Integrity risks:
  - Restriction without clearance: space stuck RESTRICTED if clearance is lost. Reconcile is the net: pre-assignment status check plus nightly pull of RESTRICTED and recently-cleared refs comparing last_seq and last_occurred_at, higher seq wins, with audit row and dashboard alert. (READINESS:35, API:27)
  - Ordering: incoming at or below stored seq or older occurredAt rejects 409 STALE_REJECTED. (READINESS:17, API:25) Requires both sides to increment seq per spaceRef monotonically. Stub does auto-increment seq per spaceRef. (READINESS:23) Live must match.
  - Serious undefined: which issues restrict vs merely warn was not found. Without a severity rule, landlords will restrict inconsistently and RENTRACK capacity figures will swing.
  - Granularity: restriction at room grain blocks all bed spaces in that room, restriction at bed grain blocks one. SpaceRef triple must encode the grain. Format of spaceRef triple beyond unitCode, roomCode, spaceCode on the request side (API:13) was not found for the restriction side beyond the name spaceRef. (READINESS:15, API:18)

### 1.14 Repair History

- Purpose: complete log of all past repairs per asset. (DORMCARE-PROP:169)
- Evidence for features and workflows:
  - Maintain repair and maintenance history without deleting previous records. (DORMCARE-PROP:47, JOINT:133)
  - Keep completed maintenance records and next-due dates. (DORMCARE-PROP:148, JOINT:180)
  - Preserve historical occupancy, billing, condition, and repair records (automation item). (JOINT:213)
  - RENTRACK precedent: append-only history plus audit log. (MASTER:32)
- Relationships:
  - Evidenced: history per asset. (DORMCARE-PROP:169)
  - Inferred: append-only projection over Repair plus Maintenance Task completions plus possibly Condition Record updates. Inferred, to confirm. Not found: whether History is a base table fed by dual writes or a view over the source tables, its columns, its retention.
- Merge or re-scope candidates:
  - Strongest demotion candidate on the DORMCARE side. Options:
    - Option A (recommended): implement as a view or query (all repairs plus completions per asset ordered by time), not a base table. Reason: a base table duplicates Repair and Task data and creates dual-write divergence. The no-delete rule (DORMCARE-PROP:47) is satisfied by never deleting from the sources, no extra log table needed.
    - Option B: keep as an append-only audit log written by the same tx that writes Repair or Task completion. Cost is dual-write logic plus a divergence monitor. Only take if the defense requires a single history table for the ERD narrative.
  - Record the choice in the merge log with requirements preserved and verification. (MASTER:199)
  - Parallel RENTRACK evaluation already asks whether Occupancy History is kept as history or view. (MASTER:51) Decide both the same way for consistency.
- Integrity risks:
  - Dual-write divergence under Option B: Repair committed but History row rolled back, or vice versa. The one-tx-or-ROLLBACK discipline on the RENTRACK ingest side (READINESS:17) should be mirrored on DORMCARE writes, but no DORMCARE tx rule was found.
  - Deletion violating the no-delete rule: any hard delete on Repair or Task destroys History under Option A. Needs ON DELETE RESTRICT or soft-delete, not found.
  - History vs current confusion: same risk as Condition Record 1.4. If Property Asset carries a current-condition column plus History carries the log, define which is source.

### 1.15 Cross-entity notes (read before drawing)

- Slide 11 is the complete DORMCARE entity list found in the four sources. No 15th entity and no Contract entity appears in that list. (DORMCARE-PROP:154-170) Joint section 9 repeats the same 14 DORMCARE names. (JOINT:219-232)
- No PK, FK, cardinality, or participation was found for any of the 14. The merged ERD package must add all of them per the merge-log rule that every relationship cardinality and participation must survive. (MASTER:199)
- RENTRACK mirror rows that the merge log must align: Property, Unit, Room/Space, Bed/Rental Space, Tenant, Tenancy, Rental Rate, Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation, Payment, Deposit/Settlement, Occupancy History. (JOINT:219-234, left column)
- RENTRACK infra tables (sessions, audit_log, outbox, inbox, app_user) are not intended for the graded ERD. (MASTER:38) DORMCARE will need its own inbox, outbox, and audit equivalents for the HMAC, idempotency, and ordering guards (READINESS:17, API:23-26), but those are infra, not graded entities. Do not let them inflate the entity count the prof sees.
- DORMCARE workflow vocabulary must be frozen before DDL: proposal says DORMCARE entry stage (DORMCARE-PROP:58), joint says REPORTED (JOINT:139), master requires fixed stage naming in D7 (MASTER:100) and flags the mismatch (MASTER:34). Recommendation: adopt REPORTED to match the joint concept and the must-survive workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (MASTER:33), and record the rename in the merge log.
- Slides 6 and 7 are duplicated classification tables. (DORMCARE-PROP:75-86 vs DORMCARE-PROP:90-101, flagged MASTER:34) The merged deck must dedupe before Oct 3 (MASTER:139 line X1 says deduped DORMCARE content).

---

## 2. The pre-move-in damage ambiguity: both readings

### 2.0 Exact evidence found

- Prof feedback as logged: integrate pre-move-in damages into DORMCARE's contract/system. (MASTER:15-17) Source is Carl's recap logged 2026-10-01, no raw transcript, treat wording as approximate. (MASTER:22)
- Master states the ambiguity explicitly: no Contract entity exists in any file from either group. Two readings: (a) the rental contract or tenancy object (pre-existing condition baseline attached to a tenancy), or (b) the merge or integration contract (REST events). Decide at Oct 3 or before. (MASTER:24)
- Recommended reading D5: the move-in condition baseline (existing damage) is captured by DORMCARE on the asset or space at tenancy start, linked to the tenancy reference. RENTRACK stores the tenancy. The integration carries baseline references so move-out comparison and verified charges exclude pre-existing damage. Confirm at Oct 3. (MASTER:54)
- Open question OQ-B repeats the same fork: tenancy-object reading vs integration-contract reading. (MASTER:306)
- Deliverable D7 requires a pre-move-in damage integration flow doc: baseline capture at move-in, tenancy linkage, move-out comparison, verified charge path, restriction/clearance state machine with fixed stage naming. (MASTER:100)
- Move-in baseline source: condition checklist by room or space and assigned assets, optional photos, creates baseline for future comparison. (DORMCARE-PROP:109-112)
- Move-out source: move-out inspection request can be triggered by RENTRACK, comparison of initial and final condition, verified damage charge if applicable sent to RENTRACK. (DORMCARE-PROP:114-117)
- Shared-room note: DB can identify which tenants occupied a room or bed space during the relevant period instead of relying only on current occupants. (DORMCARE-PROP:119, JOINT:158 repeats the same point)
- Existing Damage definition: condition already recorded before the current tenancy. (DORMCARE-PROP:82, DORMCARE-PROP:97, JOINT:152)
- Tenant-Caused qualifier: may become chargeable only after landlord or authorized verification under the rental agreement. (JOINT:153, shorter form at DORMCARE-PROP:83)
- Limitation: does not replace condominium administration or legal rental agreements. (DORMCARE-PROP:192, JOINT:269)
- RENTRACK tenancy fields: move-in date, expected move-out date, rental rate, deposit, occupancy status. (JOINT:60) Recurring rent charges based on the tenant's rental agreement. (JOINT:70) Fixed landlord-defined share used when the rental agreement specifies one. (JOINT:94)
- Integration contract sources: OpenAPI YAML as human authority plus Zod as runtime authority (MASTER:30), frozen /v1 contract (MASTER:32), three-file contract proposal with frozen YAML-generated types only (READINESS:11), four events with sender, endpoint, fields, eventId, seq, occurredAt semantics, retry plus stale codes, state-machine effects (READINESS:19), boundary scalar refs with versioned /v1 (API:7).
- Not found in the four sources: any table or object named Contract, any pre-move-in damage field list, any tenancy-linkage column on Condition Record or Inspection, any move-in trigger endpoint, any legal-agreement storage requirement.

### 2.1 Reading A: tenancy or rental contract object (pre-existing condition baseline attached to a tenancy)

- What it means: pre-move-in damages are the Existing Damage baseline. DORMCARE captures asset and space condition at tenancy start and links it to the tenancy reference. Move-out comparison excludes what was already recorded. This is the D5 recommended reading. (MASTER:54)
- Textual support:
  - Existing Damage is defined relative to the current tenancy, which presupposes a per-tenancy baseline. (DORMCARE-PROP:82, JOINT:152)
  - Baseline creation is already a DORMCARE feature (DORMCARE-PROP:112), and comparison is already a move-out feature (DORMCARE-PROP:116).
  - RENTRACK already stores tenancy with move-in and expected move-out dates (JOINT:60), so the time bounds for before the current tenancy exist on the RENTRACK side.
  - The rental-agreement qualifier on Tenant-Caused Damage (JOINT:153) ties chargeability to the tenancy terms without storing the legal agreement itself, consistent with the limitation that the system does not replace legal rental agreements (DORMCARE-PROP:192).
- What each implies for the ERD under Reading A:
  - Add an explicit tenancy-period linkage on the DORMCARE side: Condition Record and Inspection each carry a tenancy reference (scalar tenancyId, not a cross-DB FK, per READINESS:31). No new Contract table.
  - Add a baseline marker: which Condition Records constitute the move-in baseline for that tenancy (flag, or baseline Inspection ID, to be decided in D1 merge log per MASTER:199).
  - Damage Report classification Existing Damage becomes a verifiable value: it must point to the prior Condition Record that proves pre-existence. If it cannot point, it stays Undetermined (DORMCARE-PROP:84) instead.
  - Verified Charge for move-out must reference the comparison (baseline Inspection ID plus final Inspection ID), so RENTRACK can audit why pre-existing items were excluded.
  - If the prof actually wants a legal-agreement object stored, that is a new entity (Contract or Tenancy Terms) with parties, dates, and document reference. No evidence for its columns was found. Do not invent it before Oct 3. Ask, then add it to the ERD package with dictionary row and trace (MASTER:195-199, MASTER:203).
- Cost: ERD changes are DORMCARE-internal plus scalar tenancy refs. No contract-endpoint changes except carrying baseline references (see section 4).

### 2.2 Reading B: integration contract (REST events and OpenAPI)

- What it means: into DORMCARE's contract means into the DORMCARE-facing side of the REST integration contract. Pre-move-in damage data crosses the wire as baseline references so both systems agree on what is pre-existing.
- Textual support:
  - The words contract and system sit adjacent in the logged feedback (MASTER:16), and the only contract with that name in the file set is the API contract (API:1-3, READINESS:11-19).
  - The integration model names OpenAPI YAML plus Zod as the authority and /v1 as frozen (MASTER:30, MASTER:32), so a prof asking where integration lives would naturally say contract.
  - The four-event catalog already carries tenancy, space, and evidence references across the wire (READINESS:19), so baseline references fit there without new tables.
- What each implies for the ERD under Reading B:
  - Minimal ERD change: no new entities. Change is in `contracts/` (C1 openapi.yaml, C3 event catalog plus stub spec, C4 integration rules per MASTER:107-110).
  - Concretely: inspection-requests and verified-charges payloads gain baseline fields (baselineInspectionId, baselineConditionIds or evidenceIds that include baseline rows). Evidence IDs already cross on verified-charges (READINESS:15, API:17) but their registry is undefined, so define it.
  - The DORMCARE ERD still needs the baseline rows to exist (Condition Records at move-in per DORMCARE-PROP:109-112), otherwise the new fields carry nothing. Reading B without Reading A is an empty envelope.
  - State-machine and guard work only: idempotency, ordering, stale rejection, HMAC, scopes, retry and dedup, reconcile (READINESS:17, API:23-27) apply unchanged to the new fields.
- Cost: contract-versioning risk. /v1 is frozen (MASTER:32). Adding fields is backward compatible if optional, breaking if required. Disputes resolved by Group 4 editing YAML plus Zod only, re-freeze, /v1/ unchanged, breaking equals /v2/ (READINESS:19). Decide optional vs required before freezing at G2 (MASTER:244-247).

### 2.3 How to resolve at Oct 3

- Ask the prof one question with both readings shown: do you want (A) the move-in baseline linked to each tenancy in the ERD, or (B) baseline references carried in the REST contract, or (C) both. Master recommends A with B as the carrier (MASTER:54), and this file concurs: A without B leaves RENTRACK unable to audit exclusions, B without A leaves the fields empty.
- Do not build a legal-agreement storage entity unless the prof confirms it. The limitation says the system does not replace legal rental agreements (DORMCARE-PROP:192), and no Contract columns were found. If confirmed, add it as a scoped entity with explicit columns, not as a silent extra.
- Record the decision as ADR plus merge-log rows (MASTER:199, MASTER:215) and carry the flow in D7 (MASTER:100) and the deck v2 (MASTER:139).

---

## 3. Target flow model: move-in baseline through move-out verified charge

### 3.0 Ownership key (applies to every step)

- RENTRACK owns: tenancy lifecycle and dates, tenant identity, space availability status, all money (bills, bill items, balances, settlement). DORMCARE wins condition truth, RENTRACK wins posted-money truth. (READINESS:35)
- DORMCARE owns: assets, condition snapshots, damage verification and classification, repairs, schedules and tasks, restriction truth (whether a space is safe to occupy). (DORMCARE-PROP:43-47, DORMCARE-PROP:67-71, JOINT:126-133)
- Wire owns nothing: REST carries scalar refs and events only, never shared tables. (READINESS:31, API:7)
- Money rule: TypeScript integer-centavo billing with Largest Remainder and tenancy_id ASC tiebreak on the RENTRACK side (MASTER:30), NUMERIC(12,2) storage (READINESS:7), amountCentavos at or above 0 with PHP currency on verified-charges (READINESS:15, API:17). No DORMCARE-side money type was found.

### 3.1 Step-by-step at entity and event level

Step 0. Tenancy created (RENTRACK-owned).

- Entities: RENTRACK Tenant plus Tenancy with move-in date, expected move-out date, rental rate, deposit, occupancy status. (JOINT:60) Occupancy history preserved on transfer. (JOINT:61)
- Cross-boundary move-in trigger: not found in the four sources. Only move-out has a defined trigger (JOINT:188, API:31). Flag as gap: DORMCARE may never learn a tenancy started. Candidate: reuse inspection-requests with a move-in kind, or add a tenancy-started notification. Do not invent before the merge log and ADR. See open questions.
- Verification: RENTRACK occupancy at unit and room or space level shows the assignment. (JOINT:62)

Step 1. Move-in baseline capture (DORMCARE-owned, RENTRACK-referenced).

- Event: Inspection of kind move-in created for the tenancy plus space ref.
- Entities written: one Inspection row (move-in), many Condition Record rows (one per room or space plus assigned asset per DORMCARE-PROP:110), optional photos for important records (DORMCARE-PROP:111).
- Linkage: each Condition Record and the Inspection carry the scalar tenancyId (Reading A, MASTER:54). Not found: column names, baseline flag. To be defined in D1 and D7.
- Output: baseline set that later justifies Existing Damage (DORMCARE-PROP:82) and the move-out comparison (DORMCARE-PROP:116).
- Integrity gate: baseline completeness check before tenancy becomes active. Not found: gate definition. Propose in D7 (MASTER:100).

Step 2. Active tenancy period (both sides, no crossing unless restriction).

- DORMCARE: Damage Reports filed by tenant or landlord with unit, room, asset, category, description, date, optional photo (DORMCARE-PROP:67-68), verified by landlord or staff (DORMCARE-PROP:69), classified per the 4-way table (DORMCARE-PROP:79-84), repaired with action and cost (DORMCARE-PROP:70), closed only after repair or authorized resolution (DORMCARE-PROP:71). Status flow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (MASTER:33, JOINT:139; proposal label defect at MASTER:34).
- DORMCARE: recurring detection counts same asset plus category 3 or more in 6 months and flags for review (DORMCARE-PROP:129), preventive schedules generate tasks and mark overdue (DORMCARE-PROP:145-147).
- RENTRACK: monthly rent generation, utility allocation by configured rules, balance from bills and payments, overdue and reminders (JOINT:204-208). Allocation scopes are unit-shared, room-shared, individual (JOINT:84-86). Methods include equal, room-based, occupancy-day, fixed share (JOINT:90-94). Rule recorded per calculation for statement transparency (JOINT:96).
- Crossing in this period: only Restriction or Clearance if a serious unresolved issue blocks occupancy (JOINT:196-200, READINESS:15). See Step 5.

Step 3. Tenancy ending detected (RENTRACK-owned trigger).

- RENTRACK detects tenancy ending and sends move-out inspection request to DORMCARE. (JOINT:188)
- Endpoint: POST /v1/inspection-requests with tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, idempotencyKey, returning inspectionId with status PENDING. Same-key retry returns 200 with duplicate true. Trigger is tenancy ending. (READINESS:13, API:13)
- Guards: HMAC-SHA256 over timestamp plus nonce plus rawBody with timestamp, nonce, signature headers plus service keyId, 5-minute skew reject, scopes, per-service secret, ingest rate limits. (READINESS:17, API:23) Idempotency-Key on the way out. (API:24)
- Outbox: inspection requests persist with key, worker retries with backoff outside the billing tx. (READINESS:35)

Step 4. Move-out comparison and verification (DORMCARE-owned).

- DORMCARE retrieves the relevant unit, room, or space reference and performs the condition comparison. (JOINT:189)
- Entities: one Inspection row (move-out) linked to the same tenancyId, many final Condition Record rows, comparison against the Step 1 baseline set.
- Landlord verifies any chargeable damage. (JOINT:190)
- Classification applied: Normal Wear stays non-chargeable, Existing Damage excluded by baseline pointer, Tenant-Caused becomes chargeable only after verification (DORMCARE-PROP:81-83, JOINT:151-153), Undetermined held for inspection (DORMCARE-PROP:84).
- Repair recorded where needed (DORMCARE-PROP:70). Shared-room attribution uses occupant-period identification, not current occupants only (DORMCARE-PROP:119).
- Output decision: charge or no charge. No-charge path still closes the Inspection and records final Condition Records. Charge path goes to Step 5.

Step 5. Verified charge crosses to RENTRACK (DORMCARE-sent, RENTRACK-posted).

- DORMCARE sends the verified charge and reference back to RENTRACK. (JOINT:191)
- Endpoint: POST /v1/verified-charges with inspectionId, tenancyId, amountCentavos, currency PHP, classification tenant-caused, verifiedBy, verifiedAt, evidenceIds, eventId, seq, idempotencyKey. RENTRACK appends one Bill Item to the final statement. Older verifiedAt for the same inspectionId rejects 409 STALE_REJECTED. (READINESS:15, API:17)
- Each ingest is one tx plus audit row: bill item plus balance plus audit_log, or status flip plus audit_log. ROLLBACK on validation fail. Never hold tx across HTTP. (READINESS:17, API:26)
- Dedup: inbox event_id PK on all inbound, retry returns 200 with original result as DUPLICATE_IGNORED, never double-posts. (READINESS:17, API:24)
- Ordering: store last_seq per space, reject stale with 409 STALE_REJECTED when incoming seq is at or below stored or occurredAt is older than stored. (READINESS:17, API:25)
- RENTRACK adds the approved charge to the tenant's final billing statement and records the settlement. (JOINT:192, API:31)
- Demo pair pre-staged per Demo-Plan Run 2: one verified charge such as TEN-1205-03 75000c missing asset, plus one restriction and clearance pair on Bed3 space, emitted on cue. (READINESS:23)

Step 6. Restriction and clearance parallel path (DORMCARE-sent, RENTRACK-enforced).

- DORMCARE records a serious unresolved issue in a room or unit. (JOINT:196) Sends restriction. (JOINT:197) RENTRACK prevents the space from being marked available. (JOINT:198) After repair and clearance, DORMCARE sends clearance. (JOINT:199) RENTRACK may return space to AVAILABLE. (JOINT:200)
- Endpoints: POST /v1/space-restrictions with spaceRef, reason, eventId, seq, occurredAt, flipping to RESTRICTED with 409 SPACE_RESTRICTED on assignment attempts. POST /v1/space-clearances with spaceRef, eventId, seq, occurredAt, returning to AVAILABLE. (READINESS:15, API:18-19)
- State effects: AVAILABLE to RESTRICTED, tenancy active to ending to settled. (READINESS:19)
- Reconcile net for missed webhooks: pre-assignment status pull plus nightly compare of RESTRICTED and recently-cleared refs on last_seq and last_occurred_at, higher seq wins, audit row, dashboard alert, plus billing invariant check that allocation GROUP BY HAVING SUM mismatch returns zero rows. (READINESS:35, API:27 lists reconcile in shorter form)
- Live-switch checklist before trusting this path: signed YAML checklist with verbatim scopes and codes, three sample staging events accepted end to end (charge posts, restriction blocks 409, clearance restores 201, with real eventId, seq, occurredAt passing HMAC plus skew plus seq), replay showing DUPLICATE_IGNORED with bill unchanged plus STALE_REJECTED on older seq, reconcile dry run, rollback ready by reverting two vars to stub. (READINESS:27)

### 3.2 Where each piece lives (system of record)

- Tenancy, tenant, rent, utility, payment, balance, settlement, space availability flag: RENTRACK. (JOINT:23-26 RENTRACK focus, JOINT:59-76 occupancy and billing, READINESS:35 money truth)
- Assets, condition snapshots, damage reports, inspections, classifications, repairs, schedules, tasks, history, restriction truth: DORMCARE. (DORMCARE-PROP:43-47, DORMCARE-PROP:67-71, DORMCARE-PROP:141-148, JOINT:124-133)
- Baseline refs and evidence refs: created DORMCARE, carried on the wire, stored as references on RENTRACK Bill Items. Neither side stores the other's rows. (READINESS:31, API:7)
- Contract authority: OpenAPI YAML human plus Zod runtime, single authority, Group 4 edits on dispute, re-freeze, /v1/ unchanged unless breaking then /v2/. (READINESS:19) Stub is RENTRACK-owned throwaway at live-switch, same Bun plus TS plus Hono stack, separate port, in-memory store, never touches RENTRACK Postgres. (READINESS:23)

---

## 4. Cross-boundary mapping table

### 4.0 Rules that govern every row

- Direction OUT means RENTRACK calls DORMCARE. Direction IN means DORMCARE calls RENTRACK. Each IN ingest is one tx plus audit row. (READINESS:15, READINESS:17)
- Auth on every crossing: HMAC-SHA256 of timestamp plus nonce plus rawBody, headers X-Rentrack-Timestamp, Nonce, Signature plus Authorization service keyId, 5-minute skew reject, scopes dormcare:charges:write plus rentrack:restriction:write, per-service secret, ingest rate limits. (READINESS:17, API:23 lists the same shape in shorter form)
- Idempotency: Idempotency-Key OUT plus inbox event_id PK all IN, retry 200 DUPLICATE_IGNORED, never double-post. (READINESS:17, API:24)
- Ordering: last_seq plus last_occurred_at per spaceRef, incoming at or below stored rejects 409 STALE_REJECTED. (READINESS:17, API:25)
- Atomicity: one-tx-or-ROLLBACK, never hold tx across HTTP. (READINESS:17, API:26)
- Event catalog: 4 events (inspection.requested OUT, charge.verified, space.restricted, space.cleared IN) with sender, endpoint, fields, eventId, seq, occurredAt semantics, retry plus stale codes, state-machine effects. (READINESS:19)
- Scalar refs only, never serial PKs or models or migrations. (READINESS:31) Ref format examples: unitCode like U-1205, roomCode like U-1205-BR1, tenancyId like TEN-1205-03. (API:7)

### 4.1 Event and field table

| Direction | Event and endpoint | Fields that cross | Owner of each field (source of truth) | Effect on receiver | Evidence |
|---|---|---|---|---|---|
| OUT | inspection.requested, POST /v1/inspection-requests | tenancyId | RENTRACK owns tenancy identity and lifecycle (JOINT:59-61) | DORMCARE opens move-out Inspection PENDING | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | tenantId | RENTRACK owns tenant registry (JOINT:59-61, RENTRACK Tenant row JOINT:223) | DORMCARE links inspection to occupant | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | unitCode | RENTRACK owns property structure (JOINT:242, JOINT:59-66) | DORMCARE retrieves unit, room, or space ref and compares (JOINT:189) | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | roomCode | RENTRACK owns room structure (JOINT:59-66) | DORMCARE scopes comparison to room | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | spaceCode | RENTRACK owns bed or rental space granularity with capacity and overlap enforcement (READINESS:7 A4, JOINT:63-66) | DORMCARE scopes to bed space where applicable | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | expectedMoveOut | RENTRACK owns tenancy dates (JOINT:60) and tracks expected move-out (JOINT:209) | DORMCARE schedules inspection | READINESS:13, API:13 |
| OUT | inspection.requested, POST /v1/inspection-requests | idempotencyKey | RENTRACK generates per request, DORMCARE stores by key (stub behavior READINESS:23) | Same-key retry 200 duplicate true, no second inspection | READINESS:13, READINESS:23 |
| OUT | inspection.requested response | inspectionId, status PENDING | DORMCARE owns Inspection records (DORMCARE-PROP:161); ID returned 201 with PENDING (READINESS:13) | RENTRACK correlates later charge and tracks pending inspection | READINESS:13, API:13 |
| IN | charge.verified, POST /v1/verified-charges | inspectionId | DORMCARE owns Inspection (DORMCARE-PROP:161) | RENTRACK appends one Bill Item to final statement for that inspection (READINESS:15) | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | tenancyId | RENTRACK owns tenancy, DORMCARE echoes the ref from the request | RENTRACK posts to that tenancy final statement and settles (JOINT:192) | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | amountCentavos at or above 0 | DORMCARE verifies cost (DORMCARE-PROP:70, JOINT:190), RENTRACK owns posted money (READINESS:35) | One Bill Item appended in one tx with audit (READINESS:17) | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | currency PHP | Contract-fixed, both sides (READINESS:15, API:17) | Reject non-PHP | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | classification tenant-caused only | DORMCARE owns classification (DORMCARE-PROP:86), only tenant-caused crosses (READINESS:15, API:17) | Reject other classifications | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | verifiedBy | DORMCARE owns verifier identity (landlord or authorized staff per DORMCARE-PROP:69) | Audit trail on Bill Item | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | verifiedAt | DORMCARE owns verification time, used for staleness (older verifiedAt same inspectionId 409 STALE_REJECTED per READINESS:15) | Stale reject protects final statement | READINESS:15 |
| IN | charge.verified, POST /v1/verified-charges | evidenceIds | DORMCARE owns evidence (photos per DORMCARE-PROP:68 and DORMCARE-PROP:111), registry not found | RENTRACK stores refs for audit, cannot fetch without a scheme | READINESS:15, API:17 |
| IN | charge.verified, POST /v1/verified-charges | eventId (PK), seq, occurredAt, key | Sender generates, receiver dedups and orders (READINESS:17, API:24-25) | Retry 200 DUPLICATE_IGNORED, stale 409 STALE_REJECTED | READINESS:15, READINESS:17, API:24-25 |
| IN | charge.verified, POST /v1/verified-charges | idempotencyKey | Sender generates (API:17 lists it on this endpoint) | Same as eventId path, no double Bill Item | API:17 |
| IN | space.restricted, POST /v1/space-restrictions | spaceRef triple | DORMCARE asserts condition truth, RENTRACK owns availability flag (READINESS:35 split) | RENTRACK flips to RESTRICTED, assigns 409 SPACE_RESTRICTED (READINESS:15, API:18) | READINESS:15, API:18 |
| IN | space.restricted, POST /v1/space-restrictions | reason | DORMCARE owns issue description (DORMCARE-PROP:68) | Logged with audit, shown on block | READINESS:15, API:18 |
| IN | space.restricted, POST /v1/space-restrictions | eventId, seq, occurredAt | Sender generates, receiver orders per spaceRef (READINESS:17, API:25) | Stale rejects, current status is latest event | READINESS:15, READINESS:17 |
| IN | space.cleared, POST /v1/space-clearances | spaceRef | DORMCARE asserts repair and clearance (JOINT:199), RENTRACK owns flag | RENTRACK returns to AVAILABLE (READINESS:15, API:19, JOINT:200) | READINESS:15, API:19 |
| IN | space.cleared, POST /v1/space-clearances | eventId, seq, occurredAt | Same ownership as restriction | Higher seq wins in reconcile (READINESS:35) | READINESS:15, READINESS:17 |
| EITHER | reconcile pull, GET DORMCARE /v1/spaces/{spaceRef}/status | spaceRef, last_seq, last_occurred_at, status | DORMCARE owns status truth, RENTRACK owns its materialized copy (READINESS:35) | Pre-assignment check flips RESTRICTED plus audit and blocks, nightly compare with alert (READINESS:35, API:27) | READINESS:35, API:27 |
| PROPOSED | baseline refs (Reading B extension) | baselineInspectionId, baselineConditionIds or evidenceIds including baseline rows | DORMCARE creates baseline (DORMCARE-PROP:109-112), RENTRACK stores refs | Lets RENTRACK audit why pre-existing items were excluded; lets DORMCARE prove Existing Damage (DORMCARE-PROP:82) | Proposed, grounded in MASTER:54 and READINESS:15 evidenceIds; not found as a defined field, needs ADR |

### 4.2 What the table proves

- The wire already covers move-out charge and restriction well (4 events fully specified at READINESS:19, endpoints at READINESS:13-15 and API:11-19, guards at READINESS:17 and API:23-26).
- The wire does not cover move-in baseline. No move-in trigger, no baseline payload, no evidence registry. That is exactly the prof's item. Close it with Reading A rows plus the proposed baseline-refs row, or the move-out comparison will keep running without a baseline.
- Charge scope alignment: joint allocation scopes are unit-shared, room-shared, individual (JOINT:84-86). Verified charges arrive as individual tenant charges (example TEN-1205-03 75000c at READINESS:23, key replacement and verified individual damage as individual examples at JOINT:86). No scope flag crosses on verified-charges. If RENTRACK statements must show the scope, add it or derive it from spaceRef grain. Not found: scope field.

---

## 5. Open questions

Grouped by who answers. Each carries evidence and the artifact it blocks.

### 5.1 For the prof at Oct 3

- OQ-1 Contract reading. Is pre-move-in damage (A) baseline linked to tenancy in the ERD, (B) baseline refs in the REST contract, or (C) both. Blocks D1 merged ERD package, D7 flow doc, C1 and C3 contract work. Evidence: ambiguity stated MASTER:24, D5 recommendation MASTER:54, OQ-B MASTER:306.
- OQ-2 Trim target. What reduction does trim or merge the 16 entities mean: a count, a principle, or named candidates. No target count exists (MASTER:23). Process recommendation is reduction candidates evaluated with the merge log, every cut tracing requirements (MASTER:51). Blocks D1 and the Oct 3 entity-optimization story (MASTER:139 X1).
- OQ-3 Legal-agreement storage. Does integrate into contract mean storing rental-agreement documents or terms in the DB. Constraint: system does not replace legal rental agreements (DORMCARE-PROP:192, JOINT:269). If yes, define the Contract entity columns. If no, confirm Reading A without a legal object. Blocks ERD scope.
- OQ-4 Rubric and deadline. Submission date, expected deliverables, whether IM Module 2 design-project rubric (ER diagram 20, schema 15, SQL 15, documentation 10) and Module 8 use case rubric apply. Blocks all phase planning. Evidence: MASTER:25, MASTER:261, OQ-A MASTER:305.
- OQ-5 Baseline completeness bar. What counts as a sufficient move-in baseline: every asset photo, important assets only (DORMCARE-PROP:111 says optional photos for important records without listing them), or checklist without photos. Blocks D7 and dictionary photo-required rules.
- OQ-6 Serious threshold. Which damage or maintenance states restrict a space vs warn. Joint says serious unresolved issue (JOINT:196) without defining serious. Blocks Restriction reason coding and RENTRACK capacity behavior.

### 5.2 For the merge team (Group 4 plus Group 5)

- OQ-7 Move-in trigger. How does DORMCARE learn a tenancy started so it can capture the baseline. Move-out trigger is defined (JOINT:188, API:31). Move-in trigger is not found in the four sources. Options: tenancy-started event, move-in inspection request reusing the same endpoint with a kind flag, or manual DORMCARE entry from the RENTRACK tenant list. Blocks Step 0 to Step 1 handoff. Needs ADR.
- OQ-8 Tenancy linkage columns. Exact scalar refs stored on DORMCARE Condition Record and Inspection (tenancyId alone, or tenancyId plus tenantId plus space triple). Request already carries all five plus key (READINESS:13). Decide the stored subset. Blocks DDL.
- OQ-9 Baseline marker. Flag on Condition Record, baseline Inspection ID pointer, or time-range query (records between tenancy move-in and move-in plus N days). Each has different query cost and different Existing Damage proof strength. Blocks dictionary and verification queries.
- OQ-10 Evidence registry. What evidenceIds point to (photo URLs, condition-record IDs, report IDs), where they are hosted, how long they persist, who may fetch. Field crosses today (READINESS:15, API:17) with no store behind it. Blocks auditability of every charge.
- OQ-11 Workflow vocabulary freeze. REPORTED (JOINT:139, MASTER:33) vs system-name first stage (DORMCARE-PROP:58). Plus full Inspection state machine beyond PENDING (READINESS:13). Plus authorized-resolution vocabulary (DORMCARE-PROP:71). Blocks CHECK constraints and D7 fixed naming (MASTER:100).
- OQ-12 Classification mechanics. Lookup table vs CHECK (slide 11 lists it as entity at DORMCARE-PROP:166, dictionary rule at MASTER:203), who may set each value, whether Tenant-Caused requires a Repair cost row, Undetermined SLA. Blocks dictionary and guards.
- OQ-13 Repair History shape. View (recommended 1.14 Option A) vs append-only log table (Option B). Same decision for RENTRACK Occupancy History as history or view (MASTER:51). Blocks DDL count and the trim story.
- OQ-14 Schedule and Task vs Repair accounting. Where completion records live, whether Task completion writes Repair History, how double counting is prevented, whether a Task alone can restrict a space. Source blocks at DORMCARE-PROP:145-148 and JOINT:177-180 do not separate these. Blocks dictionary and Repair History definition.
- OQ-15 Issue Category list and governance. Formal list, who maintains it, free-text policy, asset-category validation, fixed 3-in-6-months (DORMCARE-PROP:129) vs configurable thresholds (JOINT:211). Blocks recurring-detection queries.
- OQ-16 Asset identity and lifecycle. Asset code format, per-space uniqueness, shared vs private assignment validation, retire vs delete, duplicate handling. List is open-ended (DORMCARE-PROP:47). Blocks asset PK and the recurring rule.
- OQ-17 Charge shape. One total per inspection vs line items per asset, zero-amount charge policy, void or refund path, currency beyond PHP. Contract says one Bill Item per charge, amount at or above 0, PHP (READINESS:15, API:17). Refund path not found. Blocks C1 and billing settlement.
- OQ-18 Restriction shape. One table with kind column vs two event kinds, reason coded vs free text, grain semantics of spaceRef on restriction vs request triple, restriction expiry. Endpoints are two (READINESS:15) while the entity is one (DORMCARE-PROP:168). Blocks logical ERD and reconcile queries.
- OQ-19 OQ1-OQ8 carryover. The 8 RENTRACK dictionary items (rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race) are referenced at MASTER:34 and MASTER:311. Detail was not found in the four sources for this file. Owner: team in Phase 1. Blocks dictionary freeze at G1 (MASTER:240-242).
- OQ-20 DORMCARE planning-set authorship. Who authors the DORMCARE-side equivalents of the 18 RENTRACK docs, against which template, and where they live. Risk RK9 notes the DORMCARE planning set does not exist yet (MASTER:288). Open question OQ-F (MASTER:309). Blocks Phase 1 baseline.

### 5.3 What is explicitly not asked

- Repo topology, name, location, invites. Those are D1-D3 and D7 decisions for Carl and the team (MASTER:48-50, MASTER:309 line OQ-D), not ERD questions. This file takes no position beyond citing the recommendation for one private repo (MASTER:48).
- Market, payments, e-signature, AI, IoT, marketplace. All out of scope per joint sections 10 and 11 (JOINT:254-270) and the deliberately-skipped list (MASTER:152-155). Do not reopen in ERD review.

---

## 6. Writer notes and limits

- This file used only the four sources listed in section 0. Any sentence without a citation is analysis or a recommendation, not a source claim. Where the sources are silent, the file says not found rather than inventing columns, keys, or counts.
- Line numbers refer to the files as read on 2026-10-02. If a source file moved, re-verify the anchor before quoting it in the deck.
- Next artifacts that consume this file: D1 merged ERD package with merge log (MASTER:96, MASTER:195-199), D7 damage integration flow doc (MASTER:100), C1 openapi.yaml and C3 event catalog (MASTER:107-109), X1 Oct 3 deck v2 (MASTER:139).

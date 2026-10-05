# 12 - Workflows: DORMCARE Integration (Damage, Condition, Repair, Maintenance, Charges, Restrictions)

Status: DRAFT v1.0, 2026-10-02. Writer agent, documentation-architecture swarm.
Scope: DORMCARE-side and cross-system workflow and state documents for the merged RENTRACK plus DORMCARE project.
Write target: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/12-workflows-dormcare-integration.md` (this file).
Authority: only the files listed in section 0.1. Every element carries a file:line citation. Sentences without a source are marked [INFERENCE] or [GAP].

## 0. Sources, conventions, defects

### 0.1 Sources read and citation keys

- DORMCARE-PROP = `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`
- JOINT = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- API = `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md`
- READINESS = `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md`
- R02 = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md`
- R07 = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/07-wp-contracts.md`
- DD09 = `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md`
- SPEC10 = `DBMS/Project/01-RENTRACK-Group4/10-API-Spec.md`
- ERD08 = `DBMS/Project/01-RENTRACK-Group4/08-ERD-and-DDL.md`
- MIG11 = `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md`

Line numbers refer to the files as read on 2026-10-02.

### 0.2 Conventions

- Plain markdown, hyphens only, no emoji, no em dash character by design.
- ASCII arrows are written as `->` in prose and `-->` in Mermaid, matching prior blueprint practice (R02:16).
- Each flow section delivers: trigger, actors, preconditions, main flow, alternate and error flows, postconditions, states, and the Mermaid diagram to produce.
- [INFERENCE] marks a minimal working assumption needed to make a flow executable where sources are silent. [GAP] marks a missing definition that the merged team or prof must supply. Neither is a source claim.
- State names are UPPER-CASE literals. Field names are scalar string refs where the contract defines them (API:7).

### 0.3 Defects fixed or flagged in this document

- DEF-1 First-stage name defect. The proposal workflow string labels the entry stage with the system name `(DORMCARE) --> (VERIFIED) --> (FOR REPAIR) --> (REPAIRED) --> (CLOSED)` (DORMCARE-PROP:57-59). The proposal itself flags this as notable because the initial stage is labeled with the system name rather than Reported or Submitted (DORMCARE-PROP:65). The joint concept uses the corrected vocabulary `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` (JOINT:137-139). This document adopts REPORTED as the frozen first-stage name, consistent with the R02 recommendation to adopt REPORTED and record the rename in the merge log (R02:356). All state tables and diagrams below use REPORTED, never the system name as a stage.
- DEF-2 Data dictionary ending and settled wording conflict. The RENTRACK dictionary stores tenancy status as `active/ended/cancelled` and settlement status as `open/settled` as two separate columns on two separate tables (DD09:19). The tenancy row repeats `status CHECK active/ended/cancelled default active` (DD09:53). The settlement row repeats `status CHECK open/settled` (DD09:111). The merge-readiness event catalog instead describes the state-machine effect as `tenancy active->ending->settled` (READINESS:19). These do not match: `ending` appears nowhere in DD09:19 or DD09:53, and `settled` as a tenancy state appears nowhere in DD09:19 or DD09:53 because `settled` in DD09 belongs to the settlement row, not the tenancy row (DD09:111). Additional drift: ERD08 names tenancy status `active/ended/reserved` (ERD08:43) and MIG11 repeats `active/ended/reserved` (MIG11:15), while DD09:53 and DD09:164 rule that `cancelled` plus `closed_at` win and `reserved` plus `expected_move_out` do not survive (DD09:53, DD09:164). This document freezes tenancy states to DD09:19 plus DD09:53 (`active/ended/cancelled`) and settlement states to DD09:111 (`open/settled`), and treats `ending` in READINESS:19 as an informal transition label for the tenancy-ending trigger, not a stored status value. See section 1.5.
- DEF-3 Duplicated classification slides. Slides 6 and 7 carry identical classification tables (DORMCARE-PROP:75-86 versus DORMCARE-PROP:90-101). R02 confirms the duplication (R02:357). This document carries one classification table only, in section 1.4.
- DEF-4 No DORMCARE column list found. No column list, PK, FK, cardinality, participation, type, nullable, default, CHECK, UNIQUE, or index was found for any DORMCARE entity in the proposal or joint concept (R02:49). All cardinalities and column-level guards below that lack a source anchor are marked [INFERENCE] and must be confirmed in the merged ERD package.
- DEF-5 Fixed versus configurable recurring threshold. The proposal fixes the rule at 3 or more times within 6 months (DORMCARE-PROP:129). The joint automation list calls thresholds configurable (JOINT:210-211, cited in R02:261 as configurable thresholds). This document freezes 3-in-6-months as the default rule and marks per-category override as [GAP] pending prof or team decision. See flow 4.

---

## 1. State vocabulary tables

### 1.1 Damage report states (frozen)

Source workflow: REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (JOINT:139). Proposal variant with the DEF-1 defect at DORMCARE-PROP:57-59. Case closes only after repair or an authorized resolution (DORMCARE-PROP:71, JOINT:145).

| State | Meaning | Allowed next states | Guard and actor |
|---|---|---|---|
| REPORTED | A structured damage or issue report has been submitted and not yet verified (DORMCARE-PROP:67, JOINT:141) | VERIFIED, CLOSED [INFERENCE on CLOSED path, see ALT-1c] | Submit by tenant or landlord (DORMCARE-PROP:67). Report must record unit, room or common area, asset, issue category, description, date, and optional photo evidence (DORMCARE-PROP:68, JOINT:142). No verification yet. |
| VERIFIED | Landlord or authorized staff has verified the issue (DORMCARE-PROP:69, JOINT:143) | FOR REPAIR, CLOSED | Verify actor is landlord or authorized staff only (DORMCARE-PROP:69). Classification must be set at or before this transition [INFERENCE, grounded in the rule that DORMCARE records and tracks the classification (DORMCARE-PROP:86) and that Undetermined requires inspection before responsibility is recorded (DORMCARE-PROP:84)]. CLOSED from VERIFIED is allowed only via the authorized-resolution-without-repair path (DORMCARE-PROP:71). |
| FOR REPAIR | Verified issue assigned for repair action (DORMCARE-PROP:70, JOINT:144) | REPAIRED, CLOSED | Entry implies a Repair row exists or an authorized resolution is recorded [INFERENCE, because repair action and cost are recorded (DORMCARE-PROP:70) and closure requires repair or authorized resolution (DORMCARE-PROP:71)]. |
| REPAIRED | Repair action and cost have been recorded (DORMCARE-PROP:70, JOINT:144) | CLOSED | Repair row with action and cost must exist [INFERENCE from DORMCARE-PROP:70]. Cost source versus Verified Charge copy rule is [GAP, see R02:206]. |
| CLOSED | Terminal state after repair or authorized resolution (DORMCARE-PROP:71, JOINT:145) | none (terminal) | Closer must confirm repair completion or cite the authorized resolution [INFERENCE from DORMCARE-PROP:71]. No transition out of CLOSED is defined in any source [GAP if reopening is needed]. |

Rejected transitions (all [INFERENCE] unless noted):

- REPORTED -> FOR REPAIR is rejected because verification by landlord or staff is required first (DORMCARE-PROP:69).
- REPORTED -> REPAIRED is rejected for the same reason (DORMCARE-PROP:69).
- VERIFIED -> REPAIRED without passing FOR REPAIR is rejected in the linear model (JOINT:139). If the team allows direct VERIFIED -> REPAIRED for trivial fixes, record it as an ADR [GAP].
- Any state -> REPORTED (backward) is rejected. No backward transition appears in JOINT:139 or DORMCARE-PROP:57-59. Corrections are new rows by analogy with the RENTRACK corrections-are-reversals rule (SPEC10:45), applied here as [INFERENCE].
- Duplicate reports for one incident have no dedup or supersede rule in the sources (R02:166). Until defined, duplicates each enter REPORTED independently [GAP].

### 1.2 Condition record states and kinds

No condition-record status enum was found in any source (R02:49, R02:136). The proposal defines Condition Record as a snapshot of an asset condition at a point in time (DORMCARE-PROP:159, DORMCARE-PROP:164 row context at DORMCARE-PROP:159). Current condition plus historical records are stored (DORMCARE-PROP:47). History is preserved without deleting previous records (DORMCARE-PROP:47, JOINT:133).

| Kind or state | Meaning | Source |
|---|---|---|
| BASELINE (move-in set) | Condition checklist by room or space and assigned assets captured at move-in, with optional photos for important records, creating the baseline for future comparison (DORMCARE-PROP:109-112) | DORMCARE-PROP:109-112 |
| FINAL (move-out set) | Condition rows captured at move-out inspection for comparison against the baseline (DORMCARE-PROP:116, JOINT:163) | DORMCARE-PROP:116, JOINT:163 |
| AD-HOC [INFERENCE] | Condition note between tenancies or after a repair. No source names this third use. R02 proposes clarifying three uses under one name with a record-kind column (R02:140). Marked [INFERENCE], to confirm. | R02:140 |
| CURRENT [INFERENCE] | The latest snapshot per asset, derived as a view over history. No rule states whether current is a column on Property Asset or a latest-record view, and dual-write risk is flagged (R02:144). Marked [INFERENCE]. | R02:144 |

Allowed transitions: none as state changes. Condition Records are append-only snapshots, never mutated, by analogy with the no-delete rule (DORMCARE-PROP:47). A new snapshot supersedes an old one by time order, it does not update it [INFERENCE]. Baseline completeness gate is not defined in any source (R02:142, R02:441). Photo-required asset list is not defined; photos are optional for important records with no list of which assets count (DORMCARE-PROP:111, R02:142).

### 1.3 Restriction and clearance states (space availability)

DORMCARE purpose for this entity is room or space availability status sent to RENTRACK (DORMCARE-PROP:168). Scope includes maintenance-based room or space restriction and clearance (DORMCARE-PROP:180). Joint space vocabulary includes vacant, occupied, reserved if used, and maintenance-restricted spaces (JOINT:63). RENTRACK materializes restriction_state as `clear/restricted` on room and bed_space rows (DD09:19, DD09:39, DD09:43). State-machine effect is recorded as AVAILABLE to RESTRICTED (READINESS:19).

| State (wire and conceptual) | RENTRACK materialization | Meaning | Allowed next | Guard |
|---|---|---|---|---|
| AVAILABLE | `restriction_state = clear` (DD09:19) | Space may be assigned to a new tenant (JOINT:198 context, READINESS:15) | RESTRICTED | Clearance update not yet superseded. Ordering key is seq plus occurredAt per spaceRef (READINESS:17, API:25). |
| RESTRICTED | `restriction_state = restricted` plus `restricted_at` plus reason plus `last_dormcare_seq` (DD09:23) | DORMCARE has recorded a serious unresolved issue in a room or unit (JOINT:196) and sent a restriction (JOINT:197). RENTRACK prevents the space from being marked available (JOINT:198). Assignment attempts return 409 SPACE_RESTRICTED (READINESS:15, SPEC10:33). | AVAILABLE | Clearance event with strictly greater seq than stored (SPEC10:45). Clearance flips fields back with trail retained (DD09:23). RENTRACK may return the space to AVAILABLE (JOINT:200, READINESS:15, API:19). |

Rejected transitions:

- AVAILABLE -> AVAILABLE via a second restriction with seq at or below stored is rejected 409 STALE_REJECTED (READINESS:17, API:25, SPEC10:45).
- RESTRICTED -> RESTRICTED via a duplicate or older seq is rejected with the same 409 rule (READINESS:17, API:25).
- Clearance with seq equal to stored is rejected because clearance needs strictly greater seq (SPEC10:45).
- Direct PATCH of bed_space to AVAILABLE while RESTRICTED is rejected 409 because clearance is webhook-only (SPEC10:19).
- What counts as serious is undefined in all sources (R02:325, R02:554 item OQ-6). Until defined, any VERIFIED damage or open Repair may be proposed as a restriction cause only by landlord judgment [GAP].

### 1.4 Supporting vocabulary (classification, inspection, tenancy, settlement, maintenance task)

Damage classification table (single copy; proposal slides 6 and 7 are duplicates per section 0.3 DEF-3):

| Classification | Meaning | Charge consequence |
|---|---|---|
| Normal Wear | Property deterioration not automatically attributed to a tenant (DORMCARE-PROP:81, DORMCARE-PROP:96, JOINT:151) | Never chargeable [INFERENCE from not automatically attributed plus the tenant-caused-only wire guard at READINESS:15 and API:17]. |
| Existing Damage | Condition already recorded before the current tenancy (DORMCARE-PROP:82, DORMCARE-PROP:97, JOINT:152) | Excluded from move-out charges by baseline pointer [INFERENCE from the definition plus the comparison requirement at DORMCARE-PROP:116]. If no prior record can be cited, the report stays Undetermined (DORMCARE-PROP:84) [INFERENCE proposed in R02:391]. |
| Tenant-Caused Damage | May become chargeable only after landlord or authorized verification, under the rental agreement on the joint wording (DORMCARE-PROP:83, DORMCARE-PROP:98, JOINT:153) | Only classification that crosses to RENTRACK as a verified charge (READINESS:15, API:17, SPEC10:33). |
| Undetermined | Requires inspection before responsibility is recorded (DORMCARE-PROP:84, DORMCARE-PROP:99, JOINT:154) | Held, never charged until reclassified [INFERENCE from JOINT:154 plus the tenant-caused-only guard at READINESS:15]. |

Inspection states found: the RENTRACK-sent request returns inspectionId with status PENDING, and same-key retry returns 200 with duplicate true (READINESS:13, API:13). No further inspection status values were found (R02:181, R02:563 item OQ-11). Full inspection state machine beyond PENDING is [GAP].

Tenancy and settlement states (frozen per DEF-2): tenancy `active/ended/cancelled` default active (DD09:19, DD09:53). Settlement `open/settled` (DD09:111). Derived-only states never stored: bill paid or partial or unpaid or overdue from SUMs, space vacant or occupied from active count versus capacity with restriction override, tenant balance as SUM items minus SUM payments (DD09:19). Occupancy history events include assign, transfer_out, transfer_in, move_out, restrict, clear (DD09:124).

Maintenance task states: no task status values, assignee, or completion evidence were found (R02:236). Whether a task alone without a damage report can cause a Restriction was not found (R02:243). Both are [GAP].

### 1.5 Wording conflict register (ending versus settled, reserved versus cancelled)

- CON-1 Tenancy `ending` versus `ended`. READINESS:19 writes `tenancy active->ending->settled`. DD09:19 and DD09:53 store `active/ended/cancelled`. Resolution: `ending` is the trigger phase when RENTRACK detects that a tenancy is ending and sends a move-out inspection request (JOINT:188, API:31, SPEC10:21 close triggers outbox row). `ended` is the stored status after close (DD09:53). Do not add `ending` as a CHECK value without an ADR [INFERENCE as resolution proposal].
- CON-2 Tenancy `settled` versus settlement `settled`. READINESS:19 places `settled` on the tenancy arrow. DD09:111 places `open/settled` on the deposit_settlement row, and DD09:114 describes the flow where verified damage lands as a BillItem on the final bill then settles in the settlement table. Resolution: `settled` is a settlement-row status, not a tenancy status. A tenancy with status `ended` plus a settlement row with status `settled` plus a final bill constitutes the settled tenancy in ordinary language [INFERENCE as resolution proposal].
- CON-3 `reserved` versus `cancelled`. ERD08:43 and MIG11:15 use `reserved`. DD09:53 and DD09:164 rule that `cancelled` plus `closed_at` win and that `reserved` does not survive. Resolution: follow DD09:53 and DD09:164 (`active/ended/cancelled`).
- CON-4 `spaceCode` versus `spaceRef`. SPEC10:7 and SPEC10:31 use `spaceCode` as a ref type and path param. API:18, API:19, SPEC10:33, SPEC10:45, DD09:152, DD09:154, READINESS:15, and READINESS:17 use `spaceRef` on bodies, ordering, and reconcile. R07 recommends one wire name with `spaceRef` on integration surfaces and `spaceCode` only as the RENTRACK-internal bed-space label (R07:361 row H11). This document follows that recommendation [INFERENCE as adoption, sourced to R07:361].
- CON-5 Fixed versus configurable recurring threshold. See DEF-5: DORMCARE-PROP:129 fixes 3-in-6-months, JOINT:210-211 implies configurable thresholds. Resolution pending [GAP].

---

## 2. Flow 1 - Damage report lifecycle (REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED)

### 2.1 Trigger

- A tenant or landlord submits a structured damage or issue report (DORMCARE-PROP:67, JOINT:141).
- No other trigger is defined. Preventive-task findings that file a damage report are [INFERENCE, see flow 5 alternate].

### 2.2 Actors

- Reporter: tenant or landlord (DORMCARE-PROP:67).
- Verifier: landlord or authorized staff only (DORMCARE-PROP:69, JOINT:143).
- Repairer: unnamed in all sources. Repair action and cost are recorded (DORMCARE-PROP:70) but the actor role is [GAP].
- Closer: by default the landlord or authorized staff [INFERENCE from the verifier role at DORMCARE-PROP:69 plus the authorized-resolution clause at DORMCARE-PROP:71].

### 2.3 Preconditions

- The asset exists as a Property Asset row associated with a unit, bedroom, or common area (DORMCARE-PROP:47, JOINT:130-131).
- The space reference exists as a Unit or Room Reference row for the specific unit, room, or common area (DORMCARE-PROP:157, DORMCARE-PROP:68).
- The issue category exists as an Issue Category value. Reports record issue category (DORMCARE-PROP:68, JOINT:142). Free-text policy is [GAP] because free text defeats the recurring count (R02:259).
- R02 notes no PK, cardinality, or participation was found for Damage Report (R02:158), so the one-report-names-one-asset-one-space-one-category shape is [INFERENCE] (R02:158).

### 2.4 Main flow

1. Reporter files the report with unit, room or common area, asset, issue category, description, date, and optional photo evidence (DORMCARE-PROP:68, JOINT:142). System creates the report in REPORTED.
2. Landlord or authorized staff verifies the issue (DORMCARE-PROP:69, JOINT:143). System moves REPORTED -> VERIFIED and records the classification from the 4-way table (DORMCARE-PROP:86, JOINT:149-154).
3. Verified issue is assigned for repair. System moves VERIFIED -> FOR REPAIR. Repair action and cost are recorded (DORMCARE-PROP:70, JOINT:144).
4. Repair completes. System moves FOR REPAIR -> REPAIRED.
5. Case is closed only after repair or an authorized resolution (DORMCARE-PROP:71, JOINT:145). System moves REPAIRED -> CLOSED.

### 2.5 Alternate and error flows

- ALT-1a Undetermined at verification. Classification is Undetermined, which requires inspection before responsibility is recorded (DORMCARE-PROP:84, JOINT:154). Report stays VERIFIED with classification Undetermined and spawns an Inspection [INFERENCE, because no inspection-SLA or auto-escalation was found (R02:165)]. No charge may be raised from this branch because only tenant-caused crosses (READINESS:15).
- ALT-1b Normal Wear at verification. Classification is Normal Wear, deterioration not automatically attributed to a tenant (DORMCARE-PROP:81, JOINT:151). Report may still proceed to FOR REPAIR for landlord-funded repair but never to a verified charge [INFERENCE from the tenant-caused-only guard at READINESS:15].
- ALT-1c Authorized resolution without repair. The case is closed without a Repair row under the or-an-authorized-resolution clause (DORMCARE-PROP:71, JOINT:145). Allowed transitions are VERIFIED -> CLOSED or FOR REPAIR -> CLOSED on this branch. Resolution vocabulary is not defined (R02:204) so the resolution kind value is [GAP].
- ALT-1d Existing Damage at verification. Classification is Existing Damage, condition already recorded before the current tenancy (DORMCARE-PROP:82, JOINT:152). Report must cite the prior Condition Record that proves pre-existence. If it cannot cite one, it stays Undetermined per section 1.4 [INFERENCE proposed in R02:391]. Baseline-missing behavior is [GAP] because no baseline-completeness gate was found (R02:142).
- ERR-1a Duplicate filing. Tenant plus landlord both file one incident. No dedup or supersede rule was found (R02:166). Both reports enter REPORTED independently until a dedup rule is defined [GAP]. Risk: duplicates inflate the recurring-maintenance count in flow 4 (R02:166).
- ERR-1b Unverified closure attempt. Direct REPORTED -> CLOSED without verification or authorized resolution is rejected [INFERENCE from DORMCARE-PROP:69 plus DORMCARE-PROP:71].
- ERR-1c CLOSED without Repair and without cited resolution is rejected [INFERENCE from DORMCARE-PROP:71].

### 2.6 Postconditions

- Success: one Damage Report in CLOSED with a terminal classification, plus either a Repair row with action and cost (DORMCARE-PROP:70) or a cited authorized resolution (DORMCARE-PROP:71).
- History preserved without deleting previous records (DORMCARE-PROP:47, JOINT:133). No hard delete on the report or its repair rows [INFERENCE from the no-delete rule].
- Downstream: a CLOSED or REPAIRED tenant-caused report with a recorded cost may feed flow 6 (verified charge) only after the authorization gate in section 7. Only tenant-caused crosses (READINESS:15, API:17).

### 2.7 States

- Covered by section 1.1. Frozen linear order REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (JOINT:139), with the two authorized-resolution shortcuts in ALT-1c.

### 2.8 Mermaid diagram to produce

```mermaid
stateDiagram-v2
  [*] --> REPORTED: tenant or landlord submits structured report
  REPORTED --> VERIFIED: landlord or authorized staff verifies
  VERIFIED --> FOR_REPAIR: assign for repair
  FOR_REPAIR --> REPAIRED: record repair action and cost
  REPAIRED --> CLOSED: close after repair
  VERIFIED --> CLOSED: authorized resolution without repair
  FOR_REPAIR --> CLOSED: authorized resolution without repair
  VERIFIED --> VERIFIED: classify Undetermined, hold for inspection
```

Notes for the renderer: state labels REPORTED, VERIFIED, FOR REPAIR, REPAIRED, CLOSED match JOINT:139. The two diagonal CLOSED arrows implement the or-an-authorized-resolution clause (DORMCARE-PROP:71). The self-loop on VERIFIED implements Undetermined requires inspection (DORMCARE-PROP:84).

---

## 3. Flow 2 - Condition record flow (move-in baseline, periodic inspections, move-out comparison)

### 3.1 Trigger

- Move-in baseline: a new tenancy starts. RENTRACK tenancy carries move-in date, expected move-out date, rental rate, deposit, and occupancy status (JOINT:60). No move-in cross-boundary trigger was found; only move-out has a defined trigger (JOINT:188, API:31, R02:187, R02:432). Move-in trigger is [GAP] with candidates including a tenancy-started event or a move-in inspection request reusing the same endpoint with a kind flag (R02:432, R02:558 item OQ-7).
- Periodic inspection: landlord schedule or tenant request [GAP, no source defines a periodic-inspection trigger].
- Move-out comparison: RENTRACK detects that a tenancy is ending and sends a move-out inspection request to DORMCARE (JOINT:188, API:31).

### 3.2 Actors

- RENTRACK as tenancy owner: owns tenancy lifecycle and dates, tenant identity, and space availability flag (R02:422, grounded in JOINT:59-66 and READINESS:35).
- DORMCARE inspector: landlord or maintenance administrator per the system focus table (JOINT:23-26), performing the move-in checklist and the move-out comparison (DORMCARE-PROP:109-117, JOINT:158-164).
- Tenant: occupant whose tenancy bounds the baseline period. The database can identify which tenants occupied a room or bed space during the relevant period instead of relying only on current occupants (DORMCARE-PROP:119, JOINT:158).

### 3.3 Preconditions

- Tenancy row exists with move-in and expected move-out dates (JOINT:60) and a scalar tenancyId such as TEN-1205-03 (API:7).
- Assets are registered per space with room-specific and shared coverage (DORMCARE-PROP:47, JOINT:130).
- For move-out: a move-in baseline set already exists for the same tenancy and space. Without it, Existing Damage versus Tenant-Caused Damage cannot be distinguished because Existing Damage is defined as condition already recorded before the current tenancy (DORMCARE-PROP:82, JOINT:152). Baseline linkage columns are [GAP]: each Condition Record and Inspection should carry the scalar tenancyId per Reading A (R02:439, grounded in the D5 recommendation at R02:367), with column names and baseline flag still to be defined in D1 and D7 (R02:439).

### 3.4 Main flow

1. Move-in baseline capture. DORMCARE creates one Inspection row of kind move-in for the tenancy plus space ref [INFERENCE on row shape, because Inspection is defined as a move-in or move-out record (DORMCARE-PROP:161)]. Inspector completes the condition checklist by room or space and assigned assets (DORMCARE-PROP:110), capturing many Condition Record rows one per room or space plus assigned asset (DORMCARE-PROP:110, R02:438). Optional photos are taken for important condition records (DORMCARE-PROP:111). The set becomes the baseline for future comparison (DORMCARE-PROP:112).
2. Pre-move-in damages as existing-damage entries. Any damage observed before the tenant occupies the space is recorded as Condition Record baseline rows pointing at the prior state, and any Damage Report filed for the same observation is classified Existing Damage citing those rows [INFERENCE as the Reading A implementation, grounded in DORMCARE-PROP:82 plus R02:389-393]. This is the prof-requested pre-move-in integration: the move-in condition baseline (existing damage) is captured by DORMCARE on the asset or space at tenancy start, linked to the tenancy reference (R02:367).
3. Active-tenancy inspections [GAP on cadence]. Any ad-hoc Condition Records append to history without altering the baseline set [INFERENCE from the no-delete rule at DORMCARE-PROP:47].
4. Move-out request. RENTRACK sends POST /v1/inspection-requests with tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, and idempotencyKey, receiving inspectionId with status PENDING (READINESS:13, API:13). Same-key retry returns 200 with duplicate true and no second inspection (READINESS:13).
5. Move-out comparison. DORMCARE retrieves the relevant unit, room, or space reference and performs the condition comparison (JOINT:189): one move-out Inspection row linked to the same tenancyId plus many final Condition Record rows, compared against the step 1 baseline set (R02:460). Shared-room attribution uses occupant-period identification, not current occupants only (DORMCARE-PROP:119).
6. Classification and decision. Normal Wear stays non-chargeable, Existing Damage is excluded by baseline pointer, Tenant-Caused becomes chargeable only after verification, Undetermined is held for inspection (DORMCARE-PROP:81-84, JOINT:151-154, R02:462). No-charge path still closes the Inspection and records final Condition Records [INFERENCE]. Charge path continues to flow 6.

### 3.5 Alternate and error flows

- ALT-2a No baseline found. Move-out comparison has no move-in rows. Existing Damage is unverifiable. Report must stay Undetermined rather than defaulting to Tenant-Caused [INFERENCE proposed in R02:391]. Baseline-completeness gate is [GAP] (R02:142, R02:441).
- ALT-2b No charge outcome. Comparison finds only Normal Wear or Existing Damage. Inspection closes, final Condition Records persist, no verified charge is sent [INFERENCE, because verified charges are sent if applicable (DORMCARE-PROP:117, JOINT:164)].
- ALT-2c Shared-space ambiguity. A common-area asset such as a living-room refrigerator or shared sink has no single tenancy. The proposal requires occupant-period identification (DORMCARE-PROP:119) but no occupant-period table is named in the entity list (DORMCARE-PROP:154-170, R02:100). Attribution method is [GAP].
- ERR-2a Move-in trigger never arrives. DORMCARE never learns the tenancy started because no move-in trigger is defined (R02:432). Baseline is skipped and ALT-2a follows. Mitigation is the OQ-7 decision (R02:558).
- ERR-2b Wrong-baseline comparison. Condition Records without tenancy-period refs compare against the prior tenant baseline [INFERENCE as risk, because tenancy linkage was not found (R02:189)]. Mitigation is storing the scalar tenancyId on every Condition Record and Inspection (R02:389, R02:439).
- ERR-2c Photo dispute. A disputed condition has no photo because photos are optional with no important-asset list (DORMCARE-PROP:111, R02:142). Resolution is the OQ-5 completeness bar [GAP] (R02:554 item OQ-5).

### 3.6 Postconditions

- Success with charge: a move-out Inspection linked to the tenancyId, a final Condition Record set, a comparison result excluding pre-existing items, and one Verified Charge event (flow 6) carrying inspectionId and tenancyId (READINESS:15, API:17).
- Success without charge: a closed Inspection plus final Condition Records and no wire event [INFERENCE].
- Baseline rows and final rows persist as history. Repair and maintenance history is maintained without deleting previous records (DORMCARE-PROP:47, JOINT:133). RENTRACK preserves historical occupancy, billing, condition, and repair records per the automation list (JOINT:213).

### 3.7 States

- Inspection: PENDING on creation via the RENTRACK request (READINESS:13). Terminal inspection states are [GAP] beyond PENDING (R02:181).
- Condition Records: no status transitions; kinds BASELINE, FINAL, AD-HOC per section 1.2.
- Damage Reports touched by the comparison follow flow 1 states (JOINT:139).

### 3.8 Mermaid diagram to produce

```mermaid
flowchart TD
  A[Tenancy created in RENTRACK with move-in and expected move-out dates] --> B[Move-in Inspection opened in DORMCARE]
  B --> C[Capture Condition Records per room-space plus asset with optional photos]
  C --> D[Baseline set linked to tenancyId]
  D --> E[Pre-move-in damages recorded as Existing Damage citing baseline rows]
  E --> F[Active tenancy: ad-hoc Condition Records append only]
  F --> G[RENTRACK detects tenancy ending, sends move-out inspection request]
  G --> H[Move-out Inspection opened, final Condition Records captured]
  H --> I[Compare baseline set versus final set]
  I --> J{Chargeable Tenant-Caused damage verified}
  J -->|yes| K[Emit Verified Charge to RENTRACK]
  J -->|no| L[Close Inspection with no charge]
```

Step labels trace to DORMCARE-PROP:109-117, JOINT:158-164, JOINT:188-192, READINESS:13, READINESS:15.

---

## 4. Flow 3 - Repair and work-order flow (corrective)

### 4.1 Trigger

- A Damage Report reaches VERIFIED or FOR REPAIR in flow 1. Repair action and cost are recorded (DORMCARE-PROP:70, JOINT:144).
- Preventive-task findings that discover damage may also trigger this flow [INFERENCE, because the sources do not separate the Task-versus-Repair accounting (R02:566 item OQ-14)].

### 4.2 Actors

- Landlord or maintenance administrator as the DORMCARE-side owner (JOINT:23-26).
- Repair actor is unnamed in all sources [GAP] (R02:201 notes no repair status values, cost currency, partial-repair handling, or rework linkage found).
- Verifier for cost: landlord verifies any chargeable damage at move-out (JOINT:190) and repair cost feeds verification [INFERENCE from DORMCARE-PROP:70 plus JOINT:190].

### 4.3 Preconditions

- One Damage Report in VERIFIED with a classification set (DORMCARE-PROP:69 plus DORMCARE-PROP:86).
- The asset and space refs exist (DORMCARE-PROP:47, DORMCARE-PROP:157).
- History must remain append-only. Repair and maintenance history is kept without deleting previous records (DORMCARE-PROP:47, JOINT:133).

### 4.4 Main flow

1. Repair is authorized from the VERIFIED report. System moves the report VERIFIED -> FOR REPAIR (JOINT:139).
2. Repair is performed. Action text, cost, actor, and date are recorded on a Repair row for the damage report. Repair is defined as repair action and cost for a damage report (DORMCARE-PROP:162). Column detail beyond action and cost is [INFERENCE] (R02:201).
3. System moves the report FOR REPAIR -> REPAIRED.
4. Repair History is updated. Repair History is the complete log of all past repairs per asset (DORMCARE-PROP:169). Whether History is a base table fed by dual writes or a view over Repair plus Task completions is undecided (R02:338). This document treats the History write as either a same-tx insert or an automatic view refresh [INFERENCE, pending the OQ-13 decision at R02:564].
5. Report moves REPAIRED -> CLOSED after repair (DORMCARE-PROP:71).

### 4.5 Alternate and error flows

- ALT-3a Authorized resolution without repair. Closure cites an authorized resolution instead of a Repair row (DORMCARE-PROP:71, JOINT:145). Resolution vocabulary is [GAP] (R02:204).
- ALT-3b Repeat visits. One report needs many Repairs. Cardinality one-report-to-many-repairs is [INFERENCE] (R02:201). Each visit appends a Repair row; the report stays FOR REPAIR until the final visit [INFERENCE].
- ALT-3c Repair reveals a restrictable condition. If the issue is serious and unresolved, DORMCARE raises a restriction in parallel via flow 7 (JOINT:196-197). Whether a Repair alone without a Damage Report can restrict is [GAP] because serious is undefined (R02:325).
- ERR-3a Cost divergence. Cost recorded on Repair versus amount on Verified Charge can disagree because no rule states which is source and which is copy (R02:206). Until defined, the Verified Charge amount is the money truth on the RENTRACK side because DORMCARE wins condition truth and RENTRACK wins posted-money truth (READINESS:35). Reconciliation of the two values is [GAP].
- ERR-3b Currency and units. RENTRACK side is integer centavos with PHP currency (READINESS:15, API:17). No DORMCARE-side cost type was found (R02:208, R02:425). Until frozen, DORMCARE must record integer centavos in PHP to avoid breaking the SUM-allocations-equals-charge-total invariant [INFERENCE as proposal, grounded in READINESS:15 plus the invariant context at R02:208].
- ERR-3c Closure bypass. CLOSED without a Repair row and without cited approval evidence is rejected [INFERENCE from DORMCARE-PROP:71]. Approval-evidence requirement is [GAP] (R02:207).
- ERR-3d Double counting with preventive work. A preventive task that finds damage may file a Damage Report plus a Repair, logging the same physical work in three places with three costs (R02:241). Prevention rule is [GAP] pending the Task-versus-Repair line (R02:238, R02:566 item OQ-14).

### 4.6 Postconditions

- Success: one or more Repair rows for the report, one Repair History entry set per asset (DORMCARE-PROP:169), and the report in REPAIRED or CLOSED (JOINT:139, DORMCARE-PROP:71).
- Restriction truth updated if flow 7 was entered (JOINT:196-199).
- Charge path armed: a repaired tenant-caused report with a recorded cost is eligible for flow 6 verification (JOINT:190-191).

### 4.7 States

- Damage Report states per section 1.1.
- Repair row has no status vocabulary in any source [GAP] (R02:201). Track repair state through the parent report state until a Repair status enum is defined.

### 4.8 Mermaid diagram to produce

```mermaid
flowchart TD
  A[Damage Report VERIFIED with classification] --> B[Authorize repair, move to FOR REPAIR]
  B --> C[Perform repair, record action and cost]
  C --> D[Append Repair History per asset]
  D --> E[Move report to REPAIRED]
  E --> F[Close report after repair]
  B --> G[Authorized resolution without repair, close directly]
  C --> H[Serious unresolved issue, raise Restriction in parallel]
```

---

## 5. Flow 4 - Recurring-maintenance detection (3-plus reports, same asset plus category, 6 months)

### 5.1 Trigger

- Database rule evaluation over Damage Reports. The system identifies repeated problems using simple database rules, not artificial intelligence (DORMCARE-PROP:127, JOINT:168 phrasing as simple database rules rather than AI).
- Evaluation cadence is not defined in any source [GAP]. Candidate cadences are on-report-insert or nightly batch [INFERENCE as options, to be decided].

### 5.2 Actors

- System as detector: applies the rule and flags the asset for landlord review (DORMCARE-PROP:129, JOINT:168).
- Landlord as decider: decides whether to replace an asset rather than keep repairing it (DORMCARE-PROP:137).
- Reporter discipline matters: reporters file with a keyable category because the rule needs one (R02:257). No category governance was found [GAP] (R02:260-261).

### 5.3 Preconditions

- Rule definition: same asset and issue category reported 3 or more times within 6 months (DORMCARE-PROP:129, JOINT:168).
- Reports carry asset plus category plus date. Report fields include unit, room or common area, asset, issue category, description, date, optional photo (DORMCARE-PROP:68, JOINT:142).
- Issue Category exists as a lookup. Category answers what kind of problem while Classification answers whose responsibility (R02:256, grounded in DORMCARE-PROP:165 versus DORMCARE-PROP:166). One lookup table per value set is required, never a catch-all (R02:256 citing the dictionary rule).
- Asset identity is stable across tenancies, otherwise history breaks and the count splits [INFERENCE as risk at R02:121]. Per-space asset uniqueness rule is [GAP] (R02:123).

### 5.4 Main flow

1. System counts reports grouped by asset plus issue category over a rolling 6-month window. Rule threshold is count at or above 3 (DORMCARE-PROP:129).
2. On reaching 3, system flags the asset for landlord review (DORMCARE-PROP:129, JOINT:168).
3. Landlord reviews examples such as repeated clogged sink reports, recurring air-conditioner malfunction, repeated electrical outlet issues, or repeated door-lock or cabinet damage (DORMCARE-PROP:131-134, JOINT:170-173).
4. Landlord decides replace versus keep repairing. The rule exists to support this replace-versus-repair decision (DORMCARE-PROP:137, R02:118).

### 5.5 Alternate and error flows

- ALT-4a Below threshold. Count is 1 or 2 in the window. No flag. Count persists for future evaluation [INFERENCE].
- ALT-4b Configurable threshold variant. Joint automation calls thresholds configurable (JOINT:211, cited at R02:261). If adopted, the same flow runs with a per-category threshold replacing the fixed 3. Fixed-versus-configurable is [GAP] per DEF-5.
- ERR-4a Free-text drift. Reporters type plumbing versus pipe versus sink clog for the same failure. The flag never fires because the category key differs (R02:259). Mitigation is a frozen category list with no free text [INFERENCE as proposal].
- ERR-4b Asset-category mismatch. An electrical category applied to a bed asset suggests misclassification. No validation matrix was found (R02:260). Flag as suspect rather than counting it [GAP on handling].
- ERR-4c Duplicate inflation. Duplicate reports for one incident inflate the count (R02:166). Dedup rule is [GAP].
- ERR-4d Duplicate assets. Two rows for one physical AC split the count and hide the replace signal (R02:123). Per-space uniqueness rule is [GAP].
- ERR-4e Window-boundary off-by-one. Exact 6-month boundary semantics are undefined [GAP]. Until defined, use a rolling 183-day window with report date inclusive [INFERENCE as proposal].

### 5.6 Postconditions

- Success: one flag per asset plus category reaching threshold, visible for landlord review (DORMCARE-PROP:129).
- Decision recorded: replace or keep repairing, with the decision and date appended to history [INFERENCE, because history is append-only at DORMCARE-PROP:47 and no decision-log shape was found].
- No automatic work order is created by this flow in any source. Auto-creation is [GAP]; the flag is review-only (DORMCARE-PROP:129).

### 5.7 States

- No dedicated detection states were found. Track detection state through the underlying Damage Report states in section 1.1 plus a derived flag asset-flagged versus asset-clear [INFERENCE as minimal derived vocabulary].

### 5.8 Mermaid diagram to produce

```mermaid
flowchart TD
  A[Damage Report filed with asset plus category plus date] --> B[Count reports for same asset plus category in rolling 6 months]
  B --> C{Count at or above 3}
  C -->|no| D[No flag, count persists]
  C -->|yes| E[Flag asset for landlord review]
  E --> F[Landlord reviews repeat examples]
  F --> G{Replace versus keep repairing}
  G -->|replace| H[Record replace decision, schedule corrective work]
  G -->|repair| I[Continue repair flow per report]
```

Threshold and examples trace to DORMCARE-PROP:129-137 and JOINT:168-173.

---

## 6. Flow 5 - Preventive maintenance scheduling

### 6.1 Trigger

- A recurring maintenance schedule exists for a landlord-managed asset. Schedules are configured for landlord-managed assets (DORMCARE-PROP:145, JOINT:177).
- Time arrival: the schedule due date arrives and the system auto-generates the upcoming task (DORMCARE-PROP:146, JOINT:178). Generation is also listed as automation item 16 (JOINT:210).

### 6.2 Actors

- Landlord or maintenance administrator: configures schedules (DORMCARE-PROP:145) and receives overdue attention flags (DORMCARE-PROP:147).
- System as generator: auto-generates upcoming maintenance tasks (DORMCARE-PROP:146).
- Task performer is unnamed [GAP, parallel to the repair-actor gap at R02:201].

### 6.3 Preconditions

- One Maintenance Schedule row per asset plus cadence, with frequency, next-due, and active flag [INFERENCE on columns, because no columns were found (R02:221)].
- The asset is landlord-managed and associated with its space (DORMCARE-PROP:47, DORMCARE-PROP:145).
- Schedule-versus-Task separation holds: Schedule is the cadence, Task is the occurrence. Do not collapse into one table because overdue and next-due features require the pair (DORMCARE-PROP:147-148, R02:223).

### 6.4 Main flow

1. Landlord configures the recurring schedule for the asset (DORMCARE-PROP:145, JOINT:177).
2. System generates the upcoming task automatically as the due date approaches (DORMCARE-PROP:146, JOINT:178). Task is defined as the auto-generated occurrence of a schedule (DORMCARE-PROP:164).
3. Task is performed and completion is recorded with next-due computation. Completed maintenance records and next-due dates are kept (DORMCARE-PROP:148, JOINT:180).
4. Overdue tasks are marked for landlord attention (DORMCARE-PROP:147, JOINT:179).

### 6.5 Alternate and error flows

- ALT-5a Task finds damage. The performer discovers tenant-caused or wear damage during preventive work. File a Damage Report in REPORTED and continue in flow 1 [INFERENCE, because no Task-to-Report promotion rule was found and double counting is flagged as a risk (R02:241)].
- ALT-5b Schedule edit mid-cycle. Frequency changes with open tasks. No defined behavior was found (R02:228). Freeze handling as [GAP]: either regenerate open tasks or leave them with the old cadence, decided by ADR.
- ERR-5a Next-due skew. No rule states whether next-due advances on completion date or on schedule date. Late completion will compress or drift the cadence (R02:226). Rule is [GAP].
- ERR-5b Overdue definition missing. How many days past due counts as overdue is undefined (R02:227). Threshold is [GAP].
- ERR-5c Overdue blocking occupancy. Whether an overdue task alone without a damage report can trigger a space restriction was not found (R02:243, R02:227). Until defined, tasks alone do not restrict; only a serious unresolved issue restricts via flow 7 (JOINT:196) [INFERENCE as safe default].
- ERR-5d Orphan tasks. Schedule deleted or asset retired with open tasks. No cascade or cancel rule was found (R02:242). Handling is [GAP].
- ERR-5e Double counting. The same physical work logs as a Task completion plus a Damage Report plus a Repair with three costs (R02:241). Prevention requires drawing the Task-versus-Repair line: Task is preventive and schedule-born, Repair is corrective and report-born (R02:238). Unified completion logging in Repair History as the single append-only log with Task and Repair as the two source kinds is the recommended option (R02:239). Decision is [GAP] pending OQ-14 (R02:566).

### 6.6 Postconditions

- Success: one completed Task row per occurrence, next-due advanced, overdue flags cleared, completed records retained (DORMCARE-PROP:148).
- History preserved without deletion (DORMCARE-PROP:47).
- No wire event to RENTRACK on this flow alone. RENTRACK is touched only if flow 7 restriction is entered (JOINT:196-200).

### 6.7 States

- Schedule active versus inactive [INFERENCE on flag, because no active flag was found but scheduling presumes one (R02:221)].
- Task pending versus completed versus overdue [INFERENCE, because no task status values were found (R02:236)]. Overdue is defined by the marking rule (DORMCARE-PROP:147) with threshold [GAP] per ERR-5b.

### 6.8 Mermaid diagram to produce

```mermaid
flowchart TD
  A[Configure recurring schedule per landlord-managed asset] --> B[Due date approaches, system auto-generates task]
  B --> C[Perform task, record completion and next-due date]
  C --> D{Task overdue}
  D -->|no| E[Retain completed record, await next cycle]
  D -->|yes| F[Mark overdue for landlord attention]
  F --> C
  C --> G{Damage found during task}
  G -->|yes| H[File Damage Report, enter Flow 1]
  G -->|no| E
```

---

## 7. Flow 6 - Verified charge flow with authorization gate

### 7.1 Trigger

- Move-out comparison in flow 2 concludes that Tenant-Caused Damage is verified, or any verified tenant-caused repair cost becomes chargeable. The landlord verifies any chargeable damage (JOINT:190). Verified damage charge, if applicable, is sent to RENTRACK (DORMCARE-PROP:117, JOINT:164).
- Scope includes verified damage-charge integration with RENTRACK (DORMCARE-PROP:179) and transfer of verified damage charges as automation item 19 (JOINT:213 context at JOINT:209-213, item 19 at JOINT:212-213 numbering per JOINT:204-213).

### 7.2 Actors

- Verifier: landlord or authorized staff. Verification identity is carried as verifiedBy (READINESS:15, API:17) and verification is required before Tenant-Caused Damage becomes chargeable (DORMCARE-PROP:83, JOINT:153).
- DORMCARE as sender: sends the verified charge and reference back to RENTRACK (JOINT:191, READINESS:15).
- RENTRACK as poster: adds the approved charge to the tenant final billing statement and records the settlement (JOINT:192, API:31, DD09:114).

### 7.3 Preconditions

- One move-out Inspection linked to the tenancyId with a completed baseline-versus-final comparison (JOINT:189, R02:460).
- At least one Damage Report classified Tenant-Caused Damage after verification (DORMCARE-PROP:83, JOINT:153).
- A recorded Repair cost exists where the charge is cost-based (DORMCARE-PROP:70) [INFERENCE as precondition, because whether Tenant-Caused requires a Repair cost row is undecided (R02:564 item OQ-12)].
- RENTRACK tenancy exists and is ending. Unknown tenancy returns 404 (SPEC10:33).
- Contract guards are configured: HMAC-SHA256 over timestamp plus nonce plus body with 5-minute skew reject, per-service secret, and scopes (READINESS:17, API:23, SPEC10:11). Scope for this endpoint is dormcare:charges:write (READINESS:17, SPEC10:33, R07:262 row).

### 7.4 Main flow

1. Authorization gate. Landlord verifies the chargeable damage (JOINT:190) and sets classification Tenant-Caused Damage (DORMCARE-PROP:83). Only tenant-caused crosses the wire (READINESS:15, API:17, SPEC10:33). Non-tenant-caused values are rejected at the gate and never sent [INFERENCE from the tenant-caused-only rule].
2. DORMCARE posts POST /v1/verified-charges with inspectionId, tenancyId, amountCentavos at or above 0, currency PHP, classification tenant-caused only, verifiedBy, verifiedAt, evidenceIds, eventId, seq, occurredAt, and key (READINESS:15, API:17, SPEC10:33). EventId is uuid, seq at or above 1 auto-increments per spaceRef, occurredAt is now on emit (R07:272-273, grounded in READINESS:23).
3. RENTRACK ingests in one transaction: HMAC plus scope check before insert, then bill item plus balance plus audit_log insert, or full ROLLBACK on validation fail (READINESS:17, API:26, DD09:146 coupling rule). Verified damage lands as a BillItem of kind damage on the final bill with source_event_id, then settles in the settlement table (DD09:114). Bill item key uses `damage:<inspectionId>` (DD09:168 item OQ6).
4. RENTRACK returns 201 with an InboxAck. The approved charge appears on the tenant final statement (JOINT:192). Demo emits one verified charge such as TEN-1205-03 75000c missing asset pre-staged and emitted on cue (READINESS:23).

### 7.5 Alternate and error flows

- ALT-6a No charge outcome. Comparison yields only Normal Wear or Existing Damage. No POST is sent and the Inspection closes [INFERENCE from if applicable at DORMCARE-PROP:117].
- ALT-6b Zero-amount informational verification. Amount is 0. READINESS:15 allows amountCentavos at or above 0 while SPEC10:33 rejects amount at or below 0 with 422 (R07:314 item ST-14, R07:384 row N10). Policy is [GAP]: either post a zero Bill Item or suppress the event. Do not freeze until N10 is resolved.
- ERR-6a Classification guard. Charge classified anything other than tenant-caused returns 422 (SPEC10:33). RENTRACK must enforce this in YAML plus Zod plus ingest validation by analogy with the guard description (R02:279). Test ST-12 covers this with a 422 expectation (R07:312).
- ERR-6b Unknown tenancy. Charge with unknown tenancyId returns 404 (SPEC10:33). Test ST-13 covers it (R07:313).
- ERR-6c Amount guard. Amount at or below 0 returns 422 on the SPEC10 reading (SPEC10:33). See ALT-6b conflict.
- ERR-6d Stale charge. Older verifiedAt for the same inspectionId returns 409 STALE_REJECTED (READINESS:15). Ordering for charges is per inspectionId by verifiedAt, which is the stated exception to the per-spaceRef seq rule because charges carry no spaceRef field (R07:264 ordering cell, R07:383 row N7).
- ERR-6e Replay. Same eventId retried returns 200 DUPLICATE_IGNORED with the original resultId and no second Bill Item (READINESS:17, API:24, SPEC10:37). Inbox event_id PK is the dedup proof (READINESS:35). Test ST-02 covers replay with bill unchanged (R07:302).
- ERR-6f Key reuse with different body returns 422 KEY_REUSE (SPEC10:45). Test ST-08 covers it (R07:308).
- ERR-6g Auth failures. Timestamp beyond 300 seconds, reused nonce, or bad signature return 401 with granular codes TIMESTAMP_SKEW, REPLAY_DETECTED, SIGNATURE_INVALID, plus scope denial 403 SCOPE_DENIED (R07:307 item ST-07, grounded in SPEC10:37 and the security authority). Each failure is audited as service.auth_failure [INFERENCE from R07:307].
- ERR-6h Evidence dangling. EvidenceIds cross the wire (READINESS:15, API:17) but no evidence store or URL scheme was found (R02:303). RENTRACK stores the refs for audit but cannot fetch without a scheme [INFERENCE as limitation]. Registry definition is [GAP] (R02:562 item OQ-10).
- ERR-6i Line-item granularity. Whether Verified Charge needs line-item detail per damaged asset or one total per inspection is undecided (R02:302). The RENTRACK append is one Bill Item per charge event (READINESS:15, API:17), which favors one total per event. Per-asset transparency needs charge-line children [GAP] (R02:302, R02:568 item OQ-17).
- ERR-6j Void or refund path. No void or refund path was found (R02:295). Corrections follow the RENTRACK reversals-only rule by analogy (SPEC10:45) [INFERENCE]. Path is [GAP].

### 7.6 Postconditions

- Success: exactly one Bill Item of kind damage on the ending tenancy final statement per charge event (READINESS:15, DD09:71 sample damage line, DD09:114), one audit row in the same transaction (READINESS:17), one inbox row with status processed (DD09:152), and one settlement Folge-row recording the application (DD09:114, DD09:116 sample apply 1500.00 against final damage bill).
- RENTRACK adds the approved charge to the final billing statement and records the settlement (JOINT:192).
- Failed ingests write an inbox refusal or dedup record with zero domain writes. Inbox row is the written refusal or dedup record (DD09:160 item R6).

### 7.7 States

- Damage Report must be VERIFIED or beyond with classification Tenant-Caused Damage (section 1.4 plus READINESS:15).
- Inspection is the cited comparison context via inspectionId (READINESS:15).
- RENTRACK Bill Item and settlement rows follow RENTRACK states: bill kind regular or final (DD09:67), bill_item kind rent or utility or damage or adjustment (DD09:71), settlement status open or settled (DD09:111). Verified DORMCARE damage bypasses the utility_charge table and appends as damage items directly (DD09:73).

### 7.8 Mermaid diagram to produce

```mermaid
flowchart TD
  A[Move-out comparison complete] --> B{Classification Tenant-Caused and landlord verified}
  B -->|no| C[No charge: close Inspection]
  B -->|yes| D[Authorization gate passes: tenant-caused only]
  D --> E[POST verified-charges with inspectionId plus tenancyId plus amount plus evidenceIds plus eventId]
  E --> F{HMAC plus scope plus tenancy plus classification plus amount checks}
  F -->|pass| G[One-tx append: BillItem damage plus audit plus settlement]
  G --> H[Return 201, charge on final statement]
  F -->|unknown tenancy| I[Return 404]
  F -->|non-chargeable class or bad amount| J[Return 422]
  F -->|stale verifiedAt| K[Return 409 STALE_REJECTED]
  F -->|replay eventId| L[Return 200 DUPLICATE_IGNORED, bill unchanged]
```

---

## 8. Flow 7 - Restriction and clearance flow (maintenance-based availability)

### 8.1 Trigger

- Restriction: DORMCARE records a serious unresolved issue in a room or unit (JOINT:196).
- Clearance: repair completes and DORMCARE sends a clearance update after repair and clearance (JOINT:199, READINESS:15).
- No other trigger is defined. Whether an overdue preventive task alone can trigger restriction was not found (R02:243) and is [GAP].

### 8.2 Actors

- DORMCARE as condition truth: asserts whether a space is safe to occupy. DORMCARE wins condition truth, RENTRACK wins posted-money truth (READINESS:35).
- RENTRACK as availability enforcer: flips its own space status on ingest in one transaction with audit (R02:319, grounded in READINESS:17). Prevents the affected rental space from being marked available for a new tenant (JOINT:198).
- Landlord as repair closer: completes repair and authorizes clearance [INFERENCE from JOINT:199 plus the landlord verification role at DORMCARE-PROP:69].

### 8.3 Preconditions

- The spaceRef exists on both sides as the same scalar triple. Request side uses unitCode, roomCode, spaceCode (API:13). Restriction side uses spaceRef triple (READINESS:15, API:18). Exact spaceRef encoding beyond the name is [GAP] except that it must encode the grain because room-grain restriction blocks all bed spaces in that room while bed-grain blocks one (R02:326).
- RENTRACK tracks restriction_state on room and bed_space with last_dormcare_seq (DD09:39, DD09:43, DD09:23).
- Ordering store exists: space_seq holds last_seq monotonic plus last_occurred_at per space_ref (DD09:154). Stub auto-increments seq per spaceRef and live must match (READINESS:23, R02:324).
- Scope is rentrack:restriction:write on both restriction and clearance endpoints (READINESS:17, SPEC10:33, R07:262 rows).

### 8.4 Main flow

1. DORMCARE records the serious issue and posts POST /v1/space-restrictions with spaceRef, reason, eventId, seq, occurredAt (READINESS:15, API:18). Sender generates eventId as uuid with auto-increment seq per spaceRef and occurredAt now (READINESS:23, R07:272).
2. RENTRACK ingests in one transaction: HMAC plus scope plus seq checks, then status flip to RESTRICTED plus history plus audit, or full ROLLBACK (READINESS:17, DD09:23, DD09:146). Ingest sets restriction_state to restricted plus restricted_at plus reason plus last_dormcare_seq plus history plus audit in one transaction (DD09:23).
3. RENTRACK blocks assignment. Subsequent assign to the restricted space returns 409 SPACE_RESTRICTED (READINESS:15, SPEC10:33). Capacity plus restriction are enforced in the booking transaction outside the EXCLUDE constraint (DD09:53).
4. Repair completes. DORMCARE posts POST /v1/space-clearances with spaceRef, eventId, seq, occurredAt (READINESS:15, API:19). Clearance needs strictly greater seq than stored (SPEC10:45).
5. RENTRACK returns the space to AVAILABLE with 201 (READINESS:15, API:19, JOINT:200). Clearance flips fields back with the trail retained (DD09:23). Occupancy history records restrict and clear events with space snapshots (DD09:124, DD09:128).

### 8.5 Alternate and error flows

- ALT-7a Room-grain versus bed-grain. Room-grain restriction blocks all bed spaces in that room. Bed-grain blocks one [INFERENCE as semantics at R02:326]. Grain must be encoded in spaceRef [GAP].
- ALT-7b Reconcile recovery. Clearance is lost on the wire. Reconcile is the net: pre-assignment status pull plus nightly compare of RESTRICTED and recently-cleared refs on last_seq and last_occurred_at, higher seq wins, with audit row and dashboard alert (READINESS:35, API:27). Pre-assignment check flips RESTRICTED plus audit and blocks when DORMCARE reports restricted but local is available (READINESS:35).
- ERR-7a Stale or duplicate restriction. Incoming seq at or below stored or older occurredAt returns 409 STALE_REJECTED with storedSeq and storedAt and no writes (READINESS:17, API:25, SPEC10:37, SPEC10:45). Test ST-03 covers stale seq (R07:303).
- ERR-7b Equal-seq clearance. Clearance with seq equal to last_seq returns 409 because clearance needs strictly greater seq (SPEC10:45). Test ST-04 covers equal-then-incremented clearance (R07:304).
- ERR-7c Replay. Same eventId retried returns 200 DUPLICATE_IGNORED with the stored original result and zero new writes (READINESS:17, DD09:152, DD09:160 item R6).
- ERR-7d Unknown spaceRef returns 404 with no field values (R07:267 row, grounded in the 404 rule). Test ST-06 covers unknown spaceRef (R07:306).
- ERR-7e Scope denial. Charges-scope credential used against restrictions returns 403 SCOPE_DENIED (R07:305 item ST-05).
- ERR-7f Serious undefined. Which issues restrict versus merely warn was not found (R02:325). Until a severity rule exists, restriction issuance is landlord judgment and will be inconsistent [GAP] (R02:554 item OQ-6).
- ERR-7g Restriction without clearance. Space stuck RESTRICTED if clearance is lost and reconcile never runs. Mitigation is the reconcile job in ALT-7b (READINESS:35).
- ERR-7h Direct AVAILABLE patch. PATCH of bed_space to AVAILABLE while RESTRICTED returns 409 because clearance is webhook-only (SPEC10:19).

### 8.6 Postconditions

- Restricted success: space in RESTRICTED with reason, restricted_at, and last_dormcare_seq set (DD09:23), assignment blocked 409 (READINESS:15), restrict event in occupancy_history (DD09:124).
- Cleared success: space in AVAILABLE with restriction fields nulled and trail retained (DD09:23), clear event in occupancy_history (DD09:124), RENTRACK may return the space to AVAILABLE (JOINT:200).
- Higher seq wins on reconcile. DORMCARE wins condition truth, RENTRACK wins posted-money truth (READINESS:35).

### 8.7 States

- Section 1.3 AVAILABLE versus RESTRICTED with the RENTRACK clear versus restricted materialization (DD09:19, READINESS:19).
- Tenancy states are unaffected by restriction except that new assignment is blocked. Existing tenancy rows keep their own status values (DD09:53).

### 8.8 Mermaid diagram to produce

```mermaid
stateDiagram-v2
  AVAILABLE --> RESTRICTED: POST space-restrictions, seq greater than stored
  RESTRICTED --> AVAILABLE: POST space-clearances, seq strictly greater
  RESTRICTED --> RESTRICTED: stale or duplicate seq, 409 STALE_REJECTED
  AVAILABLE --> AVAILABLE: stale seq, 409 STALE_REJECTED
  state AVAILABLE {
    [*] --> clear: restriction_state clear
  }
  state RESTRICTED {
    [*] --> restricted: assignment 409 SPACE_RESTRICTED
  }
```

---

## 9. Flow 8 - Integration sequences (cross-system)

Two sequence diagrams are required. Endpoints, fields, and guards repeat flows 6 and 7 and are cited there; this section adds the end-to-end order and the RENTRACK-side booking collision.

### 9.1 Sequence 8A - Move-out inspection request to comparison to verified charge to final statement

Trigger: RENTRACK detects that a tenancy is ending (JOINT:188). Tenancy close triggers an outbox inspection row and a worker POST without holding the transaction across HTTP (SPEC10:21).

Actors: RENTRACK as tenancy and money owner (R02:422), DORMCARE as condition and verification owner (DORMCARE-PROP:67-71, JOINT:126-133), landlord as verifier (JOINT:190).

Preconditions: tenancy ending with known tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut (READINESS:13, API:13). Baseline set exists from flow 2 (DORMCARE-PROP:112). HMAC, scopes, idempotency, and ordering configured (READINESS:17, API:23-26).

Main flow:

1. RENTRACK sends move-out inspection request to DORMCARE (JOINT:188) via POST /v1/inspection-requests with the six refs plus idempotencyKey (READINESS:13, API:13). Outbox row persists with key and worker retries with backoff outside the billing transaction (READINESS:35).
2. DORMCARE retrieves the relevant unit, room, or space reference and performs the condition comparison (JOINT:189), following flow 2 steps 4 to 6 (R02:457-464).
3. Landlord verifies any chargeable damage (JOINT:190) through the flow 6 authorization gate, tenant-caused only (READINESS:15).
4. DORMCARE sends the verified charge and reference back to RENTRACK (JOINT:191) via POST /v1/verified-charges (READINESS:15, API:17).
5. RENTRACK adds the approved charge to the tenant final billing statement and records the settlement (JOINT:192, DD09:114). Each ingest is one transaction or full ROLLBACK (READINESS:17).

Alternate and error flows: same-key inspection retry returns 200 duplicate true with the original inspectionId (READINESS:13). Charge replay returns 200 DUPLICATE_IGNORED (READINESS:17). Older verifiedAt for the same inspectionId returns 409 STALE_REJECTED (READINESS:15). Unknown tenancy 404 and non-chargeable classification or bad amount 422 (SPEC10:33). EvidenceIds without a registry limit auditability (R02:303) [GAP].

Postconditions: closed move-out Inspection, final Condition Records, one damage Bill Item on the final statement per charge event (READINESS:15), settlement rows recording deposit apply or refund (DD09:116 sample hold 4000.00, apply 1500.00, refund 2500.00), and preserved history (JOINT:213).

States: Inspection PENDING then closed [GAP on terminal name] (READINESS:13, R02:181). Damage Report CLOSED (JOINT:145). Tenancy ended (DD09:53). Settlement settled where applicable (DD09:111).

Mermaid diagram to produce:

```mermaid
sequenceDiagram
  participant RT as RENTRACK
  participant DC as DORMCARE
  participant LL as Landlord
  RT->>DC: POST /v1/inspection-requests (tenancyId, tenantId, unitCode, roomCode, spaceCode, expectedMoveOut, idempotencyKey)
  DC-->>RT: 201 inspectionId PENDING (duplicate key returns 200 duplicate:true)
  DC->>DC: Retrieve space ref, compare baseline versus final
  LL->>DC: Verify chargeable damage
  DC->>RT: POST /v1/verified-charges (inspectionId, tenancyId, amountCentavos, PHP, tenant-caused, verifiedBy, verifiedAt, evidenceIds, eventId, seq, key)
  RT->>RT: One-tx append BillItem damage plus audit plus settlement
  RT-->>DC: 201 applied (replay 200 DUPLICATE_IGNORED, stale 409 STALE_REJECTED)
  Note over RT: Add approved charge to final statement and record settlement
```

### 9.2 Sequence 8B - Restriction to blocked reassignment to clearance to available

Trigger: DORMCARE records a serious unresolved issue in a room or unit (JOINT:196).

Actors: DORMCARE as condition truth, RENTRACK as availability enforcer (READINESS:35). Incoming tenant or booking transaction as the blocked party [INFERENCE, because assignment attempts are the blocked operation at READINESS:15].

Preconditions: spaceRef triple known on both sides (READINESS:15, API:18). Ordering store space_seq ready (DD09:154). Scope rentrack:restriction:write held (SPEC10:33).

Main flow:

1. DORMCARE sends a maintenance restriction to RENTRACK (JOINT:197) via POST /v1/space-restrictions with spaceRef, reason, eventId, seq, occurredAt (READINESS:15, API:18).
2. RENTRACK prevents the affected rental space from being marked available for a new tenant (JOINT:198). New assignment attempts return 409 SPACE_RESTRICTED (READINESS:15, SPEC10:33). Pre-assignment reconcile pulls DORMCARE status before each assignment (READINESS:35, SPEC10:31).
3. Repair completes. After repair and clearance, DORMCARE sends a clearance update (JOINT:199) via POST /v1/space-clearances (READINESS:15, API:19) with strictly greater seq (SPEC10:45).
4. RENTRACK may return the space to AVAILABLE status (JOINT:200) with 201 (READINESS:15, API:19).

Alternate and error flows: stale seq or older occurredAt returns 409 STALE_REJECTED (READINESS:17). Replay returns 200 DUPLICATE_IGNORED (READINESS:17). Unknown spaceRef 404 (R07:267). Missed webhooks are caught by nightly reconcile comparing last_seq and last_occurred_at with higher seq winning (READINESS:35). Demo pair for this path is one restriction plus clearance pair on the Bed3 space pre-staged and emitted on cue (READINESS:23).

Postconditions: space AVAILABLE with trail retained (DD09:23), restrict and clear events in occupancy_history (DD09:124), assignment unblocked.

States: AVAILABLE to RESTRICTED to AVAILABLE (READINESS:19, DD09:19).

Mermaid diagram to produce:

```mermaid
sequenceDiagram
  participant DC as DORMCARE
  participant RT as RENTRACK
  participant BK as Booking request
  DC->>RT: POST /v1/space-restrictions (spaceRef, reason, eventId, seq, occurredAt)
  RT->>RT: One-tx flip to RESTRICTED plus audit plus history
  RT-->>DC: 201 RESTRICTED (stale 409 STALE_REJECTED)
  BK->>RT: POST /v1/tenancies assign on restricted space
  RT-->>BK: 409 SPACE_RESTRICTED
  DC->>RT: POST /v1/space-clearances (spaceRef, eventId, higher seq, occurredAt)
  RT->>RT: One-tx flip to AVAILABLE plus audit plus history
  RT-->>DC: 201 AVAILABLE
  BK->>RT: Retry assign after clearance
  RT-->>BK: 201 tenancy (if capacity and overlap pass)
```

---

## 10. Cross-flow guard summary (applies to every wire crossing)

- Boundary: two separate apps and databases, REST only, scalar cross-system references, no shared tables. Never import server code across groups, only frozen YAML-generated types (API:7). No shared Postgres or Neon branch, no cross-group SQL user, no foreign table, no direct SELECT (READINESS:31). Scalar examples are unitCode like U-1205, roomCode like U-1205-BR1, tenancyId like TEN-1205-03 (API:7).
- Auth: HMAC-SHA256 over timestamp plus nonce plus body, 5-minute skew reject, per-service secret, scopes dormcare:charges:write and rentrack:restriction:write enforced as strings, rate limits on ingest (API:23). Full header set, canonical string variants, and scope-count conflicts are catalogued for the freeze (R07:351-364 rows H1-H17). Outbound inspection requests are signed by the RENTRACK credential with outbox plus worker retry and backoff, never holding a transaction across HTTP (READINESS:35, SPEC10:31).
- Idempotency: Idempotency-Key on billing runs and outbound requests, inbox event_id PK dedup on all inbound, retry returns 200 with the original result as DUPLICATE_IGNORED and never double-posts (READINESS:17, API:24, SPEC10:37, SPEC10:45). Same-key inspection retry returns 200 duplicate true (READINESS:13).
- Ordering: store last_seq per space. Reject stale when incoming seq is at or below stored or occurredAt is older than stored, with 409 STALE_REJECTED carrying storedSeq and storedAt (READINESS:17, API:25, SPEC10:37, SPEC10:45, DD09:154). Charges are the stated exception, ordered per inspectionId by verifiedAt because they carry no spaceRef (READINESS:15, R07:264, R07:383).
- Atomicity: each ingest is one transaction (bill item plus balance plus audit_log, or status flip plus audit_log) with ROLLBACK on validation fail (READINESS:17, API:26, DD09:146). Corrections are reversals and new rows, balances are SUM-recomputed on read (R07:274-276, grounded in SPEC10:45).
- Reconcile: GET DORMCARE space status before each new assignment and nightly, to catch missed webhooks (API:27). Pre-assignment pull plus nightly compare of RESTRICTED and recently-cleared refs on last_seq and last_occurred_at, higher seq wins, with audit row and dashboard alert (READINESS:35). DORMCARE wins condition truth, RENTRACK wins posted-money truth (READINESS:35).
- Live-switch: two vars change from stub-localhost to Group-5 URL and from stub secret to shared secret, with a five-item checklist including signed YAML checklist, three sample staging events accepted end to end, replay plus stale checks, reconcile dry run, and rollback ready by reverting two vars (READINESS:25, READINESS:27). Stub is RENTRACK-owned, throwaway at live-switch, same stack, separate port, in-memory store, never touching RENTRACK Postgres (READINESS:23). Stub endpoints and the 17 stub test cases are catalogued for contract testing (R07:281-317).

---

## 11. Open gaps and decisions for the merged team

Grouped by owner. Each item blocks the named artifact.

For the prof at Oct 3:

- OQ-P1 Contract reading: tenancy-object baseline versus integration-contract baseline refs versus both. Evidence of ambiguity and the D5 recommendation are recorded (R02:365-369, R02:412-414). Blocks the ERD baseline linkage and the contract baseline fields.
- OQ-P2 Baseline completeness bar: every asset photo versus important assets only versus checklist without photos. Photos are optional for important records with no asset list (DORMCARE-PROP:111). Blocks the dictionary photo-required rules (R02:554 item OQ-5).
- OQ-P3 Serious threshold: which damage or maintenance states restrict a space. Serious unresolved issue is undefined (JOINT:196, R02:325). Blocks the restriction reason coding (R02:554 item OQ-6).
- OQ-P4 Legal-agreement storage: whether integrate into contract means storing rental-agreement documents or terms. Constraint is that the system does not replace legal rental agreements (DORMCARE-PROP:192, JOINT:269). If yes, a Contract entity with explicit columns is new work with no source columns found (R02:393). Blocks ERD scope.

For the merge team (Group 4 plus Group 5):

- OQ-T1 Move-in trigger shape: tenancy-started event versus move-in inspection request with a kind flag versus manual entry (R02:432, R02:558). Blocks flow 2 step 1.
- OQ-T2 Tenancy linkage columns: tenancyId alone versus tenancyId plus tenantId plus space triple stored on Condition Record and Inspection. Request already carries all five plus key (READINESS:13). Blocks DDL (R02:559).
- OQ-T3 Baseline marker: flag on Condition Record versus baseline Inspection ID pointer versus time-range query (R02:559 item OQ-9). Blocks verification queries.
- OQ-T4 Evidence registry: what evidenceIds point to, hosting, retention, fetch access. Field crosses today with no store behind it (READINESS:15, R02:303). Blocks charge auditability (R02:562).
- OQ-T5 Inspection state machine beyond PENDING plus authorized-resolution vocabulary (READINESS:13, DORMCARE-PROP:71). Blocks CHECK constraints and the frozen naming (R02:563).
- OQ-T6 Classification mechanics: lookup table versus CHECK, who may set each value, whether Tenant-Caused requires a Repair cost, Undetermined SLA (R02:564, grounded in DORMCARE-PROP:166 and the dictionary rule). Blocks dictionary and guards.
- OQ-T7 Repair History shape: view versus append-only log table, same decision as RENTRACK Occupancy History as history or view (R02:340-344). Blocks DDL count.
- OQ-T8 Schedule and Task versus Repair accounting, Task-alone restriction, double-count prevention (R02:566, grounded in DORMCARE-PROP:145-148). Blocks dictionary and history definition.
- OQ-T9 Issue Category list and governance, fixed 3 versus configurable thresholds (DORMCARE-PROP:129, JOINT:211). Blocks recurring queries (R02:567).
- OQ-T10 Asset identity and lifecycle: code format, per-space uniqueness, shared-versus-private validation, retire versus delete (DORMCARE-PROP:47 open-ended list, R02:568). Blocks asset PK and the recurring rule.
- OQ-T11 Charge shape: one total per inspection versus line items per asset, zero-amount policy, void or refund path, currency beyond PHP (READINESS:15, R02:568). Blocks the contract freeze.
- OQ-T12 Restriction shape: one table with kind column versus two event kinds, reason coded versus free text, spaceRef grain semantics, expiry. Endpoints are two (READINESS:15) while the entity is one (DORMCARE-PROP:168). Blocks the logical ERD (R02:569).
- OQ-T13 RENTRACK OQ1-OQ8 carryover: rate time-range, rule priority, contact rules, charge freeze, deposit lifecycle, damage path, cycle lifecycle, booking race (DD09:168). Blocks the dictionary freeze.

---

## 12. Traceability (where each required element came from)

- Damage lifecycle stages and actor roles: DORMCARE-PROP:67-71, JOINT:141-145, frozen order at JOINT:139 with DEF-1 variant at DORMCARE-PROP:57-59.
- Classification values and meanings: DORMCARE-PROP:79-84 with duplicate at DORMCARE-PROP:94-99, joint wording at JOINT:149-154, tracking rule at DORMCARE-PROP:86.
- Move-in baseline rows and photo optionality: DORMCARE-PROP:109-112. Move-out request, comparison, and charge-if-applicable: DORMCARE-PROP:114-117, JOINT:162-164. Shared-room occupant-period rule: DORMCARE-PROP:119, JOINT:158.
- Recurring rule threshold, method, and examples: DORMCARE-PROP:127-137, JOINT:168-173. Configurable-threshold counterpoint: JOINT:210-211.
- Preventive schedule, generation, overdue, records: DORMCARE-PROP:145-148, JOINT:177-180, automation item at JOINT:210.
- Entity inventory for all flows: DORMCARE-PROP:154-170 with joint column repeat at JOINT:217-234.
- Verified-charge scope and boundary: DORMCARE-PROP:179, JOINT:190-192, demo at JOINT:278.
- Restriction scope and five-step exchange: DORMCARE-PROP:180, JOINT:196-200, state effect at READINESS:19.
- Wire endpoints and fields: API:13-19, READINESS:13-15. Guards: API:23-27, READINESS:17. Event catalog and state effects: READINESS:19. Stub and live-switch: READINESS:23-27. Fence: READINESS:31. Reconcile: READINESS:35.
- RENTRACK stored versus derived states, restriction protocol, idempotency keys, history events, outbox and inbox and seq stores: DD09:19, DD09:23, DD09:25, DD09:53, DD09:71, DD09:73, DD09:111, DD09:114, DD09:124, DD09:150-154.
- Endpoint behavior details, error codes, ordering, and golden numbers: SPEC10:19-45.
- Evidenced-versus-inferred split, target flow steps, cross-boundary table, and open questions: R02:49-58, R02:164-207, R02:279-326, R02:418-533, R02:543-572.
- Contract rows, stub endpoints, stub tests, header conflicts: R07:256-317, R07:351-390.
- Status wording conflicts: DD09:19 plus DD09:53 plus DD09:111 versus READINESS:19, with reserved-versus-cancelled drift at ERD08:43 and MIG11:15 resolved by DD09:164.
- No other sources were used. Anything not anchored above is marked [INFERENCE] or [GAP] inline.

# 13 - Defect Register and Fix Queue (RENTRACK + DORMCARE merged project)

Status: DRAFT, 2026-10-02, writer agent, deep-planning swarm. This file is the only artifact this pass wrote.
Parent plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (section 1.2 evidence gaps, 1.3 defects, 10 open questions).
Purpose: one fix queue for every cross-document defect, inconsistency, stale status line, and open question found in the merged project's source docs. Nothing is silently dropped; unclassifiable items sit in section 15.

## 0. Method and reading key

Sources read line by line for this pass:
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`
- `DBMS/Project/README.md`; `DBMS/MEMORY.md`; `DBMS/JOURNAL.md`; `KANBAN.html` (DBMS cards, lines 582-598)
- `DBMS/Project/01-RENTRACK-Group4/`: `01-PRD.md`, `02-Architecture.md`, `03-Data-Model.md`, `04-Billing-Math.md`, `05-API-Contract.md`, `06-Demo-Plan.md`, `07-Decisions.md`, `08-ERD-and-DDL.md`, `09-Data-Dictionary.md`, `10-API-Spec.md`, `11-Migrations-and-Seeds.md`, `12-Billing-Engine.md`, `13-Auth-Security-Audit.md`, `14-Frontend-Plan.md`, `15-Testing-Plan.md`, `16-DevOps-Deploy.md`, `17-Schedule-Risks.md`, `18-Merge-Readiness.md`, `Group-4-RENTRACK-Proposal.md`
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- Blueprint siblings read for propagation evidence only: `11-wp-build-workstreams.md`, `14-phase0-runbook.md`

Method notes:
- Line numbers come from the files as read on 2026-10-02.
- Grep sweeps were run for merge/status/rate-limit/billed markers. Counts were computed by script where a count is claimed (see UC-04 for the ruling count, section 17 for register counts).
- The PDF and DOCX conversions were NOT opened. Deck/PDF claims rest on the Markdown sources plus `DBMS/Project/README.md` verification statements (README:16, README:35, README:36, README:38-40). Evidence level: MD verified; PDF/DOCX unverified in this pass.
- "not found" is used literally: the item was searched for and is absent.

ID scheme: subsystem prefix plus number. MG merge gate; PD presentation decks; IC integration contract; DM data model; MIG migrations/seeds; API API contract; AUT auth/security; BIL billing; FE frontend; DEM demo/QA; OPS DevOps; SCH schedule; EG evidence gap; OQ open question; UC unclassified.

Type legend: `mismatch` (two docs disagree), `stale` (line contradicted by newer state), `defect` (internally broken or unimplementable as written), `open question`, `evidence gap` (needed fact absent).

Status legend: `open`; `ruling recorded, not propagated` (a resolution exists in-source but downstream docs were not updated); `stale edit pending`; `blocked (prof)`; `blocked (team decision)`; `verify at G1`.

Owner legend: Group 4, Group 5, Carl, prof, or a named combination. "Carl + prof" means Carl raises it and the prof rules.

Reconciliation flags R1-R8 from `09-Data-Dictionary.md:160` are dispersed to their subsystems: R1 DM-21, R2 DM-22, R3 MIG-01, R4 DM-23, R5 AUT-01, R6 DM-24, R7 DM-25, R8 AUT-02.

---

## 1. Merge gate and stale status lines (MG)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| MG-01 | "Still open" section still says merge confirmation is pending and the scaffold stays unbuilt until it resolves; merge was confirmed 2026-09-26 | `DBMS/Project/01-RENTRACK-Group4/07-Decisions.md:13-16` (specifically :15, :16); contradicted by `DBMS/Project/README.md:3`, `DBMS/MEMORY.md:21` | stale | Any reader of 07 thinks the build is still gated; the 07-Decisions log misstates project state | P1 charter; repo doc R2; the source file itself | Rewrite the section as "Closed 2026-09-26 (merge allowed)" with pointer to README:3; keep the OpenAPI-proposal line only as an action item | Group 4 | stale edit pending |
| MG-02 | "Merge decision (07-Decisions still-open): code scaffold stays unbuilt until Engr. Oquindo confirms 4+5 merge" | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md:9` | stale | Merge-readiness doc reads as pre-merge; contradicts confirmed state | P1/P2 docs; the source file | Update to "merge confirmed 2026-09-26"; keep the contract-authority proposal as the live action | Group 4 | stale edit pending |
| MG-03 | "Planning doc; scaffold not built, gated on merge (07-Decisions)" | `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md:3` | stale | Test plan appears blocked by a gate that already lifted | T1; the source file | Replace the gate clause with "merge confirmed; scaffold pending repo creation" | Group 4 | stale edit pending |
| MG-04 | Three stale gate lines: "D1 = first session after merge gate lifts"; G0 "merge-confirm unblocks scaffold"; section 3 "Trigger: Engr. Oquindo confirm (open, 07-Decisions). Until then scaffold unbuilt" | `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md:3`, `:23`, `:29-31` | stale | Schedule and risk doc contradicts project state in three places | P2 schedule; the source file | Mark the merge trigger satisfied and re-date D1; leave the stub strategy as a Group-5-lag contingency only | Group 4 | stale edit pending |
| MG-05 | OAuth2 migration conditioned on "after Group 5 merge + contract freeze"; merge condition is already met | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md:77` | stale (partial) | Minor: reads as if merge is still pending | A3 doc; the source file | Restate as "after contract freeze" only | Group 4 | stale edit pending |

Checked and NOT stale: `DBMS/Project/README.md:3` and `:42-46`, `DBMS/MEMORY.md:7-24`, `DBMS/JOURNAL.md:7-9`, and the DBMS cards in `KANBAN.html:582-598` all reflect the confirmed merge. No stale line found in those. The `dbms-repo` card is still "open" (`KANBAN.html:596-598`) but the repo genuinely does not exist, so the board is accurate.

---

## 2. Presentation decks (PD)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| PD-01 | Slides 6 and 7 are identical "Damage Classification" tables (same four rows, same closing line) | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:75-101` (Slide 6 at 75-88, Slide 7 at 90-103); confirmed `DBMS/Project/README.md:38-40`, `MASTER-PLAN.md:34`, `DBMS/MEMORY.md:21` | defect | Duplicated slide in the submitted deck; carries into any v2 unless deduped | X1 (Oct 3 deck v2) | Keep one classification slide in v2; do not touch the submitted record | Group 5 (deck v2 with Carl) | open |
| PD-02 | Workflow first stage is labeled "(DORMCARE)" while the joint concept says the fixed flow is `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:58` and the deck's own note at `:65`; canonical flow at `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:139`; flagged `MASTER-PLAN.md:34` | mismatch | Stage naming would diverge across deck, flow doc D7, and event catalog C3 | X1; D7 (damage integration flow); C3 (event catalog) | Adopt joint-concept `REPORTED` as stage 1; get Group 5 to confirm or state their label; propagate one name set to every artifact | Group 5 + Carl (confirm) | blocked (Group 5 confirmation) |
| PD-03 | Typo "Enviroment" in the slide heading | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:18` | defect (cosmetic) | Polish/credibility in re-presentation | X1 | Fix in v2 only | Group 5 | open |
| PD-04 | Six em dashes in deck copy (house style for Carl-facing output is plain hyphens) | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:20`, `:22`, `:23`, `:24`, `:39`, `:61` | defect (style rule) | New v2 text must use hyphens; submitted deck stays untouched | X1 | Rewrite v2 copy hyphen-only per workspace writing rules | Group 5 + Carl | open |

Checked and clean: RENTRACK deck has 8 slides matching `README.md:16`; DORMCARE MD has 14 slides matching `README.md:35`; joint concept MD has 15 sections matching `README.md:36`. No slide-count mismatch found.

---

## 3. Integration contract and boundary (IC)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| IC-01 | The missing Contract entity: Oquindo asked to "integrate pre-move-in damages into DORMCARE's contract/system" but no Contract/Agreement entity exists in either group's entity lists | `MASTER-PLAN.md:24`; absent from `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md:11-18`, `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:154-169`, `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:215-234`; disclaimer context at `Group-5-DORMCARE-Proposal.md:192`, `Joint-Concept:269` | open question / evidence gap | Blocks D5 decision and the D7 flow; wrong reading wastes ERD work (RK2) | D7 damage flow; Q1 merged PRD; merge log | Ask prof at Oct 3: reading (a) tenancy/rental object baseline vs (b) integration contract; model both readings in the merge log until ruled | Carl + prof (team present) | blocked (prof) |
| IC-02 | Three different HMAC header naming schemes: `X-RT-Kid/Service/Timestamp/Nonce/Signature`; `X-Rentrack-Timestamp/Nonce/Signature` + `Authorization Service keyId`; `X-Service/X-Timestamp/X-Nonce/X-Signature` | `13-Auth-Security-Audit.md:35`; `18-Merge-Readiness.md:17`; `10-API-Spec.md:7` | mismatch | Both groups cannot implement one verifier from three specs; contract freeze G2 at risk | C4 integration rules; C1 openapi.yaml | Freeze one header set; recommend the most complete (13's X-RT-*); Group 5 signs the checklist | Group 4 + Group 5 | open |
| IC-03 | Three canonical-string variants: LF-joined `RT-HMAC-v1,...`; `timestamp.nonce.rawBody`; "timestamp + nonce + body" prose | `13-Auth-Security-Audit.md:35`; `18-Merge-Readiness.md:17`; `05-API-Contract.md:23` | mismatch | Signature mismatch across systems by construction | C4 integration rules | Freeze the 13 canonical string as normative; write one worked example in C4 | Group 4 + Group 5 | open |
| IC-04 | Outbound inspection scope `rentrack:inspection:request` exists in the API spec but is missing from the auth doc's default-deny scope map | `10-API-Spec.md:11`, `10-API-Spec.md:31`; absent at `13-Auth-Security-Audit.md:37` | mismatch | Outbound call authorization unlisted; may be forgotten in middleware | C4; A3 doc | Add the scope to the scope map and to the services registry seed | Group 4 | open |
| IC-05 | Idempotency-Key scope differs: 05 says "billing runs" only; 10 requires it on runs, assign/transfer/close, payments, and all inbound webhooks | `05-API-Contract.md:24`; `10-API-Spec.md:45` | mismatch | Implementers may under-apply the key | C1 openapi.yaml; C2 Zod | Adopt 10's full list as the contract rule | Group 4 | open |
| IC-06 | Inbound ordering keys differ by event type: data dictionary says verified-charges order on inspectionId/verifiedAt (spaceRef NULL); API spec and event catalog only state the spaceRef/seq/occurredAt rule | `09-Data-Dictionary.md:152`; `10-API-Spec.md:45`; `18-Merge-Readiness.md:17` | mismatch / evidence gap | Verified-charge replay/stale semantics underspecified | C3 event catalog; C4 integration rules | Document per-type ordering keys: space events (spaceRef, seq, occurredAt); charges (inspectionId, verifiedAt) | Group 4 | open |
| IC-07 | Space-state vocabulary differs: concept and API use AVAILABLE (concept "return the space to AVAILABLE"; API "AVAILABLE/RESTRICTED") while the data dictionary stores `restriction_state clear/restricted` | `Joint-Concept:200`, `10-API-Spec.md:19`, `10-API-Spec.md:33`; stored model at `09-Data-Dictionary.md:19`, `:39`, `:43` | mismatch | Cross-system state machine and UI labels can diverge from DB values | D7 flow (fixed state machine); C1; D2 | Publish one state table: display/API labels mapped to stored values; use it in C3 and D7 | Group 4 + Group 5 | open |
| IC-08 | Tenancy state machine in 18 says "tenancy active->ending->settled"; stored statuses are `active/ended/cancelled` and settlement uses `open/settled` separately | `18-Merge-Readiness.md:19`; `09-Data-Dictionary.md:19`, `:53`, `:111` | mismatch | Event-catalog effects describe states that do not exist | C3 event catalog; D2 | Replace with stored states; decide whether "ending" is a derived phase or a new status (ties to OQ7) | Group 4 | open |
| IC-09 | Retry response wording for the OUT inspection request varies: "200 duplicate:true" vs "200 DUPLICATE_IGNORED same id" | `18-Merge-Readiness.md:13` vs `18-Merge-Readiness.md:17`, `15-Testing-Plan.md:15` (API-MO-1), `10-API-Spec.md:37` | mismatch | Ambiguous response shape at contract freeze | C1; C2 | One response shape: HTTP 200 with original inspectionId and `DUPLICATE_IGNORED` code per 10 | Group 4 | open |
| IC-10 | Verified-charge amount bound differs: 18 says `amountCentavos>=0`; 10 returns 422 for `amount<=0`; data dictionary forbids zero bill items | `18-Merge-Readiness.md:15`; `10-API-Spec.md:33`; `09-Data-Dictionary.md:71` | mismatch | Zero-amount charge accepted by one spec and rejected by another | C1; C2 | Adopt `> 0` everywhere; coordinate with OQ6 damage path | Group 4 | open |

---

## 4. Data model, naming, and reconciliation flags (DM)

The umbrella defect: `09-Data-Dictionary.md:164` ruled which names win and flagged "08-ERD-and-DDL needs a backfill pass for these names before scaffold (flagged, not silently rewritten)"; `11-Migrations-and-Seeds.md:9` repeats "Known deltas to lock before scaffold". Every DM row below is that backfill queue, item by item. None are applied yet.

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| DM-01 | Property fields: `name/address/created_at` vs `property_name/address_line/city/created_at/updated_at` | `08-ERD-and-DDL.md:31` vs `09-Data-Dictionary.md:31`; ruling `09:164` | mismatch | DDL/dictionary disagree; scaffold cannot start | D2 (dictionary), D5 (DDL) | Adopt 09 names; backfill 08 | Group 4 | ruling recorded, not propagated |
| DM-02 | Unit table and fields: `rental_unit` with `unit_no/capacity/status` and UQ(property, unit_no) vs `unit` with `unit_code`, capacity derived, no status/unit_no | `08-ERD-and-DDL.md:33`, `11-Migrations-and-Seeds.md:13` vs `09-Data-Dictionary.md:33-35`; ruling `09:164` | mismatch | Table name and capacity semantics conflict; over-capacity enforcement reads capacity differently | D2, D5 | Adopt 09 model; single table name `unit`; capacity from rooms | Group 4 | ruling recorded, not propagated |
| DM-03 | Room fields: `room_no/room_type` with `common` in the enum vs `room_label/room_kind` with only studio/bedroom; restriction triple replaces status | `08-ERD-and-DDL.md:35` vs `09-Data-Dictionary.md:37-39`; ruling `09:164`; cross-impact at `Joint-Concept:131` (assets attach to a common area) | mismatch | Dropping `common` leaves no room-kind target for common-area assets unless a unit-level path is defined | D2, D5, D1 (ERD) | Adopt 09 names; decide the common-area reference target (unit path or a `common` kind) with Group 5 | Group 4 + Group 5 | ruling recorded, not propagated |
| DM-04 | Bed space fields: `bed_label` + status enum vs `space_label` + restriction triple | `08-ERD-and-DDL.md:37` vs `09-Data-Dictionary.md:41-43`; ruling `09:164` | mismatch | Same class as DM-03 | D2, D5 | Adopt 09 names | Group 4 | ruling recorded, not propagated |
| DM-05 | Space state model: 08 stores `status AVAILABLE/OCCUPIED/RESTRICTED/MAINTENANCE`; 09 stores `restriction_state clear/restricted` + `restricted_at/reason/last_dormcare_seq` and derives occupancy from stays; inbox-only writer | `08-ERD-and-DDL.md:33-37`, `11-Migrations-and-Seeds.md:13` vs `09-Data-Dictionary.md:19`, `:23`, `:39-43`; delta list `11:9` | mismatch | Two competing state designs; affects API 409 behavior and restriction protocol | D2, D5, D4 | Adopt 09; keep availability as derived; document the mapping used by the API (see IC-07) | Group 4 | ruling recorded, not propagated |
| DM-06 | Tenant contact: single `contact` text vs `contact_phone` + `contact_email` (nullable, UQ when present) | `08-ERD-and-DDL.md:39` vs `09-Data-Dictionary.md:47-49` | mismatch | Contact validation rules (OQ3) depend on the shape | D2, D5 | Adopt 09 split; resolve OQ3 rules with it | Group 4 | ruling recorded, not propagated |
| DM-07 | Rental rate: `amount/currency/effective DATERANGE/note` vs `property_id` + space scope + `monthly_rent/is_active` versioning | `08-ERD-and-DDL.md:41` vs `09-Data-Dictionary.md:55-57`; delta list `11:9` | mismatch | Rate history and mid-cycle behavior depend on the shape (OQ1) | D2, D5 | Adopt 09 versioning; document rate pinning | Group 4 | ruling recorded, not propagated |
| DM-08 | Tenancy fields: `deposit/expected_move_out/status active-ended-reserved` vs `deposit_amount/closed_at/status active-ended-cancelled` | `08-ERD-and-DDL.md:43`, `11:15` vs `09-Data-Dictionary.md:51-53`; ruling `09:164` | mismatch | Status vocab and close semantics conflict | D2, D5 | Adopt 09; drop reserved/expected_move_out unless a requirement re-adds them | Group 4 | ruling recorded, not propagated |
| DM-09 | Billing cycle fields: `cycle_code/status open-locked-posted/locked_at` vs property-scoped cycle + `billing_date/due_date/status open-posted/run_idempotency_key/posted_at` UQ(property, period_start) | `08-ERD-and-DDL.md:45`, `11:17` vs `09-Data-Dictionary.md:61-63`; delta list `11:9`; relates OQ7 | mismatch | Run lock state and idempotency key placement differ | D2, D5 | Adopt 09; decide locked vs posted in OQ7 | Group 4 | ruling recorded, not propagated |
| DM-10 | Bill: stored `total_due` + `due_date` vs `bill_number/kind regular-final/issue_date/due_date`, totals derived | `08-ERD-and-DDL.md:47` vs `09-Data-Dictionary.md:65-67`; delta list `11:9` | mismatch | Stored totals risk drift from items; money correctness | D2, D5, D4 | Adopt derived totals; keep bill_number and final-bill kind | Group 4 | ruling recorded, not propagated |
| DM-11 | Bill item: `cycle_id/tenancy_id` + UQ(cycle,tenancy,item) + `source_ref` + item_key `verified:` vs normalized `bill_id` + UQ(bill,item) + `allocation_id` + `source_event_id` + item_key `damage:`; `prev-balance` key absent from 09's list while seeds require it | `08-ERD-and-DDL.md:49`, `11:17`, `03-Data-Model.md:26` vs `09-Data-Dictionary.md:69-71`; delta list `11:9`; seed use `11:23` | mismatch | Double-run guard shape and damage-line key diverge; receipts and seeds would break | D2, D5, D6 | Lock one UQ shape (09's bill_id,item_key while bill UQ holds) and one key vocab (`damage:` plus `prev-balance`) | Group 4 | ruling recorded, not propagated |
| DM-12 | Negative adjustments: 09 allows negatives for kind adjustment; 08's amount CHECK is `>= 0` | `09-Data-Dictionary.md:71` vs `08-ERD-and-DDL.md:49`; noted `11:17` | defect | Constraint contradicts the correction model at the DDl level | D4 constraint catalog, D5 | Adopt 09 expression `amount <> 0 AND (kind=adjustment OR amount > 0)` | Group 4 | open |
| DM-13 | Utility charge fields: `charge_code/total/description` vs `utility_type/amount/created_by` | `08-ERD-and-DDL.md:51`, `11:17` vs `09-Data-Dictionary.md:75` | mismatch | Field names and the `utility_type damage` value need one shape | D2, D5 | Adopt 09; settle the `damage` type value (UC-05) | Group 4 | ruling recorded, not propagated |
| DM-14 | Allocation rule: `UQ(rule_name, method)` + code-validated fixed vs property/unit scoping + `scope/utility_type/is_active` + `room_based` guard | `08-ERD-and-DDL.md:53`, `11:17` vs `09-Data-Dictionary.md:77-79` | mismatch | Rule selection (OQ2) depends on the scoping shape | D2, D5 | Adopt 09; resolve OQ2 precedence with it | Group 4 | ruling recorded, not propagated |
| DM-15 | Allocation snapshot: `inputs JSONB` vs typed columns `occupant_count/days_present/days_total/fixed_amount/fixed_pct` | `08-ERD-and-DDL.md:55`, `11:17` vs `09-Data-Dictionary.md:81-83`; delta list `11:9` | mismatch | Statement reproducibility and CHECKs depend on the shape | D2, D5 | Lock one shape; recommend typed columns with CHECKs | Group 4 | ruling recorded, not propagated |
| DM-16 | Settlement: 08 has no status column; 09 adds `status open/settled` and sign semantics | `08-ERD-and-DDL.md:59` vs `09-Data-Dictionary.md:102-116`; ruling `09:164` | mismatch | Deposit lifecycle (OQ5) needs the status field | D2, D5 | Adopt 09; OQ5 resolves transitions | Group 4 | ruling recorded, not propagated |
| DM-17 | Capacity type: `INT` (08, 11) vs `smallint >= 1` ruling | `08-ERD-and-DDL.md:33`, `:35`, `11:13` vs `09-Data-Dictionary.md:164` | mismatch | Minor type precision | D2, D5 | Adopt smallint | Group 4 | ruling recorded, not propagated |
| DM-18 | Tenancy index plans differ across three docs: "GiST (space refs, status, stay)" vs "GiST (bed, stay); btree (status, tenant_id, room_id, bed_space_id)" vs "GiST (room,stay), (unit,stay); btree (tenant_id,status)" | `03-Data-Model.md:31`; `08-ERD-and-DDL.md:43`; `09-Data-Dictionary.md:53` | mismatch | Index plan is a graded artifact (D4); three versions cannot ship | D4 index plan | Reconcile into one list at schema freeze; verify against the EXCLUDE needs | Group 4 | open |
| DM-19 | History ordering: dictionary says ordered by `recorded_at/lower(stay)`; seeds/tests/schedule say "ordered move_in" | `09-Data-Dictionary.md:128` vs `11:33`, `15-Testing-Plan.md:19` (Q4), `17-Schedule-Risks.md:19` | mismatch | Acceptance query Q4 wording could pass/fail on a different order | D2, T1 | Pick one order; recommend recorded_at/lower(stay) and restate in Q4 | Group 4 | open |
| DM-20 | Sample-value drift for the same codes: property `PROP-001` (09) vs `PROP-GUADALUPE-01` (08, 11); tenant `T-0001` (09) vs `T-001` (08) vs `T-01..T-06` (11); tenancy sample stays differ (09 `[2026-06-01,2027-05-31)` vs 11 `[2026-09-01,2026-10-01)`) | `09-Data-Dictionary.md:31`, `:49`, `:53` vs `08-ERD-and-DDL.md:31`, `:39`, `11:23` | mismatch | Dictionary examples fail to match seeds; training/QA confusion | D6 seed catalog, D2 | Regenerate examples from the seed of record | Group 4 | open |
| DM-21 | R1: table name `app_user` canonical (08 infra + writers legend) but 13 prose says `users` | `09-Data-Dictionary.md:160` (R1); `13-Auth-Security-Audit.md:17`; `08-ERD-and-DDL.md:63` | mismatch | Auth DDL naming conflict | D2, D5 | Adopt `app_user`; fix 13 prose | Group 4 | ruling recorded, not propagated |
| DM-22 | R2: 08's infra paragraph is stale and superseded; it also holds reduced field lists (outbox missing status/attempts/next_attempt_at/topic; inbox missing occurred_at/status/result; space_seq missing last_occurred_at; `app_session` instead of `sessions`) | `09-Data-Dictionary.md:160` (R2); `08-ERD-and-DDL.md:63` vs `09-Data-Dictionary.md:132-156`, `11:19` | stale | Infra builds from 08 would be incomplete | D2, D5 | Mark 08 infra paragraph superseded; use 09 section 6-7 + 13 | Group 4 | ruling recorded, not propagated |
| DM-23 | R4: uuid for users/sessions rows (13) vs bigint PK conventions (08); `app_user.tenant_id` type unresolved (bigint declared) against tenant PK type | `09-Data-Dictionary.md:160` (R4); `08-ERD-and-DDL.md:63`; `13-Auth-Security-Audit.md:17`; `09-Data-Dictionary.md:136` | open question | FK type mismatch would fail migration | D2, D5 | Confirm at schema freeze: uuid auth PKs, bigint graded PKs, tenant_id bigint FK to tenant PK | Group 4 | verify at G1 |
| DM-24 | R6: inbox/outbox display labels in the frontend (APPLIED/DUPLICATE_IGNORED/STALE_REJECTED; also outbox PENDING/SENT/ACKED) vs stored statuses `processed/rejected_stale/failed` and `pending/sent/failed/dead` | `09-Data-Dictionary.md:160` (R6); `14-Frontend-Plan.md:11`; `09-Data-Dictionary.md:150`, `:152`; blueprint propagation at `11-wp-build-workstreams.md:50` | mismatch | UI/docs report values the DB never stores | D2, B1 web | Document the display-label mapping; keep stored values per 09 | Group 4 | ruling recorded, not propagated |
| DM-25 | R7: 16 says exhaust "moves to outbox_dead + alert log"; no such table exists; model uses `dead` status + alert | `09-Data-Dictionary.md:160` (R7); `16-DevOps-Deploy.md:31` vs `09-Data-Dictionary.md:150` | mismatch | Worker implementation diverges from schema | D2, B1 API, O1 | Remove `outbox_dead`; keep status `dead` + alert line | Group 4 | ruling recorded, not propagated |
| DM-26 | Ingest sequence stored twice: room/bed carry `last_dormcare_seq` while `space_seq.last_seq` is also the monotonic ordering store | `09-Data-Dictionary.md:23`, `:39`, `:43` vs `09-Data-Dictionary.md:154` | open question | Two writers/two sources of truth for stale rejection | D2, D4, C4 | Name one authority (recommend space_seq) and make the space columns a cache or remove them | Group 4 | open |
| DM-27 | 08-to-09 backfill not done: the validator explicitly left 08 names unrewritten pending a backfill pass | `09-Data-Dictionary.md:164`; `11-Migrations-and-Seeds.md:9`; journal status `DBMS/JOURNAL.md:11` ("08 backfill + OQ1-8 still open") | stale (status) | The scaffold (B1-DB) is blocked behind this; all DM rows above are its contents | D2, D5 | Execute the backfill as one reviewed change with the merged dictionary | Group 4 | open |
| DM-28 | Internal heading numbering in 09: "Sections 1-5 from deepseek track 2 (intact)" but section 5 is marked expanded; subsections are numbered 6.x under section 5 and 7.x under section 6 | `09-Data-Dictionary.md:3`, `:85` ("## 5 ... expanded DD-RERUN-A"), `:132` ("## 6 Infra" then "### 7.1"), `:158` | mismatch | Cross-references and the README claim "sections 6-7" (`DBMS/JOURNAL.md:11`) point at the wrong numbers | D2 | Renumber headings in the merged dictionary; keep anchors stable | Group 4 | open |

---

## 5. Migrations and seeds (MIG)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| MIG-01 | R3 migration numbering drift: 13 titles sessions "migration 007" while 08/11 ship sessions in 005 and audit in 006, and no 007 is planned | `09-Data-Dictionary.md:160` (R3); `13-Auth-Security-Audit.md:15` vs `08-ERD-and-DDL.md:13-14`, `11:19` | mismatch | Migration chain would fork; Drizzle journal conflict | D5 DDL + migrations | Keep 001-006; fix 13's heading to 005 | Group 4 | ruling recorded, not propagated |
| MIG-02 | Source tension on Unit 1205 occupancy: Demo Plan and Schedule say show "4/6 with master vacancy" while the billing snapshot requires 6 occupants; 11:33 declares it resolved (order separately, gate stays 6) but 06 and 17 still carry the old exit wording | `06-Demo-Plan.md:17`, `:30`; `17-Schedule-Risks.md:13`, `:19`; resolution text `11:33`; test note `15-Testing-Plan.md:23` (M-6) | defect (source tension) | Demo script can contradict the A1 billing proof it is meant to show | D6 seed catalog; T1/T2; X1 | Stage the vacancy moment on another unit or pre-assignment; assert Q1a at 6; align 06/17 wording per 11:33 | Group 4 | open |
| MIG-03 | Cycle period end written two ways in the same doc: preamble `[2026-09-01,2026-10-01)` vs seed detail "2026-09-01/30"; with `[)` bounds the 30th would exclude Sep 30 | `11-Migrations-and-Seeds.md:21` vs `11-Migrations-and-Seeds.md:23` | mismatch | Seed inserts a cycle one day short or ambiguous | D6 | Use `[2026-09-01, 2026-10-01)` everywhere; fix the seed detail | Group 4 | open |
| MIG-04 | TEN-1205-05 is used in two incompatible stories: OQ1 calls it the mid-cycle move-in dated 2026-10-16; the seed places it on BR2-B1 with full September stay; the mid-cycle tenant in seed_demo_sec13 is dated 2026-09-15 | `09-Data-Dictionary.md:53`, `:168` (OQ1) vs `11:23` vs `11:25` | mismatch | OQ1 reasoning and seed design reference a tenancy that cannot be both | D6; OQ1 resolution | Give the mid-cycle case its own tenancy code; restate OQ1 against the actual seed | Group 4 | open |
| MIG-05 | `citext` is required by app_user.email but no migration creates the extension; 001 only adds btree_gist and 11 says 001 contains no tables | `09-Data-Dictionary.md:136`; `08-ERD-and-DDL.md:9`, `:11`; `11:11` | evidence gap / defect | Migration fails on a clean PG16 when app_user is added | D5; D2 | Add `CREATE EXTENSION IF NOT EXISTS citext;` to the first auth-bearing migration; list it in the build order | Group 4 | open |
| MIG-06 | db:verify scope counted 4 checks in 16 sec 6 (occupancy+money+history+replay) but 5 in 16 sec 12 (adds payments serialize); 11:33 flags the mismatch without fixing 16 | `16-DevOps-Deploy.md:27` vs `:51`; flagged `11:33` | mismatch | Verification gate definition is ambiguous at freeze | T1; O1; D5 | One list: occupancy, money, history, replay, payments serialize | Group 4 | open |

---

## 6. API contract (API)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| API-01 | Frontend calls `POST /v1/sessions` and `GET /v1/me`; API spec defines `POST /v1/auth/login` and `GET /v1/auth/me` | `14-Frontend-Plan.md:17` vs `10-API-Spec.md:17` | mismatch | Client cannot bind to the frozen contract as written | C1; C2; B1 web | Adopt the 10 paths everywhere; regenerate client types from the YAML | Group 4 | open |
| API-02 | Password rule: frontend schema says min 8; auth policy says 12-128 characters | `14-Frontend-Plan.md:17` vs `13-Auth-Security-Audit.md:11` | mismatch | Form accepts passwords the server must reject (422 UX break) | C1; C2; A3 | Encode 12-128 in shared Zod; frontend message matches | Group 4 | open |
| API-03 | Rate-limit numbers disagree: statements 120/min/session vs 60/min burst 10; ingest 60/min/service vs 120/min burst 40; login IP 10/min vs 20 per 15 min (plus account 5 per 15 min) | `10-API-Spec.md:11` vs `13-Auth-Security-Audit.md:47` | mismatch | Two middleware configs; demo limits unverifiable | C4; A3; T1 | Freeze one table; recommend 13's numbers as it has bursts | Group 4 | open |
| API-04 | Auth error-code model differs: 13 uses INVALID_CREDENTIALS, SESSION_INVALID, UNKNOWN_KID, TIMESTAMP_SKEW, REPLAY_DETECTED, SIGNATURE_INVALID, SCOPE_DENIED; 10 collapses to UNAUTHENTICATED/FORBIDDEN | `13-Auth-Security-Audit.md:13`, `:21`, `:35` vs `10-API-Spec.md:37` | mismatch | Tests and clients cannot key off one code set | C1; C4; T1 | Publish one error table; keep granular service codes behind the envelope | Group 4 | open |
| API-05 | Billing-cycle duplicate rule: API says 409 dup `unitCode+yearMonth`; data model makes cycles property-scoped with UQ(property_id, period_start) | `10-API-Spec.md:23` vs `09-Data-Dictionary.md:63`, `11:17`; propagated at `11-wp-build-workstreams.md:46` | mismatch | Wrong uniqueness rule in the API and build WBS | C1; D2; B1-API | Restate as UQ(property_id, period_start); remove unitCode+yearMonth | Group 4 | open |
| API-06 | Statements are addressable as `GET /v1/statements/{id}`, but no statement identity or view is defined in the data docs (only v_bill_paid and v_tenant_balance exist) | `10-API-Spec.md:25`; `08-ERD-and-DDL.md:65-76` | evidence gap | Statement endpoint has no defined source object | D2; C1 | Define the statement view (bill + items + payments + derived status) and its id | Group 4 | open |

---

## 7. Auth, sessions, security (AUT)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| AUT-01 | R5: argon2id `p=1` is the PIN, but 02 and 16 still say `p=2/4` (also propagated into blueprint 11-wp:68) | `09-Data-Dictionary.md:160` (R5); `13-Auth-Security-Audit.md:11`, `09-Data-Dictionary.md:136` vs `02-Architecture.md:13`, `16-DevOps-Deploy.md:23`; propagation `11-wp-build-workstreams.md:68` | stale / mismatch | Build may start from the wrong cost params; benchmark gate result invalid | A3; D5; blueprint 11 correction | Set p=1 everywhere; keep the benchmark amendment note; fix the blueprint citation | Group 4 | ruling recorded, not propagated |
| AUT-02 | R8 cookie naming: dev shorthand `Cookie: sid` vs `__Host-rt_session` prod and `rt_session_dev` dev | `09-Data-Dictionary.md:160` (R8); `10-API-Spec.md:7` vs `13-Auth-Security-Audit.md:19`, `09-Data-Dictionary.md:142` | mismatch | CSRF/session docs and tests may use the wrong name | A3; C1; T1 | Adopt 13's cookie names; remove `sid` shorthand | Group 4 | ruling recorded, not propagated |
| AUT-03 | `SESSION_SECRET` is declared in the env-var list but no design section uses it (sessions are DB rows; CSRF has its own token; IP hashing uses `IP_HASH_SALT`) | `16-DevOps-Deploy.md:19`; absent from `13-Auth-Security-Audit.md` (sections 3, 10) and `09-Data-Dictionary.md:140-142` | evidence gap | Dead env var invites confusion or accidental secret dependence | O1 runbook; A3 | Remove it, or define its exact use; one or the other before freeze | Group 4 | open |

---

## 8. Billing (BIL)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| BIL-01 | Billing engine sets cycle `status=billed` and checks for `billed`; no enum anywhere contains `billed` (08/11 use open/locked/posted; 09 uses open/posted) | `12-Billing-Engine.md:39`, `:43` vs `08-ERD-and-DDL.md:45`, `11:17`, `09-Data-Dictionary.md:63`; relates OQ7 | defect | Run state machine unimplementable as written | D2; D5; OQ7 | Replace with the chosen stored status; resolve OQ7 first | Group 4 | open |
| BIL-02 | Vacancy path "write zero-amount vacancy-flag item" conflicts with the bill_item CHECK `amount <> 0` | `12-Billing-Engine.md:31` vs `09-Data-Dictionary.md:71` | defect | Zero-occupant cycles either error or need a constraint carve-out | D4; D2; B1 | Decide: no item plus a separate flag, or an allowed zero-amount vacancy row with its own CHECK branch | Group 4 | open |
| BIL-03 | The billing transaction inserts outbox rows, but the outbox topic enum has only `inspection_request/reminder` and no billing-origin topic; the payload for that insert is unspecified | `08-ERD-and-DDL.md:98`, `12-Billing-Engine.md:39` vs `09-Data-Dictionary.md:150` | evidence gap | Billing run writes a row whose topic/purpose is undefined | D2; C3 | Define the billing outbox row (topic, payload, consumer) or drop it from the billing tx | Group 4 | open |
| BIL-04 | "Overpayment becomes credit forward" has no storage object, column, or rule in the data model | `12-Billing-Engine.md:47`; absent from `08-ERD-and-DDL.md` and `09-Data-Dictionary.md` | open question / evidence gap | Payment overage behavior undefined for implementation and tests | D2; OQ5 (adjacent) | Model it (negative balance line or credit row) or declare overpayment rejected; decide at freeze | Group 4 | open |
| BIL-05 | Payment flow says "UPDATE derived balance view reads"; views are read-only and 12 says the opposite ("no UPDATE bill SET balance") | `02-Architecture.md:28` vs `12-Billing-Engine.md:47` | defect (stale wording) | Implementers may try to write to a view | D2; B1 | Rewrite as "recompute derived reads from SUMs"; never store balances | Group 4 | open |

---

## 9. Frontend (FE)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| FE-01 | Units have a `floor` field in the frontend schema, form rules, and table columns, but no `floor` attribute exists in the data model | `14-Frontend-Plan.md:17`, `:25` vs `08-ERD-and-DDL.md:33`, `09-Data-Dictionary.md:33-35` | mismatch | Form/table would carry a phantom field; contract and DB disagree | D2; B1 web; C1 | Add `floor` to the unit model or remove it from the frontend; decide at schema freeze | Group 4 | open |
| FE-02 | React Query staleTime is stated twice with different values: 30s (10s in demo) vs 2s | `14-Frontend-Plan.md:15` vs `14-Frontend-Plan.md:33` | mismatch | Inconsistent caching behavior in the demo | B1 web | Pick one default (recommend 30s with demo override) | Group 4 | open |
| FE-03 | Offline fixture bundle requires `statement-5550.json`, but the contract artifact list only names `examples/1205-split.json` | `14-Frontend-Plan.md:41` vs `02-Architecture.md:20`, `18-Merge-Readiness.md:7` | evidence gap | Offline demo path lacks a defined fixture file | C1; O1 | Add `statement-5550.json` (or a combined fixture) to the contract examples and the CI parity test | Group 4 | open |

---

## 10. Demo, testing, and QA (DEM)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| DEM-01 | Demo Plan says replay "rejected" for both same-key and older-verified_at paths; 11:33 rules that "rejected" applies only to the stale path, while same-key replay is a 200 dedup returning the original | `06-Demo-Plan.md:33` vs `11:33`, `15-Testing-Plan.md:15` (API-IDEM-1/2) | stale / ambiguous | Demo line misstates idempotency behavior | T2 UAT scripts; T1 | Say "same key returns the original; stale is rejected"; update the demo line | Group 4 | ruling recorded, not propagated |
| DEM-02 | Exit criteria reference `Q4a` and `Q4b`, but section 3 defines a single Q4 with two sub-checks and no a/b labels | `15-Testing-Plan.md:29` vs `15-Testing-Plan.md:19` | mismatch | Traceability from gate to query is ambiguous | T1 | Label Q4a (history 2+ rows) and Q4b (overlap self-join zero rows) in section 3 | Group 4 | open |
| DEM-03 | Test plan freezes names to 03/04/05 ("Names follow 03/04/05"), but 09:164 rules that 09's names win over 08/03 for many fields; the test doc will test the wrong names | `15-Testing-Plan.md:7` vs `09-Data-Dictionary.md:164`, `11:9` | mismatch | Test fixtures and assertions keyed to superseded names | T1; D2 | Re-point the name-freeze clause to the merged dictionary after the DM backfill | Group 4 | open |

---

## 11. DevOps and repo (OPS)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| OPS-01 | Repo location tension: 16 recommends outside OneDrive sync (e.g. C:\dev\rentrack) or exclusions; master plan decision D3 recommends inside the workspace at `DBMS/Project/04-Joint-Project/` with OneDrive mitigations | `16-DevOps-Deploy.md:43` vs `MASTER-PLAN.md:50` (D3) | mismatch | Two locations proposed; decision D3 must resolve before R1 | D3 decision; R1/R2; O1 | Keep D3's in-workspace default with 16's exclusion list as the mitigation, or move outside if Carl rules so | Carl | blocked (team decision) |
| OPS-02 | Service-key env naming differs across docs: `DORMCARE_HMAC_SECRET` vs the `DORMCARE_KID_1/2` two-slot registry, with rotation described on `KID_2` | `16-DevOps-Deploy.md:19`, `18-Merge-Readiness.md:21` vs `13-Auth-Security-Audit.md:59`, `:39` | mismatch | Stub/live switch checklist names may not match the deployed env | O1; C4 | One env contract: kid slots plus secret names; align 16/18 with 13 | Group 4 | open |

---

## 12. Schedule and process (SCH)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| SCH-01 | Two incompatible gate numbering schemes: 17 uses G0 merge-confirm, G1 contract freeze, G2 billing golden, G3 data freeze, G4 demo freeze; master plan uses G0 re-presentation, G1 scope+schema freeze, G2 contracts frozen, G3 integration proven, G4 demo freeze, G5 submission | `17-Schedule-Risks.md:23` vs `MASTER-PLAN.md:229`, `:238`, `:244`, `:253`, `:257` | mismatch | Gate references across the merged doc set mean different things | P2 WBS + gates; master plan | Renumber to the master plan scheme; keep 17's internal gates as sub-criteria under them | Group 4 + Carl | open |
| SCH-02 | Risk 1 "Merge delay" is stale as a top risk (merge confirmed); risk 4 "DORMCARE lag" is the surviving risk | `17-Schedule-Risks.md:35` (items 1 and 4); merge confirmed at `DBMS/Project/README.md:3` | stale | Risk register spends attention on a resolved risk | P4 risk register | Demote/close risk 1; keep risk 4 with the stub mitigation | Group 4 | open |

---

## 13. Evidence gaps (EG)

| ID | Defect | Source | Type | Impact | Absorbed by | Resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| EG-01 | No raw transcript, recording, photo, or class note of the Sep 26 session exists in DBMS; every prof comment is Carl's recap logged 2026-10-01 | `MASTER-PLAN.md:22` | evidence gap | Exact wording of the two asks is approximate; D5 reading could be wrong | Q1; P1; Oct 3 minutes | Re-confirm the two asks at Oct 3 and record verbatim answers in the minutes | Carl | open |
| EG-02 | DORMCARE has no planning document set (one proposal deck only); every DORMCARE build detail is inferred or must be authored | `MASTER-PLAN.md:288` (RK9); directory `DBMS/Project/02-DORMCARE-Group5/` contains only the proposal MD/PDF | evidence gap | B2 workstream has no requirements/schema source; OQ-F | B2; Q1; P1 | Assign Group 5 authors and a template; anchor on the frozen contract | Group 5 + Carl | open |
| EG-03 | No effort-estimation file exists in any project folder (no estimate, story-point, or hour source found) | `11-wp-build-workstreams.md:21` (explicit "not found"); confirmed by directory scan of the three project folders | evidence gap | WBS durations are inferred, not sourced | P2 WBS | Build the WBS on session counts as the interim unit; replace when the team estimates | Carl + Group 4 | open |
| EG-04 | Which Saturday class block (4:30-6:00 PM vs 6:00-9:00 PM) holds the Oct 3 presentation is not on file | `DBMS/MEMORY.md:13`; flagged `14-phase0-runbook.md:13` (assumption A1) | evidence gap | Venue-ready timing and rehearsal plan depend on it | P6 minutes; Phase 0 runbook | Confirm the block in the team sync message | Carl | open |

---

## 14. Open questions (OQ)

Master-plan questions (section 10 of `MASTER-PLAN.md`) plus the eight already logged in the data dictionary (`09-Data-Dictionary.md:168`).

| ID | Question | Source | Type | Impact | Absorbed by | Proposed resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| OQ-A | Course deadline, rubric, expected deliverables: final submission date and whether IM Module 2 and Module 8 rubrics apply | `MASTER-PLAN.md:25`, `:53` (D6), `:305`; `17-Schedule-Risks.md:3` | open question | Calendar anchoring of every phase; effort misdirection (RK10) | P2; Q1; P1 | Ask at Oct 3; record date + rubric verbatim | Carl + prof | blocked (prof) |
| OQ-B | "Into DORMCARE's contract": tenancy/rental-object reading vs integration-contract reading; no Contract entity exists | `MASTER-PLAN.md:24`, `:306`; evidence IC-01 | open question | ERD and D7 flow depend on the reading (RK2) | D7; Q1; merge log | Ask at Oct 3; model both readings in the merge log until ruled | Carl + prof | blocked (prof) |
| OQ-C | Trim target: no target count was given; which reduction candidates the team accepts | `MASTER-PLAN.md:23`, `:51` (D4), `:307` | open question | Entity count and ERD scope for Oct 3 | D1 ERD + merge log | Present the reduced count with requirement traces; no number invented | Group 4 (team) | blocked (team decision) |
| OQ-D | Repo name, owner account, physical location, and invite policy | `MASTER-PLAN.md:49-50` (D2/D3), `:54` (D7), `:308`; tension OPS-01 | open question | R1/R2 cannot start without it | R1/R2; D3 decision | Carl rules name/owner; location per D3 with OPS-01 resolved; invites gated | Carl | blocked (team decision) |
| OQ-E | Does the prof want repo access or a PDF walkthrough instead? | `MASTER-PLAN.md:54` (D7), `:309` | open question | Access model and what "done" looks like for review | R1; X1 | Ask at Oct 3; default to PDF walkthrough unless she asks | Carl + prof | blocked (prof) |
| OQ-F | DORMCARE-side planning docs: who authors them, against which template | `MASTER-PLAN.md:288` (RK9), `:310`; evidence EG-02 | open question | B2 start date and quality | B2; Q1 | Name authors + template in the Oct 3 follow-up; anchor to the frozen contract | Group 5 + Carl | open |
| OQ-G | Umbrella for the eight dictionary questions OQ1-OQ8 below | `MASTER-PLAN.md:311` | open question | Tracks the block | Phase 1 freeze | Work OQ1-OQ8 in Phase 1 before schema freeze (G1) | Group 4 | open |
| OQ1 | Rate time-range: `is_active` bool vs effective daterange for mid-cycle move-in and retroactive correction; do old tenancies re-point? | `09-Data-Dictionary.md:168`; context `09:53`, `03-Data-Model.md:9` | open question | Rate model (DM-07) and booking tests | D2; D5; merge log | Recommend bool + new-row versioning (09 wins); old tenancies keep pinned rate_id; no re-pointing; mid-cycle keeps the pinned row | Group 4 | open |
| OQ2 | Rule selection: unit-specific vs property-default priority, or fail-closed on two matches | `09-Data-Dictionary.md:168`; context `09:13` (zero or multiple fails the run), `:77-79` | open question | Allocation behavior for overlapping rules (DM-14) | D2; D4 | Recommend precedence unit-specific > property-default > fail-closed; document the matching tuple | Group 4 | open |
| OQ3 | Contacts: are phone/email required; format CHECK; email UQ partial index | `09-Data-Dictionary.md:168`; context `09:47-49` | open question | Tenant DDL and form validation (DM-06) | D2; C1 | Recommend phone required with loose E.164 check; email optional with partial UQ; confirm with team | Group 4 | open |
| OQ4 | Charge freeze: post-posting amount immutable with reversal-only corrections; pre-post editor | `09-Data-Dictionary.md:168`; context `09:75`, `04:26` | open question | Billing correction model and audit expectations | D2; B1 | Recommend immutable after posting, reversals only; pre-post edits allowed with audit | Group 4 | open |
| OQ5 | Deposit lifecycle: open-settled transitions, partial apply/refund, amount sign/CHECK, settlement.bill_id vs final-bill kind=final link | `09-Data-Dictionary.md:168`; context `09:102-116` | open question | Deposit DDL and move-out flow (DM-16, BIL-04) | D2; D7 | Recommend open -> settled with signed kinds; bill_id links the final bill; define partial rules before freeze | Group 4 | open |
| OQ6 | Damage path: verified charges bypass utility_charge as damage items; item_key/source_event_id wiring; final-bill creator when cycle posted | `09-Data-Dictionary.md:168`; context `09:67`, `:71`, `:73`; `12:59` | open question | The core D7 integration flow and DM-11 | D7; D2; C3 | Recommend MOVEOUT triggers the final bill; item_key `damage:<inspectionId>`; source_event_id to inbox; decide post-cycle path with Group 5 | Group 4 + Group 5 | open |
| OQ7 | Cycle lifecycle: locked real state or open/posted only; posted_at/run_idempotency_key setter; zero-occupant landlord-absorbed recording | `09-Data-Dictionary.md:168`; context `09:63`, `:150`; `12:31`; relates BIL-01/BIL-02 | open question | Cycle state machine, billing engine, and demo wording | D2; D5; B1 | Recommend open/posted only (09 wins); posted_at + key set at run commit; define the vacancy flag storage | Group 4 | open |
| OQ8 | Booking race: capacity + restriction check lock order (FOR UPDATE room/bed vs tenancy insert); 409-restricted vs 404-out-of-scope precedence | `09-Data-Dictionary.md:168`; context `09:23`, `10:21` | open question | Concurrency correctness for A4 and A5 | D4; C4; T1 | Recommend lock room/bed rows before insert; 404 for unknown/out-of-scope first, then 409 SPACE_RESTRICTED; prove in API-CAP-3 | Group 4 | open |

---

## 15. Unclassified / low-confidence

Items that could not be confidently classified as defect, mismatch, or intentional. Each needs a human call, not silent handling.

| ID | Item | Source | Type | Impact | Absorbed by | Proposed resolution | Owner | Status |
|---|---|---|---|---|---|---|---|---|
| UC-01 | Numbered list runs 1-20 continuously across joint concept sections 7 and 8 (7.1 starts at 1, 8 continues at 11); possibly intentional editorial style | `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:186-213` | unclassified | Low; may confuse cross-references to "step 6" | Q1 | Verify intent; renumber per section or keep with a note | Group 4 | open |
| UC-02 | Demo doc says "second cycle run shows DUPLICATE_IGNORED"; the intended meaning is a second run of the same cycle | `15-Testing-Plan.md:23` (M-2) | unclassified (wording) | Low; demo scripting ambiguity | T2 | Say "second run of the same cycle" | Group 4 | open |
| UC-03 | Print header uses "statement No"; data model defines `bill_number`; the mapping is assumed but nowhere stated | `14-Frontend-Plan.md:45` vs `09-Data-Dictionary.md:67` | unclassified | Low; print sheet identity field | C1; D2 | State that statement No = bill_number, or add a statement number | Group 4 | open |
| UC-04 | README says the validator produced "18 mismatch rulings"; the surviving ruling paragraph enumerates 14 entity-level rulings (script count of ruling groups = 14); the remaining 4 are not reproducible from the surviving text | `DBMS/Project/README.md:25` vs `09-Data-Dictionary.md:164` | unclassified (count discrepancy) | Audit-trail gap; "done" evidence for the DD repair is not reconstructable | D2; DBMS memory | Either locate the original validator report ("not found" so far) or restate the README count to match the surviving rulings | Group 4 | open |
| UC-05 | `utility_charge.utility_type` includes a `damage` value, but verified DORMCARE charges bypass utility_charge and append as damage items directly; the purpose of the `damage` value is unstated (possibly landlord-entered pre-verified damage) | `09-Data-Dictionary.md:75` vs `09-Data-Dictionary.md:73` | unclassified | Low; lookup value may be dead or load-bearing | D2 | Define the `damage` value's user (landlord direct entry?) or remove it | Group 4 | open |

---

## 16. Checked and found current or absent ("not found" register)

- Merge state: current in `DBMS/Project/README.md:3`, `DBMS/MEMORY.md:21-24`, `DBMS/JOURNAL.md:7-9`, `KANBAN.html:582-587`. No stale merge line found outside MG-01..MG-05.
- Board: the three open DBMS cards (`dbms-erd-merged`, `dbms-oct3-present`, `dbms-repo`, `KANBAN.html:588-598`) are accurate as of this pass; no stale card text found.
- Contract/Agreement entity: not found in any of `03-Data-Model.md:11-18`, `Group-5-DORMCARE-Proposal.md:154-169`, or `Joint-Concept:215-234` (IC-01).
- Trim target count: not found in `MASTER-PLAN.md`, `README.md`, `MEMORY.md`, or `07-Decisions.md` (OQ-C).
- Rubric/spec: not found in `DBMS/Project/`; only the grading split is cited secondhand in `MASTER-PLAN.md:25` (OQ-A).
- Estimates file: not found in `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, `03-Joint-Concept/` (EG-03; blueprint 11-wp:21 same result).
- DORMCARE PDF page count (14) and RENTRACK PDF page count (8): not independently verified in this pass; claims rest on `README.md:16` and `README.md:35`, with the MD slide counts matching.
- Reference complete: all 18 RENTRACK docs exist (directory scan); DORMCARE folder holds only the proposal MD and PDF; joint concept folder holds MD, DOCX, PDF.

---

## 17. Counts

- MG 5; PD 4; IC 10; DM 28; MIG 6; API 6; AUT 3; BIL 5; FE 3; DEM 3; OPS 2; SCH 2; EG 4; OQ 15; UC 5.
- Total register rows: 101.
- OQ1-OQ8: all eight present (section 14). Master-plan OQ-A through OQ-G: all seven present.
- Explicit must-includes and where they sit: stale merge-gating text MG-01..MG-05; duplicate DORMCARE slide PD-01; workflow naming PD-02; missing contract entity IC-01; header/naming mismatches sections 4, 5, 6, 7; migration numbering drift MIG-01; OQ1-OQ8 section 14.
- No source item was intentionally dropped. Items that could not be classified are in section 15.

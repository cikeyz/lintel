# 06 - Fused Product Brief - One Brand Over RENTRACK + DORMCARE

Status: DRAFT v1.0 for Carl's review. Date: 2026-10-02. Writer agent, documentation-architecture swarm (V2).
Write scope: this file only. Everything else was read-only.

This is the fused product brief that future charter (P1) and PRD (Q1) updates draw from. It fixes the merged product story, the module map, the role and permission matrix, the plug-in contract for the brand pack (file 04) and fusion options (file 03), and the exact charter/PRD section updates that consume it.

Consumption contract with the sibling V2 files:
- File 04 (brand pack) states: product requirements live in file 06; file 06 owns problem statement, goals, personas in full, numbered requirements, acceptance criteria, non-goals (`04v2:5`, `04v2:252`). This brief carries all of those at fused-product level. Number-level requirement wording still freezes in the Q1 PRD per `04SPEC:229`; where both apply, the brief is the framing authority and the PRD is the numbering authority until G1.
- File 04 also states what file 06 takes from it: positioning one-liner and ecosystem story, audience definitions, tagline pick, name ADR pointer, voice and tone (`04v2:242-252`). Section 4.2 wires that list.
- File 03 (fusion options) defines Options A/B/C and recommends A (`03v2:239`). Section 4.3 wires it, and sections 4.4-4.6 are the branch notes.

Not decided here: the brand name, the tagline, the logo, the fusion branch. This brief records status and wires the decisions; the deciders are file 04 (brand, `04v2:138`), file 03 plus Carl (architecture, `03v2:253-264`), and the G1 freeze (`MSTR:238-241`).

Conventions: plain markdown, hyphens only, no em dashes, no emoji (`MSTR:219`). Every factual claim carries a source key plus line. Analysis that no source states is marked [INF]; proposed content is marked [D].

## 0. Reading key

### 0.1 Markers (task rule: mark every element as new versus already covered)

- [C-01PRD] - the element already exists in `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` (the only PRD in the record).
- [C-04SPEC] - the element already exists in `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` (the requirements spec work package).
- [C-BOTH] - present in both.
- [NEW] - not present in either; introduced by this brief or by a cited V2 sibling artifact.
- [PARTIAL] - the substance exists in the two documents or their sources, but this fused form is new.

Every numbered subsection carries its marker in the heading. Section 6 is the consolidated register.

### 0.2 Source key (short codes used in citations)

| Code | Path |
|---|---|
| `MSTR` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| `JOINT` | `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` |
| `01PRD` | `DBMS/Project/01-RENTRACK-Group4/01-PRD.md` |
| `PROP` | `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` |
| `04SPEC` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/04-wp-requirements.md` |
| `03WPP` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/03-wp-pm-foundation.md` |
| `02v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` |
| `03v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| `04v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/04-brand-pack.md` |
| `05v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/05-naming-candidates.md` |
| `07v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/07-glossary.md` |
| `08v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/08-business-rules.md` |
| `11v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/11-workflows-rentrack.md` |
| `12v2` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/12-workflows-dormcare-integration.md` |
| `AUTH13` | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| `DD09` | `DBMS/Project/01-RENTRACK-Group4/09-Data-Dictionary.md` |
| `READY18` | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` |
| `API05` | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| `DM03` | `DBMS/Project/01-RENTRACK-Group4/03-Data-Model.md` |

Line numbers refer to the files as read on 2026-10-02. Re-verify an anchor if a source moves.

### 0.3 At a glance

| Question | Answer in this brief | Status |
|---|---|---|
| One product or two? | One product identity over two defendable subsystem apps or modules, depending on the fusion branch (section 4). The default reading under Scenario A is the approved model: two apps, two databases, REST only (`MSTR:31`, `READY18:31`). | Decided by 03v2 Option A recommendation (`03v2:239`); final call Carl + team |
| Product name | UNDECIDED. Placeholder `RENTRACK-DORMCARE` until the name ADR lands (`MSTR:49`, `04v2:34`). Five shortlisted candidates exist in `05v2:59-80`. | Open (file 04 owns, `04v2:100`) |
| Module map | M1 Rental and Billing, M2 Property Care, M3 Integration fabric (section 2). | [NEW] |
| Roles | Landlord, Admin/staff, Tenant, Maintenance (proposed), plus two service principals (section 3). | Matrix [NEW]; RENTRACK cells sourced |
| Charter/PRD updates | Section 5 gives per-section actions for all 9 charter sections (`03WPP:351-378`) and all 13 PRD sections (`04SPEC:221-237`). | [NEW] |

---

## 1. The merged product story under one brand

### 1.1 Problem [C-04SPEC for the merged narrative; ONE-brand framing NEW]

One condominium unit holds several rental arrangements at once: a solo studio renter, shared studio occupants, private rooms, shared bedrooms, bed spaces. Tenants share common areas and some utilities while other charges apply only to one room. Manual records cannot answer consistently: who occupies which space, what each tenant owes, how shared charges were divided, what property was damaged, whether the damage predates the current tenant, who occupied the space when it happened, and whether a vacant space is actually ready for the next tenant (`JOINT:15-19`, `01PRD:5-7`, `PROP:20-24`, `PROP:28-39`).

The merged problem statement in one line: variable occupancy plus shared costs plus tenant turnover make both the money and the condition of a shared condo unit hard to track truthfully at the same time (`JOINT:17-19`).

Why one brand: the financial facts and the condition facts are two views of the same physical space. A bill without condition evidence cannot settle a damage charge; a condition record without the ledger cannot say who pays. The integrated product exists so both questions get answered from one operating picture (`JOINT:280-286`). [NEW framing at product level; the two-system split is sourced.]

### 1.2 Users and the two functional domains as one ecosystem [PARTIAL]

The ecosystem has two functional domains under one product roof (`JOINT:21-27`):

| Domain | Job it does | Answer it owns | Today's name |
|---|---|---|---|
| Rental and Billing | occupancy, recurring rent, configured utility splits, payments, statements | "Who owes what, and why that amount" (`JOINT:28-32`, `JOINT:110-120`) | RENTRACK |
| Property Care | assets, condition records, damage workflow, repairs, preventive maintenance | "What condition is the space in, who pays for damage, is it fit and ready" (`JOINT:123-145`, `JOINT:156-180`) | DORMCARE |

They are one ecosystem, not two products, because they cross boundaries in both directions (`JOINT:182-200`):
- Move-out loop: RENTRACK detects a tenancy ending -> DORMCARE inspects and compares against the move-in baseline -> verified charge returns -> RENTRACK posts it on the final statement and settles (`JOINT:186-192`).
- Availability loop: DORMCARE records a serious unresolved issue -> restriction blocks the space from reassignment in RENTRACK -> after repair and clearance, RENTRACK returns it to AVAILABLE (`JOINT:194-200`).

The proof of the merge is this integration, not the logo (`04v2:26`).

### 1.3 Product goals [C-04SPEC for the goal sources; G-IDs NEW]

Goals merged from RENTRACK objectives 1-6 (`01PRD:15-22`), DORMCARE purpose (`JOINT:126`, `PROP:43-47`), and the joint automation list items 11-20 (`JOINT:204-213`). The IDs are this brief's [D]; the Q1 PRD carries final wording.

- G-1 Flexible occupancy truth: represent Property > Unit > Room > BedSpace and every assignment arrangement with capacity and overlap enforced (`01PRD:17`, `JOINT:36-45`, `JOINT:59-66`).
- G-2 Transparent recurring billing: generate rent and utility shares from landlord-configured rules, with the rule and inputs recorded per statement line (`01PRD:19-20`, `JOINT:68-96`).
- G-3 Derived, never typed, balances: paid/partial/unpaid/overdue computed from bills and payments (`01PRD:19`, `JOINT:70-76`).
- G-4 Condition history across tenant turnover: assets and condition snapshots persist without deleting previous records (`JOINT:130-133`, `PROP:47`).
- G-5 Verified financial consequences of damage: only landlord-verified, tenant-caused damage becomes a charge, posted to the tenant's final statement (`JOINT:147-154`, `JOINT:190-192`).
- G-6 Safe and ready space availability: unresolved serious maintenance restricts a space; clearance restores it (`JOINT:194-200`).
- G-7 One defensible build: the two subsystems stay independently defendable and integrate over a frozen contract (`JOINT:184-185`, `MSTR:31`).

### 1.4 Value proposition [PARTIAL; source narrative JOINT:280-286, not a section in 01PRD or 04SPEC]

Positioning one-liner, adopted from the brand pack candidate wording (`04v2:19-21`): a single product roof over two defendable systems, where RENTRACK runs the money and the beds, DORMCARE keeps the rooms livable, and the two agree on every peso.

For the landlord the value is one operating picture: the same tenancy that generates a statement also anchors the condition baseline and the verified-charge path, so neither the ledger nor the maintenance history is reconstructed from memory at move-out. For the tenant the value is a statement that shows how every peso was derived plus a damage process that distinguishes pre-existing condition from tenant-caused damage (`JOINT:156-164`, `JOINT:110-120`).

### 1.5 Brand rule: one identity, two subsystem names [NEW; inputs 04v2, 05v2]

- The ecosystem name is UNDECIDED as of this draft; the repo placeholder stays `RENTRACK-DORMCARE` per D2 (`MSTR:49`, `04v2:34`).
- RENTRACK and DORMCARE survive as subsystem names regardless of the ecosystem pick (`04v2:35`, `05v2:98`); they survive inside the repo as `rentrack/` and `dormcare/` folders (`MSTR:181-182`, `05v2:98`).
- Naming candidates and shortlist: RENTCARE, LEASECARE, ALAGAUPA, RENTKEEP, CARETRACK (`05v2:59-80`); criteria C1-C7 and the check procedure in `04v2:102-131`.
- In this brief and in all PRD/charter drafts, the product name is written as `[BRAND-NAME]` and resolves to the placeholder until the name ADR lands. No doc is edited in anticipation of a name (`05v2:95`, `04v2:139`).
- Never branded: migration filenames, OpenAPI paths, event names, database identifiers, `.env` keys, secrets; brand lives in display strings and committed SVG assets only (`04v2:228`). The rename blast radius must not include a contract path or migration (criterion C6, `04v2:109`).
- Brand acceptance checks (strategy, name, visuals, tokens, usage, placement) are A1-A6 in `04v2:274-279`; charter section 5 wires them.

### 1.6 Non-goals (unchanged union) [C-04SPEC]

The union of `01PRD:42-44`, `JOINT:263-270`, and `PROP:186-193` stands: no marketplace or applicant portal, no IoT or smart meters, no automatic legal fault, no fairness claims about allocation methods, no replacing condo administration or legal agreements, no unjustified AI, no shared database with DORMCARE under Scenario A. The master plan's deliberately-skipped list also stands (`MSTR:150-155`).

---

## 2. Module map: one product identity over two buildable modules

### 2.1 Module model [NEW]

| Module | Working name | Purpose | Code path | Owner |
|---|---|---|---|---|
| M1 Rental and Billing | RENTRACK (subsystem name survives, `04v2:35`) | Rental space configuration, occupancy, tenancy, rent, utility allocation, payments, statements, ledgers | `rentrack/` (`MSTR:181`) | Group 4 (`MSTR:40`) |
| M2 Property Care | DORMCARE (subsystem name survives, `04v2:35`) | Assets and condition, damage workflow, classification, move-in/move-out records, repairs, recurring detection, preventive maintenance, restriction and clearance truth | `dormcare/` (`MSTR:182`) | Group 5 (`MSTR:40`) |
| M3 Integration fabric | none (not a product name; the wire) | The four cross-boundary events, guards, reconcile, and the frozen contract | `contracts/` (`MSTR:180`) | Shared; single contracts owner (`MSTR:109-110`, `03WPP:292` candidate) |

M3 is a fabric, not a third product module: it owns no tables and no UI (`READY18:31`, `JOINT:184-185`). It is where the brand promise is proven ("the two agree on every peso", `04v2:19-21`).

### 2.2 Requirement architecture: FR blocks by module [PARTIAL; skeleton C-04SPEC 2.4-2.5, module grouping NEW]

The numbered requirement skeleton is fixed in `04SPEC:82-119` (FR-001..FR-025 candidates, freeze at G1). Module ownership of the blocks:

| Module | FR block | Content |
|---|---|---|
| M1 | FR-001..FR-008 | Spaces CRUD with capacity; tenancy lifecycle; rent generation; allocation 3 scopes x 5 methods; statements and derived balances; append-only history; integration umbrella; auth/RBAC plus service auth (`04SPEC:86-93`, `01PRD:26-33`) |
| M2 | FR-009..FR-019 | Asset/condition records; damage workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED; 4-way classification; move-in baseline vs move-out comparison; recurring detection 3+ in 6 months; preventive schedules; repairs; history/reporting; accounts; verified-charge production; restriction/clearance decision (`04SPEC:94-111`, `JOINT:128-180`) |
| M3 | FR-020..FR-024 (+ FR-025 candidate) | Inspection request OUT; verified charge IN; space restriction IN; space clearance IN; guards (HMAC, idempotency, ordering, stale, reconcile); FR-025 candidate overdue reminders (`04SPEC:112-117`) |

No requirement text changes are needed by the brand itself under Scenario A; the blocks already carry a Domain column for RENTRACK/DORMCARE/Integration in the RTM (`04SPEC:385`). Under Scenario B, FR-007 and FR-020..FR-024 need rewrite (section 4.5).

### 2.3 Entities and code ownership per module [C-04SPEC 2.6 for the cross-map; grouping presentational]

- M1 graded entities: 16 (`DM03:11-16`, `JOINT:219-233`): Property, Unit, Room/Space, Bed/Rental Space, Tenant, Tenancy, Rental Rate, Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation, Payment, Deposit/Settlement, Occupancy History. Infra, not graded: sessions, audit_log, outbox, inbox, app_user (`MSTR:38`, `DD09:132-156`).
- M2 entities: 14 (`PROP:154-169`, `JOINT:219-232`): Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History. No columns, keys, or cardinalities exist for these yet (`BLUEPRINT 02v1:49` via `03v2:53`); the merged ERD package must add them (`MSTR:94-95`).
- M3 owns contract artifacts, not entities: OpenAPI YAML, Zod schemas, event catalog, integration rules, golden fixture (`MSTR:107-110`). Scalar cross-system references only (`READY18:31`).

### 2.4 What "one product identity" means operationally [NEW]

1. Presentation: one name, one lockup, one ecosystem story in three sentences (`04v2:56-60`), repeated in README, deck, user manual, and title blocks (`04v2:215`).
2. Documentation: one charter, one PRD, one RTM, one C4 context; subsystem blocks stay inside them as M1/M2/M3 sections (`MSTR:86-88`, `02v2:64`).
3. Repo: one private repo recommended, with CODEOWNERS per subgroup (`MSTR:48`, `02v2:205-234`).
4. Runtime: unchanged separation under Scenario A; the identity does not merge databases or apps (`03v2:70`).
5. Authorship stays visible: Group 4 owns M1, Group 5 owns M2, the 8-person team owns M3 and the docs (`MSTR:40`, `03v2:71`).

### 2.5 Scenario sensitivity [NEW]

The module map is stable across scenarios, but its meaning changes: under Scenario A the modules are two apps with a REST seam; under Scenario B they are two internal packages in one app and one database. See sections 4.4-4.6. The brief is written so the story, roles, and charter/PRD updates can be applied to either branch with the stated deltas.

---

## 3. Roles and the full permissions matrix

### 3.1 Role inventory and persona definitions [PARTIAL; personas C-04SPEC 3.4, matrix NEW]

Consolidated principal set for the merged product. RENTRACK's role enum is `landlord|admin|tenant` plus two non-user principals (`AUTH13:7`, `08v2:217`); DORMCARE's account model stops at "landlord/admin accounts and basic role-based access" (`PROP:175`, `JOINT:240-241`), so its cells are proposed where noted.

1. Landlord / Property Owner-Operator (primary persona). Goals: configure spaces, rates, and allocation rules; assign and transfer tenants; run billing; read statements and history (`01PRD:11`); verify damage and authorize repair or resolution (`PROP:69-71`); review recurring flags (`PROP:137`); configure preventive schedules (`PROP:145`). Scoped by the `user_property_access` grant table, never by request input (`AUTH13:7`, `DD09:138`).
2. Admin / Staff (one role; the admin role covers the PRD staff wording, `AUTH13:7`). Goals: landlord capabilities on any property plus overrides, audit view, user management (`01PRD:12`); grant and revoke property access (`DD09:138`); act on reconciliation alerts (`READY18:35`). Never enumerable by landlord; tenant_id is admin-managed (`AUTH13:31`).
3. Tenant (secondary persona). Goals: read own statement and balance only (`01PRD:13`, `AUTH13:29`); submit a structured damage or issue report (`PROP:67`, `JOINT:141`); receive the final statement with a verified charge and deposit settlement (`JOINT:192`, `DD09:114-116`). Scope comes from `users.tenant_id`, never from parameters (`AUTH13:27`, `08v2:218`).
4. Maintenance administrator / maintenance staff (DORMCARE-side role; open RQ-06, `04SPEC:463`). The joint concept names the DORMCARE system's primary user as "Landlord / maintenance administrator" (`JOINT:25-26`), and the merged glossary fixes the term as "Maintenance administrator | Primary DORMCARE user" (`07v2:26-29`). Workflow sources name the verifier as "landlord or authorized staff" (`PROP:69`, `JOINT:143`); the repairer is unnamed in all sources (gap, `12v2:133`) and the closer defaults to the verifier (inference, `12v2:134`). Goals per the draft persona: verify an issue, record repair action and cost, execute preventive tasks and mark overdue items (`04SPEC:248`, sourcing `PROP:69-70`, `PROP:146-147`). Whether this is a distinct account role is unresolved (RQ-06); no DORMCARE role enum, session model, or permission list exists on file.
5. Service principal: DORMCARE system (HMAC). Inbound scoped writes to RENTRACK; see 3.5 (`AUTH13:7`, `AUTH13:33-37`, `08v2:217`).
6. System worker (in-process). Outbox, cleanup, sweeps, reconcile support; not a user role (`AUTH13:7`, `DD09:150`, `08v2:217`).

Markers: roles 1-3 and 5-6 [C-01PRD for FR8/01PRD:11-13; C-04SPEC for personas]; persona 4 [PARTIAL, draft in 04SPEC:248]; the per-capability bindings [NEW].

### 3.2 Capability catalog [NEW]

Capability IDs are this brief's [D], one row per cell-check below. They are worded at product capability level, not endpoint level.

- C-M1-01 Configure property, unit, room, bed and capacities.
- C-M1-02 Configure rental rates.
- C-M1-03 Configure allocation rules (3 scopes x 5 methods).
- C-M1-04 Assign, transfer, close tenancy.
- C-M1-05 Run billing cycle.
- C-M1-06 Record payment.
- C-M1-07 View statements.
- C-M1-08 Export statements.
- C-M1-09 Manage users, roles, and property grants.
- C-M1-10 Read audit log.
- C-M1-11 View occupancy and space status.
- C-M1-12 Manual restriction/clearance override.
- C-M1-13 Ingest verified charges (service).
- C-M1-14 Ingest restriction/clearance (service).
- C-M1-15 Send inspection request (service).
- C-M1-16 Auth me/logout.
- C-M1-17 Ops jobs and reconcile.
- C-M1-18 Reminders/overdue (FR-025 candidate, open RQ-12; `04SPEC:117`, `04SPEC:469`).
- C-M2-01 Asset registry management.
- C-M2-02 Condition records and move-in baseline.
- C-M2-03 Submit damage/issue report.
- C-M2-04 Verify issue.
- C-M2-05 Classify damage (4-way).
- C-M2-06 Record repair action and cost.
- C-M2-07 Configure preventive schedules.
- C-M2-08 Execute/complete maintenance tasks.
- C-M2-09 Perform move-in/move-out inspection.
- C-M2-10 Verify chargeable damage / authorized resolution.
- C-M2-11 Emit verified charge, restriction, clearance (service).
- C-M2-12 View condition/repair history and dashboards.
- C-M2-13 Manage DORMCARE accounts.
- C-M2-14 Review recurring-maintenance flags.

### 3.3 Permissions matrix, M1 Rental and Billing [NEW consolidated; cells sourced]

Cell values: `Scoped` = allowed within granted properties; `Any` = all properties; `Own` = own records only; `Deny` = forbidden; `Only` = the sole principal for that action; `D` = proposed here [D]; `X` = not defined in any source read.

| Capability | Landlord | Admin/staff | Tenant | DORMCARE service | System worker | Evidence |
|---|---|---|---|---|---|---|
| C-M1-01 Configure structure | Scoped | Any | Deny | Deny | Deny | `AUTH13:7` (full write within assigned only), `AUTH13:55` (inventory audited), `01PRD:11,26` |
| C-M1-02 Configure rates | Scoped | Any | Deny | Deny | Deny | `01PRD:11`; `DD09:57` (writes LANDLORD) |
| C-M1-03 Allocation rules CRUD | Scoped | Any + global NULL-property rules | Deny | Deny | Deny | `AUTH13:29`, `AUTH13:31`; `DD09:79` |
| C-M1-04 Tenancy writes | Scoped | Any | Deny | Deny | Deny | `AUTH13:29`; `01PRD:27`; `11v2:17` |
| C-M1-05 Run billing cycle | Scoped | Any | Deny | Deny | Runs the batch tx | `AUTH13:29`; `01PRD:28`; `11v2:108` |
| C-M1-06 Record payment | Scoped | Any | Deny | Deny | Deny | `AUTH13:29`; `01PRD:28`; `11v2:252` (no tenant self-payment path found) |
| C-M1-07 View statements | Scoped | Any | Own only | Deny | Deny | `AUTH13:29`; `01PRD:13`; `08v2:125` (BR-STMT-04) |
| C-M1-08 Export statements | Scoped | Any | Own only | Deny | Deny | `AUTH13:29` (statements export same) |
| C-M1-09 Users and grants | Deny | Only | Deny | Deny | Deny | `AUTH13:29`; `DD09:136-138`; LAST_ADMIN 409 (`AUTH13:29`) |
| C-M1-10 Audit log read | Deny | Only | Deny | Deny | Deny | `AUTH13:29`; `DD09:146`; `08v2:231` (BR-AUTH-15) |
| C-M1-11 View occupancy | Scoped | Any | X | Deny | Deny | `01PRD:11`; `AUTH13:25`; tenant view not stated |
| C-M1-12 Restriction/clearance override | Read-only | Override with reason + audit | Deny | Scoped writes | Deny | `AUTH13:29`; `08v2:209` (BR-RES-05) |
| C-M1-13 Verified-charge ingest | Deny | Deny | Deny | Only (charges scope) | Deny | `AUTH13:29,37`; `API05:23`; `08v2:222` |
| C-M1-14 Restriction/clearance ingest | Deny | Override only | Deny | Only (restriction scope) | Deny | `AUTH13:29,37`; `08v2:209` |
| C-M1-15 Send inspection request | Trigger (with tenant system) | Trigger | No | Signed by RENTRACK credential | Sends via outbox | `AUTH13:37`; `READY18:13,35` |
| C-M1-16 Auth me/logout | Yes | Yes | Yes | n/a (HMAC) | n/a | `AUTH13:29` |
| C-M1-17 Ops jobs/reconcile | Deny | Reads alerts | Deny | Pull target | Runs jobs | `AUTH13:7,17`; `READY18:35-36`; `DD09:150-154` |
| C-M1-18 Reminders/overdue | X (candidate) | X | Deny | Deny | Generates | FR-025 candidate, RQ-12 (`04SPEC:117,469`); `DD09:150` outbox topic `reminder` |

Cross-cutting RENTRACK rules (apply to every cell and enforced in the same SQL as the read/write, never check-then-use): out-of-scope existing object returns 404 with no field values; wrong-capability route returns 403; secondary body ids scoped like path ids; strict Zod; codes are labels, never authz inputs (`AUTH13:25-27,31`, `08v2:219-221`). Session scope values are `all | properties ids | self tenantId` captured at login (`DD09:142`, `AUTH13:17`). The 4-case role test matrix (in-scope allow, cross-scope deny, escalation deny, auth-state deny) runs per role after any scope or route change (`AUTH13:69-73`, `08v2:237`).

### 3.4 Permissions matrix, M2 Property Care [PARTIAL; workflow actors sourced, account model not found]

Cell values as in 3.3, plus `D-src` = a [D] proposal derived from a cited workflow sentence. No DORMCARE role enum, session model, or permission list exists in any source read; the merged RBAC set (`AUTH13:7`) is RENTRACK-side and is applied here as the working assumption until Group 5 authors their side (`OQ-F`, `MSTR:310`).

| Capability | Landlord | Admin/staff | Tenant | Maintenance (proposed) | RENTRACK service peer | Evidence |
|---|---|---|---|---|---|---|
| C-M2-01 Asset registry | D-src Yes | D-src Yes | Deny | D | Deny | `PROP:47`; scope line `PROP:175` |
| C-M2-02 Condition records / baseline | D-src Yes | D-src Yes | X | D | Deny | `PROP:109-112`; `JOINT:160-161` (BR-COND-03) |
| C-M2-03 Submit damage report | Yes | D | Yes | D | Deny | `PROP:67`, `JOINT:141`, `08v2:165` (BR-DMG-01) |
| C-M2-04 Verify issue | Yes | Yes (authorized staff) | Deny | D (if staff) | Deny | `PROP:69`, `JOINT:143` |
| C-M2-05 Classify damage | Yes | Yes at verification | Deny | D | Deny | `PROP:69,81-86`; `JOINT:151-154`; setter mechanics open (R2 OQ-12 via `03v2:262`) |
| C-M2-06 Record repair action + cost | X | X | Deny | D | Deny | `PROP:70`; repairer unnamed in all sources (`12v2:133`); `04SPEC:248` proposes maintenance staff |
| C-M2-07 Configure preventive schedules | Yes | D | Deny | D | Deny | `PROP:145`, `JOINT:177`, `12v2:397` (landlord or maintenance administrator), `08v2:195` (BR-MNT-02) |
| C-M2-08 Execute maintenance tasks | X | X | Deny | D | Deny | `PROP:146-148`; actor not stated; overdue flags go to the landlord or maintenance administrator (`12v2:397`) |
| C-M2-09 Move-in/move-out inspection | D-src Yes | D-src Yes | X | D | Triggers move-out request | `PROP:110-116`, `JOINT:188-189`; DORMCARE inspector = landlord or maintenance administrator (`12v2:200`) |
| C-M2-10 Verify charge / authorized resolution | Yes | D (authorized) | Deny | D | Deny | `JOINT:190`, `PROP:71,83`; closer defaults to landlord or authorized staff (`12v2:134`); `08v2:171` (BR-DMG-07) |
| C-M2-11 Emit charge/restriction/clearance | n/a | n/a | n/a | n/a | DORMCARE system only | `JOINT:191,197,199`; `READY18:15`; `08v2:174` (BR-DMG-10) |
| C-M2-12 View history/dashboards | Yes | Yes | X | X | Deny | `PROP:181-182`, `JOINT:251`, `08v2:197` (BR-MNT-04) |
| C-M2-13 Manage accounts | Yes (admin accounts) | Yes (basic RBAC) | X | X | n/a | `PROP:175`, `JOINT:240-241`; scope undefined |
| C-M2-14 Review recurring flags | Yes | D | Deny | D | Deny | `PROP:129,137`, `JOINT:168` |

### 3.5 Service principals and scope matrix [C-01PRD FR8 and C-04SPEC FR-024 at requirement level; consolidated matrix NEW]

| Principal | Direction | Scope / rule | Evidence |
|---|---|---|---|
| DORMCARE service to RENTRACK | IN verified-charges | Scope `dormcare:charges:write` required | `AUTH13:37`, `AUTH13:29`, `API05:23` |
| DORMCARE service to RENTRACK | IN space-restrictions + space-clearances | Scope `rentrack:restriction:write` required | `AUTH13:37`, `API05:23` |
| RENTRACK to DORMCARE | OUT inspection-requests | Signed by the RENTRACK credential; DORMCARE enforces its side | `AUTH13:37`, `READY18:13` |
| Any service | All routes | Default deny: a new inbound route needs a scope-map entry plus a contract change first | `AUTH13:37` |
| Auth mechanics | All service calls | HMAC-SHA256 canonical string; 5-minute skew reject; nonce replay store; kid dual-slot rotation; OAuth2 later with unchanged scope strings | `AUTH13:33-41,43`, `API05:23`, `READY18:17` |
| Rate limits | Inbound service | 120/min burst 40, all-route IP 600/min burst 100; never disabled for demo | `AUTH13:47` |
| System worker | Internal | Outbox retry/backoff, session and nonce cleanup, reconcile support; in-process, no HTTP credential | `AUTH13:7`, `DD09:150-154`, `READY18:35` |

### 3.6 Role gaps and recommendations [NEW]

1. DORMCARE RBAC is specified only as "landlord/admin accounts and basic role-based access" (`PROP:175`, `JOINT:240-241`); the merged rule catalog records the same open item (C13, `08v2:257`). Recommendation [D]: file 08v2's rule set (BR-AUTH-01..23) applies to M1 first; Group 5 authors the M2 equivalent before G1, or the PRD marks M2 roles as TBD pending OQ-F (`MSTR:310`).
2. Maintenance Staff is one open persona (`04SPEC:248`, RQ-06) and one open permission set. Recommendation [D]: decide RQ-06 at G1; if distinct, add role `maintenance` to the M2 matrix and mirror the RENTRACK session model; if not, fold into admin/staff.
3. Tenant damage reporting is open (RQ-07, `04SPEC:464`). Recommendation [D]: keep tenant submission in scope (it is sourced at `PROP:67` and `JOINT:141`) but do not create a DORMCARE tenant account until an account model exists.
4. Cross-module identity: under Scenario A, each app has its own session model; RENTRACK's is fully specified (`AUTH13:17-21`, `DD09:142`), DORMCARE's is not found. A single sign-on requirement would be new scope; no source requires it (`X`). Cross-reference: BR-AUTH-01 principal list (`08v2:217`).
5. If Scenario B or C is chosen, the service-principal layer loses its wire meaning; permissions become internal authorization checks and the matrix above becomes the only complete role spec. That conversion has no source design and must be added to the Q1 open questions (section 7, OQ-R3).

---

## 4. Plug-in contract: brand pack (04), fusion options (03), two scenarios

### 4.1 Dependency picture and single-source rules [NEW]

```
05v2 naming candidates -> 04v2 brand pack -> this brief (story, personas, name placeholder)
03v2 fusion options   -> this brief (branch notes) -> charter (P1) + PRD (Q1)
02v2 doc architecture -> repo tree, doc map, branch A/B definitions
08v2 business rules   -> permissions matrix cells (BR-AUTH-06 etc.)
11v2 workflows        -> role-action evidence (W1-W7)
```

Rules:
- Brand facts come only from file 04 (`04v2:252`: if file 06 needs a brand fact not present there, the gap returns to the pack as a revision, not as an invention here).
- Architecture options come only from file 03; the recommended default is Option A (`03v2:239`) and the decision questions are `03v2:255-264`.
- This brief introduces no new entities, endpoints, names, or numbers; it is the framing layer between the analysis files and the charter/PRD (`03v2:268`, `04v2:252`).

### 4.2 What this brief takes from the brand pack (file 04) [NEW]

Per `04v2:244-252`, taken by reference, not re-derived:
1. Positioning one-liner and the three-sentence ecosystem story -> brief 1.1, 1.2, 1.4 (`04v2:19-21,56-62`).
2. Audience definitions -> brief 3.1 personas (landlord primary, tenant secondary, maintenance tertiary, panel as grading audience; `04v2:37-52`).
3. Tagline: PLACEHOLDER until one of T1-T6 is picked (`04v2:83-94`); candidate taglines may appear only where the brand pack allows (deck cover, at most once in UI; `04v2:85`).
4. Name: `[BRAND-NAME]` placeholder resolves to `RENTRACK-DORMCARE` until the name ADR; "working identity" footnote rule applies to the Oct 3 deck (`04v2:100,137,249`, `05v2:88`).
5. Voice and tone -> copy constraints for all product writing (plain, accountable, calm about conflict; banned: em dashes, emoji, color-alone status, blame verbs, fairness and legal claims; `04v2:68-81`).
6. Brand acceptance A1-A6 (`04v2:274-279`) become charter objective checks (brief 5.2 item 2).

### 4.3 What this brief takes from the fusion options (file 03) [NEW]

1. The distinction that governs everything: the prof required trim plus pre-move-in integration plus repo plus re-presentation; the new-brand direction is Carl's, with no file anchor; therefore the brand is additive unless the team explicitly changes architecture (`03v2:26-39`).
2. The accepted model any option must reckon with: two apps and databases, REST only, scalar refs, no shared tables (`JOINT:184-185`, `MSTR:31`, `READY18:31` via `03v2:41-47`).
3. Options: A umbrella over two apps (`03v2:60-113`), B single fused app (`03v2:115-168`), C two apps + one shared DB (`03v2:170-218`); comparison at `03v2:220-235`; recommendation A at `03v2:237-249`; decision questions Q1-Q10 at `03v2:251-264`.
4. Default if unanswered: Option A, placeholder name (`03v2:255-257` defaults).

### 4.4 Branch note, Scenario A: umbrella brand over two apps (recommended) [NEW]

Definition: Scenario A = `03v2` Option A = `02v2` Branch A (`02v2:205-234`, `03v2:60-66`). One product name above RENTRACK and DORMCARE, each retaining its own app and database, integrating only over REST. One repo, one grade, one link.

What the brief applies without change:
- Story, goals, value proposition (section 1) as written.
- Module map (section 2) as two apps plus the wire.
- Role and permission matrices (section 3) as two RBAC surfaces plus the service principals; RENTRACK surface fully sourced, DORMCARE surface pending Group 5.
- The integration fabric keeps all four events, guards, stub, live-switch, and reconcile (`READY18:11-27,35`).

Charter/PRD deltas under A (section 5 applies as written):
- Charter: identity objective plus brand A1-A6 checks; deliverables map M1 to Group 4, M2 to Group 5, M3 to the contracts owner.
- PRD: covers, glossary, one naming ADR; no FR statement changes; the two-diagram ERD package plus boundary page (`03v2:229`); Reading A baseline with B as carrier (`MSTR:54`, `R2:412` via `03v2:86`).

Risks and dependencies: RK1 Oct 3 sprint, RK6 availability, RK10 unknown rubric, the five V2 ERD blockers, Group 5 authorship lag (`03v2:112`); Group 5 input by 4:30 PM on Oct 3 (`MSTR:331`). Effort is the lowest of the options because the brand delta is covers, glossary, one ADR, one slide (`03v2:110`).

### 4.5 Branch note, Scenario B: single fused product (not recommended, recorded) [NEW]

Definition: Scenario B = `03v2` Option B = `02v2` Branch B (`02v2:236-253`, `03v2:115-121`). One app, one database, one UI, one merged ERD of roughly 30 entities; the REST boundary, HMAC service auth, inbox/outbox, seq ordering, stub, and reconcile are deleted or reduced to in-process calls (`03v2:120`). It repeals the locked fence (`READY18:31`) and voids the approved two-system story (`JOINT:184-185`), so it must be presented as a change request, not a continuation (`03v2:47,226`).

What changes in this brief under B:
- Section 2: M1 and M2 become internal modules/packages of one app; M3 stops being a product seam and becomes internal function boundaries; `contracts/` is deleted or shrunk to internal routes (`02v2:247`, `03v2:132-133`).
- Section 3: the service-principal matrix (3.5) loses its wire meaning; permission rows must be re-expressed as internal authorization checks in one session model. The DORMCARE RBAC gap (3.6 item 1) becomes critical because there is no service boundary to defer behind. Single sign-on and one role enum become required design work with no source on file.
- Section 1: story unchanged in content, but the "two defendable systems" goal G-7 must be reworded or dropped; the integration proof becomes an internal transaction story.
- Requirements: FR-007 and FR-020..FR-024 are rewritten or demoted; C3/C4 and the stub are deleted or demoted (`03v2:132-133`); the RTM traces to one schema instead of entities-plus-events.
- ERD: one ~30-entity diagram; DORMCARE's 14 entities have no columns yet, so their design plus the RENTRACK 08-vs-09 reconciliation land in one diagram; the V2 blockers widen across DORMCARE joins (`03v2:141-143`).
- Charter/PRD deltas: per-subgroup deliverable rows collapse into module owners; the cross-group contract-change RACI row is replaced by single-schema migration ownership; contracts/QA/ops sections shrink (`03v2:131-134`, `02v2:253`).
- Cost: highest effort, poorest reversibility, and a re-presentation that must defend abandoning the approved model in front of the panel with roughly one modeling night available (`03v2:160-168`, `02v2:253`).

Trigger to adopt: only if the prof orders it at Oct 3 or the team records a superseding ADR with Group 5 consent (`03v2:247,256`). Until then this section is a contingency map, not a plan.

### 4.6 Option C mapping note: two apps over one shared database [NEW]

`03v2` defines a third option: two applications reading and writing one shared PostgreSQL database, with variants C1/C2/C3 (`03v2:170-176`). It is not one of the two scenarios this brief's branch notes are written around, but if chosen: apply Scenario A's story, brand, and charter deltas, plus Scenario B's data-permission consequences (fractional table ownership instead of system ownership; migration ownership and approver role; contract keep-or-delete ruling per endpoint; `03v2:185-186,198,204-206`). The brief's module map stays valid as two apps; the permission matrix gains a shared-schema ownership column that does not exist yet.

### 4.7 What survives unchanged in every scenario [NEW]

The brand and branch choice must not touch: A1-A6 exactness and test anchors (`01PRD:48-53`, `MSTR:32`); the DORMCARE workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED and the 4-way classification (`MSTR:33`, `JOINT:139,149-154`); the allocation scopes and methods and the per-line rule display (`JOINT:84-96`); integer-centavo money with Largest Remainder and tenancy_id ASC tiebreak (`MSTR:30`); append-only history and the audit log (`01PRD:31`, `DD09:5,146`); the never-shared-DB fence while Scenario A stands (`READY18:31`); subsystem names and contract paths (`04v2:35,228`).

---

## 5. Exact charter and PRD section updates that consume this brief

### 5.1 How to use this section [NEW]

Both documents have fixed section lists. Charter: nine sections, mirrored from `MSTR:75` and detailed in `03WPP:351-378`; file path `docs/00-pm/charter.md` (`02v2:48`). PRD: thirteen sections from `04SPEC:221-237`; file path `docs/01-requirements/prd.md` (`02v2:64`). Each row below names the section, the action (replace, extend, or add), and the content source in this brief. Apply after the brand name and branch status are known; nothing here requires the name to be final (placeholders resolve at the name ADR, `04v2:139`).

### 5.2 Charter updates (`docs/00-pm/charter.md`)

| # | Charter section (`03WPP`) | Action | Consume from this brief | Notes |
|---|---|---|---|---|
| 1 | Purpose (`03WPP:353-355`) | Extend | 1.1, 1.2, 1.4; brand pack `04v2:19-21` | Keep course context; add "one product roof over two defendable systems" |
| 2 | Objectives + measurable success criteria (`03WPP:356-360`) | Extend | 1.3 G-1..G-7; 3.3-3.5 matrices; brand acceptance `04v2:274-279` | Keep A1-A6 and the DORMCARE must-survive list; add identity criteria and the brand checks A1-A6 |
| 3 | In/out scope (`03WPP:361-365`) | Extend | 1.6; 2.1 module map | Add "the brand is a presentation layer, not a scope item"; keep the non-goals union and MoSCoW ceiling |
| 4 | Deliverables per subgroup (`03WPP:366-368`) | Extend | 2.1, 2.4 | M1 -> Group 4, M2 -> Group 5, M3 -> shared contracts owner; add the brand deliverable and its owner (`04v2:266-268`) |
| 5 | Milestone summary (`03WPP:369-370`) | Extend | 1.5; `04v2:137` | Add: float naming finalists at Oct 3 ("working identity"), decide by G1; name ADR precedes the repo rename |
| 6 | Roles + authority (`03WPP:371-372`) | Replace the informal lines | 3.1, 3.6 | Product roles are not an org chart; add the brand owner and contracts owner; keep Carl as merge authority |
| 7 | Stakeholders (`03WPP:373-374`) | Extend | 3.1 | Distinguish product roles (tenant, maintenance) from governing stakeholders (8 members, instructor) |
| 8 | Top risks (`03WPP:375-376`) | Add rows | 4.4-4.6; `03v2:245`; `04v2:88` | Add: name slip/drift (default interim name), RQ-06 role ambiguity, scenario-pivot risk, brand-deliverable slippage; keep RK1-RK10 as the base |
| 9 | Sign-off line (`03WPP:377-378`) | No change | n/a | The brand name is not a sign-off blocker; placeholder resolves later |

### 5.3 PRD updates (`docs/01-requirements/prd.md`)

| # | PRD section (`04SPEC:221-237`) | Action | Consume from this brief | Notes |
|---|---|---|---|---|
| 1 | Document control | Extend | 1.5; 2.1; 4.3 | Add: product name field (`[BRAND-NAME]` or placeholder), module map pointer, brand pack pointer (`04v2`), fusion branch status (`03v2`) |
| 2 | Problem statement | Extend | 1.1 | Keep the merged narrative and the one-paragraph answer box; add the money-condition loop sentence |
| 3 | Goals and objectives | Extend | 1.3 G-1..G-7 | Keep the merged measurable set; add the one-defensible-build goal G-7 |
| 4 | Scope | Extend | 1.6; 2.1-2.3 | 4.1 in-scope lines map to M1/M2/M3; 4.2 non-goals unchanged; 4.3 deferred unchanged |
| 5 | Personas and roles | Replace the placeholder set | 3.1, 3.6 | Resolve RQ-06 (maintenance) and RQ-07 (tenant reporting); service principals listed as system actors, not personas (`04SPEC:250`) |
| 6 | System context and boundaries | Extend or rewrite | 4.4, 4.5 | Under Scenario A keep the two-app boundary text; under B rewrite the boundary as internal modules |
| 7 | Functional requirements | Regroup | 2.2 | Group FR-001..008 M1, FR-009..019 M2, FR-020..024 M3 (+025 candidate); statement text unchanged under A; FR-007/020..024 rewrite under B |
| 8 | Non-functional requirements | No change | n/a | No brand NFRs; identity consistency is a documentation acceptance check, not an NFR [D] |
| 9 | Data requirements | Extend | 2.3 | Add the entity-ownership-by-module table; D1/D2 pointers unchanged; no new entities |
| 10 | Acceptance criteria | Extend | 2.4; `04v2:274-279` | Keep A1-A6, AC-D1..AC-D6, AC-I1..AC-I4; add AC-B1 [D]: one product name plus subsystem labels on README, deck, user manual, and title blocks |
| 11 | Open questions | Add rows | section 7 | Brand OQ-1..OQ-6 (`04v2:306-311`), fusion Q1-Q10 where brief-relevant, RQ-06/RQ-07, DORMCARE RBAC authorship |
| 12 | Glossary | Add terms | 1.5, 3.1 | Add: product-name placeholder, M1/M2/M3 labels, role names; keep space hierarchy, tenancy, allocation, workflow terms unchanged |
| 13 | Source map and traceability pointer | Extend | section 8 | Add this brief, `03v2`, `04v2`, `05v2` to the source list; RTM stays authoritative for trace rows |

### 5.4 Light touches outside charter/PRD [NEW]

- RTM (`docs/01-requirements/rtm.md`): Domain column already supports RENTRACK/DORMCARE/Integration/Shared (`04SPEC:385`); no ID changes. Optionally add a Module column, values M1/M2/M3. IDs never change or renumber (`02v2:188`).
- Use cases (`docs/01-requirements/use-cases.md`): actor list should use the role names in 3.1 (landlord, admin/staff, tenant, maintenance if confirmed; service systems as system actors) (`04SPEC:324-326`).
- ERD/data docs: the module map does not change entity design; keep `02v2:219-231` paths.
- UI/brand docs: file 13 consumes the brand pack directly (`04v2:254-264`); this brief only supplies the story and role names.

### 5.5 Sequence and owners [NEW]

1. Carl confirms the fusion branch default (A) and the name process; both feed the name/branch ADRs (`03v2:255-256`, `04v2:100`).
2. `[BRAND-NAME]` resolves when the name ADR lands; until then every consumer uses the placeholder (`04v2:139`).
3. Charter and PRD edits land in Phase 1 before G1 (`MSTR:238-241`, `03WPP:409`); the PRD needs a Group 5 sign-off on the M2 block (`04SPEC:68-70`).
4. Any post-freeze identity change routes through the change log (P5, `MSTR:79`).

---

## 6. New vs covered register

Status legend as in 0.1. "Evidence" is where the covered element already lives; "Note" says what this brief adds.

| # | Element | Status | Evidence | Note |
|---|---|---|---|---|
| E1 | Merged problem statement | [C-04SPEC] | `04SPEC:224` (section spec item 2); `01PRD:5-7`; `JOINT:17-19` | One-brand framing added in 1.1 |
| E2 | Users / personas | [C-04SPEC] | `04SPEC:243-251` (personas 1-4) | Role-permission bindings are new (3.3-3.5) |
| E3 | Product goals | [C-04SPEC] | `04SPEC:225` (goals merge); `01PRD:15-22` | G-IDs and the G-7 defensibility goal are new |
| E4 | Value proposition | [PARTIAL] | Sources only: `JOINT:280-286`; no section in `01PRD` or `04SPEC` | Section 1.4 is the first product-level statement |
| E5 | Non-goals | [C-04SPEC] | `04SPEC:226` | Unchanged; restated for the brand layer |
| E6 | One-brand rule and name placeholder | [NEW] | V2 siblings only: `04v2:34-35`, `05v2:59-98` | Not in `01PRD`/`04SPEC` |
| E7 | Module map M1/M2/M3 | [NEW] | Domain blocks exist at `04SPEC:229`; no product module map | Section 2 |
| E8 | FR blocks by module | [PARTIAL] | `04SPEC:82-119` (skeleton), `04SPEC:385` (Domain column) | Grouping and module framing new |
| E9 | Entity ownership by module | [C-04SPEC] | `04SPEC:123-149` (entity cross-map) | Presentational regrouping only |
| E10 | Role inventory | [PARTIAL] | `01PRD:11-13`; `04SPEC:243-251` | Consolidated principal set new; maintenance role still open |
| E11 | M1 permissions matrix | [NEW] | Cells from `AUTH13:29,37`, `DD09:136-156`, `08v2:217-237`; not in `01PRD`/`04SPEC` beyond FR8 | Section 3.3 |
| E12 | M2 permissions matrix | [PARTIAL] | Workflow actors `PROP:67-71`, `JOINT:141-145`; requirement `04SPEC:109` (FR-017) | Account-level cells proposed; gaps marked |
| E13 | Service principal scopes | [C-BOTH] | `01PRD:33` (FR8); `04SPEC:116` (FR-024), `04SPEC:261` (NFR-SEC-002) | Consolidated matrix and principal table new |
| E14 | Cross-cutting authz rules | [NEW] | `AUTH13:25-31`, `08v2:219-221`; not in the two named docs | Section 3.3 footer |
| E15 | DORMCARE RBAC gap | [PARTIAL] | `PROP:175`; `08v2:257` (C13); `04SPEC:463-464` (RQ-06/07) | Gap statement and recommendations new |
| E16 | Brand pack plug-in | [NEW] | `04v2:5,244-252` | Section 4.2 |
| E17 | Fusion options plug-in | [NEW] | `03v2:60-264` | Section 4.3 |
| E18 | Scenario A branch note | [NEW] | Defined at `02v2:205-234`, `03v2:60` | Section 4.4 |
| E19 | Scenario B branch note | [NEW] | Defined at `02v2:236-253`, `03v2:115` | Section 4.5 |
| E20 | Option C mapping note | [NEW] | `03v2:170-218` | Section 4.6 |
| E21 | Cross-scenario invariants | [C-BOTH for the listed items] | `01PRD:48-53`; `JOINT:139-154`; `MSTR:30-33` | Collected into one checklist at 4.7 |
| E22 | Charter section updates | [NEW] | Charter spec `03WPP:351-378` | Section 5.2 |
| E23 | PRD section updates | [NEW] | PRD spec `04SPEC:221-237` | Section 5.3 |
| E24 | AC-B1 identity acceptance | [NEW] | Brand acceptance A1-A6 exist at `04v2:274-279`; not an acceptance criterion in `01PRD`/`04SPEC` | Section 5.3 item 10 |

---

## 7. Open questions with owners

Brand and naming (source: `04v2:306-311`):
- OQ-B1 Name forum: does the panel want input on the ecosystem name, or is it team-internal. [Carl, Oct 3]
- OQ-B2 "Working identity" footnote acceptable on the v2 deck. [Carl + Group 5 deck owner, Oct 3 morning]
- OQ-B3 Dark surfaces: product or deck/sheet only. [Team, Phase 1; file 13 + Decisions log]
- OQ-B4 Filipino tagline wanted at all. [Team, Phase 1]
- OQ-B5 Brand owner and Group 5 reviewer named. [Carl, Phase 0]
- OQ-B6 Brand doc numbering route (`docs/06-brand/` vs `docs/08-brand/` conflict between `04v2:239` and `02v2:148`). [Whoever finalizes the repo tree, Phase 1]

Architecture (source: `03v2:255-264`, brief section 4):
- OQ-A1 Fusion meaning locked: A, B, or C (with C variant). [Carl + Group 5; default A]
- OQ-A2 Name plus subsystem naming survival. [Carl; default placeholder]
- OQ-A3 One UI or two, one DB or two, stated separately. [Carl; default two and two]
- OQ-A4 Combined-ERD scope the prof will grade. [Prof at Oct 3; default two diagrams + boundary]
- OQ-A5 Space-grain rule and the V2 ERD blockers before any freeze. [Team + prof; `MSTR:327`]

Roles (sources: `04SPEC:463-464`, `MSTR:310`):
- OQ-R1 Is Maintenance Staff a distinct role. [Team, G1; RQ-06]
- OQ-R2 Does tenant damage reporting keep its own tenant-facing path. [Team, G1; RQ-07]
- OQ-R3 If Scenario B or C is chosen, who designs the unified authorization model, and does a single sign-on requirement enter scope. [Team + Carl; new, no source]
- OQ-R4 Who authors the DORMCARE RBAC and account spec, against which template. [Group 5 + Carl; OQ-F `MSTR:310`]

---

## 8. Source and verification log

Files read for this brief (line counts observed on 2026-10-02):
- `MSTR` (347 lines), `JOINT` (286), `01PRD` (53), `PROP` (197).
- V1 blueprint: `04SPEC` (489), `03WPP` (854; P1 section read at lines 336-480), `02v1` ERD merge map DORMCARE (584, fully read).
- V2 siblings read before the first draft: `02v2` (341), `03v2` (270), `04v2` (317), `05v2` (101), `08v2` (264, read fully plus targeted rule greps), `11v2` (334).
- V2 siblings that landed while this brief was being written and were re-checked afterwards: `07v2` (324; role glossary at lines 19-30 read), `12v2` (739; role and actor rows plus targeted greps), `09v2` (167; targeted grep), `01v2` (160; targeted read). The `12v2` and `07v2` actor facts are integrated in section 3 (role 4 and matrix rows C-M2-06..C-M2-10).
- Numbering collision to resolve: `01v2:85,124` refers to a planned `06-observability-and-cicd.md`; this brief occupies the 06 slot per its task brief. The V2 coordinator should renumber or alias before cross-file links harden.
- V2 folder listing checked at 18:26 on 2026-10-02, after the first draft: files 01-09 and 11-12 present; 10, 13, 14, 15+ were not present at that time. If they land later, re-check cross-references in sections 4, 5, and 7 (notably a repo-runbook file that might fix the brand folder numbering, OQ-B6).
- RENTRACK sources: `AUTH13` (77), `DD09` (168), `READY18` (39), `API05` (32), `DM03` (37), `DEC07` (16).

Verification performed for this file:
- Every `file:line` citation resolves to a line read in this session (including the post-draft targeted reads of 01v2, 07v2, 09v2, and 12v2) except the V1 `02v1` line citations carried through `03v2:53` (marked as such where used).
- No file outside the target path was written; no source was modified.
- Task coverage check: (1) story -> section 1; (2) module map -> section 2; (3) roles and permissions matrix -> section 3; (4) brand/fusion plug-in with branch notes -> section 4; (5) charter/PRD updates -> section 5; new-vs-covered marking -> inline markers plus section 6 register.

Limits:
- The brand name, tagline, logo, and fusion branch are open; this brief carries placeholders, not decisions.
- DORMCARE-side account and permission facts remain absent from every source read; workflow role facts come from `PROP`, `JOINT`, `07v2`, and `12v2`, and every account-level cell is marked [D] or [X] rather than invented.
- The permissions matrix consolidates RENTRACK-side evidence (`AUTH13`, `DD09`, `08v2`); it does not replace the contract-level scope map (C4) or the UI visibility spec (file 13).

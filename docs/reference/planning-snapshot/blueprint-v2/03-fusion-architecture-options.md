# Fusion Architecture Options: Umbrella Brand vs Fused App vs Shared Data

Status: DRAFT v1.0, 2026-10-02. Writer agent, documentation-architecture swarm.
Scope: candidate fusion architectures for the merged DBMS student project (RENTRACK Group 4 + DORMCARE Group 5).
Read-only rule: this file writes analysis only. All evidence comes from the files listed in Sources. Nothing here changes any source file.
Conventions: plain markdown, hyphens only, no emoji. Every factual claim carries a file path + line number. Sentences marked [inference] are analysis, not source claims.

## 0. Sources read (only these)

- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (cited as MASTER)
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (cited as JOINT)
- `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` (cited as READINESS)
- `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` (cited as DORMCARE-PROP)
- `DBMS/MEMORY.md` (cited as MEMORY)
- Root `KANBAN.html` lines 575-605 (cited as KANBAN)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/01-erd-merge-map-rentrack.md` (cited as R1)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/02-erd-merge-map-dormcare-integration.md` (cited as R2)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/V2-erd-adversarial.md` (cited as V2, supporting only; the task named 01-02, V2 is cited where it constrains the options)

Line numbers refer to the files as read on 2026-10-02. If a source moved, re-verify the anchor before quoting it in the deck.

## 1. The distinction that governs this whole file: what Oquindo required vs what Carl directed

### 1.1 What the evidence says Oquindo actually required

- Both halves were presented in person on Sat 2026-09-26, both accepted, merge allowed. (MASTER:13-14, MEMORY:21, KANBAN:583)
- Recorded feedback, as logged: "Trim/merge RENTRACK's 16 entities" and "Integrate pre-move-in damages into DORMCARE's contract/system." (MASTER:15-17, MEMORY:24, KANBAN:590)
- New deliverables from that meeting: combined ERD optimization, GitHub repo setup, re-presentation on Sat 2026-10-03. (MASTER:18, MEMORY:24, KANBAN:588-594 for the three cards)
- There is no raw transcript, recording, photo, or class note of the Sep 26 session anywhere in `DBMS/`. Every comment above is Carl's recap logged 2026-10-01. Treat exact wording as approximate. (MASTER:22, R2:22, R2:365)
- "Trim the 16 entities" has no stated target count. (MASTER:23, R2:24)
- "Into DORMCARE's contract" is ambiguous: no Contract entity exists in any file from either group. Two readings: (a) the rental contract/tenancy object, or (b) the merge/integration contract (REST events). Decide at Oct 3 or before. (MASTER:24, R2:352, R2:364-368)
- No formal project spec or rubric is on file. The syllabus states only Second Grading = class standing 70 percent + Project (Web Application) 30 percent. IM Module 8 names a final project with use case diagram, rubric Identification 40 / Explanation 30 / Application 30. Confirm the real rubric and final deadline with the prof. (MASTER:25, R2:25)
- Oquindo did not, on this evidence, order any of the following: a new umbrella brand name, a single fused application, a single shared database, a single UI, or a single repo. [inference] No line in MASTER, JOINT, READINESS, DORMCARE-PROP, MEMORY, or KANBAN states any of those. The absence is documented, not assumed: the feedback lines are the two items at MASTER:15-17, the deliverables are the three items at MASTER:18, and R2:352 confirms no Contract entity exists to hang a single-brand reading on.

### 1.2 What Carl newly directed (not from Oquindo on this evidence)

- Task brief for this file (2026-10-02): Carl says the project is now "a fusion of both, not just DORMCARE + RENTRACK but a new brand."
- This is a new product-identity direction from Carl. It has no anchor in the files listed in section 0. [inference] It is recorded here as a decision input, not as a requirement from the prof.
- Consequence: the team must choose what "fusion" means before the Oct 3 re-presentation, because each meaning changes the brand, the doc set, the ERD package, the repo, and the demo story. The three candidate meanings in the task brief are analyzed as Options A, B, C below. A reference Option D (no fusion, keep the approved pair) is added so the cost of fusion is visible.

### 1.3 The accepted integration model that any fusion option must reckon with

- JOINT section 7 is explicit: "Each group should maintain its own application and database. Integration should happen through REST APIs rather than allowing both groups to directly edit one shared database. This keeps both systems independently defendable." (JOINT:184-185)
- MASTER locks this as a surviving decision: two separate apps and databases, REST only, scalar cross-system references, no shared tables. RENTRACK sends inspection-requests; DORMCARE returns verified-charges, space-restrictions, space-clearances. (MASTER:31, R2:27)
- READINESS states the same fence as non-negotiable: separate DBs/repos, REST only, no shared Postgres/Neon branch, no cross-group SQL user, no foreign table, no direct SELECT, scalar string refs only, never serial PKs or Drizzle models or migration files. (READINESS:31, R2:51)
- The wire is four events with endpoints, fields, idempotency, ordering, HMAC, and reconcile behavior. (READINESS:13-19, READINESS:23-35, R2:505-533 for the field table)
- Any option that proposes one shared database or direct cross-system table access contradicts JOINT:184-185 and READINESS:31. That does not make it forbidden - Carl can renegotiate with the prof and Group 5 - but it must be presented on Oct 3 as a change request against the approved model, not as a continuation of it. [inference]

## 2. Scale facts both options inherit

- RENTRACK: 16 graded entities (Structure: Property, Unit, Room/Space, Bed/Rental Space; People: Tenant, Tenancy, Rental Rate; Billing: Billing Cycle, Bill, Bill Item, Utility Charge, Allocation Rule, Utility Allocation; Money/history: Payment, Deposit/Settlement, Occupancy History) plus infra (sessions, audit_log, outbox, inbox, app_user) not intended for the graded ERD. (MASTER:38, R1:10-11)
- DORMCARE: 14 entities per their slide 11 (Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History). (MASTER:39, DORMCARE-PROP:152-170, JOINT:219-232 for the joint table repeating the same 14)
- No column list, PK, FK, cardinality, participation, type, nullable, default, CHECK, UNIQUE, or index was found in the four sources read for R2 for any DORMCARE entity. (R2:49) The merged ERD package must add all of them. (R2:353)
- Teams: Group 4 (Alferez, Ortiz, Patanao, Paulo), Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot). 8 people total. (MASTER:40)
- Must-survive RENTRACK: A1-A6 exactness (1205 split 1100/1400/500, 5550 statement, zero-dupe runs, capacity + overlap rejection, move-out restriction/clearance, SUM(allocations) = charge total), append-only history + audit log, exclusion constraint on bed-space stays, frozen /v1 contract. (MASTER:32, R2:28)
- Must-survive DORMCARE: asset/condition records, damage workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED, 4-way classification, move-in baseline vs move-out comparison, recurring-maintenance detection (3+ same asset+category in 6 months), preventive schedules. (MASTER:33, R2:29)
- Known defects to fix regardless of option: DORMCARE deck slides 6/7 duplicated classification tables (DORMCARE-PROP:75-101, MASTER:34, R2:357); workflow first stage labeled with the system name rather than REPORTED (DORMCARE-PROP:57-59 vs JOINT:139, MASTER:34, R2:356); 09-Data-Dictionary OQ1-OQ8 open items (MASTER:34, R2:39); cross-doc header/naming mismatches in 08-18 (MASTER:34).
- Hard ERD constraints from the V2 audit that bind every option: the firm-keep vs UNDECIDED contradiction must be resolved before any freeze (V2:11); two hierarchy levels cannot carry the three required grains of unit scope, room scope, and bed EXCLUDE plus room-vs-bed restriction (V2:12); M02 (Room+BedSpace generalization), M04 (BillingCycle demotion), and M06 (Charge+Allocation merge) break A4/A5, A3, and A6 respectively on current evidence (V2:22-24, V2:61-63); the joint space-grain rule is undecided on both sides while the scalar triple contract assumes three grains (V2:29); Reading A (tenancy-linked baseline) is unexecutable without a move-in trigger that does not exist yet (V2:30, R2:432).

## 3. Option A: one umbrella brand over two subsystem apps (two DBs, REST integration)

### 3.1 Definition

- One new product/brand name sits above two subsystem applications that remain exactly what JOINT section 7 approved: RENTRACK (rental, occupancy, billing) and DORMCARE (condition, damage, maintenance), each with its own application and database, integrating only over REST. (JOINT:184-185, JOINT:23-26 for the two foci, MASTER:31)
- Example naming shape (names are placeholders, Carl picks the real one): umbrella `CONDO-LINK` (or Carl's chosen brand), subsystems `CONDO-LINK Rent (powered by RENTRACK)` and `CONDO-LINK Care (powered by DORMCARE)`. RENTRACK and DORMCARE survive as subsystem/codename identifiers; the umbrella is the graded product name on the deck, charter, and repo. [inference for the example names; the structure is the option]
- This is the smallest change that satisfies both Carl's "new brand" direction and Oquindo's approved integration model. [inference]

### 3.2 Product identity and brand

- Umbrella brand is presentation and documentation identity; subsystem names persist in code, API paths, event names, and team ownership. No rename of tables, endpoints, or events is required for Oct 3.
- Preserves both groups' authorship visibly (Group 4 owns Rent, Group 5 owns Care), which matters for grading two groups on one merged project. [inference]
- Brand work before Oct 3 is one slide plus charter naming: umbrella name, one-line tagline, subsystem mapping (Rent = RENTRACK scope at JOINT:23-26 and JOINT:32-121; Care = DORMCARE scope at JOINT:124-180 and DORMCARE-PROP:43-148). No logo, trademark, or domain work is needed for the course. [inference]

### 3.3 Docs set (charter, PRDs, SRS)

- Charter (P1 at MASTER:75): one charter for the umbrella product, with in/out scope, deliverables per subgroup, and sign-off. Subsystem responsibilities cite JOINT:23-26. This matches the catalog: one P1 with per-subgroup deliverables. (MASTER:75)
- Requirements (Q1-Q3 at MASTER:86-88): one merged PRD + SRS-lite (Q1) under the umbrella name, with numbered FR/NFR, acceptance criteria carrying RENTRACK A1-A6 plus DORMCARE flows (MASTER:32-33), non-goals from JOINT:263-270, and open questions with owners. Use cases (Q2, 4-6 sea-level: billing run, payment, move-out inspection, damage charge, restriction/clearance) span both subsystems; RTM (Q3) traces each requirement to entities on one side plus contract events. No PRD rewrite is needed beyond rebranding the cover and adding the umbrella glossary. [inference for effort; structure per MASTER:86-88]
- Architecture/security (A1-A3 at MASTER:116-118): C4 L1 context shows the umbrella; L2 containers show the two systems plus the REST boundary. ADRs record the umbrella naming as a new ADR; the existing locked decisions (stack at MASTER:30, REST style at MASTER:31) are untouched.
- PM set (P2-P6 at MASTER:76-80), contracts (C1-C4 at MASTER:107-110), QA (T1-T3 at MASTER:124-126), ops (O1-O2 at MASTER:132-133) all continue unchanged in structure. Only the product name on covers changes.

### 3.4 The combined-ERD instruction under Option A

- Reading: Oquindo's "combined ERD optimization" (MASTER:18, KANBAN:590) is satisfied by a two-diagram package plus boundary, not one mega-diagram. [inference, grounded in the fence at READINESS:31]
- Package: (1) optimized RENTRACK ERD (16 entities under trim per MASTER:15, candidates at MASTER:51, mapped in R1, gated by V2:22-24); (2) first-ever DORMCARE ERD (14 entities at DORMCARE-PROP:152-170, mapped in R2 with no columns found per R2:49); (3) integration-boundary page showing the four events and scalar refs (R2:505-533), owned by neither ERD.
- The fence holds: no shared tables, no cross-DB FKs (READINESS:31). DORMCARE reference entities (Property Reference at R2:54-74, Unit/Room Reference at R2:76-101) are read-only mirrors carrying scalar codes (U-1205, U-1205-BR1, TEN-1205-03 per API examples cited at R2:52), not shared tables. R2 recommends one DORMCARE reference table with a space-type discriminator (R2:94-96); the triple contract assumes three grains (V2:29), so the joint grain decision must be recorded before freezing.
- Pre-move-in damage work is Reading A with B as carrier (MASTER:54, R2:412): tenancy-linked baseline on the DORMCARE side (Condition Record + Inspection carry scalar tenancyId) plus baseline refs in the contract (baselineInspectionId / baselineConditionIds, proposed at R2:533). R2 concurs A without B leaves RENTRACK unable to audit exclusions and B without A leaves fields empty. (R2:412) The missing move-in trigger (R2:432, V2:30) must be decided in the same motion or the baseline never gets captured.
- ERD standard still applies: Chen conceptual for class + crow's foot logical matching DDL, DBML source of truth, committed SVG, merge log with the required columns, no merge justified only by target count, cardinalities preserved, infra excluded from conceptual but present in DDL. (MASTER:197-199)

### 3.5 Repo topology under Option A

- MASTER D1 recommends ONE private repo for the merged ecosystem (2 apps + shared contracts + shared docs), with CODEOWNERS per subgroup; runtime separation is unaffected. (MASTER:48) R2 takes no position beyond citing that recommendation. (R2:575)
- Tree is already specified: repo root with `docs/`, `contracts/`, `rentrack/`, `dormcare/`, `scripts/` (MASTER:161-184). Originals stay outside the repo as historical record (MASTER:161).
- D2 name proposal `RENTRACK-DORMCARE` renames later if the merged product gets a name on Oct 3 (MASTER:49): under Option A the rename happens now to the umbrella name. D3 location `DBMS/Project/04-Joint-Project/` with OneDrive mitigations (MASTER:50). D7 invites gated on Carl, all 8 Write, prof access only if asked (MASTER:309 OQ-D context, MASTER:55-D7).
- If the team previously planned separate repos, Option A retires that line explicitly (MASTER:48 notes the cost of two app repos + contracts repo).

### 3.6 Data ownership under Option A

- Unchanged from the approved model: RENTRACK owns tenancy lifecycle and dates, tenant identity, space availability flag, all money (bills, items, balances, settlement); DORMCARE owns assets, condition snapshots, verification/classification, repairs, schedules/tasks, restriction truth; the wire owns nothing. (R2:420-426, READINESS:35)
- Money types stay split as specified: RENTRACK integer-centavo TS billing with Largest Remainder tiebreak (MASTER:30), NUMERIC(12,2) storage (READINESS:7), amountCentavos >= 0 PHP on verified-charges (READINESS:15); no DORMCARE-side money type was found (R2:426), so freeze centavo integers on both sides. [inference for the freeze; the gap is at R2:208]
- Reconcile stays as designed (pre-assignment status pull + nightly seq compare, higher seq wins, audit row + alert, billing invariant check). (READINESS:35)

### 3.7 The Oct 3 re-presentation under Option A

- Deck v2 (X1 at MASTER:139) carries: deduped DORMCARE content (fix DORMCARE-PROP:75-101 duplication), fixed workflow vocabulary (REPORTED per JOINT:139, not the system-name stage at DORMCARE-PROP:58), entity optimization story + merge log highlights, pre-move-in damage flow (D7 at MASTER:100), repo link, doc baseline. Only one new slide is needed for the umbrella brand; everything else is already in the Phase 0 runbook (MASTER:229-236).
- Talk track does not need to defend a model change, because there is none: "same approved two-system ecosystem (JOINT:184-185), now under one product name, with the trim and the baseline integration Oquindo asked for." [inference for the talk track sentence]
- Critical dependency stands: Group 5 input by Sat 4:30 PM, not 9 PM; add a sync-failure path. (MASTER:331)

### 3.8 Effort and risk under Option A (course deadline unknown)

- Effort: lowest of the three fusion options. Brand delta is covers + glossary + one ADR + one slide. ERD, contract, stub, and build workstreams (B1-B3 at MASTER:146-148, phases at MASTER:238-261) proceed as planned. [inference]
- Risks retired: RK2 wrong-guess on contract wording (MASTER:281) is contained by modeling both readings (R2:412); RK3 subgroup drift (MASTER:282) is contained by frozen contract + stub-first; RK9 DORMCARE planning lag (MASTER:288) is visible but not worsened.
- Risks remaining: RK1 Oct 3 sprint size (MASTER:280); RK6 midterms availability (MASTER:285); RK10 unknown rubric (MASTER:289, OQ-A at MASTER:305); the five V2 blockers gating any ERD freeze (MASTER:327); Group 5 authorship of their planning equivalents (OQ-F at MASTER:309, R2:571).
- Deadline sensitivity: calendar anchoring is pending D6 (MASTER:261). With no deadline on file (MASTER:25), the lowest-effort option preserves the most schedule slack. [inference]

## 4. Option B: one fused application with a single database and UI

### 4.1 Definition

- One product, one application, one PostgreSQL database, one UI, one ERD containing the union of both sides (16 RENTRACK + 14 DORMCARE, minus whatever the trim removes, plus infra), one team owning all tables.
- Tenancy, space, asset, condition, damage, billing, and payment rows live in the same schema and join with real FKs. The REST boundary, HMAC service auth, idempotency inbox/outbox across systems, seq ordering, stub double, and reconcile job are deleted or reduced to in-process calls. [inference for the deletion list; the boundary pieces are at READINESS:13-19, READINESS:23-35]
- This is the strongest reading of "fusion" and the farthest from the approved model. [inference]

### 4.2 Product identity and brand

- Cleanest brand story: one name, one product, no subsystem qualifiers, no "powered by" mapping. If Carl wants the old names gone, only Option B fully delivers that. [inference]
- Cost: both groups lose visible subsystem authorship; grading must then distinguish contributions by module paths and commits rather than by system ownership. CODEOWNERS per subgroup (MASTER:69-R3) must be rewritten around modules (billing vs condition) instead of apps. [inference]
- The demo narrative simplifies to one login and one dashboard, but the defense must then explain why the approved two-system story from JOINT section 7 was abandoned. [inference]

### 4.3 Docs set (charter, PRDs, SRS)

- Charter (P1): rewrite scope around one system and one team; per-subgroup deliverables (MASTER:75) collapse into module owners; RACI rows for gates, schema changes, contract changes, deploy (MASTER:77-P3) lose the cross-group contract-change row and gain single-schema migration ownership rows.
- Requirements (Q1-Q3): one PRD/SRS where FR/NFR no longer distinguish RENTRACK-side vs DORMCARE-side requirements; the 4-event catalog (C3 at MASTER:109) and integration rules doc (C4 at MASTER:110) are deleted or demoted to internal function-call notes; RTM (Q3) traces every requirement to tables in one schema instead of entities-plus-events.
- Contracts (C1-C2 at MASTER:107-108): openapi.yaml internal API remains, but the inter-system /v1 contract (frozen per MASTER:32, proposed at READINESS:11-19) is no longer the grade-bearing boundary. The stub (READINESS:23), live-switch checklist (READINESS:27), and reconcile mapping note D8 (MASTER:101) are deleted. That discards the most specified part of the merge work. [inference for the discard assessment; the pieces are at the cited lines]
- Architecture (A1): C4 collapses to one container; deployment shows one DB instead of local-vs-Neon per system (MASTER:116). Security (A3 at MASTER:118): HMAC service-auth section is deleted; single-app session auth + row ownership must be designed fresh. No design for either exists on file. [inference; the gap follows from the deletion]

### 4.4 The combined-ERD instruction under Option B

- Reading: "combined ERD" becomes literal: one conceptual + one logical diagram covering roughly 30 entities (16 + 14) minus trims, in dual notation per MASTER:197-198.
- Consequences, each grounded:
  - The never-shared-DB fence (READINESS:31) is repealed. Every R2 reference-table design (R2:69 mirror, R2:94-96 discriminator) is reworked into direct FKs. The joint grain decision (V2:29) becomes a single-schema supertype decision with wider blast radius.
  - DORMCARE's 14 entities arrive with no columns (R2:49), so the single ERD must design ~14 tables' keys and constraints from scratch while simultaneously renegotiating the RENTRACK 08-vs-09 deltas (validator rule at R1:14, backfill list). That couples the two hardest modeling jobs into one diagram. [inference]
  - The V2 blockers get harder, not easier: M02/M04/M06 already break A4/A5, A3, A6 in the two-DB shape (V2:22-24); in one schema the same cuts additionally disturb DORMCARE joins (asset-condition-report-inspection-charge chain at R2:113-115, R2:156-158, R2:180-181, R2:294-296). The no-merge default (V2:69-71: any gate unanswered keeps the table) is the only safe brake, and it now protects ~30 tables instead of 16. [inference]
  - Pre-move-in baseline becomes columns, not wire: tenancyId scalar refs become real FKs from Condition Record / Inspection to Tenancy; baseline marker (R2:390) becomes a real constraint; the proposed baseline wire fields (R2:533) are deleted. Reading B of the contract ambiguity (R2:396-408) evaporates because there is no contract left to carry it. The move-in trigger gap (R2:432, V2:30) becomes an application insert-ordering rule instead of an event, which still must be designed. [inference]
- Reviewability: a ~30-entity single Chen diagram is hard to present and hard to grade against Module 2 rubric weights (ER diagram 20 / schema 15 / SQL 15 / documentation 10, per MASTER:25) in the Oct 3 window. [inference]

### 4.5 Repo topology under Option B

- D1 flips to its opposite: one repo (already recommended at MASTER:48) but now with one app tree instead of `rentrack/` + `dormcare/` (MASTER:181-182). The specified tree (MASTER:163-184) must be rewritten; `contracts/` as an inter-system boundary disappears.
- Group 5's code has no home until the module split is designed; the "Group 5 documents their side against the frozen contract" mitigation (MASTER:288-RK9) no longer applies because there is no contract to build against. New module ownership must be negotiated with Group 5 before any commits. [inference]
- The repo-setup runbook (MASTER:329, report 12) covers two topology options for the two-system shape; it does not cover a single-app rewrite. Expect runbook rework. [inference from MASTER:329 scope]

### 4.6 Data ownership under Option B

- Single ownership: one team owns all rows; the condition-truth vs money-truth split (READINESS:35, R2:420-426) is replaced by transaction boundaries inside one DB (one tx can now span tenancy + condition + billing, which READINESS:17 explicitly forbids across HTTP today with "never hold tx across HTTP").
- Integrity gains are real but narrow: no code drift between registries (R2:72), no stale restriction from lost webhooks (R2:323), no evidence-registry gap across the wire (R2:303). [inference]
- Integrity costs replace them: every cross-group invariant becomes a same-DB constraint or trigger that must be specified (charge gate tenant-caused-only at R2:279, stale/seq rules at READINESS:17, restriction seriousness at R2:325, recurring-rule counting at DORMCARE-PROP:129). None exists as single-DB DDL today. Write conflicts, migration ownership, and seed coordination for 8 writers on one schema are new risks with no mitigation on file. [inference]

### 4.7 The Oct 3 re-presentation under Option B

- The deck must explain three hard things in one sitting: (1) why the approved two-system model (JOINT:184-185) was set aside, (2) what the ~30-entity single ERD looks like after one night of modeling, and (3) how Group 5 agreed to dissolve their app boundary. None of the Phase 0 runbook (MASTER:229-236) prepares this; the runbook assumes ERD v1 merged draft + damage flow v1 + repo skeleton + charter/PRD v0.5 + deck v2 outline under the two-system model.
- Group 5 input risk becomes a veto risk: the 4:30 PM dependency (MASTER:331) upgrades from "deliver baseline content" to "agree to abolish our app and DB." [inference]
- Fallback if the prof rejects the change: the team falls back to Option A with one lost night. With the presentation on Oct 3 afternoon (MEMORY:13, KANBAN:592-594) and today Oct 2 ~11 AM per MASTER:231, there is no slack for a rejected pivot. [inference from dates]

### 4.8 Effort and risk under Option B (course deadline unknown)

- Effort: highest. Redesign ERD (~30 entities), rewrite charter/PRD/RTM/C4/contracts/QA around one system, renegotiate ownership with Group 5, rebuild seeds and verify SQL (D6/MIG at MASTER:99, verification at MASTER:294-299) against a new schema, discard and replace the stub/reconcile investment. [inference]
- Risks amplified: RK1 sprint size (MASTER:280) becomes unachievable in ~1.5 days; RK2 wrong-guess (MASTER:281) becomes a wrong-architecture bet; RK3 drift (MASTER:282) becomes merge conflicts on one schema; RK5 bad push on main without branch protection (MASTER:284) has wider blast radius; RK7 scope creep (MASTER:286) loses the contract boundary that currently scopes it; RK9 DORMCARE lag (MASTER:288) blocks everyone instead of one side; RK10 unknown rubric (MASTER:289) means the team may pay all of this for criteria that reward the two-system integration (Module 7 distributed tie-in D8 at MASTER:101, automation items at JOINT:204-213).
- The V2 riskiest list (V2:61-65) already counsels rejecting M02/M04/M06 and gating M01/M03/M08 plus the baseline trigger; Option B needs all of those decisions plus a schema-unification decision in the same window. [inference]

## 5. Option C: shared-data model with separate apps (one database, two frontends)

### 5.1 Definition

- Two applications (RENTRACK UI + DORMCARE UI, possibly one shell with two modules) read and write one shared PostgreSQL database (one Neon face for demo, one local PG16 truth per MASTER:30). Tables are shared or cross-schema FKs are real. There may or may not be a REST layer on top; direct SQL joins across the old boundary are allowed.
- Variants that must not be conflated (pick exactly one if C is chosen): C1 single schema with shared tables; C2 one DB with two schemas (`rentrack.*`, `dormcare.*`) plus cross-schema FKs; C3 one DB with duplicated mirror tables synced by triggers or jobs. [inference for the variant split; the sources describe none of them]
- This contradicts JOINT:185 ("rather than allowing both groups to directly edit one shared database") less visibly than Option B but just as really. [inference]

### 5.2 Product identity and brand

- Brand can be unified (one name on the deck) while apps stay separate behind it, similar to Option A from the outside. The difference is invisible in the demo but structural underneath.
- Authorship stays visible by app, like Option A. But grading "independently defendable" systems (JOINT:185) is weakened: neither system runs without the shared DB, so neither defends alone. [inference]

### 5.3 Docs set (charter, PRDs, SRS)

- Charter/PRD/SRS look like Option A on the surface (one umbrella doc set per MASTER:75, MASTER:86-88), with an added shared-schema chapter: table ownership matrix (which app may INSERT/UPDATE/DELETE each table), migration ownership (who numbers 001-00N per MASTER:99-D5), and a concurrency story.
- Contracts (C1-C4): the inter-system REST contract (READINESS:11-19) is either kept as a redundant layer over shared tables (then it is ceremony with no enforcement) or deleted (then Option C collapses into Option B with two UIs). The event catalog (C3), HMAC rules (C4), stub (READINESS:23), and live-switch checklist (READINESS:27) all need a keep-or-delete ruling per endpoint. No ruling exists on file. [inference]
- QA (T1-T3): DB-specific suite (constraints, transactions, RI, seeds, migrations, concurrency per MASTER:124) must now cover cross-app contention (two apps locking the same rows), which the current test plan does not contemplate. The verify-SQL style (Q1-Q6 probes cited in R1 verification cells) must be extended across the old boundary. [inference]

### 5.4 The combined-ERD instruction under Option C

- Reading: one logical ERD (single DB) with two conceptual views (one per app). The trim still applies to RENTRACK's 16 (MASTER:15), but every cut must now be re-checked against DORMCARE joins that did not exist when R1 analyzed the breakage (R1 breakage sections) - e.g., folding RentalRate or Bill/Charge shapes now touches Verified Charge joins; collapsing Room/BedSpace now touches Inspection/Restriction grains on both sides (V2:29 joint grain warning).
- DORMCARE reference entities stop being mirrors and become either real FKs to RENTRACK tables (C1/C2) or synced duplicates (C3). R2's discriminator recommendation (R2:94-96) and the fence (READINESS:31, R2:51) are both repealed. The Property Reference + Unit/Room Reference three-into-one collapse R2 never evaluated (V2:26-F26) becomes mandatory design work.
- Pre-move-in baseline becomes shared-table linkage (real FKs) with the same marker decision as Option B (R2:390), minus the wire extension (R2:533). The contract reading of the ambiguity (R2:396-408) is moot to the extent REST is bypassed.
- Synchronization risk unique to C3 (if mirrors are kept): dual-write divergence of the exact kind R2 warns about for Repair History Option B (R2:346). The one-tx-or-ROLLBACK discipline (READINESS:17) must be mirrored on DORMCARE writes, but no DORMCARE tx rule was found (R2:346). [inference for the extension to C3]

### 5.5 Repo topology under Option C

- D1 one-repo recommendation (MASTER:48) still fits, but migration ownership becomes the hard problem: one migration chain with two writing teams and no branch protection on free private repos (MASTER:284-RK5, MASTER:152-155 skipped protections). CODEOWNERS per subgroup (MASTER:69) must gate per-schema paths plus a shared-migration approver; the approver role has no owner on file. [inference]
- D3 OneDrive location mitigations (MASTER:50) now cover a shared live data directory risk for two apps instead of one; the "never run the live PG data directory inside OneDrive" rule (MASTER:50) must be enforced for both apps' configs, not one.
- Neon demo face (MASTER:30) becomes a single shared branch that both groups migrate: the "no shared Neon branch" prohibition (READINESS:31) is repealed, so a branching/migration-queue discipline must be written. None exists on file. [inference]

### 5.6 Data ownership under Option C

- Ownership is fractional per table rather than per system: e.g., RENTRACK owns Tenancy rows, DORMCARE owns Condition rows, both touch Space/Restriction rows. The clean split (READINESS:35, R2:420-426) is replaced by a matrix with deadlocks as a new failure mode (two apps, one DB, overlapping tx). No deadlock, lock-order, or retry policy exists on file. [inference]
- The money-truth rule (RENTRACK wins posted money, DORMCARE wins condition truth per READINESS:35) can survive as a write-permission rule, but it must be enforced in GRANTs/RLS or app code rather than by physical separation. RLS is explicitly out of scope per MASTER:155, so enforcement is convention + review, which is weaker than the fence it replaces. [inference from MASTER:155]
- Reconcile (READINESS:35) as a missed-webhook net is deleted if there are no webhooks; its replacement is DB-level auditing (audit_log per MASTER:32) with cross-app visibility, which reintroduces the privacy scoping (RA 10173 notes at MASTER:118-A3) across group boundaries. [inference]

### 5.7 The Oct 3 re-presentation under Option C

- Deck story is the most confusing of the three to tell: "two apps, one database, new brand" requires explaining why the approved REST boundary (JOINT:184-200, the demo at JOINT:278) was replaced by shared tables while keeping two UIs. The entity-optimization story (X1 at MASTER:139) must now cover cross-boundary merges in one night.
- The prof question most likely to follow - "who owns the shared schema when the two groups disagree" - has no answer on file (ownership split at READINESS:35 assumes separate DBs). [inference]
- Group 5 coordination is heavier than A but lighter than B: they keep their app but must agree to share their tables and accept RENTRACK migrations touching them. [inference]

### 5.8 Effort and risk under Option C (course deadline unknown)

- Effort: between A and B. No second UI to merge (unlike B), but a full shared-schema design, ownership matrix, migration discipline, GRANT/review enforcement, cross-app test extension, and contract keep-or-delete rulings are all new work with no template on file. [inference]
- Risks: RK4 OneDrive+git friction (MASTER:283) and RK5 bad-push risk (MASTER:284) both widen to shared migrations; RK3 contract drift (MASTER:282) becomes schema drift, which is harder to version than /v1-to-/v2 (READINESS:19); RK8 Neon cold start/venue network (MASTER:287) now has a single point of failure for both apps; RK9 DORMCARE lag (MASTER:288) blocks shared DDL for everyone; RK10 unknown rubric (MASTER:289) may still reward the REST-integration skills (Module 7 tie-in D8) that Option C deletes.
- Worst-case failure mode unique to C: a half-migrated state where some flows use REST and others use direct joins, with idempotency (inbox PK per READINESS:17) enforced on one path and missing on the other. No mixed-mode rule exists. [inference]

## 6. Comparison table (A vs B vs C)

Dimensions are the ones the task brief required. Grades are relative within this project and window (Oct 3 re-presentation, unknown final deadline per MASTER:25).

| Dimension | A: umbrella brand, two apps, two DBs, REST | B: one fused app, one DB, one UI | C: separate apps, one shared DB |
|---|---|---|---|
| Approved-model fit | Fits. Continues JOINT:184-185 and READINESS:31 unchanged. Brand is additive only. | Breaks. Repeals JOINT:184-185 and READINESS:31. Must be sold as a change request. | Breaks. Violates JOINT:185 shared-DB sentence and READINESS:31. Must be sold as a change request. |
| Brand story | One new name above two named subsystems. Old names survive in code/events. Both groups visibly authored. | One name, no subsystems. Cleanest story, weakest per-group authorship signal. | One name above two apps. Looks like A in demo, structural break underneath. Authorship visible, defendability weakened. |
| Charter/PRD/SRS delta | Covers + glossary + one naming ADR. Q1-Q3 per MASTER:86-88 unchanged in structure. | Rewrite: collapse per-subgroup deliverables (MASTER:75), delete C3-C4 (MASTER:109-110), stub (READINESS:23), reconcile (READINESS:35). | Looks like A plus a new shared-schema chapter: ownership matrix, migration discipline, contention tests. Contract keep-or-delete ruling per endpoint. |
| Combined-ERD reading | Two diagrams + boundary page (R1 + R2 + R2:505-533). Fence holds. Baseline = Reading A with B as carrier (MASTER:54, R2:412). | One ~30-entity diagram. Fence repealed. R2 mirrors become FKs. V2 blockers widen to cross-side joins. | One logical ERD, two conceptual views. Mirrors become shared tables or cross-schema FKs. V2:29 grain decision + V2:26 three-into-one become mandatory. |
| Repo topology | As specified: one private repo, `docs/ + contracts/ + rentrack/ + dormcare/ + scripts/` (MASTER:161-184), D1-D3, D7 per MASTER:48-50, MASTER:55. | Specified tree rewritten: one app, no inter-system `contracts/`. Runbook report 12 (MASTER:329) reworked. Module ownership renegotiated. | One repo fits, but shared-migration ownership, approver role, and Neon branch discipline are new and unwritten. |
| Data ownership | Unchanged split: RENTRACK tenancy/money/availability, DORMCARE condition/repair/restriction truth, wire owns nothing (R2:420-426, READINESS:35). | Single ownership. Split replaced by same-DB tx boundaries. HMAC/inbox/seq/reconcile deleted, replaced by constraints/triggers to be designed. | Fractional per-table matrix. Money-vs-condition split becomes GRANT/convention enforcement. RLS out of scope (MASTER:155), so weaker than the fence. Deadlock policy missing. |
| Oct 3 story | One new brand slide on top of the prepared Phase 0 (MASTER:229-236, X1 at MASTER:139). No model change to defend. | Must defend abandoning JOINT:184-185, present a ~30-entity ERD, and show Group 5 agreement to dissolve their app. Phase 0 runbook does not prepare this. | Must explain two-apps-one-DB and shared-schema ownership with no answer on file. Cross-boundary merges in one night. |
| Effort to Oct 3 | Lowest. Brand delta only; ERD/contract/stub proceed. | Highest. Redesign + rewrite + renegotiate in ~1.5 days (MASTER:231). | Middle. No UI merge, but shared-schema + ownership + test work is new. |
| Risk to final grade | Lowest new risk. Remaining risks are the filed ones: RK1, RK6, RK10, V2 blockers, Group 5 authorship (MASTER:280-289, MASTER:327, MASTER:309-OQ-F). | Highest. RK1 becomes unachievable, RK2 becomes architecture bet, RK3/RK5/RK7/RK9 all widen, Module 7 tie-in (D8) deleted. | High. RK3 becomes schema drift (harder than /v1-to-/v2), RK4/RK5 widen to shared migrations, RK8 single point of failure, mixed REST+join half-state possible. |
| Reversibility | Baseline. Nothing to reverse. | Poor. A rejected pivot burns the only modeling night before Oct 3 afternoon (MEMORY:13). | Poor. Shared-table DDL is hard to unshare after Group 5 builds on it. |

## 7. Recommendation with reasoning

Recommend Option A: one umbrella brand over two subsystem apps, two databases, REST integration.

Reasoning, in evidence order:

1. It is the only option that honors both inputs at once. Oquindo approved the two-system ecosystem and ordered only the trim plus the pre-move-in integration plus repo plus re-presentation (MASTER:13-18). Carl directed a new brand (task brief, no file anchor). Option A delivers the brand without touching the approved architecture. Options B and C deliver the brand by repealing JOINT:184-185 and READINESS:31, which the team would have to defend as a change request with no preparation time. [inference for the synthesis; premises cited]
2. It preserves the grade-bearing work. The frozen /v1 contract (MASTER:32), the four-event catalog (READINESS:19), the stub and live-switch discipline (READINESS:23, READINESS:27), the HMAC/idempotency/ordering guards (READINESS:17), the reconcile net (READINESS:35), the A1-A6 acceptance lines (MASTER:32), and the DORMCARE workflow/classification/baseline features (MASTER:33) all survive unchanged. Options B and C delete or demote the contract layer that is currently the most specified part of the merge. [inference]
3. It is the only option executable before Oct 3. Phase 0 (MASTER:229-236) assumes the two-system model; the 4:30 PM Group 5 dependency (MASTER:331) is already tight for content delivery and becomes a veto risk under B and a schema-negotiation risk under C. The V2 blockers (MASTER:327, V2:11, V2:12, V2:22-24) already gate the two-diagram freeze; unifying the schema first multiplies them. [inference]
4. It keeps the ERD story tellable. Two optimized diagrams plus a boundary page match the dual-notation standard (MASTER:197-198) and the merge-log discipline (MASTER:199), keep infra out of the graded count (MASTER:38, R2:355), and let the deck show the trim (R1 candidates, MASTER:51) and the baseline flow (D7 at MASTER:100) without a ~30-entity wall chart. [inference]
5. It defers rather than destroys the stronger fusions. If the prof on Oct 3 wants one system or one database, the umbrella charters/PRD/RTM (MASTER:75, MASTER:86-88) and the ADR log (MASTER:116-118-A2) record Option A as ADR 0002-superseded and carry the decision forward with Group 5 consent. Choosing B or C now bets the re-presentation on permission that has not been granted. [inference]

What the recommendation is not: it is not a vote against a new brand. The brand is adopted immediately as the umbrella; only the single-app and shared-DB readings are deferred. [inference]

## 8. Exact questions Carl must answer to lock the choice

Answer before the Oct 3 sprint starts. Each names its owner, the artifact it unblocks, and the default if unanswered. [inference for the defaults; the artifacts are per MASTER]

- Q1. Umbrella brand name and subsystem naming. Adopt a new umbrella name now (Option A), or keep RENTRACK + DORMCARE as the graded names? If umbrella: exact name, tagline, and whether RENTRACK/DORMCARE survive as subsystem codenames in code and events or are retired from all user-facing copy. Owner: Carl. Unblocks: charter P1 (MASTER:75), PRD cover Q1 (MASTER:86), deck v2 X1 (MASTER:139), repo name D2 (MASTER:49). Default if unanswered: keep `RENTRACK-DORMCARE` working title per MASTER:49 and put the brand decision on the Oct 3 question list.
- Q2. Fusion meaning, locked explicitly. A (umbrella + two apps + two DBs), B (one app + one DB + one UI), or C (two apps + one shared DB, with variant C1/C2/C3 from 5.1)? Owner: Carl, with Group 5 concurrence for B or C. Unblocks: ADR 0002 repo/391 architecture direction, ERD package scope D1 (MASTER:96), contracts C1-C4 (MASTER:107-110). Default: A.
- Q3. Single vs dual UI and single vs dual DB, stated separately. Some teams mean one login page when they say fusion. Is one UI required, or do two subsystem UIs under one brand satisfy the direction? Is one database required, or do two databases with REST satisfy it? Owner: Carl. Unblocks: C4 integration rules, A1 C4 diagrams (MASTER:116), build workstreams B1-B3 (MASTER:146-148). Default: two UIs, two DBs (approved model at JOINT:184-185).
- Q4. Repo topology and name under the chosen brand. One private repo per MASTER:48, or two app repos + contracts repo? Exact repo name (umbrella name vs `RENTRACK-DORMCARE`), owner account vs free Organization for read-only prof access (MASTER:49), physical location `DBMS/Project/04-Joint-Project/` with mitigations (MASTER:50), invite list and timing (all 8 Write, gated on Carl per MASTER:55-D7). Owner: Carl + team. Unblocks: R1-R3 (MASTER:63-69), runbook 12 (MASTER:329). Default: one private repo at the specified path, invites gated.
- Q5. Combined-ERD scope the prof will grade. Two optimized diagrams + integration boundary (Option A reading), or one ~30-entity diagram (Option B), or one logical/two conceptual (Option C)? Plus the trim expectation: count, principle, or named candidates (MASTER:23 says no count; candidates at MASTER:51; OQ-2 at R2:550). Owner: prof at Oct 3; Carl frames the question. Unblocks: D1-D4 (MASTER:96-99), merge log (MASTER:199), deck story X1. Default: two diagrams + boundary; no merge justified only by count (MASTER:199).
- Q6. Pre-move-in "contract" reading. (A) tenancy-linked baseline in the ERD, (B) baseline refs in the REST contract, or (C) both (R2:412, OQ-B at MASTER:306, D5 at MASTER:54)? Plus: does the prof want any legal-agreement object stored (R2:551-OQ-3), given the limitation that the system does not replace legal agreements (DORMCARE-PROP:192, JOINT:269)? And the move-in trigger that does not exist yet: tenancy-started event vs move-in inspection kind vs manual entry (R2:432-OQ-7, V2:30)? Owner: prof + team at Oct 3. Unblocks: D7 flow doc (MASTER:100), C1/C3 contract fields including the proposed baseline refs (R2:533), Inspection/Condition Record DDL. Default: A with B as carrier per MASTER:54; no legal object unless confirmed.
- Q7. Space-grain rule across both sides. Keep Property/Unit/Room/BedSpace with scalar triple (unitCode/roomCode/spaceCode per READINESS:13) on both sides, or collapse to a discriminator table on either side (R2:94-96 Option A/B, V2:29 joint warning, V2:12 three-grain requirement, V2:26 unevaluated three-into-one)? Owner: team + prof. Unblocks: D1 ERD, restriction granularity (R2:305-326), billing scopes (JOINT:84-86). Default: keep three grains; any collapse needs its replacement guard designed first (V2:61-63).
- Q8. Workflow and vocabulary freeze. REPORTED vs system-name first stage (DORMCARE-PROP:58 vs JOINT:139, R2:356), full Inspection states beyond PENDING (READINESS:13, R2:558-OQ-11), authorized-resolution vocabulary (DORMCARE-PROP:71), classification mechanics lookup-vs-CHECK plus setter plus Tenant-Caused gate (R2:263-280, R2:560-OQ-12), seriousness threshold for restriction (JOINT:196, R2:553-OQ-6), baseline completeness bar (DORMCARE-PROP:111, R2:553-OQ-5), charge shape including zero-amount and refund path (READINESS:15, R2:568-OQ-17), restriction shape one-table-vs-two-events (DORMCARE-PROP:168 vs READINESS:15, R2:569-OQ-18). Owner: team + prof. Unblocks: dictionary D2, constraints D4, D7 flow, contract C1/C3. Default: REPORTED per JOINT:139 and must-survive workflow per MASTER:33; everything else stays UNDECIDED with no-merge default (V2:69-71) until answered.
- Q9. Oct 3 story and Group 5 agreement. Does Group 5 concur with the umbrella brand and the chosen A/B/C? Who presents which subsystem? Is the 4:30 PM input deadline (MASTER:331) confirmed with Espina/Gonzaga/Jalandoni/Manglicmot (MASTER:40)? What is the sync-failure path (solo-present on stub per READINESS:37 escalation)? Owner: Carl + Group 5. Unblocks: X1 deck (MASTER:139), Phase 0 runbook (MASTER:229-236, MASTER:331). Default: present the approved pair under a working title if brand concurrence is missing.
- Q10. Course deadline, rubric, and deliverable bar. Submission date, expected deliverables, whether Module 2 and Module 8 rubrics apply (MASTER:25, OQ-A at MASTER:305, D6 at MASTER:55), prof repo access vs PDF walkthrough (OQ-E at MASTER:309), DORMCARE-side planning authorship and template (OQ-F at MASTER:309, R2:571-OQ-20), and the OQ1-OQ8 carryover owner and dates (MASTER:311-OQ-G). Owner: Carl asks prof at Oct 3. Unblocks: phases 1-5 calendar (MASTER:238-261, anchored pending D6 per MASTER:261), scope freeze G1, MoSCoW 60 percent ceiling (MASTER:55-D8). Default: no date invented; plan backward only once the prof states it.

## 9. Writer notes and limits

- This file introduces no new entities, columns, endpoints, or counts. Every DORMCARE structural claim inherits R2's "not found" discipline (R2:49, R2:582). Every RENTRACK trim claim inherits R1's candidate framing and V2's gating (V2:51-65).
- The "new brand" direction is carried as a task-brief input dated 2026-10-02 with no file anchor. It is analyzed, not evidenced. If Carl confirms the exact brand wording, record it as an ADR (MASTER:116-118-A2, MASTER:215) and update the charter/PRD covers; do not rewrite history to imply Oquindo ordered it.
- Next consumers: D1 merged ERD package (MASTER:96), D7 damage flow (MASTER:100), C1/C3 contracts (MASTER:107-109), X1 Oct 3 deck (MASTER:139), ADR for the locked A/B/C choice. If the locked choice is B or C, also schedule a rewrite of the repo tree (MASTER:161-184), the Phase 0 runbook (MASTER:229-236), and the risk register (MASTER:280-289) before any build work.

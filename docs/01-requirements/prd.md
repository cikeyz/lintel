# Lintel - Fused Product Requirements Document (PRD) v0.1

Status: v0.1 draft for team review; rubric and deadline pending Engr. Oquindo.

Date: 2026-10-03. Repo: Lintel (04-Joint-Project), branch `fix/repo-self-containment`.
Writer: Phase 1 writer agent. Review gates: one Group 5 sign-off on the Lintel Upkeep block; one Group 4 sign-off on the seam block (`04SPEC:68-70`, `04SPEC:281`). Change log: `docs/00-pm/change-log.md` (starter landed 2026-10-03; `04SPEC:223`).

Markers used in this file: `[S]` sourced; `[D]` drafted placeholder authored in this document, not yet reviewed; `[CANDIDATE]` unfrozen, freeze at G1; `[REMAP]` and `[RETIRED]` are the C08 fusion dispositions (`C08:28`); `[REWRITE]` follows `C08:335`. All requirement statements below are `[D]` wording over `[S]` intent and are `[CANDIDATE]` until G1. IDs are stable and are never renumbered (`C08:93`, `04SPEC:76`).

## 1. Product overview

- Lintel is one fused software: one application, one PostgreSQL database, one user interface, one role and session model (`C03:9`; `C04:5`; `C08:38`). The former two-app REST shape is superseded. The REST boundary, HMAC service auth, inbox/outbox bridge, seq ordering, stub double, and reconcile job are deleted or reduced to in-process calls (`C04:55`; `06BRIEF:343`).
- Module M1, Lintel Ledger (rental and billing): space configuration, occupancy, tenancy, rent, utility allocation, payments, statements, ledgers; owns 16 graded tables T01-T16 (`C04:67`; `C01:692-697`).
- Module M2, Lintel Upkeep (property care): assets and condition, damage workflow, inspections, repairs, preventive maintenance, restriction and clearance truth; 14 source care entities (`PROP:154-169`; `C04:105-124`), folded to 9 fused tables T17-T25 (`C01:692-697`).
- Shared core (M-CORE): auth, sessions, users and property grants, audit log, app shell, and the cross-module seam functions that replace the wire (`C04:69`, `C04:207`).
- Names are LOCKED 2026-10-02, Option B: product Lintel, modules Lintel Ledger and Lintel Upkeep; code identifiers stay generic (`rent`/`care`/`core`) (`C04:398`, `C04:419`; `C08:356`). The repo holds no application code yet; Phase 1 builds docs and scaffold (`C04:57`).
- Module shorthand: M1 = M-RENT = `app/rent` = Lintel Ledger; M2 = M-CARE = `app/care` = Lintel Upkeep; Cross = M-CORE shared core and seams (`C04:73-84`; `C08:304`).

## 2. Problem statement

Landlords of condominium units used as shared student accommodations cannot answer consistently: who occupies which space, what each tenant owes, how shared charges were divided, what property was damaged, who occupied the affected space at the time, and whether a vacant space is ready for the next tenant (`JOINT:15-19`; `01PRD:5-7`). Variable occupancy plus shared costs plus tenant turnover make both the money and the condition of a shared condo unit hard to track truthfully at the same time (`06BRIEF:73`).

Non-normative defense answer: the project manages who occupies each rental space, how recurring rent and shared utilities are allocated, and how property condition and verified damage are tracked across changing tenants (`JOINT:284-286`).

## 3. Users and personas

1. Landlord / Property Owner-Operator (primary). Goals: configure spaces, rates, and allocation rules; assign and transfer tenants; run billing; read statements and history (`01PRD:11`); verify damage and authorize repair or resolution; review recurring-maintenance flags; configure preventive schedules (`06BRIEF:175`). Scope comes from the property grant table, never from request input (`06BRIEF:175`).
2. Admin / Staff (one role). Goals: landlord capabilities on any property plus overrides, audit view, and user management (`01PRD:12`); grant and revoke property access; LAST_ADMIN guard on the last active admin (`06BRIEF:235`; `08BR:222`).
3. Tenant (secondary) [CANDIDATE pending RQ-07]. Goals: read own statement and balance only (`01PRD:13`); submit a structured damage or issue report (`06BRIEF:177`); receive the final statement with any verified charge and deposit settlement (`06BRIEF:177`). No separate care-module tenant account until the account model lands (`06BRIEF:285`; `C08:352`).
4. Maintenance administrator / staff (proposed). Goals: verify an issue; record repair action and cost; execute preventive tasks and mark overdue items (`04SPEC:248`; `06BRIEF:178`). Whether this is a distinct account role is open (RQ-06, `04SPEC:463`).

Role model: single-app session auth with role enum `landlord | admin | tenant` (`C03:335`). The former DORMCARE service principal retires with the wire (`C08:56`); the in-process system worker stays as a non-user actor for notifications and cleanup (`C04:133`, `C08:56`).

## 4. Scope and non-goals

### 4.1 In scope (prototype)

Union of `JOINT:238-252` and `PROP:173-182` (per `04SPEC:226`), mapped to the fused modules: landlord/admin accounts and role-based access; configurable unit, room, and bed-space structure; rental-rate versioning (rate pinned per tenancy) and deposit hold/apply/settlement (FR-002; `08BR:57-58`); tenant occupancy and tenancy history; recurring rent generation; shared and room-specific utility allocation; payments, balances, and statements; property asset and condition records; damage reporting and inspection; repair and preventive-maintenance records; verified damage charge posting; maintenance-based restriction and clearance; basic dashboards and historical reports; and the internal seam flows in section 5.3 (formerly the REST integration). Overdue reminders (FR-025) are [CANDIDATE]; in-or-out decided at G1 per RQ-12 (`04SPEC:117`; `C08:105`, `C08:353`).

### 4.2 Non-goals (original out-of-scope list kept)

- No public marketplace or Airbnb-style property portal (`01PRD:44`; `JOINT:265`).
- No hardware, smart meters, or IoT sensors (`01PRD:44`; `JOINT:266`).
- No automatic determination of legal responsibility for damage (`01PRD:44`; `JOINT:267`).
- No claims that one utility-allocation method is universally fair (`01PRD:44`; `JOINT:268`).
- No replacement for condominium administration or legal rental agreements (`01PRD:44`; `JOINT:269`).
- No advanced AI unless a later requirement clearly justifies it (`01PRD:44`; `JOINT:270`).
- No shared database with DORMCARE (original item). RETIRED by the fused decision: the project now runs one database by design (`C03:9`, `C03:377`; `06BRIEF:121`). Kept here with its disposition for the record.

### 4.3 Deferred (not scheduled)

Payment-gateway integration; public vacancy listing or applicant reservation; automatic utility-provider bill import; electronic rental agreements and signatures; vacancy, collections, or maintenance forecasting; multi-property portfolio analytics (`JOINT:254-261`).

## 5. Functional requirements

Grouping follows C08's module ownership (`C08:91-105`) on the C04 module map M1/M2/M-CORE (`C04:67-69`); IDs stay stable, no renumbering (`C08:93`). Statements are `[D]` drafted wording over `[S]` intent.

### 5.1 M1 Lintel Ledger (rental and billing)

- **FR-001 Spaces** [Kept]. CRUD Property, Unit, Room, and BedSpace with capacity per room and bed space; unit capacity is derived, not stored; each tenancy sets exactly one space level. Source: `04SPEC:86`; `C08:97`.
- **FR-002 Tenancy** [Kept]. Assign a tenant to a unit, room, or bed space with move-in date, rate, deposit, and status; transfer closes the old row and opens a new one, never updates history in place. `expected_move_out` stays open as C1. Source: `04SPEC:87`; `C08:97`, `C08:346`.
- **FR-003 Rent** [Kept]. Generate rent per active tenancy on the configured billing date; multiple payments per bill; carried balances; transaction reference unique; a rerun writes zero duplicate rows. Source: `04SPEC:88`; `C08:313`.
- **FR-004 Allocation** [Kept]. 3 scopes (unit-shared, room-shared, individual) x 5 methods (included, equal, room_based, occupancy_day, fixed; hyphens in prose read underscores in storage); store the rule name plus inputs per allocation row; per-charge `SUM(allocation) = charge total` or the batch rolls back. Source: `04SPEC:89`; `C08:314`.
- **FR-005 Statements** [Kept]. One statement per tenant per cycle: rent plus each utility line with its rule and inputs, previous balance, total due; balances and statuses derived by SUM on read, never typed. Source: `04SPEC:90`; `C08:315`.
- **FR-006 History** [Kept]. Occupancy, billing, and payment ledgers are append-only; corrections are reversals or new rows; the audit log is append-only enforced by REVOKE plus trigger, admin-read-only. Source: `04SPEC:91`; `C08:316`; `08BR:231`.
- **FR-025 Overdue reminders** [CANDIDATE]. Exactly-once per (cycle, tenancy, date) through the retained outbox worker; in or out of scope is open (RQ-12). Source: `04SPEC:117`; `C08:105`, `C08:353`; `08BR:81`.

### 5.2 M2 Lintel Upkeep (property care)

- **FR-009 Assets and condition** [Kept]. Register room-specific and shared assets; associate each with a unit, room, or common area; store current and historical condition; keep repair history without deleting previous records. Source: `04SPEC:94`; `C08:322`.
- **FR-010 Damage workflow** [Kept]. REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED; stored value is FOR_REPAIR, prose reads FOR REPAIR; closure only after repair or an authorized resolution. Source: `04SPEC:95`; `C08:323`.
- **FR-011 Classification** [Kept]. Closed 4-way set (normal wear, existing damage, tenant-caused, undetermined); tenant-caused is chargeable only after authorized verification; pre-existing damage is never auto-attributed. Source: `04SPEC:103`; `C08:324`.
- **FR-012 Move-in baseline and move-out comparison** [Kept]. Checklist by room/space and assigned assets with optional photos; the baseline must exist before any comparison; period occupants are identified from occupancy history. Source: `04SPEC:104`; `C08:325`.
- **FR-013 Recurring detection** [Kept]. Same asset plus issue category reported 3 or more times within 6 months flags the asset for landlord review; plain database rule, no AI. Source: `04SPEC:105`; `C08:326`.
- **FR-014 Preventive maintenance** [Kept]. Configurable schedules per landlord-managed asset; auto-generated upcoming tasks; overdue surfaced as due_date < now AND status = pending, never stored; completed records with next-due dates. Source: `04SPEC:106`; `C08:327`.
- **FR-015 Repairs** [Kept]. Repair action and cost recorded against the damage report; repair history retained per asset. Source: `04SPEC:107`; `C08:328`.
- **FR-016 History and reporting** [Kept]. Condition, damage, and repair history readable; minimum dashboards [D]: occupancy snapshot, billing-run result, condition/damage/repair history; dashboard list freezes at G1. Source: `04SPEC:108`; `C08:338`.
- **FR-017 Accounts** [Kept]. No separate care account store; M2 permissions ride on the single-app RBAC matrix (FR-008); covers care capabilities C-M2-01 to C-M2-14 (`06BRIEF:206-219`). Source: `04SPEC:109`; `C08:100`.
- **FR-018 Verified charge production** [Kept, now internal]. Authorization-gated verified charge carries inspection FK, tenancy FK, amount in centavos with currency PHP (integer centavos in code, NUMERIC(12,2) at the DB boundary), classification tenant-caused, verified_by, verified_at, and evidenceIds; eventId/seq retired with the wire; rent appends exactly one bill item in the same transaction. Source: `04SPEC:110`; `C08:71`, `C08:329`, `C08:139`; `08BR:174`.
- **FR-019 Restriction and clearance** [Kept, now internal]. An issue the landlord or authorized staff marks unfit for occupancy at verification restricts the space and blocks assignment; after repair and clearance the restriction lifts; each flip writes history and audit in one transaction. Source: `04SPEC:111`; `C08:330`.

### 5.3 Internal seam (former integration)

- **FR-007 Move-out flow umbrella** [REMAP, Cross/M1+M2]. Umbrella, no standalone test; tested via A5 leaves FR-012/FR-018/FR-019/FR-020..FR-023. Tenancy close creates the inspection in-app; comparison against the move-in baseline; the landlord-verified charge posts exactly one item to the final statement; restriction blocks re-assignment; clearance restores it. Same observable outcomes as A5, no cross-system request. Source: `C08:76`, `C08:98`; `04SPEC:92`.
- **FR-020 Inspection on tenancy end** [REMAP]. Tenancy close inserts an Inspection row `pending` in the same transaction; the expectedMoveOut payload field is handled per C1. Source: `04SPEC:112`; `C08:70`, `C08:331`.
- **FR-021 Verified charge posting** [REMAP]. Internal verification writes one VerifiedCharge row and exactly one BillItem (`damage:<inspectionId>`) in the same transaction; the tenant-caused gate is kept. Source: `04SPEC:113`; `C08:71`, `C08:332`.
- **FR-022 Restriction blocks assignment** [REMAP]. The maintenance action updates the restriction state in the same transaction as history and audit; assignment joins the state and returns 409. Source: `04SPEC:114`; `C08:72`, `C08:333`.
- **FR-023 Clearance restores availability** [REMAP]. Clearance clears the restriction state with history and audit; assignment becomes possible again. Source: `04SPEC:115`; `C08:72`, `C08:334`.
- **FR-024 API idempotency guards** [REWRITE]. User mutations keep Idempotency-Key semantics: same key plus same body replays the original result as 200; same key plus different body is 422 KEY_REUSE. HMAC service auth, nonce store, kid rotation, service scope map, seq/stale ordering, and reconcile retire with the wire. Source: `C08:104`, `C08:335`; `C03:266-280`.

### 5.4 M-CORE shared core

- **FR-008 Auth and access** [Kept minus service auth]. Single-app session auth with the landlord, admin, and tenant roles; per-property scope predicate in the same SQL as the read or write. Source: `C08:99`; `C03:286`, `C03:326`, `C03:332-336`.
  - **FR-008-CAND Maintenance actor** [CANDIDATE]. Whether a distinct maintenance role exists is open (S2); freezes at G1. Source: `C03:335`; `C08:352`.

## 6. Non-functional requirements (summary)

- The full NFR spec lives at `docs/reference/planning-snapshot/blueprint-v2/14-nfr-spec.md` (`14NFR:1`); apply the fused deltas in C08 section 4 (`C08:248-296`) before this PRD's NFR block is expanded. The register covers families COR, IDEM, TX, CONC, AVAIL, PERF, SEC, PRIV, MAIN, USE, A11Y, COMP (`14NFR:32`). NFR-INT retires as a cross-system family; replacements NFR-API-001, NFR-API-002, and NFR-AVAIL-006 are `[CANDIDATE]` (`C08:288-291`, `C08:276`).
- Non-negotiables preserved: correctness over speed with the billing run as one ACID unit (`14NFR:57`); integer-centavo money, NUMERIC(12,2), Largest Remainder with tenancy_id ASC tiebreak, zero-variance SUM check (`C08:295`); idempotent reruns (INV-IDEM-001); user-route rate limits, minus the retired service rows (`C08:281`); argon2id `m=65536 KiB, t=3, p=1` per the applied correction (`C08:235`).
- Single-database continuity: no peer availability question remains; demo continuity, the offline fixture, and local PostgreSQL 16 fallback survive; before defense, `pg_dump -Fc` within 1 hour, and the restore drill must re-verify the money gate (Q1a/Q2/Q3) in under 2 minutes (`C08:272-276`).

## 7. Acceptance criteria

### 7.1 A1-A6 (labels kept, numbers exact)

Text quoted from `01PRD:48-53`; fused anchors and test anchors from `C08:84-89`. Do not renumber (`04SPEC:461`).

- **A1** Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500. Anchors: FR-004, FR-005; tests U-A1, Q1a.
- **A2** Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line. Anchors: FR-005, FR-003; test U-A2.
- **A3** Double billing run yields zero dupes. Anchors: FR-003, FR-006; tests U-DUP-1, Q3.
- **A4** Over-capacity insert rejected; overlapping bed stay rejected. Anchors: FR-001, FR-002; tests CAP-1, OVL-1, Q1b.
- **A5** Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it. Fused reading: `request sent` now means inspection row created in-app (`C08:88`). Anchors: FR-007, FR-012, FR-018, FR-019, FR-020..FR-023; tests MO-1/2, RES-1/2, Q6.
- **A6** SUM(allocations) = charge total for every charge, zero rows mismatch. Anchor: FR-004; tests U-ZVAR-1, Q2.

### 7.2 Care flow acceptance (drafted placeholders, `04SPEC:168-173`)

- **AC-D1** All five workflow statuses reachable (REPORTED to VERIFIED to FOR_REPAIR to REPAIRED to CLOSED); closure blocked until repair or authorized resolution. Anchors: FR-010, FR-015.
- **AC-D2** All four classifications selectable and persisted. Anchors: FR-011.
- **AC-D3** Move-in baseline exists before comparison; comparison output identifies differences; verified charge emitted only when classification is tenant-caused and landlord/authorized verification is recorded. Anchors: FR-009, FR-012 (`08BR:171`).
- **AC-D4** Flag fires at 3 or more reports of the same asset plus category within 6 months; no flag below threshold. Anchors: FR-013.
- **AC-D5** Task generated from schedule; overdue surfaced (due_date < now AND status = pending), never stored; next-due retained. Anchors: FR-014.
- **AC-D6** Restricted space blocks assignment; clearance restores availability. Anchors: FR-019, FR-022, FR-023.

Note [D]: the former integration acceptance AC-I1..I4 (`04SPEC:174`) retire with the wire; their surviving behaviors are A3, A5, and the FR-024 replay rule. Kept IDs per `C08:63`: API-AUTH-3, API-RL-1, API-MO-1 to 3 (internal semantics), API-RES-1/2, Q6.

## 8. Business rules and invariants (summary and pointers)

- Business rules: 143 rules, 108 strict invariant candidates, 13 conflict or open entries, in `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md` (`08BR:31`).
- Invariants: 28 invariants in `docs/reference/planning-snapshot/blueprint-v2/09-invariants.md` (`09INV:17-46`).
- Mapping: C08 section 2 maps all 28 invariants to their enforcing BRs (Table A), lists 27 strict BRs with no INV row as `[CANDIDATE]` new invariants (Table B: 27 gap BRs yielding 25 proposed IDs - INV-AUTH-001..020 plus INV-RATE-001, INV-DEP-001, INV-ALLOC-005, INV-MNT-001, INV-INSP-001; INV-AUTH-003 and INV-MNT-001 each reused once), lists retired or remapped BRs (Table C), and policy rules with no invariant (Table D); coverage is 28/28 and 143/143, script-checked (`C08:113-227`).
- RTM seed: C08 section 5 fixes the row shape and adds the mandatory INV column (`C08:299-305`); the RTM file itself is Phase 1 (`docs/01-requirements/rtm.md`).

## 9. Open items

Awaiting Engr. Oquindo:

- Rubric and deadline: no formal project spec or rubric is on file beyond the IM module; the rubric application question is RQ-14; the deadline is set by the instructor (`04SPEC:41-42`, `04SPEC:471`). The status line repeats this.
- Trim framing: the instruction to trim RENTRACK's 16 entities carries no target count (`C10:31`; `CV1:40`). No requirement-preserving RENTRACK-side cut survives (`CV1:65-67`); the trim is answered on the DORMCARE side (30 named entities to 25 domain base tables, 5 folds, plus column trims) (`CV1:67`, `CV1:146`). Confirm the principle-not-count reading in writing before freeze; the CV1-15 defense pack and its two conditional redesign candidates are not shipped yet (`CV1:225`; `RV1:28`).

Schema review leftovers (CV1 findings; they block the named artifacts, not this PRD):

- CV1-01 (major, most dangerous): `occupancy_history.tenancy_id NOT NULL` cannot represent space-scoped restrict or clear events on vacant spaces; needs nullable-with-CHECK, a `space_event` table, or restriction-triple-only history. Affects FR-019, FR-022, FR-023 (`CV1:167`, `CV1:220`, `CV1:240`).
- CV1-02 (major): actor FK type conflict, uuid vs BIGINT, on care tables before migrations 007-010 (`CV1:221`).
- CV1-03 (major): `condition_record.tenancy_id` missing from the C02 column list; baseline linkage for FR-012 (`CV1:222`).
- CV1-04 (major): views still reference the removed stored `total_due`; contradicts FR-005 derived balances (`CV1:223`).
- CV1-05 (major): C02 seeds carry pre-ruling codes and shapes; one revision pass before seed authoring (`CV1:224`).
- CV1-14: `verified_charge.inspection_id NOT NULL` forbids mid-tenancy verified damage charges; requirement ruling needed (`CV1:234`).
- CV1-06..CV1-13 (minor): citation, wording, and link fixes in the next accuracy pass (`CV1:226-233`).

Requirement-level opens carried from C08 section 6 (`C08:344-356`):

- C1 expected_move_out in the fused inspection row (affects FR-002, FR-020) (`C08:346`).
- C3 cycle status vocabulary (billed vs open/posted); C4 zero-occupant charges vs strict zero-variance; C5 AVAILABLE wording vs derived vacant/occupied; C6 rule-selection fail-closed vs priority (`C08:347-350`).
- OQ4, OQ5, OQ6, OQ8: charge freeze, deposit lifecycle, damage path, booking race (`C08:351`).
- RQ-06 maintenance role; RQ-07 tenant damage reporting; FR-025 reminder scope; the 27 gap BRs (25 proposed IDs) and the fused NFR-API/AVAIL rows freeze at G1 (`C08:352-355`).
- Tracked in the consolidation fix register, including RV-D1 for the unshipped CV1-15 pack (`RV1:28`).

## 10. Source map

Short keys used in this file (paths are repo-relative, rooted at the Lintel repo `04-Joint-Project`):

- `01PRD` = `docs/reference/historical/01-RENTRACK-Group4/01-PRD.md`
- `PROP` = `docs/reference/historical/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`
- `JOINT` = `docs/reference/historical/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- `C01` = `docs/reference/planning-snapshot/consolidation/C01-fused-schema.md`
- `C02` = `docs/reference/planning-snapshot/consolidation/C02-data-build.md`
- `C03` = `docs/reference/planning-snapshot/consolidation/C03-contracts.md`
- `C04` = `docs/reference/planning-snapshot/consolidation/C04-modules-ownership.md`
- `C05` = `docs/reference/planning-snapshot/consolidation/C05-workflows.md`
- `C07` = `docs/reference/planning-snapshot/consolidation/C07-fix-register.md`
- `C08` = `docs/reference/planning-snapshot/consolidation/C08-requirements.md`
- `C09` = `docs/reference/planning-snapshot/consolidation/C09-implementation.md`
- `C10` = `docs/reference/planning-snapshot/consolidation/C10-phase0.md`
- `CV1` = `docs/reference/planning-snapshot/consolidation/CV1-schema-adversarial.md`
- `RV1` = `docs/reference/planning-snapshot/consolidation/RV1-fix-verification.md`
- `06BRIEF` = `docs/reference/planning-snapshot/blueprint-v2/06-fused-product-brief.md`
- `08BR` = `docs/reference/planning-snapshot/blueprint-v2/08-business-rules.md`
- `09INV` = `docs/reference/planning-snapshot/blueprint-v2/09-invariants.md`
- `14NFR` = `docs/reference/planning-snapshot/blueprint-v2/14-nfr-spec.md`
- `04SPEC` = `docs/reference/planning-snapshot/blueprint/04-wp-requirements.md`

Trace rows live in `docs/01-requirements/rtm.md` (Phase 1). Requirement text lives here; if the two diverge, this PRD wins and the RTM is fixed.

Glossary: the fused term glossary lives under C09 TASK-007 scope (parallel fixer); this PRD defers term definitions there until G1.

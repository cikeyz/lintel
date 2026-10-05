# CV3 - Lintel Consolidation Consistency Verification (C01-C11)

Status: VERIFIER REPORT, 2026-10-03. Write scope: this file only. Sources audited read-only.
Auditor: verifier agent, consolidation swarm.
Method: read C01 through C11 in full plus `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md`; probed cited sources with `Get-Content` slices, `Select-String`, `Test-Path`, and directory listings. Every row below rests on observed file content, not recall.

Severity scale: pass | low | medium | high.

## 1. Findings table

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| B-01 | Palette compliance holds. All 18 hex occurrences across C10 and C11 are exact guide values (#2F4156, #C8C3BA, #C2603F, #F6F3EE, #6B8F71, #D9A441). Non-guide hexes appear only as explicitly labeled inherited-token conflicts: #FFFFFF (C11:51, frozen `paper`), #B91C1C (C11:62, frozen `bad`), #1D4ED8 (C11:65, "blue is not in the Lintel palette"), #111827 (C11:69, frozen ink). C11:56 also flags the guide's own slate-vs-terracotta split for primary buttons as `[TO-DECIDE]`. | pass | C10:56; C11:49-54, 56, 62, 65, 67, 69, 79-85 vs brand-guide.md:25-30 | none |
| B-02 | Type families match the guide. C10:57 and C11:93 both give Manrope / DM Sans / Work Sans with body in the same family; Manrope is called "first listed", which matches guide:38 order. | pass | C10:57; C11:93 vs brand-guide.md:36-41 | none |
| B-03 | Taglines quoted without drift. C10:58 quotes "Holds the whole place up." verbatim against guide:16 and points alternatives at guide:14-19; C11:98 states the guide carries four taglines at guide:16-19. No tagline text is altered anywhere. | pass | C10:58; C11:98 vs brand-guide.md:14-19 | none |
| B-04 | Defense statement never re-quoted, so no drift possible. Neither C10 nor C11 reproduces the statement text; both only reference it (C10:59 cites guide:12 and guide:69 "use once"; C10:67, 138, 174 repeat the once-only rule). guide:12 holds the text, guide:69 holds "Use the defense statement once." | pass | C10:59, 67, 138, 174 vs brand-guide.md:12, 69 | none |
| B-05 | No old candidate name appears as live. Grep for the nine ballot finalists (UPAYOS, AYOS, LEASECARE, KALUPA, SETTLE, PUGAD, UPAKEEP, RENTMEND, LEASETENDER) plus CONDO-LINK over the consolidation folder hits only C07 MOOT rows and C06:356 (ADR 0011 alternatives, stated "were never voted on"). Zero hits in C10 and C11. RENTRACK/DORMCARE appear in C10/C11 only as "formerly" or superseded input (C10:60; C11:158, 170). | pass | grep over `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/*.md`; C10:60; C11:170 | none |
| B-06 | C10:61 parenthetical "(repo file listing: brand guide md + xlsx only)" is imprecise: `docs/06-brand/` holds three files (brand-guide.md, Lintel-Brand-Guide.xlsx, README.md). The claim it supports, no logo asset exists, is true: recursive search for png/svg/jpg/ico in the repo returns zero files. | low | directory listing of `docs/06-brand/`; image-file search over `04-Joint-Project/` returned empty; C10:61 | Reword to "no image or logo file exists in the repo; brand assets are brand-guide.md plus xlsx". |
| B-07 | C10:56 resolves the guide's slate-vs-terracotta primary-button ambiguity silently (slate = "headers, wordmark, primary elements", accent = "key actions"), while C11 logs the same ambiguity as undecided (C11:56, C11 sec 6 item 4). The two brand-facing files disagree on whether the split is settled. Both readings are defensible: guide:25 puts "primary buttons" under slate, guide:27 puts "key actions" under terracotta. | low | C10:56; C11:56; C11:213 vs brand-guide.md:25, 27 | Add C11's TO-DECIDE note to C10:56, or cross-reference it, so the deck block does not present an open item as settled. |
| D-01 | Doc-layer naming conflict, unresolved: two schemes occupy docs/ numbers 04, 05, 06 with different meanings, and three scaffold layers have no home in the branch-A map. Full statement, file:line list, and canonical recommendation in section 2. | medium | section 2 | Rule scheme A (keep scaffold) via C09 TASK-006 (C09:325-338), then amend V2-02 layer names and MASTER-PLAN:176-178 as section 2 recommends. |
| D-02 | The conflict is flagged but owned nowhere yet: MASTER-PLAN:363 records the scaffold agent's reconciliation flag, C06:581 recommends adopting the live tree, C10:112 tells the deck to show the repo tree, and C09:325-338 gates a ruling on Carl. No ruling exists as of this pass. | medium | MASTER-PLAN:363; C06:581; C10:112; C09:328 | One ruling (scheme letter, date, decider) recorded in `docs/README.md` per C09:336, then close C07 K-07..K-10 and B-05. |
| X-01 | C07:7 target map does not match the files written: 9 of 11 slots differ (map C01 PM vs actual fused-schema; C02 requirements vs data-build; C03 data/ERD vs contracts; C04 contracts vs modules-ownership; C05 architecture vs workflows; C06 UI/UX vs architecture; C08 brand vs requirements; C09 QA vs implementation; C11 build vs ui-brand; C10 ops/presentations is the one partial match, C07 matches). Consequence: "APPLY->Cn" dispositions route work to wrong filenames - E-01..E-26 say APPLY->C03 but the schema/ERD file is C01 (C01 sec 2 and 4 did absorb the ADV blockers); K-05 and K-07..K-10 say APPLY->C11 but C11 is the UI/brand file and the docs-layer ruling landed in C09 TASK-006; K-04 says APPLY->C08/C02 but actual C08 is requirements. Flagged three times, never reconciled: C09:37, C09:730, C11:7. | high | C07:7; C09:37, 730; C11:7; C01:111-148; C09:325-338 | Amend C07:7 to the actual filenames (they are what every read-first list cites) and add one line: pre-existing APPLY->Cn rows name the topic owner from the old map, not the filename. Alternative (renaming files) costs more: 11 files are cross-cited by name across the set. |
| X-02 | Module naming: no file silently picks an option. Grep for "Lintel Ledger or Lintel Upkeep or Lintel Rent or Lintel Care" over C01-C11 hits only C01:775 (explicitly "takes no position"), C04 (option table plus tagged recommendation), C07:19 (open), C06:356/373/585 (open in ADR 0011 and the follow-up register), and C11:151-152 (the side-by-side option table). C03, C05, C09 contain zero hits and stay on generic or internal terms. C04's Option B recommendation is correctly marked `[D]` and non-binding (C04:399-414); C11 keeps the pick `[TO-DECIDE]` (C11:164, 216); C09:43 states cards use "rental/billing module" and "property care module". | pass | grep results; C04:46, 394-399; C09:43; C11:149-152, 216 | none |
| X-03 | Internal module vocabularies differ across files with no reconciler: C03 uses M1/M2 plus seam (C03:224-228); C04 and C09 use M-RENT / M-CARE / M-CORE (C04:66-69; C09:80-84); C05 defines its own five flow modules Tenancy / Space / Billing / Condition / Maintenance, marked `[INF]` (C05:42-67); C11 uses sidebar groups Money / Care / Ops (C11:151-153). All are generic (no A/B leak), but three ID conventions coexist for the same two halves of the product. | low | C03:224-228; C04:66-69; C05:42-67; C09:80-84; C11:151-153 | Add one alias line in C04 sec 2.1 (M1 = M-RENT, M2 = M-CARE, former M3 = M-CORE; C05's five are flow-scoped [INF], not the ownership map). |
| C-01 | Citation spot-checks: 10 file:line citations spread across C03, C05, C09, C11 verified against the cited sources. 10 pass, 0 failures. Detail in section 4. | pass | section 4 | none |
| F-01 | C11 flag 1 (slot note) investigated and CONFIRMED: C07:7 does assign "C06 UI/UX (page map, flows, visibility)" and "C11 build/implementation"; the files on disk are C06-architecture.md (architecture, not UI) and C11-ui-brand.md (UI/brand, not build). C11:7's warning is accurate and folds into X-01. | pass | C07:7; directory listing of the consolidation folder | same fix as X-01 |
| F-02 | C11 flag 2 (16-taglines location) investigated and CONFIRMED: `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/16-taglines.md` exists and was read; `DBMS-MERGED-PROJECT-BLUEPRINT-V2/16-taglines.md` does not (Test-Path False; V2's 16 is `16-dev-standards-dod.md`). C11's cited lines all resolve: 16:5 (Sources read, brand-pack cite), 16:104 (RENTRACK/DORMCARE as nav labels), 16:106-109 (plain/accountable/calm tests), 16:112-113 (tone by surface), 16:114 (error vocabulary verbatim), 16:119 (money without alarm), 16:121 (damage without alarm), 16:123 (banned words), 16:125 (tagline at most once, login or about line). C11 cited the real path; no fix needed. | pass | Test-Path probes; Get-Content slices of 16-taglines.md lines 5, 104-114, 119, 121, 123, 125; C11:9, 105, 170, 225 | none |

Counts: pass 8, low 3, medium 2, high 1. No blocker: nothing found that makes a file's content false, only routing, reconciliation, and two wording nits.

## 2. Doc-layer naming conflict (statement, affected lines, recommendation)

### 2.1 The conflict, stated precisely

Scheme R (repo scaffold, committed, "repo skeleton"):

- `docs/04-ui`, `docs/05-api`, `docs/06-brand`, `docs/07-testing`, `docs/08-operations`, `docs/09-development` (plus 00-pm, 01-requirements, 02-data, 03-architecture, and unnumbered `decisions/`, `presentations/`).

Scheme V (branch-A planning: `02-doc-architecture-v2.md` plus the master-plan tree it cites):

- Fixed: `docs/04-qa` (V2-02:110, master :176), `docs/05-ops` (V2-02:120, master :177), `docs/06-presentations` (V2-02:156, master :178).
- Proposed: `docs/04-ui` (V2-02:104-108, L4) and `docs/08-brand` (V2-02:146-150, L8).

Collisions:

1. Number 04 means `ui` in R but `qa` in V (V itself notes the fight: V2-02:108 says 04-ui "needs a master plan tree edit" because master :176 fixes 04-qa at the 04 slot).
2. Number 05 means `api` in R but `ops` in V.
3. Number 06 means `brand` in R but `presentations` in V.
4. The brand folder number is 06 in the repo, 08 in V2-02's L8, and 06 in V3's mis-stated premise (C07 B-05) - three numbers for one folder (C07 K-08).
5. R's `07-testing`, `08-operations`, `09-development` have no slot anywhere in V's layer map; V puts tests at 04-qa (V2-02:116-118), ops at 05-ops (V2-02:126-127), and never places dev standards (C07 K-09). R's unnumbered `presentations/` is V's `06-presentations`.
6. Same numbers, different meanings, both cited as authority: C09:333 reads both; C07 K-07 says "occupied twice with different meanings".

### 2.2 Every affected file:line

Conflict sources (Scheme V):

- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md:104, 105, 106, 108` (04-ui proposal + placement note), `:110, 116, 117, 118` (04-qa fixed), `:120, 126, 127` (05-ops fixed), `:146, 147, 148, 150` (08-brand proposed), `:156, 157` (06-presentations fixed), `:172` (05-ops in the precedence list), `:194` (folder rule), `:223-226` (branch-A tree with the two proposed rows).
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:176` (04-qa), `:177` (05-ops), `:178` (06-presentations), `:363` (scaffold agent's reconciliation flag).

Scheme R anchors (repo, committed):

- `DBMS/Project/04-Joint-Project/docs/README.md:15, 16, 17, 18, 19, 20` (layer rows), `:24` (05-api explained), `:26` (06-brand).
- `DBMS/Project/04-Joint-Project/AGENTS.md:42` (08-operations runbook), `:121` (05-api), `:124` (07-testing), `:125` (08-operations), `:135` (evidence path `docs/07-testing/evidence/`).
- `DBMS/Project/04-Joint-Project/.github/CODEOWNERS:31` (/docs/07-testing/), `:33` (/docs/06-brand/).
- Brand content already committed at `docs/06-brand/` (18-lintel-decided.md:14-17, commit ebc88ff).

Consolidation files that discuss or depend on the conflict:

- `C07-fix-register.md:20` (K-05 reconcile flag), `:120` (B-05 brand number), `:202` (K-07 the collision), `:203` (K-08 three brand numbers), `:204` (K-09 unplaced scaffold layers), `:205` (K-10 committed-content rename cost).
- `C09-implementation.md:64` (row 14: 04-qa evidence -> 07-testing), `:87, 169, 205, 210, 255, 303, 321, 337, 430, 513, 561, 583, 584, 585, 586, 639, 642, 644, 688` (all hard-code scaffold `docs/07-testing/evidence/` and `docs/08-operations/` paths; every one breaks under scheme B), `:325-338` (TASK-006, the ruling card; `:328` scheme A vs B, `:333` reads V2-02:104-148 and :194, `:334` rename blast radius, `:338` closes K-07..K-10 and B-05).
- `C10-phase0.md:111` (planned layers 07-testing, 08-operations), `:112` (explicit conflict note: repo numbering is current truth, 04-qa/05-ops superseded).
- `C06-architecture.md:362` (records that ADR 0012's live tree differs from V2-02:194,225-226), `:363` (ADR 0012 adopts the scaffold layers), `:581` (open item 3: adopt the live tree, mark V2 names historical).
- Consumers that use Scheme R paths without deciding anything: `C03:31, 49`; `C04:16, 225, 240`; `C11:5, 30`.

### 2.3 Canonical recommendation: Scheme R (the scaffold set)

Recommendation: canonical = `00-pm, 01-requirements, 02-data, 03-architecture, 04-ui, 05-api, 06-brand, 07-testing, 08-operations, 09-development, decisions, presentations`.

Reasoning:

1. It is the committed reality. CODEOWNERS, AGENTS.md (including the normative evidence path at AGENTS:135), docs/README.md's table, and CONTRIBUTING were all written against it; the repo constitution would have to change under scheme B.
2. The brand content is already committed at `docs/06-brand/` (commit ebc88ff). C07 K-10 states the rename cost is real: it moves committed content, not stubs.
3. Scheme V is branch-A planning, and D9=B supersedes branch-A passages (MASTER-PLAN:361). Its own tree still shows `rentrack/` and `dormcare/` app folders (V2-02:223-227 region), which are void, so the whole tree block is stale, not just the layer numbers.
4. Scheme B does not even close K-09: V2-02 has no slot for `05-api`, `09-development`, or dev standards at all, so renaming to V's numbers still requires inventing new layers. Scheme A closes K-09 by declaring R's layers canonical.
5. Two of the three consolidation files that discuss the conflict already lean this way: C06:581 ("adopt the live tree") and C10:112 ("show the repo's actual tree").
6. Cost: scheme A = one record line in `docs/README.md` plus planning-side amendments (V2-02 layer names marked historical; master tree :176-178 rewritten). Scheme B = a `git mv` batch, moved brand content, and edits to AGENTS (5 lines), CODEOWNERS (2 lines), docs/README (12 rows), CONTRIBUTING, and ~20 C09 path references, plus a committed ADR 0012 that would need superseding.

Mapping for readers of the old names (record it in the docs/README ruling line):

| Scheme V / master name | Canonical (Scheme R) |
|---|---|
| docs/04-qa | docs/07-testing |
| docs/05-ops | docs/08-operations |
| docs/06-presentations | docs/presentations (unnumbered) |
| docs/08-brand (proposed) | docs/06-brand |
| docs/04-ui (proposed) | docs/04-ui (already canonical) |
| dev standards (unplaced) | docs/09-development |

Execution order: rule first (C09 TASK-006, gated on Carl), then amend V2-02 and MASTER-PLAN:176-178 in the consolidation pass, then close C07 K-07, K-08, K-09, K-10, B-05 against that ruling. No repo folder moves.

## 3. Cross-file module naming (detail)

- C04 (the ownership spec) recommends Option B, Lintel Ledger + Lintel Upkeep, marked `[D]` and overridable (C04:46, 399-414), with the option table quoted from guide:62-63 (C04:394-395) and the open item restated (C04:397).
- C03: generic M1/M2 module labels and `m1.*` / `m2.*` internal operation names only; no A or B name anywhere.
- C05: explicitly declares its five-module flow map `[INF]` with "no source names Lintel internals" (C05:42-44); no A or B name anywhere.
- C09: states cards use "rental/billing module" and "property care module" and cites the open pick (C09:43); module table uses M-RENT/M-CARE/M-CORE (C09:80-84).
- C11: shows Option A, Option B, and the interim guide:65 generic labels side by side (C11:149-152); the pick stays `[TO-DECIDE]` (C11:164, 216); the blast radius is stated as presentation-only (C11:155-164).
- Verdict: no file silently picks an option, and no file picks a different option from C04 - the only recommendation in the set is C04's, and it is tagged non-binding. The residual defect is X-03 (three internal ID conventions), which is a vocabulary tidy-up, not a decision leak.

## 4. Citation spot-checks (10 across C03, C05, C09, C11)

| # | Cited in | Citation | Claimed content | Observed at source | Verdict |
|---|---|---|---|---|---|
| 1 | C03:49 | contracts/README.md:6-8 (`REPO-C1`) | Quote: "Under the fused topology this contract describes the internal HTTP API of the single application rather than an inter-system boundary" | lines 6-8 carry the sentence verbatim | pass |
| 2 | C03:49 | docs/05-api/README.md:5-9 (`REPO-A5`) | `docs/05-api/` is the prose layer mirroring the YAML and never outranks it | lines 5-9: "all mirroring `contracts/openapi.yaml`. The wire authority stays in `contracts/` ..." (paraphrase, accurate) | pass |
| 3 | C03:48 | MASTER-PLAN.md:30 (`MSTR:30`) | Master plan locked "OpenAPI YAML as human contract authority + Zod as runtime authority" | line 30 contains the phrase verbatim in the locked-decisions list | pass |
| 4 | C05:74 | 12-workflows-dormcare-integration.md:35 (`12v2:35`) | DEF-1: proposal labels the entry stage with `(DORMCARE)` | line 35 carries DEF-1 with the string `(DORMCARE) --> (VERIFIED) --> (FOR REPAIR) --> (REPAIRED) --> (CLOSED)` | pass |
| 5 | C05:74 | RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:137-139 (`JOINT:137-139`) | Joint concept uses `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` | line 139 holds the chain; 137-138 the lead-in | pass |
| 6 | C05:38 | 11-workflows-rentrack.md:10 (`11v2:10`) | Money is integer centavos in code and NUMERIC(12,2) in DB, never float | line 10 is that sentence verbatim | pass |
| 7 | C09:64 | repo AGENTS.md:135 (`AGENTS:135`) | Evidence lives under `docs/07-testing/evidence/` | line 135 reads "`docs/07-testing/evidence/`; an ADR when a decision is made..." | pass |
| 8 | C09:43 | C04:388-421 (`C04:388-421`) | Module naming Option A vs B open, described in C04 | line 388 = "## 5. Naming recommendation: Option A vs Option B"; section 5 runs to line 418 with the separator at 420 | pass |
| 9 | C11:7 | C07-fix-register.md:7 | C07's map assigns UI/UX to C06 and build/implementation to C11 | line 7 is the target-map line carrying both assignments | pass |
| 10 | C11:49 | brand-guide.md:25 (`guide:25`) | Primary row: #2F4156 for headers, navigation, wordmark | line 25: `| Primary | Deep slate blue | #2F4156 | Headers, navigation, primary buttons, wordmark |` (C11 cites a partial quote; C11:56 acknowledges the omitted "primary buttons" - see B-07) | pass |

Result: 10 of 10 resolve; zero failures. Additional probes run beyond the ten (all pass): C11:206 -> 01-PRD:48 is A1 and :50 is A3 (the correction C11 and C07 B-10 claim is right); C11:37 -> 14-Frontend:29 "theme {light} defense-only (dark deferred)" and :35 Decisions-log rule and :37 token map; C11:105/170 -> 16-taglines:104-109; C11:225 -> 16-taglines:5; C09:41/639 -> MASTER:361 and :229; C07:205 -> 18-lintel-decided:14-17; C06:362 -> V2-02:225-226; C05 job table -> JOINT:207, 209, 210, 211 (automation items 14-17, exact).

Coverage caveat: these are 10 sampled citations plus 9 extras. C05 alone carries several hundred file:line anchors; this pass spot-checks, it does not exhaustively re-verify the set.

## 5. Method and read set

- Read in full: C01-fused-schema.md (793 lines), C02-data-build.md (733), C03-contracts.md (506), C04-modules-ownership.md (472), C05-workflows.md (1614), C06-architecture.md (606), C07-fix-register.md (223), C08-requirements.md (374), C09-implementation.md (749), C10-phase0.md (196), C11-ui-brand.md (226), brand-guide.md (71).
- Read for verification: contracts/README.md, docs/05-api/README.md, docs/README.md, AGENTS.md (targeted lines), CODEOWNERS (targeted lines), 02-doc-architecture-v2.md (targeted ranges), MASTER-PLAN.md (targeted lines), 01-PRD.md:46-54, 14-Frontend-Plan.md:29/35/37, 18-lintel-decided.md:1-5/14-17/32, 16-taglines.md (targeted lines), 11/12-workflows V2 files, Joint-Concept:137-141, 207-212.
- Probes: grep for ballot names, Lintel module-option names, all six palette hexes, doc-layer names, tagline and defense-statement text across the consolidation folder; Test-Path for both 16-taglines locations; recursive image-file search in the repo; directory listing of docs/06-brand.
- Write fence honored: this file is the only write.

(End of file.)

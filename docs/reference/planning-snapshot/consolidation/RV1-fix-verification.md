# RV1 - Post-Fix Verification of the Consolidation Set (C01-C11)

Verifier: RV1, consolidation swarm. Date: 2026-10-03.
Write scope: this file only. No audited file was modified.
Sources audited: CV1, CV2, CV3 (findings), then C01-C11 at their current on-disk state (all carry the "Updated 2026-10-02 (fix wave)" note; line counts shifted, so every cite below was re-read against the current file, not the CV-era line numbers).
Method: full reads of C07 and all fix-wave headers; targeted region reads of C01-C11 for every finding; a scripted re-run of the CV2 leak scan (rg, case-insensitive, 12 terms; 570 hit lines, plus a supplementary "event id"/"event-id" grep); a scripted recount of C07 rows; file probes outside the folder for the doc-layer resolution and the amendment block.

No em dashes; ASCII only. No fabrication: every row carries a current file:line anchor from this pass.

## 0. Verdict summary

1. CV1 blockers/majors: 5 of 6 fixed with real edits (CV1-01, CV1-02, CV1-03, CV1-04, CV1-05). CV1-15 (major) is only partially fixed and is NOT logged in C07 -> defect RV-D1.
2. CV2 majors: all 12 major leak passages (L-01, L-04..L-11, L-13, L-14, L-16) and the major cross-file contradiction XC-1 are fixed. L-02, L-03, L-12, L-15 and L-17..L-20 (minors) are fixed. XC-3 and XC-5 fixed; XC-2 and XC-4 are NOT fixed and NOT logged -> defects RV-D9, RV-D10. Register gaps M-01..M-06 are all closed (G-15..G-18 rows added; V1-08/V1-09 cites corrected; counts line updated).
3. CV3: X-01 (high) fixed (C07:7-9 rebuilt, routing note added). D-01/D-02 (medium) substantially resolved via C07 K-11 + the AMENDMENT block in 02-doc-architecture-v2.md, but the docs/README record line C09:337 asks for is absent and C09:225/329 still gate TASK-006 on "Carl's ruling" -> residual defect RV-D12. B-06/B-07 (low) fixed in C10. X-03 (low) mostly addressed by C04 provenance lines.
4. Leak claim: "zero live leaks" does NOT hold literally. Of 570 term hits, 567 classify CORRECTLY-MARKED or INTERNAL-CORRECT. One is a live unmarked wire residue: `bill_item.source_event_id` in the DBML (C01:431, and C05:1485 in prose). One is stale wire semantics in a default-deleted branch (C02:477, "a hard 409 is for stale sequence or older occurredAt"). The 20 CV2 leak passages themselves are all rewritten or explicitly marked. Verdict: the leak cluster is fixed; the files are not literally leak-free.
5. Silent drops: 8 CV1 items F1 declared open in its own report have no fix and no C07 row (CV1-06, CV1-07, CV1-08, CV1-09, CV1-10 partially, CV1-13, CV1-14, CV1-15). CV1/CV2/CV3 findings as a family have no dedicated C07 group; the only CV-era content in C07 is the CV2 M-01..M-04 pointers inside G-15..G-18 and the C01:788 checklist mention.
6. Go/no-go: NO-GO as-is under the swarm's own completeness rule (a major finding, CV1-15, is neither fixed nor OPEN in C07; two files still contradict the rest on module naming). A 5-item cleanup pass converts it to GO; no schema rework is needed (details in section 8).

## 1. CV1 disposition ledger (blockers/majors first, then F1's own open list)

| ID | Sev | Current state | Evidence (current lines) | Disposition |
|---|---|---|---|---|
| CV1-01 | major | FIXED. `tenancy_id` nullable with event-conditional CHECK; ruling flows into T16 row, DBML, relationship list, FLAG-13, C02. | C01:70 (T16 RULING CV1-01), C01:501 (DBML note), C01:289 (relationship 21, child partial), C01:747 (FLAG-13), C02:225 (seed pair names an explicit tenancy or NULL) | Fixed |
| CV1-02 | major | FIXED. All care actor FKs now UUID and annotate the type source. | C02:261, 262, 268, 269, 270 (each "UUID FK app_user", "app_user.id is uuid per 09:136") | Fixed |
| CV1-03 | major | FIXED. `condition_record.tenancy_id BIGINT FK NOT NULL` present. | C02:262; C01:81 T20 anchor updated (C02:262) | Fixed |
| CV1-04 | major | FIXED. Both views rewritten to SUM(bill_item.amount); ruling and build instruction present in C01 and C02. | C01:106, C01:741 (FLAG-07), C02:227 (RULING CV1-04), C02:706 (V1-FIX-7) | Fixed |
| CV1-05 | major | FIXED. Seeds rebased: T-0001, PROP-001, exclusive-end cycle, 09 rate shape, classification as CHECK; checklist now demands the C02 revision pass. | C02:4 (note), C02:254, C02:344, C02:348, C02:351, C02:321/332; C01:788 | Fixed |
| CV1-15 | major | PARTIAL, UNREGISTERED. C01 7.3 argues the no-cut outcome ("not by deleting graded billing machinery") but the requested fallback pack (Property-under-written-single-building-ruling; Space supertype with replacement guards) is not shipped, the defense does not cite each must-survive mechanism, and there is no C07 row. | C01:184-186 (mandate and three-level trim), C01:213 (arithmetic), C01:723-725 (7.3 defense), C01:192 (V3-01 gate only), C01:134 (F12 revival rule only); C07 grep "CV1" = zero rows | Defect RV-D1 |
| CV1-06 | minor | NOT FIXED, UNREGISTERED. C01:213 still reads "25 domain base tables + 1 derived view + 4 absorbed-with-host + CHECK-absorbed classification" (reads 31 against 30) while C01:697 says "Table folds: 5". | C01:213 vs C01:697 | Defect RV-D2 |
| CV1-07 | minor | NOT FIXED, UNREGISTERED. `source_event_id` still a live DBML column with no producer and no ruling; the 1:1 link is still double-encoded on both sides. C04:454 asserts survival as correlation but C01/C02 do not carry that ruling. | C01:64 (T10 lists it), C01:431 (DBML), C01:432 + C01:588 (both link sides), C02:219, C02:270-271; C05:1485 ("with source event id") | Defect RV-D3 |
| CV1-08 | minor | NOT FIXED, UNREGISTERED. T06 DBML has no one-level space-ref CHECK despite 09:57; C02 003 lists only the tenancy CHECK. | C01:368-378 (T06, no note), C02:201-205 (only tenancy_one_level) | Defect RV-D4 |
| CV1-09 | minor | NOT FIXED, UNREGISTERED. FLAG-11 promises asset_type TEXT CHECK with frozen seed list; DBML column is plain text. | C01:745 (FLAG-11) vs C01:512 (`asset_type text [not null]`), C02:255 (granularity still open) | Defect RV-D5 |
| CV1-10 | minor | PARTIAL, UNREGISTERED. CV1-10's target phrase is gone, but V3-03 still cites "mid-cycle TEN-1205-05" as a collision while FLAG-03 rules mid-cycle is handled by occupancy_day, not rate versioning. | C01:194 vs C01:737 | Defect RV-D6 |
| CV1-11 | minor | FIXED. Wording now names the cycle serialization row and the bill_item cycle leg and states the allocation UQ has no cycle leg. | C01:140 | Fixed |
| CV1-12 | minor | FIXED. Section 9 pointers now correct (open decisions are section 9); ADV:31 F21; D-27 at C02:650; vacancy refs at C02:412/C02:554; OQ5 phantom claim replaced with "no separate OQ5 ruling invented"; V3-15 used for the common-area ruling. | C01:79, 141, 202, 722, 749, 754; C01:69 (T15) | Fixed |
| CV1-13 | minor | NOT FIXED, UNREGISTERED. "Keeping T04 closes the bed-space attribution gap" stands; no care table carries a bed_space_id FK. | C01:91, C01:206 vs T17/T21/T23 column lists (C01:78, 82-84) and C02:255-270 | Defect RV-D7 |
| CV1-14 | minor | NOT FIXED, UNREGISTERED. `verified_charge.inspection_id` still NOT NULL; no ruling on mid-tenancy verified damage charges without an inspection. | C01:580 (DBML not null), C01:84; C02:270; C07 grep = zero rows | Defect RV-D8 |

CV1-12 note: the CV1-12 "seven defects" list resolves in the current text except nothing new was found broken by the citation pass.

## 2. CV2 disposition ledger

### 2.1 Leak passages (all live-leak findings)

| ID | Sev | Current state | Evidence (current lines) | Disposition |
|---|---|---|---|---|
| L-01 | major | FIXED. F2.6 now: "the sequence and occurredAt staleness rule dies with the wire ... state-precondition rule at C03:273". | C05:280-284 | Fixed |
| L-02 | minor | FIXED. Handlers are "reminders, notifications"; inspection open is explicitly same-tx. | C05:377-382 | Fixed |
| L-03 | minor | FIXED. Inbox leg retired; duplicate groups are bill_item and allocation only. | C05:395-397 | Fixed |
| L-04 | major | FIXED. "no ordering sequence store exists (the input's last_dormcare_seq and space_seq are dropped with the wire)". | C05:1339-1342 | Fixed |
| L-05 | major | FIXED. Space events carry "the space ref and reason only; event id, sequence, and occurred-at die with the wire"; clearance precondition is state RESTRICTED. | C05:1348-1359 | Fixed |
| L-06 | major | FIXED. ALT-7b: "no reconcile job exists" (adapted note cites C03:291); ERR-7c replay is Idempotency-Key based. | C05:1367-1384 | Fixed |
| L-07 | major | FIXED. 403 FORBIDDEN/FORBIDDEN_ROLE replaces SCOPE_DENIED; ERR-7g/7h use the admin override and M2 operations. | C05:1386-1402 | Fixed |
| L-08 | major | FIXED. F13.6 has no sequence or reconcile postcondition. | C05:1404-1411 | Fixed |
| L-09 | major | FIXED. State diagram guards are state preconditions; note says "guards are state preconditions, no sequence". | C05:1416-1430 | Fixed |
| L-10 | major | FIXED. Signature is inspection id/amount/classification/verified-by/evidence refs plus the user Idempotency-Key; event id, sequence, occurred-at die. | C05:1468-1474 | Fixed |
| L-11 | major | FIXED. One open verification per inspection, superseding row; replay by Idempotency-Key (200 DUPLICATE_IGNORED kept only as the response label, consistent with C03:310). | C05:1506-1514 | Fixed |
| L-12 | minor | FIXED. "the fused schema has no event-log or dedup table"; failed handoffs write an audit refusal row. | C05:1530-1538 | Fixed |
| L-13 | major | FIXED. Diagram uses the in-process call; replay branch keyed by Idempotency-Key, "not an event id". | C05:1551-1568 | Fixed |
| L-14 | major | FIXED. No reconcile row in the jobs table; the five surviving jobs are billing, overdue scan, move-out scan, preventive maintenance, recurring-issue evaluation. | C05:1594-1600 | Fixed |
| L-15 | minor | FIXED. Natural DB uniques plus mutation-replay rule; no event-log PK. | C05:1612-1618 | Fixed |
| L-16 | major | FIXED. "Ordering is state-based, not sequence-based ... no last_seq store exists". | C05:1633-1639 | Fixed |
| L-17 | minor | FIXED. 005 outbox topic CHECK is reminder-only; inspection_request deleted. | C02:238 | Fixed |
| L-18 | minor | FIXED. B-08 fix-back now reads "no reconcile capability, reconcile is retired with the cross-system design". | C07:129 | Fixed |
| L-19 | minor | FIXED. B1-WEB-10 maps to the internal ops view, landlord read, "no reconcile capability (C07 B-08 fix-back, corrected in this wave)". | C09:158 | Fixed |
| L-20 | minor | FIXED. "reconcile badge retired with the reconcile job". | C11:130 | Fixed |

### 2.2 Cross-file findings

| ID | Sev | Current state | Evidence | Disposition |
|---|---|---|---|---|
| XC-1 | major | FIXED. C06 now states the canonical outbox stance (cross-system bridge deleted; internal notifications outbox retained) in every previously contradicting spot. | C06:5, 65, 127, 131, 185, 274, 310, 339, 395, 415, 451, 515, 594, 599 | Fixed |
| XC-2 | minor | NOT FIXED, UNREGISTERED. C04 still says to retire `outbox`/`inbox`/`space_seq` as wire machinery (no carve-out for the retained notifications outbox) and still says single-app session auth "must be designed fresh", against C01 FLAG-17 and C06's kept sessions + argon2id. | C04:132, C04:133, C04:434, C04:436 vs C01:100, C06:328, C06:404-410 | Defect RV-D9 |
| XC-3 | minor | FIXED. C06 self-verification reworded to "live element" claims with the outbox allowlist; ip_hash disclosed as a live unrelated primitive. | C06:551, C06:599 | Fixed |
| XC-4 | minor | NOT FIXED, UNREGISTERED. The ID-format row still labels INSP-/EV-STUB-01 "(wire artifacts)". | C04:299 | Defect RV-D10 |
| XC-5 | minor | FIXED. C02 open item now follows the C01 FLAG-17/OD-9 ruling. | C02:732 | Fixed |

### 2.3 Register coverage gaps (CV2 section 2.3)

| Item | Current state | Evidence |
|---|---|---|
| M-01 (G27 state machines) | Closed: row G-15 added, OPEN. | C07:93 |
| M-02 (G28 sequences) | Closed: row G-16 added, OPEN. | C07:94 |
| M-03 (G34 backlog verify) | Closed: row G-17 added, OPEN. | C07:95 |
| M-04 (G41 coding-standards verify) | Closed: row G-18 added, OPEN. | C07:96 |
| M-05 (V1-08/V1-09 cites) | Closed: cites now :103 and :104. | C07:67-68 |
| M-06 (counts bucket) | Closed: counts line now reads "CLOSED 1 (K-11, disposition ALREADY-FIXED)". Recount by script: 159 data rows, OPEN 112, MOOT 32, VERIFIED 8, REJECTED 3, SUPERSEDED 3, CLOSED 1. Exact match. | C07:230 |

## 3. CV3 disposition ledger

| ID | Sev | Current state | Evidence | Disposition |
|---|---|---|---|---|
| X-01 | high | FIXED. C07:7-9 is the actual-filename map plus a routing note for pre-fix APPLY->Cn values. Residual: C09:38 and C09:731 still carry the old "FLAG to coordinator: reconcile C07:7" text. | C07:7-9; C09:38, C09:731 | Fixed, stale refs left (RV-D11) |
| D-01 | medium | SUBSTANTIALLY FIXED. Canonical scheme = committed skeleton, recorded as K-11 (CLOSED) and an AMENDMENT block at the top of 02-doc-architecture-v2.md (file exists; lines 3-9 carry the date and the full old->new mapping). K-07..K-10 and B-05 remain OPEN as execution rows against that ruling, which is coherent. | C07:212; 02-doc-architecture-v2.md:3-9; C10:113 | Fixed with residual (RV-D12) |
| D-02 | medium | PARTIAL. The ruling is recorded in the planning file, not in `DBMS/Project/04-Joint-Project/docs/README.md` as C09:337's check asks (docs/README.md:9-22 is only the layer table); C09:225/329 still gate TASK-006 on "Carl's ruling" although K-11 says the resolution is recorded. | C09:225, C09:329, C09:337; docs/README.md:9-22; C07:212 | Defect RV-D12 |
| X-02 | pass | SUPERSEDED BY EVENTS. No file silently picked an option, but the fix wave locked Option B in six files while C01:776 and C07:21 still carry it as open/unlanded. | C03:11; C04:46, 397; C06:5, 585; C10:61; C11:165 ("K-04 closed") vs C01:776, C07:21 | Defect RV-D13 |
| X-03 | low | PARTIALLY ADDRESSED. C04 has the M-RENT/M-CARE/M-CORE table plus a provenance line mapping M1/M2/M3; no explicit single alias line as proposed. No C07 row. | C04:67-71, C04:79 | Residual (minor, no row) |
| B-06 | low | FIXED. C10:62 now says no image or logo file exists; assets are brand-guide.md plus the xlsx. | C10:62 | Fixed |
| B-07 | low | FIXED. C10:57 states the slate/terracotta split is adopted and cross-references C11 sec 1.2 for control-level token application (where the TO-DECIDE lives). | C10:57; C11:213 | Fixed |
| B-01..B-05, C-01, F-01, F-02 | n/a | No action needed; nothing new observed against them. | CV3 section 1 | No change |

## 4. Leak scan re-run (scripted)

Command shape: for each term, `rg -i -c --fixed-strings` per file, then `rg -i -n` dumps; full dump retained in the harness temp dir. Terms: HMAC, outbox, inbox, "/v1", stub, live-switch, cross-system, service auth, STALE_REJECTED, SCOPE_DENIED, reconcile, event_id.

Per-term totals (C01-C11, current files):

| Term | Hits | Term | Hits | Term | Hits |
|---|---|---|---|---|---|
| HMAC | 78 | stub | 40 | SCOPE_DENIED | 3 |
| outbox | 88 | live-switch | 5 | reconcile | 47 |
| inbox | 69 | cross-system | 58 | event_id | 24 |
| /v1 | 118 | service auth | 20 | STALE_REJECTED | 20 |

Total: 570 hit lines. Classification after reading every hit line (plus context):

- LIVE-LEAK (1): C01:431 `source_event_id text` in the live DBML. The inbox that produced it is deleted (C01:102), no ruling repurposes it, and the T10 row still lists it without a disposition (C01:64). Related: C05:1485 "with source event id" in the F14.4 main flow (space-form, caught by the supplementary grep, not the underscore term). This is the literal counterexample to "zero live leaks".
- RESIDUAL-CONDITIONAL (1): C02:477 "a hard 409 is for stale sequence or older occurredAt only" inside the "inbox probe applies only if C01 retains the inbox (default: deleted)" branch. Explicitly default-deleted, so not a live design claim, but the stale semantics contradict C03:273-274 and survived the wave unflagged.
- MISLABEL, NOT A LEAK (1): C04:299 "(wire artifacts)" on INSP-/EV-STUB-01 human IDs (XC-4 unfixed).
- CORRECTLY-MARKED or INTERNAL-CORRECT (567): all other hits. Representative classification anchors: dropped-endpoint tables (C03:158-166, 375-405, 418-434), dead inventories (C03:200-212, 272-293, 305-310, 426-432), ADR tombstones (C06:328-346, 379-395, 562-570), retirements (C08:38-64, 137-145, 189-192, 250-284), implementation map (C09:90, 139-151), phase-0 deck gates (C10:11, 85, 139, 174), C05 adapted notes (C05:280-284, 397, 1367-1397, 1612-1639), internal /v1 API paths and internal /inbox ops views (C04:145-166, C11:154), live notifications outbox (C01:100, C02:238, C03:12, C06:5, C08:75, C09:150, C10:85), and the disclosed live ip_hash HMAC (C06:267, 551).
- Accepted open items that carry retired terms but are correctly marked: C03:310/428/491 (S6 keeps or drops a repurposed STALE_REJECTED; stamped as a conditional), C11:55/65/214 (STALE_REJECTED badge pairing as an explicit TO-DECIDE, consistent with C03 S6). Not leaks by the CV2 definition, but the two files should be closed together when S6 is ruled.

Leak verdict: the 20 CV2 passages and the 16-passage C05 cluster are genuinely rewritten, and the four isolated residues (L-17..L-20) are fixed. The literal claim "zero live leaks" fails on one unmarked dead field (C01:431 / C05:1485) plus one stale-semantics sentence (C02:477). No new live leak was introduced by the fix wave.

## 5. Spot-check of fixer edits (claimed vs observed)

| # | Claim (fixer note) | Observed at the claimed location | Pass |
|---|---|---|---|
| 1 | C01 note: CV1-01 tenancy-nullable ruling, DBML/relationship/merge-log alignment | C01:70 ruling text; C01:501 DBML note; C01:289 relationship 21; C01:747 FLAG-13. All say what was claimed. | yes |
| 2 | C01 note: CV1-04 view rewrite ruling | C01:106 and C01:741 state the 08 text is NOT reusable verbatim and name the SUM(bill_item.amount) rewrite. | yes |
| 3 | C01 note: CV1-12 citation pass | C01:141 vacancy refs, C01:722 ADV:31, C01:754 C02:650, C01:79 section 9, C01:69 OQ5 note. All corrected. | yes |
| 4 | C01 note: section 10 checklist corrected for the C02 revision pass | C01:788 names CV1-02/03/04/05 and CV2 L-17 and the seed-gate rerun. | yes |
| 5 | C02 note: care actor FKs to C01 uuid types | C02:261, 262, 268, 269, 270 each UUID plus the 09:136 note. | yes |
| 6 | C02 note: condition_record.tenancy_id added | C02:262 carries the column and the Reading A anchor. | yes |
| 7 | C02 note: views rewritten | C02:227 ruling plus C02:706 build instruction. | yes |
| 8 | C02 note: outbox topic reminder-only | C02:238 states topic CHECK `reminder` only, inspection_request deleted. | yes |
| 9 | C02 note: seeds rebased (T-0001, PROP-001, exclusive-end, 09 rate, CHECK classification) | C02:344, 348, 351, 321/332, 254; all match. | yes |
| 10 | C05 note: L-01..L-16 rewritten | All 16 regions re-read (section 2.1); each carries an adapted/dies-with-the-wire statement. | yes |
| 11 | C06 note: canonical outbox stance applied | C06:5, 65, 185, 395, 599 all carry the retained-notifications worker ruling. | yes |
| 12 | C07 note: map rebuilt, G-15..G-18 added, cites corrected, B-08 residue removed, K-11 recorded | C07:7-9, 93-96, 67-68, 129, 212; script recount matches the 159-row counts claim exactly. | yes |
| 13 | C09 note: B1-WEB-10 residue removed; docs-layer names applied | C09:158 and C09:65 match. | yes |
| 14 | C10 note: slate/terracotta and brand-asset wording, docs-layer names | C10:57, C10:62, C10:113 match. | yes |
| 15 | C11 note: Option B locked, reconcile badge dropped, module naming removed from register, outbox rows internal, mono list de-wired | C11:130, 150, 165; C11:55 outbox rows marked; C11:97-98 mono reworded. One exception: C11:216-217 still carry stale C07 line cites (below). | mostly |

Spot-check result: 14 of 15 claims fully hold at the claimed locations; the 15th holds on its main claims but the same file's carried-open list was not renumbered after C07 grew by 6 lines above Group 5.

## 6. Fixer cross-flags, checked

- C01:775 (OD-9, outbox final fate): still presented as an open recommendation ("keep slimmed ... drop only if reminders go synchronous"). This is a deliberate ternary and matches C01:100 and C02:732, so it is internally coherent, though C03:492 calls S7 CLOSED and C06:5 calls the stance canonical; the two docs read as "closed with a conditional reverse path" and "open recommendation" respectively. Not a leak, but the outbox status vocabulary differs across files (canonical stance vs open OD-9 vs closed S7).
- C01:776 (OD-10, module naming): still says "C01 takes no position beyond noting the pick must land before UI freeze", which is stale: the pick landed 2026-10-02 as Option B (C03:11, C04:46, C06:5/585, C10:61, C11:165). Confirmed defect RV-D13.
- C07:21 (K-04, module naming): still "Module naming still open ... pick before Phase 1 module docs lock. Status OPEN", directly contradicting C11:165 "Names are locked (Option B, guide:65): Lintel Ledger and Lintel Upkeep; K-04 closed." Confirmed defect RV-D13.
- C11:216 and C11:217 (carried open items): C11:216 cites C07:124, C07:116, C07:123 for tenant damage intake, clearance, and the /inbox capability row; after the fix wave those line numbers now point at B-03, A-15, and B-02 respectively (the correct rows are C07:130, 122, 129). C11:217 still flags "File slot: C11-ui-brand.md vs the C06 UI/UX slot in C07:7", but C07:7 now maps actual filenames. Stale cross-cites -> defect RV-D11b.
- C09:38 and C09:731 still say "FLAG to coordinator: reconcile C07:7" / "C07:7 target-map mismatch": stale after the rebuild -> defect RV-D11.

## 7. Defects table (ID, finding, severity, evidence, fix)

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| RV-D1 | CV1-15 (major) not logged and only partially fixed: no fallback pack, defense does not cite each must-survive mechanism, no C07 row | major | C01:723-725; C07 has zero CV1 rows | Add a C07 fix-wave row for CV1-15 (OPEN or ALREADY-FIXED with the 7.3 pointer) and either ship the two-candidate fallback pack in C01 or record its rejection in writing |
| RV-D2 | CV1-06 arithmetic wart survives: 25 + 1 + 4 + 1 reads as 31 against 30 sources | minor | C01:213 vs C01:697 | Apply the CV1-06 wording: "25 tables + 5 absorbed (4 with a host table wrap, 1 as a CHECK; Repair History is one of the 5 and renders as a view)" |
| RV-D3 | CV1-07 dead/double links: `bill_item.source_event_id` remains live with no producer; 1:1 charge-item link on both C01:432 and C01:588 (and C02:270-271); C05:1485 still says "with source event id" | minor (schema-visible) | C01:431, 432, 588, C02:270-271, C05:1485 | Rule one side of the link and drop or repurpose source_event_id in C01 and C02; update C05:1485 |
| RV-D4 | CV1-08 rate space-ref CHECK still absent from T06 DBML and C02 003 | minor | C01:368-378; C02:201-205 | Pin the CHECK and the property-default rule in T06 and migration 003 |
| RV-D5 | CV1-09 asset_type CHECK promise not reflected in the DBML | minor | C01:745 vs C01:512; C02:255 | Add the CHECK note or defer it in writing to the seed-authoring list |
| RV-D6 | CV1-10 partial: V3-03 still cites mid-cycle as a collision although FLAG-03 rules otherwise | minor | C01:194 vs C01:737 | Reword V3-03 to rest on 09:17 alone as CV1-10 asked |
| RV-D7 | CV1-13 bed-attribution claim still unsupported as stated | minor | C01:91, C01:206 vs C01:78/82-84 care FKs | Reword to "closure is via tenancy_id plus bed-typed property_asset rows" or add bed_space_id to condition/damage rows |
| RV-D8 | CV1-14 inspection_id NOT NULL unresolved for mid-tenancy verified charges | minor (DDL-visible) | C01:580, C01:84; C02:270 | Rule whether non-inspection verified charges are allowed; relax to nullable or require an inspection kind |
| RV-D9 | XC-2 residual: C04 retires outbox/inbox/space_seq wholesale and says session auth must be designed fresh, contradicting C01 FLAG-17 and C06 sessions/argon2id | minor | C04:132, 133, 434, 436 vs C01:100; C06:328, 404-410 | Carve out the notifications outbox and point session auth at C06 ADR 0004/0013 |
| RV-D10 | XC-4 residual: C04:299 still labels live human IDs "(wire artifacts)" | minor | C04:299 | Relabel to "human codes / golden evidence IDs" |
| RV-D11 | Stale cross-cites created by the fix wave renumber: C09:38/731 still flag C07:7 as mismatched; C11:216 cites C07:124/116/123 (now B-03/A-15/B-02); C11:217 stale file-slot note | minor | C09:38, 731; C11:216, 217; C07:7-9, 122, 129, 130 | Update or remove the stale pointers; prefer row IDs over line numbers for C07 cites |
| RV-D12 | CV3 D-02 partial: doc-layer ruling recorded in 02-doc-architecture-v2.md but not in docs/README.md; C09 TASK-006 still gated on a ruling that K-11 says is recorded | minor | C07:212; 02-doc-architecture-v2.md:3-9; docs/README.md:9-22; C09:225, 329, 337 | Add the record line to docs/README.md and restate TASK-006 as "apply/verify" rather than "await ruling" |
| RV-D13 | Module naming contradiction: C01:776 and C07:21 still say open/unlanded while six files lock Option B and C11 says "K-04 closed" | medium | C01:776; C07:21; C03:11; C04:46, 397; C06:5, 585; C10:61; C11:165 | Mark OD-10 and K-04 LOCKED Option B (date, source) or make the register row the single open item and correct C11 |
| RV-D14 | Leak residues: C01:431 source_event_id in live DBML (also C05:1485) and C02:477 stale-409 sentence in the default-deleted inbox branch | minor | C01:431; C05:1485; C02:477 | Fold into RV-D3; rewrite C02:477 to the state-precondition semantics or delete the dead branch |
| RV-D15 | Outbox status vocabulary differs: canonical stance (C03/C06) vs OD-9 open recommendation (C01:775) vs S7 CLOSED (C03:492) | minor | C01:100, 775; C03:492; C06:5 | One status note: retained slimmed and closed; OD-9 keeps only the documented reverse path |

## 8. Silent-drop list (findings with no fix found and no C07 row)

Major: CV1-15 (RV-D1).
Minors from F1's own open list: CV1-06, CV1-07, CV1-08, CV1-09, CV1-13, CV1-14, and the residual half of CV1-10 (RV-D2, RV-D3, RV-D4, RV-D5, RV-D6, RV-D7, RV-D8).
CV2 minors: XC-2, XC-4 (RV-D9, RV-D10).
CV1/CV2/CV3 have no dedicated C07 group at all; the CV2 M-01..M-04 gaps were closed as G-15..G-18, and CV3's doc-layer work is covered by K-11, but no C07 row references a CV1-xx, CV2 L-xx/XC-x, or CV3 D-x/ X-x ID.

## 9. Go/no-go

NO-GO as-is under the swarm's own rule that every blocker/major must be fixed or explicitly OPEN in C07: CV1-15 (major) is neither, and RV-D13 (medium) leaves two files contradicting the rest about whether module naming is settled, which is the kind of contradiction internal readers would trip over.

CONDITIONAL GO once this 5-item pass lands (no schema rework, no re-audit of fixed items needed):
1. Register CV1-15 (and, for completeness, one combined row or group for the CV1 minors still open) in C07; either ship the fallback pack or record its rejection.
2. Fix RV-D13: mark C01:776 and C07:21 as LOCKED Option B (with date and source) or point them at C11:165.
3. Rule RV-D3/D14: drop or repurpose source_event_id, keep one side of the charge-item link, rewrite C02:477.
4. Clean the renumber damage (RV-D11): C09:38/731, C11:216/217.
5. Close the bookkeeping minors: RV-D9 (C04 outbox/session-auth wording), RV-D10 (C04:299 label), RV-D12 (docs/README record line), RV-D15 (outbox status note).

Everything else in the fix wave verifies. The five CV1 majors and the entire CV2 live-leak cluster are genuinely closed; no blocker-severity finding was ever present in CV1-CV3, and none was found now.

## 10. What was and was not verified

Verified by direct read and script: every CV1/CV2/CV3 blocker/major/minor listed above; all 570 leak-scan hits; the C07 row/status recount (159 rows; OPEN 112, MOOT 32, VERIFIED 8, REJECTED 3, SUPERSEDED 3, CLOSED 1); the AMENDMENT block existence and mapping; docs/README.md content; the 15 spot-checks.

Not re-verified (outside the task's frame): the underlying source citations inside C01-C11 (CV1/CV2/CV3 read sets); C07's internal dispositions against the six original verifier files beyond the CV2 M-items and the specific rows touched above; anything outside the consolidation folder other than the amendment file and docs/README.md probes.

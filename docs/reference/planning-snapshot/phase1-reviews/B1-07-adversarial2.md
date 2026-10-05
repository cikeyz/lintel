# B1-07 Adversarial Pass 2 - Lintel Phase 1 Docs

Reviewer: 7 of 14. Lens: fresh adversarial (citation integrity + AV1 falsification). Date: 2026-10-03.
Branch: `feat/phase-1-core-docs`, HEAD 0024eae per tasking (AV1 ran at fd147b4 plus uncommitted fix wave; deltas vs AV1 are expected and are evidenced below).
Write fence: this file only. Everything else read-only (reads plus read-only PowerShell probes; no file was modified).

## 1. Scope

Six Phase 1 core docs (same core set as A1-08):

- `DBMS/Project/04-Joint-Project/docs/01-requirements/prd.md` (180 lines)
- `DBMS/Project/04-Joint-Project/docs/01-requirements/rtm.md` (189 lines)
- `DBMS/Project/04-Joint-Project/docs/01-requirements/use-cases.md` (479 lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/data-dictionary.md` (951 lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/erd-draft.md` (439 lines)
- `DBMS/Project/04-Joint-Project/docs/02-data/normalization.md` (512 lines)

Round-1 sample avoided: A1-08 (`A1-08-adversarial.md`, S01-S25, F01-F04) was read first. 23 of 25 samples below cite different lines than S01-S25. Two deliberate overlaps are disclosed in the table (N05 re-checks the A5 statement because AV1-1 depends on it; N10 re-checks the tenant read-only sentence because UC-01:32-33 is the load-bearing actor rule).

## 2. Method

Stratified pick: 4 to 5 citations per doc across section families (overview, scope, roles, FRs, acceptance, actors, flows, tables, counts, FDs, worked examples). Each sample was read at the exact cited source line via Read or PowerShell `Get-Content` slices and graded: RESOLVES (quoted content present), PARTIAL (one cited leg verified, a co-cited leg not re-read, named), or FINDING (tagged minor/major/blocker, filed in section 4). Counts were recomputed by script, never eyeballed. Falsification: 5 AV1 confirmations re-checked against the live files at HEAD; a failed falsification (confirmation stands) and a successful one (refuted, filed as defect) are both reported with evidence on both sides in section 5.

## 3. Sample table (25 new)

| ID | Doc claim | Cited source | Result |
|---|---|---|---|
| N01 | prd.md:112 A5 statement plus fused reading (request sent = inspection row in-app, C08:88) | 01-PRD.md:52; C08 A5 row (sec 1.4) | RESOLVES. 01-PRD:52 bytes match the statement; C08 A5 row carries the fused reading verbatim ("request sent now reads inspection row created in-app") |
| N02 | prd.md:16 names LOCKED 2026-10-02 Option B, code identifiers stay generic | C04:398-399, C04:419 | RESOLVES. C04:398 states the Option B lock; C04:419 states display-vs-code split (Ledger/Upkeep display, rent/care/core code) |
| N03 | prd.md:32 role enum landlord/admin/tenant, service principal retires | C03:335 | RESOLVES. C03:335 states role enum stays landlord/admin/tenant and the service principal dies with HMAC |
| N04 | prd.md:110-111 A3 zero-dupes, A4 over-capacity/overlap rejected | 01-PRD.md:50-51; C08 A3/A4 rows | RESOLVES. Both A3/A4 lines match 01-PRD:50-51 word for word; C08 rows carry the same anchors |
| N05 | rtm.md:97 AC-A5 statement cell (OVERLAP with A1-08 S08 family, disclosed: needed for AV1-1 cross-check) | 01-PRD.md:52 | RESOLVES. Cell text is the 01-PRD:52 statement substring exactly (verified by slice diff) |
| N06 | rtm.md:43 ten columns including MoSCoW and AC | file header itself | RESOLVES. Header row split gives 10 columns; MoSCoW and AC both present |
| N07 | rtm.md:133-170 section 6 carries 28 strict-BR coverage rows | 08-business-rules.md Req IDs column (by reference) | RESOLVES on count (28 BR rows, script-counted). Per-row FR/INV mapping not re-checked row by row |
| N08 | rtm.md:109-114 six AC-D1..AC-D6 rows exist as candidate acceptance | C08:322-334 (seed mappings, cited in rtm sec 4.2 header) | RESOLVES on existence (AC-D1..D6 all present, all candidate). Seed-mapping fidelity per row not re-checked |
| N09 | use-cases.md:55 reserved is a phase label, no tenancy row before move-in | C05:152 | RESOLVES with note (same tension A1-08 F04 already logged: "booking created" plus "reserved rows" wording vs rowless claim; intent matches, definition still missing) |
| N10 | use-cases.md:32-33 tenant read-only, never transitions tenancy (OVERLAP with A1-08 S10, disclosed: load-bearing actor rule, re-read at exact lines) | C05:130-131 | RESOLVES. Verbatim of C05:130-131 |
| N11 | use-cases.md:35-45 six preconditions (capacity, overlap, restriction, one level, stored fields) | C05:137-148 | RESOLVES. All six present in order at C05:137-148 |
| N12 | use-cases.md:57 TenancyStarted opens the move-in baseline inspection (F8) | C05:870-872 | RESOLVES with note, see D02 (source marks the trigger [INF]; doc step carries no [INF] marker) |
| N13 | use-cases.md:103-104 posted-cycle exit with zero writes | C05:362-363, C05:396-397 | FINDING, see D03 (source says "billed", doc says "posted") |
| N14 | use-cases.md:199-201 four bill states derived (paid/partially paid/unpaid/overdue) | C05:478-481 | RESOLVES. All four state rules match C05:478-481 verbatim |
| N15 | use-cases.md:342 admin override pending C07 B-01 OPEN | C05:1333-1343 (as cited); C07:122 (B-01) | FINDING, see D04 (override text is real but lives at C05:1404-1413, outside the cited 1333-1343; B-01 OPEN confirmed) |
| N16 | data-dict T01 property_code canonical PROP-001, 08 PROP-GUADALUPE-01 retired to name | 09:31; 08:31; C01:749 FLAG-16 | RESOLVES. 09:31 carries PROP-001; 08:31 carries PROP-GUADALUPE-01; C01 FLAG-16 rules the 09 form |
| N17 | data-dict T02-T04 no stored unit capacity, capacity = SUM(rooms) | 09:33-35; 08:33 | RESOLVES. 09:33-35 states derived capacity; 08:33 shows the removed stored capacity form |
| N18 | data-dict T17 asset_type PROP:47 vocab, OPEN per CV1-09 | PROP:47; C07:237 via row cite | RESOLVES. PROP:47 lists the asset vocabulary (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other); DD:470 carries the list plus the CV1-09 OPEN marker |
| N19 | data-dict T23 amount demo 1500.00 | 09:71 | RESOLVES. 09:71 damage sample 1500.00 present as stated |
| N20 | data-dict sec 5 asset_type OPEN, OD-4 list lives on T18 | DD:785 row itself; C01:770 (OD-4, cited in row) | PARTIAL. DD:785 row text confirmed (Vocabulary OPEN, OD-4 on T18); C01:770 not re-read |
| N21 | erd-draft:235 T15 sample hold 4000 apply 1500 refund 2500 | 09:114-116 (settlement samples) | PARTIAL. Doc-side sample confirmed in file; 09:114-116 not re-read this pass (A1-08 S19 resolved the same sample against 09:114-116) |
| N22 | erd-draft:236-239 T16 nullable tenancy per CV1-01 | CV1:167 (ruling, cited); C01:747 FLAG-13 | PARTIAL. Doc-side rule confirmed (NULL tenancy plus space_snapshot for vacant-space events); CV1:167 not re-read (A1-08 S20 resolved it) |
| N23 | normalization:351-353 03:37 two-fix quote plus Slide 13 | 03:37 | RESOLVES. Verbatim of 03:37 including the Slide 13 pointer |
| N24 | normalization:203-204 120500c/6 remainder 2, tenancy_id ASC tiebreak | 04:35; 09:15 | RESOLVES. 04:35 carries the exact split (20084c x2, 20083c x4, 2c float-shortcut failure); 09:15 carries the same tiebreak and zero-variance rule |
| N25 | normalization:440-443 v_bill_paid four states | 04:28; 08:71 | RESOLVES. 04:28 and 08:71 state the same four-state rule (paid/partial/unpaid/overdue with the due-date boundary) |

Score: 20 RESOLVES (3 with notes), 3 PARTIAL (one leg each carried from A1-08 or unread, named above), 2 FINDINGS from samples (D03, D04) plus 1 note-only item (D02) plus 1 AV1 refutation (D01). No invented numbers: 3000/6, 2400/4, 900x1, 1100/1400/500, 5550, 4000/1500/2500, 120500c remainder 2, 28 BR rows, 43 RTM rows, 10 columns all recomputed.

## 4. New findings (this pass)

| ID | Severity | Doc side | Source side | What is wrong |
|---|---|---|---|---|
| D01 | minor | AV1-fix-verification.md item 8: "Group 12 rows PA-01..PA-15 exist; 184 data rows / OPEN 136" | C07-fix-register.md:4 header plus :277 counts line at HEAD: PA-01..PA-23 (AV2 pass added PA-16..PA-23), "192 data rows, 277 file lines: OPEN 144" | Stale confirmation (record defect, not a PR-doc defect). AV1 was true at fd147b4-plus-wave; at HEAD 0024eae the register has 8 more rows and the counts moved (184->192, OPEN 136->144). Fix: amend AV1 item 8 with the HEAD counts or mark it superseded by the AV2 pass. Evidence both sides in section 5, attempt F5. |
| D02 | minor | use-cases.md:57 "the system emits TenancyStarted, which opens the move-in baseline inspection (F8, C05:869-909)" carries no [INF] marker | C05:870-873: the TenancyStarted-to-baseline trigger is marked [INF] ("12v2:193 notes no move-in trigger was found in the two-app design; gap closes as an internal event") | Dropped inference marker. The flow is the documented gap closure, but a checker diffing markers flags the doc step as fully sourced. Fix: append [INF] to the step or cite the gap-closure note. |
| D03 | minor | use-cases.md:103 "If the cycle is already posted, exit with zero writes" and :115-116 "Mark the cycle posted" | C05:362-363 ("exit with zero writes if the cycle is already billed"), C05:377 ("UPDATE cycle status = billed"), C05:396-397 (second run sees "billed") | Vocabulary drift billed-vs-posted. Doc uses the fused 09 form (open/posted, C01 FLAG-05); the cited source still writes "billed". The doc discloses the open item (UC-02:115-116 cites C3 billed-vs-open/posted), so nothing is invented, but the step cites a source line that does not contain the word it uses. Fix: point the step at C01 FLAG-05 for "posted" and keep C05 for the zero-write behavior. |
| D04 | minor | use-cases.md:342 "(override) pending C07 B-01 OPEN, not settled (C05:1333-1343)" | C05:1333-1343 (actors + preconditions, no override text); override text lives at C05:1404-1413 (ERR-7g/7h: "admin override with reason plus audit is the escape path"); C07:122 B-01 OPEN confirmed | Wrong sub-range. The claim is true (override exists as [INF] escape path; B-01 is OPEN), but the cited C05 range does not contain it. The correct range is already cited on the alternate-flows header (C05:1374-1413). Fix: change the header cite to C05:1404-1413. |

No blocker, no major. D01 is a verification-record defect, D02-D04 are one-line citation fixes that ride the next accuracy pass.

## 5. AV1 falsification attempts (5)

Target: `AV1-fix-verification.md` (8 CONFIRMED items). Goal: falsify by re-checking the live files. Method per attempt: re-run the AV1 probe (read the exact lines, recount by script) at HEAD.

### F1. AV1-1 A5 byte-match - STANDS (falsification failed)

- AV1 claim: prd.md A5 line and rtm.md AC-A5 cell byte-match 01-PRD.md:52 (statement scope; PRD line adds label plus C08:88 fused reading by design).
- Re-check: source 01-PRD:52 = "- A5 Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it." prd.md:112 renders "**A5** Move-out flow: ..." with the identical statement bytes between the label and "Fused reading:". rtm.md:97 AC-A5 cell carries the identical statement bytes. Slices match; no CR, no trailing space.
- Verdict: CONFIRMED stands. Falsification failed.

### F2. AV1-2 RTM structure and counts - STANDS (falsification failed)

- AV1 claim: AC-D1..AC-D6 rows exist; section 6 covers the 28 strict BRs; MoSCoW and AC columns present; 43 trace rows, 10 columns per row, 28 coverage rows.
- Re-check: rows matching `^| (FR-|AC-|CF-)` = 43 (25 FR + 6 AC-A + 6 AC-D + 6 CF, each ID present exactly once); header splits to 10 columns; every trace row splits to 11 pipes (10 cells); rows matching `^| BR-` = 28; AC-D1..AC-D6 at rtm.md:109-114. (A naive first grep for `AC-A` only returned 37; corrected pattern including `AC-D` returns 43. The early 37 was a probe-pattern error, not a file defect.)
- Verdict: CONFIRMED stands. Falsification failed.

### F3. AV1-3 PRD FR set, 9 fused tables, 27/25 - STANDS (falsification failed)

- AV1 claim: FR-001..FR-025 contiguous plus FR-008-CAND; "9 fused tables"; "27 gap BRs yielding 25 proposed IDs".
- Re-check: prd.md carries 26 FR bullets (25 IDs FR-001..FR-025 distinct and contiguous plus FR-008-CAND at :94); every FR-### reference falls inside FR-001..FR-025. C01:692-693 states 30 named entities (16 + 14) and 25 fused domain tables (T01-T16 + T17-T25); C01:693 counts T17-T25 as the 9 care tables; prd.md:14 states "14 source care entities folded to 9 fused tables T17-T25". C08:227 states "Table B has 27 rows"; prd.md:130 states "27 gap BRs yielding 25 proposed IDs" with the INV-AUTH-003 / INV-MNT-001 reuse note.
- Verdict: CONFIRMED stands. Falsification failed.

### F4. AV1-6 constraints-index citext, counts, Mig column - STANDS (falsification failed)

- AV1 claim: citext [GAP-OPEN-BLOCKER] entry exists; counts 168/7/40; Mig column present on every row. Scope note: the rendered token is `[GAP - OPEN BLOCKER]` (spaces), not `[GAP-OPEN-BLOCKER]`.
- Re-check: catalog rows matching `^| (pk_|uq_|fk_|ck_|ex_)` = 168. constraints-index.md:273 carries the "`CREATE EXTENSION citext` for app_user.email" row with status `[GAP - OPEN BLOCKER]` and the clean-migrate blocker text. Header :82 carries `Mig` as the 4th column. The hyphenated token `[GAP-OPEN-BLOCKER]` appears nowhere (AV1 already noted this); the entry is the same one.
- Verdict: CONFIRMED stands (including AV1's own scope note). Falsification failed.

### F5. AV1-8 C07 Group 12 and counts - REFUTED (filed as D01)

- AV1 claim: Group 12 rows PA-01..PA-15 exist; 184 data rows / OPEN 136; counts line matches.
- Re-check at HEAD: rows matching `^| PA-` = 23 (PA-01..PA-23). C07:4 header records the AV2 condition pass ("+8 Group 12 rows (PA-16..PA-23 ...)"). Counts line at :277 reads "192 data rows, 277 file lines: OPEN 144 | SUPERSEDED 3 | MOOT 32 | VERIFIED 8 | REJECTED 3 | CLOSED 2".
- Why it moved: AV1 ran at fd147b4 plus the fix wave (PA-01..PA-15, 184 rows). The AV2 sweep then queued 8 more rows (PA-16..PA-23: five ruling deferrals plus three G1-gate carries) and recomputed the counts. Both records are internally consistent for their own tree state; AV1-8 is stale at HEAD 0024eae, not wrong at birth.
- Verdict: REFUTED as a HEAD claim. Filed as D01 (minor, record defect). The C07 register itself is correct; only the AV1 confirmation needs the amendment.

Falsification score: 4 of 5 confirmations stand; 1 refuted (D01).

## 6. Verdict

APPROVE-WITH-COMMENTS. No blockers, no majors, no invented claims, no phantom numbers across 25 fresh samples; 4 of 5 AV1 confirmations re-stand at HEAD. Comments to clear in the next accuracy pass (all one-line): D02 ([INF] marker on UC-01:57), D03 (cite C01 FLAG-05 for "posted" on UC-02:103), D04 (correct UC-06:342 cite to C05:1404-1413), D01 (amend AV1 item 8 to PA-01..PA-23 / 192 rows / OPEN 144 or mark superseded by AV2). None of these blocks the PR; the demo/academic go/no-go stays with the AV2 condition list, which this report does not re-litigate.

(End of B1-07. ASCII only, hyphens only.)

# AV1 - Fix Verification (Lintel Phase 1 review cycle)

Verifier: AV1 agent. Date: 2026-10-03. Branch under test: `feat/phase-1-core-docs`, repo `DBMS/Project/04-Joint-Project` (worktree `fd147b4` plus uncommitted fix wave; `git status` shows 7 modified docs + untracked `docs/00-pm/change-log.md`).
Write fence: this file only; all probes read-only. Probe scripts ran from `C:\Users\Carl\AppData\Local\Temp\opencode\av1_probe1..5.py`.
Method: direct reads of target and source files; embedded count scripts run verbatim where a file carries one; independent script recounts otherwise; byte comparison in Python over UTF-8 bytes with no newline normalization.

## Verdicts

### 1. A5 frozen text byte-match - CONFIRMED (statement scope)

Claim: prd.md A5 line byte-matches `DBMS/Project/01-RENTRACK-Group4/01-PRD.md:52`; rtm.md AC-A5 cell byte-matches too.

Evidence:
- Source `01-PRD.md:52`: `- A5 Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it.`
- Extracted statement bytes (after `A5 ` label) = `Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it.`
- `prd.md:112` renders the identical byte sequence between `**A5** ` and ` Fused reading:`.
- `rtm.md:97` AC-A5 statement cell is the identical byte sequence.
- Script output: `prd == src (bytes): True`; `rtm == src (bytes): True`; no `\r`, no trailing space in any copy.
- Scope note: the full prd.md line is not a literal copy of source line 52; it adds the `**A5**` label, the `Fused reading:` sentence (`C08:88`), and anchors. That split is by design and documented at `rtm.md:86-89` ("The A5 statement cell byte-matches 01-PRD.md exactly... the C08:88 fused reading sits in the PRD, not in the frozen statement"). The claim holds for the frozen statement text; whole-line equality was never intended.

### 2. rtm.md structure and counts - CONFIRMED

Claim: AC-D1..AC-D6 rows exist; a BR-coverage section covers the 28 strict BRs; MoSCoW and AC columns present; 43 trace rows, 10 columns per row, 28 coverage rows.

Evidence (script, rtm.md):
- AC-D1..AC-D6 rows at `rtm.md:109-114` (6 rows).
- BR-coverage section 6 at `rtm.md:133-170`: 28 data rows. Set diff against the A11-01 strict list (BR-AUTH-07..14, 17..20; BR-OCC-04/05/06/07/08/12; BR-BILL-12/13; BR-TEN-04/05; BR-STMT-04/05; BR-UTIL-13; BR-INSP-06; BR-INT-05/11): equal, 0 missing, 0 extra.
- Column header at `rtm.md:43` (and per-section headers): 10 columns including `MoSCoW` and `AC`.
- Counts: trace rows (FR/AC/CF) = 43 (25 FR + 12 AC + 6 CF); rows with != 10 columns = 0; coverage rows = 28; rows with blank MoSCoW or AC cell = 0.

### 3. prd.md FR set, 9 fused tables, 27/25 - CONFIRMED

Claim: FR set contiguous FR-001..FR-025 plus FR-008-CAND; "9 fused tables"; "27 gap BRs yielding 25 proposed IDs".

Evidence:
- FR definitions: 26 bullet lines; 25 ids FR-001..FR-025, all distinct, contiguous (`sorted == FR-001..FR-025`), plus `FR-008-CAND` (`prd.md:94`). No duplicates. Every `FR-###` reference in the file falls inside FR-001..FR-025.
- 9 fused tables: `C01-fused-schema.md:78-86` lists T17..T25 (9 rows: property_asset, issue_category, inspection, condition_record, damage_report, repair, verified_charge, maintenance_schedule, maintenance_task); `C01:693` counts "T01-T16 rental/billing + T17-T25 care"; `prd.md:14` states 14 source care entities folded to 9 fused tables T17-T25. Holds.
- 27 gap BRs / 25 IDs: `C08-requirements.md` Table B (section at `C08:148`, rows to `:180`) = 27 data rows, 27 INV mentions, 25 distinct IDs. Reuse: INV-AUTH-003 (BR-AUTH-03, BR-STMT-04) and INV-MNT-001 (BR-DMG-13, BR-MNT-01), each reused once, as stated. `C08:227` agrees ("Table B has 27 rows"). `prd.md:130` states it accurately.

### 4. data-dictionary.md asset_type row and counts - CONFIRMED

Claim: asset_type row carries the PROP:47 asset vocabulary and is marked OPEN; counts script 25/5/3.

Evidence:
- `data-dictionary.md:470` (T17 property_asset column row): vocabulary "beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other per PROP:47 / C01:78"; then "Group 11 CV1-09 OPEN (C07:237): list is a proposal, frozen at seed authoring".
- `data-dictionary.md:785` (section 5 lookup row): same PROP:47 list, "Vocabulary OPEN (CV1-09, C07:237)". `:818` repeats CV1-09 in the open-items summary. The OD-4 issue-category list is no longer on this row (A1-02 F-01 fixed).
- Count script run verbatim (`data-dictionary.md:20-27`): `T=25 I=5 V=3` (expected 25/5/3).

### 5. normalization.md status and candidate paragraphs - CONFIRMED

Claim: status line reflects the Oct 10 presentation; F-01 and F-02 candidate paragraphs plus their verify queries exist.

Evidence:
- `normalization.md:3`: "Status: DRAFT v0.1. Not frozen, not built. For the 2026-10-10 presentation." (diff shows change from "Presented 2026-10-03").
- F-01 fix at `normalization.md:216-224`: "Rule uniformity [CANDIDATE, for the C07 register]..." with verify query at `:221-223` ("SELECT charge_id FROM utility_allocation GROUP BY charge_id HAVING COUNT(DISTINCT allocation_rule_id) > 1", expect 0 rows).
- F-02 fix at `normalization.md:323-333`: "Tenancy equality [CANDIDATE, for the C07 register]..." with verify query at `:330-333` ("SELECT vc.verified_charge_id FROM verified_charge vc JOIN inspection i ON i.inspection_id = vc.inspection_id WHERE vc.tenancy_id <> i.tenancy_id", expect 0 mismatches). Both carry the [CANDIDATE] downgrade of the 2NF/BCNF holds claims.

### 6. constraints-index.md citext entry, counts, Mig column - CONFIRMED

Claim: citext [GAP-OPEN-BLOCKER] entry exists; counts script 168/7/40; Mig column present with every row filled.

Evidence:
- `constraints-index.md:273` (section 2.3): row "`CREATE EXTENSION citext` for app_user.email" with Status cell `[GAP - OPEN BLOCKER]`, text "Blocks a clean migrate (AC-1): migration 005 creating app_user.email citext fails on a clean PG16 without the extension...". The diff shows this was escalated from `[GAP]` to `[GAP - OPEN BLOCKER]` in the fix wave. Note: the literal hyphenated token `[GAP-OPEN-BLOCKER]` does not appear anywhere in the file (the rendered status uses spaces around the hyphens); the entry itself exists and is the registered open blocker (source of C07 PA-01).
- Count script run verbatim (`constraints-index.md:459-466`): `catalog=168 mechanisms=7 index_rows=40`; `nonAscii=0 emdash=0`. Matches the expected line at `:468` (40 = previous 38 plus the two deposit_settlement rows per A1-04 F-07).
- Mig column: header `constraints-index.md:82` carries `Mig` as the 4th column; script over all 168 rows of 2.1: 0 empty Mig cells, 0 malformed rows; values 002-010 (17/23/57/17/2/7/11/27/7).

### 7. deck-source.md and change-log.md - CONFIRMED

Claim: title slide says October 10, 2026; a Known open items section exists; docs/00-pm/change-log.md exists with the Phase 1 PR row.

Evidence:
- `deck-source.md:63` (Slide 1 on-slide text): "CMPE 401 - Database Management Systems | BSCpE 4-6 | October 10, 2026".
- `deck-source.md:14`: "## Known open items from review (demo-fix wave; unresolved here on purpose)", naming A1-12 F-02/F-03 and pointing at C07 Group 12.
- `docs/00-pm/change-log.md` exists (new untracked file, 16 lines). Phase 1 PR row at `:15`: date 2026-10-03, Item "Phase 1 core docs PR: PRD, use cases, RTM, data dictionary, normalization, constraints index (commit `fd147b4`, branch `feat/phase-1-core-docs`)", Type Baseline, Decision "pending review".
- Non-claim observation: the file H1 at `deck-source.md:1` still reads "October 3 Re-presentation Deck Source"; the status line `:3` explains the reschedule. Not part of the claim, no verdict.

### 8. C07-fix-register.md Group 12 and counts - CONFIRMED

Claim: Group 12 rows PA-01..PA-15 exist; counts script 184 rows / OPEN 136.

Evidence:
- Group 12 at `C07-fix-register.md:245-265`: PA-01..PA-15, 15 rows, contiguous, all OPEN (script: ids contiguous 1..15, status set {OPEN}).
- Independent recount script: 184 data rows; status totals OPEN 136, MOOT 32, VERIFIED 8, SUPERSEDED 3, REJECTED 3, CLOSED 2 (sum 184). Matches the Counts line at `:269` ("184 data rows, 269 file lines ... OPEN 136 | SUPERSEDED 3 | MOOT 32 | VERIFIED 8 | REJECTED 3 | CLOSED 2"). File has 269 content lines plus trailing newline.

Superseded: register counts moved to PA-01..PA-24 at 193 data rows / OPEN 145 per C07's Counts section; the 184/136 figures above are historical.

## Refuted items

None. All 8 claimed fixes hold as stated, with two scope notes: item 1 byte-match applies to the frozen statement text (the prd.md line intentionally appends the C08:88 fused reading and anchors), and item 6's status marker renders as `[GAP - OPEN BLOCKER]`, not the hyphenated `[GAP-OPEN-BLOCKER]` (same entry, C07 PA-01 source).

## Residual observations (not verification items)

- `prd.md:6` still describes `docs/00-pm/change-log.md` as not yet landed ("TODO... until then the pointer is forward-only") while the file now exists untracked in the same wave. Cosmetic staleness only; change-log existence is confirmed per item 7.
- All target files remain uncommitted on the branch; this verification is of the working tree, not a commit.

(End of AV1 report. ASCII only, hyphens only.)

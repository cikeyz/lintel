# RV3 - Final verification: cleanup, ERD deliverables, deck source

Verifier: RV3, final verifier swarm. Run 2026-10-03 (Asia/Manila).
Write scope: this file only. Nothing audited was edited.
Inputs: RV1-fix-verification.md, RV2-consistency-verification.md, then the post-cleanup C01-C11 files, the three new files in `DBMS/Project/04-Joint-Project/docs/02-data/`, and `DBMS/Project/04-Joint-Project/docs/presentations/2026-10-03-representation/deck-source.md`.
Method: PowerShell `Select-String` / `[regex]::Matches` counts, a scripted C07 row-and-status recount, a line-level diff of erd.dbml against the C01 DBML block, byte-level ASCII scans, `git log/status/ls-files` plus read-only `gh api` on the Lintel repo. Every row below carries a file:line or command anchor from this pass. ASCII only, no em dashes, no fabrication.

Severity: high = false claim a panel or builder would act on; medium = factual error or contradiction inside a deliverable; low = stale wording or bookkeeping, no build impact; none = check passed.

---

## Verdict summary

| Area | Verdict | One-line reason |
|---|---|---|
| A. Cleanup (RV1 conditional-GO items + RV2 findings) | **GO** | All 7 requested checks pass; 5 low-severity register-wording residuals, none blocking. |
| B. ERD deliverables (erd.dbml, erd-draft.md, damage-flow-draft.md) | **GO** | All structural checks pass; 1 medium finding (the "verbatim" header is not verbatim), fix is one line. |
| C. Deck source (deck-source.md) | **NO-GO** | One false repo claim on slide 9: "clean tree" contradicts observed `git status`; one-line fix flips it to GO. Everything else in C verifies. |

---

## Area A - Cleanup verification

### A.1 Check results (the seven requested items)

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | `source_event_id` marked internal-provenance in C01/C02/C04/C05 | PASS | 9 occurrences, 9 marked: C01:5, C01:64 (T10 RULING CV1-07), C01:431 (DBML note); C02:4, C02:219, C02:271; C04:3, C04:455; C05:1497. Zero unmarked hits; zero remaining "with source event id" prose (script grep over C05 = 0, RV1's C05:1485 is gone). |
| 2 | Module naming locked to Option B at C01:13, C01:776, C10:12, C08:356 | PASS | C01:13 "module naming LOCKED 2026-10-02 as Option B ... brand-guide.md:65"; C01:776 OD-10 "CLOSED 2026-10-02: Option B locked"; C10:12 "module naming item 56-65 (locked Option B, picked 2026-10-02 per guide:65)"; C08:356 "LOCKED 2026-10-02" row, closed. RV2 M-1, M-2, M-4, M-5 all clear. |
| 3 | C02:477 stale-409 wording fixed | PASS | C02:477 now reads "the sequence/occurredAt staleness 409s die with the wire, and the remaining 409s are state-precondition conflicts (for example restrict/clear from the wrong state; C03:275)". No "hard 409 is for stale sequence" text remains. |
| 4 | Outbox stance consistent (C04/C05 retained-internal; C01/C02/C03/C06 cross-check) | PASS | C04:133 (RETAINED, reminder topic, billing tx keeps the insert), C04:128, C04:437, C04:459, C04:3 header. C05:372-374 and C05:450-452 (row written in tx, dispatched post-commit by internal worker), C05:8-9 header. Cross-check: C01:100/751 (KEEP slimmed), C02:238/732 (RETAINED, topic CHECK reminder), C03:12/238/280/492 (canonical, S7 CLOSED), C06:5/65/127/131/185/274/310/339/395/415/451/515/594/599 (canonical). No file presents a live cross-system outbox bridge. |
| 5 | `v_tenant_balance` wording identical at C01:106, C01:741, C02:227, C02:706 | PASS | All four read the same clause: "v_tenant_balance aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount)". RV2 A-1 is closed. |
| 6a | C07 Group 11 rows exist: CV1-06, 07, 08, 09, 10, 13, 14, 15, XC-2, XC-4 | PASS | C07:228-243, header C07:4. Script ID list ends ...CV1-06, CV1-07, CV1-08, CV1-09, CV1-10, CV1-13, CV1-14, CV1-15, XC-2, XC-4 = 10 rows, all with owner and evidence. |
| 6b | K-04 closed | PASS | C07:21 disposition "ALREADY-FIXED (Option B locked 2026-10-02 ...)", status CLOSED, with source cites (18-lintel-decided.md:32, brand-guide.md:65). |
| 6c | Counts match a script recount (claimed 169 / OPEN 121 / CLOSED 2 / MOOT 32 / VERIFIED 8 / REJECTED 3 / SUPERSEDED 3) | PASS, exact | Script recount over C07 rows matching `^\| id \| ... \| STATUS \|`: total 169; OPEN 121; CLOSED 2; MOOT 32; VERIFIED 8; REJECTED 3; SUPERSEDED 3. Claimed line C07:247 matches digit for digit. |
| 7 | C11:216/217 and C09:38/731 stale-ref fixes hold | PASS | C11:216 now cites C07 row IDs (B-09 tenant damage intake, B-01 clearance, B-08 /inbox capability) and explains the old C07:124/116/123 line numbers; row IDs verified: B-09 = C07:130, B-01 = C07:122, B-08 = C07:129. C11:217 "RESOLVED 2026-10-02 by the C07:7 target-map rebuild". C09:38 "RESOLVED 2026-10-02 ... cite C07 rows by ID, not by line number"; C09:731 "RESOLVED ... No coordinator action left". C09:4 header records the pass. |

### A.2 Findings (Area A)

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| A-f1 | Group 11 row CV1-07 finding text is now stale: it states there is no ruling and that C05:1485 and C02:477 still need rewriting, but the ruling, the C05 prose, and C02:477 are all landed. Status OPEN is still correct because the 1:1 link stays double-encoded (C01:432 and C01:588 both present). | low | C07:235 vs C01:431, C01:64, C05:1497, C02:477, C01:432, C01:588 | Rewrite the row finding to name only the surviving defect (one side of the charge-item link); keep OPEN. |
| A-f2 | Group 11 row XC-2 finding text is now stale: C04:133 and C04:437 carry the retained-outbox carve-out, so "retires outbox/inbox/space_seq wholesale" no longer holds. Status OPEN is still correct on its second half: C04:134 and C04:435 still say single-app session auth "must be designed fresh" against C06 sessions/argon2id. | low | C07:242 vs C04:133, C04:437; surviving half C04:134, C04:435 vs C06:328/404-410 | Update the row to the session-auth half only; keep OPEN until C04 points at C06 ADR 0004/0013. |
| A-f3 | XC-4 row cites C04:299, but the "(wire artifacts)" label now sits at C04:300 (a line was inserted above it during the fix wave). The defect itself is unfixed as described. | low | C07:243 cites C04:299; label observed at C04:300 | Repoint the cite to C04:300; prefer the row ID over line numbers. |
| A-f4 | RV2/RV1 outbox status vocabulary residual (RV-D15) still open: C01:775 presents OD-9 as an open recommendation while C03:492 records S7 CLOSED by the canonical stance. The stance itself is identical everywhere; only the status word differs. | low | C01:775 vs C03:492, C01:100 | One status note on OD-9: retained slimmed, closed, reverse path documented. |
| A-f5 | C02:477 still branches on the ruled-flag form ("if C01-FLAG-06 keeps the 08 form, group by (cycle_id, tenancy_id, item_key)") although C01:740 already ruled ADOPT (bill_id, item_key). This is RV2 O-3, outside the seven requested checks; noted so it is not lost. | low | C02:477 vs C01:740 | Drop the 08-form branch or mark it superseded. |

### A.3 Verdict A: GO

Every one of the seven requested checks passes against the current files, and the C07 counts reproduce exactly under script. The five findings above are register and wording hygiene; none contradicts a locked ruling, and the two Group 11 rows that look stale (CV1-07, XC-2) each retain a genuinely open sub-item, so no OPEN status is wrong. No blocker, no major.

---

## Area B - ERD deliverables

Files: `DBMS/Project/04-Joint-Project/docs/02-data/erd.dbml`, `erd-draft.md`, `damage-flow-draft.md`.

### B.1 Check results

| Check requested | Result | Evidence |
|---|---|---|
| erd.dbml: script-count Table blocks | PASS | `Select-String -Pattern '^Table '` = 30; matches the header claim at erd.dbml:5 ("30 Table blocks") and the domain split (25 `// T\d` markers + 5 infra). erd-draft.md:16 and its expect-30 / expect-25 script both agree. |
| erd.dbml: balanced braces | PASS | 40 `{` / 40 `}` (30 Table blocks + 10 `indexes { }` blocks). |
| erd.dbml: every ref target exists | PASS | 61 `ref: > table.column` occurrences; every target table is declared and every target column is present inside its block (script resolution over the extracted blocks). |
| erd.dbml: syntax plausibly DBML | PASS | Table blocks, typed columns, `[pk]`, `[unique]`, `[not null]`, `[default]`, `[ref: >]`, inline `indexes { (cols) [unique] }`, trailing VIEWS comment. Parses as DBML by inspection; no unclosed brackets. |
| erd-draft.md: Mermaid erDiagram block balanced and plausible | PASS | One block (fences at erd-draft.md:42 and :159). Structural braces: 18 entity opens at `    NAME {` and 18 matching closes; the 29 `o{` tokens inside cardinality symbols are relationship syntax, not blocks. 30 relationship lines, each `A <card> B : label`. |
| erd-draft.md: stated entity count matches script count | PASS | Stated 30 Table blocks (erd-draft.md:16) = script 30; stated 25 domain markers = script 25; stated 5 infra = 30 - 25; stated 26 Chen boxes (erd-draft.md:168) = 25 tables + 1 derived view; section 3.1 lists T01-T25 plus V-REPAIR_HISTORY = 26 entries. |
| erd-draft.md: Chen guide covers entity and relationship lists | PASS | Section 3.1 = 26 entity entries; section 3.2 = 30 numbered relationships with cardinality and participation; section 5 repeats "26 boxes, 30 relationships". |
| damage-flow-draft.md: Mermaid block balanced | PASS | One block (fences at :18 and :38); flowchart TD with 2 decision braces `{` / `}` matched; 18 flow lines, no orphan arrow. |
| damage-flow-draft.md: baseline -> lifecycle -> charge -> restriction loop covered | PASS | Baseline B/C/D (:20-22); lifecycle F->H->K->N->P with REPORTED->VERIFIED->FOR REPAIR->REPAIRED->CLOSED restated at :40-44; charge Q and R (:36-37); restriction loop M (RESTRICTED, 409) -> O (cleared AVAILABLE) -> N (:31-34). |
| ASCII-only on all three | PASS | Byte scan: non-ASCII bytes = 0, U+2014 = 0, U+2013 = 0 for erd.dbml, erd-draft.md, damage-flow-draft.md. |

### B.2 Findings (Area B)

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| B-f1 | erd.dbml header claims "This file copies the C01 DBML block verbatim" (erd.dbml:4), but a line-level diff against C01 section 6.2 (C01:306-684, non-comment lines: 345 vs 345) shows exactly one divergence: erd.dbml:144 is `source_event_id text` while C01:431 is `source_event_id text [note: 'internal provenance only; no wire or inbox producer (CV1-07; C04:454)']`. So the deliverable exports the one column Area A item 1 was about without its provenance note, and the word "verbatim" is false. | medium | diff output: only-C01 = the noted line; only-erd = `source_event_id text` | Copy C01:431's note into erd.dbml:144, or soften line 4 to "copied from the C01 DBML block, one note trimmed". |
| B-f2 | Seven entities used in erd-draft.md relationships have no attribute block (ALLOCATION_RULE, DEPOSIT_SETTLEMENT, OCCUPANCY_HISTORY, ISSUE_CATEGORY, REPAIR, MAINTENANCE_SCHEDULE, MAINTENANCE_TASK). Mermaid creates them implicitly, so the block renders; section 2 does say "abridged". | low | erd-draft.md:44-73 vs entity blocks :74-158 | No change required; if a complete diagram is wanted, add the seven blocks or state the omission in the section 2 preamble. |
| B-f3 | erd-draft.md:374 repeats the C01 arithmetic wording "25 domain base tables + 1 derived view + 4 absorbed-with-host + CHECK-absorbed classification" beside "Net table-fold count: 5". This is the same phrasing RV1 RV-D2 / C07 CV1-06 flags as a miscount read (31 vs 30). The per-part numbers are correct; only the reading is ambiguous. | low | erd-draft.md:369-374 vs C07:234 | Apply CV1-06's agreed wording when it lands; not a blocker for the diagram. |

### B.3 Verdict B: GO

All requested structural checks pass on all three files: counts, braces, ref resolution, Mermaid balance, stated-vs-scripted entity counts, Chen coverage, flow coverage, and ASCII. B-f1 is a real one-line provenance defect in the header claim, but it does not break the artifact, the render, or the counts; fix it in the same edit as any other freeze touch.

---

## Area C - Deck source

File: `DBMS/Project/04-Joint-Project/docs/presentations/2026-10-03-representation/deck-source.md` (414 lines).

### C.1 Check results

| Check requested | Result | Evidence |
|---|---|---|
| 10 slides present | PASS | Regex `^## Slide \d+ ` = 10: Slide 1 Title (:44), 2 Since September 26 (:70), 3 What Lintel Is (:93), 4 Entity Optimization (:117), 5 One Schema (:147), 6 Property Care Content Fixed (:176), 7 Pre-Move-In Damage Flow (:202), 8 Worked Example Unit 1205 (:233), 9 Repository and Document Baseline (:260), 10 Our Three Questions (:292). Matches the plan cap of 10 of 12 (deck-source.md:5). |
| Brand: palette hexes exact | PASS | Deck hexes: #2F4156, #C8C3BA, #C2603F, #F6F3EE, #6B8F71, #D9A441, each exactly once (deck-source.md:22-27). brand-guide.md:25-30 carries the identical six values, same roles. No other hex in the file. |
| Brand: one tagline use | PASS | Text "Holds the whole place up." appears twice: the rule statement at :37 and the slide 1 on-slide block at :50. One use on a slide, title slide only; notes at :64 repeat the rule, not the line. |
| Brand: one defense-statement use | PASS with note | Full statement appears twice: the rule at :38 and the slide 3 notes at :110 (the rule itself directs both). Q&A Q10 at :370 repeats the first sentence only. One use in a slide context, per brand-guide.md:12 and :69. |
| Brand: no em dashes | PASS | U+2014 = 0, U+2013 = 0, non-ASCII bytes = 0 across the file. |
| Three Oquindo questions present | PASS | Slide 10 on-slide block :299-301 (direction on record, rubric and deadline, repository expectations) plus the dedicated section :318-330 with the verbatim ask text and context for each, in the stated order. |
| Q&A includes the trim answer | PASS | Q2 :345-346 ("What happened to the trim of RENTRACK's 16 entities?") and Q7 :360-361 ("Why 25 tables and not fewer?") both answer the trim; both say counts are script-derived and no target count was given, matching C01. |
| No stale claims vs actual git state | FAIL (1 claim) | Verified true: 3 commits (local `git log` and `gh api repos/cikeyz/Lintel/commits` both = 3); tip 541f425 (`git rev-parse HEAD` = `git rev-parse origin/main` = remote main sha 541f425...); 29 tracked files (`git ls-files` = 29; remote tree blobs = 29); origin github.com:cikeyz/Lintel (`git remote -v`); main pushed at 541f425 (in sync with origin/main, remote pushedAt 2026-10-02T18:34:52Z = 2026-10-03 local); visibility PRIVATE (gh); docs tree = 12 directories (00-pm .. 09-development, decisions, presentations); invites gated (gh collaborators = 2: cikeyz, renceeyy, out of an 8-person team). False: "clean tree" at :267 and :412. |

### C.2 Findings (Area C)

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| C-f1 | Slide 9 claims "3 commits, 29 tracked files, clean tree, main pushed at 541f425 (observed 2026-10-03)" (deck-source.md:267, repeated in Sources at :412). `git status --porcelain` returns 4 untracked paths: `docs/02-data/damage-flow-draft.md`, `docs/02-data/erd-draft.md`, `docs/02-data/erd.dbml`, `docs/presentations/2026-10-03-representation/`. The tree is not clean, and the deck's own folder is one of the untracked paths, so the claim was already false when written. Every other repo number on that slide is correct. | high | `git status --porcelain` = 4 lines; slide checklist :381 demands honest repo labels | Either drop "clean tree" (say "tracked files unmodified; new ERD and deck files pending commit") or commit the new files and re-observe before freeze. |
| C-f2 | Defense statement first sentence is repeated a third time in Q&A Q10 (:370). Not a slide, and the brand rule allows the statement on slide 3 only; a speaker could recite it twice. | low | deck-source.md:370 vs :38 and :110 | Trim Q10 to "the system carries occupancy, billing, and condition records the same way" or add "say once, slide 3" to the Q10 note. |
| C-f3 | Slide 9 "Present today" lists `LICENSE`; the tracked file is `LICENSE.md`. Cosmetic label drift in an honesty-checked list. | low | `git ls-files` shows LICENSE.md; deck-source.md:270 | Write LICENSE.md. |

### C.3 Verdict C: NO-GO

Nine of the ten requested checks pass, and every commit, count, remote, visibility, and collaborator claim verifies against the live repo. But the "no stale claims" check fails: slide 9 asserts a clean tree that `git status` contradicts, on a slide whose whole job is honest repo labeling. One line (or one commit) flips this to GO.

---

## Evidence of the run

Commands, all read-only, run 2026-10-03 from the workspace root unless noted:

- Register recount: PowerShell loop over `C07-fix-register.md` matching `^\|\s*(\w+)\s*\|.*\|\s*(OPEN|CLOSED|MOOT|VERIFIED|REJECTED|SUPERSEDED)\s*\|$`, then `Group-Object` on the status. Output: 169 total, OPEN 121, CLOSED 2, MOOT 32, VERIFIED 8, REJECTED 3, SUPERSEDED 3.
- Anchor greps: `Select-String` for `source_event_id`, `source event id`, `outbox`, `RETAINED`, `v_tenant_balance`, `Option A`, `Option B`, `module naming`, `C07:7` across C01-C11.
- DBML validation: `Select-String -Pattern '^Table '` (30); brace tally (40/40); regex extraction of `ref: > table.column` (61) resolved against declared tables and block column lists.
- DBML fidelity: extracted C01-fused-schema.md lines 306-684, stripped fences and comments on both sides, set-diff (345 vs 345 lines, one divergence: the source_event_id note).
- ASCII and em-dash scan: byte comparison `> 127` plus `[regex]::Matches($text, [char]0x2014)` on erd.dbml, erd-draft.md, damage-flow-draft.md, deck-source.md. All zero.
- Mermaid validation: fence counts, `^    NAME {` vs `^    }` line tallies inside each block, relationship-line count.
- Repo state: `git log --oneline -10`, `git status --short`, `git ls-files | Measure-Object -Line`, `git remote -v`, `git branch -vv`, `git rev-parse HEAD origin/main` (workdir `DBMS/Project/04-Joint-Project`); `gh repo view cikeyz/Lintel --json name,visibility,defaultBranchRef,pushedAt`; `gh api repos/cikeyz/Lintel/commits/main`; `gh api repos/cikeyz/Lintel/git/trees/main?recursive=1` (blob count 29); `gh api repos/cikeyz/Lintel/collaborators` (2 logins).
- Brand cross-check: `brand-guide.md` lines 21-30 palette table read directly and compared hex for hex with deck-source.md:22-27.

Not verified, outside this task's frame: whether the C07 Group 11 rows' underlying defects get fixed (only their registration and status were checked); rendering of the Mermaid blocks in a live renderer (structural validation only, no render path exercised here); the DBML render on dbdiagram.io.

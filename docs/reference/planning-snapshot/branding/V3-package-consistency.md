# V3 - Package Consistency Verification (15 + 16 + 17 as one deliverable)

Status: VERIFIER PASS, 2026-10-02. Read-only audit of the branding swarm package.
Files audited (read-only): `15-shortlist-and-poll.md`, `16-taglines.md`, `17-visual-directions.md`, `04-rubric.md`, `11-swot.md`, `14-positioning-fit.md`.
Write scope: this file only. No audited file was edited.
Method: full read of all six files, then targeted greps and shell probes (counts computed by script, not eyeballed). Every finding below carries file:line evidence. No availability, clearance, or registry claim is made or verified here; this audit checks internal consistency only.

## 1. Name-list consistency

Ballot slate (15, section 1 and sheets 1-9, `15:18-97`, `15:118-170`): UPAYOS, AYOS, LEASECARE, KALUPA, SETTLE, PUGAD, UPAKEEP, RENTMEND, LEASETENDER (9).

Coverage matrix (grep-verified across the three files):

| Ballot name | 15 (ballot) | 16 (taglines) | 17 (visual motifs) | Verdict |
|---|---|---|---|---|
| UPAYOS | sheet 1 `15:119` | 1.1 `16:13` | set `17:16`, A/B/C motifs `17:26,42,58` | consistent |
| AYOS | sheet 2 `15:125` | 1.2 `16:19` | set `17:16`, A `17:27`, C `17:59`, B motif MISSING | partial, see F-05 |
| LEASECARE | sheet 3 `15:131` | 1.7 `16:49` | set `17:16`, A `17:32`, B `17:47`, C `17:63` | consistent |
| KALUPA | sheet 4 `15:137` | 1.3 `16:25` | set `17:16`, A/B/C `17:28,43,60` | consistent |
| SETTLE | sheet 5 `15:143` | 1.10 `16:67` | ABSENT from 17 entirely (grep: 0 hits) | DEFECT, see F-01 |
| PUGAD | sheet 6 `15:149` | 1.11 `16:73` | set `17:16`, A/B/C `17:33,49,64` | consistent (suspect cleared) |
| UPAKEEP | sheet 7 `15:155` | 1.4 `16:31` | set `17:16`, A/B/C `17:29,44,61` | consistent |
| RENTMEND | sheet 8 `15:161` | 1.5 `16:37` | set `17:16`, A/B/C `17:30,45,62` | consistent |
| LEASETENDER | sheet 9 `15:167` | 1.6 `16:43` | set `17:16`, A/B/C `17:31,46,63` | consistent |

Suspect-by-suspect verdicts:

- PUGAD: present in all three files (matrix above). NOT a defect. The suspicion does not reproduce; grep `PUGAD` returns hits in 15 (8 lines), 16 (3 lines), 17 (4 lines).
- ROOMSETTLE: on no ballot; it is the settle-family reserve (`15:112`) and alternate (`15:54`, `15:59`). Covered by a one-line swap in 16 (`16:96`) under 16's declared rule that family variants get swaps, not full blocks (`16:7`). Absent from 17. Defect only if the reserve fires; severity Low (F-02), because 17's slate is self-declared superseded (`17:5`) and 16 carries the line.
- ALAGAUPA: cut from the ballot in 15 (`15:13`, `15:106`), swap line in 16 (`16:97`), absent from 17 (correct: not a candidate). The real defect is a substitution-form conflict: 15 names UPALAGA as the PUGAD substitute and says "one alaga form only, never both" (`15:106`, `15:112`), while 14 still allows ALAGAUPA to substitute (`14:127`, `14:243`) and 16's prepared swap line is written for ALAGAUPA "if it substitutes for UPALAGA" (`16:97`). Under 15's rule the ALAGAUPA line is unreachable; under 14's it is live. Severity Medium (F-03).
- Names covered by 16 but not on the ballot: RENTCARE (`16:55`) and UPALAGA (`16:61`). Both are named reserves in 15 (`15:112`), so this is intentional, not drift. 16's coverage rule states it was written before 15 existed (`16:7`); it happens to cover all 9 ballot names anyway.
- Names in 17 but not on the ballot: RENTCARE (motifs `17:32,48,63`), also a reserve. Intentional.
- Tier 3 names PAROLA and ILAW: cut in 15 (`15:101-102`), excluded from 16 (`16:7`), explicitly given no motif work in 17 (`17:16`). Consistent.

## 2. Scoring continuity (15 vs 11)

Every rubric split and total in 15 was recomputed with 04's formula (`04:159`: sum(weight x score) / 5) and compared to 11.

| Name | 15 split and total (line) | 11 split and total (line) | Recomputed | Match |
|---|---|---|---|---|
| UPAYOS | MF5 MEM5 WIT4 PRON4 UNIQ4 POLL4 PRAC4 = 88.0 (`15:23`) | identical = 88.0 (`11:59`) | 440/5 = 88.0 | yes |
| AYOS | 4 5 4 5 4 5 4 = 88.0 (`15:32`) | identical (`11:69`) | 440/5 = 88.0 | yes |
| LEASECARE | 5 4 3 5 3 4 5 = 85.0 (`15:41`) | identical (`11:89`) | 425/5 = 85.0 | yes |
| KALUPA | 4 4 4 5 4 5 4 = 85.0 (`15:50`) | identical (`11:99`) | 425/5 = 85.0 | yes |
| SETTLE | 4 4 4 5 2 4 5 = 81.0 (`15:59`) | identical (`11:129`) | 405/5 = 81.0 | yes |
| PUGAD | 3 5 4 5 4 4 4 = 81.0 (`15:68`) | identical (`11:149`) | 405/5 = 81.0 | yes |
| UPAKEEP | 5 3 4 4 4 4 3 = 80.0 (`15:77`) | identical (`11:159`) | 400/5 = 80.0 | yes |
| RENTMEND | 4 4 3 5 3 4 5 = 80.0 (`15:86`) | identical (`11:169`) | 400/5 = 80.0 | yes |
| LEASETENDER | 5 3 4 4 4 3 3 = 78.0 (`15:95`) | identical (`11:189`) | 390/5 = 78.0 | yes |

Result: no numeric difference. All 9 splits and totals are byte-identical to 11 and recompute correctly. Explained differences, none of them errors:

- Rank numbers differ because 15 renumbers the surviving 9 (15 rank 5 = 11 rank 8 SETTLE). Relative order among the 9 is preserved from 11 (`11:22-35`, `15:18-97`).
- 15's tie-break sentences re-derive the comparison directly under `04:163` (SETTLE over PUGAD on MF 4 vs 3 at `15:59`; UPAKEEP over RENTMEND on MF 5 vs 4 at `15:77`). 11 stated the same chain via intermediate names (`11:44`, ALUPAY not on the ballot). Both correct.
- Caps: all 9 carry "Cap none" in both files; the only capped name in 11 (TIRALAGA, `11:259`) is cut in 15 (`15:104`). Consistent.
- Protocol deviations from 04 are declared but not ratified: ballot expanded from 04's top-3 seeding to 9 (`15:14` vs `04:15`, `04:174`), and the lot draw for ballot order made optional (`15:116`) where 04 requires "one fixed order drawn once by lot and published" (`04:180`). 04 lists top-3 seeding as an [INFERENCE] rule pending a team freeze (`04:212`), so both are editable, but no ratification line exists. Findings F-06, F-07.

## 3. Poll clarity (can a member vote from the ballot block alone?)

Block audited: `15:114-184` (section 3, sheets 1-9 plus HOW TO VOTE plus CARL PASTE MESSAGE).

Clear as written: 3/2/1 points and highest-wins (`15:173`), one ballot, no proxy, no changes (`15:174`), private submission (`15:174`), quorum 7 of 8 and abstain handling (`15:175`), tie order spelled out inline rather than only by reference (`15:177` vs `04:163-170`), identical sheets and no scores/proposers (`15:116`).

Ambiguities and missing instructions, complete list:

1. `[COLLECTOR NAME]` unfilled in two places (`15:174`, `15:184`). A member does not know where to send the ballot. (F-08, High)
2. `[DEADLINE]` unfilled (`15:184`). No submission time exists. (F-09, High)
3. No product primer inside the block. A member who does not know the fused concept gets nine name glosses but no sentence saying what the product is; the one-line scope sits outside the block at `15:4`. (F-10, High)
4. The cross-group check says "per-group subtotals from each group's 4 ballots" (`15:176`) but the block never names the two groups or tells a member which group they are in. Group identity lives in 14's sources (`14:6` GROUP-LIST), not in the package. (F-11, Medium)
5. Publication scope: `15:174` says the collector "publishes the full table", `15:178` says "the full per-member points table". Combined they mean each member's individual ranking is published, by member, but no line states plainly "your individual ballot will be attributed and published". Whether comments (`15:181`) are also published is undefined. (F-12, Medium)
6. Collector-facing protocol is embedded in the member-facing sheet: the lot-draw/redraw rule (`15:116`), quorum escalation (`15:175`), cross-group mechanics (`15:176`), and Carl's confirm-or-send-back step (`15:178`) are instructions to the collector and Carl, with no marker separating them from member instructions. (F-13, Medium-Low)
7. No ballot-validity rules: duplicate ranks, more than three choices, fewer than three, or a blank ballot are all undefined; there is no explicit "I abstain" path (only a missing member counts as abstain, `15:175`). (F-14, Low)
8. One `Comments:` block appears after sheet 9 but says "write any comment on any sheet" (`15:181`): per-sheet or per-ballot is unclear. (F-15, Low)
9. Fallback pointer "the 4-decider method in V2 05-naming-candidates section 4" (`15:175`) is outside this package; a member cannot resolve it. Collector-only trigger, so Low. (F-16)
10. Cross-group edge cases inherited from `04:196`: "each group's 4 ballots" is false when a member is missing, and the runoff opponent is undefined if no candidate is top-two in both groups (`15:176`). (F-17, Low)

Verdict: not vote-ready as written. Items 1-3 block a first-time voter; 4-5 block self-checking the rules.

## 4. Placeholder discipline

- Availability and clearance claims: none invented. 15 declares "No availability, domain, handle, repo, or trademark check was run" (`15:6`) and marks every screen TO VERIFY and PENDING (`15:209-213`). 16 declares "No availability, collision, or clearance claim is made anywhere" (`16:5`, restated `16:148`). 14 declares the same (`14:7`, `14:279`). Sourced near-collision claims (Leasely at `15:43`, `15:212`) trace to `14:100` and `11:88`, both marked to verify. PASS.
- 17's probed-fact claims were re-probed in this session and hold: repo grep `[BRAND-NAME]` returns exactly 5 matches across 3 files (README.md:1,57,154; docs/README.md:25; docs/06-brand/README.md:9), matching `17:8` and `17:114`; `git remote -v` empty, `git log --oneline -5` shows only `beb6c98 chore: initialize repository skeleton`, matching `17:8`; no BRAND token in AGENTS.md or CONTRIBUTING.md, matching `17:122`. PASS.
- `[BRAND]` placeholder drift: two vocabularies exist on purpose - bare `[BRAND]` marks the six ui-spec plug points (`13-ui-ux-spec.md:422-431`, verified, matches `17:77`'s list of six), and `[BRAND-NAME]` marks the repo title placeholders (5 matches above). Drift risk: 17's close-out step greps only `[BRAND-NAME]` (`17:136`), so a stray `[BRAND]` token landing in repo copy would pass the verification untouched. (F-18, Low)
- Stale-but-declared markers: 16 says no 15 file exists (`16:7`) and 17 says 15 was absent (`17:5`, `17:96`); both pre-declare staleness and 17 states 15's slate supersedes its own, but neither was refreshed after 15 landed. (F-19, Low)
- SETTLE pitch vs the imperative rule: the ballot prints "Move in, pay up, all settled" (`15:58`, `15:146`) while 16 flags that exact line as containing the "pay up" imperative 12 tells copy to avoid and "sets it aside" for tagline purposes (`16:90`), and 15's own cringe note bars imperatives (`15:194`: never settle-up as imperative). The ballot is internal member copy, not tenant copy, so no external claim is broken, but the package flags a line it still prints with no exemption note. (F-20, Medium-Low)
- Form placeholders left for the sender ([COLLECTOR NAME], [DEADLINE], [SPEAKER-CHECK] at `16:97`, [PENDING] markers throughout 15 section 4) are declared working state, not drift.

## 5. What a member would need that is not in the package

1. A one-paragraph primer on the fused product (money side: occupancy, rent, utility billing, payments, statements; care side: condition, damage, inspections, repairs, maintenance; legacy subsystems RENTRACK and DORMCARE keep their module names). Closest existing text is `15:4`, outside the ballot block. (F-10)
2. The group roster: which members count as Group 4 and which as Group 5, needed for the cross-group check. (F-11)
3. Filled collector name and deadline. (F-08, F-09)
4. A plain statement of what becomes public after voting (individual points attributed, comments yes or no). (F-12)
5. The stakes line: what changes when a name wins (display strings, repo slug, favicon, deck title) and what does not (module names, contract paths, migrations per `17:83`, `17:132`). Not required to rank, but it is the reason the poll exists and appears nowhere in the member-facing block.
6. The 4-decider fallback text, if quorum fails (referenced, not carried). (F-16)

## Findings table

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| F-01 | SETTLE is ballot sheet 5 but has no visual motif anywhere in 17: absent from the top-name set and from all three direction motif lists. | Medium | `15:143`; grep SETTLE in 17 = 0 hits; set at `17:16`; motifs `17:25-33`, `17:41-49`, `17:57-64` | Add one SETTLE motif line per direction (closing-loop device already named at `14:133`) or state that SETTLE inherits a device from 14 |
| F-02 | ROOMSETTLE (settle reserve) absent from 17; covered only by 16's swap line. | Low | `15:112`, `15:59`; `16:96`; no hit in 17 | One sentence in 17: the settle family uses the closing-loop device regardless of form |
| F-03 | Alaga substitution form conflict: 15 substitutes UPALAGA only, 14 and 16 keep ALAGAUPA live. | Medium | `15:106`, `15:112` vs `14:127`, `14:243`, `16:97` | Pick one form in 15's cut log, or amend 15 to allow either form with its own 16 line, one per ballot |
| F-04 | PUGAD consistency suspect does not reproduce: present in all three files. No action. | Info | `15:149`, `16:73`, `17:16` | None |
| F-05 | AYOS is in 17's own top-name set and in directions A and C but has no motif line in direction B (badge). | Low | `17:16`, `17:27`, `17:59`; badge list `17:41-49` omits AYOS | Add an AYOS badge line (check device inside the split badge) or note AYOS reduces to one tick |
| F-06 | Ballot expanded to 9 names against 04's top-3 seeding; deviation declared but no team ratification recorded, and 04 marks the rule as pending freeze. | Medium | `15:14` vs `04:15`, `04:174`; `04:212` | Add a ratification line (04 section 8 step 1 or 15 status) recording the 8-10 expansion |
| F-07 | Lot draw for ballot order made optional; 04 requires the order drawn once by lot and published. | Medium | `15:116` vs `04:180` | Default to the lot draw as 04 requires, or ratify the published-order alternative in 04 section 7 |
| F-08 | `[COLLECTOR NAME]` unfilled in the voting instruction and the Carl paste message; member cannot submit. | High | `15:174`, `15:184` | Fill the name before sending |
| F-09 | `[DEADLINE]` unfilled; no submission time. | High | `15:184` | Fill date and time (Asia/Manila) before sending |
| F-10 | No product primer in the ballot block; a member unfamiliar with the fused concept gets name glosses only. | High | block `15:114-184`; scope line sits outside at `15:4` | Add a 3-4 sentence primer at the top of section 3: both modules, legacy names, what the winner changes |
| F-11 | Cross-group check references groups the block never defines; a member cannot tell which group they are in. | Medium | `15:176`; group source only at `14:6` | Print the two group rosters (or a "your group" line) on the ballot header |
| F-12 | Individual vote publication is implied across two lines, never stated plainly; comments publication undefined. | Medium | `15:174`, `15:178`, `15:181` | One sentence: per-member points are published by name after quorum; comments are or are not published |
| F-13 | Collector and Carl protocol lines sit inside the member-facing block with no marker. | Medium-Low | `15:116`, `15:175-178` | Split section 3 into "member instructions" and "collector instructions" |
| F-14 | No ballot-validity rules (duplicate, extra, short ranks) and no explicit abstain path. | Low | `15:173-175` | One line: three distinct names required; invalid ballots return to the member; explicit abstain = abstain |
| F-15 | Single Comments block says "on any sheet"; per-sheet vs per-ballot unclear. | Low | `15:181` | Reword to "one comment block for the whole ballot" or repeat per sheet |
| F-16 | 4-decider fallback referenced to a file outside the package; unresolvable by a member. | Low | `15:175` | Mark it collector-only, or carry the four deciders by name in a footnote |
| F-17 | Cross-group edge cases: "4 ballots" false under absence; runoff opponent undefined if no name is top-two in both groups. | Low | `15:176`, inherited from `04:196` | Write "each group's ballots" and add an else-branch (fall back to section 6 order) |
| F-18 | Two placeholder vocabularies ([BRAND] spec slots, [BRAND-NAME] repo titles); close-out grep covers only the latter. | Low | `17:136`, `17:77`; `13-ui-ux-spec.md:422-431`; repo grep verified 5 hits / 3 files | Add `rg "\[BRAND\]"` to 17 step 9, or state that bare [BRAND] is spec-only and never repo copy |
| F-19 | 16 and 17 still record 15 as nonexistent; staleness pre-declared but never refreshed after 15 landed. | Low | `16:7`, `17:5`, `17:96` | Update both status lines: 15 exists, its slate is authoritative, 17's set is superseded |
| F-20 | Ballot prints the "pay up" pitch that 16 flags as the banned imperative and 15's own checklist bars, with no exemption note. | Medium-Low | `15:58`, `15:146`, `15:194` vs `16:90` | One note: ballots are internal member copy and exempt from the tenant-copy imperative rule; or swap the sheet 5 pitch to the states-only line |

Severity counts (scripted from the table rows): High 3, Medium 6, Medium-Low 2, Low 8, Info 1, total 20.

## Bottom line

Scores are clean: all 9 totals in 15 match 11 exactly and recompute under 04's formula. Names are clean except SETTLE, which ballots in 15 and has no visual direction in 17 (the PUGAD suspect does not reproduce). The two unratified 04 deviations (ballot size, lot draw) need one ratification line. The poll cannot ship until the collector name, deadline, and product primer land in the ballot block, and until the group rosters and publication rule are stated for members.

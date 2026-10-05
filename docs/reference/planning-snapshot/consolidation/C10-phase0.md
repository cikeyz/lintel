# C10 - Phase 0 Runbook v2: Oct 3 Re-presentation (Lintel, fused)

File: `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C10-phase0.md`
Base: `14-phase0-runbook.md` (v1). This v2 supersedes v1 wherever they conflict; deltas in section 1. v1 stays valid for venue logistics, packing, and after-presentation duties.
Status: draft for Carl, written for the Fri 2026-10-02 evening + Sat 2026-10-03 window.
Updated 2026-10-02 (fix wave): module labels locked (Lintel Ledger / Lintel Upkeep); slate/terracotta split stated as adopted guide direction; brand-asset wording corrected; canonical docs-layer names applied. Updated 2026-10-03 (RV2 M-4): the brand-guide 56-65 cite in section 1 is no longer called an open item; it is locked Option B, matching C10:61 and C10:154.
Scope: the 1.5-day sprint to the Sat Oct 3 re-presentation, now carrying the fused single-software story (D9 = B) and the locked Lintel brand.

## 1. What changed since v1

- D9 = B locked: ONE fused software, single app, single PostgreSQL database, single UI. The combined ERD is THE schema; the REST boundary, HMAC service auth, inbox/outbox bridge, and frozen cross-system contract collapse into internal modules. Source: `MASTER-PLAN.md:361`; `DBMS/MEMORY.md:7`; repo topology note `04-Joint-Project/AGENTS.md:8-11`. Every v1 passage that says "two apps, two databases, REST only" (for example `14-phase0-runbook.md:150-166`) is superseded as deck content.
- Brand locked: Lintel, 2026-10-02. Guide: `04-Joint-Project/docs/06-brand/brand-guide.md` (status line 3; defense statement 12; taglines 14-19; palette 21-30; typography 34-41; module naming item 56-65 (locked Option B, picked 2026-10-02 per guide:65); watch-outs 67-71). The deck carries the brand this time.
- Repo exists locally. `DBMS/Project/04-Joint-Project`, branch main, 2 commits: beb6c98 "chore: initialize repository skeleton" (2026-10-02) and ebc88ff "docs: lock brand name Lintel and add brand guide" (2026-10-03), 29 tracked files, clean tree, no remote. Observed by running `git log -2`, `git ls-files | Measure-Object -Line`, `git status --short`, `git remote -v` on 2026-10-03. The v1 locked fact "repo does not exist yet" (`14-phase0-runbook.md:23`) is stale.
- Group 5 input deadline moves from v1's Fri 9:00 PM to Fri 4:30 PM hard, per the V3 realism finding (`MASTER-PLAN.md:331`). `DBMS/MEMORY.md:9` records the dependency as "by Sat 4:30 PM"; that reading leaves no assembly time. v2 uses Friday 4:30 PM as the hard stop and Saturday 8:00-9:00 AM for corrections only.
- Deck plan rewritten: 10 slides (cap 12), brand block + single-schema ERD story + damage flow + repo + doc baseline (section 3). v1 slide 3 ("two-system answer") and the REST mechanics of slide plan X1-S3/S11 (`10-wp-ops-presentations.md:338-340, 379-381`) are dropped.
- Oquindo questions rewritten: single-software on record, rubric + deadline, repo expectations (section 6). The v1 "contract meaning" question (`14-phase0-runbook.md:165`) is largely collapsed by D9 = B; keep it only as a backup.

## 2. Assumptions, locked facts, and roles

Scheduling assumptions (marked; not facts until confirmed):

- AS1 Execution start: the sync message goes out Friday by 2:00 PM and this runbook runs from Friday afternoon. If it starts later, the Group 5 deadline slides with the send time, but their content must land before the 7:30 PM ERD block.
- AS2 Class slot: the presentation falls inside the Sat 4:30-9:00 PM window; plan venue-ready 3:30 PM. Which block holds our slot is not on file (`DBMS/MEMORY.md:13`).
- AS3 Availability: all 8 members can give roughly 3-4 hours Friday evening plus 3-4 hours Saturday morning and midday. Midterm-season load is the correlated risk (`MASTER-PLAN.md:285`).
- AS4 Tooling: every editor has a GitHub account (handles verified, `04-Joint-Project/README.md:149`), one deck file only, and access to dbdiagram or draw.io. If Group 5 uses a different deck tool, the deck owner converts.
- AS5 No new scope: paper and diagrams only this sprint; no code, DDL, migrations, or live demo (`MASTER-PLAN.md:231`, `14-phase0-runbook.md:35`).

Facts already verified; do not re-derive in the sprint:

- Proposal submitted Fri 2026-09-18, presented Sat 2026-09-26, both halves accepted and the merge allowed. `MASTER-PLAN.md:13-18`, `DBMS/MEMORY.md:21`, `KANBAN.html:582-584`.
- Oquindo's two asks: trim RENTRACK's 16 entities; integrate pre-move-in damages into DORMCARE's contract/system. `KANBAN.html:588-590`.
- Re-presentation Sat 2026-10-03; class windows 4:30-6:00 PM and 6:00-9:00 PM. Which block holds the presentation is not on file (assumption AS2). `DBMS/MEMORY.md:13`.
- Teams: Group 4 (Alferez, Ortiz, Patanao, Paulo), Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot); 8 people; GitHub handles verified 2026-10-02. `04-Joint-Project/README.md:138-149`.
- RENTRACK 16 entities and DORMCARE 14 entities before the merge; no target count was given; the process is the requirement. `MASTER-PLAN.md:38-39, 51`.
- Known defects to fix in v2: submitted deck slides 6 and 7 are identical Damage Classification tables; workflow stage 1 is mislabeled. `DBMS/Project/README.md:38-40`, `MASTER-PLAN.md:34`, `10-wp-ops-presentations.md:360-369`.
- Damage stage chain: REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED; classification rows: Normal wear, Existing damage, Tenant-caused damage, Undetermined. `Joint-Concept:139, 149-154`.
- The joint concept's REST model (`Joint-Concept:184`) is an input, not the target; the fused decision supersedes it. `04-Joint-Project/AGENTS.md:8-11`.
- No rubric or deadline on file; syllabus states only Second Grading 70 percent class standing + 30 percent project. `MASTER-PLAN.md:25, 305`.
- No transcript or recording of Sep 26; feedback wording is Carl's recap. `MASTER-PLAN.md:22`.

Roles for this sprint (one primary owner each; backups named at the Friday sync):

- Carl: decision gate, repo admin (`README.md:141`), sends the sync message, asks Oquindo, co-owns the deck (X1 driver "Carl with Group 5", `10-wp-ops-presentations.md:37`).
- Group 4 lead: entity-trim table and merge-log first pass. Pick in the sync.
- Group 5 lead: property care inputs (section 5). Pick in the sync.
- ERD owner: recommended Ortiz (integration owner precedent, `10-wp-ops-presentations.md:35`); backup named Friday night.
- Damage-flow owner: a Group 5 member (they own the damage workflow, `14-phase0-runbook.md:46`); reviewer from Group 4.
- Deck owner: Carl + one Group 5 member; single writer rule (`MASTER-PLAN.md:267`).
- Deck content verifier: Paulo (QA lead, `CODEOWNERS:31`): dedupe check, stage names, fused-content check.
- Repo owner: Carl; may delegate the push.
- Speakers: one per group; clicker and timekeeper named at rehearsal.

## 3. Deck plan v2 (carries Lintel, the fused story, the repo, the doc baseline)

### 3.1 Brand block (deck-wide, apply everywhere)

- Palette: primary Deep slate blue #2F4156 (headers, navigation, wordmark, structural chrome); accent Terracotta #C2603F (highlights, key actions, the beam hero in the logo treatment). This slate/terracotta split is the guide's logo direction, adopted (`brand-guide.md:25-27, 45`); control-level token application is tracked in `C11-ui-brand.md` sec 1.2. Background Off-white plaster #F6F3EE; secondary Warm concrete gray #C8C3BA (borders, dividers). Source: `brand-guide.md:23-30`. Success #6B8F71 and warning #D9A441 exist for status only if needed (`brand-guide.md:29-30`).
- Type: one family across headings and body, recommended Manrope (first listed, `brand-guide.md:36-41`); tabular figures for billing numbers and tables (`brand-guide.md:40`). DM Sans or Work Sans are the sanctioned alternates; do not mix families.
- Tagline: exactly one, recommended "Holds the whole place up." (`brand-guide.md:16`), used once on the title slide. It is a Carl pick; alternatives are in `brand-guide.md:14-19`, but only one appears in the deck.
- Defense statement: use once, verbatim, when explaining the name (`brand-guide.md:12, 69`).
- Module labels (locked, Option B, `brand-guide.md:65`): "Lintel Ledger" (rental and billing) and "Lintel Upkeep" (property care). DORMCARE and RENTRACK retire to "formerly" on the title slide (`README.md:5`).
- No logo asset exists yet: no image or logo file exists in the repo; the brand assets are brand-guide.md plus the xlsx workbook in `docs/06-brand/`; the deck uses a wordmark-type treatment, no literal house or doorway imagery (`brand-guide.md:71`).

### 3.2 Slide list (10 slides, cap 12; two speakers; 10-12 minutes + Q&A)

1. Title. Lintel wordmark, tagline once, "formerly RENTRACK + DORMCARE", CMPE 401, all 8 names, Oct 3 2026. Source for the formerly line: `README.md:5`; names `README.md:138-147`.
2. Since Sep 26. Merge accepted; fused single-software direction approved; what today shows. `MASTER-PLAN.md:361`, `DBMS/MEMORY.md:7`.
3. What Lintel is. One application, one database, one UI; two internal modules, Lintel Ledger and Lintel Upkeep, joined by real foreign keys; defense statement spoken here once. `README.md:68-71`, `AGENTS.md:8-11`, `brand-guide.md:12`.
4. Entity optimization story. The ask, the method, the merge log highlights (2-3 rows), before/after counts script-derived, no target count claimed. `MASTER-PLAN.md:51, 199`.
5. Combined ERD v1. One diagram, one notation (Chen conceptual recommended for class, `MASTER-PLAN.md:197`); walk 3 relationships: tenancy-to-space, charge-to-allocation, tenancy-to-condition-baseline; cardinality and participation said out loud.
6. Property care content fixed. Exactly one Damage Classification table (4 rows); stage chain REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED. Fixes the two known defects (`README.md:38-40`, `Joint-Concept:139, 149-154`).
7. Pre-move-in damage flow (section 3.3). One diagram + numbered steps.
8. Worked micro-example. Unit 1205: split 1100/1400/500 and statement 5550 (`10-wp-ops-presentations.md:474-478`), then one verified damage line landing on a final statement as an example.
9. Repo and doc baseline. Repo status per section 3.4; present vs planned doc labels per section 3.5; honest, no fake completeness.
10. Asks and close. The section 6 questions read on mic; answers written down before leaving; thanks.

Dropped from v1: the two-app/two-database/REST slides (`10-wp-ops-presentations.md:338-340, 379-381`). If Q&A asks how the modules talk, answer: shared schema, real FKs, one database (`README.md:68-71`).

### 3.3 Single-schema ERD story (what slides 4-5 must say)

- One schema is THE schema (`MASTER-PLAN.md:361`). Modules are joined by real foreign keys inside one PostgreSQL database (`README.md:68-71`); no shared-DB fence language, no REST boundary in the diagram.
- Before: RENTRACK 16 graded entities plus DORMCARE 14 (`MASTER-PLAN.md:38-39`). After: computed by script, never eyeballed (`MASTER-PLAN.md:199`); no reduction target was given (`MASTER-PLAN.md:51`).
- Candidates evaluated: infra tables out of the graded ERD; Deposit/Settlement; Rental Rate; Utility Charge / Allocation Rule / Utility Allocation; Billing Cycle; Occupancy History; Property level (`MASTER-PLAN.md:51`).
- Merge-log columns: Merge ID, from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risks, decided by/date, verification (`MASTER-PLAN.md:199`).
- Infra tables (sessions, audit_log, app_user and equivalents) sit outside the graded diagram but inside the DDL (`MASTER-PLAN.md:199`). Do not claim the retired inbox/outbox bridge; only the notifications outbox (reminder queue) survives, as internal infrastructure under D9 = B (`MASTER-PLAN.md:361`).
- Cardinalities on screen must be complete; a rushed diagram with missing cardinalities is worse than the trim table (v1 fallback rule, `14-phase0-runbook.md:84`).

### 3.4 Pre-move-in damage flow (what slide 7 must say)

- Move-in: Lintel Upkeep records the condition baseline on the asset/space with a real key to the tenancy at start (optional photos per `Joint-Concept:160-164`; D5 reading `MASTER-PLAN.md:52`).
- Move-out: Lintel Ledger closes the tenancy and requests inspection; Lintel Upkeep compares current vs baseline; the landlord verifies; only the verified difference becomes a charge line on the final statement (`Joint-Concept:186-192`).
- Pre-existing damage never becomes a tenant charge; it is classified Existing damage (`Joint-Concept:152`).
- Restriction/clearance: serious unresolved issue -> space blocked from new occupancy -> repair -> clearance -> AVAILABLE (`Joint-Concept:194-200`).
- Under fusion, "sent to RENTRACK" becomes "flows to the billing side through the shared schema"; no events, no HMAC. One diagram + 10-15 numbered steps maximum.
- Confirm the D5 reading with Oquindo (section 6, backup).

### 3.5 Repo: local state and the remote recommendation

Observed state (2026-10-03): local repo at `DBMS/Project/04-Joint-Project`, main, 2 commits, 29 tracked files, clean tree, no remote; contains README, LICENSE, CONTRIBUTING, AGENTS.md, .github kit (PR template, 3 issue forms, CODEOWNERS), docs tree with 12 layer folders (00-pm through 09-development plus decisions and presentations), Lintel brand guide (md + xlsx), contracts/ and db/ placeholders. Source: command output above; `README.md:49-56`; `docs/README.md:9-22`.

Recommendation on the GitHub remote before Oct 3:

- Create it ONLY on Carl's explicit go, timeboxed 30 minutes in the Fri 7:30-8:00 PM slot. The repo is clean and the brand-lock condition the board cited is now satisfied (`KANBAN.html:597`; `brand-guide.md:3`), and a live private link plus QR beats screenshots for slide 9.
- Conditions: private repo; no invites sent (D7, `MASTER-PLAN.md:54, 271`); no GitHub org unless read-only prof access is requested (`MASTER-PLAN.md:49`); repo name is Carl's call (PascalCase precedent suggests `Lintel`, `MASTER-PLAN.md:49`; D2/OQ-D).
- If no go, or the push fails: carry the local path, a screenshot pack (README, tree, brand guide), and a planned-tree slide; say "remote pending owner approval" on the slide. The repo is the least grade-relevant of the four items for a design-feedback session (`14-phase0-runbook.md:178`).
- Never create the remote or push during the presentation.

### 3.6 Doc baseline (slide 9; present vs planned)

- Present today: README, LICENSE, CONTRIBUTING, AGENTS.md, .env.example, .gitattributes, .gitignore, .github kit, docs layer folders, brand guide, contracts/ and db/ placeholders. `README.md:49-56`; repo file listing.
- v1 after this sprint: merged ERD draft + merge-log first pass, damage-integration flow v1 (drafts; commit only if the remote exists and labels say draft).
- Planned Phase 1: 00-pm charter/schedule/RACI/risk/change log; 01-requirements PRD, use cases, RTM; 02-data ERD doc, merge log, data dictionary, normalization, constraints index, damage flow; 03-architecture C4, deployment, security; 07-testing plan/UAT/evidence; 08-operations runbook/manual; decisions ADRs. `MASTER-PLAN.md:240-242`, `docs/README.md:9-22`, `10-wp-ops-presentations.md:390-392`.
- Note for the slide: the repo's layer numbering is the current truth; canonical committed set: 00-pm, 01-requirements, 02-data, 03-architecture, 04-ui, 05-api, 06-brand, 07-testing, 08-operations, 09-development, decisions, presentations. The older blueprint tree numbering (04-qa -> 07-testing, 05-ops -> 08-operations, 06-presentations -> presentations, 08-brand -> 06-brand) is superseded (`MASTER-PLAN.md:363`). Show the repo's actual tree, not the old one.
- Never present a skeleton as finished; label every item present or planned.

## 4. Hour-by-hour (owners and minimum-viable fallbacks)

Times Asia/Manila. Every block names owner, input, output. Stop points are hard: an unfinished block ships its MVP fallback, it does not eat the next block.

### Friday 2026-10-02

- 1:00-2:00 PM - Sync message out. Owner: Carl (agent drafts). Output: one message to the 8-person channel with agenda, roles, the section 5 asks and the 4:30 PM hard deadline, the remote go/no-go request, which class block is ours, and the Saturday rehearsal time. MVP: if the message goes out late, the Group 5 deadline slides with it but their content must land before 7:30 PM.
- 4:30 PM - Group 5 content hard deadline (asks A1-A4). Anyone late goes to the MVP path below.
- 4:30-5:00 PM - Carl go/no-go hour. Owner: Carl. Output: one-line ruling on the GitHub remote (section 3.5), the remote name, the tagline pick, and the speaker pair. Input: Group 5 content status.
- 5:00-5:30 PM - All-hands sync (text or short call). Owners: both leads. Output: confirmed roles and backups, Saturday attendance, tonight's owners, one-line "done" definitions. MVP: a pinned message with the same content if a call is impossible.
- 5:30-7:00 PM - Group 4 trim table + merge-log first pass. Owners: G4 lead + ERD owner. Input: `01-RENTRACK-Group4/03-Data-Model.md`, `09-Data-Dictionary.md`, candidates at `MASTER-PLAN.md:51`. Output: one row per candidate, keep/fold/cut + technique + requirement preserved. MVP: evaluate the top four candidates only (Deposit/Settlement, Rental Rate, Utility consolidation, Billing Cycle); rest marked "evaluate at G1".
- 5:30-7:00 PM (parallel) - Damage flow v1. Owners: damage-flow owner + G5 lead. Input: `Joint-Concept:156-164, 186-200`, asks A1/A4. Output: one-page fused flow per section 3.4. MVP: the joint concept's 10-step sequence relabeled as internal module flow, with proposal flags on anything G5 did not confirm; never invent stage names.
- Eat in shifts; the 7:30 PM block does not pause for dinner.
- 7:00-7:30 PM - Trim join check. Owners: both leads. Output: agreed before/after counts, accepted folds, disputes flagged as open merge-log rows. MVP: present the G4 proposal with disputes flagged; do not stall the drawing block.
- 7:30-9:00 PM - ERD v1 drawing. Owner: ERD owner; reviewer: G5 member. Input: trim table + G5 entity list. Output: one rendered single-schema diagram (one notation) + source file; entities, keys, cardinalities only. MVP (ERD-MVP): the trim table alone, no diagram.
- 7:30-8:00 PM (parallel, 30 min timebox) - GitHub remote on Carl's go. Owner: repo owner. Output: private remote + pushed commits + README verified rendered; zero invites. MVP: no-go -> screenshot pack + planned-tree slide; local walkthrough stays.
- 9:00-9:30 PM - Async review + nightly checkpoint. Output: each lead posts max 5 bullets; checkpoint confirms ERD done/not, flow done/not, repo status, deck inputs, rehearsal time. Hard stop for non-deck work.
- 9:30-10:30 PM - Deck v2 pass 1. Owner: deck owner. Input: ERD v1 + flow v1 + deduped classification + brand guide. Output: draft deck in the section 3.2 order; labeled placeholders where an input is missing. MVP: a draft with slides 1-3 and 6-10 complete and slides 4-5 as labeled placeholders if the ERD slipped.
- 10:30 PM - Deck owner posts the draft + a missing-input list. Stop. Tired diagrams defend badly; no midnight work.

### Saturday 2026-10-03 (presentation day)

- 8:00-9:00 AM - Fix block. Owners: ERD owner + damage-flow owner + G5 reviewer. Input: Friday comments only. Output: ERD v1.1 + flow v1.1. Rule: corrections only (bad cardinality, wrong stage name, missing linkage). MVP: corrections applied to the trim table and flow text only; no new drawing.
- 9:00-10:30 AM - Deck finalization. Owner: deck owner; verifier: Paulo. Output: finished deck + PDF export. Check before export: exactly one classification table; zero old stage labels; stage chain matches the flow doc; brand pass (palette, one family, tagline once, defense statement once); fused-content check (no "two apps / two databases / REST / HMAC / outbox" claims); entity counts match the merge log; repo and doc labels honest; section 6 questions in the appendix. MVP: freeze at 10:30 AM with placeholders labeled, never blank slides.
- 10:30-11:30 AM - Rehearsal. Owners: two speakers + deck clicker + timekeeper. Output: timed run at 10-12 minutes, Q&A drill on the three questions plus the backup, clicker/PDF handoff tested. MVP: one run + the Q&A drill; cut any slide that cannot be explained in 60 seconds.
- 11:30 AM-12:00 PM - Freeze and copies. Deck PDF to two devices + one USB; ERD and flow as standalone PNGs; speaker notes and the questions printed. Freeze means typo-only after this.
- 12:00-3:00 PM - Buffer and travel. No new work. Charge, copy, eat.
- 3:30 PM - Venue ready (assumption AS2: ready 60 minutes before the earliest possible block). Check: deck opens offline, PDF opens, PNGs open, repo opens (or the screenshot pack is in the deck).
- 4:30-9:00 PM - Class window. Deliver the deck; ask the section 6 questions on mic; write the answers down before leaving the room.

## 5. Group 5 coordination: module build under one app

Group 5 is no longer a separate app. Under D9 = B their material becomes Lintel Upkeep inside Lintel: one repo, one schema, one UI (`MASTER-PLAN.md:361`, `README.md:68-71`). For the sprint, ask them (through the G5 lead) for text, not slides:

- A1, by Fri 4:30 PM: correct damage workflow stage names. Confirm REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (`Joint-Concept:139`); the submitted deck mislabels stage 1 (`10-wp-ops-presentations.md:368`).
- A2, by Fri 4:30 PM: one deduped Damage Classification table, exactly the four rows Normal wear, Existing damage, Tenant-caused damage, Undetermined (`Joint-Concept:149-154`; defect `README.md:38-40`).
- A3, by Fri 4:30 PM: their 14 entities as a one-line-purpose list, with any two they would fold marked; feeds the single-schema ERD (no target count, `MASTER-PLAN.md:51`).
- A4, by Fri 4:30 PM: the pre-move-in damage walkthrough in the fused reading: where the move-in baseline lives (asset/space record keyed to the tenancy), compared at move-out, only the verified difference charged (D5 reading, `MASTER-PLAN.md:52`).
- A5, by the Saturday rehearsal at the latest: module-build handoff: name 1-2 members to own Lintel Upkeep paths in Phase 1 (schema, 02-data docs, flows) and their availability next week. Module names are locked (Option B, `brand-guide.md:65`); no A/B preference needed.
- Deadline rule: A1-A4 Friday 4:30 PM hard (`MASTER-PLAN.md:331`); after Friday 10:30 PM, corrections only; Saturday 9:00 AM content freeze. Do not task them with code, DDL, REST, or HMAC materials this sprint; those are superseded (`MASTER-PLAN.md:361`).

## 6. Questions for Engr. Oquindo (on mic, in this order)

Owner: Carl or the designated speaker. Write the answers down before leaving the room; the Sep 26 replay gap must not repeat (`MASTER-PLAN.md:22`).

- Q1 Single-software on record: "For the record: we are proceeding as one fused software, one application, one database, one user interface, with the Lintel Ledger (rental and billing) and Lintel Upkeep (property care) modules joined by real keys in a single schema. The combined ERD is the project schema. Is that the shape you want submitted?" Context: D9 = B and her approval per Carl (`MASTER-PLAN.md:361`, `DBMS/MEMORY.md:7`). Get the confirmation on record.
- Q2 Rubric and deadline: "What is the final submission date and which rubric applies: the IM Module 2 design-project weights (ER 20 / schema 15 / SQL 15 / documentation 10), the Module 8 use-case rubric, or a separate project rubric? What are the graded deliverables?" Context: nothing on file (`MASTER-PLAN.md:25, 53, 305`).
- Q3 Repo expectations: "Do you want access to the private repo, and if so, read-only at which milestone? Or is a PDF or walkthrough submission enough?" Context: OQ-E (`MASTER-PLAN.md:309`); invites stay gated on Carl (`MASTER-PLAN.md:271`).
- Backup if time remains: trim target and whether full trace on folded entities is accepted (OQ-C, `MASTER-PLAN.md:307`); and confirm the pre-move-in "contract" reading as the baseline object (OQ-B, `MASTER-PLAN.md:24, 306`).

## 7. Risks and contingencies

- C1 Group 5 content misses 4:30 PM (likely / medium). Contingency: flow MVP (section 4); no new content after 10:30 PM; Saturday corrections only.
- C2 ERD not done Friday night (likely / high). Contingency: ERD-MVP (trim table, no diagram); never show missing cardinalities.
- C3 Remote not created or push fails (medium / low). Contingency: screenshots + local walkthrough; say so honestly.
- C4 Deck freeze slips (medium / medium). Contingency: freeze 10:30 AM Saturday regardless; placeholders labeled; rehearsal is never cut for slides.
- C5 Member unavailability in midterms (likely / medium). Contingency: backups at the sync, parallel blocks, async updates; no single-owner critical path (`MASTER-PLAN.md:285`).
- C6 Venue failure: no network, no projector, wrong file (medium / high). Contingency: PDF + PNGs on two devices + one USB; repo screenshots inside the deck.
- C7 Stale branch-A content ships (medium / medium). Contingency: verifier greps the deck for "REST", "two app", "HMAC", "outbox" at the freeze; fixes or relabels; the fused facts win (`MASTER-PLAN.md:361`).
- C8 Lintel unfamiliarity or availability questions (medium / low). Contingency: defense statement once; if asked about domains or trademarks, say screening is pending (`brand-guide.md:69-70`); no over-literal imagery (`brand-guide.md:71`).
- C9 Rubric or deadline deferred by the prof (medium / medium). Contingency: Phase 1 proceeds on lowest-cost docs only; no build until the deadline is pinned (`14-phase0-runbook.md:183`).
- C10 OneDrive and git friction (medium / medium). Contingency: .gitattributes LF already in place; no build artifacts committed; retry once on EPERM, then report (`MASTER-PLAN.md:283`).

## 8. Day-of checklist and after

Carry: deck file + PDF (identical page counts), ERD PNG + merge-log page, flow PNG, repo link written down or screenshot pack, speaker notes, the section 6 questions printed, notebook plus pen, two charged devices + USB.

After the session (30 minutes, same evening): write down the answers to Q1-Q3 before anything else; post answers + files to the team channel; update `DBMS/MEMORY.md` and `DBMS/JOURNAL.md` and move the KANBAN cards `dbms-erd-merged`, `dbms-oct3-present`, `dbms-repo`, `dbms-brand-poll` to their true states (`KANBAN.html:588-601`). Next gate: Phase 1 documentation baseline toward scope and schema freeze G1 (`MASTER-PLAN.md:238-242`).

## Source index

- `MASTER-PLAN.md` = `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`: :13-18, :22-25, :34, :38-39, :49-55, :68, :197-199, :229-242, :267-271, :280-289, :299, :305-309, :331, :361-363.
- `14-phase0-runbook.md` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/14-phase0-runbook.md`: :23, :35, :46, :84, :150-166, :163-166, :178, :183.
- `10-wp-ops-presentations.md` = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/10-wp-ops-presentations.md`: :35-37, :338-340, :360-369, :379-381, :390-392, :474-478.
- `brand-guide.md` = `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md`: :3, :12, :14-19, :23-30, :36-41, :56-65, :67-71.
- `DBMS/MEMORY.md`: :7-9, :13, :21.
- `KANBAN.html`: :582-601.
- Repo observed state: `git log -2`, `git ls-files` count (29), `git status --short`, `git remote -v` at `DBMS/Project/04-Joint-Project`; `README.md:5, 49-56, 68-71, 138-149`; `AGENTS.md:8-11`; `.github/CODEOWNERS:31`; `docs/README.md:9-22`.
- `DBMS/Project/README.md`: :38-40.
- `Joint-Concept` = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`: :139, :149-154, :156-164, :184, :186-200.

(End of file)

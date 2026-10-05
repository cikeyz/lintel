# Phase 0 Runbook: Oct 3 Re-presentation Sprint

File: `14-phase0-runbook.md` in `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/`
Parent plan: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (Phase 0, section 6)
Status: DRAFT, written Fri 2026-10-02 midday. Nothing in this file is built yet.
Scope: the 1.5-day sprint from Friday afternoon to the Saturday Oct 3 class window.

## 0. Locked facts this runbook stands on

- Proposal submitted Fri 2026-09-18; presented in person Sat 2026-09-26; both halves accepted, merge allowed. Source: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:13-18`, `DBMS/Project/README.md:3`, `DBMS/MEMORY.md:21`, `KANBAN.html:582-584`.
- Oquindo's two asks from Sep 26: (1) trim/merge RENTRACK's 16 entities; (2) integrate pre-move-in damages into DORMCARE's contract/system. Source: `MASTER-PLAN.md:15-17`, `DBMS/Project/README.md:44`, `DBMS/MEMORY.md:24`, `KANBAN.html:588-590`.
- Re-presentation date: Sat 2026-10-03. Source: `MASTER-PLAN.md:18`, `DBMS/Project/README.md:3`, `DBMS/MEMORY.md:13`, `KANBAN.html:592-594`.
- Class window: Sat 4:30-6:00 PM and 6:00-9:00 PM. Source: `DBMS/MEMORY.md:13`, `DBMS/AGENTS.md` schedule lines. Which of the two blocks holds the presentation is not on file; treat as unknown (see Assumption A1).
- Teams: Group 4 (Alferez, Ortiz, Patanao, Paulo), Group 5 (Espina, Gonzaga, Jalandoni, Manglicmot). 8 people total. Source: `MASTER-PLAN.md:40`, `DBMS/Project/README.md:9-10`.
- RENTRACK planning record: 18 docs, `01-PRD` through `18-Merge-Readiness`, under `DBMS/Project/01-RENTRACK-Group4/`. Source: `DBMS/Project/README.md:17-34`, `DBMS/MEMORY.md:22`.
- DORMCARE record: one deck, 14 slides, MD verified against PDF. Source: `DBMS/Project/README.md:35`.
- Merge brief of record: `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (15 sections, PDF 8 pages). Source: `DBMS/Project/README.md:36`.
- Known defect in the submitted DORMCARE deck: slides 6 and 7 are identical Damage Classification tables; duplication is in the source, not a conversion error. Source: `DBMS/Project/README.md:38-40`, `MASTER-PLAN.md:34`.
- Damage workflow naming mismatch: DORMCARE deck first stage labeled differently from the joint concept's `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`. Source: `MASTER-PLAN.md:34`, `Joint-Concept:137-145`.
- Evidence gap: no transcript, recording, photo, or class note of Sep 26 exists in `DBMS/`. All feedback wording is Carl's recap logged 2026-10-01. Treat exact wording as approximate. Source: `MASTER-PLAN.md:22`.
- Ambiguity: "into DORMCARE's contract" has no Contract entity in any file from either group. Two readings: (a) rental contract/tenancy object, (b) merge/integration contract (REST events). Undecided. Source: `MASTER-PLAN.md:24`.
- No formal project spec or rubric on file. Syllabus states only Second Grading = class standing 70 percent + Project (Web Application) 30 percent. Source: `MASTER-PLAN.md:25`.
- Repo does not exist yet. Board card `dbms-repo` is still `open`. Source: `KANBAN.html:596-598`.
- Combined ERD card `dbms-erd-merged` is still `open`, due Oct 3. Source: `KANBAN.html:588-591`.
- Re-presentation card `dbms-oct3-present` is still `open`, due Oct 3. Source: `KANBAN.html:592-595`.
- Current focus per live state: Carl's approval of decisions D1-D8, then ERD v1 + merge log, damage-integration flow, repo skeleton, deck v2. Source: `DBMS/MEMORY.md:7-9`.
- No task split for this sprint has been given to the 8-person team. This is the gap this runbook fills.

## 1. Scheduling assumptions (marked; do not treat as facts)

- A1 (class slot): the presentation falls somewhere inside the Sat 4:30-9:00 PM window. Assumption: plan to be venue-ready by 3:30 PM and hold through 9:00 PM. If the slot is the early block, the morning buffer shrinks; if late block, there is extra polish time. Confirm the block in the Friday sync message.
- A2 (availability): this runbook assumes each of the 8 members can give roughly 3-4 hours Friday evening plus 3-4 hours Saturday morning/midday. This is not on file. If anyone is unavailable, apply the fallback staffing in section 7 (no single-owner critical path).
- A3 (tooling): assumes every editor has a GitHub account, draw.io or dbdiagram.io access for the ERD, and Google Slides or PowerPoint for the deck. If Group 5 uses a different deck tool, the deck owner converts; one deck file only.
- A4 (repo gate): assumes Carl approves repo creation Friday afternoon (decisions D1-D3, D7 in `MASTER-PLAN.md:48-50`). If approval slips to Saturday, the repo deliverable drops to its fallback (section 4, item 3).
- A5 (no new scope): assumes no new entities, no code, no DDL, no migrations are attempted this sprint. Phase 0 is paper and diagrams only. Source for this ceiling: `MASTER-PLAN.md:231` ("Only the presentable core is achievable. Do not overbuild.").
- A6 (midterm load): assumes members are in midterm season with limited deep-work hours. Source for the risk: `MASTER-PLAN.md:285` (RK6). The timeline below keeps every work block at 60-90 minutes with explicit stop points.

## 2. Roles for this sprint (who owns what)

Six roles, mapped to people. One person holds exactly one primary role at a time; backups named where the role is on the critical path.

- Group 4 lead: coordinates the 4 RENTRACK members (Alferez, Ortiz, Patanao, Paulo). Owns the entity-trim proposal and the merge-log first pass. Answers: which RENTRACK entities are cut, folded, or kept, and why.
- Group 5 lead: coordinates the 4 DORMCARE members (Espina, Gonzaga, Jalandoni, Manglicmot). Owns the DORMCARE-side inputs: deduped classification content, corrected workflow stage names, asset/condition entity list, and the damage-integration answers (section 6, questions Q1-Q4). No ERD v1 without this input.
- Carl (decision gate): approves D1-D8 defaults (`MASTER-PLAN.md:46-55`), approves repo creation and invites, sends or signs the team-sync message, asks Oquindo the four questions at the presentation. Nothing goes outward without his go. Source: `MASTER-PLAN.md:269`.
- ERD owner: draws the merged ERD draft (one diagram, one notation for Oct 3) and owns the merge-log table. Recommended: one Group 4 member with the RENTRACK data model open beside them. Reviewer: one Group 5 member checking every DORMCARE entity survived or was explicitly folded.
- Damage-flow owner: writes the one-page pre-move-in damage integration flow (D7 v1). Recommended: one Group 5 member (they own the damage workflow), reviewed by one Group 4 member (they own the tenancy/billing side).
- Deck owner: builds deck v2 (X1) from the ERD + flow once both exist. Single writer; everyone else sends content, not slides. Source for the single-writer rule: `MASTER-PLAN.md:267`.
- Repo owner: creates the repo and pushes foundation files once Carl approves. Works in parallel with ERD/flow; never blocks them. If Carl does the creation himself, repo owner becomes verifier (checks README renders, invites sent, board seeded).

Backup rule: ERD owner and deck owner each name a backup Friday evening. If either goes dark Saturday, the backup continues from the last committed file, not from chat history.

## 3. Hour-by-hour timeline (Fri afternoon through Sat class)

Times are in Asia/Manila. Every block names its owner, its input, and its concrete output file or message. Stop points are hard: an unfinished block ships its fallback (section 4), it does not eat the next block.

### Friday 2026-10-02

- 1:00-2:00 PM - Carl decision hour. Owner: Carl. Input: `MASTER-PLAN.md` sections 2 (D1-D8) and 6 (Phase 0). Output: written approval of D1-D5 defaults plus go/no-go on repo creation, or a one-line deferral per decision. Why first: sections 4-6 of this runbook cannot start without D1-D5. If Carl is unavailable this hour, shift everything after by the same delay and cut the 8:00-9:30 PM polish block first (never the ERD block).
- 2:00-3:00 PM - Team-sync message sent. Owner: Carl (agent drafts). Output: the message in section 6 sent to the 8-person channel. Must include: Oct 3 agenda, role assignments, the four Group 5 asks with a 9:00 PM Friday deadline, the Saturday rehearsal time, and the question of which Sat block holds the presentation. No work starts without this; an unassigned team produces eight drafts of the same slide.
- 3:00-4:30 PM - Group 5 input window, part 1. Owner: Group 5 lead. Output: (a) corrected damage workflow stage names (confirm `REPORTED` as stage 1 or state the DORMCARE deck's actual label), (b) the single deduped Damage Classification table to carry into deck v2, (c) list of DORMCARE's 14 entities with one-line purpose each (source: `MASTER-PLAN.md:39`), (d) answers or best guesses to the damage-integration questions Q1-Q4 in section 6. Sent as text or a one-page doc, not as slides.
- 3:00-4:30 PM (parallel) - Group 4 entity-trim proposal. Owner: Group 4 lead + ERD owner. Input: `01-RENTRACK-Group4/03-Data-Model.md` (16 entities), `01-RENTRACK-Group4/09-Data-Dictionary.md`, and the candidate list in `MASTER-PLAN.md:51` (infra out, Deposit/Settlement, Rental Rate, Utility Charge / Allocation Rule / Utility Allocation, Billing Cycle, Occupancy History, Property level). Output: a table with one row per candidate: keep/fold/cut, technique, requirement preserved. This is the merge-log first pass (standard: `MASTER-PLAN.md:199`). No drawing yet; decisions before diagrams.
- 4:30-5:00 PM - Trim + DORMCARE join check. Owners: Group 4 lead + Group 5 lead (15-30 min call or chat thread). Output: agreed entity count (before/after number) and the folded-entity list both sides accept. If they disagree, both readings go into the merge log as open items and the ERD owner draws the Group 4 proposal with the dispute flagged; do not stall the drawing block.
- 5:00-7:00 PM - ERD v1 drawing block. Owner: ERD owner. Input: the agreed trim table + Group 5 entity list. Output: one rendered diagram (single notation; Chen conceptual recommended for class, per `MASTER-PLAN.md:197`) plus its source file (DBML or draw.io) committed or shared where both leads can see it. Scope cap: entities + PKs + FKs + cardinalities only. No attributes beyond keys, no SQL, no second notation. A second notation is a Phase 1 job (`MASTER-PLAN.md:94`).
- 5:00-7:00 PM (parallel) - Damage-integration flow v1. Owner: damage-flow owner. Input: joint concept sections 6.2-6.4 and 7.1 (`Joint-Concept:135-200`), Group 5 answers. Output: one-page flow doc (D7 v1): move-in baseline capture, tenancy linkage, move-out comparison, verified-charge path, restriction/clearance states with the fixed stage names. Max one diagram (sequence or swimlane) + 10-15 numbered steps. If Group 5 answers are late, use the recommended reading in `MASTER-PLAN.md:52` (baseline owned by DORMCARE, linked to tenancy) and mark it as a proposal to confirm.
- 5:00-6:00 PM (parallel) - Repo creation. Owner: repo owner (on Carl's go only). Input: D1-D3, D7 decisions. Output: private repo + foundation files R1-R3 (`MASTER-PLAN.md:66-69`): README, LICENSE, CONTRIBUTING, .gitignore, .gitattributes, .env.example, PR/issue templates, CODEOWNERS, labels, board. If the go comes late, this block slides to Saturday morning and the presentation uses the repo fallback.
- 7:00-8:00 PM - Dinner + async review. Owners: both leads. Output: each lead posts max five bullet comments on the other's draft (ERD vs flow) in the shared channel. No redesign calls at night; comments only.
- 8:00-9:30 PM - Deck v2 assembly, pass 1. Owner: deck owner. Input: ERD v1 render + flow v1 + Group 5 deduped classification table. Output: draft deck with the section order in section 5 (talk track). Slide cap: 10-12 slides. Anything missing becomes a labeled placeholder (e.g., "ERD render lands Sat AM"), never a blank slide.
- 9:00 PM - Group 5 input deadline (hard). Anything arriving after this goes into Saturday polish only if it is a correction; no new content after 9:00 PM Friday.
- 9:30-10:00 PM - Nightly checkpoint. Owner: Carl or Group 4 lead. Output: one short post stating (a) ERD done/not, (b) flow done/not, (c) repo live/not, (d) deck draft link, (e) Saturday rehearsal time. Then stop. No midnight work; tired diagrams defend badly.

### Saturday 2026-10-03 (presentation day)

- 8:00-9:30 AM - Fix block. Owners: ERD owner + damage-flow owner. Input: Friday night comments only. Output: ERD v1.1 + flow v1.1. Rule: corrections only (wrong cardinality, wrong stage name, missing linkage). No new entities, no second diagram, no new flow branches.
- 9:30-11:00 AM - Deck v2 finalization. Owner: deck owner. Output: finished deck + exported PDF backup. Checklist: slides 6/7 deduped, workflow stage names match the flow doc, entity before/after count on one slide, repo link or QR on the closing slide, appendix with the four questions for Oquindo. PDF export exists before rehearsal starts (venue network is a known risk, `MASTER-PLAN.md:287` RK8).
- 11:00 AM-12:00 PM - Rehearsal. Owners: two speakers max (one per group recommended) + deck owner on clicks. Output: timed run (target 10-12 minutes + Q&A), speaker notes printed or on phone, clicker/PDF handoff tested. Cut any slide that cannot be explained in 60 seconds.
- 12:00-3:00 PM - Buffer + travel. No new work. Charge laptops, copy the PDF to two devices + one USB, screenshot the ERD and flow as standalone PNGs (if the deck file fails, the talk continues from images). Eat.
- 3:30 PM - Venue ready. Assumption A1: ready 60 minutes before the earliest possible block. Output check: deck opens offline, PDF backup opens, ERD PNG opens, repo loads on mobile data (or the repo-fallback printout is in hand).
- 4:30-9:00 PM - Class window. Deliverables carried: section 4. Talk track: section 5. Questions for Oquindo: section 5, asked on mic, answers written down before leaving the room.

## 4. Deliverable set for the presentation (with minimum-viable fallback each)

Four items. Each names what "ready" means, what to show, and the fallback if it is not ready. Fallbacks are pre-committed; choosing a fallback at the venue is not failure, it is the plan working.

- 1. Optimized ERD draft (merged RENTRACK + DORMCARE). Ready means: one rendered diagram (single notation), before/after entity counts, merge-log table with one row per fold/cut (columns per `MASTER-PLAN.md:199`), infra tables explicitly excluded from the graded diagram but noted as present in DDL later. Show: the diagram on one slide + the top 4-6 folds on the next. Fallback (ERD-MVP): a one-page entity list (before/after table) + the 4-6 proposed folds with reasons, no diagram. A credible trim table with requirement traces beats an unreadable rushed diagram. Never show a diagram with missing cardinalities; show the table instead.
- 2. Damage-integration flow (D7 v1). Ready means: one-page doc with the move-in baseline, tenancy linkage, move-out comparison, verified-charge path, and restriction/clearance states, using one fixed set of stage names end to end. Source sections: `Joint-Concept:156-164` (move-in/move-out records), `Joint-Concept:186-200` (integration examples). Show: one flow diagram + 5 numbered steps on a single slide. Fallback (FLOW-MVP): the 10-step move-out + restriction sequence already in the joint concept (`Joint-Concept:186-200`) on one slide, labeled "current baseline; pre-move-in linkage proposed," plus a verbal walkthrough of where the baseline attaches. Do not invent stage names under pressure; keep the joint concept's `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED`.
- 3. Live repo or repo walkthrough (R1-R3). Ready means: private repo exists, README renders, foundation files pushed, board seeded (verification per `MASTER-PLAN.md:295`). Show: repo URL/QR + README screenshot, 30 seconds max. Fallback (REPO-MVP), in order: (a) 3-5 screenshots of the repo (README, file tree, board) on one slide; (b) if the repo was not created, a one-slide folder-tree mock of the planned structure (`MASTER-PLAN.md:163-184`) labeled "structure frozen; repo created right after approval." Never live-create a repo or push code during the presentation.
- 4. Documentation baseline (honest plan, not fake completeness). Ready means: one slide listing what exists (18 RENTRACK docs, DORMCARE deck, joint concept), what is v1 after this sprint (ERD + flow), and what lands in Phase 1 (charter, PRD/SRS-lite, WBS, RACI, dictionary, normalization, contracts, per `MASTER-PLAN.md:240-242`). Q1/P1 as v0.5 skeleton counts as shown work if labeled as such. Fallback (DOC-MVP): the same slide with Phase 1 dates marked "pending deadline confirmation" (OQ-A). Never present a skeleton as finished; Oquindo already sees student decks weekly and an honest plan defends better than a padded one.

What not to bring: no DDL, no migrations, no code scaffold, no second ERD notation, no live demo, no Neon/local database. All of that is Phase 2+ (`MASTER-PLAN.md:244-251`). Bringing half-built code to a design-feedback presentation invites critique of the wrong artifact.

## 5. Dependency order (what must exist before the deck can be built)

Strict order. The deck is last. Anyone proposing to "start slides now" before items 1-2 exist is volunteering to rebuild them Saturday.

- Step 1 - Decisions D1-D5 locked (Carl + team). Source: `MASTER-PLAN.md:46-55`. Without D4 (which folds) and D5 (which contract reading), the ERD and flow have no basis. Output: one-line ruling per decision.
- Step 2a - Entity-trim table (Group 4 lead). Source docs: `01-RENTRACK-Group4/03-Data-Model.md`, `09-Data-Dictionary.md`. Without this, the ERD owner is guessing.
- Step 2b - DORMCARE inputs (Group 5 lead). Source: `02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md` + section 6 asks. Without this, the flow owner is guessing and the deck carries the duplicated slide 6/7 forward.
- Step 3a - ERD v1 render (ERD owner). Depends on 2a + 2b.
- Step 3b - Damage flow v1 (damage-flow owner). Depends on 2b + joint concept sections 6-7. Independent of 3a; the two run in parallel Friday 5:00-7:00 PM.
- Step 3c - Repo live (repo owner). Depends only on Carl's go. Independent of 3a/3b; never blocks the deck. The deck needs only the repo URL, which can be pasted in Saturday morning.
- Step 4 - Deck v2 assembly (deck owner). Depends on 3a + 3b (+ 3c URL if available). Friday 8:00 PM pass 1, Saturday 9:30 AM final.
- Step 5 - Rehearsal + PDF export. Depends on 4. No step 5 without a frozen deck; freeze means no more edits except typo fixes.

Diagram of the chain (read as must-finish-before):

- D1-D5 decisions -> trim table + Group 5 inputs -> ERD v1 + flow v1 -> deck v2 -> rehearsal -> present.
- Repo creation runs alongside, joining only at the deck's closing slide.

## 6. Team-sync message (send Friday 2:00-3:00 PM)

Owner: Carl sends (agent drafts). Channel: the existing 8-person group chat. Copy-paste body below; bracketed parts are filled before sending. Plain text, no attachments except the master-plan link.

---

Subject/body:

Team (Groups 4 + 5), Oct 3 sprint plan.

We present the merged RENTRACK + DORMCARE tomorrow Sat Oct 3 in the DBMS class window (4:30-6:00 PM / 6:00-9:00 PM). [CONFIRM: which block holds our slot, reply here.]

Goal tomorrow: show (1) the trimmed combined ERD story, (2) the pre-move-in damage integration flow, (3) the repo, (4) the doc plan. No code, no DDL, no demo. Paper and diagrams only.

Roles:
- Group 4 lead [NAME]: entity-trim table, due today 4:30 PM.
- Group 5 lead [NAME]: DORMCARE inputs below, due today 9:00 PM hard.
- ERD owner [NAME], backup [NAME]: merged ERD v1, due today 7:00 PM.
- Damage-flow owner [NAME]: one-page flow, due today 7:00 PM.
- Deck owner [NAME], backup [NAME]: deck v2, pass 1 tonight, final Sat 11:00 AM.
- Repo owner [NAME]: repo + foundation files on Carl's go.
- Speakers: [NAME Group 4] + [NAME Group 5]. Rehearsal Sat 11:00 AM [VENUE/LINK].

Group 5, please reply in this thread by 9:00 PM today with:
Q1. Correct damage workflow stage names. Our joint concept says REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (Joint-Concept section 6.2). Your deck's first stage is labeled differently. Which label do we show tomorrow?
Q2. One deduped Damage Classification table (slides 6/7 are identical in the submitted deck; we will show one). Paste the canonical 4 rows: Normal Wear, Existing Damage, Tenant-Caused, Undetermined.
Q3. Your 14 entities as a one-line-purpose list (Property Reference through Repair History). Mark any two entities you think could fold together.
Q4. Pre-move-in damage: for one past tenant, walk us through where the move-in baseline lives. Is it a Condition Record tied to the tenancy at move-in, compared at move-out, with only the verified difference sent back as a charge? One paragraph is enough.

Group 4, same deadline for the trim table: one row per RENTRACK candidate (Deposit/Settlement, Rental Rate, Utility Charge / Allocation Rule / Utility Allocation, Billing Cycle, Occupancy History, Property), keep/fold/cut + one-line reason.

Saturday: fixes 8:00-9:30 AM, deck freeze 11:00 AM, rehearsal 11:00 AM, venue-ready 3:30 PM. Nightly checkpoint tonight 9:30 PM, then stop.

---

Why these four Group 5 asks: Q1 fixes the known stage-naming mismatch (`MASTER-PLAN.md:34`); Q2 removes the known slide 6/7 duplication (`README.md:40`); Q3 gives the ERD owner the DORMCARE half they cannot reconstruct from the RENTRACK docs alone; Q4 forces the D5 interpretation (`MASTER-PLAN.md:52`) into a concrete example before the flow is drawn.

## 7. Presentation talk track (10-12 minutes + Q&A)

Slide budget: 10-12 slides. Two speakers (one per group) is the recommended split; it demonstrates the merge is real. Deck owner runs clicks and does not speak.

- Slide 1 - Title (30 sec, Group 4 speaker). Merged ecosystem title, both group names + all 8 members, date. One line: two apps, two databases, REST only (source: `Joint-Concept:182-185`).
- Slide 2 - Problem in one breath (60 sec). Shared condo units with mixed arrangements (solo, shared studio, private/shared rooms, bed spaces) make occupancy, billing shares, and condition hard to track manually. Source: `Joint-Concept:17-20`, `Joint-Concept:284-286`.
- Slide 3 - Two-system answer (60 sec, Group 5 speaker). RENTRACK = occupancy + billing + statements; DORMCARE = condition + damage + maintenance + verified charges. Table from `Joint-Concept:23-27`.
- Slide 4 - Oquindo ask 1: entity trim (2 min, Group 4 speaker). Show before/after counts + the top 4-6 folds from the merge log. Each fold: from -> to, technique, requirement preserved (columns per `MASTER-PLAN.md:199`). Explicit line: infra tables (sessions, audit_log, outbox, inbox, app_user) excluded from the graded ERD, present in DDL later (source: `MASTER-PLAN.md:38`). Close with: "Every cut traces to a requirement; no merge justified only by the count."
- Slide 5 - ERD v1 (90 sec). The diagram. Walk 3 relationships that matter: tenancy-to-space, charge-to-allocation, tenancy-to-baseline. State cardinality and participation aloud (the prof grades this). If on the ERD-MVP fallback, walk the trim table instead and say so.
- Slide 6 - Oquindo ask 2: pre-move-in damage integration (2 min, Group 5 speaker). The flow diagram. Script: "At move-in, DORMCARE captures the condition baseline on the asset/space, linked to the tenancy. At move-out, RENTRACK requests inspection, DORMCARE compares current vs baseline, the landlord verifies, and only the verified difference returns as a charge. Pre-existing damage never becomes a tenant charge." Sources: `Joint-Concept:156-164`, `Joint-Concept:186-193`, classification table `Joint-Concept:149-154`.
- Slide 7 - Worked micro-example (60 sec). Unit 1205: 6 occupants, common electricity 3000 split 500 each, room AC charges per room (source: `Joint-Concept:100-108`), statement total 5550 (source: `Joint-Concept:112-120`). Then one damage line: "Bedroom 2 AC scratched at move-in (Existing Damage, baseline photo) vs cracked at move-out (Tenant-Caused, verified PHP X) -> charge flows to that tenant's final statement." Numbers from the concept doc; the PHP X is the verified amount, stated as example.
- Slide 8 - Restriction/clearance loop (45 sec). Serious unresolved issue -> restriction -> space blocked from new occupancy -> repair -> clearance -> space available. Source: `Joint-Concept:194-200`.
- Slide 9 - Repo + doc baseline (45 sec, Group 4 speaker). Repo link/QR (or fallback), then the honest plan: what exists, what is v1 after tonight, what lands in Phase 1 after the deadline is confirmed. Standard: `MASTER-PLAN.md:238-242`.
- Slide 10 - Asks for Oquindo (60 sec). Read the four questions below verbatim, write answers down before leaving. Thank both groups by name. Stop on time.

Questions to ask Oquindo (on mic, in this order; owner: Carl or the designated speaker):

- Q-O1 (deadline): "What is the final submission date and what are the graded deliverables?" Context: no formal spec or rubric is on file; syllabus gives only the 70/30 split (`MASTER-PLAN.md:25`; open question OQ-A, `MASTER-PLAN.md:305`).
- Q-O2 (rubric): "Which rubric applies: IM Module 8 use-case rubric (Identification 40 / Explanation 30 / Application 30), Module 2 design-project weights (ER 20 / schema 15 / SQL 15 / documentation 10), or a separate project rubric?" Context: both rubrics are named in `MASTER-PLAN.md:25,52`.
- Q-O3 (contract meaning): "By 'pre-move-in damages into DORMCARE's contract,' do you mean the rental contract/tenancy baseline object, or the REST integration contract between the two systems? We modeled it as [state what was shown]; correct us if that is wrong." Context: ambiguity logged at `MASTER-PLAN.md:24` and OQ-B (`MASTER-PLAN.md:306`).
- Q-O4 (repo expectations): "Do you want repo access, and if so, read-only at which milestone? Or is a PDF/walkthrough submission enough?" Context: OQ-E (`MASTER-PLAN.md:309`); invites are gated on Carl (`MASTER-PLAN.md:55,269`).

Backup question if time remains: "What is the target entity count after the trim, and are folded entities with full trace acceptable, or do you want fewer base tables?" (OQ-C, `MASTER-PLAN.md:307`.)

## 8. Risks and contingencies (brutally realistic)

What 1.5 days can produce: one readable ERD draft, one one-page flow, one 10-slide deck, one repo skeleton, and four answered questions. What it cannot produce: a defensible final schema, DDL that applies cleanly, working code, a live demo, a full normalization doc, or a frozen contract. Anything promising the second list by Saturday is fiction.

- R1 - ERD not done by Fri 7:00 PM. Probability high; impact high. Contingency: ERD-MVP fallback (section 4, item 1). The trim table presents alone. Do not extend drawing past 9:30 PM; a late diagram is worse than an honest table. Source risk: RK1 (`MASTER-PLAN.md:280`).
- R2 - Group 5 inputs late or missing. Probability medium; impact high. Contingency: flow owner builds from the joint concept's 10-step sequence (`Joint-Concept:186-200`) + the recommended D5 reading (`MASTER-PLAN.md:52`), every assumption labeled on the slide. Deck owner does not chase replies after 9:00 PM Friday. Source risks: RK9, RK2 (`MASTER-PLAN.md:282,289`).
- R3 - Wrong guess on "contract" meaning or trim target. Probability medium; impact high. Contingency: present the chosen reading explicitly and ask Q-O3/Q-backup on mic; keep the merge log's alternative reading as an open row so Saturday's correction is a one-row edit, not a redraw. Source risk: RK2 (`MASTER-PLAN.md:281`).
- R4 - Deck assembly slips past Sat 11:00 AM. Probability medium; impact medium. Contingency: freeze at 11:00 AM regardless; missing pieces become labeled placeholders or fallbacks. Rehearsal is never cut to finish slides; an unrehearsed deck fails louder than an incomplete one.
- R5 - Repo not created (approval delay, access issue, OneDrive/git friction). Probability medium; impact low for Oct 3. Contingency: REPO-MVP fallback (screenshots or planned tree). The repo is the least grade-relevant of the four items for a design-feedback presentation. Source risks: RK4, RK5 (`MASTER-PLAN.md:283-284`).
- R6 - Member unavailability (midterms, family, connectivity). Probability high; impact medium. Contingency: backup owners (section 2) + ownership pairs; async text updates, no mandatory calls except the 4:30 PM join check; the timeline's parallel blocks mean any one absence costs at most one deliverable's polish, never the whole sprint. Source risk: RK6 (`MASTER-PLAN.md:285`).
- R7 - Venue failure (no network, no projector, wrong file version). Probability medium; impact high. Contingency: PDF export + ERD/flow PNGs on two devices + one USB; repo screenshots inside the deck so the talk survives with zero connectivity. Source risk: RK8 (`MASTER-PLAN.md:287`).
- R8 - Scope creep Friday night (new entities, live demo ideas, second notation). Probability medium; impact medium. Contingency: change-log rule, "nothing enters scope without a swap" (`MASTER-PLAN.md:79`); MoSCoW Must ceiling 60 percent (`MASTER-PLAN.md:55`). Park every new idea on one parking-lot slide or list; do not build it. Source risk: RK7 (`MASTER-PLAN.md:286`).
- R9 - Slide 6/7 duplication or stage-name mismatch ships again. Probability low if Q1/Q2 are answered; impact medium (signals the team did not listen). Contingency: deck owner checks both against the flow doc at Sat 9:30 AM freeze; if Group 5 answers never came, use the joint concept's wording and say so on the slide. Source: `README.md:38-40`.
- R10 - Rubric/deadline still unknown after Oct 3 (Oquindo defers). Probability low-medium; impact medium. Contingency: Phase 1 proceeds on the master-plan calendar anchors (doc freeze week of Oct 5, data build week of Oct 12, per `MASTER-PLAN.md:238-247`) with the lowest-cost items first (charter, WBS, dictionary), and no build starts until the deadline is pinned. Source risk: RK10 (`MASTER-PLAN.md:289`).

## 9. Saturday packing checklist (verify before leaving)

- Deck file + PDF export (identical page counts; open both).
- ERD render as standalone PNG + merge-log table as one page (fallback-ready).
- Flow doc as standalone PNG or one-page print.
- Repo URL written down (or fallback screenshots inside the deck).
- Speaker notes (who says which slide; the four Oquindo questions printed).
- Two charged laptops or one laptop + one phone with the PDF; one USB stick.
- Notebook + pen for Oquindo's answers (deadline, rubric, contract meaning, repo access). Answers go into `DBMS/MEMORY.md` and `JOURNAL.md` the same evening per the workspace write path.

## 10. After the presentation (Sat evening, 30 minutes)

- Write down Oquindo's answers to Q-O1 through Q-O4 before anything else. Memory of verbal feedback decays within hours; the Sep 26 gap (no transcript, `MASTER-PLAN.md:22`) must not repeat.
- Post the answers + the presented files to the team channel.
- Update in the same turn per workspace rules: `DBMS/MEMORY.md` resume point, `DBMS/JOURNAL.md` one line (`2026-10-03 | DBMS | re-presentation held | outcome + answers | path`), `KANBAN.html` cards `dbms-erd-merged`, `dbms-oct3-present`, `dbms-repo` to their true states.
- Next gate: Phase 1 documentation baseline toward scope + schema freeze G1 (`MASTER-PLAN.md:238-242`). No build until G1.

## Source index (workspace facts cited)

- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:13-18` - Sep 18 submit, Sep 26 accept, Oct 3 re-presentation.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:22-25` - evidence gaps, ambiguity, no rubric.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:30-34` - locked stack, integration model, must-survive lists, known defects.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:38-40` - scale facts (16 + 14 entities), 8 members.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:46-55` - D1-D8 decisions.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:66-69, 94, 139` - R1-R3, D1/X1 deliverables.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:163-184, 197-199` - repo tree, ERD + merge-log standard.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:229-236` - Phase 0 sprint contents.
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:238-251, 267-269, 280-289, 305-309` - later phases, operating model, risks, open questions.
- `DBMS/Project/README.md:3, 9-11, 17-36, 38-46` - status, teams, 18 docs, DORMCARE deck, joint concept, defects, next steps.
- `DBMS/MEMORY.md:7-9, 13, 21-24` - last session, class dates, proposal + planning + merged-project state.
- `KANBAN.html:582-598` - proposal closed, plan in progress, ERD/oct3/repo cards open with Oct 3 dues.
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:17-27, 100-108, 112-120, 135-164, 182-200` - problem, two-system table, billing example, damage workflow + classification + move-in/out, integration sequences.

(End of file)

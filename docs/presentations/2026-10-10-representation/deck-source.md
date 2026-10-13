# Lintel - October 10 Re-presentation Deck Source

Current status (2026-10-13): the showing does not take place due to a schedule conflict. This is the prepared draft content, not delivery or professor-answer evidence. Refresh schema/statement/repository claims from the live v0.2 baseline before reusing the deck. Continuation is recorded in docs/00-pm/minutes/2026-10-13-continuation.md.

Status: DRAFT for team assembly on 2026-10-10 (rescheduled from Oct 3).
Owner: deck owner (Carl + one Group 5 member; single writer rule).
Plan of record: `docs/reference/planning-snapshot/consolidation/C10-phase0.md` section 3.2: 10 slides (cap 12), two speakers, 10-12 minutes plus Q&A.

How to use this file: each slide carries the title, the exact on-slide text (short), speaker notes (say aloud), and the talk track (who says what; names final at rehearsal). Keep slide 10 last. One deck file only. Nothing here is a live demo: this sprint is paper and diagrams (no code, DDL, or migrations).

Assembler notes:
- On-slide text blocks are copy-paste exact. Do not add claims to them; everything spoken is in the notes.
- Every number and name below is traceable. Sources are listed at the end.
- Old product names (RENTRACK, DORMCARE) appear on slide 1's "formerly" line only; speaker notes and Q&A may cite them as historical source names, but no other on-slide text carries them.

## Known open items from review (demo-fix wave; unresolved here on purpose)

The A1-12 demo-path review (2026-10-03) flags the demo charge set. Two findings stay open in this deck pass and close in the planning files, not here:

- Charge identity and amount (A1-12 F-03): C05 F14.4 still carries a TEN-1205-03 / 75000c / EV-STUB-01 sample while the seeds, C02, and this deck use TEN-1205-01 / 1500.00 with the 4000/1500/2500 settlement. One demo charge must be frozen before seed authoring.
- Final-bill creator (A1-12 F-02): no fused workflow or requirement step yet says who creates the kind=final bill the move-out example depends on.

If either comes up live, answer as an open review item, not a settled behavior. The full demo-path finding set (F-01..F-05) is registered in `docs/reference/planning-snapshot/consolidation/C07-fix-register.md` Group 12.

---

## Brand application block (apply to every slide)

Palette (from `docs/06-brand/brand-guide.md`):

| Role | Name | Hex | Use |
|---|---|---|---|
| Primary | Deep slate blue | #2F4156 | Headers, titles, navigation, wordmark, structural chrome |
| Accent | Terracotta | #C2603F | Highlights, key actions, the beam element in the wordmark treatment |
| Background | Off-white plaster | #F6F3EE | Page and card backgrounds |
| Secondary | Warm concrete gray | #C8C3BA | Borders, dividers, secondary surfaces |

- Status colors only if a status is shown: success #6B8F71 (paid, available, cleared), warning #D9A441 (overdue, restricted, needs review). They are not decoration.
- The slate and terracotta split is the guide's adopted logo direction: slate for structure, terracotta for the beam highlight.

Typography:
- One family only: Manrope (first choice), or DM Sans, or Work Sans. Never mix families.
- Use clear tabular figures for every billing number, table, and statement line so digits align.
- Wordmark: sturdy sans-serif, lowercase or sentence case ("lintel"). No decorative or futuristic type.

Brand assets and rules:
- No logo file exists yet. Use a wordmark-type treatment only: text plus an optional abstract beam accent (a horizontal bar resting on two short vertical posts). Keep door and beam imagery subtle and abstract; no literal house or doorway image, no gradients, no glow.
- Tagline: "Holds the whole place up." Used once, on the title slide only. No other tagline appears in the deck.
- Defense statement: used once, spoken when explaining the name on slide 3 (printed below in that slide's notes). If the team also puts it on the slide, it must not appear anywhere else. Exact text: "A lintel is the beam above a doorway that quietly carries the load. Our system does the same for shared units: it carries the occupancy, billing, and condition records so landlords don't have to hold it all in their heads."
- Module display names are locked: Lintel Ledger (rental and billing) and Lintel Upkeep (property care). Code paths and table names stay generic and unbranded.
- Language: ASCII only, plain hyphens, no em dashes anywhere in the deck or its notes.

---

## Slide 1 - Title

On-slide text:

```text
Lintel
Holds the whole place up.

formerly RENTRACK + DORMCARE

CMPE 401 - Database Management Systems | BSCpE 4-6 | October 10, 2026

ALFEREZ, Rey Lawrence P. | ORTIZ, Carl Kristian R. | PATANAO, Xian Zheniel Asha R. | PAULO, Alfonso Leon A.
ESPINA, Ma. Kristina M. | GONZAGA, Vince Harvey P. | JALANDONI, Mark I. | MANGLICMOT, Leonard D.
```

Speaker notes:
- Open with the product, not the process: "This is Lintel: one system for shared-condominium rental, billing, and property care."
- Read the names line quickly; the panel knows the group split.
- The "formerly" line is where the deck names them on the slide; after that they are historical sources, cited in notes and Q&A only. Say it once: "RENTRACK and DORMCARE are the two earlier proposals; this is the fused product."
- Tagline appears here only. Do not repeat it in speech beyond reading it once.

Talk track: SP1 opens (30 seconds).

---

## Slide 2 - Since September 26

On-slide text:

```text
Since September 26

- Both proposals accepted; the merge was approved
- Direction locked: one fused software, one database, one user interface
- Today: the fused schema story, the fixed property care content, the repository, the document baseline
- Three questions for the professor at the end
```

Speaker notes:
- Recap in one breath: the two proposals were presented on September 26, both halves were accepted, and the merge was allowed.
- State the direction change plainly: the earlier joint concept described two systems joined by a REST boundary; that model is now an input, not the target. The current direction is the fused single-software shape.
- Do not re-litigate the old plan. One sentence, then move to what today shows.
- The three questions at the end are the only asks of the session.

Talk track: SP1 (45 seconds).

---

## Slide 3 - What Lintel Is

On-slide text:

```text
What Lintel Is

- One application, one PostgreSQL database, one user interface
- Two internal modules in one schema:
  Lintel Ledger (rental and billing) | Lintel Upkeep (property care)
- Joined by real foreign keys; one transaction can span both sides
- The combined ERD is the project schema
```

Speaker notes:
- The sentence that matters: "One schema is THE schema." There is no shared-database fence, no second database, and no wire between the modules.
- Name the modules once: Lintel Ledger owns rental and billing truth (tenancies, occupancy, bills, payments). Lintel Upkeep owns condition truth (assets, inspections, damage, repairs, maintenance). Both live inside the one database; the boundary is ownership and code, not transport.
- Defense statement (say once, verbatim): "A lintel is the beam above a doorway that quietly carries the load. Our system does the same for shared units: it carries the occupancy, billing, and condition records so landlords don't have to hold it all in their heads."
- If asked how the modules talk, the answer is already on the slide: shared schema, real foreign keys, one database.

Talk track: SP2 (75 seconds).

---

## Slide 4 - Entity Optimization: Every Candidate Evaluated

On-slide text:

```text
Entity Optimization: Every Candidate Evaluated

- Ask: trim the rental proposal's 16 entities; integrate pre-move-in damage
- Method: one merge-log row per candidate (20 rows, every row decided)
- Result: 30 named source entities -> 25 domain tables, counts script-derived
- 5 care-side entities absorbed without adding a table; column-level trims along the way
- Every rental-side cut was rejected because it broke a must-survive mechanism
- No target count was given; the process is the requirement
```

Speaker notes:
- The ask: trim the 16-entity RENTRACK model (the professor's instruction), with no target number given. The process is the requirement.
- The method: every candidate got a merge-log row with from -> to, technique, reason, requirements preserved, keys and cardinalities preserved, risks, and a decided status. There are 20 rows (V3-01 to V3-20); none is left undecided.
- Highlights, two or three rows only:
  - Property Reference folded into the one property table (same building registry, no duplicate mirror).
  - Damage Classification demoted to a 4-value CHECK column on damage_report (closed value set; no join needed).
  - BillingCycle -> Bill was rejected: it would have removed the lock row and the idempotency legs that keep double billing runs at zero duplicates.
- The result: 30 named source entities (16 RENTRACK + 14 DORMCARE) become 25 domain tables; the count is produced by a script that reads the schema source, never eyeballed. Five care-side entities are absorbed without a table; the deeper trim rides the column-level pass.
- Say plainly: the RENTRACK side keeps its billing machinery because every cut broke a proven mechanism (exclusion constraint, idempotency, allocation zero-variance). The trim is honored on the care side plus column-level removals.
- Do not claim a target number was met. Say: no target was given, and every candidate is on the record.

Talk track: SP1 (75 seconds).

---

## Slide 5 - One Schema: The Combined ERD

On-slide text:

```text
One Schema: The Combined ERD

One diagram, one notation (Chen conceptual). Cardinality and participation said out loud.

- Tenancy -> exactly one of RentalUnit | Room | BedSpace (mandatory one-level reference)
- UtilityCharge 1:N UtilityAllocation; every share belongs to one tenancy; the charge total equals the in-transaction sum of shares
- Tenancy 1:N ConditionRecord; the move-in inspection rows form the baseline set

Infra tables (users, sessions, audit, outbox) sit in the DDL, outside the graded diagram.
```

Speaker notes:
- One diagram only, one notation only. The artifact carries a title, date, legend, and its source file link.
- Walk the three relationships and say cardinality and participation aloud every time:
  1. Tenancy to space: each tenancy points at exactly one space level, Unit, Room, or BedSpace, and that reference is mandatory. Whole-unit stays use the unit reference; a solo studio uses a single Room row. One space can hold many tenancies over time, one at a time per stay window.
  2. Charge to allocation: one utility charge has one or more allocation shares; each share belongs to exactly one charge and one tenancy. The stored charge total is checked against the sum of shares in the same transaction, so a mismatch rolls the whole run back.
  3. Tenancy to condition baseline: each condition record belongs to one asset and one tenancy; the move-in inspection rows for a tenancy are its baseline set. A tenancy has one move-in and one move-out inspection; inspections carry many condition rows.
- Point at the diagram, not at words: this is where the two modules literally meet, shared keys in one schema.
- Infra tables are named only if asked; they are in the DDL but excluded from the conceptual diagram.

Talk track: SP1 walks relationships 1 and 2; SP2 confirms relationship 3 (care side) (120 seconds).

---

## Slide 6 - Property Care Content, Fixed

On-slide text:

```text
Property Care Content, Fixed

One Damage Classification table, four rows:
Normal wear | Existing damage | Tenant-caused damage | Undetermined

One stage chain:
REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED

Only Tenant-caused damage can reach a statement.
```

Speaker notes:
- Fix the two known defects from the first deck, out loud: the duplicate classification tables are gone (exactly one table, four rows), and the workflow starts at REPORTED, not a system-name label.
- One line per classification: Normal wear is expected use; Existing damage predates the tenancy and must point at the move-in baseline record; Tenant-caused damage is verified against that baseline; Undetermined is the honest fallback when no baseline proves either way.
- Only tenant-caused, verified damage becomes a charge. Existing damage never charges the tenant.
- The verifier will check: one classification table in the whole deck, zero old stage labels, stage chain matching the flow document.

Talk track: SP2 (60 seconds).

---

## Slide 7 - Pre-Move-In Damage Flow

On-slide text:

```text
Pre-Move-In Damage Flow

1. Tenancy starts in Lintel Ledger; baseline state is pending until a baseline exists
2. Lintel Upkeep opens the move-in inspection (real key to the tenancy)
3. Checklist writes condition records per asset: tenancy + asset + inspection (the baseline)
4. Photos optional on the record
5. At move-out, Lintel Ledger closes the tenancy and requests inspection
6. Lintel Upkeep compares current vs baseline
7. Defect found -> Damage Report, stage REPORTED
8. Landlord verifies; classification is set (four values)
9. Only verified tenant-caused difference -> Verified Charge
10. Charge lands as exactly one damage line on the final statement; deposit settlement applies it
11. Serious unresolved issue -> restriction blocks reassignment -> repair -> clearance -> clear
```

Speaker notes:
- Under fusion, "sent to billing" means "flows to the billing side through the shared schema". No events, no service auth, no handoff failures.
- The baseline is the answer to the professor's pre-move-in ask: it is care data keyed to the tenancy by a real foreign key at move-in, compared at move-out. If a tenancy has no baseline, defects are Undetermined, never Existing damage.
- Pre-existing damage never becomes a tenant charge.
- Spoken example for steps 9 and 10 (planned behavior, from the golden fixture): a verified 1500.00 damage line on a final statement; the 4000.00 deposit splits into apply 1500.00 and refund 2500.00. Label it as the example, not a live run.
- Steps 1 to 4 are move-in; 5 to 10 are move-out; 11 is the availability loop. If time runs short, read only steps 2, 6, 9, 10.

Talk track: SP2 (90 seconds).

---

## Slide 8 - Worked Example: Unit 1205

On-slide text:

```text
Worked Example: Unit 1205

Split: common 3000 / 6 = 500 | master AC 2400 / 4 = 600 | BR2 AC 900 x 1
Per tenant: 1100 | 1400 | 500

Statement TEN-1205-01: 4000 + 500 + 600 + 200 + 250 + 0 = 5550
Every line carries its rule and parameters.

Move-out example: verified damage 1500 on the final statement; deposit 4000 = apply 1500 + refund 2500.
```

Speaker notes:
- These are the project's golden numbers, planned behavior for Phase 1, not a live demo today. Say that explicitly.
- Trace one line, not all six: common 3000 divided across six occupants is 500 each; the master AC 2400 divided across four occupied bed spaces is 600 each; BR2 gets the full 900 because only one tenant is billed for it.
- Per-tenant totals: the master tenant 1100 (500 + 600), BR2 tenant 1400 (500 + 900), BR3 tenant 500 (500 + 0).
- The statement adds up to 5550 with the rule per line; the zero previous balance is a display-only line, not a stored charge.
- A2 anchors (prd.md:109, rtm.md:97) print the same six-addend shape; the +0 addend is display-only per data-dictionary.md:711 (five stored lines plus a derived zero). Do not renumber the shape.
- Then the care tie-in: one verified damage line of 1500 on the final statement, and the deposit settlement applies 1500 against it, refunding 2500 of the 4000 hold.

Talk track: SP1 (75 seconds).

---

## Slide 9 - Repository and Document Baseline

On-slide text:

```text
Repository and Document Baseline

Repo (github.com/cikeyz/Lintel): private, main pushed (observed 2026-10-03); re-check the latest commit and tree state with git log -1 and git status before the deck exports

Present today:
README | LICENSE | CONTRIBUTING | AGENTS.md | .github kit | docs tree (12 layers) | brand guide | contracts/ and db/ placeholders

Planned (Phase 1):
PRD, use cases, RTM | ERD doc, merge log, data dictionary, normalization, constraints index, damage flow
C4 architecture, deployment, security | test plan, UAT, evidence | operations runbook | ADRs

Access: invites are gated; the professor's preference is one of our three questions.
```

Assembly note: confirm the repo visibility is private before this slide ships. If the remote is unavailable on the day, swap in the screenshot pack and the local path; say "remote pending" honestly.

Speaker notes:
- Honest inventory: what exists is a docs skeleton and a locked brand guide, not a product. Read the present list as the repo tree, not as features.
- The labels "Present today" and "Planned (Phase 1)" do the work. Never present a planned item as finished.
- The repo shows governance already working: branch and PR rules, code owners, agent constitution, a single schema placeholder awaiting Phase 1.
- Access is deliberately gated: nobody outside the team has an invite. The professor's preference is question 3 at the end.
- If the panel wants a live look, the repo page or a local window is fine, but never create a remote, push, or send an invite during the session.

Talk track: SP2 (60 seconds).

---

## Slide 10 - Our Three Questions

On-slide text:

```text
Our Three Questions

1. Single-software direction on record: is the fused shape (one app, one database, one UI, two modules, one schema) the shape to submit?
2. Rubric and deadline: which weights apply, and what are the graded deliverables?
3. Repository expectations: do you want access (read-only, which milestone), or is a PDF or walkthrough enough?

Thank you.
```

Speaker notes:
- Read the three questions as written. Do not improvise new ones.
- Question 1 is the most important: get the fused direction confirmed on record.
- Question 2 pins the rubric (ER 20 / schema 15 / SQL 15 / documentation 10, or the Module 8 use-case rubric, or a separate project rubric) and the final submission date.
- Question 3 settles repo access; invites stay gated until the answer is on record.
- A named notetaker writes every answer down before anyone leaves the room. The September 26 answers were not captured; that must not repeat.
- Backup questions only if time remains: whether a trim target exists and whether trace on folded entities is accepted; and whether the pre-move-in baseline reading (baseline object keyed to the tenancy) matches expectations.

Talk track: SP1 or Carl reads; the other speaker holds the deck; notetaker writes (45 seconds plus answers).

---

## Questions for Engr. Oquindo (on mic, in this order)

Q1 - Single-software direction on record:
"For the record: we are proceeding as one fused software, one application, one database, one user interface, with the Lintel Ledger (rental and billing) and Lintel Upkeep (property care) modules joined by real keys in a single schema. The combined ERD is the project schema. Is that the shape you want submitted?"
Context: the fused decision is locked on our side; this gets the confirmation on record.

Q2 - Rubric and deadline:
"What is the final submission date and which rubric applies: the IM Module 2 design-project weights (ER 20 / schema 15 / SQL 15 / documentation 10), the Module 8 use-case rubric, or a separate project rubric? What are the graded deliverables?"
Context: no rubric or deadline is on file; this unblocks Phase 1 planning.

Q3 - Repository expectations:
"Do you want access to the private repo, and if so, read-only at which milestone? Or is a PDF or walkthrough submission enough?"
Context: invites stay gated on the team side until this is answered.

Backups if time remains:
- Is there a target entity count for the trim, and is full trace on folded entities accepted?
- Is the pre-move-in "contract" reading (baseline object keyed to the tenancy) the expected one?

Answer capture: write the answers before leaving the room, then post them to the team channel and update the in-repo status records (`docs/00-pm/change-log.md`, the `docs/README.md` status index, `docs/01-requirements/rtm.md`) the same evening.

---

## Q&A prep (10 likely questions)

Q1. Why fuse into one software instead of keeping two?
One team, one product, one PostgreSQL database. The modules are joined by real foreign keys, so one transaction can span tenancy, condition, and billing. The REST boundary, service auth, and cross-system event machinery are gone; the earlier two-system model is an input on record, not the target.

Q2. What happened to the trim of RENTRACK's 16 entities?
Every candidate evaluated, care folded, merge log as evidence. The 20 merge-log rows cover every candidate; the care side absorbed 5 entities without new tables, plus column-level removals. Every RENTRACK-side cut was rejected because it broke a must-survive mechanism: exclusion constraint, idempotency legs, or the allocation zero-variance anchor. Counts are script-derived; no target count was given.

Q3. Where exactly did DORMCARE's 14 entities go?
Nine become tables: property asset, issue category, inspection, condition record, damage report, repair, verified charge, maintenance schedule, maintenance task. Five are absorbed without a table: Property Reference into the property table; Unit/Room Reference into real keys to unit, room, and bed space; Damage Classification into a 4-value CHECK column; Restriction/Clearance into a stored state plus history events; Repair History into a view. Nothing is silently dropped.

Q4. How do the two modules communicate now?
Shared schema, real foreign keys, one database. The old seam functions (request inspection, post verified charge, flip restriction) run in-process. No HTTP calls, no HMAC, no event envelopes. The guards that matter (idempotency keys, uniqueness, append-only) survive as database constraints and function-level discipline.

Q5. What about the pre-move-in damage ask?
The move-in condition baseline is property care data keyed to the tenancy by a real foreign key. At move-out, Lintel Upkeep compares current against baseline; the landlord verifies; only the verified tenant-caused difference becomes a charge line on the final statement. Pre-existing damage is classified Existing damage and never charges the tenant. No baseline means Undetermined, never Existing damage.

Q6. Did you fix the two defects from the first deck?
Yes. Exactly one Damage Classification table with four rows (Normal wear, Existing damage, Tenant-caused damage, Undetermined), and the stage chain starts at REPORTED: REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED. The deck verifier greps for both before freeze.

Q7. Why 25 tables and not fewer?
Every table earns its place: BedSpace carries the overlap exclusion key; BillItem carries the idempotency key; UtilityCharge keeps the stored total that anchors zero-variance; BillingCycle keeps the lock row that makes double runs safe. The cuts that broke these are rejected in writing. If a lower number is required, the remaining candidates are named (unify code formats; drop the notifications outbox if reminders go synchronous) and none touch graded machinery.

Q8. Is there code, a database, or a live demo?
No, by scope. This sprint is paper and diagrams: no DDL, no migrations, no demo. Phase 1 starts after the rubric and deadline are confirmed; the repo currently holds the governance files, docs skeleton, brand guide, and placeholders.

Q9. After the merge, how can you tell who did what?
By module path and commit history. app/rent (Group 4) and app/care (Group 5), one writer per folder via CODEOWNERS, no self-merge, one approval per change. Display names are Lintel Ledger and Lintel Upkeep; code paths stay generic.

Q10. Why is it named Lintel, and is the name cleared?
A lintel is the beam above a doorway that quietly carries the load; the system carries occupancy, billing, and condition records the same way. Domain, app store, and trademark screening is not done yet and is stated as pending; no over-literal house imagery is used.

---

## Slide checklist: must exist before 4:30 PM Saturday

Content and slides (owner: deck owner; verifier: Paulo):
- [ ] Deck assembled in this slide order, 10 slides, no blank slides; any missing input is a labeled placeholder, never empty.
- [ ] Exactly one Damage Classification table in the entire deck (4 rows); zero old stage labels; stage chain matches the flow document.
- [ ] Fused-content check passed: the deck contains no "two apps", "two databases", "REST", "HMAC", or "outbox" claims (grep the file at freeze).
- [ ] Entity counts on slides 4 and 9 match the merge log and the count script output; no target count claimed.
- [ ] Repo and doc labels are honest: "Present today" vs "Planned (Phase 1)", nothing skeleton presented as finished.
- [ ] Slide 5 cardinalities and participation complete; a rushed diagram with missing cardinalities ships as the trim table instead.
- [ ] Brand pass: palette hexes applied, one font family, tabular figures on numbers, tagline once on slide 1, defense statement once on slide 3, no em dashes anywhere.
- [ ] The three questions are in the deck (slide 10) and printed on paper for the ask.

Assets and exports (owner: ERD owner, damage-flow owner, deck owner):
- [ ] Combined ERD v1 rendered to PNG, one notation, title/date/legend on the artifact, plus its source file.
- [ ] Merge-log page (2-3 highlight rows plus the full table for the appendix) ready as PNG or paper.
- [ ] Pre-move-in damage flow PNG (one diagram, 11 numbered steps max) in the deck and standalone.
- [ ] Deck PDF exported with the same page count as the deck file; speaker notes and the questions printed.
- [ ] Repo link written down plus screenshot pack (README, tree, brand guide) in case the venue has no network. Repo visibility confirmed private before the link ships.

Freeze, devices, and venue (owner: deck owner, repo owner, all):
- [ ] Rehearsal done: timed 10-12 minute run, clicker and PDF handoff tested, Q&A drill on the three questions plus the trim backup; any slide that cannot be explained in 60 seconds is cut.
- [ ] Freeze at 10:30 AM Saturday; typo-only after. PDF on two devices plus one USB drive.
- [ ] 3:30 PM venue check: deck opens offline, PDF opens, PNGs open, repo opens (or screenshots already in the deck).
- [ ] Notetaker named; notebook and pen packed; answers get written down before anyone leaves the room.

After the session (same evening):
- [ ] Answers to the three questions posted to the team channel.
- [ ] In-repo status records (`docs/00-pm/change-log.md`, the `docs/README.md` status index, `docs/01-requirements/rtm.md`) updated to their true states.

---

## Sources

- Plan and slide list: `docs/reference/planning-snapshot/consolidation/C10-phase0.md` sections 3.1-3.6, 4, 6, 7, 8.
- ERD story, counts, merge log, damage placement: `docs/reference/planning-snapshot/consolidation/C01-fused-schema.md` sections 1, 3, 4 (V3-01 to V3-20), 5.1-5.2, 6.1, 7.1-7.2.
- Module names and boundaries: `docs/reference/planning-snapshot/consolidation/C04-modules-ownership.md` sections 1, 2.1-2.6, 5.2, 5.4.
- Brand: `docs/06-brand/brand-guide.md` (status 3; defense statement 12; taglines 14-19; palette 21-30; typography 34-41; module pick 65; watch-outs 67-71).
- Repo content and team: `README.md` (formerly line 5, status 49-56, team 136-147).
- Repo state before presenting (observed 2026-10-03): private at github.com:cikeyz/Lintel, origin main pushed; working tree expected clean after the docs commit; re-verify with git log -1 and git status.
- Golden numbers: C01 section 5.1 (A1, A2); C02-data-build.md 5.2 (1100/1400/500, 5550, deposit 4000/1500/2500, verified charge 1500); C05-workflows.md lines 579-584 and 1598-1600. A2 zero addend display-only per data-dictionary.md:711.
- Status: all schema, data, and demo material is planned for Phase 1; nothing is built yet.

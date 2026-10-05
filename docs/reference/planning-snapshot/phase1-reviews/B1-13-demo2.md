# B1-13 - Demo-Path Re-pass (Lintel Phase 1 docs, HEAD 0024eae)

Reviewer: 13 of 14 (Phase B). Date: 2026-10-03. Lens: fresh demo-path pass.
Branch: `feat/phase-1-core-docs`, HEAD `0024eae` (verified via git rev-parse in
`DBMS/Project/04-Joint-Project`; branch matches, hash matches).
Scope: round-1 report `A1-12-demo-path.md` (1 blocker, 5 majors, 7 minors)
re-walked through the CURRENT repo docs at HEAD, plus the deck-source and the
PA-18 zero-prev-balance ruling now in the dictionary. C07 Group 12 (PA-01..PA-23)
used as the queue record. Everything read-only except this file.

Method: for each round-1 finding, one disposition: RESOLVED (fixed in repo docs
at HEAD) | QUEUED (C07 PA row, still OPEN) | STILL UNMARKED (no fix, no row).
Then two new end-to-end steps of my choosing. Nothing is built; all findings
are document-level.

## 1. Round-1 finding dispositions at HEAD

| ID | R1 sev | Disposition | HEAD evidence |
|---|---|---|---|
| F-01 care-beat host | blocker | QUEUED (PA-02 OPEN) | `uq_bill_cycle_tenancy` still in place (constraints-index.md:134); C02 unchanged: one cycle (C02:332), 6 U-1205 bills (C02:350), working assumption TEN-1205-01 (C02:391). Deck now frames the move-out as planned behavior, not a live run (deck-source.md:235, 259), with F-02/F-03 disclosed as known open items (deck-source.md:14-21). Honest framing; producibility still blocked on the C02/C05 seed-shape ruling. |
| F-02 final-bill creator | major | QUEUED (PA-03 OPEN) | UC-04 main flow still has no create-final-bill step (use-cases.md:224-246: step 1 creates only the inspection; step 6 appends the item to "the" final bill). FR-007 still says close "creates the inspection" only (prd.md:84). Deck discloses (deck-source.md:19). |
| F-03 two demo charges | major | QUEUED (PA-04 OPEN) | C05:1503 still TEN-1205-03 / 75000c; C04:304 still 75000c / EV-STUB-01; C02:386-387, DD:625 ("Demo suggests 1500.00"), and the deck (:226, :246, :255) lean 1500.00. Convergence toward 1500 visible, freeze still pending. Deck discloses (deck-source.md:18). |
| F-04 evidence host | major | QUEUED (PA-05 OPEN) | T23 column set unchanged, no evidence field (data-dictionary.md:619-631). FR-018 still carries "evidenceIds" (prd.md:79; rtm.md:73). UC-04 step 5 still says "evidence refs" (use-cases.md:238-240). Nothing landed repo-side. |
| F-05 baseline pointer | major | QUEUED (PA-06 OPEN) | T21 still has no baseline FK (data-dictionary.md:563-581). Repo-side indirect-match reword LANDED: move-in inspection IS the baseline (data-dictionary.md:508, 549; constraints-index.md:199; damage-flow-draft.md:47; normalization.md:308). But deck slide-6 notes still say Existing damage "must point at the move-in baseline record" (deck-source.md:203), the strong-pointer claim with no named column. |
| F-06 zero prev-balance | major | QUEUED (PA-18 OPEN), repo-side ruled | Display-only ruling LANDED in four places: DD:711 (five stored lines + derived zero, CHECK cited), use-cases.md:155-157 (UC-02B reference shape), normalization.md:482-486 and :510, deck notes (deck-source.md:262 "display-only line, not a stored charge"). Remainder for PA-18: the C01/C02 ruling. On-slide text keeps the six-addend shape "4000 + 500 + 600 + 200 + 250 + 0 = 5550" (deck-source.md:252), which now reads as 5 stored + derived zero and is consistent. |
| F-07 rate pin | minor | STILL UNMARKED | C02:349 still "monthly_rent 4000-4200" range; no doc pins the six per-tenancy values (TEN-1205-01 = 4000.00). "Pinned rate" in normalization.md:483 and constraints-index.md:113 refers to rate linkage, not the 4000 value. Seed-authoring item. |
| F-08 per-tenant probe | minor | STILL UNMARKED | Money-gates checkbox still cites C02 only, no SQL probe (constraints-index.md:442-443). Q2 still charge-level SUMs only. One probe short of script-checked. |
| F-09 cycle vocabulary | minor | RESOLVED | UC-02 flow now uses `posted` throughout (use-cases.md:103-104 step 1, :115 step 7); "billed" survives only inside the C3 open-item flag (:116) and the prd open list (prd.md:153). That is the correct state while C3 stays open per C08. |
| F-10 inspection dedup | minor | STILL UNMARKED | Inspection still carries UQ on code only (constraints-index.md:192). UC-04 still promises "returns the original inspection id" on retry (use-cases.md:228-229, 264) with no UQ (tenancy_id, kind) behind it. |
| F-11 settlement FR leg | minor | STILL UNMARKED | FR-007, FR-018, and AC-A5 entity lists still omit DepositSettlement (rtm.md:72-73, 97) although T15 plus four catalog rows exist (data-dictionary.md:408-428; constraints-index.md:174-179). No PA row (minors were not queued). |
| F-12 admin override FR | minor | PARTIAL (UC-side marked; FR/RTM side unmarked) | UC-06 and the actor table now mark the override "pending C07 B-01 OPEN, not settled" (use-cases.md:341-342, 375-376, 404). FR-019 text (prd.md:80) and the RTM FR-019 row (rtm.md:74) still carry no override clause. No PA row. |
| F-13 deck citation | minor | STILL UNMARKED | deck-source.md:422 still cites "C05-workflows.md lines 568-570" for the golden numbers; those lines are the occupancy-day 300.00/150.00 example (verified C05:566-568). Correct refs remain C05:579-584 and :1598-1600. One-line fix, still not taken. |

Count: 1 blocker queued, 5 majors queued (F-06 repo-side ruled), 1 minor resolved (F-09),
1 minor partial (F-12), 5 minors still unmarked (F-07, F-08, F-10, F-11, F-13).

## 2. Scenario re-walk deltas vs round 1

Scenario 1 (Unit 1205 grid, split, 5550 statement): strictly better than round 1.
The 5550 total is now producible as documented (five stored lines + derived zero,
ruled in four files), the per-tenant gates still trace to C02:468 with the same
probe gap (F-08), and the rate pin is still a seed-authoring item (F-07). No new
breaks: statement math 4000+500+600+200+250+0 = 5550 recomputes clean.

Scenario 2 (move-out charge + restriction/clearance loop): unchanged in structure,
better labeled. Steps 1-4 and 7-8 trace as in round 1. Step 5 (charge on final
statement) still fails for the assumed tenant (F-01, PA-02) with no creator step
anywhere (F-02, PA-03); the deck now discloses both up front (deck-source.md:14-21)
and labels the care tie-in "planned behavior... not a live run" (:235, :259).
Step 6 (settlement) walks at doc level (see new step B below).

## 3. Two new end-to-end steps

### New step A: double-run billing idempotency (AC-A3) - OK, no dead end

Walk: prd A3 "double billing run yields zero dupes" (prd.md:110) with anchors
FR-003/FR-006 and tests U-DUP-1/Q3, mirrored in rtm AC-A3 (rtm.md:95) ->
entities billing_cycle (run_idempotency_key UQ, constraints-index.md:127) and
bill/bill_item UQs (:134, :139) -> constraints ck_billing_cycle_status open/posted
(:131) -> workflow UC-02 steps 1 and 7 (use-cases.md:103-104, 115) plus the
explicit "second run exits zero-write" rule (:137-138) -> expected output Q3
zero rows (constraints-index.md:424-425) under C05:360-392. Every leg resolves;
the `posted` vocabulary is now uniform across PRD, RTM, UC-02, and the catalog,
with "billed" retained only inside the C3 open-item flag. The round-1 F-09 fix
holds through this whole path.

### New step B: deposit settlement lifecycle hold/apply/refund - walks, weak joints, no hard dead end

Walk: entities T15 with the 4000/1500/2500 sample (data-dictionary.md:408-428)
-> constraints, four new rows including the openly conflicted amount CHECK
(constraints-index.md:174-179; conflict text names PA-17's predecessor: >= 0 per
BR-TEN-05 vs C01 T15 sign-by-kind) -> workflow UC-04 steps 6-7 plus
postconditions (use-cases.md:241-246, 270-272: verified_charge + damage item +
"audit and settlement rows" in one transaction; "one settlement row recording
the application") -> expected output C02:387 and deck slide 8 (:255, :263).
The 4000 = 1500 + 2500 arithmetic reconciles. Weak joints, none fatal at doc
level: (a) no FR/RTM row owns the leg (F-11, still unmarked); (b) the amount
CHECK text is not freezable either way until PA-17 closes; (c) Q6 asserts the
damage item and the RESTRICT-then-CLEAR audit order but not settlement
arithmetic (constraints-index.md:430-432); (d) the MOVEOUT-vs-BILLING writer
split (09:114) is not pinned in UC-04. Nearest thing to a dead end on the whole
pass, but it walks.

## 4. New findings (this pass)

| ID | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| N-01 | minor | Deck slide-7 step 11 still ends "restriction blocks reassignment -> repair -> clearance -> AVAILABLE" while the settled UC-06 vocabulary is now `clear` (five UC-06 sites switched, use-cases.md:359, 365, 372, 385). Same-release drift between the deck and the use cases. | deck-source.md:228; use-cases.md:359 | One-word-class fix: end step 11 at "clearance restores availability" or "-> clear", matching AC-D6 wording. |
| N-02 | minor | The frozen anchors still show the six-addend shape with no pointer to the new ruling: rtm AC-A2 (rtm.md:94) and prd A2 (prd.md:109) read "4000 + 500 + 600 + 200 + 250 + 0 = 5550" without citing the display-only rule. Consistent with F-06, but a checker comparing anchor to CHECK text has to find DD:711 unaided. | rtm.md:94; prd.md:109; data-dictionary.md:711 | Append "(zero line display-only per DD:711)" to both anchor cells. Do not renumber the shape; the six addends are now 5 stored + derived zero. |

## 5. Verdict: approve-with-comments

The docs PR can land. Every round-1 blocker and major now rides a C07 Group 12
PA row (PA-02..PA-06, PA-18, all OPEN, none dropped), the F-06 ruling and the
F-09/F-12(UC-side) markings landed in-scope, and the deck discloses F-02/F-03
up front while framing the move-out as planned behavior rather than a live run.
Scenario 1 is demo-traceable as documented; scenario 2 is honestly marked as
queued pre-seed work, which is the correct state for a paper-and-diagrams
presentation (deck Q8 says exactly that, deck-source.md:372-373).

Comments to fold (none blocks merge; F-13 and N-01 are one-liners in this PR's
own files): (1) fix the deck citation F-13 (deck-source.md:422 -> C05:579-584,
:1598-1600); (2) fix N-01 AVAILABLE vs `clear` (deck-source.md:228);
(3) annotate the A2 anchors per N-02; (4) add DepositSettlement to the FR-007 /
FR-018 / AC-A5 entity columns (F-11, rtm.md:72-73, 97); (5) keep PA-02..PA-06
and PA-18 assigned through seed authoring and the deck freeze, in that order,
since F-01 still shapes the seeds. Do not claim a live-producible final
statement or a stored zero line until PA-02/PA-03 and PA-18 close.

## 6. Files read for this review

Repo at HEAD 0024eae (`DBMS/Project/04-Joint-Project`): docs/01-requirements/
prd.md, use-cases.md, rtm.md; docs/02-data/ data-dictionary.md,
constraints-index.md, normalization.md, damage-flow-draft.md, erd-draft.md,
erd.dbml; docs/presentations/2026-10-10-representation/deck-source.md (full);
git diff fd147b4..HEAD (12 files, +653/-384). Plans (read-only):
`.commandcode/plans/DBMS-PHASE1-REVIEWS/A1-12-demo-path.md` (full),
`AV2-review-sweep.md` (full), `DBMS-MERGED-PROJECT-CONSOLIDATION/C07-fix-register.md`
Group 12 (:245-274), C05-workflows.md (spot: :560-584, F14 refs), C02-data-build.md
(spot: :332-352, :364-391, :468), C04-modules-ownership.md (spot: :294-304),
C01-fused-schema.md (spot: :69, :178, :224, :759, :773-774).

(End of file)

# B1-10 Academic defensibility pass 2 (reviewer 10 of 14, Phase B)

Scope: Lintel PR #1, branch feat/phase-1-core-docs, HEAD 0024eae
(`docs: apply pre-PR review fixes to Phase 1 documents`, 2026-10-03 11:14 +08).
Repo: DBMS/Project/04-Joint-Project. Write fence: this file only; all else read-only.
Round 1 basis: A1-06-academic.md verdict NOT READY as a graded bundle.
Rubrics re-read this pass: 02 Module 2 Database Design Project (60 pts:
ER Diagram 20 / Schema Definition 15 / SQL Scripts 15 / Documentation 10;
plus course phases Requirements, Conceptual, Logical, Physical, Testing at
02:316-321) and 08 Module 8 use-case rubric (Identification 40 /
Explanation 30 / Application 30; Assessment 2 rubric at 08:114-116).
Method: verified HEAD by git (log, ls-files, diff fd147b4..0024eae),
grep-read the six Phase 1 docs plus AGENTS.md, deck-source.md, change-log.md,
and C07 Group 12 PA-01..PA-23. Severity tags used: blocker-for-Oct10 /
major / minor. ASCII only.

## 1. What HEAD 0024eae actually contains (verified)

- Diff fd147b4..0024eae: 12 files, +653/-384. No new artifact dirs.
  ls-files proves: no docs/02-data/sql/, no exports/, no *.svg,
  no *.drawio. docs/decisions/ holds README.md only.
- Landed since round 1 (verified in tree):
  (a) erd-draft.md: retitled to 2026-10-10, new sec 3.0 notation legend
  (weak = double box; associative = diamond-in-box; total = double line /
  partial = single line; JSONB stored-inputs note; dashed-box rule; one
  worked TENANCY 1:N BILL row), weak/associative marks on T04/T07/T10/T13/T23,
  infra I01-I05 split out (not Chen boxes), scripted inventory check
  (25 + 5 = 30; 16 + 14 source close).
  (b) Zero-line ruling in text: DD:711 and DD:809 now read five stored lines
  plus display-only derived zero; NORM:482-486 and :510 same; grant-delete
  rows now carry pending-OD-5 notes (constraints-index.md:240-241).
  (c) AGENTS.md status tables now read exists (v0.1 draft) vs Phase 1
  (was mislabeled Phase-1-vs-exists).
  (d) PRD:180 defers the glossary to C09 TASK-007 scope until G1 (recorded,
  not landed). RTM wording fixed to 27 gap BRs yielding 25 proposed IDs.
  (e) change-log.md starter tracked (2 rows). Deck-source.md discloses F-02/F-03
  as known open items and is dated October 10, 2026.
- Bare FR8 refs persist (erd-draft.md:372; constraints-index prose hits).
  UC-06 override still reads settled (B-01 ruling not marked pending in doc).

## 2. Honest score-readiness at HEAD (graded-bundle lens, not a grade)

| Rubric line | Pts/wt | Readiness now | Why |
|---|---|---|---|
| ER Diagram | 20 | 10-12 | Inventory + legend + worked row are now drawable-from; still zero renders, so the submittable is missing |
| Schema Definition | 15 | 11-12 | Dictionary T01-T25 + I01-I05 is the strongest doc; enforcement truth still lives outside the six (constraints-index) and ~5 care OPENs remain |
| SQL Scripts | 15 | 1-3 | View formulas only; no CREATE TABLE, no seeds, no A1-A6 SELECTs, no txn blocks runnable from the set |
| Documentation | 10 | 5-6 | PRD/RTM/UC trace chain has good bones; everything still [CANDIDATE]/TBD(G1), no freeze sheet, no glossary artifact |
| Use-case (Mod 8) | 40/30/30 | ~55 pct | Spec lines 387-474 are draw-able and rubric-mapped; no rendered diagram; FR-013/014/016 excluded in this cut |
| Normalization (feeds Schema+Docs) | - | strong theory, weak exhibit | 3NF/BCNF argument + bill_item transitive case hold; no UNF before/after tabular exhibit |

Net: defensible in discussion, still failing at the submission table.
Same bottom line as round 1, narrowed: prose gaps shrank, artifact gaps did not.

## 3. What can now be defended vs what still cannot

CAN DEFEND (say it on Oct 10 with the line cited):
- 26-box inventory closes at 30 with infra split (erd-draft.md 3.1 + check).
- Weak vs associative marking + legend + worked TENANCY-BILL row (sec 3.0).
- Largest-Remainder tiebreak, allocation-key argument, bill_item transitive
  case (normalization.md secs 4/7/8); NULL-tenancy history defense (CV1-01).
- A1-A6 frozen-anchor wording (RTM sec 4; PRD A5 byte-matches source).
- 5550 as five stored lines + display-only zero (DD:711,809; NORM:482-510).
- Honest draft posture: v0.1 draft / CANDIDATE / TBD(G1) everywhere; deck
  known-open-items disclosure.

CANNOT DEFEND (do not claim; disclose or defer):
- Any rendered Chen sheet, crow's-foot logical sheet, or use-case diagram.
- Any runnable SQL (CREATE TABLE, seeds, A1-A6 queries, txn blocks).
- A frozen schema: citext migration, grant-delete, deposit sign, rate scope,
  asset_type CHECK, space_snapshot payload, evidence/baseline hosts all OPEN.
- A frozen demo: care-beat host, final-bill creator, single demo charge OPEN.
- A freeze vehicle: decisions/ empty, all FRs candidate, BR-link backlog OPEN.

## 4. Group 12 PA triage: Oct 10 blockers vs future-build scope

Rule used: Oct-10-blocker = the deck or the live Q&A breaks without it.
Freeze/migration-gated = future-build (G1/freeze/seeds wave), disclose only.

BLOCKER-FOR-OCT10 (deck/Q&A breaks; minimum in sec 5):
- PA-10 (no ERD renders) | blocker-for-Oct10 | Nothing to project when asked
  to show the ERD. Legend-without-render does not survive Q&A.
- PA-11 (use-case not drawn) | blocker-for-Oct10 | Same: spec-without-diagram
  fails the Mod 8 Assessment 2 rubric on sight.
- PA-02 (care-beat host) | blocker-for-Oct10 | Demo path unexecutable as
  seeded (uq_bill_cycle_tenancy bars the assumed beat). Pin a care tenancy +
  cycle or change the beat before slides freeze.
- PA-04 (two demo charges) | blocker-for-Oct10 | Two charge identities in one
  deck (75000c vs 1500.00 + 4000/1500/2500). Freeze one; mark other superseded.
- PA-03 (final-bill creator) | blocker-for-Oct10 | Move-out demo depends on a
  kind=final bill no step creates. Add the create step (or a one-line ruling
  slide) or the demo narration has a hole the panel will poke.
- PA-09 incl. F-08 txn SQL (no SQL pack) | blocker-for-Oct10 in reduced form |
  Full sql/ dir is future-build, but Oct 10 needs at least one CREATE TABLE
  excerpt + the 5550 query + one txn block pasted or appendix-linked,
  else panel Q1/Q2/Q10 have no artifact answer.

MAJOR (loses points or invites a damaging follow-up; disclose on Oct 10, close by G1/freeze):
- PA-05 evidence host | major | FR-018/UC-04 carry evidenceIds with no host.
- PA-06 baseline pointer | major | Deck repeats a rule with no FK behind it.
- PA-18 zero-line deck residue | major | Text ruling landed; verify the deck
  never calls the zero line stored (deck-source.md:262 check at slide freeze).
- PA-12 ID reuse (25 IDs from 27 BRs) | major | Wording fixed; reuse ruling open.
- PA-13 BR links (102 missing) | major | Interim 28-row table added; merge by G1.
- PA-14 AC-D/NFR trace | major | AC-D rows landed; NFR section + column freeze open.
- PA-15 FR-024 tests | major | API-IDEM-KEY-1/2 proposed, not authored.
- PA-01 citext migration | major for Oct 10 (minor for slides, blocker for
  first apply) | State it as a known pre-apply fix; one-line migration 001/005.
- PA-16 grant-delete CASCADE | major | Now disclosed pending-OD-5; rule at freeze.
- PA-17 deposit sign | major | Unresolved CHECK text; close with OQ5/Table-B.
- PA-19 space_snapshot payload | major | Load-bearing for the NULL-tenancy path.
- PA-07 freeze vehicle | major for Oct 10 process | Disclose candidate posture;
  rulings close at G1, not on stage.
- PA-20 orphan layers (04-ui/05-api/09-development) | major | Assign-or-defer
  note before G1 so no layer is ownerless at freeze.

MINOR (one-edit or gate bookkeeping; none blocks Oct 10):
- PA-08 decisions/ empty | minor for Oct 10 | Land schema ADRs before mig 002.
- PA-21 AGENTS table | minor | Table edit landed; re-verify at G1 incl. the
  three in-text Phase-1 annotations AV2 names.
- PA-22 erd rename (erd-draft -> erd) | minor | Freeze-gated by design.
- PA-23 damage-flow rename | minor | Freeze-gated; content completes first.

## 5. Minimum additions for Oct 10 (smallest honest set, in order)

1. One ERD render with title/date/legend/provenance (PA-10). Even the abridged
   hub view (TENANCY + BILL + ITEM + ALLOCATION + core spaces) suffices for
   slides; full 26-box sheet follows by G1.
2. One use-case diagram SVG + drawio (PA-11): A1-A5 actors, UC-01..UC-06 ovals,
   include/extend per spec; FR-013/014/016 as secondary ovals or a signed scope
   note on the slide.
3. Demo freeze line (PA-02/03/04): one care tenancy + cycle pinned, one charge
   identity, one sentence naming the final-bill creator; deck known-open-items
   updated to match.
4. SQL appendix slide(s) (PA-09 reduced): tenancy + bill_item CREATE TABLE
   excerpt, the 5550 statement SELECT, one billing-run txn block (BEGIN /
   FOR UPDATE / COMMIT-ROLLBACK). Full sql/ dir stays a G1 deliverable.
5. One freeze-posture slide (PA-07/F-05): what is frozen (A1-A6 anchors, 5550
   arithmetic, vocabulary) vs CANDIDATE/TBD(G1); no panel answer may be just
   the word candidate on a frozen anchor.
6. Pre-slide checks: deck zero-line wording (PA-18), FR8 -> FR-008 sweep
   (A1-05 F-13, ~7 cells), UC-06 pending-B-01 marker, erd/damage Oct-10 dates
   (done in drafts; confirm slides match).

Future-build scope (explicitly NOT Oct 10): full sql/ pack + verify probes,
Chen + logical full sheets, decisions/ ADR set, BR-link merge + rtm-check,
NFR section, API-IDEM-KEY tests, citext/grant/sign/rate/asset/snapshot/
evidence/baseline rulings, layer cards, freeze renames. Each has a PA row and
an owner; none should be rushed onto slides.

## 6. Verdict on the PR itself (PR quality, separate from course-readiness)

APPROVE-WITH-COMMENTS. The PR is a sound v0.1 design baseline: honest draft
markers, consistent counts (168/7/40; 25/5/3; RTM 43 rows), clean hygiene
(0 non-ASCII, 0 em/en-dash per AV2 sample), change-log starter, C09 companions,
and no silent drops (AV2 DROPPEDs now restored as PA-16..PA-23, all OPEN with
owners). Nothing in the diff is wrong; what is missing is queued follow-up,
not PR defects. Comments to attach: (a) land sec-5 items 1-5 as pre-Oct-10
follow-ups, not merge blockers; (b) one-line sweep (FR8 cites, B-01 marker,
deck zero-line) before presentation freeze; (c) keep PA rows OPEN until G1.
Do not merge-and-forget: without the renders + demo freeze, Oct 10 still
presents a design record, not a graded bundle.

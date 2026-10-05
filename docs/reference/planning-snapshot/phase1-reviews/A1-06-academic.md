# A1-06 Academic defensibility review (reviewer 6 of 13)

Lens: DBMS-course defensibility. Targets: the six Phase 1 docs in
`DBMS/Project/04-Joint-Project/docs/01-requirements/` (prd.md, rtm.md,
use-cases.md) and `docs/02-data/` (erd-draft.md, data-dictionary.md,
normalization.md). Read-only review; this file is the only write.
Date: 2026-10-03. Course basis: `DBMS/Course-Materials/IM/MDs/02_Module-2_Introduction-to-Data-Modeling.md`
(Database Design Project rubric, 60 pts: ER Diagram 20 / Schema Definition 15 /
SQL Scripts 15 / Documentation 10) and `08_Module-8_Use-Case-Diagram-in-DBMS.md`
(use-case rubric: Identification 40% / Explanation 30% / Application 30%).
Method: mapped each rubric line to the doc that must carry it, then hunted for
missing classic artifacts, uncovered rubric points, panel-question traps, and
Chen / crow's-foot gaps. Severity: blocker (fails a rubric line on its own),
major (loses points or invites a damaging panel follow-up), minor (fix in one edit).

Status context the set itself declares: all three requirements docs are v0.1
draft / CANDIDATE / owners TBD (prd.md:3, rtm.md:3-4, use-cases.md:3-4);
erd-draft.md:3 "DRAFT ... Not frozen, not built"; data-dictionary.md:3
"Schema freeze pending. Nothing here is built"; normalization.md:3,14,23
"DRAFT ... Nothing here is executed". A professor grades what is submitted,
not what is planned, so every "planned, not landed" pointer below counts
against the set.

## 1. Rubric coverage map (Module 2, Database Design Project, 02 lines 58-67)

| Rubric line | Pts | Carried by | Risk |
|---|---|---|---|
| ER Diagram | 20 | erd-draft.md inventory + erd.dbml (outside the six) + abridged Mermaid | HIGH: no rendered Chen, no rendered crow's foot, no exports/ SVG (see F-02, F-06) |
| Schema Definition | 15 | data-dictionary.md T01-T25 + I01-I05 + views + lookups (strongest doc in the set) | MEDIUM: prose-complete but no DDL narrative; enforcement split into constraints-index.md outside the six (see F-03) |
| SQL Scripts | 15 | Nothing runnable in the six; only referenced seeds/queries (C02 Q1-Q11, U-* probes) and view formulas | BLOCKED: near-zero as submitted (see F-01) |
| Documentation | 10 | prd.md + rtm.md + use-cases.md trace chain (good bones) | MEDIUM: all CANDIDATE, no owners, terminology drift, three FRs off-diagram (see F-04, F-05) |
| Normalization evidence (feeds Schema + Documentation; course phases 02 lines 316-321: Conceptual, Logical, Physical) | - | normalization.md clusters 1-6 + BCNF sec 9 + Unit 1205 sec 11 (strong theory) | MEDIUM: proves 3NF/BCNF but shows no unnormalized starting table (see F-07) |
| Use-case diagram (Module 8 lens, 08 lines 114-126) | - | use-cases.md diagram spec lines 387-474 (draw-able, rubric-mapped) | MEDIUM: spec without the rendered .drawio/.svg (see F-04) |

Bottom line of the map: Conceptual and Logical phases are documented;
Physical (SQL Implementation) is missing; Testing exists only as referenced
IDs, not as scripts.

## 2. Findings table

| ID | Sev | Finding | Evidence | Concrete fix |
|---|---|---|---|---|
| F-01 | blocker | No SQL Scripts artifact anywhere in the six. No CREATE TABLE, no INSERT seeds, no SELECT answers to A1-A6, no transaction script. The 15-pt rubric line scores near zero as submitted. | Six-file set has zero `.sql` blocks except view formulas at normalization.md:697-747 and data-dictionary.md:689-747; normalization.md:23 "Nothing here is executed"; data-dictionary.md:29 migration map points at C02 migrations 001-010 which are not in the set | Add `docs/02-data/sql/` with four small files: `schema-core.sql` (T01-T16 CREATE TABLE with PK/FK/UQ/CHECK/EXCLUDE), `seed-1205.sql` (Unit 1205 demo rows), `queries-A1-A6.sql` (one SELECT per acceptance anchor), `txn-billing-payment-moveout.sql` (three BEGIN/COMMIT blocks). Until then, append one SQL appendix to data-dictionary.md with at least tenancy + bill_item CREATE TABLE and the A2 5550 statement query |
| F-02 | blocker | No submittable ERD render. The set has a DBML source (7th file, outside the six), an abridged Mermaid view, and a hand-draw guide, but no committed Chen conceptual sheet and no committed crow's-foot logical sheet with title, date, legend, source link. A professor asking "show me your ERD" gets instructions, not a diagram. | erd-draft.md:37-40 "abridged from erd.dbml"; erd-draft.md:376-386 render instructions not executed; 01-requirements/README.md:8-9 and 02-data/README.md:3-7 promise `.svg` renders and `exports/` with provenance, none present; use-cases.md:390-392 diagram is "planned" | Render and commit two SVGs: `exports/erd-chen.svg` (26 boxes per erd-draft.md:168-172, diamonds for relationships, PK underlines, dashed v_repair_history) and `exports/erd-logical.svg` (dbdiagram.io export of erd.dbml with tool+command+date provenance). One-page or two-page split per erd-draft.md:383-386 with TENANCY as hub |
| F-03 | major | Schema enforcement story is split across the grading boundary. Data dictionary defines columns; the CHECK/FK/EXCLUDE/index truth lives in constraints-index.md (a 7th file) and in C01/C02 plan files. A professor reading only the six cannot verify a single constraint end to end. | data-dictionary.md:787-795 key summary defers to constraints-index.md; constraints-index.md:60-238 catalog with 168 rows is outside the six; T06 scope CHECK, CV1-08, CV1-09, CV1-13, CV1-14 all marked OPEN in data-dictionary.md:813-825 | Add a one-table enforcement summary to data-dictionary.md section 6 (one row per invariant family: PK/UQ/CHECK/EXCLUDE/FK-action/trigger/service-check/test probe), or formally admit constraints-index.md into the Phase 1 graded set. Close or date every OPEN row before defense |
| F-04 | major | Use-case diagram is specified but not drawn, and three FRs are diagram-excluded. Panel question "where are FR-013, FR-014, FR-016 on your diagram" has only a scope-note answer. | use-cases.md:390-392 render is "planned"; use-cases.md:418 FR-013/014/016 "diagram-excluded in this cut"; use-cases.md:450-456 Module 8 rubric mapping is text-only with nothing to diff against | Commit `use-case-diagram.drawio` + `.svg` per the spec (A1-A5 actors, UC-01..UC-06 ovals, include/extend table lines 431-438, RQ-06 generalization note lines 440-444). Either draw FR-013/014/016 as secondary ovals or upgrade line 418 to a written ruling the professor signs |
| F-05 | major | Candidate-everywhere + owner-nowhere + terminology drift weakens Documentation (10 pts). Every RTM row is candidate/TBD, the PRD is [D]-worded/[CANDIDATE], and status vocabularies mix cases across docs. | rtm.md:26-60 every row "candidate / TBD (G1)"; prd.md:8 all statements [D]/[CANDIDATE]; damage status UPPERCASE (REPORTED..CLOSED, data-dictionary.md:770) vs classification lowercase snake (data-dictionary.md:771) vs inspection status lowercase (data-dictionary.md:773); RTM lacks the Priority column its own README promises (01-requirements/README.md:9-11) | Add a one-page freeze/status sheet (or PRD section): what is frozen (A1-A6 text, workflow vocabulary) vs candidate, owner per FR group, and a canonical value-set table. Add Priority to rtm.md or fix the README. Normalize case convention with one written rule |
| F-06 | major | Chen / crow's-foot coverage gaps inside erd-draft.md itself. Even as prose it is not yet a complete diagram spec a student could draw from without guessing. | See section 3 checklist below; headline items: attribute blocks cover only ~18 of 30 tables in the Mermaid view (erd-draft.md:74-158 omit ALLOCATION_RULE, DEPOSIT_SETTLEMENT, OCCUPANCY_HISTORY, ISSUE_CATEGORY, REPAIR, MAINTENANCE_*); weak/associative entities unmarked (erd-draft.md:307-310 note only); min-max participation not diagrammed (text-only 1:N + total/partial, erd-draft.md:254-306); no symbol legend mapping text to Chen vs crow's-foot marks | Complete the section 3 checklist (six small edits, listed in section 3). Minimum: full attribute inventory for all 25 domain tables, weak/associative labels, legend, and one worked relationship row showing Chen mark and crow's-foot mark side by side |
| F-07 | major | Normalization proves the fused shape is in 3NF/BCNF but never shows the unnormalized starting point. The course Normalization Exercise rubric (02 lines 39-46: Correct Steps 15 + Documentation of Changes 5) grades the walk from a bad table to 3NF; this doc walks holds/violates/decomposes against declared FDs, which is analysis, not the classroom before/after. | normalization.md:65-84 cluster format (holds/violates/decomposes) with no tabular UNF sample; normalization.md:389-391 BCNF verdict is self-analysis marked [INF]; care clusters 6 (normalization.md:253-315) all [INF] pending freeze | Add one before/after exhibit per deliberate fix (occupancy_history, utility_allocation) plus the bill_item transitive case (normalization.md:339-359): naive table with sample rows showing the anomaly, then the decomposed tables. Two pages total. Label the BCNF section as author analysis pending freeze ratification |
| F-08 | major | No transaction examples as SQL. The narrative describes one-transaction billing (UC-02), serialized payments (UC-03), and same-transaction charge posting (UC-04), but a DBMS professor expects BEGIN/SELECT..FOR UPDATE/COMMIT/ROLLBACK text and a concurrency story. | use-cases.md:99-145 UC-02 flow, use-cases.md:172-178 UC-03 flow, use-cases.md:237-240 UC-04 flow; all prose, zero SQL transaction blocks; zero-occupant (C4) and cycle-vocabulary (C3) still [CANDIDATE] inside the flow (use-cases.md:113-114, 129-132) | Add three short SQL blocks to use-cases.md or the new sql/ folder: billing run (lock cycle, insert bills/items/allocations, zero-variance check, COMMIT else ROLLBACK), concurrent payments (two sessions, FOR UPDATE, second waits), move-out charge (insert verified_charge + damage bill_item + audit in one txn). Freeze or date C3/C4 |
| F-09 | minor | RTM column mismatch with its README and mixed key formatting. README promises ID/priority/entities/use case/acceptance/tests/status/owner; RTM delivers ID/statement/module/entities/constraint/tests/status/owner (no priority, plus a module column the README never names). Entity names are PascalCase conceptual while the dictionary is snake_case; the mapping note exists but no lookup table. | 01-requirements/README.md:9-11 vs rtm.md:14-15 columns; rtm.md:10 "Entity names here are conceptual (PascalCase); table names (snake_case) live in data-dictionary.md" with no cross table | Align columns (add priority or fix README) and add a 30-row PascalCase-to-snake_case lookup appendix to rtm.md |
| F-10 | minor | Worked-number claims in the six are unreproducible from the six. The 1100/1400/500 splits and the 5550 statement are quoted (prd.md:103-108, normalization.md:427-458, data-dictionary.md:797-802) but the seed rows and the arithmetic live in C02/11/12/15, outside the set. A panel "recompute 5550 from your tables" cannot be answered from submitted pages. | prd.md:103 AC-A1/A2 anchors quote numbers; normalization.md:433-444 traces FDs to numbers sourced at 04:32, 08:82, 11:23; data-dictionary.md:799-802 seed anchors cite C02:340-405 | Include the mini seed (1 unit, 3 rooms, 6 beds, 6 tenancies, 5 charges, 23 allocations) plus the six-line 5550 bill_item listing as an appendix to normalization.md section 11 or the new sql/seed-1205.sql |
| F-11 | minor | Nine care tables (T17-T25) are [INF] proposals, honestly marked but defensively thin: a third of the model is "for the freeze to ratify" (data-dictionary.md:452-454). Any care-side panel question lands on an inference. | data-dictionary.md:452-454; erd-draft.md:170-172 "Care-table columns are [INF] proposals"; normalization.md:22-23, 253-256 same | Add a one-page care-provenance note: per table, the PROP/JOINT anchor line plus what the freeze must ratify (list exists implicitly in data-dictionary.md:813-825; surface it as a table). Default the demo move-out tenant (TEN-1205-01 per damage-flow-draft.md:69-73) in writing |
| F-12 | minor | Attribute-domain gaps a DBMS grader will spot: condition_state has no frozen vocabulary (free text), asset_type CHECK pending, photo/evidence scheme open, "serious" restriction threshold open, rate-scope CHECK open. Each is marked OPEN, but five opens on care integrity in one submission reads as unfinished schema. | data-dictionary.md:774 condition_state "no frozen vocabulary"; data-dictionary.md:785 asset_type "CHECK note pending"; data-dictionary.md:554 photo scheme OD-6 OPEN; T03/T21 "Serious" OD-2 OPEN (data-dictionary.md:111, 585); T06 CV1-08 OPEN (data-dictionary.md:175) | Freeze the checkable ones (asset_type list, condition_state vocabulary or an explicit free-text ruling with an anomaly argument) and date the judgment-call ones (serious threshold, baseline bar) as post-freeze with owners |

Strengths to keep (do not regress): normalization.md sections 4, 7, 8
(Largest Remainder tiebreak, two deliberate 3NF fixes, bill_item transitive
case) are the best panel armor in the set; data-dictionary.md sections 2-5
are a genuine per-column schema definition, rare at this stage;
erd-draft.md section 4 merge log gives a cut-by-cut trim story most student
ERDs lack; use-cases.md alternate/error flows plus the Module 8 rubric map
(lines 450-474) show grading awareness; rtm.md's mandatory INV column and
frozen-anchor section 4 protect A1-A6 wording.

## 3. ERD draft Chen / crow's-foot checklist (gaps with fixes)

1. Render gap: no Chen sheet, no logical sheet, no exports/ provenance.
   Fix: F-02.
2. Abridged Mermaid: attribute blocks for ~18 entities; ALLOCATION_RULE,
   DEPOSIT_SETTLEMENT, OCCUPANCY_HISTORY, ISSUE_CATEGORY, REPAIR,
   MAINTENANCE_SCHEDULE, MAINTENANCE_TASK attribute blocks missing
   (erd-draft.md:74-158). Fix: full 25-table attribute inventory or label
   the block "abridged: relationships only" and point attribute truth at
   data-dictionary.md sections 2-3.
3. Chen completeness: 26 boxes declared (erd-draft.md:168) but weak entities
   (BED_SPACE, BILL_ITEM) unmarked as weak, associative entities
   (TENANCY, UTILITY_ALLOCATION, BILL_ITEM, VERIFIED_CHARGE) unlabeled,
   multivalued/composite/derived attributes undistinguished (params JSONB,
   space_snapshot JSONB, snapshots in T13 break atomicity on paper and need
   the stored-inputs defense of normalization.md:210-213 in the ERD doc).
   Fix: mark weak (double box) and associative (diamond-in-box convention
   stated in legend), and add the JSONB-as-stored-inputs note to the legend.
4. Participation/cardinality: text gives 1:N + total/partial per
   relationship (erd-draft.md:254-306) but no min-max marks and no symbol
   legend. Fix: legend mapping total = double line / partial = single line
   (Chen) and crow's-foot symbols used by the dbdiagram.io export; one
   worked row (e.g. TENANCY 1:N BILL, child total, UQ cycle+tenancy).
5. Derived-view treatment: v_repair_history dashed box vs v_bill_paid and
   v_tenant_balance as annotations (erd-draft.md:20-22, 251-252). Fix: keep,
   but add the one-line rule (view over base rows = dashed box only when it
   carries identity for relationships; pure aggregations = annotations).
6. Notation separation: the doc states "never mixed in one diagram"
   (erd-draft.md:161-166) but the Mermaid block mixes crow's-foot glyphs
   with Chen-style attribute lists. Fix: label the Mermaid block
   "presentation overview, not either graded notation" and keep the two
   graded renders separate.

## 4. Missing classic artifacts (checklist)

- [ ] Relational schema DDL narrative (CREATE TABLE with PK/FK/UQ/CHECK/EXCLUDE) - missing (F-01)
- [ ] Sample SQL data (INSERTs for Unit 1205 demo) - referenced only (F-10)
- [ ] Sample queries (statement trace, occupancy count, allocation check, recurring flag) - referenced as Q1-Q11/U-* IDs, not shipped
- [ ] Transaction examples (billing batch, payment race, move-out charge) - prose only (F-08)
- [ ] Rendered Chen ERD + rendered logical ERD with legend - missing (F-02)
- [ ] Rendered use-case diagram - missing (F-04)
- [ ] Glossary + freeze/status sheet - missing (F-05)
- [x] Data dictionary (per-column) - present, strong
- [x] Normalization walkthrough with FDs and candidate keys - present, strong
- [x] Requirements + traceability - present, candidate-stage

## 5. Panel-question drill (ten questions that hurt today)

1. "Show me your CREATE TABLE for tenancy." Answer today: points at DBML
   plus a migration map to files outside the set. Exposed by F-01.
2. "Run the query that proves 5550." Answer today: quotes the anchor, cannot
   run it. Exposed by F-01, F-10.
3. "Draw your Chen ERD on the board." Answer today: recites the 26-box
   inventory from memory. Exposed by F-02, F-06.
4. "Which relationships were M:N, and where did the associative entity go?"
   Answer today: correct in analysis (allocation, bill items, history) but
   unmarked on any diagram. Exposed by F-06 item 3.
5. "Why is (charge_id, tenancy_id) the key of allocation, not charge_id?"
   Answer today: strong (normalization.md:174-221, A6 anchor). KEEP; use as
   the model answer format for the other keys.
6. "Your history table allows NULL tenancy; is that not a normalization
   violation?" Answer today: strong if the student cites CV1-01
   (erd-draft.md:213-216, data-dictionary.md:441). KEEP; rehearse it verbatim.
7. "Who can restrict a space, and what if maintenance is not a real role?"
   Answer today: "proposed, RQ-06 open" (use-cases.md:335-336, 440-444).
   Honest but graded as unfinished. Exposed by F-05.
8. "What happens to billing with zero occupants?" Answer today: "C4 open,
   CANDIDATE" (use-cases.md:129-132). A DBMS panel expects one ruled
   behavior. Exposed by F-08.
9. "Show the transitive dependency you removed." Answer today: strong
   (normalization.md:339-359 bill_item case). KEEP; add the naive table
   exhibit so it lands visually (F-07).
10. "Which SQL did you test, and what did it output?" Answer today: test IDs
    with no outputs in the set. The repo AGENTS.md evidence rule ("observed
    output, not exit code") is quoted in constraints-index.md:381-384 but no
    output is pasted anywhere in the six. Exposed by F-01, F-08.

## 6. Verdict

NOT READY as a DBMS-graded six-doc submission. Theory (normalization,
dictionary, traceability) is above class average; submittables (SQL scripts,
rendered ERD pair, rendered use-case diagram) are at zero, and the SQL line
alone is 15 of 60 rubric points. The set defends well in discussion and fails
at the submission table.

Pass criteria (minimum, in order): (1) F-01 SQL pack committed and every
A-number reproducible from it; (2) F-02 two ERD renders + use-case render
committed with title/date/legend/provenance; (3) F-05 freeze sheet signed so
no panel question is answered with "candidate" on a frozen anchor. With those
three closed the set becomes defensible; F-03, F-04, F-06, F-07, F-08 decide
between a safe grade and a strong one. Re-review after the three blockers
close; until then, do not present this six as the graded bundle - present it
as the design record with the renders and SQL to follow.

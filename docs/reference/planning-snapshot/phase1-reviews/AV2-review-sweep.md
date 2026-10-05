# AV2 Review Sweep - Lintel Phase 1 Review Cycle Verifier Report

Status: complete, 2026-10-03. Writer: verifier agent (Phase B). Write fence: this file only; every other file was read-only.
Branch: `feat/phase-1-core-docs` (repo `DBMS/Project/04-Joint-Project`, HEAD `fd147b4` plus uncommitted fix wave + untracked `docs/00-pm/change-log.md`).
Scope: all 13 Phase A reports (`A1-01` through `A1-13`) in this folder, the working-tree diff (`git diff --stat`: 7 files, +521/-348), `C07-fix-register.md` Group 12, and the C09 companion edits.

## 1. Census: every blocker and major, with disposition

77 findings graded blocker or major across the 13 reports. Disposition key: FIXED (verified in working tree) | QUEUED (C07 Group 12 PA row, still OPEN) | DEFERRED (written reason + owner/gate cited) | DROPPED (no fix, no row, no marker; defect).

Totals: FIXED 37 | QUEUED 18 | DEFERRED 12 | DROPPED 10. (37+18+12+10 = 77. Blockers 11: 3 fixed, 7 queued, 1 deferred. Majors 66: 34 fixed, 11 queued, 11 deferred, 10 dropped.)

| ID | Sev | Disp | Evidence |
|---|---|---|---|
| A1-01 F-01 rates/deposits scope | major | FIXED | prd.md 4.1 now carries rate versioning + deposit hold/apply/settlement, FR-002, BR-TEN-04/05 |
| A1-01 F-02 reminders scope | major | FIXED | 4.1 CANDIDATE line, FR-025, RQ-12/G1 |
| A1-01 F-03 FR-008 module | major | FIXED | FR-008 moved to new 5.4 M-CORE |
| A1-01 F-04 FR-007 umbrella | major | FIXED | 5.3 seam, Cross/M1+M2, tested-via A5 leaves |
| A1-01 F-05 FR-016 vague | major | FIXED | minimum dashboard set listed, freezes at G1 |
| A1-01 F-06 FR-017 dup RBAC | major | FIXED | folded into FR-008, C-M2-01..14 cited |
| A1-01 F-07 FR-018 weak gate | major | FIXED | full field list: FKs, centavos+PHP, tenant-caused, verified_by/at, evidenceIds |
| A1-01 F-08 FR-019 trigger | major | FIXED | "marks unfit for occupancy at verification" |
| A1-02 F-01 asset_type vocab | major | FIXED | DD T17 row + sec-5 row now PROP:47 list; OD-4 list moved to T18 |
| A1-03 F-01 rule uniformity | major | FIXED | NORM sec-4 invariant + verify query, CANDIDATE for register |
| A1-03 F-02 tenancy equality | major | FIXED | NORM sec-6 invariant + verify query, CANDIDATE for register |
| A1-04 F01 citext no migration | blocker | QUEUED | PA-01 OPEN; catalog 2.3 GAP kept as [GAP - OPEN BLOCKER] |
| A1-04 F02 created_by fwd ref | major | FIXED | Mig 005 ALTER note in prose + row |
| A1-04 F03 FK policy D invented | major | FIXED | disclosed as proposed freeze default pending OD-5 + ADR (review's minimum bar) |
| A1-04 F04 grant cascades | major | DEFERRED | kept CASCADE + "pending OD-5 grant-delete ruling; revert to D" note; needs C01 ruling, has NO C07 row (see sec 3) |
| A1-04 F05 no Mig column | major | FIXED | Mig column on all 168 rows + 2 cross-migration exceptions in prose |
| A1-04 F06 prefix drift | major | FIXED | catalog owns freeze set; C02 bare texts superseded in prose |
| A1-04 F07 settlement indexes | major | FIXED | 2 deposit_settlement rows added; index_rows 38 -> 40, expected line updated |
| A1-04 F08 deposit sign | major | DEFERRED | "OPEN at freeze" + register-row-pending note; needs C01/C08 ruling, has NO C07 row (see sec 3) |
| A1-04 F09 intra-file FK order | major | FIXED | 004 create-then-ALTER rule in prose + row |
| A1-05 F-01 A5 anchor split | blocker | FIXED | prd A5 + rtm AC-A5 byte-match each other AND 01-PRD:48-53 source (no "the"); fixers changed PRD to the source form, correct side |
| A1-05 F-02 AC-D/CF ID split | blocker | FIXED | 6 AC-D rows added, MoSCoW+AC columns, CF rows rewritten as aliases |
| A1-05 F-03 FOR_REPAIR spelling | major | FIXED | stored-value note in prd FR-010, rtm FR-010/CF-02/AC-D1, UC-05 |
| A1-05 F-04 method spelling | major | FIXED | room_based/occupancy_day in prd FR-004, rtm FR-004, UC-02A |
| A1-05 F-05 AVAILABLE vs clear | major | FIXED | rtm FR-023 + UC-06 steps now `clear`; C5 stays open to G1 |
| A1-05 F-06 module mismatch | major | FIXED | RTM Cross=M-CORE legend; FR-018/019 M2 both sides; FR-007 Cross both sides; FR-008 M-CORE/Cross |
| A1-05 F-07 FR-008 two roles | major | FIXED | rtm FR-008 now landlord/admin/tenant |
| A1-05 F-08 classification set | major | FIXED | rtm FR-011 stored values |
| A1-05 F-09 16+14 count | major | FIXED | prd M2 line: 14 source entities folded to 9 (T17-T25) |
| A1-05 F-10 billed vs posted | major | FIXED | UC-02 steps use `posted`; C3 kept as open-item flag only |
| A1-05 F-11 overdue stored | major | FIXED | derived wording in prd FR-014, rtm FR-014/CF-06/AC-D5 |
| A1-05 F-12 test-ID families | major | FIXED | legend in rtm header (CAP-1 = API-CAP-1 etc.) |
| A1-05 F-13 bare FR8 refs | major | DROPPED | 2 ref-cells unchanged (constraints 241, 251) + prose hits (constraints 304/319/320, DD 42/857); zero of 7 replaced |
| A1-06 F-01 no SQL pack | blocker | QUEUED | PA-09 OPEN |
| A1-06 F-02 no ERD renders | blocker | QUEUED | PA-10 OPEN |
| A1-06 F-03 enforcement split | major | DROPPED | DD sec-6 still defers to catalog; no summary table, no graded-set admission |
| A1-06 F-04 UC diagram not drawn | major | QUEUED | PA-11 OPEN |
| A1-06 F-05 freeze sheet | major | DEFERRED | MoSCoW column landed as TBD(G1) + open register in rtm sec-7 note; sheet itself absent |
| A1-06 F-06 ERD spec gaps | major | DROPPED | erd-draft.md untouched (not in diff); weak/associative marks, legend, full inventory missing |
| A1-06 F-07 no UNF exhibits | major | DROPPED | normalization has no before/after exhibits |
| A1-06 F-08 no txn SQL | major | QUEUED | rides PA-09 (row text names the txn script); nothing landed yet |
| A1-07 F-01 create-vs-exists | blocker | FIXED | change-log.md landed (2 rows); C09 cards reframed verify-and-amend (C09:351/383/415) |
| A1-07 F-02 RTM column war | blocker | DEFERRED | 10-col freeze (MoSCoW+AC added, TBD G1); NFR candidates in sec-7 note not rows; full freeze rides PA-14 |
| A1-07 F-03 orphan count | major | FIXED | repo side: row classes, umbrella rule, CF aliases defined; checker update is C09-side |
| A1-07 F-04 glossary | major | DROPPED | no glossary in prd or TASK-007 scope change found |
| A1-07 F-05 erd.md name | major | DEFERRED | rename at freeze per A1-13 F-17; drafts still erd-draft.md |
| A1-07 F-06 damage-flow name | major | DEFERRED | same freeze-rename gate; still damage-flow-draft.md |
| A1-07 F-07 reschedule | major | DEFERRED | deck + normalization + C09 (TASK-004/G0 Oct 10) fixed; erd/damage drafts still print Oct 3 (Phase-0, out of A1-09 scope) |
| A1-07 F-08 AGENTS table | major | DROPPED | AGENTS.md untouched; rtm/data-dict still mislabeled Phase-1-vs-exists |
| A1-07 F-09 citext unowned | major | QUEUED | via PA-01 |
| A1-07 F-10 space_snapshot | major | DROPPED | no payload schema in DD T16 or TASK-017 agenda found |
| A1-07 F-11 orphan layers | major | DROPPED | no UI/API/dev-standards card or not-scheduled note found |
| A1-07 F-12 care-test owner | major | DEFERRED | rtm sec-4.2 + sec-7 state author-or-waive before G3; owner still TBD |
| A1-07 F-13 B-01 override | major | DROPPED | UC-06 + actor table still present override as settled; no B-01 pending marker |
| A1-08 F01 14-table count | major | FIXED | prd M2 line + PROP:154-169 and C01:692-697 cites |
| A1-09 L-01 false Presented | major | FIXED | normalization status now "For the 2026-10-10 presentation" |
| A1-09 L-02 deck date | major | FIXED | slide reads October 10, 2026 |
| A1-09 L-03 legacy-name rule | major | FIXED | rule narrowed (slide-1 formerly line; notes/Q&A may cite); slide-4 scrubbed to rental-side wording |
| A1-10 #1 27-ID count | major | QUEUED | PA-12 OPEN; repo wording fixed ("27 gap BRs yielding 25 proposed IDs") in rtm sec-7 |
| A1-11 A11-01 BR links | blocker | QUEUED | PA-13 OPEN; interim sec-6 candidate table (28 rows) added, links not yet merged |
| A1-11 A11-02 AC-D trace | major | QUEUED | PA-14 OPEN; AC-D rows + AC column landed, NFR section pending |
| A1-11 A11-03 MO/RES shorthand | major | FIXED | FR-007 cell now API-MO-1/2, API-RES-1/2, Q6 |
| A1-11 A11-04 FR-024 tests | major | QUEUED | PA-15 OPEN; API-IDEM-KEY-1/2 proposed in cell + sec-7 note |
| A1-12 F-01 care-beat host | blocker | QUEUED | PA-02 OPEN |
| A1-12 F-02 final-bill creator | major | QUEUED | PA-03 OPEN; deck discloses as known open item |
| A1-12 F-03 two demo charges | major | QUEUED | PA-04 OPEN; deck discloses as known open item |
| A1-12 F-04 evidence host | major | QUEUED | PA-05 OPEN |
| A1-12 F-05 baseline pointer | major | QUEUED | PA-06 OPEN |
| A1-12 F-06 zero prev-balance | major | DROPPED | DD:802 keeps "six-line 5550 statement" while ck_bill_item_amount stays <> 0; no display-only ruling |
| A1-13 F-01 freeze vehicle | blocker | QUEUED | PA-07 OPEN; change-log starter landed (repo part done), rulings open |
| A1-13 F-02 decisions/ empty | blocker | QUEUED | PA-08 OPEN |
| A1-13 F-03 dev-standards | major | DEFERRED | wave-kickoff item per A1-13 verdict (order: dev-standards first); nothing landed |
| A1-13 F-04 verify pack | major | DEFERRED | same kickoff order; scripts/ dir still absent |
| A1-13 F-05 runbook | major | DEFERRED | needed before first apply, not first draft; absent |
| A1-13 F-06 merge-log | major | DEFERRED | freeze-auditability item in kickoff order; absent |
| A1-13 F-07 final renders | major | QUEUED | erd + UC diagram via PA-10/PA-11; damage-integration-flow final rename rides freeze (A1-13 F-17) |
| A1-13 F-08 golden fixture | major | FIXED | DD:802 reworded to planned fixture; fixture lands with seeds wave |

## 2. Fixer deferred-list cross-check

No standalone fixer deferred-list files exist anywhere (folder listing + grep over `.commandcode` for fixer/deferred artifacts: only C07 Group 12 and doc-inline markers). The deferral record is: 15 PA rows (all OPEN) + inline OPEN/CANDIDATE/TBD(G1) markers + deck "Known open items" + rtm sec-6/sec-7 + change-log starter. Cross-check result: 5 deferred items need a C01/C02/C09 ruling but have NO C07 row and should get one:

1. A1-04 F04 grant-delete CASCADE (needs OD-5 ruling).
2. A1-04 F08 deposit sign convention (needs OQ5/Table-B ruling).
3. A1-12 F-06 zero prev-balance display-only ruling (needs C01/C02 ruling; currently DROPPED, should be QUEUED).
4. A1-07 F-10 space_snapshot payload (needs C01 ruling + TASK-017 agenda).
5. A1-07 F-11 orphan UI/API/dev-standards layers (needs C09 assign-or-defer note).

Wave-kickoff items A1-13 F-03..F-06 are tracked by A1-13's ordered list (acceptable without C07 rows, but fragile; one row each is cheaper than a lost item).

## 3. Fix-introduced-issue sample (10 regions via git diff)

1. PRD A5 rewrite vs source: PASS. Both files now byte-match 01-PRD:48-53 ("...lands on final statement", no "the"); fixers changed the correct side.
2. RTM sec-6 new INV IDs: PASS. INV-AUTH-007..019 and INV-OCC-004 all resolve in C08 Table B (C08:122, 160-173); not invented.
3. Count drift: CONSISTENT BY DESIGN. catalog=168/mechanisms=7 unchanged; index_rows 38 -> 40 (2 F07 rows, expected line updated); DD 25/5/3; RTM 37 -> 43 rows (+6 AC-D). All scripts reproduce.
4. F24 residual: 5 UQ rows still carry meaningless `D` (uq_billing_cycle_property_period, uq_bill_cycle_tenancy, uq_bill_item_key, uq_utility_allocation_charge_tenancy, uq_verified_charge_inspection_tenancy). Reviewer named 2 (fixed); 5 siblings remain.
5. F-13 unaddressed: bare `FR8` in 2 ref-cells + prose (sec-1 R9 list).
6. Module alignment: PASS. PRD 5.4 M-CORE vs RTM Cross reconciled by the Cross=M-CORE legend in all three requirements docs.
7. Hygiene: PASS. All 8 touched files: 0 non-ASCII, 0 em/en-dash (byte scan).
8. C09 companions: PASS. Verify-and-amend reframes (C09:351/383/415) and Oct-10 propagation (G0 slice, TASK-004) landed.
9. A11-13 respected: AC-A4/AC-A5 keep frozen shorthand + legend; anchor cells untouched. PASS.
10. New oddity (minor, not a defect): FR rows' AC cells carry A-anchors (e.g. FR-006 -> A5) with no stated source; AC rows' AC cells self-reference (AC-A1 -> A1). Harmless but unsourced; confirm against C08 seed at G1.

No broken references found in the sample; one stale-pointer class (FR8) and one incomplete cleanup (UQ/D) pre-date the fixes and were only narrowed, not introduced.

## 4. Go / no-go for filing the pull request

Verdict: NO-GO as-is; GO once the condition list below is closed. The fix wave is large and honest (37 fixed, counts consistent, hygiene clean, C09 companions landed), and all 6 demo/academic blockers that need artifacts are queued with owners (PA-07..PA-11, PA-13). But 10 findings were silently dropped, and 5 ruling-type deferrals lack C07 rows; filing the PR now bakes the drops into the baseline.

Condition list (in priority order):

1. One-line-class fixes, do now: A1-05 F-13 (7x FR8 -> FR-008); A1-12 F-06 (rule zero prev-balance display-only, restate "five stored lines + derived zero"); A1-07 F-13 (mark UC-06 override pending B-01); A1-07 F-04 (glossary line in TASK-007 scope or PRD).
2. Add 5 C07 Group-12 rows: F04, F08, F-06-demo, F-10, F-11 (sec-2 list above).
3. Academic set: either fix A1-06 F-03/F-06/F-07 in-doc or record them as wave-kickoff rows with owners (F-08 already rides PA-09).
4. Record A1-07 F-08 (AGENTS.md status table) and F-05/F-06 freeze renames as G1-gate rows so they are not re-found next cycle.
5. Re-run the three count scripts + byte scan after the edits (baseline: 168/7/40, 25/5/3, RTM 43 rows, zeros).

(End of sweep.)

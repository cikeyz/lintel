# RV2 - Post-fix consistency verification (C01..C11)

Verifier agent, consolidation swarm. Run 2026-10-03 02:48 (Asia/Manila).
Read-only audit of `.commandcode/plans\DBMS-MERGED-PROJECT-CONSOLIDATION\` C01 through C11 (fix-wave notes present in C01, C02, C03, C04, C05, C06, C07, C09, C10, C11; C08 carries no fix-wave note).
This file is the only write. No audited file was edited.

Method: PowerShell `Select-String` / `[regex]::Matches` counts over the 11 files, plus targeted line reads for every cited anchor. Counts below are script-computed, not eyeballed. ASCII only, no em dashes.

---

## 1. Module name script-count (per file)

| File | Lintel Ledger | Lintel Upkeep | Lintel (any) |
|---|---|---|---|
| C01-fused-schema.md | 1 | 1 | 8 |
| C02-data-build.md | 0 | 0 | 2 |
| C03-contracts.md | 4 | 9 | 16 |
| C04-modules-ownership.md | 9 | 9 | 23 |
| C05-workflows.md | 0 | 0 | 4 |
| C06-architecture.md | 7 | 7 | 35 |
| C07-fix-register.md | 1 | 1 | 17 |
| C08-requirements.md | 0 | 0 | 5 |
| C09-implementation.md | 4 | 4 | 14 |
| C10-phase0.md | 5 | 8 | 24 |
| C11-ui-brand.md | 5 | 6 | 22 |

Total: Lintel Ledger 36, Lintel Upkeep 49.

Where the locked names are stated as display names (Option B, locked 2026-10-02): C03:11 and C03:77, C04:46/65-68/397/399-418, C06:5/347/585, C09:4/44/83-84/136, C10:61/154, C11:4/144/150-153/165/169. C02, C05, C08 carry no display-name slot (code identifiers `rent`/`care`/`M1`/`M2` only, permitted by C04:418).

Remaining stale Option A/B and generic-naming instances: findings M-1, M-2, M-3, M-4, M-5, M-6 below.

---

## 2. Findings table

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| M-1 | C01 still says module naming is open, contradicting the 2026-10-02 lock | High | C01:13 "module naming Option A vs B still open per brand-guide.md:65"; contradicts C04:399, C06:585, C11:144 | Rewrite C01:13 to "module naming LOCKED 2026-10-02 Option B (brand-guide.md:65)" |
| M-2 | C01 open-decision row OD-10 treats the pick as pending and takes no position | Medium | C01:776 "C01 takes no position beyond noting the pick must land before UI freeze" | Mark OD-10 CLOSED (Option B picked 2026-10-02, no schema impact) or delete the row |
| M-3 | C07 register row K-04 still reads "still open" with status OPEN; the fix wave closed it everywhere else | High | C07:21 status OPEN; C07:230 script-count says "CLOSED 1 (K-11)"; C11:144 and C11:165 both say "K-04 closed"; C04:399 "the team picked Option B" | Set K-04 disposition ALREADY-FIXED and status CLOSED; re-run the C07 count line |
| M-4 | C10 header still calls guide:56-65 an open item | Low | C10:12 "module naming open item 56-65"; contradicted inside the same file at C10:61 and C10:154 | Change to "module naming item 56-65 (locked Option B)" |
| M-5 | C08 open-question row still lists the product name as a candidate needing a name ADR; C08 records no module-naming lock despite K-04 routing to it | Medium | C08:356 "Name / Lintel is the consolidation brief's working name / [CANDIDATE] / name ADR"; lock at C06:355, C09:44, C11:6; K-04 APPLY route C07:9 | Close the C08:356 row as LOCKED (2026-10-02) or replace it with the module alias line from C03:77 |
| M-6 | C05 internal module map uses five generic flow modules and asserts no Lintel internals, with no link to the canonical three-module map | Medium | C05:49-59 "Five modules own the flows: Tenancy, Space, Billing, Condition, Maintenance" and "no source names Lintel internals"; canonical map C04:65-69 (M-RENT / M-CARE / M-CORE) | Add one line mapping the five flow groups to M-RENT/M-CARE/M-CORE and to Lintel Ledger/Upkeep, or relabel the section as flow grouping, not modules |
| O-1 | C04 says the outbox is retired with the wire, i.e. fully deleted | High | C04:132 "outbox/inbox/space_seq ... retire them as wire machinery"; C04:436 "inbox / outbox / space_seq writer rules ... Two-system plumbing; retire"; zero occurrences of RETAINED in C04; canonical stance C03:12, C03:280, C01:100, C02:238, C06:65/185 | Split the bullet and the moot-table row: inbox/space_seq retired, outbox RETAINED (reminder topic only) as the internal worker mechanism |
| O-2 | C05 says outbox rows in the billing transaction were replaced by post-commit domain events, while its own heading still lists outbox and the reminder worker still sends post-commit | Medium | C05:363-364 "with outbox rows replaced by post-commit domain events"; C05:440-441 "outbox node replaced by post-commit events"; C05:351 heading "... allocations, outbox"; C05:1596-1597 worker sends post-commit; contradict C02:229/C02:246 and C03:257 which keep the outbox insert in the billing tx | Restate C05 F3.4 step 5 and the diagram note as "outbox row (reminder) written in tx, dispatched post-commit" per the canonical stance |
| O-3 | C02 verify query still branches on an already-ruled flag form | Low | C02:477 "if C01-FLAG-06 keeps the 08 form, group by (cycle_id, tenancy_id, item_key)"; C01:740 ruled ADOPT (bill_id, item_key) | Drop the 08-form branch or mark it superseded by C01 FLAG-06 |
| D-1 | C09 TASK-006 still waits on a scheme A vs scheme B docs-layer ruling that the fix wave already recorded | Medium | C09:329 "Depends on: Carl's ruling on scheme A ... vs scheme B"; C09:335 rename branch; C09:339 "closed or carried"; contradicts C07:212 K-11 (canonical = committed skeleton, no repo folder moves, CLOSED) | Rewrite TASK-006 to apply the recorded K-11 ruling (scheme A shape: record only, zero renames) |
| D-2 | C07 doc-layer rows B-05, K-05, K-07, K-08, K-09, K-10 remain OPEN although K-11 declares the ruling executed against them | Medium | C07:126, 208-211 all status OPEN; C07:212 K-11 "This ruling is the scheme choice K-05/K-07..K-10 and the brand number in B-05 execute against", status CLOSED; C07:230 counts only K-11 as CLOSED | Set those six rows to CLOSED or SUPERSEDED-BY-K-11 with a note; re-run the count line |
| D-3 | Old layer names still appear in four files; all are quoted or marked historical, but see D-2 for row status | Low (informational) | C06:581 "V2-02 ... proposed 04-ui/08-brand ... Adopt the live tree ... mark V2 layer names historical"; C09:65 "Evidence lived under docs/04-qa/evidence/" (past tense, fixed to 07-testing); C10:113 "older blueprint tree numbering ... is superseded"; C07:126/208/209/210 quoted inside finding text | No text change needed outside D-2; keep quotes as-is |
| A-1 | C01 and C02 state the rewritten v_tenant_balance differently | Medium | C01:741 "v_tenant_balance aggregates SUM(bill_item.amount) per tenancy minus SUM(payment.amount)"; C01:106 and C02:227 / C02:706 omit the payment subtraction | Pick one definition; make C01:106 and C02's build instruction say "per tenancy minus SUM(payment.amount)" |
| A-2 | C01 section 10 checklist still describes the C02 revision pass as pending although C02 records it applied | Low | C01:788 unchecked item "C02 takes one revision pass for CV1-02, CV1-03, CV1-04, CV1-05, CV2 L-17"; C02:4 "Updated 2026-10-02 (fix wave): care actor FKs ... condition_record.tenancy_id added; views rewritten ... outbox topic reminder-only" | Tick or reword the item as "C02 revision pass applied 2026-10-02; verify seed gates" |
| B-1 | Brand hexes verified exact, no finding | None | See section 5 | None |

Severity scale: High = contradicts a locked decision or a canonical ruling; Medium = internal or cross-file contradiction that can mislead a builder; Low = stale wording, no build impact.

---

## 3. Consistency verdict per area

### 3.1 Module names - NOT CONSISTENT (3 high/medium stale instances)

Locked set is Option B: Lintel Ledger (M-RENT, rental/billing) and Lintel Upkeep (M-CARE, property care), locked 2026-10-02 (C04:399, C06:585, C11:144). Six of eleven files state it; C01 and C07 still state the opposite (M-1, M-3), C01's OD-10 is undecided (M-2), C10's header and C08's candidate row are stale (M-4, M-5), C05 never maps to it (M-6). Generic terms inside C01/C02/C04 rules are deliberate module-generic wording per C04:397 and are not defects. No `[BRAND-NAME]` placeholder remains in any C file (checked by regex).

### 3.2 Outbox stance - NOT CONSISTENT (2 files disagree with the canonical stance)

Canonical: outbox RETAINED as an internal worker mechanism of the single app for reminder/notification rows (topic `reminder` only); only the cross-system bridge (HTTP send, inbox dedup, seq) is retired (C03:12, C03:238, C03:280, C01:100, C01:751, C02:238, C06:65/127/185/395).

Files telling the same story: C01, C02, C03, C06, C07 (K-01 and V1-03 dispositions), C08:75/145, C09:150/159, C10:85, C11:4/55.

Files still saying fully deleted: C04 (O-1), C05 (O-2, billing-tx step and diagram note). No file presents the outbox as a live cross-system bridge; C03:207 and C03:242/244 name the old mechanism only in "dead inventory" and "Replaces" columns, which is correct.

### 3.3 Doc-layer names - MOSTLY CONSISTENT (canonical set in use; register/task residue)

Canonical set confirmed in use post-fix: 04-ui, 05-api, 06-brand, 07-testing, 08-operations, 09-development (plus unnumbered decisions/ and presentations/), recorded as K-11 at C07:212 and repeated at C06:363/581, C09:65/88/170/584-587, C10:112-113, C01:13, C03:33/51, C04:225/240.

Old names remaining, with historical marking:
- C06:581 (08-brand): marked historical, "Adopt the live tree". OK.
- C09:65 (04-qa): past tense, corrected to 07-testing. OK.
- C10:113 (04-qa, 05-ops, 06-presentations, 08-brand): explicitly "is superseded". OK.
- C07:126 (B-05), 208 (K-07), 209 (K-08), 210 (K-09): quoted inside finding text, but all four rows still status OPEN while K-11 (C07:212) is CLOSED, so the register does not itself mark them resolved (D-2). C09:329 TASK-006 still asks for the ruling (D-1).

### 3.4 C01 / C02 alignment - 3 of 4 spot checks agree, 1 differs

| Spot check | C01 | C02 | Verdict |
|---|---|---|---|
| occupancy_history.tenancy_id | T16 ruling CV1-01 NULLABLE + event-conditional CHECK (C01:70); relationship 21 partial (C01:289); DBML note (C01:501); FLAG-13 (C01:747) | C02:225 same ruling: NULLABLE, tenancy-scoped events NOT NULL, restrict/clear on vacant space NULL + space_snapshot | AGREE |
| uuid FK types for care tables | DBML: performed_by (C01:535), recorded_by (C01:546), reported_by/verified_by (C01:560,562), recorded_by (C01:574), verified_by NOT NULL (C01:585), all `uuid` refs to app_user.id | UUID FK app_user at C02:261 (inspection), 262 (condition_record), 268 (damage_report x2), 269 (repair), 270 (verified_charge NOT NULL); note "Actor FK type follows C01 (app_user.id is uuid per 09:136)" | AGREE |
| condition_record.tenancy_id | T20 "tenancy_id FK NOT NULL (baseline linkage, Reading A)" (C01:81); DBML `tenancy_id bigint [not null]` (C01:543) | C02:262 "tenancy_id BIGINT FK NOT NULL (baseline linkage, Reading A per C01 T20)" | AGREE |
| rewritten views (CV1-04) | C01:106: both views rewritten to SUM(bill_item.amount) per bill and per tenancy; C01:741 adds "v_tenant_balance ... minus SUM(payment.amount)" | C02:227 and C02:706: "aggregate SUM(bill_item.amount) per bill and per tenancy", no payment subtraction | DISAGREE on the balance view (A-1); otherwise aligned |

Related residuals: A-2 (C01 checklist still lists the C02 pass as pending), O-3 (C02 verify still branches on FLAG-06).

### 3.5 Brand - CONSISTENT, exact

| Hex | C10 count | C11 count |
|---|---|---|
| #2F4156 | 1 (C10:57) | 2 (C11:50, 80) |
| #C8C3BA | 1 (C10:57) | 3 (C11:53, 68, 86) |
| #C2603F | 1 (C10:57) | 2 (C11:51, 82) |
| #F6F3EE | 1 (C10:57) | 2 (C11:52, 76) |
| #6B8F71 | 1 (C10:57) | 2 (C11:54, 84) |
| #D9A441 | 1 (C10:57) | 3 (C11:55, 63, 85) |

All six exact, uppercase, no lowercase or near-miss variants (regex `#[0-9a-f]{6}` returned none in C10 and only #111827 in C11, which C11:70 labels as the frozen body-text hex, not a Lintel color). Other hexes in C11 (#111827, #1D4ED8, #B91C1C, #FFFFFF) each appear inside a frozen-map contrast or "not in the Lintel palette" discussion (C11:52, 63, 66, 70), so they are correctly framed. No brand finding.

---

## 4. Fix order suggested

1. O-1 (C04 outbox retired) and M-1/M-3 (naming still open in C01, C07) - these contradict locked rulings.
2. O-2 (C05 billing-tx outbox), D-1 (C09 TASK-006), D-2 (C07 row statuses), A-1 (view definition).
3. M-2, M-5, M-6, M-4, O-3, A-2 - wording and status hygiene.

## 5. Evidence of the run

Commands (PowerShell 7, working dir = this folder): `Get-ChildItem` over the 11 files, `[regex]::Matches` counts for "Lintel Ledger", "Lintel Upkeep", "Option A", "Option B", each old and new layer name, each palette hex, and `outbox`/`RETAINED`; `Get-Content` line reads for every anchor cited in section 2. Count script re-run twice with matching results; hex check run case-sensitively and case-insensitively.

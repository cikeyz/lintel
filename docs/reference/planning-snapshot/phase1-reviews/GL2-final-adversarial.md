# GL2 Final Adversarial Sweep - Lintel PR #1 (verifier 2 of 3)

Branch: `feat/phase-1-core-docs`, HEAD `fb0db09` (verified via `git rev-parse`).
Date: 2026-10-03. Write fence: this file only; everything else read-only.

## 1. Fresh citation samples (15, lines avoided from A1-08 S01-S25 and B1-07 N01-N25)

| ID | Doc claim | Source read | Result |
|---|---|---|---|
| G01 | prd.md:38 scope union JOINT:238-252 + PROP:173-182 per 04SPEC:226 | JOINT:238-252, PROP:173-182, 04SPEC:226 | RESOLVES. Both lists match; 04SPEC:226 states the union rule |
| G02 | prd.md:66 FR-025 adds 08BR:81 | 08BR:81 (BR-BILL-16) | RESOLVES. BR-BILL-16 is exactly-once per (cycle, tenancy, date), maps to FR-025 |
| G03 | prd.md:73 FR-012 "with optional photos" | 04SPEC:104 | RESOLVES. 04SPEC:104 carries "optional photos" verbatim |
| G04 | prd.md:78 FR-017 covers C-M2-01 to C-M2-14 (06BRIEF:206-219) | 06BRIEF:206, 06BRIEF:219 | RESOLVES. :206 is C-M2-01, :219 is C-M2-14 |
| G05 | prd.md:84 FR-007 cites C08:98 | C08:98 | RESOLVES. C08:98 is the FR-007 umbrella row |
| G06 | prd.md:93 FR-008 cites C03:286, C03:326 | C03:286, C03:326 | RESOLVES. :286 scope predicate in same SQL; :326 same-SQL scope helper |
| G07 | prd.md:100 continuity cites C08:272-276 | C08:276 | RESOLVES. :276 is NFR-AVAIL-006 restore completeness; range extension justified |
| G08 | use-cases.md:433 UC-04B extend-only fragment; :442-443 extend arrows | File-internal | RESOLVES. Fragment table, relationship table, and drawing step 3 agree |
| G09 | data-dict:781 app_user.status row (new) | 09:136, C01:620 | RESOLVES. 09:136 carries the CHECK vocab; C01:620 carries no CHECK; row discloses the gap |
| G10 | data-dict:792 UNIQUE (verified_charge_id) on bill_item (C01:432) | C01:432 | RESOLVES. C01:432 carries the unique link note |
| G11 | constraints-index:55-56 uq_ form supersedes C02:271 uq_billitem name | C02:271, catalog :143 | RESOLVES. C02:271 names uq_billitem_verified_charge; catalog row :143 carries uq_bill_item_verified_charge |
| G12 | data-dict T18 cites C02:253 (was :253-254) | C02:253-254 | RESOLVES. T18 content lives at :253; :254 is the retired-classification record |
| G13 | normalization:200 method weights cite 12:15 | 12:15 | RESOLVES. 12:15 carries equal 1/N, room 1/M, occupancy d/D, pct_bp/10000 |
| G14 | normalization:509 Exhibit A adds bill_id nullable on deposit_settlement (C01 T15) | C01:69 | RESOLVES. C01:69 states bill_id nullable FK |
| G15 | deck:263 A2 anchor cites DD:711; deck:423 cites C05:579-585 | DD:711, C05:579-585 | RESOLVES on content. DD:711 is the five-stored-plus-zero reading; C05:579-585 is the worked 1205 reference. Citation line slip filed as M02 |

Score: 15 of 15 resolve on content. Zero invented claims in the round-2 deltas.

## 2. Changed-region hunt (diff 0024eae..fb0db09, 9 files)

Re-read every hunk. New cites check out: C08:98 (FR-007), C03:286/326 (FR-008),
04SPEC:104 photos (FR-012), 06BRIEF:206-219 (C-M2-01..14), C01:223 (A1 grouping),
C01:66 (property default), C01:199 + C01:205-209 (V3-08, V3-14..18 shifts, all land
correctly), C02:505-539 (Q6 probes), FLAG-01..18 range (FLAG-18 exists at C01:752).
Cross-doc consistency holds: prd AC-D1/D3 anchor additions match rtm AC-D1/D3 FR
lists; rtm FR-024 absorbs BR-RES-04/05 (their 08 home); the three header-exception
links (FR-001/BR-RES-07, FR-006/BR-AUTH-15-16, FR-015/BR-DMG-03) match the rtm:37-40
exceptions paragraph exactly; UC requirement lines now name 22 of 25 FRs with only
the declared FR-013/014/016 exclusions. UC-02:110 uses charge_id (B09-09 fixed);
UC-06 extend arrow corrected (B09-04 fixed).

## 3. Count scripts and scans (re-ran, observed output)

- DD: T=25, I=5, V=3. erd.dbml: Table=30, T-markers=25. All pass.
- Catalog: 168 rows = pk 30 + uq 28 + fk 61 + ck 46 + ex 3. Pass.
- RTM: FR 25 + AC 12 + CF 6 = 43; section 6 BR rows 28. Pass.
- ASCII/em-dash scan over all six Phase 1 docs + constraints-index + deck-source:
  nonAscii=0, emdash=0 on every file. Pass.

## 4. Straggler verification

| Straggler | Status at fb0db09 |
|---|---|
| six-line wording | GONE as defect. Sole hit is DD:810, which is the B3-06 prescribed disclosure (C02:402 still reads six-line; storage follows ck_bill_item_amount; tracked at C07 PA-18, verified present at C07:268). Deck "is a line too" claim restated to display-only at deck:262-263 |
| UQ `D` cells | GONE. All 28 `uq_` rows carry `-` in the action columns, including the 5 AV2-named rows |
| `2026-10-03-representation` | GONE. Zero hits repo-wide; README points at `2026-10-10-representation` |
| deck `October 3` | GONE. Title reads October 10; sole remaining hit is the legit status note "rescheduled from Oct 3" |
| `AVAILABLE` deck step 11 | GONE. Step 11 reads `clear`; remaining hits are lowercase color semantics and an "unavailable" substring |
| bare FR8 | NOT GONE. One hit persists at erd-draft.md:372 ("breaks FR8 scope"). All constraints-index and DD hits are fixed. Filed as M01 |

## 5. Findings

| ID | Severity | What is wrong |
|---|---|---|
| J01 | major, NO-GO | rtm.md:64 FR-012 AC cell reads `AC-D3` only, but AC-A5 (rtm.md:100) and prd.md:112 both anchor FR-012 under A5. B09-01 ordered three cell fixes; FR-006->A3 and FR-003->A2 landed, the FR-012->add-A5 leg did not. Same contradiction class B09-01 rated major: the FR cell under-reports a frozen anchor. Fix: `AC-D3` becomes `A5, AC-D3` on the FR-012 row; touch nothing else |
| M01 | minor | Bare `FR8` at erd-draft.md:372 (merge-log V3-01 row). Unambiguous in context, but the straggler criterion fails strictly. Fix: `FR-008` |
| M02 | minor | deck-source.md:263 cites `rtm.md:94` for the A2 anchor; file line 94 is the section 4.1 table header, the AC-A2 row is rtm.md:97. New round-2 slip in speaker notes. Fix: cite rtm.md:97 |
| M03 | minor (carried) | B1-07 D02/D03/D04 still open: UC-01:57 carries no [INF] marker; UC-02:103/115 uses `posted` on C05-billed cites (mitigated but not closed by the new C3 disclosure); UC-06:342 still cites C05:1333-1343 instead of C05:1404-1413 |

## 6. Verdict

CONDITIONAL NO-GO. One major-residual cell defect (J01) blocks the greenlight:
fix the FR-012 AC cell, then go. Everything else is genuinely clean: 15 of 15
fresh citations resolve, all counts recompute exactly, ASCII scans are zero, and
five of six stragglers are verified gone. M01-M03 ride the same one-line fix pass.

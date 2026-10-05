# B1-08 - Numeric Truth Review, Round 2 (Phase B, reviewer 8 of 14)

Scope: Lintel PR #1 (`cikeyz/Lintel`), branch `feat/phase-1-core-docs`, HEAD `0024eae`.
Confirmed via `gh pr view 1`: headRefOid `0024eaea4c7aa9599e116a22a6d53cff6ffa5b0b`, state OPEN.
The six Phase 1 docs at this commit:

- `docs/01-requirements/prd.md`
- `docs/01-requirements/rtm.md`
- `docs/01-requirements/use-cases.md`
- `docs/02-data/constraints-index.md`
- `docs/02-data/data-dictionary.md`
- `docs/02-data/normalization.md`

Date: 2026-10-03. Method: every count recomputed by script (PowerShell) against the
files themselves and the cited anchors (`08-business-rules.md`, `09-invariants.md`,
`C01-fused-schema.md`, `C02-data-build.md`, `C07-fix-register.md`, `C08-requirements.md`,
`erd.dbml`, `01-PRD.md`); every monetary value recomputed arithmetically. Verification
level: each script was run and its observed output read, not exit-code only. The six
docs and all anchors were read-only; the only file written is this one.

## 1. Findings

| # | File:line | Claim | Actual computed value | Severity |
|---|---|---|---|---|
| 1 | `data-dictionary.md:178` | `monthly_rent numeric(12,2)` described as "Integer centavos; never float" | Wording-only, no value error: the column stores peso decimals (seed 4000-4200); integer centavos is the code/wire convention with conversion at the DB boundary (INV-MONEY-001, `constraints-index.md:365`). This is round-1 A1-10 minor #3, unchanged by the fix wave and not tracked in C07 or AV2. Suggested wording: "integer centavos in code, NUMERIC(12,2) at the DB boundary". | minor (advisory) |

No count or monetary mismatch was found against any recomputed value. No blocker, no major.
The round-1 major (27 gap invariant IDs) and round-1 minor #2 (PK exception list) are both
fixed and re-verified below.

## 2. Verified counts (all pass)

| Claim | Where claimed | Recomputed value | Method |
|---|---|---|---|
| 25 domain tables | data-dictionary:12; normalization:44 | 25 | `^## T\d\d ` count = 25 (T01-T25); erd.dbml `^Table ` = 30, `^// T\d` = 25 |
| 5 infra tables | data-dictionary:13 | 5 | `^### I\d\d ` count = 5 (I01-I05) |
| 3 views | data-dictionary:15 | 3 | `^### V\d ` count = 3 (V1-V3) |
| 30 total tables | data-dictionary:14; normalization:405 | 30 | erd.dbml `^Table ` = 30; C01:692-697 (30 named / 25 / 5 / 30 blocks / 3 views / 5 folds) |
| Constraints catalog = 168 | constraints-index:468 | 168 | Documented script verbatim: `catalog=168 mechanisms=7 index_rows=40`; independent 2.1 row count 168 = pk 30 + fk 61 + uq 28 + ck 46 + ex 3 |
| Mechanisms = 7 | constraints-index:468 | 7 | Section 2.2 rows = 7 (trigger, INSERT-only, guard, REVOKE, no-delete, views, extension) |
| Index rows = 40 | constraints-index:468 | 40 | Documented script `index_rows=40`; independent section 3 data rows = 40 (38 at freeze start + 2 deposit_settlement rows) |
| RTM rows = 43 | PR #1 description; task brief | 43 | 25 FR + 6 AC-A + 6 AC-D + 6 CF = 43; plus the disclosed 28-row strict-BR section (71 data rows total) |
| FR IDs = 25 | prd section 5; rtm | 25 | Distinct `FR-\d{3}`: prd = 25, rtm = 25, sets identical, contiguous FR-001..FR-025, no gaps or duplicates |
| Use cases = 6 | use-cases | 6 | `^## UC-\d\d ` count = 6; actor table = 5 rows (A1-A5) |
| Invariants = 28 | prd:129; constraints-index section 4 | 28 | 09-invariants distinct INV IDs = 28 (56 rows = index + detail); C08 Table A rows = 28; constraints-index section 4 rows = 28; ID sets equal |
| Business rules = 143 / 108 strict / 13 conflicts | prd:128 | 143 / 108 / 13 | 08BR `^\| BR-` = 143; last column `Y` = 108; conflict table C1..C13 = 13; per-domain sum = 143 (AUTH 23, BILL 17, UTIL 17, INT 18, DMG 13, OCC 12, PAY 7, RES 7, TEN 7, INSP 6, MNT 6, COND 5, STMT 5) |
| 27 gap BRs / 25 proposed IDs | prd:130; rtm:174-176 | 27 / 25 | C08 Table B = 27 rows, 27 INV mentions, 25 distinct; INV-AUTH-003 and INV-MNT-001 each reused once; proposed set matches the stated list |
| RTM strict-BR section = 28 | rtm:135 | 28 | All 28 rows Y-flagged; independent expansion: 40 strict BRs uncited in RTM cells minus 12 retired (AUTH-23, INT-01/02/06/07/08/09/10/13/14/15/16) = 28, set matches |
| 30 relationships | data-dictionary:795 | 30 | C01:267-299 numbered items = 30 |
| C07 data rows = 192 | C07 Counts section | 192 | Recount: 192 data rows, 277 file lines; OPEN 144 / SUPERSEDED 3 / MOOT 32 / VERIFIED 8 / REJECTED 3 / CLOSED 2 = 192; Group 11 = 10 OPEN rows; Group 12 PA rows = 23 |
| PK types | data-dictionary:789 | 26 bigint + 4 exceptions | erd.dbml: 26 bigint identity, 2 uuid (app_user, sessions), 1 bigserial (audit_log), 1 composite (user_property_access); DD:789 exception list correct (round-1 minor fixed) |
| Enforcement split | data-dictionary:800-802 | 20 / 23 / 2 of 28 | Row lists counted with range expansion: DB 20, service 23, test-only 2 (layers overlap by design) |
| Migrations T01-T25 | data-dictionary:29 | 10 migrations, 25 tables | 002=T01-04, 003=T05-07, 004=T08-16, 007=T17-18, 008=T19-20, 009=T21-23, 010=T24-25 = 4+3+9+2+2+3+2 = 25; 005/006 infra; 001 extension only |
| argon2id m=65536, t=3, p=1 | prd:99; data-dictionary:783,846 | consistent | Matches C08:235 correction (p=1) |
| Non-ASCII = 0, em dash = 0 | constraints-index:474-475 | 0 / 0 | Documented script on constraints-index; no non-ASCII seen in the scanned outputs |

## 3. Monetary verification (all pass)

| Item | Claim | Recomputation |
|---|---|---|
| A1 split (prd:108, rtm:93, normalization section 11, use-cases UC-02B) | 3000/6 = 500 each; 2400/4 = 600 each; 900 x1; totals 1100/1400/500 | 3000/6=500; 2400/4=600; master 500+600=1100; BR2 500+900=1400; BR3 500+0=500. Exact |
| A2 statement (prd:109, rtm:94, use-cases:155-157, data-dictionary V1) | 4000+500+600+200+250+0 = 5550 | Sum = 5550. Exact; zero prev-balance line display-only per ck_bill_item_amount <> 0 |
| Water / internet shares | 1200/6=200; 1500/6=250 | Exact |
| Core allocation sum (data-dictionary:806) | 6300.00 | 3000+2400+900 = 6300. Exact; all five charges = 9000 |
| Allocation rows (data-dictionary:381, C02:354) | 23 for 5 charges | 6+4+1+6+6 = 23. Exact |
| seed_unit1205 (data-dictionary:806 vs C02:340-355, AC-5) | 1/1/3/6/6/6/6/1/5/3/23/6 | Matches C02 table row for row (12 values) |
| seed_demo_sec13 (data-dictionary:807 vs C02:375,393, AC-6) | 4/6/14/14/14; combined 5/9/20/20/20; 20 bills | 1+4=5 units; 3+6=9 rooms; 6+14=20 beds/tenants/tenancies; 6+14=20 bills. Exact; care beats match C02:381-389 |
| Remainder tiebreak (normalization:203,496-499, C02:368) | 120500c/6 = 20083c rem 2; two get 20084c, four get 20083c; float 200.83x6=1204.98 fails by 2c | 6x20083=120498, rem 2; 2x20084+4x20083=120500; 200.83x6=1204.98, shortage 0.02 = 2c. Exact |
| Deposit sample (data-dictionary:424, C02:387) | hold 4000 / apply 1500 / refund 2500 | 1500+2500 = 4000. Consistent |
| Verified charge demo (data-dictionary:625) | 1500.00 | Consistent with C02:386 |
| Q5 payments (constraints-index:428, C02:503) | paid 5550.00, balance 0.00 | 3000+2550 = 5550. Exact |
| Q1a snapshot (constraints-index:421, C02:440) | 4/4, 1/1, 1/1, unit total 6 | 4+1+1 = 6. Exact |
| Money gates (constraints-index:442) | 1100.00 / 1400.00 / 500.00 / 5550.00 | All exact above |
| A1-A6 frozen text | "numbers exact" (rtm:85-89) | Numeric content byte-matches `01-PRD.md:48-53` |

Unit scan: every peso figure in the six docs matches its centavo counterpart where both
appear; no unit-mixing arithmetic error found. The only units wording item is finding 1.

## 4. Verdict

**approve-with-comments.** Every mandated count (tables 25/5/3, constraints 168/7/40,
RTM 43 rows, FR 25, use cases 6, invariants 28, BR 143/108, C07 192 data rows) and every
monetary value recompute exactly at HEAD 0024eae. The round-1 major (27 gap invariant IDs)
and round-1 minor (PK exception list) are fixed; no new mismatch. One minor advisory
comment stands: the `data-dictionary.md:178` centavo wording (finding 1), optional wording
fix, no numeric impact.

## 5. Commands run (evidence)

- constraints-index documented script, verbatim: `catalog=168 mechanisms=7 index_rows=40`;
  non-ASCII 0, em dash 0. Independent row parse: 2.1 = 168 (pk30 fk61 uq28 ck46 ex3),
  2.2 = 7, section 3 = 40.
- data-dictionary: T=25, I=5, V=3; enforcement split rows expanded = 20/23/2; C07 cite
  rows = 10 OPEN.
- erd.dbml: `^Table ` = 30, `^// T\d` = 25; PK audit = 26 bigint + 2 uuid + 1 bigserial
  + 1 composite.
- rtm.md: FR rows 25, AC-A 6, AC-D 6, CF 6 (total 43), BR section 28; FR set equality
  with prd; BR range expansion: 40 strict uncited minus 12 retired = 28.
- use-cases: UC headings 6, actor rows 5.
- 08-business-rules: 143 rows, 108 Y, C1..C13 = 13, per-domain sum 143.
- 09-invariants: 56 rows, 28 distinct IDs; C08 Table A = 28 rows, Table B = 27 rows /
  25 distinct; constraints-index map set equal to 09 set.
- C07: 277 file lines, 192 data rows, statuses 144/3/32/8/3/2; Group 11 = 10 rows all
  OPEN; PA rows = 23.
- Monetary recomputation: listed in section 3 (division, sums, remainder, seed vectors,
  combined totals, Q5, deposits).

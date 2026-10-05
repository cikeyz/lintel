# A1-10 - Numeric Truth Review (Phase A, reviewer 10 of 13)

Scope: the six Phase 1 core docs at commit `fd147b4` (branch `feat/phase-1-core-docs`):

- `DBMS/Project/04-Joint-Project/docs/01-requirements/prd.md`
- `DBMS/Project/04-Joint-Project/docs/01-requirements/rtm.md`
- `DBMS/Project/04-Joint-Project/docs/01-requirements/use-cases.md`
- `DBMS/Project/04-Joint-Project/docs/02-data/constraints-index.md`
- `DBMS/Project/04-Joint-Project/docs/02-data/data-dictionary.md`
- `DBMS/Project/04-Joint-Project/docs/02-data/normalization.md`

Date: 2026-10-03. Method: every count claim recomputed by script (PowerShell) against
the files themselves, and against the cited anchor (`08-business-rules.md`,
`09-invariants.md`, `C02-data-build.md`, `C07-fix-register.md`,
`C08-requirements.md`, `C01-fused-schema.md`, `erd.dbml`). Every monetary value
recomputed arithmetically. Units audited (centavos vs pesos). The six docs and
the anchors were read-only; the only file written is this one.

## 1. Findings

| # | File:line | Claim | Actual computed value | Severity |
|---|---|---|---|---|
| 1 | `rtm.md:92` (and `prd.md:150`) | "the 27 gap invariant IDs" ... "the 27 gap invariants ... freeze at G1" | C08 Table B has 27 rows (27 strict BRs, verified) but only 25 distinct candidate INV IDs: INV-AUTH-001..020 (20) + INV-RATE-001, INV-DEP-001, INV-ALLOC-005, INV-MNT-001, INV-INSP-001 (5). Two IDs repeat: INV-AUTH-003 is reused by BR-AUTH-03 and BR-STMT-04; INV-MNT-001 is reused by BR-DMG-13 and BR-MNT-01. The rtm parenthetical itself implies 25 (20 AUTH + 5 named). C08:354 says "27 strict BRs without an INV row". | major |
| 2 | `data-dictionary.md:789` | "every base table carries a surrogate PK (bigint identity except app_user/sessions uuid and audit_log bigserial)" | 30 base tables; non-"bigint identity" PKs = 4, not 3. `user_property_access` PK is the composite `(user_id, property_id)` (user_id uuid, not a surrogate); the exception list omits it. Bigint-identity PK tables = 26 (25 domain + outbox). | minor |
| 3 | `data-dictionary.md:178` | `monthly_rent numeric(12,2)` described as "Integer centavos; never float" | The column type and the seed values are peso-denominated decimals (monthly rent 4000-4200, statement 5550.00). The repo convention is integer centavos in code, conversion only at the DB boundary (`constraints-index.md:340`). As written the description asserts the stored value is an integer in centavos, which contradicts `numeric(12,2)` + the peso figures. | minor |
| 4 | `prd.md:80` | FR-018: verified charge "carries inspection, amount in centavos, verifier identity, and evidence" | `verified_charge.amount` is `numeric(12,2)` (data-dictionary T23); DB-side money is a peso decimal, centavos is the code/wire representation. Same convention note as finding 3. | minor |

No blocker found.

## 2. Verified count claims (all pass)

| Claim | Where claimed | Recomputed value | Method |
|---|---|---|---|
| 25 domain tables | data-dictionary:12; normalization:44; prd:133 | 25 | `^## T\d\d ` count = 25; erd.dbml `^// T\d` = 25 |
| 5 infra tables | data-dictionary:13 | 5 | `^### I\d\d ` count = 5 (I01-I05) |
| 3 views | data-dictionary:15 | 3 | `^### V\d ` count = 3 (V1-V3) |
| 30 total Table blocks | data-dictionary:14 | 30 | erd.dbml `^Table ` count = 30 (25 domain + 5 infra) |
| Constraints catalog = 168 | constraints-index:443 | 168 | Documented script ran verbatim: `catalog=168`; independent row count 168 = pk 30 + uq 28 + fk 61 + ck 46 + ex 3 |
| Index rows = 38 | constraints-index:443 | 38 | Documented script: `index_rows=38`; independent section 3 row count = 38 |
| Mechanisms = 7 | constraints-index:443 | 7 | Documented script: `mechanisms=7`; section 2.2 rows = 7 |
| FR IDs = 25 | prd section 5; rtm | 25 | Distinct `FR-\d{3}` in prd = 25, in rtm = 25, sets identical, contiguous FR-001..FR-025, no gaps/duplicates |
| RTM rows | (no explicit total claimed) | 37 total | 25 FR rows (8 M1 + 9 M2 + 8 cross) + 6 AC-A rows + 6 CF rows |
| Use cases = 6 | use-cases | 6 | `^## UC-\d\d` count = 6; actor table = 5 rows (A1-A5) |
| Invariants = 28 | prd:124; constraints-index section 4 | 28 | 09-invariants distinct INV IDs = 28; its index rows = 28; C08 Table A rows = 28; constraints-index section 4 INV rows = 28 |
| Business rules = 143 / 108 strict / 13 open | prd:123 | 143 / 108 / 13 | 08BR `^\| BR-` rows = 143; last column `Y` = 108; conflicts C1..C13 = 13; per-domain counts sum to 143 |
| 30 relationships | data-dictionary:795 | 30 | erd-draft 3.2 numbered items = 30; C01:267-299 numbered items = 30 |
| Migrations 001-010 cover T01-T25 | data-dictionary:29 | 10 migrations, 25 tables | C02 section 3.1: 002=T01-04, 003=T05-07, 004=T08-16, 007=T17-18, 008=T19-20, 009=T21-23, 010=T24-25; 005/006 = infra; 001 extension only; down reverse with 001 last |
| 10 OPEN rows in C07 Group 11 | data-dictionary:6,815 | 10 | C07 rows CV1-06,07,08,09,10,13,14,15,XC-2,XC-4 = 10 |
| 16 rental/billing tables, 14 care entities | prd:13-14 | 16 + 14 = 30 | T01-T16 = 16; DORMCARE 14 folded to 9 (T17-T25) |
| PK types (data-dictionary:6, verified elsewhere) | - | 26 bigint identity + 4 exceptions | See finding 2 for the wording defect; the underlying erd.dbml types are consistent |
| argon2id m=65536, t=3, p=1 | prd:94; data-dictionary:839,783 | consistent | Matches C08:235 correction (p=1) |
| Non-ASCII chars = 0, em dashes = 0 | constraints-index:449-450 | 0 / 0 | Documented script, all six docs: non_ascii=0, U+2014=0 |

## 3. Monetary verification (all pass)

| Item | Claim | Recomputation |
|---|---|---|
| A1 split (prd:103, rtm:69, use-cases UC-01/normalization section 11) | 3000/6 = 500 each; 2400/4 = 600 each; 900 x1; totals 1100/1400/500 | 3000/6=500; 2400/4=600; 900x1=900; master 500+600=1100; BR2 500+900=1400; BR3 500+0=500. Exact |
| A2 statement (prd:104, rtm:70, use-cases:153, data-dictionary V1) | 4000+500+600+200+250+0 = 5550 | Sum = 5550. Exact |
| Core allocation sum (data-dictionary:799) | 6300.00 | 3000+2400+900 = 6300. Exact |
| Water / internet shares (normalization section 11) | 1200/6=200; 1500/6=250 | Exact |
| Allocation rows (data-dictionary:381, C02:354) | 23 for 5 charges | 6+4+1+6+6 = 23. Exact |
| seed vector 1 (data-dictionary:799 vs C02:410) | 1/1/3/6/6/6/6/1/5/3/23/6 | Matches C02 section 5.2 table row for row (12 values) |
| seed vector 2 (data-dictionary:800 vs C02:411) | 4/6/14/14/14; combined 5/9/20/20/20; 20 bills | 1+4=5 units; 3+6=9 rooms; 6+14=20 beds/tenants/tenancies; 6+14=20 bills. Exact |
| Remainder tiebreak (normalization:196-197,454-456) | 120500c/6 = 20083c rem 2; two get 20084c, four get 20083c; float 200.83x6=1204.98 fails by 2c | 6x20083=120498, rem 2; 2x20084+4x20083=120500; 20084c=200.84, 20083c=200.83; 200.83x6=1204.98, shortage 0.02 = 2c. Exact |
| Deposit sample (data-dictionary:778) | hold 4000 / apply 1500 / refund 2500 | 1500+2500 = 4000. Consistent |
| Verified charge demo (data-dictionary:625) | 1500.00 | Consistent with C02:386 |
| Q5 payments (constraints-index:403, C02:503) | paid 5550.00, balance 0.00 | 3000+2550 = 5550. Exact |
| Q1a snapshot (constraints-index:396) | 4/4, 1/1, 1/1, unit total 6 | 4+1+1 = 6. Exact |
| Seed gates (constraints-index:417) | 1100.00 / 1400.00 / 500.00 / 5550.00 | All exact above |

## 4. Unit audit (centavos vs pesos)

- Every peso figure in the six docs uses `.00` decimals and matches the centavo
  counterparts where both appear (120500c = 1205.00; 50000c = 500.00 via
  12-Billing-Engine.md:55).
- No arithmetic error caused by unit mixing was found.
- Two wording defects, both minor: findings 3 and 4 above. The accurate
  convention statement is `constraints-index.md:340`: "Integer centavos in
  code, conversion only at the DB boundary".

## 5. Notes (not defects)

- `prd.md:93` lists 12 NFR families; `14-nfr-spec.md:32` lists 13 including
  INT. The same prd paragraph states NFR-INT retires under fusion, so the
  12-family list is a deliberate delta, not an arithmetic slip.
- CV1-06 (the C01:212-213 arithmetic wart) is correctly described in
  `data-dictionary.md:815`; "25 tables + 5 absorbed" = 30 named entities.
- The seed-vector 12th value "6" is the bill row count; C02:393 confirms
  bills combine to 20 (6+14), matching data-dictionary:800.

## 6. Verdict

FAIL - one major correction required before the G1 freeze: `rtm.md:92` and
`prd.md:150` claim "27 gap invariant IDs / 27 gap invariants" where the source
produces 27 gap BR rows but 25 distinct candidate INV IDs (INV-AUTH-003 and
INV-MNT-001 are each reused once). Fix by either calling them "27 gap BRs
(25 proposed IDs)" or correcting the ID count. Three minor advisories:
data-dictionary PK exception list (finding 2), and the centavo wording on
data-dictionary:178 and prd:80 (findings 3-4). Every other named count,
every business-rule and invariant count, all seed vectors, and every monetary
value recomputed exactly.

## 7. Commands run (evidence)

- constraints-index section 6 scripts, verbatim: `catalog=168
  mechanisms=7 index_rows=38`; non-ASCII 0, em dash 0.
- Independent row parses: 2.1 = 168 (pk30 uq28 fk61 ck46 ex3), 2.2 = 7,
  section 3 = 38, section 4 INV rows = 28.
- data-dictionary section 1 scripts: T=25, I=5, V=3.
- erd.dbml: `^Table ` = 30, `^// T\d` = 25; PK audit per table.
- prd/rtm: distinct FR = 25 each, sets equal, contiguous; RTM rows 8/9/8/6/6.
- use-cases: UC headings = 6.
- 09-invariants: 28 distinct IDs, 28 index rows; C08 Table A = 28 rows,
  Table B = 27 rows / 25 distinct IDs, Table C = 14 rows.
- 08-business-rules: 143 rows, 108 Y, 13 C-rows, per-domain sum 143.
- Monetary recomputation listed in section 3.

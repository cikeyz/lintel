# A1-04 Constraints Review - Lintel Phase 1 docs (reviewer 4 of 13)

Reviewer: Phase A reviewer 4 of 13. Lens: constraint engineering.
Date: 2026-10-03. Status: planning artifacts only, nothing built.
Target: `DBMS/Project/04-Joint-Project/docs/02-data/constraints-index.md` (454 lines, v0.1 draft).
Compared against:
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` (734 lines, migrations 001-010 and constraint specifics)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` (794 lines, DBML and FLAG rulings)
- `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C08-requirements.md` (374 lines, BR-to-INV Tables A-D)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` (422 lines, invariant enforcement map)

Method: read all five files in full (offsets for long files), ran an independent recount script against the target file, and checked every catalog row family (PK/FK/UQ/CHECK/EXCLUDE), every CHECK vocabulary, every FK target and action, every index row justification, and every enforcement-map row against V2-09 section 3.2 and C08 Table A. Everything else was read-only.

## Count verification (script recount, not eyeballed)

Ran a Python equivalent of the target section 6 script (same three regexes):

- `catalog=168 mechanisms=7 index_rows=38`
- `nonAscii=0 emdash=0`
- `distinct_names=168 total_rows=168 dups=[] fk_rows=61`

Result: PASS. The claimed line in target section 6 (`constraints-index.md:443`) - `catalog=168 mechanisms=7 index_rows=38` - reproduces exactly. Non-ASCII count 0 and em dash count 0 also reproduce. No count finding. The recount script lives at `C:\Users\Carl\AppData\Local\Temp\opencode\recount.py` (throwaway probe, not part of the repo).

Coverage sanity: all 30 C01 DBML tables (25 domain + 5 infra, `C01:310-681`) appear in catalog section 2.1. No table is missing a PK row. FK row count is 61, which matches the DBML ref set plus the two circular verified-charge link FKs.

## Findings table

| ID | Sev | Location | Issue in one line | Fix in one line |
|---|---|---|---|---|
| F01 | blocker | `constraints-index.md:259` vs `C02:177-184` | citext extension has no migration; 005 citext column cannot be created | Add `CREATE EXTENSION IF NOT EXISTS citext;` to 001 or 005 and update 2.2/2.3 |
| F02 | major | `constraints-index.md:138` (`fk_utility_charge_created_by`) vs `C02:159-170,232-240` | 004 FK references app_user in 005 (forward ref across migrations) | Move that FK to a 005 ALTER TABLE, or reorder 005 before 004, update C02 3.1 |
| F03 | major | `constraints-index.md:39-50` (policy D) | Default FK action RESTRICT/CASCADE for 58 FKs is [INF] design, no source states it | Freeze-ratify D explicitly or replace with per-row sourced actions; record in ADR |
| F04 | major | `constraints-index.md:226-227` vs `C02:236-237` | user_property_access double CASCADE/CASCADE is [INF], unsourced | Rule the grant-delete behavior in C01/C02, then keep or change to D |
| F05 | major | `constraints-index.md:68-237` (no migration column) | Per-row migration placement is stated only in prose, not per constraint | Add a Migration column to 2.1 (001-010 per row) matching C02 3.1-3.11 |
| F06 | major | `constraints-index.md:42-45,68-109` vs `C02:204-207` | Catalog prefixes (ck_/ex_) do not match C02 bare texts (tenancy_one_level, no_overlap_bed) | Freeze one set; update the other file in the same edit (C01 FLAG-19) |
| F07 | major | index plan missing `constraints-index.md:266-315` vs `C02:224` | deposit_settlement has zero index rows despite C02 requiring (tenancy_id) and (bill_id) WHERE NOT NULL | Add the two settlement index rows with queries served |
| F08 | major | `constraints-index.md:165` vs `C01:489-496` | deposit amount CHECK >= 0 contradicts C01 T15 note sign-by-kind | Rule the sign convention (OD/OQ5) then write one CHECK text |
| F09 | major | `constraints-index.md:127` (`fk_bill_item_allocation`) vs `C02:215,228` | bill_item created before allocation in 004 file order, FK needs deferred creation | Note intra-file order: create both tables then ADD CONSTRAINT, update C02 004 |
| F10 | minor | `constraints-index.md:115` period CHECK vs `C02:217,648` | Exclusive-end `<` form is [INF] loosening of 08 `<=`; correct but freeze-dependent | Keep text, cite C01 FLAG-05/C02 D-25 ruling at freeze |
| F11 | minor | `constraints-index.md:125` UQ description vs `C01:740` | Restored prev-balance key not mentioned in bill_item UQ row | Append restored `prev-balance` key to the description per C01 FLAG-06 |
| F12 | minor | `constraints-index.md:131` amount CHECK | No item_key format CHECK for the ruled 5-key vocabulary | State no CHECK by design (prefix patterns) or add a LIKE-based CHECK |
| F13 | minor | `constraints-index.md:174` asset_type CHECK | CHECK text is unspecified (seed list frozen later) | State the seed-list source and freeze gate (C01 OD-4) |
| F14 | minor | `constraints-index.md:182,224` status/role rows | Sourced value sets marked [CANDIDATE] when only the INV mapping is candidate | Move [CANDIDATE] to the Inv/BR ref cell, keep the CHECK itself frozen |
| F15 | minor | `constraints-index.md:386-387` verification probe | pg_constraint probe wording implies 1+3 rows total; tenancy carries about 14 constraints | Restrict probe to `contype IN ('c','x')` or filter by name |
| F16 | minor | `constraints-index.md:281-283` tenancy btree rows | (tenant_id, status) order differs from C02 08-family (status, tenant_id) listing | Pick one order, justify with Q4a vs status-first queries |
| F17 | minor | `constraints-index.md:278-280` GiST rows | EXCLUDE-backing GiST indexes are auto-created, not separate CREATE INDEX | Label the three GiST rows as auto-created backing indexes |
| F18 | minor | missing FK-lookup indexes | tenancy.unit_id, condition_record.tenancy_id, maintenance_task.asset_id, utility_charge.unit_id/room_id, rental_rate FKs, app_user.tenant_id have no index row | Add rows or record why each is intentionally unindexed |
| F19 | minor | `constraints-index.md:237` sessions revoke_reason | C02 005 names a revoke_reason CHECK; catalog carries no such CHECK row | Add the CHECK row or record it as dropped with source |
| F20 | minor | `constraints-index.md:311` asset composite | (unit_id, room_id) composite with nullable room_id serves unit-only scans poorly | Add a plain (unit_id) row or note the leftmost-prefix coverage |
| F21 | minor | `constraints-index.md:129,204,209` circular 1:1 | Double UNIQUE + circular FKs need a staged insert order (one side NULL first) | Document the insert order: verified_charge NULL bill_item first, then back-link |
| F22 | minor | enforcement map `constraints-index.md:331,333,354` | OCC-001/OCC-003/DMG-001 list vocabulary CHECKs as DB enforcement while V2-09 says DB none | Relabel as vocabulary CHECK; keep the rule itself under Service |
| F23 | minor | enforcement map `constraints-index.md:336` | TEN-002 says three EXCLUDEs catch the overlap; cross-level overlap is booking-tx by rule | Qualify: same-level only; cross-level stays service per 2.3 |
| F24 | minor | `constraints-index.md:78,85` UQ rows carry `D` | ON DELETE/UPDATE column is meaningless on UNIQUE rows; two UQ rows show `D` | Clear the action cells for uq_room_unit_label and uq_bed_space_room_label |
| F25 | minor | `constraints-index.md:224-225` tenant scope | Role/tenant CHECK correct per 09:136; INV-AUTH mapping correctly candidate per C08 Table B | No text change; keep until G1 closes Table B |
| F26 | minor | `constraints-index.md:234-235` outbox CHECKs | Topic/status CHECKs correct per C01 FLAG-17 and C02 V1-FIX-3 | No text change; keep |

## Detailed findings with evidence

### F01 (blocker) - citext extension has no migration

- Evidence: catalog 2.3 (`constraints-index.md:259`) self-reports `[GAP]`: migration 001 carries exactly one statement, btree_gist; the citext extension has no migration on file. Source: C01 DBML T-app_user (`C01:616`) declares `email citext [unique, not null]`; C02 001 (`C02:177-184`) is extension-only btree_gist with no tables, grants, or indexes.
- Impact: migration 005 creating `app_user.email citext` fails on a clean PG16 without the extension. This blocks AC-1 (001-010 apply cleanly).
- Fix: add `CREATE EXTENSION IF NOT EXISTS citext;` to 001 (making 001 two statements, updating C02 3.2/4.1 which currently say exactly one statement) or to 005 before the app_user DDL. Update catalog 2.2 (add a mechanism note or extend the btree_gist row) and close the 2.3 GAP row in the same edit. Update the section 6 count only if a mechanism row is added or removed.

### F02 (major) - utility_charge.created_by forward-references app_user across migrations

- Evidence: catalog `fk_utility_charge_created_by` (`constraints-index.md:138`) targets `app_user.id` with policy D. C02 order (`C02:159-170`) runs 004 billing before 005 sessions/outbox/auth. `app_user` is created in 005 (`C02:232-240`); `utility_charge` is created in 004 (`C02:213-230`). A 004 FK to a 005 table cannot be created inline.
- Impact: the catalog claim at `constraints-index.md:39` (every constraint ships in 001-010 as ordered at C02 3.1) is false for this row as written.
- Fix: pick one: (a) create `utility_charge` without the FK in 004 and add `ALTER TABLE utility_charge ADD CONSTRAINT fk_utility_charge_created_by` in 005; or (b) move auth (005) before billing (004) and re-verify the whole dependency chain. Record the choice in C02 3.1/3.5/3.6 and add the per-row migration number (see F05). All other actor FKs (008/009 referencing 005) are topologically fine because 005 runs first.

### F03 (major) - default FK policy D is invented

- Evidence: catalog sec 1 (`constraints-index.md:46-50`) defines `D = ON DELETE RESTRICT, ON UPDATE CASCADE` as [INF], stating C01 and C02 state no action for domain FKs. C01 DBML refs (`C01:310-681`) carry no actions; C02 migration sections state none except the sessions cascade (`C02:237`).
- Impact: 58 domain FK rows silently gain delete/update behavior. RESTRICT matches the C01 OD-5 recommendation (ON DELETE RESTRICT everywhere plus retired_at), but OD-5 is still a recommendation (`C01:771`), not a freeze ruling.
- Fix: freeze-ratify D in C01 (close OD-5 on delete/retire) with an ADR, or replace D with per-row sourced actions. At minimum, change sec 1 to say D is a proposed freeze default pending OD-5, and list the three overrides plus any future exceptions in one place.

### F04 (major) - access-grant cascades are unsourced

- Evidence: `fk_user_property_access_user` and `fk_user_property_access_property` (`constraints-index.md:226-227`) override D with CASCADE/CASCADE, both marked [INF]. C02 005 (`C02:232-240`) describes the access table PK but states no cascade. The one sourced cascade on file is sessions.user (`C02:237`, `09:142`).
- Impact: deleting a user or property silently deletes grant rows, which contradicts the RESTRICT-everywhere posture for history-adjacent tables. Grants may deserve CASCADE, but no source says so.
- Fix: rule grant-delete behavior alongside OD-5/F R8 scope work, cite it in both rows, or revert both rows to D. Do not leave [INF] deletes behavior in a freeze catalog.

### F05 (major) - no per-constraint migration mapping

- Evidence: catalog sec 1 (`constraints-index.md:39-40`) asserts placement in 001-010 per C02 3.1, but 2.1 rows carry no Migration column. Only scattered rows state placement (tenancy one-level ships in 003 at line 103; EXCLUDEs ship in 003 at 107; bill_item FK added by 009 at 129; trigger ships in 006 at 246).
- Impact: DDL authors cannot place the remaining ~160 constraints without re-deriving C02 3.2-3.11. F02 and F09 prove the derivation is non-trivial.
- Fix: add a Migration column to the 2.1 table (001/002/.../010 per row; intra-file ordering notes for 004 where needed). No count change is needed if only a column is added.

### F06 (major) - catalog prefixes drift from C02 DDL texts

- Evidence: C02 canonical texts use bare names: `tenancy_one_level CHECK (num_nonnulls(...) = 1)` (`C02:205`), `no_overlap_bed` (`C02:206,310-311`), room/unit defaults `no_overlap_room`, `no_overlap_unit` [INF] (`C02:207,312`). Catalog freezes `ck_tenancy_one_level`, `ex_no_overlap_bed`, `ex_no_overlap_room`, `ex_no_overlap_unit` (`constraints-index.md:103,107-109`) per its naming pattern (`constraints-index.md:42-45`) and C01 FLAG-19.
- Impact: if DDL is copied from C02 verbatim, names will not match the freeze set; verify probes filtering by name will fail.
- Fix: freeze one set under C01 FLAG-19 (catalog is the designated owner per `C01:753`). Then update the losing file in the same edit: either rewrite C02 section 3.4/4.2 texts to the ck_/ex_ forms, or strip the catalog prefixes. Keep the `no_overlap_bed sourced at 08:91` note accurate either way.

### F07 (major) - deposit_settlement indexes omitted despite C02 requiring them

- Evidence: C02 004 (`C02:224`) specifies deposit_settlement status open/settled and `(tenancy_id), (bill_id) WHERE NOT NULL indexes`. Catalog index plan (`constraints-index.md:266-315`) contains zero deposit_settlement rows.
- Impact: settlement lookups per tenancy and per bill (move-out flow, A5) fall back to scans; contradicts the Spec the catalog claims to follow (C02 3.5).
- Fix: add two rows: `(tenancy_id)` btree for tenancy settlements, and `(bill_id) WHERE bill_id IS NOT NULL` partial btree for bill-linked applications, each with Purpose and Query supported (A5 / settlement screen).

### F08 (major) - deposit amount sign convention unresolved

- Evidence: catalog `ck_deposit_settlement_amount` (`constraints-index.md:165`) imposes `amount >= 0` per BR-TEN-05 (`C08:176`), but notes C01 T15 says sign by kind so the convention needs confirmation. C01 T15 (`C01:489-496`): `amount numeric(12,2) [not null, note: 'sign by kind']`.
- Impact: if refunds/settlements are signed rows, `>= 0` rejects valid writes; if all rows are unsigned with kind carrying direction, the C01 note is wrong. Either way the CHECK text is not freezable as written.
- Fix: close the OQ5/deposit-lifecycle question (C08 Table B INV-DEP-001 candidate, C01 OD references), then write one CHECK: either `amount >= 0` or a kind-conditional sign CHECK. Update C01 T15 note and the catalog row together.

### F09 (major) - bill_item/allocation intra-file FK order inside 004

- Evidence: catalog `fk_bill_item_allocation` (`constraints-index.md:127`) links bill_item to utility_allocation. C02 creation order inside 004 (`C02:215`) is cycle -> bill -> payment/bill_item -> charge + rule -> allocation -> settlement -> history -> views. The referencing table is created before the referenced table.
- Impact: inline REFERENCES in the bill_item CREATE fails; the constraint must be added after allocation exists.
- Fix: in C02 004 and the catalog row, state the intra-file rule: create tables in order, then `ALTER TABLE bill_item ADD CONSTRAINT fk_bill_item_allocation`, or swap the creation order. Same pattern applies to any other forward ref inside 004; audit the file once the Migration column (F05) lands.

### F10-F26 (minors, each fixable in one edit)

- F10 period CHECK (`constraints-index.md:115`): exclusive-end `<` loosening of 08 `<=` is correctly marked [INF] with C02 D-25 (`C02:217,648`) and C01 (`C01:401,739`). Keep; ensure freeze cites the ruling.
- F11 bill_item UQ (`constraints-index.md:125`): description omits the restored `prev-balance` carry-over key ruled at `C01:740` (FLAG-06) after C02 D-14 (`C02:631`). Fix: append `plus restored prev-balance per C01 FLAG-06` to the description.
- F12 item_key format: the ruled 5-key vocabulary (`C01:740`) has no CHECK row. The omission is defensible (prefix patterns are awkward in CHECK), but the catalog should say so. Fix: add one line in 2.3 or under the UQ row: no item_key CHECK by design; vocabulary enforced by service/Zod plus UQ.
- F13 asset_type CHECK (`constraints-index.md:174`): TEXT CHECK against a seed list frozen later is correctly marked [CANDIDATE] per C01 FLAG-11/OD-4 (`C01:745,770`). Fix: name the seed-list source file and the freeze gate so the CHECK becomes verifiable.
- F14 over-marked candidates (`constraints-index.md:182,224` and similar): role values (landlord/admin/tenant, 09:136) and tenant-scope CHECK are sourced; only the C08 Table B INV-AUTH mapping (`C08:152-181`) is candidate. Fix: move [CANDIDATE] into the Inv/BR ref cell.
- F15 constraint probe (`constraints-index.md:386-387`): the `pg_constraint` query returns every tenancy constraint (PK + 5 FKs + UQ + 4 CHECKs + 3 EXCLUDEs, about 14 rows), so expecting one CHECK row plus three EXCLUDE rows needs a filter. Fix: add `AND contype IN ('c','x')` or `AND conname IN (...)` to the probe.
- F16 tenancy btree order (`constraints-index.md:281`): catalog `(tenant_id, status)` vs C02 08-family `(status, tenant_id, ...)` (`C02:208`). Either can serve Q4a; fix by picking one order and justifying with the dominant query.
- F17 GiST rows (`constraints-index.md:278-280`): the three GiST entries back EXCLUDEs and are auto-created by the EXCLUDE (C02 4.2, `C02:308-315`). Fix: label them as auto-created backing indexes so no one authors separate CREATE INDEX statements.
- F18 missing FK-lookup indexes: no rows for tenancy.unit_id (whole-unit path), condition_record.tenancy_id (baseline-per-tenancy queries, `C01:539-548`), maintenance_task.asset_id (tasks per asset), utility_charge.unit_id/room_id (charges per space), rental_rate property/unit/room/bed FKs, app_user.tenant_id. C02 is equally silent on most of these, so this is partly a source gap. Fix: add rows where queries need them (first three are the strongest cases) or record intentional omissions.
- F19 revoke_reason CHECK: C02 005 (`C02:237`) names a revoke_reason CHECK on sessions; catalog 2.1 carries no such row. Fix: add the CHECK row with its value list, or record the CHECK as dropped with a source.
- F20 asset composite (`constraints-index.md:311`): `(unit_id, room_id)` with nullable room_id underserves unit-level scans. Fix: add a plain `(unit_id)` row or document leftmost-prefix reliance.
- F21 circular 1:1 (`constraints-index.md:129,204,209`): `uq_bill_item_verified_charge`, `uq_verified_charge_bill_item`, and the two circular FKs (C02 009, `C02:268-272`; C01 T23, `C01:577-591`) need staged writes. Fix: document the order (insert verified_charge with bill_item_id NULL, append bill_item, back-link) since both FKs cannot be NOT NULL at insert.
- F22 vocabulary CHECKs as DB enforcement (`constraints-index.md:331,333,354`): V2-09 3.2 (`V2-09:287-316`, esp. OCC-001/OCC-003 rows) records DB none for the rules themselves; the CHECKs constrain vocabularies only. Fix: relabel the DB cells as vocabulary CHECKs, keep the rules under Service.
- F23 TEN-002 (`constraints-index.md:336`): the three EXCLUDEs catch same-level overlap only; cross-level overlap is booking-tx by rule (`C02:209,313`; catalog 2.3 lines 260-261). Fix: qualify the DB cell with same-level only.
- F24 stray action cells (`constraints-index.md:78,85`): two UNIQUE rows show `D` in the ON DELETE/UPDATE column where no action applies. Fix: clear both cells to `-`.
- F25-F26: tenant-scope, role, outbox topic/status rows are correctly sourced and correctly marked where candidate. No change.

### What the catalog gets right (for the record)

- EXCLUDE placement and btree_gist-first ordering match C02 V1-FIX-1 and C02 3.4/4.1/4.2; the three partial EXCLUDEs and the [INF] default names are handled transparently.
- The 08 `<=` to `<` period tightening, the open/posted cycle vocabulary (no locked), the bill_item amount/adjustment CHECK, the allocation snapshot CHECKs, the damage classification/status vocabularies (including REPORTED-wins and tenant_caused-only gate), and the outbox reminder-only narrowing all match C01 FLAG rulings and C02 V1-FIX-2/V1-FIX-3.
- Retired wire objects (inbox, space_seq, services, nonces, HMAC), the capacity-count and cross-level-overlap exclusions, and the allocation-rule UQ OPEN item are correctly quarantined in 2.3 with sources.
- The enforcement map tracks C08 Table A fused statuses (kept/retired/remapped) faithfully, including INT-003/004/005 remap-to-internal notes and the INV-DEP-001/INV-AUTH candidate markings from C08 Table B.
- Verification checklist Q1-Q11, money gates, A1-A6 exit map, and design-trigger probes match C02 section 6; ASCII and no-em-dash rules verify clean.

## Verdict: ready-with-fixes

The catalog is complete (30/30 tables, 168/168 names unique, counts reproduce) and source-faithful on vocabularies, EXCLUDE mechanics, and enforcement layering. It is not yet freezable: F01 blocks a clean migrate, F02/F09 break the claimed migration ordering, F03/F04 leave delete behavior as [INF], F05 leaves placement non-actionable per row, F06 leaves two files with different frozen names, F07 drops two C02-required indexes, and F08 leaves the deposit CHECK text undecided. All are bounded edits in this file plus small companion edits in C01/C02. Fix F01-F09, apply the F10-F26 one-line corrections, re-run the section 6 script, and this catalog can freeze.

(End of review - ASCII only, hyphens only.)

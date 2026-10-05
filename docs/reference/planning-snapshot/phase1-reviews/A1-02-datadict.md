# A1-02: Data Dictionary Review (Lens: Schema Fidelity)

Reviewer: Phase A reviewer 2 of 13. Date: 2026-10-03.
Scope: review target against C01 and C02 (schema authorities) plus C08 (BR/INV references); C07 read only to check the open-item lines the target cites. Everything else is read-only.

Review target:
- DD: `DBMS/Project/04-Joint-Project/docs/02-data/data-dictionary.md` (944 lines, v0.1 draft)

Sources of record:
- C01: `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C01-fused-schema.md` (794 lines, DRAFT v1.0)
- C02: `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C02-data-build.md` (734 lines, v2)
- C08: `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C08-requirements.md` (374 lines)
- Supporting read-only: `DBMS/Project/04-Joint-Project/docs/02-data/constraints-index.md`; `C07-fix-register.md` lines 228-243.

Method: scripted bidirectional diff of all 30 DD table blocks against the C01 section 6.2 DBML (277 columns parsed on both sides; PK-aware nullability; type text and default text compared; zero missing columns, zero mismatches). Ran the DD section 1 count script verbatim. Recounted C01 6.1 relationship items, C07 Group 11 rows, the migration map, seed row counts, money anchors, and both view formulas. Read every section 5 lookup row. Severity: blocker stops the freeze; major means a schema or vocabulary claim is wrong or missing and must be fixed before freeze; minor means citation, wording, or completeness to fix before build.

## Verdict

READY-WITH-FIXES. No blockers. 1 major, 9 minors. The field-level content mirrors C01's DBML exactly (all 30 tables, 277 columns, types, nullability, defaults, key lists; script-verified), the count script passes 25/5/3, and the seed, view, and migration anchors reconcile with C02. The single major is a misplaced value set on the asset_type lookup row (F-01); the rest are summary, key-list, and citation precision fixes.

## Findings table

| ID | Sev | Location | Issue | Evidence | Fix |
|----|-----|----------|-------|----------|-----|
| F-01 | major | DD:785 (asset_type lookup row); DD:470 | asset_type carries the wrong seed list. The values "(plumbing, electrical, aircon, lock, cabinet, appliance, fixtures)" are OD-4's issue-category recommendation, not asset types. Asset types per the T17 anchor are beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other. If the freeze or seed authoring copies this row, the pending asset_type CHECK gets the issue-category vocabulary, and the issue-category list is left homeless (T18 at DD:498 does not carry it). | C01:770 (OD-4 list is for issue categories); C01:78 (asset vocabulary, PROP:47); DD:785; DD:498; C07:237 (CV1-09 still OPEN) | Replace the parenthetical with the PROP:47 asset vocabulary or mark it "vocabulary open (CV1-09), frozen at seed authoring"; move the OD-4 issue-category list to the T18/issue_category row. |
| F-02 | minor | DD:789 | "every base table carries a surrogate PK (bigint identity except app_user/sessions uuid and audit_log bigserial)" is false for user_property_access: its PK is composite (user_id, property_id) with no surrogate column. | C01:629-635 (indexes block carries the composite pk); constraints-index.md:225 (pk_user_property_access) | Add user_property_access (composite PK (user_id, property_id)) to the exception list. |
| F-03 | minor | DD:790 | "Email citext UQ-when-present" conflates two different columns: app_user.email is citext UNIQUE NOT NULL; tenant.contact_email is text with a partial UQ when present. | C01:616 (app_user.email citext, unique, not null); C01:363 (contact_email partial UQ note); DD:153 and DD:157 | Split the sentence: "app_user.email citext UNIQUE NOT NULL; tenant.contact_email text, partial UQ when present". |
| F-04 | minor | DD:801 | Verify-anchor list omits Q10 although it quotes C02 AC-8, which includes it: Q1b/Q2/Q3/Q4b/Q7/Q8/Q9/Q10/Q11 zero rows where defined. | C02:719 (AC-8 full list); C02:541-548 (Q10: 0 rows unless the seed plants a recurring asset) | Add Q10 with its "informational, 0 rows or exactly the seeded flagged asset" expectation, or record a deliberate exclusion. |
| F-05 | minor | DD:800 | The "frozen care beats" enumeration is incomplete against C02: it omits the 1+ property_asset row and the 2+ condition_record rows, and C02:377 says counts are frozen at seed authoring, not already on file. | C02:377; C02:381-383; C02:717 (AC-6 wording) | Add the asset and condition-record beats; say "care beats (counts frozen at authoring)". |
| F-06 | minor | DD:935 header; DD:942 | Appendix B is titled "What was absorbed without a table", but it carries V3-19 (verified_charge kept as a table with link) and V3-20 (08-vs-09 rename pass), which are not absorbed-without-table items. | C01:210 (V3-19: KEEP T23); C01:211 (V3-20: rename-only); C01:88-94 (the five true absorbed items) | Retitle or split: V3-14..V3-18 under absorbed-without-table; V3-19/V3-20 under a separate "other merge rulings" line. |
| F-07 | minor | DD:853 (I01 Relationships) | "all partial, nullable" for app_user actor FKs contradicts DD:627 and C01: verified_charge.verified_by is NOT NULL. | DD:853; DD:627; C01:585 (verified_by not null); C01:298 (same overstated wording in C01) | Qualify: "(all nullable except verified_charge.verified_by, which is NOT NULL)". |
| F-08 | minor | DD:78 (T02 Keys) | C01:269 (relationship 1) asserts "UQ (property_id, unit_label-equivalent) per C02:195", but the DD T02 key list has only the global UQ (unit_code). C01's own DBML and constraints-index carry only unit_code, so the DD silently picks one side of a C01-internal divergence. The room/bed label composites are present and correct (DD:107, DD:133). | C01:269 vs C01:321-327 (DBML unit_code only); C02:195; constraints-index.md:73 (uq_rental_unit_code only) | Record the discrepancy under T02 keys: either add the composite UQ or state that global code UNIQUEs supersede per-parent UQs, pending the constraint-catalog ruling at freeze. |
| F-09 | minor | DD:764, DD:768, DD:769, DD:771, DD:349, DD:241, DD:809, DD:851, DD:890, DD:806 | Citation drift, wrong target lines. DD:764 "C01:742 FLAG-09" (actual 743); DD:768 "C01:740 FLAG-10" (actual 744); DD:769 "C01:746 FLAG-13" (actual 747); DD:771 "C01:745 FLAG-14" (actual 748); DD:349 "C01:740" for the OQ2 ruling (actual 744); DD:241 "C02:700 (V1-FIX-2)" (actual 701); DD:809 "C02:706 (V1-FIX-3)" (actual 702); DD:890 "C08:163-165" for INV-AUTH-011..013 (actual 164-166); DD:851 "C08:152-173" for INV-AUTH-001..020 (actual 154-174); DD:806 "C01:730-744 (FLAG-01..12)" (FLAG-12 is at 746). | C01:743, 744, 747, 748; C02:701, 702; C08:154-174; C07:234-243; verified by grep on 2026-10-03 | Renumber the cites to the actual lines; widen C01:730-744 to 735-746. |
| F-10 | minor | DD:755 | Section 5 preamble code list drifts from section 6: item_key is called a "human-facing UNIQUE label" although its UQ is composite (bill_id, item_key), and tenancy_code/cycle_code (human UQs listed at DD:790) are omitted. | DD:755 vs DD:790; C01:434 (UQ bill_id + item_key) | Align the list with DD:790 (codes only) or reword to "codes and line keys". |

## Detail

### 1. F-01: asset_type vocabulary crossed with issue categories

The DD row reads: "asset_type | frozen seed list proposed (plumbing, electrical, aircon, lock, cabinet, appliance, fixtures [INF]) | property_asset.asset_type TEXT (CHECK note pending)". Those seven values are verbatim C01:770 (OD-4), whose subject is the issue-category list for the recurring-threshold rules ("Issue-category list + recurring threshold governance ... Recommend: frozen seed list (plumbing, electrical, aircon, lock, cabinet, appliance, fixtures [INF])"). Asset types are anchored at C01:78 to PROP:47: "Registered room-specific and shared assets (beds, cabinets, doors, windows, AC, lights, outlets, refrigerators, tables, sinks, other landlord-managed property)". C07:237 (CV1-09) leaves the asset_type CHECK OPEN, so this is fixable at freeze, but the row as written would seed the wrong vocabulary. Note the two lists overlap on cabinet/aircon, which makes the error easy to miss; plumbing and electrical are the tell.

### 2. F-08: the one composite-UQ divergence

C02:195 lists as 08-form keys "UQ (property_id, unit_no) / (unit_id, room_no) / (room_id, bed_label) ... or the 09 equivalents with the renamed labels". Under 09 names those are (property_id, unit_code), (unit_id, room_label), (room_id, space_label). The latter two exist in the DD (DD:107, DD:133); the first does not, and C01's DBML and the constraints index carry only the global unit_code UQ. C01:269 is the only place asserting the composite. The DD should carry a freeze note rather than silently resolving it.

### 3. What was recomputed and passed (script, not eyeballed)

- Column mirror: 30 tables parsed on both sides; 277 columns; 0 columns present on one side only; 0 type mismatches; 0 nullability mismatches (PK-aware, since DBML PKs imply NOT NULL); 0 default-text mismatches. The DD's T10 item_key and amount CHECK texts, T07 checks/EXCLUDE list, T13 snapshots, T21 classification/status, T23 guards, and all infra columns match C01:306-681.
- Counts: DD section 1 script ran verbatim: T=25, I=5, V=3. C01 6.1 numbered relationships = 30 (max n = 30). C07 Group 11 = exactly the 10 IDs the DD lists, at C07:234-243.
- Migration map (DD:29) matches C02:159-173 and C02:281-287; 001 last on down.
- Seeds: DD:799 counts 1/1/3/6/6/6/6/1/5/3/23/6 = C02:716 (AC-5); DD:800 combined 5/9/20/20/20 + 20 bills = C02:393; money 1100/1400/500/5550 and core sum 6300 match C02:361-365.
- Views: V1/V2 match C01:106, C01:741, C02:227, C02:706; V3 matches C01:107 and C01:209-210; views-last in 004 matches C02:215; the 08:67-76 non-reuse note matches C01 FLAG-07.
- Lookup rows: 27 rows in section 5; all 26 non-asset_type rows match their C01 FLAG/DBML anchors (tenancy status, restriction triple, room_kind, cycle status, bill kind, bill_item kind/key, scope, utility_type, method, events, damage status/classification, inspection kind/status, condition_state, verified state/snapshot, task status, settlement kind/status, app_user role, outbox topic/status, sessions, contacts).
- Infra appendix: 5 tables, columns and keys match C01:614-681; migration home 005/006 matches C02:165-166.
- DBML block range cites: every "C01:a-b" table-block cite is exact (T01 311-319 through I05 665-681, including the I01 614-628 form).

## What remains

1. Author: fix F-01 before the freeze copies the asset_type vocabulary; apply F-02 through F-10 as text-only edits.
2. Freeze: rule F-08 (composite unit UQ) in the constraint catalog; keep CV1-09, CV1-13, CV1-14, XC-2, XC-4 open where the DD marks them open.
3. No re-verification of numbers is needed from this lens; the column mirror and all counted anchors pass.

(End of review.)

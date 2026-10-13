# Lintel ERD Draft

Version:0.2. Date:2026-10-13. Status: internal model/rulings authored; G1 review pending; no DDL applied. The October10 presentation is postponed. Draft name remains until actual freeze.

[DBML](erd.dbml) is the counted model; [dictionary](data-dictionary.md) and [catalog](constraints-index.md) provide field and constraint truth. [Rulings](schema-rulings.md) explain every current form. Generated [Chen SVG](exports/erd-chen.svg) and [logical SVG](exports/erd-logical.svg) have DOT sources and provenance in [exports](exports/README.md).

## Scripted inventory

| Domain table | Fields | Parent FK links |
|---|---|---|
| property | 7 | - |
| rental_unit | 5 | property_id -> property |
| room | 12 | unit_id -> rental_unit |
| bed_space | 9 | room_id -> room |
| tenant | 8 | registration_property_id -> property |
| rental_rate | 10 | property_id -> property, unit_id -> rental_unit, room_id -> room, bed_space_id -> bed_space |
| tenancy | 13 | tenant_id -> tenant, rate_id -> rental_rate, unit_id -> rental_unit, room_id -> room, bed_space_id -> bed_space |
| billing_cycle | 11 | property_id -> property |
| bill | 8 | cycle_id -> billing_cycle, tenancy_id -> tenancy |
| bill_item | 9 | bill_id -> bill, allocation_id -> utility_allocation, verified_charge_id -> verified_charge |
| utility_charge | 12 | cycle_id -> billing_cycle, unit_id -> rental_unit, room_id -> room, tenancy_id -> tenancy, created_by -> app_user |
| allocation_rule | 12 | property_id -> property, unit_id -> rental_unit |
| utility_allocation | 11 | charge_id -> utility_charge, tenancy_id -> tenancy, allocation_rule_id -> allocation_rule |
| payment | 6 | bill_id -> bill |
| deposit_settlement | 7 | tenancy_id -> tenancy, bill_id -> bill |
| occupancy_history | 5 | tenancy_id -> tenancy |
| property_asset | 11 | unit_id -> rental_unit, room_id -> room, bed_space_id -> bed_space |
| issue_category | 5 | - |
| inspection | 9 | tenancy_id -> tenancy, performed_by -> app_user |
| condition_record | 10 | asset_id -> property_asset, inspection_id -> inspection, tenancy_id -> tenancy, recorded_by -> app_user |
| damage_report | 23 | unit_id -> rental_unit, room_id -> room, bed_space_id -> bed_space, tenancy_id -> tenancy, inspection_id -> inspection, baseline_condition_id -> condition_record, asset_id -> property_asset, issue_category_id -> issue_category, reported_by -> app_user, verified_by -> app_user, resolved_by -> app_user |
| repair | 7 | report_id -> damage_report, recorded_by -> app_user |
| verified_charge | 11 | inspection_id -> inspection, report_id -> damage_report, tenancy_id -> tenancy, verified_by -> app_user |
| maintenance_schedule | 8 | asset_id -> property_asset |
| maintenance_task | 8 | schedule_id -> maintenance_schedule, asset_id -> property_asset |

25 domain tables +5 infra (app_user, user_property_access, sessions, outbox, audit_log) =30 Table blocks. Derived views: v_bill_paid, v_tenant_balance, v_repair_history. Count and FK/field/nullability checks run from scripts/check_baseline.py.

## Notation and participation

Chen shows25 domain entities plus a dashed repair-history view; infra is excluded. Double box marks BED_SPACE and BILL_ITEM as conceptual weak entities using their parent-local labels. Associative TENANCY, BILL_ITEM, UTILITY_ALLOCATION and VERIFIED_CHARGE carry the relationship role. Key attributes are underlined; relationship diamonds show1:N, and double child lines mark mandatory FK participation. Other attributes are on the complete logical sheet/dictionary.

Logical crow-foot glyphs show parent required/optional and child zero-many or zero-one on unique FK links; PK is underlined and fields carry required/nullable marks. The canonical charge link is bill_item.verified_charge_id, never a circular backlink. The final bill natural key includes kind. Exactly one space leg is set for each tenancy/rate; cross-row ancestry and availability remain transactional checks rather than invented PostgreSQL CHECK aggregates.

Sources: current PRD/ADR0014/0015 and schema-rulings.md; frozen C01 inventory and course Lesson-02 cardinality guidance. The current render is authoring evidence only.

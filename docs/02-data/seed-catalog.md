# Lintel Seed and Golden-data Catalog

Date: 2026-10-13. Status: implemented synthetic fixtures exercised on isolated PG16; proposed foundation review and formal G1/G2 sign-off pending. The frozen C02 samples are inherited provenance and the live model/rulings take precedence.

## Unit 1205 core (run 1)

| Object | Count | Fixed input |
|---|---|---|
| property | 1 | PROP-001; synthetic names/contact data only |
| rental_unit | 1 | U-1205; capacity derived |
| room / bed_space | 3 / 6 | BR1 4 beds with AC; BR2 1 with AC; BR3 1 without AC |
| tenant / rate / tenancy | 6 / 6 / 6 | T-0001..T-0006; TEN-1205-01..06; pinned rate public codes; first rent 4000 |
| billing_cycle | 1 | CYC-2026-09, [2026-09-01,2026-10-01) |
| utility_charge | 5 | Common electricity 3000; master AC 2400; BR2 AC 900; water 1200; internet 1500 |
| allocation_rule | 3 | equal unit, equal room, individual; public rule_code; one match per charge |
| utility_allocation | 23 | 6+4+1+6+6 shares; all five total 9000, three core total 6300 |
| regular bill | 6 | Unique cycle/tenancy/kind; first statement has five nonzero stored lines |

A1 core utility totals: master 1100, BR2 1400, BR3 500. A2: 4000 + 500 + 600 + 200 + 250 + display-only 0 = 5550. Golden wire values are integer centavos. Core occupancy is read at 2026-09-15, not today's date. All six rents/deposits are 4000 as synthetic fixture inputs; only the inherited first rent is a golden requirement.

## Care and move-out (run 2)

Continue from run 1 with 003_move_out; use a new scratch target for a fresh snapshot. TEN-1205-01 has a performed move-in baseline and a performed move-out inspection, report with matching tenancy/asset/baseline links, tenant-caused verification and private synthetic evidence refs. Actual close creates its final header alongside the unchanged regular bill. One verified damage charge adds 1500 only to that final bill. Deposit hold 4000 = apply 1500 + refund 2500; the applied credit closes the 1500 final balance without a duplicate payment. Restrict then clear the space with history/audit. A native test keeps the room restricted between these steps and proves rejected/restored assignment. Reruns change no table-row fingerprints.

The 002_extra_demo catalog adds 4 units, 6 rooms, 14 beds, 14 tenants and 14 tenancies to the core, giving 5/9/20/20/20. It includes 20 performed move-in inspections/conditions/assets overall, three reports on one extra asset/category, one repair, one schedule and one pending task. Q10 uses 2026-09-30 and yields one recurring group; overdue is derived at that date, never stored.

004_transfer closes TEN-1205-02 at 2026-09-30 and assigns T-0002 to repaired bed B1 as TEN-1205-02-T. Q4a observes two nonoverlapping stays, one open. Its new deposit is zero as a fixture input; the original hold remains in the old pool for a later settlement flow. It does not silently transfer or double-apply funds. Final counts are 21 tenancies, 23 inspections, 22 conditions, 4 reports, 2 repairs, 1 verified charge, 8 bill headers and 30 items. The second final header is empty. Q1a's historical September snapshot stays six; current core occupancy at 2026-10-01 is five.

## Demo dataset (not a fixture)

app/demo/seed-demo.ts loads a fictional Metro Manila dataset for demonstrations only ([ADR0025](../decisions/0025-production-serving-and-demo-stack.md) D5): 2 properties, 4 units, 8 rooms, 16 bed spaces with 16 pinned rates (PHP 4,500 to 9,500 a month), 12 tenants and stays with one-month deposit holds, 25 assets and 14 performed inspections, 3 posted cycles per property (July to September 2026) with 47 utility charges, 37 bill headers (35 regular, 2 final), 35 payments, 2 credits forwarded, 1 verified damage charge, 2 settled deposit pools, 1 credit refund paid out, 3 damage reports and 3 maintenance tasks. It goes into an empty migrated database through the application routes; it is never combined with the fixtures above, has no golden numbers and no verify stage.

## G2 acceptance and order

Apply 001-014 on clean PG16; load core1205 and run the native suite while that is the template. Then load the extra demo and verify core; load move-out/transfer and verify care. The [database README](../../db/README.md) supplies the actual commands and SQL Scripts (PA-09); the [execution record](../07-testing/evidence/2026-10-13-pg16-foundation/README.md) supplies observed counts, money, reverse and replay evidence.

These are deterministic SQL facts, not a generic billing allocation engine or scheduler. Non-login PHC fixture accounts and opaque EV references are synthetic; no password, real photo, session or email is provisioned. Application billing/key/task rerun coverage remains separate.

Sources: [rulings](schema-rulings.md) SR-17/24/26; frozen C02 section 5; source 15-Testing-Plan.md; [PRD](../01-requirements/prd.md) A1-A6.

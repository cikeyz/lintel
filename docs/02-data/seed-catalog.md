# Lintel Seed and Golden-data Catalog

Date: 2026-10-13. Status: authored input for G2; seeds and SQL do not exist yet. The frozen C02 samples are inherited provenance and the live model/rulings take precedence.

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

A1 core utility totals: master 1100, BR2 1400, BR3 500. A2: 4000 + 500 + 600 + 200 + 250 + display-only 0 = 5550. Golden wire values are integer centavos. Core occupancy is read as of the September billing snapshot; the synthetic clock/as-of input is explicit in future tests, not a claim of live occupancy on today's date.

## Care and move-out (run 2)

Reset to the documented snapshot before the care beat. TEN-1205-01 has a performed move-in baseline and a performed move-out inspection, report with matching tenancy/asset/baseline links, tenant-caused verification and private synthetic evidence refs. Actual close creates its final header alongside the unchanged regular bill. One verified damage charge adds 1500 only to that final bill. Deposit hold 4000 = apply 1500 + refund 2500; the applied credit closes the 1500 final balance without a duplicate payment. Restrict then clear the space with history/audit and prove rejected/restored assignment. Reruns change no charge/item/task/payment counts.

The broader demo catalog adds 4 units, 6 rooms, 14 beds, 14 tenants and 14 tenancies to the core, giving 5/9/20/20/20. Its care observation/inspection/report counts are calculated from the implemented scenario, not copied from the stale one-inspection sample. Q1a at six occupants is a run-1 observation; closing a tenancy changes the run-2 occupancy and must not be mislabeled as the same snapshot.

## G2 acceptance and order

Apply 001-010 on clean PG16; load core1205, then the extra demo story, then verify. Save row counts, golden values, zero-mismatch/duplicate queries, both billing runs and reverse-chain rehearsal. The future migration/seed PR supplies actual commands and SQL Scripts for the graded set (PA-09). This catalog is not seed execution evidence.

Sources: [rulings](schema-rulings.md) SR-17/24/26; frozen C02 section 5; source 15-Testing-Plan.md; [PRD](../01-requirements/prd.md) A1-A6.

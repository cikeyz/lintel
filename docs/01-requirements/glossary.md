# Lintel Glossary

Date: 2026-10-13. Status: current internal terms; G1 review pending.

| Term | Meaning |
|---|---|
| Property / unit / room / bed space | Building registry, unit grouping, capacity/AC room, and one-occupant slot; distinct space grains. |
| Tenant / tenancy | Stable person versus one stay at exactly one space level; a transfer closes one stay and creates another atomically. |
| Lintel Ledger / Lintel Upkeep | Rental/billing module and property condition/maintenance module in one application/database. |
| Baseline | Performed move-in inspection plus its append-only condition observations for the tenancy/assets. Missing baseline means undetermined. |
| Existing damage / tenant-caused | Prior baseline-proven condition versus an authorized verified difference; only the latter can charge the ending tenancy. |
| Restriction / availability | Stored care state versus derived occupancy/capacity state. An authorized explicit clearance lifts restriction. |
| Regular / final bill | Separate immutable statement kinds in a cycle; the final bill adds closing charges without copying already-posted money. |
| Deposit apply | A credit from held deposit to the final bill; it is not also a payment row. |
| Previous balance | Display of other outstanding bills, not a new debt row. |
| Centavo | Integer one-hundredth PHP in code/wire; NUMERIC(12,2) only at the DB boundary. |
| Public code / private key | Stable human-facing label versus private BIGINT/UUID join identity; neither grants scope by itself. |
| Idempotency | A committed domain mutation's scoped key/body digest returns its original minimal result without new writes. |
| Evidence ref | Private opaque EV-UUID label resolved under EVIDENCE_ROOT with current property/tenant scope. |
| Authored / reviewed / verified | Written artifact / actual independent review / executed check with saved output. These states are not interchangeable. |

Sources: [PRD](prd.md); [schema rulings](../02-data/schema-rulings.md); [data dictionary](../02-data/data-dictionary.md).

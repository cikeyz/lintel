# Lintel Internal Transaction Seams

Date: 2026-10-13. Status: authored design, not flow execution. Authority: SR-02/10/17/21/27; FR-007/FR-018..FR-024.

| Seam | Caller / owner | Inputs after scope lookup | Atomic effects | Failure / replay |
|---|---|---|---|---|
| Open move-out | Ledger -> Upkeep in shared core | Tenancy and cycle FK rows, actual close date, authenticated actor | Close once; append history; create unique move-out inspection and unique final header; audit | Entire transaction rolls back; scoped domain-key replay returns original IDs |
| Post verified charge | Upkeep -> Ledger | Performed move-out inspection, matching tenancy/reports/baseline, authorized amount/evidence | One verified_charge and one damage:<inspectionId> bill_item; posting state; audit; validated deposit credit if applied | Invalid scope/classification/ref/amount has zero partial writes; UQ prevents second line |
| Restrict / clear | Upkeep -> occupancy state | Scoped room/bed, verified unfit finding or authorized post-repair clearance, reason | Restriction triple; immutable space snapshot/history; audit | Shared unit lock serializes booking; out-of-scope404 before restricted409; no generic PATCH bypass |

Regular and final bill headers use separate kind identity. A final header never copies already-posted regular rent/utilities. Domain replay metadata and business effects share the audit transaction; partial uniqueness decides concurrent keys. Delivery work never occurs inside that transaction.

C3/C4 from the old catalog are represented here and in the dedicated HTTP wire rules; no event catalog, service auth, inbox, seq/stale envelope or live-switch checklist is built. The test plan requires two-session races, injected failure after each seam write, and before/after row counts on a real PostgreSQL instance.

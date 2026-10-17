# ADR0023 - The Verified-Charge Write (B3 Seam)

Status: Accepted 2026-10-17 (decided by Hark under delegation from CK). CK
delegated the open verified-charge write rulings to Hark on 2026-10-17; the
eight numbered rulings in the delegation brief are D1 to D8 below, and D9 to
D11 are the details Hark designed to carry them out from the existing
documents. No independent review is recorded by this ADR.

Supersedes: ADR0020 D8 in part (reportCodes now holds every report linked to
the charge, not only verified_charge.report_id). The rest of ADR0020 D8
(billNumber nullable, set once the damage line references the charge) stays in
force.

## Context

POST /v1/inspections/{inspectionCode}/verified-charge (FR-018, FR-021, FR-024;
BR-DMG-07, BR-INSP-03, BR-INSP-04, BR-INSP-06) is the in-process B3 seam: staff
record the verified tenant-caused damage charge of a performed move-out
inspection, and the database posts it as the one damage line of the tenancy's
final bill (migration 009: guard_verified, post_verified, item_key
damage:<inspectionId>). The contract body PostVerifiedCharge carries
tenancyCode, amountCentavos, currency, evidenceRefs and reportCodes (at least
one), but verified_charge holds a single nullable report_id, and no document
named the answers for the refusals, the duplicate, the result id, the evidence
references or an amount bound. app/README.md listed these as the reason the
route was not built.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Several reportCodes | One verified charge per inspection, linked to every report sent in reportCodes through a new append-only join table verified_charge_report (one row per charge and report, with its position in the sent order). verified_charge.report_id keeps the first sent code, so the migration 009 guard and every existing reader stay valid. Every code must name a verified (verified_by set), tenant-caused damage report of that inspection and its tenancy; otherwise 422 UNPROCESSABLE naming the offending code. An unknown code is also 422, not 404, because the inspection already resolved in scope. | FR-018 (one verified charge per inspection), BR-DMG-07 (only verified tenant-caused damage is chargeable), uq_verified_charge_inspection_tenancy |
| D2 | Body tenancyCode | A body tenancyCode that differs from the inspection's tenancy (including an unknown code) is 400 INVALID_INPUT on tenancyCode. | BR-INSP-06 (a bad tenancy reference fails with 4xx and writes nothing); wire-rules.md (references that do not share ancestry are 400) |
| D3 | guard_verified refusals | Each guard_verified condition is checked by the route before the insert and refused with 422 UNPROCESSABLE (rule FR-018) and the specific reason in the problem detail: the move-out inspection is not performed (a move-in inspection is refused the same way), the tenancy has not ended, the tenancy has no performed move-in baseline, the inspection has no verified tenant-caused damage report. | FR-018, FR-012, BR-INSP-05, migration 009 lintel_guard_verified_charge |
| D4 | Final bill header | No final bill header for the tenancy is 422 UNPROCESSABLE (rule FR-021), detail "final bill not issued". | FR-021, BR-INSP-04, migration 009 lintel_post_verified_charge |
| D5 | Second charge | A second charge on the same inspection is 409 DUPLICATE_RESOURCE naming inspectionCode. It is answered after scope resolution: an unknown or out-of-scope inspection is the same 404 first. | Contract 1.1.0 DUPLICATE_RESOURCE (names the clashing field only); uq_verified_charge_inspection_tenancy |
| D6 | Result | 201 MutationResult with resultId = inspectionCode, resource verified-charge, code CREATED. The charge has no public code of its own; the inspection code identifies it because there is at most one per inspection (D1, D5). | Contract MutationResult; D5 |
| D7 | evidenceRefs | Stored as given (the contract pattern EV-<uuid> still applies). Evidence storage (SR-29) is not built, so a reference is not resolved or scope-checked; this is a recorded gap, closed when SR-29 lands. | SR-29 (not built), app/README.md gaps |
| D8 | Amount bound | amountCentavos is greater than 0 and at most 10,000,000 (PHP 100,000.00); outside that range is 400 INVALID_INPUT from the contract schema. There is no bound against recorded repair cost. | ADR0007 integer centavos; ck_verified_charge_amount (amount > 0) |
| D9 | Order of answers | Role 403, CSRF and Origin 403, body 400 and Idempotency-Key handling (core guards, unchanged); the inspection resolved under staff scope through tenancy and space leg (unknown or out of scope is the same 404); 400 on tenancyCode (D2); 409 duplicate (D5); 422 guard refusals in the D3 order; 422 per report code in the sent order (D1); 422 final bill (D4); then the insert. A code sent twice in reportCodes is 400 INVALID_INPUT on reportCodes. For a code that is unknown or belongs to another inspection the detail is the same, so the answer reveals nothing about reports outside the inspection; a report of the inspection that is not tenant-caused or not verified gets that reason. | FR-008 (same 404 out of scope), wire-rules.md (problem codes), D1 to D5 |
| D10 | Concurrency and writes | The inspection row is locked FOR UPDATE before the duplicate check, so a concurrent second post waits and then answers 409; uq_verified_charge_inspection_tenancy stays the arbiter of last resort (a 23505 on it maps to the same 409). The charge, its report links, the final bill damage line (post_verified) and any ADR0022 D2 credit offset run in one transaction with an audit row VERIFIED_CHARGE_CREATE on target verified_charge (target id the inspectionCode). A refusal rolls the transaction back: no charge, link, bill line, audit or replay record is written. The Idempotency-Key replay store and CSRF work as on POST /v1/payments. | FR-021 (same transaction), FR-024, SR-10, SR-27, BR-INSP-06, ADR0022 D2 |
| D11 | Read shape | GET /v1/inspections/{inspectionCode}/verified-charge returns reportCodes from verified_charge_report in position order (empty when the charge links no report). Migration 017 backfills one link at position 1 for every existing charge with a report_id, and an AFTER INSERT trigger links verified_charge.report_id at position 1 for every new charge, so a charge written outside the route (for example the 003_move_out seed) reads exactly as under ADR0020 D8. | ADR0020 D8 (superseded in part), D1 |

## Open items (recorded, not invented)

- Evidence references are not resolved or scope-checked until SR-29 evidence
  storage exists (D7).
- No bound against recorded repair cost (D8); a repair recorded after the
  charge is not compared with it.
- A verified charge is append-only (migration 009); no route corrects or
  reverses one. A wrong amount needs a reversal design no document gives.
- Staff web screen: web/ has no staff inspection view at main 7eba94c, so a
  screen to record the charge is a new surface; it is logged as a gap in
  app/README.md instead of being built with the route.

## Consequences

Migration 017 lands first in a dedicated database PR (verified_charge_report,
its guard and append-only triggers, the backfill and the link trigger), with a
verify assertion, the Drizzle mirror, the ERD, data dictionary and constraint
catalog rows and the check_baseline placement range. Contract 1.6.0 then
publishes the amount bound, the refusal answers and the D11 read wording; the
app PR builds the route with tests for each refusal and a concurrent
duplicate. The golden numbers do not change: the 003_move_out charge keeps its
one report.

Sources: CK's delegation of 2026-10-17; app/README.md (Gaps, "Verified-charge
write"); docs/decisions/0020-delegated-gap-rulings.md (D8);
docs/decisions/0022-credit-refund-at-move-out.md (D2);
docs/01-requirements/prd.md (FR-018, FR-021, FR-024);
docs/01-requirements/business-rules.md (BR-DMG-07, BR-INSP-03..06);
docs/02-data/schema-rulings.md (SR-10, SR-27, SR-29, SR-34);
db/migrations/009_damage.sql; contracts/openapi.yaml (PostVerifiedCharge,
VerifiedCharge, MutationResult).

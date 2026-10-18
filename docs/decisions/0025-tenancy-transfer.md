# ADR0025 - Tenancy Transfer

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK). CK
delegated the open transfer rulings to Hark ("decide the cleanest
rule-faithful design ... never invent business rules the docs don't support;
where docs are silent, choose conservatively and list it as an open
question"). Where an existing document, trigger or contract entry already
decides a point, this ADR follows it and names the source; the rest are the
most conservative choices consistent with those documents. No independent
review is recorded by this ADR.

Supersedes: nothing. Resolves the transfer gap that app/README.md records
("Transfer (`POST /v1/tenancies/{id}/transfer`) is not built").

## Context

The contract has published the transfer since 1.0.0:
`POST /v1/tenancies/{id}/transfer` with body TransferTenancy (tenancyCode,
rateCode, space, transferDate, expectedMoveOut, depositAmountCentavos,
currency PHP, billingCycleCode, all required except expectedMoveOut), a
MutationResult on 200 (replay) or 201, roles admin and landlord, scope
property, requirements FR-002, FR-006 and FR-024, x-idempotency
committed-domain-key and x-origin-required true (contracts/openapi.yaml,
routes.json, endpoint-inventory.md).

What already decides the transfer:

- BR-OCC-10: "Transfer closes the old tenancy row by end-dating and opens a
  new row; the old row is never UPDATEd; history records paired
  transfer_out/transfer_in events with a space snapshot."
- BR-TEN-06: "Transfer into a full room returns 409 and leaves the old
  tenancy open; a successful transfer never half-moves (no closed-old without
  opened-new or vice versa)."
- UC-01: "Transfer closes the old stay before opening the new row and writes
  both history legs in the same transaction." "A failed transfer leaves the
  old row open."
- wire-rules.md: "Transfer's old-close and new-open use the same transaction
  and the appropriate inspection/final-header effects; a failed target leaves
  the old stay open."
- snapshots.md: "Transfers append snapshots for both source and target; a
  failed transfer appends neither."
- SR-10: "transfer locks both units before any close/insert", in the global
  lock order (billing cycles, tenants, units, rooms, beds, tenancies, each
  ascending by key).
- NFR-CONC-002 and NFR-TX-003: transfers close before insert in one
  transaction, so sequential and concurrent cases never self-trip.
- data-dictionary.md T07: "one row per stay (transfer = close old row upper
  bound + open new row, never UPDATE)"; the planning test API-TRF-1 (C08,
  15-QA:15): "old row end-dated closed + new opened; ... old fields otherwise
  byte-identical (append-only)".
- occupancy_history already allows the events transfer_out and transfer_in
  (ck_occupancy_history_event, migration 004) and the contract's history
  event enum lists them.
- lintel_guard_tenancy (migration 003) lets an active row change only its
  stay upper bound, status, closed_at and expected_move_out; every other
  column change is refused with "FR-002 transfer closes old and inserts new".
- The seed catalog on 004_transfer: "The original hold remains in the old
  pool for a later settlement flow ... It does not silently transfer or
  double-apply funds."
- ADR0021 D1 and ADR0022 D1, D2 and D4: credit belongs to its tenancy; when a
  tenancy ends, its open credit is offset against that tenancy's bills and the
  rest is refunded once the deposit pool carries its settlement marker; no
  document lets credit move to another tenancy.

The conflict that blocked the route: lintel_tenancy_effects (migration 008)
writes a move_out history row, a move-out inspection, a final bill header and
a MOVE_OUT audit row when any active stay ends, and an assign history row, a
move-in inspection and an ASSIGN audit row when any stay is inserted.
occupancy_history is append-only. A transfer built from the existing close and
insert therefore records move_out/assign (as the 004_transfer seed does), and
adding transfer_out/transfer_in rows beside them would record each leg twice.
No document said which events a transfer records instead, whether the old
stay's final bill and move-out inspection are written, or how the deposit and
credit move.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Route | The transfer is the published `POST /v1/tenancies/{id}/transfer` with TransferTenancy; {id} is the old tenancy's public code. No new path, field, schema or Problem code. | contracts/openapi.yaml, routes.json, endpoint-inventory.md (1.0.0 onward); AGENTS.md prohibited 2 |
| D2 | What "never UPDATEd" means | The old row is closed exactly as the close route closes a stay: status ended, the stay's upper bound set to transferDate and closed_at set, in one UPDATE. Its tenant, rate, space, move-in, deposit and code never change (guard_tenancy already refuses any such change). The new stay is a new row with its own code. This is the reading of BR-OCC-10 that data-dictionary.md T07 ("close old row upper bound + open new row") and API-TRF-1 ("old row end-dated closed ... old fields otherwise byte-identical") state. | BR-OCC-10; data-dictionary.md T07; API-TRF-1; lintel_guard_tenancy |
| D3 | History events | A transfer records exactly one transfer_out row on the old tenancy, with the old space snapshot, and exactly one transfer_in row on the new tenancy, with the new space snapshot, instead of move_out and assign. A plain close still records move_out and a plain assign still records assign. | BR-OCC-10; BR-OCC-11; snapshots.md; ck_occupancy_history_event |
| D4 | How the database tells a transfer apart (migration 018) | The transfer statement sets the transaction-local setting `lintel.transfer_from_tenancy_id` to the old tenancy's key before the close, as the close already sets `lintel.billing_cycle_id`. A replacement lintel_tenancy_effects writes transfer_out (audit action TRANSFER_OUT) when the stay that ends is that tenancy, and transfer_in (audit action TRANSFER_IN) for an insert made while the setting is present; the insert is refused (23514, "FR-002 transfer must continue the closed stay") unless the named tenancy belongs to the same tenant, has ended and its upper bound equals the new stay's lower bound. A deferred constraint trigger on occupancy_history checks at commit that every transfer_out has its transfer_in and the reverse (same tenant, same recorded_at, the old upper bound equal to the new lower bound), so neither leg can commit alone. | BR-OCC-10 (paired events); BR-TEN-06 (never half-moves); UC-01; migration 008 setting precedent |
| D5 | Pairing key | No column is added. The pair is the two rows written in one transaction: they share recorded_at (the transaction's now()), belong to tenancies of one tenant, and the old stay's upper bound is the new stay's lower bound. The deferred check in D4 relies on the same three facts. | snapshots.md; data-dictionary.md T16 (no pairing column defined); AGENTS.md prohibited 2 |
| D6 | Inspection and final bill effects | The old stay gets what a close gives it: the pending move-out inspection INSP-OUT-<old code> and the final bill header FINAL-<billingCycleCode>-<old code> (issue date transferDate, due date the cycle's due date) when absent. The new stay gets what an assign gives it: the pending move-in inspection INSP-IN-<new code>. The regular bill is not edited. | wire-rules.md ("the appropriate inspection/final-header effects"); TransferTenancy requires billingCycleCode; BR-INT-03; BR-INSP-01; FR-020; the 004_transfer fixture |
| D7 | Deposit | Nothing moves automatically. The old stay's deposit pool stays with the old tenancy and is settled through `POST /v1/tenancies/{id}/deposit-settlements` on the old tenancy and its final bill, as for any ended stay. The new stay records depositAmountCentavos as its deposit_amount, as an assign does; no deposit_hold row is written by the transfer (the assign precedent). | SR-08; BR-TEN-05 (a pool per tenancy; apply credits the linked final bill); seed catalog on 004_transfer; app/README.md tenancy assign |
| D8 | Credit | Nothing moves. Ending the old stay runs the ADR0022 D2 offset against the old tenancy's bills (the credit_close trigger of migration 016 fires on any active to ended change), and any rest becomes a refund owed once the old pool's settlement marker is posted (ADR0022 D4). Credit is never carried to the new tenancy. | ADR0021 D1; ADR0022 D1, D2, D4 and its open item on credit across tenancies |
| D9 | Same property | The target space, the rate and the billing cycle must be in the old tenancy's property. A target space in another property is 400 INVALID_INPUT on space; a cycle of another property is 400 on billingCycleCode (the close answer); a rate that is inactive or pinned to another space is 400 on rateCode (the assign answer). A move between properties is a close followed by an assign. | Conservative: no document describes a cross-property transfer, and the old final bill must sit in a cycle of the old property (lintel_tenancy_effects); wire-rules.md (supplied refs must agree) |
| D10 | A transfer moves | A target space equal to the old stay's space (same grain and same key) is 400 INVALID_INPUT on space. Changing the rate of a stay in place is not a transfer. | Conservative: BR-OCC-10, UC-01 and the glossary describe a transfer as a move to another space; BR-TEN-04 pins the rate per tenancy and no document defines a mid-stay re-rate |
| D11 | Dates | The old stay ends at transferDate (exclusive) and the new stay starts at transferDate (inclusive), so the boundary day is counted once. transferDate must be after the old stay's move-in day (400 on transferDate, otherwise the old stay would be empty). No other bound is set (the close precedent). | BR-OCC-12; ck_tenancy_stay_bounds; app/README.md tenancy close |
| D12 | Order of answers | Core guards first: role 403, Origin and CSRF 403, body 400 (TransferTenancy shape) and Idempotency-Key. Then, in the replay transaction: the old tenancy under staff scope (404), the billing cycle (404), the rate (404) and the target space (404), each unknown or out-of-scope code the same 404 before any other answer; then the 400 field answers in this order: billingCycleCode (D9), space in another property (D9), space unchanged (D10), rateCode (D9); then the SR-10 locks (D14); an old stay that is not active 409 ALREADY_ENDED; transferDate on or before the move-in day 400 on transferDate (D11); a taken tenancyCode 409 DUPLICATE_RESOURCE; then the close and the insert under one savepoint, where the booking guard's refusals map as on assign: overlap 409 OVERLAP_REJECTED, capacity 409 CAPACITY_EXCEEDED, restriction 409 SPACE_RESTRICTED. | BR-TEN-06; BR-OCC-03; BR-RES-01; NFR-CONC-002; security-privacy.md (same 404 out of scope); app/README.md assign and close precedents |
| D13 | Rollback | Any refusal rolls back the whole attempt: the old stay stays active and open, no history row, inspection, bill header, audit row or replay record is written, and a later request with the same key and a corrected body can succeed. | BR-TEN-06; UC-01; snapshots.md ("a failed transfer appends neither") |
| D14 | Locks | In the SR-10 order: the tenant, then both units ascending by key (once when the same), then their rooms ascending, then their beds ascending, then the old tenancy FOR UPDATE; all before the close and the insert. guard_tenancy takes the same unit locks again on the insert, so a concurrent assign or transfer into the last slot serializes and exactly one commits. | SR-10 ("transfer locks both units before any close/insert"); NFR-CONC-002; BR-OCC-06 |
| D15 | Result | 201 MutationResult with resultId the new tenancyCode, resource tenancy, code CREATED: the transfer creates the new stay. A same-key, same-body replay is 200 DUPLICATE_IGNORED. | contracts/openapi.yaml (200 and 201); MinimalResult codes; wire-rules.md (replay never 201) |
| D16 | Audit | The trigger writes TRANSFER_OUT on the old tenancy and TRANSFER_IN on the new one, attributed to the caller through `lintel.actor_id` (the private tenancy key in target_id, as migration 008 does for ASSIGN and MOVE_OUT). The route writes TENANCY_TRANSFER on the new tenancy code with the replay fact: before the old tenancy code, status active and its space; after the body, the old status ended, moveOut transferDate, the move-out inspection code, the final bill number and the move-in inspection code. | security-privacy.md (atomic audit); migration 008 audit precedent; app/README.md assign and close |
| D17 | Fixture | The 004_transfer seed is not changed by this ADR. It predates the ruling and still records move_out/assign for its transfer; aligning it to D3 is left to the seed owner (open item), because golden counts do not depend on the event names and seeds have their own owner. | AGENTS.md (module ownership); seed-catalog.md |

## Migration

Migration 018 (a dedicated database PR) replaces lintel_tenancy_effects with
the D4 behavior and adds the deferred pairing check on occupancy_history. No
table, column, index or constraint changes; no data changes. Its reverse
header restores the migration 008 function and drops the pairing trigger.

## Open items (recorded, not invented)

- Moving the deposit hold from the old stay to the new one: no document
  allows it; today the old pool is settled on the old tenancy (D7).
- Carrying open credit to the new stay of the same tenant: no document allows
  it (ADR0022 open item, unchanged; D8).
- Transfers between properties are refused (D9); no document describes one.
- A transfer to the same space (a mid-stay re-rate) is refused (D10); no
  document describes one.
- transferDate is not tied to the billing cycle that carries the final bill,
  nor bounded against today (the close gap, unchanged).
- Whether the move-out inspection of a transferred stay may be skipped or
  merged with the move-in inspection of the new stay when both cover the same
  assets: no document says so, so both are written and performed separately.
- The pairing of transfer_out and transfer_in is derived (D5); no document
  defines a stored pairing key.
- The NFR-SEC-005 30/min payments/tenancy/rules bucket is not applied (the
  assign and close gap, unchanged).
- The 004_transfer fixture still records move_out/assign (D17).

## Consequences

Migration 018 lands first in its own database PR with native tests (a paired
transfer, a lone transfer_out or transfer_in refused at commit, a plain close
and assign unchanged) and the reverse header. Contract 1.8.0 (or the next free
minor version) then publishes D9 to D16 in wire-rules.md on the existing path,
with no path, field, schema or Problem code change. The app/rent PR builds the
route with tests for each answer, the rollback, the replay and a last-slot
race. The golden numbers do not change.

Sources: CK's delegation; contracts/openapi.yaml
(POST /v1/tenancies/{id}/transfer, TransferTenancy, MutationResult);
contracts/wire-rules.md; docs/01-requirements/business-rules.md (BR-OCC-03,
BR-OCC-06, BR-OCC-10, BR-OCC-11, BR-OCC-12, BR-TEN-04, BR-TEN-05,
BR-TEN-06, BR-RES-01, BR-INT-03, BR-INSP-01); docs/01-requirements/use-cases.md
(UC-01); docs/01-requirements/nfr.md (NFR-CONC-002, NFR-TX-003);
docs/02-data/schema-rulings.md (SR-08, SR-10); docs/02-data/data-dictionary.md
(T07, T16); docs/02-data/snapshots.md; docs/02-data/seed-catalog.md;
docs/reference/planning-snapshot/consolidation/C08-requirements.md (API-TRF-1);
db/migrations/003, 004, 008 and 016; docs/decisions/0021 and 0022;
app/README.md.

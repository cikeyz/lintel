# ADR0024 - The Inspection Perform Write

Status: Accepted 2026-10-17 (decided by Hark under delegation from CK). CK
delegated the open inspection perform rulings to Hark on 2026-10-17 ("decide
the best and stick with it"). Where an existing document, trigger or contract
entry already decides a point, this ADR follows it and names the source; the
rest are the most defensible choices consistent with those documents. No
independent review is recorded by this ADR.

Supersedes: nothing. Extends ADR0023 (the verified-charge write needs a
performed move-out inspection, D3) and the condition record create choices in
app/README.md.

## Context

No route performs an inspection. Tenancy assign writes a pending move-in
inspection and tenancy close a pending move-out inspection
(lintel_tenancy_effects, migration 008; FR-020, BR-INSP-01), but nothing moves
either to performed, so the ADR0023 verified-charge write and the staff
inspection screens (PR #60) can only reach a performed inspection through seed
SQL. web/README.md lists this as a gap.

What already decides the write:

- Contract 1.6.0 already publishes the operation:
  `POST /v1/inspections/{inspectionCode}/complete` with body
  CompleteInspection `{ conditionCodes: string[] }` (required), a 200
  MutationResult, roles admin and landlord, scope property, x-idempotency
  committed-domain-key and x-origin-required true (contracts/openapi.yaml,
  routes.json, endpoint-inventory.md; FR-012).
- wire-rules.md: "CompleteInspection accepts an empty conditionCodes array when
  zero registered assets apply at the request time. The scoped service still
  checks exact checklist completeness, unique condition codes and matching
  asset/tenancy/inspection provenance before recording performance; an empty
  body does not bypass that guard. Photos remain optional."
- BR-INSP-02 and SR-28: a performed inspection has its performer and time and a
  complete applicable asset checklist; SR-14: a performed move-in inspection
  covers the applicable registered assets at its request time.
- lintel_guard_inspection (migration 008, unchanged since): performed needs
  performed_at and performed_by (ck_inspection_performed), the performer must
  be active staff of the property (lintel_require_staff), every applicable
  asset (in the stay's space, created at or before requested_at and not retired
  by then) needs a condition record of the inspection and tenancy, no asset may
  have two records on the inspection, and a performed inspection is immutable
  (SQLSTATE 55000). lintel_guard_condition refuses a new record on a performed
  inspection.
- UC-04 and flow-specs.md (move-out): record the final asset conditions, then
  compare them with the matching move-in baseline.

What no document says: the order and codes of the refusals, the result, the
audit row, whether a move-out inspection may be performed without a performed
move-in baseline, how a second record of one asset on a pending inspection is
answered (guard_inspection then refuses the perform forever, because condition
records are append-only), and how the web enters the checklist.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | Route | The perform write is the published `POST /v1/inspections/{inspectionCode}/complete` with CompleteInspection. No new path (no `/perform`), field, schema or Problem code. The web labels the action "Mark inspection performed". | contracts/openapi.yaml, routes.json, endpoint-inventory.md (1.0.0 onward); AGENTS.md prohibited 2 |
| D2 | Who and what is stored | Staff only: admin on any property, a landlord on a current grant of the inspection's property (tenant 403). The inspection resolves under staff scope through tenancy and space leg; unknown or out of scope is the same 404 with no fields. performed_by is the caller and performed_at the database now(); neither is on the wire (CompleteInspection has no time or actor field). status becomes performed. | x-roles, x-property-scope; lintel_require_staff; ck_inspection_performed; security-privacy.md (same 404 out of scope) |
| D3 | Checklist | The perform does not create condition records. Records are entered first through the existing `POST /v1/condition-records` with inspectionCode; conditionCodes names them. conditionCodes must equal the inspection's condition records exactly: every sent code is a record of this inspection and its tenancy, every record of the inspection is sent, no asset has two records, and every applicable asset at requested_at (the guard_inspection rule) has one. An empty array is accepted only when no asset applies and the inspection has no records. A record of an asset that is not applicable (for example one registered after the request) may be on the checklist and must then be sent; it is not required. Photos stay optional. | wire-rules.md (exact completeness, unique codes, provenance; empty array); lintel_guard_inspection; SR-14; BR-INSP-02 |
| D4 | One record per asset | POST /v1/condition-records refuses a second record of the same asset on the same inspection with 409 DUPLICATE_RESOURCE naming assetCode, checked under the inspection row lock the route already takes. Reason: guard_inspection refuses a checklist with two records of one asset and condition records are append-only (append_conditions), so a second record would leave the inspection impossible to perform. A record with no inspection (tenancy-only or ad hoc) is unaffected; corrections after performing append such records (SR-28). | lintel_guard_inspection (count > 1 refused); append_conditions (migration 008); wire-rules.md 409 DUPLICATE_RESOURCE for a create whose source rule rejects duplicates; SR-28 |
| D5 | When | A move-in inspection may be performed whenever it is pending; no document bounds it by the stay's status or dates. A move-out inspection is written only by the close (FR-020), so it is performed at or after the close; one whose tenancy is not ended (reachable only by direct SQL) is refused 422 UNPROCESSABLE rule FR-020 "The tenancy has not ended." Performing a move-out inspection does not require a performed move-in baseline: the baseline gates the comparison's consequences, which the database already enforces where they happen (lintel_guard_report for a chargeable or existing-damage classification, guard_verified for the charge). guard_inspection itself does not ask for it. | FR-020, BR-INSP-01, SR-02; BR-COND-03, BR-INSP-05; migrations 008 and 009 |
| D6 | Already performed | A perform on a performed inspection is 422 UNPROCESSABLE rule FR-012, detail "The inspection is already performed." It is not 409: the Problem catalog has no state-conflict code, DUPLICATE_RESOURCE is for unique business keys, and the care writes answer a repeated state change with 422 (a repeat transition is 422 FR-010, a second verification 422 FR-011, a performed checklist 422 FR-012). A same-key, same-body retry of the successful perform is the 200 DUPLICATE_IGNORED replay, not a refusal. | wire-rules.md (409 DUPLICATE_RESOURCE scope; replay); app/README.md care choices; lintel_guard_inspection 55000 |
| D7 | Order of answers | Core guards first: role 403, Origin and CSRF 403, body 400 (CompleteInspection shape) and Idempotency-Key. A code sent twice in conditionCodes is 400 INVALID_INPUT on conditionCodes. Then, in the transaction: the inspection under staff scope (404) locked FOR UPDATE; already performed 422 (D6); move-out on a tenancy that has not ended 422 rule FR-020 (D5); each sent code in sent order, 422 rule FR-012 "<code> is not a condition record of this inspection." with details[].path conditionCodes.<index> (an unknown code is 422, not 404, because the inspection already resolved; a record of another inspection gets the same detail); a record of the inspection that was not sent, 422 rule FR-012 "<code> is recorded on this inspection but not in conditionCodes." (path conditionCodes); an asset with two records, 422 rule FR-012 "<assetCode> has more than one condition record on this inspection."; applicable assets without a record, 422 rule FR-012 "The checklist is incomplete: <n> applicable asset(s) have no condition record." with one details entry per missing asset (path conditionCodes, message the assetCode) in asset creation order. | ADR0023 D1 and D9 (precedent); wire-rules.md; FR-008 |
| D8 | Result | 200 MutationResult with resultId the inspectionCode, resource inspection, code UPDATED. The contract lists only 200 for this path; a replay is 200 DUPLICATE_IGNORED with X-Idempotent-Replay true. | contracts/openapi.yaml (/complete responses); MutationResult; wire-rules.md (replay never 201) |
| D9 | Concurrency, audit and rollback | The inspection row is locked FOR UPDATE before the state check (POST /v1/condition-records takes the same lock), so a concurrent second perform waits and then answers 422 (D6), and a condition record cannot slip in between the checklist check and the update. guard_inspection is the arbiter of last resort: its 55000 maps to the same 422 already-performed answer and its 23514 to 422 rule FR-012. The update and an audit row INSPECTION_PERFORM (target inspection, target id the inspectionCode, before status pending, after status performed with performedAt, kind, tenancyCode and conditionCodes) commit in one transaction with the replay record. A refusal rolls back: no update, audit row or replay record. Idempotency-Key replay, CSRF and Origin work as on POST /v1/payments. | SR-10, SR-27, FR-024; ADR0023 D10 (precedent); security-privacy.md (atomic audit) |
| D10 | Web | Staff only. The inspection detail of a pending inspection shows the checklist of applicable assets (the D3 rule read from GET /v1/assets and the stay), records a missing asset's condition through POST /v1/condition-records with conditionCode COND-<inspectionCode>-<assetCode> (deterministic, so a retry meets the 409 on conditionCode instead of a second record), and offers "Mark inspection performed" once every applicable asset has a record, sending every condition code of the inspection. conditionState is free text with suggestions, because the vocabulary is not frozen (data dictionary, condition_state). After a 200 the inspection reads are refetched, so the move-out damage charge panel becomes available without a reload. The server's answer stays the authority: each 422 shows its detail. | data-dictionary.md (condition_state); role-visibility.md; web/README.md gaps |

## Migration

None. Every state the write needs already exists and is guarded by migration
008 (status, performed_at, performed_by, ck_inspection_performed,
lintel_guard_inspection, lintel_guard_condition). D4 is answered by the route
under the inspection row lock, which every condition record write through the
API already takes; a partial unique index on condition_record(inspection_id,
asset_id) would duplicate guard_inspection's own rule, so none is added.

## Open items (recorded, not invented)

- A wrong condition entry on a pending checklist cannot be corrected through
  the API: condition records are append-only, and D4 refuses a second record of
  the asset. No document defines a correction of a pending checklist.
- Inspection.performedBy is a user UUID with no readable name on the wire
  (web/README.md gap, unchanged).
- Evidence references on condition records still answer 404 until SR-29
  evidence storage exists (app/README.md, unchanged).
- conditionState stays free text (data dictionary); no closed vocabulary.
- The NFR-SEC-005 30/min bucket is not applied (no document names a bucket for
  care writes, as for the verified-charge write).
- No route reads an inspection's applicable asset list; the web derives it from
  the asset and tenancy reads with the D3 rule, and the server rechecks it.

## Consequences

No migration. Contract 1.7.0 publishes the answers above on the existing
`POST /v1/inspections/{inspectionCode}/complete` and the D4 answer on
`POST /v1/condition-records` (no path, field, schema or Problem code added or
removed). The app PR builds the route and the D4 check with tests for each
refusal, the replay and a concurrent double perform; the web PR adds the
checklist entry and "Mark inspection performed" on the staff inspection detail;
the screenshot fixture then performs inspections through the API instead of
SQL. The golden numbers and seeds do not change: the seeds perform inspections
in SQL, which the triggers allow.

Sources: CK's delegation of 2026-10-17; contracts/openapi.yaml
(POST /v1/inspections/{inspectionCode}/complete, CompleteInspection,
MutationResult); contracts/wire-rules.md (CompleteInspection paragraph,
duplicate conflicts, replay); docs/01-requirements/prd.md (FR-012, FR-020);
docs/01-requirements/business-rules.md (BR-COND-03, BR-INSP-01, BR-INSP-02,
BR-INSP-05); docs/02-data/schema-rulings.md (SR-02, SR-14, SR-27, SR-28);
docs/01-requirements/use-cases.md (UC-04); docs/04-ui/flow-specs.md (move-out);
db/migrations/008_inspections.sql; db/migrations/009_damage.sql;
docs/decisions/0023-verified-charge-write.md; app/README.md; web/README.md.

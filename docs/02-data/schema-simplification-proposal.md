# Lintel schema simplification proposal

Date: 2026-11-11. Status: proposed for technical and adviser review. The integrity implementation retains the current schema shape. No consolidation, feature deferral or numerical adviser target is approved by this document.

The professor's reported concern is the size of the database. The [audit](database-audit-2026-11-11.md) identifies correctness/performance work that does not require fewer tables. This proposal makes the separate table-count tradeoffs concrete. Counts are computed from DBML by script and recorded with complete table sets in [schema-simplification-options.json](schema-simplification-options.json); views, roles and triggers are not counted as tables.

## Reviewable alternatives

| Alternative | Tables | Existing behavior | Main cost / decision |
|---|---:|---|---|
| Current design with ADR0039 safeguards | 37 | Preserved | Confirmed integrity fixes, no consolidation risk |
| Fold the payment-credit extension | 36 | Can be preserved | Dedicated payment/FK/trigger migration and financial regressions |
| Fold extension and unify credit-consumption storage | 35 | Can be preserved | Replace two credit-consumption relations with one constrained relation; migrate all provenance and reads |
| Credit consolidation plus defer preventive maintenance and reminders | 32 | Changes scope | Requires explicit FR-014/FR-025 deferral and corresponding UI/API/RTM/ADR changes; no feature removal is authorized here |

The requirement-preserving candidate to discuss is the 35-table design. It offers a modest structural reduction while retaining all financial and graded workflows. The 32-table alternative is a scope negotiation, not a technically equivalent replacement. A substantially lower target needs an explicit decision about which required flows the course no longer expects; it cannot be promised from normalization alone.

## Candidate 1: fold payment_credit into payment

Current payment_credit is an optional one-to-one extension keyed by payment_id, storing the immutable initial excess, a tenancy anchor and creation time. Payment already identifies its bill and the bill's tenancy. Proposed storage adds an immutable initial_credit_amount to payment and derives the tenancy through its bill. Non-overpayments have zero initial credit; do not derive historical excess from the bill's current balance.

Preserve payment's full received amount, unique transaction reference, receipt/method fields, append-only history and original created-at ordering. Preserve amount/finite-money constraints and validate initial credit against the canonical receipt-time calculation. Consumers can reference payment, with a guard proving that its initial credit is positive. The current dedicated credit FK proves subset membership automatically; the folded design needs an equivalent guard. Public payment/statement/stay DTOs and centavo arithmetic can retain their current shape.

Backfill the new column from payment_credit, verify one source per payment and matching tenancy, move dependent references only after verification, and remove the old table in a reviewed forward migration. Reconcile every payment's original credit, applications, refunds and remaining credit before and after. Existing immutable source migration files stay untouched.

## Candidate 2: one relation for credit consumption

credit_application records a source payment credit consumed by a bill. credit_refund_part records a source payment credit consumed by an owed refund. Both represent a positive amount taken from one source credit and differ in the target. A proposed credit_use relation has a source payment FK, positive finite amount, identity key, created-at, nullable bill_id FK and nullable refund_id FK, with exactly one target set.

Preserve multiple consumption steps from one credit to one bill; do not add a blanket unique(source,bill) constraint. Preserve the current unique(refund,payment) rule using a partial unique key for refund-target rows. Source credit may be consumed across several bills/refunds, but their combined sum cannot exceed its initial amount. Retain the private writer/transaction lock boundary, same-tenancy validation, oldest-first ordering and refund funding reconciliation.

The open-credit formula becomes initial credit minus the sum of credit_use. Bill reads sum only bill-target uses. Refund funding sums only refund-target uses. Existing application IDs and refund/payment associations must retain an explicit migration mapping; no row is dropped merely because a bill/refund target looks equivalent. This is a specific credit-subsystem consolidation, not a generic event or polymorphic target-id table.

The proposed shape and keys are design inputs. The data dictionary, constraints, DBML, mirror and a superseding ADR must be authored before any implementation. ADR0021/0022 currently name the old storage; the new ADR must preserve their financial policy while replacing the storage portions. Any public contract change remains a separate versioned PR. Regressions cover partial credit consumption, multiple later bills, close-time older-bill offsets, deposit precedence, repeated refunds, payout, concurrent payments, corrections and tenant/property scope.

## Simplify duplicated columns and pointers

These reduce synchronization even when the table count stays the same:

- Use verified_charge_report as the canonical report association; remove verified_charge.report_id only after redesigning the charge/link/post transaction and its guards/readers. Preserve sent order and position-one behavior on the existing API.
- Evaluate deriving verified_charge posting state from its canonical bill item, since the current posting trigger completes in the insert transaction. Preserve the current public state values and verified evidence.
- Evaluate deriving deposit_settlement.status from the event kind or enforce the intended correspondence. Retain deposit_hold, deposit_apply, refund and settlement as separate events.
- Correct the normalization document's partial-dependency explanation. If one rule selection belongs to a charge, evaluate storing that authoritative version at charge grain while retaining per-recipient calculation inputs. Snapshot redundancy must be explained accurately rather than labeled automatically normalized.

These changes require their own impact analysis and tests. The current pass does not remove these fields or silently reinterpret stored history.

## Tables retained for specific reasons

Keep bill separate from its items and payments; a statement has multiple lines and receipts. Keep utility_charge separate from allocations so the original charge total can reconcile to all shares. Keep tenant separate from tenancy and login, preserving repeat stays and people without accounts. Keep inspection separate from per-asset conditions, damage reports and repair actions. Keep physical assets separate from occupancy positions. Keep verified authorization facts separate from ordinary billing lines. Keep refund owed separate from the later payout under the current append-only model.

Keep the property/unit/room/bed hierarchy while the required three rental grains, room-shared charges and restriction granularity remain. A generic self-referencing space table needs new hierarchy/overlap enforcement and offers no demonstrated performance gain. Keep issue_category while metadata, the lookup API and recurrence grouping remain part of the design. Retain grant and session tables for current access and authentication behavior. Preserve audit/replay durability; do not replace domain provenance with unstructured audit JSON to cut tables.

## Adviser discussion and acceptance

Present the current and proposed credit relationships, the computed counts, and the same demonstration: Unit 1205 allocations, exact statement, partial/overpayment, move-out damage and deposit/refund, restriction/clearance and transfer history. Ask whether the concern is a numerical ceiling, too much feature scope, or the need to explain every table's purpose. No response is inferred in this document.

For any accepted alternative, require lossless backfill and per-source reconciliation, clean PG16 migration plus an existing-database upgrade rehearsal, unchanged golden numbers, scoped DTO agreement, concurrency tests and the CODEOWNERS review. G1/G2 sign-off is separate. Until a consolidation is selected, deploy only the confirmed integrity corrections under ADR0039.

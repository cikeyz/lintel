# ADR0041 - Financial Core Consolidation: Payments, Unified Credit Usage, Refunds, and Billing Reversals

Status: accepted for implementation under Backend Lead Ma. Kristina M. Espina Phase 3 architecture direction.

Requirements: FR-003, FR-006, FR-007, FR-008, FR-024, FR-025; UC-01, UC-02; BR-BILL-01..17, BR-PAY-01..12. Amends ADR0021, ADR0022, ADR0032, and ADR0038.

## Problem

The original database schema isolated financial side effects across separate 1:1 side-tables:
1. `payment_credit` (1:1 with `payment`) for tracking overpayment amounts forwarded as credit.
2. `credit_application` (credit applied to bills) and `credit_refund_part` (credit converted to cash refunds), duplicating credit consumption across two separate tables.
3. `credit_refund_payout` (1:1 with `credit_refund`) tracking the payout reference and recorded timestamp.
4. `billing_run_reversal` (1:1 with `billing_cycle`) tracking the cycle reversal status, reason, actor, and timestamp.

This fragmentation increased base table count to 37 without adding distinct lifecycle entities, requiring multi-table joins for fundamental ledger balance calculations, increasing transaction coordination overhead, and complicating auditing.

## Decision

Migration 027 consolidates four financial structures into their natural parent entities and establishes a polymorphic credit consumption model:

1. **Payment Credit Fold into Payment (`payment.credit_forwarded_amount`):**
   - The forwarded credit balance is stored directly on `payment.credit_forwarded_amount numeric(12,2)` with `CHECK (credit_forwarded_amount >= 0)`.
   - The standalone `payment_credit` table is removed.
   - Tenancy association is naturally derived through the parent bill relationship (`payment -> bill -> tenancy`).
   - The ledger writer function `lintel_credit_open(payment_id)` calculates open credit directly from `payment.credit_forwarded_amount` minus rows in `credit_use`.

2. **Polymorphic Credit Usage (`credit_use`):**
   - Consolidates `credit_application` and `credit_refund_part` into a unified `credit_use` table.
   - Differentiated by `use_kind IN ('bill_apply', 'refund_part')`.
   - Constraints enforce:
     - `use_kind = 'bill_apply'`: `bill_id IS NOT NULL` and `refund_id IS NULL`.
     - `use_kind = 'refund_part'`: `refund_id IS NOT NULL` and `bill_id IS NULL`.
   - Retains strict `lintel_ledger_writer` privilege boundaries: `lintel_app` has `SELECT` only; direct `INSERT`, `UPDATE`, or `DELETE` permissions are revoked.

3. **Credit Refund Payout Fold into Credit Refund (`credit_refund`):**
   - `credit_refund_payout` is folded into `credit_refund`.
   - `credit_refund` absorbs lifecycle columns: `status` (`'owed'`, `'paid'`), `transaction_reference`, `paid_at`, and `payout_recorded_by`.
   - `v_credit_refund` compatibility view is preserved, querying `credit_refund` directly.

4. **Billing Run Reversal Fold into Billing Cycle (`billing_cycle`):**
   - `billing_run_reversal` is folded into `billing_cycle`.
   - `billing_cycle` status domain is expanded to include `'reversed'` (`'open'`, `'posted'`, `'reversed'`).
   - Absorbs reversal columns: `reversal_reason`, `reversed_by`, and `reversed_at`.
   - Trigger `guard_cycle` and constraint trigger `check_cycle_reversal_offsets` enforce the transition from `posted` to `reversed`, requiring an authorized staff actor, non-blank reason, and exact negating adjustment offsets.

## Verification and Safety

- Rehearsal migration on PostgreSQL 16 preserves all existing payments, open credits, applications, refunds, and cycle states to the exact centavo.
- Compatibility views `v_bill_paid`, `v_tenant_balance`, and `v_credit_refund` maintain identical column contracts and performance characteristics.
- API endpoints retain their public JSON response structures (`resultId`, `resource`, `code`).

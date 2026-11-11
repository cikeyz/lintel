# Lintel Decision Log

Date: 2026-10-13. Inherited decisions are recorded from the frozen C06 pack; internal authoring choices are delegated by CONT-03. Accepted records are immutable; a future change uses a superseding ADR. Acceptance of a technical choice is not PR self-approval, instructor sign-off or a G1/G2 execution claim.

| Number | Title | Status | Record |
|---|---|---|---|
| 0001 | Adopt the project stack | Accepted, inherited | [0001-adopt-rentrack-stack.md](0001-adopt-rentrack-stack.md) |
| 0002 | One repository for the earlier merged ecosystem | Superseded by 0012 and 0010 | [0002-single-merged-repository.md](0002-single-merged-repository.md) |
| 0003 | Earlier REST-only integration | Superseded by 0010 | [0003-rest-only-integration.md](0003-rest-only-integration.md) |
| 0004 | Database sessions and argon2id | Accepted, inherited user half | [0004-db-sessions-argon2id.md](0004-db-sessions-argon2id.md) |
| 0005 | Drizzle and ordered SQL migrations | Accepted, inherited | [0005-drizzle-orm.md](0005-drizzle-orm.md) |
| 0006 | Local PostgreSQL truth and Neon demo face | Accepted, inherited | [0006-local-truth-neon-demo.md](0006-local-truth-neon-demo.md) |
| 0007 | Exact integer-centavo billing | Accepted, inherited | [0007-integer-centavo-billing.md](0007-integer-centavo-billing.md) |
| 0008 | Care baseline linked to tenancy | Accepted for internal authoring under CONT-03 | [0008-pre-move-in-damage-baseline.md](0008-pre-move-in-damage-baseline.md) |
| 0009 | Earlier workspace repository location | Absorbed by 0012 | [0009-repo-workspace-location.md](0009-repo-workspace-location.md) |
| 0010 | One application, database and UI | Accepted, inherited 2026-10-02 | [0010-fused-single-product.md](0010-fused-single-product.md) |
| 0011 | Lintel product and module names | Accepted, inherited 2026-10-02 | [0011-brand-lintel-lock.md](0011-brand-lintel-lock.md) |
| 0012 | One repository and current documentation layers | Accepted, inherited | [0012-repo-topology-fused.md](0012-repo-topology-fused.md) |
| 0013 | Internal ownership and transaction seams | Accepted for internal authoring under CONT-03; its no-code status sentence is superseded by 0020 | [0013-module-boundaries.md](0013-module-boundaries.md) |
| 0014 | Resolve Phase 1 schema and requirement conflicts | Accepted for internal authoring, 2026-10-13 under CONT-03 | [0014-phase1-schema-rulings.md](0014-phase1-schema-rulings.md) |
| 0015 | Persist individual-charge recipient | Accepted for internal authoring | [0015-individual-charge-recipient.md](0015-individual-charge-recipient.md) |
| 0016 | Scope tenant registration before assignment | Accepted for internal authoring | [0016-tenant-registration-scope.md](0016-tenant-registration-scope.md) |
| 0017 | Canonical statement-line provenance | Accepted for internal authoring | [0017-statement-line-provenance.md](0017-statement-line-provenance.md) |
| 0018 | Fused internal HTTP contract | Accepted for internal authoring; G2 review pending | [0018-internal-http-contract.md](0018-internal-http-contract.md) |
| 0019 | PG16 foundation and evidence boundaries | Accepted for internal implementation; formal gates pending | [0019-pg16-foundation.md](0019-pg16-foundation.md) |
| 0020 | Rulings for the open application gaps | Accepted 2026-10-17 (decided by Hark under delegation from CK); D5's overpayment answer is superseded by 0021; D8's reportCodes wording is superseded in part by 0023 | [0020-delegated-gap-rulings.md](0020-delegated-gap-rulings.md) |
| 0021 | Overpayment becomes credit on the next bill | Accepted 2026-10-17 (decided by CK 2026-10-17); supersedes 0020 D5 in part; its first two open items are resolved by 0022 | [0021-overpayment-credit-forward.md](0021-overpayment-credit-forward.md) |
| 0022 | Leftover credit at move-out is refunded to the tenant | Accepted 2026-10-17 (decided by CK 2026-10-17, legal basis researched by Hark); resolves two 0021 open items | [0022-credit-refund-at-move-out.md](0022-credit-refund-at-move-out.md) |
| 0023 | The verified-charge write (B3 seam) | Accepted 2026-10-17 (decided by Hark under delegation from CK); supersedes 0020 D8 in part | [0023-verified-charge-write.md](0023-verified-charge-write.md) |
| 0024 | The inspection perform write | Accepted 2026-10-17 (decided by Hark under delegation from CK); extends 0023 | [0024-inspection-perform-write.md](0024-inspection-perform-write.md) |
| 0025 | Tenancy transfer | Accepted 2026-10-19 (decided by Hark under delegation from CK); resolves the transfer gap in app/README.md | [0025-tenancy-transfer.md](0025-tenancy-transfer.md) |
| 0026 | Production serving, container image and demo seed | Accepted 2026-10-19 (decided by Hark under delegation from CK); extends 0006 and 0010; its demo billing run consequence is superseded by 0027; its demo maintenance SQL is superseded by 0028 | [0026-production-serving-and-demo-stack.md](0026-production-serving-and-demo-stack.md) |
| 0027 | The billing run | Accepted 2026-10-19 (decided by Hark under delegation from CK); supersedes 0026 in part (demo billing run) | [0027-billing-run.md](0027-billing-run.md) |
| 0028 | The maintenance schedule and task writes | Accepted 2026-10-19 (decided by Hark under delegation from CK); supersedes 0026 D5 in part (demo maintenance SQL) | [0028-maintenance-writes.md](0028-maintenance-writes.md) |
| 0029 | Payment receipt number, payment method and statement names | Accepted 2026-10-19 (decided by Hark under delegation from CK) | [0029-payment-receipt-and-statement-names.md](0029-payment-receipt-and-statement-names.md) |
| 0030 | Billing figures on the staff property dashboard | Accepted 2026-10-19 (decided by Hark under delegation from CK) | [0030-dashboard-billing-figures.md](0030-dashboard-billing-figures.md) |
| 0031 | Maintenance task edit, cancel and reopen | Accepted 2026-10-20 (decided by Hark under delegation from CK); answers the 0028 open item on task edit, cancel and reopen | [0031-maintenance-task-edit-cancel-reopen.md](0031-maintenance-task-edit-cancel-reopen.md) |
| 0032 | Billing run date guard, bill numbers and run reversal | Accepted 2026-10-20 (decided by Hark under delegation from CK); supersedes 0027 D2 and D7 in part | [0032-billing-run-guards-and-reversal.md](0032-billing-run-guards-and-reversal.md) |
| 0033 | Property address and stay space on a statement | Accepted 2026-10-20 (decided by Hark under delegation from CK); closes an ADR0029 open item | [0033-statement-address-and-space.md](0033-statement-address-and-space.md) |
| 0034 | Tenant payment list and acknowledgement receipt | Accepted 2026-10-20 (decided by Hark under delegation from CK); supersedes 0029 D11 in part (a tenant reads the payments of its own bills) | [0034-tenant-payment-receipts.md](0034-tenant-payment-receipts.md) |
| 0035 | Bill status on the Asia/Manila calendar date | Accepted 2026-10-21 (decided by Hark under delegation from CK); closes the first 0030 open item and extends 0030 D9 to the derived bill status | [0035-bill-status-manila-date.md](0035-bill-status-manila-date.md) |
| 0036 | Maintenance task overdue on the Asia/Manila calendar date | Accepted 2026-10-21 (decided by Hark under delegation from CK); closes the maintenance half of the first 0035 open item and replaces the current_date day in 0028 and 0031 D9; current stays ruled out of scope | [0036-maintenance-task-overdue-manila-date.md](0036-maintenance-task-overdue-manila-date.md) |
| 0037 | Staff Stays list and stay detail | Accepted 2026-10-21 (decided by Hark under delegation from CK); closes the web/README.md stay-screen gap | [0037-staff-stays-screens.md](0037-staff-stays-screens.md) |
| 0038 | Unused credit of a stay as one figure | Accepted 2026-10-21 (decided by Hark under delegation from CK); resolves the 0021 open item that no route reads a tenancy's open credit | [0038-stay-unused-credit.md](0038-stay-unused-credit.md) |
| 0039 | Ledger write boundary, stable ancestry and allocation configuration locks | Accepted for implementation under CK's 2026-11-11 instruction; independent review pending | [0039-database-integrity-and-rule-serialization.md](0039-database-integrity-and-rule-serialization.md) |
| 0040 | Allocation-rule write entry before tuple locking | Accepted for implementation under CK's 2026-11-11 conditional merge instruction; technical review pending | [0040-allocation-rule-write-entry.md](0040-allocation-rule-write-entry.md) |

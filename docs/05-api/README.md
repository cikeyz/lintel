# 05-api - Lintel API Reference

Version:1.3.0 (2026-10-17). Status: authored human reference; independent contract review pending; app/README.md lists the implemented routes. 1.1.0 adds 409 DUPLICATE_RESOURCE and the renewal-rotation Set-Cookie on authenticated responses, and states the password policy and admin reset rulings; 1.2.0 applies the ADR0020 rulings (MaintenanceQuery on the maintenance reads, nullable VerifiedCharge billNumber, overpayment and space-write conflict codes, availability, history-date, billing-run and previous-balance semantics); 1.3.0 applies ADR0021 (an overpayment is 201 with credit on the next bill instead of 409 ALREADY_PAID; Payment.creditForwardedCentavos, Statement.creditAppliedCentavos and creditForwardedCentavos) ([wire rules](../../contracts/wire-rules.md)).

The wire authority is [OpenAPI](../../contracts/openapi.yaml) and its matching [Zod](../../contracts/zod/index.ts). See [endpoint inventory](../../contracts/endpoint-inventory.md), [wire rules](../../contracts/wire-rules.md), and [field mapping](field-mapping.md). The YAML and runtime shapes change together only through a dedicated versioned contract PR with the required second reviewer.

Current endpoints are an authored interface, not a running API. No schema/route/header check substitutes for scope, rollback, concurrency or role enforcement against real PG16. The public values remain labels, integer centavos and PHP; private BIGINT joins and filesystem paths are not DTO fields.

Pre-merge review corrections and observed146-schema/17-test output are indexed in [PR review evidence](../07-testing/evidence/2026-10-13-pr-review/README.md). Initial1.0.0 is corrected within its dedicated PR before its first merge; G2 freeze remains pending.

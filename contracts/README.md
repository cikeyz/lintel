# Lintel Internal API Contract

Version:1.8.0 (2026-10-19; 1.7.0, 1.6.0, 1.5.0, 1.4.0, 1.3.0, 1.2.0, 1.1.0 and 1.0.0 authored 2026-10-17, 2026-10-17, 2026-10-17, 2026-10-17, 2026-10-17, 2026-10-17, 2026-10-17 and 2026-10-13). Status: authored review contract; G2 freeze pending. app/README.md lists the implemented routes. 1.1.0 adds the 409 DUPLICATE_RESOURCE code and the renewal-rotation Set-Cookie on authenticated responses (wire-rules.md, Rulings applied in 1.1.0); 1.2.0 applies the ADR0020 rulings (wire-rules.md, Rulings applied in 1.2.0); 1.3.0 applies ADR0021 overpayment credit (wire-rules.md, Rulings applied in 1.3.0); 1.4.0 applies the ADR0022 credit refund at move-out (wire-rules.md, Rulings applied in 1.4.0); 1.5.0 lets a tenant read the credit refunds of its own stays (wire-rules.md, Rulings applied in 1.5.0); 1.6.0 applies the ADR0023 verified-charge write (wire-rules.md, Rulings applied in 1.6.0); 1.7.0 applies the ADR0024 inspection perform write (wire-rules.md, Rulings applied in 1.7.0); 1.8.0 applies the ADR0025 tenancy transfer (wire-rules.md, Rulings applied in 1.8.0). One app/database/UI; no peer integration contract.

| Artifact | Purpose |
|---|---|
| [openapi.yaml](openapi.yaml) | Human-reviewed wire authority |
| [zod/index.ts](zod/index.ts) | Matching strict runtime shapes, integer money, roles and public codes |
| [routes.json](routes.json) | Authored method/path/role/requirement inventory, not backend routes |
| [endpoint-inventory.md](endpoint-inventory.md) | Readable inventory and source/addition counts |
| [wire-rules.md](wire-rules.md) | Session, scope, error, header, replay and domain rules |
| [golden fixture](examples/1205-split.json) | Five charges/23 allocations; A1/A2 and deposit values |
| [checker](scripts/check-contract.ts) | Schema, route, security/header/query/path/role/ref and golden checks; never rewrites YAML |
| [tests](tests/contract.test.ts) | Requirement-qualified shape and drift regression cases |

Tooling is pinned in package-lock.json. From the repo root: npm ci --prefix contracts --ignore-scripts, npm --prefix contracts run check, npm --prefix contracts test, and npm --prefix contracts run typecheck. This is a standalone authoring/validation package, not the missing application scaffold. Node22.21.1 check/test execution is captured in the [dated evidence folder](../docs/07-testing/evidence/2026-10-13-api-contract/README.md); the 1.1.0 run is in [2026-10-17-contract-1.1.0](../docs/07-testing/evidence/2026-10-17-contract-1.1.0/README.md) the 1.2.0 run in [2026-10-17-contract-1.2.0](../docs/07-testing/evidence/2026-10-17-contract-1.2.0/README.md) the 1.3.0 run in [2026-10-17-contract-1.3.0](../docs/07-testing/evidence/2026-10-17-contract-1.3.0/README.md) the 1.4.0 run in [2026-10-17-contract-1.4.0](../docs/07-testing/evidence/2026-10-17-contract-1.4.0/README.md) the 1.5.0 run in [2026-10-17-tenant-refund-read](../docs/07-testing/evidence/2026-10-17-tenant-refund-read/README.md) the 1.6.0 run in [2026-10-17-verified-charge-write](../docs/07-testing/evidence/2026-10-17-verified-charge-write/README.md) the 1.7.0 run in [2026-10-17-inspection-perform](../docs/07-testing/evidence/2026-10-17-inspection-perform/README.md) and the 1.8.0 run in [2026-10-19-tenancy-transfer](../docs/07-testing/evidence/2026-10-19-tenancy-transfer/README.md).

The [PR review evidence](../docs/07-testing/evidence/2026-10-13-pr-review/README.md) records the pre-merge corrections,146 matching schemas and17 CONTRACT-qualified regressions. Earlier source-local case names remain historical aliases; they do not mark application/PG16 cases Verified.

Generate only for intentional contract authoring: npm --prefix contracts run generate. API changes are dedicated PRs with YAML/Zod/doc/version changes together and a second reviewer. A checked authoring tree is not frozen or implemented. The PG16/Hono suites in test-plan.md remain future gates.

# Lintel System Context

Date: 2026-10-13. Status: authored target, not deployed. Source: ADR0010/0013; PRD personas; frozen C06 section 2.

One system serves landlord, admin/staff and tenant. Maintenance is a landlord/admin responsibility. The instructor receives the documented submission or walkthrough; no live grading integration exists. The internal worker is inside Lintel, not a fourth user or external service.

```mermaid
flowchart LR
    L[Landlord] --> S[Lintel: rental, billing and property care]
    A[Admin / staff] --> S
    T[Tenant: own statements and reports] --> S
    S --> D[One PostgreSQL 16 schema]
```

One UI and one database transaction boundary join Ledger and Upkeep. No peer, service principal, signed webhook, stub or reconcile boundary belongs to the target. Neon is the demonstration database copy, not a second module database.

See [container view](c4-containers.md), [security](security-privacy.md), and [deployment](deployment.md). Rendered [context SVG](exports/c4-context.svg) is generated from the committed DOT alongside it.

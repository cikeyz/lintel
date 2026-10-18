# Lintel System Context

Date: 2026-10-19. Status: as built on main. The API, worker and SPA run locally against PostgreSQL 16, as separate processes or as one Docker image (the API serves the SPA on one origin) in the local Compose stack of ADR0026; no public deployment exists. Source: ADR0010/0013/0026; PRD personas; frozen C06 section 2; app/README.md and web/README.md.

One system serves landlord, admin/staff and tenant. Maintenance is a landlord/admin responsibility. The instructor receives the documented submission or walkthrough; no live grading integration exists. The internal worker is inside Lintel, not a fourth user or external service.

```mermaid
flowchart LR
    L[Landlord] --> S[Lintel: rental, billing and property care]
    A[Admin / staff] --> S
    T[Tenant: own statements and reports] --> S
    S --> D[One PostgreSQL 16 schema]
```

One UI and one database transaction boundary join Ledger and Upkeep. No peer, service principal, signed webhook, stub or reconcile boundary exists. Neon remains the planned demonstration database copy, not a second module database; no Neon copy is wired up.

See [container view](c4-containers.md), [security](security-privacy.md), and [deployment](deployment.md). Rendered [context SVG](exports/c4-context.svg) is generated from the committed DOT alongside it.

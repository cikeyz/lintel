# Lintel Containers and Internal Components

Date: 2026-10-13. Status: target architecture authored; the shared-core application foundation exists in app/core (2026-10-17, main c173982); app/worker.ts runs the session cleanup; Ledger and Upkeep routes are listed in app/README.md; worker reminder/maintenance jobs do not exist; the SPA foundation (web/, 2026-10-17) holds the shell, sign-in and the Ledger space screens. Source: ADR0001/0005/0010/0013; frozen C06 sections 3-4.

| Container | Responsibility | Planned technology |
|---|---|---|
| Browser SPA | Single shell, scoped statements and operational flows | React/Vite, Query, Zustand, Tailwind |
| API | Session/CSRF/scope middleware and internal module routes | Hono, TypeScript, Web Standards |
| Worker | Reminder queue, cleanup, scheduled maintenance | Same application build, internal actor |
| Database | One schema, constraints, history, derived views | PostgreSQL 16; Drizzle mirror and ordered SQL |
| Private evidence store | Synthetic photo refs, served only after scope checks | EVIDENCE_ROOT, no public file path |

```mermaid
flowchart LR
    B[Browser SPA] --> API[Hono API]
    API --> DB[Single PostgreSQL 16]
    W[Internal worker] --> DB
    API --> E[Private evidence store]
```

Ledger owns tenancy/money, Upkeep owns condition/restriction, and shared core owns auth, audit and the transaction seams. app/core holds the shared core (single Hono app, session/scope middleware, audit and replay store); app/rent holds the Ledger property, room, occupancy, tenancy, tenant and billing reads; app/care holds the Upkeep asset, category, condition, damage report and repair reads; the rest of app/rent and app/care are not present implementation. A seam receives the current transaction handle; it does not open an independent transaction or make HTTP calls. The cycle/tenant/unit/room/bed/tenancy/inspection-report/bill lock order is shared by all writers.

Only one owner authors db and contracts at a time. Private IDs/actor UUIDs are internal joins; public codes are scoped lookups, never permission grants. Notification retries are the retained outbox mechanism, not eventual consistency between modules.

Rendered [container SVG](exports/c4-containers.svg) has committed DOT provenance. See [internal seams](internal-seams.md) and [RACI](../00-pm/raci.md).

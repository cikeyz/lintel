# Lintel Containers and Internal Components

Date: 2026-10-19. Status: as built on main. Nothing is deployed; the containers below run locally (commands in app/README.md and web/README.md). Source: ADR0001/0005/0010/0013; frozen C06 sections 3-4; app/, web/ and db/ on main.

| Container | Responsibility | Technology on main | State |
|---|---|---|---|
| Browser SPA (web/) | Single shell for staff and tenants: properties, units, occupancy, bills, payments, inspections, statements, account | React 19 + Vite, TanStack Query, Zustand, Radix, Tailwind 4 | Built; served by Vite dev (5173) or preview (4173), which proxy /v1 to the API so the browser sees one origin |
| API (app/main.ts) | Session/CSRF/scope middleware, audit and replay store (app/core), Ledger routes (app/rent), Upkeep routes (app/care) | Hono on Node 22 (@hono/node-server), Drizzle and SQL | Built; routes listed in app/README.md; APP_PORT defaults to 3000 |
| Worker (app/worker.ts) | Session cleanup every 5 minutes (`--once` for one pass) | Same application build, internal actor | Built for session cleanup; reminder and scheduled maintenance jobs do not exist |
| Database | One schema, constraints, history, derived views | PostgreSQL 16; ordered SQL migrations in db/migrations with a Drizzle mirror | Migrations 001 to 017 apply on a clean PostgreSQL 16 in CI |
| Private evidence store | Synthetic photo refs, served only after scope checks (SR-29) | EVIDENCE_ROOT, no public file path | Not built: no evidence route or table exists (app/README.md, Upkeep gaps) |

```mermaid
flowchart LR
    B[Browser SPA] -->|same origin, Vite proxies /v1| API[Hono API]
    API --> DB[Single PostgreSQL 16]
    W[Internal worker] --> DB
    API -.->|planned, not built| E[Private evidence store]
```

Ledger owns tenancy/money, Upkeep owns condition/restriction, and shared core owns auth, audit and the transaction seams. app/core holds the shared core (single Hono app, session/scope middleware, audit and replay store); app/rent holds the Ledger reads and writes (properties and spaces, rates and rules, tenants and tenancies, utility charges, billing, payments, deposit adjustments, credit refunds, history, statements); app/care holds the Upkeep reads and writes (assets, condition, damage reports, repairs, inspections and maintenance, verified charges, the dashboard). app/README.md lists every route and its gaps. A seam receives the current transaction handle; it does not open an independent transaction or make HTTP calls. The cycle/tenant/unit/room/bed/tenancy/inspection-report/bill lock order is shared by all writers.

Only one owner authors db and contracts at a time. Private IDs/actor UUIDs are internal joins; public codes are scoped lookups, never permission grants. Notification retries are the retained outbox mechanism, not eventual consistency between modules.

Rendered [container SVG](exports/c4-containers.svg) has committed DOT provenance. See [internal seams](internal-seams.md) and [RACI](../00-pm/raci.md).

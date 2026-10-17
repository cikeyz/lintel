# Web

The Lintel browser SPA (docs/03-architecture/c4-containers.md): React + Vite,
TanStack Query for server state, Zustand for the session, Tailwind through the
Lintel tokens only. Design plan and rules: [design language](../docs/04-ui/design-language.md).
Tokens: [src/styles/tokens.css](src/styles/tokens.css). Components:
[src/components/ui](src/components/ui/README.md).

## Layout

| Path | What it holds |
|---|---|
| src/api/ | Contract types generated from contracts/openapi.yaml (schema.d.ts), the fetch client that checks every response with contracts/zod, problem-code copy, query hooks |
| src/session/ | Signed-in user and the in-memory CSRF token |
| src/shell/ | The beam (top bar), role-aware navigation, page header |
| src/components/ | Shared components, the mark and the capacity meter |
| src/pages/ | One file per screen |
| tests/ | Vitest: formatting, navigation, components, client, source guards |
| e2e/ | Critique-loop screenshot runner and its account fixture |

## Commands

Run from the repository root on Node 22.

```sh
npm ci --prefix web --ignore-scripts
npm --prefix web run contract:check   # schema.d.ts equals a fresh generation
npm --prefix web run typecheck
npm --prefix web test
npm --prefix web run build
```

Against a running API (app/README.md), set APP_ORIGIN for the API to the SPA
origin (http://127.0.0.1:5173 for dev, http://127.0.0.1:4173 for preview) and
point the proxy at the API with LINTEL_API_URL:

```sh
LINTEL_API_URL=http://127.0.0.1:3000 npm --prefix web run dev
```

The proxy keeps the browser Origin so the API's exact Origin and CSRF checks
apply as in production, where the SPA and the API share one origin.

## Screens

| Path | Roles | Reads |
|---|---|---|
| /sign-in | signed out | POST /v1/auth/login, GET /v1/auth/me |
| /properties | admin, landlord | GET /v1/properties |
| /properties/:propertyCode | admin, landlord | GET /v1/properties/{id}, GET /v1/properties/{id}/units |
| /units/:unitCode | admin, landlord | GET /v1/units/{unitCode}, GET /v1/occupancy |
| /occupancy | admin, landlord | GET /v1/properties/{id}/units, GET /v1/occupancy per unit |
| /bills | admin, landlord | GET /v1/bills (status filter) |
| /bills/:billNumber | admin, landlord | GET /v1/bills/{id}, GET /v1/payments, POST /v1/payments |
| /statements | tenant | GET /v1/statements (own bills only) |
| /statements/:billNumber | tenant | GET /v1/statements/{id} |
| /account | every role | the session from GET /v1/auth/me |

## Gaps

- Production serving: the Hono app does not serve the built bundle, so the
  one-origin deployment (NFR-SEC-006, SPA same-origin with the API) needs a
  static-file route or a reverse proxy; no document says which.
- No logo source file exists (docs/06-brand logo-usage.md is planned); the
  mark is drawn from the brand guide's logo direction.
- ADR0021 credit forward is not on the wire yet (contract 1.2.0); payment entry shows the current 409 ALREADY_PAID refusal and needs the credit figures once the contract carries them.
- The seed has no restricted room or bed, so the restricted states are covered
  by component tests only.

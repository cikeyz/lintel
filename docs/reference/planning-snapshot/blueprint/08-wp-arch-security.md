# Work Package 08 - Architecture Diagrams, ADRs, Security and Privacy (A1, A2, A3)

Status: DRAFT for review. Writer agent output for the merged DBMS project blueprint swarm.
Scope: granular work packages for deliverables A1, A2, A3 as defined in `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:116-118`, scheduled into Phase 1 (master plan `:240`).

Sources read for this report (all read-only):

- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (deliverable catalog `:112-118`, repo structure `:163-184`, artifact standards `:193-224`, D1-D8 `:44-56`, risks `:276-289`)
- `DBMS/Project/01-RENTRACK-Group4/02-Architecture.md` (stack `:5-15`, repo layout `:17-24`, data flow `:26-30`, constraints `:32-36`)
- `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` (whole file, sections 1-12)
- `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` (whole file, sections 1-12)
- `DBMS/Project/01-RENTRACK-Group4/07-Decisions.md` (whole file)
- `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (sections 4-11)
- Supporting reads for grounding: `05-API-Contract.md`, `18-Merge-Readiness.md`, `09-Data-Dictionary.md`, `03-Data-Model.md`, `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`

Conventions used in this report:

- Citations are `path:line`. "not found" means the item does not exist anywhere in the workspace. "to verify at build" marks any claim not sourced from the workspace (including statutory specifics and toolchain details).
- Plain markdown, hyphens only, no emoji (master plan `:219`).

---

## 1. A1 - C4 L1/L2 + deployment diagrams

Basis: C4 model (master plan `:116`, standards `:327`). Contents required: "Mermaid sources + rendered SVG, ecosystem context, per-system containers, local vs Neon deployment" (master plan `:116`).

### 1.1 Deliverable files

Destination (master plan `:174-175`), inside the repo tree from section 4:

| File | Holds |
|---|---|
| `docs/03-architecture/c4-context.md` | DG-1 ecosystem context |
| `docs/03-architecture/c4-containers.md` | DG-2 RENTRACK containers, DG-3 DORMCARE containers |
| `docs/03-architecture/deployment.md` | DG-4 local dev deployment, DG-5 Neon defense deployment |

Plus committed SVG renders of every diagram (master plan `:198`: "committed SVG renders").

### 1.2 Diagram inventory

| ID | Diagram | C4 level | Mermaid type | File |
|---|---|---|---|---|
| DG-1 | Merged ecosystem system context | L1 | `flowchart TD` | c4-context.md |
| DG-2 | RENTRACK container view | L2 | `flowchart TD` with `subgraph` | c4-containers.md |
| DG-3 | DORMCARE container view (provisional) | L2 | `flowchart TD` with `subgraph` | c4-containers.md |
| DG-4 | Local development / graded-truth deployment | deployment | `flowchart TD` with host `subgraph` | deployment.md |
| DG-5 | Defense demo deployment (Neon) | deployment | `flowchart TD` with host `subgraph` | deployment.md |

Mermaid note: workspace precedent is fenced mermaid blocks inside markdown (`CPD1/README.md:76`, `SPPQ/Projects/G1-OBE-Syllabus/docs/system-architecture.md:5`). Mermaid's dedicated `C4Context`/`C4Container` syntax may or may not render in the chosen viewer - the workspace does not pin a mermaid version or renderer; default to `flowchart` + `subgraph` (renders everywhere), treat `C4*` syntax as "to verify at build". SVG render toolchain (mermaid-cli, editor export, or host rendering) is not found in the workspace: pick one at build and record it in the file headers.

### 1.3 DG-1 - Ecosystem system context (L1)

Purpose: one picture of the merged ecosystem: two systems, their humans, and the integration edge. Drawn to C4 L1 rules: systems as single boxes, no internals.

Elements (nodes):

| Node | Kind | Source |
|---|---|---|
| Landlord / property administrator | person | `03-Joint-Concept/...Concept.md:25` |
| Tenant | person (read own statement only) | `13-Auth-Security-Audit.md:7` |
| Landlord / maintenance administrator (DORMCARE side) | person | `03-Joint-Concept/...Concept.md:26` |
| RENTRACK | software system (rental, occupancy, billing, payments, statements) | `03-Joint-Concept/...Concept.md:25`, `02-Architecture.md:3` |
| DORMCARE | software system (condition, damage, inspection, repair, verified charges) | `03-Joint-Concept/...Concept.md:26`, `02-Architecture.md:3` |

Relationships (edges):

| From -> To | Label | Source |
|---|---|---|
| Landlord -> RENTRACK | manage occupancy, billing, payments | `...Concept.md:25` |
| Tenant -> RENTRACK | read own statement only | `13:7` |
| Landlord/maintenance -> DORMCARE | damage reports, inspections, repairs | `...Concept.md:26` |
| RENTRACK -> DORMCARE | `POST /v1/inspection-requests` (REST, /v1) | `05-API-Contract.md:13` |
| DORMCARE -> RENTRACK | `POST /v1/verified-charges`, `POST /v1/space-restrictions`, `POST /v1/space-clearances` | `05-API-Contract.md:17-19` |

Edge annotations (render as one legend note, not per-edge text): integration is REST only, scalar string refs only, HMAC-SHA256 + timestamp + nonce on service calls (`05-API-Contract.md:7`, `:23`); fence note: no shared database, no shared tables (`18-Merge-Readiness.md:31`).

Deliberately excluded from DG-1 (YAGNI): GitHub, Neon, static host (these are deployment/build concerns, DG-4/DG-5), databases (L2 concern).

### 1.4 DG-2 - RENTRACK container view (L2)

Purpose: everything inside RENTRACK plus its two neighbors (DORMCARE live, DORMCARE stub).

Elements (containers):

| Node | Container | Tech annotation | Source |
|---|---|---|---|
| C1 | Web SPA | React + Vite + Tailwind, static `dist`, no SSR | `02-Architecture.md:10-11`, `16-DevOps-Deploy.md:11` |
| C2 | API | Hono, Web Standards only; routes, billing-core, webhooks | `02-Architecture.md:7`, `:21`, `16:11` |
| C3 | Outbox worker | same image, second process/command | `16-DevOps-Deploy.md:11`, `:31` |
| C4 | PostgreSQL 16 | local truth / Neon demo branch, separate DB from DORMCARE | `02-Architecture.md:8`, `16:11`, `02-Architecture.md:34` |
| C5 | Contracts (build-time artifact) | `openapi.yaml` + zod-schemas + event-catalog + `1205-split.json` | `02-Architecture.md:12`, `:20`, `18-Merge-Readiness.md:19` |
| C6 | DORMCARE stub | Hono test double, separate port, in-memory, never touches RENTRACK Postgres | `18-Merge-Readiness.md:23` |
| C7 | DORMCARE (live, Group 5) | external container-level system | `18-Merge-Readiness.md:25` |
| A1 | Browser client | actor loading the SPA | `16-DevOps-Deploy.md:11` |

Internal annotations inside C2 (dashed sub-notes, not separate containers): billing run commits bill + items + allocations + outbox + audit in one tx, never hold a tx across HTTP (`02-Architecture.md:28`); payment tx shape (`02-Architecture.md:29`); ingest verify path (`02-Architecture.md:30`).

Relationships:

| From -> To | Label | Source |
|---|---|---|
| A1 -> C1 | static assets (any static host or `bun preview`) | `16:11` |
| C1 -> C2 | HTTPS JSON `/v1`, contract = OpenAPI + Zod, base URL from `VITE_API_BASE_URL` | `02-Architecture.md:12`, `16:19` |
| C2 -> C1 | serves `dist` same-origin in prod (Hono serves dist) | `13-Auth-Security-Audit.md:63` |
| C2 -> C4 | SQL via Drizzle; `DATABASE_URL` pooled for app, `DATABASE_URL_DIRECT` for migrations/seeds | `02-Architecture.md:9`, `16:19` |
| C2 -> C4 | outbox rows inserted in billing tx | `02-Architecture.md:28`, `16:31` |
| C3 -> C4 | `SELECT FOR UPDATE SKIP LOCKED` batch read | `16:31` |
| C3 -> C7 (or C6) | `POST /v1/inspection-requests`, HMAC-signed, retried with backoff outside tx | `18:13`, `16:31`, `13-Auth-Security-Audit.md:35` |
| C6/C7 -> C2 | three inbound endpoints, HMAC + scope + `eventId` dedup + `seq` ordering | `05-API-Contract.md:17-19`, `:24-25` |
| C5 -.-> C1/C2 | build-time contract authority (generated types only, never server code) | `05-API-Contract.md:7`, `18:19` |

Legend: solid = runtime call, dashed = build-time, border style distinguishes local vs Neon database state (details in DG-4/DG-5).

### 1.5 DG-3 - DORMCARE container view (L2, provisional)

Important: DORMCARE internal architecture is not found in the workspace. Group 5's planning set does not exist yet (master plan `:288`, RK9). This diagram is drawn only from the joint concept functions and must be marked "provisional - confirm with Group 5 before final render". If Group 5 never supplies internals, keep the diagram at boundary level (API + database + workflow functions) and say so in the file header.

Elements:

| Node | Container | Source |
|---|---|---|
| E1 | DORMCARE web UI (internals not found) | `...Concept.md:26` |
| E2 | DORMCARE API (receives inspection requests, emits 3 events) | `18-Merge-Readiness.md:13-15` |
| E3 | DORMCARE database (own application and database) | `...Concept.md:184` |
| E4 | Damage workflow `REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED` | `...Concept.md:139` |
| E5 | Condition baseline: move-in checklist, move-out comparison | `...Concept.md:157-164` |
| E6 | Recurring maintenance detection (same asset + category, 3+ reports in 6 months) | `...Concept.md:168` |
| E7 | Preventive maintenance schedules and tasks | `...Concept.md:176-180` |

Relationships:

| From -> To | Label | Source |
|---|---|---|
| RENTRACK -> E2 | `POST /v1/inspection-requests` -> `201 inspectionId PENDING` | `18:13` |
| E2 -> RENTRACK | `POST /v1/verified-charges` (tenant-caused only, `amountCentavos`) | `18:15` |
| E2 -> RENTRACK | `POST /v1/space-restrictions`, `POST /v1/space-clearances` | `18:15` |
| E4/E5 -> E2 | verified charge and restriction/clearance produced after inspection | `...Concept.md:164`, `:191`, `:196-199` |
| E3 <-> E4/E5/E6/E7 | condition and repair history preserved, no deletions | `...Concept.md:133` |

Entities shown as an inset list (from `...Concept.md:217-234`, right column): Property Reference, Unit/Room Reference, Property Asset, Condition Record, Damage Report, Inspection, Repair, Maintenance Schedule, Maintenance Task, Issue Category, Damage Classification, Verified Charge, Restriction/Clearance, Repair History.

### 1.6 DG-4 - Local development / graded-truth deployment

Source of the topology line: `16-DevOps-Deploy.md:11` ("Dev: static dist -> api (bun|node) -> local PG16 truth").

Elements (one host subgraph, "dev machine (Windows)"):

| Node | Detail | Source |
|---|---|---|
| N1 | Browser | `16:11` |
| N2 | Static dist (`vite` preview :4173, or API serving dist) | `16:43`, `13:63` |
| N3 | API process, bun (dev) or node >=22, port 3000 | `16:11`, `16:19`, `16:43` |
| N4 | Worker process (same build, second command) | `16:11`, `16:27` |
| N5 | Local PostgreSQL 16.x, port 5432, graded authority, migrations land here first | `16:11`, `16:43` |
| N6 | DORMCARE stub, localhost separate port, pre-staged HMAC fixtures | `16:11`, `18:23` |

Relationships:

| From -> To | Label | Source |
|---|---|---|
| N1 -> N2/N3 | HTTP localhost | `16:11` |
| N3 -> N5 | `DATABASE_URL` (dev) | `16:19` |
| N3 -> N5 | migrations/seeds run on `DATABASE_URL_DIRECT` | `16:19`, `16:27` |
| N4 -> N6 | HMAC-signed `POST /v1/inspection-requests` | `18:23` |
| N6 -> N3 | signed stub emits (`/__stub/emit-*`) | `18:23` |

Annotations: fixed ports PG 5432 / api 3000 / preview 4173, never re-port on defense day (`16:43`); repo and OneDrive excludes apply on this host (`16:43`); migrations never over pooled strings (`16:19`).

### 1.7 DG-5 - Defense demo deployment (Neon)

Source of the topology line: `16-DevOps-Deploy.md:11` ("Defense: static dist -> api (node 22) -> neon demo branch pooled + worker same build").

Elements:

| Node | Detail | Source |
|---|---|---|
| N1 | Defense laptop (Node 22 runtime, no global installs) | `16:23`, `16:43` |
| N2 | Static dist, `VITE_*` build-time vars only, no secrets in bundle | `16:11`, `16:19` |
| N3 | API `node ./dist/index.js` :3000, `NODE_ENV=production` | `16:27`, `16:19` |
| N4 | Worker `node ./dist/worker.js`, drained then started per runbook | `16:27`, `16:31` |
| N5 | Neon PG16 project, demo branch from main; two connection strings: pooled (app traffic) + direct/session (migrate, seeds, batch, dump) | `16:11`, `16:19`, `16:39` |
| N6 | DORMCARE endpoint: stub by default, Group-5 URL after live-switch (env only) | `16:19`, `18:25` |
| N7 | Backups: `pg_dump -Fc` local + neon-direct into gitignored `backups/` (max 3) | `16:35` |
| N8 | Fallback: local PG16 with identical seed (rollback L5, no network) | `16:47` |

Relationships:

| From -> To | Label | Source |
|---|---|---|
| N1/N2 -> N3 | same-origin SPA to API in prod | `13:63` |
| N3 -> N5 | pooled `DATABASE_URL` | `16:19` |
| N3 -> N5 | migrate/seeds/dump on direct string, never pooled | `16:19`, `16:35` |
| N4 -> N6 | signed inspection requests, retry/backoff | `16:31` |
| N6 -> N3 | three inbound signed events, `eventId` dedup + `seq` ordering | `05:24-25` |
| N7 -.-> N5 | dump before defense; restore path | `16:35` |
| N8 -.-> N1 | offline fallback swaps `VITE_API_BASE_URL` to localhost | `16:47` |

Annotations: warm-compute T-5min health + occupancy read under 500ms (`16:39`); rehearsal branch `demo-YYYYMMDD-initials` deleted within 24h (`16:15`); cold-start risk RK8 (master plan `:287`).

### 1.8 Skipped diagrams (recorded so nobody re-litigates)

- Sequence diagram of the 4 integration events: belongs to C3 event catalog (master plan `:109`) and D8 distributed mapping note (master plan `:101`), not A1.
- C4 L3 component internals of the API (billing-core, webhooks, outbox worker internals): not required by A1's "L1/L2" scope (master plan `:116`); data flow is covered by text in `02-Architecture.md:26-30`.
- Rollback ladder L1-L5 diagram: belongs to O1 runbook (master plan `:131`; `16:47`), referenced from deployment.md with a link only.

### 1.9 Shared diagram conventions (apply to all five)

- Every diagram carries title, date, legend, source file link (master plan `:198`).
- Mermaid source lives in the markdown; committed SVG renders alongside (master plan `:198`). Render toolchain: not found in workspace, pick at build, record in header.
- Node labels use stable codes from the tables above so A3 threat rows can reference them (T-rows cite DG nodes).
- Naming: kebab-case file names, no em dashes, no emoji (master plan `:219-220`).
- Fenced areas: the "no shared DB" fence must be visible on DG-1 and DG-3 (`18-Merge-Readiness.md:31`).

### 1.10 Acceptance checks (A1)

1. Files exist: `docs/03-architecture/c4-context.md`, `c4-containers.md`, `deployment.md` containing exactly DG-1..DG-5 (observed by reading the files; count diagrams, not claims).
2. Element and edge coverage: every row of the tables in 1.3-1.7 appears in the rendered diagram, and no diagram contains an element without a source line in this report. Verified row by row during the direct-verification pass (master plan `:267`).
3. Render evidence: one render command executed per diagram; SVG files present and openable (file size > 0, opened/inspected). Exit code alone is not evidence (master plan `:223`, `:299`).
4. Mermaid syntax gate: each fenced block parses in the chosen renderer with zero errors; output captured in the review notes.
5. Fence check: DG-1 and DG-3 show the no-shared-DB annotation (`18:31`).
6. Provisional marker: DG-3 header says provisional pending Group 5 input (risk RK9, master plan `:288`).
7. Style gate: no em dash, no emoji in any of the three files (scripted grep, zero matches).
8. Lifecycle: draft v1 -> source verification -> 3-5 reviewer critique -> consolidation -> final check recorded (master plan `:267`).

### 1.11 Effort estimate (A1)

| Work | Hours |
|---|---|
| DG-1 context | 1.0 |
| DG-2 RENTRACK containers | 1.5 |
| DG-3 DORMCARE containers (provisional) | 1.0 |
| DG-4 local deployment | 1.0 |
| DG-5 Neon deployment | 1.0 |
| Conventions, headers, SVG render + commit | 1.0 |
| Critique + consolidation pass | 1.0 |
| Total | 7.5 (range 6-9, one author) |

---

## 2. A2 - ADR set

Basis: MADR / Nygard (master plan `:117`, `:327`). Format: "MADR-minimal (context, drivers, options, outcome, consequences). Numbered, immutable, supersede via new ADR. `docs/decisions/` with a log table in its README" (master plan `:215`). Required retroactive set: "stack lock, repo topology, REST integration style, session auth, Drizzle choice, local/Neon strategy, centavo billing, damage baseline ownership" (master plan `:117`), plus repo location from D3 (master plan `:50`).

### 2.1 File conventions

- Location: `docs/decisions/` (master plan `:179`).
- File name pattern: `NNNN-kebab-title.md`.
- Every ADR: status line, context (drivers folded in), decision, alternatives, consequences (positive/negative), superseded-by line left empty until needed.
- `docs/decisions/README.md` carries the log table: number, title, status, date, supersedes (master plan `:215`).
- Immutable once accepted: corrections become a new ADR that supersedes (master plan `:215`).

### 2.2 Status legend

- `Accepted (retroactive)`: decision already closed with a dated source; ADR only records it.
- `Proposed`: recommendation exists but the deciding party has not confirmed (D1/D3/D5, master plan `:48`, `:50`, `:52`).

### 2.3 The backlog (9 candidate files)

| # | File | Title | Status |
|---|---|---|---|
| 0001 | `0001-adopt-rentrack-stack.md` | Adopt the RENTRACK stack (Bun + TypeScript + Hono, React + Vite + Tailwind, OpenAPI + Zod) | Accepted (retroactive) |
| 0002 | `0002-single-merged-repository.md` | One private repository for the merged ecosystem | Proposed [TEAM] |
| 0003 | `0003-rest-only-integration.md` | REST-only integration with scalar references, no shared tables | Accepted (retroactive) |
| 0004 | `0004-sessions-argon2id-hmac.md` | DB server sessions + argon2id for users, HMAC-SHA256 for service auth | Accepted (retroactive) |
| 0005 | `0005-drizzle-orm.md` | Drizzle + Drizzle Kit with SQL migrations | Accepted (retroactive) |
| 0006 | `0006-local-truth-neon-demo.md` | Local PostgreSQL 16 is graded truth, Neon branch is demo face | Accepted (retroactive) |
| 0007 | `0007-integer-centavo-billing.md` | TypeScript integer-centavo billing with Largest Remainder tiebreak | Accepted (retroactive) |
| 0008 | `0008-pre-move-in-damage-baseline.md` | Pre-move-in damage baseline owned by DORMCARE, linked to tenancy | Proposed [TEAM + prof] |
| 0009 | `0009-repo-workspace-location.md` | Repository lives inside the workspace at `DBMS/Project/04-Joint-Project/` | Proposed [CARL] |

Numbering constraint: master plan `:48` explicitly says repo topology is recorded "as ADR 0002", which forces stack lock to 0001.

#### ADR 0001 - Adopt the RENTRACK stack

- Context: RENTRACK closed five stack calls on 2026-09-21 in a documented swarm (`07-Decisions.md:3`); the master plan carries the stack as a locked decision surviving the merge (master plan `:30`). Merged docs need one citable record instead of restating debate history.
- Decision: Bun + TypeScript + Hono, Web Standards only, no `bun:*` imports, Node 22 runs submit/defense (`02-Architecture.md:7`, `16-DevOps-Deploy.md:23`). React + Vite + Tailwind SPA (`02-Architecture.md:10-11`). OpenAPI YAML as human contract authority, Zod as runtime authority (`02-Architecture.md:12`). Every `03-api` + billing-core file runs under bun AND node >=22 (`16:23`). Jev explicitly not in stack (`02-Architecture.md:15`, `07-Decisions.md:11`).
- Alternatives: StyleX for CSS - deferred, tally 5-1-1, same bytes at 2x lines, more compilers mean more OneDrive locks (`07-Decisions.md:7`); Supabase for Auth + RLS - accepted only with the tax stated (`02-Architecture.md:8`, `07-Decisions.md:8`); Jev as decision model - excluded from billing, legal, fairness (`07-Decisions.md:11`); bundler for the API - rejected implicitly, build is `tsc` emit "no bundler magic" (`16:27`).
- Consequences: + one stack for both subgroups, defense runtime pinned (`16:23`); + Tailwind keeps shadcn/TanStack ecosystem (`07-Decisions.md:7`); - dual-run discipline is permanent (rg gate for `bun:`/`Bun.` on every merge, `16:23`); - argon2id needs a pure-JS/WASM fallback on Node 22 (`16:23`); - no dependency churn within 48h of defense (`16:27`).

#### ADR 0002 - One private repository for the merged ecosystem

- Context: D1 [TEAM], two options on the table (master plan `:48`). Free private repos give collaborators write only and no branch protection (master plan `:49`, `:154`, `:222`).
- Decision (recommended): Option A - one private repo holding 2 apps + shared contracts + shared docs, CODEOWNERS per subgroup, single grade artifact and single link for the prof; runtime separation (separate DBs, REST only) unaffected (master plan `:48`).
- Alternatives: Option B - two app repos + one shared contracts repo; matches the older separate-repos planning line but costs sync overhead and 3 links (master plan `:48`).
- Consequences: + one home for `openapi.yaml` (freeze gate G2, master plan `:247`); + single README/board for the prof; - enforcement is convention only: PR flow + CODEOWNERS, no branch protection (master plan `:222`); - both subgroups share git history, so CONTRIBUTING needs one-writer-per-folder (master plan `:68`); - if the team picks Option B, this ADR is superseded and section 4 of the master plan splits (master plan `:189`).

#### ADR 0003 - REST-only integration, no shared tables

- Context: the joint concept states each group maintains its own application and database, integrated through REST, keeping both systems independently defendable (`...Concept.md:184`). The master plan lists this as a locked decision (master plan `:31`).
- Decision: separate apps and databases; REST only; scalar cross-system references (`unitCode`, `roomCode`, `spaceCode`, `tenancyId`), never serial PKs (`02-Architecture.md:34`, `18-Merge-Readiness.md:31`); frozen versioned `/v1` contract (`05-API-Contract.md:7`); 4 events: `inspection.requested` OUT, `charge.verified`, `space.restricted`, `space.cleared` IN (`18-Merge-Readiness.md:19`); guards: HMAC-SHA256 + timestamp + nonce, 5-min skew, default-deny scopes, `Idempotency-Key` / inbox `event_id` dedup, `last_seq` ordering with 409 stale reject, one-tx ingest or ROLLBACK, never hold a tx across HTTP (`05-API-Contract.md:23-26`, `18:17`); authority is frozen YAML + generated Zod types only, never server code (`05-API-Contract.md:7`); reconcile job as the missed-webhook net (`18-Merge-Readiness.md:35`).
- Alternatives: shared Postgres / Neon branch / foreign tables / cross-group SELECT - all rejected by the non-negotiable fence, violation path is reject + fall back to stub + audit + escalate (`18-Merge-Readiness.md:31`); importing server code across groups - rejected, frozen generated types only (`05-API-Contract.md:7`).
- Consequences: + both systems defendable alone, demo passes A1-A6 on the stub (`18:31`); + env-only live switch and rollback (`18:27`); - eventual consistency requires inbox dedup, seq ordering, and nightly reconcile (`05:24-27`, `18:35`); - contract drift risk RK3 (master plan `:282`) mitigated only by the G2 freeze + stub-first + one contracts owner (master plan `:247`, `:282`).

#### ADR 0004 - DB server sessions + argon2id (users), HMAC-SHA256 (services)

- Context: sessions decision closed with tally 4-2 users and 4-2 service; OAuth2 is the later target with the same scope strings (`07-Decisions.md:9`). PIN constants were later narrowed in the auth audit (`13-Auth-Security-Audit.md:11`).
- Decision: users authenticate with DB server sessions - `sessions` table, raw token `rt_s_` + base64url(32B), sha256 stored only, `__Host-rt_session` HttpOnly Secure SameSite=Strict cookie, separate hashed CSRF token, idle 30min sliding + absolute 8h, max 5 live sessions, rotation on carried-cookie login and role/scope change, single uniform `401 SESSION_INVALID` (`13:17-21`). Passwords: argon2id PHC v19, m=65536 KiB, t=3, p=1, salt 16B, tag 32B, benchmark gate 150-600ms on the slowest team machine, rehash on login when params differ (`13:11`). Services authenticate with HMAC-SHA256 over a canonical string with kid, timestamp, nonce, constant-time compare, scope map, 2-slot kid rotation (`13:35-39`).
- Alternatives: OAuth2/OIDC now - deferred, migration map keeps identical elements (`07-Decisions.md:9`, `13:43`); Supabase Auth - tax path only (`02-Architecture.md:8`); self-service password reset by email - blocked, no mailer; admin one-time reset token is the path (`13:77`, `13:13`); JWT bearer sessions for users - not found in the workspace.
- Consequences: + immediate revocation and restart-safe lockout counters (`13:21`, `13:13`); + prototype-to-OAuth2 path documented (`13:43`); + revocation reasons enumerated with audit rows (`13:21`); - stateful server needs a cleanup worker every 5min (`13:21`); - login UX limited to admin reset; - stale conflict must be fixed: `02-Architecture.md:13` and `16:23` still say p=2/4 while `13:11` and `09-Data-Dictionary.md:136` say p=1 (see section 4).

#### ADR 0005 - Drizzle + Drizzle Kit with SQL migrations

- Context: ORM locked with the stack - SQL-close, CTE pushdown, migrations as SQL files (`02-Architecture.md:9`; master plan `:30`).
- Decision: Drizzle + Drizzle Kit; migrations as ordered SQL files 001-006+ (gist, hierarchy, tenancy ranges, billing, outbox+inbox, audit) (`02-Architecture.md:19`); Drizzle-generated DDL plus hand SQL where needed with rollback chain (master plan `:97`); `drizzle-kit` runs with the DIRECT connection string, never pooled (`16:19`, `16:27`); schema sources feed the D4 constraint/index catalog (master plan `:96`).
- Alternatives: hand-written migrations only - partially retained (hand SQL allowed where needed, master plan `:97`); other ORMs (TypeORM, Prisma, Knex) - not found in the workspace, no debate on record.
- Consequences: + migrations are reviewable SQL in git and match the graded PG16 authority; + CTE pushdown suits the SUM/allocation queries; - CRLF breaks Drizzle checksums, so LF enforcement via `.gitattributes` is mandatory (`16:43`); - tool lock-in accepted; schema edits must go through the kit to keep checksums stable (implied by `16:43`, verify at build).

#### ADR 0006 - Local PostgreSQL 16 truth, Neon demo face

- Context: decision closed with tally 6-3-7 demo-weighted (`07-Decisions.md:8`). Neon cold start and venue network are live demo risks (master plan `:287`).
- Decision: local plain PG16.x is the graded authority; migrations land here first; Neon project is the demo face, never source of truth; one Neon branch per rehearsal (`demo-YYYYMMDD-initials`), deleted within 24h post-defense; git main and Neon main both hold clean seed only; pooled string for app traffic, direct/session string for migrations, seeds, batch, and dumps; seed order fixed (001-006, then `seed_unit1205`, then `seed_demo_sec13`); warm compute 5min before demo; `pg_dump -Fc` within 1h pre-defense; never run the live PG data directory inside OneDrive (`16:11`, `16:15`, `16:19`, `16:35`, `16:39`; master plan `:50`).
- Alternatives: Supabase (Postgres + Auth + RLS) - only with the tax accepted (`07-Decisions.md:8`); Neon as the source of truth - rejected by "never source of truth" (`16:11`); local-only defense - rejected by the stated defense topology (`16:11`), but retained as rollback L5 (`16:47`).
- Consequences: + grade reproducible offline (L5 fallback, `16:47`); + demo face gets Neon polish without risking the graded DB; + rehearsals are disposable branches; - dual-topology discipline (branch rule, clean-main rule, `16:15`); - cold-start risk RK8 (master plan `:287`); - pooled/direct string split is a standing footgun, documented per command (`16:19`, `:27`).

#### ADR 0007 - TypeScript integer-centavo billing

- Context: billing decision closed tally 4 TS-only, 2 conditional (`07-Decisions.md:10`); master plan carries "TypeScript integer-centavo billing (Largest Remainder, tenancy_id ASC tiebreak)" as locked (master plan `:30`).
- Decision: all billing math in integer centavos in TypeScript; ship gate A1 exactness 110000c/140000c/50000c, A2 statement 555000c, A6 zero variance with Largest Remainder and `tenancy_id` ASC tiebreak (`18-Merge-Readiness.md:7`); balances are views over SUM(bills) - SUM(payments), history append-only, reversals only (`02-Architecture.md:35`, `18:7`); golden fixture `1205-split.json` byte-identical on both sides (`18-Merge-Readiness.md:19`); cross-system amounts travel as `amountCentavos` integers (`05-API-Contract.md:17`); Rust billing only as an owner-named spike behind the TS API with a week-2 byte-identical gate, TS stays canonical (`02-Architecture.md:14`, `07-Decisions.md:10`).
- Alternatives: Rust core as the primary implementation - rejected, conditional spike only (`07-Decisions.md:10`); decimal/float arithmetic - not proposed anywhere in the workspace (not found); Jev-priced outputs - barred from billing math (`07-Decisions.md:11`).
- Consequences: + deterministic, script-checkable acceptance (A1/A2/A6 verifiable by query, master plan `:297`); + no float drift; + byte-identical golden fixture is the cross-group contract proof (`18:19`); - the Rust spike can never silently replace TS (gate wording must stay in the ADR); - every API boundary must keep integer centavos, no floats (`05:17`).

#### ADR 0008 - Pre-move-in damage baseline ownership (DORMCARE)

- Context: recorded prof feedback is "Integrate pre-move-in damages into DORMCARE's contract/system" (master plan `:17`), but no Contract entity exists in any file from either group and the wording admits two readings (master plan `:24`). D5 is open [TEAM + prof], confirmation due at Oct 3 (master plan `:52`, OQ-B `:306`).
- Decision (recommended, not yet confirmed): DORMCARE captures the move-in condition baseline on assets/spaces at tenancy start and links it to the tenancy reference; RENTRACK stores the tenancy and the money; integration events carry baseline references; move-out comparison and verified charges exclude pre-existing damage, using the "Existing damage" classification (master plan `:52`; `...Concept.md:152`).
- Alternatives: reading (b) - the baseline lives in the merge/integration contract only (master plan `:24`); storing the baseline inside RENTRACK - not proposed on file (not found).
- Consequences: + satisfies the prof's integration item with the DORMCARE workflow that already records move-in checklists and comparisons (`...Concept.md:157-164`); + keeps the never-shared-DB fence intact (`18:31`); - contract fields may change before freeze G2 (master plan `:247`); - interacts with open OQ6, the damage-path wiring for verified charges (`09-Data-Dictionary.md:168`); - if the prof picks reading (b) or another model at Oct 3, this ADR is superseded by a new one (master plan `:215`), and D7 must be rewritten accordingly (master plan `:100`).

#### ADR 0009 - Repo location inside the workspace

- Context: D3 [CARL] recommends `DBMS/Project/04-Joint-Project/` inside the workspace (master plan `:50`), while the DevOps doc opens with "Repo outside OneDrive sync (e.g. C:\dev\rentrack) OR exclude ..." (`16-DevOps-Deploy.md:43`). Both are on the table; the two documents disagree on the primary option (see section 4).
- Decision (recommended, awaiting Carl): place the repo at `DBMS/Project/04-Joint-Project/` (matches every existing repo living under OneDrive, keeps memory continuity) with mitigations: exclude `node_modules/`, `dist/`, dumps, `.env`; LF via `.gitattributes`; never run the live PG data directory inside OneDrive; repo-local `AGENTS.md` pointer kept out of git via `.git/info/exclude` (master plan `:50`).
- Alternatives: repo outside sync at `C:\dev\rentrack` (`16:43`); keep working inside `01-RENTRACK-Group4/` - superseded by the merge and section 4 of the master plan (master plan `:161`).
- Consequences: + all six workspace repos stay in one tree, memory/journal continuity; + mitigation list already written (R2 foundation files, master plan `:68`); - OneDrive + git friction is live risk RK4 (master plan `:283`), EPERM/EBUSY retries expected during install/build (`16:43`); - if Carl picks `C:\dev\rentrack`, memory files must record the external path and the workspace tree loses the repo (state change, master plan write path).

### 2.4 Candidate ADRs beyond the locked list (do not number without team go)

The locked set is the 9 above (master plan `:117` plus `:50`). These are documented decisions that could each become an ADR if the team wants fuller coverage; they are proposals, not commitments:

- `HMAC service auth with 2-slot kid rotation and default-deny scope map` (`13:35-39`).
- `OpenAPI + Zod as single contract authority for both groups` - on confirm, Group 4 proposes it to Group 5 (`07-Decisions.md:15`, `18-Merge-Readiness.md:9`).
- `Tailwind locked, StyleX deferred` (`07-Decisions.md:7`).
- `Transactional outbox + inbox pattern for cross-system events` (`02-Architecture.md:28`, `13:53`).
- `Append-only audit log enforced in the database` (`13:51`).
- `Stub-first integration with env-only live switch` (`18:23-27`).
- `Bun/Node dual-run rule with rg gate` (`16:23`).

### 2.5 Acceptance checks (A2)

1. Nine files present under `docs/decisions/` with `0001`-`0009` prefixes and kebab titles (observed by directory listing; count matches the table in 2.3).
2. `docs/decisions/README.md` log table lists all 9 with status and date (master plan `:215`).
3. Each ADR contains the four required blocks (context, decision, alternatives, consequences); verified by reading each file, not by counting headings with a script alone.
4. Every factual claim inside every ADR carries a `path:line` citation; scripted pass finds zero claims without a citation or a "not found" marker (master plan `:269`).
5. Status accuracy: 0001/0003/0004/0005/0006/0007 cite a dated closed decision; 0002/0008/0009 say Proposed and name the deciding party (master plan `:48`, `:50`, `:52`).
6. Conflicts flagged in place: 0004 mentions the p=1 vs p=2/4 discrepancy; 0009 mentions the OneDrive location disagreement (section 4 of this report).
7. Style gate: no em dash, no emoji (scripted grep, zero matches).
8. Lifecycle per master plan `:267` recorded in the PR description.

### 2.6 Effort estimate (A2)

| Work | Hours |
|---|---|
| 0001 (dense) | 1.0 |
| 0002, 0005, 0009 (short) | 0.5 each = 1.5 |
| 0003, 0004 (dense) | 1.0 each = 2.0 |
| 0006, 0007 | 0.75 each = 1.5 |
| 0008 (pending D5 wording) | 1.0 |
| README log table | 0.5 |
| Critique + consolidation | 0.75 |
| Total | 8.75 (range 7-10, one author) |

---

## 3. A3 - Security and privacy document

Target file: `docs/03-architecture/security-privacy.md` (master plan `:175`). Required contents: "OWASP Top 10 checklist applied, STRIDE-lite threat table, RA 10173 (PH DPA) notes: personal data inventory, retention, breach basics, PIA-lite; audit logging rules; secrets policy" (master plan `:118`). Basis: OWASP + NPC (master plan `:118`), standards line OWASP Top 10 / ASVS-lite / STRIDE and RA 10173 + NPC circulars (master plan `:327`).

Claim rule for this document: every security statement either cites a workspace line or is marked "to verify at build". The workspace is a planning set; nothing in it proves a control is implemented yet.

### 3.1 Section outline

| # | Section | Must contain | Source |
|---|---|---|---|
| S0 | Document control | status, date, owner, source list, legend distinguishing "cited" vs "to verify at build", scope exclusions | master plan `:269` |
| S1 | Scope, systems, trust boundaries | two-system fence; principals table; boundary list B1-B7 | `18:31`, `13:7` |
| S2 | Personal data inventory | table of every personal-data element with storage location and cross-system exposure | `09-Data-Dictionary.md:49`, `:136`, `13:17`, `05:17` |
| S3 | STRIDE-lite threat table | column contract + rows T-01..T-28 (section 3.2) | master plan `:118` |
| S4 | OWASP Top 10 mapping | rows A01-A10 with control cites and gaps (section 3.3) | master plan `:118`, `:327` |
| S5 | PH Data Privacy Act (RA 10173) notes | inventory, retention, breach basics, PIA-lite (section 3.4) | master plan `:118` |
| S6 | Authentication and session rules | consolidated summary of `13` sections 2-3, PIN constants, conflict note | `13:11`, `13:13`, `13:17-21` |
| S7 | Authorization rules | scope.ts single helper, RBAC matrix, IDOR/BOLA rules, test-matrix pointer | `13:23-31`, `13:69-73` |
| S8 | Rate limits and abuse controls | full limit table, middleware order, single-process caveat | `13:45-47` |
| S9 | Browser and transport hardening | CSRF, XSS/content rules, CSP + header suite, HSTS caveat | `13:61-67` |
| S10 | Audit logging rules | rules AR-1..AR-9 (section 3.5) | `13:49-55` |
| S11 | Secrets policy | rules SP-1..SP-8 (section 3.6) | `13:57-59`, `16:17-19` |
| S12 | Verification and maintenance | test matrix, re-run triggers, review lifecycle, evidence capture | `13:69-73`, `13:73`, master plan `:267` |

Trust boundaries for S1 (referenced by threat rows):

- B1: browser <-> API (cookies, CSRF, XSS).
- B2: API <-> RENTRACK PostgreSQL (SQL, app-role privileges, direct-SQL probe).
- B3: outbox worker -> DORMCARE (outbound HMAC signing).
- B4: DORMCARE -> API ingest (inbound HMAC verify, dedup, ordering).
- B5: auth/session subsystem (login, lockout, reset, session lifecycle).
- B6: operator/developer environment (`.env`, seeds, dumps, OneDrive).
- B7: repo and build chain (lockfile, review flow, free-tier limits).

Principals table for S1 (from `13:7`): landlord (session, argon2id, scoped writes), admin (all properties, overrides, users, audit), tenant (read own statement only), service DORMCARE (HMAC, inbound events only), system worker (in-process, outbox/cleanup/sweeps).

### 3.2 STRIDE-lite threat table - rows to fill

Column contract: `ID | Boundary | STRIDE | Threat | Control of record (cite) or gap | Residual risk / status`. Status values: `covered` (control designed in a workspace doc), `gap` (missing control, work item), `to verify at build` (design exists, implementation unproven).

| ID | Boundary | STRIDE | Threat | Control of record | Status |
|---|---|---|---|---|---|
| T-01 | B1 | S | Session fixation via carried cookie | Rotate on carried-cookie login, old row rotated (`13:21`); token is 256-bit raw, sha256 stored (`13:19`) | to verify at build |
| T-02 | B1 | T | CSRF on unsafe methods | SameSite=Strict + exact-Origin check + session-bound double-submit `X-CSRF-Token`, timing-safe (`13:63`); no GET mutates (`13:63`) | covered; re-test after session change (`13:73`) |
| T-03 | B1 | T | Stored XSS via tenant/landlord strings | React default escaping; lint-ban on `dangerouslySetInnerHTML`/`innerHTML`; JSON only, no JSONP (`13:65`) | covered; lint rule enforcement to verify at build |
| T-04 | B1 | T, I | IDOR/BOLA on scoped objects | scope.ts single helper, predicate folded into the same statement, out-of-scope = 404 with no field values (`13:23-27`) | covered; re-run matrix after any scope change (`13:73`) |
| T-05 | B1 | E | Role escalation through params or body | Role enum server-side, tenant_id from `users.tenant_id` never params, PATCH me allowlisted, last-admin 409 (`13:7`, `13:27`, `13:29`) | covered |
| T-06 | B1 | I | Tenant reads another tenant's statement | Tenant scope self-tenantId, statements query forced to own rows (`13:25`, `13:29`) | covered |
| T-07 | B5 | S | Credential stuffing / brute force | IP bucket then account counter, dummy-hash verify (no oracle), 5 failures in 15min lockout with doubling backoff to 30min (`13:13`, `13:47`) | covered |
| T-08 | B5 | I | Password oracle / stack-trace leakage | Uniform `INVALID_CREDENTIALS`, disabled/locked return `ACCOUNT_LOCKED` + Retry-After, no stack traces (`13:13`) | covered |
| T-09 | B5 | S | Weak password hashing or stale params | argon2id PHC v19 m=65536 t=3 p=1, benchmark gate, rehash on login when params differ (`13:11`) | gap: stale p=2/4 lines in `02:13` and `16:23` (section 4) |
| T-10 | B5 | I | Raw session token exposure at rest | Server stores sha256 only, returns raw once; `ip_hash` HMAC, no plaintext IP (`13:19`, `13:17`) | to verify at build |
| T-11 | B5 | R | Missing or ambiguous authentication evidence | audit rows for login success/failure+reason, logout, rotate, revoke, lockout, password change, reset issued (`13:55`) | covered |
| T-12 | B3/B4 | S | Forged service request | HMAC verify order: kid, skew 300s, nonce, constant-time compare, scope, raw-body verify, 256 KiB cap (`13:35`) | to verify at build |
| T-13 | B3/B4 | R, T | Replay of a captured request | Nonce store with 10min prune + timestamp skew; replay returns `REPLAY_DETECTED` (`13:35`) | to verify at build |
| T-14 | B4 | E | Peer writes outside its granted scope | Default-deny scope map: `dormcare:charges:write`, `rentrack:restriction:write`; new routes need map entry + contract change first (`13:37`) | covered |
| T-15 | B4 | I, T | Duplicate event posts a charge twice | inbox `event_id` PK dedup, retry returns 200 `DUPLICATE_IGNORED` (`05:24`, `18:17`) | covered; assert via U-DUP-1 (`15-Testing-Plan.md:29`) |
| T-16 | B4 | T | Stale or out-of-order events corrupt state | `last_seq` + `last_occurred_at` per spaceRef, incoming <= stored = 409 `STALE_REJECTED` (`05:25`) | covered |
| T-17 | B2/B4 | T | Shared-table shortcut breaks the fence | Never-shared-DB fence: no shared Postgres, no foreign table, no cross-group SELECT; violation = reject + stub fallback + audit + escalate (`18:31`) | covered by convention + reconcile; no technical enforcement documented - gap |
| T-18 | B1 | T | Injection through unvalidated input | Zod strict rejects unknown keys; 256 KiB body cap; JSON only (`13:27`, `13:35`, `13:65`) | to verify at build: SQL parameterization not stated anywhere in the workspace (not found) |
| T-19 | B1 | D | Request floods / resource exhaustion | One config module, all limits 429 + Retry-After; login, ingest, per-route and all-routes IP limits (`13:47`) | gap: in-memory buckets are single-process; shared store only when a second instance appears (`13:47`) |
| T-20 | B2 | T, R | Audit rows edited or deleted | App role INSERT+SELECT only, BEFORE UPDATE/DELETE trigger raises, TRUNCATE revoked (`13:51`) | to verify at build (migration 006 extension) |
| T-21 | B6/B7 | I | Secret committed or logged | Secrets policy: gitignored `.env`, `.env.example` placeholders, logger redaction of Authorization/Cookie/X-RT-Signature, never in docs (`13:59`, `16:19`) | covered by policy; no secret scanning on free private repos, compensated by one-time grep (master plan `:154`) |
| T-22 | B1 | I | Secret leaked into the browser bundle | Only `VITE_*` build-time vars, never `*_SECRET` or `DATABASE_URL*` in web output (`16:19`) | covered |
| T-23 | B2 | E | Direct SQL bypasses app authorization | App is the fence: per-role probe asserts DB alone would allow it; RLS deferred unless Supabase path chosen (`13:73`, `13:77`) | residual risk accepted, must be stated in S7 |
| T-24 | B6 | S | Demo credentials used outside demo | `DEMO_SEED_PASSWORD` demo-only; `NODE_ENV=production` on defense (`13:59`, `16:19`) | to verify at build |
| T-25 | B1 | I | MITM on browser or cross-system links | HSTS when TLS terminates; CSP `connect-src self`; HMAC with timestamp+nonce (`13:67`, `13:35`) | to verify at build: TLS termination setup not found in workspace |
| T-26 | B6 | I | Backup dumps leak tenant data | `pg_dump -Fc` into gitignored `backups/`, max 3, rehearsal dumps deleted with branches, defense dump kept until grades post (`16:35`) | covered |
| T-27 | B5 | S | Reset token theft or reuse | 256-bit token, hashed at rest, TTL 15min, single use, target sessions revoked, token never logged (`13:13`) | to verify at build |
| T-28 | B5 | E | Expired or revoked session reused | Idle 30min + absolute 8h, revoked_at reasons, single uniform 401, cleanup worker every 5min (`13:21`) | to verify at build |

Coverage check: S = T-07/T-09/T-12/T-24/T-27; T = T-02/T-03/T-04/T-13/T-16/T-17/T-18/T-20; R = T-11/T-13/T-20; I = T-06/T-08/T-10/T-15/T-21/T-22/T-25/T-26; D = T-19; E = T-05/T-14/T-23/T-28. All six STRIDE classes present.

Rows to add during critique (candidates, not yet written): physical loss of the defense laptop with `.env` present; Group 5 peer compromise sending well-formed but false charges (currently implied by T-14 only); supply-chain tampering via dependencies (moves to A06/A05 in S4).

### 3.3 OWASP Top 10 mapping items

Edition: workspace cites "OWASP Top 10 / ASVS-lite" (master plan `:327`) without pinning a year; use OWASP Top 10 2021 and note the edition choice as "to verify at build".

| Item | Applied controls (cite) | Gap / residual |
|---|---|---|
| A01 Broken Access Control | scope.ts predicate in-transaction (`13:23-25`); IDOR 404/403 rules (`13:27`); RBAC matrix per route (`13:29`); canonical predicates with FOR UPDATE (`13:31`); 4-case-per-role matrix with direct-SQL probe (`13:71-73`) | RLS deferred (`13:77`); probe re-run discipline must be scheduled (`13:73`) |
| A02 Cryptographic Failures | argon2id (`13:11`); sha256 token/`ip_hash` (`13:17`, `13:19`); HMAC-SHA256 service auth (`13:35`); HSTS when TLS terminates (`13:67`) | Encryption at rest (local disk, Neon) not addressed anywhere in the workspace (not found) - to verify at build |
| A03 Injection | Zod strict, unknown keys rejected (`13:27`); JSON only, no JSONP, no stack traces (`13:65`); body cap (`13:35`) | SQL parameterization claim not stated in the workspace (not found) - to verify at build against Drizzle query construction |
| A04 Insecure Design | Separate-DB fence (`18:31`); one-tx ingest or ROLLBACK (`05:26`); default-deny scopes (`13:37`); no self-service reset without a mailer (`13:77`); rate limits designed in (`13:47`) | No abuse-case review documented for DORMCARE-side workflows - to verify at build |
| A05 Security Misconfiguration | Header suite CSP/nosniff/Referrer/COOP/X-Frame/`no-store` (`13:67`); no CORS wildcard, same-origin SPA in prod (`13:63`); `.env.example` placeholders (`16:19`); no global installs on defense machine (`16:43`) | Branch protection unavailable on free private repos, convention + CODEOWNERS only (master plan `:154`, `:222`) |
| A06 Vulnerable and Outdated Components | Dependabot security updates on (master plan `:67`); `bun install --frozen-lockfile` (`16:27`); freeze: no version bumps within 48h of defense (`16:27`) | Secret scanning paid for private repos, compensated by gitignore + one-time key grep (master plan `:154`) |
| A07 Identification and Authentication Failures | argon2id PIN + benchmark gate (`13:11`); lockout + backoff (`13:13`); session rotation/expiry/max-5 (`13:21`); breached top-10k list check offline, 12-128 chars, no composition rules (`13:11`) | No MFA/step-up, deferred post-defense (`13:77`) |
| A08 Software and Data Integrity | Signed events + idempotency + ordering (`05:23-26`); frozen YAML authority, generated types only (`05:7`); frozen lockfile (`16:27`); audit rows in same tx as mutations (`13:53`) | No CI pipeline documented anywhere (not found) - review is human-only; to verify at build if CI is added |
| A09 Security Logging and Monitoring Failures | audit_log coverage list (`13:55`); admin-only paginated reads, export gated by `audit.export` (`13:55`); outbox dead-letter alert log (`16:31`) | No alerting/monitoring story beyond the demo (`16:31` is the only alert surface) - gap |
| A10 SSRF | Outbound destinations limited to env-configured `DORMCARE_BASE_URL` (`16:19`); no user-supplied fetch URLs documented (not found) | Confirm at build that no route fetches caller-supplied URLs - to verify at build |

### 3.4 PH Data Privacy Act (RA 10173) notes

Required blocks: personal data inventory, retention, breach basics, PIA-lite (master plan `:118`); standards line "RA 10173 + NPC circulars (PH privacy)" (master plan `:327`). Statutory specifics (section numbers of RA 10173, notification windows, NPC circular references) are not found anywhere in the workspace - every such statement is "to verify at build" against the statute text before the document is final.

#### S5.1 Personal data inventory

| Data element | Stored in | Source | Data subject | Cross-system exposure |
|---|---|---|---|---|
| `full_name`, `contact_phone`, `contact_email` | RENTRACK `tenant` | `09-Data-Dictionary.md:49` | tenant | no (events carry `tenancyId`/`tenantId` only, `05:17`) |
| `email` (citext), `password_hash`, `role`, `tenant_id`, lockout fields, `reset_token_hash` | RENTRACK `users` | `09-Data-Dictionary.md:136`, `13:17` | landlord/admin/tenant users | no |
| Session: `token_hash`, `csrf_token_hash`, `user_agent`, `ip_hash`, timestamps | RENTRACK `sessions` | `13:17` | authenticated users | no |
| Tenancy, occupancy history, statements, bills, payments (money tied to a tenant) | RENTRACK | `03-Data-Model.md:9`, `02-Architecture.md:35` | tenant | statements exported as CSV (logged), `13:55` |
| Damage/condition photos, descriptions, evidence IDs | DORMCARE | `02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md:68`, `:111`; `05:17` (`evidenceIds`) | tenant | evidence IDs cross the wire with verified charges (`05:17`) |
| `audit_log` before/after JSONB, `ip_hash`, `meta` | RENTRACK | `13:51` | all roles | no; redaction rules apply (`13:51`) |

Inventory rules for S2: one row per element, cite per row, mark `purpose` and `lawful basis` columns as PIA-lite inputs (S5.4), never paste real personal data as examples (use seed codes like TEN-1205-03, `13:3`).

#### S5.2 Retention and disposal

On file (cite these, then extend):

- Users: no DELETE ever; last active admin protected (`09-Data-Dictionary.md:136`).
- History and audit: append-only, closing rows instead of deleting (`02-Architecture.md:35`, `13:51`).
- Sessions: cleanup worker every 5min, batch 500, audited when >0 (`13:21`).
- Nonces: prune older than 10min in sweep (`13:35`).
- Backups: `backups/` gitignored, max 3, rehearsal dumps deleted with branches, defense dump kept until grades post (`16:35`).
- IP hashes / rate-limit buckets: buckets swept 1/min in memory (`13:47`); `ip_hash` retention period not found - gap.

To write at build (gaps, each marked "to verify at build" until decided): a retention schedule table (element, period, disposal action) covering tenant contact data, photos, statements, and audit rows; alignment with RA 10173 / NPC retention guidance (not found in workspace).

#### S5.3 Breach basics

On file: the leak playbook - per class: HMAC add-next-kid + switch peers; user credential admin reset + revoke all sessions; query `audit_log` for the exposure window and report (`13:59`). Standing rule: no secrets in files, docs, logs, transcripts (`13:3`); pasted-in-chat value = burned, rotate before demo (`13:59`).

To write at build (not found in workspace, mark accordingly): notification timing and recipients under RA 10173 / NPC rules (verify against the statute), breach register template, who declares an incident (owner from the RACI, master plan `:77`), and the demo-day variant of the playbook.

#### S5.4 PIA-lite

One-page processing inventory, answers drawn from S2 plus:

- Processors/roles: landlords, admins, tenants, maintenance staff; Group 4 and Group 5 as separate controllers of their own databases (`...Concept.md:184`).
- Purposes: rental/occupancy/billing management (`...Concept.md:25`); property condition and damage management (`...Concept.md:26`).
- Recipients: cross-system events carry `tenancyId`, `tenantId`, `unitCode`, `roomCode`, `spaceCode` (`05:13`, `05:17`) - minimum necessary set, justified by the fence (`18:31`).
- Security measures: pointer to S3-S11 of this document.
- Explicit out-of-scope: no public marketplace, no AI, no IoT (`...Concept.md:263-270`).
- NPC PIA form format and thresholds: not found - "to verify at build".

### 3.5 Audit logging rules (S10, restate from `13:49-55`)

- AR-1 Schema: `bigserial id`, `created_at`, `actor_type user|service|system`, `actor_id`, `actor_role`, `session_id`, `kid`, `action`, `target_type`, `target_id`, `property_id` scope key, `before/after` JSONB, `ip_hash`, `meta` JSONB default `{}` with requestId/cycleId/reason/counts, no secrets; CHECK that service rows carry `kid` (`13:51`).
- AR-2 Append-only enforcement: app role INSERT+SELECT only; BEFORE UPDATE/DELETE trigger raises; TRUNCATE revoked (`13:51`).
- AR-3 Redaction: before/after never carry hashes, tokens, signatures, or full bodies; password change logs "changed" (`13:51`).
- AR-4 Tx coupling: billing run, payment, and service ingest commit mutation + audit in one tx; auth events are post-commit single rows; never hold a tx across HTTP (`13:53`, IM Mod5 atomicity + log recovery).
- AR-5 Logged classes: auth events, users/grants, inventory, tenancy (including `over_capacity_rejected`), billing (run start/commit/rollback, corrections, rules), payments (including `duplicate_reference_rejected`), service events (charge/restriction/clearance/duplicate/stale/manual_override, `auth_failure` kind), ops (cleanup counts, `secret.rotate` kids only) (`13:55`).
- AR-6 Deliberately not logged: statement views and high-volume reads; exports are logged (`13:55`).
- AR-7 Access: admin-only, paginated; no export without `audit.export` (`13:55`).
- AR-8 Actors: user, service, system (`13:3`, `13:51`).
- AR-9 Indexes: created/target/actor/property (`13:51`).

### 3.6 Secrets policy (S11, restate from `13:57-59`, `16:17-19`)

- SP-1 Inventory: `DATABASE_URL` (app DML) + `MIGRATE_DATABASE_URL`/`DATABASE_URL_DIRECT` (DDL, never in runtime env) (`13:59`, `16:19`); `SESSION_SECRET` 32B+ (`16:19`); `DORMCARE_HMAC_SECRET`, `DORMCARE_KID_1/2` (`13:59`, `16:19`); `DORMCARE_BASE_URL` (`16:19`); `ARGON2_PEPPER` optional (`13:59`); `IP_HASH_SALT` (`13:59`); `DEMO_SEED_PASSWORD` demo-only (`13:59`); `PORT`, `NODE_ENV`, `OUTBOX_*` (`16:19`); build-time `VITE_API_BASE_URL`, `VITE_DEMO_UNIT` are safe-to-expose (`16:19`).
- SP-2 Storage: gitignored `.env` locally, machine env on host, CI secrets; `.env.example` placeholders only; defense machine carries its own `.env` (`13:59`, `16:17-19`).
- SP-3 Never in: git, code, migrations, audit rows, logs (redact Authorization/Cookie/X-RT-Signature at the logger), docs, transcripts (`13:59`).
- SP-4 Bundle boundary: never `*_SECRET` or `DATABASE_URL*` in the web app, Vite output, logs, or committed docs (`16:19`).
- SP-5 Rotation: 2-slot kid rotation with out-of-band sharing via password manager, never chat/docs/commits, audit `secret.rotate` (kids only) (`13:39`); fresh `SESSION_SECRET` per new Neon branch if a prior one was screen-shared (`16:19`).
- SP-6 Burn rule: any value pasted in chat is burned, rotate before demo (`13:59`).
- SP-7 Leak playbook: per class (HMAC kid rotation; admin reset + session revoke; audit exposure window query) (`13:59`).
- SP-8 Audit rows: `meta` default `{}` carries no secrets; CHECK that service rows carry `kid` only (`13:51`).

### 3.7 Acceptance checks (A3)

1. File exists at `docs/03-architecture/security-privacy.md` with sections S0-S12 present (observed by reading the file).
2. Threat table: 28 rows present; every row has either a `path:line` cite or an explicit gap/"to verify at build" marker; scripted count of citation-bearing rows reported (no eyeballing).
3. STRIDE coverage: each of the six classes appears at least once (grep the STRIDE column, report counts per class).
4. OWASP table has exactly 10 mapping rows (A01-A10), each with a cite or an explicit gap.
5. Privacy: S2 inventory rows each trace to `09-Data-Dictionary.md`, `13`, `16`, or `05`; zero statutory section numbers or notification windows appear without a "to verify at build" marker.
6. S10 contains AR-1..AR-9 and S11 contains SP-1..SP-8, each with cites to `13:49-59` or `16:17-19`.
7. Conflict pointers present: p=1 vs p=2/4, OneDrive location, stale merge-status lines (section 4 below).
8. Style gate: no em dash, no emoji (scripted grep, zero matches).
9. Lifecycle: 3-5 reviewer critique + consolidation recorded (master plan `:267`).
10. Cross-file consistency: node codes (C1-C7, E1-E7, N1-N8) match A1 diagrams; ADR numbers referenced in S6/S7 resolve to files in section 2.

### 3.8 Effort estimate (A3)

| Work | Hours |
|---|---|
| S0-S2 (scope, boundaries, data inventory) | 1.5 |
| S3 threat table (28 rows + candidates) | 2.5 |
| S4 OWASP mapping (10 rows) | 1.5 |
| S5 PH DPA notes (inventory, retention, breach, PIA-lite) | 2.0 |
| S6-S9 summaries (auth, authz, rate limits, headers) | 1.0 |
| S10-S11 (audit rules, secrets policy) | 1.0 |
| S12 + critique + consolidation | 1.0 |
| Total | 10.5 (range 9-13, one author) |

---

## 4. Conflicts and gaps found while reading sources

Carry these into the ADRs and the security doc; resolve before the Phase 1 gate (master plan `:240`).

1. argon2id parallelism: `13-Auth-Security-Audit.md:11` and `09-Data-Dictionary.md:136` pin p=1 ("PIN narrowed from p=2/4"), while `02-Architecture.md:13` and `16-DevOps-Deploy.md:23` still say p=2/4. Likely stale lines from the 2026-09-21 lock; ADR 0004 must declare p=1 the value of record and the two stale lines fixed.
2. Repo location: master plan `:50` recommends inside the workspace, `16-DevOps-Deploy.md:43` leads with outside sync. ADR 0009 must pick one before scaffold; RK4 covers the friction either way (master plan `:283`).
3. Stale merge status: `07-Decisions.md:15-16` and `18-Merge-Readiness.md:9` still say the merge is unconfirmed; master plan `:26` already flags this. Fix status lines when the merged doc set lands (out of scope for A1-A3, but the ADR 0003 context must not repeat the stale claim).
4. Damage baseline (D5) is undecided: `02`/`05`/`18` assume events exist but no baseline fields are specified anywhere; OQ6 (`09-Data-Dictionary.md:168`) is the wiring question. ADR 0008 stays Proposed until Oct 3 (master plan `:52`, `:306`).
5. DORMCARE internals not found: no Group 5 architecture/security doc exists (master plan `:288`); DG-3 is provisional and A3's threat rows only cover the DORMCARE link (B3/B4), not their internals. Ask Group 5 for their container view and any security assumptions.
6. Security claims with no workspace source: SQL parameterization, TLS termination, encryption at rest, CI integrity checks, statutory RA 10173 specifics, alerting beyond the demo. All marked "to verify at build" in sections 3.2-3.4.
7. Free-tier limits shape security posture: no branch protection and no secret scanning on private free repos (master plan `:154`, `:222`); compensating controls are CODEOWNERS + PR convention + gitignore + one-time grep.

---

## 5. Package totals and sequencing

- Effort: A1 ~7.5h + A2 ~8.75h + A3 ~10.5h = ~27h single author (range 22-32h), plus review cycles.
- Parallelism: three deliverables are three separate files under `docs/03-architecture/` and `docs/decisions/`, so three writers can run in parallel with zero file collisions (one writer per file, master plan `:268`).
- Sequencing: A2 first or concurrently - A1 diagrams and A3 sections reference ADR numbers. A1 and A3 run in parallel after A2's numbering table (section 2.3) is fixed.
- Phase fit: all three land in Phase 1 documentation baseline, gate G1 (master plan `:240`).
- Dependency: A3's S5.4 PIA-lite and ADR 0008 both wait on Oct 3 inputs (rubric/deadline D6, damage reading D5); draft them as Proposed/DRAFT and close after the meeting (master plan `:52`, `:53`).
- Verification culture: every completion claim reports artifact inspected, command run, observed output, verification level (master plan `:223`, `:299`).

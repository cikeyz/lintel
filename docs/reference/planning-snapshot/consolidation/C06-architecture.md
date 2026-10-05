# C06 - Architecture Spec v2: Lintel (Fused Product), ADR Set v2, and Security Deltas

Status: DRAFT v1 for the consolidation pass, 2026-10-03. Updated 2026-10-02 (fix wave).
Writer: writer agent C06 in the consolidation swarm. Write scope: this file only; everything else read-only.
Locked inputs: D9 = B, ONE fused software (single app, single database, single UI) per `MSTR:361`; brand **Lintel** locked 2026-10-02 per `BRAND:3`; module names locked 2026-10-02 Option B (Lintel Ledger for rental/billing M1, Lintel Upkeep for condition/maintenance M2). Outbox stance (canonical): the outbox is RETAINED as an internal worker mechanism of the single app; only the cross-system bridge semantics are retired. Updated 2026-10-02 (fix wave).
Purpose: the architecture specification v2 for one app. It replaces the branch-A architecture, ADR, and security content of the V1 blueprint and V2 documentation set wherever that content assumed two applications joined by REST.
Consumption target: Phase 1 files `docs/03-architecture/c4-context.md`, `c4-containers.md`, `deployment.md`, `security-privacy.md`, and `docs/decisions/*` in the repo (`REPO/README.md:113-126`).

Conventions used in this file:

- Citations are `KEY:line` or `KEY:line-line`. Source keys are defined in the table below. "not found" means the item was searched and does not exist in the workspace. `[INF]` marks an inference or a consolidation judgment, not a source claim.
- Branch-A planning (V1 blueprint and V2 docs) is treated as superseded input per `MSTR:361`, not as a target. Where a branch-A passage is still the best available detail for a surviving decision, it is cited as such and marked.
- No em dashes, ASCII only, plain hyphens. Counts are stated only where computed by script or read directly.

## 0. Source keys

| Key | File |
|---|---|
| `MSTR` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| `BP08` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/08-wp-arch-security.md` |
| `V2-02` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` |
| `V2-03` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/03-fusion-architecture-options.md` |
| `V2-06` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/06-fused-product-brief.md` |
| `V2-09` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/09-invariants.md` |
| `V2-10` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/10-data-ownership-identifiers.md` |
| `V2-13` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/13-ui-ux-spec.md` |
| `V2-14` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/14-nfr-spec.md` |
| `V2-17` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/17-implementation-plan-spec.md` |
| `V3` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/V3-brand-fusion-consistency.md` |
| `BRAND` | `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/18-lintel-decided.md` |
| `R02` | `DBMS/Project/01-RENTRACK-Group4/02-Architecture.md` |
| `R05` | `DBMS/Project/01-RENTRACK-Group4/05-API-Contract.md` |
| `R07` | `DBMS/Project/01-RENTRACK-Group4/07-Decisions.md` |
| `R13` | `DBMS/Project/01-RENTRACK-Group4/13-Auth-Security-Audit.md` |
| `R16` | `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md` |
| `R18` | `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md` |
| `REPO` | `DBMS/Project/04-Joint-Project/` (repo root) |
| `MEM` | `DBMS/MEMORY.md` |
| `JRN` | `DBMS/JOURNAL.md` |

## 1. Locked context and supersession map

### 1.1 Locked facts

| Fact | Value | Evidence |
|---|---|---|
| Fusion branch | D9 = B: one application, one PostgreSQL database, one user interface | `MSTR:361`; `MEM:7`; `JRN:7` |
| What it supersedes | REST boundary, HMAC service auth, inbox/outbox bridge, frozen /v1 cross-system contract, two-app data ownership split; combined ERD becomes THE schema | `MSTR:361` |
| Approving context | Carl relayed Engr. Oquindo approved the fused-as-one-software direction | `MSTR:361` |
| Brand | Lintel, locked 2026-10-02; brand guide is the authority | `BRAND:3`; `REPO/README.md:58-61`; `REPO/docs/06-brand/brand-guide.md:1-12` |
| Repo | Bootstrapped at `DBMS/Project/04-Joint-Project/`, local only, no remote yet, 27 files at commit `beb6c98` | `MSTR:363`; `REPO/README.md:49-56,90-106` |
| Repo constitution | `AGENTS.md` committed per Carl's ruling (closes the V2 R-01 blocker) | `MSTR:363`; `REPO/AGENTS.md:1-11`; `V2-agentic-review.md:21` |
| Target docs | `docs/03-architecture/` = `c4-context.md`, `c4-containers.md`, `deployment.md`, `security-privacy.md`; `docs/decisions/` = ADR log | `REPO/docs/03-architecture/README.md:3-10`; `REPO/docs/decisions/README.md:3-8` |

### 1.2 Supersession map (branch-A element -> v2 disposition)

| Branch-A element | Where it lived | v2 disposition | Evidence |
|---|---|---|---|
| L1 ecosystem context with two systems and a REST edge | `BP08:51-77` | Replaced by one system context (section 2) | `MSTR:361` |
| DG-2/DG-3, two container views plus stub | `BP08:79-140` | Replaced by one container view, four containers, no stub (section 3) | `MSTR:361` |
| DG-4/DG-5 deployments with stub node | `BP08:142-198` | Replaced by local and Neon deployments without stub (section 5) | `MSTR:361` |
| ADR 0002 (one repo over two apps) | `BP08:280-285` | Superseded by ADR 0010 and 0012 (section 6) | `MSTR:361` |
| ADR 0003 (REST-only integration) | `BP08:287-292` | Superseded by ADR 0010 | `MSTR:361` |
| HMAC service auth | `R13:33-39`; `R05:23`; candidate ADR at `BP08:341` | Deleted; supersession note (section 6.4) | `MSTR:361` |
| Transactional outbox + inbox (cross-system bridge) | `R02:28-30`; `R13:53`; candidate ADR at `BP08:343` | Cross-system bridge deleted; notifications outbox RETAINED as the internal worker mechanism per the canonical stance (section 6.4; Updated 2026-10-02 fix wave) | `MSTR:361` |
| Frozen cross-system `/v1` contract, event catalog, integration rules | `R05:5-27`; `R18:11-19`; `MSTR:107-110` | Contract shrinks to the internal API; event catalog and integration rules deleted or demoted | `V2-03:133`; `REPO/contracts/README.md:6-8`; `MSTR:361` |
| DORMCARE stub + live switch + reconcile | `R18:21-27,33-35` | Deleted; no client of any kind | `MSTR:361`; `V2-03:133` |
| D8 distributed-mapping note | `MSTR:101` | Retired; content replaced by the single-schema design | `REPO/docs/03-architecture/README.md:8-10` |
| Two-app data ownership fence (`INV-INT-001..005`, `INV-TX-002`) | `V2-09:37-41,196-231,307-316` | Retired or re-scoped to module responsibilities (section 4.4) | `MSTR:361`; `V2-06:164-165` |
| B2 (DORMCARE subsystem) and B3 (integration) build streams | `MSTR:146-148`; `V2-17:120-128` | Collapse into one build; care module owned by former Group 5 inside the one app | `V2-06:129-135`; `REPO/README.md:138-147` |
| UI shell question (one vs two) | `V3:22,39` (blocker F-02) | Resolved by D9=B: one UI | `MSTR:361`; `REPO/README.md:68-71` |
| Brand naming governance (F-03) | `V3:23,41` | Resolved by the Lintel lock | `BRAND:3` |
| Master plan lines that still describe branch A | `MSTR:30-31,101,107-110,146-148,240-255` | Marked for re-scope in the consolidation (section 9) | `MSTR:361` |

## 2. C4 Level 1 - System context (fused)

### 2.1 Actors

| Actor | Kind | What they do in Lintel | Evidence |
|---|---|---|---|
| Landlord / property administrator | person | Configure structure, rates, allocation rules; assign and transfer tenants; run billing; record payments; read statements and history; verify damage; authorize repair or resolution; configure preventive schedules | `V2-06:175`; `R13:7`; `R13:29` |
| Admin / staff | person | Landlord capabilities on any property plus overrides, user and grant management, audit reading | `V2-06:176`; `R13:7,29` |
| Tenant | person | Read own statement and balance only; submit a damage or issue report (conditional on decision C1/RQ-07, see section 9) | `V2-06:177`; `V2-13:57` |
| Maintenance administrator | person, persona open (RQ-06) | Verify issues, record repairs, execute preventive tasks, review recurring flags; whether this is a distinct account role is unresolved | `V2-06:178,284`; `V2-13:48-51` |
| System scheduler | system | Session and token cleanup, scheduled sweeps; not a person and not a login | `R13:7,21` |

### 2.2 System

One software system: **Lintel** - shared-condominium rental, billing, and property management (`REPO/README.md:3-5,63-71`). Former RENTRACK and DORMCARE names survive only as module working names and historical folder names (`V2-06:131-132`; `REPO/README.md:158-160`).

There are no external systems in this context. The former DORMCARE peer, its stub, and the REST edge are deleted by D9=B (`MSTR:361`). Deployment platforms (GitHub, Neon, static hosting) are deliberately excluded from L1 as deployment concerns, following the branch-A convention (`BP08:77`). Tenant damage reporting is drawn as a relationship with a conditional marker; the underlying screen decision is still open (`V2-13:57`; `V2-06:285`).

### 2.3 Relationships

| From -> To | Label | Evidence |
|---|---|---|
| Landlord -> Lintel | manage occupancy, billing, payments; verify damage and repairs | `V2-06:175` |
| Admin/staff -> Lintel | all properties, overrides, users, audit | `V2-06:176` |
| Tenant -> Lintel | read own statement; submit damage report (conditional) | `V2-06:177`; `V2-13:57` |
| Maintenance administrator -> Lintel | verify issues, repairs, maintenance tasks (conditional persona) | `V2-06:178` |
| Scheduler -> Lintel | scheduled internal jobs only | `R13:7,21` |

### 2.4 Mermaid - DG-1 v2 (system context)

```mermaid
flowchart TD
  LL["Landlord / property administrator"] --> L["Lintel - rental, billing, and property management system"]
  AD["Admin / staff"] --> L
  TE["Tenant (statement read; damage report conditional)"] --> L
  MA["Maintenance administrator (persona open)"] --> L
  SY["System scheduler (system actor)"] --> L
```

Acceptance note for the Phase 1 render: exactly one system box, five actor boxes, zero external-system boxes; the conditional tenant edge stays labeled (`REPO/docs/03-architecture/README.md:3-5`).

## 3. C4 Level 2 - Containers (fused)

### 3.1 Containers

| ID | Container | Tech annotation | Responsibility | Evidence |
|---|---|---|---|---|
| C1 | Web SPA | React + Vite + Tailwind, static `dist`, React Query for server state, Zustand for UI state; no SSR | All screens for all roles; served same-origin by the API in production or by a static host in dev | `R02:10-11`; `REPO/README.md:84`; `R16:11`; `R13:63` |
| C2 | API | Hono, Web Standards only, no `bun:*` imports; Bun runs dev, Node 22 runs submit and defense | HTTP JSON API under `/v1`, session and CSRF handling, authorization, all module logic, serves `dist` in prod | `R02:7`; `R16:23,27`; `R13:63` |
| C3 | Worker | Same build, second process/command (`node ./dist/worker.js` on defense) | Scheduled jobs: session and token cleanup every 5 minutes (batch 500, audited when count > 0), scheduled sweeps. Justification below | `R13:21`; `R16:27`; `V2-14:128` |
| C4 | PostgreSQL 16 | One database, one schema; Drizzle for queries; pooled string for app traffic, direct string for migrations, seeds, batch, dumps | System of record: structure, tenancy, money, condition, users, sessions, audit; local instance is graded truth, Neon branch is demo face | `R02:8`; `R16:11,19`; `REPO/db/README.md:3-9`; `REPO/README.md:69-71` |

Removed branch-A containers: the DORMCARE application, the DORMCARE stub, the contracts-as-boundary, and the outbox worker as a cross-system integration sender (`MSTR:361`; `R18:21-27`; `BP08:89-93`). The internal notifications worker is RETAINED per the canonical outbox stance (Updated 2026-10-02 fix wave).

### 3.2 Worker justification (keep, minimal)

The worker survives only because scheduled jobs exist that are not request-driven. On file: session cleanup every 5 minutes with batch 500 and an audit count when non-zero (`R13:21`), restated as a measurable requirement (`V2-14:128`), plus the prior ops pattern of the same image run as a second command (`R16:27`). Jobs that justified the branch-A worker are gone as cross-system machinery: cross-system outbox send, peer retry/backoff, peer dead-letter, nonce prune, reconcile (`R16:31`; `R13:35`; `R18:35`). The internal notifications outbox worker with retry/dead-letter for reminders is RETAINED per the canonical stance (Updated 2026-10-02 fix wave). Candidate future jobs are recurring-maintenance flag refresh (a DB rule, `MSTR:33`; `V2-02:267`) and overdue reminders (FR-025 candidate only, `V2-06:205,244`). [INF] Recommendation: ship the worker with exactly the cleanup job plus a `--once` mode for the defense runbook; if the team prefers a single process, the opportunistic cleanup on login (`R13:21`) makes an in-process timer an acceptable fallback. The job list must not grow without a new ADR or change-log entry.

### 3.3 Relationships

| From -> To | Label | Evidence |
|---|---|---|
| User (browser) -> C1 | loads SPA from `dist` | `R16:11` |
| C1 -> C2 | HTTPS JSON `/v1`; session cookie plus CSRF token; base URL from `VITE_API_BASE_URL` | `R16:19`; `R02:12`; `R13:63` |
| C2 -> C1 | serves `dist` same-origin in production | `R13:63` |
| C2 -> C4 | SQL via Drizzle; `DATABASE_URL` pooled for app, `DATABASE_URL_DIRECT` for migrations/seeds | `R02:9`; `R16:19` |
| C3 -> C4 | job reads/writes: session cleanup, sweeps | `R13:21` |

Exactly one database and one schema carry both modules; module separation is a code and review boundary, not a runtime boundary (section 4; `MSTR:361`; `REPO/db/README.md:6-9`).

### 3.4 Mermaid - DG-2 v2 (containers)

```mermaid
flowchart TD
  U["User in browser"] --> C1["C1 SPA - React + Vite + Tailwind, static dist"]
  C1 -->|"HTTPS JSON /v1, session cookie + CSRF"| C2["C2 API - Hono, Bun dev / Node 22 defense"]
  C2 -->|"Drizzle SQL, pooled DATABASE_URL"| C4["C4 PostgreSQL 16 - one database, one schema; local truth / Neon demo"]
  C3["C3 Worker - same build, second command"] -->|"scheduled jobs"| C4
  C2 -->|"serves dist same-origin in prod"| C1
```

## 4. C4 Level 3 - Components

### 4.1 API components

The API is one Hono process partitioned into modules. The module map is stable across fusion scenarios; under D9=B the M1/M2/M3 split becomes internal packages in one app and one database (`V2-06:125-135,164-165`).

| ID | Component | Owns | Key rules | Evidence |
|---|---|---|---|---|
| P1 | Shared kernel | IDs and codes, integer-centavo money type, error model (problem+json style), Zod validation, `scope.ts` authorization helper, audit writer | Scope predicate folded into the same SQL statement as the read/write; codes are labels, never authz inputs; strict Zod | `R13:23-27`; `V2-06:129-133` |
| P2 | Identity and access | `users`, `user_property_access`, `sessions`; login, logout, CSRF, lockout, admin reset, role enum `landlord|admin|tenant` | Sessions plus argon2id rules as in ADR 0004; admin-only user and grant management; last-admin 409 | `R13:7,11-21,29` |
| P3 | Rental structure | Property, Unit, Room/Space, Bed/Rental Space; capacity and overlap guards | Over-capacity and overlap rejected in the write tx; exclusion constraint on stays; restriction blocks assignment with 409 | `R02:34-35`; `R18:7`; `V2-09:19-22` |
| P4 | Tenancy | Tenancy lifecycle (assign, transfer, close), occupancy history | Transfer is one tx: close old, open new; history append-only; exactly one space level per row | `V2-09:23-26`; `V2-10:113-114` |
| P5 | Billing | Cycles, charges, allocation rules and allocations, bills and items, payments, statements, deposit/settlement | Integer-centavo Largest Remainder with `tenancy_id` ASC tiebreak; SUM allocations = charge total or rollback; posted money immutable except reversals; idempotency key per run | `R07:10`; `R18:7`; `V2-09:28-36` |
| P6 | Property care | Assets, condition records, damage reports, inspections, repairs, maintenance schedules and tasks, issue categories, damage classification, verified charge records, repair history | Workflow REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED; classification 4-way; pre-existing damage excluded from tenant charges; history never deleted | `MSTR:33`; `V2-06:144`; `V2-09:27,42-43` |
| P7 | Availability and restrictions | Space availability state (AVAILABLE / RESTRICTED) fed by care verification; clearance flips it back | Booking checks run in the same tx as the write; restricted space returns 409 until explicit clearance; one ruling still open on admin manual override vs workflow-only (section 9) | `V2-10:117`; `V2-09:21-22`; `V3:21` |
| P8 | Ops and scheduler | Cleanup job, sweeps; future recurring/reminder jobs only if admitted | Same code as worker container C3; jobs never hold a tx across an HTTP call (no HTTP remains in Must scope) | `R13:21`; `R13:53` |
| P9 | Audit | Append-only `audit_log` writes; admin read endpoints | INSERT+SELECT only for the app role; BEFORE UPDATE/DELETE trigger raises; TRUNCATE revoked | `R13:49-55` |

### 4.2 SPA components

| ID | Component | Screens (grouped) | Evidence |
|---|---|---|---|
| W1 | Shell and auth | login, session bootstrap, nav and role guards; tenant nav is statements plus the conditional damage-report affordance | `V2-13:40-44,57,69-71` |
| W2 | Rental and billing | dashboard, spaces, tenancy, occupancy board, billing run wizard, payments, statements, history, print view | `V2-13:86-159` |
| W3 | Property care | assets, condition records, damage intake and workflow, inspections, repairs, maintenance schedules and tasks, recurring flags | `V2-13:44-51`; `V2-06:206-220` |
| W4 | Admin | users and grants, audit log, ops status (worker health, seed banner) | `V2-13:42`; `V2-06:235-236` |

### 4.3 Cross-module rules (module boundary contract)

1. Calls between modules are in-process function calls inside one transaction; no HTTP between modules; no message queue; no cross-system outbox/inbox bridge. The notifications outbox is RETAINED as the internal worker mechanism (canonical stance; Updated 2026-10-02 fix wave) (`MSTR:361`).
2. Money mutations and their audit rows commit in one transaction; the same rule that governed billing runs and ingests now governs every money write path (`R13:53`).
3. Authorization uses one helper and folds the scope predicate into the same statement as the mutation (`R13:23-27`).
4. Module-owned tables are written only by their owning module; other modules read through the owning module's interface. This is a review-and-test rule, not a database-enforced one. [INF: consolidation choice; the sources require ownership by module but do not specify an enforcement mechanism beyond review, `V2-06:161`, `REPO/AGENTS.md:84-86`]
5. The condition-truth vs money-truth split survives as module responsibility inside the one database: the care module decides condition and verified amounts; the billing module decides what is posted (`R18:35`; `V2-10:116-119,126-130`).
6. The verified-charge path is now internal: care verification produces a charge record, and posting it to a statement is a billing-module transaction with an audit row. The old wire gate "tenant-caused only" survives as a workflow precondition (`R05:17`; `V2-09:39,210-216`).
7. Migration ownership is serialized: one migration chain, one writer per folder at a time, no direct edits to applied migrations (`REPO/CONTRIBUTING.md:40-46`; `REPO/AGENTS.md:84-86`).

### 4.4 Data ownership re-scope

The branch-A ownership table (`V2-10:51-130`) was written around two databases. Under D9=B its rows reduce to module responsibilities over one schema: structure codes, tenant and tenancy identity, money, and availability are M1 responsibilities; assets, condition, damage, classification, inspections, repairs, maintenance, and evidence are M2 responsibilities; the cross-boundary table (`V2-10:109-124`) is void because no boundary exists. `INV-INT-001..005` and `INV-TX-002` (`V2-09:37-45,196-231,307-316`) are retired; the surviving invariants are the money, occupancy, history, and audit ones (`V2-09:19-36,266-274`).

### 4.5 Mermaid - DG-L3 v2 (API components)

```mermaid
flowchart TD
  subgraph API["API process (Hono)"]
    P1["P1 shared kernel"]
    P2["P2 identity and access"]
    P3["P3 rental structure"]
    P4["P4 tenancy"]
    P5["P5 billing"]
    P6["P6 property care"]
    P7["P7 availability and restrictions"]
    P8["P8 ops and scheduler"]
    P9["P9 audit"]
  end
  subgraph DB["PostgreSQL 16 - one schema"]
    M1["M1 tables: structure, tenancy, billing, money"]
    M2["M2 tables: assets, condition, damage, maintenance"]
    X["Cross-cutting tables: users, sessions, audit_log"]
  end
  P3 --> M1
  P4 --> M1
  P5 --> M1
  P6 --> M2
  P7 --> M1
  P2 --> X
  P9 --> X
  P8 --> X
  P6 -->|"verified charge posting path"| P5
  P7 -->|"restriction check in booking tx"| P4
  P3 -->|"restriction check in booking tx"| P7
```

## 5. Deployment (local PG16 truth and Neon demo)

### 5.1 Environment 1 - local dev and graded truth

| Node | Detail | Evidence |
|---|---|---|
| Browser | loads SPA | `R16:11` |
| SPA static dist | `vite` preview on 4173, or served by the API | `R16:43`; `R13:63` |
| API process | `bun ./src/index.ts` in dev; port 3000 | `R16:11,27,43` |
| Worker process | same build, second command | `R16:27` |
| Local PostgreSQL 16.x | port 5432; graded authority; migrations land here first; never run the data directory inside OneDrive | `R16:11,43`; `MSTR:50` |

Local DB name in the env template is `condo` with `DATABASE_URL` / `DATABASE_URL_UNPOOLED` placeholders (`REPO/.env.example:6-12`). Fixed ports PG 5432 / API 3000 / preview 4173; never re-port on defense day (`R16:43`).

### 5.2 Environment 2 - defense demo (Neon)

| Node | Detail | Evidence |
|---|---|---|
| Defense laptop | Node 22 runtime; no global installs | `R16:23,43` |
| SPA static dist | built with `VITE_*` build-time vars only; no secrets in the bundle | `R16:19` |
| API | `node ./dist/index.js`, port 3000, `NODE_ENV=production` | `R16:19,27` |
| Worker | `node ./dist/worker.js`; started per runbook when jobs are needed | `R16:27` |
| Neon PG16 | demo branch from main; pooled string for app traffic, direct/session string for migrations, seeds, batch, dump | `R16:11,19` |
| Backup | `pg_dump -Fc` local plus Neon direct into gitignored `backups/`, max 3; dump within 1h pre-defense | `R16:35` |
| Fallback | local PG16 with identical seed; swap `VITE_API_BASE_URL` to localhost (rollback L5) | `R16:47` |
| Warm compute | T-5min `GET /v1/health` plus one occupancy read under 500ms | `R16:39` |

Branch rule unchanged: git main always holds clean seed; rehearsal branches `demo-YYYYMMDD-initials` from Neon main, deleted within 24h post-defense; seed order fixed (001-00N, then `seed_unit1205`, then `seed_demo_sec13`) (`R16:15`). Migrations never run over the pooled string (`R16:19`).

### 5.3 Env var inventory v2

| Var | Disposition | Evidence |
|---|---|---|
| `DATABASE_URL` | Keep: pooled demo / local dev, app DML only | `R16:19` |
| `DATABASE_URL_DIRECT` (docs) vs `DATABASE_URL_UNPOOLED` (repo template) | Keep one name; rename pending at freeze. Open item, section 9 | `R16:19`; `REPO/.env.example:8-12`; `V2-02:317` |
| `TEST_DATABASE_URL` | Keep: test database | `REPO/.env.example:15` |
| `SESSION_SECRET` 32B+ | Keep | `R16:19` |
| `IP_HASH_SALT` | Keep: `ip_hash` HMAC | `R13:59` |
| `ARGON2_PEPPER` | Keep optional | `R13:59` |
| `DEMO_SEED_PASSWORD` | Keep, demo only | `R13:59` |
| `PORT` / `APP_PORT` naming | Reconcile to one name | `R16:19` vs `REPO/.env.example:23` |
| `NODE_ENV` | Keep; production on defense | `R16:19` |
| `VITE_API_BASE_URL`, `VITE_DEMO_UNIT` | Keep; safe to expose | `R16:19` |
| `DORMCARE_HMAC_SECRET`, `DORMCARE_KID_1/2`, `DORMCARE_BASE_URL` | Delete: no service and no peer | `R13:59`; `R16:19`; `MSTR:361` |
| `OUTBOX_POLL_MS`, `OUTBOX_BATCH`, `OUTBOX_MAX_ATTEMPTS` | Keep (retuned): internal notifications outbox worker per the canonical stance (Updated 2026-10-02 fix wave) | `R16:19`; `MSTR:361` |
| `MIGRATE_DATABASE_URL` (branch-A name) | Merge with the direct-string name | `R13:59` |

### 5.4 Mermaid - DG-4 v2 (local)

```mermaid
flowchart TD
  subgraph HOST["dev machine (Windows, repo under OneDrive with exclusions)"]
    BR["Browser"] --> DIST["SPA static dist - preview 4173 or API-served"]
    DIST --> APP["API process - bun dev, port 3000"]
    APP --> PGL["Local PostgreSQL 16.x - port 5432 - graded truth"]
    WK["Worker process - same build"] --> PGL
  end
```

### 5.5 Mermaid - DG-5 v2 (Neon demo)

```mermaid
flowchart TD
  subgraph LAP["defense laptop"]
    BR["Browser"] --> DIST["SPA static dist - VITE_* only"]
    DIST --> APP["API - node ./dist/index.js, port 3000"]
    WK["Worker - node ./dist/worker.js"] --> APP
  end
  APP -->|"pooled DATABASE_URL"| NEON["Neon PG16 demo branch from main"]
  WK -->|"scheduled jobs"| NEON
  DIRECT["migrate / seed / verify / dump on direct string"] -.-> NEON
  DUMP["pg_dump -Fc within 1h pre-defense"] -.-> NEON
  FALL["Local PG16 fallback (rollback L5)"] -.-> APP
```

### 5.6 Ops deltas from branch A

| Item | Branch A | v2 |
|---|---|---|
| Serve chain | migrate, seed 1205, seed sec13, verify, build api, build web, start api, start worker, open dist (`R16:27`) | Same minus any stub start; worker optional per runbook |
| Worker runbook | outbox loop, retry/backoff, dead-letter (`R16:31`) | Cleanup job plus `--once`; cross-system outbox loop gone; internal notifications outbox loop with retry/dead-letter RETAINED (canonical stance; Updated 2026-10-02 fix wave) |
| Pre-defense checklist | worker drained zero unsent (`R16:51`) | Worker runs cleanup once and reports count; send-side state is notifications-only, no cross-system sends |
| Backup gate | post-restore money gate 1205/5550 (`R16:35`) | Same; single DB |
| OneDrive mitigations | exclude node_modules/dist/backups/.env; LF; short root (`R16:43`) | Same; repo already lives inside OneDrive, mitigations apply (`MSTR:363`; `MSTR:50`) |

## 6. ADR set v2

### 6.1 Conventions

MADR-minimal: context, decision, alternatives, consequences. Numbered, immutable once accepted; a changed decision is a new superseding ADR, never an edit (`MSTR:215`; `REPO/docs/decisions/README.md:3-8`). The repo log table lives in `docs/decisions/README.md` with number, title, status, date, supersedes (`BP08:249-250`). Prior numbers 0001-0009 come from the branch-A plan (`BP08:257-271`); they were never committed as files (the repo decisions folder is a stub, `REPO/docs/decisions/README.md:3-8`). This v2 set is therefore the first authored set: surviving numbers keep their meaning, superseded ones become short tombstone records, and new decisions take 0010-0013.

### 6.2 The v2 log (13 records plus 2 unnumbered candidates)

| # | File | Title | Status | Disposition |
|---|---|---|---|---|
| 0001 | `0001-adopt-rentrack-stack.md` | Adopt the RENTRACK stack | Accepted (retroactive) | Survives; two clauses void (section 6.5) |
| 0002 | `0002-single-merged-repository.md` | One private repository for the merged ecosystem | Superseded by 0012 (two-app clause by 0010) | Tombstone record |
| 0003 | `0003-rest-only-integration.md` | REST-only integration with scalar references | Superseded by 0010 | Tombstone record |
| 0004 | `0004-db-sessions-argon2id.md` | DB server sessions + argon2id for users | Accepted (retroactive), partial | User half survives; HMAC half superseded |
| 0005 | `0005-drizzle-orm.md` | Drizzle + Drizzle Kit with SQL migrations | Accepted (retroactive) | Survives |
| 0006 | `0006-local-truth-neon-demo.md` | Local PostgreSQL 16 is graded truth, Neon branch is demo face | Accepted (retroactive) | Survives |
| 0007 | `0007-integer-centavo-billing.md` | TypeScript integer-centavo billing with Largest Remainder tiebreak | Accepted (retroactive) | Survives |
| 0008 | `0008-pre-move-in-damage-baseline.md` | Pre-move-in damage baseline owned by the care module, linked to tenancy | Proposed (was D5, still open) | Carried with a scope note |
| 0009 | `0009-repo-workspace-location.md` | Repository lives inside the workspace at `DBMS/Project/04-Joint-Project/` | Absorbed by 0012 | Supersession note |
| 0010 | `0010-fused-single-product.md` | Fuse into one application, one database, one UI | Accepted (retroactive) 2026-10-02 | New; supersedes 0002 (two-app clause), 0003, HMAC half of 0004, outbox/inbox candidate |
| 0011 | `0011-brand-lintel-lock.md` | Adopt Lintel as the product brand | Accepted 2026-10-02 | New |
| 0012 | `0012-repo-topology-fused.md` | One repo, one fused tree, live docs layers | Accepted (retroactive) | New; absorbs 0009 |
| 0013 | `0013-module-boundaries.md` | Internal module boundaries in the fused app | Accepted (pending team accept of code layout) | New |
| n/a | candidate (never numbered) | HMAC service auth with kid rotation and scope map (`BP08:341`) | Superseded by 0010 | Supersession note in 0004 and 0010 |
| n/a | candidate (never numbered) | Transactional outbox + inbox for cross-system events (`BP08:343`) | Superseded by 0010 as cross-system bridge; notifications outbox RETAINED per the canonical stance (Updated 2026-10-02 fix wave) | Supersession note in 0010 |

### 6.3 New ADRs (full records)

#### ADR 0010 - Fuse into one application, one database, one user interface

- Status: Accepted (retroactive) 2026-10-02. Supersedes: ADR 0002 (two-app clause), ADR 0003, the service-auth half of ADR 0004, the unnumbered HMAC candidate, the unnumbered outbox/inbox candidate, and every branch-A passage in the V1 blueprint and V2 documentation set (`MSTR:361`).
- Context: D9 was open across A (umbrella brand over two REST apps), B (one fused product), and C (shared-database variants), with the file recommendation on A (`V2-03:239,351`; `V2-03:60-218`). Carl resolved D9 = B on 2026-10-02, relaying that Engr. Oquindo approved the fused-as-one-software direction (`MSTR:361`). The branch-A model was two applications, two databases, REST only with HMAC, stub, and inbound/outbound events (`MSTR:31`; `R18:11-31`).
- Decision: one SPA, one Hono API, one PostgreSQL 16 database with one schema and real foreign keys, one worker process; modules Lintel Ledger / M1 (rental and billing) and Lintel Upkeep / M2 (property care) become internal packages and the M3 fabric dissolves into in-process calls (`MSTR:361`; `V2-06:131-133,164-165`; `REPO/README.md:65-71`). Module names locked 2026-10-02 Option B (Updated 2026-10-02 fix wave). Delete from the target design: REST boundary, HMAC service auth, `services` and `service_nonce` tables, the cross-system inbox/outbox bridge with `space_seq` ordering state, the stub, the live switch, the reconcile job, the event catalog, the integration-rules doc, the distributed-mapping note, and the frozen cross-system contract (`MSTR:361`; `V2-03:133-134`). The internal notifications outbox is RETAINED as the worker mechanism per the canonical stance (section 6.4). The combined ERD becomes THE schema (`MSTR:361`).
- Alternatives: Option A, umbrella brand over two subsystem apps (`V2-03:60-113`), rejected by the D9 ruling; Option C, one shared database with two apps (`V2-03:170-218`), rejected (still two apps, and the fence dies without gaining one-system simplicity); no fusion at all (`V2-03:39`) is out of scope after D9.
- Consequences: positive: one login, one schema with real FKs, no eventual consistency, no contract drift, no service credential class (`V2-03:152-156`; `REPO/README.md:65-71`). Negative: a roughly 30-entity single ERD design load with the V2 blockers widening (`V2-03:141-144`); write conflicts and migration ownership for 8 writers on one schema (`V2-03:156`); both subgroups lose visible app authorship, so contribution accounting moves to module paths and commits (`V2-03:126`); the defense must explain why the previously approved two-system story was set aside (`V2-03:160-162`). Document effects: `distributed-mapping.md` retired (`REPO/docs/03-architecture/README.md:8-10`); contracts shrink to the internal API (`REPO/contracts/README.md:6-8`).

#### ADR 0011 - Adopt Lintel as the product brand

- Status: Accepted 2026-10-02 (`BRAND:3`).
- Context: D10 asked for a brand name and timing; a 20-agent branding program produced a 9-name ballot, and the poll package was prepared but the screens were pending (`MSTR:362`). The team then chose the name itself; the poll was never sent and the ballot remains an evaluation record only (`BRAND:3,10`).
- Decision: the product name is Lintel, single brand for the fused product; the brand guide (`REPO/docs/06-brand/brand-guide.md`) and its xlsx source are the authorities for identity, palette, type, voice, and usage (`BRAND:3,7,14-17`; `REPO/README.md:58-61`). Meaning: the beam above a doorway that carries the load, matching a system that carries occupancy, billing, and condition records (`BRAND:22`; `REPO/docs/06-brand/brand-guide.md:9-12`). The README, docs index, and brand layer already carry Lintel (`BRAND:17`; `REPO/README.md:58-61`; `REPO/docs/README.md:24-26`).
- Alternatives: the ballot finalists UPAYOS, AYOS, LEASECARE, KALUPA, SETTLE, PUGAD, UPAKEEP, RENTMEND, LEASETENDER (`MSTR:362`; `BRAND:10`) were never voted on; module naming options A (Lintel Rent / Lintel Care) and B (Lintel Ledger / Lintel Upkeep) were settled after this ADR: LOCKED 2026-10-02 Option B, Lintel Ledger + Lintel Upkeep (Updated 2026-10-02 fix wave); this ADR does not itself decide module names (`REPO/docs/06-brand/brand-guide.md:56-65`; `BRAND:32`).
- Consequences: one identity across deck, README, manual, and UI (`BRAND:34`); availability checks (domain, app store, trademark) are not done and must never be claimed done (`BRAND:33`; `REPO/docs/06-brand/brand-guide.md:69-71`); old names survive only in historical folder names and optional module working names (`REPO/README.md:158-160`; `V2-06:131-132`).

#### ADR 0012 - One repo, one fused tree, live docs layers

- Status: Accepted (retroactive); the repo exists at commit `beb6c98` with Lintel content at `ebc88ff` (`MSTR:363`; `BRAND:17`). Absorbs ADR 0009 (location); supersedes ADR 0002's two-app tree.
- Context: D1 chose one repo over two app repos plus a contracts repo (`MSTR:48`); D3 recommended the workspace path with OneDrive mitigations (`MSTR:50`); D2 left the name open pending a brand (`MSTR:49`). The repo was then bootstrapped at `DBMS/Project/04-Joint-Project/`, local only, no remote, with the committed agent constitution (`MSTR:363`). The live docs tree uses layers `00-pm` through `09-development` plus `decisions` and `presentations` (`REPO/README.md:98-106,111-126`; `REPO/docs/README.md:9-22`), which differs from the branch-A proposed layer names (`V2-02:194,225-226`); the bootstrap agent flagged the reconciliation explicitly (`MSTR:363`).
- Decision: one private repository; one application tree (`db/`, `contracts/`, later the app folders) with module partitions (ADR 0013); docs layers as bootstrapped: `00-pm`, `01-requirements`, `02-data`, `03-architecture`, `04-ui`, `05-api`, `06-brand`, `07-testing`, `08-operations`, `09-development`, `decisions`, `presentations` (`REPO/docs/README.md:9-22`). `contracts/` holds only the internal API contract and golden fixtures (`REPO/contracts/README.md:3-9`). `db/` holds the single-schema migrations, seeds, and verify SQL (`REPO/db/README.md:3-9`). One writer per folder; PR-only, squash merge (`REPO/CONTRIBUTING.md:40-46,78-87`). Historical source folders stay outside the repo (`REPO/README.md:108-109`).
- Alternatives: the two-app tree with `rentrack/` and `dormcare/` plus an inter-system contracts folder (`V2-02:209-232`) is void by ADR 0010; a repo outside OneDrive at `C:\dev\rentrack` (`R16:43`) was not chosen; the excluded-AGENTS pointer pattern (`V2-02:133`; `MSTR:188`) was overridden by Carl's ruling to commit `AGENTS.md` (`MSTR:363`), closing V2 R-01 (`V2-agentic-review.md:21`).
- Consequences: positive: single home, single memory continuity, one link for the prof (`MSTR:48`). Negative: OneDrive plus git friction remains a live risk (`MSTR:283`; `R16:43`); free private repos have no branch protection and no secret scanning, so enforcement is convention, CODEOWNERS, and one-time grep (`MSTR:154,222`); remote creation and invites are still gated (`MSTR:363`; `MSTR:54`).

#### ADR 0013 - Internal module boundaries in the fused app

- Status: Accepted; code-layout specifics need team accept before scaffold (`REPO/CODEOWNERS:35-39` leaves module paths open).
- Context: the module map M1 rental/billing (Lintel Ledger), M2 property care (Lintel Upkeep), M3 integration fabric is stable across scenarios, and section 2.5 states that under Scenario B the modules are two internal packages in one app and one database (`V2-06:125-135,164-165`). D9=B selects that scenario (`MSTR:361`). The one schema joins both modules with real FKs (`REPO/README.md:69-71`; `REPO/db/README.md:6-9`). Ownership by former group is on file (`REPO/README.md:138-147`), and CODEOWNERS still routes module paths to the catch-all until the Phase 1 RACI lands (`REPO/CODEOWNERS:35-39`).
- Decision: partition the API into M1 (structure, tenancy, billing) and M2 (care) packages plus cross-cutting shared components (identity and access, audit, ops, shared kernel), per section 4.1. Cross-module calls are in-process inside one transaction; module-owned tables are written only by their owner; cross-module reads go through the owner's interface; money writes and their audit rows share one transaction. M3 as a wire fabric does not exist; its old responsibilities (provenance, gating, dedup, ordering) are replaced by workflow preconditions, database constraints, idempotency keys, and single-transaction writes (`MSTR:361`; `V2-09:28-36`; `R13:53`).
- Alternatives: keep an internal HTTP boundary between modules (overkill after the wire deletion, `V2-03:133`); two schemas in one database, `rentrack.*` and `dormcare.*` with cross-schema FKs (the C2 variant, `V2-03:175`), rejected: D9=B says one schema, and schema splits recreate the fence that was just repealed (`MSTR:361`); a flat module-less app, rejected for review ownership and one-writer-per-folder discipline (`REPO/CONTRIBUTING.md:40-46`).
- Consequences: positive: real FKs, one transaction, no drift, clear file ownership by module (`REPO/README.md:138-147`). Negative: boundary enforcement is convention, review, CODEOWNERS, and tests, with no database-level separation [INF]; one migration chain must be serialized across two module teams (`V2-03:156`); module display names are LOCKED 2026-10-02 Option B: Lintel Ledger / Lintel Upkeep (Updated 2026-10-02 fix wave; `REPO/docs/06-brand/brand-guide.md:65`).

### 6.4 Superseded entries (tombstones and notes)

#### ADR 0003 (tombstone) - REST-only integration, no shared tables

- Planned decision: separate apps and databases, REST only, scalar references, four events, HMAC guards, idempotency, ordering, reconcile (`BP08:289-291`; `R05:5-27`; `R18:11-35`).
- Supersession: superseded by ADR 0010 on 2026-10-02 (`MSTR:361`). What dies with it: `POST /v1/inspection-requests` and the three inbound endpoints (`R05:11-19`), HMAC headers and verify order (`R13:33-39`), nonce store and services registry (`R13:35`), inbox `event_id` dedup and `last_seq` ordering (`R05:24-25`), reconcile (`R18:35`), the stub and live switch (`R18:21-27`), the never-shared-DB fence (`R18:29-31`), and the distributed-mapping note D8 (`MSTR:101`). Record remains as history; no content carries forward except the workflow preconditions noted in ADR 0013.

#### ADR 0002 (tombstone) - One private repository for the merged ecosystem

- Planned decision: one repo holding two apps, shared contracts, and shared docs with CODEOWNERS per subgroup (`BP08:283-285`).
- Supersession: the one-repo core carries into ADR 0012; the two-app tree and "runtime separation unaffected" wording are superseded by ADR 0010 (`MSTR:361`).

#### HMAC service auth (unnumbered candidate, supersession note)

- Planned decision: HMAC-SHA256 request signing with kid, timestamp, nonce, constant-time compare, default-deny scope map, two-slot rotation, and an OAuth2 migration map (`R13:33-43`; candidate record `BP08:341`).
- Supersession: superseded by ADR 0010 (`MSTR:361`). No service exists to authenticate: no listener, no caller, no nonce store, no scopes. The migration map to OAuth2 (`R13:41-43`) is deferred; if an external API ever returns, it needs a fresh ADR. This note lives in ADR 0004 (superseding half) and in the log table; it does not receive a fresh number because it was never an accepted decision (consolidation judgment, section 8) [INF].

#### Transactional outbox + inbox (unnumbered candidate, supersession note)

- Planned decision: billing commits outbox rows in-transaction; the worker sends after commit with retry and backoff; inbound events dedup by `event_id` PK and order by `last_seq`; dead-letter plus alert log (`R02:28-30`; `R16:31`; `R13:53`; candidate record `BP08:343`).
- Supersession: superseded by ADR 0010 (`MSTR:361`) as cross-system bridge machinery. RULING (canonical outbox stance; Updated 2026-10-02 fix wave): the outbox is RETAINED as an internal worker mechanism of the single app for post-commit side effects (reminders/notifications with retry/dead-letter); same-database transactions replace cross-process delivery, and inbox `event_id` dedup plus `last_seq` ordering counters are deleted. The "one transaction, audit coupled" rule survives without the outbox (`R13:53`). No fresh number [INF].

### 6.5 Surviving ADRs (v2 records)

#### ADR 0001 - Adopt the RENTRACK stack (survives)

- Decision of record: Bun + TypeScript + Hono, Web Standards only, no `bun:*` imports; Node 22 runs submit and defense; PostgreSQL 16 local as graded truth with Neon as demo face; Drizzle + Drizzle Kit with SQL migrations; React + Vite + Tailwind SPA; OpenAPI YAML as human contract authority plus Zod as runtime authority; DB server sessions plus argon2id for users; TypeScript integer-centavo billing (`R02:7-14`; `R07:7-11`). Jev is not in the stack (`R02:15`; `R07:11`). The repo README already restates this stack for the fused app, plus Vitest against a real PostgreSQL instance (`REPO/README.md:77-86`).
- v2 amendments: two clauses of the branch-A text are void. `R02:13`'s service half ("Service: HMAC-SHA256 ...") is superseded by ADR 0010; `R02:34`'s "Separate DBs" constraint is void. Everything else stands. The dual-run discipline and the no-`bun:*` gate survive (`R16:23`).

#### ADR 0004 - DB server sessions + argon2id (survives, user half)

- Status: Accepted (retroactive); partially superseded by ADR 0010 (service-auth half only).
- Context: the sessions-vs-HMAC debate closed 4-2 users and 4-2 service on 2026-09-21 (`R07:9`); the auth audit later narrowed the argon2id parameters and fixed the session rules as PIN values (`R13:11,13,17-21`).
- Decision (surviving user half): DB server sessions: `sessions` table with raw token `rt_s_` plus base64url 32B returned once, sha256 stored only; cookie `__Host-rt_session` HttpOnly Secure SameSite=Strict in production; separate hashed CSRF token returned at login and via me, sent as `X-CSRF-Token` on unsafe methods; idle 30 minutes sliding plus absolute 8 hours; max 5 live sessions, 6th evicts oldest; rotation on carried-cookie login and on role/scope change; 60s grace for just-rotated tokens; single uniform `401 SESSION_INVALID` (`R13:17-21`). Passwords: argon2id PHC v19, m=65536 KiB, t=3, p=1, salt 16B, tag 32B, benchmark gate 150-600ms on the slowest team machine, rehash on login when parameters differ, no composition or expiry rules, breached-list check offline (`R13:11`). Extend the three-role model to the fused app: landlord, admin, tenant, plus the maintenance role only if RQ-06 creates it (`V2-06:171-182,284`).
- Superseded half (supersession note): service HMAC, kid slots, nonce store, scope map, and the OAuth2 migration map are superseded by ADR 0010 (section 6.4). Services and nonce tables drop from the schema plan; the migration that carried them shrinks (`V2-17:556-567` describes the branch-A content).
- Consequences: immediate revocation and restart-safe lockout counters survive (`R13:13,21`); the cleanup worker survives and is the only Must job of container C3 (`R13:21`; `V2-14:128`); the p=1 vs p=2/4 stale conflict must be fixed in `R02:13` and `R16:23` (section 9); no self-service reset without a mailer; admin one-time reset token is the path (`R13:13,77`).

#### ADR 0005 - Drizzle + Drizzle Kit with SQL migrations (survives)

- Decision of record: Drizzle plus Drizzle Kit; migrations as ordered SQL files; SQL-close with CTE pushdown; generated DDL plus hand SQL where needed with a rollback chain (`R02:9,19`; `BP08:303-304`). Single migration chain for the fused schema (`REPO/db/README.md:3-9`).
- v2 deltas: the branch-A migration 005 (outbox, inbox, space_seq, sessions, auth, service registry) re-scopes: inbox, space_seq, services, and service_nonce are deleted from the plan; sessions and auth stay; the internal notifications outbox is RETAINED per the canonical stance (Updated 2026-10-02 fix wave) (`V2-17:556-567`; `MSTR:361`). `drizzle-kit` runs on the direct string, never pooled (`R16:19,27`). LF remains mandatory because CRLF breaks Drizzle checksums (`R16:43`).

#### ADR 0006 - Local PostgreSQL 16 truth, Neon demo face (survives)

- Decision of record: local plain PG16.x is the graded authority and migrations land there first; a Neon project is the demo face and never the source of truth; one Neon branch per rehearsal named `demo-YYYYMMDD-initials`, deleted within 24h post-defense; git main and Neon main hold clean seed only; pooled string for app traffic, direct/session string for migrations, seeds, batch, and dumps; fixed seed order; warm compute 5 minutes before the demo; `pg_dump -Fc` within 1h pre-defense; never run the live PG data directory inside OneDrive (`R07:8`; `R16:11,15,19,35,39`; `MSTR:50`).
- v2 delta: one database instead of two; the backup and fallback cover the single schema. Rollback ladder L1-L5 stands (`R16:47`).

#### ADR 0007 - TypeScript integer-centavo billing (survives)

- Decision of record: all billing math in integer centavos in TypeScript; Largest Remainder with `tenancy_id` ASC tiebreak; acceptance A1 exactness 110000c/140000c/50000c, A2 statement 555000c, A6 zero variance; balances derived, history append-only, reversals only; cross-boundary amounts as `amountCentavos` integers (`R07:10`; `R18:7`; `V2-09:28-36`). Rust remains an owner-named spike behind the TS API with a week-2 byte-identical gate, never canonical (`R02:14`).
- v2 delta: `amountCentavos` is now an internal type at module boundaries; the verified-charge workflow precondition (tenant-caused only, authorized verification) survives as an internal gate (`R05:17`; `V2-09:39,210-216`).

#### ADR 0008 - Pre-move-in damage baseline (carried, scope note)

- Status: Proposed; was D5, confirmation pending with the prof/team (`MSTR:52`; `BP08:322-327`).
- Scope note under fusion: the branch-A reading was "baseline on the care side plus baseline references in the REST contract" (`BP08:325`; reading A with B as carrier). Under D9=B the wire carrier disappears; the baseline becomes care-module data linked to the tenancy by real key, and the move-out comparison and verified-charge exclusion stay care-module logic. Decision text awaits the Oct 3 confirmation (`MSTR:52,306`). If the prof confirms a different reading, supersede with a new ADR as planned (`BP08:327`).

#### ADR 0009 - Repo location (absorbed)

- Planned decision: repo inside the workspace at `DBMS/Project/04-Joint-Project/` with OneDrive mitigations, pending Carl (`BP08:329-334`; `MSTR:50`).
- Disposition: absorbed by ADR 0012; the location is realized (`MSTR:363`; `REPO/README.md:91`). Supersession note in the log; no separate record required unless the team prefers location and structure split into two records [INF].

## 7. Security and privacy adjustments for the single app

Basis: branch-A security content in `BP08:374-574` and `R13` (all 77 lines). This section gives the delta only; the full v2 `security-privacy.md` still restates every retained control with its own citations.

### 7.1 Removed with the fusion

| Removed item | Branch-A source | Reason |
|---|---|---|
| HMAC verify path, X-RT-* headers, canonical string, skew, nonce, constant-time compare | `R13:33-35`; `R05:23` | No service calls exist (`MSTR:361`) |
| Services registry, kid dual-slot, rotation, out-of-band secret sharing | `R13:35,39` | Same |
| Default-deny scope map for `dormcare:charges:write` and `rentrack:restriction:write` | `R13:37` | No inbound service routes |
| Nonce store and 10-minute prune sweep | `R13:35` | No nonces |
| Service rate bucket (120/min burst 40) and 256 KiB raw-body verify cap as a wire control | `R13:35,47` | No service listener; the generic body cap stays for all JSON routes |
| Inbox `event_id` dedup, `last_seq` ordering, stale 409, one-tx ingest | `R05:24-26` | Single-database transactions replace the wire |
| Outbox send path, cross-system retry/backoff, cross-system dead-letter, reconcile | `R16:31`; `R18:35` | No peer; internal notifications outbox retry/dead-letter RETAINED (canonical stance; Updated 2026-10-02 fix wave) |
| Trust boundaries B3 (worker -> DORMCARE) and B4 (DORMCARE -> API) | `BP08:402-403` | No edge; remaining boundaries are B1 browser-API, B2 API-Postgres, B5 auth, B6 operator, B7 repo (`BP08:399-406`) |
| Env: `DORMCARE_HMAC_SECRET`, `DORMCARE_KID_1/2`, `DORMCARE_BASE_URL`, `OUTBOX_*` | `R13:59`; `R16:19` | Section 5.3 |
| Leak-playbook HMAC branch (add-next-kid plus peer switch) | `R13:59` | No HMAC; user-credential reset and audit exposure query stay |
| CSRF exemption for service routes | `R13:63` | No service routes |
| OWASP A10 SSRF exposure via the peer call | `BP08:464` | No outbound HTTP in Must scope [INF]; revisit if a mailer or external API enters scope |

### 7.2 Retained controls (unchanged)

Sessions and login (`R13:11,13,17-21`), authorization with `scope.ts` and IDOR/BOLA rules (`R13:23-31`), rate limits for user routes (`R13:47`), CSRF/XSS/header suite (`R13:61-67`), the reservation probe matrix (`R13:69-73`), audit log and append-only enforcement (`R13:49-55`), and the secrets policy core (`R13:57-59`). The audit log stays; it is not a wire artifact and its value increases when one database holds every module's history (`R13:51`; `MSTR:361`).

### 7.3 STRIDE delta table (all 28 branch-A rows plus new rows)

Dispositions: `retained` (control unchanged), `narrowed` (control survives with a smaller surface), `retired` (threat gone), `replaced` (a new internal threat takes the slot), `new`.

| Old ID | Threat | v2 disposition | Note |
|---|---|---|---|
| T-01 | Session fixation via carried cookie | retained | `R13:21` |
| T-02 | CSRF on unsafe methods | narrowed | Service-route exemption line drops (`R13:63`); user path unchanged |
| T-03 | Stored XSS via user strings | retained | `R13:65` |
| T-04 | IDOR/BOLA on scoped objects | retained | `R13:25-27` |
| T-05 | Role escalation through params or body | retained | `R13:27,29` |
| T-06 | Tenant reads another tenant's statement | retained | `R13:25,29` |
| T-07 | Credential stuffing / brute force | retained | `R13:13,47` |
| T-08 | Password oracle / stack leakage | retained | `R13:13` |
| T-09 | Weak or stale password hashing | retained | Fix the p=1 vs p=2/4 stale lines (section 9) (`R13:11`) |
| T-10 | Raw session token exposure at rest | retained | `R13:17,19` |
| T-11 | Missing or ambiguous authentication evidence | retained | `R13:55` |
| T-12 | Forged service request | retired | No service surface (`MSTR:361`) |
| T-13 | Replay of a captured request | retired | No nonce or service signature; no captured-service-request surface |
| T-14 | Peer writes outside granted scope | replaced by T-29 | Internal module/RBAC misuse is the new equivalent |
| T-15 | Duplicate event posts a charge twice | replaced by T-30 | Intra-app duplicate posts; guards are idempotency keys and DB uniqueness (`R18:7`; `V2-09:36`) |
| T-16 | Stale/out-of-order events corrupt state | replaced by T-31 | Concurrent same-database races take the slot (`V2-09:292,321`) |
| T-17 | Shared-table shortcut breaks the fence | retired | One schema by decision (`MSTR:361`) |
| T-18 | Injection through unvalidated input | retained | Zod strict and body cap (`R13:27,35,65`); SQL parameterization still "to verify at build" (`BP08:433`) |
| T-19 | Request floods / resource exhaustion | narrowed | Remove inbound service bucket; add a damage-report submission limit (gap; not in `R13:47`) |
| T-20 | Audit rows edited or deleted | retained | `R13:51` |
| T-21 | Secret committed or logged | retained | HMAC secrets leave the inventory (`R13:59`) |
| T-22 | Secret leaked into the browser bundle | retained | `R16:19` |
| T-23 | Direct SQL bypasses app authorization | retained | App remains the fence; RLS deferred (`R13:73,77`) |
| T-24 | Demo credentials used outside demo | retained | `R13:59`; `R16:19` |
| T-25 | MITM on browser or cross-system links | narrowed | Browser TLS path only; the cross-system hop is gone (`R13:67`) |
| T-26 | Backup dumps leak tenant data | retained | One database dump now covers every module (`R16:35`) |
| T-27 | Reset token theft or reuse | retained | `R13:13` |
| T-28 | Expired or revoked session reused | retained | `R13:21` |
| T-29 | Module boundary erosion (Tampering): a component writes another module's tables, bypassing ownership and the care-to-billing precondition | new | Control: module ownership, review, CODEOWNERS rows, interface tests; no DB-level separation [INF]. Status: gap until the module map and RACI land (`REPO/CODEOWNERS:35-39`) |
| T-30 | Duplicate submission (Tampering) of a billing run, payment, or damage report | new | Billing and payment uniqueness guards exist (`R18:7`; `V2-09:36`); idempotency keys on internal POSTs survive the wire deletion [INF] |
| T-31 | Concurrent same-database writes (Tampering): booking versus restriction, payment versus correction | new | Existing lock discipline covers cycle and booking (`R13:31`; `V2-09:321`); lock order for care-versus-billing paths is not specified, open item |
| T-32 | Single-database compromise or leak blast radius (Information disclosure) | new | Accepted residue: one DB holds money plus condition plus personal data; controls are app-level authz, audit, backups, and secret hygiene (`R13:73`; `R16:35`) [INF] |

Coverage check (branch-A classes for T-01..T-28; classes assigned here for the new rows): S = T-01, T-07, T-09, T-12, T-24, T-27; T = T-02, T-03, T-04, T-13, T-16, T-17, T-18, T-20, T-29, T-30, T-31; R = T-11, T-13, T-20; I = T-06, T-08, T-10, T-15, T-21, T-22, T-25, T-26, T-32; D = T-19; E = T-05, T-14, T-23, T-28. All six STRIDE classes present.

### 7.4 OWASP Top 10 deltas (A01-A10, 2021 edition as adopted at `BP08:451`)

| Item | Delta | Evidence |
|---|---|---|
| A01 Broken Access Control | Unchanged; module boundaries add review scope, not a new control | `R13:23-31` |
| A02 Cryptographic Failures | Surface shrinks: no HMAC keys; sessions, argon2id, `ip_hash` stay | `R13:11,17,35` |
| A03 Injection | Unchanged; SQL parameterization still to verify at build | `BP08:457` |
| A04 Insecure Design | Change: one-schema design plus module ownership rules replace the fence | `MSTR:361`; section 4.3 |
| A05 Security Misconfiguration | Unchanged | `R13:63,67`; `R16:19,43` |
| A06 Vulnerable Components | Unchanged | `MSTR:67`; `R16:27` |
| A07 Auth Failures | Unchanged | `R13:11,13,21` |
| A08 Integrity Failures | Change: signed events and ordering die; integrity now rests on DB constraints, one-transaction writes, and audit coupling | `R13:53`; `MSTR:361` |
| A09 Logging/Monitoring | Unchanged | `R13:55`; `R16:31` was the alert surface for the cross-system path and its peer half dies with the bridge; the internal notifications outbox alert surface stays per the canonical stance (Updated 2026-10-02 fix wave); any further replacement alert surface (if any) is an open item |
| A10 SSRF | Retired in Must scope | `BP08:464`; no outbound HTTP [INF] |

### 7.5 Privacy deltas (RA 10173 notes)

| Topic | Branch A | v2 | Evidence |
|---|---|---|---|
| Personal data inventory | Two systems; cross-system exposure column | One database; rows merge under one inventory with a module column. Inventory elements from `BP08:472-479` (tenant contact data, users, sessions, tenancy/money, damage photos and evidence IDs, audit rows) now live in one store | `BP08:472-479`; `MSTR:361` |
| Controllers / processors | Each group a separate controller of its own database | One project team operates one system; the joint "separate controllers" line is superseded | `BP08:508`; `MSTR:361` |
| Retention | Split per system | Single retention schedule; append-only history and audit stay; sessions cleanup survives; backups single-database | `BP08:485-492`; `R16:35` |
| Breach basics | HMAC branch in the leak playbook | HMAC branch removed; user reset, session revocation, audit exposure query remain; statutory notification specifics still "to verify at build" | `R13:59`; `BP08:496-500,468` |
| PIA-lite | Two processing descriptions | One processing inventory, two module purposes; the care module's processing details and audit classes were never specified by Group 5 and must be co-authored [INF gap] | `BP08:502-511`; `V2-06:283` |

### 7.6 Audit log adjustments (audit stays)

AR-1 schema, AR-2 append-only enforcement, AR-3 redaction, AR-4 transaction coupling, AR-6 read-access rules, AR-7 admin-only access, AR-9 indexes all stand as in `R13:49-55` (`BP08:513-523`).

- AR-5 logged classes: remove the service class entries (charge/restriction/clearance applied, duplicate, stale, `auth_failure`); keep auth, users, inventory, tenancy, billing, payments, ops. Add care-module workflow transitions (damage verified, repair recorded, charge verified, restriction set, clearance applied) with actors user or system; this is a consolidation proposal because the branch-A audit never covered DORMCARE internals [INF, needs Group 5 accept].
- AR-1 and AR-8: `actor_type` keeps its `user|service|system` CHECK for schema stability, but no code path emits `service` rows post-fusion [INF]; the `kid` column and its CHECK remain dormant. If the team prefers a tight schema, drop `service` and `kid` in a migration and record it in the constraint catalog; either way the security doc must state which is true.
- AR-4: the coupling rule simplifies: every module write that changes money or state commits its audit row in the same transaction (`R13:53`).

### 7.7 Secrets policy v2 (SP list deltas)

- SP-1 inventory: keep `DATABASE_URL`, the direct-string var, `TEST_DATABASE_URL`, `SESSION_SECRET`, `IP_HASH_SALT`, `ARGON2_PEPPER` optional, `DEMO_SEED_PASSWORD`, `PORT`/`APP_PORT`, `NODE_ENV`; delete `DORMCARE_HMAC_SECRET`, `DORMCARE_KID_1/2`, `DORMCARE_BASE_URL`, `OUTBOX_*` (`R13:59`; `R16:19`; section 5.3). `VITE_*` stays safe-to-expose (`R16:19`).
- SP-2/SP-3/SP-4 storage, never-in rules, and the bundle boundary stand (`R13:57-59`; `R16:19`). The logger redaction list keeps Authorization and Cookie; the `X-RT-Signature` entry becomes historical.
- SP-5 rotation: session secret rotation and per-branch secret hygiene stay (`R16:19`); the kid dual-slot rotation dies with HMAC.
- SP-6 burn rule stands (`R13:59`). SP-7 leak playbook drops the HMAC branch (section 7.5). SP-8 audit `meta` no-secrets rule stands (`R13:51`).

### 7.8 Acceptance checks for the future `security-privacy.md` v2

1. Section set covers the BP08 outline (`BP08:382-396`) minus the service-auth section, plus the module-boundary rule.
2. Threat table contains T-01..T-32 with a disposition for every branch-A row and a cite or explicit gap for every new row; scripted counts reported.
3. STRIDE coverage counts per class printed by script (all six present, section 7.3).
4. OWASP table has exactly 10 rows with the deltas from section 7.4.
 5. Privacy inventory rows each cite a source; statutory specifics carry "to verify at build" (`BP08:468`).
6. Audit rules AR-1..AR-9 present with the section 7.6 deltas; secrets rules SP-1..SP-8 present with the section 7.7 deltas.
7. Residual-term scan: HMAC (service), nonce, stub, reconcile, and DORMCARE_BASE_URL appear only as superseded/removal/delta context, never as live elements; outbox/inbox appear as live only for the internal notifications worker per the canonical stance, and as superseded everywhere else (scripted grep). The `ip_hash` HMAC is a live unrelated primitive, kept.
8. Style gate: no em dashes, no emoji, ASCII only (scripted grep).

## 8. Register: fresh ADR number vs supersession note

| Decision item | Prior form | Action | Number |
|---|---|---|---|
| Fused product (D9=B) | No prior ADR; D9 open at `MSTR:351` | Fresh ADR | 0010 |
| Brand Lintel | No prior ADR; D10 (`MSTR:352,362`) | Fresh ADR | 0011 |
| Repo topology (one repo, fused tree, live layers) | Planned 0002 (structure) and 0009 (location) | Fresh ADR, absorbs 0009, supersedes 0002's tree clause | 0012 |
| Module boundaries inside the app | Not an ADR before; module map is spec at `V2-06:125-135` | Fresh ADR | 0013 |
| Sessions + argon2id (users) | 0004 | Keep number; record survives; HMAC half gets a supersession note | 0004 |
| Drizzle + migrations | 0005 | Keep number, no change of substance; add single-chain and 005 re-scope notes | 0005 |
| Centavo billing | 0007 | Keep number, no change of substance | 0007 |
| Local truth + Neon demo | 0006 | Keep number, no change of substance | 0006 |
| Stack lock | 0001 | Keep number; two clauses void by 0010 (service auth, separate DBs) | 0001 |
| Damage baseline | 0008 | Keep number and Proposed status; add fusion scope note (wire refs drop) | 0008 |
| REST-only integration | 0003 | Supersession note plus tombstone record pointing at 0010 | 0003 -> 0010 |
| HMAC service auth | Unnumbered candidate (`BP08:341`) | Supersession note in 0004 and 0010; no fresh number (never accepted) | n/a |
| Outbox + inbox | Unnumbered candidate (`BP08:343`) | Supersession note in 0010; no fresh number (never accepted) | n/a |
| Repo location | 0009 | Absorbed by 0012; supersession note | 0009 -> 0012 |

Rule applied: a fresh number is burned only for a decision the team actually makes now; a supersession note is used for a planned decision that is replaced or absorbed before it was ever accepted. If the team later wants every candidate to have a traceable number, assign 0014+ in a batch rather than back-filling.

## 9. Open items, stale lines, and consolidation follow-ups

| # | Item | Detail | Owner / next step |
|---|---|---|---|
| 1 | Master plan branch-A passages | `MSTR:30-31` locked-decisions list, `:101` D8, `:107-110` C3/C4, `:146-148` B2/B3, `:240-255` phases and contract/stub gates still describe two apps | Consolidation editor re-scopes to the v2 architecture (this file is the input) |
| 2 | Stale D10 lines | `MSTR:362` says no name existed and screens pending; `MSTR:363` says README carries `[BRAND-NAME]`. Lintel landed at `BRAND:3` and `REPO/README.md:58` | Fix both lines; note `BRAND:10` keeps the poll as record only |
| 3 | Docs layer naming | `V2-02:194,225-226` proposed `04-ui`/`08-brand` and other names; the live tree is `00-pm`..`09-development` + `06-brand` + `presentations` (`REPO/docs/README.md:9-22`). The bootstrap itself flagged the reconciliation (`MSTR:363`) | Adopt the live tree in the doc-architecture record; mark V2 layer names historical |
| 4 | argon2id stale parameter | `R02:13` and `R16:23` say p=2/4; the PIN is p=1 (`R13:11`; `V2-agentic-review.md:26` R-06) | One-line fix in both files at freeze; ADR 0004 names p=1 |
| 5 | Merge-status stale lines | `R07:15` and `R18:9` still say the merge is unconfirmed (`MSTR:26`) | Fix when the merged doc set lands |
| 6 | V3 blocker dispositions | F-02 (one shell vs two) resolved by D9=B (`V3:22,39`); F-03 (brand governance) resolved by the lock (`V3:23,41`); F-01 (who may clear a restricted space) remains open and is now an internal RBAC ruling: admin audited override vs workflow-only clearance (`V3:21,40`) | Carl/team ruling; then align `V2-06:238`, `V2-09:21-22`, and the security doc |
| 7 | Module naming | LOCKED 2026-10-02 Option B: Lintel Ledger (rental/billing M1) + Lintel Upkeep (condition/maintenance M2) (Updated 2026-10-02 fix wave; `REPO/docs/06-brand/brand-guide.md:65`; `BRAND:32`) | Team pick done; display names locked before Phase 1 module docs |
| 8 | RQ-06 maintenance role | Distinct account role or folded into admin/staff (`V2-06:178,284`) | G1 ruling; update the role enum decision then |
| 9 | RQ-07 / C1 tenant damage intake | Tenant report affordance conditional (`V2-13:57`; `V2-06:285`) | Ratify at requirements pass |
| 10 | D5 baseline reading | Confirmation pending (`MSTR:52`); ADR 0008 stays Proposed | Oct 3 prof input |
| 11 | Env naming | `DATABASE_URL_DIRECT` vs `DATABASE_URL_UNPOOLED`; `PORT` vs `APP_PORT` (`REPO/.env.example:8-12,23`; `V2-02:317`) | One-commit fix at G1; update `.env.example` and ops docs together |
| 12 | Worker job scope | Cleanup confirmed on file; recurring refresh and reminders are candidates (`V2-06:144,205`) | Confirm at Phase 1; adding jobs needs a change-log entry |
| 13 | Repo remote and invites | Local only; invites gated (`MSTR:363`; `MSTR:54`) | Carl's go |
| 14 | SQL parameterization | Never stated in the workspace; Drizzle construction to verify at build (`BP08:433,457`) | Phase 2 verification task |
| 15 | OneDrive location risk | Repo lives inside OneDrive (`REPO/README.md:91`); mitigations from `R16:43` apply | Tracked as RK4 (`MSTR:283`) |
| 16 | Alert surface | The cross-system dead-letter alert path was the only alert surface (`BP08:463`) and dies with the bridge; the internal notifications outbox alert path stays per the canonical stance (Updated 2026-10-02 fix wave) | Decide the minimal replacement for peer-path alerts or state "none"; do not invent a monitoring stack (`V2-02:269-273`) |

## 10. Acceptance checks and verification notes for this file

1. Sections 2-5 contain DG-1 v2, DG-2 v2, DG-L3 v2, DG-4 v2, DG-5 v2; every node in section 2-5 tables appears in a diagram and vice versa (row-by-row read during consolidation review).
2. No stub, peer, REST client, HMAC (service), reconcile, or `DORMCARE_BASE_URL` appears as a live element anywhere in sections 1-8; outbox/inbox appear as live only for the internal notifications worker per the canonical stance (Updated 2026-10-02 fix wave); all other occurrences are superseded/removal/delta context (scripted grep over the final file).
3. ADR register (section 6.2) lists 0001-0013 plus the two unnumbered candidates; section 8 maps every item to a fresh number or a supersession note; every supersession points at 0010, 0012, or an absorbing record.
4. Every ADR record in 6.3-6.5 has context, decision, alternatives, consequences; status lines are accurate (0008 Proposed, 0013 pending team accept).
5. Security delta (section 7.3) covers T-01 through T-28 plus T-29..T-32; STRIDE class coverage computed by script, not eyeballed.
6. Style gate: zero em dashes and zero non-ASCII characters in this file (scripted scan; e.g. `Select-String -Pattern ([char]0x2014)` returns zero).
7. Every `[INF]` marker appears only on analysis, never on a source claim; spot-check citations against the source files during the consolidation review.

Verification notes (this pass, 2026-10-03): sources read in full for this file: `MSTR:1-378`, `BP08:1-585`, `V2-02:1-341`, `V2-03:1-270`, `V2-06:125-294` plus headers, `V2-09:13-50,275-347`, `V2-10:39-168`, `V2-13:40-159`, `V2-14:full index`, `V2-17:41-240,556-567`, `V3:1-59`, `V2-agentic-review.md:1-55`, `BRAND:1-40`, `R02` (36 lines), `R05` (32 lines), `R07` (16 lines), `R13` (77 lines), `R16` (51 lines), `R18` (39 lines), repo files as cited (README, AGENTS, CONTRIBUTING, CODEOWNERS, docs READMEs, brand guide, `.env.example`, `db/README.md`, `contracts/README.md`), `MEM:1-46`, `JRN:7`. Sampled citations were not re-verified line by line beyond the reads above; unprobed citations are unrefuted, not certified.

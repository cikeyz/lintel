<h1 align="center">Lintel</h1>

<p align="center">
  <strong>Shared-Condominium Rental, Billing, and Property Management System</strong><br>
  One application, one PostgreSQL 16 database, one user interface for student condominium rentals.<br>
  Formerly RENTRACK + DORMCARE. CMPE 401 Database Management Systems, PUP Manila.
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/cikeyz/lintel/releases">Releases</a> &nbsp;&middot;&nbsp;
  <a href="CHANGELOG.md">Changelog</a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/cikeyz/lintel/actions">CI</a> &nbsp;&middot;&nbsp;
  <a href="docs/README.md">Documentation</a> &nbsp;&middot;&nbsp;
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img alt="Version 0.16.0" src="https://img.shields.io/badge/version-0.16.0-00599C">
  <img alt="Prototype" src="https://img.shields.io/badge/status-prototype-ca8a04">
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-339933?logo=nodedotjs&amp;logoColor=white">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&amp;logoColor=white">
  <img alt="Hono 4" src="https://img.shields.io/badge/Hono-4-e36002?logo=hono&amp;logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&amp;logoColor=white">
  <img alt="Restricted Academic License" src="https://img.shields.io/badge/license-Restricted%20Academic-7b1113">
</p>

## Overview

Lintel fuses two earlier course proposals into one product for student
condominium rentals: **Lintel Ledger** (tenancies, occupancy, bills, payments)
and **Lintel Upkeep** (assets, condition records, damage reports, maintenance).
Both modules share one PostgreSQL schema joined by real foreign keys instead of
a REST boundary. Rental money truth and property condition truth remain
separate module responsibilities inside that one database.

A lintel is the horizontal beam above a doorway that carries the weight of the
wall above it; the system carries the occupancy, billing, and condition records
the same way. The name was locked on 2026-10-02; the brand guide lives in
[`docs/06-brand/`](docs/06-brand/README.md).

## Status

Lintel is a developing prototype. The latest published release is v0.16.0;
PRs #119-#131 remain Unreleased on the November 2 status basis, main `ffcf096`.

| Area | Current implementation |
|---|---|
| Documents | PRD, use cases, RTM, data dictionary, constraint catalog, architecture, security, QA and runbook documents are authored |
| API contract | `contracts/openapi.yaml` 1.18.0 with matching Zod schemas and drift checks; G2 freeze is not recorded |
| Database | 22 ordered PostgreSQL 16 migrations, Drizzle mirror, four fixture scenarios, core and care verification ([db/README.md](db/README.md)) |
| Application core | Single Hono app: session login, CSRF, scope, rate limits, problem documents, redacted audit, replay store ([app/README.md](app/README.md)) |
| Routes and UI | Ledger space, tenancy and billing flows; Upkeep reports, inspections and maintenance; staff and tenant UI including Stays, receipts and stay credit ([app inventory](app/README.md), [web inventory](web/README.md)) |
| Deployment | One Docker image serves the SPA and the API on one origin; docker-compose.yml runs PostgreSQL 16, migrations, a fictional demo seed and the app; CI builds and smoke-tests it ([ADR0026](docs/decisions/0026-production-serving-and-demo-stack.md)) |
| Pending acceptance and gaps | Formal G1/G2 freezes, full UAT, defense rehearsals and submission; reminder worker and evidence upload/read remain unbuilt; other gaps stay listed in app/README.md |

Formal G1/G2 sign-off is not recorded, and no independent approving review
is recorded on PR3 through PR12. Grading compliance is not
claimed while the rubric is unconfirmed. The October 10 presentation did not
take place because of a schedule conflict; see the
[continuation record](docs/00-pm/minutes/2026-10-13-continuation.md) and the
[2026-11-02 status](docs/00-pm/status/2026-11-02.md).

## Stack

| Layer | Choice |
|---|---|
| Runtime and language | Bun + TypeScript in the planning record; Node 22 runs the app, tooling and tests |
| Backend | Hono 4, Web Standards, `@hono/node-server` |
| Database | PostgreSQL 16; the local instance is graded truth, a Neon branch is the planned demo face |
| Schema and ORM | Ordered SQL migrations are authoritative; Drizzle ORM is a checked mirror |
| Contract | OpenAPI YAML plus runtime Zod schemas |
| Tests | Vitest contract and application suites; Python unittest database suites on real PostgreSQL 16 |
| Frontend | React + Vite SPA with TanStack Query, Zustand and Tailwind in `web/`; staff and tenant screens are listed in web/README.md |

## Quick Start

### Run the demo with Docker

The quickest way to see Lintel is the container stack
([ADR0026](docs/decisions/0026-production-serving-and-demo-stack.md)): one
image serves the web UI and the `/v1` API on one origin, next to PostgreSQL 16.
It needs Docker with Compose v2 and nothing else.

```sh
git clone https://github.com/cikeyz/lintel.git
cd lintel
docker compose up --build
```

Open http://localhost:3000 (use `localhost`, not `127.0.0.1`: the API checks
the exact browser origin, `APP_ORIGIN`). On the first start Compose runs
`db/migrations` on the empty database, loads the demo seed, starts the session
cleanup worker and then the app. Later starts reuse the database volume and
skip both steps. `docker compose down --volumes` deletes the demo database.

| Setting | Default | Change it with |
|---|---|---|
| Host port | 3000, bound to 127.0.0.1 only | `LINTEL_PORT=8080` (then also `LINTEL_APP_ORIGIN=http://localhost:8080`) |
| Demo seed | loaded into an empty database | `LINTEL_DEMO_SEED=0` for an empty system |
| Demo password | `Lintel-Demo-Only-2026` | `LINTEL_DEMO_PASSWORD=...` before the first start |
| Session secret and IP salt | generated per container run (demo only) | `LINTEL_SESSION_SECRET`, `LINTEL_IP_HASH_SALT` |

#### Demo sign-ins (demo only)

The demo dataset is fictional: a shared-condo operator with
**Halimbawa Residences Sampaloc** (Manila) and **Kunwari Tower Katipunan**
(Quezon City), 16 bed spaces, 12 tenants, three posted billing cycles
(July to September 2026) with payments, a credit carried forward, an overdue
bill, a move-out with a verified damage charge, deposit settlement and refund,
a leftover credit refunded to the tenant, inspections, a repaired report, an
open tenant report and maintenance tasks. Names, addresses, emails and phones
are invented. Every account below uses the password `Lintel-Demo-Only-2026`.
It is a published demo password for a disposable local database: never reuse
it, and never load the demo seed into a database that holds real data.

| Role | Email | What to look at |
|---|---|---|
| Admin | `demo.admin@example.test` | Every property, accounts, audit |
| Landlord (both properties) | `demo.landlord@example.test` | Properties, Occupancy, Bills (BILL-2026-09-TEN-DEMO-07 is overdue), Inspections |
| Property staff (Sampaloc only) | `demo.staff@example.test` | INSP-OUT-TEN-DEMO-04 with its damage charge, FINAL-CYC-SMP-2026-09-TEN-DEMO-04 |
| Tenant (credit applied) | `demo.tenant01@example.test` | Statements: August overpayment applied to September |
| Tenant (open report) | `demo.tenant05@example.test` | Statements, the refrigerator report they filed |
| Tenant (moved out, refund paid) | `demo.tenant10@example.test` | Statements: credit refund paid out |

#### Deploying the image

`docker build -t lintel .` builds the runtime image (multi-stage: web build,
app typecheck and production dependencies, slim Node 22 runtime as a non-root
user). It defaults to `NODE_ENV=production`, so it needs TLS in front of it,
an https `APP_ORIGIN`, `DATABASE_URL` (a login that can assume `lintel_app`)
and `SESSION_SECRET` and `IP_HASH_SALT` from a secret store; it refuses to
start without the two secrets. Apply migrations first with the `migrate`
target (`docker build --target migrate -t lintel-migrate .`, run with
`DATABASE_URL_UNPOOLED`). See the
[deployment runbook](docs/08-operations/deployment-runbook.md).

### Run from source

Use Node 22, Python 3 and a PostgreSQL 16 server with psql 16. Clone the
private repository with an account that has access:

```sh
git clone https://github.com/cikeyz/lintel.git
cd lintel
cp .env.example .env   # placeholders only; never commit .env
```

Build a disposable database. Supply the direct connection string through the
environment; never print or commit it.

```sh
export DATABASE_URL_UNPOOLED=postgresql://...   # empty PostgreSQL 16 database
python db/cli.py migrate
python db/cli.py seed 001_core1205
python db/cli.py seed 002_extra_demo
python db/cli.py verify --stage core
python db/cli.py seed 003_move_out
python db/cli.py seed 004_transfer
python db/cli.py verify --stage care
```

Run the application from the repository root. The login role in
`DATABASE_URL` must be able to assume `lintel_app`.

```sh
npm ci --prefix app --ignore-scripts
npm --prefix app run typecheck
# DATABASE_URL, SESSION_SECRET, IP_HASH_SALT and APP_ORIGIN are required.
npm --prefix app start
# Session cleanup worker; --once runs a single pass and exits.
npm --prefix app run worker -- --once
```

The server binds 127.0.0.1 on `APP_PORT` (`APP_HOST` changes it). Every
contract route without a module answers 404. To serve the web UI from the
same process, build it and point `APP_WEB_ROOT` at the bundle:

```sh
npm ci --prefix web --ignore-scripts
npm --prefix web run build
APP_WEB_ROOT="$PWD/web/dist" npm --prefix app start
```

To load the demo dataset instead of the graded fixtures, migrate an empty
database and run `npm --prefix app run seed:demo` with `DATABASE_URL` set
(see [app/README.md](app/README.md)); never load both into one database.

## Verification

```sh
python -m unittest discover -s scripts
python scripts/check_baseline.py
npm ci --prefix contracts --ignore-scripts
npm --prefix contracts run check
npm --prefix contracts test
npm --prefix contracts run typecheck
npm ci --prefix db --ignore-scripts
npm --prefix db run typecheck
npm --prefix db run check
# A disposable database migrated and seeded with 001_core1205 only.
TEST_DATABASE_URL=postgresql://... npm --prefix app test
```

The native database behavior suite runs in an isolated Docker container; see
[db/README.md](db/README.md). The [CI workflow](.github/workflows/ci.yml) runs
document checks on every pull request and selects expensive jobs by changed
paths. Superseded runs are cancelled; pushes do not trigger a duplicate run.
A manual `workflow_dispatch` runs the full set against PostgreSQL 16. The
[November 2 evidence](docs/07-testing/evidence/2026-11-02-standing-status/README.md)
records the quota recovery and full run. Exit code 0
alone is not evidence; dated output lives under
[`docs/07-testing/evidence/`](docs/07-testing/evidence/README.md).

## Versions

| Version | Milestone |
|---|---|
| 0.16.0 | Billing figures, guards and tenant receipts; latest published release |
| 0.9.0 | Ledger property reads |
| 0.8.0 | Account administration and session cleanup |
| 0.7.1 | Database URL adapter fix |
| 0.7.0 | Hono application foundation |
| 0.6.0 | PostgreSQL 16 foundation |
| 0.5.0 | v1 API contract |
| 0.4.0 | Schema design and review pack |
| 0.3.0 | PM foundation |
| 0.2.0 | Phase 1 document baseline |
| 0.1.0 | Repository and brand foundation |

See the [changelog](CHANGELOG.md) and [release history](docs/releases.md) for
source commits and development dates. Versions before 1.0 describe a
developing prototype. The API contract has its own version, currently 1.18.0.

## Repository Layout

```text
lintel/
|-- app/                  Single Hono application
|   |-- core/             Config, HTTP, sessions, scope, audit, replay, admin routes
|   |-- rent/             Lintel Ledger routes
|   |-- care/             Lintel Upkeep routes
|   |-- demo/             Demo dataset loader (ADR0026)
|   `-- tests/            Vitest suite on real PostgreSQL 16
|-- web/                  React + Vite SPA (see web/README.md)
|-- docker/               Container entrypoint, migrate step and smoke test
|-- contracts/            OpenAPI 1.18.0, Zod schemas, route inventory, checker
|-- db/                   Migrations, seeds, verify SQL, Drizzle mirror, tests
|-- scripts/              Document and model consistency checker
|-- docs/                 Documentation by layer (00-pm ... 09-development)
|   |-- decisions/        Architecture decision records
|   |-- presentations/    Presentation sources
|   `-- reference/        Frozen course reference pack and historical snapshots
|-- .github/              CI workflow, PR template, issue forms, CODEOWNERS
|-- Dockerfile            Multi-stage production image (ADR0026)
|-- docker-compose.yml    Local demo stack: PostgreSQL 16, migrate, seed, app
|-- AGENTS.md             Agent constitution
|-- CONTRIBUTING.md       Team workflow and review rules
|-- CHANGELOG.md          Version history
`-- LICENSE.md            Restricted academic license
```

The historical folders under `docs/reference/historical/` are frozen
read-only snapshots; the authoritative live copies stay outside this
repository and are never edited.

## Documentation

| Layer | Content |
|---|---|
| [`docs/00-pm/`](docs/00-pm/README.md) | Charter, schedule, RACI, risk register, change log, status |
| [`docs/01-requirements/`](docs/01-requirements/README.md) | PRD, use cases, requirement traceability matrix |
| [`docs/02-data/`](docs/02-data/README.md) | ERD, data dictionary, normalization, constraints |
| [`docs/03-architecture/`](docs/03-architecture/README.md) | C4 diagrams, deployment, security and privacy |
| [`docs/04-ui/`](docs/04-ui/README.md) | Page map, flow specs, role visibility |
| [`docs/05-api/`](docs/05-api/README.md) | Human API reference mirroring the contract |
| [`docs/06-brand/`](docs/06-brand/README.md) | Brand guide, naming conventions, logo and colour exploration (no logo chosen yet) |
| [`docs/07-testing/`](docs/07-testing/README.md) | Test plan, test cases, evidence |
| [`docs/08-operations/`](docs/08-operations/README.md) | Deployment runbook, user manual |
| [`docs/09-development/`](docs/09-development/README.md) | Development standards and definition of done |
| [`docs/decisions/`](docs/decisions/README.md) | ADR log |
| [`docs/presentations/`](docs/presentations/README.md) | Presentation and defense materials |

## For Members: Start Here

1. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) once before your first edit.
2. Read [`AGENTS.md`](AGENTS.md) if an agent works on your behalf in this repo.
3. Find your path owner in `.github/CODEOWNERS`.
4. Done means observed evidence: a pushed commit, captured output, and the doc
   update that belongs with the change. Exit code 0 alone is not evidence.

## License

[Restricted Academic License](LICENSE.md).

## Team

| Member | Former proposal group | GitHub |
|---|---|---|
| ALFEREZ, Rey Lawrence P. | 4 | @renceeyy |
| ORTIZ, Carl Kristian R. | 4 | @cikeyz |
| PATANAO, Xian Zheniel Asha R. | 4 | @zeyniel |
| PAULO, Alfonso Leon A. | 4 | @AlfonsoPaulo |
| ESPINA, Ma. Kristina M. | 5 | @Martina22O |
| GONZAGA, Vince Harvey P. | 5 | @vinxbee |
| JALANDONI, Mark I. | 5 | @jalandonimark |
| MANGLICMOT, Leonard D. | 5 | @leonardmanglicmot |

Handles were verified as existing GitHub users on 2026-10-02.

## Academic Context

- Course: CMPE 401 - Database Management Systems
- Instructor: Engr. Florinda Hortal Oquindo
- Section: BSCpE 4-6
- Institution: Polytechnic University of the Philippines - Manila
- Term: First Semester, AY 2026-2027
- Brand notice: the product name is Lintel (locked 2026-10-02); the brand guide
  lives in `docs/06-brand/`. The historical folders `01-`, `02-`, and `03-`
  keep their original names as the submitted record.

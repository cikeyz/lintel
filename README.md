<h1 align="center">Lintel</h1>

<p align="center">
  <strong>Shared-Condominium Rental, Billing, and Property Management System</strong><br>
  formerly RENTRACK + DORMCARE - CMPE 401: Database Management Systems &bull; Department of Computer Engineering &bull; Polytechnic University of the Philippines - Manila
</p>

<p align="center">
  <a href="#status">Status</a>
  &nbsp;&bull;&nbsp;
  <a href="#overview">Overview</a>
  &nbsp;&bull;&nbsp;
  <a href="#stack">Stack</a>
  &nbsp;&bull;&nbsp;
  <a href="#repository-layout">Layout</a>
  &nbsp;&bull;&nbsp;
  <a href="#documentation-index">Docs</a>
  &nbsp;&bull;&nbsp;
  <a href="#team">Team</a>
  &nbsp;&bull;&nbsp;
  <a href="#academic-context">Academic Context</a>
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/Status-PG16%20foundation-00599C">
  <img alt="Course" src="https://img.shields.io/badge/Course-CMPE%20401%20DBMS-00599C">
  <img alt="Institution" src="https://img.shields.io/badge/Institution-PUP%20Manila%20(BSCpE%204--6)-7b1113">
  <img alt="Stack" src="https://img.shields.io/badge/Stack-Bun%20%2B%20TypeScript%20%2B%20PostgreSQL%2016-ca8a04">
  <img alt="License" src="https://img.shields.io/badge/License-Restricted%20Academic-red">
</p>

---

## Contents

- [Status](#status)
- [Overview](#overview)
- [Stack](#stack)
- [Repository Layout](#repository-layout)
- [Documentation Index](#documentation-index)
- [Contributing](CONTRIBUTING.md)
- [Team](#team)
- [Academic Context](#academic-context)

---

## Status

The reviewed PM/schema/API baseline is merged. The [database foundation](db/README.md) (PR6, main 8a5c89d)
adds ordered PostgreSQL 16 migrations, a Drizzle mirror, synthetic seeds and
native verification. Its isolated build captures [observed evidence](docs/07-testing/evidence/2026-10-13-pg16-foundation/README.md).
G1/G2 freeze and human/module sign-off remain unrecorded. The
[application foundation](app/README.md) (PR7, main c173982) adds the single Hono app with session
login, scope and CSRF middleware, problem documents, redacted audit and the
replay store, with [observed evidence](docs/07-testing/evidence/2026-10-17-app-foundation/README.md).
Ledger/Upkeep routes, React flows, billing generation and scheduler execution
remain to be built. Grading
compliance is not claimed while the rubric is unconfirmed.

The October 10 presentation does not occur because of a schedule conflict. The
user reports instruction to continue; G0 remains deferred, and independent
Phase 1 work proceeds. Rubric, submission deadline and presentation reschedule
remain unconfirmed. See the [continuation record](docs/00-pm/minutes/2026-10-13-continuation.md)
and [current project status](docs/00-pm/status/2026-10-13.md).

The product name is **Lintel**, locked 2026-10-02. A lintel is the horizontal beam
above a doorway that carries the weight of the wall above it; the system carries
the occupancy, billing, and condition records the same way. The brand guide
(identity, taglines, palette, typography, voice) lives in `docs/06-brand/`.

## Overview

This project fuses two earlier course proposals into one software product for
student condominium rentals: a rental and billing module (tenancies, occupancy,
bills, payments) and a property care module (assets, condition records, damage
reports, maintenance). The fused decision is one application, one PostgreSQL
database, and one user interface, with both modules joined by real foreign keys
in a single schema instead of a REST boundary. Rental money truth and property
condition truth remain separate module responsibilities inside that one database.

## Stack

The stack is inherited from the project's locked planning record. Final wiring is
confirmed in Phase 1.

| Layer | Choice |
|---|---|
| Runtime and language | Bun + TypeScript; Node 22 runs submit and defense |
| Backend | Hono, Web Standards only |
| Database | PostgreSQL 16; local instance is graded truth, Neon branch is demo face |
| ORM and migrations | Drizzle + Drizzle Kit, ordered SQL migration files |
| Frontend | React + Vite SPA, React Query, Zustand, Tailwind |
| Contract | OpenAPI YAML plus runtime Zod schemas |
| Tests | Vitest contract checks; Python/psql PG16 foundation suite; Vitest app-core suite on real PG16; feature route/UAT work pending |

## Repository Layout

```text
.
Lintel/                            <- repository root
|-- README.md
|-- LICENSE.md                     <- restricted academic license
|-- CONTRIBUTING.md                <- branches, commits, review and evidence
|-- AGENTS.md                      <- committed agent constitution
|-- .gitignore  .gitattributes  .env.example
|-- .github/                       <- PR template, issue forms, CODEOWNERS
|-- docs/
|   |-- README.md                  <- documentation status index
|   |-- 00-pm/                     <- authored PM baseline and continuation record
|   |-- 01-requirements/            <- draft PRD, use cases and RTM
|   |-- 02-data/                    <- draft model, dictionary and constraints
|   |-- 03-architecture/ ... 09-development/
|   |-- 06-brand/                  <- locked Lintel brand guide
|   |-- decisions/                 <- ADR home
|   |-- presentations/             <- presentation drafts and defense materials
|   `-- reference/                 <- frozen evidence pack
|-- contracts/                     <- API-contract authoring home
|-- app/                           <- single Hono application (shared core)
`-- db/                            <- migrations, seeds, verify and Drizzle mirror
```

Historical source folders (`docs/reference/historical/01-RENTRACK-Group4/`,
`docs/reference/historical/02-DORMCARE-Group5/`, `docs/reference/historical/03-Joint-Concept/`)
are frozen read-only snapshots in this repository; the authoritative live copies stay outside it and are never edited.

## Documentation Index

| Layer | Planned content |
|---|---|
| [`docs/00-pm/`](docs/00-pm/README.md) | charter, schedule, RACI, risk register, change log |
| [`docs/01-requirements/`](docs/01-requirements/README.md) | PRD, use cases, requirement traceability matrix |
| [`docs/02-data/`](docs/02-data/README.md) | fused ERD, data dictionary, normalization, constraints |
| [`docs/03-architecture/`](docs/03-architecture/README.md) | C4 diagrams, deployment, security and privacy |
| [`docs/04-ui/`](docs/04-ui/README.md) | page map, flow specs, role visibility |
| [`docs/05-api/`](docs/05-api/README.md) | human API reference mirroring the machine contract |
| [`docs/06-brand/`](docs/06-brand/README.md) | Lintel brand guide, naming conventions, logo usage |
| [`docs/07-testing/`](docs/07-testing/README.md) | test plan, UAT scripts, evidence |
| [`docs/08-operations/`](docs/08-operations/README.md) | deployment runbook, user manual |
| [`docs/09-development/`](docs/09-development/README.md) | development standards and definition of done |
| [`docs/decisions/`](docs/decisions/README.md) | ADR log and records |
| [`docs/presentations/`](docs/presentations/README.md) | representation and final defense materials |

## For Members: Start Here

1. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) once before your first edit.
2. Read [`AGENTS.md`](AGENTS.md) if an agent works on your behalf in this repo.
3. Find your path owner in `.github/CODEOWNERS`.
4. Done means observed evidence: a pushed commit, captured output, and the doc
   update that belongs with the change. Exit code 0 alone is not evidence.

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

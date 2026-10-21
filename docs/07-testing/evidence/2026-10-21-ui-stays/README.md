# Evidence: staff Stays screens (ADR0037, contract 1.17.0)

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0037). Local runs only: GitHub Actions minutes are exhausted until about Nov 1, so every job ran in a Debian 13 arm64 sandbox (Python 3.12.15, Node 22.23.3, PostgreSQL 16.15 from PGDG, Chromium 155 from Debian), one heavy job at a time. No Docker job ran.

## Contract 1.17.0 (contract PR)

| File | What it shows |
|---|---|
| contract-red-before.txt | The two new regressions (TC-NFR-API-001-CONTRACT-20, TC-FR-002-CONTRACT-03) run against the 1.15.0 contract on main: both fail (version 1.15.0; Tenancy has 11 fields, not 15) |
| contract-check.txt | `npm --prefix contracts run check`: no errors, 154 schemas, 112 method/path pairs |
| contract-green.txt | `npm --prefix contracts test`: 52 passed |
| contract-pr-app-suite.txt | The application suite on PostgreSQL 16 with the route returning the four fields: typecheck exit 0, 42 files, 272 tests passed |
| contract-pr-web.txt | Web contract-type check, typecheck, Vitest (`--maxWorkers=1`) 25 files, 197 tests passed, build |
| contract-pr-a11y.txt | The a11y scan on the four seeds (before the stays screens exist): 108 scans, 10 keyboard checks, 0 failing |

## Application tests (app PR)

| File | What it shows |
|---|---|
| app-red-before.txt | TC-FR-002-APP-28..31 against the contract 1.16.0 route (app/rent/tenancy-routes.ts as on a1b8327) with the 1.17.0 contract: 4 of 4 fail; the route's Tenancy lacks the four fields, so the response check answers 500 |
| app-green.txt | The same file on the 1.17.0 route (main ce86959): 4 passed |
| app-pr-suite.txt | The full application suite on PostgreSQL 16.15 with the new file |

No migration: every value comes from existing columns (ADR0037 D9); migration 024 is not used.

# Evidence: a stay's unused credit (ADR0038, contract 1.18.0)

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0038). Local runs only: GitHub Actions minutes are exhausted until about Nov 1, so every job ran in a Debian 13 arm64 sandbox (Python 3.12.15, Node 22.23.3, PostgreSQL 16.15 from PGDG, Chromium 155 headless shell from Debian security), one heavy job at a time. No Docker job ran (database and behavior jobs not run: this change has no migration and no seed change).

## Contract 1.18.0 (contract PR)

| File | What it shows |
|---|---|
| contract-red-before.txt | contracts/tests/contract.test.ts at d2fd68f run against the 1.17.0 contract files of main ba7ae2e: 7 of 56 fail. TC-NFR-API-001-CONTRACT-21 (version 1.17.0, not 1.18.0) and TC-FR-003-CONTRACT-04 (no creditBalanceCentavos) are the new cases; TC-FR-002-CONTRACT-03, TC-FR-003-CONTRACT-01, TC-FR-005-CONTRACT-01, TC-FR-005-CONTRACT-03 and TC-FR-007-CONTRACT-01 fail because their exact field lists now include creditBalanceCentavos |
| contract-pr-contracts.txt | contracts job at d2fd68f: `check` with no errors (154 schemas), `test` 56 passed, typecheck, exit 0 |
| contract-pr-app-suite.txt | application suite on PostgreSQL 16.15 with the routes returning the field: typecheck, 44 files, 278 tests passed, exit 0 |
| contract-pr-web.txt | web contract-type check, typecheck, Vitest (`--maxWorkers=1`) 26 files, 209 tests passed, build, exit 0 |
| contract-pr-a11y.txt, contract-pr-a11y.json | the a11y scan on the four seeds plus seed-move-in, seed-inspections --reports-only and seed-transfer (before the credit is shown on any screen): 130 scans, 10 keyboard checks, 0 failing |
| contract-pr-docs.txt | docs job: scripts unit tests (10 OK) and check_baseline, exit 0 |

The web fixtures gained creditBalanceCentavos in d2fd68f; at 97c9276 the web suite failed 42 tests on fixtures missing the new required field (that run's log was lost with a sandbox restart and is not kept here).

No migration: the figure is the migration 016 `lintel_credit_open` sum, derived on read (ADR0038); migration 023 is not used.

# Billing run date guard, bill numbers and run reversal (ADR0032) - evidence

Date: 2026-10-20. Decided by Hark under delegation from CK (ADR0032). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; the local CI comment on each PR head is the record of the CI run.
Migration 020 belongs to another workstream (ADR0031): every local run here
applied an empty, uncommitted placeholder 020 so that 021 applies in order.

## Contract 1.12.0 and migration 021

wire-rules.md gains "Rulings applied in 1.12.0": the `POST /v1/billing/runs`
answers of ADR0027 (order of answers, the zero-write posted-cycle answer, the
charge refusals, bill numbers) as amended by ADR0032 D1 (422 UNPROCESSABLE
rule FR-003 before the billing date, Asia/Manila date of the request) and D2
(`BILL-<cycleCode>-<tenancyCode>` for a cycle that does not start on the first
of a month), and the new `POST /v1/billing/runs/{id}/reversal` (body
BillingRunReversal {reason}; 201 POSTED; 200 zero-write when already
reversed; 422 rule FR-006 on an open cycle; 409 ALREADY_PAID once money has
moved). BillingCycle gains the required, nullable reversedAt. Migration 021
adds the append-only billing_run_reversal table with its guard trigger
(posted cycle, staff grant, no payment, credit application or deposit
settlement on a regular bill of the cycle). The app reads fill reversedAt so
every response matches 1.12.0; the reversal route itself is the next PR.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | contracts/tests/contract.test.ts of this branch against the 1.10.0 artifacts of main (openapi.yaml, wire-rules.md, zod/index.ts, routes.json, package.json, scripts/generate-contract.ts): 2 failed, 40 passed of 42. Both are new: TC-NFR-API-001-CONTRACT-15 (version 1.12.0 and its rulings) and TC-FR-006-CONTRACT-01 (reversal path, BillingRunReversal, BillingCycle.reversedAt). |

Green on the PR head (local CI job contracts): 42 of 42 contract regressions,
the contract checker passes with 151 schemas and no drift, contract typecheck
passes; web contract:check reports the regenerated types in sync. Database
job: clean apply of 001 to 021 (with the placeholder 020) and the four
fixtures, verify core and care with no mismatches, the Drizzle mirror check
with no mismatches (37 tables, 66 checks, 38 explicit indexes). The native
behavior suite carries TC-FR-006-PG16-04 (migration 021 guard: open cycle,
caller without a grant, blank reason and a run with a payment refused; one
reversal per cycle; append-only).

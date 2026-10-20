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

## Billing-date guard, bill numbers and run reversal (app/)

ADR0032 D1, D2 and D4 to D9 in app/rent/billing-run-routes.ts. The run
compares the cycle's billing_date with (now() AT TIME ZONE
'Asia/Manila')::date under the cycle lock, after the posted-cycle answer and
before the charge refusals; regular bill numbers follow D2. The reversal
takes the billing runs bucket, the path cycle code, the body (a reason blank
after trimming is 400 on reason, since migration 021's CHECK would refuse
it), scope before replay, then in one transaction the cycle lock, the
already-reversed check in its own statement (so a reversal committed while
waiting is seen), the open-cycle refusal, the regular bill locks in bill_id
order, the money check, the billing_run_reversal row and one negating
adj:<n> line per bill over its rent and util lines, with audit
BILLING_RUN_REVERSAL. The billing run tests move their fixture cycles to
2025 (and the refusal cycles from 2030 to January to May 2026), so every
billing date is already past; TC-FR-003-APP-32 now takes a number held by a
bill the run did not write, because a second cycle starting in the same
month no longer collides (D2).

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | tests/billing-run.test.ts of this PR against the route of the contract PR: 7 failed, 10 passed of 17. The failures are exactly the new cases: TC-FR-003-APP-45 (FR-004 answered instead of the date refusal), TC-FR-003-APP-46 (409 instead of 201), TC-FR-006-APP-11..14 and TC-NFR-SEC-005-APP-14 (no reversal route, 404). |
| [app-green.txt](app-green.txt) | The same file on this PR: 17 of 17 pass. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | 16 mutations of the route, each alone: 15 killed. M16 (deposit settlements left out of the money check) survives as an equivalent mutant, because guard_deposit (migration 015) links only a deposit_apply to a final bill, so no deposit row can name a regular bill. |
| [demo-seed.txt](demo-seed.txt) | The demo seed on this branch: 6 runs posted through the route, 35 regular bills, every number still BILL-<YYYY-MM>-<tenancyCode>, no reversal row. |

TC-FR-003-APP-45 runs the guard twice: on the normal connection and on an
app connection whose session time zone puts current_date one day away from
the Asia/Manila date (UTC-12 before 20:00 Manila, UTC+14 from 18:00), so a
route that used current_date fails it at any hour (M2).

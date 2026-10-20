# Flaky TC-FR-004-APP-02 (utility charge list) - evidence

Date: 2026-10-20. Decided by Hark under delegation from CK. Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container), Hark sandbox. No
app, contract, schema or migration change; no ADR.

## Root cause: test-only, not an app concurrency bug

The app suite runs its files one after another (`fileParallelism: false`) in
one vitest process, and tests/global-setup.ts gives that process one database
clone. Every file's fixtures therefore stay in the clone for the files that
follow. Vitest orders files by the results cache of the previous run (failed
first, then longest first), so the order changes from run to run and machine to
machine.

Before #81, TC-FR-004-APP-02 built its expected list from every charge in the
clone (minus its own CHG-BL-IND) while the route lists only CYC-2026-09. When
tests/tenant-charge-writes.test.ts ran first, its CHG-TC-* charges joined the
expected list and the case failed; when it ran after, the case passed. That is
the failure noted in the 2026-10-19 tenancy transfer evidence. #81 changed the
expected list to the charges of CYC-2026-09, which removed the order
dependence; this PR measures that and closes the gap it left.

The app side was checked and has no race here: `POST /v1/utility-charges` locks
the cycle row `FOR UPDATE` before it inserts (the same lock guard_charge and the
billing run take) and inserts with `ON CONFLICT (charge_code) DO NOTHING` on
uq_utility_charge_code, so two parallel creates of one code give one 201 and one
409, and a charge cannot slip into a cycle while it is being posted. The list
read is one statement ordered by `created_at, charge_id`, the same order the
test reads from the fixture connection.

## What changed

The gap #81 left: run alone, the core landlord (PROP-001 only) sees no charge
outside CYC-2026-09, so the case passed with the billingCycleId filter removed
from the route (mutation M1 below). TC-FR-004-APP-02 now also checks that a
charge of another cycle exists (this file's CHG-BL-IND, so it holds in any
order) and reads `?billingCycleId=CYC-2026-09&limit=100` as admin over every
property: total 5, the same codes in the same order as the fixture query, every
item in CYC-2026-09. Every earlier assertion is kept unchanged. The title and its
row in docs/07-testing/test-cases.md gain "and keeps only that cycle's charges
on an all-property read".

## Failure rate, 30 runs per condition

Each run is a fresh `vitest run --sequence.shuffle.files --sequence.seed=<run>`
of tests/tenant-charge-writes.test.ts with one version of the billing reads
file, in one process on a fresh clone, so the file order varies the way the
results cache varies it in normal runs. Running billing-reads.test.ts alone
cannot fail this way, because nothing else adds charges.

| Condition | Failed runs | Rate | By file order |
|---|---|---|---|
| Before: the expected list as before #81 ([pair-before-pre81.txt](pair-before-pre81.txt)) | 18 of 30 | 60.0% | 18 of 18 runs failed when tenant-charge-writes ran first; 0 of 12 runs failed when zz-pre81-billing-reads ran first |
| Main cd2867d, case unchanged ([pair-main.txt](pair-main.txt)) | 0 of 30 | 0.0% | 0 of 18 runs failed when tenant-charge-writes ran first; 0 of 12 runs failed when zz-main-billing-reads ran first |
| After: this PR ([pair-after.txt](pair-after.txt)) | 0 of 30 | 0.0% | 0 of 18 runs failed when billing-reads ran first; 0 of 12 runs failed when tenant-charge-writes ran first |

The before and main variants ran as scratch copies of the billing reads file
under other names (never committed), so their seeds give different orders from
the after runs; the by-order column is the comparison that matters.

## Files

| File | What it shows |
|---|---|
| [pair-before-pre81.txt](pair-before-pre81.txt) | The original race reproduced: the case fails whenever tenant-charge-writes ran first, with the CHG-TC-* charges in the expected list. |
| [pair-main.txt](pair-main.txt) | Main since #81: no failure in either order. |
| [pair-after.txt](pair-after.txt) | This PR: no failure in either order. |
| [mutation-controls.txt](mutation-controls.txt) | M1, the billingCycleId filter dropped from the route: survives the main case in 3 of 3 runs, killed by this PR's case in 3 of 3 (6 charges instead of 5). |
| [app-suite.txt](app-suite.txt) | The full app suite and typecheck on this branch's committed tree: Test Files 39 passed (39); Tests 248 passed (248). |

Not covered: the hosted GitHub runner (Actions minutes are used up) and Docker
(no Docker in the sandbox).

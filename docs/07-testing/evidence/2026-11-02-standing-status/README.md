# Standing status and restored Actions execution - 2026-11-02

Basis: main `ffcf096537348c6618026bc5e29afaf25b20cb1f`, PR #131.
Purpose: reconcile the October 20-21 agent handoff with the repository, verify
the retained CI budget policy and capture a full hosted run after the monthly
allowance reset. No application, schema, contract or workflow behavior changes.

## Hosted validation

Command: `gh workflow run ci.yml --ref main`.
Run: [41388176225](https://github.com/cikeyz/lintel/actions/runs/41388176225),
requested at 2026-11-02 04:23:18 UTC. The run metadata identifies the exact
basis commit. A manual dispatch deliberately selects every job once.

Result: success, all nine jobs pass. The completed run metadata, exact step
conclusions and job URLs are in `actions-run.json`. Observed output excerpts
are in `actions-results.txt`; installation chatter, runner setup and environment
values are omitted. The hosted jobs use Node 22.21.1, Python 3.12 and the
workflow's pinned PostgreSQL 16 image on Ubuntu runners.

| Job | Observed result |
|---|---|
| Change selector | All six expensive-job flags are true for the manual run. |
| Document/model | 10 tests pass; baseline has no errors. |
| Contracts | 154 schemas, 112 method/path pairs; 56 tests pass; typecheck passes. |
| Database | Migrations and all four seeds apply; core/care verification reports no mismatches. Native metadata: 37 tables, 326 columns, 81 FKs; Drizzle reports no mismatches. URL adapter has 6 passing tests; database contract has 2. |
| Native behavior | 51 tests reported, OK with 1 skipped live URL adapter case in the isolated-container mode. The separate URL job above executes the adapter checks. |
| Application | 45 files, 282 tests pass; typecheck passes. |
| Web | Contract types in sync; 26 files, 213 tests pass; typecheck and production build pass. |
| Accessibility | 139 scans, 10 keyboard checks, 0 failing; no rule impacts reported. |
| Docker | Image build, migration/seed exits, compose startup and SMOKE OK; production without required secrets is refused as expected. |

These are November 2 hosted results on the basis commit, distinct from the
October local runs. Existing dependency engine/deprecation warnings do not
fail the jobs; this documentation PR does not change dependencies or action pins.

## Local documentation checks

Environment: Python 3.12.3 on Linux; `python3 -m unittest discover -s scripts -v`
and `python3 scripts/check_baseline.py`. These commands do not execute SQL.

| Artifact | Observation |
|---|---|
| docs-tests-before.txt | Before editing, 10 tests pass. |
| baseline-before.json | Before editing, 37 tables, 326 columns, 81 FKs; no model/document errors. G1 sign-off remains unrecorded. |
| docs-tests-after.txt | Documentation validator suite after the status changes. |
| baseline-after.json | Scripted model/document consistency after the status changes. |
| ci-policy-checks.json | Six executions of the existing workflow selector shell block: docs-only, contracts, database, web, workflow and manual dispatch. Only the input file list is substituted for synthetic PR cases. Expected job flags match in every case; workflow SHA-256 and unchanged-from-basis check are included. |
| merged-prs.json | GitHub merged PR metadata for the handoff period and adjacent milestones: number, title, merge time, merge SHA and URL. A merged state is not an approval claim. |
| ci-budget-pr.json | PR #78 remains the source of the quota-saving policy; its merge commit is a1ad8ab. |
| october-quota-annotation.json | GitHub's failure annotation on the October 21 run: the job does not start because of billing/spending limits. |

The dictionary's old aggregate misses the two migration 020 maintenance_task
columns. The corrected total is 326; no column definition or migration changes.
The baseline script computes counts rather than estimating them from prose.

## CI budget observations

Inspection of `.github/workflows/ci.yml` confirms pull_request and
workflow_dispatch triggers, no push trigger, concurrency cancellation,
path-based expensive-job selection, npm caches and timeouts. Every PR still
runs the selector and document checks; docs-only work skips the expensive jobs.
The selector check observes those skips without starting extra hosted runs.

The user's current-month screenshot shows available included compute usage.
It is not committed because it is account billing UI rather than reproducible
project evidence. The November run starts and executes jobs, which directly
confirms that the October billing refusal no longer prevents execution. The
old annotation does not distinguish exhausted quota from every other possible
billing issue; no exact historical minutes calculation is claimed.

## Handoff and remaining acceptance

The [November 2 status](../../../00-pm/status/2026-11-02.md) maps the supplied
agent conversation to merged PRs and names the outstanding work. The fully
paid bill's Payments gap is already recorded as an unscored note in the
[October bill-actions evidence](../2026-10-21-bill-actions/README.md); the saved
bill-nothing-due-1024 PNG is opened and inspected during this audit. No new
browser session or fresh dashboard screenshot is claimed.

This package does not record independent G1/G2 approval, formal UAT, defense
rehearsals, a release tag or submission. The status includes the review packet
and UAT execution queue, preserving the existing gate dependencies and IDs.

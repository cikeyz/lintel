# Ledger Space Write Evidence - 2026-10-17

Branch feat/ck-ledger-space-writes, merged with main 9adf87e before capture.
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on 127.0.0.1:5432; the suite clones a local migrated core1205
template. Values are synthetic. No secret, cookie, token or connection string
is recorded.

## Files

| File | Command and observation |
|---|---|
| [red-before.txt](red-before.txt) | The new suite with the routes unmounted (main's app/rent/space-routes.ts): 5 failed of 5 |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 16 files, 104 cases pass, including TC-FR-001-APP-17..21 |
| [mutation-controls.txt](mutation-controls.txt) | Four controls, each failing at least one new case: unit rename without the savepoint mapping, a missed room insert always naming roomLabel, the capacity rejection not mapped, and the staff predicate dropped from the bed patch lookup |

## Coverage and limits

ADR0020 D6: room create (stored fields, hasAc default, audit, replay, key
reuse), duplicate roomCode across properties without disclosing the other
unit, duplicate roomLabel in the unit and the same label allowed in another
unit; bed-space create with duplicate spaceCode or spaceLabel and a two-actor
create race committing one bed; unit rename with before/after audit, a taken
code 409, no-change 400 and a two-unit rename race committing one; room patch
of label, AC and capacity, a taken label 409, a capacity cut below the core
fixture's four current stays 409 CAPACITY_EXCEEDED with no change and no
audit; bed label patch with a taken label 409. Scope 404 precedes every
conflict; tenant 403; strict bodies and the Idempotency-Key header are
required. Not covered: UAT. No review, approval or gate is recorded by this
evidence.

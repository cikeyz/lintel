# ADR0039 database integrity evidence

Date: 2026-11-11. Status: observed native checks; independent review and formal gate approval remain pending. This is a database-owner evidence package, not a replacement for the QA owner's gate evidence.

Requirements: FR-001/002/003/004/005/006/007/008; NFR-MAIN-002; UC-01/02/03/04/08. Ordered changes: 023_ledger_write_boundary.sql, 024_stable_property_ancestry.sql, 025_allocation_configuration_lock.sql. No applied 001-022 file changes and no public wire/schema-field changes.

## Observed output

- [red-integrity.txt](red-integrity.txt): the initial nine new regressions fail against 001-022 before implementation.
- [red-reversal-race.txt](red-reversal-race.txt): a reversal accepts an in-flight payment race before the bill-lock refinement.
- [targeted-tests.txt](targeted-tests.txt): the first 13 new tests pass before the final trigger-attachment refinement, including both configuration lock orders and refusal of unsupported legacy money/ancestry without rewriting it.
- [native-tests.txt](native-tests.txt): 66 tests run on the final clean 001-025 template, 65 pass, one explicitly skips the direct-URL adapter case. PG16 container-backed behavior tests execute, including scratch reverse/reapply and observed payment/last-slot waits.
- [private-trigger-tests.txt](private-trigger-tests.txt): canonical payment/credit/refund flows and both foreign-trigger denial regressions pass after the final security refinement. The two [attachment](red-trigger-attachment.txt) and [context](red-trigger-context.txt) red runs demonstrate the intermediate boundary gap.
- [migration-upgrade.json](migration-upgrade.json): clean 001-025 build and explicit 022-to-025 upgrade, source hashes and unchanged fingerprints for all 37 domain/infrastructure tables.
- [golden-replay.json](golden-replay.json): 14 core and 26 care checks, zero mismatches, unchanged fingerprints after replaying all four seed scenarios.
- [mirror-check.txt](mirror-check.txt), [typecheck.txt](typecheck.txt): zero native/Drizzle mismatches, 37 tables, 326 columns, 81 FKs, 67 checks, three exclusions and two SQL-owned constraint triggers; typecheck passes.
- [contract-checks.txt](contract-checks.txt): unchanged 1.18.0 drift check, 56 contract regressions and contract typecheck pass.

The schema PR supplies the property configuration protocol. The application PR must call it before snapshotting rules and before locking a PATCH target. Its two real-HTTP race tests and full application results live with that dependent change, rather than implying the database-only PR fixes an unmodified caller.

## Reproduce

Follow db/README.md to create a fresh, explicitly named PG16 container with lintel.task=g2-foundation, no network and no published ports. The original run uses the pinned postgres image in the repository and the environment variables below. Do not use a shared database or rerun the initial migrate command over an existing schema.

```sh
export LINTEL_TEST_CONTAINER=lintel-integrity-repro
export LINTEL_TEST_DATABASE=lintel_test_core
python3 db/cli.py migrate
python3 db/cli.py seed 001_core1205
python3 -m unittest discover -s db/tests -v
npm --prefix db run check
npm --prefix db run typecheck
npm --prefix contracts run check
npm --prefix contracts test
npm --prefix contracts run typecheck
```

The mirror checker invokes python by name; the authoring executor supplies a temporary PATH shim to python3. Docker on that executor uses an existing passwordless sudo route through a temporary client shim. Neither changes repository behavior or system configuration.

For an upgrade rehearsal, build a second empty owned database by applying exactly 001-022, seed core1205, record all table counts/fingerprints, apply only 023-025, and compare those fingerprints. The migration-upgrade manifest records the actual file hashes and results. The two NFR-MAIN-002 tests separately construct invalid legacy states and prove that the new preflights refuse them without modifying the old records.

Clone the core template before adding 002_extra_demo, verifying core, then adding 003_move_out and 004_transfer and verifying care. Capture fingerprints, replay all four seeds, and compare. Keep the native test template core-only. Scratch reverse operations and data stay confined to labeled clones. No migration, dump or synthetic test write targets an existing shared deployment.

## Interpretation

The credit fix enforces a private mutation protocol. SQL superusers and migration owners remain privileged; application HTTP scope and authentication remain separately enforced. The guards narrow the trusted app role without adding an end-user role. Valid existing credit/payment/deposit/refund flows remain append-only. Payout remains a guarded staff action.

The simplification proposal is not implemented. Scope changes, table folds, generic money-query rewrites and automated migration-version tracking remain separate review/work items. The dependent app must deploy after migrations 023-025. The existing automatic container migration step still does not upgrade a nonempty database; use the reviewed forward files and runbook before deploying the new caller.

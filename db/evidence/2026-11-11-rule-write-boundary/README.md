# ADR0040 allocation-rule write-entry evidence

Date: 2026-11-11. Requirements: FR-004/006/008; UC-02; NFR-MAIN-002. Local PG16 execution is observed; technical review, remote CI and formal project gates are separate.

The independent Terra/high review identifies a DELETE/configuration/FK lock-order defect in migration 025. The author reproduces it and the corresponding rule_id/rule_code UPDATE cases before implementing forward migration 026. Existing 001-025 files remain immutable. The app role now receives SELECT/INSERT and column UPDATE only on rule_name, method, params, is_active and updated_at. Unsupported deletion or identity/scope mutation fails before tuple locking. Explicit row-locking callers still acquire the configuration lock first. See [ADR0040](../../../docs/decisions/0040-allocation-rule-write-entry.md).

## Observed checks

- [red-rule-locks.txt](red-rule-locks.txt): TC-FR-004-PG16-08/09/10 fail on 001-025 with actual PostgreSQL 40P01 deadlocks. The writer detects the cycle after billing starts its allocation FK check. The earlier [timeout diagnostic](red-rule-lock-timeouts.txt) uses a detector timer that fires before the cycle forms and records 57014 instead; it is not presented as the deadlock proof.
- [targeted-rule-locks.txt](targeted-rule-locks.txt): all three new cases and both existing rule-lock orders pass after applying 026. Each new case observes billing holding its shared configuration lock, attempts the raw write without a caller lock, requires 42501 rather than 40P01, and verifies successful posting, retained rule identity and the expected allocation.
- [native-tests.txt](native-tests.txt): 69 tests run, 68 pass and one direct-URL adapter case explicitly skips. Container PG16 behavior tests, reverse/reapply and concurrency tests execute.
- [native-tests-70.txt](native-tests-70.txt): final clean 001-026 template run includes TC-FR-004-PG16-11, an ordinary direct method UPDATE with no caller lock. It waits safely, then refuses the newly posted version with 55000; billing and the recorded rule/inputs remain correct. All 70 tests run, 69 pass and the direct-URL adapter case explicitly skips. This supplements the earlier 69-test run above.
- [migration-upgrade.json](migration-upgrade.json): clean 001-026 plus core seed, forward 022-to-026 upgrade, hashes of all 26 sources and identical before/after fingerprints for all 37 tables. Native and DBML table sets agree: 32 domain, five infrastructure, four views. The exact app-role table and column privilege matrix is captured and asserted.
- [golden-replay.json](golden-replay.json): 14 core and 26 care checks, zero mismatches; replay of all four seeds preserves all table fingerprints.
- [mirror-check.txt](mirror-check.txt) and [typecheck.txt](typecheck.txt): zero native/Drizzle mismatches and database typecheck passes.
- [contract-checks.txt](contract-checks.txt): unchanged 1.18.0 drift check, all 56 regressions and contract typecheck pass.
- [document-check.json](document-check.json) and [document-tests.txt](document-tests.txt): no model/document errors and all 10 document-tool tests pass. The original audit validator also reports 47 checks and zero failures. Stale introductory dictionary/DBML totals are corrected using the native/model counts recorded in the upgrade manifest.

Full application verification belongs to the dependent application PR and uses the 022-to-026 upgraded template. Its production callers follow the configuration-before-row protocol from ADR0039. This schema correction adds no HTTP behavior or public field.

## Reproduce

Follow db/README.md to create a new labeled, isolated PG16 container and a core-only template. Set LINTEL_TEST_CONTAINER and LINTEL_TEST_DATABASE only to those owned scratch resources. Run `python3 -m unittest discover -s db/tests -v` for the full native suite. To select the six configuration cases, add db/tests to PYTHONPATH and select IntegrityTests methods TC-FR-004-PG16-06 through TC-FR-004-PG16-11 by their Python method names.

For a red run, build a separate fresh template from exactly 001-025 and seed core1205. Run the three new cases. Each test sets the writer's deadlock_timeout to 3s and billing's to 10s, after a 2s observed planning barrier, so the writer detects the actual cycle before statement_timeout. The green run applies only 026 to that template and reruns them. Administrative detector settings are set before SET LOCAL ROLE lintel_app; the attempted domain writes run as lintel_app.

For upgrade rehearsal, build 001-022 in a separate empty database, seed core1205, record db/cli.py counts, then apply only 023-026 and compare every count/fingerprint. Capture has_table_privilege and has_column_privilege for allocation_rule. Verify all 26 migration source hashes. Clone that template for extra/core then move-out/transfer/care checks and four-seed replay; keep the test template core-only. No shared database, dump or deployment is used.

# Lintel Evidence Convention

Each executed run has one dated folder and a manifest: commit/base, exact commands, environment/runtime/PG versions, synthetic fixture and clock, expected/observed output, exit status, defects and limitations. Keep raw SQL/test output and a screenshot plus matching DB row where UI behavior is claimed. Capture both sessions/pg_locks for races and before/after counts for rollbacks. Never record secrets, dumps, real tenant data or raw credential/cookie bodies.

Authored test cases and UAT are not executed evidence. Parser/render/model/contract tests do not prove PostgreSQL transactions or role enforcement. A merged PR is not automatically Verified in RTM.

Current executed authoring checks: [PM foundation](2026-10-13-pm-foundation/validation.txt), [schema authoring](2026-10-13-schema-authoring/README.md), and [API contract](2026-10-13-api-contract/README.md). Model/render, validator and Node22 contract shape/drift/golden evidence is captured. Application/database/acceptance execution remains G2-G4 work.

The subsequent [PR review](2026-10-13-pr-review/README.md) captures the review findings, regression-first failures, corrected contract and current checks. Earlier output remains historical evidence for its recorded tree.

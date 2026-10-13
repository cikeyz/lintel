# Lintel Evidence Convention

Each executed run has one dated folder and a manifest: commit/base, exact commands, environment/runtime/PG versions, synthetic fixture and clock, expected/observed output, exit status, defects and limitations. Keep raw SQL/test output and a screenshot plus matching DB row where UI behavior is claimed. Capture both sessions/pg_locks for races and before/after counts for rollbacks. Never record secrets, dumps, real tenant data or raw credential/cookie bodies.

Authored test cases and UAT are not executed evidence. Parser/render/model/contract tests do not prove PostgreSQL transactions or role enforcement. A merged PR is not automatically Verified in RTM.

Current executed authoring checks: [PM foundation](2026-10-13-pm-foundation/validation.txt). The schema/contract check folders are populated only after their actual checks complete. Runtime/database/acceptance evidence is still pending G2-G4.

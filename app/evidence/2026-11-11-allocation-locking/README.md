# ADR0039 allocation configuration caller evidence

Date: 2026-11-11. Requirements: FR-004/005/006; UC-02. Status: local execution observed; independent review, remote checks and formal gates remain separate.

The dependent application change calls migration 025's shared property configuration lock before reading eligible stays/rules and planning a billing run. Rule create/PATCH uses the exclusive lock; PATCH resolves scope first, takes the configuration lock before its row lock, and re-reads current terms/consumption after waiting. Configuration inserts and version edits cannot cross a protected billing plan. Public request/response fields, roles, scopes and error codes remain at contract 1.18.0.

- [red-races.txt](red-races.txt): both new HTTP regressions fail before caller adoption.
- [targeted-races.txt](targeted-races.txt): both pass after caller adoption.
- [application-tests.txt](application-tests.txt): 284 tests pass across 46 files on Node 22.21.1 and real PG16. The suite clones an owned template upgraded from 001-022 by applying only 023-025.
- [typecheck.txt](typecheck.txt): application TypeScript check passes.
- [database evidence](../../../db/evidence/2026-11-11-integrity/README.md): clean build, forward upgrade and preserved fingerprints, native guards, golden/replay and unchanged contract checks.

TC-FR-004-APP-26 holds a real uncommitted rule edit. The HTTP billing request waits on the configuration lock, then plans occupancy_day using the committed version and stores its day inputs. TC-FR-004-APP-27 pauses the HTTP run after planning but before allocation insertion; HTTP PATCH waits on the property lock, then sees the posted consumption and returns the existing 422 FR-004 refusal. Each test observes an actual PostgreSQL lock wait, releases its latch and checks stored provenance. Test-only latch objects are removed in finally blocks.

The first full run exposes an existing refund-test ordering assumption: global payout counts include another file's unrelated stay fixture. The schema PR scopes those two existing replay assertions to TEN-CRF-1. It preserves the expected exact count and same-key/changed-body checks; it does not relax database or API validation. The final full run above passes after that fixture correction.

Reproduce using db/README.md's labeled scratch PG16 container, migrate/seed a core template and set TEST_DATABASE_URL only to that disposable template. The original run uses an existing lintel:local Node 22 runtime with the repository bind-mounted and --network container:lintel-integrity-20261111; PostgreSQL has no network or published ports. Run `npm --prefix app test` for the full suite or select `tests/allocation-rule-race.test.ts` through Vitest for the two focused races. Locked dependencies and contract 1.18.0 are unchanged. Apply migrations 023-025 before deploying these callers; the old nonempty-schema startup skip is not an upgrade runner.

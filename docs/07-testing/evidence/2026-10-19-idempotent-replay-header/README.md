# X-Idempotent-Replay header (FR-024) - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container), template migrated through 017 with seed 001_core1205. CI on the
PR head is the record of the CI run.

The contract has listed `X-Idempotent-Replay` ("true" on a committed
same-key, same-body replay; "false" otherwise) on every committed-domain-key
200/201 response since 1.0.0; app/ never sent it. respond() in
app/core/http.ts now sets it on a 200/201 of a route whose routes.json entry
is idempotent: "true" when the MutationResult code is `DUPLICATE_IGNORED`,
"false" on the first commit. Problems, reads and auth routes carry none. No
contract change.

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | tests/idempotency.test.ts with app/core/http.ts as on main: TC-FR-024-APP-09 fails (no header), 1 failed, 9 passed. TC-FR-024-APP-10 is a coverage guard (every idempotent route answers a MutationResult) that already holds. |
| [app-green.txt](app-green.txt) | The same file with the change: 10 of 10 pass, including TC-FR-024-APP-09 and TC-FR-024-APP-10. |
| [app-suite.txt](app-suite.txt) | The full app suite with the change: 32 of 32 files, 196 of 196 tests pass. |
| [app-typecheck.txt](app-typecheck.txt) | `tsc --noEmit` on app/: clean. |

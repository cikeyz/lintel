# API Contract 1.1.0 Evidence - 2026-10-17

Branch docs/ck-contract-1.1.0 from main 550d2c4. Executor: Debian 13 aarch64,
Node 22, PostgreSQL 16.15 from the PGDG apt repository on 127.0.0.1:5432 for
the application suite. No secret, cookie, token or connection string is
recorded.

Source of the change: CK's rulings of 2026-10-17, recorded in
[docs/00-pm/change-log.md](../../../00-pm/change-log.md) and stated in
[wire-rules.md](../../../../contracts/wire-rules.md) under "Rulings applied in 1.1.0".

## Files

| File | Command and observation |
|---|---|
| [contract-tests-red-before.txt](contract-tests-red-before.txt) | The two new regression cases run against the 1.0.0 YAML, Zod, checker and routes.json: TC-FR-008-CONTRACT-04 and -05 fail, 17 pass |
| [contract-tests-green.txt](contract-tests-green.txt) | `npm --prefix contracts test` on 1.1.0: 19 cases pass |
| [contract-check.json](contract-check.json) | `npm --prefix contracts run check`: no errors; 146 schemas, 106 method/path pairs, golden 5 charges / 23 allocations |
| [typecheck.txt](typecheck.txt) | `npm --prefix contracts run typecheck`: exit 0 |
| [app-suite.txt](app-suite.txt) | Application typecheck and suite on native PG16 with the CONTRACT_VERSION pin moved to 1.1.0: 6 files, 48 cases pass on 550d2c4; 7 files, 53 cases pass after merging main 5234850 |
| [document-model.json](document-model.json) | `python scripts/check_baseline.py`: passes |

Regenerating with `npm --prefix contracts run generate` after the edits gives
a byte-identical openapi.yaml and endpoint-inventory.md.

## What changed on the wire

- Problem.code gains DUPLICATE_RESOURCE (409). No other code, path, field or
  schema changes; the schema count stays 146.
- Every authenticated route's success response, and the 400/403/404/409/422/429/500
  problem responses, may carry Set-Cookie for BR-AUTH-12 renewal rotation. The
  checker now fails when an authenticated success response or one of those
  problem responses loses the header.
- routes.json, package.json and the YAML info.version are 1.1.0.

## Limits

Shape and drift checks only. No route behavior for duplicates, password policy,
reset revocation or rotation is executed here; those land in separate
application PRs. No independent review, second contract reviewer or G2 freeze
is recorded by this evidence.

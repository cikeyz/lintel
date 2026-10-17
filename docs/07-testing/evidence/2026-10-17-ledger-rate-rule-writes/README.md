# Ledger Rate and Rule Write Evidence - 2026-10-17

Branch feat/ck-ledger-rate-rule-writes from main 3900fe6, merged with main
abd446c before capture (later main merges are checked by CI on the PR head). Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on a local
port; the suite clones a local migrated core1205 template. Values are
synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 17 files, 110 cases pass, including TC-FR-002-APP-12..14 and TC-FR-004-APP-03..05 |
| [failing-on-main.txt](failing-on-main.txt) | The six new cases against main's app (the four routes unmounted): all six fail with 404 |
| [mutation-controls.txt](mutation-controls.txt) | Dropping the staff predicate from the bed lookup fails TC-FR-002-APP-13 (400 instead of 404); removing ON CONFLICT from the rate insert fails the duplicate case (500); disabling the consumed-rule check fails TC-FR-004-APP-05 (guard_rule surfaces as 500); disabling the room_based check fails two cases (the CHECK surfaces as 500); disabling the fixed-share ancestry check fails TC-FR-004-APP-04 |

## Coverage and limits

Rate create at bed, unit and room grain with exact NUMERIC rent, the GET read
back, replay 200 DUPLICATE_IGNORED, KEY_REUSE, duplicate rateCode 409 naming
the field without the other property, out-of-scope property or space 404
before the duplicate answer, a space of another property 400, negative or
fractional centavos 400, tenant 403, required Idempotency-Key. Rate patch on a
pinned rate (isActive off and on, before/after audit, the tenancy keeps its
rate), no-change 400, out-of-scope and unknown 404, strict body. Rule create
with stored params read back, a fixed share naming an in-scope tenancy of the
unit, room_based needing room scope, duplicate ruleCode 409, unit and share
tenancy out of scope 404, outside the property or unit 400. Rule patch with
before/after audit, no-change and empty patch 400, room_based on unit scope
400, a seed rule consumed by the posted CYC-2026-09 answered 422
UNPROCESSABLE FR-004 with the row unchanged. Not covered: the 30/min rules
bucket (not built), a create race on one code (the ON CONFLICT arbiter is the
one the unit-create race exercises), share-sum checks (run-time BR-BILL-17;
see app/README.md gaps) and UAT. No review, approval or gate is recorded by
this evidence.

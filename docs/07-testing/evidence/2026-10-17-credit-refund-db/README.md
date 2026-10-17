# Credit Refund Database Evidence (Migration 016) - 2026-10-17

Branch feat/db-credit-refund with main cb5879e (ADR0022, PR #48) merged.
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on a local port. The native behavior suite ran through a local
stand-in for the isolated test container (docker inspect/exec mapped onto the
local server, scratch databases named lintel_test_*); CI runs the same suite in
the pinned container. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [clean-apply.json](clean-apply.json) | `python db/cli.py migrate` on an empty database: 001-016 applied, exit 0 |
| [verify-core.json](verify-core.json) | After the core and extra seeds: 14 assertions, no mismatch (the 14th is the ADR0022 refund check; the BR-PAY-06 check now allows close-time consumption of earlier bills of an ended tenancy) |
| [verify-care.json](verify-care.json) | After the move-out and transfer seeds: 25 assertions, no mismatch; the golden move-out (hold 4000 = apply 1500 + refund 2500) writes no credit or refund |
| [db-contract-tests.txt](db-contract-tests.txt) | DatabaseContractTests over the URL: 2 pass (35 tables, 314 columns, 77 FKs; catalog names) |
| [db-behavior-tests.txt](db-behavior-tests.txt) | DatabaseBehaviorTests: 31 pass, including the new TC-FR-007-PG16-03/04/05 and the explicit reverse chain through 016 (TC-FR-006-PG16-03) |
| [drizzle-check.json](drizzle-check.json) | `npm --prefix db run typecheck` exit 0; `npm --prefix db run check`: 35 tables, 314 columns, 4 views, 77 FKs, no mismatch |
| [document-model.json](document-model.json) | `python scripts/check_baseline.py`: passed, 35 tables/314 columns/77 FKs |
| [app-suite.txt](app-suite.txt) | The application suite on a template migrated through 016: 29 files, 173 cases pass (run file by file) |
| [failing-on-main.txt](failing-on-main.txt) | The three new cases against migrations 001-015: all three fail (no close-time offset; v_credit_refund and lintel_credit_open absent) |
| [mutation-controls.txt](mutation-controls.txt) | Six controls on 016, each failing at least one case: M1 an ended tenancy keeps later-bills-only consumption, M2 refund without the settlement marker, M3 open credit ignoring refunded parts, M4 payout guard without the staff grant, M5 no close trigger, M6 a late overpayment on a settled ended tenancy not refunded |

## Coverage and limits

TC-FR-007-PG16-03, as the application role: a 6000.00 overpayment of a later
bill leaves 5900.00 credit while the earlier 5550.00 bill is unpaid (ADR0021
D3); the close offsets 5550.00 against the earlier bill (ADR0022 D2); 350.00
stays open through a full deposit refund and becomes REFUND-TEN-1205-01-1
(350.00, owed) only when the settlement marker is posted (D4); a later 200.00
overpayment on the settled, ended tenancy becomes REFUND-TEN-1205-01-2 at once.
A staff payout makes the first refund paid; a second payout of it, a reused
reference and a payout recorded by the tenant account are refused (23505,
23505, 42501); the three tables are append-only (55000).

TC-FR-007-PG16-04: credit from the regular bill reaches the final bill's
1500.00 closing line before the deposit (balance 1050.00); a deposit apply of
1051.00 is refused and 1050.00 accepted; hold 4000 = apply 1050 + refund 2950;
the settlement writes no refund because no credit is left.

TC-FR-007-PG16-05: a pool settled while the stay is active, then an
overpayment; the credit stays open (ADR0021 D3) and becomes a 450.00 refund at
the close.

Not covered here: the HTTP routes (contract 1.4.0 and the app/rent PR), a
concurrent close and payout race (both serialize on the tenancy credit lock and
the payout key; not raced in a test), and the ADR0022 open items. The graded
diagram exports in docs/02-data/exports were not regenerated for the three new
tables. No review, approval or gate is recorded by this evidence.

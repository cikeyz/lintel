# Upkeep Read Evidence - 2026-10-17

Branch feat/ck-upkeep-reads from main e1233cd. Executor: Debian 13 aarch64,
Node 22, PostgreSQL 16.15 from the PGDG apt repository on 127.0.0.1:5432; the
suite clones a local migrated core1205 template. Values are synthetic. No
secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 11 files, 78 cases pass, including TC-FR-009-APP-01..02, TC-FR-010-APP-01..03, TC-FR-012-APP-01 and TC-FR-015-APP-01; the suite passes again under three shuffled file/case orders |
| [mutation-controls.txt](mutation-controls.txt) | Replacing every staff predicate in care-routes.ts with TRUE fails 5 of 7 Upkeep cases; replacing the tenant own-submission predicate with TRUE fails TC-FR-010-APP-03 |

## Coverage and limits

Issue categories for admin, landlord and tenant. Assets: unit/room/bed legs,
installed date, retired time in UTC, unitCode/roomCode filters after scope with
Link, the six core U-1205 bed assets, detail 404 out of scope. Repair history
and report repairs: order, cost in centavos (250.50 reads 25050, zero cost),
repaired time in UTC or null. Condition records: an inspection-linked move-in
baseline with an evidence ref and an ad-hoc vacant-space note, the three care
filters after scope. Damage reports: every linked code, verification fields,
attachment refs, filters after scope, the tenant reading only its own
submission and another tenant seeing none. A grant revoked mid-session takes
effect on the next read. Not covered: inspection, maintenance, recurring and
verified-charge reads (CareQuery filter and VerifiedCharge field gaps; see
app/README.md), report context, evidence objects, every Upkeep write, and UAT.
No review, approval or gate is recorded by this evidence.

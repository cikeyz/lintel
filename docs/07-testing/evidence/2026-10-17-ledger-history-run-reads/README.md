# Ledger History and Billing Run Read Evidence - 2026-10-17

Branch feat/ck-ledger-history-run-reads, merged with main abd446c before
capture. Executor: Debian 13 aarch64 (2 CPUs shared with other work), Node 22,
PostgreSQL 16.15 from the PGDG apt repository on 127.0.0.1:5432; the suite
clones a local migrated core1205 template and runs in four file batches
because of the shared CPUs. Values are synthetic. No secret, cookie, token or
connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [red-before.txt](red-before.txt) | The new suite against main's app/rent/billing-routes.ts (routes unmounted): 4 failed of 4 |
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose in four batches: 17 files, 108 cases pass, including TC-FR-003-APP-07 and TC-FR-006-APP-02..04 |
| [mutation-controls.txt](mutation-controls.txt) | Four controls, each failing at least one new case: UTC instead of Asia/Manila dates, an exclusive to bound, run list without the posted filter, and occupancy history inner-joined to tenancy |

## Coverage and limits

ADR0020 D3: the run list holds posted cycles only (the core CYC-2026-09),
status=open yields an empty page, run detail is 200 for a posted cycle and
the same 404 for an open or unknown cycle, scope hides other properties' runs.
ADR0020 D2: occupancy rows at 15:59Z and 16:30Z on 31 March fall on 31 March
and 1 April in Manila; both bounds inclusive; restrict/clear rows without a
tenancy are listed with the public snapshot only (no private ids); tenancyId
and propertyCode narrow after scope; payment rows at 15:59:59Z and 16:00:00Z
on 1 May fall on 1 and 2 May in Manila; from after to is 400 naming to;
unknown and out-of-scope tenancyId are the same 404; malformed dates 400;
tenant 403; 401 without a session. Not covered: billing history (served with
the statement reads) and UAT. No review, approval or gate is recorded by this
evidence.

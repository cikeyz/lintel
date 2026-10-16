# Ledger Billing Read Evidence - 2026-10-17

Branch feat/ck-ledger-billing-reads from main 7b8ba3f. Executor: Debian 13
aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt repository on
127.0.0.1:5432; the suite clones a local migrated core1205 template. Values
are synthetic. No secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 9 files, 68 cases pass (and pass again under three shuffled file/case orders, after the first CI run exposed an order-dependent assertion), including TC-FR-002-APP-11, TC-FR-003-APP-01..03, TC-FR-004-APP-01..02 and TC-FR-005-APP-01 |
| [mutation-controls.txt](mutation-controls.txt) | Replacing every staff predicate in billing-routes.ts with TRUE fails all 7 billing cases; returning fixed_pct without the x100 basis-point conversion fails TC-FR-005-APP-01 |

## Coverage and limits

Rates: pinned room/unit/bed legs, rent in centavos (3250.75 reads 325075, the
golden bed rate 400000), active flag, propertyCode filter after scope, detail
404 out of scope. Rules: scope, method, unit, utility type, stored params.
Cycles: the golden posted CYC-2026-09 with its dates, status and propertyCode
filters. Charges: the five golden September charges in centavos with unit and
room targets, a synthetic individual target, billingCycleId resolved under
scope. Allocations: the golden common electricity split 6 x 50000 = 300000,
the master AC split 4 x 60000, and a synthetic fixed allocation with
fixedAmountCentavos 41446 and fixedPctBasisPoints 6050. Payments: bill number,
reference, centavos, paid time in UTC, billId and tenancyId filters resolved
under scope. A grant revoked mid-session empties every list on the next read.
Not covered: billing run reads (run/cycle distinction not documented; see
app/README.md gaps), statements and bills, every billing write, and UAT. No
review, approval or gate is recorded by this evidence.

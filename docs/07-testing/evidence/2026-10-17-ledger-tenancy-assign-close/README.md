# Ledger Tenancy Assign and Close Evidence - 2026-10-17

Branch feat/ck-ledger-tenancy-create-close from main 5fab2bf, merged with main
6a68726 before capture (later main merges are checked by CI on the PR head).
Executor: Debian 13 aarch64, Node 22, PostgreSQL 16.15 from the PGDG apt
repository on a local port; the suite clones a local migrated core1205
template. Values are synthetic. No secret, cookie, token or connection string
is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 20 files, 127 cases pass (three shards, totals summed by script), including TC-FR-002-APP-15..18 and TC-FR-007-APP-01..02 |
| [failing-on-main.txt](failing-on-main.txt) | The six new cases against main's app (the two routes unmounted): all six fail with 404 |
| [mutation-controls.txt](mutation-controls.txt) | Dropping the SR-33 tenant predicate fails TC-FR-002-APP-16 (an out-of-scope tenant reaches the guard); disabling the guard mapping fails TC-FR-002-APP-17 and the race (500 instead of 409); disabling the ALREADY_ENDED check fails TC-FR-007-APP-01 (a second close answers 200); disabling the cycle-property check fails TC-FR-007-APP-02 (the trigger surfaces as 500); removing lintel.actor_id fails both audit-attribution assertions |

## Coverage and limits

Assign: landlord on a granted bed, 201 MutationResult, the stay row (status,
half-open stay, deposit NUMERIC, expected move-out), the assign history
snapshot, the pending INSP-IN inspection, the trigger ASSIGN audit row
attributed to the landlord and the TENANCY_CREATE row, the GET read back,
replay 200 DUPLICATE_IGNORED and KEY_REUSE with zero new history, inspection or
bill rows. Tenant, rate and space out of scope 404 (the same body for hidden
and unknown), a duplicate code behind an out-of-scope ref still 404, a rate of
another space and an inactive rate 400 on rateCode, duplicate tenancyCode 409
naming the field without the other property, tenant role 403, invalid date,
currency and missing key 400. Guards: full room CAPACITY_EXCEEDED, same bed
and same tenant OVERLAP_REJECTED, restricted room SPACE_RESTRICTED (the
fixture sets the restriction triple with triggers off because the Upkeep
restriction route is not on this branch), a unit with no rooms
CAPACITY_EXCEEDED, each with zero partial rows. A two-actor last-slot race
commits one stay and one INSP-IN row. Close: 200 CLOSED, ended stay with the
moveOut bound and closed_at, move_out history, pending INSP-OUT, the
FINAL-<cycle>-<tenancy> header with issue and due dates, regular bills
untouched, MOVE_OUT audit attributed to the caller, replay zero-write, second
close 409 ALREADY_ENDED, a new stay on the same bed from the moveOut day. Close
errors: out-of-scope tenancy and cycle 404, cycle of another property 400,
moveOut on the move-in day 400, tenant 403, strict body. Not covered: transfer
(not built; history-event ruling needed), the 30/min tenancy bucket (not
built) and UAT. No review, approval or gate is recorded by this evidence.

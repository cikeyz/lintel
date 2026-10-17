# Upkeep Inspection, Verified-Charge and Maintenance Read Evidence - 2026-10-17

Branch feat/ck-upkeep-inspection-maintenance-reads from main dfc8e3d, merged
with main 78693d5 before capture (later main merges are checked by CI on the PR head). Executor: Debian 13 aarch64,
Node 22, PostgreSQL 16.15 from the PGDG apt repository on a local port; the
suite clones a local migrated core1205 template. Values are synthetic. No
secret, cookie, token or connection string is recorded.

## Files

| File | Command and observation |
|---|---|
| [app-tests.txt](app-tests.txt) | Strict tsc exit 0; Vitest verbose: 25 files, 157 cases pass (four shards, totals summed by script), including TC-FR-012-APP-21..22, TC-FR-013-APP-21, TC-FR-014-APP-21..22 and TC-FR-018-APP-21..22 |
| [failing-on-main.txt](failing-on-main.txt) | The seven new cases against main's app (the six routes unmounted): all seven fail |
| [mutation-controls.txt](mutation-controls.txt) | Nine controls, each failing its case: inspection detail scope dropped, assetCode matching the tenancy instead of the inspection, reportCodes always empty, verified-charge scope dropped, overdue ignoring status, overdue including the due day, maintenance scope dropped, recurring threshold 2, recurring window removed |

## Coverage and limits

Fixtures run through the superuser pool with every trigger active: four
synthetic stays with performed move-in baselines are closed into a cycle (the
triggers write INSP-OUT and the FINAL header), three get a performed move-out,
a verified tenant-caused report and a verified charge (one with report_id
null), which lintel_post_verified_charge posts to the final bill. Inspections:
the landlord sees only granted inspections in creation order; propertyCode,
tenancyCode and assetCode (through a condition record on the inspection)
narrow the page; detail fields and nulls match the contract; out-of-scope and
unknown codes are the same 404; tenant 403; unknown query keys and malformed
codes 400. Verified charge: every field of the D8 shape, reportCodes with the
stored report or empty, billNumber FINAL-<cycle>-<tenancy>, state billed; no
charge, a move-in inspection, another property's inspection and an unknown
code are the same 404; admin reaches the other property. Maintenance: one
schedule per property with isActive, tasks ordered by due date with
scheduleCode null for an unscheduled task, overdue true only for a pending
task due before today (a pending task due today and a done task are false),
recomputed when the data changes, assetCode and propertyCode filters,
tenancyCode 400 on all three MaintenanceQuery routes, tenant 403, Link and
X-Total-Count carry the filters. Recurring: two flags (3 reports each within
six months), no flag for a pair with two reports in the window plus one older
than seven months until a third in-window report is added, another property's
flag hidden from the landlord and shown to admin, asOf at the read time and
windowStart six months earlier. Not covered: the write routes (inspection
create/complete, schedule and task writes, verified-charge post), a ready
charge with a null billNumber (the posting trigger makes it unreachable) and
UAT. No review, approval or gate is recorded by this evidence.

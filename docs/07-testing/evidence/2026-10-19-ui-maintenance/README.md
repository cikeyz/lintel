# Staff maintenance screens (tasks, Complete, schedules, Generate task) - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container). Branch feat/web-maintenance from main 1ae403d. No contract,
schema or app/ change: every screen uses the ADR0028 routes merged in #83 and
#84 (contracts/routes.json, app/care/maintenance-write-routes.ts).

## What was built (web/)

| Screen | Route | API |
|---|---|---|
| Maintenance tasks, Complete on a pending task | /maintenance | GET /v1/maintenance-tasks (propertyCode, assetCode), GET /v1/maintenance-schedules, POST /v1/maintenance-tasks/{taskCode}/complete |
| Maintenance schedules, New schedule, Edit, Generate task | /maintenance/schedules | GET /v1/maintenance-schedules, GET /v1/maintenance-tasks, GET /v1/properties/{id}/units, GET /v1/assets?unitCode, POST /v1/maintenance-schedules, PATCH /v1/maintenance-schedules/{scheduleCode}, POST /v1/maintenance-schedules/{scheduleCode}/generate |
| Dashboard (changed) | /dashboard | each pending task links to /maintenance?propertyCode=..&assetCode=.. |

Code: web/src/pages/Maintenance.tsx, web/src/components/MaintenanceDialogs.tsx,
web/src/api/maintenance.ts (hooks, the CSRF re-read, the refetch after a
write), web/src/lib/maintenance.ts (refusal copy, patch builder, input checks,
the ADR0028 D8 wording), routes in web/src/App.tsx, navigation in
web/src/shell/nav.ts. Admin and landlord only; a tenant gets no link, the
route answers "Not available" and no control renders (role-visibility.md).
API gaps are in web/README.md under Gaps.

Why Complete is not on the dashboard: the dashboard already has its one
filled action (the pending inspection). A second write there would compete
with it and split the complete confirmation, its refusals and the refetch
across two screens, so the dashboard links each pending task to the task list
for its asset, and Complete lives on that list only.

## Tests

| File | What it shows |
|---|---|
| [web-tests.txt](web-tests.txt) | Vitest: 21 files, 148 cases pass, including TC-FR-014-WEB-01..08 (web/tests/maintenance.test.tsx, maintenance-guard.test.tsx, nav.test.ts) |
| [typecheck.txt](typecheck.txt) | Strict tsc --noEmit for web/ |
| [contract-check.txt](contract-check.txt) | web contract:check: schema.d.ts in sync with contracts/openapi.yaml |
| [a11y.txt](a11y.txt) | web/e2e/a11y.mjs on the four seeds: 71 axe scans (18 of them the maintenance screens and dialogs) and 7 keyboard checks (one new: the Edit schedule dialog traps focus and returns it), 0 serious or critical violations, 0 failed checks |

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs, `LINTEL_ONLY='^maint-'`)
against vite preview with /v1 proxied to the real API on PostgreSQL 16: the
four seeds plus web/e2e/seed-accounts.ts and web/e2e/seed-maintenance.ts
(SCHED-UI-AC-1205 and the hand-made TASK-UI-ADHOC-01 through
POST /v1/maintenance-schedules and POST /v1/maintenance-tasks), on disposable
databases. SCHED-EXTRA-01 and TASK-EXTRA-01 come from 002_extra_demo. The
write states go through the screens in the order listed in screens.mjs; the
two stale refusals open a second page that writes first (generate 409: the
other page generates the date; generate 422: the other page deactivates the
schedule; complete 422: the other page completes the task). Staff sections
move into the account menu below 768px, so every staff screen was also shot at
375.

Rounds: round 1 shot the read-only states and dialogs (before/); round 2
added every write state and found two more issues (before/*-round2.png);
round 3 is the final run on a fresh database (after/, 46 shots, no horizontal
overflow and no clipped control in [screens-probe.json](screens-probe.json)).
The only browser console errors are the 409 and 422 responses of the four
refusal states, which Chromium logs for any 4xx.

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 or above with no Critical and no High. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | First scored | Final |
|---|---|---|---|
| Maintenance tasks, pending (landlord) | 1280, 1024, 375 | 95.5 | 98.5 |
| Maintenance tasks, admin and all statuses | 1280 | 98.5 | 100 |
| Maintenance tasks, filtered empty | 1280 | 100 | 100 |
| Maintenance tasks, done view | 1280, 1024, 375 | not shot | 100 |
| Maintenance schedules (landlord) | 1280, 1024, 375 | 93 | 100 |
| Maintenance schedules after the writes (an inactive row) | 1280, 1024, 375 | 98.5 | 100 |
| Dashboard (changed: task links) | 1280, 1024, 375 | 98.5 | 100 |
| Complete task dialog | 1280, 1024, 375 | 96 | 100 |
| Complete submitted, toast | 1280 | not shot | 100 |
| Complete refused, already done (422, second page completed first) | 1280 | not shot | 100 |
| New schedule dialog | 1280, 1024, 375 | 98.5 | 98.5 |
| New schedule refused in the page (empty) | 1280, 375 | 100 | 100 |
| New schedule, taken code (409 on scheduleCode) | 1280 | not shot | 100 |
| New schedule created, toast | 1280 | not shot | 100 |
| Edit schedule dialog (save off until a change) | 1280, 1024, 375 | 98.5 | 98.5 |
| Edit schedule with a change | 1280 | not shot | 100 |
| Generate task dialog | 1280, 1024, 375 | 100 | 100 |
| Generate refused, a task for the date exists (409, second page generated first) | 1280 | 98.5 | 100 |
| Generate refused, schedule inactive (422, second page deactivated it) | 1280 | not shot | 100 |
| Generate task done, toast | 1280 | not shot | 100 |
| Tenant on /maintenance and /maintenance/schedules (not available) | 1280, 1024, 375 | 100 | 100 |

### Findings

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Maintenance tasks, pending (landlord) | first | Medium | Ad-hoc task showed Schedule 'None', which reads as missing data |
| Maintenance tasks, pending (landlord) | first | Medium | At 375 a 24px gap sat above Apply filters (the desktop label offset applied to the wrapped row) |
| Maintenance tasks, pending (landlord) | first | Medium | No filled primary on the screen; the row actions are secondary |
| Maintenance tasks, pending (landlord) | final | Medium | No filled primary on the screen (accepted: Complete is a per-row action, so each stays secondary; the overdue word is the focal point) |
| Maintenance tasks, admin and all statuses | first | Medium | Same 'None' schedule wording |
| Maintenance schedules (landlord) | first | High | Generate task offered on SCHED-EXTRA-01 whose next due date already has TASK-EXTRA-01: a certain 409 (fake affordance) |
| Maintenance schedules (landlord) | first | Medium | At 375 the row actions were right-aligned while the task list's are left-aligned |
| Maintenance schedules (landlord) | first | Medium | At 375 the same gap above Apply filters |
| Maintenance schedules after the writes (an inactive row) | first | Medium | Round 2: Edit moved left or right with the row's other action, so the Edit column was ragged on the inactive row |
| Dashboard (changed: task links) | first | Medium | Every task code linked to the same unfiltered list |
| Complete task dialog | first | High | The schedule effect was a conditional sentence ('If this is the task due on or after ...') instead of the dates that will change |
| New schedule dialog | first | Medium | The date input shows the browser's mm/dd/yyyy with no echo in the app's date format |
| New schedule dialog | final | Medium | The browser's date input still shows its locale format before a date is chosen (accepted: the chosen day is repeated under the field as 1 Dec 2026) |
| Edit schedule dialog (save off until a change) | first | Medium | Same date input format with no echo |
| Edit schedule dialog (save off until a change) | final | Medium | Same browser date input format before a change (accepted, echo under the field) |
| Generate refused, a task for the date exists (409, second page generated first) | first | Medium | Round 2: the 'Adds one pending task' explanation stayed under the refusal and contradicted it |

Fixes between rounds: ad-hoc tasks say "Ad hoc"; the filter button row loses
the label offset when it wraps; schedule row actions keep Edit last and align
left on a phone; a schedule whose next due date already has a task links to
it ("Task made for this date") instead of offering Generate task; the
complete dialog names the dates the schedule moves between (ADR0028 D8, from
the schedule list); the date fields repeat the chosen day in the app's format;
a refused dialog hides its explanation; dashboard task links narrow the list
to the task's asset.

No review, approval or sign-off is recorded by this evidence.

# ADR0031 edit, cancel and reopen maintenance tasks: web critique

Web evidence for FR-014 (ADR0031 D15, contract 1.11.0 routes as built; no
contract, schema or app change in this PR). The decision, contract and app
evidence is in [2026-10-20-maintenance-task-edit](../2026-10-20-maintenance-task-edit/).

## Web: the task corrections on /maintenance

| Screen | Route | API |
|---|---|---|
| Task list: a pending row offers Complete, Edit due date and Cancel task; a done or cancelled row offers Reopen; Show gains Cancelled; a cancelled task shows its reason under its code | /maintenance | GET /v1/maintenance-tasks |
| Edit due date dialog (Save due date stays off until the date changes; says the schedule keeps its next due date) | /maintenance | PATCH /v1/maintenance-tasks/{taskCode} with dueDate only |
| Cancel task dialog (reason required, blank refused in the page) | /maintenance | POST /v1/maintenance-tasks/{taskCode}/cancel |
| Reopen dialog (reason required) | /maintenance?show=done, ?show=cancelled | POST /v1/maintenance-tasks/{taskCode}/reopen |

Code: web/src/pages/Maintenance.tsx, web/src/components/MaintenanceDialogs.tsx,
web/src/lib/maintenance.ts, web/src/api/maintenance.ts. Tests:
web/tests/maintenance-task-edit.test.tsx (TC-FR-014-WEB-09 to -12). Gaps are
listed in web/README.md.

## Critique loop

Headless Chromium 155 (Debian package; playwright-core, web/e2e/screens.mjs,
`LINTEL_ONLY='^mx-'`, then `'^maint-'` on a second fresh database) against
vite preview (port 4175) and the real API (port 3485) on a disposable
PostgreSQL 16.15 database migrated to 021 and loaded with seeds 001 to 004,
web/e2e/seed-accounts.ts and web/e2e/seed-maintenance.ts.

- after/ is round 7, on 52c8461: the round 5 fix (c7203a0) merged with main
  df573f6. All 36 mx- shots, plus the 14 maint- shots of the task page and the
  complete flow, which this PR also changes. The other 32 maint- shots
  (schedules, dashboard, tenant) were taken and checked in the same run and
  are not committed; nothing in them changed. No horizontal overflow and no
  clipped control in any of the 82 shots; the only console errors are the
  409 and 422 answers the refusal shots provoke on purpose
  ([screens-probe.json](screens-probe.json)).
- before/ holds the shots behind the round 2 to 5 fix commits. They were
  taken again on 2026-10-21 from those commits (94eb4fe, 4fa19de, 7691f87,
  394c54e) with the same recipe, because the first copies were lost with the
  working directory; each one shows the finding recorded for it. The round 2
  cancel dialog shot could not be taken again: the 94eb4fe run stops at the
  scheduled edit dialog, before the cancel dialog, so that finding has no
  before/ shot.

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Pass rule: every
screen at least 90 with no Critical. Every screen ends at 98.5 or 100 with no
Critical and no High. Scores and findings are in [scores.json](scores.json).

| Screen | Widths | Before | Final |
|---|---|---|---|
| Task list, pending (landlord) | 1280, 1024, 375 | 96 (round 2) | 100 |
| Edit due date dialog, ad hoc task | 1280, 1024, 375 | | 98.5 |
| Edit due date dialog, scheduled task | 1280 | | 98.5 |
| Edit due date refused, date taken (409) | 1280 | | 98.5 |
| Due date changed, toast | 1280 | | 100 |
| Cancel task dialog | 1280, 1024, 375 | 98.5 (round 2) | 100 |
| Cancel task refused in the page (blank reason) | 1280, 375 | | 100 |
| Task cancelled, toast | 1280 | | 100 |
| Cancel refused, already cancelled (422) | 1280 | | 98.5 |
| Cancelled view, empty | 1280 | | 100 |
| Cancelled view with reasons | 1280, 1024, 375 | | 100 |
| Done view | 1280, 1024, 375 | | 100 |
| Reopen dialog | 1280, 1024, 375 | | 100 |
| Task reopened, toast over the empty Done view | 1280 | 94.5 (round 3) | 100 |
| Reopen refused, already pending (422) | 1280 | | 98.5 |
| Complete refused, task cancelled (422) | 1280 | | 98.5 |
| Complete submitted, toast | 1280 | | 100 |
| Generate task submitted, toast | 1280 | | 100 |
| All statuses after the writes | 1280, 1024, 375 | 92 (round 3, Critical), 92 (round 4), 98.5 (round 5) | 100 |
| All statuses, admin | 1280 | | 100 |
| Tenant on /maintenance (not available) | 375 | | 100 |

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Task list, pending | 2 | High | At 1024 the task codes wrapped inside words (TASK-E / XTRA-0 / 1) |
| Cancel task dialog | 2 | Medium | The due date in the dialog line broke across lines (29 Sept / 2026) |
| Task reopened | 3 | High | The empty Done view used the no-tasks-at-all copy (create a schedule, Go to schedules) although three tasks exist |
| Task reopened | 3 | Medium | The toast broke the due date across lines |
| All statuses | 3 | Critical | At 1024 the row actions ran out of the table panel: Edit due date and Cancel task were cut off and the Reopen actions of the cancelled rows could not be seen |
| All statuses | 4 | High | At 1024 the Task column was squeezed to one word per line, so rows grew to about 200px |
| All statuses | 4 | High | At 1024 Cancel task and Reopen sat flush on the panel edge with no cell padding |
| All statuses | 5 | Medium | At 1024 the schedule line under the task code broke inside the code (Schedule SCHED- / EXTRA-01) |
| Edit due date dialogs | final | Medium | The browser's date input shows its own mm/dd/yyyy before a change (accepted: the chosen day is repeated under the field in the app's format, as in 2026-10-19-ui-maintenance) |
| The three 422 refusals | final | Medium | The refusal repeats the server's reason under a headline that already says it (accepted: the shared ProblemNotice does this on every refusal; not changed here) |

Fixes between rounds: task codes break only after their hyphens (`<wbr>`),
dates and row actions stay on one line, the cancel reason is capped at 240px,
the Done and Cancelled views have their own empty states, and below 1280 the
schedule moves under the task code on one no-wrap line (c7203a0), so the three
row actions fit at 1024.

Round 7 checks of the two round 5 items at 1024
(after/mx-tasks-all-after-1024.png): "Schedule SCHED-EXTRA-01" and "Schedule
SCHED-UI-AC-1205" each sit on one line under the task code, and every row
action (Complete, Edit due date, Cancel task, Reopen) is inside the panel with
cell padding.

### maint- screens on the same head

The maint- screens of [2026-10-19-ui-maintenance](../2026-10-19-ui-maintenance/)
were shot again on 52c8461 because this PR changes the task page and the
shared maintenance dialogs. Scored on this round only (scores.json,
`regression`): the task list, admin, filtered-empty, complete dialog and
toast, schedules, generate dialog and toast, dashboard block and tenant
screens 100; the complete and generate refusals 98.5 (server reason repeated,
accepted); the new and edit schedule dialogs 98.5 (browser date format,
accepted).

At 375 (not a required width for staff screens) a pending task's Cancel task
action wraps under Complete and Edit due date in the phone list; nothing is
cut off.

No review, approval or sign-off is recorded by this evidence.

# Dashboard billing figures (web) - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container). Branch feat/ck-dashboard-billing-web from the app PR branch
(273085a), with feat/ck-dashboard-billing-app (c7034cf, which merges the
contract 1.10.0 branch) merged in. No contract, schema or app/ change in this
branch: the screen uses ADR0030 as published in contract 1.10.0 and filled by
the app's dashboard read.

## What was built (web/)

| Screen | Route | API |
|---|---|---|
| Dashboard header sentence: the money still owed and on how many bills, or "Nothing is owed on this property's bills." | /dashboard | GET /v1/dashboard/summary (billing.outstandingCentavos, billing.outstandingBills) |
| Waiting on you: the overdue bills lead, with the amount unpaid and a secondary "Go to overdue bills" link to /bills?status=overdue (no link when nothing is overdue); the inspection keeps the one filled action | /dashboard | GET /v1/dashboard/summary (billing.overdueBills, billing.overdueCentavos) |
| Latest billing run: cycle with its period (the day before the exclusive periodEnd), due date, bills, billed and collected, and an "All bills" link; one block below 768px; "No billing cycle is posted yet" when latestCycle is null | /dashboard | GET /v1/dashboard/summary (billing.latestCycle) |
| Tenant: the dashboard stays "Not available"; no property-wide money is shown | /dashboard | none |

Code: web/src/pages/Dashboard.tsx. Every amount shown is the server's; the
page adds and subtracts nothing. Role rules are in
docs/04-ui/role-visibility.md; page-map.md and flow-specs.md name the
figures. Gaps (no propertyCode filter on GET /v1/bills, so the overdue link
opens the caller's whole overdue list; a partly paid past-due bill reads
partial) are in web/README.md and the ADR0030 open items.

## Tests

| File | What it shows |
|---|---|
| [web-tests.txt](web-tests.txt) | Vitest on the merged branch: 22 files, 169 tests pass, including the three new cases of TC-FR-016-WEB-03 in web/tests/dashboard.test.tsx (the owed sentence from the server figures with the exclusive period end; the overdue bills with their amount and link, the latest run table and one filled action; nothing overdue and no posted cycle says so and links nowhere); then the production build |
| [typecheck.txt](typecheck.txt) | Strict tsc --noEmit for web/ |
| [contract-check.txt](contract-check.txt) | web contract:check: schema.d.ts in sync with contracts/openapi.yaml 1.10.0 |
| [a11y.txt](a11y.txt) | web/e2e/a11y.mjs (the local CI a11y job): 86 axe scans and 9 keyboard checks, 0 violations of any impact, 0 failed checks; 4 scans (the dashboard with its billing figures as landlord at 1280, 1024 and 375 and as admin at 1280) and the keyboard check of the overdue bills link (reached by Tab with a visible ring, Enter opens /bills?status=overdue) are new |

## Critique loop

Headless Chromium (playwright-core, web/e2e/screens.mjs) against vite preview
(port 4291) and the real API (port 3591) on a disposable PostgreSQL 16
database, in two set-ups:

- the four seeds, then web/e2e/seed-accounts.ts, seed-move-in.ts and
  seed-inspections.ts --reports-only (the a11y job's database),
  `LINTEL_ONLY='^dash-'`: PROP-001 with six overdue bills, as landlord, admin
  and tenant;
- the demo seed (app/demo/seed-demo.ts), `LINTEL_ONLY='^demo-'` with
  `LINTEL_ACCOUNTS` naming demo.admin, demo.landlord and demo.tenant01:
  PROP-DEMO-SMP (PHP 10,698.09 owed on 2 bills, PHP 7,469.00 overdue on 1,
  CYC-SMP-2026-09 with 9 bills, PHP 58,085.05 billed and PHP 47,386.96
  collected) and PROP-DEMO-KTP (nothing owed).

Rounds: before (before/) is main's dashboard (no billing figure) on the API
of this stack; round 1 is the first build of the figures
(before/demo-dash-owed-*-round1.png); the final run is after/ (14 shots, no
horizontal overflow, no clipped control and no browser console error in
[screens-probe.json](screens-probe.json)).

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium). Every screen ends at
98.5 or above with no Critical and no High. Scores and findings are also in
[scores.json](scores.json).

| Screen | Widths | Before | Round 1 | Final |
|---|---|---|---|---|
| Dashboard, demo seed PROP-DEMO-SMP (money owed, one overdue bill), landlord | 1280, 1024, 375 | 96 | 97 | 98.5 |
| Dashboard, demo seed PROP-DEMO-KTP (nothing owed, nothing overdue), landlord | 1280, 1024, 375 | 96 | 100 | 100 |
| Dashboard, demo seed, admin (first property) | 1280, 1024 | 96 | 98.5 | 100 |
| Dashboard, four seeds PROP-001 (six overdue bills, two inspections), landlord | 1280, 1024, 375 | 96 | 98.5 | 100 |
| Dashboard, four seeds, admin | 1280, 1024 | 96 | 98.5 | 100 |
| Dashboard, tenant (not available) | 375 | 100 | 100 | 100 |

### Findings

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Every staff dashboard | before | High | The staff start page showed no money at all: nothing said what is owed or overdue, though design-language.md names "what is owed" as part of every staff screen's job |
| Staff dashboards with an overdue bill | round 1 | Medium | At 1024 the overdue line ("PHP 7,469.00 unpaid past the due date") wrapped to two lines in the four-column panel |
| Dashboard, demo seed PROP-DEMO-SMP | round 1, final | Medium | At 375 the property picker wraps the long demo property name to two lines (the shared Select, unchanged by this PR; accepted) |

Fix between round 1 and the final run: the overdue line reads "PHP X unpaid"
(the label above it already says overdue), so it stays on one line at 1024
and 1280.

Checked against the banned list: no stat banner row (one sentence, three
counts with actions, then tables), no icon cards, no gradient or new color
(the amber ink is the palette's overdue word color), one filled primary (the
inspection), money in PHP with tabular figures, no em dash or middle-dot meta
string, no new monospace label, no motion added, no sm: class.

The scores are Hark's own critique against docs/04-ui/design-language.md. No
review, approval or sign-off is recorded by this evidence.

## Amendment: past-due bills

ADR0030's amendment (past-due bills) changes what the dashboard counts: every
bill with a balance above zero and a due date before today's Asia/Manila
date, partly paid bills included, and the dashboard link opens
/bills?pastDue=true&propertyCode=... on a new "Past due" tab. The critique
loop ran again on both set-ups above, with the two Past due list shots added
(`dash-bills-past-due` on PROP-001 and `demo-bills-past-due` on
PROP-DEMO-SMP), at 1280, 1024 and 375.

The first screenshot run of the amendment exited 1: PostgreSQL 16 was not
running on 127.0.0.1:5432 (ECONNREFUSED from seed-accounts.ts, then a 500 on
sign-in and a waitForURL timeout in screens.mjs). Started again, both runs
exit 0.

- amendment/before/: the first build of the amendment (web at edee04f), 20
  shots.
- amendment/after/: after the fixes below, 20 shots, no horizontal overflow,
  no clipped control and no browser console error in
  [amendment/screens-probe-demo.json](amendment/screens-probe-demo.json) and
  [amendment/screens-probe-ui.json](amendment/screens-probe-ui.json).

Demo seed PROP-DEMO-SMP now reads 2 past-due bills, PHP 10,698.09 still owed
(BILL-2026-09-TEN-DEMO-02, partly paid, still "Partly paid" on the list, and
BILL-2026-09-TEN-DEMO-07, overdue); the latest run is unchanged.

| Screen | Widths | Amendment before | Amendment after |
|---|---|---|---|
| Bills, Past due, demo seed PROP-DEMO-SMP, landlord | 1280, 1024 | 94.5 | 100 |
| Bills, Past due, demo seed PROP-DEMO-SMP, landlord | 375 | 86.5 | 98.5 |
| Bills, Past due, four seeds PROP-001, landlord | 1280, 1024 | 94.5 | 100 |
| Bills, Past due, four seeds PROP-001, landlord | 375 | 86.5 | 98.5 |
| Dashboard, demo seed PROP-DEMO-SMP (2 past-due bills), landlord | 1280, 1024 | 96 | 100 |
| Dashboard, demo seed PROP-DEMO-SMP (2 past-due bills), landlord | 375 | 94.5 | 98.5 |
| Dashboard, demo seed PROP-DEMO-KTP (nothing owed), landlord | 1280, 1024, 375 | 100 | 100 |
| Dashboard, demo seed, admin | 1280, 1024 | 96 | 100 |
| Dashboard, four seeds PROP-001, landlord | 1280, 1024, 375 | 96 | 100 |
| Dashboard, four seeds, admin | 1280, 1024 | 96 | 100 |
| Dashboard, tenant (not available) | 375 | 100 | 100 |

### Amendment findings

| Screen | Round | Severity | Finding |
|---|---|---|---|
| Bills, Past due, 375 | before | Critical | The six tabs did not fit: "Past due" and "Partly paid" wrapped to two lines, the active underline struck through "due", and "Paid" ran off the right edge of the page |
| Staff dashboards and the Past due list | before | High | The dashboard said "overdue bills" and "Go to overdue bills" but opened the "Past due" tab, next to an "Overdue" tab that holds fewer bills (1 of 2 on PROP-DEMO-SMP): the same word named two different sets |
| Bills, Past due | before | Medium | The summary named the property by its code ("at PROP-DEMO-SMP") where the dashboard names it ("Halimbawa Residences Sampaloc (demo)") |
| Bills, Past due, 375 | after | Medium | The tab row scrolls sideways; "Paid" starts past the right edge with no other cue (accepted: it is reachable by arrow keys and by swipe, and no label wraps or clips) |
| Dashboard, demo seed PROP-DEMO-SMP, 375 | before, after | Medium | The property picker wraps the long demo name to two lines (the shared Select, unchanged; accepted as before) |

Fixes:

- Tabs (web/src/components/ui/Tabs.tsx): tab labels never wrap
  (`whitespace-nowrap`, `shrink-0`), the row scrolls sideways when it is
  wider than the page (`overflow-x-auto`), and the gap is 16 below lg and 24
  from lg. This changes the shared tab list, so every tab row gains the same
  behaviour; the wider rows looked the same at 1280 and 1024.
- Dashboard copy: "past-due bill(s)" and "Go to past-due bills", the same
  words as the Past due tab and the list summary ("bills past their due
  date"); the API field stays overdueBills. web/tests/dashboard.test.tsx and
  web/e2e/a11y.mjs follow the new link name.
- Bills summary names the property (GET /v1/properties/{code}), with the
  code shown until it loads.

Checked again against the banned list: no new color, badge, icon or motion,
one filled primary per screen, money in PHP with tabular figures, no sm:
class. The scores are Hark's own critique; no review or sign-off is recorded.

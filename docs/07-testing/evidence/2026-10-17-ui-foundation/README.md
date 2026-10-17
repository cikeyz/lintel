# UI Foundation Evidence - 2026-10-17

Branch feat/ck-ui-foundation from main 41da5a5. Executor: Debian 13 aarch64,
Node 22, PostgreSQL 16.15 from the PGDG apt repository on a local port,
Chromium from Debian driven headless by playwright-core. The database was
migrated and seeded with 001_core1205, 002_extra_demo, 003_move_out and
004_transfer (core and care verification report zero mismatches). The API ran
from app/ unchanged (npm --prefix app start) and the SPA from the production
bundle (vite preview, /v1 proxied to the API so the browser sees one origin).
Three synthetic sign-in accounts were added by web/e2e/seed-accounts.ts
(admin, landlord granted PROP-001, tenant T-0003) because the seed accounts
carry non-login hashes. Values are synthetic. No secret, cookie, token,
password or connection string is recorded. The database clock date was
2026-10-17.

## Files

| File | Command and observation |
|---|---|
| [web-checks.txt](web-checks.txt) | `npm --prefix web run contract:check` (generated types equal a fresh openapi-typescript run on contracts/openapi.yaml) and `npm --prefix web run typecheck` (strict tsc, exit 0) |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 5 files, 27 cases pass (money and Manila dates, role navigation, component contract, contract-checked client, UI source guards) |
| [web-build.txt](web-build.txt) | Production build output |
| [scores.json](scores.json) | Critique scores per screen before and after, with every issue counted |
| [screens-probe.json](screens-probe.json) | Per screenshot: console errors, horizontal overflow and clipped nav or button text (none clipped, no overflow at any width) |
| [before/](before/) | Round 1 screenshots of the screens that changed |
| [after/](after/) | Round 2 screenshots of every screen at every captured width |

Command: `LINTEL_UI_PASSWORD=... node web/e2e/screens.mjs <out>` against the
running preview. The console errors in screens-probe.json are the browser's
own "Failed to load resource" lines for the expected 401 (GET /v1/auth/me
while signed out, wrong password) and 404 (unknown unit) answers.

## Critique loop

Each screen was scored 100 minus (8 x Critical + 4 x High + 1.5 x Medium)
against the banned list in the lintel-ui-quality rules, the AHD slop taxonomy
and the frontend-design guidance (docs/04-ui/design-language.md).

| Screen | Widths | Before | After |
|---|---|---|---|
| Sign in | 1280, 1024, 375 | 98.5 | 98.5 |
| Sign in, wrong password | 1280 | 98.5 | 100 |
| Properties | 1280, 1024 | 98.5 | 100 |
| Property and units | 1280, 1024 | 98.5 | 100 |
| Unit rooms and bed spaces | 1280, 1024 | 90 | 98.5 |
| Room occupancy | 1280, 1024 | 95.5 | 98.5 |
| Account (admin) | 1280, 1024 | 100 | 100 |
| Account (tenant) | 1280, 1024, 375 | 98.5 | 100 |
| Unknown unit (404) | 1280, 1024 | 94.5 | 100 |
| Staff page as tenant | 1280, 1024, 375 | 100 | 100 |

No Critical was found in either round. Fixed between rounds: the section
marker now follows a unit page (High, unit and 404 screens), the property name
replaces its code in the trail, the floating availability word left the unit
header, bed rows no longer repeat their kind, codes are regular weight, numeric
columns have fixed widths, the sign-in button stays enabled and names missing
fields, and account label and value pairs group at 375. Two Medium items are
kept on purpose and stated in scores.json.

## Coverage and limits

Screens read the real routes: POST /v1/auth/login, GET /v1/auth/me,
POST /v1/auth/logout, GET /v1/properties, GET /v1/properties/{id},
GET /v1/properties/{id}/units, GET /v1/units/{unitCode} and GET /v1/occupancy.
Every 2xx body is parsed with the contract Zod schema. The seed has no
restricted room or bed, so the restricted meter and badge appear only in the
component tests, not in a screenshot. Keyboard reachability rests on native
elements and Radix primitives plus a visible focus ring; no automated axe or
screen-reader run is recorded. NFR-USE-001 timing, NFR-COMP-001 browser
checks and UAT are not executed. No independent review is recorded.

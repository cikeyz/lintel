# UI Staff Inspections and Damage Charge Evidence - 2026-10-17

Branch feat/web-staff-inspections from main 1ecb898 (contract 1.6.0). Same
method as the [UI credit refund record](../2026-10-17-ui-credit-refund/README.md):
Debian 13 aarch64, Node 22, PostgreSQL 16.15 (PGDG apt) on a local port with
migrations 001 to 017 and the four seeds, app/ from this branch as the API, the
SPA production bundle under vite preview with /v1 proxied, headless Chromium
through playwright-core and the synthetic accounts from
web/e2e/seed-accounts.ts. Values are synthetic. No secret, cookie, token,
password or connection string is recorded.

## Fixture

The seeds charge INSP-OUT-TEN-1205-01 (003_move_out) and leave
INSP-OUT-TEN-1205-02 pending. No route performs an inspection yet, so
web/e2e/seed-inspections.ts prepares TEN-1205-02 on the disposable database
the way app/tests/verified-charge-write.test.ts builds its stays: one damaged
move-out condition record, the inspection performed, and three synthetic
reports of that inspection against the move-in baseline (REPORT-MOVEOUT-02A
verified tenant-caused, 02B verified normal wear, 02C still unverified). Every
guard and trigger stays active. The charge-submit and charge-stale shots each
write one charge through the real POST route, so each runs on a fresh copy of
the seeded database. charge-stale opens the dialog, records the charge from a
second page of the same staff account, then sends the first dialog: the API
answers 409 DUPLICATE_RESOURCE.

The browser console shows one 404 on every page of an uncharged move-out
inspection: GET /v1/inspections/{code}/verified-charge answers 404 when no
charge exists (ADR0020 D8), which the panel reads as "no charge yet" once the
inspection itself has resolved. The stale shots also log the 409. No other
console error, no horizontal page overflow and no clipped nav or button text
on the 37 final shots ([screens-probe.json](screens-probe.json)).

## What changed in web/

- Inspections in the staff beam (admin, landlord); the route sits under the
  staff role guard and the charge panel renders nothing for any other role.
- /inspections: GET /v1/inspections with the CareQuery filters (property,
  stay code, asset code) kept in the address, every page read in creation
  order like the other lists, a filtered and an unfiltered empty state.
- /inspections/:inspectionCode: the inspection with its condition records and
  the damage reports filed on it. CareQuery has no inspectionCode filter, so
  both are the stay's lists (tenancyCode) narrowed to the inspection in the
  page. A move-out inspection shows each asset's move-in record beside its
  move-out record (the stay's move-in inspection is read from
  GET /v1/inspections?tenancyCode).
- Damage charge panel on a move-out inspection: a recorded charge shows the
  amount, the linked report codes, the final bill (linked to the bill page),
  the evidence references and the verified time. Without one, Record damage
  charge opens a dialog that offers only the verified tenant-caused reports of
  this inspection and stay from the API, the amount in pesos (1 to
  10,000,000 centavos, the contract bound) and optional evidence references,
  and posts POST /v1/inspections/{inspectionCode}/verified-charge with CSRF
  and one Idempotency-Key per dialog. The button is not offered on a pending
  inspection or when no report is chargeable.
- Refusals (ADR0023 D9 order): 404, 400 on tenancyCode, amount or an
  evidence reference, 409 duplicate, 422 for each guard reason, each report
  code (marked on its checkbox) and the missing final bill. Each shows the
  server reason and how to fix it and keeps what was entered; a 409 refreshes
  the panel behind and offers the recorded charge instead of a retry.
- Shared components: Checkbox, TextArea, RowList (a table's rows on a
  phone), ProblemNotice takes a screen's own copy and fix, MenuItem marks the
  current section, dialogs scroll when taller than the viewport.
- Shell at 375: the staff sections move into the account menu (the beam keeps
  the current section); a tenant's single link stays in the beam.

## Files

| File | Observation |
|---|---|
| [web-checks.txt](web-checks.txt) | Contract type drift check in sync; strict tsc exit 0 |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 11 files, 66 cases pass, including TC-FR-012-WEB-01/02 and TC-FR-018-WEB-01..05 |
| [web-build.txt](web-build.txt) | Production build output |
| [app-tests.txt](app-tests.txt) | App suite on a clone of the core-seeded template: 31 files, 186 cases pass (unchanged) |
| [contract-tests.txt](contract-tests.txt) | Contract check passed; 30 contract regressions pass (unchanged) |
| [scores.json](scores.json) | Critique findings and scores per screen and width, round 1 and final |
| [screens-probe.json](screens-probe.json) | Final run: console errors, overflow and clipping per shot |
| [before/](before/) | Round 1 shots of the screens that changed |
| [after/](after/) | Final shots, plus properties, bills, statements and account regression shots of the shell |

Three mutations of the new code were each caught by the web suite: dropping
the verified condition from the chargeable filter (2 cases fail), rendering
the panel for any role (1 case fails), and a new Idempotency-Key per send
(1 case fails).

## Critique loop

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium).

| Screen | Widths | Round 1 | Final |
|---|---|---|---|
| Inspection list (all, filtered, empty, admin) | 1280, 1024, 375 | 100 / 100 / 88 | 100 / 100 / 98.5 |
| Move-in inspection | 1280, 1024, 375 | 98.5 / 98.5 / 86.5 | 100 |
| Move-out inspection, charge recorded (seed and new) | 1280, 1024, 375 | 97 / 91.5 / 82.5 | 98.5 |
| Move-out inspection, ready to charge | 1280, 1024, 375 | 97 / 93 / 82.5 | 100 |
| Record damage charge dialog, fields missing | 1280, 1024, 375 | 100 / 100 / 92 | 100 |
| Charge recorded (toast) | 1280 | 100 | 100 |
| 409 while the dialog was open | 1280, 375 | 92 / 84 | 100 / 98.5 |
| Tenant on an inspection address | 1280, 1024, 375 | 100 | 100 |

Round 1 Criticals and Highs, all fixed: at 375 the staff beam links ran under
the account email and the page scrolled sideways; at 1024 and 375 the reports
table clipped its Status column; after a 409 the filled Record damage charge
button was still offered though it could only fail; a dialog taller than the
viewport was cut off. Mediums fixed: raw lower-case condition states, the
panel repeating its own title, the bill number wrapping mid-code. Round 3
moved the 409 next step (View recorded charge) into the notice so it is
visible at 375 without scrolling.

Remaining Mediums: an evidence reference (EV- plus a UUID) still wraps
inside the charge column; the full inspection list is long on a phone; after
a 409 at 375 the kept form below the notice needs a scroll. Outside this
change, the existing bills table at 375 wraps bill codes mid-code (seen in the
shell regression shot after/bills-375.png); staff screens other than
inspections were never checked at 375 before.

No review, approval or gate is recorded by this evidence.

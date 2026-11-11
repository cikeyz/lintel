# Frontend resilience regression

Date: 2026-11-11. Base: `53a1eea` on `fix/web-overflow-stale-errorboundary`.
Node v24.22.0, Linux arm64; installed web dependencies from the existing lockfile.
No dependency, contract, schema, business-rule or backend changes.

## Changes and trace

- FR-003 / UC-03 / TC-FR-003-WEB-13: a successful payment invalidates cached
  stay credit, stay bills, filtered Stays, dashboard, credit refunds and tenant
  payments. The shared refreshBilling also replaces the refresh lists after
  adjustments, deposit entries, refund payouts and verified charges. It
  invalidates whole query families, including later bills affected by credit.
- FR-018 / UC-04 / TC-FR-018-WEB-06: final bill and report codes in the damage
  charge allow breaks after hyphens, preserve exact text and stay inside the
  page at the three measured widths. Maintenance reuses the same CodeText.
- NFR-USE-002 / TC-NFR-USE-002-WEB-02: real application routes with injected
  page-render exceptions show recovery actions without private exception
  text. Staff navigation survives a page error, navigation to Account clears
  it, and sign-in and print errors each have one main landmark.

## Commands and observed output

Captured text output removes ANSI color escapes and trailing whitespace.
Commands run from the repository root:

```sh
npm --prefix web test
npm --prefix web test -- tests/code-text.test.tsx tests/payment.test.tsx tests/route-error.test.tsx
npm --prefix web run typecheck
npm --prefix web run contract:check
npm --prefix web run build
python3 scripts/check_baseline.py
```

- [Full suite](web-tests.txt): 28 files, 218 tests pass, exit 0.
- [Focused regressions](targeted-green.txt): 3 files, 8 tests pass, exit 0.
- [Typecheck](typecheck.txt): tsc completes without diagnostics, exit 0.
- [Contract drift](contract.txt): `inSync: true`, exit 0.
- [Build](build.txt): 354 modules transformed, exit 0. Vite reports a main
  chunk above 700 kB; bundle splitting remains a follow-up.
- [Document/model consistency](baseline.txt): observed result in the JSON;
  this check does not execute database tests.

Tests precede production fixes. [Code red](code-red.txt) records failure on
`whitespace-nowrap`. [Payment red](payment-red.txt) records the unchanged
BillDetail implementation leaving a cached tenancy uninvalidated. The inherited
payment regression needs array-shaped refund/payment fixtures and a direct
cache assertion rather than a toast assertion shared with earlier tests.
[Route red](route-red.txt) records all three routes showing the default error
UI before adding error elements (the route array export only enables the test
harness). Each red run exits 1. The focused green run follows restoration of
all production fixes; the full suite also runs with all fixes present.

## Browser fixture

Start the SPA with `npm --prefix web run dev -- --port 5174`, then run:

```sh
CHROMIUM_PATH=/path/to/chrome node web/e2e/resilience.mjs docs/07-testing/evidence/2026-11-11-web-resilience http://127.0.0.1:5174
```

This run uses Chromium from the installed Playwright browser cache. All `/v1`
responses are synthetic fixtures intercepted in the browser, with no database.
The admin reads performed inspection `INSP-OUT-TEN-DEMO-04`, final bill
`FINAL-CYC-SMP-2026-09-TEN-DEMO-04`, and report
`DR-INSP-OUT-TEN-DEMO-04-CABINET-01`. The fixture is for layout only, not
reconciliation of inspection/report rows.

[Measurements](browser.json) record document width equal to viewport width at
375, 1024 and 1280; bill and report bounds stay inside the viewport, with seven
break opportunities per identifier. The script exits 0. Screenshots:
[375](inspection-375.png), [1024](inspection-1024.png),
[1280](inspection-1280.png). The 375 screenshot is visually inspected: both
identifiers wrap inside the damage-charge panel and keep their link/text.

Limitations: jsdom cache tests prove invalidation, not database reconciliation;
browser fixtures prove layout, not live authorization or persistence. No new
PostgreSQL, full accessibility scan, UAT or G1/G2 acceptance is claimed. Existing
schema, golden fixture and database evidence remain separate. No approval or
merge is recorded by this implementation run.

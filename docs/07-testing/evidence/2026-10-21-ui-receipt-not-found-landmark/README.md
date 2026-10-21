# Tenant receipt not-found state inside the main landmark - UI evidence

Date: 2026-10-21. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container), Debian Chromium. The local CI comment on the PR is the record of
the CI run.

## What changed

The print pages sit outside the app shell. Their paper view already had a
`<main id="main">`, but the refusal states did not: another tenant's bill
(server 404) and an unknown reference on the tenant's own bill rendered a bare
`<div>`, so axe reported the moderate rules landmark-one-main and region on the
scan tenant-receipt-other-bill at 375. Both states (and the statement print
refusal, which shares the same helper) now render inside one
`<main id="main">`, as every shell screen does. The look is unchanged.

## Accessibility scan

- Before: the local a11y job on the PR #116 head 1e6df35 (same screen code as
  main) reported 108 scans, 0 failing and two moderate findings,
  landmark-one-main and region, both on tenant-receipt-other-bill at 375
  (recorded in that PR's CI comment).
- After: [a11y-after.json](a11y-after.json), 108 scans, 0 violations of any
  impact; tenant-receipt-other-bill at 375 passes 29 rules with none violated.

## Critique

Headless Chromium (web/e2e/screens.mjs, `LINTEL_ONLY='^tr-'`, the demo
accounts) against vite preview and the real API on a disposable PostgreSQL
16.15 database loaded with the demo seed. Shot tr-receipt-other (a bill of
another demo tenant):

| Screen | Width | Before | After | Findings after |
|---|---|---|---|---|
| Receipt not found (tenant, another tenant's bill) | 375 | 98.5 | 100 | none |
| Receipt not found (tenant, another tenant's bill) | 1280 | 98.5 | 100 | none |

Before counts the two moderate axe findings as one Medium (100 - 1.5); the
earlier critique in [2026-10-21-ui-tenant-receipts](../2026-10-21-ui-tenant-receipts/README.md)
scored the screen against the banned list only. No horizontal overflow and no
clipped control at either width; the only console messages are the two 404
answers the screen reports.

- [tr-receipt-other-375.png](tr-receipt-other-375.png)
- [tr-receipt-other-1280.png](tr-receipt-other-1280.png)

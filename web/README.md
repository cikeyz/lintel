# Web

The Lintel browser SPA (docs/03-architecture/c4-containers.md): React + Vite,
TanStack Query for server state, Zustand for the session, Tailwind through the
Lintel tokens only. Design plan and rules: [design language](../docs/04-ui/design-language.md).
Tokens: [src/styles/tokens.css](src/styles/tokens.css). Components:
[src/components/ui](src/components/ui/README.md).

## Layout

| Path | What it holds |
|---|---|
| src/api/ | Contract types generated from contracts/openapi.yaml (schema.d.ts), the fetch client that checks every response with contracts/zod, problem-code copy, query hooks |
| src/session/ | Signed-in user and the in-memory CSRF token |
| src/shell/ | The beam (top bar), role-aware navigation, page header |
| src/components/ | Shared components, the mark and the capacity meter |
| src/pages/ | One file per screen |
| tests/ | Vitest: formatting, navigation, components, client, source guards |
| e2e/ | Accessibility scan (a11y.mjs: axe-core through @axe-core/playwright plus keyboard and focus checks), the critique-loop screenshot runner and their fixtures: accounts (SQL), a pending move-in (POST /v1/tenancies) and the TEN-1205-02 inspection (reports in SQL, condition and perform through the API) |

## Commands

Run from the repository root on Node 22.

```sh
npm ci --prefix web --ignore-scripts
npm --prefix web run contract:check   # schema.d.ts equals a fresh generation
npm --prefix web run typecheck
npm --prefix web test
npm --prefix web run build
```

Accessibility scan, against the running SPA and API on a disposable database
built from the four seeds, after web/e2e/seed-accounts.ts, seed-move-in.ts and
seed-inspections.ts --reports-only (CI job `web-a11y` runs exactly this):

```sh
LINTEL_UI_PASSWORD=... npm --prefix web run a11y -- <out-dir>
```

It runs axe-core (WCAG 2.0/2.1/2.2 A and AA tags plus best practice) over every
screen and role, the dialogs and the account menu open, at 1280 and at 375 for
tenant and phone-sized staff screens, then six keyboard checks: the skip link is
the first stop and moves focus to the content, focus rings on links and dialog
controls, dialog focus trap and return, the account menu by keyboard, the bill
filter tabs by arrow keys, and no dialog animation under
prefers-reduced-motion. It exits 1 on any serious or critical violation or
failed check and writes a11y.json. The run writes one condition record and one
inspection perform on INSP-OUT-TEN-1205-02, so use a fresh copy each time.

Against a running API (app/README.md), set APP_ORIGIN for the API to the SPA
origin (http://127.0.0.1:5173 for dev, http://127.0.0.1:4173 for preview) and
point the proxy at the API with LINTEL_API_URL:

```sh
LINTEL_API_URL=http://127.0.0.1:3000 npm --prefix web run dev
```

The proxy keeps the browser Origin so the API's exact Origin and CSRF checks
apply as in production, where the SPA and the API share one origin.

## Screens

| Path | Roles | Reads |
|---|---|---|
| /sign-in | signed out | POST /v1/auth/login, GET /v1/auth/me |
| /properties | admin, landlord | GET /v1/properties |
| /properties/:propertyCode | admin, landlord | GET /v1/properties/{id}, GET /v1/properties/{id}/units |
| /units/:unitCode | admin, landlord | GET /v1/units/{unitCode}, GET /v1/occupancy |
| /occupancy | admin, landlord | GET /v1/properties/{id}/units, GET /v1/occupancy per unit |
| /bills | admin, landlord | GET /v1/bills (status filter) |
| /bills/:billNumber | admin, landlord | GET /v1/bills/{id}, GET /v1/payments, POST /v1/payments |
| /inspections | admin, landlord | GET /v1/inspections (CareQuery propertyCode, tenancyCode, assetCode) |
| /inspections/:inspectionCode | admin, landlord | GET /v1/inspections/{inspectionCode}, GET /v1/condition-records and GET /v1/damage-reports by tenancyCode, GET /v1/inspections?tenancyCode (move-in baseline), GET and POST /v1/inspections/{inspectionCode}/verified-charge (move-out only) |
| /statements | tenant | GET /v1/statements (own bills only) |
| /statements/:billNumber | tenant | GET /v1/statements/{id} |
| /account | every role | the session from GET /v1/auth/me |

## Gaps

- Production serving: the Hono app does not serve the built bundle, so the
  one-origin deployment (NFR-SEC-006, SPA same-origin with the API) needs a
  static-file route or a reverse proxy; no document says which.
- No logo source file exists (docs/06-brand logo-usage.md is planned); the
  mark is drawn from the brand guide's logo direction.
- ADR0021 credit forward is not on the wire yet (contract 1.2.0); payment entry shows the current 409 ALREADY_PAID refusal and needs the credit figures once the contract carries them.
- The seed has no restricted room or bed, so the restricted states are covered
  by component tests only.
- Inspection screens (ADR0023 and ADR0024, contracts 1.6.0 and 1.7.0; evidence in
  docs/07-testing/evidence/2026-10-17-ui-inspections and
  docs/07-testing/evidence/2026-10-17-inspection-perform):
  - CareQuery has no inspectionCode filter on GET /v1/condition-records or
    GET /v1/damage-reports, so the detail page reads the stay's lists
    (tenancyCode) and narrows them to the inspection; a stay with many
    reports reads every page. No contract change was made.
  - The checklist (ADR0024 D10) works out the applicable assets in the page
    from the stay's space and GET /v1/assets (no applicable-asset read
    exists); the server checks again on perform and its answer wins. A
    recorded condition cannot be corrected (no route), so the dialog says so
    before sending.
  - Inspection.performedBy and VerifiedCharge.verifiedBy are user UUIDs with
    no readable name on the wire, so the screens do not show who performed or
    verified (no screen prints a UUID). A readable actor needs a contract and
    data change first: app_user has no name column (email only), no
    requirement says staff see who acted, and showing a staff email to other
    staff is a privacy ruling security-privacy.md does not make. Until a
    requirement and that ruling exist, no contract change is made.
  - Evidence references are free text checked against the contract pattern
    only: SR-29 evidence storage is not built, so nothing can be uploaded,
    resolved or previewed, and the server stores the references as given
    (ADR0023 D7).
  - GET /v1/inspections/{inspectionCode}/verified-charge answers 404 for "no
    charge yet"; the panel reads it that way only after the inspection itself
    resolved, and the browser logs the 404.
  - A recorded charge cannot be corrected or reversed (ADR0023 open items),
    so the dialog says so before sending; there is no repair-cost bound.
  - The eligible-report filter (verified, tenant-caused, of this inspection
    and stay) mirrors ADR0023 D1 for the choice list only; the server checks
    it again and its answer wins.
- Staff screens were built for 1024 and above. At 375 the bills and
  properties tables become lists (as the inspection screens do) and the
  property, unit and occupancy tables keep every code whole and scroll inside
  their panel; there is no phone layout for those three. The shell moves
  staff sections into the account menu below 768px. Evidence:
  docs/07-testing/evidence/2026-10-19-ui-a11y.
- Accessibility is checked by axe-core and six keyboard checks in CI
  (`web-a11y`), not by an assistive technology walkthrough: no screen reader or
  manual WCAG audit is recorded. The credit refund payout dialog is not in the
  scan because no fixture creates a refund owed (the scenario is posted by hand
  in docs/07-testing/evidence/2026-10-17-ui-credit-refund); it uses the same
  Dialog component as the scanned dialogs. The live docs/01-requirements/nfr.md
  has no accessibility requirement (the planning snapshot's NFR-A11Y-002 was
  not carried over), so the checks trace to NFR-USE-001 and the
  design-language.md quality floor.

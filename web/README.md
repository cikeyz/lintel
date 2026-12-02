# Web

The Lintel browser SPA (docs/03-architecture/c4-containers.md): React + Vite,
TanStack Query for server state, Zustand for the session, Tailwind through the
Lintel tokens only. Design plan and rules: [design language](../docs/04-ui/design-language.md).
Tokens: [src/styles/tokens.css](src/styles/tokens.css), the one colour source; brand themes
in [src/styles/themes/](src/styles/themes/) (not active). Components:
[src/components/ui](src/components/ui/README.md). Theme and logo drop-in: [design language, Theme and brand swap](../docs/04-ui/design-language.md#theme-and-brand-swap).

## Layout

| Path | What it holds |
|---|---|
| src/api/ | Contract types generated from contracts/openapi.yaml (schema.d.ts), the fetch client that checks every response with contracts/zod, problem-code copy, query hooks |
| src/session/ | Signed-in user and the in-memory CSRF token |
| src/brand.ts | The brand slot: product name, wordmark and the chosen logo (none yet) |
| src/shell/ | The beam (top bar), role-aware navigation, page header |
| src/components/ | Shared components, the BrandMark logo slot and the capacity meter |
| src/styles/ | tokens.css (every colour, type, space, radius, shadow and motion token), index.css (base styles and the one-line theme switch), themes/ (finalist palettes, not active) |
| public/brand/ | Favicons (16, 32), apple-touch icon (180), app icons (192, 512, maskable 512) and the web manifest, written by scripts/brand-icons.ts |
| scripts/ | Contract type check, the theme reader (theme.ts) and the brand icon writer (brand-icons.ts) |
| src/pages/ | One file per screen |
| tests/ | Vitest: formatting, navigation, components, client, source guards, WCAG contrast of every theme (contrast.test.ts), brand slot and assets (brand.test.tsx) |
| e2e/ | Accessibility scan (a11y.mjs: axe-core through @axe-core/playwright plus keyboard and focus checks), the critique-loop screenshot runner and their fixtures: accounts (SQL), a pending move-in (POST /v1/tenancies), the TEN-1205-02 inspection (reports in SQL, condition and perform through the API), the receipt payment OR-UI-0001 (POST /v1/payments) and a maintenance schedule and hand-made task (seed-maintenance.ts, POST /v1/maintenance-schedules and POST /v1/maintenance-tasks; screenshots only) |

## Commands

Run from the repository root on Node 22.

```sh
npm ci --prefix web --ignore-scripts
npm --prefix web run contract:check   # schema.d.ts equals a fresh generation
npm --prefix web run typecheck
npm --prefix web test
npm --prefix web run build
npm --prefix web run contrast      # the WCAG AA pairs alone, every theme
npm --prefix web run brand:icons   # rewrite public/brand/ icons and manifest (needs Chromium)
```

Accessibility scan, against the running SPA and API on a disposable database
built from the four seeds, after web/e2e/seed-accounts.ts, seed-move-in.ts,
seed-inspections.ts --reports-only and seed-transfer.ts (CI job `web-a11y` runs
exactly this):

```sh
LINTEL_UI_PASSWORD=... npm --prefix web run a11y -- <out-dir>
```

It runs axe-core (WCAG 2.0/2.1/2.2 A and AA tags plus best practice) over every
screen and role, the dialogs and the account menu open, at 1280 and at 375 for
tenant and phone-sized staff screens, then six keyboard checks: the skip link is
the first stop and moves focus to the content, focus rings on links and dialog
controls, dialog focus trap and return, the account menu by keyboard, the bill
filter tabs by arrow keys, no dialog animation under
prefers-reduced-motion, and focus trap and return on the maintenance Edit
schedule dialog. It exits 1 on any serious or critical violation or
failed check and writes a11y.json. The run writes one condition record and one
inspection perform on INSP-OUT-TEN-1205-02 and completes TASK-EXTRA-01 (so the
Generate task dialog of SCHED-EXTRA-01 can be scanned), so use a fresh copy
each time.

Against a running API (app/README.md), set APP_ORIGIN for the API to the SPA
origin (http://127.0.0.1:5173 for dev, http://127.0.0.1:4173 for preview) and
point the proxy at the API with LINTEL_API_URL:

```sh
LINTEL_API_URL=http://127.0.0.1:3000 npm --prefix web run dev
```

The proxy keeps the browser Origin so the API's exact Origin and CSRF checks
apply as in production, where the SPA and the API share one origin. In
production the Hono app serves this bundle itself (APP_WEB_ROOT, ADR0026); the
Docker image builds it in its web stage.

## Screens

| Path | Roles | Reads |
|---|---|---|
| /sign-in | signed out | POST /v1/auth/login, GET /v1/auth/me |
| /dashboard | admin, landlord (staff home) | GET /v1/properties, GET /v1/dashboard/summary?propertyCode (with the ADR0030 billing figures), GET /v1/inspections?propertyCode, GET /v1/maintenance-tasks?propertyCode |
| /properties | admin, landlord | GET /v1/properties |
| /properties/:propertyCode | admin, landlord | GET /v1/properties/{id}, GET /v1/properties/{id}/units |
| /units/:unitCode | admin, landlord | GET /v1/units/{unitCode}, GET /v1/occupancy |
| /occupancy | admin, landlord | GET /v1/properties/{id}/units, GET /v1/occupancy per unit |
| /bills | admin, landlord | GET /v1/bills (status filter) |
| /bills/:billNumber | admin, landlord | GET /v1/bills/{id}, GET /v1/payments (method and OR number per payment), POST /v1/payments (paymentMethod, optional officialReceiptNumber), POST /v1/bills/{id}/adjustments |
| /bills/:billNumber/print | admin, landlord (no shell) | GET /v1/bills/{id} |
| /bills/:billNumber/receipts/:reference | admin, landlord (no shell; ?paper=a4, 80 mm roll by default) | GET /v1/bills/{id}, GET /v1/payments?billId |
| /payments | tenant | GET /v1/payments (own bills only, every page; contract 1.14.0, ADR0034) |
| /payments/:billNumber/receipts/:reference | tenant (no shell; A4 by default, ?paper=80mm) | GET /v1/statements/{id}, GET /v1/payments?billId (own bill only; another bill is 404) |
| /stays | admin, landlord | GET /v1/properties, GET /v1/tenancies (published propertyCode and status filters only: Current sends status=active, Ended status=ended, All no status; every page in the route's order; ADR0037, contract 1.17.0) |
| /stays/:tenancyCode | admin, landlord | GET /v1/tenancies/{id} (with propertyCode, tenantName and the transfer pair codes), GET /v1/bills?tenancyId, GET /v1/inspections?tenancyCode, GET /v1/properties; read-only |
| /stays/:tenancyCode/deposit | admin, landlord | GET /v1/tenancies/{id}, GET /v1/tenancies/{id}/deposit-settlements, GET /v1/bills?tenancyId (final bill for an apply), POST /v1/tenancies/{id}/deposit-settlements |
| /inspections | admin, landlord | GET /v1/inspections (CareQuery propertyCode, tenancyCode, assetCode) |
| /inspections/:inspectionCode | admin, landlord | GET /v1/inspections/{inspectionCode}, GET /v1/condition-records and GET /v1/damage-reports by tenancyCode, GET /v1/inspections?tenancyCode (move-in baseline), GET and POST /v1/inspections/{inspectionCode}/verified-charge (move-out only) |
| /maintenance | admin, landlord | GET /v1/maintenance-tasks (MaintenanceQuery propertyCode, assetCode; Show pending, done or all narrows the page's list), GET /v1/maintenance-schedules (for the date a completion moves to), POST /v1/maintenance-tasks/{taskCode}/complete |
| /maintenance/schedules | admin, landlord | GET /v1/maintenance-schedules (propertyCode, assetCode), GET /v1/maintenance-tasks (the task already on a next due date), GET /v1/properties/{id}/units and GET /v1/assets?unitCode (the new-schedule asset choice), POST /v1/maintenance-schedules, PATCH /v1/maintenance-schedules/{scheduleCode}, POST /v1/maintenance-schedules/{scheduleCode}/generate |
| /statements | tenant | GET /v1/statements (own bills only) |
| /statements/:billNumber | tenant | GET /v1/statements/{id} |
| /statements/:billNumber/print | tenant (no shell) | GET /v1/statements/{id} |
| /account | every role | the session from GET /v1/auth/me; PATCH /v1/auth/me (password change), then GET /v1/auth/me for the new CSRF token |

## Gaps

- Task 1 selects X Door hanger with Narra Evergreen (#138 / PR #146). Logo integration and generated icons remain pending that PR; BrandMark and public/brand assets keep their current fallback until it lands.
- #139 promotes Narra Evergreen into the base tokens and updates the design-language colour tables. All 33 contrast pairs are enforced for the base tokens, shipped palette and each theme without the former Slate/Brick exception; brass on evergreen is 3.20:1 (3:1 UI floor). The optional imports in index.css remain inactive. The existing manifest and browser theme-colour still need #146's generated assets, so brand asset checks and final integration are pending. Status tokens and typography remain unchanged.
- A stay's unused credit (ADR0038, contract 1.18.0) is shown only where
  ADR0038 D5 puts it: the staff stay page always ("None" at zero) and the
  statement view (`/bills/:billNumber`, `/statements/:billNumber`) only above
  zero, apart from the totals. It is not on the Stays list, the bill and
  statement lists or the print views, and it is never summed across a transfer
  pair or across a tenant's stays. The other credit figures stay where the
  contract carries them (contract 1.3.0 and later): "Carried forward as credit"
  on the overpaid bill, "Credit applied" on the consuming bill, the carried
  part of each payment, and refunds owed or paid once a stay's deposit is
  settled (ADR0022).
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
- Dashboard, deposit, adjustment, password and print screens (evidence in
  docs/07-testing/evidence/2026-10-19-ui-missing-screens); no contract change
  was made and no route was added:
  - Until contract 1.10.0 GET /v1/dashboard/summary carried no billing
    figure; the dashboard showed the summary's counts and per-unit occupancy,
    and the pending inspections and maintenance tasks behind the counts. The
    billing figures are added by ADR0030 (see below).
  - MaintenanceQuery has no status filter; the dashboard reads the property's
    tasks and keeps the pending ones. Each pending task links to the
    maintenance task list for its asset, where Complete is (see the
    maintenance screens below).
  - restrictedSpaces is a count only; with no clearance screen the dashboard
    names it in the sentence and links nowhere.
  - The deposit page is reached from its stay page (/stays/:tenancyCode,
    ADR0037), from a bill ("Deposit for this stay") or by address. The
    still-held figure is the sum of the server's entries; no read returns the
    pool balance itself, and the server checks conservation again (422 rule
    FR-007). The 422 refusals carry only a detail string, so the page matches
    the three known details to plain copy and otherwise shows the server
    reason.
  - DepositSettlement rows carry no public entry code and no actor, so the
    ledger cannot name who posted an entry or link to one.
  - The adjustment write returns resultId `<billNumber>/adj:<n>` but no read
    exposes who posted a line or why beyond its description.
  - Since contract 1.9.0 the printed statement and the receipt carry the
    property name and the tenant's name (ADR0029); since contract 1.13.0 it
    also carries the property address and the space of the bill's own stay
    (ADR0033), shown on the bill and statement pages and printed.
    The brand area is the plain "lintel" wordmark in text until a logo is
    chosen (another branch adds a BrandMark component).
  - Since contract 1.14.0 (ADR0034) a tenant reads the payments of its own
    bills: `/payments` lists them with the method and the OR number on file,
    and each opens its printable receipt at
    `/payments/:billNumber/receipts/:reference` (A4 by default, the 80 mm roll
    on request). The statement screens are unchanged and link no receipt yet
    (another workstream is changing Statement; ADR0034 open item).
  - The receipt is titled "Acknowledgement receipt" and prints "Acknowledgement
    of payment received. This is not a BIR official receipt or invoice."
    (ADR0034 D7, D8); the OR number staff
    entered (ADR0029) prints as "OR number on file". It is keyed by the
    transaction reference (the receipt link and resultId): Lintel holds no
    TIN, ATP or serial range and no cashier is on the wire.
  - CSS cannot size a page to its content: the 80 mm roll prints on an
    80 x 200 mm page (one receipt fits). The receipt's "Balance of this bill
    when printed" is the bill read at print time, not a balance stored with
    the payment.
  - The password form checks length, the email and the repeat in the page;
    the SecLists common-password check is the server's (400 INVALID_INPUT on
    newPassword), and the page does not bundle the list.
- Maintenance screens (ADR0028 routes as built, no contract change; evidence
  in docs/07-testing/evidence/2026-10-19-ui-maintenance):
  - Complete is on the task list only. The dashboard links each pending task
    to the list for its asset instead of carrying a second Complete: it keeps
    one filled action (the inspection), and the write, its confirmation and
    its refusals stay on one screen.
  - MaintenanceQuery has no status filter, so Show (pending, done,
    cancelled, all) narrows the page's own list after every page is read.
  - No read returns one task (there is no GET /v1/maintenance-tasks/{taskCode}),
    so after a write the page reads the task lists, the schedules and the
    dashboard summary again.
  - The complete dialog states the date the schedule moves to from the
    ADR0028 D8 rule and the schedule list; the schedule list shows "Task made
    for this date" in place of Generate task when a listed task already sits
    on the schedule's next due date (the D6 409). Both are for wording only;
    the server applies the rules and its answer wins (a stale page still gets
    the 409 or 422 in plain copy).
  - Completion takes no body (ADR0028 D8): no note, cost or completion time
    can be entered and the completion is recorded at the server's now().
    Hand-made tasks (POST /v1/maintenance-tasks) have no screen; they are
    listed as "Ad hoc".
  - Task corrections (ADR0031 D15; evidence in
    docs/07-testing/evidence/2026-10-21-ui-maintenance-task-edit): a pending
    row carries Complete, Edit due date and Cancel task; a done or cancelled
    row carries Reopen. The dialogs send PATCH dueDate, or a cancel or reopen
    reason (blank refused in the page and by the server), and say that the
    schedule does not move (D4, D6, D8). A cancelled task shows its reason
    under its code; the reopen reason is kept only in the audit log, which no
    staff screen reads (admin only), so the page cannot show why a task was
    reopened or that it was ever completed before (ADR0031 open items).
    Complete on a cancelled task is not offered; a stale page gets the 422 in
    plain copy.
  - The new-schedule asset choice reads the property's units and then each
    unit's assets (AssetQuery filters by unit only); a retired asset is
    listed with "(retired)" because the server accepts it (ADR0028 D4).
  - The date fields are the browser's date input, which shows the browser's
    locale format; the chosen day is repeated under the field in the app's
    format (for example 5 Nov 2026).
  - The maintenance hooks re-read GET /v1/auth/me once on a 403 CSRF_TOKEN
    (the session rotated, BR-AUTH-12) and send the same request again with
    the same Idempotency-Key. The older dialogs (payment, deposit, adjustment,
    inspection) do not; they show the reload copy.
  - Generation is one task per call at the current next due date (ADR0028
    D6); there is no look-ahead or batch, and no scheduler runs it.
  - The seed has no schedule at its retirement or far-future limits, so the
    "past the year 9999" refusal is covered by unit tests only.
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
- Statement address and space (ADR0033, contract 1.13.0; evidence in
  docs/07-testing/evidence/2026-10-21-ui-statement-address):
  - The address and the labels are the server's, read at request time, so a
    reprint after the property's address or a room or bed label changes shows
    the new text; nothing on the page keeps the old one.
  - A whole-unit stay reads "Whole unit" and its code because units carry no
    label; the address is one line and a city, as stored.
  - The statement lists (`/statements`, `/bills`) and the payment receipt
    carry no address or space; they are on the bill, the statement and the
    printed statement only.
- Payment OR number, method and statement names (ADR0029, contract 1.9.0; no
  contract change; evidence in docs/07-testing/evidence/2026-10-19-ui-payments-or):
  - No route edits a payment (ADR0029 D9), so a wrong OR number or method
    cannot be fixed from the screens; the dialog sends what was entered and
    the list shows it as recorded.
  - The OR check in the page mirrors the contract pattern for the copy only;
    the server checks again and its answer wins. The page cannot know the
    numbers already used at the property (no read lists them by number), so
    a taken number is learned from the 409.
  - Payments recorded before migration 019 read null and show "Not recorded";
    nothing is inferred from the transaction reference (ADR0029 D10).
  - A tenant reads no payment, so the tenant sees no OR number or method and
    still has no printable receipt (ADR0029 D11, open items).
  - The tenant's own name is shown on its printed statement, not on its
    statement screens, where it would repeat what the tenant already knows;
    the statement list names the property only when the stays span more than
    one property.
  - The payment dialog now has four fields. It fits a 375 x 812 screen; on a
    shorter screen its body scrolls inside the dialog's 84vh frame.
- Dashboard billing figures (ADR0030, contract 1.10.0; evidence in
  docs/07-testing/evidence/2026-10-19-ui-dashboard-billing):
  - The header sentence adds the money still owed on the property's bills
    (outstandingCentavos on outstandingBills), "Waiting on you" leads with
    the past-due bills (overdueBills, with overdueCentavos still owed) and
    "Go to past-due bills", and the "Latest billing run" table shows the
    latest posted cycle with its due date, bills, billed and collected. Every
    amount is the server's; the page adds and subtracts nothing (the period
    label shows the day before the exclusive periodEnd, BR-BILL-08).
  - Past due (ADR0030 amendment): the figure counts every bill with a
    balance above zero and a due date before today's Asia/Manila date,
    partly paid bills included. Bill statuses are unchanged, so a partly paid
    bill past its due date still reads "Partly paid" on its row.
  - "Go to past-due bills" opens /bills?pastDue=true&propertyCode=..., the
    Bills page's "Past due" tab for that one property (GET /v1/bills
    pastDue=true and propertyCode), so the list holds the same bills as the
    figure. The summary names the property; "Show every property" drops the
    property and keeps the tab. Changing tabs keeps the property.
  - The Bills tab row never wraps a label; on a narrow screen it scrolls
    sideways (shared TabList).
  - "All bills" opens the whole bill list.
  - The inspection keeps the one filled action; the past-due bills link is a
    secondary button, because the payment write lives on each bill.

## Page resilience and money refresh

Unexpected route exceptions show a plain recovery page with Reload page and
Go to your start page actions. Signed-in page failures keep the beam and
navigation; sign-in, print and shell failures use a standalone main landmark.
Exception messages and stacks stay out of the rendered page.

Payments, adjustments, deposit entries, refund payouts and verified charges
share `src/api/billing.ts` refreshBilling. Successful writes invalidate all
billing, statement, payment, refund, stay, deposit and dashboard query families;
active readers refetch and inactive readers refresh on return. This includes
later bills affected by carried credit. Damage-charge bill/report codes and
maintenance task codes share CodeText, which allows breaks after hyphens while
preserving the complete identifier as text.

[November 11 regression evidence](../docs/07-testing/evidence/2026-11-11-web-resilience/README.md)
records the unit suite and its browser-fixture limitations.

## Usability and page loading (2026-11-11)

The [frontend usability rules](../docs/04-ui/usability-batch.md) cover all eight
review areas. Bills prioritize outstanding balances and tenant names; inspections
reuse scoped stay names and maintenance reads scoped asset descriptions.
Record links use server codes and ancestry. Filters apply choices immediately
and typed codes on Enter or blur, with URL synchronization and reset controls.
Tenant statements emphasize due dates and issued months; technical references
remain available. Carried-forward credit sits outside the totals arithmetic.

Routes use React.lazy with a loading fallback inside their session and role
guards. BillPayments, RefundPayoutDialog, MaintenanceTaskDialogs,
MaintenanceScheduleDialogs and DashboardTables hold the extracted controls.
Form and DialogActions share error focus and visible scrolling-dialog actions;
QueryState shares basic query feedback. Table scroll areas are keyboard focus
targets. `e2e/usability.mjs` drives payment and credit refresh on a disposable
demo database and scans the changed screens at 375, 1024 and 1280.

[Evidence](../docs/07-testing/evidence/2026-11-11-web-usability/README.md)
records results and limitations. Printed statement content, existing validation
remain separate; the former palette contrast exception is retired by #139.

CI runs the payment/refusal flow at the end of web-a11y on its disposable
four-seed database with `LINTEL_FLOW_ONLY=1`; this mode reuses the already
running API/SPA and skips the separate layout grid. Staff/tenant test accounts
can be selected through LINTEL_UI_STAFF and LINTEL_UI_TENANT.

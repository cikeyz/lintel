# Frontend usability evidence

Date: 2026-11-11. Base: main `877bcf7`, after PR #133.
Branch: `feat/ck-web-usability-batch`. Runtime: Node v24.22.0, Linux arm64,
Vite 8.3.4, Chrome for Testing 156.0.8078.4 from the Playwright cache (build 1248). Dependencies
come from the existing lockfile; no version or contract changes.

## Scope and trace

CK requests all eight follow-up areas from the frontend review. The
[display and interaction rules](../../../04-ui/usability-batch.md) specify the
names, ordering, links, filters, form/phone behavior, tenant hierarchy,
engineering changes and polish. The [test mapping](../../test-cases.md#frontend-usability-follow-ups-2026-11-11)
names each new requirement-qualified case; existing payment, statement,
inspection, maintenance, tenant-role and route-error tests remain in the suite.

The initial [red run](red.txt) records six failures before implementing bill
ordering/names, compact phone bills, due hierarchy, credit presentation, form
focus and refusal deduplication. The first focus case also needs a QueryClient test provider; after correcting that harness, [focus red](focus-red.txt) verifies the regression against the base SignIn implementation before restoring the fixed file. The browser subsequently identifies a
keyboard-inaccessible horizontal table; [scroll red](scroll-red.txt) reproduces
it before adding a named, focusable scroll region. [Enter red](enter-red.txt)
records the multi-field form regression before adding explicit Enter handling.
[Credit red](credit-red.txt) also catches the display reconciliation issue when forwarded credit moves outside the totals table. The paid-toward row deducts only the applied payment and retains the full received amount in its hint; domain figures stay unchanged.
Expanded tests cover URL navigation, invalid drafts, Show resets, names,
overdue ordering, phone menus, unit links and dashboard net balance. Updated
existing assertions follow the new UI labels without dropping their money,
validation, scope, idempotency or reference checks.

## Commands

From the repository root:

```sh
npm --prefix web run typecheck
npm --prefix web run build
npm --prefix web run contract:check
npm --prefix web test
python3 scripts/check_baseline.py
python3 -m unittest discover -s scripts
```

Observed output: [typecheck](typecheck.txt), [production build](build.txt),
[contract drift](contract.txt), [full unit suite](web-tests.txt), [focused regressions](focused-green.txt),
[document/model consistency](baseline.txt), [validator tests](validator-tests.txt).
[Bundle measurements](bundle-sizes.json) count the emitted page chunks and entry
bytes. PR #133's recorded 739.93 kB entry is the comparison basis, not a
cold-load timing benchmark. The main bundle remains substantial; route splitting
does not establish NFR timing acceptance.

Initial batch local results (before the review correction): 30 unit files and 233 tests pass; typecheck emits no
diagnostics; the production build succeeds with 17 route chunks; contract types
report inSync=true; document/model checks report no errors; all 10 validator
tests pass. The full browser run reports 24 scans, zero serious/critical
violations and no document overflow. The [CI-mode flow run](flow-ci-mode.txt)
uses the same script without the layout grid. Hosted CI is reported on the PR
rather than inferred from these local results.

## Disposable real-API browser run

A separate Compose project `lintel-ui-batch` uses its own PostgreSQL 16 volume
and port 3024. Existing remote-demo containers and data remain untouched. The
project uses the existing `lintel:local` backend image and migrate image, not a
new backend implementation; this PR changes frontend sources only. Demo data
comes from the image's fictional demo seed. The Vite server serves the current
working frontend on 5174 with `/v1` proxied to 3024 and matching APP_ORIGIN.
No request interception or offline fixture is used in this run.

```sh
sudo env LINTEL_PORT=3024 LINTEL_APP_ORIGIN=http://127.0.0.1:5174 docker compose -p lintel-ui-batch up -d --no-build
LINTEL_API_URL=http://127.0.0.1:3024 npm --prefix web run dev -- --port 5174
# In a separate terminal; use the published disposable-demo password.
LINTEL_UI_PASSWORD=... CHROMIUM_PATH=/path/to/chrome node web/e2e/usability.mjs docs/07-testing/evidence/2026-11-11-web-usability
```

For a new Compose project the existing migration image is tagged
`lintel-ui-batch-migrate:latest` before `--no-build`. This reuses the existing
migration image; no migration is edited. Earlier browser-script debugging runs
also append synthetic payments. The isolated project is reset before the first
complete run; every recorded flow captures its own before/after values and a
unique transaction reference. Reruns intentionally permit a paid regular bill,
since ADR0021 accepts a payment on it as additional credit.

[Browser output](browser-output.txt) and [structured results](browser.json)
record these checks:

- Admin signs in, visits a stay to warm its cache, follows a bill link,
  records the bill's remaining balance plus PHP 100, and verifies server bill
  balance, paid amount and unused credit. SPA navigation back to the stay
  shows the refreshed credit. [Matching PostgreSQL payment row](payment-sql.txt)
  records the synthetic reference, bill, amount, billed, paid and balance.
- A duplicate transaction reference preserves the input and focuses the
  invalid transaction-reference field. On a 375 by 600 viewport the scrolling
  payment dialog's submit button stays inside the viewport.
- Axe-core checks bills, dashboard, stay, bill, maintenance, inspections,
  tenant statements and tenant statement detail at 375, 1024 and 1280. The
  runner fails on any serious/critical violation or document overflow. On a
  phone Complete spans the maintenance card.
- A tenant receives the staff-route refusal and loads no staff-only page
  modules in that browser context.

Representative screenshots: [bills phone](bills-375.png),
[maintenance phone](maintenance-375.png), [dashboard desktop](dashboard-1280.png),
[statement phone](statement-375.png), [statement tablet](statement-1024.png),
[payment dialog](payment-dialog-375.png). Every changed screen has a screenshot
at each measured width. Screenshots are inspected for hierarchy, wrapping and
control placement; the structured measurements establish viewport bounds.

## Limits

This is automated regression evidence, not full UAT, screen-reader testing,
formal WCAG conformance or a G1/G2/G3 sign-off. The pre-existing active-section
bar contrast exception remains documented in web/README.md. The existing full
CI accessibility runner retains its serious/critical threshold and keyboard
checks; its selectors follow the new labels and phone action menus. Core SQL,
golden-fixture and domain behavior suites are not rerun locally for this
frontend-only change; prior database evidence is not relabeled as a new run.

No logo/palette is selected, no payment/contact instructions are invented,
no code is interpreted as a billing period, and no unresolved business ruling
is implemented. Printed documents keep their existing content and identifiers.
Captured text output strips ANSI colors and trailing whitespace only.

CI runs the same payment/refusal/tenant-guard flow after its full accessibility
scan, on that job's isolated four-seed database and synthetic UI accounts.
`LINTEL_FLOW_ONLY=1` skips the additional 24 layout scans; staff and tenant
emails are supplied with LINTEL_UI_STAFF and LINTEL_UI_TENANT. This adds no
new CI job or database service. The local full layout run uses the demo accounts.

## Hosted CI fixture correction

[Run 42975347957](https://github.com/cikeyz/lintel/actions/runs/42975347957)
passes the other eight jobs plus 139 accessibility scans and 10 keyboard checks with zero failing, but its appended payment
flow fails the unused-credit assertion. ADR0021 allows existing later bills of
the same stay to consume new credit immediately, so picking any regular bill
does not guarantee an additional PHP 100 remains unused. The runner now selects
an active stay with no other positive-balance bill, checking final bills too.
It retains the exact PHP 100 credit increase and cache-refresh assertions; the
domain allocation behavior is unchanged. Three [Node regressions](fixture-tests.txt) cover this
fixture selection and run in CI before the flow.

## Terra review correction

The requested GPT-6.1 Terra high review of `da2d071` identifies one P2 finding:
unchanged code-field blur pushes a duplicate history entry on Inspections and
both Maintenance pages. Each filter apply now compares normalized filter values
(and the task Show choice) before navigating. [Red](history-red.txt) reproduces
all three pages; the [green regression](history-green.txt) verifies unchanged blur, Enter followed
by blur, a single Back returning to the prior URL, and Forward restoring the
draft. Existing TC-FR-012-WEB-07 and TC-FR-014-WEB-13 cover the fix.

After the review correction, [236 tests in 30 files pass](history-full-tests.txt),
[typecheck](history-typecheck.txt) emits no diagnostics, and the
[production build](history-build.txt) succeeds. No contract, schema or backend
change is needed for the history fix.

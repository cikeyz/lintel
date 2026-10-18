# Web accessibility and phone-width polish - evidence

Date: 2026-10-19. Node 22, PostgreSQL 16.15 (local PGDG build, not the CI
container), Chromium 155 headless through playwright-core 1.64.1, axe-core
4.14.0 through @axe-core/playwright 4.14.0. CI on the PR head is the record of
the CI run (job `web-a11y`).

No contract, route or schema change. The live docs/01-requirements/nfr.md has
no accessibility requirement (the planning snapshot's NFR-A11Y-002 was not
carried over), so the tests trace to NFR-USE-001 and the design-language.md
quality floor (WCAG AA, visible focus, full keyboard support, reduced motion,
tenant views usable at 375).

## The scan

web/e2e/a11y.mjs, run by `npm --prefix web run a11y` and by the new CI job
`web-a11y`: vite preview with /v1 proxied to the real API on a disposable
database built from the four seeds, web/e2e/seed-accounts.ts,
seed-move-in.ts and seed-inspections.ts --reports-only.

- axe with the wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa and best-practice
  tags over 38 screens and states, 53 scans: sign-in and its error, every
  staff screen as landlord (properties, property, unit, occupancy, bills and
  the overdue filter, bill, final bill, inspections with filters and empty,
  move-in, charged, the pending move-in and move-out checklists, performed),
  every dialog state the seeds reach (Record payment open and sent empty,
  Record condition open and sent empty, Mark inspection performed, Record
  damage charge open and sent empty), the account menu open, not found, the
  admin properties, inspections and account, and every tenant screen
  (statements, statement, statement not found, account, account menu, the
  staff-page and inspection refusals). 1280 for all, 375 for tenant screens
  and the phone-sized staff screens. The run records one condition and
  performs INSP-OUT-TEN-1205-02 through the UI so the performed view and the
  charge dialog are scanned.
- Six keyboard checks: the skip link is the first Tab stop, visible, with a
  ring, and Enter moves focus to the content; focus ring on a beam link; the
  payment dialog takes focus, keeps it through 12 Tab and Shift+Tab presses
  with a ring on each stop, and Escape returns it to Record payment; the
  account menu opens by Enter, arrow keys stay in it, and Escape returns focus
  to its trigger; the bill filter tabs move by ArrowRight and activate by
  Enter, and the panel is labelled by the active tab; no dialog animation
  under prefers-reduced-motion, a 140 ms one without it.
- Exit 1 on any serious or critical violation or failed check.

| File | What it shows |
|---|---|
| [a11y-before.json](a11y-before.json) | origin/main 76b76fc: 53 scans, 6 serious or critical findings (bills aria-valid-attr-value critical at 1280, 1280 overdue and 375; account menu aria-hidden-focus serious at 1280 and 375 and tenant 375) and 9 moderate (landmark-one-main, page-has-heading-one and region on the three open-menu scans) |
| [keyboard-before.json](keyboard-before.json) | The six keyboard checks on a build of origin/main: the skip link left focus on the body, Escape from the payment dialog left focus on the body, the bill tabs check timed out (see the note below); focus ring, menu and reduced motion passed |
| [a11y-after.json](a11y-after.json) | This branch: 53 scans with no violation of any impact, 6 of 6 keyboard checks pass |
| [web-tests.txt](web-tests.txt) | Vitest verbose: 13 files, 86 cases pass, including TC-NFR-USE-001-WEB-02..04 (6 cases) |
| [scores.json](scores.json) | Critique scores per changed screen, before and after, with the findings |
| [screens-probe-before.json](screens-probe-before.json), [screens-probe-after.json](screens-probe-after.json) | web/e2e/screens.mjs on 19 read-only screens at 1280, 1024 and 375: console errors, page-level horizontal overflow and clipped controls (none overflow or clip, before or after; the logged errors are the expected 401 on sign-in, 404 on the uncharged verified-charge read and 404 on not found) |
| [before/](before/), [after/](after/) | Shots of the changed screens; after/ adds the skip link, keyboard-opened menu and dialog focus shots |

Bill tabs note: on the main build the harness's wait for `?status=overdue`
timed out, while a separate probe on the same build moved to
`?status=overdue` after ArrowRight and Enter. The cause was not isolated, so
the bill tabs are not claimed as a keyboard defect fixed here; the change to
the tabs is the axe aria-controls fix.

## What changed

- Bills: the results sit in a Radix tab panel for the active filter, so the
  active tab's aria-controls names a real element (axe critical). Below 768px
  the table becomes a list (the RowList the inspection screens use), one block
  per bill with the code whole; at 1024 and above the bill and stay codes no
  longer wrap.
- Properties: a list below 768px; code and added date stay on one line.
- Property, unit and occupancy tables: unit, room and bed codes stay whole and
  the table scrolls inside its panel at 375 (no phone layout; these staff
  screens are built for 1024 and above).
- Statement lines: codes in the staff trace text (CHG-WA-UNIT, RULE-UNIT)
  stay on one line.
- Menu: non-modal and rendered in place, so the page is not hidden with
  aria-hidden while it keeps focusable content and the open menu stays inside
  the banner landmark. Focus still moves into the menu and Escape returns it.
- Dialog: focus returns explicitly to the control that opened it (every dialog
  in web/ opens from a plain button with controlled open, so Radix had no
  trigger to return to), or to the page content when that control is gone
  after the write. A dialog without a description no longer gets a dangling
  aria-describedby.
- Shell: main is focusable (tabindex -1, no ring), so Skip to content moves
  focus there; after a client-side navigation focus moves to the page content.
- prefers-reduced-motion was already honored by web/src/styles/index.css; the
  scan now checks it. The tokens file is untouched.

## Critique loop

Score = 100 - (8 x Critical + 4 x High + 1.5 x Medium); an axe serious or
critical rule or a failed keyboard check counts as High.

| Screen | Widths | Before | After |
|---|---|---|---|
| Bills | 375 | 94.5 | 100 |
| Bills | 1280, 1024 | 96 | 100 |
| Properties | 375 | 98.5 | 100 |
| Property detail | 375 | 98.5 | 100 |
| Unit detail | 375 | 96 | 98.5 |
| Room occupancy | 375 | 96 | 98.5 |
| Bill detail trace text | 375 | 98.5 | 100 |
| Account menu open | 1280, 375 | 96 | 100 |
| Dialogs (focus return) | 1280, 375 | 96 | 100 |
| Skip link, every signed-in screen | all | 96 | 100 |

No Critical in any round. Remaining Mediums: at 375 the unit and occupancy
tables keep their later columns behind the panel's horizontal scroll. The
other screens had no axe finding before or after and keep the scores in the
2026-10-17 UI evidence folders.

Not covered: the credit refund payout dialog (no fixture creates a refund
owed; it uses the same Dialog component), and any screen reader or manual
WCAG audit.

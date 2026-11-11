# Lintel UI Flow Specifications

Date: 2026-10-13. Status: authored target. Source: use-cases.md and page-map.md.

Assign/transfer: pick an authorized tenant and space, show capacity/availability and rate, confirm dates/deposit, submit, then show the resulting stay/history. A rejected transfer preserves the old stay. Capacity/restriction/overlap errors identify the actionable reason without exposing another property.

Billing: choose an open cycle, inspect charge scope/method, run, then show per-charge shares and the statement trace. A posted rerun returns the same result. Validation failure shows the server rule and the cycle stays open; a positive empty denominator does not silently disappear. Previous balance is a display total, not a new charge.

Move-out: close the tenancy, show its final header and pending inspection, capture comparison against baseline, and let authorized staff verify chargeable damage. Display the preserved regular bill separately from new closing charges. Settlement shows hold/apply/refund and exact remaining balance; never show a second payment for a deposit application.

Care: tenant filing uses own active tenancy and optional photo refs; staff verifies/classifies, records repair or authorized resolution, and closes only when its guard is met. Baseline absence is shown as undetermined, not a fault conclusion. Restrict/clear is explicit with reason and retained history; maintenance pages show derived overdue and a review flag at the fixed recurring criterion.

Auth and accessibility: session failure returns to sign-in; capability denial removes unsafe actions; cross-scope404 reveals no object. Keyboard focus, labels, readable errors and tabular money figures accompany the form. Offline fixture has a visible read-only label with exact golden totals and disabled mutations. The user sees the decision needed, not hashes, private keys or transaction implementation details.

## Built flows (web/, 2026-10-19)

Dashboard: staff land on the dashboard of their first property (a picker when they hold several). The header sentence says how many places are free, whether any room or bed is restricted, and how much is still owed on the property's bills and on how many (ADR0030). "Waiting on you" gives the past-due bills (balance above zero and due before today's Asia/Manila date, partly paid bills included; ADR0030 amendment) with the amount still owed and a link to that property's Past due bill list, the inspections to perform and the maintenance tasks pending (with how many are past due); the one filled action goes to the pending inspection, or to the property's inspection list when several wait. Tables follow in that order: the latest billing run (cycle and period, due date, bills, billed, collected), inspections to perform, maintenance tasks, occupancy by unit.

Deposit: from a bill, "Deposit for this stay" opens the stay's deposit entries and the still-held figure. Post deposit entry chooses the entry: Deposit received (hold, prefilled with the agreed deposit when nothing is recorded), Applied to the final bill (the stay's final bill and its due are listed; an active stay has none), Refunded to the tenant, or Deposit settled (amount 0, only once nothing is held). The page refuses an outflow above what is held and an early settlement before sending; the server's answers win: 409 ALREADY_PAID on the amount above the final bill's due, 422 rule FR-007 for a settled or unreconciled pool, each with the server reason. A settled deposit hides the action. The application is never shown as a payment.

Adjustment: on a bill, Post adjustment asks whether it adds to the bill or takes off it, the amount and the reason (printed as the line). Posted lines are never edited; a correction is another adjustment. The bill refetches and the new line shows with "Adjustment" under it.

Password: on the account page, Change password takes the current password, the new one and the repeat. Length (12 to 128), the email and the repeat are checked in the page; the server checks the current password (a wrong one counts toward the lockout) and the common-password list, and each refusal lands on its field in plain copy; a lockout says how long. On success the other sessions are signed out and this one continues with a fresh CSRF token.

Statement place (ADR0033): a bill and a statement page list Address (the address line, the city under it) and Space (the bill's own stay in words: "B1 in BR1, unit U-1205", "BR1, unit U-1205" or "Whole unit U-1205") under Property; staff also see the code of the finest level under the words. A transferred stay's final bill names the old space, as the server returns it.

Print: a bill or statement page links to Print statement; a payment row links to its Receipt. The print page shows only a back link, the paper choice (receipt only) and Print above the sheet; the paper carries the text wordmark, the codes, the property address and the space of the bill's own stay in words (ADR0033), Asia/Manila dates and PHP figures. A statement whose lines do not add up shows the mismatch and offers no Print.

## Frontend usability refinements (2026-11-11)

The [usability batch](usability-batch.md) specifies names and related-record
links, bill display order, immediate choices and code-on-blur filters, focus
after invalid submissions, phone actions and tenant statement hierarchy.
Distinct server reasons remain visible; this does not alter domain validation.

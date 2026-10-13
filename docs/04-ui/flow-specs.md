# Lintel UI Flow Specifications

Date: 2026-10-13. Status: authored target. Source: use-cases.md and page-map.md.

Assign/transfer: pick an authorized tenant and space, show capacity/availability and rate, confirm dates/deposit, submit, then show the resulting stay/history. A rejected transfer preserves the old stay. Capacity/restriction/overlap errors identify the actionable reason without exposing another property.

Billing: choose an open cycle, inspect charge scope/method, run, then show per-charge shares and the statement trace. A posted rerun returns the same result. Validation failure shows the server rule and the cycle stays open; a positive empty denominator does not silently disappear. Previous balance is a display total, not a new charge.

Move-out: close the tenancy, show its final header and pending inspection, capture comparison against baseline, and let authorized staff verify chargeable damage. Display the preserved regular bill separately from new closing charges. Settlement shows hold/apply/refund and exact remaining balance; never show a second payment for a deposit application.

Care: tenant filing uses own active tenancy and optional photo refs; staff verifies/classifies, records repair or authorized resolution, and closes only when its guard is met. Baseline absence is shown as undetermined, not a fault conclusion. Restrict/clear is explicit with reason and retained history; maintenance pages show derived overdue and a review flag at the fixed recurring criterion.

Auth and accessibility: session failure returns to sign-in; capability denial removes unsafe actions; cross-scope404 reveals no object. Keyboard focus, labels, readable errors and tabular money figures accompany the form. Offline fixture has a visible read-only label with exact golden totals and disabled mutations. The user sees the decision needed, not hashes, private keys or transaction implementation details.

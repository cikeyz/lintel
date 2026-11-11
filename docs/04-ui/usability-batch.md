# Frontend usability batch

Date: 2026-11-11. Scope: CK requests the eight follow-up areas from the UI
review after PR #133. This changes presentation and frontend structure only.
Existing FR-002, FR-003, FR-005, FR-012, FR-014, FR-016, FR-018,
NFR-USE-001 and NFR-USE-002 supply the behavior. No API field, endpoint,
scope, data model, business rule or dependency changes.

## Display and interaction rules

1. Names precede codes. Bills use their existing Statement.tenantName, with
   the stay code underneath and a link to the staff stay. Maintenance uses
   Asset.description from one scoped, paged asset list, with public task and
   asset codes retained. Inspection rows resolve names through the shared
   scoped All stays cache. Failed optional name reads leave the public code.
   No names or ancestry are inferred from identifier spelling.
2. Bills with a positive server balance come first, earliest due first.
   Settled or negative-balance bills follow, newest issue date first. Issue
   date descending and bill number ascending break ties. This sorts display
   only, without changing the API order or derived status. Stays retain
   ADR0037 D7 order. Past due, any balance keeps the pastDue=true predicate;
   Past due, no payments keeps status=overdue, meaning no payment, credit or
   deposit settles any of the billed amount. The explanatory copy states the
   distinction. Phone cards prioritize name, balance, due date and status;
   bill reference, kind, billed amount and stay link remain in a disclosure.
3. Bills link to stays; bill spaces link to units using the server's unitCode.
   Staff stay spaces resolve bed/room ancestry through existing scoped reads
   and link to the unit when resolved. A lookup failure leaves the space text.
4. Selects and tabs apply immediately. A typed code applies on Enter or blur,
   after existing PUBLIC_CODE validation, so unfinished text does not generate
   requests per keystroke. The URL remains authoritative on back/forward
   navigation. Reapplying the same normalized filters does not navigate or push a browser-history entry, including Enter followed by blur. Clear filters resets the URL and drafts; Bills and Stays have
   the same reset affordance. A stay reset returns to its default Current tab.
5. Forms share first-invalid-control focus after a local validation failure or
   an asynchronous field refusal. Values and validators stay intact. A server
   reason identical to the human copy appears once; every distinct refusal
   reason remains verbatim, as NFR-USE-002 requires. Dialog fields scroll
   independently and their action footer stays visible. The verified-charge
   submit button includes its entered amount before the irreversible write.
   On phones maintenance corrections move into a keyboard-accessible More
   menu while Complete spans the row. Task display sorts server-overdue rows
   first, then due date and code, with Manila calendar days late shown only
   when the server says overdue. Every table scroll area is named and focusable.
6. Statements put Due by immediately after the total. Tenant list and detail
   titles say Statement issued <month/year>, or Final statement issued
   <month/year>. Statement has no billing-period dates; issue month is never
   presented as the billing period or parsed out of a code. Technical bill,
   cycle, tenancy and kind references remain in a closed disclosure. Staff
   retain full facts and navigation. Printed statements retain their existing
   content and identifiers.
7. Each route module loads lazily with a suspense fallback inside the guarded
   outlet, retaining PR #133 error recovery. Bill payment/payout controls,
   maintenance task/schedule dialogs and dashboard tables have separate files.
   QueryState shares the identical loading/error pairs, retaining custom
   not-found and refusal branches. A real-browser flow signs in, warms a stay
   cache, records a payment and checks bill totals and stay credit on return.
8. Zero pending inspections appear once on the dashboard rather than also as
   an empty detail panel. Latest-run Net balance is billedCentavos minus
   collectedCentavos, the signed aggregate from ADR0030 D6, not the sum of only
   positive balances or an additional debt. The property-wide outstanding
   figure keeps its existing definition. Move-out without a date reads No
   date yet. Sign-in uses Archivo. Carried-forward credit sits outside the
   arithmetic table with an explicit note that it is not another charge;
   the Paid toward this bill row deducts paidCentavos minus creditForwardedCentavos, with the full payment received in its hint, so the displayed arithmetic still reconciles. Server billed, paid, balance, previous balance and total due values stay unchanged.

## Evidence and limits

[Regression and browser evidence](../07-testing/evidence/2026-11-11-web-usability/README.md)
records the implementation commit, commands, fixtures, totals, screenshots and
limits. This batch does not choose a logo or palette, add tenant payment/contact
instructions, resolve business rulings or pass a formal project gate.

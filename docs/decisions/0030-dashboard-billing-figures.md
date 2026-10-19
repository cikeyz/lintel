# ADR0030 - Billing Figures on the Staff Property Dashboard

Status: Accepted 2026-10-19 (decided by Hark under delegation from CK
2026-10-19). CK approved putting billing figures on the staff property
dashboard, the first screen a reader of the system sees after signing in as
staff, and delegated the open rulings to Hark, with the instruction that
nothing is invented beyond what this ADR states: where the requirements,
business rules, schema rulings, applied DDL, the published contract or an
accepted ADR already decide a point, this ADR follows it and names the source;
where they are silent, it takes the narrowest reading and lists the point
under Open items. No independent review is recorded by this ADR.

Supersedes: nothing. Every earlier ruling on the dashboard (contract 1.0.0
Dashboard, wire-rules.md propertyCode rule), bill money (ADR0020 D4, ADR0021
D4, ADR0022) and billing cycles (ADR0020 D3, ADR0027) stays in force.

## Context

What the documents already say:

- FR-016: "minimum dashboards: occupancy snapshot, billing-run result,
  condition/damage/repair history". UC-08 ("Read own statement or scoped
  dashboard"): "Fetch the authorized statement/dashboard inside scoped SQL and
  display derived totals". BR-MNT-04: dashboards read from retained records.
- Contract 1.9.0: `GET /v1/dashboard/summary?propertyCode` returns Dashboard
  {propertyCode, occupancy, pendingInspections, pendingMaintenanceTasks,
  restrictedSpaces}, roles admin and landlord, scope property. It carries no
  money. web/README.md records the gap: "GET /v1/dashboard/summary carries no
  billing figure, and GET /v1/bills has no propertyCode filter ... so the
  dashboard cannot show overdue bills or money owed for one property."
- Money is derived, never stored: BR-BILL-06 ("Bill totals and balances are
  derived, never typed or stored as columns"), BR-PAY-04 ("Balance is
  derived"), FR-005 ("Totals/statuses are derived on read"). The one
  derivation is the view v_bill_paid (migration 004, replaced in migration
  015 by ADR0021 D4): billed is the sum of the bill's lines (rent, utility,
  damage and adjustment, BR-BILL-07; a damage line is the ADR0023 verified
  charge on a final bill); balance = billed - paid + credit_forwarded -
  deposit_applied - credit_applied; status is paid when paid -
  credit_forwarded + deposit_applied + credit_applied reaches billed,
  partial when that sum is above zero, otherwise overdue when current_date is
  after the bill's due_date, else unpaid (BR-PAY-05, BR-PAY-07: "the clock
  moves unpaid to overdue on read"). Every statement read already returns
  these values (app/rent/statement-routes.ts).
- ADR0022: a credit refund owed (v_credit_refund status owed) is money owed
  to the tenant and is outside balance and total due.
- Billing cycles (migration 004, BR-BILL-08): one cycle per (property,
  period_start), period_start inclusive and period_end exclusive, due_date on
  or after billing_date, status open or posted. ADR0020 D3 and ADR0027: a run
  is the one posting of a cycle; it creates one regular bill per stay; a
  final bill (BR-STMT-01) also belongs to a cycle.
- Money on the wire is integer centavos with currency PHP (ADR0007,
  NFR-COR-001).
- Who may see property-wide money: the dashboard route is staff only (admin
  any property, landlord on a current grant, wire-rules.md). A tenant reads
  only its own statements and balance (PRD persona 3, BR-STMT-04, NFR-USE-004).

What the documents do not say: no requirement, business rule or use case
names which billing figures a dashboard shows, what "billing-run result"
contains, or which cycle a dashboard reports. Every ruling below is therefore
a choice, grounded where a source exists.

## Decisions

| # | Topic | Ruling | Grounding |
|---|---|---|---|
| D1 | What is added | Three billing figures for one property on the existing dashboard read: (1) the money still owed on the property's bills, (2) the overdue bills, and (3) the result of the property's latest posted billing run (billed and collected). No new path, query parameter, role or Problem code. Requirement trace: FR-016 (billing-run result) with FR-005 for the derived money; UC-08; no new requirement ID. The wire change is a contract minor version in its own PR. | CK's approval 2026-10-19; FR-016; UC-08; AGENTS.md prohibited 2 and 3 |
| D2 | Which bills | Every bill of the property, regular and final, through the bill's tenancy and its space leg (the same TENANCY_SPACE ancestry as the statement reads and the dashboard's inspection count). Bills of open and posted cycles both count: a bill is money owed once it exists, and no document excludes either. | BR-STMT-01 (regular and final); statement-routes.ts scope leg |
| D3 | Which money per bill | Exactly the v_bill_paid values, never a second formula: billed (all lines, so rent, utility shares, verified damage charges and adjustments of either sign count), balance (after payments, the part of a payment carried forward as credit, credit applied from an earlier overpayment, and deposit applied) and status. A credit refund owed to a tenant (ADR0022) is not counted anywhere: it is money owed to the tenant, outside balance. Deposits held are not counted: they are not bill money. | BR-BILL-06, BR-PAY-04, FR-005, ADR0021 D4, ADR0022 |
| D4 | Figure 1: still owed | outstandingCentavos is the sum of balance over the property's bills whose balance is above zero, and outstandingBills is how many such bills there are. A bill whose balance is below zero (possible only through a negative adjustment, an open gap in app/README.md) is not netted against other bills' debt. | BR-PAY-06 (never a negative balance); app/README.md adjustment gap |
| D5 | Figure 2: overdue | overdueBills counts the property's bills whose derived status is overdue, and overdueCentavos is the sum of their balance. The overdue rule is the one already applied on read by v_bill_paid (BR-PAY-05, BR-PAY-07): nothing has been settled on the bill and the database current_date is after its due_date. No second overdue rule is introduced, so the dashboard and `GET /v1/bills?status=overdue` agree bill for bill. | BR-PAY-05, BR-PAY-07; migration 015 v_bill_paid; NFR-COR-004 ("derived on read") |
| D6 | Figure 3: latest billing-run result | latestCycle is the property's posted billing cycle with the greatest period_start (UQ(property_id, period_start) makes it unique), or null when the property has no posted cycle. It carries cycleCode, periodStart, periodEnd (exclusive), dueDate, bills (how many bills of any kind belong to the cycle), billedCentavos (the sum of billed over those bills) and collectedCentavos (the sum of billed minus balance over those bills: what payments, credit applied and deposit applied have settled; the part of an overpayment carried forward as credit is not counted, because it settles a later bill). A posted cycle is chosen because posting is the run (ADR0020 D3, ADR0027); an open cycle has no run result yet. The latest cycle is chosen by period, not by the calendar date, so the figure stays filled between runs. | FR-016 (billing-run result); ADR0020 D3; ADR0027; BR-BILL-08; ADR0021 D4 |
| D7 | Wire shape | Dashboard gains the required object billing: {currency: "PHP", outstandingBills, outstandingCentavos, overdueBills, overdueCentavos, latestCycle}. Counts are nonnegative integers; outstanding and overdue amounts are nonnegative integer centavos; latestCycle is null or {cycleCode, periodStart, periodEnd, dueDate, bills, billedCentavos, collectedCentavos}, whose two amounts are SUM-derived integers (the statement aggregate shape, since a negative adjustment can lower a sum). The server always sends billing; a property with no bill reads zeros and latestCycle null. Adding a required response field follows the 1.3.0 and 1.9.0 precedents (an additive minor version; no path, field or code is removed). | ADR0007; contracts/zod aggregate and money shapes; CONTRIBUTING.md section 6 |
| D8 | Property scope and roles | Unchanged: the dashboard's propertyCode is required and checked against the caller's current grants before any figure is read (wire-rules.md); admin reads any property, a landlord only a granted one, and an ungranted or unknown code is the same 404 with no figure. A tenant still gets 403 from the route and the web shows no dashboard; property-wide money is never shown to a tenant. | wire-rules.md; role-visibility.md; BR-STMT-04; NFR-USE-004 |
| D9 | Time | "Overdue" uses the database current_date, the same clock v_bill_paid uses for every bill status, so a figure and a bill list read at the same moment agree. | migration 015; BR-PAY-07 |
| D10 | Storage and writes | No migration, no stored figure and no write: the figures are read from v_bill_paid, bill and billing_cycle inside the dashboard read. | BR-BILL-06; use-cases.md ("No GET mutates") |
| D11 | Web | The dashboard shows the three figures and links to the bills where payment is recorded; the exact layout is a web decision under docs/04-ui/design-language.md. Every amount shown is a server figure. | FR-016; design-language.md |

## Open items

- A partly paid bill past its due date reads partial, not overdue, under the
  applied v_bill_paid precedence (paid, then partial, then overdue). It is in
  "still owed" (D4) but not in "overdue" (D5). BR-PAY-05's wording lets
  "partial" and "overdue" overlap; changing the precedence is a view change
  that this ADR does not make.
- "Overdue" follows the database session's current_date (D9). No document
  says that the day boundary is Asia/Manila for bill status; the dashboard
  inherits whatever the bill reads do.
- GET /v1/bills still has no propertyCode filter, so the dashboard's link to
  the overdue bills opens the caller's whole bill list (every granted
  property), not the one property. A filter would be a separate contract
  change.
- "Collected" (D6) counts credit applied and deposit applied as well as
  payments; no document says whether a dashboard should show cash received
  in a period instead. A cash-by-date figure would read payment.paid_at and
  is not added.
- The latest posted cycle is chosen by period_start (D6). A property that
  posts a later cycle early shows that cycle; no document fixes when a run
  may be posted.
- A bill below zero after a negative adjustment (D4) is not counted in
  "still owed", but it still lowers billed and raises collected in its
  cycle's figure; the bound on negative adjustments stays an open gap in
  app/README.md.
- No trend, history or multi-property total is added (multi-property
  portfolio analytics is deferred, PRD section 4.3).
- The change log swap rule ("Nothing enters scope without a swap") is not
  applied: CK approved the addition, and no Must item is swapped out.

## Consequences

Three PRs follow this record, stacked: the contract PR (contract 1.10.0:
Dashboard gains the required billing object; wire-rules.md publishes D2 to
D9; the web contract types are regenerated; the dashboard read already fills
the object so that the app and web checks stay green on that head); the app PR
(tests on real PostgreSQL 16 for each figure, with credit, deposit apply,
damage and adjustment lines, open and posted cycles, scope and roles, and
mutation controls); and the web PR (the dashboard figures under the critique
loop). The golden numbers and the fixtures in db/seeds do not change.

Sources: CK's approval and delegation (2026-10-19); contracts/openapi.yaml
1.9.0 (Dashboard, GET /v1/dashboard/summary); contracts/wire-rules.md;
docs/01-requirements/prd.md (FR-005, FR-016, section 4.3);
docs/01-requirements/business-rules.md (BR-BILL-06, BR-BILL-07, BR-BILL-08,
BR-PAY-04 to BR-PAY-07, BR-STMT-01, BR-STMT-04, BR-MNT-04);
docs/01-requirements/use-cases.md (UC-08); docs/01-requirements/nfr.md
(NFR-COR-001, NFR-COR-004, NFR-USE-004); db/migrations/004_billing.sql and
015_credit_forward.sql (v_bill_paid); docs/decisions/0007, 0020, 0021, 0022,
0023 and 0027; docs/04-ui/role-visibility.md; app/README.md; web/README.md.

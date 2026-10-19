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

Amended 2026-10-19 (decided by Hark under delegation from CK 2026-10-19),
before contract 1.10.0 was released: CK asked that every bill past its due
date with money still owed, partly paid or not, count as overdue on the
dashboard and that the dashboard's link open the same bills. D1, D5 and D9
are rewritten, D12 is added, and the first three open items of the original
record are closed; see "Amendment: past-due bills" below.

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
| D1 | What is added | Three billing figures for one property on the existing dashboard read: (1) the money still owed on the property's bills, (2) the overdue bills, and (3) the result of the property's latest posted billing run (billed and collected). No new path, role or Problem code; GET /v1/bills gains two optional query parameters (D12). Requirement trace: FR-016 (billing-run result) with FR-005 for the derived money; UC-08; no new requirement ID. The wire change is a contract minor version in its own PR. | CK's approval 2026-10-19; FR-016; UC-08; AGENTS.md prohibited 2 and 3 |
| D2 | Which bills | Every bill of the property, regular and final, through the bill's tenancy and its space leg (the same TENANCY_SPACE ancestry as the statement reads and the dashboard's inspection count). Bills of open and posted cycles both count: a bill is money owed once it exists, and no document excludes either. | BR-STMT-01 (regular and final); statement-routes.ts scope leg |
| D3 | Which money per bill | Exactly the v_bill_paid values, never a second formula: billed (all lines, so rent, utility shares, verified damage charges and adjustments of either sign count), balance (after payments, the part of a payment carried forward as credit, credit applied from an earlier overpayment, and deposit applied) and status. A credit refund owed to a tenant (ADR0022) is not counted anywhere: it is money owed to the tenant, outside balance. Deposits held are not counted: they are not bill money. | BR-BILL-06, BR-PAY-04, FR-005, ADR0021 D4, ADR0022 |
| D4 | Figure 1: still owed | outstandingCentavos is the sum of balance over the property's bills whose balance is above zero, and outstandingBills is how many such bills there are. A bill whose balance is below zero (possible only through a negative adjustment, an open gap in app/README.md) is not netted against other bills' debt. | BR-PAY-06 (never a negative balance); app/README.md adjustment gap |
| D5 | Figure 2: overdue (amended) | overdueBills counts the property's bills that are past due, and overdueCentavos is the sum of their balance. A bill is past due when its v_bill_paid balance is above zero and its due_date is before the Asia/Manila calendar date of the read (D9), whether or not part of it is settled. This is BR-PAY-05's own overdue clause ("overdue if paid < due and now > due"), which a partly paid bill also meets; the money read is the D3 balance, so there is still no second money formula. The derived status (paid, partial, unpaid, overdue) is not changed: a partly paid bill past its due date still reads partial on every statement and is counted here. The dashboard link opens exactly these bills through D12. | BR-PAY-05, BR-PAY-07; FR-005; migration 015 v_bill_paid; CK 2026-10-19 |
| D6 | Figure 3: latest billing-run result | latestCycle is the property's posted billing cycle with the greatest period_start (UQ(property_id, period_start) makes it unique), or null when the property has no posted cycle. It carries cycleCode, periodStart, periodEnd (exclusive), dueDate, bills (how many bills of any kind belong to the cycle), billedCentavos (the sum of billed over those bills) and collectedCentavos (the sum of billed minus balance over those bills: what payments, credit applied and deposit applied have settled; the part of an overpayment carried forward as credit is not counted, because it settles a later bill). A posted cycle is chosen because posting is the run (ADR0020 D3, ADR0027); an open cycle has no run result yet. The latest cycle is chosen by period, not by the calendar date, so the figure stays filled between runs. | FR-016 (billing-run result); ADR0020 D3; ADR0027; BR-BILL-08; ADR0021 D4 |
| D7 | Wire shape | Dashboard gains the required object billing: {currency: "PHP", outstandingBills, outstandingCentavos, overdueBills, overdueCentavos, latestCycle}. Counts are nonnegative integers; outstanding and overdue amounts are nonnegative integer centavos; latestCycle is null or {cycleCode, periodStart, periodEnd, dueDate, bills, billedCentavos, collectedCentavos}, whose two amounts are SUM-derived integers (the statement aggregate shape, since a negative adjustment can lower a sum). The server always sends billing; a property with no bill reads zeros and latestCycle null. Adding a required response field follows the 1.3.0 and 1.9.0 precedents (an additive minor version; no path, field or code is removed). | ADR0007; contracts/zod aggregate and money shapes; CONTRIBUTING.md section 6 |
| D8 | Property scope and roles | Unchanged: the dashboard's propertyCode is required and checked against the caller's current grants before any figure is read (wire-rules.md); admin reads any property, a landlord only a granted one, and an ungranted or unknown code is the same 404 with no figure. A tenant still gets 403 from the route and the web shows no dashboard; property-wide money is never shown to a tenant. | wire-rules.md; role-visibility.md; BR-STMT-04; NFR-USE-004 |
| D9 | Time (amended) | "Past due" (D5, D12) compares the due date with the Asia/Manila calendar date at the moment of the read, (now() AT TIME ZONE 'Asia/Manila')::date, not the database session's current_date, so the day turns over at Manila midnight whatever the server's time zone. A bill due today is not past due (BR-PAY-05: now > due). Dates on the wire are Asia/Manila calendar dates already (ADR0020 D2 history dates; web dates in Asia/Manila). | BR-PAY-05; ADR0020 D2; app/rent/history-routes.ts manilaDate |
| D10 | Storage and writes | No migration, no stored figure and no write: the figures are read from v_bill_paid, bill and billing_cycle inside the dashboard read. | BR-BILL-06; use-cases.md ("No GET mutates") |
| D12 | Bill list filters | GET /v1/bills gains two optional query parameters. pastDue=true (the only accepted value) keeps the bills that are past due under D5 and D9. propertyCode keeps the bills of that property and narrows after scope, like the HistoryQuery and CycleQuery propertyCode (an ungranted or unknown code returns an empty page, never another property's bill). Both combine with the existing filters by AND. The dashboard's overdue link opens GET /v1/bills?pastDue=true&propertyCode={the dashboard's property}, so the list holds the same bills as overdueBills and the same total as overdueCentavos. status=overdue keeps its meaning (the derived status). | D5; D9; HistoryQuery and CycleQuery propertyCode (contract 1.2.0); CONTRIBUTING.md section 6 |
| D11 | Web | The dashboard shows the three figures and links to the bills where payment is recorded; the exact layout is a web decision under docs/04-ui/design-language.md. Every amount shown is a server figure. | FR-016; design-language.md |

## Amendment: past-due bills (2026-10-19)

Decided by Hark under delegation from CK 2026-10-19. The original D5 counted
only bills whose derived status is overdue. Under the v_bill_paid precedence
(paid, then partial, then overdue) a partly paid bill past its due date reads
partial, so it was in "still owed" but never in "overdue", and the landlord
did not see it as overdue money. Two designs were weighed:

- (a) Change the derived status so a partly paid bill past its due date reads
  overdue. Rejected. BR-PAY-05 lists partial and overdue as overlapping
  conditions without a precedence, ADR0021 D4 restated the applied order
  "partial ... otherwise overdue or unpaid as before", and NFR-COR-004 and
  U-STATE-1 name the four statuses. Changing the order is a migration of
  v_bill_paid, and the status is read by every statement and bill read
  (app/rent/statement-routes.ts, including the billing history), the
  tenant's own statement screens, the printable statement, the staff bill
  list and its status filter (web/src/pages/Statements.tsx, Print.tsx,
  Bills.tsx), the UAT script UAT-D-16-01 and the demo seed's partly paid
  bill; a tenant who has paid part of a bill would stop seeing "partly
  paid". Nothing in the requirements asks for that.
- (b) Keep the statuses and add the past-due notion beside them. Chosen: the
  dashboard's overdue figure is balance above zero and due date before the
  Asia/Manila date (D5, D9), and GET /v1/bills gains pastDue and propertyCode
  (D12) so the dashboard link opens the same bills. It is additive: no
  migration, no status change, no change to any existing read, and contract
  1.10.0 is still unreleased, so it lands in the same minor version.

The Manila day (D9) applies to the new past-due rule only; see Open items for
the derived status.

## Open items

- The derived status in v_bill_paid (overdue versus unpaid) still follows the
  database session's current_date (migration 015), so GET /v1/bills?status=
  overdue and the statement status can differ from the dashboard's past-due
  rule (D9) for the hours when the server's date and the Asia/Manila date
  differ. Moving the status to the Manila day is a view migration and is not
  made here.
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
Dashboard gains the required billing object and GET /v1/bills gains pastDue
and propertyCode (D12); wire-rules.md publishes D2 to D9 and D12; the web contract types are regenerated; the dashboard read already fills
the object so that the app and web checks stay green on that head); the app PR
(tests on real PostgreSQL 16 for each figure, with credit, deposit apply,
damage and adjustment lines, open and posted cycles, scope and roles, and
mutation controls); and the web PR (the dashboard figures under the critique
loop). The golden numbers and the fixtures in db/seeds do not change.

Sources: CK's approval and delegation (2026-10-19); CK's request that
past-due partly paid bills count as overdue (2026-10-19, the amendment); contracts/openapi.yaml
1.9.0 (Dashboard, GET /v1/dashboard/summary); contracts/wire-rules.md;
docs/01-requirements/prd.md (FR-005, FR-016, section 4.3);
docs/01-requirements/business-rules.md (BR-BILL-06, BR-BILL-07, BR-BILL-08,
BR-PAY-04 to BR-PAY-07, BR-STMT-01, BR-STMT-04, BR-MNT-04);
docs/01-requirements/use-cases.md (UC-08); docs/01-requirements/nfr.md
(NFR-COR-001, NFR-COR-004, NFR-USE-004); db/migrations/004_billing.sql and
015_credit_forward.sql (v_bill_paid); docs/decisions/0007, 0020, 0021, 0022,
0023 and 0027; docs/04-ui/role-visibility.md;
docs/07-testing/uat/uat-e2e-scripts.md (UAT-D-16-01); app/README.md; web/README.md.

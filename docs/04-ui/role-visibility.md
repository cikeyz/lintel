# Lintel Role Visibility

Date: 2026-10-13. Status: authored. The security capability matrix is authoritative.

Admin sees administrative and operational pages. Landlord sees operational pages only for granted properties. Tenant sees own statements/balance, own report filing and own report history. Maintenance is a responsibility inside landlord/admin; no fourth-role navigation. The internal worker has no interactive account or page.

Hiding an action is not authorization. Server SQL scopes every request/secondary ID and evidence read. Admin still uses the canonical repair/resolution/clearance guards; generic space editing cannot lift restrictions. Exports or future views cannot widen scope just because they are a different screen.

## Built screens (web/, 2026-10-19)

| Screen | Admin | Landlord | Tenant |
|---|---|---|---|
| Dashboard (`/dashboard`, the staff start page) | any property | granted properties | not shown; the route answers "Not available" |
| Deposit entry (`/stays/:tenancyCode/deposit`) | any stay | stays of granted properties | not shown |
| Post adjustment (dialog on `/bills/:billNumber`) | yes | granted properties | not shown |
| Printable statement | `/bills/:billNumber/print` | `/bills/:billNumber/print` | own statements at `/statements/:billNumber/print` |
| Payment receipt (`/bills/:billNumber/receipts/:reference`) | yes | granted properties | not shown (GET /v1/payments is staff only) |
| Change password (on `/account`) | own account | own account | own account |
| Maintenance tasks (`/maintenance`, Complete) | any property | granted properties | not shown; the route answers "Not available" |
| Maintenance schedules (`/maintenance/schedules`, New schedule, Edit, Generate task) | any property | granted properties | not shown; the route answers "Not available" |

The dashboard figures, deposit entries and receipts come from the scoped reads; an ungranted code is the server's 404 and the page says nothing is in the caller's properties. The print views render outside the app shell but behind the same session and role guard.

Sources: [security matrix](../03-architecture/security-privacy.md); [PRD](../01-requirements/prd.md); [page map](page-map.md).

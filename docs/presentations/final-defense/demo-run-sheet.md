# Lintel Defense Demo Run Sheet (draft)

Date: 2026-10-19. Status: DRAFT; not rehearsed. Length: 11 minutes of demo inside a 12 minute slot. It shows only behavior that is built at origin/main 76b76fc and uses the synthetic demo data. It explains decisions made elsewhere and sets none (presentations rank last in the source-of-truth order in AGENTS.md). The rehearsal log at the end is blank until a rehearsal happens.

Each segment names its UAT step, so a defense question about a segment points to a script in [uat-e2e-scripts.md](../../07-testing/uat/uat-e2e-scripts.md).

## Who does what

| Role | Seat | Does |
|---|---|---|
| Narrator | Standing, facing the panel | Speaks every segment, keeps time, takes questions after the demo |
| Driver S | Laptop, browser profile S (staff) | Admin sign-in, then landlord sign-in; every staff screen |
| Driver T | Same laptop, browser profile T (tenant), or a second laptop on the projector switch | Tenant sign-in and tenant screens |
| Terminal | Driver S, a terminal window already open | One prepared verify command; no typing of secrets on screen |

## Demo data the seed must provide

Take the exact codes from the demo seed README once merged. The sheet assumes:

- PROP-001 with U-1205 (BR1 four beds with AC, BR2 one bed with AC, BR3 one bed without AC), CYC-2026-09 posted, BILL-TEN-1205-01 at 5550 (core seed).
- One unpaid bill prepared for payment entry, with a later bill of the same stay so credit has somewhere to go.
- A closed stay with a pending move-out inspection whose assets have move-in records and one verified tenant-caused report (the screen fixture uses TEN-1205-02 and INSP-OUT-TEN-1205-02).
- A settled stay with a credit refund owed.
- Three accounts: admin, landlord granted PROP-001, tenant linked to the stay whose statement is shown.

## Pre-flight (not on the clock)

| When | Check | Reference |
|---|---|---|
| T-60 min | pg_dump -Fc of the demo database taken and kept in the gitignored backups folder | NFR-AVAIL-004 |
| T-30 min | Environment up from clean; python db/cli.py verify --stage core and --stage care pass; output left in the terminal scroll-back | UAT-D-17-01 |
| T-10 min | Both browser profiles signed out; zoom 100 percent at 1280x720 or larger; notifications off | NFR-COMP-002 |
| T-5 min | GET /v1/health ok and one occupancy page loads | NFR-AVAIL-003 |
| T-2 min | The prepared payment amount and transaction reference on a card beside Driver S | UAT-D-06-05 |

## Running order

| Clock | Segment | Driver | Show | Say (one line) | UAT steps |
|---|---|---|---|---|---|
| 0:00-0:45 | Problem | Narrator | Title screen | Shared condo rooms change tenants and share costs; Lintel tracks who occupies each space, what each owes and the condition of what they used | none |
| 0:45-1:45 | Roles and sign-in | S | Sign in as admin, open Account; sign out; sign in as landlord | One app, three roles; the landlord sees only granted properties | UAT-D-01-01, UAT-D-01-04 |
| 1:45-2:45 | Spaces and occupancy | S | Properties, PROP-001, U-1205, its rooms and beds; Occupancy | Capacity is derived from rooms; availability is computed from current stays, never typed | UAT-D-03-01, UAT-D-03-02 |
| 2:45-4:00 | Bills and the 5550 trace | S | Bills, BILL-TEN-1205-01: rent 4000, common 500, AC 600, water 200, internet 250, total 5550 | Every utility line carries its rule; core utilities come to 1100 per master-bedroom tenant, 1400 for BR2 and 500 for BR3 (A1, A2) | UAT-D-05-04, UAT-D-05-05 |
| 4:00-5:15 | Payment and credit | S | The prepared unpaid bill: record a partial payment, then an amount above the remaining due | Several payments per bill; an overpayment is kept in full and carried forward as credit to the next bill (ADR0021) | UAT-D-06-02, UAT-D-06-05 |
| 5:15-6:15 | Tenant view | T | Sign in as tenant: Statements, one statement with credit lines; type /bills in the address bar | The tenant sees only its own statements; staff screens are not available | UAT-D-07-01, UAT-D-07-02, UAT-D-01-04 |
| 6:15-8:30 | Move-out inspection and damage charge | S | Inspections, the pending move-out inspection: move-in record beside move-out, Record condition on the last asset, Mark inspection performed, Record damage charge with the verified tenant-caused report | The charge needs a performed move-out inspection and a verified tenant-caused report; it posts one line to the final bill; normal wear is never offered (ADR0023, ADR0024) | UAT-D-08-06, UAT-D-10-01, UAT-D-10-02 |
| 8:30-9:30 | Final bill and refund | S then T | The final bill with the damage line and the credit refunds panel; record the payout; tenant statement shows the refund | Leftover credit is the tenant's and is refunded, never forfeited (ADR0022) | UAT-D-10-06, UAT-D-11-05, UAT-D-11-06 |
| 9:30-10:15 | Integrity | Terminal | Scroll back to the verify output: A1, A2, A6 and the care assertions | The money gate is checked by the database, not by the slide | UAT-D-17-01, UAT-D-05-09 |
| 10:15-11:00 | What is not built | Narrator | One slide listing the gaps | Billing run engine, transfer, restriction and clearance writes, maintenance writes and reminders are specified and not built; their UAT steps are Blocked | UAT-D-05-06, UAT-D-12-01 |
| 11:00-12:00 | Buffer | Narrator | Hold on the final bill | Slack for one recovery; then questions | none |

## If something goes wrong

| Symptom | Do | Do not |
|---|---|---|
| A page shows signed out | Sign in again in that profile and continue from the same segment | Explain the session rules on the clock |
| A refusal appears (409 or 422) | Read the server reason on screen aloud; it is the designed answer | Retry with changed data to force a pass |
| The payment segment fails | Show the bill's existing payments and move on | Edit data in the database |
| The inspection is already performed | Open the recorded damage charge and narrate it | Re-seed during the demo |
| The API or database is down | Switch to the local PostgreSQL 16 fallback restored from the T-60 dump (NFR-AVAIL-002); skip to the integrity segment if time is short | Show screenshots as if live |

## Rehearsal log

| Rehearsal | Date | Duration | Segments over time | Issues | Run by |
|---|---|---|---|---|---|
| 1 |  |  |  |  |  |
| 2 |  |  |  |  |  |

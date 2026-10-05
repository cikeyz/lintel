# RENTRACK PRD - Group 4

Source: `Group-4-RENTRACK-Proposal.md` Slides 2-7, Joint Concept sec 5/8/11/13. IM Mod2 (modeling), Mod4 (SQL), Mod5 (transactions).

## 1. Problem

Landlords of shared condo student units cannot answer consistently: who occupies which space, what each tenant owes, how shares were divided, whether a vacancy is ready. Arrangements vary per tenant (solo studio, shared studio, private room, shared bedroom, bed space) while commons are shared and some rooms have AC.

## 2. Users

- Landlord / property admin (primary): configures spaces, rates, rules; runs billing; reads statements and history.
- Admin / staff: same plus overrides, audit view, user management.
- Tenant: read-only statement view (own bills only).

## 3. Objectives (from Slide 3)

1. Relational DB for Property > Unit > Room > BedSpace > Tenant > Tenancy.
2. Occupancy at unit and room level with capacity enforcement and assignment history.
3. Monthly rent automation; status computed from bills and payments.
4. Configurable utility allocation; rule recorded per charge.
5. Transparent statements plus occupancy and billing history reports.
6. REST integration with DORMCARE for inspections, verified charges, restrictions.

## 4. Functional requirements

- FR1 Spaces: CRUD Property, Unit, Room, BedSpace with capacity per room/space.
- FR2 Tenancy: assign tenant to unit/room/bed with move-in, expected move-out, rate, deposit, status. Close old row on transfer, never UPDATE history in place.
- FR3 Rent: generate per active tenancy on billing date. Support multiple payments per bill, carried balances, transaction reference UNIQUE.
- FR4 Allocation: 3 scopes (unit-shared, room-shared, individual) x 5 methods (included, equal, room-based, occupancy-day, fixed). Store rule_name + params per allocation row.
- FR5 Statements: per tenant per cycle showing rent + each utility line with rule + previous balance = total due. Balances derived by SUM, never typed.
- FR6 History: occupancy, billing, payment ledgers append-only.
- FR7 Integration: send inspection request on move-out; ingest verified charge to final statement; apply restriction/clearance to space availability. Separate DBs, REST only.
- FR8 Auth: landlord/admin RBAC with per-property scope predicate. Service auth for DORMCARE calls.

## 5. Non-functional

- Correctness over speed. Billing batch is one ACID unit (BEGIN/COMMIT/ROLLBACK, IM Mod5).
- Integer centavo money math, Largest Remainder, zero-variance SUM(alloc) = charge.
- Idempotent runs: UNIQUE(cycle, tenancy, item) + Idempotency-Key + outbox/inbox.
- Offline-capable demo: static web dist plus seeded fixture fallback.

## 6. Out of scope (Slide 7 + Concept sec 11)

No marketplace, no IoT/smart meters, no auto legal fault, no fairness claims, no replacing condo admin or agreements, no unjustified AI, no shared DB with DORMCARE.

## 7. Acceptance (must all pass before defense)

- A1 Unit 1205 split: common 3000/6 = 500 each; master AC 2400/4 = 600 each; Bed2 AC 900 x1. Totals 1100/1400/500.
- A2 Statement 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line.
- A3 Double billing run yields zero dupes.
- A4 Over-capacity insert rejected; overlapping bed stay rejected.
- A5 Move-out flow: request sent, verified charge lands on final statement, restriction blocks re-assignment, clearance restores it.
- A6 SUM(allocations) = charge total for every charge, zero rows mismatch.

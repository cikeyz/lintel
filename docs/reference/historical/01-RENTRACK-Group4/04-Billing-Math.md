# RENTRACK Billing Math - Group 4

Source: Proposal Slide 6, Concept sec 5.5-5.8. IM Mod4 (SUM, GROUP BY), Mod5 (atomicity).

## 1. Scopes

- unit-shared: water, internet, common electricity. Denominator = all active occupants of unit.
- room-shared: bedroom AC. Denominator = occupants of that room only.
- individual: key replacement, verified DORMCARE damage. Assigned to one tenant, never split.

Guard: room and individual charges must never fall into the unit denominator. Enforce by scope CHECK + room FK when scope = room.

## 2. Methods (landlord-configured, rule stored per row)

1. included: no separate charge.
2. equal: total / active count in scope.
3. room-based: total / occupants of room.
4. occupancy-day: total x days_present / total_days in scope.
5. fixed: configured amount or pct. Validate amounts sum to charge total, pct sums to 100.

## 3. Exactness rules

- Integer centavos in code, NUMERIC(12,2) in DB, never float.
- Largest Remainder (Hamilton): floor each share, distribute leftover cents by largest fractional remainder, tiebreak tenancy_id ASC. Guarantees SUM(shares) = total.
- Vacancy: denominator = active occupants only. Zero-occupant cycle bills nothing (landlord-absorbed, flagged). Maintenance-restricted beds excluded same as vacant.
- Corrections are reversals/new rows, never UPDATE posted allocations.
- Zero-variance invariant per charge in one tx: SUM(utility_allocation) = utility_charge total, else ROLLBACK.
- States from SUM: paid if paid >= due; partial if 0 < paid < due; unpaid if paid = 0 and now <= due date; overdue if paid < due and now > due date.

## 4. Worked examples (Unit 1205, 6 occupants)

- Common 3000/6 = 500 each. Master AC 2400/4 = 600 each. Bed2 AC 900/1 = 900.
- Master tenant: 500 + 600 = 1100. Bed2 tenant: 500 + 900 = 1400. Bed3 tenant: 500 + 0 = 500.
- Statement: 4000 rent + 500 shared + 600 room AC + 200 water + 250 internet + 0 prev = 5550.
- Remainder case: 120500c / 6 = 20083c rem 2. Two tenants get 20084c (200.84), four get 20083c (200.83). Float shortcut 200.83 x 6 = 1204.98 fails reconciliation by 2c.

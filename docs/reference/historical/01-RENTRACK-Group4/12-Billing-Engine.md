# 12 - RENTRACK Billing Engine Design - Group 4

Source: PRD FR3/FR4, `04-Billing-Math.md`, Architecture sec 3, Data-Model sec 3, IM Mod5. Track 5 (muse-spark).

## 1. Money representation

Code: integer centavos (`total_c`, `share_c`), TypeScript canonical, no float at any step. DB: `NUMERIC(12,2)`, conversion only at write (`c/100.0`) and read (`ROUND(x*100)`). Balances and states derived on read: `due = SUM(items)`, `paid = SUM(payments)`; paid if paid >= due; partial if 0 < paid < due; unpaid if paid = 0 and now <= due; overdue if paid < due and now > due. Corrections: reversal/new row only, never UPDATE posted items or allocations.

## 2. Inputs per charge

`charge_id, cycle_id, scope (unit/room/individual), room_id NULL|set, total_c INT, method (included/equal/room/occupancy_day/fixed), params JSONB, rule_name, item_key`. Denominator snapshot per run: active tenancies overlapping cycle, status active, bed unrestricted. Restricted beds excluded same as vacant.

## 3. Methods

included: no items, no allocations; statement logs `included in rent (0.00)`. equal: `base = floor(total_c/N)`, `r = total_c - base*N`, Largest Remainder over equal weights; N allocation rows. room: identical with room-only denominator M (`charge.room_id`); M rows. occupancy_day: `exact[i] = total_c*d[i]/D`, `floor`, `r` by largest fraction; rows + `inputs_snapshot {d[i], D}`. fixed amount: `share = amount_c` exactly, validate SUM = total; fixed pct: `exact = total*pct_bp/10000`, floor + Remainder; snapshot `{amount_c | pct_bp}`.

## 4. Largest Remainder + tiebreak (canonical)

```
function largest_remainder(total_c, weights_num[], weights_den):
  for each i: q = (total_c*weights_num[i]) // weights_den; rem = % weights_den
  r = total_c - sum(floor); order = sort by (-rem, tenancy_id ASC)
  share = floor; for k in 0..r-1: share[order[k]] += 1
  assert sum(share) == total_c
```

equal/room: weights 1, den N/M. occupancy_day: weights d[i], den D. fixed pct: weights pct_bp, den 10000. Tiebreak `tenancy_id ASC` = byte-identical reruns. Post-condition per charge: `SUM(amount_c) = total_c` else ROLLBACK whole batch (A6).

## 5. Vacancy / zero guard

`if N == 0 or D == 0`: write zero-amount vacancy-flag item, no allocation rows, flag cycle_unit vacant/landlord-absorbed, CONTINUE. Never divide, never ROLLBACK the batch. Single-occupant room charge allocates full amount (individual-equivalent, keeps room scope audit).

## 6. Scope-leak guards

DB CHECK scope enum + room-iff-room_id. Allocation FKs + UQ (charge, tenancy). App asserts before INSERT: unit charge targets all unit actives; room charge targets room actives only; individual exactly one row = full total. Denominator queries scope-parameterized (unit/room/individual WHERE), never a global list. Row-count or sum mismatch aborts charge and rolls back batch.

## 7. Run tx boundary (one COMMIT, IM Mod5 atomicity, never across HTTP)

`BEGIN; SELECT cycle FOR UPDATE;` fast-path exit if already billed; snapshot occupants; in-memory rent + shares; `INSERT bill + bill_item (UQ cycle/tenancy/item) + allocation (UQ charge/tenancy) + outbox;` zero-variance check per charge; `UPDATE cycle status=billed; COMMIT;` ROLLBACK on any exception/CHECK/UNIQUE/EXCLUDE/variance fail. Lock order: cycle, bill, items, allocations, outbox. HTTP/DORMCARE/reminders only from outbox worker after COMMIT.

## 8. Double-run safety

Cycle `FOR UPDATE` serializes concurrent runs; second sees `billed` and exits zero-write (A3). UNIQUEs catch strays. API Idempotency-Key mapped to (key, cycle); repeat returns original. Inbox event_id PK is separate (DORMCARE dedup).

## 9. Payment path

`BEGIN; SELECT bill FOR UPDATE;` recompute due/paid as SUMs; `INSERT payment (txn ref UNIQUE); COMMIT;` ROLLBACK on dup ref or amount<=0. Multiple payments per bill; carried balances flow as next-cycle `previous balance` line; no `UPDATE bill SET balance`; overpayment becomes credit forward.

## 10. Overdue / reminder job

Read-only scan (no locks): bills paid < due and now > due. Per (cycle, tenancy, date): `INSERT outbox (event_id=hash(cycle,tenancy,date), topic=reminder) ON CONFLICT DO NOTHING` = exactly-once per day. Worker sends post-commit. States need no writes (clock transitions unpaid to overdue on read).

## 11. Worked examples

1205 split (A1): common 300000c/6 = 50000c x6 r=0; master AC 240000c/4 = 60000c x4; Bed2 90000c/1. Totals master 110000c (1100.00), Bed2 140000c (1400.00), Bed3 50000c (500.00); variance sums match. Statement 5550 (A2): 400000+50000+60000+20000+25000+0 = 555000c, each line rule+params. Remainder 1000.00/3: base 33333 r=1, tiebreak lowest tenancy_id gets 33334c; float 333.33x3=999.99 forbidden. Remainder 1205.00/6: base 20083 r=2, two lowest get 20084c.

## 12. Edge table

Mid-cycle move-in: occupancy_day prorates by d[i], equal/room ignore days; snapshot uses stay OVERLAPS cycle; inputs stored. Transfer: close old + open new rows, each leg prorated by its room; EXCLUDE blocks overlap. Restriction: bed excluded from N/M/D, shares recomputed smaller, 0 to restricted bed; clearance restores eligibility, no retroactive rebill. Zero occupants: bill nothing, flag. Late verified damage: individual scope full total as new item in original/final cycle, separate tx with inbox dedup. Double run: block on FOR UPDATE, ROLLBACK + return existing. Overlap: EXCLUDE aborts (A4). Over-capacity: count check aborts (A4). Fixed sums mismatch: validation fails, batch ROLLBACK while cycle open.

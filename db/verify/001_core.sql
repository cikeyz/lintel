-- FR-001/003/004/005/006: fixed September snapshot, also valid after run 2.
-- These read-only queries check persisted fixture facts, not a billing engine.
BEGIN READ ONLY;
WITH room_occupancy AS (
 SELECT r.room_code,r.capacity,count(t.tenancy_id) AS occupants
 FROM room r JOIN rental_unit u USING(unit_id)
 LEFT JOIN tenancy t ON t.status<>'cancelled' AND t.stay@>'2026-09-15'::date
   AND (t.room_id=r.room_id OR t.bed_space_id IN(SELECT b.bed_space_id FROM bed_space b WHERE b.room_id=r.room_id))
 WHERE u.unit_code='U-1205' GROUP BY r.room_id,r.room_code,r.capacity
), variance AS (
 SELECT c.charge_id FROM utility_charge c LEFT JOIN utility_allocation a USING(charge_id)
 GROUP BY c.charge_id,c.amount HAVING c.amount IS DISTINCT FROM coalesce(sum(a.amount),0)
), duplicates AS (
 SELECT bill_id::text FROM bill_item GROUP BY bill_id,item_key HAVING count(*)>1
 UNION ALL SELECT charge_id::text FROM utility_allocation GROUP BY charge_id,tenancy_id HAVING count(*)>1
 UNION ALL SELECT cycle_id::text FROM bill GROUP BY cycle_id,tenancy_id,kind HAVING count(*)>1
 UNION ALL SELECT event_key FROM outbox GROUP BY event_key HAVING count(*)>1
), per_tenant AS (
 SELECT t.tenancy_code,sum(a.amount) AS total FROM utility_allocation a JOIN utility_charge c USING(charge_id)
 JOIN tenancy t ON t.tenancy_id=a.tenancy_id WHERE c.utility_type IN ('electricity','aircon')
 AND t.tenancy_code IN('TEN-1205-01','TEN-1205-05','TEN-1205-06') GROUP BY t.tenancy_code
), recurrence AS (
 SELECT a.asset_code,c.category_code,count(*) AS reports FROM damage_report d JOIN property_asset a USING(asset_id)
 JOIN issue_category c USING(issue_category_id)
 WHERE d.reported_at>='2026-09-30T00:00:00Z'::timestamptz-interval '6 months'
 AND d.reported_at<'2026-10-01T00:00:00Z'::timestamptz GROUP BY a.asset_code,c.category_code HAVING count(*)>=3
), checks AS (
 SELECT 'Q1a: U-1205 room occupancy at 2026-09-15' AS probe,
   (SELECT jsonb_agg(to_jsonb(o) ORDER BY room_code) FROM room_occupancy o) AS observed,
   (SELECT string_agg(occupants||'/'||capacity,',' ORDER BY room_code)='4/4,1/1,1/1' FROM room_occupancy) AS ok
 UNION ALL SELECT 'Q1b: no over-capacity room at the fixed instant',to_jsonb(count(*)),count(*)=0 FROM room_occupancy WHERE occupants>capacity
 UNION ALL SELECT 'A1: master/BR2/BR3 core shares',jsonb_object_agg(tenancy_code,total),
   count(*)=3 AND bool_and(total=CASE tenancy_code WHEN 'TEN-1205-01' THEN 1100 WHEN 'TEN-1205-05' THEN 1400 ELSE 500 END) FROM per_tenant
 UNION ALL SELECT 'A1: core electricity and AC total',to_jsonb(sum(a.amount)),sum(a.amount)=6300
   FROM utility_allocation a JOIN utility_charge c USING(charge_id) WHERE c.utility_type IN('electricity','aircon')
 UNION ALL SELECT 'A6: all five charges total',to_jsonb(sum(amount)),sum(amount)=9000 FROM utility_charge
 UNION ALL SELECT 'A2: original regular statement and stored lines',jsonb_build_object('billed',v.billed,'lines',count(i.*)),v.billed=5550 AND count(i.*)=5
   FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) JOIN bill_item i USING(bill_id)
   WHERE t.tenancy_code='TEN-1205-01' AND v.kind='regular' GROUP BY v.bill_id,v.billed
 UNION ALL SELECT 'Q2: charge-level allocation mismatches including unallocated charges',to_jsonb(count(*)),count(*)=0 FROM variance
 UNION ALL SELECT 'Q3: duplicate bill/item/share/reminder groups',to_jsonb(count(*)),count(*)=0 FROM duplicates
 UNION ALL SELECT 'Q4b: same-tenant noncancelled stay overlaps',to_jsonb(count(*)),count(*)=0 FROM tenancy a JOIN tenancy b
   ON a.tenant_id=b.tenant_id AND a.tenancy_id<b.tenancy_id AND a.stay&&b.stay AND a.status<>'cancelled' AND b.status<>'cancelled'
 UNION ALL SELECT 'Q10: same asset/category recurring at 2026-09-30',coalesce(jsonb_agg(to_jsonb(r)),'[]'),
   count(*)=1 AND bool_and(asset_code='ASSET-U-2101-BR1-B1' AND category_code='CAT-PLUMBING' AND reports=3) FROM recurrence r
 UNION ALL SELECT 'FR-014: one scheduled pending task, derived overdue at 2026-09-30',
   jsonb_build_object('tasks',count(*),'overdue',count(*) FILTER(WHERE due_date<'2026-09-30'::date AND t.status='pending')),
   count(*)=1 AND count(*) FILTER(WHERE due_date<'2026-09-30'::date AND t.status='pending')=1
   FROM upkeep_task t JOIN maintenance_schedule s USING(schedule_id) WHERE s.schedule_code='SCHED-EXTRA-01'
 UNION ALL SELECT 'BR-PAY-06: credit consumption within each credit and each bill due (ADR0021, ADR0022 D2)',
   jsonb_build_object('overConsumedCredits',(SELECT count(*) FROM payment p WHERE p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)<0),
     'negativeBalances',(SELECT count(*) FROM v_bill_paid WHERE balance<0 AND (credit_applied>0 OR credit_forwarded>0)),
     'creditsOnEarlierBills',(SELECT count(*) FROM credit_use a JOIN payment p USING(payment_id) JOIN bill sb ON sb.bill_id=p.bill_id
       JOIN bill nb ON nb.bill_id=a.bill_id JOIN tenancy nt ON nt.tenancy_id=nb.tenancy_id
       WHERE a.use_kind='bill_apply' AND (nb.tenancy_id<>sb.tenancy_id OR ((nb.issue_date,nb.bill_id)<=(sb.issue_date,sb.bill_id) AND nt.status<>'ended')))),
   NOT EXISTS(SELECT 1 FROM payment p WHERE p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)<0)
   AND NOT EXISTS(SELECT 1 FROM v_bill_paid WHERE balance<0 AND (credit_applied>0 OR credit_forwarded>0))
   AND NOT EXISTS(SELECT 1 FROM credit_use a JOIN payment p USING(payment_id) JOIN bill sb ON sb.bill_id=p.bill_id
     JOIN bill nb ON nb.bill_id=a.bill_id JOIN tenancy nt ON nt.tenancy_id=nb.tenancy_id
     WHERE a.use_kind='bill_apply' AND (nb.tenancy_id<>sb.tenancy_id OR ((nb.issue_date,nb.bill_id)<=(sb.issue_date,sb.bill_id) AND nt.status<>'ended')))
 UNION ALL SELECT 'ADR0022: refunds equal their parts, belong to ended settled tenancies and leave no credit unoffset or unrefunded',
   jsonb_build_object('partMismatches',(SELECT count(*) FROM credit_refund r WHERE r.amount<>(SELECT coalesce(sum(x.amount),0) FROM credit_use x WHERE x.refund_id=r.refund_id AND x.use_kind='refund_part')),
     'partsAcrossTenancies',(SELECT count(*) FROM credit_use x JOIN credit_refund r USING(refund_id) JOIN payment p ON p.payment_id=x.payment_id JOIN bill b ON b.bill_id=p.bill_id WHERE x.use_kind='refund_part' AND b.tenancy_id<>r.tenancy_id),
     'refundsBeforeSettlement',(SELECT count(*) FROM credit_refund r JOIN tenancy t USING(tenancy_id) WHERE t.status<>'ended'
       OR NOT EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.tenancy_id=r.tenancy_id AND d.kind='settlement')),
     'openCreditBesideUnpaidBills',(SELECT count(DISTINCT t.tenancy_id) FROM tenancy t JOIN bill b USING(tenancy_id) JOIN payment p USING(bill_id) WHERE t.status='ended'
       AND p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)>0 AND EXISTS(SELECT 1 FROM v_bill_paid v WHERE v.tenancy_id=t.tenancy_id AND v.balance>0)),
     'openCreditOnSettledPools',(SELECT count(DISTINCT t.tenancy_id) FROM tenancy t JOIN bill b USING(tenancy_id) JOIN payment p USING(bill_id) WHERE t.status='ended'
       AND p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)>0 AND EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.tenancy_id=t.tenancy_id AND d.kind='settlement'))),
   NOT EXISTS(SELECT 1 FROM credit_refund r WHERE r.amount<>(SELECT coalesce(sum(x.amount),0) FROM credit_use x WHERE x.refund_id=r.refund_id AND x.use_kind='refund_part'))
   AND NOT EXISTS(SELECT 1 FROM credit_use x JOIN credit_refund r USING(refund_id) JOIN payment p ON p.payment_id=x.payment_id JOIN bill b ON b.bill_id=p.bill_id WHERE x.use_kind='refund_part' AND b.tenancy_id<>r.tenancy_id)
   AND NOT EXISTS(SELECT 1 FROM credit_refund r JOIN tenancy t USING(tenancy_id) WHERE t.status<>'ended'
       OR NOT EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.tenancy_id=r.tenancy_id AND d.kind='settlement'))
   AND NOT EXISTS(SELECT 1 FROM tenancy t JOIN bill b USING(tenancy_id) JOIN payment p USING(bill_id) WHERE t.status='ended'
       AND p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)>0 AND EXISTS(SELECT 1 FROM v_bill_paid v WHERE v.tenancy_id=t.tenancy_id AND v.balance>0))
   AND NOT EXISTS(SELECT 1 FROM tenancy t JOIN bill b USING(tenancy_id) JOIN payment p USING(bill_id) WHERE t.status='ended'
       AND p.credit_forwarded_amount>0 AND lintel_credit_open(p.payment_id)>0 AND EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.tenancy_id=t.tenancy_id AND d.kind='settlement'))
 UNION ALL SELECT 'broader demo counts: units/rooms/beds/tenants',jsonb_build_array(
   (SELECT count(*) FROM rental_unit),(SELECT count(*) FROM room),(SELECT count(*) FROM bed_space),(SELECT count(*) FROM tenant)),
   (SELECT count(*) FROM rental_unit)=5 AND (SELECT count(*) FROM room)=9 AND (SELECT count(*) FROM bed_space)=20 AND (SELECT count(*) FROM tenant)=20
)
SELECT json_agg(row_to_json(c) ORDER BY probe) FROM checks c;
COMMIT;

-- Scratch experiment only; preserve all scope checks when implementing.
WITH relevant_tenancies AS MATERIALIZED (
      SELECT DISTINCT bl.tenancy_id FROM bill bl JOIN billing_cycle bc ON bc.cycle_id = bl.cycle_id
  JOIN tenancy t ON t.tenancy_id = bl.tenancy_id 
  LEFT JOIN bed_space b ON b.bed_space_id = t.bed_space_id
  LEFT JOIN room r ON r.room_id = coalesce(t.room_id, b.room_id)
  JOIN rental_unit u ON u.unit_id = coalesce(t.unit_id, r.unit_id)
  JOIN property p ON p.property_id = u.property_id JOIN tenant tn ON tn.tenant_id = t.tenant_id WHERE TRUE AND p.property_code = 'AUDIT-P-1'),
    relevant_bills AS MATERIALIZED (
      SELECT b.* FROM bill b JOIN relevant_tenancies t USING(tenancy_id)),
    scoped_items AS (SELECT x.bill_id,sum(x.amount) billed FROM bill_item x JOIN relevant_bills b USING(bill_id) GROUP BY x.bill_id),
        scoped_payments AS (SELECT x.bill_id,sum(x.amount) paid FROM payment x JOIN relevant_bills b USING(bill_id) GROUP BY x.bill_id),
        scoped_deposits AS (SELECT x.bill_id,sum(x.amount) deposit_applied FROM deposit_settlement x JOIN relevant_bills b USING(bill_id) WHERE x.kind='deposit_apply' GROUP BY x.bill_id),
        scoped_applied AS (SELECT x.bill_id,sum(x.amount) credit_applied FROM credit_application x JOIN relevant_bills b USING(bill_id) GROUP BY x.bill_id),
        scoped_forwarded AS (SELECT y.bill_id,sum(x.amount) credit_forwarded FROM payment_credit x JOIN payment y USING(payment_id) JOIN relevant_bills b ON b.bill_id=y.bill_id GROUP BY y.bill_id),
        amounts AS MATERIALIZED (
          SELECT b.*,coalesce(i.billed,0) billed,coalesce(p.paid,0) paid,
            coalesce(d.deposit_applied,0) deposit_applied,coalesce(a.credit_applied,0) credit_applied,
            coalesce(f.credit_forwarded,0) credit_forwarded
          FROM relevant_bills b LEFT JOIN scoped_items i USING(bill_id) LEFT JOIN scoped_payments p USING(bill_id)
            LEFT JOIN scoped_deposits d USING(bill_id) LEFT JOIN scoped_applied a USING(bill_id)
            LEFT JOIN scoped_forwarded f USING(bill_id)),
            scoped_money AS MATERIALIZED (
      SELECT *, billed-paid+credit_forwarded-deposit_applied-credit_applied AS balance,
        CASE WHEN paid-credit_forwarded+deposit_applied+credit_applied>=billed THEN 'paid'
             WHEN paid-credit_forwarded+deposit_applied+credit_applied>0 THEN 'partial'
             WHEN (now() AT TIME ZONE 'Asia/Manila')::date>due_date THEN 'overdue'
             ELSE 'unpaid' END status FROM amounts)
    
  SELECT bl.bill_id::text AS bill_id, bl.bill_number, bc.cycle_code, t.tenancy_code, bl.kind, bl.issue_date::text AS issue_date, bl.due_date::text AS due_date,
         ((v.billed) * 100)::bigint::text AS billed, ((v.paid) * 100)::bigint::text AS paid, ((v.deposit_applied) * 100)::bigint::text AS deposit_applied,
         ((v.balance) * 100)::bigint::text AS balance, ((v.credit_applied) * 100)::bigint::text AS credit_applied, ((v.credit_forwarded) * 100)::bigint::text AS credit_forwarded,
         ((coalesce((SELECT sum(pv.balance) FROM scoped_money pv WHERE pv.tenancy_id = bl.tenancy_id
           AND (pv.issue_date, pv.bill_id) < (bl.issue_date, bl.bill_id)), 0)) * 100)::bigint::text AS previous,
         ((coalesce((SELECT sum(cr.amount) FROM v_credit_refund cr WHERE cr.tenancy_id = bl.tenancy_id AND cr.status = 'owed'), 0)) * 100)::bigint::text AS refund_owed,
         ((coalesce((SELECT sum(lintel_credit_open(pc.payment_id)) FROM payment_credit pc WHERE pc.tenancy_id = bl.tenancy_id), 0)) * 100)::bigint::text AS credit_balance,
         v.status, p.property_name, tn.full_name AS tenant_name, p.address_line, p.city,
         CASE WHEN t.bed_space_id IS NOT NULL THEN 'bed' WHEN t.room_id IS NOT NULL THEN 'room' ELSE 'unit' END AS stay_kind,
         u.unit_code, r.room_code, r.room_label, b.space_code, b.space_label
  FROM bill bl JOIN scoped_money v ON v.bill_id = bl.bill_id JOIN billing_cycle bc ON bc.cycle_id = bl.cycle_id
  JOIN tenancy t ON t.tenancy_id = bl.tenancy_id 
  LEFT JOIN bed_space b ON b.bed_space_id = t.bed_space_id
  LEFT JOIN room r ON r.room_id = coalesce(t.room_id, b.room_id)
  JOIN rental_unit u ON u.unit_id = coalesce(t.unit_id, r.unit_id)
  JOIN property p ON p.property_id = u.property_id JOIN tenant tn ON tn.tenant_id = t.tenant_id WHERE TRUE AND p.property_code = 'AUDIT-P-1' ORDER BY bl.created_at, bl.bill_id LIMIT 25 OFFSET 0;

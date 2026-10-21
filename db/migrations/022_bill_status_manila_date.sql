-- Migration 022: the derived bill status turns overdue on the Asia/Manila calendar date (ADR0035 D1, D2, D4).
-- Requirements: FR-005,FR-016; BR-PAY-05,BR-PAY-07; INV-DERIV-001.
-- DOWN: CREATE OR REPLACE VIEW v_bill_paid AS WITH items AS (SELECT bill_id,sum(amount) billed FROM bill_item GROUP BY bill_id), payments AS (SELECT bill_id,sum(amount) paid FROM payment GROUP BY bill_id), deposits AS (SELECT bill_id,sum(amount) deposit_applied FROM deposit_settlement WHERE kind='deposit_apply' GROUP BY bill_id), applied AS (SELECT bill_id,sum(amount) credit_applied FROM credit_application GROUP BY bill_id), forwarded AS (SELECT p.bill_id,sum(c.amount) credit_forwarded FROM payment_credit c JOIN payment p USING(payment_id) GROUP BY p.bill_id) SELECT b.bill_id,b.bill_number,b.cycle_id,b.tenancy_id,b.kind,b.issue_date,b.due_date, coalesce(i.billed,0) billed,coalesce(p.paid,0) paid,coalesce(d.deposit_applied,0) deposit_applied, coalesce(i.billed,0)-coalesce(p.paid,0)+coalesce(f.credit_forwarded,0)-coalesce(d.deposit_applied,0)-coalesce(a.credit_applied,0) balance, CASE WHEN coalesce(p.paid,0)-coalesce(f.credit_forwarded,0)+coalesce(d.deposit_applied,0)+coalesce(a.credit_applied,0)>=coalesce(i.billed,0) THEN 'paid' WHEN coalesce(p.paid,0)-coalesce(f.credit_forwarded,0)+coalesce(d.deposit_applied,0)+coalesce(a.credit_applied,0)>0 THEN 'partial' WHEN current_date>b.due_date THEN 'overdue' ELSE 'unpaid' END status, coalesce(a.credit_applied,0) credit_applied,coalesce(f.credit_forwarded,0) credit_forwarded FROM bill b LEFT JOIN items i USING(bill_id) LEFT JOIN payments p USING(bill_id) LEFT JOIN deposits d USING(bill_id) LEFT JOIN applied a USING(bill_id) LEFT JOIN forwarded f USING(bill_id);

BEGIN;
-- Same columns, order, money and status order as migration 015 (ADR0021 D4);
-- only the clock of the overdue branch changes: "now" is the Asia/Manila
-- calendar date of the read, not the session's current_date, so the day turns
-- over at Manila midnight whatever the server or session time zone (ADR0030
-- D9). CREATE OR REPLACE keeps the grants and the dependent views
-- (v_tenant_balance) and functions that read balance.
CREATE OR REPLACE VIEW v_bill_paid AS
WITH items AS (SELECT bill_id,sum(amount) billed FROM bill_item GROUP BY bill_id),
 payments AS (SELECT bill_id,sum(amount) paid FROM payment GROUP BY bill_id),
 deposits AS (SELECT bill_id,sum(amount) deposit_applied FROM deposit_settlement WHERE kind='deposit_apply' GROUP BY bill_id),
 applied AS (SELECT bill_id,sum(amount) credit_applied FROM credit_application GROUP BY bill_id),
 forwarded AS (SELECT p.bill_id,sum(c.amount) credit_forwarded FROM payment_credit c JOIN payment p USING(payment_id) GROUP BY p.bill_id)
SELECT b.bill_id,b.bill_number,b.cycle_id,b.tenancy_id,b.kind,b.issue_date,b.due_date,
 coalesce(i.billed,0) billed,coalesce(p.paid,0) paid,coalesce(d.deposit_applied,0) deposit_applied,
 coalesce(i.billed,0)-coalesce(p.paid,0)+coalesce(f.credit_forwarded,0)-coalesce(d.deposit_applied,0)-coalesce(a.credit_applied,0) balance,
 CASE WHEN coalesce(p.paid,0)-coalesce(f.credit_forwarded,0)+coalesce(d.deposit_applied,0)+coalesce(a.credit_applied,0)>=coalesce(i.billed,0) THEN 'paid'
      WHEN coalesce(p.paid,0)-coalesce(f.credit_forwarded,0)+coalesce(d.deposit_applied,0)+coalesce(a.credit_applied,0)>0 THEN 'partial'
      WHEN (now() AT TIME ZONE 'Asia/Manila')::date>b.due_date THEN 'overdue' ELSE 'unpaid' END status,
 coalesce(a.credit_applied,0) credit_applied,coalesce(f.credit_forwarded,0) credit_forwarded
FROM bill b LEFT JOIN items i USING(bill_id) LEFT JOIN payments p USING(bill_id) LEFT JOIN deposits d USING(bill_id)
 LEFT JOIN applied a USING(bill_id) LEFT JOIN forwarded f USING(bill_id);
COMMIT;

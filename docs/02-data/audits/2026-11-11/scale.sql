-- Synthetic audit workload only. Apply to a fresh, owned core-seeded clone.
-- All constraints and triggers remain enabled. This is not a domain fixture.
-- Requirements exercised: FR-001/002/003/005/006/008; NFR performance review.
BEGIN;
INSERT INTO property(property_code,property_name,address_line,city)
SELECT 'AUDIT-P-'||g,'Synthetic audit property '||g,'Synthetic address','Synthetic city'
FROM generate_series(1,10) g;
INSERT INTO rental_unit(property_id,unit_code)
SELECT p.property_id,'AUDIT-U-'||p.property_id||'-'||g
FROM property p CROSS JOIN generate_series(1,10) g WHERE p.property_code LIKE 'AUDIT-P-%';
INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity)
SELECT unit_id,'AUDIT-R-'||unit_id,'R1','bedroom',1 FROM rental_unit WHERE unit_code LIKE 'AUDIT-U-%';
INSERT INTO bed_space(room_id,space_code,space_label)
SELECT room_id,'AUDIT-B-'||room_id,'B1' FROM room WHERE room_code LIKE 'AUDIT-R-%';
INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
SELECT 'AUDIT-RATE-'||b.bed_space_id,u.property_id,b.bed_space_id,5000
FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code LIKE 'AUDIT-B-%';
INSERT INTO tenant(tenant_code,registration_property_id,full_name)
SELECT 'AUDIT-TENANT-'||b.bed_space_id,u.property_id,'Synthetic audit tenant '||b.bed_space_id
FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code LIKE 'AUDIT-B-%';
INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
SELECT 'AUDIT-STAY-'||b.bed_space_id,tn.tenant_id,rr.rate_id,b.bed_space_id,daterange('2020-01-01',NULL,'[)')
FROM bed_space b JOIN rental_rate rr USING(bed_space_id)
JOIN tenant tn ON tn.tenant_code='AUDIT-TENANT-'||b.bed_space_id WHERE b.space_code LIKE 'AUDIT-B-%';
INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
SELECT p.property_id,'AUDIT-C-'||p.property_id||'-'||to_char(g,'YYYYMM'),g::date,(g+interval '1 month')::date,g::date,(g+interval '14 days')::date
FROM property p CROSS JOIN generate_series('2021-01-01'::date,'2025-12-01'::date,interval '1 month') g
WHERE p.property_code LIKE 'AUDIT-P-%';
INSERT INTO bill(bill_number,cycle_id,tenancy_id,issue_date,due_date)
SELECT 'AUDIT-BILL-'||bc.cycle_id||'-'||t.tenancy_id,bc.cycle_id,t.tenancy_id,bc.billing_date,bc.due_date
FROM tenancy t JOIN bed_space b ON b.bed_space_id=t.bed_space_id JOIN room r ON r.room_id=b.room_id JOIN rental_unit u ON u.unit_id=r.unit_id
JOIN billing_cycle bc ON bc.property_id=u.property_id
WHERE t.tenancy_code LIKE 'AUDIT-STAY-%' AND bc.cycle_code LIKE 'AUDIT-C-%';
INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
SELECT bill_id,'rent','rent','Synthetic audit rent',5000 FROM bill WHERE bill_number LIKE 'AUDIT-BILL-%';
-- Two legitimate line shapes exercise aggregation without inventing utility rules.
INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
SELECT bill_id,'adj:1','adjustment','Synthetic audit positive adjustment',100 FROM bill WHERE bill_number LIKE 'AUDIT-BILL-%';
INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
SELECT bill_id,'adj:2','adjustment','Synthetic audit reversing adjustment',-100 FROM bill WHERE bill_number LIKE 'AUDIT-BILL-%';
UPDATE billing_cycle SET status='posted',posted_at=now() WHERE cycle_code LIKE 'AUDIT-C-%';
INSERT INTO payment(bill_id,amount,transaction_reference)
SELECT bill_id,2000,'AUDIT-PAY-'||bill_id FROM bill WHERE bill_number LIKE 'AUDIT-BILL-%';
INSERT INTO audit_log(created_at,actor_type,actor_id,actor_role,action,target_type,target_id,meta)
SELECT '2025-01-01'::timestamptz+g*interval '1 second','user',
  '00000000-0000-4000-9000-'||lpad((g%100)::text,12,'0'),'admin','AUDIT_SYNTHETIC','synthetic',g::text,'{}'
FROM generate_series(1,50000) g;
INSERT INTO sessions(id,token_hash,csrf_token_hash,user_id,role,scope,created_at,idle_expires_at,expires_at,revoked_at,revoke_reason)
SELECT md5('audit-session-'||g)::uuid,decode(md5('audit-token-'||g)||md5('audit-token-second-'||g),'hex'),
  decode(md5('audit-csrf-'||g)||md5('audit-csrf-second-'||g),'hex'),
  '00000000-0000-4000-8000-000000000001','admin','{"kind":"all"}',now()-interval '2 days',
  now()-interval '1 hour',CASE WHEN g<=49900 THEN now()-interval '1 day' ELSE now()+interval '1 day' END,
  CASE WHEN g<=49900 THEN now()-interval '1 day' END,CASE WHEN g<=49900 THEN 'expired' END
FROM generate_series(1,50000) g;
COMMIT;
ANALYZE;

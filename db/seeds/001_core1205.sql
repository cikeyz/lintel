-- Synthetic deterministic SQL facts, not a billing-engine implementation.
-- Run-1 snapshot: September 2026, before the separate move-out scenario.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('lintel.seed'));
INSERT INTO property(property_code,property_name,address_line,city)
SELECT 'PROP-001','Synthetic Lintel Property','Synthetic address','Synthetic city'
WHERE NOT EXISTS(SELECT 1 FROM property WHERE property_code='PROP-001');
INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-1205' FROM property p WHERE p.property_code='PROP-001'
AND NOT EXISTS(SELECT 1 FROM rental_unit WHERE unit_code='U-1205');
INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,has_ac)
SELECT u.unit_id,'U-1205-BR'||x.n,'BR'||x.n,'bedroom',CASE WHEN x.n=1 THEN 4 ELSE 1 END,x.n<3
FROM rental_unit u CROSS JOIN generate_series(1,3) x(n) WHERE u.unit_code='U-1205'
AND NOT EXISTS(SELECT 1 FROM room WHERE room_code='U-1205-BR'||x.n);
INSERT INTO bed_space(room_id,space_code,space_label)
SELECT r.room_id,r.room_code||'-B'||x.n,'B'||x.n FROM room r CROSS JOIN LATERAL generate_series(1,r.capacity) x(n)
WHERE r.room_code IN ('U-1205-BR1','U-1205-BR2','U-1205-BR3') AND NOT EXISTS(SELECT 1 FROM bed_space WHERE space_code=r.room_code||'-B'||x.n);
INSERT INTO tenant(tenant_code,registration_property_id,full_name)
SELECT 'T-'||lpad(x.n::text,4,'0'),p.property_id,'Synthetic Tenant '||x.n FROM property p CROSS JOIN generate_series(1,6) x(n)
WHERE p.property_code='PROP-001' AND NOT EXISTS(SELECT 1 FROM tenant WHERE tenant_code='T-'||lpad(x.n::text,4,'0'));

-- Non-login PHC fixtures only; no plaintext password or functioning credential.
INSERT INTO app_user(id,email,password_hash,role,tenant_id)
SELECT x.id::uuid,x.email,'$argon2id$v=19$m=65536,t=3,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',x.role,
 CASE WHEN x.role='tenant' THEN (SELECT tenant_id FROM tenant WHERE tenant_code='T-0001') ELSE NULL END
FROM (VALUES('00000000-0000-4000-8000-000000000001','synthetic-admin@example.invalid','admin'),
 ('00000000-0000-4000-8000-000000000002','synthetic-landlord@example.invalid','landlord'),
 ('00000000-0000-4000-8000-000000000003','synthetic-tenant@example.invalid','tenant')) x(id,email,role)
WHERE NOT EXISTS(SELECT 1 FROM app_user WHERE id=x.id::uuid);
INSERT INTO user_property_access(user_id,property_id,granted_by)
SELECT '00000000-0000-4000-8000-000000000002',property_id,'00000000-0000-4000-8000-000000000001'
FROM property WHERE property_code='PROP-001' ON CONFLICT DO NOTHING;
SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);

INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
SELECT 'RATE-'||b.space_code,p.property_id,b.bed_space_id,4000 FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) JOIN property p USING(property_id)
WHERE u.unit_code='U-1205' AND NOT EXISTS(SELECT 1 FROM rental_rate WHERE rate_code='RATE-'||b.space_code);
INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
SELECT 'TEN-1205-'||lpad(x.n::text,2,'0'),t.tenant_id,r.rate_id,b.bed_space_id,daterange('2026-09-01',NULL,'[)'),4000
FROM generate_series(1,6) x(n) JOIN tenant t ON t.tenant_code='T-'||lpad(x.n::text,4,'0')
JOIN bed_space b ON b.space_code='U-1205-BR'||CASE WHEN x.n<=4 THEN '1-B'||x.n WHEN x.n=5 THEN '2-B1' ELSE '3-B1' END
JOIN rental_rate r ON r.bed_space_id=b.bed_space_id
WHERE NOT EXISTS(SELECT 1 FROM tenancy WHERE tenancy_code='TEN-1205-'||lpad(x.n::text,2,'0'));
INSERT INTO deposit_settlement(tenancy_id,kind,amount)
SELECT tenancy_id,'deposit_hold',4000 FROM tenancy t WHERE tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06')
AND NOT EXISTS(SELECT 1 FROM deposit_settlement WHERE tenancy_id=t.tenancy_id AND kind='deposit_hold');

INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,created_at)
SELECT 'ASSET-'||b.space_code,u.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed baseline','2026-09-01T00:00:00Z'
FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE u.unit_code='U-1205'
AND NOT EXISTS(SELECT 1 FROM property_asset WHERE asset_code='ASSET-'||b.space_code);
INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
SELECT 'COND-IN-'||t.tenancy_code,a.asset_id,i.inspection_id,t.tenancy_id,'good','00000000-0000-4000-8000-000000000001'
FROM tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in'
JOIN property_asset a ON a.bed_space_id=t.bed_space_id WHERE t.tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06')
AND NOT EXISTS(SELECT 1 FROM condition_record WHERE condition_code='COND-IN-'||t.tenancy_code);
UPDATE inspection SET status='performed',performed_at=now(),performed_by='00000000-0000-4000-8000-000000000001'
WHERE kind='move_in' AND status='pending' AND tenancy_id IN (SELECT tenancy_id FROM tenancy WHERE tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06'));

INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
SELECT property_id,'CYC-2026-09','2026-09-01','2026-10-01','2026-10-01','2026-10-05' FROM property p WHERE property_code='PROP-001'
AND NOT EXISTS(SELECT 1 FROM billing_cycle WHERE cycle_code='CYC-2026-09');
INSERT INTO allocation_rule(rule_code,rule_name,property_id,scope,method)
SELECT 'RULE-'||upper(x.scope),'Synthetic equal '||x.scope,p.property_id,x.scope,'equal' FROM property p CROSS JOIN
(VALUES('unit'),('room'),('individual')) x(scope) WHERE p.property_code='PROP-001'
AND NOT EXISTS(SELECT 1 FROM allocation_rule WHERE rule_code='RULE-'||upper(x.scope));
INSERT INTO utility_charge(charge_code,cycle_id,unit_id,room_id,scope,utility_type,description,amount,created_by)
SELECT x.code,c.cycle_id,u.unit_id,r.room_id,x.scope,x.type,x.description,x.amount,'00000000-0000-4000-8000-000000000001'
FROM (VALUES('CHG-EL-COMMON','unit','electricity','Common electricity',3000::numeric,NULL::text),
 ('CHG-AC-BR1','room','aircon','Master AC',2400,'U-1205-BR1'),('CHG-AC-BR2','room','aircon','BR2 AC',900,'U-1205-BR2'),
 ('CHG-WA-UNIT','unit','water','Water',1200,NULL),('CHG-NET-UNIT','unit','internet','Internet',1500,NULL)) x(code,scope,type,description,amount,room_code)
JOIN billing_cycle c ON c.cycle_code='CYC-2026-09' CROSS JOIN rental_unit u LEFT JOIN room r ON r.room_code=x.room_code
WHERE u.unit_code='U-1205' AND NOT EXISTS(SELECT 1 FROM utility_charge WHERE charge_code=x.code);
INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,occupant_count)
SELECT c.charge_id,t.tenancy_id,r.rule_id,c.amount/CASE WHEN c.scope='unit' THEN 6 WHEN b.room_code='U-1205-BR1' THEN 4 ELSE 1 END,
 CASE WHEN c.scope='unit' THEN 6 WHEN b.room_code='U-1205-BR1' THEN 4 ELSE 1 END
FROM utility_charge c JOIN billing_cycle cycle USING(cycle_id) JOIN tenancy t ON t.tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06')
JOIN bed_space bed ON bed.bed_space_id=t.bed_space_id JOIN room b ON b.room_id=bed.room_id
JOIN allocation_rule r ON r.rule_code='RULE-'||upper(c.scope)
WHERE cycle.cycle_code='CYC-2026-09' AND (c.scope='unit' OR c.room_id=b.room_id)
AND NOT EXISTS(SELECT 1 FROM utility_allocation WHERE charge_id=c.charge_id AND tenancy_id=t.tenancy_id);
INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
SELECT 'BILL-'||t.tenancy_code,c.cycle_id,t.tenancy_id,'regular',c.billing_date,c.due_date
FROM tenancy t CROSS JOIN billing_cycle c WHERE c.cycle_code='CYC-2026-09' AND t.tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06')
AND NOT EXISTS(SELECT 1 FROM bill WHERE cycle_id=c.cycle_id AND tenancy_id=t.tenancy_id AND kind='regular');
INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
SELECT b.bill_id,'rent','rent','Pinned September rent',r.monthly_rent FROM bill b JOIN tenancy t USING(tenancy_id) JOIN rental_rate r USING(rate_id)
WHERE b.kind='regular' AND t.tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06') AND NOT EXISTS(SELECT 1 FROM bill_item WHERE bill_id=b.bill_id AND item_key='rent');
INSERT INTO bill_item(bill_id,item_key,kind,description,amount,allocation_id)
SELECT b.bill_id,'util:'||c.charge_id,'utility',c.description,a.amount,a.allocation_id FROM utility_allocation a JOIN utility_charge c USING(charge_id)
JOIN bill b ON b.tenancy_id=a.tenancy_id AND b.cycle_id=c.cycle_id AND b.kind='regular'
WHERE a.amount>0 AND NOT EXISTS(SELECT 1 FROM bill_item WHERE allocation_id=a.allocation_id);
INSERT INTO outbox(aggregate,topic,event_key,payload)
SELECT 'bill','reminder','REMINDER:'||b.cycle_id||':'||b.tenancy_id||':2026-10-06',jsonb_build_object('bill_number',b.bill_number)
FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04','TEN-1205-05','TEN-1205-06') AND b.kind='regular'
ON CONFLICT(event_key) DO NOTHING;
UPDATE billing_cycle SET status='posted',posted_at=now(),run_idempotency_key='SYNTHETIC-CORE-1205'
WHERE cycle_code='CYC-2026-09' AND status='open';
COMMIT;

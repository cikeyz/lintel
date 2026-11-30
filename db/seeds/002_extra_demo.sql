-- Synthetic broader demo: +4 units/+6 rooms/+14 beds/tenants/tenancies.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('lintel.seed'));
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM billing_cycle WHERE cycle_code='CYC-2026-09' AND status='posted') THEN RAISE EXCEPTION 'Load core1205 first'; END IF; END $$;
SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);
INSERT INTO rental_unit(property_id,unit_code)
SELECT p.property_id,'U-210'||n FROM property p CROSS JOIN generate_series(1,4) x(n)
WHERE p.property_code='PROP-001' AND NOT EXISTS(SELECT 1 FROM rental_unit WHERE unit_code='U-210'||n);
INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,has_ac)
SELECT u.unit_id,x.code,x.label,'bedroom',x.capacity,false FROM
(VALUES('U-2101','U-2101-BR1','BR1',3),('U-2101','U-2101-BR2','BR2',3),
 ('U-2102','U-2102-BR1','BR1',2),('U-2102','U-2102-BR2','BR2',2),
 ('U-2103','U-2103-BR1','BR1',2),('U-2104','U-2104-BR1','BR1',2)) x(unit,code,label,capacity)
JOIN rental_unit u ON u.unit_code=x.unit WHERE NOT EXISTS(SELECT 1 FROM room WHERE room_code=x.code);
INSERT INTO bed_space(room_id,space_code,space_label)
SELECT r.room_id,r.room_code||'-B'||n,'B'||n FROM room r CROSS JOIN LATERAL generate_series(1,r.capacity) x(n)
WHERE r.room_code IN ('U-2101-BR1','U-2101-BR2','U-2102-BR1','U-2102-BR2','U-2103-BR1','U-2104-BR1') AND NOT EXISTS(SELECT 1 FROM bed_space WHERE space_code=r.room_code||'-B'||n);
INSERT INTO tenant(tenant_code,registration_property_id,full_name)
SELECT 'T-'||lpad(n::text,4,'0'),p.property_id,'Synthetic Tenant '||n FROM property p CROSS JOIN generate_series(7,20) x(n)
WHERE p.property_code='PROP-001' AND NOT EXISTS(SELECT 1 FROM tenant WHERE tenant_code='T-'||lpad(n::text,4,'0'));
INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
SELECT 'RATE-'||b.space_code,u.property_id,b.bed_space_id,4000 FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id)
WHERE u.unit_code IN ('U-2101','U-2102','U-2103','U-2104') AND NOT EXISTS(SELECT 1 FROM rental_rate WHERE rate_code='RATE-'||b.space_code);
WITH beds AS (SELECT b.bed_space_id,row_number() OVER(ORDER BY b.space_code)+6 AS n FROM bed_space b JOIN room r USING(room_id) WHERE r.room_code IN ('U-2101-BR1','U-2101-BR2','U-2102-BR1','U-2102-BR2','U-2103-BR1','U-2104-BR1'))
INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
SELECT 'TEN-EXTRA-'||lpad(b.n::text,2,'0'),t.tenant_id,r.rate_id,b.bed_space_id,daterange('2026-09-01',NULL,'[)'),4000
FROM beds b JOIN tenant t ON t.tenant_code='T-'||lpad(b.n::text,4,'0') JOIN rental_rate r USING(bed_space_id)
WHERE NOT EXISTS(SELECT 1 FROM tenancy WHERE tenancy_code='TEN-EXTRA-'||lpad(b.n::text,2,'0'));
INSERT INTO deposit_settlement(tenancy_id,kind,amount)
SELECT tenancy_id,'deposit_hold',4000 FROM tenancy t WHERE tenancy_code IN (SELECT 'TEN-EXTRA-'||lpad(n::text,2,'0') FROM generate_series(7,20) x(n))
AND NOT EXISTS(SELECT 1 FROM deposit_settlement WHERE tenancy_id=t.tenancy_id AND kind='deposit_hold');
INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,created_at)
SELECT 'ASSET-'||b.space_code,u.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic extra bed','2026-09-01T00:00:00Z'
FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id)
WHERE u.unit_code IN ('U-2101','U-2102','U-2103','U-2104') AND NOT EXISTS(SELECT 1 FROM property_asset WHERE asset_code='ASSET-'||b.space_code);
INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
SELECT 'COND-IN-'||t.tenancy_code,a.asset_id,i.inspection_id,t.tenancy_id,'good','00000000-0000-4000-8000-000000000001'
FROM tenancy t JOIN inspection i ON i.tenancy_id=t.tenancy_id AND i.kind='move_in' JOIN property_asset a ON a.bed_space_id=t.bed_space_id
WHERE t.tenancy_code IN (SELECT 'TEN-EXTRA-'||lpad(n::text,2,'0') FROM generate_series(7,20) x(n)) AND NOT EXISTS(SELECT 1 FROM condition_record WHERE condition_code='COND-IN-'||t.tenancy_code);
UPDATE inspection SET status='performed',performed_at=now(),performed_by='00000000-0000-4000-8000-000000000001'
WHERE kind='move_in' AND status='pending' AND tenancy_id IN(SELECT tenancy_id FROM tenancy WHERE tenancy_code IN (SELECT 'TEN-EXTRA-'||lpad(n::text,2,'0') FROM generate_series(7,20) x(n)));
INSERT INTO issue_category(category_code,name)
SELECT 'CAT-'||upper(name),name FROM (VALUES('plumbing'),('electrical'),('aircon'),('lock'),('cabinet'),('appliance'),('fixtures')) x(name)
WHERE NOT EXISTS(SELECT 1 FROM issue_category WHERE category_code='CAT-'||upper(x.name));
INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,asset_id,issue_category_id,description,reported_by,reported_at)
SELECT 'REPORT-RECUR-'||x.n,a.unit_id,a.room_id,a.bed_space_id,t.tenancy_id,a.asset_id,c.issue_category_id,
 'Synthetic recurring plumbing observation','00000000-0000-4000-8000-000000000002',x.at_time::timestamptz
FROM (VALUES(1,'2026-09-05T12:00:00Z'),(2,'2026-09-15T12:00:00Z'),(3,'2026-09-25T12:00:00Z')) x(n,at_time)
JOIN property_asset a ON a.asset_code='ASSET-U-2101-BR1-B1' JOIN tenancy t ON t.bed_space_id=a.bed_space_id
CROSS JOIN issue_category c WHERE c.category_code='CAT-PLUMBING' AND NOT EXISTS(SELECT 1 FROM damage_report WHERE report_code='REPORT-RECUR-'||x.n);
UPDATE damage_report SET status='VERIFIED',classification='normal_wear',verified_by='00000000-0000-4000-8000-000000000002',verified_at=now()
WHERE report_code='REPORT-RECUR-1' AND status='REPORTED';
INSERT INTO upkeep_task(task_type,task_code,unit_id,room_id,bed_space_id,asset_id,report_id,action_description,cost,status,completed_at,recorded_by)
SELECT 'damage_repair','REP-'||report_code,d.unit_id,d.room_id,d.bed_space_id,d.asset_id,d.report_id,'Synthetic plumbing adjustment',250,'done','2026-09-06T12:00:00Z','00000000-0000-4000-8000-000000000002'
FROM damage_report d WHERE report_code='REPORT-RECUR-1' AND NOT EXISTS(SELECT 1 FROM upkeep_task WHERE report_id=d.report_id);
INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date)
SELECT 'SCHED-EXTRA-01',asset_id,30,'2026-09-29' FROM property_asset WHERE asset_code='ASSET-U-2101-BR1-B1'
AND NOT EXISTS(SELECT 1 FROM maintenance_schedule WHERE schedule_code='SCHED-EXTRA-01');
INSERT INTO upkeep_task(task_type,task_code,schedule_id,asset_id,unit_id,room_id,bed_space_id,due_date,action_description,status)
SELECT 'routine_maintenance','TASK-EXTRA-01',s.schedule_id,s.asset_id,a.unit_id,a.room_id,a.bed_space_id,s.next_due_date,'Routine Maintenance: '||a.asset_code,'pending'
FROM maintenance_schedule s JOIN property_asset a USING(asset_id) WHERE s.schedule_code='SCHED-EXTRA-01'
AND NOT EXISTS(SELECT 1 FROM upkeep_task WHERE schedule_id=s.schedule_id AND due_date=s.next_due_date);
COMMIT;

"""Two-session probe of billing-plan versus allocation-rule edits (FR-004/006).

Uses the billing route's read-plan-write order and the rule PATCH route's row
lock. A short sleep is a test barrier, not a production implementation.
"""
import json
import subprocess
import time
from run_audit import pg,save,query_json

pg.scratch_container()
database='lintel_test_audit_rule_race'
pg.sql(f'CREATE DATABASE {database} TEMPLATE lintel_test_audit_scale;','postgres')
pg.sql("""BEGIN;
 INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
 SELECT property_id,'AUDIT-RACE-CYCLE','2026-10-01','2026-11-01','2026-10-01','2026-10-15'
 FROM property WHERE property_code='AUDIT-P-1';
 INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type)
 SELECT 'AUDIT-RACE-RULE','Synthetic audit rule',property_id,unit_id,'unit','equal','electricity'
 FROM rental_unit WHERE unit_code LIKE 'AUDIT-U-%' ORDER BY unit_id LIMIT 1;
 INSERT INTO utility_charge(charge_code,cycle_id,unit_id,scope,utility_type,description,amount)
 SELECT 'AUDIT-RACE-CHARGE',bc.cycle_id,r.unit_id,'unit','electricity','Synthetic race charge',100
 FROM billing_cycle bc JOIN allocation_rule r ON r.property_id=bc.property_id
 WHERE bc.cycle_code='AUDIT-RACE-CYCLE' AND r.rule_code='AUDIT-RACE-RULE';
 COMMIT;""",database)
a="""BEGIN; SET LOCAL ROLE lintel_app;
 SELECT cycle_id FROM billing_cycle WHERE cycle_code='AUDIT-RACE-CYCLE' FOR UPDATE;
 SELECT method FROM allocation_rule WHERE rule_code='AUDIT-RACE-RULE';
 SELECT pg_sleep(3);
 INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,occupant_count)
 SELECT c.charge_id,t.tenancy_id,r.rule_id,100,1
 FROM utility_charge c JOIN allocation_rule r ON r.unit_id=c.unit_id
 JOIN room rm ON rm.unit_id=c.unit_id JOIN bed_space b ON b.room_id=rm.room_id
 JOIN tenancy t ON t.bed_space_id=b.bed_space_id
 WHERE c.charge_code='AUDIT-RACE-CHARGE' AND r.rule_code='AUDIT-RACE-RULE';
 UPDATE billing_cycle SET status='posted',posted_at=now() WHERE cycle_code='AUDIT-RACE-CYCLE';
 COMMIT;"""
b="""BEGIN; SET LOCAL ROLE lintel_app;
 SELECT rule_id FROM allocation_rule WHERE rule_code='AUDIT-RACE-RULE' FOR UPDATE;
 UPDATE allocation_rule SET method='occupancy_day' WHERE rule_code='AUDIT-RACE-RULE';
 COMMIT;"""
args,env=pg.command(database,'lintel-audit-rule-plan')
p=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
p.stdin.write(a)
p.stdin.close()
deadline=time.monotonic()+5
barrier=False
while time.monotonic()<deadline:
    if pg.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-audit-rule-plan' AND wait_event='PgSleep';",database)=='1':
        barrier=True
        break
    time.sleep(.05)
if not barrier:
    p.terminate()
    raise RuntimeError('Plan-read barrier was not observed')
other=pg.execute(b,database,application='lintel-audit-rule-patch',timeout=10)
first_output=p.stdout.read()
first_error=p.stderr.read()
p.wait(timeout=10)
observed=query_json("""SELECT json_build_object('cycle_status',bc.status,'stored_rule_method',r.method,
 'occupant_count',a.occupant_count,'days_present',a.days_present,'days_total',a.days_total,
 'allocation',a.amount,'charge',c.amount)
 FROM utility_allocation a JOIN utility_charge c USING(charge_id)
 JOIN billing_cycle bc USING(cycle_id) JOIN allocation_rule r ON r.rule_id=a.allocation_rule_id
 WHERE c.charge_code='AUDIT-RACE-CHARGE';""",database)
result={'id':'TC-FR-004-AUDIT-09-rule-plan-race','plan_barrier_observed':barrier,
 'plan_transaction_exit':p.returncode,'patch_transaction_exit':other.returncode,
 'plan_read_output':first_output.strip(),'plan_error':first_error.strip(),
 'patch_error':other.stderr.strip(),'observed':observed}
save('rule-race.json',result)
print(json.dumps(result,indent=2))

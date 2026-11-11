// ADR0039 / UC-02 / FR-004/006: real HTTP callers share the DB configuration
// protocol, including the interval between planning and allocation writes.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, authed, createUser, ensureProperty, harness, login, nextIp, type Harness, type Session } from './helpers.ts';

let h: Harness;
let admin: Session;
let serial=0;
const q=(text: string, values: unknown[]=[])=>h.fixtures.query(text,values);
const send=(method: string,path: string,body: unknown)=>Promise.resolve(h.app.request(path,{
  method,headers:{Origin:ORIGIN,'Content-Type':'application/json',...authed(admin),'Idempotency-Key':`config-${process.pid}-${++serial}`},
  body:JSON.stringify(body),
}));

beforeAll(async()=>{
  h=harness();
  admin=await login(h,(await createUser(h.fixtures,'admin')).email);
});
afterAll(async()=>{await h.close();});
beforeEach(()=>{h.ip=nextIp();});

async function setup(label: string){
  const property=`PROP-LOCK-${label}`,unit=`UNIT-LOCK-${label}`,room=`ROOM-LOCK-${label}`,bed=`BED-LOCK-${label}`;
  const tenant=`TENANT-LOCK-${label}`,rate=`RATE-LOCK-${label}`,stay=`STAY-LOCK-${label}`;
  const cycle=`CYCLE-LOCK-${label}`,rule=`RULE-LOCK-${label}`,charge=`CHG-LOCK-${label}`;
  await ensureProperty(h.fixtures,property);
  await q('INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1',[property,unit]);
  await q("INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$2,'R1','bedroom',1 FROM rental_unit WHERE unit_code=$1",[unit,room]);
  await q("INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$2,'B1' FROM room WHERE room_code=$1",[room,bed]);
  await q("INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,$2,'Synthetic lock tenant' FROM property WHERE property_code=$1",[property,tenant]);
  await q('INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT $1,p.property_id,b.bed_space_id,1000 FROM property p,bed_space b WHERE p.property_code=$2 AND b.space_code=$3',[rate,property,bed]);
  await q("INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay) SELECT $1,t.tenant_id,r.rate_id,r.bed_space_id,daterange('2026-01-01',NULL,'[)') FROM tenant t,rental_rate r WHERE t.tenant_code=$2 AND r.rate_code=$3",[stay,tenant,rate]);
  await q("INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date) SELECT property_id,$2,'2026-10-01','2026-11-01',(now() AT TIME ZONE 'Asia/Manila')::date-1,(now() AT TIME ZONE 'Asia/Manila')::date+14 FROM property WHERE property_code=$1",[property,cycle]);
  await q("INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type) SELECT $1,'Synthetic lock rule',property_id,unit_id,'unit','equal','other' FROM rental_unit WHERE unit_code=$2",[rule,unit]);
  await q("INSERT INTO utility_charge(charge_code,cycle_id,unit_id,scope,utility_type,description,amount) SELECT $1,c.cycle_id,u.unit_id,'unit','other','Synthetic lock charge',100 FROM billing_cycle c,rental_unit u WHERE c.cycle_code=$2 AND u.unit_code=$3",[charge,cycle,unit]);
  return {property,unit,cycle,rule,charge};
}

async function waiting(fragment: string){
  const until=Date.now()+2500;
  while(Date.now()<until){
    const {rows}=await q("SELECT count(*)::int n FROM pg_stat_activity WHERE datname=current_database() AND application_name='lintel-app' AND wait_event_type='Lock' AND query LIKE $1",[`%${fragment}%`]);
    if(rows[0].n>0)return true;
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  return false;
}

describe('Allocation configuration concurrency',()=>{
  it('TC-FR-004-APP-26 billing waits for an edit and plans with the committed method',async()=>{
    const f=await setup('EDIT');
    const writer=await h.fixtures.connect();
    let pending: Promise<Response>|undefined;
    try{
      await writer.query('BEGIN');
      await writer.query("SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code=$1),true)",[f.property]);
      await writer.query("UPDATE allocation_rule SET method='occupancy_day' WHERE rule_code=$1",[f.rule]);
      pending=send('POST','/v1/billing/runs',{cycleCode:f.cycle});
      expect(await waiting('lintel_lock_allocation_configuration')).toBe(true);
      await writer.query('COMMIT');
      expect((await pending).status).toBe(201);
      const {rows}=await q('SELECT r.method,a.occupant_count,a.days_present,a.days_total FROM utility_allocation a JOIN allocation_rule r ON r.rule_id=a.allocation_rule_id WHERE r.rule_code=$1',[f.rule]);
      expect(rows).toEqual([{method:'occupancy_day',occupant_count:null,days_present:31,days_total:31}]);
    }finally{
      await writer.query('ROLLBACK');writer.release();
      if(pending)await Promise.allSettled([pending]);
    }
  });

  it('TC-FR-004-APP-27 a rule PATCH waits for the protected billing plan then refuses the posted version',async()=>{
    const f=await setup('RUN');
    // Test-only latch: stop the app after its rule snapshot, before FK insertion.
    await q(`CREATE FUNCTION test_pause_config_allocation() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF EXISTS(SELECT 1 FROM utility_charge WHERE charge_id=NEW.charge_id AND charge_code='CHG-LOCK-RUN') THEN
        PERFORM pg_advisory_xact_lock(8844111133); END IF; RETURN NEW; END $$`);
    await q('CREATE TRIGGER z_test_pause_config_allocation BEFORE INSERT ON utility_allocation FOR EACH ROW EXECUTE FUNCTION test_pause_config_allocation()');
    const latch=await h.fixtures.connect();
    let billing: Promise<Response>|undefined,patch: Promise<Response>|undefined;
    try{
      await latch.query('BEGIN');await latch.query('SELECT pg_advisory_xact_lock(8844111133)');
      billing=send('POST','/v1/billing/runs',{cycleCode:f.cycle});
      expect(await waiting('INSERT INTO utility_allocation')).toBe(true);
      patch=send('PATCH',`/v1/allocation-rules/${f.rule}`,{method:'occupancy_day'});
      expect(await waiting('lintel_lock_allocation_configuration')).toBe(true);
      await latch.query('COMMIT');
      expect((await billing).status).toBe(201);
      const refused=await patch;
      expect(refused.status).toBe(422);
      expect(await refused.json()).toMatchObject({code:'UNPROCESSABLE',rule:'FR-004'});
      const {rows}=await q('SELECT r.method,a.occupant_count,a.days_present FROM utility_allocation a JOIN allocation_rule r ON r.rule_id=a.allocation_rule_id WHERE r.rule_code=$1',[f.rule]);
      expect(rows).toEqual([{method:'equal',occupant_count:1,days_present:null}]);
    }finally{
      await latch.query('ROLLBACK');latch.release();
      await Promise.allSettled([billing,patch].filter(Boolean));
      await q('DROP TRIGGER z_test_pause_config_allocation ON utility_allocation');
      await q('DROP FUNCTION test_pause_config_allocation()');
    }
  });
});

"""Reproduce schema-audit observations on an explicitly owned PG16 scratch container.

This is an audit harness, not a migration or an application test replacement.
All mutation probes roll back; benchmark data belongs to a fresh scratch clone.
Run with LINTEL_TEST_CONTAINER and LINTEL_TEST_DATABASE per db/README.md.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / 'db'))
import pg


def save(name, value):
    (HERE / name).write_text(json.dumps(value, indent=2) + '\n')


def query_json(sql, database):
    return json.loads(pg.sql(sql, database))


def clone(name):
    pg.scratch_container()
    pg.sql(f'CREATE DATABASE {name} TEMPLATE {os.environ["LINTEL_TEST_DATABASE"]};', 'postgres')


def inventory():
    database = os.environ['LINTEL_TEST_DATABASE']
    catalog = query_json((ROOT / 'db/verify/catalog.sql').read_text(), database)
    save('catalog.json', catalog)
    facts = query_json("""SELECT json_build_object(
      'server',version(), 'database',current_database(),
      'settings',(SELECT json_object_agg(name,setting) FROM pg_settings WHERE name IN
        ('shared_buffers','work_mem','max_connections','TimeZone','jit','track_io_timing',
         'autovacuum','default_transaction_isolation','shared_preload_libraries','statement_timeout','lock_timeout')),
      'indexes',(SELECT json_agg(row_to_json(x)) FROM (
        SELECT t.relname AS table_name,ic.relname AS name,pg_get_indexdef(i.indexrelid) AS definition,
          i.indisunique,i.indisprimary,i.indisvalid,pg_get_expr(i.indpred,i.indrelid) AS predicate,
          pg_relation_size(i.indexrelid) AS bytes
        FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace
          JOIN pg_class ic ON ic.oid=i.indexrelid WHERE n.nspname='public' ORDER BY t.relname,ic.relname) x),
      'foreign_key_index_candidates',(SELECT json_agg(row_to_json(x)) FROM (
        SELECT c.conrelid::regclass::text AS table_name,c.conname,
          pg_get_constraintdef(c.oid) AS definition,
          EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=c.conrelid AND i.indisvalid AND i.indpred IS NULL
            AND i.indexprs IS NULL AND (i.indkey::smallint[])[0:cardinality(c.conkey)-1]=c.conkey) AS unfiltered_leading_index
        FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
        WHERE n.nspname='public' AND c.contype='f' ORDER BY c.conrelid::regclass::text,c.conname) x),
      'triggers',(SELECT json_agg(row_to_json(x)) FROM (
        SELECT tgrelid::regclass::text AS table_name,tgname,pg_get_triggerdef(oid) AS definition
        FROM pg_trigger WHERE NOT tgisinternal ORDER BY tgrelid::regclass::text,tgname) x),
      'functions',(SELECT json_agg(row_to_json(x)) FROM (
        SELECT p.proname,p.provolatile,p.prosecdef,p.proconfig,
          has_function_privilege('lintel_app',p.oid,'EXECUTE') AS app_execute
        FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname='public' AND p.proname LIKE 'lintel_%' ORDER BY p.proname) x),
      'table_privileges',(SELECT json_agg(row_to_json(x)) FROM (
        SELECT table_name,privilege_type FROM information_schema.role_table_grants
        WHERE grantee='lintel_app' AND table_schema='public' ORDER BY table_name,privilege_type) x)
    );""", database)
    # Array lower bounds differ between pg_index.indkey and pg_constraint.conkey.
    # Recompute leading-key membership as ordered arrays, not raw array slices.
    fk_rows = query_json("""SELECT json_agg(row_to_json(x)) FROM (
      SELECT c.conrelid::regclass::text AS table_name,c.conname,pg_get_constraintdef(c.oid) AS definition,
        EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=c.conrelid AND i.indisvalid AND i.indpred IS NULL
          AND i.indexprs IS NULL AND ARRAY(SELECT k FROM unnest(i.indkey::smallint[]) WITH ORDINALITY z(k,pos)
            WHERE pos<=cardinality(c.conkey) ORDER BY pos)=c.conkey) AS unfiltered_leading_index
      FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
      WHERE n.nspname='public' AND c.contype='f' ORDER BY c.conrelid::regclass::text,c.conname) x;""", database)
    facts['foreign_key_index_candidates'] = fk_rows
    facts['commit'] = subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    facts['migration_sha256'] = {p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'db/migrations').glob('*.sql'))}
    save('inventory.json', facts)
    print(json.dumps({'tables':len({c['table_name'] for c in catalog['columns'] if c['kind']=='r'}),
      'indexes':len(facts['indexes']), 'triggers':len(facts['triggers']),
      'foreign_keys_without_unfiltered_leading_index':sum(not r['unfiltered_leading_index'] for r in fk_rows)}))


def probe(database, name, sql):
    result = pg.execute('BEGIN; SET LOCAL ROLE lintel_app;\n'+sql+'\nROLLBACK;',database)
    # Fixtures are synthetic; captured output contains no credentials or tokens.
    return {'id':name,'accepted':result.returncode==0,'exit_code':result.returncode,
            'observed_output':result.stdout.strip(),'error':result.stderr.strip()}


def integrity():
    database='lintel_test_audit_integrity'
    clone(database)
    rows=[]
    rows.append(probe(database,'TC-FR-003-AUDIT-01-fabricated-credit',"""
      INSERT INTO payment(bill_id,amount,transaction_reference)
        SELECT b.bill_id,1,'AUDIT-UNDERPAY' FROM bill b JOIN tenancy t USING(tenancy_id)
        WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';
      INSERT INTO payment_credit(payment_id,tenancy_id,amount)
        SELECT p.payment_id,t.tenancy_id,999999 FROM payment p CROSS JOIN tenancy t
        WHERE p.transaction_reference='AUDIT-UNDERPAY' AND t.tenancy_code='TEN-1205-02';
      SELECT json_build_object('paid',p.amount,'credit',pc.amount,
        'source_tenancy',b.tenancy_id,'credit_tenancy',pc.tenancy_id)
        FROM payment_credit pc JOIN payment p USING(payment_id) JOIN bill b USING(bill_id)
        WHERE p.transaction_reference='AUDIT-UNDERPAY';"""))
    rows.append(probe(database,'TC-FR-003-AUDIT-02-overspent-cross-tenancy-credit',"""
      INSERT INTO payment(bill_id,amount,transaction_reference)
        SELECT b.bill_id,5551,'AUDIT-OVERPAY' FROM bill b JOIN tenancy t USING(tenancy_id)
        WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';
      INSERT INTO credit_application(payment_id,bill_id,amount)
        SELECT p.payment_id,b.bill_id,99999 FROM payment p CROSS JOIN bill b JOIN tenancy t USING(tenancy_id)
        WHERE p.transaction_reference='AUDIT-OVERPAY' AND t.tenancy_code='TEN-1205-02' AND b.kind='regular';
      SELECT json_build_object('credit',pc.amount,'applied',ca.amount,'remaining_credit',lintel_credit_open(pc.payment_id),
        'credit_tenancy',pc.tenancy_id,'target_tenancy',b.tenancy_id,'target_balance',v.balance)
        FROM credit_application ca JOIN payment_credit pc USING(payment_id) JOIN payment p USING(payment_id)
        JOIN bill b ON b.bill_id=ca.bill_id JOIN v_bill_paid v ON v.bill_id=b.bill_id
        WHERE p.transaction_reference='AUDIT-OVERPAY';"""))
    rows.append(probe(database,'TC-FR-007-AUDIT-03-unfunded-refund-on-active-tenancy',"""
      INSERT INTO credit_refund(refund_code,tenancy_id,amount)
        SELECT 'AUDIT-UNFUNDED',tenancy_id,99999 FROM tenancy WHERE tenancy_code='TEN-1205-01';
      INSERT INTO credit_refund_payout(refund_id,transaction_reference,recorded_by)
        SELECT refund_id,'AUDIT-UNFUNDED-PAYOUT','00000000-0000-4000-8000-000000000001'
        FROM credit_refund WHERE refund_code='AUDIT-UNFUNDED';
      SELECT json_build_object('tenancy_status',t.status,'refund',r.amount,'refund_status',v.status,
        'funding_parts',(SELECT count(*) FROM credit_refund_part x WHERE x.refund_id=r.refund_id))
        FROM credit_refund r JOIN tenancy t USING(tenancy_id) JOIN v_credit_refund v USING(refund_id)
        WHERE r.refund_code='AUDIT-UNFUNDED';"""))
    rows.append(probe(database,'TC-FR-005-AUDIT-04-cross-property-bill',"""
      INSERT INTO property(property_code,property_name,address_line,city)
        VALUES('AUDIT-PROP','Synthetic audit property','Synthetic','Synthetic');
      INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
        SELECT property_id,'AUDIT-CYCLE','2026-10-01','2026-11-01','2026-10-01','2026-10-15'
        FROM property WHERE property_code='AUDIT-PROP';
      INSERT INTO bill(bill_number,cycle_id,tenancy_id,issue_date,due_date)
        SELECT 'AUDIT-CROSS-BILL',bc.cycle_id,t.tenancy_id,'2026-10-01','2026-10-15'
        FROM billing_cycle bc CROSS JOIN tenancy t WHERE bc.cycle_code='AUDIT-CYCLE' AND t.tenancy_code='TEN-1205-01';
      SELECT json_build_object('cycle_property',bc.property_id,'tenancy_property',s.property_id)
        FROM bill b JOIN billing_cycle bc USING(cycle_id) JOIN tenancy t USING(tenancy_id)
        CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
        WHERE b.bill_number='AUDIT-CROSS-BILL';"""))
    rows.append(probe(database,'TC-FR-006-AUDIT-05-reparent-retained-history',"""
      INSERT INTO property(property_code,property_name,address_line,city)
        VALUES('AUDIT-REPARENT','Synthetic audit destination','Synthetic','Synthetic');
      UPDATE rental_unit SET property_id=(SELECT property_id FROM property WHERE property_code='AUDIT-REPARENT')
        WHERE unit_code='U-1205';
      SELECT json_build_object('cycle_property',bc.property_id,'current_space_property',s.property_id,
        'history_property',h.space_snapshot->>'propertyId')
        FROM bill b JOIN billing_cycle bc USING(cycle_id) JOIN tenancy t USING(tenancy_id)
        CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
        JOIN occupancy_history h USING(tenancy_id)
        WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular' AND h.event='assign';"""))
    rows.append(probe(database,'TC-FR-002-AUDIT-06-cancelled-stay-exclusion',"""
      UPDATE tenancy SET status='cancelled' WHERE tenancy_code='TEN-1205-01';
      INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
        SELECT 'AUDIT-REBOOK',tenant_id,rate_id,bed_space_id,stay FROM tenancy WHERE tenancy_code='TEN-1205-01';"""))
    rows.append(probe(database,'TC-FR-006-AUDIT-07-append-only-control',
        'UPDATE bill_item SET amount=amount+1;'))
    rows.append(probe(database,'TC-FR-006-AUDIT-08-reversal-without-offset-lines',"""
      INSERT INTO billing_run_reversal(cycle_id,reason,reversed_by)
        SELECT cycle_id,'Synthetic audit marker without adjustments','00000000-0000-4000-8000-000000000001'
        FROM billing_cycle WHERE cycle_code='CYC-2026-09';
      SELECT json_build_object('reversal_rows',count(DISTINCT r.cycle_id),'remaining_balance',sum(v.balance))
        FROM billing_run_reversal r JOIN v_bill_paid v USING(cycle_id);"""))
    save('integrity-probes.json',rows)
    print(json.dumps(rows,indent=2))


def fixtures():
    database='lintel_test_audit_fixtures'
    clone(database)
    pg.seed('002_extra_demo',database)
    core=query_json((ROOT/'db/verify/001_core.sql').read_text(),database)
    pg.seed('003_move_out',database)
    pg.seed('004_transfer',database)
    care=query_json((ROOT/'db/verify/001_core.sql').read_text(),database)+query_json((ROOT/'db/verify/002_care.sql').read_text(),database)
    checks={'core':core,'care':care,'mismatches':[x for x in core+care if x['ok'] is not True]}
    save('fixture-verification.json',checks)
    print(json.dumps({'core_checks':len(core),'care_checks':len(care),'mismatches':checks['mismatches']}))


def recovery():
    source='lintel_test_audit_fixtures'
    target='lintel_test_audit_restored'
    pg.scratch_container()
    container=os.environ['LINTEL_TEST_CONTAINER']
    started=time.monotonic()
    dumped=subprocess.run([*pg.DOCKER,'exec',container,'pg_dump','-U','postgres','-Fc','-d',source],
      env=pg.environment(),capture_output=True,timeout=60,check=True)
    dump_seconds=time.monotonic()-started
    pg.sql(f'CREATE DATABASE {target} TEMPLATE template0;','postgres')
    restored_at=time.monotonic()
    restored=subprocess.run([*pg.DOCKER,'exec','-i',container,'pg_restore','-U','postgres',
      '--exit-on-error','--single-transaction','-d',target],input=dumped.stdout,
      env=pg.environment(),capture_output=True,timeout=60,check=True)
    restore_seconds=time.monotonic()-restored_at
    checks=query_json((ROOT/'db/verify/001_core.sql').read_text(),target)+query_json((ROOT/'db/verify/002_care.sql').read_text(),target)
    tables=pg.sql("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;",source).splitlines()
    def fingerprints(database):
        return {table:pg.sql(f"SELECT count(*)||'/'||md5(coalesce(string_agg(to_jsonb(t)::text,E'\\n' ORDER BY to_jsonb(t)::text),'')) FROM {table} t;",database) for table in tables}
    identical=fingerprints(source)==fingerprints(target)
    result={'id':'TC-NFR-AVAIL-004-AUDIT-10-scratch-restore','archive_bytes':len(dumped.stdout),
      'archive_sha256':hashlib.sha256(dumped.stdout).hexdigest(),'dump_seconds':dump_seconds,
      'restore_seconds':restore_seconds,'restore_plus_verification_seconds':time.monotonic()-restored_at,
      'table_fingerprints_equal':identical,'table_count':len(tables),'checks':checks,
      'mismatches':[x for x in checks if x['ok'] is not True],
      'limits':'Synthetic fixtures, same isolated PG16 cluster and tmpfs; not a defense-laptop or Neon recovery claim. Archive stays in process memory only.'}
    save('recovery.json',result)
    print(json.dumps({k:v for k,v in result.items() if k!='checks'},indent=2))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage',choices=['inventory','integrity','fixtures','recovery'])
    args=parser.parse_args()
    pg.scratch_container()
    globals()[args.stage]()

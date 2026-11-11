"""Measure captured real-route SQL and scratch-only optimization candidates.

Requires run_audit.py inventory, scale.sql, then capture_queries.mts.
No production migration is generated or applied. Five measured runs follow
one warm-up per query. EXPLAIN execution times exclude network and planning.
"""
from pathlib import Path
import json
import re
import statistics
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from run_audit import pg,save,query_json

DATABASE='lintel_test_audit_scale'
RUNS=5


def bind(query):
    def literal(value):
        if value is None:return 'NULL'
        if isinstance(value,bool):return 'TRUE' if value else 'FALSE'
        if isinstance(value,(int,float)):return str(value)
        return "'"+str(value).replace("'","''")+"'"
    return re.sub(r'\$(\d+)',lambda m:literal(query['values'][int(m[1])-1]),query['sql'])


def explain(sql,jit_off=False):
    text='BEGIN; SET LOCAL ROLE lintel_app; SET LOCAL statement_timeout=\'30s\';\n'
    if jit_off:text+='SET LOCAL jit=off;\n'
    text+='EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON,TIMING OFF) '+sql+';\nROLLBACK;'
    return query_json(text,DATABASE)[0]


def measure(sql,jit_off=False):
    explain(sql,jit_off)
    plans=[explain(sql,jit_off) for _ in range(RUNS)]
    times=[p['Execution Time'] for p in plans]
    return {'execution_ms':times,'median_ms':statistics.median(times),
      'planning_ms':[p['Planning Time'] for p in plans],
      'root_shared_hit_blocks':[p['Plan'].get('Shared Hit Blocks',0) for p in plans],
      'rows':plans[0]['Plan']['Actual Rows'],'representative_plan':plans[0]}


def scoped_money(sql,grouped=False):
    # These captured requests filter on identity/property, never on money.
    # Keep the original final scope predicate, ordering and pagination.
    start=sql.rindex('FROM bill bl JOIN v_bill_paid v')
    source=sql[start:]
    source=re.sub(r'\s+ORDER BY bl.created_at.*$','',source,flags=re.S)
    source=source.replace('JOIN v_bill_paid v ON v.bill_id = bl.bill_id ','')
    ctes='''WITH relevant_tenancies AS MATERIALIZED (
      SELECT DISTINCT bl.tenancy_id '''+source+'''),
    relevant_bills AS MATERIALIZED (
      SELECT b.* FROM bill b JOIN relevant_tenancies t USING(tenancy_id)),
    amounts AS MATERIALIZED (
      SELECT b.*,
        coalesce(i.billed,0) billed,coalesce(p.paid,0) paid,
        coalesce(d.deposit_applied,0) deposit_applied,
        coalesce(a.credit_applied,0) credit_applied,
        coalesce(f.credit_forwarded,0) credit_forwarded
      FROM relevant_bills b
      LEFT JOIN LATERAL (SELECT sum(x.amount) billed FROM bill_item x WHERE x.bill_id=b.bill_id) i ON TRUE
      LEFT JOIN LATERAL (SELECT sum(x.amount) paid FROM payment x WHERE x.bill_id=b.bill_id) p ON TRUE
      LEFT JOIN LATERAL (SELECT sum(x.amount) deposit_applied FROM deposit_settlement x WHERE x.bill_id=b.bill_id AND x.kind='deposit_apply') d ON TRUE
      LEFT JOIN LATERAL (SELECT sum(x.amount) credit_applied FROM credit_application x WHERE x.bill_id=b.bill_id) a ON TRUE
      LEFT JOIN LATERAL (SELECT sum(x.amount) credit_forwarded FROM payment_credit x JOIN payment y USING(payment_id) WHERE y.bill_id=b.bill_id) f ON TRUE),
    scoped_money AS MATERIALIZED (
      SELECT *, billed-paid+credit_forwarded-deposit_applied-credit_applied AS balance,
        CASE WHEN paid-credit_forwarded+deposit_applied+credit_applied>=billed THEN 'paid'
             WHEN paid-credit_forwarded+deposit_applied+credit_applied>0 THEN 'partial'
             WHEN (now() AT TIME ZONE 'Asia/Manila')::date>due_date THEN 'overdue'
             ELSE 'unpaid' END status FROM amounts)
    '''
    if grouped:
        start=ctes.index('    amounts AS MATERIALIZED (')
        end=ctes.index('    scoped_money AS MATERIALIZED (')
        aggregates='''    scoped_items AS (SELECT x.bill_id,sum(x.amount) billed FROM bill_item x JOIN relevant_bills b USING(bill_id) GROUP BY x.bill_id),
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
        '''
        ctes=ctes[:start]+aggregates+ctes[end:]
    return ctes+sql.replace('v_bill_paid','scoped_money')


def result_rows(sql):
    return query_json("SET ROLE lintel_app; SELECT coalesce(json_agg(row_to_json(x)),'[]') FROM ("+sql+") x;",DATABASE)


def main():
    pg.scratch_container()
    pg.sql('DROP INDEX IF EXISTS audit_candidate_bill_order,audit_candidate_actor_order,audit_candidate_live_sessions;',DATABASE)
    capture=json.loads((HERE/'captured-queries.json').read_text())
    by_id={r['id']:r for r in capture['requests']}
    selected=[('bill_detail',0),('bill_page',0),('bill_page_count',1),('dashboard_money',3),
      ('dashboard_latest_cycle',4),('units',1),('tenancies',0),('audit_actor',0),('audit_actor_count',1)]
    routes={'bill_page_count':'bill_page','dashboard_money':'dashboard','dashboard_latest_cycle':'dashboard','audit_actor_count':'audit_actor'}
    queries={name:bind(by_id[routes.get(name,name)]['queries'][i]) for name,i in selected}
    queries['session_cleanup_due']="""SELECT id FROM sessions
      WHERE revoked_at IS NULL AND (expires_at<=now() OR idle_expires_at<=now())
      ORDER BY expires_at,id LIMIT 500 FOR UPDATE SKIP LOCKED"""
    out={'method':{'warmups':1,'runs':RUNS,'timing':'EXPLAIN ANALYZE, BUFFERS, TIMING OFF',
      'scope':'one connection/query, synthetic workload, warm tmpfs, no concurrent load, no latency SLO claim'},
      'table_rows':query_json("SELECT json_object_agg(name,n) FROM ("+
        ' UNION ALL '.join(f"SELECT '{t}' name,count(*) n FROM {t}" for t in ['property','rental_unit','tenancy','billing_cycle','bill','bill_item','payment','sessions','audit_log'])+
        ') x;',DATABASE),'queries':{}}
    for name,sql in queries.items():
        out['queries'][name]={'sql':sql,'baseline':measure(sql)}
        print(name,'baseline',out['queries'][name]['baseline']['median_ms'],flush=True)
    # Candidate SQL is fully reviewable; none is installed in db/migrations.
    indexes="""CREATE INDEX audit_candidate_bill_order ON bill(tenancy_id,issue_date,bill_id);
    CREATE INDEX audit_candidate_actor_order ON audit_log(actor_id,created_at,id);
    CREATE INDEX audit_candidate_live_sessions ON sessions(expires_at,id) WHERE revoked_at IS NULL;
    ANALYZE;"""
    (HERE/'candidate-indexes.sql').write_text('-- Scratch benchmark candidates only; not an approved migration.\n'+indexes+'\n')
    pg.sql(indexes,DATABASE)
    for name,sql in queries.items():
        out['queries'][name]['with_candidate_indexes']=measure(sql)
    for name in ['bill_detail','bill_page']:
        original=result_rows(queries[name])
        for grouped,label in [(False,'lateral_scoped_candidate'),(True,'grouped_scoped_candidate')]:
            sql=scoped_money(queries[name],grouped)
            candidate=result_rows(sql)
            equivalent=original==candidate
            if not equivalent:raise AssertionError(f'{name}: {label} output differs')
            (HERE/f'candidate-{name}-{label}.sql').write_text('-- Scratch experiment only; preserve all scope checks when implementing.\n'+sql+';\n')
            out['queries'][name][label]=measure(sql)
            out['queries'][name][label]['output_equal']=equivalent
            print(name,label,out['queries'][name][label]['median_ms'],flush=True)
        out['queries'][name]['grouped_scoped_no_jit']=measure(scoped_money(queries[name],True),jit_off=True)
    save('benchmark-results.json',out)
    for name,row in out['queries'].items():
        print(name,{k:round(v['median_ms'],3) for k,v in row.items() if isinstance(v,dict) and 'median_ms' in v})


if __name__=='__main__':main()

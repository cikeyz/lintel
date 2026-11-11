"""Check audit inventory coverage, local links and the cited observations."""
from pathlib import Path
import hashlib
import json
import re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
read=lambda name:json.loads((HERE/name).read_text())
checks=[]


def check(name,ok):
    checks.append({'check':name,'ok':bool(ok)})
    if not ok:raise AssertionError(name)


catalog=read('catalog.json')
inventory=read('inventory.json')
report=(HERE.parents[1]/'database-audit-2026-11-11.md').read_text()
native_tables={c['table_name'] for c in catalog['columns'] if c['kind']=='r'}
section=report.split('**Disposition of every table**',1)[1].split('**Implementation sequence**',1)[0]
reviewed=re.findall(r'^\| ([a-z_]+) \|',section,re.M)
check('all_native_tables_reviewed_exactly_once',len(reviewed)==len(set(reviewed)) and set(reviewed)==native_tables)
check('native_inventory_counts',len(native_tables)==37 and sum(c['kind']=='r' for c in catalog['columns'])==326
      and sum(c['kind']=='f' for c in catalog['constraints'])==81 and len(inventory['indexes'])==115
      and len(inventory['triggers'])==50 and sum(c['kind']=='c' for c in catalog['constraints'])==67)
check('applied_migration_sources_unchanged',all(hashlib.sha256((ROOT/'db/migrations'/name).read_bytes()).hexdigest()==value
      for name,value in inventory['migration_sha256'].items()))
for path in [HERE/'README.md',HERE.parents[1]/'database-audit-2026-11-11.md',ROOT/'docs/02-data/README.md',ROOT/'docs/README.md']:
    broken=[]
    for target in re.findall(r'\[[^\]]+\]\(([^)]+)\)',path.read_text()):
        if re.match(r'https?://|#',target):continue
        if (path.parent/target).resolve()==HERE/'audit-validation.json':continue  # This run writes its own result below.
        if not (path.parent/target.split('#')[0]).exists():broken.append(target)
    check('local_links_'+str(path.relative_to(ROOT)),not broken)
check('authored_report_uses_ascii',report.isascii())
probes=read('integrity-probes.json')
check('eight_distinct_integrity_probes',len(probes)==8 and len({x['id'] for x in probes})==8)
check('six_problematic_states_accepted',sum(x['accepted'] for x in probes)==6)
check('two_rejection_controls_observed',sum(not x['accepted'] for x in probes)==2)
race=read('rule-race.json')
check('rule_race_observed',race['plan_barrier_observed'] and race['plan_transaction_exit']==0
      and race['patch_transaction_exit']==0 and race['observed']['cycle_status']=='posted'
      and race['observed']['stored_rule_method']=='occupancy_day' and race['observed']['days_present'] is None)
fixtures=read('fixture-verification.json')
check('golden_fixture_assertions',len(fixtures['core'])==14 and len(fixtures['care'])==26 and not fixtures['mismatches'])
recovery=read('recovery.json')
check('restore_fingerprints_and_assertions',recovery['table_fingerprints_equal'] and recovery['table_count']==37
      and len(recovery['checks'])==26 and not recovery['mismatches'])
capture=read('captured-queries.json')
check('real_read_routes_succeed',len(capture['requests'])==6 and all(r['status']==200 for r in capture['requests']))
check('captured_sql_excludes_authentication',all(not re.search(r'token_hash|csrf_token_hash|password_hash|\bsessions\b',q['sql'],re.I)
      for r in capture['requests'] for q in r['queries']))
bench=read('benchmark-results.json')
for name,row in bench['queries'].items():
    for variant,value in row.items():
        if isinstance(value,dict) and 'execution_ms' in value:
            check('five_measurements_'+name+'_'+variant,len(value['execution_ms'])==5)
for name in ['bill_detail','bill_page']:
    check('candidate_output_equivalence_'+name,all(bench['queries'][name][variant]['output_equal']
        for variant in ['lateral_scoped_candidate','grouped_scoped_candidate']))
check('native_suite_result',bool(re.search(r'Ran 51 tests', (HERE/'native-tests.txt').read_text()))
      and 'OK (skipped=1)' in (HERE/'native-tests.txt').read_text())
check('application_suite_result',bool(re.search(r'Tests\s+282 passed', (HERE/'app-tests.txt').read_text())))
check('mirror_result','"mismatches": []' in (HERE/'mirror-check.txt').read_text())
output={'checks':checks,'failures':sum(not c['ok'] for c in checks)}
(HERE/'audit-validation.json').write_text(json.dumps(output,indent=2)+'\n')
print(json.dumps({'checks':len(checks),'failures':output['failures']}))

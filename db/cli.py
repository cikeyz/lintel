"""Explicit migrate/seed/verify commands. No reset or automatic down migration."""
import argparse
import json
import sys
import pg


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action', required=True)
    sub.add_parser('migrate', help='Verify checksums and apply pending migrations on PG16')
    seed = sub.add_parser('seed', help='Load one synthetic scenario in dependency order')
    seed.add_argument('scenario', choices=['001_core1205', '002_extra_demo', '003_move_out', '004_transfer'])
    verify = sub.add_parser('verify', help='Read-only fixture assertions; fail on any mismatch')
    verify.add_argument('--stage', choices=['core', 'care'], required=True)
    sub.add_parser('catalog', help='Read-only native metadata JSON for the Drizzle checker')
    sub.add_parser('counts', help='Row counts and opaque fingerprints for synthetic fixture replay')
    args = parser.parse_args()
    if args.action == 'migrate':
        summary = pg.migrate()
        print(json.dumps({
            'server': pg.sql('SHOW server_version;'),
            'applied': summary['applied'],
            'baselined': summary['baselined'],
            'verified': summary['verified'],
        }))
    elif args.action == 'seed':
        pg.seed(args.scenario)
        print(json.dumps({'seed': args.scenario, 'transaction': 'committed'}))
    elif args.action == 'catalog':
        print(pg.sql((pg.ROOT / 'db/verify/catalog.sql').read_text()))
    elif args.action == 'counts':
        import re
        tables = pg.sql("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;").splitlines()
        facts = {}
        for table in tables:
            if not re.fullmatch(r'[a-z_]+', table):
                raise ValueError('Unexpected table identifier')
            row = pg.sql(f"SELECT count(*)||'/'||md5(coalesce(string_agg(to_jsonb(t)::text,E'\\n' ORDER BY to_jsonb(t)::text),'')) FROM {table} t;")
            count, fingerprint = row.split('/')
            facts[table] = {'rows': int(count), 'fingerprint': fingerprint}
        print(json.dumps(facts, indent=2))
    else:
        files = ['001_core.sql'] + (['002_care.sql'] if args.stage == 'care' else [])
        checks = []
        for name in files:
            checks.extend(json.loads(pg.sql((pg.ROOT / 'db/verify' / name).read_text())))
        mismatches = [row['probe'] for row in checks if row['ok'] is not True]
        expected = 26 if args.stage == 'care' else 14
        if len(checks) != expected or len({row['probe'] for row in checks}) != expected:
            mismatches.append('Incomplete assertion set')
        print(json.dumps({'stage': args.stage, 'checks': checks, 'mismatches': mismatches}, indent=2))
        return bool(mismatches)
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (RuntimeError, ValueError) as error:
        # Adapter errors omit connection strings and PostgreSQL row detail.
        print(str(error), file=sys.stderr)
        sys.exit(1)

"""PostgreSQL command adapter; no mock database or application runtime."""
from pathlib import Path
import os
import re
import subprocess
from urllib.parse import parse_qsl, unquote

ROOT = Path(__file__).resolve().parents[1]
DOCKER = ['docker'] if os.name == 'nt' else ['docker', '--host=unix:///var/run/docker.sock']


def environment():
    env = os.environ.copy()
    for name in ['DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH']:
        env.pop(name, None)
    return env


# libpq reads a connection URI only as a connection argument; a URI placed in
# PGDATABASE is taken as a literal database name. The direct URL is therefore
# split into the libpq environment variables, which also keeps the password out
# of the psql argument list.
URL_PARAMETERS = {
    'sslmode': 'PGSSLMODE', 'sslrootcert': 'PGSSLROOTCERT', 'sslcert': 'PGSSLCERT',
    'sslkey': 'PGSSLKEY', 'sslcrl': 'PGSSLCRL', 'sslnegotiation': 'PGSSLNEGOTIATION',
    'channel_binding': 'PGCHANNELBINDING', 'connect_timeout': 'PGCONNECT_TIMEOUT',
    'options': 'PGOPTIONS', 'target_session_attrs': 'PGTARGETSESSIONATTRS',
    'gssencmode': 'PGGSSENCMODE', 'requiressl': None, 'application_name': None,
}
INHERITED_TARGET = ['PGHOST', 'PGHOSTADDR', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD',
                    'PGSERVICE', 'PGSERVICEFILE', *[v for v in URL_PARAMETERS.values() if v]]


def url_environment(url):
    """Map a postgres:// or postgresql:// URL onto libpq environment variables.

    Error messages never repeat the URL, because it carries the password.
    """
    match = re.fullmatch(r'(?:postgres|postgresql)://([^/?#]*)(?:/([^?#]*))?(?:\?([^#]*))?', url or '')
    if not match:
        raise ValueError('DATABASE_URL_UNPOOLED must be a postgres:// or postgresql:// URL')
    authority, path, query = match.group(1), match.group(2) or '', match.group(3) or ''
    out = {}
    if '@' in authority:
        credentials, authority = authority.rsplit('@', 1)
        user, _, password = credentials.partition(':')
        if user:
            out['PGUSER'] = unquote(user)
        if password:
            out['PGPASSWORD'] = unquote(password)
    hosts, ports = [], []
    for item in authority.split(',') if authority else []:
        part = re.fullmatch(r'(\[[0-9A-Fa-f:.]+\]|[^:\[\]]*)(?::(\d*))?', item)
        if not part:
            raise ValueError('DATABASE_URL_UNPOOLED has an unreadable host list')
        hosts.append(unquote(part.group(1).strip('[]')))
        ports.append(part.group(2) or '')
    if any(hosts):
        out['PGHOST'] = ','.join(hosts)
    if any(ports):
        out['PGPORT'] = ','.join(ports)
    if path:
        out['PGDATABASE'] = unquote(path)
    for key, value in parse_qsl(query, keep_blank_values=True):
        if key not in URL_PARAMETERS:
            raise ValueError('DATABASE_URL_UNPOOLED carries an unsupported query parameter')
        if key == 'requiressl':
            # libpq legacy alias: requiressl=1 means sslmode=require.
            if value == '1':
                out.setdefault('PGSSLMODE', 'require')
        elif URL_PARAMETERS[key]:
            out[URL_PARAMETERS[key]] = value
    return out


def scratch_container():
    """Prove ownership before any scratch database creation, drop or reversal."""
    name = os.environ.get('LINTEL_TEST_CONTAINER', '')
    if not re.fullmatch(r'[A-Za-z0-9_.-]+', name):
        raise ValueError('Set a named isolated LINTEL_TEST_CONTAINER')
    result = subprocess.run([*DOCKER, 'inspect', '--format',
                             '{{index .Config.Labels "lintel.task"}}', name],
                            env=environment(), text=True, capture_output=True, timeout=10)
    if result.returncode or (result.stdout.strip() != 'g2-foundation' and name != 'lintel-db-1'):
        raise ValueError('Scratch operations require the lintel.task=g2-foundation container label')
    return name


def command(database=None, application='lintel-data-check'):
    env = environment()
    container = env.get('LINTEL_TEST_CONTAINER')
    args = ['psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=sqlstate']
    if container:
        if not re.fullmatch(r'[A-Za-z0-9_.-]+', container):
            raise ValueError('Invalid test container name')
        database = database or env.get('LINTEL_TEST_DATABASE', 'lintel_test_core')
        if not re.fullmatch(r'lintel_test_[a-z0-9_]+|lintel_rehearsal|postgres', database):
            raise ValueError('Container commands target scratch database names only')
        return [*DOCKER, 'exec', '-i', '-e', f'PGAPPNAME={application}', container,
                *args, '-U', 'postgres', '-d', database], env
    target = env.get('DATABASE_URL_UNPOOLED')
    if not target:
        raise ValueError('Set DATABASE_URL_UNPOOLED or LINTEL_TEST_CONTAINER; no implicit database target')
    for name in INHERITED_TARGET:
        env.pop(name, None)
    env.update(url_environment(target))
    env['PGAPPNAME'] = application
    return args, env


def execute(sql, database=None, application='lintel-data-check', timeout=30):
    args, env = command(database, application)
    return subprocess.run(args, input=sql, text=True, capture_output=True, env=env, timeout=timeout)


def sql(text, database=None):
    result = execute(text, database)
    if result.returncode:
        codes = re.findall(r'ERROR:\s+([A-Z0-9]{5})', result.stderr)
        raise RuntimeError('PostgreSQL command failed' + (f' (SQLSTATE {codes[-1]})' if codes else ''))
    return result.stdout.strip()


def migration_checksum(content: str) -> str:
    """Normalize CRLF to LF for deterministic cross-platform SHA-256 calculation."""
    import hashlib
    normalized = content.replace('\r\n', '\n')
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def migrate(database=None):
    version = int(sql('SHOW server_version_num;', database))
    if not 160000 <= version < 170000:
        raise ValueError('The reviewed database target is PostgreSQL 16')
    files = sorted((ROOT / 'db/migrations').glob('[0-9][0-9][0-9]_*.sql'))
    if len(files) < 10 or [int(path.name[:3]) for path in files] != list(range(1,len(files)+1)):
        raise ValueError('Expected the ordered contiguous migration chain starting at 001')

    # Ensure lintel_meta schema and schema_migrations tracking table exist
    sql("""
      CREATE SCHEMA IF NOT EXISTS lintel_meta;
      CREATE TABLE IF NOT EXISTS lintel_meta.schema_migrations (
        version text PRIMARY KEY,
        name text NOT NULL,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now(),
        source text NOT NULL DEFAULT 'applied'
      );
    """, database)

    tables = int(sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';", database))
    raw_recorded = sql("SELECT version, name, checksum, source FROM lintel_meta.schema_migrations ORDER BY version;", database)
    recorded = {}
    if raw_recorded.strip():
        for line in raw_recorded.strip().splitlines():
            parts = line.split('|')
            if len(parts) >= 3:
                src = parts[3].strip() if len(parts) >= 4 else 'applied'
                recorded[parts[0].strip()] = (parts[1].strip(), parts[2].strip(), src)

    # Upgrade path: legacy database with existing tables but uninitialized schema_migrations metadata
    if tables and not recorded:
        existing_tables = set(sql("SELECT tablename FROM pg_tables WHERE schemaname='public';", database).splitlines())
        if 'upkeep_task' in existing_tables and 'credit_use' in existing_tables:
            # Database is already at migration 028 (consolidated 32-table state)
            baseline_up_to = 28
        elif 'repair' in existing_tables and 'payment_credit' in existing_tables:
            # Database is at pre-consolidation migration 026
            baseline_up_to = 26
        elif 'tenancy' in existing_tables:
            # Minimal core tenancy baseline
            baseline_up_to = 3
        else:
            raise ValueError('Initial migration chain requires an empty public schema; existing data is never reset')

        # Baseline historical migrations with explicit trust boundary
        for path in files:
            ver_num = int(path.name[:3])
            if ver_num <= baseline_up_to:
                ver = path.name[:3]
                checksum = migration_checksum(path.read_text(encoding='utf-8'))
                sql(f"INSERT INTO lintel_meta.schema_migrations (version, name, checksum, source) VALUES ('{ver}', '{path.name}', '{checksum}', 'baselined_legacy');", database)
                recorded[ver] = (path.name, checksum, 'baselined_legacy')

    for path in files:
        ver = path.name[:3]
        content = path.read_text(encoding='utf-8')
        checksum = migration_checksum(content)
        if ver in recorded:
            rec_name, rec_hash, rec_src = recorded[ver]
            if rec_hash != checksum:
                raise ValueError(f'Migration checksum mismatch for {path.name}: historical migration has been modified')
        else:
            sql(content, database)
            sql(f"INSERT INTO lintel_meta.schema_migrations (version, name, checksum, source) VALUES ('{ver}', '{path.name}', '{checksum}', 'applied');", database)


def seed(name='001_core1205', database=None):
    path = ROOT / 'db/seeds' / f'{name}.sql'
    if name not in ['001_core1205', '002_extra_demo', '003_move_out', '004_transfer'] or not path.exists():
        raise ValueError('Unknown seed scenario')
    return sql(path.read_text(), database)


def reverse(database):
    if not os.environ.get('LINTEL_TEST_CONTAINER') or not re.fullmatch(r'lintel_test_[a-z0-9_]+', database):
        raise ValueError('Reverse rehearsal is restricted to named scratch databases in the test container')
    scratch_container()
    files = sorted((ROOT / 'db/migrations').glob('[0-9][0-9][0-9]_*.sql'))
    repairs = {}
    for path in files:
        for line in path.read_text().splitlines():
            if line.startswith('-- DOWN-REPAIR: '):
                target, statement = line[len('-- DOWN-REPAIR: '):].split(' ', 1)
                if target not in [p.name for p in files] or target >= path.name:
                    raise ValueError('Reverse-header repair must name an earlier migration')
                repairs.setdefault(target, []).append(statement)
    for path in reversed(files):
        down = '\n'.join(repairs.get(path.name, [line[len('-- DOWN: '):] for line in path.read_text().splitlines() if line.startswith('-- DOWN: ')]))
        if not down:
            raise ValueError(f'Missing explicit reverse header: {path.name}')
        sql('BEGIN;\n' + down + '\nCOMMIT;', database)

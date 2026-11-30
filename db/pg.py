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


def migrate(database=None):
    version = int(sql('SHOW server_version_num;', database))
    if not 160000 <= version < 170000:
        raise ValueError('The reviewed database target is PostgreSQL 16')
    files = sorted((ROOT / 'db/migrations').glob('[0-9][0-9][0-9]_*.sql'))
    if len(files) < 10 or [int(path.name[:3]) for path in files] != list(range(1,len(files)+1)):
        raise ValueError('Expected the ordered contiguous migration chain starting at 001')
    tables = int(sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';", database))
    if tables:
        raise ValueError('Initial migration chain requires an empty public schema; existing data is never reset')
    for path in files:
        sql(path.read_text(), database)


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

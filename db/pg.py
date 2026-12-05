"""PostgreSQL command adapter; no mock database or application runtime."""
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import queue
import re
import subprocess
import threading
from urllib.parse import parse_qsl, unquote

ROOT = Path(__file__).resolve().parents[1]
DOCKER = ['docker'] if os.name == 'nt' else ['docker', '--host=unix:///var/run/docker.sock']

MIGRATION_FILE_RE = re.compile(r'^([0-9]{3})_([A-Za-z0-9][A-Za-z0-9_.-]*)\.sql$')
SHA256_RE = re.compile(r'^[0-9a-f]{64}$')
VALID_SOURCES = frozenset({'applied', 'baselined_legacy'})
MIGRATION_LOCK_KEY = 6109457218349201
LOCK_SENTINEL = '__LINTEL_MIGRATE_LOCK_ACQUIRED__'

LEGACY_VIEWS = frozenset({
    'v_bill_paid',
    'v_credit_refund',
    'v_repair_history',
    'v_tenant_balance',
})

LEGACY_028_TABLES = frozenset({
    'allocation_rule', 'app_user', 'audit_log', 'bed_space', 'bill', 'bill_item',
    'billing_cycle', 'condition_record', 'credit_refund', 'credit_use',
    'damage_report', 'deposit_settlement', 'inspection', 'issue_category',
    'maintenance_schedule', 'occupancy_history', 'outbox', 'payment', 'property',
    'property_asset', 'rental_rate', 'rental_unit', 'room', 'sessions', 'tenancy',
    'tenant', 'upkeep_task', 'user_property_access', 'utility_allocation',
    'utility_charge', 'verified_charge', 'verified_charge_report',
})

LEGACY_026_TABLES = frozenset({
    'allocation_rule', 'app_user', 'audit_log', 'bed_space', 'bill', 'bill_item',
    'billing_cycle', 'billing_run_reversal', 'condition_record',
    'credit_application', 'credit_refund', 'credit_refund_part',
    'credit_refund_payout', 'damage_report', 'deposit_settlement', 'inspection',
    'issue_category', 'maintenance_schedule', 'maintenance_task',
    'occupancy_history', 'outbox', 'payment', 'payment_credit', 'property',
    'property_asset', 'rental_rate', 'rental_unit', 'repair', 'room', 'sessions',
    'tenancy', 'tenant', 'user_property_access', 'utility_allocation',
    'utility_charge', 'verified_charge', 'verified_charge_report',
})

LEGACY_028_REQUIRED_COLUMNS = {
    'payment': frozenset({'credit_forwarded_amount', 'official_receipt_number'}),
    'credit_refund': frozenset({'paid_at', 'payout_recorded_by', 'transaction_reference'}),
    'credit_use': frozenset({'use_kind', 'payment_id', 'bill_id', 'refund_id', 'amount'}),
    'upkeep_task': frozenset({'task_type', 'report_id', 'schedule_id', 'status', 'due_date', 'action_description'}),
}

SCHEMA_MIGRATIONS_DDL = """
CREATE SCHEMA IF NOT EXISTS lintel_meta;
CREATE TABLE IF NOT EXISTS lintel_meta.schema_migrations (
  version text PRIMARY KEY CHECK (version ~ '^[0-9]{3}$'),
  name text NOT NULL UNIQUE,
  checksum text NOT NULL CHECK (checksum ~ '^[0-9a-f]{64}$'),
  applied_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'applied' CHECK (source IN ('applied', 'baselined_legacy'))
);
""".strip()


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


def execute(sql_text, database=None, application='lintel-data-check', timeout=30):
    args, env = command(database, application)
    return subprocess.run(args, input=sql_text, text=True, capture_output=True, env=env, timeout=timeout)


def sql(text, database=None):
    result = execute(text, database)
    if result.returncode:
        codes = re.findall(r'ERROR:\s+([A-Z0-9]{5})', result.stderr)
        raise RuntimeError('PostgreSQL command failed' + (f' (SQLSTATE {codes[-1]})' if codes else ''))
    return result.stdout.strip()


def _sql_literal(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def migration_checksum(content: str) -> str:
    """Normalize CRLF to LF for deterministic cross-platform SHA-256 calculation."""
    normalized = content.replace('\r\n', '\n')
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def load_migration_files(migrations_dir: Path | None = None) -> list[Path]:
    """Load and validate an ordered, contiguous migration chain starting at 001."""
    directory = Path(migrations_dir) if migrations_dir is not None else (ROOT / 'db/migrations')
    if not directory.is_dir():
        raise ValueError(f'Migrations directory not found: {directory}')

    sql_files = sorted(p for p in directory.iterdir() if p.is_file() and p.suffix == '.sql')
    unexpected = [p.name for p in sql_files if not MIGRATION_FILE_RE.fullmatch(p.name)]
    if unexpected:
        raise ValueError(f'Unexpected migration file(s) in {directory}: {", ".join(unexpected)}')

    if not sql_files:
        raise ValueError('Expected the ordered contiguous migration chain starting at 001')

    versions = [int(p.name[:3]) for p in sql_files]
    if versions != list(range(1, len(sql_files) + 1)):
        raise ValueError('Expected the ordered contiguous migration chain starting at 001')

    return sql_files


def validate_manifest(files: list[Path], manifest_path: Path | None = None) -> dict[str, dict]:
    """Validate complete manifest integrity against the migration files on disk."""
    path = Path(manifest_path) if manifest_path is not None else (ROOT / 'db/schema_migrations.json')
    if not path.is_file():
        raise ValueError(f'Migration checksum manifest not found: {path}')

    try:
        manifest = json.loads(path.read_text(encoding='utf-8'))
    except json.JSONDecodeError as exc:
        raise ValueError(f'Invalid migration checksum manifest JSON: {exc.msg}') from exc

    if not isinstance(manifest, dict):
        raise ValueError('Migration checksum manifest must be a JSON object')
    if manifest.get('algorithm') != 'sha256':
        raise ValueError('Migration checksum manifest must declare algorithm="sha256"')

    entries = manifest.get('migrations')
    if not isinstance(entries, dict) or not entries:
        raise ValueError('Migration checksum manifest must contain a non-empty migrations map')

    declared_total = manifest.get('total_migrations')
    if declared_total is not None and declared_total != len(entries):
        raise ValueError(
            f'Migration manifest total_migrations ({declared_total}) does not match entry count ({len(entries)})'
        )

    validated_entries: dict[str, dict] = {}
    seen_versions: set[str] = set()
    for name, entry in entries.items():
        if not isinstance(entry, dict):
            raise ValueError(f'Invalid manifest entry for {name}')
        match = MIGRATION_FILE_RE.fullmatch(name)
        if not match:
            raise ValueError(f'Invalid migration filename in manifest: {name}')
        version = entry.get('version')
        entry_name = entry.get('name', name)
        digest = entry.get('sha256')
        if version != match.group(1) or entry_name != name:
            raise ValueError(f'Inconsistent manifest metadata for {name}')
        if not isinstance(digest, str) or not SHA256_RE.fullmatch(digest):
            raise ValueError(f'Invalid SHA-256 checksum in manifest for {name}')
        if version in seen_versions:
            raise ValueError(f'Duplicate migration version in manifest: {version}')
        seen_versions.add(version)
        validated_entries[name] = {
            'version': version,
            'name': name,
            'sha256': digest,
        }

    disk_by_name = {f.name: f for f in files}
    disk_by_version = {f.name[:3]: f.name for f in files}
    manifest_by_version = {meta['version']: name for name, meta in validated_entries.items()}

    renamed = []
    for ver, disk_name in sorted(disk_by_version.items()):
        man_name = manifest_by_version.get(ver)
        if man_name is not None and man_name != disk_name:
            renamed.append(f'{man_name} -> {disk_name}')
    if renamed:
        raise ValueError(f'Renamed migration(s) detected against manifest: {", ".join(renamed)}')

    missing_in_manifest = [f.name for f in files if f.name not in validated_entries]
    if missing_in_manifest:
        raise ValueError(f'Unexpected or unmanifested migration file(s): {", ".join(missing_in_manifest)}')

    missing_on_disk = [name for name in sorted(validated_entries) if name not in disk_by_name]
    if missing_on_disk:
        raise ValueError(f'Missing migration file(s) declared in manifest: {", ".join(missing_on_disk)}')

    for f in files:
        digest = migration_checksum(f.read_text(encoding='utf-8'))
        expected = validated_entries[f.name]['sha256']
        if digest != expected:
            raise ValueError(f'Migration manifest checksum mismatch for {f.name}: historical migration has been modified')

    return validated_entries


def _scan_top_level_transactions(sql_text: str):
    """Identify top-level SQL transaction control statements outside comments/strings/dollar-quotes."""
    i = 0
    n = len(sql_text)
    tokens: list[tuple[str, int, int]] = []
    while i < n:
        ch = sql_text[i]
        if ch == '-' and i + 1 < n and sql_text[i + 1] == '-':
            j = sql_text.find('\n', i)
            i = n if j == -1 else j + 1
            continue
        if ch == '/' and i + 1 < n and sql_text[i + 1] == '*':
            depth = 1
            i += 2
            while i < n and depth > 0:
                if sql_text[i:i + 2] == '/*':
                    depth += 1
                    i += 2
                elif sql_text[i:i + 2] == '*/':
                    depth -= 1
                    i += 2
                else:
                    i += 1
            continue
        if ch == "'":
            i += 1
            while i < n:
                if sql_text[i] == "'":
                    if i + 1 < n and sql_text[i + 1] == "'":
                        i += 2
                    else:
                        i += 1
                        break
                else:
                    i += 1
            continue
        if ch == '"':
            i += 1
            while i < n:
                if sql_text[i] == '"':
                    if i + 1 < n and sql_text[i + 1] == '"':
                        i += 2
                    else:
                        i += 1
                        break
                else:
                    i += 1
            continue
        if ch == '$':
            m = re.match(r'\$([A-Za-z_][A-Za-z0-9_]*)?\$', sql_text[i:])
            if m:
                tag = m.group(0)
                end = sql_text.find(tag, i + len(tag))
                if end == -1:
                    raise ValueError('Unterminated dollar-quoted string in migration SQL')
                i = end + len(tag)
                continue
        if ch.isalpha() or ch == '_':
            start = i
            while i < n and (sql_text[i].isalnum() or sql_text[i] == '_'):
                i += 1
            tokens.append((sql_text[start:i].upper(), start, i))
            continue
        if ch == ';':
            tokens.append((';', i, i + 1))
        i += 1

    statements: list[list[tuple[str, int, int]]] = []
    current: list[tuple[str, int, int]] = []
    for tok in tokens:
        if tok[0] == ';':
            if current:
                statements.append(current)
                current = []
        else:
            current.append(tok)
    if current:
        statements.append(current)
    return statements, tokens


def _wrap_migration_atomic(content: str, version: str, name: str, checksum: str) -> str:
    """Combine migration SQL and checksum INSERT into one atomic PostgreSQL transaction."""
    normalized = content.replace('\r\n', '\n')
    insert_stmt = (
        'INSERT INTO lintel_meta.schema_migrations (version, name, checksum, source) '
        f"VALUES ({_sql_literal(version)}, {_sql_literal(name)}, {_sql_literal(checksum)}, 'applied');"
    )
    statements, tokens = _scan_top_level_transactions(normalized)
    if not statements:
        return f'BEGIN;\n{insert_stmt}\nCOMMIT;\n'

    tx_starts = []
    tx_commits = []
    tx_rollbacks = []
    for idx, stmt in enumerate(statements):
        head = stmt[0][0]
        if head == 'BEGIN' or (head == 'START' and len(stmt) >= 2 and stmt[1][0] == 'TRANSACTION'):
            tx_starts.append((idx, stmt[0][1]))
        elif head == 'COMMIT' or (head == 'END' and (len(stmt) == 1 or stmt[1][0] in ('TRANSACTION', 'WORK'))):
            tx_commits.append((idx, stmt[0][1]))
        elif head in ('ROLLBACK', 'ABORT'):
            tx_rollbacks.append((idx, stmt[0][1]))

    if not tx_starts and not tx_commits and not tx_rollbacks:
        suffix = '' if tokens and tokens[-1][0] == ';' else ';'
        return f'BEGIN;\n{normalized}{suffix}\n{insert_stmt}\nCOMMIT;\n'

    if (
        tx_starts
        and len(tx_commits) == 1
        and not tx_rollbacks
        and tx_starts[0][0] == 0
        and tx_commits[0][0] == len(statements) - 1
    ):
        commit_pos = tx_commits[0][1]
        before = normalized[:commit_pos].rstrip()
        if before and not before.endswith(';'):
            before += ';'
        return f'{before}\n{insert_stmt}\n{normalized[commit_pos:]}'

    raise ValueError(
        f'Migration {name} contains unsupported transaction boundaries and cannot be applied atomically'
    )


@contextmanager
def _acquire_migration_lock(database=None, timeout: int = 60):
    """Hold a session-level PostgreSQL advisory lock across the entire migrate() run."""
    args, env = command(database, application='lintel-migrate-lock')
    proc = subprocess.Popen(
        args,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        env=env,
    )
    out_q: queue.Queue[str | None] = queue.Queue()

    def _reader():
        assert proc.stdout is not None
        try:
            for line in proc.stdout:
                out_q.put(line.strip())
        finally:
            out_q.put(None)

    thread = threading.Thread(target=_reader, daemon=True)
    thread.start()
    try:
        assert proc.stdin is not None
        proc.stdin.write(
            f"SET statement_timeout = '{int(timeout)}s';\n"
            f"SELECT pg_advisory_lock({MIGRATION_LOCK_KEY});\n"
            f"SELECT '{LOCK_SENTINEL}';\n"
        )
        proc.stdin.flush()

        acquired = False
        while True:
            try:
                line = out_q.get(timeout=timeout)
            except queue.Empty as exc:
                raise RuntimeError('Timed out waiting for PostgreSQL migration advisory lock') from exc
            if line is None:
                break
            if line == LOCK_SENTINEL:
                acquired = True
                break

        if not acquired:
            stderr = proc.stderr.read() if proc.stderr else ''
            codes = re.findall(r'ERROR:\s+([A-Z0-9]{5})', stderr)
            raise RuntimeError(
                'Failed to acquire PostgreSQL migration advisory lock'
                + (f' (SQLSTATE {codes[-1]})' if codes else '')
            )
        yield
    finally:
        try:
            if proc.poll() is None and proc.stdin is not None:
                proc.stdin.write(f'SELECT pg_advisory_unlock({MIGRATION_LOCK_KEY});\n\\q\n')
                proc.stdin.flush()
                proc.stdin.close()
        except OSError:
            pass
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
        if proc.stdout:
            proc.stdout.close()
        if proc.stderr:
            proc.stderr.close()


def _detect_verified_legacy_baseline(database=None) -> int:
    """Verify an existing pre-checksum database matches a known legacy schema state exactly."""
    probe = sql("""
    SELECT json_build_object(
      'tables', COALESCE((
        SELECT json_agg(tablename ORDER BY tablename)
        FROM pg_tables WHERE schemaname = 'public'
      ), '[]'::json),
      'views', COALESCE((
        SELECT json_agg(viewname ORDER BY viewname)
        FROM pg_views WHERE schemaname = 'public'
      ), '[]'::json),
      'columns', COALESCE((
        SELECT json_object_agg(table_name, cols) FROM (
          SELECT table_name, json_agg(column_name ORDER BY column_name) AS cols
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('payment', 'credit_refund', 'credit_use', 'upkeep_task')
          GROUP BY table_name
        ) t
      ), '{}'::json),
      'has_lintel_app', EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app'),
      'has_lock_trigger', EXISTS (
        SELECT 1
        FROM pg_trigger tg
        JOIN pg_class c ON c.oid = tg.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'allocation_rule'
          AND tg.tgname = 'a_lock_allocation_configuration'
          AND NOT tg.tgisinternal
      ),
      'app_can_delete_rule', CASE
        WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app')
          AND to_regclass('public.allocation_rule') IS NOT NULL
        THEN has_table_privilege('lintel_app', 'public.allocation_rule', 'DELETE')
        ELSE NULL
      END,
      'app_can_update_rule_name', CASE
        WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app')
          AND to_regclass('public.allocation_rule') IS NOT NULL
        THEN has_column_privilege('lintel_app', 'public.allocation_rule', 'rule_name', 'UPDATE')
        ELSE NULL
      END,
      'app_can_delete_payment', CASE
        WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app')
          AND to_regclass('public.payment') IS NOT NULL
        THEN has_table_privilege('lintel_app', 'public.payment', 'DELETE')
        ELSE NULL
      END,
      'app_can_select_credit_use', CASE
        WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app')
          AND to_regclass('public.credit_use') IS NOT NULL
        THEN has_table_privilege('lintel_app', 'public.credit_use', 'SELECT')
        ELSE NULL
      END,
      'app_can_select_upkeep_task', CASE
        WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lintel_app')
          AND to_regclass('public.upkeep_task') IS NOT NULL
        THEN has_table_privilege('lintel_app', 'public.upkeep_task', 'SELECT')
        ELSE NULL
      END
    )::text;
    """, database)
    info = json.loads(probe)
    tables = frozenset(info['tables'])
    views = frozenset(info['views'])
    columns = {tbl: frozenset(cols) for tbl, cols in info['columns'].items()}

    base_ok = (
        views == LEGACY_VIEWS
        and info['has_lintel_app'] is True
        and info['has_lock_trigger'] is True
        and info['app_can_delete_rule'] is False
        and info['app_can_update_rule_name'] is True
        and info['app_can_delete_payment'] is False
    )

    if base_ok and tables == LEGACY_028_TABLES:
        cols_ok = all(
            required.issubset(columns.get(tbl, frozenset()))
            for tbl, required in LEGACY_028_REQUIRED_COLUMNS.items()
        )
        if cols_ok and info['app_can_select_credit_use'] is True and info['app_can_select_upkeep_task'] is True:
            return 28

    if base_ok and tables == LEGACY_026_TABLES:
        return 26

    raise ValueError(
        'Refusing to baseline existing database: public schema does not match a verified legacy '
        'migration state (ambiguous or partially migrated database)'
    )


def _read_and_validate_recorded_history(database, files: list[Path], disk_hashes: dict[str, str]) -> dict[str, tuple[str, str, str]]:
    """Validate lintel_meta.schema_migrations schema and every recorded row against disk."""
    meta_cols = set(sql(
        "SELECT column_name FROM information_schema.columns "
        "WHERE table_schema = 'lintel_meta' AND table_name = 'schema_migrations';",
        database,
    ).splitlines())
    required_cols = {'version', 'name', 'checksum', 'applied_at', 'source'}
    if not required_cols.issubset(meta_cols):
        missing = sorted(required_cols - meta_cols)
        raise ValueError(f'Invalid migration metadata schema: missing column(s) {", ".join(missing)}')

    raw_json = sql(
        "SELECT COALESCE(json_agg(json_build_object("
        "'version', version, 'name', name, 'checksum', checksum, 'source', source"
        ") ORDER BY version), '[]'::json)::text "
        "FROM lintel_meta.schema_migrations;",
        database,
    )
    rows = json.loads(raw_json)
    disk_by_version = {f.name[:3]: f for f in files}

    recorded: dict[str, tuple[str, str, str]] = {}
    for row in rows:
        ver = row.get('version')
        rec_name = row.get('name')
        rec_hash = row.get('checksum')
        rec_src = row.get('source')

        if not isinstance(ver, str) or not re.fullmatch(r'[0-9]{3}', ver):
            raise ValueError(f'Invalid migration metadata row: invalid version {ver!r}')
        if not isinstance(rec_name, str) or not MIGRATION_FILE_RE.fullmatch(rec_name) or rec_name[:3] != ver:
            raise ValueError(f'Invalid migration metadata row for version {ver}: invalid name {rec_name!r}')
        if not isinstance(rec_hash, str) or not SHA256_RE.fullmatch(rec_hash):
            raise ValueError(f'Invalid migration metadata row for {rec_name}: malformed checksum')
        if rec_src not in VALID_SOURCES:
            raise ValueError(f'Invalid migration metadata row for {rec_name}: invalid source {rec_src!r}')

        disk_file = disk_by_version.get(ver)
        if disk_file is None:
            raise ValueError(f'Unexpected recorded migration in database: {rec_name} (version {ver} missing on disk)')
        if rec_name != disk_file.name:
            raise ValueError(
                f'Migration filename mismatch for version {ver}: database recorded {rec_name}, disk has {disk_file.name}'
            )
        if rec_hash != disk_hashes[ver]:
            raise ValueError(f'Migration checksum mismatch for {disk_file.name}: historical migration has been modified')

        recorded[ver] = (rec_name, rec_hash, rec_src)

    expected_prefix = [f'{idx:03d}' for idx in range(1, len(recorded) + 1)]
    actual_versions = sorted(recorded.keys())
    if actual_versions != expected_prefix:
        missing_hist = sorted(set(expected_prefix) - set(actual_versions))
        raise ValueError(
            f'Recorded migration history has gaps or out-of-order versions; missing: {", ".join(missing_hist) or "sequence mismatch"}'
        )

    return recorded


def migrate(database=None, migrations_dir: Path | None = None, manifest_path: Path | None = None):
    version = int(sql('SHOW server_version_num;', database))
    if not 160000 <= version < 170000:
        raise ValueError('The reviewed database target is PostgreSQL 16')

    files = load_migration_files(migrations_dir)
    validate_manifest(files, manifest_path)
    disk_contents = {f.name[:3]: f.read_text(encoding='utf-8') for f in files}
    disk_hashes = {ver: migration_checksum(txt) for ver, txt in disk_contents.items()}

    baselined_names: list[str] = []
    applied_names: list[str] = []
    verified_names: list[str] = []

    with _acquire_migration_lock(database):
        meta_exists = int(sql(
            "SELECT count(*) FROM information_schema.tables "
            "WHERE table_schema = 'lintel_meta' AND table_name = 'schema_migrations';",
            database,
        )) > 0
        public_tables = int(sql("SELECT count(*) FROM pg_tables WHERE schemaname = 'public';", database))

        if meta_exists:
            recorded = _read_and_validate_recorded_history(database, files, disk_hashes)
            if not recorded and public_tables > 0:
                raise ValueError(
                    'Uninitialized migration metadata: lintel_meta.schema_migrations exists but is empty '
                    'on a non-empty database'
                )
            verified_names = [recorded[ver][0] for ver in sorted(recorded)]
        else:
            if public_tables > 0:
                baseline_up_to = _detect_verified_legacy_baseline(database)
                if baseline_up_to > len(files):
                    raise ValueError(
                        f'Database legacy state ({baseline_up_to:03d}) exceeds available migration files ({len(files):03d})'
                    )
                insert_lines = []
                for path in files[:baseline_up_to]:
                    ver = path.name[:3]
                    insert_lines.append(
                        'INSERT INTO lintel_meta.schema_migrations (version, name, checksum, source) '
                        f"VALUES ({_sql_literal(ver)}, {_sql_literal(path.name)}, "
                        f"{_sql_literal(disk_hashes[ver])}, 'baselined_legacy');"
                    )
                    baselined_names.append(path.name)
                baseline_sql = 'BEGIN;\n' + SCHEMA_MIGRATIONS_DDL + '\n' + '\n'.join(insert_lines) + '\nCOMMIT;\n'
                sql(baseline_sql, database)
                recorded = _read_and_validate_recorded_history(database, files, disk_hashes)
            else:
                sql('BEGIN;\n' + SCHEMA_MIGRATIONS_DDL + '\nCOMMIT;\n', database)
                recorded = {}

        for path in files:
            ver = path.name[:3]
            if ver in recorded:
                continue
            atomic_sql = _wrap_migration_atomic(disk_contents[ver], ver, path.name, disk_hashes[ver])
            sql(atomic_sql, database)
            applied_names.append(path.name)

    return {
        'applied': applied_names,
        'baselined': baselined_names,
        'verified': verified_names,
    }


def seed(name='001_core1205', database=None):
    path = ROOT / 'db/seeds' / f'{name}.sql'
    if name not in ['001_core1205', '002_extra_demo', '003_move_out', '004_transfer'] or not path.exists():
        raise ValueError('Unknown seed scenario')
    return sql(path.read_text(), database)


def reverse(database):
    if not os.environ.get('LINTEL_TEST_CONTAINER') or not re.fullmatch(r'lintel_test_[a-z0-9_]+', database):
        raise ValueError('Reverse rehearsal is restricted to named scratch databases in the test container')
    scratch_container()
    files = load_migration_files()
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

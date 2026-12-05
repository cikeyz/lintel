#!/usr/bin/env python3
"""
Lintel Migration Checksum Guard (BE-L2 / FR-001)

Verifies the cryptographic integrity of ordered SQL migrations against:
1. The authoritative disk checksum manifest (db/schema_migrations.json)
2. Live PostgreSQL migration history table (lintel_meta.schema_migrations), when requested

Guarantees tamper-evident migration tracking, deterministic SHA-256 calculation
with line-ending normalization, and historical immutability checks.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

MIGRATION_FILE_RE = re.compile(r'^([0-9]{3})_([A-Za-z0-9][A-Za-z0-9_.-]*)\.sql$')
SHA256_RE = re.compile(r'^[0-9a-f]{64}$')
VALID_SOURCES = frozenset({'applied', 'baselined_legacy'})


def normalize_sql_content(content: str) -> bytes:
    """Normalize CRLF line endings to LF before hashing for deterministic cross-platform parity."""
    return content.replace('\r\n', '\n').encode('utf-8')


def compute_file_checksum(path: Path) -> str:
    """Compute deterministic SHA-256 hex digest for a migration file."""
    content = path.read_text(encoding='utf-8')
    return hashlib.sha256(normalize_sql_content(content)).hexdigest()


def load_migration_files(migrations_dir: Path) -> list[Path]:
    """Load and validate contiguous numbered migrations starting at 001."""
    if not migrations_dir.is_dir():
        raise FileNotFoundError(f'Migrations directory not found: {migrations_dir}')

    sql_files = sorted(p for p in migrations_dir.iterdir() if p.is_file() and p.suffix == '.sql')
    unexpected = [p.name for p in sql_files if not MIGRATION_FILE_RE.fullmatch(p.name)]
    if unexpected:
        raise ValueError(f'Unexpected migration file(s) in {migrations_dir}: {", ".join(unexpected)}')

    if not sql_files or [int(p.name[:3]) for p in sql_files] != list(range(1, len(sql_files) + 1)):
        raise ValueError(f'Expected ordered contiguous migration chain starting at 001 in {migrations_dir}')
    return sql_files


def verify_manifest(
    manifest_path: Path,
    migrations_dir: Path,
) -> dict:
    """Verify on-disk migration files against the recorded manifest."""
    if not manifest_path.exists():
        raise FileNotFoundError(f'Manifest not found: {manifest_path}')

    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    if not isinstance(manifest, dict) or manifest.get('algorithm') != 'sha256':
        raise ValueError('Invalid migration manifest: must be a JSON object with algorithm="sha256"')

    expected_entries = manifest.get('migrations')
    if not isinstance(expected_entries, dict):
        raise ValueError('Invalid migration manifest: missing migrations map')

    files = load_migration_files(migrations_dir)
    results = {
        'total_files': len(files),
        'expected_entries': len(expected_entries),
        'verified': [],
        'mismatches': [],
        'renamed': [],
        'missing_in_manifest': [],
        'missing_on_disk': [],
        'invalid_entries': [],
        'status': 'passed',
    }

    declared_total = manifest.get('total_migrations')
    if declared_total is not None and declared_total != len(expected_entries):
        results['invalid_entries'].append(
            f'total_migrations={declared_total} does not match entry count {len(expected_entries)}'
        )
        results['status'] = 'failed'

    disk_files_by_name = {f.name: f for f in files}
    disk_files_by_version = {f.name[:3]: f.name for f in files}
    manifest_by_version: dict[str, str] = {}

    for name, entry in expected_entries.items():
        match = MIGRATION_FILE_RE.fullmatch(name)
        if (
            not match
            or not isinstance(entry, dict)
            or entry.get('version') != match.group(1)
            or entry.get('name', name) != name
            or not isinstance(entry.get('sha256'), str)
            or not SHA256_RE.fullmatch(entry['sha256'])
        ):
            results['invalid_entries'].append(name)
            results['status'] = 'failed'
            continue
        ver = match.group(1)
        if ver in manifest_by_version:
            results['invalid_entries'].append(f'duplicate version {ver}: {name}')
            results['status'] = 'failed'
        else:
            manifest_by_version[ver] = name

    for ver, disk_name in sorted(disk_files_by_version.items()):
        man_name = manifest_by_version.get(ver)
        if man_name is not None and man_name != disk_name:
            results['renamed'].append({
                'version': ver,
                'manifest_name': man_name,
                'disk_name': disk_name,
            })
            results['status'] = 'failed'

    renamed_disk_names = {item['disk_name'] for item in results['renamed']}
    renamed_manifest_names = {item['manifest_name'] for item in results['renamed']}

    for f in files:
        digest = compute_file_checksum(f)
        if f.name in renamed_disk_names:
            continue
        if f.name not in expected_entries:
            results['missing_in_manifest'].append(f.name)
            results['status'] = 'failed'
            continue

        entry = expected_entries[f.name]
        if not isinstance(entry, dict) or not isinstance(entry.get('sha256'), str):
            continue
        expected_hash = entry['sha256']
        if digest != expected_hash:
            results['mismatches'].append({
                'file': f.name,
                'expected': expected_hash,
                'computed': digest,
            })
            results['status'] = 'failed'
        else:
            results['verified'].append({
                'file': f.name,
                'sha256': digest,
                'version': f.name[:3],
            })

    for name in sorted(expected_entries):
        if name in renamed_manifest_names:
            continue
        if name not in disk_files_by_name:
            results['missing_on_disk'].append(name)
            results['status'] = 'failed'

    return results


def verify_database(
    database: str | None,
    migrations_dir: Path,
) -> dict:
    """Verify on-disk migrations against lintel_meta.schema_migrations in PostgreSQL."""
    root = Path(__file__).resolve().parents[1]
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    import db.pg as pg

    files = load_migration_files(migrations_dir)

    table_check = int(pg.sql(
        "SELECT count(*) FROM information_schema.tables "
        "WHERE table_schema='lintel_meta' AND table_name='schema_migrations';",
        database,
    ))
    if table_check == 0:
        return {
            'status': 'uninitialized',
            'error': 'lintel_meta.schema_migrations table does not exist in target database',
            'total_files': len(files),
            'total_recorded': 0,
            'verified': [],
            'pending': [f.name for f in files],
            'mismatches': [],
            'renamed': [],
            'unexpected_recorded': [],
            'invalid_metadata': [],
        }

    meta_cols = set(pg.sql(
        "SELECT column_name FROM information_schema.columns "
        "WHERE table_schema='lintel_meta' AND table_name='schema_migrations';",
        database,
    ).splitlines())
    required_cols = {'version', 'name', 'checksum', 'applied_at', 'source'}
    missing_cols = sorted(required_cols - meta_cols)
    if missing_cols:
        return {
            'status': 'failed',
            'error': f'lintel_meta.schema_migrations is missing column(s): {", ".join(missing_cols)}',
            'total_files': len(files),
            'total_recorded': 0,
            'verified': [],
            'pending': [],
            'mismatches': [],
            'renamed': [],
            'unexpected_recorded': [],
            'invalid_metadata': [f'missing column: {col}' for col in missing_cols],
        }

    public_tables = int(pg.sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';", database))
    raw_json = pg.sql(
        "SELECT COALESCE(json_agg(json_build_object("
        "'version', version, 'name', name, 'checksum', checksum, 'source', source"
        ") ORDER BY version), '[]'::json)::text "
        "FROM lintel_meta.schema_migrations;",
        database,
    )
    rows = json.loads(raw_json)

    results = {
        'total_files': len(files),
        'total_recorded': len(rows),
        'verified': [],
        'pending': [],
        'mismatches': [],
        'renamed': [],
        'unexpected_recorded': [],
        'invalid_metadata': [],
        'sources': {},
        'status': 'passed',
    }

    if not rows and public_tables > 0:
        results['status'] = 'uninitialized'
        results['error'] = 'lintel_meta.schema_migrations exists but has 0 rows on a non-empty database'
        results['pending'] = [f.name for f in files]
        return results

    disk_by_version = {f.name[:3]: f for f in files}
    disk_hashes = {f.name[:3]: compute_file_checksum(f) for f in files}

    recorded_by_version: dict[str, dict] = {}
    for row in rows:
        ver = row.get('version')
        rec_name = row.get('name')
        rec_hash = row.get('checksum')
        rec_src = row.get('source')

        if (
            not isinstance(ver, str)
            or not re.fullmatch(r'[0-9]{3}', ver)
            or not isinstance(rec_name, str)
            or not MIGRATION_FILE_RE.fullmatch(rec_name)
            or rec_name[:3] != ver
            or not isinstance(rec_hash, str)
            or not SHA256_RE.fullmatch(rec_hash)
            or rec_src not in VALID_SOURCES
        ):
            results['invalid_metadata'].append({
                'version': ver,
                'name': rec_name,
                'checksum': rec_hash,
                'source': rec_src,
            })
            results['status'] = 'failed'
            continue

        results['sources'][rec_src] = results['sources'].get(rec_src, 0) + 1
        recorded_by_version[ver] = {
            'version': ver,
            'name': rec_name,
            'checksum': rec_hash,
            'source': rec_src,
        }

        disk_file = disk_by_version.get(ver)
        if disk_file is None:
            results['unexpected_recorded'].append({
                'version': ver,
                'name': rec_name,
                'checksum': rec_hash,
                'source': rec_src,
            })
            results['status'] = 'failed'
            continue

        if rec_name != disk_file.name:
            results['renamed'].append({
                'version': ver,
                'recorded_name': rec_name,
                'disk_name': disk_file.name,
            })
            results['status'] = 'failed'
            continue

        if rec_hash != disk_hashes[ver]:
            results['mismatches'].append({
                'file': disk_file.name,
                'recorded_checksum': rec_hash,
                'computed_checksum': disk_hashes[ver],
            })
            results['status'] = 'failed'
        else:
            results['verified'].append({
                'file': disk_file.name,
                'version': ver,
                'sha256': disk_hashes[ver],
                'source': rec_src,
            })

    # Detect gaps in recorded history (e.g., 001, 003 recorded without 002)
    expected_prefix = [f'{idx:03d}' for idx in range(1, len(recorded_by_version) + 1)]
    actual_versions = sorted(recorded_by_version.keys())
    if actual_versions != expected_prefix:
        missing_versions = sorted(set(expected_prefix) - set(actual_versions))
        results['invalid_metadata'].append({
            'error': 'non_contiguous_history',
            'missing_versions': missing_versions,
        })
        results['status'] = 'failed'

    for f in files:
        if f.name[:3] not in recorded_by_version:
            results['pending'].append(f.name)

    if results['status'] == 'passed' and results['pending']:
        results['status'] = 'pending'

    return results


def _combine_status(manifest_status: str, db_status: str | None) -> str:
    if manifest_status != 'passed':
        return 'failed'
    if db_status is None:
        return 'passed'
    return db_status


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', type=Path, default=Path('db/schema_migrations.json'), help='Path to schema_migrations.json manifest')
    parser.add_argument('--migrations', type=Path, default=Path('db/migrations'), help='Path to migrations directory')
    parser.add_argument('--check-db', action='store_true', help='Also verify against live PostgreSQL database')
    parser.add_argument('--database', type=str, default=None, help='Target PostgreSQL database name (implies --check-db)')
    parser.add_argument('--evidence', type=Path, help='Output evidence JSON to specified file')
    parser.add_argument('--json', action='store_true', help='Output results in JSON format')

    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    manifest_path = args.manifest if args.manifest.is_absolute() else (root / args.manifest)
    migrations_dir = args.migrations if args.migrations.is_absolute() else (root / args.migrations)

    try:
        manifest_result = verify_manifest(manifest_path, migrations_dir)
    except Exception as exc:
        manifest_result = {
            'status': 'failed',
            'error': str(exc),
            'total_files': 0,
            'expected_entries': 0,
            'verified': [],
            'mismatches': [],
            'renamed': [],
            'missing_in_manifest': [],
            'missing_on_disk': [],
            'invalid_entries': [],
        }

    combined_output: dict = {
        'manifest_verification': manifest_result,
        'algorithm': 'sha256',
        'overall_status': manifest_result['status'],
    }

    check_db = bool(args.check_db or args.database is not None)
    if check_db:
        try:
            db_result = verify_database(args.database, migrations_dir)
        except Exception as exc:
            db_result = {
                'status': 'error',
                'error': str(exc),
            }
        combined_output['database_verification'] = db_result
        combined_output['overall_status'] = _combine_status(
            manifest_result['status'],
            db_result.get('status', 'error'),
        )

    if args.evidence:
        target = args.evidence if args.evidence.is_absolute() else (root / args.evidence)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(combined_output, indent=2) + '\n', encoding='utf-8')

    if args.json:
        print(json.dumps(combined_output, indent=2))
    else:
        print('=== Lintel Migration Checksum Verification ===')
        print(f'Migrations directory: {migrations_dir}')
        print(f'Manifest: {manifest_path}')
        print(f"Manifest status: {manifest_result['status'].upper()}")
        if manifest_result.get('error'):
            print(f"[FAILED] Manifest error: {manifest_result['error']}")
        else:
            print(f"Total migrations inspected: {manifest_result['total_files']}")
            print(f"Checksum matches: {len(manifest_result['verified'])} / {manifest_result['total_files']}")

        if manifest_result.get('mismatches'):
            print('\n[FAILED] Detected migration checksum mismatch(es):')
            for m in manifest_result['mismatches']:
                print(f"  - {m['file']}: expected {m['expected'][:12]}..., got {m['computed'][:12]}...")

        if manifest_result.get('renamed'):
            print('\n[FAILED] Renamed migration(s) detected:')
            for r in manifest_result['renamed']:
                print(f"  - {r['version']}: manifest has {r['manifest_name']}, disk has {r['disk_name']}")

        if manifest_result.get('missing_in_manifest'):
            print(f"\n[FAILED] Unrecorded migrations in manifest: {', '.join(manifest_result['missing_in_manifest'])}")

        if manifest_result.get('missing_on_disk'):
            print(f"\n[FAILED] Migrations in manifest but missing on disk: {', '.join(manifest_result['missing_on_disk'])}")

        if manifest_result.get('invalid_entries'):
            print(f"\n[FAILED] Invalid manifest entries: {', '.join(str(e) for e in manifest_result['invalid_entries'])}")

        if 'database_verification' in combined_output:
            db_res = combined_output['database_verification']
            print(f"\nDatabase verification status: {db_res.get('status', 'error').upper()}")
            if db_res.get('error'):
                print(f"[DB] Error: {db_res['error']}")
            if 'verified' in db_res:
                print(f"Database recorded matches: {len(db_res['verified'])} / {db_res.get('total_files', 0)}")
            if db_res.get('pending'):
                print(f"[PENDING] Unapplied migrations ({len(db_res['pending'])}): {', '.join(db_res['pending'])}")
            if db_res.get('mismatches'):
                print(f"[FAILED] Database checksum mismatches ({len(db_res['mismatches'])}):")
                for m in db_res['mismatches']:
                    print(f"  - {m['file']}: db={m['recorded_checksum'][:12]}..., disk={m['computed_checksum'][:12]}...")
            if db_res.get('renamed'):
                print(f"[FAILED] Database renamed migrations ({len(db_res['renamed'])}):")
                for r in db_res['renamed']:
                    print(f"  - {r['version']}: db={r['recorded_name']}, disk={r['disk_name']}")
            if db_res.get('unexpected_recorded'):
                names = [u['name'] for u in db_res['unexpected_recorded']]
                print(f"[FAILED] Unexpected recorded migrations in database: {', '.join(names)}")
            if db_res.get('invalid_metadata'):
                print(f"[FAILED] Invalid database metadata entries: {len(db_res['invalid_metadata'])}")

        print(f"\nResult: {combined_output['overall_status'].upper()}")

    return 0 if combined_output['overall_status'] == 'passed' else 1


if __name__ == '__main__':
    sys.exit(main())

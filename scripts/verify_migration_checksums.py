#!/usr/bin/env python3
"""
Lintel Migration Checksum Guard (BE-L2 / FR-001)

Verifies the cryptographic integrity of SQL migrations (001-028) against:
1. The authoritative disk checksum manifest (db/schema_migrations.json)
2. Live PostgreSQL migration history table (lintel_meta.schema_migrations)

Guarantees tamper-evident migration tracking, deterministic SHA-256 calculation
with line-ending normalization, and historical immutability.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
from pathlib import Path


def normalize_sql_content(content: str) -> bytes:
    """Normalize CRLF line endings to LF before hashing for deterministic cross-platform parity."""
    return content.replace('\r\n', '\n').encode('utf-8')


def compute_file_checksum(path: Path) -> str:
    """Compute deterministic SHA-256 hex digest for a migration file."""
    content = path.read_text(encoding='utf-8')
    return hashlib.sha256(normalize_sql_content(content)).hexdigest()


def load_migration_files(migrations_dir: Path) -> list[Path]:
    """Load and validate contiguous numbered migrations starting at 001."""
    files = sorted(migrations_dir.glob('[0-9][0-9][0-9]_*.sql'))
    if len(files) < 10 or [int(p.name[:3]) for p in files] != list(range(1, len(files) + 1)):
        raise ValueError(f"Expected ordered contiguous migration chain starting at 001 in {migrations_dir}")
    return files


def verify_manifest(
    manifest_path: Path,
    migrations_dir: Path
) -> dict:
    """Verify on-disk migration files against the recorded manifest."""
    if not manifest_path.exists():
        raise FileNotFoundError(f"Manifest not found: {manifest_path}")

    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    expected_entries = manifest.get('migrations', {})

    files = load_migration_files(migrations_dir)
    results = {
        'total_files': len(files),
        'expected_entries': len(expected_entries),
        'verified': [],
        'mismatches': [],
        'missing_in_manifest': [],
        'missing_on_disk': [],
        'status': 'passed'
    }

    disk_files_by_name = {f.name: f for f in files}

    # Check all files on disk
    for f in files:
        digest = compute_file_checksum(f)
        if f.name not in expected_entries:
            results['missing_in_manifest'].append(f.name)
            results['status'] = 'failed'
            continue

        expected_hash = expected_entries[f.name]['sha256']
        if digest != expected_hash:
            results['mismatches'].append({
                'file': f.name,
                'expected': expected_hash,
                'computed': digest
            })
            results['status'] = 'failed'
        else:
            results['verified'].append({
                'file': f.name,
                'sha256': digest,
                'version': f.name[:3]
            })

    # Check for entries in manifest that are missing on disk
    for name in expected_entries:
        if name not in disk_files_by_name:
            results['missing_on_disk'].append(name)
            results['status'] = 'failed'

    return results


def verify_database(
    database: str | None,
    migrations_dir: Path
) -> dict:
    """Verify on-disk migrations against lintel_meta.schema_migrations table in PostgreSQL."""
    # Import db.pg dynamically
    root = migrations_dir.resolve().parent.parent
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    import db.pg as pg

    files = load_migration_files(migrations_dir)

    # Check if table exists
    table_check = pg.sql(
        "SELECT count(*) FROM information_schema.tables WHERE table_schema='lintel_meta' AND table_name='schema_migrations';",
        database
    )

    if int(table_check) == 0:
        return {
            'status': 'uninitialized',
            'error': 'lintel_meta.schema_migrations table does not exist in target database',
            'total_files': len(files)
        }

    raw_rows = pg.sql(
        "SELECT version, name, checksum FROM lintel_meta.schema_migrations ORDER BY version;",
        database
    )

    recorded = {}
    if raw_rows.strip():
        for line in raw_rows.strip().splitlines():
            parts = line.split('|')
            if len(parts) >= 3:
                recorded[parts[1].strip()] = {
                    'version': parts[0].strip(),
                    'checksum': parts[2].strip()
                }

    results = {
        'total_files': len(files),
        'total_recorded': len(recorded),
        'verified': [],
        'mismatches': [],
        'unapplied': [],
        'status': 'passed'
    }

    for f in files:
        digest = compute_file_checksum(f)
        if f.name not in recorded:
            results['unapplied'].append(f.name)
            continue

        expected_hash = recorded[f.name]['checksum']
        if digest != expected_hash:
            results['mismatches'].append({
                'file': f.name,
                'recorded_checksum': expected_hash,
                'computed_checksum': digest
            })
            results['status'] = 'failed'
        else:
            results['verified'].append({
                'file': f.name,
                'sha256': digest
            })

    if results['mismatches']:
        results['status'] = 'failed'

    return results


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', type=Path, default=Path('db/schema_migrations.json'), help='Path to schema_migrations.json manifest')
    parser.add_argument('--migrations', type=Path, default=Path('db/migrations'), help='Path to migrations directory')
    parser.add_argument('--check-db', action='store_true', help='Also verify against live PostgreSQL database')
    parser.add_argument('--database', type=str, default=None, help='Target PostgreSQL database name')
    parser.add_argument('--evidence', type=Path, help='Output evidence JSON to specified file')
    parser.add_argument('--json', action='store_true', help='Output results in JSON format')

    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    manifest_path = args.manifest if args.manifest.is_absolute() else (root / args.manifest)
    migrations_dir = args.migrations if args.migrations.is_absolute() else (root / args.migrations)

    manifest_result = verify_manifest(manifest_path, migrations_dir)

    combined_output = {
        'manifest_verification': manifest_result,
        'algorithm': 'sha256',
        'overall_status': manifest_result['status']
    }

    if args.check_db or args.database or os.environ.get('LINTEL_TEST_CONTAINER') or os.environ.get('DATABASE_URL_UNPOOLED'):
        try:
            db_result = verify_database(args.database, migrations_dir)
            combined_output['database_verification'] = db_result
            if db_result.get('status') == 'failed':
                combined_output['overall_status'] = 'failed'
        except Exception as exc:
            combined_output['database_verification'] = {
                'status': 'error',
                'error': str(exc)
            }
            if args.check_db:
                combined_output['overall_status'] = 'failed'

    if args.evidence:
        target = args.evidence if args.evidence.is_absolute() else (root / args.evidence)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(combined_output, indent=2) + '\n', encoding='utf-8')

    if args.json:
        print(json.dumps(combined_output, indent=2))
    else:
        print("=== Lintel Migration Checksum Verification ===")
        print(f"Migrations directory: {migrations_dir}")
        print(f"Manifest: {manifest_path}")
        print(f"Total migrations inspected: {manifest_result['total_files']}")
        print(f"Checksum matches: {len(manifest_result['verified'])} / {manifest_result['total_files']}")

        if manifest_result['mismatches']:
            print("\n[FAILED] Detected migration checksum mismatch(es):")
            for m in manifest_result['mismatches']:
                print(f"  - {m['file']}: expected {m['expected'][:12]}..., got {m['computed'][:12]}...")

        if manifest_result['missing_in_manifest']:
            print(f"\n[FAILED] Unrecorded migrations in manifest: {', '.join(manifest_result['missing_in_manifest'])}")

        if manifest_result['missing_on_disk']:
            print(f"\n[FAILED] Migrations in manifest but missing on disk: {', '.join(manifest_result['missing_on_disk'])}")

        if 'database_verification' in combined_output:
            db_res = combined_output['database_verification']
            print(f"\nDatabase verification status: {db_res.get('status')}")
            if db_res.get('verified'):
                print(f"Database recorded matches: {len(db_res['verified'])}")
            if db_res.get('mismatches'):
                print(f"Database checksum mismatches: {len(db_res['mismatches'])}")

        print(f"\nResult: {combined_output['overall_status'].upper()}")

    return 0 if combined_output['overall_status'] == 'passed' else 1


if __name__ == '__main__':
    sys.exit(main())

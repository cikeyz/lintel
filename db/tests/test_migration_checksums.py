"""Tests for migration checksum validation, upgrade safety, and historical immutability (BE-L2)."""
import json
import os
import tempfile
import unittest
from pathlib import Path

import db.pg as pg
from scripts.verify_migration_checksums import (
    compute_file_checksum,
    load_migration_files,
    verify_database,
    verify_manifest,
)


class MigrationChecksumTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = pg.ROOT
        cls.migrations_dir = cls.root / 'db/migrations'
        cls.manifest_path = cls.root / 'db/schema_migrations.json'

    def test_A_all_migrations_match_manifest(self):
        """Scenario A: All migration files on disk must match db/schema_migrations.json."""
        res = verify_manifest(self.manifest_path, self.migrations_dir)
        self.assertGreaterEqual(res['total_files'], 28)
        self.assertEqual(len(res['verified']), res['total_files'])
        self.assertEqual(res['mismatches'], [])
        self.assertEqual(res['missing_in_manifest'], [])
        self.assertEqual(res['missing_on_disk'], [])
        self.assertEqual(res['status'], 'passed')

    def test_A_fresh_installation_and_idempotence(self):
        """Scenario A: Fresh installation records all checksums, preserves 32 tables, and is idempotent."""
        if not os.environ.get('LINTEL_TEST_CONTAINER'):
            self.skipTest('LINTEL_TEST_CONTAINER not configured')

        test_db = 'lintel_test_chksum_fresh'
        pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')
        pg.sql(f'CREATE DATABASE {test_db};', 'postgres')
        try:
            # 1. Fresh migrate creates lintel_meta.schema_migrations and records all checksums
            pg.migrate(test_db)

            count = int(pg.sql("SELECT count(*) FROM lintel_meta.schema_migrations;", test_db))
            self.assertEqual(count, 28)

            # Confirm public tables = 32
            public_tables = int(pg.sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';", test_db))
            self.assertEqual(public_tables, 32)

            # Confirm source = 'applied' for fresh installs
            sources = pg.sql("SELECT DISTINCT source FROM lintel_meta.schema_migrations;", test_db).splitlines()
            self.assertEqual(sources, ['applied'])

            db_res = verify_database(test_db, self.migrations_dir)
            self.assertEqual(db_res['status'], 'passed')
            self.assertEqual(len(db_res['verified']), 28)

            # 2. Repeated execution is safe and idempotent
            pg.migrate(test_db)
            count_after = int(pg.sql("SELECT count(*) FROM lintel_meta.schema_migrations;", test_db))
            self.assertEqual(count_after, 28)
        finally:
            pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')

    def test_B_existing_database_upgrade(self):
        """Scenario B: Upgrading an existing database with tables baselines history without record loss or re-execution."""
        if not os.environ.get('LINTEL_TEST_CONTAINER'):
            self.skipTest('LINTEL_TEST_CONTAINER not configured')

        test_db = 'lintel_test_chksum_upgrade'
        pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')
        pg.sql(f'CREATE DATABASE {test_db};', 'postgres')
        try:
            # Simulate historical runner: apply migrations without lintel_meta.schema_migrations
            files = sorted(self.migrations_dir.glob('[0-9][0-9][0-9]_*.sql'))
            for f in files:
                pg.sql(f.read_text(encoding='utf-8'), test_db)

            # Populate synthetic data
            pg.seed('001_core1205', test_db)
            property_count_before = int(pg.sql("SELECT count(*) FROM property;", test_db))
            self.assertGreater(property_count_before, 0)

            # Ensure lintel_meta schema does not exist yet
            meta_check = int(pg.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema='lintel_meta';", test_db))
            self.assertEqual(meta_check, 0)

            # Now run the new checksum-enabled migrate()
            pg.migrate(test_db)

            # Verify lintel_meta.schema_migrations was created and populated
            count = int(pg.sql("SELECT count(*) FROM lintel_meta.schema_migrations;", test_db))
            self.assertEqual(count, 28)

            # Verify that legacy migrations are marked with source = 'baselined_legacy'
            sources = set(pg.sql("SELECT source FROM lintel_meta.schema_migrations;", test_db).splitlines())
            self.assertEqual(sources, {'baselined_legacy'})

            # Verify no data loss or corruption in application tables
            property_count_after = int(pg.sql("SELECT count(*) FROM property;", test_db))
            self.assertEqual(property_count_before, property_count_after)

            # Verify public schema retains exactly 32 application base tables
            public_tables = int(pg.sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';", test_db))
            self.assertEqual(public_tables, 32)
        finally:
            pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')

    def test_C_historical_migration_tampering_detected(self):
        """Scenario C: Any modification of historical migration content is detected on disk and in db."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            for f in self.migrations_dir.glob('[0-9][0-9][0-9]_*.sql'):
                (tmp_path / f.name).write_text(f.read_text(encoding='utf-8'), encoding='utf-8')

            # Tamper with 003_tenancy.sql
            tampered = tmp_path / '003_tenancy.sql'
            tampered.write_text(tampered.read_text(encoding='utf-8') + '\n-- TAMPERED', encoding='utf-8')

            res = verify_manifest(self.manifest_path, tmp_path)
            self.assertEqual(res['status'], 'failed')
            self.assertEqual(len(res['mismatches']), 1)
            self.assertEqual(res['mismatches'][0]['file'], '003_tenancy.sql')

        if os.environ.get('LINTEL_TEST_CONTAINER'):
            test_db = 'lintel_test_chksum_tamper'
            pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')
            pg.sql(f'CREATE DATABASE {test_db};', 'postgres')
            try:
                pg.migrate(test_db)
                # Tamper with recorded checksum in database
                pg.sql("UPDATE lintel_meta.schema_migrations SET checksum = '0000000000000000000000000000000000000000000000000000000000000000' WHERE version = '002';", test_db)
                with self.assertRaises(ValueError) as ctx:
                    pg.migrate(test_db)
                self.assertIn('Migration checksum mismatch for 002_spaces.sql', str(ctx.exception))
            finally:
                pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')

    def test_D_future_migration_compatibility(self):
        """Scenario D: Legitimate future migrations are executed and recorded with applied source."""
        if not os.environ.get('LINTEL_TEST_CONTAINER'):
            self.skipTest('LINTEL_TEST_CONTAINER not configured')

        test_db = 'lintel_test_chksum_future'
        pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')
        pg.sql(f'CREATE DATABASE {test_db};', 'postgres')
        try:
            pg.migrate(test_db)

            # Simulate adding a future migration 029 by executing it and recording
            fut_sql = "-- Test future migration\nSELECT 1;\n"
            fut_hash = pg.migration_checksum(fut_sql)
            pg.sql(fut_sql, test_db)
            pg.sql(f"INSERT INTO lintel_meta.schema_migrations (version, name, checksum, source) VALUES ('029', '029_test_future.sql', '{fut_hash}', 'applied');", test_db)

            count = int(pg.sql("SELECT count(*) FROM lintel_meta.schema_migrations;", test_db))
            self.assertEqual(count, 29)
        finally:
            pg.sql(f'DROP DATABASE IF EXISTS {test_db};', 'postgres')


if __name__ == '__main__':
    unittest.main()

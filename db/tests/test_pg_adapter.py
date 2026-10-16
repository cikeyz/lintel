"""NFR-MAIN-005: the direct DATABASE_URL_UNPOOLED target reaches psql.

The mapping cases check the adapter's libpq environment without a database.
The live case runs only when DATABASE_URL_UNPOOLED names a reachable
PostgreSQL 16 server and no test container is selected; it connects through
real psql and reads the server's own answer.
"""
import os
from pathlib import Path
import sys
import unittest
from unittest import mock
from urllib.parse import unquote, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pg

SAMPLE = 'postgresql://app%40user:p%3As%2Fw@db.example.test:6543/lintel_demo?sslmode=require&channel_binding=require'


class UrlTargetTests(unittest.TestCase):
    def build(self, url, extra=None):
        environ = {'DATABASE_URL_UNPOOLED': url, **(extra or {})}
        with mock.patch.dict(os.environ, environ, clear=True):
            return pg.command(application='lintel-adapter-test')

    def test_NFR_MAIN_005_PG_01_url_maps_to_libpq_environment_not_pgdatabase(self):
        args, env = self.build(SAMPLE)
        self.assertEqual(env['PGDATABASE'], 'lintel_demo')
        self.assertEqual(env['PGHOST'], 'db.example.test')
        self.assertEqual(env['PGPORT'], '6543')
        self.assertEqual(env['PGUSER'], 'app@user')
        self.assertEqual(env['PGPASSWORD'], 'p:s/w')
        self.assertEqual(env['PGSSLMODE'], 'require')
        self.assertEqual(env['PGCHANNELBINDING'], 'require')
        self.assertEqual(env['PGAPPNAME'], 'lintel-adapter-test')
        self.assertTrue(all('p:s/w' not in a and 'p%3As' not in a and '://' not in a for a in args))

    def test_NFR_MAIN_005_PG_02_inherited_targets_cannot_redirect_the_url(self):
        _, env = self.build('postgres://only@127.0.0.1/lintel_x',
                            {'PGHOST': 'elsewhere', 'PGPORT': '1', 'PGPASSWORD': 'stale',
                             'PGSERVICE': 'svc', 'PGSSLMODE': 'disable', 'PGDATABASE': 'other'})
        self.assertEqual((env['PGHOST'], env['PGDATABASE'], env['PGUSER']), ('127.0.0.1', 'lintel_x', 'only'))
        for name in ['PGPORT', 'PGPASSWORD', 'PGSERVICE', 'PGSSLMODE']:
            self.assertNotIn(name, env)

    def test_NFR_MAIN_005_PG_03_multi_host_and_ipv6_lists_keep_their_order(self):
        _, env = self.build('postgresql://u@a.test:5432,[::1]:5433,b.test/lintel_y')
        self.assertEqual(env['PGHOST'], 'a.test,::1,b.test')
        self.assertEqual(env['PGPORT'], '5432,5433,')

    def test_NFR_MAIN_005_PG_04_bad_urls_fail_without_echoing_the_secret(self):
        for url in ['mysql://u:hunter2secret@h/db', 'postgresql://u:hunter2secret@h/db?sslmode=require&evil=1',
                    'hunter2secret']:
            with self.assertRaises(ValueError) as caught:
                self.build(url)
            self.assertNotIn('hunter2secret', str(caught.exception))

    def test_NFR_MAIN_005_PG_05_no_target_is_still_refused(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(ValueError):
                pg.command()


@unittest.skipUnless(os.environ.get('DATABASE_URL_UNPOOLED') and not os.environ.get('LINTEL_TEST_CONTAINER'),
                     'Set DATABASE_URL_UNPOOLED to a reachable PostgreSQL 16 database to run the live case')
class LiveUrlTargetTests(unittest.TestCase):
    def test_NFR_MAIN_005_PG_06_psql_connects_to_the_url_database_as_the_url_user(self):
        target = urlsplit(os.environ['DATABASE_URL_UNPOOLED'])
        database, user = pg.sql('SELECT current_database(), current_user;').split('|')
        self.assertEqual(database, unquote(target.path.lstrip('/')))
        if target.username:
            self.assertEqual(user, unquote(target.username))
        self.assertEqual(pg.sql("SELECT current_setting('application_name');"), 'lintel-data-check')
        self.assertTrue(160000 <= int(pg.sql('SHOW server_version_num;')) < 170000)


if __name__ == '__main__':
    unittest.main()

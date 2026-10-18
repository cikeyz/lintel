"""Checks that the render inventory is derived from the sources, not typed in."""
import re
import unittest
from pathlib import Path

import render_models
from check_baseline import parse_dbml

ROOT = Path(__file__).resolve().parents[1]


class RenderInventoryTest(unittest.TestCase):
    def setUp(self):
        self.tables, self.domain, self.infra, self.views, self.module_of, self.numbers, self.last = render_models.schema_inventory()
        self.dbml = (ROOT / 'docs/02-data/erd.dbml').read_text()

    def test_counts_match_the_dbml_and_check_baseline(self):
        self.assertEqual(len(self.tables), len(parse_dbml(self.dbml)))
        self.assertEqual(len(self.domain), len(re.findall(r'^// T\d\d$', self.dbml, re.M)))
        self.assertEqual(len(self.domain) + len(self.infra), len(self.tables))

    def test_views_are_every_create_view_in_db_migrations(self):
        names = set()
        for path in (ROOT / 'db/migrations').glob('*.sql'):
            names.update(re.findall(r'CREATE (?:OR REPLACE )?VIEW (?:\w+\.)?(\w+)', path.read_text(), re.I))
        self.assertEqual(set(self.views), names)
        for view, info in self.views.items():
            self.assertTrue(info['sources'], view)
            for source in info['sources']:
                self.assertTrue(source in self.tables or source in self.views, f'{view} reads {source}')

    def test_inventory_section_of_erd_draft_is_current(self):
        text = (ROOT / 'docs/02-data/erd-draft.md').read_text()
        section = text[text.index('## Scripted inventory'):text.index('## Notation and participation')]
        rows = re.findall(r'^\| T(\d\d) \| (\w+) \|', section, re.M)
        self.assertEqual([name for _, name in rows], self.domain)
        self.assertIn(f'= {len(self.tables)} Table blocks', section)
        self.assertIn(f'Derived views ({len(self.views)})', section)


if __name__ == '__main__':
    unittest.main()

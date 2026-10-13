"""Negative checks for the documentation validator, not database behavior tests."""
import unittest

from check_baseline import validate_model, validate_requirements


def dictionary(table, fields):
    rows = '\n'.join(f'| {name} | {kind} | {null} | - | - | Meaning |'
                     for name, kind, null in fields)
    return f'## T01 {table} - Resource\n\n| field | type | nullable | default | constraints | description |\n|---|---|---|---|---|---|\n{rows}\n'


class DocumentValidatorTests(unittest.TestCase):
    def test_FR_008_missing_foreign_key_target_is_reported(self):
        model = 'Table report {\n  id bigint [pk]\n  actor uuid [ref: > app_user.id]\n}\n'
        errors = validate_model(model, dictionary('report', [('id','bigint','NO'),('actor','uuid','YES')]), '')
        self.assertTrue(any('unknown FK target app_user.id' in e for e in errors))

    def test_FR_008_actor_foreign_key_type_must_match(self):
        model = 'Table app_user {\n  id uuid [pk]\n}\nTable report {\n  id bigint [pk]\n  actor bigint [ref: > app_user.id]\n}\n'
        doc = dictionary('app_user',[('id','uuid','NO')])+dictionary('report',[('id','bigint','NO'),('actor','bigint','YES')])
        self.assertTrue(any('FK type mismatch' in e for e in validate_model(model, doc, '')))

    def test_FR_012_nullable_baseline_link_drift_is_reported(self):
        model = 'Table condition_record {\n  id bigint [pk]\n  tenancy_id bigint\n}\n'
        doc = dictionary('condition_record',[('id','bigint','NO'),('tenancy_id','bigint','NO')])
        self.assertTrue(any('nullability mismatch condition_record.tenancy_id' in e for e in validate_model(model, doc, '')))

    def test_FR_021_catalog_cannot_reference_removed_backlink(self):
        model = 'Table verified_charge {\n  id bigint [pk]\n}\n'
        catalog = '| fk_backlink | FK | verified_charge | 009 | bill_item_id | bill_item.id | D | FR-021 | Link |\n'
        self.assertTrue(any('unknown catalog column verified_charge.bill_item_id' in e for e in validate_model(model, dictionary('verified_charge',[('id','bigint','NO')]), catalog)))

    def test_FR_001_unowned_requirement_is_reported(self):
        prd = '- **FR-001 Spaces** Description.\n'
        rtm = '| FR-001 | Description | M1 | Must | Property | BR-OCC-01 | A4 | CAP-1 | authored | TBD (G1) |\n'
        self.assertTrue(any('missing owner FR-001' in e for e in validate_requirements(prd, rtm)))

    def test_FR_002_missing_trace_row_is_reported(self):
        self.assertTrue(any('missing RTM row FR-002' in e for e in validate_requirements('- **FR-002 Tenancy** Description.\n', '')))

    def test_FR_001_matching_model_and_trace_are_valid(self):
        model = 'Table property {\n  id bigint [pk]\n  name text [not null]\n}\n'
        doc = dictionary('property',[('id','bigint','NO'),('name','text','NO')])
        self.assertEqual(validate_model(model, doc, ''), [])
        rtm = '| FR-001 | Description | M1 | Must | Property | BR-OCC-01 | A4 | CAP-1 | authored | Carl |\n'
        self.assertEqual(validate_requirements('- **FR-001 Spaces** Description.\n',rtm), [])


if __name__ == '__main__':
    unittest.main()

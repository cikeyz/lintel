"""Requirement-qualified tests on an isolated, real PostgreSQL 16 instance."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import unittest
import uuid

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pg
sys.path.insert(0, str(pg.ROOT / 'scripts'))
from check_baseline import parse_dbml


class DatabaseContractTests(unittest.TestCase):
    def test_FR_001_PG16_01_declared_tables_columns_and_fks_exist(self):
        expected = parse_dbml((pg.ROOT / 'docs/02-data/erd.dbml').read_text())
        found = json.loads(pg.sql("""SELECT coalesce(json_agg(row_to_json(x)), '[]') FROM (
          SELECT c.relname AS table_name, a.attname AS column_name,
                 format_type(a.atttypid,a.atttypmod) AS type, NOT a.attnotnull AS nullable
          FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
          JOIN pg_attribute a ON a.attrelid=c.oid
          WHERE n.nspname='public' AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
          ORDER BY c.relname,a.attnum) x;"""))
        tables = {}
        for field in found:
            tables.setdefault(field['table_name'], {})[field['column_name']] = field
        self.assertEqual(set(tables), set(expected))
        normalize = {'int': 'integer', 'bool': 'boolean', 'timestamptz': 'timestamp with time zone', 'bigserial': 'bigint'}
        for name, fields in expected.items():
            self.assertEqual(set(tables[name]), set(fields), name)
            for column, spec in fields.items():
                self.assertEqual(tables[name][column]['type'], normalize.get(spec['type'], spec['type']), f'{name}.{column}')
                self.assertEqual(tables[name][column]['nullable'], spec['nullable'], f'{name}.{column}')
        self.assertEqual(int(pg.sql("SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='public' AND c.contype='f';")), 81)

    def test_FR_006_PG16_01_named_catalog_and_foreign_key_actions_match(self):
        actual = set(pg.sql("""SELECT conname FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='public'
          UNION SELECT indexname FROM pg_indexes WHERE schemaname='public';""").splitlines())
        names = set(re.findall(r'^\| ((?:pk_|fk_|uq_|ck_|ex_)\w+) \|', (pg.ROOT / 'docs/02-data/constraints-index.md').read_text(), re.M))
        self.assertEqual(names - actual, set())
        self.assertEqual(pg.sql("""SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
          WHERE n.nspname='public' AND c.contype='f' AND (c.confupdtype<>'c' OR c.confdeltype<>CASE WHEN c.conname='fk_sessions_user' THEN 'c' ELSE 'r' END);"""), '0')


class DatabaseBehaviorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not os.environ.get('LINTEL_TEST_CONTAINER'):
            raise RuntimeError('Behavior tests require the isolated test container; no shared database is reset')
        cls.template = os.environ['LINTEL_TEST_DATABASE']
        if not re.fullmatch(r'lintel_test_[a-z0-9_]+', cls.template):
            raise ValueError('The template must be an explicitly named scratch database')
        pg.scratch_container()

    def setUp(self):
        self.database = 'lintel_test_' + uuid.uuid4().hex[:12]
        pg.sql(f'CREATE DATABASE {self.database} TEMPLATE {self.template};', 'postgres')

    def tearDown(self):
        pg.sql(f'DROP DATABASE {self.database};', 'postgres')

    def sql(self, text):
        return pg.sql(text, self.database)

    def rejected(self, statement, state):
        result = pg.execute('BEGIN;\n' + statement + '\nROLLBACK;', self.database)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(state, result.stderr)

    def test_FR_003_PG16_03_app_role_can_lock_and_pay_but_never_change_bill(self):
        paid = self.sql("""BEGIN; SET LOCAL ROLE lintel_app;
          INSERT INTO payment(bill_id,amount,transaction_reference)
          SELECT bill_id,1,'APP-ROLE-PAY' FROM bill b JOIN tenancy t USING(tenancy_id)
          WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';
          SELECT paid::text FROM v_bill_paid v JOIN tenancy t USING(tenancy_id)
          WHERE t.tenancy_code='TEN-1205-01' AND v.kind='regular'; COMMIT;""")
        self.assertEqual(paid, '1.00')
        self.rejected('SET LOCAL ROLE lintel_app; UPDATE bill SET bill_id=bill_id;', '55000')
        self.rejected('SET LOCAL ROLE lintel_app; UPDATE bill SET due_date=due_date;', '42501')

    def test_FR_004_PG16_01_golden_allocation_and_statement(self):
        self.assertEqual(self.sql("SELECT a.amount::text FROM utility_allocation a JOIN utility_charge c USING(charge_id) JOIN tenancy t ON t.tenancy_id=a.tenancy_id WHERE t.tenancy_code='TEN-1205-01' AND c.charge_code='CHG-EL-COMMON';"), '500.00')
        self.assertEqual(self.sql("SELECT sum(a.amount)::text FROM utility_allocation a JOIN utility_charge c USING(charge_id) WHERE c.utility_type IN ('electricity','aircon');"), '6300.00')
        self.assertEqual(self.sql("SELECT billed::text FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND v.kind='regular';"), '5550.00')
        self.assertEqual(self.sql('SELECT count(*) FROM utility_allocation;'), '23')
        self.assertEqual(self.sql("SELECT count(*) FROM bill_item i JOIN bill b USING(bill_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';"), '5')
        self.assertEqual(self.sql("""SELECT string_agg(x.total::text,',' ORDER BY x.tenancy_code) FROM (
          SELECT t.tenancy_code,sum(a.amount) AS total FROM utility_allocation a JOIN utility_charge c USING(charge_id)
          JOIN tenancy t ON t.tenancy_id=a.tenancy_id WHERE c.utility_type IN ('electricity','aircon')
          AND t.tenancy_code IN ('TEN-1205-01','TEN-1205-05','TEN-1205-06') GROUP BY t.tenancy_code) x;"""), '1100.00,1400.00,500.00')

    def test_FR_003_PG16_01_seed_replay_changes_no_domain_rows(self):
        before = self.sql("SELECT count(*) FROM bill_item UNION ALL SELECT count(*) FROM utility_allocation UNION ALL SELECT count(*) FROM bill UNION ALL SELECT count(*) FROM outbox;")
        pg.seed(database=self.database)
        self.assertEqual(self.sql("SELECT count(*) FROM bill_item UNION ALL SELECT count(*) FROM utility_allocation UNION ALL SELECT count(*) FROM bill UNION ALL SELECT count(*) FROM outbox;"), before)

    def test_FR_001_PG16_02_bad_capacity_and_restriction_triples_fail(self):
        self.rejected("INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'BAD-ROOM','bad','bedroom',0 FROM rental_unit LIMIT 1;", '23514')
        self.rejected("UPDATE bed_space SET restriction_state='restricted',restriction_reason=NULL WHERE space_code='U-1205-BR1-B1';", '23514')

    def test_FR_002_PG16_01_overlap_and_cross_level_assignment_fail(self):
        self.rejected("INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay) SELECT 'BAD-STAY',tenant_id,rate_id,bed_space_id,daterange('2026-09-10',NULL,'[)') FROM tenancy WHERE tenancy_code='TEN-1205-01';", '23P01')
        self.rejected("INSERT INTO rental_rate(rate_code,property_id,unit_id,room_id,monthly_rent) SELECT 'BAD-RATE',u.property_id,u.unit_id,r.room_id,4000 FROM rental_unit u JOIN room r USING(unit_id) LIMIT 1;", '23514')

    def test_FR_005_PG16_01_payment_view_avoids_joined_sum_fanout(self):
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,3000,'PAY-A' FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,2550,'PAY-B' FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self.assertEqual(self.sql("SELECT billed::text||'/'||paid::text||'/'||balance::text||'/'||v.status FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND v.kind='regular';"), '5550.00/5550.00/0.00/paid')
        # ADR0021 (BR-PAY-06): a payment on a fully paid bill is accepted and carried forward as credit, never a negative balance.
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,1,'PAY-OVER' FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self.assertEqual(self.sql("SELECT paid::text||'/'||credit_forwarded::text||'/'||balance::text||'/'||v.status FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND v.kind='regular';"), '5551.00/1.00/0.00/paid')

    def test_FR_006_PG16_02_money_and_history_are_append_only(self):
        self.rejected("UPDATE bill_item SET amount=amount+1;", '55000')
        self.rejected("DELETE FROM utility_allocation;", '55000')
        self.rejected("UPDATE occupancy_history SET event='clear';", '55000')
        self.rejected("UPDATE audit_log SET action='FORGED';", '55000')
        self.rejected('TRUNCATE audit_log;', '55000')
        self.rejected('SET ROLE lintel_app; DELETE FROM audit_log;', '42501')

    def test_FR_008_PG16_01_three_roles_and_real_scope_links_only(self):
        self.rejected("INSERT INTO app_user(id,email,password_hash,role) VALUES('00000000-0000-4000-8000-000000000099','synthetic-bad@example.invalid','not-a-login','maintenance');", '23514')
        self.rejected("INSERT INTO app_user(id,email,password_hash,role) VALUES('00000000-0000-4000-8000-000000000099','synthetic-bad@example.invalid','not-a-login','tenant');", '23514')

    def test_FR_012_PG16_01_baseline_and_inspection_consistency(self):
        self.rejected("UPDATE inspection SET status='performed',performed_at=NULL,performed_by=NULL WHERE kind='move_in';", '55000')
        self.rejected("INSERT INTO inspection(inspection_code,tenancy_id,kind,status) SELECT 'BAD-INSP',tenancy_id,'move_out','performed' FROM tenancy LIMIT 1;", '23514')
        self.rejected("INSERT INTO condition_record(condition_code,asset_id,inspection_id,condition_state) SELECT 'BAD-COND',a.asset_id,i.inspection_id,'good' FROM property_asset a CROSS JOIN inspection i LIMIT 1;", '23514')

    def test_FR_012_PG16_02_incomplete_move_out_checklist_stays_pending(self):
        self.sql("""BEGIN; SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code='CYC-2026-09'),true);
          UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_code='TEN-1205-02'; COMMIT;""")
        self.rejected("UPDATE inspection SET status='performed',performed_at=now(),performed_by='00000000-0000-4000-8000-000000000001' WHERE tenancy_id=(SELECT tenancy_id FROM tenancy WHERE tenancy_code='TEN-1205-02') AND kind='move_out';", '23514')
        self.assertEqual(self.sql("SELECT status FROM inspection WHERE tenancy_id=(SELECT tenancy_id FROM tenancy WHERE tenancy_code='TEN-1205-02') AND kind='move_out';"), 'pending')

    def test_FR_008_PG16_02_current_staff_grant_is_required(self):
        self.sql("INSERT INTO property(property_code,property_name,address_line,city) VALUES('PROP-OTHER','Synthetic other property','Fixture address','Fixture city');")
        self.rejected("SELECT lintel_require_staff('00000000-0000-4000-8000-000000000002',(SELECT property_id FROM property WHERE property_code='PROP-OTHER'));", '42501')
        self.rejected("SELECT lintel_require_staff('00000000-0000-4000-8000-000000000003',(SELECT property_id FROM property WHERE property_code='PROP-001'));", '42501')
        self.sql("SELECT lintel_require_staff('00000000-0000-4000-8000-000000000001',(SELECT property_id FROM property WHERE property_code='PROP-OTHER'));")
        self.sql("DELETE FROM user_property_access WHERE user_id='00000000-0000-4000-8000-000000000002';")
        self.rejected("SELECT lintel_require_staff('00000000-0000-4000-8000-000000000002',(SELECT property_id FROM property WHERE property_code='PROP-001'));", '42501')

    def test_FR_007_PG16_02_restriction_blocks_assignment_until_audited_clear(self):
        story = (pg.ROOT / 'db/seeds/003_move_out.sql').read_text()
        clear = "UPDATE room SET restriction_state='clear',restricted_at=NULL,restriction_reason=NULL WHERE room_id=a.room_id;"
        self.assertEqual(story.count(clear), 1)
        self.sql(story.replace(clear, 'NULL; -- Keep the repaired room restricted for this test.'))
        assign = "INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay) SELECT 'TEN-RESTORED',tenant_id,rate_id,bed_space_id,daterange('2026-10-01',NULL,'[)') FROM tenancy WHERE tenancy_code='TEN-1205-01';"
        self.rejected(assign, '23514')
        self.assertEqual(self.sql("SELECT count(*) FROM tenancy WHERE tenancy_code='TEN-RESTORED';"), '0')
        self.sql("""BEGIN;
          SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);
          SELECT set_config('lintel.care_report_id',(SELECT report_id::text FROM damage_report WHERE report_code='REPORT-MOVEOUT-01'),true);
          UPDATE room SET restriction_state='clear',restricted_at=NULL,restriction_reason=NULL WHERE room_code='U-1205-BR1';""" + assign + 'COMMIT;')
        self.assertEqual(self.sql("SELECT count(*) FROM tenancy WHERE tenancy_code='TEN-RESTORED';"), '1')
        self.assertEqual(self.sql("SELECT string_agg(action,',' ORDER BY id) FROM audit_log WHERE target_type='room' AND target_id=(SELECT room_id::text FROM room WHERE room_code='U-1205-BR1') AND action IN('RESTRICT','CLEAR');"), 'RESTRICT,CLEAR')

    def test_FR_007_PG16_01_move_out_seed_preserves_regular_and_deposit_credit(self):
        self.sql('SET ROLE lintel_app;\n' + (pg.ROOT / 'db/seeds/003_move_out.sql').read_text())
        self.assertEqual(self.sql("SELECT kind||'/'||billed::text||'/'||deposit_applied::text||'/'||balance::text FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' ORDER BY kind;"), 'final/1500.00/1500.00/0.00\nregular/5550.00/0/5550.00')
        self.assertEqual(self.sql("SELECT sum(amount)::text FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND d.kind='refund';"), '2500.00')
        before = self.sql('SELECT count(*) FROM verified_charge UNION ALL SELECT count(*) FROM bill_item UNION ALL SELECT count(*) FROM payment;')
        pg.seed('003_move_out', self.database)
        self.assertEqual(self.sql('SELECT count(*) FROM verified_charge UNION ALL SELECT count(*) FROM bill_item UNION ALL SELECT count(*) FROM payment;'), before)

    def _second_report(self, code, classification, verified):
        # Another report on the 003_move_out inspection, the same asset and baseline as REPORT-MOVEOUT-01.
        self.sql(f"""INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
          SELECT '{code}',unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,'Synthetic second finding',reported_by
          FROM damage_report WHERE report_code='REPORT-MOVEOUT-01';""")
        status = "status='VERIFIED',verified_by='00000000-0000-4000-8000-000000000001',verified_at=now()," if verified else ''
        self.sql(f"UPDATE damage_report SET {status}classification='{classification}' WHERE report_code='{code}';")

    def _link(self, code, position):
        return f"""SET LOCAL ROLE lintel_app; INSERT INTO verified_charge_report(verified_charge_id,report_id,position)
          SELECT v.verified_charge_id,r.report_id,{position} FROM verified_charge v JOIN tenancy t USING(tenancy_id), damage_report r
          WHERE t.tenancy_code='TEN-1205-01' AND r.report_code='{code}';"""

    def _links(self):
        return self.sql("""SELECT string_agg(r.report_code||'@'||l.position,',' ORDER BY l.position) FROM verified_charge_report l
          JOIN damage_report r USING(report_id) JOIN verified_charge v USING(verified_charge_id) JOIN tenancy t ON t.tenancy_id=v.tenancy_id
          WHERE t.tenancy_code='TEN-1205-01';""")

    def test_FR_018_PG16_01_new_charge_links_its_report_at_position_one(self):
        # ADR0023 D11: the link trigger gives every charge with a report_id its position-1 link, whatever path wrote it.
        self.assertEqual(self.sql('SELECT count(*) FROM verified_charge_report;'), '0')
        pg.seed('003_move_out', self.database)
        self.assertEqual(self._links(), 'REPORT-MOVEOUT-01@1')
        self.assertEqual(self.sql('SELECT count(*) FROM verified_charge v LEFT JOIN verified_charge_report l ON l.verified_charge_id=v.verified_charge_id AND l.report_id=v.report_id AND l.position=1 WHERE l.report_id IS NULL;'), '0')
        pg.seed('003_move_out', self.database)
        self.assertEqual(self._links(), 'REPORT-MOVEOUT-01@1')

    def test_FR_018_PG16_02_links_take_only_verified_tenant_caused_reports_of_the_inspection(self):
        # ADR0023 D1: one charge, every sent report linked in order; each a verified tenant-caused report of the charged inspection.
        pg.seed('003_move_out', self.database)
        self._second_report('REPORT-MOVEOUT-02', 'tenant_caused', True)
        self._second_report('REPORT-MOVEOUT-03', 'tenant_caused', False)
        self._second_report('REPORT-MOVEOUT-04', 'normal_wear', True)
        self._second_report('REPORT-MOVEOUT-05', 'tenant_caused', True)
        self.sql('BEGIN; ' + self._link('REPORT-MOVEOUT-02', 2) + ' COMMIT;')
        self.assertEqual(self._links(), 'REPORT-MOVEOUT-01@1,REPORT-MOVEOUT-02@2')
        self.rejected(self._link('REPORT-MOVEOUT-03', 3), '23514')  # not verified
        self.rejected(self._link('REPORT-MOVEOUT-04', 3), '23514')  # not tenant-caused
        self.rejected(self._link('REPORT-MOVEOUT-02', 3), '23505')  # linked once
        self.rejected(self._link('REPORT-MOVEOUT-05', 2), '23505')  # one report per position
        self.rejected(self._link('REPORT-MOVEOUT-01', 3), '23514')  # report_id stays at position 1 (guard before the key)
        self.rejected(self._link('REPORT-MOVEOUT-05', 0), '23514')  # position >= 1
        self.assertEqual(self._links(), 'REPORT-MOVEOUT-01@1,REPORT-MOVEOUT-02@2')
        # Append-only, like the charge itself.
        self.rejected('UPDATE verified_charge_report SET position=position+10;', '55000')
        self.rejected('DELETE FROM verified_charge_report;', '55000')
        self.rejected('SET LOCAL ROLE lintel_app; UPDATE verified_charge_report SET position=position;', '42501')

    def test_FR_018_PG16_03_position_one_and_reports_outside_the_inspection_are_refused(self):
        # Position 1 is the charge's report_id only, and a verified tenant-caused report of the same tenancy filed
        # outside the move-out inspection (inspection_id NULL) is not chargeable on it.
        pg.seed('003_move_out', self.database)
        self.sql("""INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
          SELECT 'REPORT-NOINSP-01',unit_id,room_id,bed_space_id,tenancy_id,NULL,asset_id,issue_category_id,baseline_condition_id,'Synthetic report outside the inspection',reported_by
          FROM damage_report WHERE report_code='REPORT-MOVEOUT-01';
          UPDATE damage_report SET status='VERIFIED',verified_by='00000000-0000-4000-8000-000000000001',verified_at=now(),classification='tenant_caused' WHERE report_code='REPORT-NOINSP-01';""")
        self.rejected(self._link('REPORT-NOINSP-01', 2), '23514')
        self.assertEqual(self._links(), 'REPORT-MOVEOUT-01@1')

    def test_FR_021_PG16_01_unverified_damage_and_duplicate_share_fail(self):
        self.rejected("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'FORGED','damage','Synthetic forged charge',1500 FROM bill LIMIT 1;", '23514')
        self.rejected("INSERT INTO bill_item(bill_id,item_key,kind,description,amount,allocation_id) SELECT bill_id,'COPIED','utility',description,amount,allocation_id FROM bill_item WHERE kind='utility' LIMIT 1;", '23505')

    def test_FR_014_PG16_01_task_rerun_key_and_derived_overdue(self):
        pg.seed('002_extra_demo', self.database)
        self.rejected("INSERT INTO maintenance_task(task_code,schedule_id,asset_id,due_date) SELECT 'COPIED-TASK',schedule_id,asset_id,due_date FROM maintenance_task LIMIT 1;", '23505')
        self.rejected("UPDATE maintenance_task SET status='overdue';", '23514')

    def _task(self, sets, where="task_code='TASK-EXTRA-01'"):
        return pg.execute(f"BEGIN; SET LOCAL ROLE lintel_app; UPDATE maintenance_task SET {sets} WHERE {where}; COMMIT;", self.database)

    def _state(self):
        return self.sql("SELECT status||'/'||(completed_at IS NOT NULL)||'/'||(cancelled_at IS NOT NULL)||'/'||coalesce(cancel_reason,'-')||'/'||due_date FROM maintenance_task WHERE task_code='TASK-EXTRA-01';")

    def test_FR_014_PG16_02_task_cancel_and_reopen_columns_and_checks(self):
        # ADR0031 D5/D10 (migration 020): two nullable columns, status cancelled, and a cancelled task records a non-blank reason and time; no other task does.
        pg.seed('002_extra_demo', self.database)
        self.assertEqual(self.sql("""SELECT string_agg(column_name||':'||data_type||':'||is_nullable,',' ORDER BY column_name) FROM information_schema.columns
          WHERE table_name='maintenance_task' AND column_name IN ('cancelled_at','cancel_reason');"""), 'cancel_reason:text:YES,cancelled_at:timestamp with time zone:YES')
        due = self.sql("SELECT due_date FROM maintenance_task WHERE task_code='TASK-EXTRA-01';")
        self.assertEqual(self._state(), f'pending/false/false/-/{due}')
        for sets in ("status='cancelled'", "status='cancelled',cancelled_at=now()", "status='cancelled',cancel_reason='Replaced'",
                     "status='cancelled',cancelled_at=now(),cancel_reason='   '", "cancelled_at=now()", "cancel_reason='Stray'",
                     "status='done',completed_at=now(),cancelled_at=now(),cancel_reason='Both'", "status='cancelled',cancelled_at=now(),cancel_reason='Done too',completed_at=now()"):
            self.rejected(f"UPDATE maintenance_task SET {sets} WHERE task_code='TASK-EXTRA-01';", '23514')
        result = self._task("status='cancelled',cancelled_at=now(),cancel_reason='Aircon replaced'")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self._state(), f'cancelled/false/true/Aircon replaced/{due}')

    def test_FR_014_PG16_03_reopen_is_the_only_change_a_done_or_cancelled_task_takes(self):
        # ADR0031 D4/D7/D10: identity never changes; a done or cancelled task only returns to pending with the same due date; only a pending task's date moves; no delete.
        pg.seed('002_extra_demo', self.database)
        due = self.sql("SELECT due_date FROM maintenance_task WHERE task_code='TASK-EXTRA-01';")
        for sets in ("task_code='TASK-RENAMED'", "schedule_id=NULL", "created_at=created_at - interval '1 day'",
                     "asset_id=(SELECT asset_id FROM property_asset WHERE asset_id<>maintenance_task.asset_id LIMIT 1)"):
            self.rejected(f"UPDATE maintenance_task SET {sets} WHERE task_code='TASK-EXTRA-01';", '55000')
        self.assertEqual(self._task("due_date=due_date + 3").returncode, 0)
        self.assertEqual(self._task("due_date=due_date - 3").returncode, 0)
        self.rejected("UPDATE maintenance_task SET status='done',completed_at=now(),due_date=due_date+1 WHERE task_code='TASK-EXTRA-01';", '55000')
        self.assertEqual(self._task("status='done',completed_at=now()").returncode, 0)
        for sets in ("due_date=due_date + 1", "completed_at=now() - interval '1 day'", "status='cancelled',completed_at=NULL,cancelled_at=now(),cancel_reason='After done'",
                     "status='pending',completed_at=NULL,due_date=due_date+1"):
            self.rejected(f"UPDATE maintenance_task SET {sets} WHERE task_code='TASK-EXTRA-01';", '55000')
        self.rejected("UPDATE maintenance_task SET status='pending' WHERE task_code='TASK-EXTRA-01';", '23514')
        reopened = self._task("status='pending',completed_at=NULL")
        self.assertEqual(reopened.returncode, 0, reopened.stderr)
        self.assertEqual(self._state(), f'pending/false/false/-/{due}')
        self.assertEqual(self._task("status='cancelled',cancelled_at=now(),cancel_reason='Visit called off'").returncode, 0)
        for sets in ("due_date=due_date + 1", "cancel_reason='Changed reason'", "status='done',completed_at=now(),cancelled_at=NULL,cancel_reason=NULL",
                     "status='pending',cancelled_at=NULL,cancel_reason=NULL,due_date=due_date+1"):
            self.rejected(f"UPDATE maintenance_task SET {sets} WHERE task_code='TASK-EXTRA-01';", '55000')
        self.assertEqual(self._task("status='pending',cancelled_at=NULL,cancel_reason=NULL").returncode, 0)
        self.assertEqual(self._state(), f'pending/false/false/-/{due}')
        self.rejected("DELETE FROM maintenance_task WHERE task_code='TASK-EXTRA-01';", '55000')

    def test_FR_024_PG16_01_durable_audit_key_arbitrates_body_facts(self):
        statement = "INSERT INTO audit_log(actor_type,actor_id,action,meta) VALUES('user','00000000-0000-4000-8000-000000000001','TEST','{\"idempotency\":{\"route\":\"POST /v1/payments\",\"key_hash\":\"fixture-key-hash\",\"request_digest\":\"fixture-request-digest\",\"result\":{\"resource\":\"fixture\"}}}');"
        self.sql(statement)
        self.rejected(statement, '23505')
        self.assertEqual(self.sql("SELECT count(*) FROM audit_log WHERE action='TEST';"), '1')

    def test_FR_004_PG16_02_transaction_failure_leaves_no_partial_money(self):
        before = self.sql('SELECT count(*) FROM payment;')
        self.rejected("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,1,'ROLLBACK-A' FROM bill LIMIT 1; INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'ROLLBACK-B','rent','invalid',0 FROM bill LIMIT 1;", '23514')
        self.assertEqual(self.sql('SELECT count(*) FROM payment;'), before)

    def test_FR_004_PG16_03_nan_is_not_money(self):
        self.rejected("INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'NAN-RATE',property_id,bed_space_id,'NaN'::numeric FROM rental_rate LIMIT 1;", '23514')

    def test_FR_004_PG16_04_posted_cycle_accepts_no_new_unallocated_charge(self):
        self.rejected("INSERT INTO utility_charge(charge_code,cycle_id,unit_id,scope,utility_type,description,amount) SELECT 'POSTED-NEW',cycle_id,unit_id,'unit','water','Synthetic invalid new charge',1 FROM utility_charge LIMIT 1;", '55000')

    def test_FR_004_PG16_05_posted_charge_cannot_move_to_open_cycle(self):
        self.sql("INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date) SELECT property_id,'CYC-OPEN','2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property;")
        self.rejected("UPDATE utility_charge SET cycle_id=(SELECT cycle_id FROM billing_cycle WHERE cycle_code='CYC-OPEN') WHERE charge_code='CHG-EL-COMMON';", '55000')

    def test_FR_002_PG16_02_transfer_retains_two_nonoverlapping_stays(self):
        pg.seed('003_move_out', self.database)
        pg.seed('004_transfer', self.database)
        self.assertEqual(self.sql("SELECT count(*)||'/'||count(*) FILTER (WHERE status='active' AND upper(stay) IS NULL) FROM tenancy t JOIN tenant n USING(tenant_id) WHERE n.tenant_code='T-0002';"), '2/1')
        self.assertEqual(self.sql("SELECT count(*) FROM tenancy a JOIN tenancy b ON a.tenant_id=b.tenant_id AND a.tenancy_id<b.tenancy_id AND a.stay&&b.stay;"), '0')
        before = self.sql('SELECT count(*) FROM tenancy UNION ALL SELECT count(*) FROM inspection UNION ALL SELECT count(*) FROM occupancy_history;')
        pg.seed('004_transfer', self.database)
        pg.seed('001_core1205', self.database)
        self.assertEqual(self.sql('SELECT count(*) FROM tenancy UNION ALL SELECT count(*) FROM inspection UNION ALL SELECT count(*) FROM occupancy_history;'), before)

    TRANSFER_PREP = """SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);
          SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code='CYC-2026-09'),true);
          SELECT set_config('lintel.transfer_from_tenancy_id',(SELECT tenancy_id::text FROM tenancy WHERE tenancy_code='TEN-1205-02'),true);"""
    TRANSFER_CLOSE = "UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_code='TEN-1205-02';"
    TRANSFER_OPEN = """INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
          SELECT 'TEN-XFER-{tail}',o.tenant_id,r.rate_id,r.bed_space_id,daterange('{start}',NULL,'[)'),0
          FROM tenant o, rental_rate r JOIN bed_space b USING(bed_space_id) WHERE o.tenant_code='{tenant}' AND b.space_code='U-1205-BR1-B1' AND r.is_active;"""

    def _transfer_tx(self, *statements):
        return pg.execute('BEGIN;\nSET LOCAL ROLE lintel_app;\n' + self.TRANSFER_PREP + '\n' + '\n'.join(statements) + '\nCOMMIT;', self.database)

    def test_FR_002_PG16_03_transfer_records_one_paired_transfer_out_and_transfer_in(self):
        # ADR0025 D3/D4/D6 (migration 018): close old and open new in one transaction with the transfer setting.
        pg.seed('003_move_out', self.database)
        before = self.sql("SELECT row_to_json(x)::text FROM (SELECT tenancy_id,tenancy_code,tenant_id,rate_id,unit_id,room_id,bed_space_id,lower(stay) AS move_in,deposit_amount,expected_move_out FROM tenancy WHERE tenancy_code='TEN-1205-02') x;")
        result = self._transfer_tx(self.TRANSFER_CLOSE, self.TRANSFER_OPEN.format(tail='A', start='2026-09-30', tenant='T-0002'))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.sql("SELECT row_to_json(x)::text FROM (SELECT tenancy_id,tenancy_code,tenant_id,rate_id,unit_id,room_id,bed_space_id,lower(stay) AS move_in,deposit_amount,expected_move_out FROM tenancy WHERE tenancy_code='TEN-1205-02') x;"), before)
        self.assertEqual(self.sql("SELECT string_agg(h.event,',' ORDER BY h.history_id) FROM occupancy_history h JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-02';"), 'assign,transfer_out')
        self.assertEqual(self.sql("SELECT string_agg(h.event,',' ORDER BY h.history_id) FROM occupancy_history h JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-XFER-A';"), 'transfer_in')
        self.assertEqual(self.sql("""SELECT count(DISTINCT h.recorded_at)||'/'||string_agg(h.space_snapshot->>'spaceCode',',' ORDER BY h.history_id)
          FROM occupancy_history h WHERE h.event IN ('transfer_out','transfer_in');"""), '1/U-1205-BR1-B2,U-1205-BR1-B1')
        self.assertEqual(self.sql("""SELECT string_agg(i.inspection_code||':'||i.kind||':'||i.status,',' ORDER BY i.inspection_code) FROM inspection i JOIN tenancy t USING(tenancy_id)
          WHERE t.tenancy_code IN ('TEN-1205-02','TEN-XFER-A') AND i.inspection_code IN ('INSP-OUT-TEN-1205-02','INSP-IN-TEN-XFER-A');"""),
          'INSP-IN-TEN-XFER-A:move_in:pending,INSP-OUT-TEN-1205-02:move_out:pending')
        self.assertEqual(self.sql("SELECT count(*) FROM bill WHERE bill_number='FINAL-CYC-2026-09-TEN-1205-02' AND kind='final' AND issue_date='2026-09-30';"), '1')
        self.assertEqual(self.sql("""SELECT string_agg(a.action||':'||a.actor_type,',' ORDER BY a.id) FROM audit_log a
          WHERE a.target_type='tenancy' AND a.target_id IN (SELECT tenancy_id::text FROM tenancy WHERE tenancy_code IN ('TEN-1205-02','TEN-XFER-A')) AND a.action LIKE 'TRANSFER_%';"""),
          'TRANSFER_OUT:user,TRANSFER_IN:user')
        # A plain close and a plain assign keep move_out and assign (migration 008 behavior).
        self.assertEqual(self.sql("SELECT string_agg(h.event,',' ORDER BY h.history_id) FROM occupancy_history h JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND h.event IN ('assign','move_out','transfer_out','transfer_in');"), 'assign,move_out')

    def test_FR_002_PG16_04_a_lone_or_broken_transfer_leg_never_commits(self):
        # ADR0025 D4 (BR-TEN-06): the deferred pairing check and the continuation check refuse half-moves.
        pg.seed('003_move_out', self.database)
        self.sql("INSERT INTO tenant(registration_property_id,tenant_code,full_name) SELECT property_id,'T-XFER-OTHER','Synthetic other tenant' FROM property;")
        snapshot = 'SELECT count(*) FROM tenancy UNION ALL SELECT count(*) FROM occupancy_history UNION ALL SELECT count(*) FROM inspection UNION ALL SELECT count(*) FROM bill UNION ALL SELECT count(*) FROM audit_log;'
        before = self.sql(snapshot)
        cases = {
            'close with the setting and no insert': self._transfer_tx(self.TRANSFER_CLOSE),
            'insert that does not continue the closed stay': self._transfer_tx(self.TRANSFER_CLOSE, self.TRANSFER_OPEN.format(tail='GAP', start='2026-10-01', tenant='T-0002')),
            'insert for another tenant': self._transfer_tx(self.TRANSFER_CLOSE, self.TRANSFER_OPEN.format(tail='OTHER', start='2026-09-30', tenant='T-XFER-OTHER')),
            'insert with the setting and no close': self._transfer_tx(self.TRANSFER_OPEN.format(tail='NOCLOSE', start='2026-09-30', tenant='T-XFER-OTHER')),
            'direct transfer_out row': pg.execute("""BEGIN; SET LOCAL ROLE lintel_app; INSERT INTO occupancy_history(tenancy_id,event,space_snapshot)
              SELECT tenancy_id,'transfer_out','{}' FROM tenancy WHERE tenancy_code='TEN-1205-01'; COMMIT;""", self.database),
            'direct transfer_in row': pg.execute("""BEGIN; SET LOCAL ROLE lintel_app; INSERT INTO occupancy_history(tenancy_id,event,space_snapshot)
              SELECT tenancy_id,'transfer_in','{}' FROM tenancy WHERE tenancy_code='TEN-1205-03'; COMMIT;""", self.database),
        }
        for name, result in cases.items():
            self.assertNotEqual(result.returncode, 0, name)
            self.assertIn('23514', result.stderr, name)
        self.assertEqual(self.sql(snapshot), before)
        self.assertEqual(self.sql("SELECT status||'/'||upper_inf(stay) FROM tenancy WHERE tenancy_code='TEN-1205-02';"), 'active/true')

    def test_FR_005_PG16_02_posted_regular_rent_accepts_no_new_line(self):
        self.rejected("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'MORE-RENT','rent','Synthetic invalid extra rent',1 FROM bill WHERE kind='regular' LIMIT 1;", '55000')

    def test_FR_001_PG16_03_capacity_can_shrink_after_occupants_leave(self):
        result = self.sql("""BEGIN;
          SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code='CYC-2026-09'),true);
          UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now()
            WHERE tenancy_code IN ('TEN-1205-01','TEN-1205-02','TEN-1205-03','TEN-1205-04');
          UPDATE room SET capacity=2 WHERE room_code='U-1205-BR1';
          SELECT capacity FROM room WHERE room_code='U-1205-BR1'; COMMIT;""")
        self.assertEqual(result.splitlines()[-1], '2')

    def test_FR_001_PG16_04_last_room_slot_serializes_two_bed_writers(self):
        pg.seed('003_move_out', self.database)
        self.sql("""INSERT INTO bed_space(room_id,space_code,space_label)
          SELECT room_id,'U-1205-BR1-B5','B5' FROM room WHERE room_code='U-1205-BR1';
          INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
          SELECT 'RATE-LAST-B',u.property_id,b.bed_space_id,4000 FROM bed_space b JOIN room r USING(room_id)
          JOIN rental_unit u USING(unit_id) WHERE space_code='U-1205-BR1-B5';
          INSERT INTO tenant(registration_property_id,tenant_code,full_name)
          SELECT property_id,x.code,'Synthetic race tenant' FROM property CROSS JOIN (VALUES('T-RACE-A'),('T-RACE-B')) x(code);""")
        def insert(code, bed, tenancy):
            return f"INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay) SELECT '{tenancy}',n.tenant_id,r.rate_id,b.bed_space_id,daterange('2026-10-01',NULL,'[)') FROM tenant n CROSS JOIN rental_rate r JOIN bed_space b USING(bed_space_id) WHERE n.tenant_code='{code}' AND b.space_code='{bed}';"
        def start(text, name):
            args, env = pg.command(self.database, name)
            process = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
            process.stdin.write(text); process.stdin.close(); process.stdin = None
            return process
        first = start("BEGIN; SELECT tenant_id FROM tenant WHERE tenant_code='T-RACE-A' FOR UPDATE; SELECT unit_id FROM rental_unit WHERE unit_code='U-1205' FOR UPDATE; SELECT pg_sleep(2);" + insert('T-RACE-A','U-1205-BR1-B1','TEN-RACE-A') + 'COMMIT;', 'lintel-slot-a')
        second = None
        try:
            deadline = time.monotonic()+5
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-slot-a' AND wait_event='PgSleep';") == '1':
                    break
                time.sleep(.02)
            second = start('BEGIN;' + insert('T-RACE-B','U-1205-BR1-B5','TEN-RACE-B') + 'COMMIT;', 'lintel-slot-b')
            blocked = False
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-slot-b' AND wait_event_type='Lock' AND cardinality(pg_blocking_pids(pid))>0;") == '1':
                    blocked = True
                    print('\nLast-slot lock observation:', self.sql("""SELECT json_agg(row_to_json(x)) FROM (
                      SELECT application_name,pid,state,wait_event_type,wait_event,pg_blocking_pids(pid) AS blocking_pids
                      FROM pg_stat_activity WHERE datname=current_database() AND application_name IN('lintel-slot-a','lintel-slot-b')
                      ORDER BY application_name) x;"""))
                    break
                time.sleep(.02)
            first.communicate(timeout=10)
            _, error = second.communicate(timeout=10)
            self.assertTrue(blocked, 'the competing bed writer must wait on the shared unit lock')
            print('\nLast-slot result:', json.dumps({'shared_unit_lock_observed': blocked,
                'first_exit': first.returncode, 'second_exit': second.returncode,
                'second_sqlstate': '23514' if '23514' in error else None}))
            self.assertEqual(first.returncode, 0)
            self.assertNotEqual(second.returncode, 0)
            self.assertIn('23514', error)
            self.assertEqual(self.sql("SELECT count(*) FROM tenancy WHERE tenancy_code LIKE 'TEN-RACE-%';"), '1')
            self.assertEqual(self.sql("SELECT count(*) FROM tenancy t JOIN bed_space b USING(bed_space_id) JOIN room r ON r.room_id=b.room_id WHERE room_code='U-1205-BR1' AND t.stay@>'2026-10-01'::date AND t.status='active';"), '4')
        finally:
            for process in [first, second]:
                if process is not None and process.poll() is None:
                    process.kill(); process.communicate()

    def test_FR_003_PG16_02_real_bill_lock_blocks_second_payment_writer(self):
        bill = self.sql("SELECT bill_id FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND kind='regular';")
        def start(text, name):
            args, env = pg.command(self.database, name)
            process = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
            process.stdin.write(text); process.stdin.close(); process.stdin = None
            return process
        first = start(f"BEGIN; SELECT bill_id FROM bill WHERE bill_id={bill} FOR UPDATE; SELECT pg_sleep(2); INSERT INTO payment(bill_id,amount,transaction_reference) VALUES({bill},3000,'CONCURRENT-A'); COMMIT;", 'lintel-payment-a')
        deadline = time.monotonic()+5
        while time.monotonic()<deadline and self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-payment-a' AND state='active' AND query LIKE '%pg_sleep%';") != '1':
            time.sleep(.02)
        second = start(f"BEGIN; INSERT INTO payment(bill_id,amount,transaction_reference) VALUES({bill},2550,'CONCURRENT-B'); COMMIT;", 'lintel-payment-b')
        blocked = False
        while time.monotonic()<deadline:
            if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-payment-b' AND wait_event_type='Lock' AND cardinality(pg_blocking_pids(pid))>0;") == '1':
                blocked = True
                print('\nQ5 lock observation:', self.sql("""SELECT json_agg(row_to_json(x)) FROM (
                  SELECT application_name,pid,state,wait_event_type,wait_event,pg_blocking_pids(pid) AS blocking_pids
                  FROM pg_stat_activity WHERE datname=current_database() AND application_name IN('lintel-payment-a','lintel-payment-b')
                  ORDER BY application_name) x;"""))
                break
            time.sleep(.02)
        first.communicate(timeout=10); second.communicate(timeout=10)
        self.assertTrue(blocked, 'second writer must demonstrably wait on the real PostgreSQL lock')
        self.assertEqual((first.returncode,second.returncode),(0,0))
        self.assertEqual(self.sql(f'SELECT balance::text FROM v_bill_paid WHERE bill_id={bill};'), '0.00')

    def _next_bill(self, number, days, lines=()):
        self.sql(f"""INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
          SELECT '{number}',b.cycle_id,b.tenancy_id,'final',b.issue_date+{days},b.due_date+{days} FROM bill b JOIN tenancy t USING(tenancy_id)
          WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';""")
        for key, amount in lines:
            self.sql(f"INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'{key}','adjustment','Synthetic line',{amount} FROM bill WHERE bill_number='{number}';")

    def _money(self, number):
        return self.sql(f"SELECT billed::text||'/'||paid::text||'/'||credit_forwarded::text||'/'||credit_applied::text||'/'||balance::text||'/'||status FROM v_bill_paid WHERE bill_number='{number}';")

    def test_FR_005_PG16_03_bill_status_turns_overdue_on_the_asia_manila_date(self):
        # ADR0035 D1, D2 (migration 022): v_bill_paid compares the due date with the Asia/Manila calendar
        # date of the read, never the session's current_date. Two unsettled final bills: one due today
        # (Manila), one due yesterday (Manila). Each session time zone below puts current_date on another
        # day than Manila at this hour: UTC is still the previous day from 00:00 to 08:00 Manila, UTC-12
        # until 20:00 Manila, and UTC+14 is already the next day from 18:00 Manila.
        manila = self.sql("SELECT (now() AT TIME ZONE 'Asia/Manila')::date::text;")
        hour = int(self.sql("SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Manila')::int;"))
        zones = [z for z, on in (('UTC', hour < 8), ('Etc/GMT+12', 8 <= hour < 20), ('Etc/GMT-14', hour >= 18)) if on]
        self.assertTrue(zones)
        for number, tenancy, days in (('MANILA-TODAY', 'TEN-1205-01', 0), ('MANILA-YESTERDAY', 'TEN-1205-02', 1)):
            self.sql(f"""INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
              SELECT '{number}',b.cycle_id,b.tenancy_id,'final',DATE '{manila}'-10,DATE '{manila}'-{days} FROM bill b JOIN tenancy t USING(tenancy_id)
              WHERE t.tenancy_code='{tenancy}' AND b.kind='regular';
              INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Synthetic line',100 FROM bill WHERE bill_number='{number}';""")
        statuses = lambda zone: self.sql(f"""SET TIME ZONE '{zone}'; SET ROLE lintel_app;
          SELECT current_date::text||' '||string_agg(bill_number||'='||status||'/'||balance::text,',' ORDER BY bill_number) FROM v_bill_paid WHERE bill_number LIKE 'MANILA-%';""")
        expected = 'MANILA-TODAY=unpaid/100.00,MANILA-YESTERDAY=overdue/100.00'
        for zone in zones:
            session, read = statuses(zone).split(' ')
            self.assertNotEqual(session, manila, zone)
            self.assertEqual(read, expected, zone)
        if hour < 8:
            # The ADR0035 boundary itself: a bill due today in Manila while UTC is still the previous day.
            self.assertEqual(statuses('UTC').split(' ')[0], self.sql(f"SELECT (DATE '{manila}'-1)::text;"))
        self.assertEqual(statuses('Asia/Manila'), f'{manila} {expected}')
        # Only the clock changed: the view keeps its columns in order and no status branch reads current_date.
        self.assertEqual(self.sql("SELECT string_agg(attname,',' ORDER BY attnum) FROM pg_attribute WHERE attrelid='v_bill_paid'::regclass AND attnum>0;"),
          'bill_id,bill_number,cycle_id,tenancy_id,kind,issue_date,due_date,billed,paid,deposit_applied,balance,status,credit_applied,credit_forwarded')
        self.assertEqual(self.sql("SELECT pg_get_viewdef('v_bill_paid'::regclass) ILIKE '%current_date%';"), 'f')

    def test_FR_003_PG16_04_overpayment_becomes_credit_on_the_next_bill(self):
        # ADR0021 D2/D3/D4 as the application role: the full payment is kept, the excess is credit,
        # a later bill of the tenancy consumes it as its lines post, never beyond its due.
        regular = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self.sql(f"""BEGIN; SET LOCAL ROLE lintel_app;
          INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,6000,'CREDIT-A' FROM bill WHERE bill_number='{regular}'; COMMIT;""")
        self.assertEqual(self._money(regular), '5550.00/6000.00/450.00/0/0.00/paid')
        self.assertEqual(self.sql("SELECT c.amount::text FROM payment_credit c JOIN payment p USING(payment_id) WHERE p.transaction_reference='CREDIT-A';"), '450.00')
        self.assertEqual(self.sql("SELECT amount::text FROM payment WHERE transaction_reference='CREDIT-A';"), '6000.00')
        # A later header without lines consumes nothing; its lines consume the credit up to their due.
        self._next_bill('NEXT-1', 1)
        self.assertEqual(self.sql('SELECT count(*) FROM credit_application;'), '0')
        self.sql("SET ROLE lintel_app; INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Synthetic line',300 FROM bill WHERE bill_number='NEXT-1';")
        self.assertEqual(self._money('NEXT-1'), '300.00/0/0/300.00/0.00/paid')
        self.sql("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:2','adjustment','Synthetic line',500 FROM bill WHERE bill_number='NEXT-1';")
        self.assertEqual(self._money('NEXT-1'), '800.00/0/0/450.00/350.00/partial')
        self.assertEqual(self.sql('SELECT string_agg(amount::text,\',\' ORDER BY application_id) FROM credit_application;'), '300.00,150.00')
        # The earlier bill reads 0, so the D4 previous balance of NEXT-1 counts the credit once.
        self.assertEqual(self.sql("""SELECT sum(pv.balance)::text FROM v_bill_paid pv JOIN bill nb ON nb.bill_number='NEXT-1'
          WHERE pv.tenancy_id=nb.tenancy_id AND (pv.issue_date,pv.bill_id)<(nb.issue_date,nb.bill_id);"""), '0.00')
        # The credit belongs to the tenancy: another tenancy's bill gets nothing.
        self.assertEqual(self.sql("SELECT count(*) FROM credit_application a JOIN bill b USING(bill_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code<>'TEN-1205-01';"), '0')
        # An overpayment of the last bill stays open: no later bill exists (ADR0021 open item).
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,400,'CREDIT-B' FROM bill WHERE bill_number='NEXT-1';")
        self.assertEqual(self._money('NEXT-1'), '800.00/400.00/50.00/450.00/0.00/paid')
        self.assertEqual(self.sql("SELECT count(*) FROM credit_application a JOIN payment_credit c USING(payment_id) JOIN payment p USING(payment_id) WHERE p.transaction_reference='CREDIT-B';"), '0')
        self.rejected('UPDATE payment_credit SET amount=amount+1;', '55000')
        self.rejected('DELETE FROM credit_application;', '55000')
        self.rejected("SET LOCAL ROLE lintel_app; DELETE FROM payment_credit;", '42501')

    def test_FR_003_PG16_05_oldest_credit_first_and_deposit_apply_sees_consumed_credit(self):
        regular = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self._next_bill('NEXT-2', 2)
        self.sql(f"INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,5600,'OLD-A' FROM bill WHERE bill_number='{regular}';")
        self.sql(f"INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,70,'OLD-B' FROM bill WHERE bill_number='{regular}';")
        self.assertEqual(self._money(regular), '5550.00/5670.00/120.00/0/0.00/paid')
        self.sql("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Synthetic line',100 FROM bill WHERE bill_number='NEXT-2';")
        # Oldest first: OLD-A's 50 is used up before OLD-B's 70 is touched.
        self.assertEqual(self.sql("""SELECT string_agg(p.transaction_reference||'='||a.amount::text,',' ORDER BY a.application_id)
          FROM credit_application a JOIN payment p USING(payment_id);"""), 'OLD-A=50.00,OLD-B=50.00')
        self.assertEqual(self._money('NEXT-2'), '100.00/0/0/100.00/0.00/paid')
        self.sql("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:2','adjustment','Synthetic line',1000 FROM bill WHERE bill_number='NEXT-2';")
        self.assertEqual(self._money('NEXT-2'), '1100.00/0/0/120.00/980.00/partial')
        # Deposit apply reads the credit-aware remaining due (980), not billed minus payments (1100).
        self.sql("INSERT INTO deposit_settlement(tenancy_id,amount,kind) SELECT tenancy_id,4000,'deposit_hold' FROM tenancy WHERE tenancy_code='TEN-1205-01';")
        self.rejected("INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind) SELECT b.tenancy_id,b.bill_id,981,'deposit_apply' FROM bill b WHERE bill_number='NEXT-2';", '23514')
        self.sql("INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind) SELECT b.tenancy_id,b.bill_id,980,'deposit_apply' FROM bill b WHERE bill_number='NEXT-2';")
        self.assertEqual(self._money('NEXT-2'), '1100.00/0/0/120.00/0.00/paid')

    def _close(self, code='TEN-1205-01'):
        # The close route's write as the application role: the caller-selected cycle, then the status change.
        self.sql(f"""BEGIN; SET LOCAL ROLE lintel_app;
          SELECT set_config('lintel.billing_cycle_id',(SELECT cycle_id::text FROM billing_cycle WHERE cycle_code='CYC-2026-09'),true);
          UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_code='{code}' AND status='active'; COMMIT;""")

    def _deposit(self, kind, amount, bill=None):
        link = f"(SELECT bill_id FROM bill WHERE bill_number='{bill}')" if bill else 'NULL'
        status = 'settled' if kind == 'settlement' else 'open'
        self.sql(f"""SET ROLE lintel_app; INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind,status)
          SELECT tenancy_id,{link},{amount},'{kind}','{status}' FROM tenancy WHERE tenancy_code='TEN-1205-01';""")

    def _refunds(self):
        return self.sql("SELECT coalesce(string_agg(refund_code||'='||amount::text||'/'||status,',' ORDER BY refund_id),'') FROM v_credit_refund;")

    SECOND_PROPERTY = """INSERT INTO property(property_code,property_name,address_line,city) VALUES('PROP-OR2','Synthetic second property','Synthetic address','Synthetic city');
          INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-OR2' FROM property WHERE property_code='PROP-OR2';
          INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity,has_ac) SELECT unit_id,'U-OR2-BR1','BR1','bedroom',1,false FROM rental_unit WHERE unit_code='U-OR2';
          INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,'U-OR2-BR1-B1','B1' FROM room WHERE room_code='U-OR2-BR1';
          INSERT INTO tenant(tenant_code,registration_property_id,full_name) SELECT 'T-OR2',property_id,'Synthetic second tenant' FROM property WHERE property_code='PROP-OR2';
          INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) SELECT 'RATE-OR2',p.property_id,b.bed_space_id,1000 FROM property p, bed_space b WHERE p.property_code='PROP-OR2' AND b.space_code='U-OR2-BR1-B1';
          INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount) SELECT 'TEN-OR2',t.tenant_id,r.rate_id,r.bed_space_id,daterange('2026-09-01',NULL,'[)'),0 FROM tenant t, rental_rate r WHERE t.tenant_code='T-OR2' AND r.rate_code='RATE-OR2';
          INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date) SELECT property_id,'CYC-OR2','2026-09-01','2026-10-01','2026-10-01','2026-10-05' FROM property WHERE property_code='PROP-OR2';
          INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date) SELECT 'BILL-OR2',c.cycle_id,t.tenancy_id,'regular','2026-10-01','2026-10-05' FROM billing_cycle c, tenancy t WHERE c.cycle_code='CYC-OR2' AND t.tenancy_code='TEN-OR2';
          INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'rent','rent','Synthetic rent',1000 FROM bill WHERE bill_number='BILL-OR2';"""

    def _pay(self, bill, reference, receipt=None, method='cash'):
        number = 'NULL' if receipt is None else f"'{receipt}'"
        return pg.execute(f"""BEGIN; SET LOCAL ROLE lintel_app;
          INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number,payment_method)
          SELECT bill_id,1,'{reference}',{number},'{method}' FROM bill WHERE bill_number='{bill}'; COMMIT;""", self.database)

    def test_FR_003_PG16_06_payment_or_number_and_method_are_nullable_checked_columns(self):
        # ADR0029 D4/D7/D8 (migration 019): existing rows stay valid with NULL; the route's values are stored; CHECKs refuse the rest.
        self.assertEqual(self.sql("""SELECT string_agg(column_name||':'||data_type||':'||is_nullable,',' ORDER BY column_name) FROM information_schema.columns
          WHERE table_name='payment' AND column_name IN ('official_receipt_number','payment_method');"""), 'official_receipt_number:text:YES,payment_method:text:YES')
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,1,'LEGACY-NO-OR' FROM bill WHERE bill_number='BILL-TEN-1205-01';")
        self.assertEqual(self.sql("SELECT coalesce(official_receipt_number,'null')||'/'||coalesce(payment_method,'null') FROM payment WHERE transaction_reference='LEGACY-NO-OR';"), 'null/null')
        result = self._pay('BILL-TEN-1205-01', 'OR-STORED', '0001234', 'bank_transfer')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.sql("SELECT official_receipt_number||'/'||payment_method FROM payment WHERE transaction_reference='OR-STORED';"), '0001234/bank_transfer')
        for method in ('cash', 'gcash', 'maya', 'bank_transfer', 'check', 'other'):
            self.assertEqual(self._pay('BILL-TEN-1205-02', 'M-' + method, None, method).returncode, 0, method)
        for method in ('card', 'GCash', ''):
            self.rejected(f"INSERT INTO payment(bill_id,amount,transaction_reference,payment_method) SELECT bill_id,1,'BAD-M','{method}' FROM bill WHERE bill_number='BILL-TEN-1205-03';", '23514')
        for number in ('', 'or-1', '-1', 'OR 1', 'A' * 21):
            self.rejected(f"INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number) SELECT bill_id,1,'BAD-OR','{number}' FROM bill WHERE bill_number='BILL-TEN-1205-03';", '23514')
        self.assertEqual(self.sql("SELECT count(*) FROM payment WHERE transaction_reference IN ('BAD-M','BAD-OR');"), '0')

    def test_FR_003_PG16_07_or_number_is_unique_per_property_not_globally(self):
        # ADR0029 D5: the same number twice at one property is 23505 uq_payment_official_receipt_property; another property may reuse it; NULLs never clash.
        self.sql(self.SECOND_PROPERTY)
        self.assertEqual(self._pay('BILL-TEN-1205-01', 'P1-A', 'OR-0001').returncode, 0)
        clash = self._pay('BILL-TEN-1205-02', 'P1-B', 'OR-0001')
        self.assertNotEqual(clash.returncode, 0)
        self.assertIn('23505', pg.execute("""\\set VERBOSITY verbose
          BEGIN; SET LOCAL ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number,payment_method)
          SELECT bill_id,1,'P1-C','OR-0001','cash' FROM bill WHERE bill_number='BILL-TEN-1205-03'; COMMIT;""", self.database).stderr)
        self.assertIn('uq_payment_official_receipt_property', pg.execute("""\\set VERBOSITY verbose
          BEGIN; INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number,payment_method)
          SELECT bill_id,1,'P1-D','OR-0001','cash' FROM bill WHERE bill_number='BILL-TEN-1205-01'; COMMIT;""", self.database).stderr)
        self.assertEqual(self._pay('BILL-OR2', 'P2-A', 'OR-0001').returncode, 0)
        self.assertEqual(self._pay('BILL-TEN-1205-04', 'P1-E', 'OR-0002').returncode, 0)
        self.assertEqual(self._pay('BILL-TEN-1205-05', 'P1-NULL-1').returncode, 0)
        self.assertEqual(self._pay('BILL-TEN-1205-05', 'P1-NULL-2').returncode, 0)
        self.assertEqual(self.sql("SELECT string_agg(transaction_reference,',' ORDER BY payment_id) FROM payment WHERE official_receipt_number='OR-0001';"), 'P1-A,P2-A')

    def test_FR_003_PG16_08_two_concurrent_payments_with_one_or_number_commit_once(self):
        # ADR0029 D5: the advisory lock serializes the check, so two writers on different bills of one property commit one row.
        def start(text, name):
            args, env = pg.command(self.database, name)
            process = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
            process.stdin.write(text); process.stdin.close(); process.stdin = None
            return process
        insert = "INSERT INTO payment(bill_id,amount,transaction_reference,official_receipt_number,payment_method) SELECT bill_id,1,'{ref}','OR-RACE','cash' FROM bill WHERE bill_number='{bill}';"
        first = start("BEGIN; SET LOCAL ROLE lintel_app; " + insert.format(ref='RACE-A', bill='BILL-TEN-1205-01') + " SELECT pg_sleep(2); COMMIT;", 'lintel-or-a')
        deadline = time.monotonic()+5
        while time.monotonic()<deadline and self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-or-a' AND query LIKE '%pg_sleep%';") != '1':
            time.sleep(.02)
        second = start("BEGIN; SET LOCAL ROLE lintel_app; " + insert.format(ref='RACE-B', bill='BILL-TEN-1205-02') + " COMMIT;", 'lintel-or-b')
        waited = False
        while time.monotonic()<deadline:
            if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-or-b' AND wait_event_type='Lock' AND wait_event='advisory';") == '1':
                waited = True
                break
            time.sleep(.02)
        first.communicate(timeout=10); out = second.communicate(timeout=10)
        self.assertTrue(waited, 'the second writer must wait on the advisory lock')
        self.assertEqual(first.returncode, 0)
        self.assertNotEqual(second.returncode, 0)
        self.assertIn('23505', out[1])
        self.assertEqual(self.sql("SELECT string_agg(transaction_reference,',') FROM payment WHERE official_receipt_number='OR-RACE';"), 'RACE-A')

    def test_FR_006_PG16_04_billing_run_reversal_needs_a_posted_run_with_no_money_moved(self):
        # ADR0032 D5/D8 (migration 021): guard_billing_run_reversal refuses an open cycle, a caller without a
        # current staff grant and a run whose regular bills carry a payment, credit application or deposit
        # settlement; one reversal per cycle; append-only.
        admin, landlord, tenant = ('00000000-0000-4000-8000-00000000000' + n for n in '123')
        reverse = lambda code, who: f"""SET ROLE lintel_app; INSERT INTO billing_run_reversal(cycle_id,reason,reversed_by)
          SELECT cycle_id,'Synthetic wrong charge','{who}' FROM billing_cycle WHERE cycle_code='{code}';"""
        self.sql("""INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
          SELECT property_id,'CYC-REV-OPEN','2026-10-01','2026-11-01','2026-11-01','2026-11-05' FROM property WHERE property_code='PROP-001';""")
        self.rejected(reverse('CYC-REV-OPEN', admin), '23514')
        self.rejected(reverse('CYC-2026-09', tenant), '42501')
        self.rejected("INSERT INTO billing_run_reversal(cycle_id,reason,reversed_by) SELECT cycle_id,'  ','00000000-0000-4000-8000-000000000001' FROM billing_cycle WHERE cycle_code='CYC-2026-09';", '23514')
        # One payment on one regular bill of the posted run blocks the reversal.
        self.rejected("""SET ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference)
          SELECT b.bill_id,1,'REV-PAID' FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-03' AND b.kind='regular';
          """ + reverse('CYC-2026-09', admin), '23514')
        # ADR0039 also checks the marker's financial offsets at commit.
        self.sql('BEGIN; '+reverse('CYC-2026-09', landlord)+"""
          INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
          SELECT b.bill_id,'adj:1','adjustment','Billing run reversed: Synthetic wrong charge',-sum(i.amount)
          FROM bill b JOIN bill_item i USING(bill_id) WHERE b.kind='regular'
          AND (i.item_key='rent' OR i.item_key LIKE 'util:%')
          GROUP BY b.bill_id HAVING sum(i.amount)<>0; COMMIT;""")
        self.assertEqual(self.sql("SELECT r.reason||'/'||(r.reversed_by='" + landlord + "') FROM billing_run_reversal r JOIN billing_cycle c USING(cycle_id) WHERE c.cycle_code='CYC-2026-09';"), 'Synthetic wrong charge/true')
        self.rejected(reverse('CYC-2026-09', admin), '23505')
        self.rejected('UPDATE billing_run_reversal SET reason=reason;', '55000')
        self.rejected('DELETE FROM billing_run_reversal;', '55000')

    def test_FR_007_PG16_03_close_offsets_credit_oldest_first_and_refunds_the_rest_after_settlement(self):
        # ADR0022 D2/D4: an overpaid later bill leaves credit while the earlier bill is unpaid (ADR0021 D3);
        # the close offsets it against the earlier bill, and only the settlement marker turns the rest into a refund.
        regular = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self._next_bill('FINAL-X', 1, [('adj:1', 100)])
        self.sql("SET ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,6000,'OVER-FINAL' FROM bill WHERE bill_number='FINAL-X';")
        self.assertEqual(self._money('FINAL-X'), '100.00/6000.00/5900.00/0/0.00/paid')
        self.assertEqual(self._money(regular), '5550.00/0/0/0/5550.00/overdue')
        self._close()
        self.assertEqual(self._money(regular), '5550.00/0/0/5550.00/0.00/paid')
        self.assertEqual(self.sql("SELECT lintel_credit_open(payment_id)::text FROM payment_credit;"), '350.00')
        self.assertEqual(self._refunds(), '')
        # The deposit pot is separate: a full deposit refund and the settlement marker, then the credit refund.
        self._deposit('refund', 4000)
        self.assertEqual(self._refunds(), '')
        self._deposit('settlement', 0)
        self.assertEqual(self._refunds(), 'REFUND-TEN-1205-01-1=350.00/owed')
        self.assertEqual(self.sql("SELECT lintel_credit_open(payment_id)::text FROM payment_credit;"), '0.00')
        self.assertEqual(self.sql("SELECT sum(amount)::text FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND d.kind='refund';"), '4000.00')
        # A later overpayment on the settled, ended tenancy becomes a further refund at once.
        self.sql("SET ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,200,'LATE-OVER' FROM bill WHERE bill_number='FINAL-X';")
        self.assertEqual(self._refunds(), 'REFUND-TEN-1205-01-1=350.00/owed,REFUND-TEN-1205-01-2=200.00/owed')
        # Payout: staff with a reference; owed -> paid by an appended row; one payout per refund; a reference once.
        admin = '00000000-0000-4000-8000-000000000001'
        self.sql(f"""SET ROLE lintel_app; INSERT INTO credit_refund_payout(refund_id,transaction_reference,recorded_by)
          SELECT refund_id,'RF-1','{admin}' FROM credit_refund WHERE refund_code='REFUND-TEN-1205-01-1';""")
        self.assertEqual(self._refunds(), 'REFUND-TEN-1205-01-1=350.00/paid,REFUND-TEN-1205-01-2=200.00/owed')
        self.rejected(f"INSERT INTO credit_refund_payout(refund_id,transaction_reference,recorded_by) SELECT refund_id,'RF-2','{admin}' FROM credit_refund WHERE refund_code='REFUND-TEN-1205-01-1';", '23505')
        self.rejected(f"INSERT INTO credit_refund_payout(refund_id,transaction_reference,recorded_by) SELECT refund_id,'RF-1','{admin}' FROM credit_refund WHERE refund_code='REFUND-TEN-1205-01-2';", '23505')
        self.rejected("INSERT INTO credit_refund_payout(refund_id,transaction_reference,recorded_by) SELECT refund_id,'RF-3','00000000-0000-4000-8000-000000000003' FROM credit_refund WHERE refund_code='REFUND-TEN-1205-01-2';", '42501')
        self.rejected('UPDATE credit_refund SET amount=amount+1;', '55000')
        self.rejected('DELETE FROM credit_refund_part;', '55000')
        self.rejected('UPDATE credit_refund_payout SET transaction_reference=transaction_reference;', '55000')

    def test_FR_007_PG16_04_credit_before_deposit_and_refund_when_settled_before_close(self):
        # ADR0022 D3: credit reaches the final bill's damage line before the deposit apply.
        regular = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self.sql(f"SET ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,6000,'OVER-REG' FROM bill WHERE bill_number='{regular}';")
        self._close()
        final = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='final';")
        self.assertEqual(self.sql("SELECT lintel_credit_open(payment_id)::text FROM payment_credit;"), '450.00')
        self.sql(f"SET ROLE lintel_app; INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Synthetic closing line',1500 FROM bill WHERE bill_number='{final}';")
        self.assertEqual(self._money(final), '1500.00/0/0/450.00/1050.00/partial')
        self.rejected(f"INSERT INTO deposit_settlement(tenancy_id,bill_id,amount,kind) SELECT b.tenancy_id,b.bill_id,1051,'deposit_apply' FROM bill b WHERE bill_number='{final}';", '23514')
        self._deposit('deposit_apply', 1050, final)
        self._deposit('refund', 2950)
        self._deposit('settlement', 0)
        self.assertEqual(self._money(final), '1500.00/0/0/450.00/0.00/paid')
        self.assertEqual(self._refunds(), '')

    def test_FR_007_PG16_05_settlement_before_close_refunds_at_close(self):
        # ADR0022 D4, the other order: the pool is settled while the stay is active; the credit stays open
        # (ADR0021 D3) and becomes a refund only when the close finds nothing left to offset.
        regular = self.sql("SELECT bill_number FROM bill b JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='regular';")
        self._deposit('refund', 4000)
        self._deposit('settlement', 0)
        self.sql(f"SET ROLE lintel_app; INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,6000,'OVER-REG' FROM bill WHERE bill_number='{regular}';")
        self.assertEqual(self._refunds(), '')
        self._close()
        self.assertEqual(self._refunds(), 'REFUND-TEN-1205-01-1=450.00/owed')
        self.assertEqual(self.sql("SELECT count(*) FROM credit_refund r JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code<>'TEN-1205-01';"), '0')

    def test_FR_006_PG16_03_explicit_reverse_chain_on_scratch_only(self):
        pg.reverse(self.database)
        self.assertEqual(self.sql("SELECT count(*) FROM pg_tables WHERE schemaname='public';"),'0')
        with self.assertRaises(ValueError):
            pg.reverse('shared_database')

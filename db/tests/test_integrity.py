"""ADR0039 regressions on real PG16; every test uses an owned fixture clone."""
import subprocess
import time
import unittest

import test_database as fixtures

pg=fixtures.pg


class IntegrityTests(unittest.TestCase):
    setUpClass = classmethod(fixtures.DatabaseBehaviorTests.setUpClass.__func__)
    setUp = fixtures.DatabaseBehaviorTests.setUp
    tearDown = fixtures.DatabaseBehaviorTests.tearDown
    sql = fixtures.DatabaseBehaviorTests.sql
    rejected = fixtures.DatabaseBehaviorTests.rejected

    def legacy(self):
        # Reverse only the owned clone, then reconstruct the released 001-022 state.
        pg.reverse(self.database)
        for path in sorted((pg.ROOT/'db/migrations').glob('*.sql'))[:22]:self.sql(path.read_text())
        pg.seed('001_core1205',self.database)

    def test_NFR_MAIN_002_PG16_01_upgrade_refuses_unsupported_credit_without_rewriting_it(self):
        self.legacy()
        self.sql("""INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,1,'LEGACY-BAD-CREDIT' FROM bill WHERE bill_number='BILL-TEN-1205-01';
          INSERT INTO payment_credit(payment_id,tenancy_id,amount)
          SELECT p.payment_id,b.tenancy_id,9999 FROM payment p JOIN bill b USING(bill_id) WHERE p.transaction_reference='LEGACY-BAD-CREDIT';""")
        result=pg.execute((pg.ROOT/'db/migrations/023_ledger_write_boundary.sql').read_text(),self.database)
        self.assertNotEqual(result.returncode,0)
        self.assertIn('55000',result.stderr)
        self.assertEqual(self.sql('SELECT amount::text FROM payment_credit;'),'9999.00')
        self.assertEqual(self.sql("SELECT has_table_privilege('lintel_app','payment_credit','INSERT');"),'t')

    def test_NFR_MAIN_002_PG16_02_upgrade_refuses_conflicting_ancestry(self):
        self.legacy()
        self.sql(fixtures.DatabaseBehaviorTests.SECOND_PROPERTY)
        self.sql("""INSERT INTO bill(bill_number,cycle_id,tenancy_id,issue_date,due_date)
          SELECT 'BILL-LEGACY-CROSS',c.cycle_id,t.tenancy_id,'2026-10-01','2026-10-15'
          FROM billing_cycle c,tenancy t WHERE c.cycle_code='CYC-OR2' AND t.tenancy_code='TEN-1205-01';""")
        result=pg.execute((pg.ROOT/'db/migrations/024_stable_property_ancestry.sql').read_text(),self.database)
        self.assertNotEqual(result.returncode,0)
        self.assertIn('55000',result.stderr)
        self.assertEqual(self.sql("SELECT count(*) FROM bill WHERE bill_number='BILL-LEGACY-CROSS';"),'1')

    def test_FR_003_PG16_09_credit_source_is_not_an_app_writable_fact(self):
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,1,'INTEGRITY-SOURCE' FROM bill WHERE bill_number='BILL-TEN-1205-01';")
        self.rejected("""SET LOCAL ROLE lintel_app;
          UPDATE payment SET credit_forwarded_amount = 999999
          WHERE transaction_reference='INTEGRITY-SOURCE';""", '42501')
        self.assertEqual(self.sql("SELECT coalesce(credit_forwarded_amount,0)::text FROM payment WHERE transaction_reference='INTEGRITY-SOURCE';"), '0.00')

    def test_FR_003_PG16_10_credit_consumption_uses_only_internal_writers(self):
        self.sql("INSERT INTO payment(bill_id,amount,transaction_reference) SELECT bill_id,5551,'INTEGRITY-CREDIT' FROM bill WHERE bill_number='BILL-TEN-1205-01';")
        self.rejected("""SET LOCAL ROLE lintel_app;
          INSERT INTO credit_use(payment_id,bill_id,amount,use_kind)
          SELECT p.payment_id,b.bill_id,99999,'bill_apply' FROM payment p,bill b
          WHERE p.transaction_reference='INTEGRITY-CREDIT' AND b.bill_number='BILL-TEN-1205-02';""", '42501')
        self.assertEqual(self.sql("SELECT lintel_credit_open(payment_id)::text FROM payment WHERE credit_forwarded_amount > 0;"), '1.00')

    def test_FR_007_PG16_06_app_cannot_create_unfunded_refunds_or_parts(self):
        self.rejected("""SET LOCAL ROLE lintel_app;
          INSERT INTO credit_refund(refund_code,tenancy_id,amount)
          SELECT 'REFUND-UNFUNDED',tenancy_id,99999 FROM tenancy WHERE tenancy_code='TEN-1205-01';""", '42501')
        self.assertEqual(self.sql("SELECT has_table_privilege('lintel_app','credit_use','INSERT');"), 'f')

    def test_FR_008_PG16_03_ledger_writer_is_nologin_and_mutators_are_private(self):
        self.assertEqual(self.sql("SELECT rolcanlogin OR rolsuper OR rolcreaterole FROM pg_roles WHERE rolname='lintel_ledger_writer';"), 'f')
        self.assertEqual(self.sql("SELECT pg_has_role('lintel_app','lintel_ledger_writer','MEMBER');"), 'f')
        for call in ['lintel_apply_credit(1,NULL)', 'lintel_refund_credit(1)', 'lintel_settle_credit(1)']:
            self.rejected('SET LOCAL ROLE lintel_app; SELECT '+call+';', '42501')
        self.assertEqual(self.sql("""SELECT count(*) FROM pg_proc p JOIN pg_roles r ON r.oid=p.proowner
          WHERE p.proname IN ('lintel_credit_payment','lintel_credit_item','lintel_credit_close','lintel_credit_settlement')
          AND r.rolname='lintel_ledger_writer' AND p.prosecdef AND p.proconfig @> ARRAY['search_path=public, pg_temp'];"""), '4')

    def test_FR_008_PG16_04_app_cannot_attach_internal_writers_to_another_table(self):
        for name in ['lintel_credit_payment','lintel_credit_item','lintel_credit_close','lintel_credit_settlement']:
            self.rejected("SET LOCAL ROLE lintel_app; CREATE TEMP TABLE forged_ledger(dummy int); "
                          f"CREATE TRIGGER forged_writer AFTER INSERT ON forged_ledger FOR EACH ROW EXECUTE FUNCTION {name}();", '42501')

    def test_FR_008_PG16_05_internal_writers_reject_foreign_trigger_context(self):
        # A migration owner can attach a function; even an already-created
        # attachment must fail closed when it is not the canonical base table.
        for name in ['lintel_credit_payment','lintel_credit_item','lintel_credit_close','lintel_credit_settlement']:
            self.rejected("CREATE TEMP TABLE forged_ledger(dummy int); "
                          f"CREATE TRIGGER forged_writer AFTER INSERT ON forged_ledger FOR EACH ROW EXECUTE FUNCTION {name}(); "
                          "GRANT INSERT ON forged_ledger TO lintel_app; SET LOCAL ROLE lintel_app; INSERT INTO forged_ledger VALUES(1);", '42501')

    def test_FR_005_PG16_04_bill_and_cycle_share_property(self):
        self.sql("""INSERT INTO property(property_code,property_name,address_line,city) VALUES('PROP-INT','Synthetic integrity property','Synthetic','Synthetic');
          INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
          SELECT property_id,'CYC-INT','2026-10-01','2026-11-01','2026-10-01','2026-10-15' FROM property WHERE property_code='PROP-INT';""")
        self.rejected("""SET LOCAL ROLE lintel_app;
          INSERT INTO bill(bill_number,cycle_id,tenancy_id,issue_date,due_date)
          SELECT 'BILL-CROSS-PROPERTY',c.cycle_id,t.tenancy_id,'2026-10-01','2026-10-15'
          FROM billing_cycle c,tenancy t WHERE c.cycle_code='CYC-INT' AND t.tenancy_code='TEN-1205-01';""", '23514')

    def test_FR_006_PG16_05_space_and_asset_parentage_do_not_rewrite_history(self):
        self.sql("""INSERT INTO property(property_code,property_name,address_line,city) VALUES('PROP-NEW-PARENT','Synthetic new parent','Synthetic','Synthetic');
          INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,'U-NEW-PARENT' FROM property WHERE property_code='PROP-NEW-PARENT';
          INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,'ROOM-NEW-PARENT','new','bedroom',2 FROM rental_unit WHERE unit_code='U-NEW-PARENT';""")
        for statement in [
            "UPDATE rental_unit SET property_id=(SELECT property_id FROM property WHERE property_code='PROP-NEW-PARENT') WHERE unit_code='U-1205';",
            "UPDATE room SET unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-NEW-PARENT') WHERE room_code='U-1205-BR1';",
            "UPDATE bed_space SET room_id=(SELECT room_id FROM room WHERE room_code='ROOM-NEW-PARENT') WHERE space_code='U-1205-BR1-B1';",
            "UPDATE property_asset SET unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-NEW-PARENT'),room_id=NULL,bed_space_id=NULL;",
        ]:
            self.rejected('SET LOCAL ROLE lintel_app; '+statement, '55000')
        self.sql("SET ROLE lintel_app; UPDATE room SET room_label='Renamed room' WHERE room_code='U-1205-BR1';")

    def test_FR_006_PG16_06_open_cycle_property_is_stable(self):
        self.sql("""INSERT INTO property(property_code,property_name,address_line,city) VALUES('PROP-INT','Synthetic','Synthetic','Synthetic');
          INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
          SELECT property_id,'CYC-OPEN-INT','2026-10-01','2026-11-01','2026-10-01','2026-10-15' FROM property WHERE property_code='PROP-001';""")
        self.rejected("UPDATE billing_cycle SET property_id=(SELECT property_id FROM property WHERE property_code='PROP-INT') WHERE cycle_code='CYC-OPEN-INT';", '55000')

    def test_FR_006_PG16_07_reversal_marker_requires_its_per_bill_offsets_at_commit(self):
        statement="""SET LOCAL ROLE lintel_app; UPDATE billing_cycle SET status='reversed', reversal_reason='Integrity reversal', reversed_by='00000000-0000-4000-8000-000000000001', reversed_at=now() WHERE cycle_code='CYC-2026-09';"""
        result=pg.execute('BEGIN;'+statement+'COMMIT;', self.database)
        self.assertNotEqual(result.returncode,0)
        self.assertIn('23514',result.stderr)
        self.assertEqual(self.sql("SELECT count(*) FROM billing_cycle WHERE cycle_code='CYC-2026-09' AND status='reversed';"),'0')
        # A preexisting adjustment is independent of the run and stays after its reversal.
        self.sql("INSERT INTO bill_item(bill_id,item_key,kind,description,amount) SELECT bill_id,'adj:1','adjustment','Independent correction',10 FROM bill WHERE bill_number='BILL-TEN-1205-01';")
        self.sql('BEGIN;'+statement+"""
          INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
          SELECT b.bill_id,'adj:2','adjustment','Billing run reversed: Integrity reversal',-sum(i.amount)
          FROM bill b JOIN bill_item i USING(bill_id) WHERE b.kind='regular' AND (i.item_key='rent' OR i.item_key LIKE 'util:%')
          GROUP BY b.bill_id HAVING sum(i.amount)<>0; COMMIT;""")
        self.assertEqual(self.sql("SELECT billed::text FROM v_bill_paid WHERE bill_number='BILL-TEN-1205-01';"),'10.00')

    def test_FR_006_PG16_08_reversal_waits_for_inflight_payment_then_refuses(self):
        a="""BEGIN; SET LOCAL ROLE lintel_app;
          INSERT INTO payment(bill_id,amount,transaction_reference)
          SELECT bill_id,1,'PAY-BEFORE-REV' FROM bill WHERE bill_number='BILL-TEN-1205-01';
          SELECT pg_sleep(2); COMMIT;"""
        args,env=pg.command(self.database,'lintel-integrity-payment-first')
        first=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
        try:
            first.stdin.write(a);first.stdin.close()
            deadline=time.monotonic()+5
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-integrity-payment-first' AND wait_event='PgSleep';")=='1':break
                if first.poll() is not None:self.fail(first.stderr.read())
                time.sleep(.05)
            else:self.fail('The payment barrier was not observed')
            second=pg.execute("""BEGIN; SET LOCAL ROLE lintel_app;
              UPDATE billing_cycle SET status='reversed', reversal_reason='Concurrent reversal', reversed_by='00000000-0000-4000-8000-000000000001', reversed_at=now() WHERE cycle_code='CYC-2026-09';
              INSERT INTO bill_item(bill_id,item_key,kind,description,amount)
              SELECT b.bill_id,'adj:1','adjustment','Billing run reversed: Concurrent reversal',-sum(i.amount)
              FROM bill b JOIN bill_item i USING(bill_id) WHERE b.kind='regular' AND (i.item_key='rent' OR i.item_key LIKE 'util:%')
              GROUP BY b.bill_id HAVING sum(i.amount)<>0; COMMIT;""",self.database)
            first.wait(timeout=10)
            self.assertEqual(first.returncode,0,first.stderr.read())
            self.assertNotEqual(second.returncode,0)
            self.assertIn('23514',second.stderr)
            self.assertEqual(self.sql("SELECT count(*) FROM billing_cycle WHERE cycle_code='CYC-2026-09' AND status='reversed';"),'0')
        finally:
            if first.poll() is None:first.terminate();first.wait(timeout=5)
            first.stdout.close();first.stderr.close()

    def test_FR_004_PG16_06_rule_configuration_lock_blocks_changes_until_posting(self):
        # A fresh unconsumed rule and open charge using the original fixture's spaces.
        self.sql(fixtures.DatabaseBehaviorTests.SECOND_PROPERTY)
        self.sql("""INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
          SELECT property_id,'CYC-RULE-INT','2026-10-01','2026-11-01','2026-10-01','2026-10-15' FROM property WHERE property_code='PROP-OR2';
          INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type)
          SELECT 'RULE-INT','Integrity rule',property_id,unit_id,'unit','equal','other' FROM rental_unit WHERE unit_code='U-OR2';
          INSERT INTO utility_charge(charge_code,cycle_id,unit_id,scope,utility_type,description,amount)
          SELECT 'CHARGE-INT',c.cycle_id,u.unit_id,'unit','other','Integrity charge',100 FROM billing_cycle c,rental_unit u
          WHERE c.cycle_code='CYC-RULE-INT' AND u.unit_code='U-OR2';""")
        a="""BEGIN; SET LOCAL ROLE lintel_app;
          SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code='PROP-OR2'),false);
          SELECT method FROM allocation_rule WHERE rule_code='RULE-INT'; SELECT pg_sleep(2);
          INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,occupant_count)
          SELECT c.charge_id,t.tenancy_id,r.rule_id,100,1 FROM utility_charge c,tenancy t,allocation_rule r
          WHERE c.charge_code='CHARGE-INT' AND t.tenancy_code='TEN-OR2' AND r.rule_code='RULE-INT';
          UPDATE billing_cycle SET status='posted',posted_at=now() WHERE cycle_code='CYC-RULE-INT'; COMMIT;"""
        args,env=pg.command(self.database,'lintel-integrity-rule-a')
        first=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
        try:
            first.stdin.write(a); first.stdin.close()
            deadline=time.monotonic()+5
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-integrity-rule-a' AND wait_event='PgSleep';")=='1':break
                if first.poll() is not None:self.fail(first.stderr.read())
                time.sleep(.05)
            else:self.fail('The billing plan barrier was not observed')
            second=pg.execute("""BEGIN; SET LOCAL ROLE lintel_app;
              SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code='PROP-OR2'),true);
              SELECT rule_id FROM allocation_rule WHERE rule_code='RULE-INT' FOR UPDATE;
              UPDATE allocation_rule SET method='occupancy_day' WHERE rule_code='RULE-INT'; COMMIT;""",self.database)
            first.wait(timeout=10)
            self.assertEqual(first.returncode,0,first.stderr.read())
            self.assertNotEqual(second.returncode,0)
            self.assertIn('55000',second.stderr)
            self.assertEqual(self.sql("SELECT method FROM allocation_rule WHERE rule_code='RULE-INT';"),'equal')
        finally:
            if first.poll() is None:first.terminate();first.wait(timeout=5)
            first.stdout.close();first.stderr.close()

    def competing_rule_write(self, statement, expected_state='42501'):
        self.sql(fixtures.DatabaseBehaviorTests.SECOND_PROPERTY)
        self.sql("""INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
          SELECT property_id,'CYC-RULE-ENTRY','2026-10-01','2026-11-01','2026-10-01','2026-10-15' FROM property WHERE property_code='PROP-OR2';
          INSERT INTO allocation_rule(rule_code,rule_name,property_id,unit_id,scope,method,utility_type)
          SELECT 'RULE-ENTRY','Entry rule',property_id,unit_id,'unit','equal','other' FROM rental_unit WHERE unit_code='U-OR2';
          INSERT INTO utility_charge(charge_code,cycle_id,unit_id,scope,utility_type,description,amount)
          SELECT 'CHARGE-ENTRY',c.cycle_id,u.unit_id,'unit','other','Entry charge',100 FROM billing_cycle c,rental_unit u
          WHERE c.cycle_code='CYC-RULE-ENTRY' AND u.unit_code='U-OR2';""")
        args,env=pg.command(self.database,'lintel-integrity-rule-entry')
        billing=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
        try:
            billing.stdin.write("""BEGIN; SET LOCAL deadlock_timeout='10s'; SET LOCAL statement_timeout='15s'; SET LOCAL ROLE lintel_app;
              SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code='PROP-OR2'),false);
              SELECT method FROM allocation_rule WHERE rule_code='RULE-ENTRY'; SELECT pg_sleep(2);
              INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,occupant_count)
              SELECT c.charge_id,t.tenancy_id,r.rule_id,100,1 FROM utility_charge c,tenancy t,allocation_rule r
              WHERE c.charge_code='CHARGE-ENTRY' AND t.tenancy_code='TEN-OR2' AND r.rule_code='RULE-ENTRY';
              UPDATE billing_cycle SET status='posted',posted_at=now() WHERE cycle_code='CYC-RULE-ENTRY'; COMMIT;""")
            billing.stdin.close()
            deadline=time.monotonic()+5
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-integrity-rule-entry' AND wait_event='PgSleep';")=='1':break
                if billing.poll() is not None:self.fail(billing.stderr.read())
                time.sleep(.05)
            else:self.fail('The billing configuration lock barrier was not observed')
            # No caller lock: forbidden writes must fail before tuple locking;
            # an ordinary edit must wait safely, then recheck posted consumption.
            writer=pg.execute("BEGIN; SET LOCAL deadlock_timeout='3s'; SET LOCAL statement_timeout='10s'; SET LOCAL ROLE lintel_app; "+statement+" COMMIT;",self.database)
            billing.wait(timeout=20)
            self.assertEqual(billing.returncode,0,billing.stderr.read())
            self.assertNotEqual(writer.returncode,0)
            self.assertIn(expected_state,writer.stderr)
            self.assertNotIn('40P01',writer.stderr)
            self.assertEqual(self.sql("SELECT rule_code||':'||method FROM allocation_rule WHERE rule_code='RULE-ENTRY';"),'RULE-ENTRY:equal')
            self.assertEqual(self.sql("""SELECT b.status||':'||r.method||':'||a.amount::text FROM utility_allocation a
              JOIN allocation_rule r ON r.rule_id=a.allocation_rule_id JOIN utility_charge c USING(charge_id)
              JOIN billing_cycle b ON b.cycle_id=c.cycle_id WHERE c.charge_code='CHARGE-ENTRY';"""),'posted:equal:100.00')
        finally:
            if billing.poll() is None:billing.terminate();billing.wait(timeout=5)
            billing.stdout.close();billing.stderr.close()

    def test_FR_004_PG16_08_direct_rule_delete_cannot_deadlock_billing(self):
        self.competing_rule_write("DELETE FROM allocation_rule WHERE rule_code='RULE-ENTRY';")

    def test_FR_004_PG16_09_direct_rule_id_update_cannot_deadlock_billing(self):
        self.competing_rule_write("UPDATE allocation_rule SET rule_id=rule_id+10000 WHERE rule_code='RULE-ENTRY';")

    def test_FR_004_PG16_10_direct_rule_code_update_cannot_deadlock_billing(self):
        self.competing_rule_write("UPDATE allocation_rule SET rule_code='RULE-RENAMED' WHERE rule_code='RULE-ENTRY';")

    def test_FR_004_PG16_11_direct_rule_edit_waits_and_rechecks_posted_version(self):
        self.competing_rule_write("UPDATE allocation_rule SET method='occupancy_day' WHERE rule_code='RULE-ENTRY';",'55000')

    def test_FR_004_PG16_07_billing_waits_for_configuration_then_reads_new_terms(self):
        self.sql(fixtures.DatabaseBehaviorTests.SECOND_PROPERTY)
        self.sql("""INSERT INTO allocation_rule(rule_code,rule_name,property_id,scope,method,utility_type)
          SELECT 'RULE-EDIT-FIRST','Synthetic rule',property_id,'unit','equal','other' FROM property WHERE property_code='PROP-OR2';""")
        text="""BEGIN; SET LOCAL ROLE lintel_app;
          SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code='PROP-OR2'),true);
          UPDATE allocation_rule SET method='occupancy_day' WHERE rule_code='RULE-EDIT-FIRST';
          SELECT pg_sleep(2); COMMIT;"""
        args,env=pg.command(self.database,'lintel-integrity-edit-first')
        first=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
        try:
            first.stdin.write(text);first.stdin.close()
            deadline=time.monotonic()+5
            while time.monotonic()<deadline:
                if self.sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='lintel-integrity-edit-first' AND wait_event='PgSleep';")=='1':break
                if first.poll() is not None:self.fail(first.stderr.read())
                time.sleep(.05)
            else:self.fail('The edit barrier was not observed')
            second=pg.execute("""BEGIN; SET LOCAL ROLE lintel_app;
              SELECT lintel_lock_allocation_configuration((SELECT property_id FROM property WHERE property_code='PROP-OR2'),false);
              SELECT method FROM allocation_rule WHERE rule_code='RULE-EDIT-FIRST'; COMMIT;""",self.database)
            first.wait(timeout=10)
            self.assertEqual(first.returncode,0,first.stderr.read())
            self.assertEqual(second.returncode,0,second.stderr)
            self.assertIn('occupancy_day',second.stdout)
        finally:
            if first.poll() is None:first.terminate();first.wait(timeout=5)
            first.stdout.close();first.stderr.close()

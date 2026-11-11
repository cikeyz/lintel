-- ADR0039; FR-003/005/006/007/008. No table, column or public contract change.
-- DOWN: CREATE OR REPLACE FUNCTION lintel_guard_billing_run_reversal() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE c billing_cycle%ROWTYPE; BEGIN SELECT * INTO c FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE; IF NOT FOUND OR c.status<>'posted' THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 only a posted billing run is reversed'; END IF; PERFORM lintel_require_staff(NEW.reversed_by,c.property_id); IF EXISTS(SELECT 1 FROM bill b WHERE b.cycle_id=NEW.cycle_id AND b.kind='regular' AND ( EXISTS(SELECT 1 FROM payment p WHERE p.bill_id=b.bill_id) OR EXISTS(SELECT 1 FROM credit_application a WHERE a.bill_id=b.bill_id) OR EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.bill_id=b.bill_id))) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 money has moved against the billing run'; END IF; RETURN NEW; END $$;
-- DOWN: DROP TRIGGER check_reversal_offsets ON billing_run_reversal;
-- DOWN: DROP FUNCTION lintel_check_reversal_offsets();
-- DOWN: ALTER FUNCTION lintel_credit_payment() SECURITY INVOKER;
-- DOWN: ALTER FUNCTION lintel_credit_item() SECURITY INVOKER;
-- DOWN: ALTER FUNCTION lintel_credit_close() SECURITY INVOKER;
-- DOWN: ALTER FUNCTION lintel_credit_settlement() SECURITY INVOKER;
-- DOWN: ALTER FUNCTION lintel_credit_payment() OWNER TO CURRENT_USER;
-- DOWN: ALTER FUNCTION lintel_credit_item() OWNER TO CURRENT_USER;
-- DOWN: ALTER FUNCTION lintel_credit_close() OWNER TO CURRENT_USER;
-- DOWN: ALTER FUNCTION lintel_credit_settlement() OWNER TO CURRENT_USER;
-- DOWN: CREATE OR REPLACE FUNCTION lintel_credit_payment() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE tid bigint; due numeric; excess numeric; BEGIN SELECT tenancy_id INTO tid FROM bill WHERE bill_id=NEW.bill_id; PERFORM lintel_credit_lock(tid); SELECT v.balance+NEW.amount INTO due FROM v_bill_paid v WHERE v.bill_id=NEW.bill_id; excess := NEW.amount-greatest(due,0); IF excess>0 THEN INSERT INTO payment_credit(payment_id,tenancy_id,amount) VALUES(NEW.payment_id,tid,excess); PERFORM lintel_apply_credit(tid,NULL); PERFORM lintel_refund_credit(tid); END IF; RETURN NULL; END $$;
-- DOWN: CREATE OR REPLACE FUNCTION lintel_credit_item() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE tid bigint; BEGIN SELECT tenancy_id INTO tid FROM bill WHERE bill_id=NEW.bill_id; IF NEW.amount>0 AND EXISTS(SELECT 1 FROM payment_credit WHERE tenancy_id=tid) THEN PERFORM lintel_credit_lock(tid); PERFORM lintel_apply_credit(tid,NEW.bill_id); END IF; RETURN NULL; END $$;
-- DOWN: CREATE OR REPLACE FUNCTION lintel_credit_close() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN PERFORM lintel_settle_credit(NEW.tenancy_id); RETURN NULL; END $$;
-- DOWN: CREATE OR REPLACE FUNCTION lintel_credit_settlement() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN PERFORM lintel_settle_credit(NEW.tenancy_id); RETURN NULL; END $$;
-- DOWN: GRANT EXECUTE ON FUNCTION lintel_credit_payment(),lintel_credit_item(),lintel_credit_close(),lintel_credit_settlement() TO PUBLIC;
-- DOWN: GRANT EXECUTE ON FUNCTION lintel_apply_credit(bigint,bigint),lintel_refund_credit(bigint),lintel_settle_credit(bigint) TO PUBLIC;
-- DOWN: GRANT INSERT ON payment_credit,credit_application,credit_refund,credit_refund_part TO lintel_app;

BEGIN;
-- Existing invalid facts need an explicit correction plan, never a silent
-- backfill or a permission change that leaves unsupported funds in service.
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM payment_credit c JOIN payment p USING(payment_id) JOIN bill b USING(bill_id)
      WHERE c.tenancy_id<>b.tenancy_id OR c.amount>p.amount OR lintel_credit_open(c.payment_id)<0)
    OR EXISTS(SELECT 1 FROM credit_application a JOIN payment_credit c USING(payment_id) JOIN bill b USING(bill_id)
      WHERE c.tenancy_id<>b.tenancy_id)
    OR EXISTS(SELECT 1 FROM credit_refund r JOIN tenancy t USING(tenancy_id)
      WHERE t.status<>'ended' OR NOT EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.tenancy_id=t.tenancy_id AND d.kind='settlement')
        OR r.amount<>(SELECT coalesce(sum(amount),0) FROM credit_refund_part WHERE refund_id=r.refund_id))
    OR EXISTS(SELECT 1 FROM credit_refund_part x JOIN credit_refund r USING(refund_id) JOIN payment_credit c USING(payment_id)
      WHERE c.tenancy_id<>r.tenancy_id) THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-003 existing credit/refund lineage must reconcile before upgrade';
  END IF;
END $$;
-- Cluster-scoped infrastructure role, never granted to the application. The
-- existing mutators remain invoker functions callable only inside this role.
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='lintel_ledger_writer') THEN
    CREATE ROLE lintel_ledger_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
  END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='lintel_ledger_writer'
      AND (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
      OR pg_has_role('lintel_app','lintel_ledger_writer','MEMBER') THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-008 ledger writer must be isolated NOLOGIN infrastructure';
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO lintel_ledger_writer;
GRANT SELECT ON bill,payment,tenancy,deposit_settlement,payment_credit,credit_application,
  credit_refund,credit_refund_part,v_bill_paid TO lintel_ledger_writer;
GRANT INSERT ON payment_credit,credit_application,credit_refund,credit_refund_part TO lintel_ledger_writer;
GRANT USAGE,SELECT ON SEQUENCE credit_application_application_id_seq,credit_refund_refund_id_seq TO lintel_ledger_writer;
REVOKE INSERT ON payment_credit,credit_application,credit_refund,credit_refund_part FROM lintel_app;
REVOKE EXECUTE ON FUNCTION lintel_apply_credit(bigint,bigint),lintel_refund_credit(bigint),lintel_settle_credit(bigint) FROM PUBLIC,lintel_app;
GRANT EXECUTE ON FUNCTION lintel_apply_credit(bigint,bigint),lintel_refund_credit(bigint),lintel_settle_credit(bigint) TO lintel_ledger_writer;

CREATE OR REPLACE FUNCTION lintel_credit_payment() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE tid bigint; due numeric; excess numeric;
BEGIN
  IF TG_RELID<>'public.payment'::regclass THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='FR-008 internal writer requires its canonical trigger table';
  END IF;
  SELECT tenancy_id INTO tid FROM bill WHERE bill_id=NEW.bill_id;
  PERFORM lintel_credit_lock(tid);
  SELECT v.balance+NEW.amount INTO due FROM v_bill_paid v WHERE v.bill_id=NEW.bill_id;
  excess := NEW.amount-greatest(due,0);
  IF excess>0 THEN
    INSERT INTO payment_credit(payment_id,tenancy_id,amount) VALUES(NEW.payment_id,tid,excess);
    PERFORM lintel_apply_credit(tid,NULL);
    PERFORM lintel_refund_credit(tid);
  END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION lintel_credit_item() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE tid bigint;
BEGIN
  IF TG_RELID<>'public.bill_item'::regclass THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='FR-008 internal writer requires its canonical trigger table';
  END IF;
  SELECT tenancy_id INTO tid FROM bill WHERE bill_id=NEW.bill_id;
  IF NEW.amount>0 AND EXISTS(SELECT 1 FROM payment_credit WHERE tenancy_id=tid) THEN
    PERFORM lintel_credit_lock(tid);
    PERFORM lintel_apply_credit(tid,NEW.bill_id);
  END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION lintel_credit_close() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF TG_RELID<>'public.tenancy'::regclass THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='FR-008 internal writer requires its canonical trigger table';
  END IF;
  PERFORM lintel_settle_credit(NEW.tenancy_id);
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION lintel_credit_settlement() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF TG_RELID<>'public.deposit_settlement'::regclass THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='FR-008 internal writer requires its canonical trigger table';
  END IF;
  PERFORM lintel_settle_credit(NEW.tenancy_id);
  RETURN NULL;
END $$;

REVOKE EXECUTE ON FUNCTION lintel_credit_payment(),lintel_credit_item(),lintel_credit_close(),lintel_credit_settlement() FROM PUBLIC,lintel_app;
ALTER FUNCTION lintel_credit_payment() SECURITY DEFINER SET search_path=public,pg_temp;
ALTER FUNCTION lintel_credit_item() SECURITY DEFINER SET search_path=public,pg_temp;
ALTER FUNCTION lintel_credit_close() SECURITY DEFINER SET search_path=public,pg_temp;
ALTER FUNCTION lintel_credit_settlement() SECURITY DEFINER SET search_path=public,pg_temp;
ALTER FUNCTION lintel_credit_payment() OWNER TO lintel_ledger_writer;
ALTER FUNCTION lintel_credit_item() OWNER TO lintel_ledger_writer;
ALTER FUNCTION lintel_credit_close() OWNER TO lintel_ledger_writer;
ALTER FUNCTION lintel_credit_settlement() OWNER TO lintel_ledger_writer;

-- Lock run bills before the no-money check, including callers outside HTTP.
CREATE OR REPLACE FUNCTION lintel_guard_billing_run_reversal() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE c billing_cycle%ROWTYPE;
BEGIN
  SELECT * INTO c FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE;
  IF NOT FOUND OR c.status<>'posted' THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 only a posted billing run is reversed';
  END IF;
  PERFORM lintel_require_staff(NEW.reversed_by,c.property_id);
  PERFORM 1 FROM bill WHERE cycle_id=NEW.cycle_id AND kind='regular' ORDER BY bill_id FOR UPDATE;
  IF EXISTS(SELECT 1 FROM bill b WHERE b.cycle_id=NEW.cycle_id AND b.kind='regular' AND (
       EXISTS(SELECT 1 FROM payment p WHERE p.bill_id=b.bill_id)
    OR EXISTS(SELECT 1 FROM credit_application a WHERE a.bill_id=b.bill_id)
    OR EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.bill_id=b.bill_id))) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 money has moved against the billing run';
  END IF;
  RETURN NEW;
END $$;

-- The route writes the marker before its offsets. Check the existing ADR0032
-- line identity only at commit, without erasing independent adjustments.
CREATE FUNCTION lintel_check_reversal_offsets() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE b record; run_total numeric;
BEGIN
  FOR b IN SELECT bill_id FROM bill WHERE cycle_id=NEW.cycle_id AND kind='regular' ORDER BY bill_id LOOP
    SELECT coalesce(sum(amount),0) INTO run_total FROM bill_item
      WHERE bill_id=b.bill_id AND (item_key='rent' OR item_key LIKE 'util:%');
    IF run_total<>0 AND (SELECT count(*) FROM bill_item
        WHERE bill_id=b.bill_id AND kind='adjustment' AND item_key LIKE 'adj:%'
          AND amount=-run_total AND description='Billing run reversed: '||NEW.reason
          AND created_at=NEW.reversed_at)<>1 THEN
      RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 reversal requires its per-bill run offsets';
    END IF;
  END LOOP;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER check_reversal_offsets AFTER INSERT ON billing_run_reversal
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION lintel_check_reversal_offsets();
COMMIT;

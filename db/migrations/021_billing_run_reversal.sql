-- Migration 021: the reversal of a posted billing run with no money applied (ADR0032 D5, D6, D8).
-- Requirements: FR-003,FR-006; BR-BILL-10,BR-BILL-11,BR-UTIL-17; SR-07; INV-IMMUT-001.
-- DOWN: DROP TRIGGER guard_billing_run_reversal ON billing_run_reversal;
-- DOWN: DROP FUNCTION lintel_guard_billing_run_reversal();
-- DOWN: DROP TABLE billing_run_reversal;

BEGIN;
-- One row per reversed run. The reversal itself is the negating adjustment
-- line on each regular bill of the cycle (BR-BILL-10: corrections are
-- reversals or new rows); this row records that the run was reversed, why,
-- by whom and when. The cycle stays posted.
CREATE TABLE billing_run_reversal (
  cycle_id bigint NOT NULL,
  reason text NOT NULL,
  reversed_by uuid NOT NULL,
  reversed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE billing_run_reversal ADD CONSTRAINT pk_billing_run_reversal PRIMARY KEY (cycle_id);
ALTER TABLE billing_run_reversal ADD CONSTRAINT ck_billing_run_reversal_reason CHECK (length(btrim(reason)) > 0);
ALTER TABLE billing_run_reversal ADD CONSTRAINT fk_billing_run_reversal_cycle FOREIGN KEY (cycle_id) REFERENCES billing_cycle (cycle_id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE billing_run_reversal ADD CONSTRAINT fk_billing_run_reversal_reversed_by FOREIGN KEY (reversed_by) REFERENCES app_user (id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TRIGGER append_billing_run_reversals BEFORE UPDATE OR DELETE OR TRUNCATE ON billing_run_reversal FOR EACH STATEMENT EXECUTE FUNCTION lintel_append_only();

-- ADR0032 D5 and D8: only a posted cycle is reversed, only by staff with a
-- current grant on its property, and never once money has moved against a
-- regular bill of the cycle (a payment, a credit application or a deposit
-- settlement). The cycle row is locked first (BR-BILL-13 order).
CREATE FUNCTION lintel_guard_billing_run_reversal() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE c billing_cycle%ROWTYPE;
BEGIN
  SELECT * INTO c FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE;
  IF NOT FOUND OR c.status<>'posted' THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 only a posted billing run is reversed';
  END IF;
  PERFORM lintel_require_staff(NEW.reversed_by,c.property_id);
  IF EXISTS(SELECT 1 FROM bill b WHERE b.cycle_id=NEW.cycle_id AND b.kind='regular' AND (
       EXISTS(SELECT 1 FROM payment p WHERE p.bill_id=b.bill_id)
    OR EXISTS(SELECT 1 FROM credit_application a WHERE a.bill_id=b.bill_id)
    OR EXISTS(SELECT 1 FROM deposit_settlement d WHERE d.bill_id=b.bill_id))) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-006 money has moved against the billing run';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_billing_run_reversal BEFORE INSERT ON billing_run_reversal FOR EACH ROW EXECUTE FUNCTION lintel_guard_billing_run_reversal();

GRANT SELECT,INSERT ON billing_run_reversal TO lintel_app;
COMMIT;

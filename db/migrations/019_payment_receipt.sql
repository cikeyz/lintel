-- Migration 019: payment OR number and payment method (ADR0029 D4, D5, D7, D8).
-- Requirements: FR-003; BR-PAY-01,BR-PAY-02; UC-03.
-- DOWN: DROP TRIGGER guard_payment_receipt ON payment;
-- DOWN: DROP FUNCTION lintel_guard_payment_receipt();
-- DOWN: DROP INDEX ix_payment_official_receipt_number;
-- DOWN: ALTER TABLE payment DROP CONSTRAINT ck_payment_method, DROP CONSTRAINT ck_payment_official_receipt_number;
-- DOWN: ALTER TABLE payment DROP COLUMN payment_method, DROP COLUMN official_receipt_number;

BEGIN;
-- Both columns are nullable so every payment recorded before this migration,
-- and the payments the fixture seeds insert in SQL, stay valid (ADR0029 D8,
-- D10). POST /v1/payments always writes a method; the OR number is optional
-- (D3). Payment rows stay immutable (migration 004 money guards), so neither
-- value can be edited after the insert (D9).
ALTER TABLE payment ADD COLUMN official_receipt_number text;
ALTER TABLE payment ADD COLUMN payment_method text;
ALTER TABLE payment ADD CONSTRAINT ck_payment_official_receipt_number
  CHECK (official_receipt_number IS NULL OR official_receipt_number ~ '^[0-9A-Z][0-9A-Z-]{0,19}$');
ALTER TABLE payment ADD CONSTRAINT ck_payment_method
  CHECK (payment_method IS NULL OR payment_method IN ('cash','gcash','maya','bank_transfer','check','other'));
CREATE INDEX ix_payment_official_receipt_number ON payment(official_receipt_number);

-- D5: an OR number is unique among the payments of one property. The
-- property is derived through bill -> tenancy -> space (it is not copied onto
-- payment), so the rule is a trigger, not a table constraint. A transaction
-- advisory lock on (property, number) serializes two concurrent inserts of
-- one number at one property; the second sees the first after it commits.
-- The refusal is SQLSTATE 23505 named uq_payment_official_receipt_property.
CREATE FUNCTION lintel_guard_payment_receipt() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE prop bigint;
BEGIN
  IF NEW.official_receipt_number IS NULL THEN RETURN NEW; END IF;
  SELECT s.property_id INTO prop FROM bill b JOIN tenancy t ON t.tenancy_id=b.tenancy_id
    CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s WHERE b.bill_id=NEW.bill_id;
  PERFORM pg_advisory_xact_lock(hashtextextended('lintel.payment_receipt:'||prop::text||':'||NEW.official_receipt_number,0));
  IF EXISTS(SELECT 1 FROM payment p JOIN bill b ON b.bill_id=p.bill_id JOIN tenancy t ON t.tenancy_id=b.tenancy_id
      CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
      WHERE p.official_receipt_number=NEW.official_receipt_number AND s.property_id=prop) THEN
    RAISE EXCEPTION USING ERRCODE='23505', CONSTRAINT='uq_payment_official_receipt_property',
      MESSAGE='FR-003 official receipt number already recorded for this property';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_payment_receipt BEFORE INSERT ON payment FOR EACH ROW EXECUTE FUNCTION lintel_guard_payment_receipt();
COMMIT;

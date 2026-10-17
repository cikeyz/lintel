-- Migration 017: one verified charge linked to every report it charges (ADR0023 D1, D11).
-- Requirements: FR-018,FR-021; BR-DMG-07,BR-INSP-03; INV-IMMUT-001.
-- DOWN: DROP TRIGGER link_verified_report ON verified_charge;
-- DOWN: DROP FUNCTION lintel_link_verified_report();
-- DOWN: DROP TABLE verified_charge_report;
-- DOWN: DROP FUNCTION lintel_guard_verified_charge_report();

BEGIN;
-- The reports one verified charge charges, in the order staff sent them.
-- Position 1 is verified_charge.report_id (kept for migration 009 and the
-- ADR0020 D8 readers); every linked report is a verified tenant-caused report
-- of the charge's inspection and tenancy. Append-only like the charge itself.
CREATE TABLE verified_charge_report (
  verified_charge_id bigint NOT NULL,
  report_id bigint NOT NULL,
  position integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE verified_charge_report ADD CONSTRAINT pk_verified_charge_report PRIMARY KEY (verified_charge_id, report_id);
ALTER TABLE verified_charge_report ADD CONSTRAINT uq_verified_charge_report_position UNIQUE (verified_charge_id, position);
ALTER TABLE verified_charge_report ADD CONSTRAINT ck_verified_charge_report_position CHECK (position >= 1);
ALTER TABLE verified_charge_report ADD CONSTRAINT fk_verified_charge_report_charge FOREIGN KEY (verified_charge_id) REFERENCES verified_charge (verified_charge_id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE verified_charge_report ADD CONSTRAINT fk_verified_charge_report_report FOREIGN KEY (report_id) REFERENCES damage_report (report_id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX ix_verified_charge_report_report_id ON verified_charge_report(report_id);

CREATE FUNCTION lintel_guard_verified_charge_report() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v verified_charge%ROWTYPE;
BEGIN
  SELECT * INTO v FROM verified_charge WHERE verified_charge_id=NEW.verified_charge_id;
  IF NOT EXISTS(SELECT 1 FROM damage_report r WHERE r.report_id=NEW.report_id AND r.inspection_id=v.inspection_id
      AND r.tenancy_id=v.tenancy_id AND r.classification='tenant_caused' AND r.verified_by IS NOT NULL) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-018 linked report must be a verified tenant-caused report of the charged inspection';
  END IF;
  IF v.report_id IS NULL OR (NEW.position=1)<>(NEW.report_id=v.report_id) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-018 position 1 links the charge report_id';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_verified_report BEFORE INSERT ON verified_charge_report FOR EACH ROW EXECUTE FUNCTION lintel_guard_verified_charge_report();
CREATE TRIGGER append_verified_report BEFORE UPDATE OR DELETE OR TRUNCATE ON verified_charge_report FOR EACH STATEMENT EXECUTE FUNCTION lintel_append_only();

-- Existing charges keep their one report as position 1 (ADR0023 D11).
INSERT INTO verified_charge_report(verified_charge_id,report_id,position)
  SELECT verified_charge_id,report_id,1 FROM verified_charge WHERE report_id IS NOT NULL ORDER BY verified_charge_id;

-- Every new charge links its report_id as position 1, so a charge written by
-- any path (the route, a seed) reads the same through the join table.
CREATE FUNCTION lintel_link_verified_report() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  INSERT INTO verified_charge_report(verified_charge_id,report_id,position) VALUES(NEW.verified_charge_id,NEW.report_id,1);
  RETURN NULL;
END $$;
CREATE TRIGGER link_verified_report AFTER INSERT ON verified_charge FOR EACH ROW
  WHEN (NEW.report_id IS NOT NULL) EXECUTE FUNCTION lintel_link_verified_report();

GRANT SELECT,INSERT ON verified_charge_report TO lintel_app;
COMMIT;

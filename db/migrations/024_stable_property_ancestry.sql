-- ADR0039; FR-001/002/005/006/008. Stable identity, no relocation endpoint.
-- DOWN: DROP TRIGGER guard_bill_property ON bill;
-- DOWN: DROP FUNCTION lintel_guard_bill_property();
-- DOWN: DROP TRIGGER guard_stable_ancestry ON rental_unit;
-- DOWN: DROP TRIGGER guard_stable_ancestry ON room;
-- DOWN: DROP TRIGGER guard_stable_ancestry ON bed_space;
-- DOWN: DROP TRIGGER guard_stable_ancestry ON property_asset;
-- DOWN: DROP TRIGGER guard_stable_ancestry ON billing_cycle;
-- DOWN: DROP FUNCTION lintel_guard_stable_ancestry();

BEGIN;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM bill b JOIN billing_cycle c USING(cycle_id) JOIN tenancy t USING(tenancy_id)
      CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s WHERE c.property_id<>s.property_id)
    OR EXISTS(SELECT 1 FROM rental_rate r CROSS JOIN LATERAL lintel_space_context(r.unit_id,r.room_id,r.bed_space_id) s
      WHERE r.property_id<>s.property_id)
    OR EXISTS(SELECT 1 FROM property_asset a JOIN room r ON r.room_id=a.room_id WHERE a.unit_id<>r.unit_id)
    OR EXISTS(SELECT 1 FROM property_asset a JOIN bed_space b ON b.bed_space_id=a.bed_space_id WHERE a.room_id<>b.room_id) THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-006 existing property ancestry must reconcile before upgrade';
  END IF;
END $$;
CREATE FUNCTION lintel_guard_stable_ancestry() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE col text;
BEGIN
  FOREACH col IN ARRAY TG_ARGV LOOP
    IF to_jsonb(NEW)->col IS DISTINCT FROM to_jsonb(OLD)->col THEN
      RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-006 identity parentage is immutable';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_stable_ancestry BEFORE UPDATE OF property_id ON rental_unit
  FOR EACH ROW EXECUTE FUNCTION lintel_guard_stable_ancestry('property_id');
CREATE TRIGGER guard_stable_ancestry BEFORE UPDATE OF unit_id ON room
  FOR EACH ROW EXECUTE FUNCTION lintel_guard_stable_ancestry('unit_id');
CREATE TRIGGER guard_stable_ancestry BEFORE UPDATE OF room_id ON bed_space
  FOR EACH ROW EXECUTE FUNCTION lintel_guard_stable_ancestry('room_id');
CREATE TRIGGER guard_stable_ancestry BEFORE UPDATE OF unit_id,room_id,bed_space_id ON property_asset
  FOR EACH ROW EXECUTE FUNCTION lintel_guard_stable_ancestry('unit_id','room_id','bed_space_id');
CREATE TRIGGER guard_stable_ancestry BEFORE UPDATE OF property_id ON billing_cycle
  FOR EACH ROW EXECUTE FUNCTION lintel_guard_stable_ancestry('property_id');

CREATE FUNCTION lintel_guard_bill_property() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE cycle_property bigint; tenancy_property bigint;
BEGIN
  SELECT property_id INTO cycle_property FROM billing_cycle WHERE cycle_id=NEW.cycle_id;
  SELECT s.property_id INTO tenancy_property FROM tenancy t
    CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
    WHERE t.tenancy_id=NEW.tenancy_id;
  -- Missing references stay the responsibility of the existing FKs.
  IF cycle_property IS NOT NULL AND tenancy_property IS NOT NULL AND cycle_property<>tenancy_property THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-005 bill cycle and tenancy property must agree';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_bill_property BEFORE INSERT ON bill FOR EACH ROW EXECUTE FUNCTION lintel_guard_bill_property();
COMMIT;

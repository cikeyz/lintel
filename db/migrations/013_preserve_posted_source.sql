-- Migration 013: correct the posted-source guard replayed by the 012 checkpoint.
-- Requirements: FR-003,FR-004,FR-005; SR-10/17.
-- Migration 012 remains immutable after scratch application. Its reverse-header repair
-- is recorded here instead of editing that applied file. db/pg.py consumes this metadata.
-- DOWN: CREATE OR REPLACE FUNCTION lintel_guard_charge()RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE cycle billing_cycle%ROWTYPE; BEGIN IF TG_OP='DELETE' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-006 charges are retained'; END IF; SELECT * INTO cycle FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE; IF cycle.status='posted' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-004 posted charge is immutable'; END IF; IF NOT EXISTS(SELECT 1 FROM rental_unit WHERE unit_id=NEW.unit_id AND property_id=cycle.property_id) OR NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM room WHERE room_id=NEW.room_id AND unit_id=NEW.unit_id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 charge ancestry mismatch'; END IF; IF NEW.tenancy_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM tenancy t CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s WHERE t.tenancy_id=NEW.tenancy_id AND s.unit_id=NEW.unit_id AND t.stay&&daterange(cycle.period_start,cycle.period_end,'[)')) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 individual recipient mismatch'; END IF; RETURN NEW; END $$;
-- DOWN-REPAIR: 012_posted_charge_identity.sql CREATE OR REPLACE FUNCTION lintel_guard_charge()RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE cycle billing_cycle%ROWTYPE; BEGIN IF TG_OP='DELETE' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-006 charges are retained'; END IF; SELECT * INTO cycle FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE; IF cycle.status='posted' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-004 posted charge is immutable'; END IF; IF NOT EXISTS(SELECT 1 FROM rental_unit WHERE unit_id=NEW.unit_id AND property_id=cycle.property_id) OR NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM room WHERE room_id=NEW.room_id AND unit_id=NEW.unit_id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 charge ancestry mismatch'; END IF; IF NEW.tenancy_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM tenancy t CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s WHERE t.tenancy_id=NEW.tenancy_id AND s.unit_id=NEW.unit_id AND t.stay&&daterange(cycle.period_start,cycle.period_end,'[)')) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 individual recipient mismatch'; END IF; RETURN NEW; END $$;
-- DOWN-REPAIR: 012_posted_charge_identity.sql CREATE OR REPLACE FUNCTION lintel_guard_line()RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE b bill%ROWTYPE; a utility_allocation%ROWTYPE; c utility_charge%ROWTYPE; v verified_charge%ROWTYPE; BEGIN SELECT * INTO b FROM bill WHERE bill_id=NEW.bill_id; IF NEW.kind='rent' AND NEW.amount>0 AND b.kind='regular' AND EXISTS(SELECT 1 FROM billing_cycle WHERE cycle_id=b.cycle_id AND status='posted') THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-005 posted regular rent is immutable'; END IF; IF NEW.kind='utility' AND NEW.allocation_id IS NOT NULL THEN SELECT * INTO a FROM utility_allocation WHERE allocation_id=NEW.allocation_id; SELECT * INTO c FROM utility_charge WHERE charge_id=a.charge_id; IF a.tenancy_id<>b.tenancy_id OR c.cycle_id<>b.cycle_id OR a.amount<>NEW.amount THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-005 utility line ancestry/amount mismatch'; END IF; ELSIF NEW.kind='damage' AND NEW.verified_charge_id IS NOT NULL THEN SELECT * INTO v FROM verified_charge WHERE verified_charge_id=NEW.verified_charge_id; IF b.kind<>'final' OR b.tenancy_id<>v.tenancy_id OR NEW.amount<>v.amount OR NEW.item_key<>'damage:'||v.inspection_id THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-021 canonical final damage line required'; END IF; END IF; RETURN NEW; END $$;

BEGIN;
CREATE OR REPLACE FUNCTION lintel_guard_charge()RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE cycle billing_cycle%ROWTYPE;
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-006 charges are retained'; END IF;
  IF TG_OP='UPDATE' THEN
    PERFORM 1 FROM billing_cycle WHERE cycle_id IN (OLD.cycle_id,NEW.cycle_id) ORDER BY cycle_id FOR UPDATE;
    IF EXISTS(SELECT 1 FROM billing_cycle WHERE cycle_id=OLD.cycle_id AND status='posted') THEN
      RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-004 posted source charge is immutable';
    END IF;
  END IF;
  SELECT * INTO cycle FROM billing_cycle WHERE cycle_id=NEW.cycle_id FOR UPDATE;
  IF cycle.status='posted' THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-004 posted charge is immutable'; END IF;
  IF NOT EXISTS(SELECT 1 FROM rental_unit WHERE unit_id=NEW.unit_id AND property_id=cycle.property_id) OR
    NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM room WHERE room_id=NEW.room_id AND unit_id=NEW.unit_id) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 charge ancestry mismatch';
  END IF;
  IF NEW.tenancy_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM tenancy t CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
    WHERE t.tenancy_id=NEW.tenancy_id AND s.unit_id=NEW.unit_id AND t.stay&&daterange(cycle.period_start,cycle.period_end,'[)')) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-004 individual recipient mismatch';
  END IF;
  RETURN NEW;
END $$;
COMMIT;

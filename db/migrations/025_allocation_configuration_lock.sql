-- ADR0039; FR-004/005/006. App callers adopt this protocol in a dependent PR.
-- DOWN: DROP TRIGGER a_lock_allocation_configuration ON allocation_rule;
-- DOWN: DROP FUNCTION lintel_serialize_allocation_configuration();
-- DOWN: DROP FUNCTION lintel_lock_allocation_configuration(bigint,boolean);

BEGIN;
CREATE FUNCTION lintel_lock_allocation_configuration(p_property bigint,p_write boolean)
RETURNS void LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  IF p_property IS NULL OR p_write IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22004',MESSAGE='FR-004 configuration lock needs property and mode';
  END IF;
  IF p_write THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('lintel allocation configuration '||p_property::text,0));
  ELSE
    PERFORM pg_advisory_xact_lock_shared(hashtextextended('lintel allocation configuration '||p_property::text,0));
  END IF;
END $$;

CREATE FUNCTION lintel_serialize_allocation_configuration() RETURNS trigger
LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE prop bigint;
BEGIN
  IF TG_OP='UPDATE' THEN
    FOR prop IN SELECT DISTINCT x FROM unnest(ARRAY[OLD.property_id,NEW.property_id]) x ORDER BY x LOOP
      PERFORM lintel_lock_allocation_configuration(prop,true);
    END LOOP;
  ELSIF TG_OP='DELETE' THEN
    PERFORM lintel_lock_allocation_configuration(OLD.property_id,true);
  ELSE
    PERFORM lintel_lock_allocation_configuration(NEW.property_id,true);
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
-- Alphabetically before guard_rule, so its consumed-version check runs after
-- any wait and sees the posting that made the rule immutable.
CREATE TRIGGER a_lock_allocation_configuration BEFORE INSERT OR UPDATE OR DELETE ON allocation_rule
  FOR EACH ROW EXECUTE FUNCTION lintel_serialize_allocation_configuration();
COMMIT;

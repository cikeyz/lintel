-- Migration 018: paired transfer_out/transfer_in history for a tenancy transfer (ADR0025 D3, D4, D5).
-- Requirements: FR-002,FR-006; BR-OCC-10,BR-OCC-11,BR-TEN-06; UC-01; SR-10.
-- DOWN: DROP TRIGGER check_transfer_pair ON occupancy_history;
-- DOWN: DROP FUNCTION lintel_check_transfer_pair();
-- DOWN: CREATE OR REPLACE FUNCTION lintel_tenancy_effects() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ DECLARE s record; cycle billing_cycle%ROWTYPE; actor uuid; BEGIN SELECT * INTO s FROM lintel_space_context(NEW.unit_id,NEW.room_id,NEW.bed_space_id); actor:=nullif(current_setting('lintel.actor_id',true),'')::uuid; IF TG_OP='INSERT' THEN INSERT INTO occupancy_history(tenancy_id,event,space_snapshot) VALUES(NEW.tenancy_id,'assign',lintel_space_snapshot(NEW.unit_id,NEW.room_id,NEW.bed_space_id)); INSERT INTO inspection(inspection_code,tenancy_id,kind) VALUES('INSP-IN-'||NEW.tenancy_code,NEW.tenancy_id,'move_in'); ELSIF OLD.status='active' AND NEW.status='ended' THEN SELECT * INTO cycle FROM billing_cycle WHERE cycle_id=nullif(current_setting('lintel.billing_cycle_id',true),'')::bigint AND property_id=s.property_id; IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-020 close requires caller-selected in-scope cycle'; END IF; INSERT INTO occupancy_history(tenancy_id,event,space_snapshot) VALUES(NEW.tenancy_id,'move_out',lintel_space_snapshot(NEW.unit_id,NEW.room_id,NEW.bed_space_id)); INSERT INTO inspection(inspection_code,tenancy_id,kind) VALUES('INSP-OUT-'||NEW.tenancy_code,NEW.tenancy_id,'move_out'); INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date) VALUES('FINAL-'||cycle.cycle_code||'-'||NEW.tenancy_code,cycle.cycle_id,NEW.tenancy_id,'final',upper(NEW.stay),cycle.due_date) ON CONFLICT(cycle_id,tenancy_id,kind) DO NOTHING; ELSE RETURN NEW; END IF; INSERT INTO audit_log(actor_type,actor_id,action,property_id,target_type,target_id,meta) VALUES(CASE WHEN actor IS NULL THEN 'system' ELSE 'user' END,actor::text, CASE WHEN TG_OP='INSERT' THEN 'ASSIGN' ELSE 'MOVE_OUT' END,s.property_id,'tenancy',NEW.tenancy_id::text,'{}'); RETURN NEW; END $$;

BEGIN;
-- A transfer closes the old stay and inserts the new one in one transaction
-- (the close route and the assign route statements, ADR0025 D2). The
-- transfer statement names the old stay in the transaction-local setting
-- lintel.transfer_from_tenancy_id, as the close names its cycle in
-- lintel.billing_cycle_id. Ending that stay records transfer_out instead of
-- move_out; an insert made while the setting is present records transfer_in
-- instead of assign and must continue the closed stay of the same tenant.
-- Every other close and insert keeps the migration 008 behavior. The
-- inspection, final bill header and audit effects are those of 008, with the
-- audit actions TRANSFER_OUT and TRANSFER_IN for the transfer legs.
CREATE OR REPLACE FUNCTION lintel_tenancy_effects() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE s record; cycle billing_cycle%ROWTYPE; actor uuid; from_id bigint; prior tenancy%ROWTYPE; ev text; act text;
BEGIN
  SELECT * INTO s FROM lintel_space_context(NEW.unit_id,NEW.room_id,NEW.bed_space_id);
  actor:=nullif(current_setting('lintel.actor_id',true),'')::uuid;
  from_id:=nullif(current_setting('lintel.transfer_from_tenancy_id',true),'')::bigint;
  IF TG_OP='INSERT' THEN
    IF from_id IS NOT NULL THEN
      SELECT * INTO prior FROM tenancy WHERE tenancy_id=from_id;
      IF NOT FOUND OR prior.tenancy_id=NEW.tenancy_id OR prior.tenant_id<>NEW.tenant_id OR prior.status<>'ended'
        OR upper(prior.stay) IS DISTINCT FROM lower(NEW.stay) OR NOT EXISTS(SELECT 1 FROM occupancy_history h
          WHERE h.tenancy_id=from_id AND h.event='transfer_out' AND h.recorded_at=now()) THEN
        RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-002 transfer must continue the closed stay';
      END IF;
      ev:='transfer_in'; act:='TRANSFER_IN';
    ELSE
      ev:='assign'; act:='ASSIGN';
    END IF;
    INSERT INTO occupancy_history(tenancy_id,event,space_snapshot) VALUES(NEW.tenancy_id,ev,lintel_space_snapshot(NEW.unit_id,NEW.room_id,NEW.bed_space_id));
    INSERT INTO inspection(inspection_code,tenancy_id,kind) VALUES('INSP-IN-'||NEW.tenancy_code,NEW.tenancy_id,'move_in');
  ELSIF OLD.status='active' AND NEW.status='ended' THEN
    SELECT * INTO cycle FROM billing_cycle WHERE cycle_id=nullif(current_setting('lintel.billing_cycle_id',true),'')::bigint AND property_id=s.property_id;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-020 close requires caller-selected in-scope cycle'; END IF;
    IF from_id IS NOT DISTINCT FROM NEW.tenancy_id THEN ev:='transfer_out'; act:='TRANSFER_OUT'; ELSE ev:='move_out'; act:='MOVE_OUT'; END IF;
    INSERT INTO occupancy_history(tenancy_id,event,space_snapshot) VALUES(NEW.tenancy_id,ev,lintel_space_snapshot(NEW.unit_id,NEW.room_id,NEW.bed_space_id));
    INSERT INTO inspection(inspection_code,tenancy_id,kind) VALUES('INSP-OUT-'||NEW.tenancy_code,NEW.tenancy_id,'move_out');
    INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
      VALUES('FINAL-'||cycle.cycle_code||'-'||NEW.tenancy_code,cycle.cycle_id,NEW.tenancy_id,'final',upper(NEW.stay),cycle.due_date)
      ON CONFLICT(cycle_id,tenancy_id,kind) DO NOTHING;
  ELSE RETURN NEW; END IF;
  INSERT INTO audit_log(actor_type,actor_id,action,property_id,target_type,target_id,meta)
    VALUES(CASE WHEN actor IS NULL THEN 'system' ELSE 'user' END,actor::text,act,s.property_id,'tenancy',NEW.tenancy_id::text,'{}');
  RETURN NEW;
END $$;

-- BR-OCC-10/BR-TEN-06: neither leg of a transfer commits alone. Checked at
-- commit, after both statements ran: the pair shares recorded_at (the
-- transaction's now()), belongs to one tenant, and the old stay's upper bound
-- is the new stay's lower bound (ADR0025 D5; no pairing column).
CREATE FUNCTION lintel_check_transfer_pair() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE t tenancy%ROWTYPE;
BEGIN
  SELECT * INTO t FROM tenancy WHERE tenancy_id=NEW.tenancy_id;
  IF NEW.event='transfer_out' AND NOT EXISTS(SELECT 1 FROM occupancy_history h JOIN tenancy n ON n.tenancy_id=h.tenancy_id
       WHERE h.event='transfer_in' AND h.recorded_at=NEW.recorded_at AND n.tenant_id=t.tenant_id AND n.tenancy_id<>t.tenancy_id AND lower(n.stay)=upper(t.stay))
    OR NEW.event='transfer_in' AND NOT EXISTS(SELECT 1 FROM occupancy_history h JOIN tenancy o ON o.tenancy_id=h.tenancy_id
       WHERE h.event='transfer_out' AND h.recorded_at=NEW.recorded_at AND o.tenant_id=t.tenant_id AND o.tenancy_id<>t.tenancy_id AND upper(o.stay)=lower(t.stay)) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-002 transfer_out and transfer_in must commit as a pair';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER check_transfer_pair AFTER INSERT ON occupancy_history DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW WHEN (NEW.event IN ('transfer_out','transfer_in')) EXECUTE FUNCTION lintel_check_transfer_pair();
COMMIT;

-- FR-002 / Q4a: after run 2, transfer T-0002 into the repaired, free bed.
-- The original deposit stays in its old tenancy pool; this fixture does not settle it.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('lintel.seed'));
SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE old tenancy%ROWTYPE; target bigint; rate bigint; cycle bigint;
BEGIN
  IF EXISTS(SELECT 1 FROM tenancy WHERE tenancy_code='TEN-1205-02-T') THEN RETURN; END IF;
  IF NOT EXISTS(SELECT 1 FROM verified_charge v JOIN tenancy t USING(tenancy_id)
    WHERE t.tenancy_code='TEN-1205-01' AND v.state='billed') THEN RAISE EXCEPTION 'Load move-out first'; END IF;
  SELECT cycle_id INTO cycle FROM billing_cycle WHERE cycle_code='CYC-2026-09' FOR UPDATE;
  SELECT * INTO old FROM tenancy WHERE tenancy_code='TEN-1205-02';
  SELECT bed_space_id INTO target FROM bed_space WHERE space_code='U-1205-BR1-B1';
  SELECT rate_id INTO rate FROM rental_rate WHERE bed_space_id=target AND is_active;
  PERFORM 1 FROM tenant WHERE tenant_id=old.tenant_id FOR UPDATE;
  PERFORM 1 FROM rental_unit WHERE unit_code='U-1205' FOR UPDATE;
  PERFORM 1 FROM room WHERE unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-1205') ORDER BY room_id FOR UPDATE;
  PERFORM 1 FROM bed_space WHERE room_id IN(SELECT room_id FROM room WHERE unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-1205')) ORDER BY bed_space_id FOR UPDATE;
  PERFORM 1 FROM tenancy WHERE tenancy_id=old.tenancy_id FOR UPDATE;
  PERFORM set_config('lintel.billing_cycle_id',cycle::text,true);
  UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_id=old.tenancy_id;
  INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,deposit_amount)
    VALUES('TEN-1205-02-T',old.tenant_id,rate,target,daterange('2026-09-30',NULL,'[)'),0);
  INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    SELECT 'COND-IN-TEN-1205-02-T',a.asset_id,i.inspection_id,i.tenancy_id,'good','00000000-0000-4000-8000-000000000001'
    FROM inspection i JOIN tenancy t USING(tenancy_id) JOIN property_asset a ON a.bed_space_id=t.bed_space_id
    WHERE t.tenancy_code='TEN-1205-02-T' AND i.kind='move_in';
  UPDATE inspection SET status='performed',performed_at=now(),performed_by='00000000-0000-4000-8000-000000000001'
    WHERE tenancy_id=(SELECT tenancy_id FROM tenancy WHERE tenancy_code='TEN-1205-02-T') AND kind='move_in';
END $$;
COMMIT;

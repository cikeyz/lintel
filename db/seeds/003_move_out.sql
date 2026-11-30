-- Run-2 story; one atomic transition, preserving the posted regular ledger.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('lintel.seed'));
SELECT set_config('lintel.actor_id','00000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE t tenancy%ROWTYPE; cycle billing_cycle%ROWTYPE; i inspection%ROWTYPE; a property_asset%ROWTYPE;
        baseline condition_record%ROWTYPE; category bigint; report bigint;
BEGIN
  SELECT * INTO cycle FROM billing_cycle WHERE cycle_code='CYC-2026-09' FOR UPDATE;
  SELECT * INTO t FROM tenancy WHERE tenancy_code='TEN-1205-01';
  IF t.tenancy_id IS NULL OR cycle.cycle_id IS NULL THEN RAISE EXCEPTION 'Load core1205 first'; END IF;
  IF EXISTS(SELECT 1 FROM verified_charge WHERE tenancy_id=t.tenancy_id) THEN RETURN; END IF;
  PERFORM 1 FROM tenant WHERE tenant_id=t.tenant_id FOR UPDATE;
  PERFORM 1 FROM rental_unit WHERE unit_code='U-1205' FOR UPDATE;
  PERFORM 1 FROM room WHERE unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-1205') ORDER BY room_id FOR UPDATE;
  PERFORM 1 FROM bed_space WHERE room_id IN(SELECT room_id FROM room WHERE unit_id=(SELECT unit_id FROM rental_unit WHERE unit_code='U-1205')) ORDER BY bed_space_id FOR UPDATE;
  PERFORM 1 FROM tenancy WHERE tenancy_id=t.tenancy_id FOR UPDATE;
  PERFORM set_config('lintel.billing_cycle_id',cycle.cycle_id::text,true);
  UPDATE tenancy SET status='ended',stay=daterange(lower(stay),'2026-09-30','[)'),closed_at=now() WHERE tenancy_id=t.tenancy_id AND status='active';
  SELECT * INTO i FROM inspection WHERE tenancy_id=t.tenancy_id AND kind='move_out';
  SELECT * INTO a FROM property_asset WHERE bed_space_id=t.bed_space_id;
  SELECT c.* INTO baseline FROM condition_record c JOIN inspection b ON b.inspection_id=c.inspection_id
    WHERE b.tenancy_id=t.tenancy_id AND b.kind='move_in' AND c.asset_id=a.asset_id;
  INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,recorded_by)
    VALUES('COND-OUT-TEN-1205-01',a.asset_id,i.inspection_id,t.tenancy_id,'damaged','00000000-0000-4000-8000-000000000001');
  UPDATE inspection SET status='performed',performed_at=now(),performed_by='00000000-0000-4000-8000-000000000001' WHERE inspection_id=i.inspection_id;
  INSERT INTO issue_category(category_code,name) SELECT 'CAT-CABINET','cabinet' WHERE NOT EXISTS(SELECT 1 FROM issue_category WHERE category_code='CAT-CABINET');
  SELECT issue_category_id INTO category FROM issue_category WHERE category_code='CAT-CABINET';
  INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,
      description,reported_by,attachment_refs)
    VALUES('REPORT-MOVEOUT-01',a.unit_id,a.room_id,a.bed_space_id,t.tenancy_id,i.inspection_id,a.asset_id,category,baseline.condition_id,
      'Synthetic tenant-caused damage comparison','00000000-0000-4000-8000-000000000001',ARRAY['EV-00000000-0000-4000-8000-000000000001']) RETURNING report_id INTO report;
  UPDATE damage_report SET classification='tenant_caused',status='VERIFIED',verified_by='00000000-0000-4000-8000-000000000001',verified_at=now() WHERE report_id=report;
  INSERT INTO verified_charge(inspection_id,report_id,tenancy_id,amount,classification_snapshot,verified_by,verified_at,evidence_refs)
    VALUES(i.inspection_id,report,t.tenancy_id,1500,'tenant_caused','00000000-0000-4000-8000-000000000001',now(),ARRAY['EV-00000000-0000-4000-8000-000000000001']);
  PERFORM set_config('lintel.care_report_id',report::text,true);
  UPDATE room SET restriction_state='restricted',restricted_at=now(),restriction_reason='Synthetic verified issue marked unfit' WHERE room_id=a.room_id;
  UPDATE damage_report SET status='FOR_REPAIR' WHERE report_id=report;
  INSERT INTO upkeep_task(task_type,task_code,unit_id,room_id,bed_space_id,asset_id,report_id,action_description,cost,status,completed_at,recorded_by)
    VALUES('damage_repair','REP-MOVEOUT-01',a.unit_id,a.room_id,a.bed_space_id,a.asset_id,report,'Synthetic completed repair',1500,'done',now(),'00000000-0000-4000-8000-000000000001');
  UPDATE damage_report SET status='REPAIRED' WHERE report_id=report;
  UPDATE damage_report SET status='CLOSED' WHERE report_id=report;
  UPDATE room SET restriction_state='clear',restricted_at=NULL,restriction_reason=NULL WHERE room_id=a.room_id;
  INSERT INTO deposit_settlement(tenancy_id,bill_id,kind,amount)
    SELECT t.tenancy_id,bill_id,'deposit_apply',1500 FROM bill WHERE tenancy_id=t.tenancy_id AND kind='final';
  INSERT INTO deposit_settlement(tenancy_id,kind,amount,status) VALUES(t.tenancy_id,'refund',2500,'open'),(t.tenancy_id,'settlement',0,'settled');
  -- Settlement has its own immutable close marker; no duplicate payment is made.
END $$;
COMMIT;

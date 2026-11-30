-- FR-002/007/012/018/019/021/022/023: after move-out and transfer fixtures.
BEGIN READ ONLY;
WITH care_errors AS (
 SELECT v.verified_charge_id FROM verified_charge v JOIN inspection i USING(inspection_id)
 WHERE v.classification_snapshot<>'tenant_caused' OR i.status<>'performed' OR i.kind<>'move_out'
 OR v.verified_at IS NULL OR v.verified_by IS NULL OR i.tenancy_id<>v.tenancy_id
), duplicates AS (
 SELECT inspection_id::text FROM verified_charge GROUP BY inspection_id,tenancy_id HAVING count(*)>1
 UNION ALL SELECT verified_charge_id::text FROM bill_item WHERE verified_charge_id IS NOT NULL GROUP BY verified_charge_id HAVING count(*)>1
), restriction_errors AS (
 SELECT r.room_code FROM room r WHERE r.restriction_state='restricted' AND NOT EXISTS(
   SELECT 1 FROM audit_log a WHERE a.target_type='room' AND a.target_id=r.room_id::text AND a.action='RESTRICT'
   AND NOT EXISTS(SELECT 1 FROM audit_log c WHERE c.target_type='room' AND c.target_id=r.room_id::text AND c.action='CLEAR' AND c.id>a.id))
 UNION ALL SELECT b.space_code FROM bed_space b WHERE b.restriction_state='restricted' AND NOT EXISTS(
   SELECT 1 FROM audit_log a WHERE a.target_type='bed_space' AND a.target_id=b.bed_space_id::text AND a.action='RESTRICT'
   AND NOT EXISTS(SELECT 1 FROM audit_log c WHERE c.target_type='bed_space' AND c.target_id=b.bed_space_id::text AND c.action='CLEAR' AND c.id>a.id))
), orphan_counts AS (
 SELECT count(*) AS n FROM property_asset a LEFT JOIN rental_unit u USING(unit_id) WHERE u.unit_id IS NULL
 UNION ALL SELECT count(*) FROM condition_record c LEFT JOIN property_asset a USING(asset_id) LEFT JOIN inspection i USING(inspection_id)
   WHERE a.asset_id IS NULL OR c.inspection_id IS NOT NULL AND i.inspection_id IS NULL
 UNION ALL SELECT count(*) FROM inspection i LEFT JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_id IS NULL
 UNION ALL SELECT count(*) FROM damage_report d LEFT JOIN property_asset a USING(asset_id) LEFT JOIN rental_unit u ON u.unit_id=d.unit_id
   WHERE a.asset_id IS NULL OR u.unit_id IS NULL
 UNION ALL SELECT count(*) FROM upkeep_task r LEFT JOIN damage_report d USING(report_id) WHERE r.task_type = 'damage_repair' AND d.report_id IS NULL
 UNION ALL SELECT count(*) FROM verified_charge v LEFT JOIN inspection i USING(inspection_id) LEFT JOIN tenancy t ON t.tenancy_id=v.tenancy_id
   WHERE i.inspection_id IS NULL OR t.tenancy_id IS NULL
 UNION ALL SELECT count(*) FROM bill_item b LEFT JOIN verified_charge v USING(verified_charge_id) WHERE b.verified_charge_id IS NOT NULL AND v.verified_charge_id IS NULL
), pool AS (
 SELECT sum(amount) FILTER(WHERE kind='deposit_hold') AS held,sum(amount) FILTER(WHERE kind='deposit_apply') AS applied,
   sum(amount) FILTER(WHERE kind='refund') AS refunded FROM deposit_settlement d JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01'
), checks AS (
 SELECT 'Q4a: transferred T-0002 retains two stays, one open' AS probe,
   jsonb_build_object('stays',count(*),'open',count(*) FILTER(WHERE status='active' AND upper(stay) IS NULL)) AS observed,
   count(*)=2 AND count(*) FILTER(WHERE status='active' AND upper(stay) IS NULL)=1 AS ok
   FROM tenancy t JOIN tenant n USING(tenant_id) WHERE n.tenant_code='T-0002'
 UNION ALL SELECT 'Q6: one final damage item',jsonb_build_object('items',count(*),'amount',sum(i.amount)),count(*)=1 AND sum(i.amount)=1500
   FROM bill_item i JOIN bill b USING(bill_id) JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND b.kind='final' AND i.kind='damage'
 UNION ALL SELECT 'Q6: restriction audit order',to_jsonb(string_agg(action,',' ORDER BY id)),string_agg(action,',' ORDER BY id)='RESTRICT,CLEAR'
   FROM audit_log WHERE target_type='room' AND target_id=(SELECT room_id::text FROM room WHERE room_code='U-1205-BR1') AND action IN('RESTRICT','CLEAR')
 UNION ALL SELECT 'Q7: verified care integrity mismatches',to_jsonb(count(*)),count(*)=0 FROM care_errors
 UNION ALL SELECT 'Q8: duplicate inspection charges or charge items',to_jsonb(count(*)),count(*)=0 FROM duplicates
 UNION ALL SELECT 'ADR0023: charged reports are linked from position 1, contiguous, verified tenant-caused reports of the inspection',
   jsonb_build_object('unlinkedReports',(SELECT count(*) FROM verified_charge v WHERE v.report_id IS NOT NULL AND NOT EXISTS(
       SELECT 1 FROM verified_charge_report l WHERE l.verified_charge_id=v.verified_charge_id AND l.report_id=v.report_id AND l.position=1)),
     'gappedPositions',(SELECT count(*) FROM (SELECT verified_charge_id FROM verified_charge_report GROUP BY verified_charge_id HAVING max(position)<>count(*)) g),
     'foreignLinks',(SELECT count(*) FROM verified_charge_report l JOIN verified_charge v USING(verified_charge_id) JOIN damage_report r ON r.report_id=l.report_id
       WHERE r.inspection_id IS DISTINCT FROM v.inspection_id OR r.tenancy_id IS DISTINCT FROM v.tenancy_id OR r.classification<>'tenant_caused' OR r.verified_by IS NULL),
     'links',(SELECT count(*) FROM verified_charge_report)),
   NOT EXISTS(SELECT 1 FROM verified_charge v WHERE v.report_id IS NOT NULL AND NOT EXISTS(
       SELECT 1 FROM verified_charge_report l WHERE l.verified_charge_id=v.verified_charge_id AND l.report_id=v.report_id AND l.position=1))
   AND NOT EXISTS(SELECT 1 FROM verified_charge_report GROUP BY verified_charge_id HAVING max(position)<>count(*))
   AND NOT EXISTS(SELECT 1 FROM verified_charge_report l JOIN verified_charge v USING(verified_charge_id) JOIN damage_report r ON r.report_id=l.report_id
       WHERE r.inspection_id IS DISTINCT FROM v.inspection_id OR r.tenancy_id IS DISTINCT FROM v.tenancy_id OR r.classification<>'tenant_caused' OR r.verified_by IS NULL)
   AND (SELECT count(*) FROM verified_charge_report)=1
 UNION ALL SELECT 'Q9: restricted spaces without an open audited restriction',to_jsonb(count(*)),count(*)=0 FROM restriction_errors
 UNION ALL SELECT 'Q9: cleared room with retained restrict/clear history',jsonb_build_object('state',r.restriction_state,'history',
   (SELECT string_agg(event,',' ORDER BY history_id) FROM occupancy_history WHERE space_snapshot->>'roomCode'=r.room_code AND event IN('restrict','clear'))),
   r.restriction_state='clear' AND (SELECT string_agg(event,',' ORDER BY history_id) FROM occupancy_history WHERE space_snapshot->>'roomCode'=r.room_code AND event IN('restrict','clear'))='restrict,clear'
   FROM room r WHERE room_code='U-1205-BR1'
 UNION ALL SELECT 'Q11: care FK orphans',to_jsonb(sum(n)),sum(n)=0 FROM orphan_counts
 UNION ALL SELECT 'A5: deposit conservation',to_jsonb(p),held=4000 AND applied=1500 AND refunded=2500 AND held=applied+refunded FROM pool p
 UNION ALL SELECT 'A5: final balance uses credit once, zero duplicate payments',jsonb_build_object('billed',billed,'deposit_applied',deposit_applied,'paid',paid,'balance',balance),
   billed=1500 AND deposit_applied=1500 AND paid=0 AND balance=0 FROM v_bill_paid v JOIN tenancy t USING(tenancy_id) WHERE t.tenancy_code='TEN-1205-01' AND v.kind='final'
 UNION ALL SELECT 'run 2: current U-1205 occupants at 2026-10-01',to_jsonb(count(*)),count(*)=5 FROM tenancy t JOIN bed_space b USING(bed_space_id)
   JOIN room r ON r.room_id=b.room_id JOIN rental_unit u ON u.unit_id=r.unit_id WHERE u.unit_code='U-1205' AND t.status='active' AND t.stay@>'2026-10-01'::date
)
SELECT json_agg(row_to_json(c) ORDER BY probe) FROM checks c;
COMMIT;

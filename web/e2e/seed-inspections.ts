// Screenshot fixture for the staff inspection screens, on a DISPOSABLE
// database built from the four seeds (db/README.md) after seed-accounts.ts.
// The 003_move_out seed already charges INSP-OUT-TEN-1205-01. This fixture
// makes the other closed stay, TEN-1205-02, ready for a charge the way
// app/tests/verified-charge-write.test.ts builds its stays: the move-out
// inspection is performed with one condition record (no route performs an
// inspection yet), and three synthetic damage reports of that inspection are
// filed against the move-in baseline: one verified tenant-caused (chargeable),
// one verified normal wear and one still unverified (both shown, not
// chargeable). Every guard and trigger stays active. Never run against a
// shared or graded database.
// Usage: DATABASE_URL=... app/node_modules/.bin/tsx web/e2e/seed-inspections.ts
import pg from '../../app/node_modules/pg/lib/index.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');

const pool = new pg.Pool({ connectionString: url, max: 1 });
const staff = (await pool.query(`SELECT id FROM app_user WHERE email='ui.landlord@example.test'`)).rows[0]?.id as string | undefined;
if (!staff) throw new Error('Run web/e2e/seed-accounts.ts first');

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const done = await client.query(`SELECT 1 FROM inspection WHERE inspection_code='INSP-OUT-TEN-1205-02' AND status='performed'`);
  if (!done.rows.length) {
    await client.query(
      `INSERT INTO condition_record(condition_code,asset_id,inspection_id,tenancy_id,condition_state,notes,recorded_by)
       SELECT 'COND-OUT-TEN-1205-02',a.asset_id,i.inspection_id,i.tenancy_id,'damaged','Synthetic cabinet door split at the hinge',$1
       FROM inspection i, property_asset a WHERE i.inspection_code='INSP-OUT-TEN-1205-02' AND a.asset_code='ASSET-U-1205-BR1-B2'`,
      [staff],
    );
    await client.query(`UPDATE inspection SET status='performed',performed_at=now(),performed_by=$1 WHERE inspection_code='INSP-OUT-TEN-1205-02'`, [staff]);
    const reports: [string, string, string, boolean][] = [
      ['REPORT-MOVEOUT-02A', 'Synthetic cabinet door split at the hinge', 'tenant_caused', true],
      ['REPORT-MOVEOUT-02B', 'Synthetic faded finish on the cabinet top', 'normal_wear', true],
      ['REPORT-MOVEOUT-02C', 'Synthetic loose drawer handle', 'undetermined', false],
    ];
    for (const [code, description, classification, verified] of reports) {
      await client.query(
        `INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
         SELECT $1,a.unit_id,a.room_id,a.bed_space_id,i.tenancy_id,i.inspection_id,a.asset_id,
           (SELECT issue_category_id FROM issue_category WHERE category_code='CAT-CABINET'),
           (SELECT condition_id FROM condition_record WHERE condition_code='COND-IN-TEN-1205-02'),$2,$3
         FROM inspection i, property_asset a WHERE i.inspection_code='INSP-OUT-TEN-1205-02' AND a.asset_code='ASSET-U-1205-BR1-B2'`,
        [code, description, staff],
      );
      if (verified) {
        await client.query(`UPDATE damage_report SET classification=$2,status='VERIFIED',verified_by=$3,verified_at=now() WHERE report_code=$1`, [code, classification, staff]);
      }
    }
  }
  await client.query('COMMIT');
  console.log(JSON.stringify({ fixture: 'INSP-OUT-TEN-1205-02', ready: true }));
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}

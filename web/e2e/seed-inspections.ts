// Screenshot fixture for the staff inspection screens, on a DISPOSABLE
// database built from the four seeds (db/README.md) after seed-accounts.ts,
// with the API running. The 003_move_out seed already charges
// INSP-OUT-TEN-1205-01. This fixture makes the other closed stay,
// TEN-1205-02, ready for a charge:
//   1. three synthetic damage reports of its pending move-out inspection are
//      filed in SQL against the move-in baseline (no route files or verifies a
//      damage report for the critique loop): one verified tenant-caused
//      (chargeable), one verified normal wear and one still unverified (both
//      shown, not chargeable);
//   2. signed in as ui.landlord, the move-out condition of ASSET-U-1205-BR1-B2
//      is recorded through POST /v1/condition-records and the inspection is
//      performed through POST /v1/inspections/{code}/complete (ADR0024), the
//      same writes the checklist sends. Nothing sets performed_at in SQL.
// --reports-only stops after step 1, so the checklist screens can perform the
// inspection themselves and show the charge panel that follows.
// Every guard and trigger stays active. Never run against a shared or graded database.
// Usage: DATABASE_URL=... LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...]
//        app/node_modules/.bin/tsx web/e2e/seed-inspections.ts [--reports-only]
import pg from '../../app/node_modules/pg/lib/index.js';
import { signIn } from './api-session.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const reportsOnly = process.argv.includes('--reports-only');
const CODE = 'INSP-OUT-TEN-1205-02';
const ASSET = 'ASSET-U-1205-BR1-B2';
const NOTES = 'Synthetic cabinet door split at the hinge';

const pool = new pg.Pool({ connectionString: url, max: 1 });
const staff = (await pool.query(`SELECT id FROM app_user WHERE email='ui.landlord@example.test'`)).rows[0]?.id as string | undefined;
if (!staff) throw new Error('Run web/e2e/seed-accounts.ts first');

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const filed = await client.query(`SELECT 1 FROM damage_report WHERE report_code='REPORT-MOVEOUT-02A'`);
  if (!filed.rows.length) {
    const reports: [string, string, string, boolean][] = [
      ['REPORT-MOVEOUT-02A', NOTES, 'tenant_caused', true],
      ['REPORT-MOVEOUT-02B', 'Synthetic faded finish on the cabinet top', 'normal_wear', true],
      ['REPORT-MOVEOUT-02C', 'Synthetic loose drawer handle', 'undetermined', false],
    ];
    for (const [code, description, classification, verified] of reports) {
      await client.query(
        `INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,inspection_id,asset_id,issue_category_id,baseline_condition_id,description,reported_by)
         SELECT $1,a.unit_id,a.room_id,a.bed_space_id,i.tenancy_id,i.inspection_id,a.asset_id,
           (SELECT issue_category_id FROM issue_category WHERE category_code='CAT-CABINET'),
           (SELECT condition_id FROM condition_record WHERE condition_code='COND-IN-TEN-1205-02'),$2,$3
         FROM inspection i, property_asset a WHERE i.inspection_code=$4 AND a.asset_code=$5`,
        [code, description, staff, CODE, ASSET],
      );
      if (verified) {
        await client.query(`UPDATE damage_report SET classification=$2,status='VERIFIED',verified_by=$3,verified_at=now() WHERE report_code=$1`, [code, classification, staff]);
      }
    }
  }
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}

if (!reportsOnly) {
  const landlord = await signIn('ui.landlord@example.test');
  const inspection = (await landlord.get(`/v1/inspections/${CODE}`)) as { status: string; tenancyCode: string };
  if (inspection.status === 'pending') {
    const conditionCode = `COND-${CODE}-${ASSET}`;
    const listed = (await landlord.get(`/v1/condition-records?tenancyCode=${inspection.tenancyCode}&limit=100`)) as {
      items: { conditionCode: string; inspectionCode: string; assetCode: string }[];
    };
    if (!listed.items.some(r => r.inspectionCode === CODE && r.assetCode === ASSET)) {
      const recorded = await landlord.post('/v1/condition-records', { conditionCode, assetCode: ASSET, inspectionCode: CODE, conditionState: 'damaged', notes: NOTES });
      if (recorded.status !== 201) throw new Error(`POST /v1/condition-records answered ${recorded.status} ${JSON.stringify(recorded.body)}`);
    }
    const mine = ((await landlord.get(`/v1/condition-records?tenancyCode=${inspection.tenancyCode}&limit=100`)) as typeof listed).items
      .filter(r => r.inspectionCode === CODE)
      .map(r => r.conditionCode);
    const performed = await landlord.post(`/v1/inspections/${CODE}/complete`, { conditionCodes: mine });
    if (performed.status !== 200) throw new Error(`POST /v1/inspections/${CODE}/complete answered ${performed.status} ${JSON.stringify(performed.body)}`);
  }
}
console.log(JSON.stringify({ fixture: CODE, ready: true, performed: !reportsOnly }));

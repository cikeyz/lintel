// Screenshot fixture: three synthetic sign-in accounts on a DISPOSABLE
// database built from the four seeds (db/README.md). The seed accounts carry
// non-login hashes, so the critique loop adds its own, the same way the app
// suite does (app/tests/helpers.ts). Never run against a shared or graded DB.
// Usage: DATABASE_URL=... LINTEL_UI_PASSWORD=... app/node_modules/.bin/tsx web/e2e/seed-accounts.ts
import pg from '../../app/node_modules/pg/lib/index.js';
import { hashPassword } from '../../app/core/password.ts';

const url = process.env.DATABASE_URL;
const password = process.env.LINTEL_UI_PASSWORD;
if (!url || !password) throw new Error('DATABASE_URL and LINTEL_UI_PASSWORD are required');

const accounts = [
  { email: 'ui.admin@example.test', role: 'admin', tenant: null, grants: [] as string[] },
  { email: 'ui.landlord@example.test', role: 'landlord', tenant: null, grants: ['PROP-001'] },
  { email: 'ui.tenant@example.test', role: 'tenant', tenant: 'T-0003', grants: [] as string[] },
];

const pool = new pg.Pool({ connectionString: url, max: 2 });
const hash = await hashPassword(password);
for (const a of accounts) {
  const tenantId = a.tenant ? (await pool.query('SELECT tenant_id FROM tenant WHERE tenant_code=$1', [a.tenant])).rows[0].tenant_id : null;
  const row = await pool.query(
    `INSERT INTO app_user(id,email,password_hash,role,tenant_id,status) VALUES(gen_random_uuid(),$1,$2,$3,$4,'active')
     ON CONFLICT (email) DO UPDATE SET password_hash=EXCLUDED.password_hash RETURNING id`,
    [a.email, hash, a.role, tenantId],
  );
  for (const code of a.grants) {
    await pool.query(
      `INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code=$2 ON CONFLICT DO NOTHING`,
      [row.rows[0].id, code],
    );
  }
  console.log(JSON.stringify({ account: a.role, ready: true }));
}
await pool.end();

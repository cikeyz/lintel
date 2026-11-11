// Audit-only capture of SQL produced by the real app against synthetic data.
// No server starts. Session credentials stay in process and are never saved.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { createDatabase } from '../../../../app/core/db.ts';
import { createApp } from '../../../../app/core/app.ts';
import { issueSession, cookieName } from '../../../../app/core/session.ts';

const database = createDatabase(process.env.AUDIT_DATABASE_URL as string);
const config = { databaseUrl: process.env.AUDIT_DATABASE_URL as string,
  sessionSecret: randomBytes(32), ipHashSalt: randomBytes(16).toString('hex'),
  appPort: 3000, appOrigin: 'http://localhost:3000', production: false };
const session = await issueSession(database.db, config.sessionSecret, {
  userId: '00000000-0000-4000-8000-000000000001',role: 'admin',scope: {kind:'all'},
  userAgent: null,ipHash: null,rotatedFrom: null,
});
const app = createApp({config,database,clientIp:()=> '198.51.100.10'});
const bill = (await database.pool.query("SELECT bill_number FROM bill WHERE bill_number LIKE 'AUDIT-BILL-%' ORDER BY bill_id DESC LIMIT 1")).rows[0].bill_number;
const requests = [
  ['bill_detail',`/v1/bills/${bill}`],
  ['bill_page','/v1/bills?propertyCode=AUDIT-P-1&page=1&limit=25'],
  ['dashboard','/v1/dashboard/summary?propertyCode=AUDIT-P-1'],
  ['units','/v1/properties/AUDIT-P-1/units?page=1&limit=25'],
  ['tenancies','/v1/tenancies?propertyCode=AUDIT-P-1&page=1&limit=25'],
  ['audit_actor','/v1/audit-log?actorId=00000000-0000-4000-9000-000000000001&page=1&limit=25'],
];
const original = database.pool.query.bind(database.pool);
let current: any[] = [];
(database.pool as any).query = (...args: any[]) => {
  const cfg = args[0];
  const text = typeof cfg === 'string' ? cfg : cfg.text;
  const values = typeof cfg === 'string' ? args[1] : (cfg.values ?? args[1]);
  if (/^\s*SELECT/i.test(text) && !/token_hash|csrf_token_hash|password_hash|\bsessions\b/i.test(text)) {
    current.push({sql:text,values: Array.isArray(values)?values:[]});
  }
  return (original as any)(...args);
};
const captured: any[] = [];
try {
  for (const [id,path] of requests) {
    current=[];
    const start=performance.now();
    const response=await app.request(`http://localhost:3000${path}`,{
      headers: {cookie:`${cookieName(false)}=${session.token}`},
    });
    const body=await response.json() as any;
    captured.push({id,path,status:response.status,elapsed_ms:performance.now()-start,
      result_items:body.items?.length ?? null,queries:current});
    console.log(JSON.stringify({id,status:response.status,queries:current.length}));
    if(response.status!==200) throw new Error(`Audit request failed: ${id}: ${JSON.stringify(body)}`);
  }
  writeFileSync(new URL('./captured-queries.json',import.meta.url),JSON.stringify({node:process.version,requests:captured},null,2)+'\n');
} finally { await database.close(); }

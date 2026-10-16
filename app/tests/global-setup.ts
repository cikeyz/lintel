// Clone a disposable database from TEST_DATABASE_URL (migrated and seeded with
// db/cli.py per db/README.md) so the suite never writes to the template.
import pg from 'pg';

const CLONE = /^lintel_app_test_[a-z0-9_]+$/;

export default async function setup({ provide }: { provide: (key: string, value: string) => void }) {
  const source = process.env.TEST_DATABASE_URL;
  if (!source) throw new Error('Set TEST_DATABASE_URL to a migrated, core-seeded disposable PostgreSQL 16 database');
  const url = new URL(source);
  const template = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-z0-9_]+$/.test(template)) throw new Error('TEST_DATABASE_URL must name a plain database');
  const clone = `lintel_app_test_${process.pid}_${Date.now()}`;
  if (!CLONE.test(clone)) throw new Error('unexpected clone name');
  const adminUrl = new URL(source);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const version = await admin.query<{ server_version_num: string }>('SHOW server_version_num');
  if (!version.rows[0].server_version_num.startsWith('16')) throw new Error('PostgreSQL 16 is required');
  await admin.query(`CREATE DATABASE ${clone} TEMPLATE ${template}`);
  await admin.end();
  const cloneUrl = new URL(source);
  cloneUrl.pathname = `/${clone}`;
  provide('cloneUrl', cloneUrl.toString());
  return async () => {
    const drop = new pg.Client({ connectionString: adminUrl.toString() });
    await drop.connect();
    await drop.query(`DROP DATABASE IF EXISTS ${clone} WITH (FORCE)`);
    await drop.end();
  };
}

declare module 'vitest' {
  export interface ProvidedContext { cloneUrl: string }
}

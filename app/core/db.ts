// Database connection through the reviewed Drizzle mirror (db/schema.ts).
// Every pooled connection assumes the trusted lintel_app role created by
// migration 005, so the application runs under the same INSERT/SELECT-only
// audit privileges and append-only grants that the native suite exercises.
import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../db/schema.ts';

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type Executor = Db | Tx;

export interface Database {
  db: Db;
  pool: pg.Pool;
  close(): Promise<void>;
}

export const APP_DB_ROLE = 'lintel_app';

export function createDatabase(url: string, max = 10): Database {
  // The role is a startup parameter of every connection, so no query can run
  // before it applies; a login role that cannot assume it fails to connect
  // instead of running with broader privileges.
  const pool = new pg.Pool({ connectionString: url, max, application_name: 'lintel-app', options: `-c role=${APP_DB_ROLE}` });
  const db = drizzle({ client: pool, schema });
  return { db, pool, close: () => pool.end() };
}

export { schema };

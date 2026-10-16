// Node 22 worker entry point (c4-containers.md: same application build,
// internal actor). It connects as lintel_app through DATABASE_URL and runs the
// session cleanup every 5 minutes; `--once` runs a single pass and exits.
import { createDatabase } from './core/db.ts';
import { SESSION_CLEANUP, sweepSessions } from './core/session-cleanup.ts';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('[lintel-worker] configuration error: Missing required environment variables: DATABASE_URL');
  process.exit(1);
}
const database = createDatabase(url, 2);

async function pass(): Promise<void> {
  try {
    const closed = await sweepSessions(database);
    console.log(JSON.stringify({ task: 'session-cleanup', closed, at: new Date().toISOString() }));
  } catch (error) {
    // Class only: driver messages can carry SQL text.
    console.error(`[lintel-worker] session cleanup failed: ${(error as Error).name}`);
    process.exitCode = 1;
  }
}

if (process.argv.includes('--once')) {
  await pass();
  await database.close();
} else {
  await pass();
  const timer = setInterval(() => { void pass(); }, SESSION_CLEANUP.intervalMs);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      clearInterval(timer);
      void database.close().then(() => process.exit(0));
    });
  }
}

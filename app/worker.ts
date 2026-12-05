// Node 22 worker entry point (c4-containers.md: same application build,
// internal actor). It connects as lintel_app through DATABASE_URL and runs
// internal billing reminder processing and session cleanup every 5 minutes;
// `--once` runs a single pass and exits.
import { createDatabase } from './core/db.ts';
import { SESSION_CLEANUP, sweepSessions } from './core/session-cleanup.ts';
import { processReminders } from './rent/reminder-worker.ts';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('[lintel-worker] configuration error: Missing required environment variables: DATABASE_URL');
  process.exit(1);
}
const database = createDatabase(url, 2);

let activePass: Promise<void> | null = null;

async function pass(): Promise<void> {
  try {
    const reminders = await processReminders(database);
    console.log(JSON.stringify({ task: 'billing-reminders', ...reminders, at: new Date().toISOString() }));
  } catch (error) {
    // Class only: driver messages can carry SQL text.
    console.error(`[lintel-worker] reminder pass failed: ${(error as Error).name}`);
    process.exitCode = 1;
  }

  try {
    const closed = await sweepSessions(database);
    console.log(JSON.stringify({ task: 'session-cleanup', closed, at: new Date().toISOString() }));
  } catch (error) {
    // Class only: driver messages can carry SQL text.
    console.error(`[lintel-worker] session cleanup failed: ${(error as Error).name}`);
    process.exitCode = 1;
  }
}

function runPass(): Promise<void> {
  if (activePass) return activePass;
  activePass = pass().finally(() => { activePass = null; });
  return activePass;
}

if (process.argv.includes('--once')) {
  await runPass();
  await database.close();
} else {
  await runPass();
  const timer = setInterval(() => { void runPass(); }, SESSION_CLEANUP.intervalMs);
  let shuttingDown = false;
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      if (shuttingDown) return;
      shuttingDown = true;
      clearInterval(timer);
      const inflight = activePass ?? Promise.resolve();
      void inflight
        .then(() => database.close())
        .then(() => process.exit(0), () => process.exit(1));
    });
  }
}

// Node 22 entry point: load environment, connect, serve the single application.
import { serve } from '@hono/node-server';
import { createApp } from './core/app.ts';
import { ConfigError, loadConfig } from './core/config.ts';
import { createDatabase } from './core/db.ts';

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(`[lintel] configuration error: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
const database = createDatabase(config.databaseUrl);
const app = createApp({ config, database });
const server = serve({ fetch: app.fetch, port: config.appPort, hostname: '127.0.0.1' }, info => {
  console.log(`[lintel] listening on http://127.0.0.1:${info.port}`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    void database.close().then(() => process.exit(0));
  });
}

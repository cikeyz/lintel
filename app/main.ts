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
let app;
try {
  app = createApp({ config, database });
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(`[lintel] configuration error: ${error.message}`);
    await database.close();
    process.exit(1);
  }
  throw error;
}
const server = serve({ fetch: app.fetch, port: config.appPort, hostname: config.appHost ?? '127.0.0.1' }, info => {
  console.log(`[lintel] listening on http://${config.appHost ?? '127.0.0.1'}:${info.port}${config.webRoot ? ' (serving the web bundle)' : ''}`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    void database.close().then(() => process.exit(0));
  });
}

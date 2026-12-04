// Runtime configuration from the environment template (.env.example, SR-30).
// Values are validated once at start; secrets are never logged or echoed.
import { isAbsolute, resolve } from 'node:path';

export interface AppConfig {
  databaseUrl: string;
  sessionSecret: Buffer;
  ipHashSalt: string;
  appPort: number;
  appOrigin: string;
  production: boolean;
  /** Listen address (APP_HOST, ADR0026 D3). Absent means 127.0.0.1. */
  appHost?: string;
  /** Absolute directory of the built web/ bundle (APP_WEB_ROOT, ADR0026 D1). Absent means the API serves no files. */
  webRoot?: string | null;
  /** Private evidence directory (EVIDENCE_ROOT, SR-29). Absent means unconfigured. */
  evidenceRoot?: string | null;
}

export class ConfigError extends Error {}

const HEX = /^[0-9a-fA-F]+$/;

export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const missing = ['DATABASE_URL', 'SESSION_SECRET', 'IP_HASH_SALT', 'APP_ORIGIN'].filter(name => !env[name]);
  if (missing.length) throw new ConfigError(`Missing required environment variables: ${missing.join(', ')}`);
  const secret = env.SESSION_SECRET as string;
  // .env.example: 32 bytes minimum, generated with openssl rand -hex 32.
  if (!HEX.test(secret) || secret.length % 2 !== 0 || secret.length < 64) {
    throw new ConfigError('SESSION_SECRET must be at least 32 bytes of hex');
  }
  const port = Number(env.APP_PORT ?? '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new ConfigError('APP_PORT must be a TCP port');
  let origin: URL;
  try {
    origin = new URL(env.APP_ORIGIN as string);
  } catch {
    throw new ConfigError('APP_ORIGIN must be an absolute origin');
  }
  if (origin.origin !== env.APP_ORIGIN) throw new ConfigError('APP_ORIGIN must be an exact origin with no path');
  const production = env.NODE_ENV === 'production';
  if (production && origin.protocol !== 'https:') throw new ConfigError('Production APP_ORIGIN must use https');
  // ADR0026 D3: the default stays loopback; a container sets 0.0.0.0 explicitly.
  const host = env.APP_HOST || '127.0.0.1';
  if (!/^[A-Za-z0-9.:-]+$/.test(host)) throw new ConfigError('APP_HOST must be a host name or IP address');
  // ADR0026 D1: the built SPA directory, absolute so the working directory never changes what is served.
  const webRoot = env.APP_WEB_ROOT || null;
  if (webRoot !== null && !(webRoot.startsWith('/') || isAbsolute(webRoot))) throw new ConfigError('APP_WEB_ROOT must be an absolute path');
  const rawEvidence = env.EVIDENCE_ROOT?.trim() || null;
  if (rawEvidence !== null && rawEvidence.includes('\0')) throw new ConfigError('EVIDENCE_ROOT must be a valid path');
  const evidenceRoot = rawEvidence === null ? null : resolve(rawEvidence);
  return {
    databaseUrl: env.DATABASE_URL as string,
    sessionSecret: Buffer.from(secret, 'hex'),
    ipHashSalt: env.IP_HASH_SALT as string,
    appPort: port,
    appOrigin: origin.origin,
    production,
    appHost: host,
    webRoot,
    evidenceRoot,
  };
}

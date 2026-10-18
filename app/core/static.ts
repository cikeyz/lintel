// Production serving of the built web/ bundle (ADR0025 D1, D2): one origin for
// the SPA and the API (NFR-SEC-006, security-privacy.md: no CORS). Mounted
// after every /v1 route, so the API is unchanged: an unknown /v1 path stays the
// 404 NOT_FOUND problem and never falls back to the SPA.
import { existsSync, statSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { Context, Hono } from 'hono';
import { ConfigError } from './config.ts';
import type { Env } from './http.ts';
import { problems, toProblemResponse } from './problem.ts';

/** Vite writes content-hashed file names under assets/ (vite build default). */
export const HASHED_ASSET_CACHE = 'public, max-age=31536000, immutable';
/** index.html and unhashed public files are revalidated on every load. */
export const REVALIDATE_CACHE = 'no-cache';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function isApiPath(path: string): boolean {
  return path === '/v1' || path.startsWith('/v1/');
}

/** Resolve a request path inside root, or null when it would leave root or names no file. */
async function fileFor(root: string, path: string): Promise<string | null> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const candidate = resolve(root, '.' + normalize('/' + decoded));
  if (candidate !== root && !candidate.startsWith(root + sep)) return null;
  try {
    const info = await stat(candidate);
    return info.isFile() ? candidate : null;
  } catch {
    return null;
  }
}

async function sendFile(c: Context<Env>, file: string, cacheControl: string): Promise<Response> {
  const body = await readFile(file);
  const headers = new Headers({
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': String(body.byteLength),
    'Cache-Control': cacheControl,
  });
  return new Response(c.req.method === 'HEAD' ? null : new Uint8Array(body), { status: 200, headers });
}

/**
 * Serve the bundle at root: an existing file as itself, any other GET or HEAD
 * outside /v1 and outside assets/ as index.html (client-side routes such as
 * /bills/BILL-1 deep links), and a missing hashed asset as 404 so a stale
 * script reference never receives HTML.
 */
export function mountWebApp(app: Hono<Env>, webRoot: string): void {
  const root = resolve(webRoot);
  const index = join(root, 'index.html');
  if (!existsSync(index) || !statSync(index).isFile()) {
    throw new ConfigError('APP_WEB_ROOT must contain the built index.html (npm --prefix web run build)');
  }
  app.on(['GET', 'HEAD'], '*', async c => {
    const path = c.req.path;
    if (isApiPath(path)) return toProblemResponse(c, problems.notFound());
    const file = path === '/' ? null : await fileFor(root, path);
    if (file) {
      const hashed = path.startsWith('/assets/');
      return sendFile(c, file, hashed ? HASHED_ASSET_CACHE : REVALIDATE_CACHE);
    }
    if (path.startsWith('/assets/')) return toProblemResponse(c, problems.notFound());
    return sendFile(c, index, REVALIDATE_CACHE);
  });
}

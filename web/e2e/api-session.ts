// Screenshot fixture helper: one signed-in session on the running API, for
// fixtures that write through the routes (cookie, Origin, X-CSRF-Token and a
// fresh Idempotency-Key per write, as the SPA sends them; wire-rules.md).
// LINTEL_API_URL (default http://127.0.0.1:3480) and APP_ORIGIN (the API's
// configured origin) locate the server; LINTEL_UI_PASSWORD is the
// seed-accounts.ts password. Never point it at a shared or graded database.
import { randomUUID } from 'node:crypto';

const api = process.env.LINTEL_API_URL ?? 'http://127.0.0.1:3480';
const origin = process.env.APP_ORIGIN ?? 'http://127.0.0.1:4480';

export interface Session {
  get(path: string): Promise<unknown>;
  post(path: string, body: unknown): Promise<{ status: number; body: unknown }>;
}

export async function signIn(email: string): Promise<Session> {
  const password = process.env.LINTEL_UI_PASSWORD;
  if (!password) throw new Error('LINTEL_UI_PASSWORD is required');
  let cookie = '';
  const keep = (res: Response) => {
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) cookie = c.split(';')[0];
  };
  const login = await fetch(`${api}/v1/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ email, password }),
  });
  if (login.status !== 200) throw new Error(`sign-in as ${email} answered ${login.status}`);
  keep(login);
  let csrf = '';
  const get = async (path: string) => {
    const res = await fetch(`${api}${path}`, { headers: { Cookie: cookie, Origin: origin } });
    keep(res);
    if (res.status !== 200) throw new Error(`GET ${path} answered ${res.status}`);
    return res.json();
  };
  const me = (await get('/v1/auth/me')) as { csrfToken: string };
  csrf = me.csrfToken;
  const post = async (path: string, body: unknown) => {
    const res = await fetch(`${api}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: origin, 'X-CSRF-Token': csrf, 'Idempotency-Key': randomUUID() },
      body: JSON.stringify(body),
    });
    keep(res);
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    // A rotated session carries a new CSRF token; re-read it once the cookie changed.
    if (res.headers.getSetCookie?.().length) csrf = ((await get('/v1/auth/me')) as { csrfToken: string }).csrfToken;
    return { status: res.status, body: parsed };
  };
  return { get, post };
}

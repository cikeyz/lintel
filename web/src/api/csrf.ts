// The CSRF re-read shared by every write (wire-rules.md; BR-AUTH-12): a 403
// CSRF_TOKEN means the session rotated and the token in memory is the old
// one, so GET /v1/auth/me is read once for the new token and the same request
// is sent again with the same Idempotency-Key. No other refusal is retried.
import { ApiProblem, api } from './client';
import { useSession } from '../session/session';

/** Send a write; on a 403 CSRF_TOKEN re-read the session's CSRF token once and send it again (same Idempotency-Key). */
export async function withCsrfRetry<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof ApiProblem) || error.code !== 'CSRF_TOKEN') throw error;
    const me = await api.get('/v1/auth/me', 'Me');
    useSession.getState().signedIn(me);
    return send();
  }
}

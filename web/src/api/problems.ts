// Human copy for API problem codes (docs/04-ui/design-language.md, Copy).
// The server detail is shown under the copy so the reason is never hidden
// (NFR-USE-002).
import type { ApiProblem } from './client';

const COPY: Record<ApiProblem['code'], string> = {
  INVALID_INPUT: 'Some fields need attention. Check the marked fields and try again.',
  INVALID_CREDENTIALS: 'That email and password do not match an active account. Check both and sign in again.',
  SESSION_INVALID: 'Your session ended. Sign in again to continue.',
  FORBIDDEN: 'Your account cannot do this. Ask an administrator if you need access.',
  FORBIDDEN_ROLE: 'Your account cannot do this. Ask an administrator if you need access.',
  CSRF_ORIGIN: 'The page lost its security token. Reload the page and repeat the action.',
  CSRF_TOKEN: 'The page lost its security token. Reload the page and repeat the action.',
  NOT_FOUND: 'Nothing with that code is in your properties. Check the code or go back to the list.',
  CAPACITY_EXCEEDED: 'The room is full for those dates. Pick another place or other dates.',
  OVERLAP_REJECTED: 'Those dates overlap another stay on the same place. Change the dates or the place.',
  SPACE_RESTRICTED: 'That place is restricted. Clear the restriction first or pick another place.',
  ALREADY_ENDED: 'This stay has already ended.',
  ALREADY_PAID: 'The amount is more than what is still due on the final bill. Lower the amount.',
  LAST_ADMIN: 'This is the last active administrator. Add another administrator first.',
  DUPLICATE_RESOURCE: 'That code or reference is already used. Choose a different one.',
  UNPROCESSABLE: 'The server refused this change under a business rule.',
  KEY_REUSE: 'This form was already sent with different values. Reload the page and enter it again.',
  RATE_LIMITED: 'Too many requests in a short time. Wait a moment, then repeat the action.',
  ACCOUNT_LOCKED: 'Too many failed sign-ins. Wait, then try again.',
  INTERNAL: 'The server hit an error. Try again; if it repeats, tell the administrator.',
  NETWORK: 'The Lintel server could not be reached. Check the connection and try again.',
  CONTRACT: 'The server sent data this page does not understand. Tell the administrator.',
};

export function problemCopy(problem: ApiProblem): string {
  return COPY[problem.code];
}

/** Field errors keyed by the contract body path (details[].path). */
export function fieldErrors(problem: ApiProblem | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const item of problem?.details ?? []) out[item.path] = item.message;
  return out;
}

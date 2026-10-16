// RFC 9457 problem documents (contracts/wire-rules.md, NFR-API-002).
// Every failure leaves through toProblemResponse; no SQL text, stack trace,
// private object field or request identifier is echoed.
import type { Context } from 'hono';

export type ProblemCode =
  | 'INVALID_INPUT' | 'INVALID_CREDENTIALS' | 'SESSION_INVALID' | 'FORBIDDEN' | 'FORBIDDEN_ROLE'
  | 'CSRF_ORIGIN' | 'CSRF_TOKEN' | 'NOT_FOUND' | 'CAPACITY_EXCEEDED' | 'OVERLAP_REJECTED'
  | 'SPACE_RESTRICTED' | 'ALREADY_ENDED' | 'ALREADY_PAID' | 'LAST_ADMIN' | 'DUPLICATE_RESOURCE' | 'UNPROCESSABLE'
  | 'KEY_REUSE' | 'RATE_LIMITED' | 'ACCOUNT_LOCKED' | 'INTERNAL';

export interface FieldError { path: string; message: string }

const TITLES: Record<number, string> = {
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict',
  422: 'Unprocessable Content', 429: 'Too Many Requests', 500: 'Internal Server Error', 503: 'Service Unavailable',
};

export class HttpProblem extends Error {
  constructor(
    readonly status: number,
    readonly code: ProblemCode,
    readonly detail: string,
    readonly options: { retryable?: boolean; rule?: string; details?: FieldError[]; headers?: Record<string, string> } = {},
  ) {
    super(detail);
    if (status === 422 && !options.rule) throw new Error('A 422 problem requires the violated rule');
  }
}

export const problems = {
  invalidInput: (detail: string, details?: FieldError[]) => new HttpProblem(400, 'INVALID_INPUT', detail, { details }),
  sessionInvalid: () => new HttpProblem(401, 'SESSION_INVALID', 'The session is missing, expired or revoked.'),
  invalidCredentials: () => new HttpProblem(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.'),
  forbiddenRole: () => new HttpProblem(403, 'FORBIDDEN_ROLE', 'This role cannot perform the operation.'),
  csrfOrigin: () => new HttpProblem(403, 'CSRF_ORIGIN', 'The request origin is not the application origin.'),
  csrfToken: () => new HttpProblem(403, 'CSRF_TOKEN', 'The CSRF token is missing or does not match the session.'),
  notFound: () => new HttpProblem(404, 'NOT_FOUND', 'The resource does not exist.'),
  /** 409 DUPLICATE_RESOURCE (contract 1.1.0): names the clashing field only, never the existing row's values. */
  duplicate: (field: string, detail: string) => new HttpProblem(409, 'DUPLICATE_RESOURCE', detail, { details: [{ path: field, message: 'Already exists' }] }),
  keyReuse: () => new HttpProblem(422, 'KEY_REUSE', 'The Idempotency-Key was already used with a different request.', { rule: 'FR-024' }),
  rateLimited: (retryAfterSeconds: number) => new HttpProblem(429, 'RATE_LIMITED', 'Too many requests; retry later.',
    { retryable: true, headers: { 'Retry-After': String(retryAfterSeconds) } }),
  accountLocked: (retryAfterSeconds: number) => new HttpProblem(429, 'ACCOUNT_LOCKED', 'The account is temporarily locked; retry later.',
    { retryable: true, headers: { 'Retry-After': String(retryAfterSeconds) } }),
  internal: () => new HttpProblem(500, 'INTERNAL', 'The server could not complete the request.', { retryable: true }),
  unavailable: () => new HttpProblem(503, 'INTERNAL', 'A required dependency is unavailable.', { retryable: true }),
};

export function problemBody(problem: HttpProblem, instance: string) {
  return {
    type: 'about:blank',
    title: TITLES[problem.status] ?? 'Error',
    status: problem.status,
    detail: problem.detail,
    instance,
    code: problem.code,
    retryable: problem.options.retryable ?? false,
    ...(problem.options.rule ? { rule: problem.options.rule } : {}),
    ...(problem.options.details?.length ? { details: problem.options.details } : {}),
  };
}

export function toProblemResponse(c: Context, problem: HttpProblem): Response {
  const headers = new Headers({ 'Content-Type': 'application/problem+json' });
  for (const [name, value] of Object.entries(problem.options.headers ?? {})) headers.set(name, value);
  return new Response(JSON.stringify(problemBody(problem, c.req.path)), { status: problem.status, headers });
}

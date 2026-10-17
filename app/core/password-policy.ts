// Password policy (BR-AUTH-07, NFR-SEC-001; CK ruling 2026-10-17, contract
// 1.1.0 wire-rules.md). 12 to 128 characters with any characters, no
// composition or expiry rule, not equal to the account email, and not in the
// bundled SecLists top-10,000 common password list (data/SECLISTS-LICENSE.md).
// A breach is 400 INVALID_INPUT with the password field in details[].path and
// the policy reason in details[].message. No password value is echoed or logged.
import { readFileSync } from 'node:fs';
import { problems, type HttpProblem } from './problem.ts';

export const PASSWORD_POLICY = Object.freeze({ minLength: 12, maxLength: 128 });

const LIST_FILE = new URL('./data/seclists-10k-most-common.txt', import.meta.url);

/**
 * The bundled list, one entry per line, loaded once. Entries are stored with
 * letter case folded (ADR0020 D10: the common-password comparison folds case).
 */
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set(
  readFileSync(LIST_FILE, 'utf8').split('\n').filter(line => line.length > 0).map(line => line.toLowerCase()),
);

export const POLICY_REASONS = Object.freeze({
  length: `Password must be ${PASSWORD_POLICY.minLength} to ${PASSWORD_POLICY.maxLength} characters.`,
  email: 'Password must not be the account email.',
  common: 'Password is in the list of common passwords.',
});

/**
 * Return the policy problem for a candidate password, or null when it passes.
 * The email comparison ignores case because app_user.email is citext; the list
 * comparison folds letter case (ADR0020 D10).
 */
export function passwordPolicyProblem(password: string, email: string, field: string): HttpProblem | null {
  let reason: string | null = null;
  if (password.length < PASSWORD_POLICY.minLength || password.length > PASSWORD_POLICY.maxLength) reason = POLICY_REASONS.length;
  else if (password.toLowerCase() === email.toLowerCase()) reason = POLICY_REASONS.email;
  else if (COMMON_PASSWORDS.has(password.toLowerCase())) reason = POLICY_REASONS.common;
  return reason === null ? null : problems.invalidInput('The password does not meet the password policy.', [{ path: field, message: reason }]);
}

export function assertPasswordPolicy(password: string, email: string, field: string): void {
  const problem = passwordPolicyProblem(password, email, field);
  if (problem) throw problem;
}

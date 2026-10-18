// @vitest-environment jsdom
// Password change for the signed-in user (FR-008; BR-AUTH-07/08/09; ADR0020
// D10): PATCH /v1/auth/me with the current and the new password. The page
// refuses what it can check itself (length, the email, the same password, a
// mismatched repeat) without sending; the SecLists common-list check is the
// server's, answered 400 INVALID_INPUT on newPassword and shown as plain
// copy. On success the session was replaced, so the page re-reads
// GET /v1/auth/me for the new CSRF token.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '../src/api/client';
import { PasswordChange, policyCopy } from '../src/components/PasswordChange';
import { useSession } from '../src/session/session';
import { T, json, problem, renderRoute, signInAs, stubFetch } from './helpers-ui';

const CURRENT = 'current-pass-phrase';
const NEXT = 'a fresh pass phrase';

function fill(current: string, next: string, again = next) {
  fireEvent.change(screen.getByLabelText('Current password'), { target: { value: current } });
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: next } });
  fireEvent.change(screen.getByLabelText('New password again'), { target: { value: again } });
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

beforeEach(() => {
  signInAs('tenant', 'tenant@example.test');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

describe('TC-FR-008-WEB-02 password change refusals', () => {
  it('refuses a short, email-equal, unchanged or mismatched password in the page without sending', async () => {
    const calls = stubFetch(() => json(500, {}));
    renderRoute('/account', '/account', <PasswordChange />);
    fill(CURRENT, 'short');
    expect(await screen.findByText('Use 12 to 128 characters. This one has 5.')).toBeTruthy();
    fill(CURRENT, 'TENANT@example.test');
    expect(await screen.findByText('Use something other than your email address.')).toBeTruthy();
    fill(CURRENT, CURRENT);
    expect(await screen.findByText(/same as the current one/)).toBeTruthy();
    fill(CURRENT, NEXT, `${NEXT}x`);
    expect(await screen.findByText(/two new passwords do not match/)).toBeTruthy();
    expect(calls).toEqual([]);
  });

  it('maps the server policy reasons to plain copy on the new password field', async () => {
    expect(policyCopy('Password is in the list of common passwords.')).toMatch(/10,000 most common passwords/);
    expect(policyCopy('Password must be 12 to 128 characters.')).toBe('Use 12 to 128 characters.');
    expect(policyCopy('Something new from the server.')).toBe('Something new from the server.');
    const calls = stubFetch(() =>
      problem(400, 'INVALID_INPUT', 'The password does not meet the password policy.', [{ path: 'newPassword', message: 'Password is in the list of common passwords.' }]),
    );
    renderRoute('/account', '/account', <PasswordChange />);
    fill(CURRENT, 'unbelievable');
    expect(await screen.findByText(/10,000 most common passwords/)).toBeTruthy();
    expect(screen.getByText('Server reason: The password does not meet the password policy.')).toBeTruthy();
    expect(screen.getByLabelText('New password').getAttribute('aria-invalid')).toBe('true');
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toBe('/v1/auth/me');
    expect(calls[0].body).toEqual({ currentPassword: CURRENT, newPassword: 'unbelievable' });
    expect(calls[0].headers['X-CSRF-Token']).toBe('csrf-test-token');
  });

  it('TC-FR-008-WEB-03 puts a wrong current password on its field and a lockout in a notice with the wait', async () => {
    let n = 0;
    stubFetch(() => (++n === 1 ? problem(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.') : json(429, { type: 'about:blank', title: 'Locked', status: 429, detail: 'Account locked.', instance: '/v1/auth/me', code: 'ACCOUNT_LOCKED', retryable: true }, { 'Retry-After': '600' })));
    renderRoute('/account', '/account', <PasswordChange />);
    fill('wrong-current-one', NEXT);
    expect(await screen.findByText(/current password is not right/)).toBeTruthy();
    fill('wrong-current-one', NEXT);
    expect(await screen.findByText('Too many wrong current passwords. The account is locked for 10 minutes.')).toBeTruthy();
  });
});

describe('TC-FR-008-WEB-04 password changed', () => {
  it('re-reads the session for the new CSRF token, clears the fields and confirms', async () => {
    const calls = stubFetch(({ method, url }) => {
      if (method === 'PATCH') return json(200, { resultId: '00000000-0000-4000-8000-000000000009', resource: 'user', code: 'UPDATED' });
      if (url === '/v1/auth/me')
        return json(200, {
          user: { id: '00000000-0000-4000-8000-000000000009', email: 'tenant@example.test', role: 'tenant', status: 'active', tenantCode: 'T-0003', createdAt: T },
          propertyScope: { kind: 'self', tenantCode: 'T-0003' },
          csrfToken: 'csrf-after-rotation',
        });
      return json(404, {});
    });
    renderRoute('/account', '/account', <PasswordChange />);
    fill(CURRENT, NEXT);
    expect(await screen.findByText('Password changed')).toBeTruthy();
    await waitFor(() => expect(useSession.getState().me?.csrfToken).toBe('csrf-after-rotation'));
    expect(calls.map(c => `${c.method} ${c.url}`)).toEqual(['PATCH /v1/auth/me', 'GET /v1/auth/me']);
    expect((screen.getByLabelText('Current password') as HTMLInputElement).value).toBe('');
  });
});

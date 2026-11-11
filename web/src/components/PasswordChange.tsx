import { Form } from './ui/Form';
// Password change for the signed-in user (FR-008; BR-AUTH-07/08/09; ADR0020 D10).
// PATCH /v1/auth/me with currentPassword and newPassword. The server checks the
// current password first (a wrong one counts toward the lockout), then the
// policy: 12 to 128 characters, not the account email, not in the bundled
// SecLists top-10,000 list (app/core/password-policy.ts). A policy refusal is
// 400 INVALID_INPUT with details[].path newPassword and the reason as its
// message; the page maps each known reason to plain copy. On success every
// other session of the user is revoked and this one is replaced (Set-Cookie);
// the page re-reads GET /v1/auth/me for the new CSRF token.
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, type ApiProblem } from '../api/client';
import { fieldErrors } from '../api/problems';
import type { MutationResult } from '../api/types';
import { useSession } from '../session/session';
import { Button, Panel, ProblemNotice, TextField, useToasts } from './ui';

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** Server policy reasons (app/core/password-policy.ts POLICY_REASONS and ADR0020 D10) to plain copy. */
const POLICY_COPY: Record<string, string> = {
  'Password must be 12 to 128 characters.': `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`,
  'Password must not be the account email.': 'Use something other than your email address.',
  'Password is in the list of common passwords.': 'This is one of the 10,000 most common passwords, the first ones an attacker tries. Choose a longer or less common one, such as a few unrelated words.',
  'New password must differ from the current password.': 'The new password is the same as the current one. Choose a different one.',
};

export function policyCopy(serverMessage: string | undefined): string | undefined {
  if (!serverMessage) return undefined;
  return POLICY_COPY[serverMessage] ?? serverMessage;
}

function minutes(retryAfter: string | undefined): string {
  const seconds = Number(retryAfter);
  if (!Number.isFinite(seconds) || seconds <= 0) return 'a few minutes';
  const m = Math.ceil(seconds / 60);
  return m === 1 ? '1 minute' : `${m} minutes`;
}

interface Local {
  current?: string;
  next?: string;
  confirm?: string;
}

export function PasswordChange() {
  const me = useSession(s => s.me);
  const signedIn = useSession(s => s.signedIn);
  const push = useToasts(s => s.push);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [local, setLocal] = useState<Local>({});
  const email = me?.user.email ?? '';

  const save = useMutation<MutationResult, ApiProblem, { currentPassword: string; newPassword: string }>({
    mutationFn: body => api.patch('/v1/auth/me', 'MutationResult', body),
    onSuccess: async () => {
      // BR-AUTH-09: the session was replaced; the new cookie needs its own CSRF token.
      signedIn(await api.get('/v1/auth/me', 'Me'));
      setCurrent('');
      setNext('');
      setConfirm('');
      push('Password changed', 'You stay signed in here. Every other session of this account is signed out.');
    },
  });

  const server = fieldErrors(save.error);
  const wrongCurrent = save.error?.code === 'INVALID_CREDENTIALS';
  const currentError = local.current ?? (wrongCurrent ? 'The current password is not right. Check it and enter it again. Repeated wrong entries lock the account for a while.' : undefined);
  const nextError = local.next ?? policyCopy(server.newPassword);
  const fieldProblem = wrongCurrent || (save.error?.code === 'INVALID_INPUT' && !!server.newPassword);

  function submit(event: FormEvent) {
    event.preventDefault();
    const checks: Local = {
      current: current ? undefined : 'Enter your current password.',
      next: !next
        ? 'Enter a new password.'
        : next.length < PASSWORD_MIN || next.length > PASSWORD_MAX
          ? `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters. This one has ${next.length}.`
          : next.toLowerCase() === email.toLowerCase()
            ? 'Use something other than your email address.'
            : current && next === current
              ? 'The new password is the same as the current one. Choose a different one.'
              : undefined,
      confirm: !confirm ? 'Enter the new password again.' : confirm !== next ? 'The two new passwords do not match. Enter the same password in both.' : undefined,
    };
    setLocal(checks);
    if (checks.current || checks.next || checks.confirm) return;
    save.mutate({ currentPassword: current, newPassword: next });
  }

  return (
    <Panel title="Change password" className="max-w-[720px]">
      <Form onSubmit={submit} className="flex max-w-[400px] flex-col gap-16" noValidate>
        <p className="text-md text-ink-2">
          Use {PASSWORD_MIN} to {PASSWORD_MAX} characters. It cannot be your email or a common password. Changing it signs out every other session of this account.
        </p>
        {save.error?.code === 'ACCOUNT_LOCKED' ? (
          <ProblemNotice
            problem={save.error}
            copy={`Too many wrong current passwords. The account is locked for ${minutes(save.error.retryAfter)}.`}
            fix="Wait until the lock ends, then enter the current password again."
          />
        ) : null}
        {save.error && !fieldProblem && save.error.code !== 'ACCOUNT_LOCKED' ? <ProblemNotice problem={save.error} /> : null}
        {/* The account name for password managers; the email is not editable here. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <TextField
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          error={currentError}
          onChange={e => {
            setCurrent(e.target.value);
            setLocal(l => ({ ...l, current: undefined }));
          }}
        />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          error={nextError}
          hint={`${PASSWORD_MIN} to ${PASSWORD_MAX} characters, any kind.`}
          onChange={e => {
            setNext(e.target.value);
            setLocal(l => ({ ...l, next: undefined }));
          }}
        />
        <TextField
          label="New password again"
          type="password"
          autoComplete="new-password"
          value={confirm}
          error={local.confirm}
          onChange={e => {
            setConfirm(e.target.value);
            setLocal(l => ({ ...l, confirm: undefined }));
          }}
        />
        {fieldProblem && save.error ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <div className="pt-4">
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Changing password">
            Change password
          </Button>
        </div>
      </Form>
    </Panel>
  );
}

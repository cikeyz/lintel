import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { api, type ApiProblem } from '../api/client';
import { BrandMark } from '../components/BrandMark';
import { Button, ProblemNotice, TextField } from '../components/ui';
import { Form } from '../components/ui/Form';
import { formatDateTime } from '../lib/format';
import { useSession } from '../session/session';
import { homeFor } from '../shell/nav';

export function SignIn() {
  const { status, me, signedIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState({ email: '', password: '' });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const login = useMutation<Awaited<ReturnType<typeof api.post<'LoginResult'>>>, ApiProblem>({
    mutationFn: () => api.post('/v1/auth/login', 'LoginResult', { email, password }),
    onSuccess: result => {
      signedIn(result);
      const next = params.get('next');
      navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : homeFor(result.user.role), { replace: true });
    },
  });

  if (status === 'signed-in' && me) return <Navigate to={homeFor(me.user.role)} replace />;

  function submit(event: FormEvent) {
    event.preventDefault();
    const missing = { email: email.trim() ? '' : 'Enter the email of your account.', password: password ? '' : 'Enter your password.' };
    setMissing(missing);
    if (missing.email || missing.password) return;
    login.mutate();
  }

  const problem = login.error;
  const lockedUntil = problem?.code === 'ACCOUNT_LOCKED' && problem.retryAfter ? retryClock(problem.retryAfter) : null;

  return (
    <div className="min-h-screen">
      <header className="bg-beam">
        <div className="mx-auto flex h-48 max-w-[1248px] items-center px-16 lg:px-24">
          <BrandMark />
        </div>
      </header>
      <main id="main" className="mx-auto grid max-w-[1248px] grid-cols-1 gap-32 px-16 pt-48 lg:grid-cols-12 lg:px-24 lg:pt-80">
        <div className="lg:col-span-5 lg:col-start-2">
          <h1 className="lt-display font-display text-2xl leading-[36px]">Sign in</h1>
          <p className="mt-8 max-w-[44ch] text-md text-ink-2">Landlords and administrators see the properties they hold. Tenants see their own statements.</p>
          <Form onSubmit={submit} className="mt-32 flex max-w-[400px] flex-col gap-16" noValidate>
            {problem ? <ProblemNotice problem={problem} /> : null}
            {lockedUntil ? <p className="text-sm text-ink">You can try again after {lockedUntil}.</p> : null}
            <TextField label="Email" type="email" autoComplete="username" required error={missing.email || undefined} value={email} onChange={e => setEmail(e.target.value)} />
            <TextField label="Password" type="password" autoComplete="current-password" required error={missing.password || undefined} value={password} onChange={e => setPassword(e.target.value)} />
            <div className="pt-8">
              <Button type="submit" variant="primary" loading={login.isPending} loadingLabel="Signing in">
                Sign in
              </Button>
            </div>
          </Form>
        </div>
      </main>
    </div>
  );
}

function retryClock(retryAfter: string): string | null {
  const seconds = Number(retryAfter);
  if (!Number.isFinite(seconds)) return null;
  return formatDateTime(new Date(Date.now() + seconds * 1000).toISOString());
}

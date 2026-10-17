import { Link } from 'react-router';
import { useSession } from '../session/session';
import { homeFor } from '../shell/nav';
import { PageHeader } from '../shell/PageHeader';

export function NotFoundPage() {
  const role = useSession(s => s.me?.user.role);
  return (
    <>
      <PageHeader title="Page not found" summary="This address does not match a Lintel page." />
      <Link to={role ? homeFor(role) : '/sign-in'} className="lt-link">
        Go to your start page
      </Link>
    </>
  );
}

export function NotAllowedPage() {
  const role = useSession(s => s.me?.user.role);
  return (
    <>
      <PageHeader title="Not available for your account" summary="Your role cannot open this page. Ask an administrator if you need access." />
      <Link to={role ? homeFor(role) : '/sign-in'} className="lt-link">
        Go to your start page
      </Link>
    </>
  );
}

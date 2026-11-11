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

/** Route exceptions never render their message or stack into the page. */
export function RouteErrorPage({ standalone = false }: { standalone?: boolean }) {
  const role = useSession(s => s.me?.user.role);
  const content = <>
    <PageHeader title="This page could not be displayed" summary="Reload the page to try again, or go to your start page." />
    <div className="flex flex-wrap items-center gap-16">
      <button type="button" className="lt-link" onClick={() => window.location.reload()}>Reload page</button>
      <Link to={role ? homeFor(role) : '/sign-in'} className="lt-link">Go to your start page</Link>
    </div>
  </>;
  return standalone ? <main id="main" className="mx-auto max-w-[1248px] px-16 py-32 lg:px-24">{content}</main> : content;
}

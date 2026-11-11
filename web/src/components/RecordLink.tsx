import type { ReactNode } from 'react';
import { Link, useInRouterContext } from 'react-router';

/** StatementView can also be rendered as a standalone document. */
export function RecordLink({ to, children }: { to: string; children: ReactNode }) {
  const routed = useInRouterContext();
  return routed ? <Link to={to} className="lt-link">{children}</Link> : <a href={to} className="lt-link">{children}</a>;
}

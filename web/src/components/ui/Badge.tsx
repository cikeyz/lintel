import type { ReactNode } from 'react';

/** The one badge a row may carry: an exception state (restricted, overdue). */
export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-22 items-center rounded-control bg-amber-tint px-6 text-sm font-label text-amber-ink">{children}</span>;
}

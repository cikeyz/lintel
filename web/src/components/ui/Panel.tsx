import type { ReactNode } from 'react';
import { cx } from './cx';

/** A white working sheet on the plaster ground. Border, no shadow. */
export function Panel({ title, aside, children, className, flush }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx('rounded-panel border border-concrete bg-surface', className)} aria-label={title}>
      {title ? (
        <header className="flex min-h-48 items-center justify-between gap-16 border-b border-concrete px-16">
          <h2 className="lt-display text-lg text-ink">{title}</h2>
          {aside}
        </header>
      ) : null}
      <div className={flush ? '' : 'p-16'}>{children}</div>
    </section>
  );
}

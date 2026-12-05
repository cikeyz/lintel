import type { ReactNode } from 'react';
import { cx } from './cx';

/** A framed working sheet on the architectural plaster ground. */
export function Panel({ title, aside, children, className, flush }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx('overflow-hidden rounded-panel border border-concrete bg-surface shadow-card', className)} aria-label={title}>
      {title ? (
        <header className="flex min-h-48 items-center justify-between gap-16 border-b border-concrete bg-plaster/65 px-20">
          <h2 className="lt-display flex items-center gap-10 text-lg text-ink before:block before:h-16 before:w-3 before:shrink-0 before:rounded-control before:bg-brick">
            {title}
          </h2>
          {aside}
        </header>
      ) : null}
      <div className={flush ? '' : 'p-20'}>{children}</div>
    </section>
  );
}

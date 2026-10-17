import type { ReactNode } from 'react';

/** An empty list invites the next action; it never just says "No data". */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="px-16 py-32">
      <p className="text-md font-strong text-ink">{title}</p>
      <p className="mt-4 max-w-[60ch] text-md text-ink-2">{body}</p>
      {action ? <div className="mt-16">{action}</div> : null}
    </div>
  );
}

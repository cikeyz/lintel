import type { ReactNode } from 'react';

export interface RowListItem {
  key: string;
  title: ReactNode;
  /** Label and value pairs under the title, in reading order. */
  facts: [string, ReactNode][];
}

/**
 * A table's rows on a phone: one block per row, the first column as its title
 * and the other columns as labelled lines. Same data as the table it replaces.
 */
export function RowList({ label, items }: { label: string; items: RowListItem[] }) {
  return (
    <ul aria-label={label}>
      {items.map(item => (
        <li key={item.key} className="border-b border-concrete/70 px-16 py-12 last:border-b-0">
          <div className="text-md font-label text-ink">{item.title}</div>
          <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-12 gap-y-2 text-sm">
            {item.facts.map(([k, v]) => k === '' ? (
              <div key="actions" className="col-span-2"><dt className="sr-only">Actions</dt><dd>{v}</dd></div>
            ) : (
              <div key={k} className="contents">
                <dt className="text-ink-2">{k}</dt>
                <dd className="min-w-0 text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

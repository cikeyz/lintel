import * as RT from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';

export const Tabs = RT.Root;
export const TabPanel = RT.Content;

export function TabList({ label, tabs }: { label: string; tabs: { value: string; label: string }[] }) {
  return (
    <RT.List aria-label={label} className="flex gap-16 overflow-x-auto border-b border-concrete lg:gap-24">
      {tabs.map(t => (
        <RT.Trigger
          key={t.value}
          value={t.value}
          className="h-36 shrink-0 whitespace-nowrap border-b-2 border-transparent text-md font-label text-ink-2 hover:text-ink data-[state=active]:border-beam data-[state=active]:text-ink"
        >
          {t.label}
        </RT.Trigger>
      ))}
    </RT.List>
  );
}

export function TabBody({ value, children }: { value: string; children: ReactNode }) {
  return (
    <RT.Content value={value} className="pt-16">
      {children}
    </RT.Content>
  );
}

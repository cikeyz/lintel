import * as DM from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';

export const Menu = DM.Root;
export const MenuTrigger = DM.Trigger;

export function MenuContent({ children, label }: { children: ReactNode; label: string }) {
  return (
    <DM.Portal>
      <DM.Content aria-label={label} align="end" sideOffset={6} className="lt-float-in z-50 min-w-200 rounded-panel border border-concrete bg-surface p-4 shadow-float">
        {children}
      </DM.Content>
    </DM.Portal>
  );
}

export function MenuItem({ children, onSelect, disabled, current }: { children: ReactNode; onSelect(): void; disabled?: boolean; current?: boolean }) {
  return (
    <DM.Item
      disabled={disabled}
      onSelect={onSelect}
      aria-current={current ? 'page' : undefined}
      className="flex h-32 cursor-default items-center rounded-control px-8 text-md text-ink outline-none data-[highlighted]:bg-beam-tint data-[disabled]:text-ink-2 aria-[current=page]:font-strong"
    >
      {children}
    </DM.Item>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DM.Label className="px-8 pb-6 pt-4 text-sm text-ink-2">{children}</DM.Label>;
}

export function MenuSeparator() {
  return <DM.Separator className="my-4 h-px bg-concrete" />;
}

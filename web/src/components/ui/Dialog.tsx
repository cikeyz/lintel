import * as RD from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';

export const Dialog = RD.Root;
export const DialogTrigger = RD.Trigger;
export const DialogClose = RD.Close;

export function DialogContent({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <RD.Portal>
      <RD.Overlay className="fixed inset-0 z-40 bg-ink/40" />
      <RD.Content className="lt-float-in fixed left-1/2 top-[12vh] z-50 max-h-[84vh] w-[min(520px,calc(100vw-32px))] -translate-x-1/2 overflow-y-auto rounded-panel border border-concrete bg-surface p-24 shadow-float">
        <RD.Title className="lt-display text-lg font-display text-ink">{title}</RD.Title>
        {description ? <RD.Description className="mt-6 text-md text-ink-2">{description}</RD.Description> : null}
        <div className="mt-16">{children}</div>
      </RD.Content>
    </RD.Portal>
  );
}

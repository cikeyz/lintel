import * as TT from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';

export const TooltipProvider = TT.Provider;

export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <TT.Root delayDuration={300}>
      <TT.Trigger asChild>{children}</TT.Trigger>
      <TT.Portal>
        <TT.Content sideOffset={6} className="lt-float-in z-50 max-w-280 rounded-control bg-ink px-8 py-6 text-sm text-on-beam shadow-float">
          {content}
        </TT.Content>
      </TT.Portal>
    </TT.Root>
  );
}

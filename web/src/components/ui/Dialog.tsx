import * as RD from '@radix-ui/react-dialog';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

export const Dialog = RD.Root;
export const DialogTrigger = RD.Trigger;
export const DialogClose = RD.Close;

function restoreFocus(target: HTMLElement | null) {
  if (target && target.isConnected && !target.hasAttribute('disabled')) target.focus();
  else document.getElementById('main')?.focus();
}

/**
 * A modal dialog. Radix traps focus inside while it is open; on close focus
 * returns to the control that opened it. When that control is gone after the write (a
 * recorded asset's button, a performed inspection's button), focus goes to
 * the page content instead of being dropped on the document body.
 */
export function DialogContent({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  const returnTo = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!returnTo.current && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      returnTo.current = document.activeElement;
    }
  }, []);
  useEffect(() => {
    const saved = returnTo;
    return () => {
      // Restore after Radix FocusScope's useEffect cleanup detaches its focusin trap listener,
      // without waiting solely on FocusScope's macrotask setTimeout(0).
      queueMicrotask(() => restoreFocus(saved.current));
    };
  }, []);
  return (
    <RD.Portal>
      <RD.Overlay className="fixed inset-0 z-40 bg-ink/40" />
      <RD.Content
        {...(description ? {} : { 'aria-describedby': undefined })}
        onOpenAutoFocus={() => {
          if (!returnTo.current && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
            returnTo.current = document.activeElement;
          }
        }}
        onCloseAutoFocus={event => {
          // Most dialogs here open from a plain button (controlled open), not a Radix trigger,
          // so Radix has nothing to return to; return focus explicitly.
          event.preventDefault();
          restoreFocus(returnTo.current);
        }}
        className="lt-float-in fixed left-1/2 top-[12vh] z-50 max-h-[84vh] w-[min(520px,calc(100vw-32px))] -translate-x-1/2 flex flex-col overflow-hidden rounded-panel border border-concrete bg-surface p-24 shadow-float"
      >
        <RD.Title className="lt-display text-lg font-display text-ink">{title}</RD.Title>
        {description ? <RD.Description className="mt-6 text-md text-ink-2">{description}</RD.Description> : null}
        <div className="mt-16 min-h-0 overflow-y-auto px-4 -mx-4">{children}</div>
      </RD.Content>
    </RD.Portal>
  );
}

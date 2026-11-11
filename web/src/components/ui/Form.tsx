import { useCallback, useEffect, useRef, type FormHTMLAttributes, type ReactNode } from 'react';

/** Focus the first invalid control after local validation or an asynchronous refusal. */
export function Form({ children, onSubmitCapture, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  const form = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  const focusError = useCallback(() => {
    if (!submitted.current) return;
    const first = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)');
    if (first) {
      submitted.current = false;
      first.focus();
    }
  }, []);
  useEffect(() => {
    if (!form.current) return;
    const observer = new MutationObserver(focusError);
    observer.observe(form.current, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['aria-invalid'],
    });
    return () => observer.disconnect();
  }, [focusError]);
  return (
    <form {...props} ref={form} onSubmitCapture={event => {
      submitted.current = true;
      onSubmitCapture?.(event);
      queueMicrotask(focusError);
    }}>
      {children}
    </form>
  );
}

/** A solid footer stays available while a phone dialog's fields scroll. */
export function DialogActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-end gap-8 border-t border-concrete bg-surface px-4 py-12">
      {children}
    </div>
  );
}

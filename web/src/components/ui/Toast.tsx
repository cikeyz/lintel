import * as RT from '@radix-ui/react-toast';
import type { ReactNode } from 'react';
import { create } from 'zustand';

interface ToastItem {
  id: number;
  title: string;
  body?: string;
}

interface ToastState {
  items: ToastItem[];
  push(title: string, body?: string): void;
  dismiss(id: number): void;
}

let seq = 0;
export const useToasts = create<ToastState>(set => ({
  items: [],
  push: (title, body) => set(s => ({ items: [...s.items, { id: ++seq, title, body }] })),
  dismiss: id => set(s => ({ items: s.items.filter(t => t.id !== id) })),
}));

/** Confirms a finished action with the same verb as its button ("Payment recorded"). */
export function ToastHost({ children }: { children: ReactNode }) {
  const { items, dismiss } = useToasts();
  return (
    <RT.Provider duration={6000} swipeDirection="right">
      {children}
      {items.map(t => (
        <RT.Root key={t.id} onOpenChange={open => !open && dismiss(t.id)} className="lt-toast rounded-panel border border-concrete bg-surface px-16 py-12 shadow-float">
          <RT.Title className="text-md font-strong text-ink">{t.title}</RT.Title>
          {t.body ? <RT.Description className="mt-2 text-sm text-ink-2">{t.body}</RT.Description> : null}
        </RT.Root>
      ))}
      <RT.Viewport className="fixed bottom-16 right-16 z-50 flex w-[min(360px,calc(100vw-32px))] flex-col gap-8 outline-none" />
    </RT.Provider>
  );
}

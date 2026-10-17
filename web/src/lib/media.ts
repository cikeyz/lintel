// Viewport width as React state, for layouts that change shape on a phone.
import { useSyncExternalStore } from 'react';

const NARROW = '(max-width: 47.99rem)';

/** True below the md breakpoint (48rem): the staff beam links move into the menu, tables become lists. */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    notify => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const mq = window.matchMedia(NARROW);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(NARROW).matches,
    () => false,
  );
}

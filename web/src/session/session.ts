// Session state (Zustand): who is signed in and the CSRF token in memory.
// The cookie itself is HttpOnly and never visible here.
import { create } from 'zustand';
import { setCsrfToken } from '../api/client';
import type { Me } from '../api/types';

type Status = 'unknown' | 'anonymous' | 'signed-in';

interface SessionState {
  status: Status;
  me: Me | null;
  signedIn(me: Me): void;
  signedOut(): void;
}

export const useSession = create<SessionState>(set => ({
  status: 'unknown',
  me: null,
  signedIn: me => {
    setCsrfToken(me.csrfToken);
    set({ status: 'signed-in', me });
  },
  signedOut: () => {
    setCsrfToken(null);
    set({ status: 'anonymous', me: null });
  },
}));

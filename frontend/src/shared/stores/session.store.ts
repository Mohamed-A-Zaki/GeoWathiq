import { create } from 'zustand'

/** The signed-in account shape returned by the auth endpoints (ARCH-019). */
export interface SessionUser {
  id: string
  name: string
  email: string
  role: string
  mustChangePassword: boolean
}

export type SessionStatus = 'loading' | 'authenticated' | 'anonymous'

interface SessionState {
  user: SessionUser | null
  status: SessionStatus
  setSession: (user: SessionUser) => void
  clearSession: () => void
}

/**
 * Client-only session state (TDR-005, ARCH-032). Server data stays in TanStack
 * Query; this store only holds the signed-in user and the boot status.
 */
export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  status: 'loading',
  setSession: (user) => set({ user, status: 'authenticated' }),
  clearSession: () => set({ user: null, status: 'anonymous' }),
}))

import { create } from 'zustand'
import type { SystemRole } from '../lib/roles'

/** The signed-in account shape returned by the v2 auth endpoints (TASK-002). */
export interface SessionUser {
  id: string
  name: string
  username: string
  role: SystemRole
  status: 'active' | 'inactive'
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

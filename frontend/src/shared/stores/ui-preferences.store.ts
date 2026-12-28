import { create } from 'zustand'
import {
  readCollapsed,
  writeCollapsed,
  type CollapsePreference,
} from '../lib/ui-preferences'

interface UiPreferences extends Record<CollapsePreference, boolean> {
  toggleDesktop: (preference: CollapsePreference) => void
}

export const useUiPreferencesStore = create<UiPreferences>((set, get) => ({
  sidebarCollapsed: readCollapsed('sidebarCollapsed'),
  assistantListCollapsed: readCollapsed('assistantListCollapsed'),
  toggleDesktop: (preference) => {
    const collapsed = !get()[preference]
    writeCollapsed(preference, collapsed)
    set({ [preference]: collapsed })
  },
}))

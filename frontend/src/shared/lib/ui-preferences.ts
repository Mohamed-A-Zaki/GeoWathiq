export type CollapsePreference = 'sidebarCollapsed' | 'assistantListCollapsed'

export function readCollapsed(preference: CollapsePreference): boolean {
  try {
    return window.localStorage.getItem(`geowathiq.ui.${preference}`) === 'true'
  } catch {
    return false
  }
}

export function writeCollapsed(
  preference: CollapsePreference,
  collapsed: boolean,
): void {
  try {
    window.localStorage.setItem(`geowathiq.ui.${preference}`, String(collapsed))
  } catch {
    // The in-memory choice remains usable when storage is denied or full.
  }
}

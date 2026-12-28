import { useSyncExternalStore } from 'react'

const compact = window.matchMedia('(max-width: 980px)')
function subscribe(listener: () => void) {
  compact.addEventListener('change', listener)
  return () => compact.removeEventListener('change', listener)
}
export function useCompactNavigation() {
  return useSyncExternalStore(subscribe, () => compact.matches)
}

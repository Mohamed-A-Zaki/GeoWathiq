import { useSyncExternalStore } from 'react'
const compact = window.matchMedia('(max-width: 980px)')
function subscribe(update: () => void) {
  compact.addEventListener('change', update)
  return () => compact.removeEventListener('change', update)
}
export function useCompactMap() {
  return useSyncExternalStore(subscribe, () => compact.matches)
}

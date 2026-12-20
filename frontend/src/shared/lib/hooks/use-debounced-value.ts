import { useEffect, useState } from 'react'

/**
 * Returns `value` after it has stayed unchanged for `delayMs`. Used by the
 * shared asset filter bar so typing a search term waits for the configured
 * debounce delay before it is emitted (PRD-022, PRD-026).
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedValue(value)
    }, delayMs)

    return () => {
      clearTimeout(timeout)
    }
  }, [value, delayMs])

  return debouncedValue
}

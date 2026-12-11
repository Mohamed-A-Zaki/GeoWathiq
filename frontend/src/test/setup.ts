import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Testing Library only auto-registers cleanup when its globals are enabled;
// Vitest runs with explicit imports, so detach every rendered tree here.
afterEach(() => {
  cleanup()
})

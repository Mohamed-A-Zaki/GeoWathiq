import { describe, expect, it } from 'vitest'

/**
 * Regression test for TASK-036: the app route manifest glob must not import
 * colocated Vitest files into the browser bundle. `routes*.{ts,tsx}` also
 * matches `routes-form.test.ts` and `routes.test.tsx`, which crashed the app.
 */
const routeModules = import.meta.glob(
  ['../features/*/routes*.{ts,tsx}', '!../features/**/*.test.{ts,tsx}'],
  { eager: true },
)

describe('feature route module glob', () => {
  it('imports route modules and excludes route test files', () => {
    const keys = Object.keys(routeModules)

    expect(keys.some((key) => /\.test\.tsx?$/.test(key))).toBe(false)
    expect(keys.some((key) => /\/routes[^/]*\.tsx?$/.test(key))).toBe(true)
  })
})

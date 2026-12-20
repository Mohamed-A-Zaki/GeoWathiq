import { describe, expect, it } from 'vitest'
import { SYSTEM_ADMIN_ROLE, VIEWER_ROLE } from '@/shared/lib/roles'
import { routes } from './routes-view'

describe('asset details route', () => {
  it('registers the read-only details path for both authenticated roles', () => {
    expect(routes).toHaveLength(1)
    expect(routes[0]?.path).toBe('/assets/:id')
    expect([...(routes[0]?.allowedRoles ?? [])].sort()).toEqual(
      [SYSTEM_ADMIN_ROLE, VIEWER_ROLE].sort(),
    )
    expect(routes[0]?.element).toBeTruthy()
  })
})

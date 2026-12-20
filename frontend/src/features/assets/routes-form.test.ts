import { describe, expect, it } from 'vitest'
import { SYSTEM_ADMIN_ROLE } from '@/shared/lib/roles'
import { routes } from './routes-form'

describe('asset form routes', () => {
  it('registers create and edit paths as System Admin only', () => {
    expect(routes.map((route) => route.path)).toEqual([
      '/assets/new',
      '/assets/:id/edit',
    ])

    for (const route of routes) {
      expect(route.allowedRoles).toEqual([SYSTEM_ADMIN_ROLE])
      expect(route.element).toBeTruthy()
    }
  })
})

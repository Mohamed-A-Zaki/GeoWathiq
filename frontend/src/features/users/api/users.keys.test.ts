import { describe, expect, it } from 'vitest'
import { usersKeys } from './users.keys'

describe('usersKeys', () => {
  it('roots every account query at users so mutations can invalidate all lists', () => {
    expect(usersKeys.all).toEqual(['users'])
    expect(usersKeys.list()).toEqual([
      'users',
      'list',
      { page: 1, pageSize: 10, sort: 'created_at', order: 'desc' },
    ])
  })

  it('includes the list parameters in the key', () => {
    expect(usersKeys.list({ page: 2, sort: 'name', order: 'asc' })).toEqual([
      'users',
      'list',
      { page: 2, pageSize: 10, sort: 'name', order: 'asc' },
    ])
    expect(usersKeys.list({ page: 2 })).not.toEqual(usersKeys.list({ page: 1 }))
    expect(usersKeys.list({ sort: 'name' })).not.toEqual(
      usersKeys.list({ sort: 'created_at' }),
    )
  })
})

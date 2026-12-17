import { describe, expect, it } from 'vitest'
import {
  assetsKeys,
  authKeys,
  categoriesKeys,
  dashboardKeys,
  mapKeys,
  usersKeys,
} from './keys'

describe('shared query keys', () => {
  it('uses stable defaults across list, filter, map, and nearby keys', () => {
    expect(assetsKeys.list({})).toEqual([
      'assets',
      'list',
      {
        search: '',
        categoryId: '',
        status: '',
        page: 1,
        pageSize: 10,
        sort: 'createdAt',
        order: 'desc',
      },
    ])
    expect(assetsKeys.detail('asset-1')).toEqual([
      'assets',
      'detail',
      'asset-1',
    ])
    expect(mapKeys.markers({ status: 'good' })).toEqual([
      'assets',
      'map',
      {
        search: '',
        categoryId: '',
        status: 'good',
      },
    ])
    expect(mapKeys.nearby({ lat: 24.7, lng: 46.6 })).toEqual([
      'assets',
      'nearby',
      { lat: 24.7, lng: 46.6, excludeId: '' },
    ])
  })

  it('exposes factory keys for users, categories, auth, and dashboard', () => {
    expect(usersKeys.list()).toEqual([
      'users',
      'list',
      {
        page: 1,
        pageSize: 10,
        sort: 'createdAt',
        order: 'desc',
      },
    ])
    expect(categoriesKeys.list({ page: 2 })).toEqual([
      'categories',
      'list',
      {
        page: 2,
        pageSize: 10,
        sort: 'createdAt',
        order: 'desc',
      },
    ])
    expect(categoriesKeys.options()).toEqual(['categories', 'options'])
    expect(authKeys.all).toEqual(['auth'])
    expect(authKeys.me).toEqual(['auth', 'me'])
    expect(dashboardKeys.all).toEqual(['dashboard'])
    expect(dashboardKeys.summary()).toEqual(['dashboard', 'summary'])
  })
})

import { describe, expect, it } from 'vitest'
import { categoriesKeys } from './categories.keys'

describe('categoriesKeys', () => {
  it('roots every category query at categories so mutations invalidate all views', () => {
    expect(categoriesKeys.all).toEqual(['categories'])
    expect(categoriesKeys.options()).toEqual(['categories', 'options'])
    expect(categoriesKeys.list()).toEqual([
      'categories',
      'list',
      { page: 1, pageSize: 10, sort: 'createdAt', order: 'desc' },
      'ar',
    ])
  })

  it('includes list parameters and the active language in the key', () => {
    expect(
      categoriesKeys.list({
        page: 2,
        sort: 'name',
        order: 'asc',
        lang: 'en',
      }),
    ).toEqual([
      'categories',
      'list',
      { page: 2, pageSize: 10, sort: 'name', order: 'asc' },
      'en',
    ])
    expect(categoriesKeys.list({ lang: 'ar' })).not.toEqual(
      categoriesKeys.list({ lang: 'en' }),
    )
    expect(categoriesKeys.list({ page: 2 })).not.toEqual(
      categoriesKeys.list({ page: 1 }),
    )
    expect(categoriesKeys.list({ sort: 'name' })).not.toEqual(
      categoriesKeys.list({ sort: 'created_at' }),
    )
  })
})

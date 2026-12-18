import { describe, expect, it } from 'vitest'
import {
  defaultAssetSortOrder,
  getAssetDateError,
  hasActiveAssetFilters,
  hasEffectiveAssetSearch,
  isValidAssetFilterDate,
  parseAssetColumnSort,
  parseAssetPage,
  parseAssetSortOrder,
  parseAssetStatus,
  serializeAssetFilterParams,
  serializeAssetListParams,
  serializeAssetMapParams,
} from '@/shared/lib/asset-filter-params'

describe('shared asset filter parameter serialization', () => {
  it('serializes shared filters identically for list and map', () => {
    const values = {
      search: '  شارع  ',
      categoryId: 'cat-1',
      status: 'needs_maintenance' as const,
      from: '2026-12-01',
      to: '2026-12-31',
    }

    const shared = serializeAssetFilterParams(values)
    expect(shared).toEqual({
      search: 'شارع',
      categoryId: 'cat-1',
      status: 'needs_maintenance',
      from: '2026-12-01',
      to: '2026-12-31',
    })
    expect(serializeAssetMapParams(values)).toEqual(shared)
  })

  it('omits empty values and sends dates unchanged', () => {
    expect(
      serializeAssetFilterParams({
        search: '   ',
        categoryId: '',
        status: '',
        from: '',
        to: '',
      }),
    ).toEqual({})
    expect(
      serializeAssetFilterParams({ from: '2026-02-28', to: '2026-03-01' }),
    ).toEqual({ from: '2026-02-28', to: '2026-03-01' })
  })

  it('never includes list-only sort, order, page, or relevance in map parameters', () => {
    const query = {
      search: 'light',
      categoryId: 'cat-1',
      status: 'good' as const,
      from: '2026-01-01',
      to: '2026-01-31',
      sort: 'relevance' as const,
      order: 'asc' as const,
      page: 3,
    }

    expect(serializeAssetMapParams(query)).toEqual({
      search: 'light',
      categoryId: 'cat-1',
      status: 'good',
      from: '2026-01-01',
      to: '2026-01-31',
    })
  })

  it('uses relevance with no order while searching and no column is chosen', () => {
    expect(
      serializeAssetListParams({
        search: 'light',
        categoryId: 'cat-2',
        status: 'good',
        page: 2,
      }),
    ).toEqual({
      search: 'light',
      categoryId: 'cat-2',
      status: 'good',
      sort: 'relevance',
      page: 2,
    })
  })

  it('omits sort and order with no effective search and no chosen column', () => {
    expect(serializeAssetListParams({ search: '   ' })).toEqual({})
    expect(
      serializeAssetListParams({
        categoryId: 'cat-1',
        from: '2026-12-01',
        page: 1,
      }),
    ).toEqual({ categoryId: 'cat-1', from: '2026-12-01' })
  })

  it('sends an explicit column sort and order even while searching', () => {
    expect(
      serializeAssetListParams({
        search: 'light',
        sort: 'asset_number',
        order: 'desc',
        page: 1,
      }),
    ).toEqual({
      search: 'light',
      sort: 'asset_number',
      order: 'desc',
    })
    expect(
      serializeAssetListParams({
        search: 'light',
        sort: 'name',
      }),
    ).toEqual({ search: 'light', sort: 'name', order: 'asc' })
    expect(
      serializeAssetListParams({
        search: 'light',
        sort: 'created_at',
      }),
    ).toEqual({ search: 'light', sort: 'created_at', order: 'desc' })
  })

  it('drops relevance when the search is cleared and no column is chosen', () => {
    expect(
      serializeAssetListParams({
        search: '',
        sort: undefined,
        order: undefined,
      }),
    ).toEqual({})
    expect(serializeAssetListParams({ search: '', sort: 'relevance' })).toEqual(
      {},
    )
  })

  it('treats only non-whitespace search as effective', () => {
    expect(hasEffectiveAssetSearch('  light ')).toBe(true)
    expect(hasEffectiveAssetSearch('   ')).toBe(false)
    expect(hasEffectiveAssetSearch('')).toBe(false)
    expect(hasActiveAssetFilters({ ...emptyFilters(), search: ' ' })).toBe(
      false,
    )
    expect(
      hasActiveAssetFilters({ ...emptyFilters(), from: '2026-01-01' }),
    ).toBe(true)
  })

  it('validates dates and date ranges client-side without rewriting values', () => {
    expect(isValidAssetFilterDate('2026-12-18')).toBe(true)
    expect(isValidAssetFilterDate('2024-02-29')).toBe(true)
    expect(isValidAssetFilterDate('2026-02-29')).toBe(false)
    expect(isValidAssetFilterDate('2026-13-01')).toBe(false)
    expect(isValidAssetFilterDate('2026-1-1')).toBe(false)
    expect(getAssetDateError({ from: '', to: '' })).toBeNull()
    expect(getAssetDateError({ from: '2026-12-01', to: '' })).toBeNull()
    expect(getAssetDateError({ from: '', to: '2026-12-01' })).toBeNull()
    expect(
      getAssetDateError({ from: '2026-12-01', to: '2026-12-01' }),
    ).toBeNull()
    expect(getAssetDateError({ from: '2026-12-02', to: '2026-12-01' })).toBe(
      'invalidRange',
    )
    expect(getAssetDateError({ from: '2026-02-30', to: '' })).toBe(
      'invalidDate',
    )
  })

  it('parses URL values and defaults', () => {
    expect(parseAssetPage('3')).toBe(3)
    expect(parseAssetPage('0')).toBe(1)
    expect(parseAssetPage('abc')).toBe(1)
    expect(parseAssetPage(null)).toBe(1)
    expect(parseAssetColumnSort('name')).toBe('name')
    expect(parseAssetColumnSort('relevance')).toBeNull()
    expect(parseAssetColumnSort('createdAt')).toBeNull()
    expect(parseAssetSortOrder('desc')).toBe('desc')
    expect(parseAssetSortOrder('sideways')).toBeNull()
    expect(parseAssetStatus('out_of_service')).toBe('out_of_service')
    expect(parseAssetStatus('bad')).toBe('')
    expect(defaultAssetSortOrder('created_at')).toBe('desc')
    expect(defaultAssetSortOrder('name')).toBe('asc')
  })
})

function emptyFilters() {
  return { search: '', categoryId: '', status: '' as const, from: '', to: '' }
}

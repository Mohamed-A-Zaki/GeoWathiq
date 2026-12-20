import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { assetsKeys, dashboardKeys } from '@/shared/lib/query/keys'
import { ApiError } from '@/shared/types/api'
import { i18n } from '@/shared/i18n'
import {
  createCategory,
  deleteCategory,
  fetchCategoriesPage,
  fetchCategoryOptions,
  updateCategory,
} from './categories.api'
import { categoriesKeys } from './categories.keys'
import { useCategories, useCategoriesPage } from './useCategories'
import { useCreateCategory } from './useCreateCategory'
import { useDeleteCategory } from './useDeleteCategory'
import { useUpdateCategory } from './useUpdateCategory'
import type { Category } from '../types'

vi.mock('./categories.api', () => ({
  fetchCategoriesPage: vi.fn(),
  fetchCategoryOptions: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

const category: Category = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  nameAr: 'أعمدة الإنارة',
  nameEn: 'Light poles',
  description: 'Lighting poles across the city',
  assetCount: 0,
  createdAt: '2026-12-17T08:00:00.000Z',
  updatedAt: '2026-12-17T08:00:00.000Z',
}

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  return { queryClient, invalidate, wrapper }
}

function expectAllViewsInvalidated(
  invalidate: ReturnType<typeof vi.spyOn>,
): void {
  expect(invalidate).toHaveBeenCalledWith({ queryKey: categoriesKeys.all })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: assetsKeys.all })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: dashboardKeys.all })
}

describe('category queries and mutations', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    await i18n.changeLanguage('en')
  })

  it('reads categories with the list parameters and language in the query key', async () => {
    const result = {
      items: [category],
      meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 },
    }
    vi.mocked(fetchCategoriesPage).mockResolvedValueOnce(result)
    const { queryClient, wrapper } = setup()
    const params = {
      page: 2,
      pageSize: 10,
      sort: 'name' as const,
      order: 'asc' as const,
      lang: 'en' as const,
    }

    const { result: hook } = renderHook(() => useCategoriesPage(params), {
      wrapper,
    })

    await waitFor(() => {
      expect(hook.current.data).toEqual(result)
    })
    expect(fetchCategoriesPage).toHaveBeenCalledWith(params)
    expect(queryClient.getQueryData(categoriesKeys.list(params))).toEqual(
      result,
    )
  })

  it('selects the active-language name for complete category options', async () => {
    vi.mocked(fetchCategoryOptions).mockResolvedValue([category])
    const { wrapper } = setup()

    const { result } = renderHook(() => useCategories(), { wrapper })

    await waitFor(() => {
      expect(result.current.data).toEqual([
        { id: category.id, name: 'Light poles' },
      ])
    })
    expect(fetchCategoryOptions).toHaveBeenCalledTimes(1)

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    expect(result.current.data).toEqual([
      { id: category.id, name: 'أعمدة الإنارة' },
    ])
  })

  it('invalidates categories, assets, and dashboard after create', async () => {
    vi.mocked(createCategory).mockResolvedValueOnce(category)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useCreateCategory(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        nameAr: category.nameAr,
        nameEn: category.nameEn,
        description: category.description,
      })
    })

    expect(createCategory).toHaveBeenCalledWith({
      nameAr: category.nameAr,
      nameEn: category.nameEn,
      description: category.description,
    })
    expectAllViewsInvalidated(invalidate)
  })

  it('invalidates categories, assets, and dashboard after update', async () => {
    vi.mocked(updateCategory).mockResolvedValueOnce({
      ...category,
      nameEn: 'Street lights',
    })
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useUpdateCategory(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: category.id,
        nameEn: 'Street lights',
        description: null,
      })
    })

    expect(updateCategory).toHaveBeenCalledWith(category.id, {
      nameEn: 'Street lights',
      description: null,
    })
    expectAllViewsInvalidated(invalidate)
  })

  it('invalidates categories, assets, and dashboard after delete', async () => {
    vi.mocked(deleteCategory).mockResolvedValueOnce(undefined)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useDeleteCategory(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync(category.id)
    })

    expect(deleteCategory).toHaveBeenCalledWith(category.id)
    expectAllViewsInvalidated(invalidate)
  })

  it('surfaces CATEGORY_IN_USE failures without invalidating views', async () => {
    vi.mocked(deleteCategory).mockRejectedValueOnce(
      new ApiError('CATEGORY_IN_USE', 'In use', undefined, 409),
    )
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useDeleteCategory(), { wrapper })

    await act(async () => {
      await expect(result.current.mutateAsync(category.id)).rejects.toThrow(
        'In use',
      )
    })

    expect(invalidate).not.toHaveBeenCalled()
  })
})

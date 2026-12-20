import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  createCategory,
  deleteCategory,
  fetchCategoriesPage,
  fetchCategoryOptions,
  updateCategory,
} from './categories.api'
import type { Category, CreateCategoryPayload } from '../types'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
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

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('categories API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads one page with page, lang, sort, and order but never sends pageSize', async () => {
    const result = {
      items: [category],
      meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 },
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(
      fetchCategoriesPage({
        page: 2,
        pageSize: 10,
        sort: 'name',
        order: 'asc',
        lang: 'en',
      }),
    ).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/asset-categories', {
      params: { page: 2, sort: 'name', order: 'asc', lang: 'en' },
    })
  })

  it('omits list parameters that were not requested', async () => {
    const result = {
      items: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(fetchCategoriesPage()).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/asset-categories', {
      params: {},
    })
  })

  it('unwraps the complete category options response', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(
      response({ items: [category] }),
    )

    await expect(fetchCategoryOptions()).resolves.toEqual([category])
    expect(apiClient.get).toHaveBeenCalledWith('/asset-categories/options')
  })

  it('creates a bilingual category and returns the flat category response', async () => {
    const payload: CreateCategoryPayload = {
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
      description: null,
    }
    vi.mocked(apiClient.post).mockResolvedValueOnce(
      response({ ...category, description: null }),
    )

    await expect(createCategory(payload)).resolves.toEqual({
      ...category,
      description: null,
    })
    expect(apiClient.post).toHaveBeenCalledWith('/asset-categories', payload)
  })

  it('updates a category with a PATCH payload', async () => {
    const payload = { nameEn: 'Street lights', description: null }
    vi.mocked(apiClient.patch).mockResolvedValueOnce(
      response({ ...category, ...payload }),
    )

    await expect(updateCategory(category.id, payload)).resolves.toEqual({
      ...category,
      ...payload,
    })
    expect(apiClient.patch).toHaveBeenCalledWith(
      `/asset-categories/${category.id}`,
      payload,
    )
  })

  it('deletes a category with a DELETE request and resolves without a body', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))

    await expect(deleteCategory(category.id)).resolves.toBeUndefined()
    expect(apiClient.delete).toHaveBeenCalledWith(
      `/asset-categories/${category.id}`,
    )
  })
})

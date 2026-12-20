import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  deleteAsset,
  fetchAsset,
  fetchAssets,
  fetchMapAssets,
} from './assets.api'
import type { Asset, AssetListResult, AssetMapPoint } from '../types'
import type { AssetResponseDto } from './asset-mutations'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const assetResponse: AssetResponseDto = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  category: {
    id: '0192f3a4-2222-7000-8000-000000000002',
    nameAr: 'أعمدة الإنارة',
    nameEn: 'Light poles',
  },
  status: 'good',
  location: { latitude: 24.7136, longitude: 46.6753 },
  photoUrl: '/api/v1/photos/abc.jpg',
  notes: 'Near the main gate',
  createdByUserId: '0192f3a4-3333-7000-8000-000000000003',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

const asset: Asset = {
  id: assetResponse.id,
  assetNumber: assetResponse.assetNumber,
  name: assetResponse.name,
  categoryId: assetResponse.category.id,
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoUrl: assetResponse.photoUrl,
  notes: 'Near the main gate',
  createdByUserId: assetResponse.createdByUserId,
  createdAt: assetResponse.createdAt,
  updatedAt: assetResponse.updatedAt,
}

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('assets API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads one page with the filters, paging, and sort', async () => {
    const params = {
      search: 'light',
      categoryId: asset.categoryId,
      status: 'good' as const,
      page: 2,
      pageSize: 20,
      sort: 'createdAt' as const,
      order: 'desc' as const,
    }
    const result: AssetListResult = {
      items: [{ ...asset, categoryName: 'Light poles' }],
      total: 21,
      page: 2,
      pageSize: 20,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(fetchAssets(params)).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/assets', { params })
  })

  it('reads one asset from the direct response and normalizes its shape', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(assetResponse))

    await expect(fetchAsset(asset.id)).resolves.toEqual(asset)
    expect(apiClient.get).toHaveBeenCalledWith(`/assets/${asset.id}`)
  })

  it('deletes an asset', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))

    await expect(deleteAsset(asset.id)).resolves.toBeUndefined()
    expect(apiClient.delete).toHaveBeenCalledWith(`/assets/${asset.id}`)
  })

  it('reads map points with the shared filters', async () => {
    const items: AssetMapPoint[] = [
      {
        id: asset.id,
        assetNumber: asset.assetNumber,
        name: asset.name,
        status: asset.status,
        lat: asset.location.lat,
        lng: asset.location.lng,
      },
    ]
    const params = { status: 'good' as const }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response({ items }))

    await expect(fetchMapAssets(params)).resolves.toEqual(items)
    expect(apiClient.get).toHaveBeenCalledWith('/assets/map', { params })
  })
})

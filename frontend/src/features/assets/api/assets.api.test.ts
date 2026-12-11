import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  createAsset,
  deleteAsset,
  fetchAsset,
  fetchAssets,
  fetchMapAssets,
  fetchNearbyAssets,
  updateAsset,
} from './assets.api'
import type {
  Asset,
  AssetListResult,
  CreateAssetPayload,
  UpdateAssetPayload,
} from '../types'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const asset: Asset = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  assetNumber: 'AST-000001',
  name: 'Street light 12',
  categoryId: '0192f3a4-2222-7000-8000-000000000002',
  status: 'good',
  location: { lat: 24.7136, lng: 46.6753 },
  photoPath: 'assets/0192f3a4-1111-7000-8000-000000000001/photo.jpg',
  photoUrl: '/assets/0192f3a4-1111-7000-8000-000000000001/photo',
  notes: 'Near the main gate',
  createdByUserId: '0192f3a4-3333-7000-8000-000000000003',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

function photo(): File {
  return new File(['photo'], 'light.jpg', { type: 'image/jpeg' })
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
      items: [{ ...asset, categoryName: 'Lighting' }],
      total: 21,
      page: 2,
      pageSize: 20,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(fetchAssets(params)).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/assets', { params })
  })

  it('reads one asset and unwraps the envelope', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(response({ asset }))

    await expect(fetchAsset(asset.id)).resolves.toEqual(asset)
    expect(apiClient.get).toHaveBeenCalledWith(`/assets/${asset.id}`)
  })

  it('creates an asset as multipart with the photo and fields', async () => {
    const file = photo()
    const payload: CreateAssetPayload = {
      name: asset.name,
      categoryId: asset.categoryId,
      status: 'good',
      location: asset.location,
      notes: 'Near the main gate',
      photo: file,
    }
    vi.mocked(apiClient.post).mockResolvedValueOnce(response({ asset }))

    await expect(createAsset(payload)).resolves.toEqual(asset)

    const [url, body, config] = vi.mocked(apiClient.post).mock.calls[0]
    expect(url).toBe('/assets')
    expect(body).toBeInstanceOf(FormData)
    expect(config).toEqual({
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    const form = body as FormData
    expect(form.get('name')).toBe(asset.name)
    expect(form.get('categoryId')).toBe(asset.categoryId)
    expect(form.get('status')).toBe('good')
    expect(form.get('location')).toBe(JSON.stringify(asset.location))
    expect(form.get('notes')).toBe('Near the main gate')
    expect(form.get('photo')).toBe(file)
  })

  it('updates an asset as multipart and omits fields that were not sent', async () => {
    const file = photo()
    const payload: UpdateAssetPayload = {
      status: 'needs_maintenance',
      photo: file,
    }
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response({ asset }))

    await expect(updateAsset(asset.id, payload)).resolves.toEqual(asset)

    const [url, body, config] = vi.mocked(apiClient.patch).mock.calls[0]
    expect(url).toBe(`/assets/${asset.id}`)
    expect(config).toEqual({
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    const form = body as FormData
    expect(form.get('status')).toBe('needs_maintenance')
    expect(form.get('photo')).toBe(file)
    expect(form.get('name')).toBeNull()
    expect(form.get('location')).toBeNull()
  })

  it('sends blank notes as an empty field so the API can clear them', async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response({ asset }))

    await updateAsset(asset.id, { notes: null })

    const form = vi.mocked(apiClient.patch).mock.calls[0][1] as FormData
    expect(form.get('notes')).toBe('')
  })

  it('deletes an asset', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))

    await expect(deleteAsset(asset.id)).resolves.toBeUndefined()
    expect(apiClient.delete).toHaveBeenCalledWith(`/assets/${asset.id}`)
  })

  it('reads map points with the shared filters', async () => {
    const items = [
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

  it('reads nearby assets with the coordinates and excluded id', async () => {
    const items = [
      {
        id: asset.id,
        assetNumber: asset.assetNumber,
        name: asset.name,
        status: asset.status,
        distanceMeters: 12.5,
      },
    ]
    const params = { lat: 24.7136, lng: 46.6753, excludeId: asset.id }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response({ items }))

    await expect(fetchNearbyAssets(params)).resolves.toEqual(items)
    expect(apiClient.get).toHaveBeenCalledWith('/assets/nearby', { params })
  })
})

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { AxiosResponse } from 'axios'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  createAsset,
  mapAssetDetailField,
  normalizeAssetResponse,
  removeAssetPhoto,
  updateAsset,
  updateAssetPhoto,
  useCreateAsset,
  useRemoveAssetPhoto,
  useUpdateAsset,
  useUpdateAssetPhoto,
  type AssetResponseDto,
} from './asset-mutations'
import type { Asset, AssetLocation } from '../types'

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
  notes: null,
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
  notes: null,
  createdByUserId: assetResponse.createdByUserId,
  createdAt: assetResponse.createdAt,
  updatedAt: assetResponse.updatedAt,
}

const location: AssetLocation = { lat: 24.7136, lng: 46.6753 }

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

function photo(name = 'light.jpg', type = 'image/jpeg'): File {
  return new File(['photo'], name, { type })
}

function setupClient() {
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

  return { invalidate, wrapper }
}

describe('asset mutation queries', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('normalizes the direct asset response including category and coordinates', () => {
    expect(normalizeAssetResponse(assetResponse)).toEqual(asset)
  })

  it('creates an asset as JSON without a photo by default', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(assetResponse))

    await expect(
      createAsset({
        name: asset.name,
        categoryId: asset.categoryId,
        location,
        notes: 'Near the gate',
      }),
    ).resolves.toEqual(asset)

    expect(apiClient.post).toHaveBeenCalledTimes(1)
    expect(apiClient.post).toHaveBeenCalledWith('/assets', {
      name: asset.name,
      categoryId: asset.categoryId,
      location: { latitude: 24.7136, longitude: 46.6753 },
      notes: 'Near the gate',
    })
  })

  it('creates an asset as multipart with one optional photo', async () => {
    const file = photo()
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(assetResponse))

    await createAsset({
      name: asset.name,
      categoryId: asset.categoryId,
      status: 'good',
      location,
      notes: null,
      photo: file,
    })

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
    expect(form.get('location')).toBe(
      JSON.stringify({ latitude: 24.7136, longitude: 46.6753 }),
    )
    expect(form.get('notes')).toBe('')
    expect(form.getAll('photo')).toEqual([file])
  })

  it('updates an asset as JSON with only the provided fields', async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response(assetResponse))

    await expect(
      updateAsset(asset.id, { status: 'needs_maintenance' }),
    ).resolves.toEqual(asset)

    expect(apiClient.patch).toHaveBeenCalledTimes(1)
    expect(apiClient.patch).toHaveBeenCalledWith(`/assets/${asset.id}`, {
      status: 'needs_maintenance',
    })
  })

  it('supports clearing notes and updating the location as JSON', async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response(assetResponse))

    await updateAsset(asset.id, {
      location: { lat: 24.8, lng: 46.7 },
      notes: null,
    })

    expect(apiClient.patch).toHaveBeenCalledWith(`/assets/${asset.id}`, {
      location: { latitude: 24.8, longitude: 46.7 },
      notes: null,
    })
  })

  it('attaches or replaces one photo through the multipart photo endpoint', async () => {
    const file = photo('replacement.png', 'image/png')
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(assetResponse))

    await updateAssetPhoto(asset.id, file)

    const [url, body, config] = vi.mocked(apiClient.post).mock.calls[0]
    expect(url).toBe(`/assets/${asset.id}/photo`)
    expect(config).toEqual({
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    expect((body as FormData).getAll('photo')).toEqual([file])
  })

  it('removes the photo through the photo endpoint', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))

    await removeAssetPhoto(asset.id)

    expect(apiClient.delete).toHaveBeenCalledWith(`/assets/${asset.id}/photo`)
  })

  it('maps server validation field paths to form fields', () => {
    expect(mapAssetDetailField('location.latitude')).toBe('location')
    expect(mapAssetDetailField('categoryId')).toBe('categoryId')
    expect(mapAssetDetailField('category.nameAr')).toBe('categoryId')
    expect(mapAssetDetailField('name')).toBe('name')
    expect(mapAssetDetailField('photo')).toBe('photo')
    expect(mapAssetDetailField('notes')).toBe('notes')
    expect(mapAssetDetailField('assetNumber')).toBeNull()
  })
})

describe('asset mutation hooks', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  async function expectAllViewsInvalidated(
    invalidate: ReturnType<typeof vi.fn>,
    id: string,
  ) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['assets'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['assets', 'map'] })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['assets', 'detail', id],
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['dashboard'] })
  }

  it('invalidates asset, map, detail, and dashboard queries after create', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(assetResponse))
    const { invalidate, wrapper } = setupClient()
    const { result } = renderHook(() => useCreateAsset(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        name: asset.name,
        categoryId: asset.categoryId,
        location,
      })
    })

    await expectAllViewsInvalidated(invalidate, asset.id)
  })

  it('invalidates all views after update', async () => {
    vi.mocked(apiClient.patch).mockResolvedValueOnce(response(assetResponse))
    const { invalidate, wrapper } = setupClient()
    const { result } = renderHook(() => useUpdateAsset(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: asset.id,
        status: 'needs_maintenance',
      })
    })

    await expectAllViewsInvalidated(invalidate, asset.id)
  })

  it('invalidates all views after a photo attach or replace', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(assetResponse))
    const { invalidate, wrapper } = setupClient()
    const { result } = renderHook(() => useUpdateAssetPhoto(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: asset.id, photo: photo() })
    })

    await expectAllViewsInvalidated(invalidate, asset.id)
  })

  it('invalidates all views after a photo removal', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce(response(undefined))
    const { invalidate, wrapper } = setupClient()
    const { result } = renderHook(() => useRemoveAssetPhoto(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync(asset.id)
    })

    await expectAllViewsInvalidated(invalidate, asset.id)
  })
})

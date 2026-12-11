import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dashboardKeys } from '@/shared/lib/query/keys'
import { createAsset, deleteAsset, updateAsset } from './assets.api'
import { assetsKeys } from './assets.keys'
import { useCreateAsset } from './useCreateAsset'
import { useDeleteAsset } from './useDeleteAsset'
import { useUpdateAsset } from './useUpdateAsset'
import type { Asset } from '../types'

vi.mock('./assets.api', () => ({
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),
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
  notes: null,
  createdByUserId: '0192f3a4-3333-7000-8000-000000000003',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function photo(): File {
  return new File(['photo'], 'light.jpg', { type: 'image/jpeg' })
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

  return { invalidate, wrapper }
}

function expectAssetViewsInvalidated(invalidate: ReturnType<typeof vi.spyOn>) {
  expect(invalidate).toHaveBeenCalledWith({ queryKey: assetsKeys.all })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: dashboardKeys.all })
}

describe('asset mutations', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('invalidates the list, detail, map, and dashboard after create', async () => {
    vi.mocked(createAsset).mockResolvedValueOnce(asset)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useCreateAsset(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        name: asset.name,
        categoryId: asset.categoryId,
        location: asset.location,
        photo: photo(),
      })
    })

    expectAssetViewsInvalidated(invalidate)
  })

  it('invalidates the list, detail, map, and dashboard after update', async () => {
    vi.mocked(updateAsset).mockResolvedValueOnce(asset)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useUpdateAsset(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: asset.id,
        status: 'out_of_service',
        photo: photo(),
      })
    })

    expectAssetViewsInvalidated(invalidate)
  })

  it('invalidates the list, detail, map, and dashboard after delete', async () => {
    vi.mocked(deleteAsset).mockResolvedValueOnce(undefined)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useDeleteAsset(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync(asset.id)
    })

    expectAssetViewsInvalidated(invalidate)
  })
})

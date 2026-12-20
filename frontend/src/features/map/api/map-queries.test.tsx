import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  fetchAssetDetail,
  fetchMapAssets,
  useAssetDetail,
  useMapAssets,
} from './map-queries'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
  },
}))

const MAP_DTO = {
  items: [
    {
      id: 'asset-1',
      assetNumber: 'AST-001',
      name: 'Pump one',
      status: 'good',
      categoryId: 'cat-1',
      latitude: 24.71,
      longitude: 46.67,
    },
  ],
}

const DETAIL_DTO = {
  id: 'asset-2',
  assetNumber: 'AST-002',
  name: 'Pump two',
  category: { id: 'cat-2', nameAr: 'الصمامات', nameEn: 'Valves' },
  status: 'needs_maintenance',
  location: { latitude: 24.72, longitude: 46.68 },
  photoUrl: '/assets/asset-2/photo',
  notes: 'Check the valve before inspection.',
  createdByUserId: 'user-1',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-16T10:00:00.000Z',
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('map queries', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset()
  })

  it('fetches GET /assets/map with normalized filters and converts the DTO into map points', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: MAP_DTO } as never)

    const result = await fetchMapAssets({
      search: 'Pump',
      categoryId: 'cat-1',
      status: 'good',
      from: '2026-01-01',
      to: '2026-01-31',
    })

    expect(apiClient.get).toHaveBeenCalledWith('/assets/map', {
      params: {
        search: 'Pump',
        categoryId: 'cat-1',
        status: 'good',
        from: '2026-01-01',
        to: '2026-01-31',
      },
    })
    expect(result).toEqual([
      {
        id: 'asset-1',
        assetNumber: 'AST-001',
        name: 'Pump one',
        status: 'good',
        categoryId: 'cat-1',
        lat: 24.71,
        lng: 46.67,
      },
    ])
  })

  it('uses the normalized shared filter serialization under the assets map cache key and omits list-only params', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: MAP_DTO } as never)
    const { queryClient, wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useMapAssets({
          search: '  Pump  ',
          categoryId: 'cat-1',
          status: 'good',
          from: '2026-01-01',
          to: '2026-01-31',
        }),
      { wrapper },
    )

    await waitFor(() => {
      expect(result.current.data).toHaveLength(1)
    })

    expect(apiClient.get).toHaveBeenCalledWith('/assets/map', {
      params: {
        search: 'Pump',
        categoryId: 'cat-1',
        status: 'good',
        from: '2026-01-01',
        to: '2026-01-31',
      },
    })
    const params = vi.mocked(apiClient.get).mock.calls[0]?.[1]?.params as
      Record<string, unknown> | undefined
    expect(params).not.toHaveProperty('sort')
    expect(params).not.toHaveProperty('order')
    expect(params).not.toHaveProperty('page')

    const keys = queryClient
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey)
    expect(keys).toContainEqual([
      'assets',
      'map',
      {
        search: 'Pump',
        categoryId: 'cat-1',
        status: 'good',
        from: '2026-01-01',
        to: '2026-01-31',
      },
    ])
  })

  it('does not request the map feed while disabled', () => {
    const { wrapper } = createWrapper()

    const { result } = renderHook(
      () => useMapAssets({ status: 'good' }, { enabled: false }),
      { wrapper },
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(apiClient.get).not.toHaveBeenCalled()
  })

  it('normalizes the direct asset detail response and keeps it under the detail cache key', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: DETAIL_DTO } as never)
    const { queryClient, wrapper } = createWrapper()

    const { result } = renderHook(() => useAssetDetail('asset-2'), {
      wrapper,
    })

    await waitFor(() => {
      expect(result.current.data).toBeDefined()
    })

    expect(apiClient.get).toHaveBeenCalledWith('/assets/asset-2')
    expect(result.current.data).toEqual({
      id: 'asset-2',
      assetNumber: 'AST-002',
      name: 'Pump two',
      categoryId: 'cat-2',
      status: 'needs_maintenance',
      location: { lat: 24.72, lng: 46.68 },
      photoUrl: '/assets/asset-2/photo',
      notes: 'Check the valve before inspection.',
      createdByUserId: 'user-1',
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-01-16T10:00:00.000Z',
    })
    expect(
      queryClient
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toContainEqual(['assets', 'detail', 'asset-2'])
  })

  it('fetches details only while a marker is selected', () => {
    const { wrapper } = createWrapper()

    renderHook(() => useAssetDetail(null), { wrapper })

    expect(apiClient.get).not.toHaveBeenCalled()
  })

  it('keeps the map feed data when the details request fails', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (url) => {
      if (url === '/assets/map') {
        return { data: MAP_DTO } as never
      }
      throw new Error('detail failed')
    })
    const { wrapper } = createWrapper()

    const { result } = renderHook(
      () => ({
        map: useMapAssets({}),
        detail: useAssetDetail('asset-2'),
      }),
      { wrapper },
    )

    await waitFor(() => {
      expect(result.current.detail.isError).toBe(true)
      expect(result.current.map.data).toHaveLength(1)
    })
    expect(result.current.map.isError).toBe(false)
  })

  it('normalizes the detail fetch directly', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: DETAIL_DTO } as never)

    const detail = await fetchAssetDetail('asset-2')

    expect(detail.categoryId).toBe('cat-2')
    expect(detail.location).toEqual({ lat: 24.72, lng: 46.68 })
  })
})

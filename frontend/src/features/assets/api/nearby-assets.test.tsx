import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  fetchNearbyAssets,
  useNearbyAssets,
  type NearbyAssetItem,
  type NearbyAssetsParams,
} from './nearby-assets'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
  },
}))

const CATEGORY_ID = '0192f3a4-2222-7000-8000-000000000002'
const OTHER_CATEGORY_ID = '0192f3a4-3333-7000-8000-000000000003'
const ASSET_ID = '0192f3a4-1111-7000-8000-000000000001'

const ITEMS: NearbyAssetItem[] = [
  {
    id: '0192f3a4-4444-7000-8000-000000000004',
    assetNumber: 'AST-000010',
    name: 'Street light 10',
    distanceMeters: 6.4,
  },
]

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

function apiResponse(items: NearbyAssetItem[] = ITEMS) {
  return { data: { items } }
}

function lastRequestParams(callIndex: number) {
  const [, config] = vi.mocked(apiClient.get).mock.calls[callIndex]
  return config?.params as Record<string, unknown>
}

describe('nearby-assets API and hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests /assets/nearby with backend parameter names and optional excludeAssetId', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(apiResponse() as never)
    const signal = new AbortController().signal
    const params: NearbyAssetsParams = {
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: CATEGORY_ID,
      excludeAssetId: ASSET_ID,
    }

    await expect(fetchNearbyAssets(params, signal)).resolves.toEqual(ITEMS)
    expect(apiClient.get).toHaveBeenCalledWith('/assets/nearby', {
      params: {
        latitude: 24.7136,
        longitude: 46.6753,
        categoryId: CATEGORY_ID,
        excludeAssetId: ASSET_ID,
      },
      signal,
    })
  })

  it('omits excludeAssetId when no asset is being edited', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(apiResponse() as never)

    await fetchNearbyAssets({
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: CATEGORY_ID,
    })

    expect(apiClient.get).toHaveBeenCalledWith('/assets/nearby', {
      params: {
        latitude: 24.7136,
        longitude: 46.6753,
        categoryId: CATEGORY_ID,
      },
      signal: undefined,
    })
  })

  it('stays idle without a category, missing point, or a point outside KSA', async () => {
    const initialProps: { categoryId?: string | null } = {
      categoryId: undefined,
    }
    const { result, rerender, unmount } = renderHook(
      ({ categoryId }: { categoryId?: string | null }) =>
        useNearbyAssets({
          location: { lat: 24.7136, lng: 46.6753 },
          categoryId,
        }),
      { wrapper: createWrapper(), initialProps },
    )

    expect(result.current.rawReady).toBe(false)
    expect(result.current.params).toBeNull()
    expect(result.current.fetchStatus).toBe('idle')
    expect(apiClient.get).not.toHaveBeenCalled()

    rerender({ categoryId: CATEGORY_ID })
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(1))
    expect(lastRequestParams(0)).toEqual({
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: CATEGORY_ID,
    })
    unmount()

    vi.mocked(apiClient.get).mockClear()
    const outside = renderHook(
      () =>
        useNearbyAssets({
          location: { lat: 40, lng: 2 },
          categoryId: CATEGORY_ID,
        }),
      { wrapper: createWrapper() },
    )
    expect(outside.result.current.rawReady).toBe(false)
    expect(apiClient.get).not.toHaveBeenCalled()
    outside.unmount()

    const nonFinite = renderHook(
      () =>
        useNearbyAssets({
          location: { lat: Number.NaN, lng: 46.6753 },
          categoryId: CATEGORY_ID,
        }),
      { wrapper: createWrapper() },
    )
    expect(nonFinite.result.current.rawReady).toBe(false)
    expect(apiClient.get).not.toHaveBeenCalled()
    nonFinite.unmount()

    const missingLocation = renderHook(
      () =>
        useNearbyAssets({
          location: null,
          categoryId: CATEGORY_ID,
        }),
      { wrapper: createWrapper() },
    )
    expect(missingLocation.result.current.rawReady).toBe(false)
    expect(apiClient.get).not.toHaveBeenCalled()
  })

  it('debounces coordinate changes and ignores stale responses', async () => {
    const secondResponse = Promise.resolve(
      apiResponse([
        {
          id: 'second',
          assetNumber: 'AST-000002',
          name: 'Second asset',
          distanceMeters: 9,
        },
      ]) as never,
    )
    const thirdResponse = Promise.resolve(
      apiResponse([
        {
          id: 'third',
          assetNumber: 'AST-000003',
          name: 'Third asset',
          distanceMeters: 4,
        },
      ]) as never,
    )
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce(apiResponse() as never)
      .mockReturnValueOnce(secondResponse)
      .mockReturnValueOnce(thirdResponse)

    const wrapper = createWrapper()
    const { result, rerender } = renderHook(
      ({ lat, lng, categoryId }) =>
        useNearbyAssets({
          location: { lat, lng },
          categoryId,
          excludeAssetId: ASSET_ID,
        }),
      {
        wrapper,
        initialProps: {
          lat: 24.7136,
          lng: 46.6753,
          categoryId: CATEGORY_ID,
        },
      },
    )

    await waitFor(() => expect(result.current.data).toEqual(ITEMS))
    expect(apiClient.get).toHaveBeenCalledTimes(1)
    expect(lastRequestParams(0)).toEqual({
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: CATEGORY_ID,
      excludeAssetId: ASSET_ID,
    })

    // Moving the coordinate marks the check as debouncing and hides the old
    // result state until the new debounced parameters are requested.
    rerender({ lat: 24.72, lng: 46.68, categoryId: CATEGORY_ID })
    expect(result.current.isDebouncing).toBe(true)
    expect(apiClient.get).toHaveBeenCalledTimes(1)

    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(2))
    expect(lastRequestParams(1)).toEqual({
      latitude: 24.72,
      longitude: 46.68,
      categoryId: CATEGORY_ID,
      excludeAssetId: ASSET_ID,
    })

    // A third request starts before the second returns. When the older
    // response resolves late, the current data must remain from the latest.
    rerender({ lat: 24.73, lng: 46.69, categoryId: CATEGORY_ID })
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(3))
    expect(lastRequestParams(2)).toEqual({
      latitude: 24.73,
      longitude: 46.69,
      categoryId: CATEGORY_ID,
      excludeAssetId: ASSET_ID,
    })

    await waitFor(() =>
      expect(result.current.data?.map((item) => item.id)).toEqual(['third']),
    )
    await act(async () => {
      await secondResponse
    })
    expect(result.current.data?.map((item) => item.id)).toEqual(['third'])
    expect(result.current.params).toEqual({
      latitude: 24.73,
      longitude: 46.69,
      categoryId: CATEGORY_ID,
      excludeAssetId: ASSET_ID,
    })
  })

  it('refetches after debouncing when the category changes', async () => {
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce(apiResponse() as never)
      .mockResolvedValueOnce(apiResponse([]) as never)

    const { result, rerender } = renderHook(
      ({ categoryId }) =>
        useNearbyAssets({
          location: { lat: 24.7136, lng: 46.6753 },
          categoryId,
        }),
      {
        wrapper: createWrapper(),
        initialProps: { categoryId: CATEGORY_ID },
      },
    )

    await waitFor(() => expect(result.current.data).toEqual(ITEMS))

    rerender({ categoryId: OTHER_CATEGORY_ID })
    expect(result.current.isDebouncing).toBe(true)
    expect(apiClient.get).toHaveBeenCalledTimes(1)

    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(2))
    expect(lastRequestParams(1)).toEqual({
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: OTHER_CATEGORY_ID,
    })
    await waitFor(() => expect(result.current.data).toEqual([]))
  })

  it('exposes request failures without retrying indefinitely', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('network down'))

    const { result } = renderHook(
      () =>
        useNearbyAssets({
          location: { lat: 24.7136, lng: 46.6753 },
          categoryId: CATEGORY_ID,
        }),
      { wrapper: createWrapper() },
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(apiClient.get).toHaveBeenCalledTimes(1)
  })
})

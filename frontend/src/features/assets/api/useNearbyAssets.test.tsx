import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { fetchNearbyAssets } from './assets.api'
import { useNearbyAssets } from './useNearbyAssets'
import type { NearbyAsset, NearbyAssetParams } from '../types'

vi.mock('./assets.api', () => ({
  fetchNearbyAssets: vi.fn(),
}))

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const first: NearbyAssetParams = { lat: 24.7136, lng: 46.6753 }
const second: NearbyAssetParams = { lat: 24.72, lng: 46.68 }

const firstItems: NearbyAsset[] = [
  {
    id: '0192f3a4-1111-7000-8000-000000000001',
    assetNumber: 'AST-000001',
    name: 'First asset',
    status: 'good',
    distanceMeters: 10,
  },
]

const secondItems: NearbyAsset[] = [
  {
    id: '0192f3a4-2222-7000-8000-000000000002',
    assetNumber: 'AST-000002',
    name: 'Second asset',
    status: 'needs_maintenance',
    distanceMeters: 25,
  },
]

describe('useNearbyAssets', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('keeps only the latest coordinates and returns a typed distance list', async () => {
    let resolveFirst!: (value: NearbyAsset[]) => void
    vi.mocked(fetchNearbyAssets)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve
          }),
      )
      .mockResolvedValueOnce(secondItems)

    const { result, rerender } = renderHook(
      ({ params }: { params: NearbyAssetParams }) => useNearbyAssets(params),
      { wrapper, initialProps: { params: first } },
    )

    await waitFor(() => expect(fetchNearbyAssets).toHaveBeenCalledWith(first))

    rerender({ params: second })
    await waitFor(() => expect(result.current.data).toEqual(secondItems))
    expectTypeOf(result.current.data).toEqualTypeOf<NearbyAsset[] | undefined>()

    // A slow response for the old coordinates must not replace the latest one.
    await act(async () => {
      resolveFirst(firstItems)
    })

    expect(result.current.data).toEqual(secondItems)
  })
})

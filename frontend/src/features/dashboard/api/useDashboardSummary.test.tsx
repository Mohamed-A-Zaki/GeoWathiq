import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dashboardKeys } from '@/shared/lib/query/keys'
import { fetchDashboardSummary } from './dashboard.api'
import { useDashboardSummary } from './useDashboardSummary'
import type { DashboardSummary } from '../types'

vi.mock('./dashboard.api', () => ({
  fetchDashboardSummary: vi.fn(),
}))

const SUMMARY: DashboardSummary = {
  total: 1,
  byStatus: [
    { status: 'good', count: 1 },
    { status: 'needs_maintenance', count: 0 },
    { status: 'out_of_service', count: 0 },
  ],
  byCategory: [
    {
      categoryId: 'cat-light',
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
      count: 1,
    },
  ],
}

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  return { queryClient, wrapper }
}

describe('useDashboardSummary', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('uses the [dashboard, summary] query key and returns the summary', async () => {
    vi.mocked(fetchDashboardSummary).mockResolvedValueOnce(SUMMARY)
    const { queryClient, wrapper } = setup()
    const { result } = renderHook(() => useDashboardSummary(), { wrapper })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })

    expect(dashboardKeys.summary()).toEqual(['dashboard', 'summary'])
    expect(result.current.data).toEqual(SUMMARY)
    expect(fetchDashboardSummary).toHaveBeenCalledTimes(1)
    expect(
      queryClient
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toContainEqual(['dashboard', 'summary'])
  })
})

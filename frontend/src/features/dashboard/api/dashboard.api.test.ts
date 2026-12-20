import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import { fetchDashboardSummary } from './dashboard.api'
import type { DashboardSummary } from '../types'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
  },
}))

const SUMMARY: DashboardSummary = {
  total: 3,
  byStatus: [
    { status: 'good', count: 2 },
    { status: 'needs_maintenance', count: 1 },
    { status: 'out_of_service', count: 0 },
  ],
  byCategory: [
    {
      categoryId: 'cat-light',
      nameAr: 'أعمدة الإنارة',
      nameEn: 'Light poles',
      count: 3,
    },
  ],
}

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('dashboard API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads GET /dashboard/summary and returns the summary', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(SUMMARY))

    await expect(fetchDashboardSummary()).resolves.toEqual(SUMMARY)
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/summary')
  })
})

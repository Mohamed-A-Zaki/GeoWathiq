import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../types/api'

const STALE_TIME_MS = 30_000

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiError &&
    error.status !== undefined &&
    error.status >= 400 &&
    error.status < 500
  ) {
    return false
  }

  return failureCount < 1
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      retry: shouldRetry,
    },
    mutations: {
      retry: false,
    },
  },
})

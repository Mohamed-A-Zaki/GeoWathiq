import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@/shared/lib/query/query-client'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { apiClient } from './client'

const originalAdapter = apiClient.defaults.adapter

const SIGNED_IN_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'system_admin',
  mustChangePassword: false,
}

function respondWith(status: number): void {
  apiClient.defaults.adapter = async (config) => {
    const response: AxiosResponse = {
      data: {
        error: {
          code: status === 401 ? 'UNAUTHORIZED' : 'SERVER_ERROR',
          message: status === 401 ? 'Unauthorized' : 'Internal server error',
        },
      },
      status,
      statusText: status === 401 ? 'Unauthorized' : 'Internal Server Error',
      headers: {},
      config: config as InternalAxiosRequestConfig,
    }

    throw new AxiosError(
      'Request failed',
      'ERR_BAD_RESPONSE',
      config as InternalAxiosRequestConfig,
      undefined,
      response,
    )
  }
}

describe('apiClient session handling', () => {
  let clearSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    useSessionStore.setState({ user: SIGNED_IN_USER, status: 'authenticated' })
    queryClient.clear()
    queryClient.setQueryData(['assets'], [{ id: 'asset-1' }])
    clearSpy = vi.spyOn(queryClient, 'clear')
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
    clearSpy.mockRestore()
    queryClient.clear()
  })

  it('ends the session and clears cached data on a data-request 401', async () => {
    respondWith(401)

    await expect(apiClient.get('/assets')).rejects.toBeInstanceOf(ApiError)

    expect(useSessionStore.getState()).toMatchObject({
      user: null,
      status: 'anonymous',
    })
    expect(clearSpy).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(['assets'])).toBeUndefined()
  })

  it('keeps the session on a login 401', async () => {
    respondWith(401)

    await expect(
      apiClient.post('/auth/login', {
        email: 'admin@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toBeInstanceOf(ApiError)

    expect(useSessionStore.getState()).toMatchObject({
      user: SIGNED_IN_USER,
      status: 'authenticated',
    })
    expect(clearSpy).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['assets'])).toBeDefined()
  })

  it('keeps the session on a non-401 failure', async () => {
    respondWith(500)

    await expect(apiClient.get('/assets')).rejects.toBeInstanceOf(ApiError)

    expect(useSessionStore.getState()).toMatchObject({
      user: SIGNED_IN_USER,
      status: 'authenticated',
    })
    expect(clearSpy).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['assets'])).toBeDefined()
  })
})

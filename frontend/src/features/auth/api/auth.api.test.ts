import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import { ApiError } from '@/shared/types/api'
import { fetchMe, signIn, signOut } from './auth.api'

const originalAdapter = apiClient.defaults.adapter

const USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Field Inspector',
  username: 'field.inspector',
  role: 'viewer',
  status: 'active',
} as const

interface CapturedRequest {
  method?: string
  url?: string
  data?: unknown
}

let captured: CapturedRequest[]

function mockResponse(status: number, data?: unknown): void {
  apiClient.defaults.adapter = async (config) => {
    captured.push({
      method: config.method,
      url: config.url,
      data: config.data,
    })

    const response: AxiosResponse = {
      data,
      status,
      statusText: status < 400 ? 'OK' : 'Error',
      headers: {},
      config: config as InternalAxiosRequestConfig,
    }

    if (status >= 400) {
      throw new AxiosError(
        'Request failed',
        'ERR_BAD_RESPONSE',
        config as InternalAxiosRequestConfig,
        undefined,
        response,
      )
    }

    return response
  }
}

describe('auth api', () => {
  beforeEach(() => {
    captured = []
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('restores the session from GET /auth/me with a flat user', async () => {
    mockResponse(200, USER)

    await expect(fetchMe()).resolves.toEqual(USER)
    expect(captured[0]).toMatchObject({ method: 'get', url: '/auth/me' })
  })

  it('signs in with POST /auth/sign-in and returns the wrapped user', async () => {
    mockResponse(200, { user: USER })

    await expect(
      signIn({ username: 'field.inspector', password: 'secret-password' }),
    ).resolves.toEqual({ user: USER })
    expect(captured[0]).toMatchObject({
      method: 'post',
      url: '/auth/sign-in',
    })
    expect(JSON.parse(String(captured[0].data))).toEqual({
      username: 'field.inspector',
      password: 'secret-password',
    })
  })

  it('normalizes every 401 sign-in response to INVALID_CREDENTIALS', async () => {
    mockResponse(401, {
      error: {
        code: 'UNAUTHORIZED',
        message: 'Unauthorized',
      },
    })

    const error = await signIn({
      username: 'unknown.user',
      password: 'secret-password',
    }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    })
  })

  it('signs out with POST /auth/sign-out', async () => {
    mockResponse(204)

    await expect(signOut()).resolves.toBeUndefined()
    expect(captured[0]).toMatchObject({
      method: 'post',
      url: '/auth/sign-out',
    })
  })
})

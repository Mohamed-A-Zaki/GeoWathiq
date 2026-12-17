import type { AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/client'
import {
  createUser,
  fetchUsers,
  resetUserPassword,
  updateUser,
} from './users.api'
import type { CreateUserPayload, User } from '../types'

vi.mock('@/shared/lib/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

const user: User = {
  id: '0192f3a4-1111-7000-8000-000000000001',
  name: 'Field Inspector',
  username: 'field.inspector',
  role: 'viewer',
  status: 'active',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

function response<T>(data: T): AxiosResponse<T> {
  return { data } as AxiosResponse<T>
}

describe('users API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads one page with page, sort, and order but never sends pageSize', async () => {
    const result = {
      items: [user],
      meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 },
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(
      fetchUsers({ page: 2, pageSize: 10, sort: 'name', order: 'asc' }),
    ).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/users', {
      params: { page: 2, sort: 'name', order: 'asc' },
    })
  })

  it('omits list parameters that were not requested', async () => {
    const result = {
      items: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(response(result))

    await expect(fetchUsers()).resolves.toEqual(result)
    expect(apiClient.get).toHaveBeenCalledWith('/users', { params: {} })
  })

  it('creates an account and returns the flat account response', async () => {
    const payload: CreateUserPayload = {
      name: 'Field Inspector',
      username: 'field.inspector',
      password: 'ExamplePass1',
      role: 'viewer',
    }
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(user))

    await expect(createUser(payload)).resolves.toEqual(user)
    expect(apiClient.post).toHaveBeenCalledWith('/users', payload)
    expect(payload).not.toHaveProperty('status')
  })

  it('updates an account with a password-free PATCH payload', async () => {
    const payload = {
      name: 'Updated Name',
      username: 'updated.user',
      role: 'system_admin' as const,
      status: 'inactive' as const,
    }
    vi.mocked(apiClient.patch).mockResolvedValueOnce(
      response({ ...user, ...payload }),
    )

    await expect(updateUser(user.id, payload)).resolves.toEqual({
      ...user,
      ...payload,
    })
    expect(apiClient.patch).toHaveBeenCalledWith(`/users/${user.id}`, payload)
    expect(payload).not.toHaveProperty('password')
  })

  it('resets a password through the dedicated reset endpoint', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce(response(undefined))

    await expect(
      resetUserPassword(user.id, { newPassword: 'NewPass123' }),
    ).resolves.toBeUndefined()
    expect(apiClient.post).toHaveBeenCalledWith(
      `/users/${user.id}/reset-password`,
      { newPassword: 'NewPass123' },
    )
  })

  it('exposes no account delete operation', async () => {
    const api = await import('./users.api')

    expect('deleteUser' in api).toBe(false)
    expect('deleteAccount' in api).toBe(false)
  })
})

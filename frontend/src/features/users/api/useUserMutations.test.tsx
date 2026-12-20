import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createUser,
  fetchUsers,
  resetUserPassword,
  updateUser,
} from './users.api'
import { usersKeys } from './users.keys'
import { useCreateUser } from './useCreateUser'
import { useResetPassword } from './useResetPassword'
import { useUpdateUser } from './useUpdateUser'
import { useUsers } from './useUsers'
import type { User } from '../types'

vi.mock('./users.api', () => ({
  fetchUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  resetUserPassword: vi.fn(),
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

  return { queryClient, invalidate, wrapper }
}

describe('user queries and mutations', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('reads accounts with the list parameters in the query key', async () => {
    const result = {
      items: [user],
      meta: { page: 2, pageSize: 10, total: 25, totalPages: 3 },
    }
    vi.mocked(fetchUsers).mockResolvedValueOnce(result)
    const { queryClient, wrapper } = setup()
    const params = {
      page: 2,
      pageSize: 10,
      sort: 'name' as const,
      order: 'asc' as const,
    }

    const { result: hook } = renderHook(() => useUsers(params), { wrapper })

    await act(async () => {
      await hook.current.refetch()
    })

    expect(fetchUsers).toHaveBeenCalledWith(params)
    expect(queryClient.getQueryData(usersKeys.list(params))).toEqual(result)
  })

  it('invalidates every users query after create', async () => {
    vi.mocked(createUser).mockResolvedValueOnce(user)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useCreateUser(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        name: user.name,
        username: user.username,
        password: 'ExamplePass1',
        role: 'viewer',
      })
    })

    expect(invalidate).toHaveBeenCalledWith({ queryKey: usersKeys.all })
  })

  it('invalidates every users query after update', async () => {
    vi.mocked(updateUser).mockResolvedValueOnce({ ...user, status: 'inactive' })
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useUpdateUser(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: user.id,
        name: user.name,
        username: user.username,
        role: 'viewer',
        status: 'inactive',
      })
    })

    expect(invalidate).toHaveBeenCalledWith({ queryKey: usersKeys.all })
  })

  it('invalidates every users query after a password reset', async () => {
    vi.mocked(resetUserPassword).mockResolvedValueOnce(undefined)
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useResetPassword(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        id: user.id,
        newPassword: 'NewPass123',
      })
    })

    expect(resetUserPassword).toHaveBeenCalledWith(user.id, {
      newPassword: 'NewPass123',
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: usersKeys.all })
  })
})

import { useQuery } from '@tanstack/react-query'
import type { UserListParams } from '../types'
import { fetchUsers } from './users.api'
import { usersKeys } from './users.keys'

/** One page of accounts for the accounts screen (TDR-006, ARCH-032). */
export function useUsers(params: UserListParams = {}) {
  return useQuery({
    queryKey: usersKeys.list(params),
    queryFn: () => fetchUsers(params),
  })
}

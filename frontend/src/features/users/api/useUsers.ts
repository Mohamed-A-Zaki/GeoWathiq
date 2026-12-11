import { useQuery } from '@tanstack/react-query'
import { fetchUsers } from './users.api'
import { usersKeys } from './users.keys'

/** Server list of accounts for the users screen (TDR-006, ARCH-032). */
export function useUsers() {
  return useQuery({
    queryKey: usersKeys.list(),
    queryFn: fetchUsers,
  })
}

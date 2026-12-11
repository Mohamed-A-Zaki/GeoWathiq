import { useQuery } from '@tanstack/react-query'
import { fetchCategories } from './categories.api'
import { categoriesKeys } from './categories.keys'

/** Server list of categories for the categories screen (TDR-006, ARCH-032). */
export function useCategories() {
  return useQuery({
    queryKey: categoriesKeys.list(),
    queryFn: fetchCategories,
  })
}

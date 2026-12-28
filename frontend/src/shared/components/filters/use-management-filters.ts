import { startTransition, useEffect, useEffectEvent, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getAssetDateError } from '@/shared/lib/asset-filter-params'

const dateKeys = [
  'createdFrom',
  'createdTo',
  'updatedFrom',
  'updatedTo',
] as const
type Dates = Partial<Record<(typeof dateKeys)[number], string>>

function validDates(params: URLSearchParams): Dates {
  const dates: Dates = {}
  for (const [start, end] of [
    ['createdFrom', 'createdTo'],
    ['updatedFrom', 'updatedTo'],
  ] as const) {
    const from = params.get(start) ?? ''
    const to = params.get(end) ?? ''
    if (!getAssetDateError({ from, to })) {
      if (from) dates[start] = from
      if (to) dates[end] = to
    }
  }
  return dates
}

/** Keep text out of browser history. Only validated, non-text filters use the URL. */
export function useManagementFilters(keys: readonly string[]) {
  const [params, setParams] = useSearchParams()
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [reset, setReset] = useState(0)
  const dates = validDates(params)
  function update(values: Record<string, string>) {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }
  const commit = useEffectEvent((text: string) => {
    if (text === search) return
    startTransition(() => {
      setSearch(text)
      update({})
    })
  })
  useEffect(() => {
    const handle = setTimeout(() => commit(input.trim()), 150)
    return () => clearTimeout(handle)
  }, [input])
  function clear() {
    setInput('')
    setSearch('')
    setReset((value) => value + 1)
    update(
      Object.fromEntries(
        [...dateKeys, ...keys, 'search'].map((key) => [key, '']),
      ),
    )
  }
  return {
    input,
    setInput,
    update,
    clear,
    reset,
    dates,
    query: { ...dates, ...(search ? { search } : {}) },
  }
}

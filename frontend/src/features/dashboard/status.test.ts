import { describe, expect, it } from 'vitest'
import { orderedStatusCounts, statusLabelKey } from './status'

describe('dashboard status helpers', () => {
  it('returns all three statuses in fixed order and fills missing counts with 0', () => {
    expect(
      orderedStatusCounts([
        { status: 'out_of_service', count: 2 },
        { status: 'good', count: 4 },
      ]),
    ).toEqual([
      { status: 'good', count: 4 },
      { status: 'needs_maintenance', count: 0 },
      { status: 'out_of_service', count: 2 },
    ])
  })

  it('maps each status to its shared localized label key', () => {
    expect(statusLabelKey('good')).toBe('filters.status.good')
    expect(statusLabelKey('needs_maintenance')).toBe(
      'filters.status.needsMaintenance',
    )
    expect(statusLabelKey('out_of_service')).toBe('filters.status.outOfService')
  })
})

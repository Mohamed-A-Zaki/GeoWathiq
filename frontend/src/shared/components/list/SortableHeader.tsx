import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'

export interface SortableHeaderProps {
  label: string
  ariaLabel: string
  active: boolean
  order: 'asc' | 'desc'
  onSort: () => void
}

/**
 * Sortable table-header control. Feature tables pass their translated label
 * and accessible name; the surrounding TableHead keeps aria-sort (DS-016).
 */
export function SortableHeader({
  label,
  ariaLabel,
  active,
  order,
  onSort,
}: SortableHeaderProps) {
  const Icon = !active ? ChevronsUpDown : order === 'asc' ? ArrowUp : ArrowDown

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] text-start font-medium"
      aria-label={ariaLabel}
      onClick={onSort}
    >
      <span>{label}</span>
      <Icon
        className={
          active ? 'size-3.5 text-foreground' : 'size-3.5 text-muted-foreground'
        }
        aria-hidden="true"
      />
    </button>
  )
}

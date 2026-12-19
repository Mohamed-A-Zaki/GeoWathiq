import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'

export interface SortableHeaderProps {
  label: string
  ariaLabel: string
  active: boolean
  order: 'asc' | 'desc'
  onSort: () => void
}

/**
 * Sortable table-header control (DS-016, DS-040). Feature tables pass their
 * translated label and accessible name; the surrounding TableHead keeps
 * aria-sort.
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
      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] text-start font-semibold text-[var(--table-header-fg)] transition-colors duration-fast hover:text-[var(--color-primary-700)]"
      aria-label={ariaLabel}
      onClick={onSort}
    >
      <span>{label}</span>
      <Icon
        className={
          active
            ? 'size-3.5 text-[var(--color-text-secondary)]'
            : 'size-3.5 text-[var(--color-text-muted)]'
        }
        aria-hidden="true"
      />
    </button>
  )
}

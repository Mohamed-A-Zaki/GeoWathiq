import type { ReactNode } from 'react'
import { Inbox, type LucideIcon } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

export interface EmptyStateProps {
  /** Localized message explaining why the list is empty. */
  message: string
  /** Optional icon; defaults to the shared inbox empty glyph (DS-038). */
  icon?: LucideIcon
  /** Optional primary action (for example clear filters or add). */
  action?: ReactNode
  className?: string
}

/**
 * Explicit empty state (DS-038, DS-040): circular icon, localized text, and an
 * optional action such as clearing filters. Lists show no pagination controls
 * alongside it.
 */
export function EmptyState({
  message,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-default)] p-[var(--empty-padding)] text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mb-2.5 inline-flex size-[var(--empty-icon-size)] items-center justify-center rounded-full bg-[var(--empty-icon-bg)] text-[var(--empty-icon-fg)]"
      >
        <Icon aria-hidden="true" className="size-[var(--icon-size-lg)]" />
      </span>
      <p className="max-w-[var(--empty-text-max-width)] text-[length:var(--empty-text-size)] leading-relaxed text-[var(--color-text-muted)]">
        {message}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}

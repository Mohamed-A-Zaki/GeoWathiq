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
 * Explicit empty state (DS-038): icon, localized text, and an optional action
 * such as clearing filters. Lists show no pagination controls alongside it.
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
        'flex flex-col items-center gap-3 rounded-[var(--radius-md)] border border-dashed p-8 text-center text-sm text-muted-foreground',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-8" />
      <p>{message}</p>
      {action}
    </div>
  )
}

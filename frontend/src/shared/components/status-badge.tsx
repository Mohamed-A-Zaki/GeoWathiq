import type { ComponentProps } from 'react'
import {
  CircleCheck,
  CircleX,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { cn } from '@/shared/lib/cn'

export type StatusBadgeVariant = 'good' | 'maintenance' | 'out' | 'info'

interface StatusBadgeStyle {
  icon: LucideIcon
  className: string
}

/*
 * Asset status must never be communicated by color alone (DS-007, DS-017).
 * Every variant pairs a status token with a Lucide icon and visible text.
 * The label is supplied by the caller so it can be localized (TASK-010).
 */
const STATUS_STYLES: Record<StatusBadgeVariant, StatusBadgeStyle> = {
  good: {
    icon: CircleCheck,
    className: 'bg-[var(--badge-bg-good)] text-[var(--badge-fg-good)]',
  },
  maintenance: {
    icon: TriangleAlert,
    className:
      'bg-[var(--badge-bg-maintenance)] text-[var(--badge-fg-maintenance)]',
  },
  out: {
    icon: CircleX,
    className: 'bg-[var(--badge-bg-out)] text-[var(--badge-fg-out)]',
  },
  info: {
    icon: Info,
    className:
      'bg-[var(--color-status-info-bg)] text-[var(--color-status-info-fg)]',
  },
}

export interface StatusBadgeProps extends Omit<
  ComponentProps<typeof Badge>,
  'variant'
> {
  /** Which status token set and icon to render. */
  status: StatusBadgeVariant
  /** Localized status text shown next to the icon. */
  label: string
}

export function StatusBadge({
  status,
  label,
  className,
  ...props
}: StatusBadgeProps) {
  const { icon: Icon, className: statusClassName } = STATUS_STYLES[status]

  return (
    <Badge
      data-status={status}
      variant="outline"
      className={cn(
        'gap-1 rounded-[var(--badge-radius)] border-transparent font-medium',
        statusClassName,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="size-3" />
      <span>{label}</span>
    </Badge>
  )
}

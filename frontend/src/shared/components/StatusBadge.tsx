/* eslint-disable react-refresh/only-export-components */
import type { ComponentProps } from 'react'
import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Info,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/ui/badge'
import { cn } from '@/shared/lib/cn'

/** Canonical badge variants from the design system (DS-017, DS-040). */
export type StatusBadgeVariant =
  'good' | 'maintenance' | 'out' | 'info' | 'active' | 'inactive'

/**
 * The API asset status aliases are accepted at the boundary so callers can
 * pass a server status directly (DS-007, DS-017).
 */
export type StatusBadgeStatus =
  StatusBadgeVariant | 'needs_maintenance' | 'out_of_service'

export interface StatusBadgeStyle {
  icon: LucideIcon
  className: string
  labelKey: string
}

const STATUS_STYLES: Record<StatusBadgeVariant, StatusBadgeStyle> = {
  good: {
    icon: CircleCheck,
    className:
      'border-[var(--badge-border-good)] bg-[var(--badge-bg-good)] text-[var(--badge-fg-good)]',
    labelKey: 'status.good',
  },
  maintenance: {
    icon: Wrench,
    className:
      'border-[var(--badge-border-maintenance)] bg-[var(--badge-bg-maintenance)] text-[var(--badge-fg-maintenance)]',
    labelKey: 'status.maintenance',
  },
  out: {
    icon: CircleX,
    className:
      'border-[var(--badge-border-out)] bg-[var(--badge-bg-out)] text-[var(--badge-fg-out)]',
    labelKey: 'status.out',
  },
  info: {
    icon: Info,
    className:
      'border-[var(--badge-border-info)] bg-[var(--badge-bg-info)] text-[var(--badge-fg-info)]',
    labelKey: 'status.info',
  },
  active: {
    icon: CircleCheck,
    className:
      'border-[var(--badge-border-active)] bg-[var(--badge-bg-active)] text-[var(--badge-fg-active)]',
    labelKey: 'status.active',
  },
  inactive: {
    icon: CircleMinus,
    className:
      'border-[var(--badge-border-inactive)] bg-[var(--badge-bg-inactive)] text-[var(--badge-fg-inactive)]',
    labelKey: 'status.inactive',
  },
}

const STATUS_ALIASES: Record<StatusBadgeStatus, StatusBadgeVariant> = {
  good: 'good',
  maintenance: 'maintenance',
  needs_maintenance: 'maintenance',
  out: 'out',
  out_of_service: 'out',
  info: 'info',
  active: 'active',
  inactive: 'inactive',
}

export function normalizeStatus(status: StatusBadgeStatus): StatusBadgeVariant {
  return STATUS_ALIASES[status]
}

export interface StatusBadgeProps extends Omit<
  ComponentProps<typeof Badge>,
  'variant'
> {
  /** Which status token set and glyph to render. */
  status: StatusBadgeStatus
  /** Optional localized status text; defaults to the shared common status key. */
  label?: string
}

/**
 * Status badge with a distinct color token, border, glyph, and visible
 * localized text (DS-007, DS-017, DS-040). Status is never communicated by
 * color alone.
 */
export function StatusBadge({
  status,
  label,
  className,
  ...props
}: StatusBadgeProps) {
  const { t } = useTranslation('common')
  const variant = normalizeStatus(status)
  const {
    icon: Icon,
    className: statusClassName,
    labelKey,
  } = STATUS_STYLES[variant]

  return (
    <Badge
      data-status={variant}
      variant="outline"
      className={cn(
        'gap-[var(--badge-gap)] rounded-[var(--badge-radius)] font-semibold',
        statusClassName,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="size-3" />
      <span>{label ?? t(labelKey)}</span>
    </Badge>
  )
}

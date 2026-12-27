import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getCurrentLanguage } from '@/shared/i18n'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'

interface PageHeaderBackProps {
  to: string
  label: string
}

/**
 * Icon-only back control for a detail or form page (DS-026, DS-040). The
 * accessible name comes from `aria-label`; the arrow mirrors with the page
 * direction (DS-018).
 */
export function PageHeaderBack({ to, label }: PageHeaderBackProps) {
  // The compiler must re-evaluate the arrow after a language change.
  'use no memo'
  useTranslation()
  const BackIcon = getCurrentLanguage() === 'ar' ? ArrowRight : ArrowLeft

  return (
    <Button
      asChild
      variant="ghost"
      size="icon-sm"
      className="mb-[var(--back-link-margin-bottom)] shrink-0 text-[var(--back-link-fg)] hover:text-[var(--back-link-fg-hover)]"
    >
      <Link to={to} aria-label={label}>
        <BackIcon aria-hidden="true" />
      </Link>
    </Button>
  )
}

interface PageHeaderProps {
  title: string
  subtitle?: string
  backTo?: string
  backLabel?: string
  action?: ReactNode
}

/**
 * One wrapping header row for detail and form pages (DS-026, DS-040): optional
 * back control on the inline-start, title and subtitle, optional action on the
 * inline-end.
 */
export function PageHeader({
  title,
  subtitle,
  backTo,
  backLabel,
  action,
}: PageHeaderProps) {
  const hasBack = Boolean(backTo && backLabel)

  return (
    <header className="mb-[var(--page-head-margin-bottom)] flex flex-wrap items-start justify-between gap-[var(--page-head-gap)]">
      {hasBack && backTo && backLabel ? (
        <PageHeaderBack to={backTo} label={backLabel} />
      ) : null}
      <div className={cn('flex min-w-0 flex-col', hasBack && 'flex-1')}>
        <h1 className="text-[length:var(--page-title-size)] leading-[var(--page-title-line-height)] font-bold text-[var(--color-text-primary)]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-[var(--page-subtitle-margin-top)] max-w-[var(--page-subtitle-max-width)] text-[length:var(--page-subtitle-size)] text-[var(--page-subtitle-fg)]">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? (
        <div
          className={cn(
            'flex items-center gap-[var(--page-actions-gap)]',
            hasBack ? 'shrink-0' : 'min-w-0 flex-wrap',
          )}
        >
          {action}
        </div>
      ) : null}
    </header>
  )
}

import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getCurrentLanguage } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'

interface PageHeaderBackProps {
  to: string
  label: string
}

/**
 * Icon-only back control for a detail or form page (DS-026). The accessible
 * name comes from `aria-label`; the arrow mirrors with the page direction
 * (DS-018).
 */
export function PageHeaderBack({ to, label }: PageHeaderBackProps) {
  // The compiler must re-evaluate the arrow after a language change.
  'use no memo'
  useTranslation()
  const BackIcon = getCurrentLanguage() === 'ar' ? ArrowRight : ArrowLeft

  return (
    <Button asChild variant="ghost" size="icon-sm" className="shrink-0">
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
 * One wrapping header row for detail and form pages (DS-026): optional back
 * control on the inline-start, title and subtitle, optional action on the
 * inline-end.
 */
export function PageHeader({
  title,
  subtitle,
  backTo,
  backLabel,
  action,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start gap-3">
      {backTo && backLabel ? (
        <PageHeaderBack to={backTo} label={backLabel} />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle ? <p className="text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  )
}

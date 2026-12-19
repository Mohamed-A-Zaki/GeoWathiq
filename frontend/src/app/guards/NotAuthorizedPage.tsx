import { LayoutGrid } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'

/**
 * Localized not-authorized view (PRD-007, DS-040). It is rendered inside the
 * authenticated shell for a Viewer opening an admin-only route and never
 * signs the user out or reveals admin data.
 */
export function NotAuthorizedPage() {
  const { t } = useTranslation('auth')

  return (
    <Card className="gap-0">
      <div className="grid min-h-[var(--unauth-min-height)] place-items-center p-[var(--unauth-padding)] text-center">
        <div className="flex flex-col items-center">
          <div className="text-[length:var(--unauth-code-size)] leading-[var(--unauth-code-line-height)] [font-weight:var(--unauth-code-weight)] text-[var(--unauth-code-fg)]">
            403
          </div>
          <h1 className="mt-[var(--spacing-2)] text-[length:var(--unauth-title-size)] font-bold">
            {t('unauthorized.title')}
          </h1>
          <p className="mx-auto mt-[6px] mb-[var(--spacing-4)] max-w-[var(--unauth-text-max-width)] text-[length:var(--unauth-text-size)] text-[var(--color-text-muted)]">
            {t('unauthorized.message')}
          </p>
          <Button asChild>
            <Link to="/">
              <LayoutGrid
                className="size-[var(--icon-size-sm)]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              {t('unauthorized.back')}
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  )
}

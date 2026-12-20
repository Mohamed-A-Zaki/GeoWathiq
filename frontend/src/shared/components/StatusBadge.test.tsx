/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import {
  normalizeStatus,
  StatusBadge,
  type StatusBadgeStatus,
  type StatusBadgeVariant,
} from './StatusBadge'

const themeCss = readFileSync('src/styles/theme.css', 'utf8')

interface BadgeCase {
  status: StatusBadgeStatus
  variant: StatusBadgeVariant
  labelAr: string
  labelEn: string
  iconClass: string
}

const BADGE_CASES: readonly BadgeCase[] = [
  {
    status: 'good',
    variant: 'good',
    labelAr: 'بحالة جيدة',
    labelEn: 'Good',
    iconClass: 'lucide-circle-check',
  },
  {
    status: 'maintenance',
    variant: 'maintenance',
    labelAr: 'يحتاج إلى صيانة',
    labelEn: 'Needs maintenance',
    iconClass: 'lucide-wrench',
  },
  {
    status: 'out',
    variant: 'out',
    labelAr: 'خارج الخدمة',
    labelEn: 'Out of service',
    iconClass: 'lucide-circle-x',
  },
  {
    status: 'info',
    variant: 'info',
    labelAr: 'معلومات',
    labelEn: 'Information',
    iconClass: 'lucide-info',
  },
  {
    status: 'active',
    variant: 'active',
    labelAr: 'نشط',
    labelEn: 'Active',
    iconClass: 'lucide-circle-check',
  },
  {
    status: 'inactive',
    variant: 'inactive',
    labelAr: 'غير نشط',
    labelEn: 'Inactive',
    iconClass: 'lucide-circle-minus',
  },
]

function renderBadge(status: StatusBadgeStatus, label?: string) {
  return render(
    <I18nextProvider i18n={i18n}>
      <StatusBadge status={status} label={label} />
    </I18nextProvider>,
  )
}

describe('StatusBadge', () => {
  afterEach(async () => {
    await i18n.changeLanguage('ar')
  })

  it('renders every variant with its color tokens, glyph, and localized text in both languages', async () => {
    for (const language of ['ar', 'en'] as const) {
      await i18n.changeLanguage(language)

      for (const badgeCase of BADGE_CASES) {
        const { container, unmount } = renderBadge(badgeCase.status)
        const badge = container.querySelector('[data-slot="badge"]')

        expect(badge).not.toBeNull()
        expect(badge).toHaveAttribute('data-status', badgeCase.variant)
        expect(badge).toHaveClass(
          `bg-[var(--badge-bg-${badgeCase.variant})]`,
          `text-[var(--badge-fg-${badgeCase.variant})]`,
        )
        expect(badge).toHaveTextContent(
          language === 'ar' ? badgeCase.labelAr : badgeCase.labelEn,
        )

        const icon = badge?.querySelector(`svg.${badgeCase.iconClass}`)
        expect(icon).not.toBeNull()
        expect(icon).toHaveAttribute('aria-hidden', 'true')

        for (const match of (badge?.className ?? '').matchAll(
          /var\((--[a-z0-9-]+)\)/g,
        )) {
          expect(themeCss).toContain(`${match[1]}:`)
        }

        unmount()
      }
    }
  })

  it('gives the three asset statuses distinct color tokens and glyph shapes and accepts API aliases', async () => {
    await i18n.changeLanguage('en')

    const rendered = (
      ['good', 'needs_maintenance', 'out_of_service'] as const
    ).map((status) => {
      const { container, unmount } = renderBadge(status)
      const badge = container.querySelector('[data-slot="badge"]')
      const icon = badge?.querySelector('svg')
      const result = {
        status: badge?.getAttribute('data-status'),
        className: badge?.className,
        iconClass: icon?.getAttribute('class')?.split(' ')[1],
        text: badge?.textContent,
      }
      unmount()
      return result
    })

    expect(rendered.map((entry) => entry.status)).toEqual([
      'good',
      'maintenance',
      'out',
    ])
    expect(rendered.map((entry) => entry.text)).toEqual([
      'Good',
      'Needs maintenance',
      'Out of service',
    ])
    expect(new Set(rendered.map((entry) => entry.className)).size).toBe(3)
    expect(rendered.map((entry) => entry.iconClass)).toEqual([
      'lucide-circle-check',
      'lucide-wrench',
      'lucide-circle-x',
    ])

    expect(normalizeStatus('needs_maintenance')).toBe('maintenance')
    expect(normalizeStatus('out_of_service')).toBe('out')
  })

  it('accepts an explicit localized label override', async () => {
    await i18n.changeLanguage('en')

    renderBadge('good', 'Operational')

    expect(screen.getByText('Operational')).toBeInTheDocument()
    expect(
      screen.getByText('Operational').closest('[data-slot="badge"]'),
    ).toHaveAttribute('data-status', 'good')
  })
})

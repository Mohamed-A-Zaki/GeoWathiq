import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { MapLegend } from './MapLegend'

function renderLegend() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MapLegend />
    </I18nextProvider>,
  )
}

const EXPECTED_ITEMS = [
  {
    status: 'good',
    label: 'Good',
    modifier: 'geo-map-marker--good',
    glyph: '✓',
  },
  {
    status: 'needs_maintenance',
    label: 'Needs maintenance',
    modifier: 'geo-map-marker--maintenance',
    glyph: '!',
  },
  {
    status: 'out_of_service',
    label: 'Out of service',
    modifier: 'geo-map-marker--out',
    glyph: '×',
  },
] as const

describe('MapLegend', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('always renders all three statuses with color class, glyph, and localized English names', () => {
    renderLegend()

    expect(
      screen.getByRole('heading', { name: 'Status legend' }),
    ).toBeInTheDocument()

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)

    EXPECTED_ITEMS.forEach((expected, index) => {
      const item = items[index]
      expect(item).toHaveAttribute('data-status', expected.status)
      expect(item).toHaveTextContent(expected.label)

      const swatch = item.querySelector('.geo-map-legend__swatch')
      expect(swatch).toHaveClass(expected.modifier)
      expect(swatch).toHaveAttribute('aria-hidden', 'true')

      const glyph = item.querySelector('.geo-map-legend__glyph')
      expect(glyph).toHaveTextContent(expected.glyph)
      expect(glyph).toHaveAttribute('aria-hidden', 'true')
      expect(item.querySelector('svg')).toBeNull()
    })
  })

  it('renders translated Arabic status names plus color class and glyphs without mirroring', async () => {
    await i18n.changeLanguage('ar')
    renderLegend()

    expect(
      screen.getByRole('heading', { name: 'مفتاح الحالات' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('بحالة جيدة')).toBeInTheDocument()
    expect(screen.getByText('يحتاج إلى صيانة')).toBeInTheDocument()
    expect(screen.getByText('خارج الخدمة')).toBeInTheDocument()

    EXPECTED_ITEMS.forEach((expected) => {
      const item = screen
        .getByText(
          expected.status === 'good'
            ? 'بحالة جيدة'
            : expected.status === 'needs_maintenance'
              ? 'يحتاج إلى صيانة'
              : 'خارج الخدمة',
        )
        .closest('li')

      expect(item).not.toBeNull()
      expect(item).toHaveClass('geo-map-legend__item')
      expect(item?.querySelector('.geo-map-legend__swatch')).toHaveClass(
        expected.modifier,
      )
      const glyph = item?.querySelector('.geo-map-legend__glyph')
      expect(glyph).toHaveTextContent(expected.glyph)
      expect(glyph).toHaveAttribute('aria-hidden', 'true')
      expect(item?.querySelector('svg')).toBeNull()
    })

    const legend = screen
      .getByRole('heading', { name: 'مفتاح الحالات' })
      .closest('section')
    expect(legend).not.toBeNull()
    expect(legend).not.toHaveAttribute('dir')
    expect(legend?.getAttribute('style') ?? '').not.toMatch(/transform|scaleX/)
  })

  it('labels the legend section with its title and keeps glyphs decorative', () => {
    renderLegend()

    const heading = screen.getByRole('heading', { name: 'Status legend' })
    const legend = heading.closest('section')
    const titleId = heading.getAttribute('id')

    expect(legend).not.toBeNull()
    expect(titleId).toBeTruthy()
    expect(legend).toHaveAttribute('aria-labelledby', titleId)
    expect(legend?.querySelectorAll('li')).toHaveLength(3)
  })
})

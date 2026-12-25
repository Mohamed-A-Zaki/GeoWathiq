import { render, screen, waitFor } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { PageHeader } from './page-header'

function renderHeader() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <PageHeader
          title="Add asset"
          subtitle="Register a new asset with its photo and location."
          backTo="/assets"
          backLabel="Back to assets"
        />
      </MemoryRouter>
    </I18nextProvider>,
  )
}

function renderActionHeader(
  title = 'Categories',
  actionLabel = 'Add category',
) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <PageHeader
          title={title}
          subtitle="Create and maintain the asset categories."
          action={<button type="button">{actionLabel}</button>}
        />
      </MemoryRouter>
    </I18nextProvider>,
  )
}

describe('PageHeader', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('renders one heading, the subtitle, and an icon-only back link', () => {
    renderHeader()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Add asset',
    )
    expect(
      screen.getByText('Register a new asset with its photo and location.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('banner')).toHaveClass('flex', 'flex-wrap')

    const back = screen.getByRole('link', { name: 'Back to assets' })

    expect(back).toHaveAttribute('href', '/assets')
    expect(back.querySelector('svg.lucide-arrow-left')).not.toBeNull()
    expect(back.textContent).toBe('')
    expect(screen.queryByText('Back to assets')).not.toBeInTheDocument()
  })

  it('mirrors the back arrow in Arabic', async () => {
    renderHeader()

    await i18n.changeLanguage('ar')

    await waitFor(() => {
      expect(
        screen
          .getByRole('link', { name: 'Back to assets' })
          .querySelector('svg.lucide-arrow-right'),
      ).not.toBeNull()
    })
  })

  it('keeps the header wrapping and lets the action slot wrap below the title', () => {
    renderActionHeader()

    const banner = screen.getByRole('banner')
    expect(banner).toHaveClass('flex', 'flex-wrap', 'justify-between')

    const titleBlock = screen.getByRole('heading', { level: 1 }).parentElement
    expect(titleBlock).not.toBeNull()
    expect(titleBlock).not.toHaveClass('flex-1')
    expect(titleBlock).toHaveClass('min-w-0', 'flex', 'flex-col')

    const actionSlot = screen.getByRole('button', {
      name: 'Add category',
    }).parentElement
    expect(actionSlot).not.toBeNull()
    expect(actionSlot).not.toHaveClass('shrink-0')
    expect(actionSlot).toHaveClass(
      'flex',
      'flex-wrap',
      'min-w-0',
      'items-center',
      'gap-[var(--page-actions-gap)]',
    )
  })

  it('keeps the action gap and shrink-0 beside a back link', () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <PageHeader
            title="Asset details"
            subtitle="Read-only details."
            backTo="/assets"
            backLabel="Back to assets"
            action={<button type="button">View on map</button>}
          />
        </MemoryRouter>
      </I18nextProvider>,
    )

    const titleBlock = screen.getByRole('heading', { level: 1 }).parentElement
    expect(titleBlock).toHaveClass('flex', 'min-w-0', 'flex-col', 'flex-1')

    const actionSlot = screen.getByRole('button', {
      name: 'View on map',
    }).parentElement
    expect(actionSlot).toHaveClass(
      'flex',
      'items-center',
      'gap-[var(--page-actions-gap)]',
      'shrink-0',
    )
    expect(actionSlot).not.toHaveClass('flex-wrap', 'min-w-0')
  })

  it('keeps the wrapping header and action slot in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderActionHeader('التصنيفات', 'إضافة تصنيف')

    const banner = screen.getByRole('banner')
    expect(banner).toHaveClass('flex-wrap', 'justify-between')
    expect(
      screen.getByRole('heading', { level: 1, name: 'التصنيفات' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'إضافة تصنيف' }).parentElement,
    ).not.toHaveClass('shrink-0')
  })
})

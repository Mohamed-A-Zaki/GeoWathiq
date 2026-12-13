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
})

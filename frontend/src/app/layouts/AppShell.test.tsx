import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { AppShell } from './AppShell'

function renderShell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

describe('AppShell', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
    useSessionStore.setState({
      user: {
        id: 'user-1',
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'system_admin',
        mustChangePassword: false,
      },
      status: 'authenticated',
    })
  })

  it('keeps the main region as the only scroll container and containing block', () => {
    renderShell()

    const main = screen.getByRole('main')

    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabindex', '0')
    expect(main).toHaveClass('overflow-y-auto', 'custom-scrollbar', 'relative')
  })

  it('keeps the header a non-sticky flex child', () => {
    renderShell()

    const header = screen.getByRole('banner')

    expect(header).not.toHaveClass('sticky')
    expect(header).toHaveClass('shrink-0')
  })
})

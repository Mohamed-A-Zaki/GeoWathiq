import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { INTL_LOCALES } from '@/shared/i18n/formatters'
import { DatePicker } from './date-picker'

function Harness({
  initialValue,
  onChangeSpy,
}: {
  initialValue?: string
  onChangeSpy?: (value: string) => void
}) {
  const [value, setValue] = useState(initialValue ?? '2026-12-19')

  return (
    <DatePicker
      id="registration-date"
      value={value}
      onChange={(next) => {
        onChangeSpy?.(next)
        setValue(next)
      }}
    />
  )
}

function renderPicker(
  initialValue?: string,
  onChangeSpy?: (value: string) => void,
) {
  return render(
    <I18nextProvider i18n={i18n}>
      <Harness initialValue={initialValue} onChangeSpy={onChangeSpy} />
    </I18nextProvider>,
  )
}

function monthLabel(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat(
    INTL_LOCALES[i18n.language === 'ar' ? 'ar' : 'en'],
    {
      month: 'long',
      year: 'numeric',
      calendar: 'gregory',
      numberingSystem: 'latn',
      timeZone: 'UTC',
    },
  ).format(new Date(Date.UTC(year, monthIndex, 1)))
}

describe('shared DatePicker', () => {
  beforeAll(() => {
    if (!window.ResizeObserver) {
      class ResizeObserverMock {
        observe() {}
        unobserve() {}
        disconnect() {}
      }

      window.ResizeObserver =
        ResizeObserverMock as unknown as typeof ResizeObserver
    }

    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as typeof window.matchMedia
    }

    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
  })

  it('shows the selected date as DD/MM/YYYY and opens a calendar popover', async () => {
    const user = userEvent.setup()
    renderPicker()

    const trigger = screen.getByRole('button', { name: '19/12/2026' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')

    await user.click(trigger)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Choose a date')
    expect(within(dialog).getByText(monthLabel(2026, 11))).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: '19/12/2026' }),
    ).toHaveAttribute('aria-current', 'date')
  })

  it('renders Arabic Gregorian month and weekday labels in RTL', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    renderPicker()

    await user.click(screen.getByRole('button', { name: '19/12/2026' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(monthLabel(2026, 11))).toBeInTheDocument()

    const sunday = new Date(Date.UTC(2024, 0, 7))
    const sundayLabel = new Intl.DateTimeFormat(INTL_LOCALES.ar, {
      weekday: 'short',
      calendar: 'gregory',
      numberingSystem: 'latn',
      timeZone: 'UTC',
    }).format(sunday)
    expect(within(dialog).getAllByText(sundayLabel).length).toBeGreaterThan(0)
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('selects a day, emits the ISO value, and updates the displayed date', async () => {
    const user = userEvent.setup()
    const onChangeSpy = vi.fn()
    renderPicker('2026-12-19', onChangeSpy)

    await user.click(screen.getByRole('button', { name: '19/12/2026' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: '20/12/2026',
      }),
    )

    expect(onChangeSpy).toHaveBeenLastCalledWith('2026-12-20')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '20/12/2026' }),
    ).toBeInTheDocument()
  })

  it('supports keyboard roving focus and Escape returns focus to the field', async () => {
    const user = userEvent.setup()
    renderPicker()

    const trigger = screen.getByRole('button', { name: '19/12/2026' })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog')
    const selectedDay = within(dialog).getByRole('button', {
      name: '19/12/2026',
    })
    expect(selectedDay).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(
      within(dialog).getByRole('button', { name: '20/12/2026' }),
    ).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('clears the selected date from the popover', async () => {
    const user = userEvent.setup()
    const onChangeSpy = vi.fn()
    renderPicker('2026-12-19', onChangeSpy)

    await user.click(screen.getByRole('button', { name: '19/12/2026' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Clear date',
      }),
    )

    expect(onChangeSpy).toHaveBeenLastCalledWith('')
    expect(
      screen.getByRole('button', { name: 'Select date' }),
    ).toBeInTheDocument()
  })

  it('moves between months and keeps the selected day visible', async () => {
    const user = userEvent.setup()
    renderPicker('2026-12-31')

    await user.click(screen.getByRole('button', { name: '31/12/2026' }))
    let dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Next month' }))

    dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(monthLabel(2027, 0))).toBeInTheDocument()
    await user.click(
      within(dialog).getByRole('button', { name: 'Previous month' }),
    )
    expect(
      within(screen.getByRole('dialog')).getByText(monthLabel(2026, 11)),
    ).toBeInTheDocument()
  })
})

import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  getDirection,
  isRtlLanguage,
  useDirection,
} from '@/shared/hooks/useDirection'
import { i18n, LANGUAGE_STORAGE_KEY } from '@/shared/i18n'
import { LanguageSwitch } from './LanguageSwitch'

function renderSwitch() {
  return render(
    <I18nextProvider i18n={i18n}>
      <LanguageSwitch />
    </I18nextProvider>,
  )
}

function DirectionProbe() {
  const direction = useDirection()
  return <output data-testid="direction">{direction}</output>
}

describe('LanguageSwitch', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await i18n.changeLanguage('ar')
    window.localStorage.clear()
  })

  afterEach(async () => {
    await i18n.changeLanguage('ar')
    window.localStorage.clear()
  })

  it('shows the target language in its own language and switches to English with persistence', async () => {
    const user = userEvent.setup()
    const { unmount } = renderSwitch()

    const button = screen.getByRole('button', {
      name: 'التبديل إلى الإنجليزية English',
    })
    expect(button).toHaveAttribute('data-current-language', 'ar')
    const englishLabel = within(button).getByText('English')
    expect(button).toHaveAccessibleName(/English/)
    expect(englishLabel.tagName).toBe('BDI')
    expect(englishLabel).toHaveAttribute('lang', 'en')
    expect(englishLabel).toHaveAttribute('dir', 'ltr')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('جيو واثق')

    await user.click(button)

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('GeoWathiq')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    const switchedButton = screen.getByRole('button', {
      name: 'Switch to Arabic العربية',
    })
    expect(switchedButton).toHaveAttribute('data-current-language', 'en')
    const arabicLabel = within(switchedButton).getByText('العربية')
    expect(switchedButton).toHaveAccessibleName(/العربية/)
    expect(arabicLabel.tagName).toBe('BDI')
    expect(arabicLabel).toHaveAttribute('lang', 'ar')
    expect(arabicLabel).toHaveAttribute('dir', 'rtl')

    unmount()
    renderSwitch()

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('GeoWathiq')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(
      screen.getByRole('button', { name: 'Switch to Arabic العربية' }),
    ).toBeInTheDocument()
  })

  it('toggles back to Arabic and persists it', async () => {
    await i18n.changeLanguage('en')
    const user = userEvent.setup()
    renderSwitch()

    await user.click(
      screen.getByRole('button', { name: 'Switch to Arabic العربية' }),
    )

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('جيو واثق')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar')
    expect(
      screen.getByRole('button', {
        name: 'التبديل إلى الإنجليزية English',
      }),
    ).toBeInTheDocument()
  })

  it('exposes direction helpers and updates useDirection when the language changes', async () => {
    expect(getDirection()).toBe('rtl')
    expect(getDirection('ar')).toBe('rtl')
    expect(getDirection('ar-SA')).toBe('rtl')
    expect(getDirection('en')).toBe('ltr')
    expect(getDirection('en-GB')).toBe('ltr')
    expect(isRtlLanguage('ar')).toBe(true)
    expect(isRtlLanguage('en')).toBe(false)

    render(<DirectionProbe />)

    expect(screen.getByTestId('direction')).toHaveTextContent('rtl')

    await act(async () => {
      await i18n.changeLanguage('en')
    })

    expect(getDirection()).toBe('ltr')
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr')

    await act(async () => {
      await i18n.changeLanguage('ar')
    })

    expect(getDirection()).toBe('rtl')
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl')
  })
})

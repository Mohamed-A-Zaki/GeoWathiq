import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { i18n } from '@/shared/i18n'
import type { AssetFilterValues } from '@/shared/lib/asset-filter-params'
import { AssetFilterBar } from './asset-filter-bar'

const CATEGORIES = [
  { id: 'cat-light', name: 'Light poles' },
  { id: 'cat-sign', name: 'Signs' },
]

const EMPTY: AssetFilterValues = {
  search: '',
  categoryId: '',
  status: '',
  from: '',
  to: '',
}

interface HarnessProps {
  initial?: Partial<AssetFilterValues>
  onChangeSpy?: (values: AssetFilterValues) => void
  onClearSpy?: () => void
}

function Harness({ initial, onChangeSpy, onClearSpy }: HarnessProps) {
  const [filters, setFilters] = useState<AssetFilterValues>({
    ...EMPTY,
    ...initial,
  })

  return (
    <>
      <AssetFilterBar
        values={filters}
        categories={CATEGORIES}
        onChange={(values) => {
          onChangeSpy?.(values)
          setFilters(values)
        }}
        onClear={() => {
          onClearSpy?.()
          setFilters(EMPTY)
        }}
      />
      <div data-testid="filter-state">{JSON.stringify(filters)}</div>
    </>
  )
}

function renderBar(props: HarnessProps = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <Harness {...props} />
    </I18nextProvider>,
  )
}

describe('shared AssetFilterBar', () => {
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
    await i18n.changeLanguage('en')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('debounces search without rewriting the typed text', () => {
    vi.useFakeTimers()
    const onChangeSpy = vi.fn()
    renderBar({ onChangeSpy })
    const input = screen.getByLabelText('Search by asset name or number...')

    fireEvent.change(input, { target: { value: '  شارع  ' } })
    act(() => {
      vi.advanceTimersByTime(149)
    })
    expect(onChangeSpy).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(onChangeSpy).toHaveBeenCalledTimes(1)
    expect(onChangeSpy).toHaveBeenLastCalledWith({
      ...EMPTY,
      search: '  شارع  ',
    })
    expect(input).toHaveValue('  شارع  ')
  })

  it('emits category and status changes', async () => {
    const user = userEvent.setup()
    const onChangeSpy = vi.fn()
    renderBar({ onChangeSpy })

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Signs' }))
    expect(onChangeSpy).toHaveBeenLastCalledWith({
      ...EMPTY,
      categoryId: 'cat-sign',
    })

    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(
      await screen.findByRole('option', { name: 'Needs maintenance' }),
    )
    expect(onChangeSpy).toHaveBeenLastCalledWith({
      ...EMPTY,
      categoryId: 'cat-sign',
      status: 'needs_maintenance',
    })
  })

  it('uses the shared date picker and emits ISO date values', async () => {
    const user = userEvent.setup()
    const onChangeSpy = vi.fn()
    const { container } = renderBar({
      initial: { from: '2026-12-01', to: '2026-12-31' },
      onChangeSpy,
    })

    expect(container.querySelectorAll('input[type="date"]')).toHaveLength(0)

    const fromTrigger = screen.getByLabelText('Registration from')
    const toTrigger = screen.getByLabelText('Registration to')
    expect(fromTrigger).toHaveTextContent('01/12/2026')
    expect(toTrigger).toHaveTextContent('31/12/2026')
    expect(fromTrigger).toHaveAttribute('aria-haspopup', 'dialog')

    await user.click(fromTrigger)
    let dialog = screen.getByRole('dialog', { name: 'Choose a date' })
    expect(within(dialog).getByText('December 2026')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: '02/12/2026' }))

    expect(onChangeSpy).toHaveBeenLastCalledWith({
      ...EMPTY,
      from: '2026-12-02',
      to: '2026-12-31',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Registration to'))
    dialog = screen.getByRole('dialog', { name: 'Choose a date' })
    await user.click(within(dialog).getByRole('button', { name: '30/12/2026' }))

    expect(onChangeSpy).toHaveBeenLastCalledWith({
      ...EMPTY,
      from: '2026-12-02',
      to: '2026-12-30',
    })
  })

  it('shows a localized client-side error for an inverted date range', () => {
    renderBar({ initial: { from: '2026-12-31', to: '2026-12-01' } })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Registration from must be on or before registration to.',
    )
    expect(screen.getByLabelText('Registration from')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('clears search, category, status, and dates in one action', async () => {
    const user = userEvent.setup()
    const onClearSpy = vi.fn()
    renderBar({
      initial: {
        search: 'pump',
        categoryId: 'cat-light',
        status: 'good',
        from: '2026-12-01',
        to: '2026-12-31',
      },
      onClearSpy,
    })

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(onClearSpy).toHaveBeenCalledTimes(1)
    expect(
      screen.getByLabelText('Search by asset name or number...'),
    ).toHaveValue('')
    expect(screen.getByLabelText('Registration from')).toHaveTextContent(
      'Select date',
    )
    expect(screen.getByLabelText('Registration to')).toHaveTextContent(
      'Select date',
    )
  })

  it('uses logical start spacing for the search icon and labels in Arabic RTL', async () => {
    await i18n.changeLanguage('ar')
    renderBar()

    expect(document.documentElement.dir).toBe('rtl')
    const input = screen.getByLabelText('ابحث باسم الأصل أو رقمه...')
    const wrapper = input.parentElement
    expect(wrapper).not.toBeNull()
    expect(wrapper?.querySelector('svg')).toHaveClass('start-2.5')
    expect(input).toHaveClass('ps-8')
  })
})

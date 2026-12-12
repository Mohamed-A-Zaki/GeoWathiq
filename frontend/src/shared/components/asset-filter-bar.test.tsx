import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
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
import type { AssetStatusValue } from '@/shared/lib/asset-status'
import { AssetFilterBar, type AssetFilterValues } from './asset-filter-bar'

const CATEGORIES = [
  { id: 'cat-light', name: 'Light poles' },
  { id: 'cat-sign', name: 'Signs' },
]

interface HarnessProps {
  initialSearch?: string
  initialCategoryId?: string
  initialStatus?: AssetStatusValue | ''
  onChangeSpy?: (values: AssetFilterValues) => void
  onClearSpy?: () => void
}

function Harness({
  initialSearch = '',
  initialCategoryId = '',
  initialStatus = '',
  onChangeSpy,
  onClearSpy,
}: HarnessProps) {
  const [filters, setFilters] = useState<AssetFilterValues>({
    search: initialSearch,
    categoryId: initialCategoryId,
    status: initialStatus,
  })

  return (
    <>
      <AssetFilterBar
        search={filters.search}
        categoryId={filters.categoryId}
        status={filters.status}
        categories={CATEGORIES}
        onChange={(values) => {
          onChangeSpy?.(values)
          setFilters(values)
        }}
        onClear={() => {
          onClearSpy?.()
          setFilters({ search: '', categoryId: '', status: '' })
        }}
      />
      <div data-testid="filter-state">{JSON.stringify(filters)}</div>
    </>
  )
}

function renderFilterBar(props: HarnessProps = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <Harness {...props} />
    </I18nextProvider>,
  )
}

describe('AssetFilterBar', () => {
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

  it('emits the category id and shows an active-filter chip when a category is selected', async () => {
    const user = userEvent.setup()
    const onChangeSpy = vi.fn()
    renderFilterBar({ onChangeSpy })

    await user.click(screen.getByRole('combobox', { name: 'Category' }))
    await user.click(await screen.findByRole('option', { name: 'Light poles' }))

    expect(onChangeSpy).toHaveBeenLastCalledWith({
      search: '',
      categoryId: 'cat-light',
      status: '',
    })
    expect(
      screen.getByRole('button', { name: 'Remove Light poles filter' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Active filters: Light poles',
    )
  })

  it('emits the search term once after 300 ms without another keystroke', () => {
    vi.useFakeTimers()
    const onChangeSpy = vi.fn()
    renderFilterBar({ onChangeSpy })
    const input = screen.getByLabelText('Search assets')

    fireEvent.change(input, { target: { value: 'pump' } })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(onChangeSpy).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: 'pump station' } })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(onChangeSpy).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(onChangeSpy).toHaveBeenCalledTimes(1)
    expect(onChangeSpy).toHaveBeenLastCalledWith({
      search: 'pump station',
      categoryId: '',
      status: '',
    })
  })

  it('clears search, category, and status together from clear-all', async () => {
    const user = userEvent.setup()
    const onClearSpy = vi.fn()
    renderFilterBar({
      initialSearch: 'pump',
      initialCategoryId: 'cat-light',
      initialStatus: 'good',
      onClearSpy,
    })

    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    expect(onClearSpy).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Search assets')).toHaveValue('')
    expect(
      screen.getByRole('combobox', { name: 'Category' }),
    ).toHaveTextContent('All categories')
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent(
      'All statuses',
    )
    expect(
      screen.queryByRole('button', { name: 'Remove pump filter' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('No filters applied')
  })

  it('keeps the search icon on the start side and wraps chips with logical spacing in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderFilterBar({ initialCategoryId: 'cat-light' })

    expect(document.documentElement.dir).toBe('rtl')

    const input = screen.getByLabelText('البحث في الأصول')
    expect(input).toHaveClass('ps-9')
    expect(input).not.toHaveClass('pl-9')

    const searchIcon = input.parentElement?.querySelector('svg')
    expect(searchIcon).toHaveClass('start-3')
    expect(searchIcon).not.toHaveClass('left-3')

    const chipRemove = screen.getByRole('button', {
      name: 'إزالة عامل التصفية Light poles',
    })
    expect(chipRemove.closest('[data-slot="badge"]')).toHaveClass('pe-1')

    expect(
      screen.getByRole('list', { name: 'عوامل التصفية النشطة' }),
    ).toHaveClass('flex-wrap')
  })

  it('keeps every control reachable and labelled by keyboard', async () => {
    const user = userEvent.setup()
    renderFilterBar()

    await user.tab()
    expect(screen.getByLabelText('Search assets')).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveFocus()
  })
})

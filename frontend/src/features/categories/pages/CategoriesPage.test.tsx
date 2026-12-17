import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { toast } from '@/shared/ui/toast'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useCategoriesPage } from '../api/useCategories'
import { useCreateCategory } from '../api/useCreateCategory'
import { useDeleteCategory } from '../api/useDeleteCategory'
import { useUpdateCategory } from '../api/useUpdateCategory'
import type { Category, CategoryListParams, CategoryListResult } from '../types'
import { CategoriesPage } from './CategoriesPage'

vi.mock('../api/useCategories', () => ({
  useCategoriesPage: vi.fn(),
}))

vi.mock('../api/useCreateCategory', () => ({
  useCreateCategory: vi.fn(),
}))

vi.mock('../api/useUpdateCategory', () => ({
  useUpdateCategory: vi.fn(),
}))

vi.mock('../api/useDeleteCategory', () => ({
  useDeleteCategory: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

function makeCategories(count: number, start: number): Category[] {
  return Array.from({ length: count }, (_, index) => {
    const number = start + index
    const day = String((number % 28) + 1).padStart(2, '0')

    return {
      id: `category-${number}`,
      name: `Category ${number}`,
      description: `Description ${number}`,
      createdAt: `2026-12-${day}T10:00:00.000Z`,
      updatedAt: `2026-12-${day}T10:00:00.000Z`,
    }
  })
}

const CATEGORIES = makeCategories(25, 1)

function mockCategoriesPage(total = CATEGORIES.length) {
  vi.mocked(useCategoriesPage).mockImplementation(
    (params: CategoryListParams = {}) => {
      const page = params.page ?? 1
      const pageSize = params.pageSize ?? 10
      const start = (page - 1) * pageSize
      const data: CategoryListResult = {
        items: CATEGORIES.slice(start, Math.min(start + pageSize, total)),
        total,
        page,
        pageSize,
      }

      return {
        data,
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useCategoriesPage>
    },
  )
}

function mockCategoriesError(refetch = vi.fn()) {
  vi.mocked(useCategoriesPage).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch,
  } as unknown as ReturnType<typeof useCategoriesPage>)
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function renderPage(initialEntry = '/categories') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/categories" element={<CategoriesPage />} />
          </Routes>
          <LocationDisplay />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  )
}

function currentParams(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId('location').textContent ?? '')
}

function lastCategoriesParams(): CategoryListParams | undefined {
  return vi.mocked(useCategoriesPage).mock.calls.at(-1)?.[0]
}

describe('CategoriesPage', () => {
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
    mockCategoriesPage()
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useCreateCategory>)
    vi.mocked(useUpdateCategory).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateCategory>)
    vi.mocked(useDeleteCategory).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useDeleteCategory>)
    await i18n.changeLanguage('en')
  })

  it('shows 10 of 25 categories with three pages and requests defaults', () => {
    renderPage()

    expect(lastCategoriesParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
    })
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Category 10')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()
  })

  it('shows the remaining five categories on the last page', () => {
    renderPage('/categories?page=3')

    expect(lastCategoriesParams()).toMatchObject({
      page: 3,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
    })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('sorts by name from page 1 and toggles the direction', async () => {
    const user = userEvent.setup()

    renderPage('/categories?page=3')

    await user.click(screen.getByRole('button', { name: 'Sort by Name' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastCategoriesParams()).toMatchObject({
      page: 1,
      sort: 'name',
      order: 'asc',
    })
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )

    await user.click(screen.getByRole('button', { name: 'Sort by Name' }))

    await waitFor(() => {
      expect(currentParams().get('order')).toBe('desc')
    })
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
  })

  it('toggles created-date sorting and keeps aria-sort in sync', async () => {
    const user = userEvent.setup()

    renderPage()

    const created = screen.getByRole('columnheader', { name: /Created/ })
    expect(created).toHaveAttribute('aria-sort', 'descending')

    await user.click(screen.getByRole('button', { name: 'Sort by Created' }))

    await waitFor(() => {
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(created).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: 'Sort by Created' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBeNull()
      expect(currentParams().get('order')).toBeNull()
    })
    expect(created).toHaveAttribute('aria-sort', 'descending')
  })

  it('falls back from a page beyond the last page', async () => {
    renderPage('/categories?page=99')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('3')
    })
    expect(lastCategoriesParams()).toMatchObject({ page: 3, pageSize: 10 })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
  })

  it('shows the empty state without pagination', () => {
    mockCategoriesPage(0)

    renderPage()

    expect(
      screen.getByText(
        'No categories yet. Add the first category to get started.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Category list pages' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockCategoriesError(refetch)

    renderPage()

    expect(screen.getByText('Could not load categories')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows a leading check on the category create action and no icon on Cancel', async () => {
    const user = userEvent.setup()

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Add category' }))

    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', {
      name: 'Create category',
    })

    expect(submit.querySelector('svg.lucide-check')).not.toBeNull()
    expect(
      within(dialog)
        .getByRole('button', { name: 'Cancel' })
        .querySelector('svg'),
    ).toBeNull()
  })

  it('shows a leading check on the category edit action', async () => {
    const user = userEvent.setup()

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', {
      name: 'Save changes',
    })

    expect(submit.querySelector('svg.lucide-check')).not.toBeNull()
  })

  it('shows a leading trash icon on the category delete confirm', async () => {
    const user = userEvent.setup()

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const alert = await screen.findByRole('alertdialog')
    const confirm = within(alert).getByRole('button', { name: 'Delete' })

    expect(confirm.querySelector('svg.lucide-trash-2')).not.toBeNull()
    expect(
      within(alert)
        .getByRole('button', { name: 'Cancel' })
        .querySelector('svg'),
    ).toBeNull()
  })

  it('replaces the category check with the spinner while pending', async () => {
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate: vi.fn(),
      isPending: true,
      error: null,
    } as unknown as ReturnType<typeof useCreateCategory>)
    const user = userEvent.setup()

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add category' }))

    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', {
      name: 'Create category',
    })

    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
    expect(submit).toHaveTextContent('Create category')
    expect(submit.querySelector('svg.lucide-check')).toBeNull()
    expect(submit.querySelector('svg.animate-spin')).not.toBeNull()
  })

  it('shows a success toast after creating a category', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_values: unknown, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useCreateCategory>)

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(
      within(dialog).getByPlaceholderText('e.g. Light poles'),
      'New category',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create category' }),
    )

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category created.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a success toast after editing a category', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_values: unknown, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useUpdateCategory).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateCategory>)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category updated.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a success toast after deleting a category', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_id: string, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useDeleteCategory).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useDeleteCategory>)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    const alert = await screen.findByRole('alertdialog')
    await user.click(within(alert).getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category deleted.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('keeps the inline error and shows no success toast when create fails', async () => {
    const user = userEvent.setup()
    const error = new Error('boom')
    const mutate = vi.fn(
      (
        _values: unknown,
        options?: {
          onSuccess?: () => void
          onError?: (error: unknown) => void
        },
      ) => {
        options?.onError?.(error)
      },
    )
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate,
      isPending: false,
      error,
    } as unknown as ReturnType<typeof useCreateCategory>)

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add category' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(
      within(dialog).getByPlaceholderText('e.g. Light poles'),
      'New category',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create category' }),
    )

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(
      within(dialog).getByText('Something went wrong. Try again.'),
    ).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('mirrors the previous and next arrows in Arabic', async () => {
    await i18n.changeLanguage('ar')
    renderPage()

    const previous = screen.getByRole('button', { name: 'الصفحة السابقة' })
    const next = screen.getByRole('button', { name: 'الصفحة التالية' })

    expect(previous.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-left')).not.toBeNull()
  })
})

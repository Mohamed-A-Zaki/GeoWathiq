import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Direction } from 'radix-ui'
import { useEffect, useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireRole } from '@/app/guards'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { useCategoriesPage } from '../api/useCategories'
import { useCreateCategory } from '../api/useCreateCategory'
import { useDeleteCategory } from '../api/useDeleteCategory'
import { useUpdateCategory } from '../api/useUpdateCategory'
import { routes } from '../routes'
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

const ADMIN_SESSION = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
} as const

const VIEWER_SESSION = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer User',
  username: 'viewer',
  role: 'viewer',
  status: 'active',
} as const

function makeCategories(count: number, start: number): Category[] {
  return Array.from({ length: count }, (_, index) => {
    const number = start + index
    const day = String((number % 28) + 1).padStart(2, '0')
    const createdAt =
      number === 1 ? '2026-12-11T22:30:00.000Z' : `2026-12-${day}T10:00:00.000Z`

    return {
      id: `category-${number}`,
      nameAr: `فئة ${number}`,
      nameEn: `Category ${number}`,
      description: number % 3 === 0 ? null : `Description ${number}`,
      assetCount: number === 3 ? 3 : 0,
      createdAt,
      updatedAt: createdAt,
    }
  })
}

const CATEGORIES = makeCategories(250, 1)

/** Mutable fake server items so deletes and refetches change the response. */
let serverItems: Category[] = CATEGORIES.slice(0, 25)
const pageControl: { refresh?: () => void } = {}

function mockCategoriesPage(total = 25) {
  serverItems = CATEGORIES.slice(0, total)
  vi.mocked(useCategoriesPage).mockImplementation(
    (params: CategoryListParams = {}) => {
      const requestedPage = params.page ?? 1
      const pageSize = 10
      const totalCount = serverItems.length
      const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize)
      const page = totalCount === 0 ? 1 : Math.min(requestedPage, totalPages)
      const start = (page - 1) * pageSize
      const data: CategoryListResult = {
        items: serverItems.slice(start, start + pageSize),
        meta: { page, pageSize, total: totalCount, totalPages },
      }

      return {
        data,
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useCategoriesPage>
    },
  )
}

function mockCategoriesError(error: unknown, refetch = vi.fn()) {
  vi.mocked(useCategoriesPage).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    error,
    refetch,
  } as unknown as ReturnType<typeof useCategoriesPage>)
}

function mockCategoriesLoading() {
  vi.mocked(useCategoriesPage).mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCategoriesPage>)
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function PageRouter({
  initialEntry,
  queryClient,
}: {
  initialEntry: string
  queryClient: QueryClient
}) {
  const [, setTick] = useState(0)
  useEffect(() => {
    pageControl.refresh = () => setTick((tick) => tick + 1)
    return () => {
      pageControl.refresh = undefined
    }
  }, [])

  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr'

  return (
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={0}>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[initialEntry]}>
              <Routes>
                <Route path="/categories" element={<CategoriesPage />} />
              </Routes>
              <LocationDisplay />
            </MemoryRouter>
          </QueryClientProvider>
        </TooltipProvider>
      </Direction.DirectionProvider>
    </I18nextProvider>
  )
}

function renderPage(initialEntry = '/categories') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <PageRouter initialEntry={initialEntry} queryClient={queryClient} />,
  )
}

function renderGuardedRoute(role: 'system_admin' | 'viewer') {
  useSessionStore.setState({
    user: role === 'system_admin' ? ADMIN_SESSION : VIEWER_SESSION,
    status: 'authenticated',
  })
  const entry = routes[0]
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr'

  return render(
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={0}>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={['/categories']}>
              <Routes>
                <Route
                  path="/categories"
                  element={
                    <RequireRole allowedRoles={entry.allowedRoles}>
                      {entry.element}
                    </RequireRole>
                  }
                />
              </Routes>
            </MemoryRouter>
          </QueryClientProvider>
        </TooltipProvider>
      </Direction.DirectionProvider>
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
    useSessionStore.setState({ user: null, status: 'loading' })
    pageControl.refresh = undefined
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

  it('shows 10 of 25 bilingual categories with Riyadh dates and default newest-first sort', () => {
    renderPage()

    expect(lastCategoriesParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
      lang: 'en',
    })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Categories' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Create and maintain the asset categories. The asset count includes soft-deleted assets, which still block deleting the category.',
      ),
    ).toBeInTheDocument()
    const header = screen.getByRole('banner')
    expect(
      within(header).getByRole('button', { name: 'Add category' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Categories' })
        .parentElement,
    ).not.toHaveClass('flex-1')
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()

    const rows = screen.getAllByRole('row')
    expect(rows).toHaveLength(11)

    const first = rows[1]
    expect(within(first).getByText('فئة 1')).toBeInTheDocument()
    expect(within(first).getByText('Category 1')).toBeInTheDocument()
    for (const name of ['فئة 1', 'Category 1']) {
      const bdi = within(first).getByText(name)
      expect(bdi.tagName).toBe('BDI')
      expect(bdi).not.toHaveClass('block', 'text-end')
      expect(bdi.parentElement).toHaveClass('text-start')
      expect(bdi.parentElement).not.toHaveClass('text-end')
    }
    expect(within(first).getByText('Description 1')).toBeInTheDocument()
    expect(within(first).getByText('12/12/2026')).toBeInTheDocument()
    expect(within(first).getByText('Description 1')).toHaveClass(
      'max-w-[260px]',
      'whitespace-normal',
    )
    expect(screen.getAllByRole('columnheader')).toHaveLength(6)
    expect(
      screen.getByRole('columnheader', { name: 'Assets' }),
    ).toBeInTheDocument()
    expect(within(rows[1]).getByText('0')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Unused')).toHaveAttribute(
      'data-variant',
      'active',
    )
    expect(within(rows[1]).queryByText('In use')).not.toBeInTheDocument()
    expect(within(rows[1]).queryByText('3')).not.toBeInTheDocument()

    expect(within(rows[3]).getByText('Category 3')).toBeInTheDocument()
    expect(within(rows[3]).getByText('No description')).toBeInTheDocument()
    expect(within(rows[3]).getByText('3')).toBeInTheDocument()
    expect(within(rows[3]).getByText('In use')).toHaveAttribute(
      'data-variant',
      'neutral',
    )
    expect(within(rows[3]).queryByText('Unused')).not.toBeInTheDocument()

    expect(
      screen.getByRole('columnheader', { name: /Arabic name/ }),
    ).not.toHaveAttribute('aria-sort')
    expect(
      screen.getByRole('columnheader', { name: /English name/ }),
    ).toHaveAttribute('aria-sort', 'none')
    expect(
      screen.getByRole('columnheader', { name: /Created/ }),
    ).toHaveAttribute('aria-sort', 'descending')
    expect(
      screen.getByRole('button', { name: 'Sort by English name' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Sort by Arabic name' }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()
  })

  it('shows the total asset count including soft-deleted assets with the In use badge', () => {
    vi.mocked(useCategoriesPage).mockReturnValue({
      data: {
        items: [
          {
            ...CATEGORIES[0],
            assetCount: 1010,
          },
        ],
        meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useCategoriesPage>)

    renderPage()

    const row = screen.getAllByRole('row')[1]
    expect(within(row).getByText('1,010')).toBeInTheDocument()
    expect(within(row).getByText('In use')).toHaveAttribute(
      'data-variant',
      'neutral',
    )
    expect(within(row).queryByText('Unused')).not.toBeInTheDocument()
  })

  it('shows the remaining five categories on the last page', () => {
    renderPage('/categories?page=3')

    expect(lastCategoriesParams()).toMatchObject({
      page: 3,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
      lang: 'en',
    })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('sorts by the active-language name from page 1 and toggles the direction', async () => {
    const user = userEvent.setup()

    renderPage('/categories?page=3')

    await user.click(
      screen.getByRole('button', { name: 'Sort by English name' }),
    )

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastCategoriesParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'name',
      order: 'asc',
      lang: 'en',
    })
    expect(
      screen.getByRole('columnheader', { name: /English name/ }),
    ).toHaveAttribute('aria-sort', 'ascending')

    await user.click(
      screen.getByRole('button', { name: 'Sort by English name' }),
    )

    await waitFor(() => {
      expect(currentParams().get('order')).toBe('desc')
    })
    expect(
      screen.getByRole('columnheader', { name: /English name/ }),
    ).toHaveAttribute('aria-sort', 'descending')
  })

  it('sends lang=ar and sorts by the Arabic name when Arabic is active', async () => {
    const user = userEvent.setup()
    await i18n.changeLanguage('ar')

    renderPage('/categories?page=2')

    expect(lastCategoriesParams()).toEqual({
      page: 2,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
      lang: 'ar',
    })
    expect(screen.getByText('عرض 11–20 من 25')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'ترتيب حسب الاسم العربي' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'ترتيب حسب الاسم الإنجليزي' }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'ترتيب حسب الاسم العربي' }),
    )

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastCategoriesParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'name',
      order: 'asc',
      lang: 'ar',
    })
    expect(screen.getByText('عرض 1–10 من 25')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /الاسم العربي/ }),
    ).toHaveAttribute('aria-sort', 'ascending')
    expect(
      screen.getByRole('columnheader', { name: /الاسم الإنجليزي/ }),
    ).not.toHaveAttribute('aria-sort')
  })

  it('toggles created-date sorting and returns to the default parameters', async () => {
    const user = userEvent.setup()

    renderPage()

    const created = screen.getByRole('columnheader', { name: /Created/ })
    expect(created).toHaveAttribute('aria-sort', 'descending')

    await user.click(screen.getByRole('button', { name: 'Sort by Created' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('created_at')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(created).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: 'Sort by Created' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBeNull()
      expect(currentParams().get('order')).toBeNull()
    })
    expect(created).toHaveAttribute('aria-sort', 'descending')
    expect(lastCategoriesParams()).toMatchObject({
      sort: 'created_at',
      order: 'desc',
    })
  })

  it('clamps a requested page beyond the last page to the response page', async () => {
    renderPage('/categories?page=99')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('3')
    })
    expect(lastCategoriesParams()).toMatchObject({
      page: 3,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
      lang: 'en',
    })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('clamps to the response page when the list shrinks after refetch', async () => {
    vi.mocked(useCategoriesPage).mockImplementation(
      (params: CategoryListParams = {}) => {
        const requestedPage = params.page ?? 1
        const total = 15
        const pageSize = 10
        const totalPages = Math.ceil(total / pageSize)
        const page = Math.min(requestedPage, totalPages)
        const start = (page - 1) * pageSize

        return {
          data: {
            items: CATEGORIES.slice(start, Math.min(start + pageSize, total)),
            meta: { page, pageSize, total, totalPages },
          },
          isLoading: false,
          isError: false,
          error: null,
          refetch: vi.fn(),
        } as unknown as ReturnType<typeof useCategoriesPage>
      },
    )

    renderPage('/categories?page=3')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('2')
    })
    expect(lastCategoriesParams()).toMatchObject({
      page: 2,
      pageSize: 10,
      lang: 'en',
    })
    expect(screen.getByText('Showing 11–15 of 15')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 2' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('shows the empty state without a table, range line, or pagination', () => {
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

  it('keeps the pagination bar visible for a non-empty list with one page', () => {
    mockCategoriesPage(5)

    renderPage()

    expect(screen.getByText('Showing 1–5 of 5')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('shows the loading state while categories load', () => {
    mockCategoriesLoading()

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockCategoriesError(
      new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
      refetch,
    )

    renderPage()

    expect(screen.getByText('Could not load categories')).toBeInTheDocument()
    expect(
      screen.getByText('Something went wrong while loading the categories.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows the localized not-authorized message on a 403 list response', () => {
    mockCategoriesError(new ApiError('FORBIDDEN', 'Forbidden', undefined, 403))

    renderPage()

    expect(
      screen.getByText('You do not have permission to perform this action.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Could not load categories'),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('opens the create dialog from the primary action and refreshes with a toast', async () => {
    const user = userEvent.setup()
    const payloads: unknown[] = []
    vi.mocked(useCreateCategory).mockReturnValue({
      mutate: vi.fn(
        (payload: unknown, options?: { onSuccess?: () => void }) => {
          payloads.push(payload)
          options?.onSuccess?.()
        },
      ),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useCreateCategory>)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Add category' }))
    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: 'Add category' }),
    ).toBeVisible()
    expect(
      within(dialog)
        .getByRole('button', { name: 'Create category' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()
    expect(
      within(dialog)
        .getByRole('button', { name: 'Cancel' })
        .querySelector('svg'),
    ).toBeNull()

    await user.type(
      within(dialog).getByLabelText(/^Arabic name/),
      'أعمدة الإنارة',
    )
    await user.type(
      within(dialog).getByLabelText(/^English name/),
      'Light poles',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create category' }),
    )

    expect(payloads).toEqual([
      {
        nameAr: 'أعمدة الإنارة',
        nameEn: 'Light poles',
        description: null,
      },
    ])
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category created.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('edits a category from the inline edit action and shows a success toast', async () => {
    const user = userEvent.setup()
    const edits: unknown[] = []
    vi.mocked(useUpdateCategory).mockReturnValue({
      mutate: vi.fn(
        (variables: unknown, options?: { onSuccess?: () => void }) => {
          edits.push(variables)
          options?.onSuccess?.()
        },
      ),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateCategory>)

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Edit' })[0])
    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('heading', { name: 'Edit category' }),
    ).toBeVisible()
    expect(within(dialog).getByLabelText(/^English name/)).toHaveValue(
      'Category 1',
    )
    expect(
      within(dialog)
        .getByRole('button', { name: 'Save changes' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()

    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(edits).toEqual([
      {
        id: 'category-1',
        nameAr: 'فئة 1',
        nameEn: 'Category 1',
        description: 'Description 1',
      },
    ])
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Category updated.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('opens the pre-request blocked delete warning with the asset count and no destructive confirm', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()
    vi.mocked(useDeleteCategory).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useDeleteCategory>)

    await i18n.changeLanguage('en')
    renderPage('/categories?page=1')
    const rows = screen.getAllByRole('row')
    expect(within(rows[3]).getByText('Category 3')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[2])
    const alert = await screen.findByRole('alertdialog')

    expect(within(alert).getByText('Category 3')).toBeInTheDocument()
    expect(
      within(alert).getByText(
        'This category cannot be deleted because 3 asset(s) use it, including soft-deleted assets.',
      ),
    ).toBeInTheDocument()
    expect(
      within(alert).queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
    expect(within(alert).getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('keeps the row and shows the CATEGORY_IN_USE refusal in the delete dialog', async () => {
    const user = userEvent.setup()
    const inUse = new ApiError(
      'CATEGORY_IN_USE',
      'Category is in use',
      undefined,
      409,
    )
    const deletedIds: string[] = []
    vi.mocked(useDeleteCategory).mockImplementation(() => {
      const [error, setError] = useState<unknown>(null)
      const run = vi.fn(
        (id: string, options?: { onError?: (error: unknown) => void }) => {
          deletedIds.push(id)
          setError(inUse)
          options?.onError?.(inUse)
        },
      )

      return {
        mutate: run,
        isPending: false,
        error,
      } as unknown as ReturnType<typeof useDeleteCategory>
    })

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])
    const alert = await screen.findByRole('alertdialog')

    expect(
      within(alert).getByText(
        '"Category 1" will be permanently deleted. A category still used by any asset, including a soft-deleted asset, cannot be deleted, and there is no force delete.',
      ),
    ).toBeInTheDocument()
    expect(
      within(alert)
        .getByRole('button', { name: 'Delete' })
        .querySelector('svg.lucide-trash-2'),
    ).not.toBeNull()

    await user.click(within(alert).getByRole('button', { name: 'Delete' }))

    expect(deletedIds).toEqual(['category-1'])
    expect(
      await within(alert).findByText(
        'This category is still used by assets, including soft-deleted assets, and cannot be deleted.',
      ),
    ).toBeInTheDocument()
    expect(within(alert).getByText('Category 1')).toBeInTheDocument()
    expect(
      within(alert).queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
    expect(within(alert).getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    const table = screen.getByRole('table', { hidden: true })
    expect(within(table).getAllByRole('row', { hidden: true })).toHaveLength(11)
    expect(within(table).getByText('Category 1')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('removes an unused category, refreshes the list, and clamps a page left out of range', async () => {
    const user = userEvent.setup()
    mockCategoriesPage(21)
    vi.mocked(useDeleteCategory).mockImplementation(
      () =>
        ({
          mutate: vi.fn((id: string, options?: { onSuccess?: () => void }) => {
            serverItems = serverItems.filter((item) => item.id !== id)
            options?.onSuccess?.()
            pageControl.refresh?.()
          }),
          isPending: false,
          error: null,
        }) as unknown as ReturnType<typeof useDeleteCategory>,
    )

    renderPage('/categories?page=3')

    expect(screen.getByText('Showing 21–21 of 21')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(2)
    expect(screen.getByText('Category 21')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0])
    const alert = await screen.findByRole('alertdialog')
    await user.click(within(alert).getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('2')
    })
    expect(screen.queryByText('Category 21')).not.toBeInTheDocument()
    expect(screen.getByText('Showing 11–20 of 20')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(
      screen.getByRole('button', { name: 'Go to page 2' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(toast.success).toHaveBeenCalledWith('Category deleted.')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('shows numbered pages with ellipses for long lists', () => {
    mockCategoriesPage(250)

    renderPage('/categories?page=10')

    expect(screen.getByText('Showing 91–100 of 250')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 10' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 25' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Go to page 2' }),
    ).not.toBeInTheDocument()
  })

  it('blocks a Viewer through the route manifest role guard', () => {
    expect(routes).toHaveLength(1)
    expect(routes[0]).toMatchObject({
      path: '/categories',
      allowedRoles: ['system_admin'],
    })

    renderGuardedRoute('viewer')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Categories' }),
    ).not.toBeInTheDocument()
    expect(useCategoriesPage).not.toHaveBeenCalled()
  })

  it('allows a System Admin through the route manifest role guard', () => {
    renderGuardedRoute('system_admin')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Categories' }),
    ).toBeInTheDocument()
    expect(useCategoriesPage).toHaveBeenCalled()
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
  })

  it('renders Arabic labels and mirrored pagination chevrons', async () => {
    await i18n.changeLanguage('ar')

    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'التصنيفات' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'إنشاء تصنيفات الأصول وصيانتها. يشمل عدد الأصول الأصول المحذوفة مؤقتاً، والتي لا تزال تمنع حذف التصنيف.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('عرض 1–10 من 25')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /الاسم العربي/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /الاسم الإنجليزي/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /تاريخ الإنشاء/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('فئة 1').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Category 1').length).toBeGreaterThan(0)
    expect(screen.getByText('12/12/2026')).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: 'تعديل' }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('button', { name: 'حذف' }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: 'إضافة تصنيف' }),
    ).toBeInTheDocument()

    const previous = screen.getByRole('button', { name: 'الصفحة السابقة' })
    const next = screen.getByRole('button', { name: 'الصفحة التالية' })

    expect(previous.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-left')).not.toBeNull()
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('shows styled localized tooltips on category row actions instead of native titles', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Category 1')

    const editButton = screen.getAllByRole('button', { name: 'Edit' })[0]
    const deleteButton = screen.getAllByRole('button', { name: 'Delete' })[0]
    expect(editButton).not.toHaveAttribute('title')
    expect(deleteButton).not.toHaveAttribute('title')

    await user.hover(editButton)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('Edit')
    expect(editTooltip).toHaveAttribute('data-side', 'top')
    expect(editTooltip).toHaveClass(
      'bg-[var(--color-neutral-900)]',
      'text-[var(--color-neutral-0)]',
      'rounded-[var(--radius-md)]',
      'shadow-[var(--shadow-md)]',
    )
    expect(editButton).toHaveAttribute('aria-describedby', editTooltip.id)
    await user.unhover(editButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.hover(deleteButton)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Delete')
    await user.unhover(deleteButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    act(() => {
      deleteButton.focus()
    })
    expect(deleteButton).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Delete')
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })
  })

  it('shows right-to-left Arabic tooltips on category row actions', async () => {
    await i18n.changeLanguage('ar')
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('فئة 1')

    const editButton = screen.getAllByRole('button', { name: 'تعديل' })[0]
    const deleteButton = screen.getAllByRole('button', { name: 'حذف' })[0]
    expect(editButton).not.toHaveAttribute('title')
    expect(deleteButton).not.toHaveAttribute('title')

    await user.hover(editButton)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('تعديل')
    expect(editTooltip).toHaveAttribute('dir', 'rtl')
    await user.unhover(editButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.hover(deleteButton)
    const deleteTooltip = await screen.findByRole('tooltip')
    expect(deleteTooltip).toHaveTextContent('حذف')
    expect(deleteTooltip).toHaveAttribute('dir', 'rtl')
  })
})

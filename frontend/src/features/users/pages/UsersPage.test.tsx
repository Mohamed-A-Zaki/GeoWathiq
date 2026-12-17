import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { toast } from '@/shared/ui/toast'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { useCreateUser } from '../api/useCreateUser'
import { useDeleteUser } from '../api/useDeleteUser'
import { useResetPassword } from '../api/useResetPassword'
import { useUpdateUser } from '../api/useUpdateUser'
import { useUsers } from '../api/useUsers'
import type { User, UserListParams, UserListResult } from '../types'
import { UsersPage } from './UsersPage'

vi.mock('../api/useUsers', () => ({
  useUsers: vi.fn(),
}))

vi.mock('../api/useCreateUser', () => ({
  useCreateUser: vi.fn(),
}))

vi.mock('../api/useUpdateUser', () => ({
  useUpdateUser: vi.fn(),
}))

vi.mock('../api/useResetPassword', () => ({
  useResetPassword: vi.fn(),
}))

vi.mock('../api/useDeleteUser', () => ({
  useDeleteUser: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

function makeUsers(count: number, start: number): User[] {
  return Array.from({ length: count }, (_, index) => {
    const number = start + index

    return {
      id: `user-${number}`,
      name: `User ${number}`,
      email: `user${number}@example.com`,
      role: 'viewer',
      createdAt: `2026-12-${String((number % 28) + 1).padStart(2, '0')}T10:00:00.000Z`,
      updatedAt: `2026-12-${String((number % 28) + 1).padStart(2, '0')}T10:00:00.000Z`,
    }
  })
}

const USERS = makeUsers(25, 1)

function mockUsersPage(total = USERS.length) {
  vi.mocked(useUsers).mockImplementation((params: UserListParams = {}) => {
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 10
    const start = (page - 1) * pageSize
    const data: UserListResult = {
      items: USERS.slice(start, Math.min(start + pageSize, total)),
      total,
      page,
      pageSize,
    }

    return {
      data,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useUsers>
  })
}

function mockUsersError(refetch = vi.fn()) {
  vi.mocked(useUsers).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch,
  } as unknown as ReturnType<typeof useUsers>)
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function renderPage(initialEntry = '/users') {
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
            <Route path="/users" element={<UsersPage />} />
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

function lastUsersParams(): UserListParams | undefined {
  return vi.mocked(useUsers).mock.calls.at(-1)?.[0]
}

describe('UsersPage', () => {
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
    mockUsersPage()
    vi.mocked(useCreateUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useCreateUser>)
    vi.mocked(useUpdateUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useUpdateUser>)
    vi.mocked(useResetPassword).mockReturnValue({
      isPending: false,
      error: null,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useResetPassword>)
    vi.mocked(useDeleteUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useDeleteUser>)
    await i18n.changeLanguage('en')
  })

  it('shows 10 of 25 accounts with three pages and requests defaults', () => {
    renderPage()

    expect(lastUsersParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'createdAt',
      order: 'desc',
    })
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('User 10')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()
  })

  it('shows the remaining five accounts on the last page', () => {
    renderPage('/users?page=3')

    expect(lastUsersParams()).toMatchObject({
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

    renderPage('/users?page=3')

    await user.click(screen.getByRole('button', { name: 'Sort by Name' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastUsersParams()).toMatchObject({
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
    renderPage('/users?page=99')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('3')
    })
    expect(lastUsersParams()).toMatchObject({ page: 3, pageSize: 10 })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
  })

  it('shows the empty state without pagination', () => {
    mockUsersPage(0)

    renderPage()

    expect(
      screen.getByText('No accounts yet. Add the first user to get started.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Account list pages' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUsersError(refetch)

    renderPage()

    expect(screen.getByText('Could not load accounts')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows a leading check on the create action and no icon on Cancel', async () => {
    const user = userEvent.setup()

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add user' }))

    const dialog = screen.getByRole('dialog')
    const submit = within(dialog).getByRole('button', { name: 'Create user' })
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' })

    expect(submit.querySelector('svg.lucide-check')).not.toBeNull()
    expect(cancel.querySelector('svg')).toBeNull()
  })

  it('shows the leading icons in the edit, reset-password, and delete dialogs', async () => {
    const user = userEvent.setup()

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))
    let dialog = screen.getByRole('dialog')
    expect(
      within(dialog)
        .getByRole('button', { name: 'Save changes' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Reset password' }))
    dialog = screen.getByRole('dialog')
    expect(
      within(dialog)
        .getByRole('button', { name: 'Reset password' })
        .querySelector('svg.lucide-check'),
    ).not.toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const alert = screen.getByRole('alertdialog')
    const confirm = within(alert).getByRole('button', { name: 'Delete' })
    const cancel = within(alert).getByRole('button', { name: 'Cancel' })

    expect(confirm.querySelector('svg.lucide-trash-2')).not.toBeNull()
    expect(cancel.querySelector('svg')).toBeNull()
  })

  it('replaces the create check with the spinner while pending', async () => {
    vi.mocked(useCreateUser).mockReturnValue({
      isPending: true,
      error: null,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useCreateUser>)
    const user = userEvent.setup()

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add user' }))

    const dialog = screen.getByRole('dialog')
    const submit = within(dialog).getByRole('button', { name: 'Create user' })

    expect(submit).toHaveAttribute('aria-busy', 'true')
    expect(submit).toHaveTextContent('Create user')
    expect(submit.querySelector('svg.lucide-check')).toBeNull()
    expect(submit.querySelector('svg.animate-spin')).not.toBeNull()
  })

  it('shows a success toast after creating an account', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_values: unknown, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useCreateUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate,
    } as unknown as ReturnType<typeof useCreateUser>)

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add user' }))
    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByPlaceholderText('e.g. Field Inspector'),
      'New User',
    )
    await user.type(
      within(dialog).getByPlaceholderText('Enter your email'),
      'new@example.com',
    )
    await user.type(
      within(dialog).getByPlaceholderText('Enter a password'),
      'secret',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create user' }),
    )

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('User created.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a success toast after editing an account', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_values: unknown, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useUpdateUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))
    const dialog = screen.getByRole('dialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('User updated.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a success toast after resetting a password', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_values: unknown, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useResetPassword).mockReturnValue({
      isPending: false,
      error: null,
      mutate,
    } as unknown as ReturnType<typeof useResetPassword>)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Reset password' }))
    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByPlaceholderText('Enter a password'),
      'new-secret',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Reset password' }),
    )

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Password reset.')
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a success toast after deleting an account', async () => {
    const user = userEvent.setup()
    const mutate = vi.fn(
      (_id: string, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useDeleteUser).mockReturnValue({
      isPending: false,
      error: null,
      mutate,
    } as unknown as ReturnType<typeof useDeleteUser>)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Actions' })[0])
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const alert = screen.getByRole('alertdialog')
    await user.click(within(alert).getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('User deleted.')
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
    vi.mocked(useCreateUser).mockReturnValue({
      isPending: false,
      error,
      mutate,
    } as unknown as ReturnType<typeof useCreateUser>)

    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add user' }))
    const dialog = screen.getByRole('dialog')
    await user.type(
      within(dialog).getByPlaceholderText('e.g. Field Inspector'),
      'New User',
    )
    await user.type(
      within(dialog).getByPlaceholderText('Enter your email'),
      'new@example.com',
    )
    await user.type(
      within(dialog).getByPlaceholderText('Enter a password'),
      'secret',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create user' }),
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

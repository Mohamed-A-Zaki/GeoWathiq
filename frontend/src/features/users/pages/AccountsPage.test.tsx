import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Direction } from 'radix-ui'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireRole } from '@/app/guards'
import { i18n } from '@/shared/i18n'
import { useSessionStore } from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import { toast } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { useCreateUser } from '../api/useCreateUser'
import { useResetPassword } from '../api/useResetPassword'
import { useUpdateUser } from '../api/useUpdateUser'
import { useUsers } from '../api/useUsers'
import { routes } from '../routes'
import type { User, UserListParams, UserListResult } from '../types'
import { AccountsPage } from './AccountsPage'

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

function makeUsers(count: number, start: number): User[] {
  return Array.from({ length: count }, (_, index) => {
    const number = start + index
    const day = String((number % 28) + 1).padStart(2, '0')
    const createdAt =
      number === 1 ? '2026-12-11T22:30:00.000Z' : `2026-12-${day}T10:00:00.000Z`

    return {
      id: `user-${number}`,
      name: `User ${number}`,
      username: `user.${number}`,
      role: number % 2 === 0 ? 'system_admin' : 'viewer',
      status: number % 3 === 0 ? 'inactive' : 'active',
      createdAt,
      updatedAt: createdAt,
    }
  })
}

const USERS = makeUsers(250, 1)

function mockUsersPage(total = 25) {
  vi.mocked(useUsers).mockImplementation((params: UserListParams = {}) => {
    const requestedPage = params.page ?? 1
    const pageSize = params.pageSize ?? 10
    const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize)
    const page = total === 0 ? 1 : Math.min(requestedPage, totalPages)
    const start = (page - 1) * pageSize
    const data: UserListResult = {
      items: USERS.slice(start, Math.min(start + pageSize, total)),
      meta: { page, pageSize, total, totalPages },
    }

    return {
      data,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useUsers>
  })
}

function mockUsersError(error: unknown, refetch = vi.fn()) {
  vi.mocked(useUsers).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    error,
    refetch,
  } as unknown as ReturnType<typeof useUsers>)
}

function mockUsersLoading() {
  vi.mocked(useUsers).mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useUsers>)
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.search}</div>
}

function renderPage(initialEntry = '/accounts') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  const dir = i18n.language === 'ar' ? 'rtl' : 'ltr'

  return render(
    <I18nextProvider i18n={i18n}>
      <Direction.DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={0}>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter initialEntries={[initialEntry]}>
              <Routes>
                <Route path="/accounts" element={<AccountsPage />} />
              </Routes>
              <LocationDisplay />
            </MemoryRouter>
          </QueryClientProvider>
        </TooltipProvider>
      </Direction.DirectionProvider>
    </I18nextProvider>,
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
            <MemoryRouter initialEntries={['/accounts']}>
              <Routes>
                <Route
                  path="/accounts"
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

function lastUsersParams(): UserListParams | undefined {
  return vi.mocked(useUsers).mock.calls.at(-1)?.[0]
}

describe('AccountsPage', () => {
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
    mockUsersPage()
    vi.mocked(useCreateUser).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useCreateUser>)
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateUser>)
    vi.mocked(useResetPassword).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useResetPassword>)
    await i18n.changeLanguage('en')
  })

  it('shows 10 of 25 accounts with prototype columns, badges, info alert, icon actions, and pagination', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })

    renderPage()

    expect(lastUsersParams()).toEqual({
      page: 1,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
    })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Accounts' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Account data includes no email field · Editing account data never asks for or changes the password.',
      ),
    ).toBeInTheDocument()
    const header = screen.getByRole('banner')
    const addButton = within(header).getByRole('button', {
      name: 'Add account',
    })
    expect(addButton.querySelector('svg')).not.toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Accounts' }).parentElement,
    ).not.toHaveClass('flex-1')
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Full name', 'Username', 'Role', 'Status', 'Created', 'Actions'])
    expect(
      screen.getByRole('columnheader', { name: /Full name/ }),
    ).toHaveAttribute('aria-sort', 'none')
    expect(
      screen.getByRole('columnheader', { name: /Created/ }),
    ).toHaveAttribute('aria-sort', 'descending')

    const table = screen.getByRole('table')
    const card = table.closest('[data-slot="card"]')
    expect(card).toHaveClass(
      'rounded-[var(--card-radius)]',
      'border-[var(--card-border)]',
    )
    const paginationBar = screen
      .getByRole('navigation', { name: 'Account list pages' })
      .closest('div.flex.flex-wrap')
    expect(paginationBar).toHaveClass(
      'border-t',
      'p-[var(--pagination-padding)]',
    )

    const rows = screen.getAllByRole('row')
    const selfRow = rows[1]
    expect(within(selfRow).getByText('User 1').closest('div')).toHaveClass(
      'font-semibold',
    )
    const selfBadge = within(selfRow).getByText('You')
    expect(selfBadge).toHaveAttribute('data-variant', 'role')
    expect(selfBadge).toHaveClass('rounded-[var(--badge-radius)]')
    const username = within(selfRow).getByText('user.1')
    expect(username.tagName).toBe('BDI')
    expect(username).not.toHaveClass('block', 'text-end')
    expect(username.parentElement).toHaveClass('text-start')
    expect(username.parentElement).not.toHaveClass('text-end')
    const viewerBadge = within(selfRow).getByText('Viewer')
    expect(viewerBadge).toHaveAttribute('data-variant', 'role')
    expect(viewerBadge).toHaveClass(
      'border-[var(--badge-border-role)]',
      'bg-[var(--badge-bg-role)]',
      'text-[var(--badge-fg-role)]',
    )
    expect(within(selfRow).getByText('Active')).toBeInTheDocument()
    expect(within(selfRow).getByText('12/12/2026')).toBeInTheDocument()
    const roleBadge = within(rows[2]).getByText('System Admin')
    expect(roleBadge).toHaveAttribute('data-variant', 'roleAdmin')
    expect(roleBadge).toHaveClass(
      'border-[var(--badge-border-role-admin)]',
      'bg-[var(--badge-bg-role-admin)]',
      'text-[var(--badge-fg-role-admin)]',
    )
    expect(roleBadge).not.toHaveClass(
      'bg-[var(--badge-bg-role)]',
      'text-[var(--badge-fg-role)]',
    )
    expect(within(rows[3]).getByText('Inactive')).toBeInTheDocument()
    expect(
      within(rows[1]).getByText('Active').closest('[data-status]'),
    ).toHaveAttribute('data-status', 'active')
    expect(
      within(rows[1]).getByText('Active').closest('[data-status]'),
    ).toHaveClass('bg-[var(--badge-bg-active)]')
    expect(
      within(rows[3]).getByText('Inactive').closest('[data-status]'),
    ).toHaveAttribute('data-status', 'inactive')

    const editButton = within(selfRow).getByRole('button', {
      name: 'Edit User 1',
    })
    expect(editButton).not.toHaveAttribute('title')
    expect(editButton).toHaveClass(
      'touch-hit-area',
      'size-[var(--button-icon-size)]',
    )
    expect(editButton.querySelector('svg')).not.toBeNull()
    const resetButton = within(selfRow).getByRole('button', {
      name: 'Reset password for User 1',
    })
    expect(resetButton).not.toHaveAttribute('title')
    expect(resetButton.querySelector('svg')).not.toBeNull()
    const selfToggle = within(selfRow).getByRole('button', {
      name: 'Disable User 1',
    })
    expect(selfToggle).toBeDisabled()
    expect(selfToggle).not.toHaveAttribute('title')
    expect(selfToggle).toHaveClass('text-[var(--color-danger-700)]')
    expect(
      within(rows[1]).queryByRole('button', { name: /delete/i }),
    ).not.toBeInTheDocument()
    const otherToggle = within(rows[3]).getByRole('button', {
      name: 'Enable User 3',
    })
    expect(otherToggle).toBeEnabled()
    expect(otherToggle).not.toHaveAttribute('title')
    expect(otherToggle).toHaveClass('text-[var(--color-success-700)]')

    await user.hover(editButton)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('Edit User 1')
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

    await user.hover(resetButton)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Reset password for User 1',
    )
    await user.unhover(resetButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    await user.hover(otherToggle)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Enable User 3',
    )
    await user.unhover(otherToggle)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    const selfWrapper = selfToggle.parentElement as HTMLElement
    await user.hover(selfWrapper)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'You cannot disable your own account or change your own role.',
    )
    await user.unhover(selfWrapper)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    act(() => {
      selfWrapper.focus()
    })
    expect(selfWrapper).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'You cannot disable your own account or change your own role.',
    )
    act(() => {
      selfWrapper.blur()
    })
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    expect(
      screen.getByRole('button', { name: 'Go to page 1' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()

    await user.click(editButton)
    const editDialog = await screen.findByRole('dialog')
    expect(
      within(editDialog).getByRole('heading', { name: 'Edit account' }),
    ).toBeInTheDocument()
    expect(
      within(editDialog).getByText(
        'Editing account data never asks for or changes the password.',
      ),
    ).toBeInTheDocument()
    expect(
      within(editDialog).getByText(
        'You cannot disable your own account or change your own role.',
      ),
    ).toBeInTheDocument()
  })

  it('opens the reset password dialog from the key icon action', async () => {
    const user = userEvent.setup()

    renderPage()

    await user.click(
      screen.getByRole('button', { name: 'Reset password for User 1' }),
    )
    const resetDialog = await screen.findByRole('dialog')

    expect(
      within(resetDialog).getByRole('heading', { name: 'Reset password' }),
    ).toBeInTheDocument()
    expect(
      within(resetDialog).getByText(
        'Separate from editing account data. The new password is stored as an Argon2id hash and never shown again.',
      ),
    ).toBeInTheDocument()
  })

  it('opens the disable confirmation dialog without mutating until confirmed and shows the success toast', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    const mutate = vi.fn(
      (
        _variables: unknown,
        options?: {
          onSuccess?: () => void
          onError?: (error: unknown) => void
        },
      ) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Disable User 2' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Disable account?' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Disabling User 2 blocks sign-in immediately and revokes all of their current sessions.',
      ),
    ).toBeInTheDocument()
    const confirm = within(dialog).getByRole('button', {
      name: 'Disable account',
    })
    expect(confirm).toHaveAttribute('data-variant', 'destructive')
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Close' }),
    ).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()

    await user.click(confirm)

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      id: 'user-2',
      status: 'inactive',
    })
    expect(toast.success).toHaveBeenCalledWith('Account updated.')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('opens the enable confirmation dialog for an inactive account and confirms to active', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    const mutate = vi.fn(
      (
        _variables: unknown,
        options?: {
          onSuccess?: () => void
          onError?: (error: unknown) => void
        },
      ) => {
        options?.onSuccess?.()
      },
    )
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Enable User 3' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'Enable account?' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('Enabling User 3 allows them to sign in again.'),
    ).toBeInTheDocument()
    const confirm = within(dialog).getByRole('button', {
      name: 'Enable account',
    })
    expect(confirm).toHaveAttribute('data-variant', 'default')
    expect(mutate).not.toHaveBeenCalled()

    await user.click(confirm)

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledTimes(1)
    })
    expect(mutate.mock.calls[0][0]).toEqual({
      id: 'user-3',
      status: 'active',
    })
    expect(toast.success).toHaveBeenCalledWith('Account updated.')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  it('keeps the status dialog open and shows the mapped error toast when the update fails', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    const error = new ApiError(
      'LAST_ACTIVE_ADMIN',
      'At least one active System Admin must remain',
      undefined,
      409,
    )
    const mutate = vi.fn(
      (
        _variables: unknown,
        options?: {
          onSuccess?: () => void
          onError?: (error: unknown) => void
        },
      ) => {
        options?.onError?.(error)
      },
    )
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Disable User 2' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Disable account' }),
    )

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(toast.error).toHaveBeenCalledWith(
      'At least one active System Admin must remain.',
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(
      within(dialog).getByRole('heading', { name: 'Disable account?' }),
    ).toBeInTheDocument()
  })

  it('keeps the self status toggle disabled and never opens the confirmation dialog', async () => {
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    const mutate = vi.fn()
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()

    const selfToggle = screen.getByRole('button', { name: 'Disable User 1' })
    expect(selfToggle).toBeDisabled()
    fireEvent.click(selfToggle)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the Arabic status confirmation dialog and cancels without mutating', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    const mutate = vi.fn()
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useUpdateUser>)
    await i18n.changeLanguage('ar')

    renderPage()

    await user.click(screen.getByRole('button', { name: 'تعطيل User 2' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: 'تعطيل الحساب؟' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'تعطيل User 2 يمنعه من تسجيل الدخول فورًا وينهي جميع جلساته الحالية.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'تعطيل الحساب' }),
    ).toHaveAttribute('data-variant', 'destructive')
    await user.click(within(dialog).getByRole('button', { name: 'إلغاء' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the remaining five accounts on the last page', () => {
    renderPage('/accounts?page=3')

    expect(lastUsersParams()).toMatchObject({
      page: 3,
      pageSize: 10,
      sort: 'created_at',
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

    renderPage('/accounts?page=3')

    await user.click(screen.getByRole('button', { name: 'Sort by Full name' }))

    await waitFor(() => {
      expect(currentParams().get('sort')).toBe('name')
      expect(currentParams().get('order')).toBe('asc')
    })
    expect(currentParams().get('page')).toBeNull()
    expect(lastUsersParams()).toMatchObject({
      page: 1,
      pageSize: 10,
      sort: 'name',
      order: 'asc',
    })
    expect(
      screen.getByRole('columnheader', { name: /Full name/ }),
    ).toHaveAttribute('aria-sort', 'ascending')

    await user.click(screen.getByRole('button', { name: 'Sort by Full name' }))

    await waitFor(() => {
      expect(currentParams().get('order')).toBe('desc')
    })
    expect(
      screen.getByRole('columnheader', { name: /Full name/ }),
    ).toHaveAttribute('aria-sort', 'descending')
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
  })

  it('clamps a requested page beyond the last page to the response page', async () => {
    renderPage('/accounts?page=99')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('3')
    })
    expect(lastUsersParams()).toMatchObject({
      page: 3,
      pageSize: 10,
      sort: 'created_at',
      order: 'desc',
    })
    expect(screen.getByText('Showing 21–25 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(6)
    expect(
      screen.getByRole('button', { name: 'Go to page 3' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('clamps to the response page when the list shrinks after refetch', async () => {
    vi.mocked(useUsers).mockImplementation((params: UserListParams = {}) => {
      const requestedPage = params.page ?? 1
      const total = 15
      const pageSize = 10
      const totalPages = Math.ceil(total / pageSize)
      const page = Math.min(requestedPage, totalPages)
      const start = (page - 1) * pageSize

      return {
        data: {
          items: USERS.slice(start, Math.min(start + pageSize, total)),
          meta: { page, pageSize, total, totalPages },
        },
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useUsers>
    })

    renderPage('/accounts?page=3')

    await waitFor(() => {
      expect(currentParams().get('page')).toBe('2')
    })
    expect(lastUsersParams()).toMatchObject({ page: 2, pageSize: 10 })
    expect(screen.getByText('Showing 11–15 of 15')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Go to page 2' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('shows the empty state without a table, range line, or pagination', () => {
    mockUsersPage(0)

    renderPage()

    expect(
      screen.getByText(
        'No accounts yet. Add the first account to get started.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Account list pages' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument()
  })

  it('shows the loading state while accounts load', () => {
    mockUsersLoading()

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows the load error and retries', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUsersError(
      new ApiError('SERVER_ERROR', 'Internal server error', undefined, 500),
      refetch,
    )

    renderPage()

    expect(screen.getByText('Could not load accounts')).toBeInTheDocument()
    expect(
      screen.getByText('Something went wrong while loading the accounts.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows the localized not-authorized message on a 403 list response', () => {
    mockUsersError(new ApiError('FORBIDDEN', 'Forbidden', undefined, 403))

    renderPage()

    expect(
      screen.getByText('You do not have permission to perform this action.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Could not load accounts'),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows numbered pages with ellipses for long lists', () => {
    mockUsersPage(250)

    renderPage('/accounts?page=10')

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

  it('keeps the list consistent when an edit fails with LAST_ACTIVE_ADMIN', async () => {
    const user = userEvent.setup()
    const error = new ApiError(
      'LAST_ACTIVE_ADMIN',
      'At least one active System Admin must remain',
      undefined,
      409,
    )
    const mutate = vi.fn(
      (
        _variables: unknown,
        options?: { onError?: (error: unknown) => void },
      ) => {
        options?.onError?.(error)
      },
    )
    vi.mocked(useUpdateUser).mockReturnValue({
      mutate,
      isPending: false,
      error,
    } as unknown as ReturnType<typeof useUpdateUser>)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Edit User 1' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )

    expect(
      await within(dialog).findByText(
        'At least one active System Admin must remain.',
      ),
    ).toBeInTheDocument()
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(11)
    expect(screen.getByText('User 1')).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('blocks a Viewer through the route manifest role guard', () => {
    expect(routes).toHaveLength(1)
    expect(routes[0]).toMatchObject({
      path: '/accounts',
      allowedRoles: ['system_admin'],
    })

    renderGuardedRoute('viewer')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Not authorized' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Accounts' }),
    ).not.toBeInTheDocument()
    expect(useUsers).not.toHaveBeenCalled()
  })

  it('allows a System Admin through the route manifest role guard', () => {
    renderGuardedRoute('system_admin')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Accounts' }),
    ).toBeInTheDocument()
    expect(useUsers).toHaveBeenCalled()
    expect(screen.getByText('Showing 1–10 of 25')).toBeInTheDocument()
  })

  it('renders Arabic labels and mirrored pagination chevrons', async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      user: {
        ...ADMIN_SESSION,
        id: 'user-1',
        name: 'User 1',
        username: 'user.1',
      },
      status: 'authenticated',
    })
    await i18n.changeLanguage('ar')

    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'الحسابات' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'بيانات الحساب لا تشمل البريد الإلكتروني · تعديل بيانات الحساب لا يتطلب تغيير كلمة المرور ولا يعرض حقل كلمة المرور.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('عرض 1–10 من 25')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: /الاسم الكامل/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('مستخدم الاستعراض').length).toBeGreaterThan(0)
    expect(screen.getAllByText('نشط').length).toBeGreaterThan(0)
    expect(screen.getByText('حسابك')).toBeInTheDocument()
    expect(screen.getByText('12/12/2026')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'ترتيب حسب الاسم الكامل' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'تعديل User 1' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'إعادة تعيين كلمة المرور لـ User 1' }),
    ).toBeInTheDocument()
    const selfToggle = screen.getByRole('button', { name: 'تعطيل User 1' })
    expect(selfToggle).toBeDisabled()
    expect(selfToggle).not.toHaveAttribute('title')

    const editButton = screen.getByRole('button', { name: 'تعديل User 1' })
    await user.hover(editButton)
    const editTooltip = await screen.findByRole('tooltip')
    expect(editTooltip).toHaveTextContent('تعديل User 1')
    expect(editTooltip).toHaveAttribute('dir', 'rtl')
    expect(editTooltip).toHaveAttribute('data-side', 'top')
    await user.unhover(editButton)
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    const selfWrapper = selfToggle.parentElement as HTMLElement
    act(() => {
      selfWrapper.focus()
    })
    const selfTooltip = await screen.findByRole('tooltip')
    expect(selfTooltip).toHaveTextContent('لا يمكنك تعطيل حسابك أو تغيير دورك.')
    expect(selfTooltip).toHaveAttribute('dir', 'rtl')
    act(() => {
      selfWrapper.blur()
    })
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    })

    const previous = screen.getByRole('button', { name: 'الصفحة السابقة' })
    const next = screen.getByRole('button', { name: 'الصفحة التالية' })

    expect(previous.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(next.querySelector('.lucide-chevron-left')).not.toBeNull()
    expect(document.documentElement.dir).toBe('rtl')
  })
})

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMe, signIn, signOut } from '@/features/auth/api/auth.api'
import { createAppRoutes } from '@/app/guards/app-routes'
import { i18n } from '@/shared/i18n'
import {
  useSessionStore,
  type SessionUser,
} from '@/shared/stores/session.store'
import { ApiError } from '@/shared/types/api'
import {
  cancelPendingAction,
  clearMemory,
  confirmPendingAction,
  deleteConversation,
  fetchConversation,
  fetchConversationMessages,
  fetchConversations,
  fetchMemory,
  renameConversation,
} from '../api/assistant.api'
import { assistantKeys } from '../api/assistant.keys'
import {
  streamAssistantConversation,
  streamAssistantMessage,
  type AssistantSseOptions,
} from '../api/assistant.sse'
import { routes } from '../routes'
import type {
  AssistantConversationSummary,
  AssistantMemory,
  AssistantMessage,
  AssistantPendingAction,
  AssistantSseDoneData,
  AssistantSseProposalData,
} from '../types/assistant.types'
import { AssistantChatsPage } from './AssistantChatsPage'

vi.mock('@/features/auth/api/auth.api', () => ({
  fetchMe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('../api/assistant.api', () => ({
  cancelPendingAction: vi.fn(),
  clearMemory: vi.fn(),
  confirmPendingAction: vi.fn(),
  deleteConversation: vi.fn(),
  fetchConversation: vi.fn(),
  fetchConversationMessages: vi.fn(),
  fetchConversations: vi.fn(),
  fetchMemory: vi.fn(),
  renameConversation: vi.fn(),
}))

vi.mock('../api/assistant.sse', () => ({
  streamAssistantConversation: vi.fn(),
  streamAssistantMessage: vi.fn(),
}))

vi.mock('@/shared/ui/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const ADMIN_USER: SessionUser = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Admin User',
  username: 'admin',
  role: 'system_admin',
  status: 'active',
}

const VIEWER_USER: SessionUser = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Viewer User',
  username: 'viewer',
  role: 'viewer',
  status: 'active',
}

const CONV_A: AssistantConversationSummary = {
  id: '0192f0c4-0000-7000-8000-000000000101',
  title: 'Road assets',
  createdAt: '2026-12-24T09:00:00.000Z',
  updatedAt: '2026-12-24T10:00:00.000Z',
}

const CONV_B: AssistantConversationSummary = {
  id: '0192f0c4-0000-7000-8000-000000000102',
  title: 'Lighting audit',
  createdAt: '2026-12-23T09:00:00.000Z',
  updatedAt: '2026-12-23T10:00:00.000Z',
}

const NEW_CONV: AssistantConversationSummary = {
  id: '0192f0c4-0000-7000-8000-000000000201',
  title: 'Brand new chat',
  createdAt: '2026-12-25T09:00:00.000Z',
  updatedAt: '2026-12-25T09:05:00.000Z',
}

const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000301'
const FUTURE_EXPIRY = '2099-01-01T00:00:00.000Z'

const PROPOSAL: AssistantSseProposalData = {
  pendingActionId: PENDING_ACTION_ID,
  summary: 'Update asset AST-000001 status to needs maintenance',
  operation: 'asset_update',
  targetId: '0192f0c4-0000-7000-8000-000000000801',
  expiresAt: FUTURE_EXPIRY,
  status: 'pending',
}

const MEMORY: AssistantMemory = {
  summary: 'Prefers concise replies about lighting assets.',
  updatedAt: '2026-12-24T08:10:00.000Z',
}

function makeMessage(
  overrides: Partial<AssistantMessage> & Pick<AssistantMessage, 'id' | 'seq'>,
): AssistantMessage {
  return {
    kind: 'assistant_message',
    content: 'Message content',
    metadata: null,
    pendingActionId: null,
    createdAt: '2026-12-24T09:00:00.000Z',
    ...overrides,
  }
}

function makePendingAction(
  status: AssistantPendingAction['status'],
  overrides: Partial<AssistantPendingAction> = {},
): AssistantPendingAction {
  return {
    id: PENDING_ACTION_ID,
    conversationId: CONV_A.id,
    userId: VIEWER_USER.id,
    operation: 'asset_update',
    targetId: PROPOSAL.targetId ?? '0192f0c4-0000-7000-8000-000000000801',
    payload: {},
    summary: PROPOSAL.summary,
    status,
    result:
      status === 'executed'
        ? { assetId: '0192f0c4-0000-7000-8000-000000000801' }
        : null,
    failureReason: null,
    expiresAt: FUTURE_EXPIRY,
    resolvedAt: status === 'pending' ? null : '2026-12-25T09:10:00.000Z',
    createdAt: '2026-12-25T09:00:00.000Z',
    updatedAt: '2026-12-25T09:10:00.000Z',
    ...overrides,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

let currentConversations: AssistantConversationSummary[] = [CONV_A, CONV_B]
let currentMessages: Record<string, AssistantMessage[]> = {}

function setupDefaultApiMocks() {
  vi.mocked(fetchConversations).mockImplementation(async () => [
    ...currentConversations,
  ])
  vi.mocked(fetchConversation).mockImplementation(async (conversationId) => {
    const conversation =
      conversationId === NEW_CONV.id
        ? NEW_CONV
        : currentConversations.find((item) => item.id === conversationId)
    if (!conversation) {
      throw new ApiError(
        'CONVERSATION_NOT_FOUND',
        'Conversation not found',
        undefined,
        404,
      )
    }
    return conversation
  })
  vi.mocked(fetchConversationMessages).mockImplementation(
    async (conversationId) => [...(currentMessages[conversationId] ?? [])],
  )
  vi.mocked(fetchMemory).mockResolvedValue(MEMORY)
  vi.mocked(clearMemory).mockResolvedValue({ summary: '', updatedAt: null })
  vi.mocked(renameConversation).mockRejectedValue(new Error('not used'))
  vi.mocked(deleteConversation).mockResolvedValue(undefined)
  vi.mocked(confirmPendingAction).mockResolvedValue(
    makePendingAction('executed'),
  )
  vi.mocked(cancelPendingAction).mockResolvedValue(
    makePendingAction('cancelled'),
  )
}

function renderPage(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(
    [{ path: '/assistant', element: <AssistantChatsPage /> }],
    { initialEntries: [initialEntry] },
  )

  const view = render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>,
  )

  return { ...view, router, queryClient }
}

function renderApp(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(
    createAppRoutes({ './assistant/routes.tsx': { routes } }),
    { initialEntries: [initialEntry] },
  )

  const view = render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>,
  )

  return { ...view, router, queryClient }
}

function setupCreateStream() {
  const stream = deferred<AssistantSseDoneData>()
  let captured: AssistantSseOptions | undefined
  vi.mocked(streamAssistantConversation).mockImplementationOnce(
    (_message, options = {}) => {
      captured = options
      return stream.promise
    },
  )
  return {
    stream,
    getOptions: () => {
      if (!captured) {
        throw new Error('The create stream was not started yet.')
      }
      return captured
    },
  }
}

function setupMessageStream() {
  const stream = deferred<AssistantSseDoneData>()
  let captured: AssistantSseOptions | undefined
  vi.mocked(streamAssistantMessage).mockImplementationOnce(
    (_conversationId, _message, options = {}) => {
      captured = options
      return stream.promise
    },
  )
  return {
    stream,
    getOptions: () => {
      if (!captured) {
        throw new Error('The message stream was not started yet.')
      }
      return captured
    },
  }
}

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
  currentConversations = [CONV_A, CONV_B]
  currentMessages = {}
  setupDefaultApiMocks()
  vi.mocked(fetchMe).mockReset()
  vi.mocked(signIn).mockReset()
  vi.mocked(signOut).mockReset()
  useSessionStore.setState({ user: null, status: 'loading' })
})

describe('AssistantChatsPage routing and navigation', () => {
  it.each([
    ['viewer', VIEWER_USER, ['Dashboard', 'AI assistant', 'Assets', 'Map']],
    [
      'system_admin',
      ADMIN_USER,
      ['Dashboard', 'AI assistant', 'Assets', 'Map', 'Categories', 'Accounts'],
    ],
  ] as const)(
    'renders /assistant inside the shell for %s with the sparkles entry after Dashboard',
    async (_roleLabel, user, expectedLabels) => {
      vi.mocked(fetchMe).mockResolvedValueOnce(user)

      const { router } = renderApp('/assistant')

      expect(
        await screen.findByRole('heading', { level: 1, name: 'AI assistant' }),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/assistant')

      const page = document.querySelector('[data-slot="assistant-page"]')
      expect(page).not.toBeNull()
      expect(page).toHaveClass('flex', 'flex-1', 'min-h-0', 'flex-col')

      const workspace = document.querySelector(
        '[data-slot="assistant-workspace"]',
      )
      expect(workspace).not.toBeNull()
      expect(page?.children).toHaveLength(2)
      expect(page?.children[0].tagName).toBe('HEADER')
      expect(page?.children[1]).toBe(workspace)
      expect(workspace).toHaveClass(
        'flex',
        'flex-1',
        'min-h-[var(--assistant-workspace-min-height)]',
        'min-w-0',
        'overflow-hidden',
      )
      expect(workspace).not.toHaveClass('h-[var(--assistant-workspace-height)]')
      expect(workspace).not.toHaveClass(
        'max-compact:h-[var(--assistant-workspace-height-mobile)]',
      )

      const navigation = screen.getByRole('navigation', {
        name: 'Main navigation',
      })
      const links = within(navigation).getAllByRole('link')
      expect(
        links.map((link) => ({
          label: link.getAttribute('aria-label'),
          href: link.getAttribute('href'),
        })),
      ).toEqual(
        expectedLabels.map((label, index) => ({
          label,
          href: [
            '/',
            '/assistant',
            '/assets',
            '/map',
            '/categories',
            '/accounts',
          ][index],
        })),
      )

      const assistantLink = links[1]
      expect(assistantLink).toHaveAttribute('aria-current', 'page')
      expect(assistantLink.querySelector('.lucide-sparkles')).not.toBeNull()
      expect(assistantLink.className).toContain('--shell-nav-item-active-bg')
    },
  )

  it('redirects an unauthenticated visitor away from /assistant to /login', async () => {
    vi.mocked(fetchMe).mockRejectedValueOnce(
      new ApiError('UNAUTHORIZED', 'Unauthorized', undefined, 401),
    )

    const { router } = renderApp('/assistant')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(
      document.querySelector('[data-slot="assistant-workspace"]'),
    ).toBeNull()
  })
})

describe('AssistantChatsPage workspace and URL state', () => {
  it('shows the new-chat empty state, starts the create stream, and updates the URL without losing the stream', async () => {
    const user = userEvent.setup()
    const { router } = renderPage('/assistant')
    const { stream, getOptions } = setupCreateStream()

    expect(await screen.findByText('Ask about GeoWathiq')).toBeInTheDocument()
    expect(router.state.location.search).toBe('')

    const log = screen.getByRole('log', { name: 'AI assistant' })
    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'Show me assets')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => {
      expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    })
    expect(streamAssistantConversation).toHaveBeenCalledWith(
      'Show me assets',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    expect(within(log).getByText('Show me assets')).toBeInTheDocument()
    expect(screen.getByText('Assistant is replying...')).toBeInTheDocument()
    expect(composer).toBeDisabled()

    await act(async () => {
      getOptions().onDelta?.({ delta: 'Hello' })
    })
    expect(within(log).getByText('Hello')).toBeInTheDocument()

    await act(async () => {
      getOptions().onDelta?.({ delta: ' world' })
    })
    expect(within(log).getByText('Hello world')).toBeInTheDocument()
    expect(
      log.querySelectorAll(
        '[data-slot="message-bubble"][data-role="assistant"]',
      ),
    ).toHaveLength(1)

    currentConversations = [NEW_CONV, CONV_A, CONV_B]
    currentMessages[NEW_CONV.id] = [
      makeMessage({
        id: 'new-u1',
        seq: 1,
        kind: 'user_message',
        content: 'Show me assets',
      }),
      makeMessage({
        id: 'new-a1',
        seq: 2,
        kind: 'assistant_message',
        content: 'Persisted final reply',
      }),
    ]

    act(() => {
      getOptions().onDone?.({ conversationId: NEW_CONV.id })
    })

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/assistant')
      expect(router.state.location.search).toBe(`?chat=${NEW_CONV.id}`)
    })

    expect(screen.getByText('Assistant is replying...')).toBeInTheDocument()
    expect(composer).toBeDisabled()
    await waitFor(() => {
      expect(within(log).getByText('Hello world')).toBeInTheDocument()
    })

    await act(async () => {
      getOptions().onDelta?.({ delta: '!' })
    })
    expect(within(log).getByText('Hello world!')).toBeInTheDocument()

    await act(async () => {
      stream.resolve({ conversationId: NEW_CONV.id })
    })

    expect(
      await within(log).findByText('Persisted final reply'),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(composer).not.toBeDisabled()
    })
    expect(streamAssistantMessage).not.toHaveBeenCalled()
    expect(
      await screen.findByRole('button', { name: /Brand new chat/ }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('loads an owned conversation from ?chat= with active highlight, ordered transcript, and desktop panes', async () => {
    currentMessages[CONV_A.id] = [
      makeMessage({
        id: 'a2',
        seq: 2,
        kind: 'assistant_message',
        content: 'Second reply',
      }),
      makeMessage({
        id: 'a1',
        seq: 1,
        kind: 'user_message',
        content: 'First question',
      }),
    ]
    const user = userEvent.setup()
    const { router } = renderPage(`/assistant?chat=${CONV_A.id}`)

    expect(await screen.findByText('First question')).toBeInTheDocument()
    const log = screen.getByRole('log', { name: 'AI assistant' })
    const bubbles = Array.from(
      log.querySelectorAll('[data-slot="message-bubble"]'),
    )
    expect(bubbles.map((bubble) => bubble.textContent)).toEqual([
      expect.stringContaining('First question'),
      expect.stringContaining('Second reply'),
    ])

    const activeItem = screen.getByRole('button', { name: /Road assets/ })
    expect(activeItem).toHaveAttribute('aria-current', 'true')
    expect(
      screen.getByRole('button', { name: /Lighting audit/ }),
    ).not.toHaveAttribute('aria-current')

    const header = document.querySelector(
      '[data-slot="assistant-thread-header"]',
    )
    expect(
      within(header as HTMLElement).getByText('Road assets'),
    ).toBeInTheDocument()

    const workspace = document.querySelector(
      '[data-slot="assistant-workspace"]',
    )
    expect(workspace?.className).toContain('overflow-hidden')
    const pane = screen.getByRole('complementary', { name: 'Chats' })
    expect(pane.className).toContain('flex')
    expect(pane.className).toContain('h-full')
    expect(pane.className).toContain('min-h-0')
    expect(pane.className).toContain('--assistant-list-width')
    expect(pane.className).toContain('border-e')
    expect(pane.querySelector('[tabindex="-1"]')?.className).toContain(
      'min-h-0 flex-1 overflow-y-auto',
    )
    expect(log.className).toContain('overflow-y-auto')
    expect(
      document.querySelector('[data-slot="assistant-composer"]')?.className,
    ).toContain('shrink-0')

    const trigger = screen.getByRole('button', { name: 'Chats' })
    expect(trigger.className).toContain('max-compact:inline-flex')

    await user.click(screen.getByRole('button', { name: /Lighting audit/ }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/assistant')
      expect(router.state.location.search).toBe(`?chat=${CONV_B.id}`)
    })
    expect(
      await screen.findByRole('button', { name: /Lighting audit/ }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('shows a non-disclosing unavailable state for a foreign chat id without leaking previous transcript', async () => {
    currentMessages[CONV_A.id] = [
      makeMessage({
        id: 'owned-1',
        seq: 1,
        kind: 'assistant_message',
        content: 'Owned transcript secret',
      }),
    ]
    const { router } = renderPage(`/assistant?chat=${CONV_A.id}`)

    const log = screen.getByRole('log', { name: 'AI assistant' })
    expect(
      await within(log).findByText('Owned transcript secret'),
    ).toBeInTheDocument()

    vi.mocked(fetchConversation).mockRejectedValueOnce(
      new ApiError(
        'CONVERSATION_NOT_FOUND',
        'RAW_CONVERSATION_LOOKUP_DETAIL',
        undefined,
        404,
      ),
    )
    vi.mocked(fetchConversationMessages).mockRejectedValueOnce(
      new ApiError(
        'CONVERSATION_NOT_FOUND',
        'RAW_CONVERSATION_LOOKUP_DETAIL',
        undefined,
        404,
      ),
    )

    await act(async () => {
      await router.navigate('/assistant?chat=foreign-conversation-id')
    })

    const unavailable = await screen.findByRole('alert')
    expect(
      within(unavailable).getByText('Chat unavailable'),
    ).toBeInTheDocument()
    expect(
      within(unavailable).getByText(
        'This chat is not available for your account. It may have been deleted or the link is invalid.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Owned transcript secret'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('RAW_CONVERSATION_LOOKUP_DETAIL'),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/CONVERSATION_NOT_FOUND/)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Message the assistant')).toBeDisabled()
  })

  it('treats a validation-invalid chat id as the same non-disclosing unavailable state', async () => {
    vi.mocked(fetchConversation).mockRejectedValue(
      new ApiError(
        'VALIDATION_FAILED',
        'RAW_VALIDATION_DETAIL',
        undefined,
        400,
      ),
    )
    vi.mocked(fetchConversationMessages).mockRejectedValue(
      new ApiError(
        'VALIDATION_FAILED',
        'RAW_VALIDATION_DETAIL',
        undefined,
        400,
      ),
    )

    renderPage('/assistant?chat=not-a-conversation-id')

    const unavailable = await screen.findByRole('alert')
    expect(
      within(unavailable).getByText('Chat unavailable'),
    ).toBeInTheDocument()
    expect(screen.queryByText('RAW_VALIDATION_DETAIL')).not.toBeInTheDocument()
    expect(screen.queryByText(/VALIDATION_FAILED/)).not.toBeInTheDocument()
  })
})

describe('AssistantChatsPage streaming, errors, and pending actions', () => {
  it('shows the assistant-unavailable state for failed loads and retries only manually', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchConversationMessages).mockRejectedValueOnce(
      new ApiError(
        'ASSISTANT_UNAVAILABLE',
        'RAW_MODEL_UNAVAILABLE_DETAIL',
        undefined,
        503,
      ),
    )
    currentMessages[CONV_A.id] = [
      makeMessage({
        id: 'retry-1',
        seq: 1,
        kind: 'assistant_message',
        content: 'Loaded after manual retry',
      }),
    ]

    renderPage(`/assistant?chat=${CONV_A.id}`)

    expect(
      await screen.findByText(
        'The assistant is currently unavailable. Your message was kept and no action was executed.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/RAW_MODEL_UNAVAILABLE_DETAIL/)).toBeNull()
    expect(screen.getByLabelText('Message the assistant')).toBeDisabled()
    expect(fetchConversationMessages).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    const log = screen.getByRole('log', { name: 'AI assistant' })
    expect(
      await within(log).findByText('Loaded after manual retry'),
    ).toBeInTheDocument()
    expect(fetchConversationMessages).toHaveBeenCalledTimes(2)
    expect(screen.getByLabelText('Message the assistant')).not.toBeDisabled()
  })

  it('renders a failed first turn once and keeps it visible while its transcript loads', async () => {
    const user = userEvent.setup()
    const { router, queryClient } = renderPage('/assistant')
    const { stream, getOptions } = setupCreateStream()
    const persisted = deferred<AssistantMessage[]>()
    const failedMessages = [
      makeMessage({
        id: 'failed-u1',
        seq: 1,
        kind: 'user_message',
        content: 'fail once',
      }),
      makeMessage({
        id: 'failed-e1',
        seq: 2,
        kind: 'error',
        content:
          'Something went wrong while getting a reply. Your message was kept and no action was executed.',
        metadata: { code: 'ASSISTANT_TURN_FAILED' },
      }),
    ]
    let newChatFetches = 0
    vi.mocked(fetchConversationMessages).mockImplementation(
      (conversationId) => {
        if (conversationId === NEW_CONV.id) {
          newChatFetches += 1
          if (newChatFetches === 1) {
            return persisted.promise
          }
        }
        return Promise.resolve([...(currentMessages[conversationId] ?? [])])
      },
    )
    expect(await screen.findByText('Ask about GeoWathiq')).toBeInTheDocument()

    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'fail once')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => {
      expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    })

    const apiError = new ApiError(
      'ASSISTANT_TURN_FAILED',
      'Mock turn failure',
      undefined,
      500,
    )
    await act(async () => {
      getOptions().onError?.(apiError)
      getOptions().onDone?.({ conversationId: NEW_CONV.id })
      stream.reject(apiError)
    })

    await waitFor(() => {
      expect(router.state.location.search).toBe(`?chat=${NEW_CONV.id}`)
    })
    expect(newChatFetches).toBe(1)
    const log = screen.getByRole('log', { name: 'AI assistant' })
    const expectSingleFailedTurn = () => {
      expect(document.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
      expect(
        log.querySelectorAll('[data-slot="message-bubble"][data-role="user"]'),
      ).toHaveLength(1)
      expect(within(log).getByText('fail once')).toBeInTheDocument()
      expect(
        log.querySelectorAll('[data-slot="assistant-error-alert"]'),
      ).toHaveLength(1)
      expect(within(log).getByRole('alert')).toHaveTextContent(
        'Something went wrong while getting a reply. Your message was kept and no action was executed.',
      )
      expect(
        within(log).getAllByRole('button', { name: 'Retry' }),
      ).toHaveLength(1)
    }
    expectSingleFailedTurn()

    currentMessages[NEW_CONV.id] = failedMessages
    await act(async () => {
      persisted.resolve(failedMessages)
      await persisted.promise
    })
    await waitFor(() => {
      expect(
        queryClient.getQueryState(assistantKeys.messages(NEW_CONV.id))?.status,
      ).toBe('success')
    })
    expectSingleFailedTurn()
  })

  it('keeps a successful first turn visible while navigation loads and shows the persisted transcript once after it settles', async () => {
    const user = userEvent.setup()
    const { router, queryClient } = renderPage('/assistant')
    const { stream, getOptions } = setupCreateStream()
    const persisted = deferred<AssistantMessage[]>()
    let newChatFetches = 0
    vi.mocked(fetchConversationMessages).mockImplementation(
      (conversationId) => {
        if (conversationId === NEW_CONV.id) {
          newChatFetches += 1
          if (newChatFetches === 1) {
            return persisted.promise
          }
        }
        return Promise.resolve([...(currentMessages[conversationId] ?? [])])
      },
    )
    expect(await screen.findByText('Ask about GeoWathiq')).toBeInTheDocument()

    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'Show me assets')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => {
      expect(streamAssistantConversation).toHaveBeenCalledTimes(1)
    })
    await act(async () => {
      getOptions().onDelta?.({ delta: 'Hello world' })
    })
    const log = screen.getByRole('log', { name: 'AI assistant' })
    expect(within(log).getByText('Hello world')).toBeInTheDocument()

    currentConversations = [NEW_CONV, CONV_A, CONV_B]
    currentMessages[NEW_CONV.id] = [
      makeMessage({
        id: 'new-u1',
        seq: 1,
        kind: 'user_message',
        content: 'Show me assets',
      }),
      makeMessage({
        id: 'new-a1',
        seq: 2,
        kind: 'assistant_message',
        content: 'Persisted final reply',
      }),
    ]
    act(() => {
      getOptions().onDone?.({ conversationId: NEW_CONV.id })
    })
    await waitFor(() => {
      expect(router.state.location.search).toBe(`?chat=${NEW_CONV.id}`)
    })
    expect(newChatFetches).toBe(1)
    expect(document.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
    expect(within(log).getByText('Hello world')).toBeInTheDocument()
    expect(
      log.querySelectorAll('[data-slot="message-bubble"][data-role="user"]'),
    ).toHaveLength(1)
    expect(screen.queryByText('Persisted final reply')).toBeNull()

    await act(async () => {
      persisted.resolve([...currentMessages[NEW_CONV.id]])
      await persisted.promise
    })
    await waitFor(() => {
      expect(
        queryClient.getQueryState(assistantKeys.messages(NEW_CONV.id))?.status,
      ).toBe('success')
    })
    expect(document.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
    expect(within(log).getByText('Hello world')).toBeInTheDocument()
    expect(
      log.querySelectorAll('[data-slot="message-bubble"][data-role="user"]'),
    ).toHaveLength(1)
    expect(
      log.querySelectorAll(
        '[data-slot="message-bubble"][data-role="assistant"]',
      ),
    ).toHaveLength(1)
    expect(screen.queryByText('Persisted final reply')).toBeNull()

    await act(async () => {
      stream.resolve({ conversationId: NEW_CONV.id })
    })
    await waitFor(() => {
      expect(within(log).getByText('Persisted final reply')).toBeInTheDocument()
    })
    expect(document.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
    expect(within(log).queryByText('Hello world')).toBeNull()
    expect(
      log.querySelectorAll('[data-slot="message-bubble"][data-role="user"]'),
    ).toHaveLength(1)
    expect(within(log).getByText('Show me assets')).toBeInTheDocument()
    expect(
      log.querySelectorAll(
        '[data-slot="message-bubble"][data-role="assistant"]',
      ),
    ).toHaveLength(1)
  })

  it('keeps a failed turn inline with manual Retry and never retries automatically', async () => {
    const user = userEvent.setup()
    const { router } = renderPage(`/assistant?chat=${CONV_A.id}`)
    await screen.findByText('Ask about GeoWathiq')

    vi.mocked(streamAssistantMessage).mockRejectedValueOnce(
      new ApiError(
        'ASSISTANT_TURN_FAILED',
        'RAW_TURN_FAILURE_DETAIL',
        undefined,
        500,
      ),
    )
    vi.mocked(streamAssistantMessage).mockResolvedValueOnce({
      conversationId: CONV_A.id,
    })

    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'Update asset status')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(
      await screen.findByText(
        'Something went wrong while getting a reply. Your message was kept and no action was executed.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/RAW_TURN_FAILURE_DETAIL/)).toBeNull()
    const log = screen.getByRole('log', { name: 'AI assistant' })
    expect(within(log).getByText('Update asset status')).toBeInTheDocument()
    expect(streamAssistantMessage).toHaveBeenCalledTimes(1)

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40))
    })
    expect(streamAssistantMessage).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(streamAssistantMessage).toHaveBeenCalledTimes(2)
    })
    expect(streamAssistantMessage).toHaveBeenLastCalledWith(
      CONV_A.id,
      'Update asset status',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(router.state.location.search).toBe(`?chat=${CONV_A.id}`)
  })

  it('renders a streamed proposal card and updates it after confirm calls the backend', async () => {
    const user = userEvent.setup()
    renderPage(`/assistant?chat=${CONV_A.id}`)
    await screen.findByText('Ask about GeoWathiq')
    const { getOptions } = setupMessageStream()

    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'Change asset status')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => {
      expect(streamAssistantMessage).toHaveBeenCalledTimes(1)
    })

    await act(async () => {
      getOptions().onProposal?.(PROPOSAL)
    })

    expect(
      await screen.findByText('Action waiting for confirmation'),
    ).toBeInTheDocument()
    expect(screen.getByText(PROPOSAL.summary)).toBeInTheDocument()
    const card = screen
      .getByText('Action waiting for confirmation')
      .closest('[role="group"]') as HTMLElement
    expect(within(card).getByText('Needs confirmation')).toBeInTheDocument()
    expect(
      within(card).getByRole('button', { name: 'Confirm' }),
    ).toBeInTheDocument()
    expect(
      within(card).getByRole('button', { name: 'Cancel' }),
    ).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(confirmPendingAction).toHaveBeenCalledWith(
        CONV_A.id,
        PENDING_ACTION_ID,
      )
    })
    await waitFor(() => {
      expect(within(card).getByText('Done')).toBeInTheDocument()
    })
    expect(
      within(card).getByText('This action was completed.'),
    ).toBeInTheDocument()
    expect(
      within(card).queryByRole('button', { name: 'Confirm' }),
    ).not.toBeInTheDocument()
  })

  it('cancels a streamed proposal card and updates it after the backend responds', async () => {
    const user = userEvent.setup()
    renderPage(`/assistant?chat=${CONV_A.id}`)
    await screen.findByText('Ask about GeoWathiq')
    const { getOptions } = setupMessageStream()

    const composer = screen.getByLabelText('Message the assistant')
    await user.type(composer, 'Change asset status')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => {
      expect(streamAssistantMessage).toHaveBeenCalledTimes(1)
    })
    await act(async () => {
      getOptions().onProposal?.(PROPOSAL)
    })

    const card = (
      await screen.findByText('Action waiting for confirmation')
    ).closest('[role="group"]') as HTMLElement
    await user.click(within(card).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(cancelPendingAction).toHaveBeenCalledWith(
        CONV_A.id,
        PENDING_ACTION_ID,
      )
    })
    await waitFor(() => {
      expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    })
    expect(
      within(card).getByText(
        'This action was cancelled and no change was made.',
      ),
    ).toBeInTheDocument()
    expect(
      within(card).queryByRole('button', { name: 'Cancel' }),
    ).not.toBeInTheDocument()
  })

  it('disables the composer while streaming and aborts on chat switch and unmount', async () => {
    const user = userEvent.setup()
    const streams: AssistantSseOptions[] = []
    vi.mocked(streamAssistantMessage).mockImplementation(
      (_conversationId, _message, options = {}) => {
        const stream = deferred<AssistantSseDoneData>()
        options.signal?.addEventListener('abort', () => {
          stream.reject(
            new DOMException('The operation was aborted.', 'AbortError'),
          )
        })
        streams.push(options)
        return stream.promise
      },
    )

    const { router, unmount } = renderPage(`/assistant?chat=${CONV_A.id}`)
    await screen.findByText('Ask about GeoWathiq')
    const composer = screen.getByLabelText('Message the assistant')

    await user.type(composer, 'First chat message')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => {
      expect(streams).toHaveLength(1)
    })
    expect(screen.getByText('Assistant is replying...')).toBeInTheDocument()
    expect(composer).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    expect(streams[0].signal?.aborted).toBe(false)

    await user.click(screen.getByRole('button', { name: /Lighting audit/ }))

    await waitFor(() => {
      expect(router.state.location.search).toBe(`?chat=${CONV_B.id}`)
    })
    expect(streams[0].signal?.aborted).toBe(true)
    expect(screen.queryByText('First chat message')).not.toBeInTheDocument()
    const nextComposer = await screen.findByLabelText('Message the assistant')
    await waitFor(() => {
      expect(nextComposer).not.toBeDisabled()
    })

    await user.type(nextComposer, 'Second chat message')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => {
      expect(streams).toHaveLength(2)
    })
    expect(streams[1].signal?.aborted).toBe(false)

    unmount()
    expect(streams[1].signal?.aborted).toBe(true)
  })
})

describe('AssistantChatsPage mobile Sheet, Memory dialog, and delete', () => {
  it('opens the conversation list in the Sheet from the compact trigger and selects a conversation', async () => {
    const user = userEvent.setup()
    const { router } = renderPage(`/assistant?chat=${CONV_A.id}`)

    expect(await screen.findByText('Ask about GeoWathiq')).toBeInTheDocument()
    const trigger = screen.getByRole('button', { name: 'Chats' })
    expect(trigger.className).toContain('max-compact:inline-flex')

    await user.click(trigger)

    const dialog = await screen.findByRole('dialog', { name: 'Chats' })
    expect(
      within(dialog).getByRole('button', { name: /Road assets/ }),
    ).toHaveAttribute('aria-current', 'true')
    expect(
      within(dialog).getByRole('button', { name: 'New chat' }),
    ).toBeInTheDocument()

    await user.click(
      within(dialog).getByRole('button', { name: /Lighting audit/ }),
    )

    await waitFor(() => {
      expect(router.state.location.search).toBe(`?chat=${CONV_B.id}`)
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Chats' })).toBeNull()
    })
  })

  it('opens the controlled Memory dialog from the page header button', async () => {
    const user = userEvent.setup()
    renderPage(`/assistant?chat=${CONV_A.id}`)
    await screen.findByText('Ask about GeoWathiq')

    await user.click(screen.getByRole('button', { name: 'Memory' }))

    const dialog = await screen.findByRole('dialog', {
      name: 'Assistant memory',
    })
    expect(await within(dialog).findByText(MEMORY.summary)).toBeInTheDocument()
    expect(fetchMemory).toHaveBeenCalledTimes(1)

    await user.click(
      within(dialog).getAllByRole('button', { name: 'Close' })[0],
    )
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Assistant memory' }),
      ).toBeNull()
    })
  })

  it('clears ?chat= when the active conversation is deleted', async () => {
    const user = userEvent.setup()
    vi.mocked(deleteConversation).mockImplementation(async (conversationId) => {
      currentConversations = currentConversations.filter(
        (conversation) => conversation.id !== conversationId,
      )
    })
    const { router } = renderPage(`/assistant?chat=${CONV_A.id}`)

    expect(await screen.findByText('Ask about GeoWathiq')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Chat actions' })[0])
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const confirmDialog = await screen.findByRole('alertdialog', {
      name: 'Delete chat?',
    })
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Delete' }),
    )

    await waitFor(() => {
      expect(deleteConversation).toHaveBeenCalledWith(CONV_A.id)
    })
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/assistant')
      expect(router.state.location.search).toBe('')
    })
    expect(
      await screen.findByRole('button', { name: /Lighting audit/ }),
    ).not.toHaveAttribute('aria-current')
    expect(screen.getByText('Ask about GeoWathiq')).toBeInTheDocument()
  })
})

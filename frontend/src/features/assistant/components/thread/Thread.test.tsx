import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import type {
  AssistantMessage,
  AssistantSseProposalData,
} from '../../types/assistant.types'
import { Thread } from './Thread'
import type { ThreadProps } from './thread.types'

function renderThread(props: ThreadProps = {}) {
  const utils = render(
    <I18nextProvider i18n={i18n}>
      <Thread {...props} />
    </I18nextProvider>,
  )
  return {
    ...utils,
    rerenderThread(nextProps: ThreadProps) {
      utils.rerender(
        <I18nextProvider i18n={i18n}>
          <Thread {...nextProps} />
        </I18nextProvider>,
      )
    },
  }
}

function makeMessage(
  overrides: Partial<AssistantMessage> &
    Pick<AssistantMessage, 'id' | 'seq' | 'kind' | 'content'>,
): AssistantMessage {
  return {
    metadata: null,
    pendingActionId: null,
    createdAt: '2026-12-17T08:00:00.000Z',
    ...overrides,
  }
}

const sseProposal: AssistantSseProposalData = {
  pendingActionId: 'pa-live',
  summary: 'Create asset Pump 7',
  operation: 'asset_create',
  targetId: null,
  expiresAt: '2026-12-26T08:00:00.000Z',
  status: 'pending',
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('Thread', () => {
  it('renders the persisted transcript in ascending seq order', () => {
    const { container } = renderThread({
      messages: [
        makeMessage({
          id: 'm3',
          seq: 3,
          kind: 'user_message',
          content: 'Third event',
        }),
        makeMessage({
          id: 'm1',
          seq: 1,
          kind: 'user_message',
          content: 'First event',
        }),
        makeMessage({
          id: 'm2',
          seq: 2,
          kind: 'assistant_message',
          content: 'Second event',
        }),
      ],
    })

    const bubbles = Array.from(
      container.querySelectorAll('[data-slot="message-bubble"]'),
    )
    const texts = bubbles.map((bubble) => bubble.textContent ?? '')
    expect(texts[0]).toContain('First event')
    expect(texts[1]).toContain('Second event')
    expect(texts[2]).toContain('Third event')
    expect(texts[0]).not.toContain('Second event')
    expect(screen.getByRole('log')).toHaveAttribute('aria-live', 'off')
  })

  it('escapes HTML-like content in submitted and model messages and only links safe URLs', () => {
    const { container } = renderThread({
      messages: [
        makeMessage({
          id: 'u1',
          seq: 1,
          kind: 'user_message',
          content: '<b>not bold</b> https://example.com/doc',
        }),
        makeMessage({
          id: 'a1',
          seq: 2,
          kind: 'assistant_message',
          content: '<script>alert(1)</script> <img src=x onerror=alert(1)>',
        }),
      ],
    })

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect(container.textContent).toContain('<script>alert(1)</script>')
    expect(container.textContent).toContain('<b>not bold</b>')
    const link = screen.getByRole('link', { name: 'https://example.com/doc' })
    expect(link).toHaveAttribute('href', 'https://example.com/doc')
  })

  it('shows proposal, confirmation, cancellation, result, and error events inline without raw metadata or secrets', () => {
    const { container } = renderThread({
      messages: [
        makeMessage({
          id: 'p1',
          seq: 1,
          kind: 'proposal',
          content: 'Create asset Pump 7',
          pendingActionId: 'pa-1',
          metadata: {
            operation: 'asset_create',
            pendingActionId: 'pa-1',
            status: 'pending',
            expiresAt: '2026-12-26T08:00:00.000Z',
            internalSecret: 'top-secret-token',
          },
        }),
        makeMessage({
          id: 'c1',
          seq: 2,
          kind: 'confirmation',
          content: 'User confirmed the pending action.',
          metadata: {
            operation: 'asset_create',
            pendingActionId: 'pa-1',
            status: 'executed',
          },
        }),
        makeMessage({
          id: 'x1',
          seq: 3,
          kind: 'cancellation',
          content: 'User cancelled the pending action.',
          metadata: { status: 'cancelled', hiddenNote: 'secret-cancel' },
        }),
        makeMessage({
          id: 'r1',
          seq: 4,
          kind: 'result',
          content: 'The action failed: <code>Name already exists</code>',
          metadata: {
            status: 'failed',
            failureReason: 'Name already exists',
            rawResult: { token: 'secret-result' },
          },
        }),
        makeMessage({
          id: 'e1',
          seq: 5,
          kind: 'error',
          content: 'Internal English failure with hidden details',
          metadata: {
            code: 'ASSISTANT_UNAVAILABLE',
            internalDetail: 'secret-detail',
          },
        }),
      ],
    })

    const events = container.querySelectorAll('[data-slot="thread-event"]')
    expect(events).toHaveLength(4)
    expect(
      screen.getByText('Action waiting for confirmation'),
    ).toBeInTheDocument()
    expect(screen.getByText('Create asset Pump 7')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.getByText('This action was completed.')).toBeInTheDocument()
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
    expect(
      screen.getByText('This action was cancelled and no change was made.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(
      screen.getByText('The action failed: <code>Name already exists</code>'),
    ).toBeInTheDocument()
    expect(container.querySelector('code')).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The assistant is currently unavailable. Your message was kept and no action was executed.',
    )
    expect(
      screen.queryByText('Internal English failure with hidden details'),
    ).toBeNull()
    expect(screen.queryByText(/User confirmed the pending action/)).toBeNull()

    const text = container.textContent ?? ''
    for (const secret of [
      'top-secret-token',
      'secret-cancel',
      'secret-result',
      'secret-detail',
      'ASSISTANT_UNAVAILABLE',
    ]) {
      expect(text).not.toContain(secret)
    }
  })

  it('renders proposal events through the pending-action card render slot and falls back inline', () => {
    const card = vi.fn(
      (proposal: {
        pendingActionId: string
        summary: string
        operation: string | null
      }) => (
        <div data-testid="pending-card">
          {proposal.pendingActionId}|{proposal.summary}|{proposal.operation}
        </div>
      ),
    )
    const proposalMessage = makeMessage({
      id: 'p1',
      seq: 1,
      kind: 'proposal',
      content: 'Create asset Pump 7',
      pendingActionId: 'pa-1',
      metadata: {
        operation: 'asset_create',
        pendingActionId: 'pa-1',
        status: 'pending',
        targetId: 'target-1',
        expiresAt: '2026-12-26T08:00:00.000Z',
      },
    })

    const { rerenderThread } = renderThread({
      messages: [proposalMessage],
      renderPendingActionCard: card,
    })

    expect(card).toHaveBeenCalledTimes(1)
    expect(card.mock.calls[0][0]).toMatchObject({
      pendingActionId: 'pa-1',
      summary: 'Create asset Pump 7',
      operation: 'asset_create',
      targetId: 'target-1',
      expiresAt: '2026-12-26T08:00:00.000Z',
      status: 'pending',
      messageId: 'p1',
    })
    expect(screen.getByTestId('pending-card')).toHaveTextContent(
      'pa-1|Create asset Pump 7|asset_create',
    )
    expect(screen.queryByText('Action waiting for confirmation')).toBeNull()

    rerenderThread({ messages: [proposalMessage] })
    expect(
      screen.getByText('Action waiting for confirmation'),
    ).toBeInTheDocument()

    const liveCard = vi.fn(
      (proposal: { pendingActionId: string; summary: string }) => (
        <div data-testid="live-card">
          {proposal.pendingActionId}|{proposal.summary}
        </div>
      ),
    )
    rerenderThread({
      messages: [],
      renderPendingActionCard: liveCard,
      liveTurn: {
        userMessage: 'Add a pump',
        streamingText: '',
        isStreaming: true,
        proposals: [sseProposal],
      },
    })
    expect(liveCard).toHaveBeenCalledWith(
      expect.objectContaining({
        pendingActionId: 'pa-live',
        summary: 'Create asset Pump 7',
      }),
    )
    expect(screen.getByTestId('live-card')).toHaveTextContent(
      'pa-live|Create asset Pump 7',
    )
  })

  it('shows the approved empty state and read-only note when there is no conversation content', () => {
    const { rerenderThread } = renderThread()

    expect(
      screen.getByRole('log', { name: 'AI assistant' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ask about GeoWathiq')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ask about assets, categories, and dashboard indicators, or request tasks you are allowed to perform.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Your role can ask questions and read data. Write actions are not available for your role.',
      ),
    ).toBeNull()

    rerenderThread({ readOnly: true })
    expect(
      screen.getByText(
        'Your role can ask questions and read data. Write actions are not available for your role.',
      ),
    ).toBeInTheDocument()
  })

  it('shows skeleton bubbles while loading the transcript', () => {
    const { container } = renderThread({ isLoading: true })

    expect(
      container.querySelectorAll('[data-slot="thread-skeleton"]'),
    ).toHaveLength(1)
    expect(
      container.querySelectorAll(
        '[data-slot="thread-skeleton"] [data-slot="skeleton"]',
      ).length,
    ).toBeGreaterThanOrEqual(3)
    expect(screen.getByText('Loading conversation...')).toHaveAttribute(
      'role',
      'status',
    )
    expect(screen.queryByText('Ask about GeoWathiq')).toBeNull()
  })

  it('keeps a failed or streaming live turn visible instead of the skeleton while the transcript loads', () => {
    const onRetry = vi.fn()
    const { container, rerenderThread } = renderThread({
      isLoading: true,
      liveTurn: {
        userMessage: 'Message kept while loading',
        streamingText: '',
        isStreaming: false,
        error: new ApiError('ASSISTANT_TURN_FAILED', 'failed'),
        onRetry,
      },
    })

    expect(container.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
    expect(screen.queryByText('Loading conversation...')).toBeNull()
    expect(
      container.querySelectorAll(
        '[data-slot="message-bubble"][data-role="user"]',
      ),
    ).toHaveLength(1)
    expect(screen.getByText('Message kept while loading')).toBeInTheDocument()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Something went wrong while getting a reply. Your message was kept and no action was executed.',
    )
    expect(screen.getAllByRole('button', { name: 'Retry' })).toHaveLength(1)

    rerenderThread({
      isLoading: true,
      liveTurn: {
        userMessage: 'Show assets',
        streamingText: 'Loading reply',
        isStreaming: true,
      },
    })
    expect(container.querySelector('[data-slot="thread-skeleton"]')).toBeNull()
    expect(screen.getByText('Show assets')).toBeInTheDocument()
    expect(screen.getByText('Loading reply')).toBeInTheDocument()
  })

  it('shows typing dots before the first delta, an inline cursor during deltas, and no token announcements', () => {
    const { container, rerenderThread } = renderThread({
      liveTurn: {
        userMessage: 'Hello',
        streamingText: '',
        isStreaming: true,
      },
    })

    expect(
      container.querySelector('[data-slot="message-bubble"][data-role="user"]'),
    ).toHaveTextContent('Hello')
    expect(
      container.querySelectorAll('[data-slot="assistant-typing-dot"]'),
    ).toHaveLength(3)
    expect(container.querySelector('[data-slot="streaming-cursor"]')).toBeNull()
    expect(
      container.querySelector('[data-slot="thread-live-region"]'),
    ).toHaveTextContent('')

    rerenderThread({
      liveTurn: {
        userMessage: 'Hello',
        streamingText: 'Partial answer',
        isStreaming: true,
      },
    })

    expect(
      container.querySelectorAll('[data-slot="assistant-typing-dot"]'),
    ).toHaveLength(0)
    expect(
      container.querySelector('[data-slot="streaming-cursor"]'),
    ).not.toBeNull()
    expect(screen.getByText('Partial answer')).toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="thread-live-region"]'),
    ).toHaveTextContent('')

    rerenderThread({
      messages: [
        makeMessage({
          id: 'u1',
          seq: 1,
          kind: 'user_message',
          content: 'Hello',
        }),
        makeMessage({
          id: 'a1',
          seq: 2,
          kind: 'assistant_message',
          content: 'Final answer',
        }),
      ],
      liveTurn: null,
    })

    expect(container.querySelector('[data-slot="streaming-cursor"]')).toBeNull()
    expect(
      container.querySelector('[data-slot="assistant-typing-indicator"]'),
    ).toBeNull()
    expect(
      within(screen.getByRole('log')).getByText('Final answer'),
    ).toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="thread-live-region"]'),
    ).toHaveTextContent('Final answer')
  })

  it('shows a localized danger alert on a failed turn, keeps the user message, and retries only on click', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { container, rerenderThread } = renderThread({
      liveTurn: {
        userMessage: 'Add a new asset',
        streamingText: '',
        isStreaming: false,
        error: new ApiError('ASSISTANT_UNAVAILABLE', 'unavailable'),
        onRetry,
      },
    })

    expect(screen.getByText('Add a new asset')).toBeInTheDocument()
    expect(
      container.querySelectorAll(
        '[data-slot="message-bubble"][data-role="assistant"]',
      ),
    ).toHaveLength(0)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(
      'The assistant is currently unavailable. Your message was kept and no action was executed.',
    )
    expect(onRetry).not.toHaveBeenCalled()

    const retry = screen.getByRole('button', { name: 'Retry' })
    await user.click(retry)
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onRetry).toHaveBeenCalledWith()

    rerenderThread({
      liveTurn: {
        userMessage: 'Add a new asset',
        streamingText: '',
        isStreaming: false,
        error: new ApiError('NETWORK_ERROR', 'network'),
        onRetry,
      },
    })
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not reach the assistant. Check your connection and try again.',
    )

    rerenderThread({
      liveTurn: {
        userMessage: 'Add a new asset',
        streamingText: '',
        isStreaming: false,
        error: new ApiError('ASSISTANT_TURN_FAILED', 'failed'),
        onRetry,
      },
    })
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Something went wrong while getting a reply. Your message was kept and no action was executed.',
    )
  })

  it('hides or disables the Retry button when no failed user message exists', () => {
    const onRetry = vi.fn()
    const error = new ApiError('ASSISTANT_UNAVAILABLE', 'unavailable')
    const { rerenderThread } = renderThread({
      liveTurn: {
        userMessage: null,
        streamingText: '',
        isStreaming: false,
        error,
        onRetry,
      },
    })

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()

    rerenderThread({
      liveTurn: {
        userMessage: '   ',
        streamingText: '',
        isStreaming: false,
        error,
        onRetry,
      },
    })
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()

    rerenderThread({
      liveTurn: {
        userMessage: 'Failed message',
        streamingText: '',
        isStreaming: false,
        error,
      },
    })
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()

    rerenderThread({
      liveTurn: {
        userMessage: 'Failed message',
        streamingText: '',
        isStreaming: false,
        error,
        onRetry,
        retryDisabled: true,
      },
    })
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled()
  })

  it('shows the load error alert with manual Retry only when a handler is provided', async () => {
    const user = userEvent.setup()
    const onRetryLoad = vi.fn()
    const { rerenderThread } = renderThread({
      loadError: true,
      onRetryLoad,
    })

    expect(screen.queryByText('Ask about GeoWathiq')).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load this conversation. Try again.',
    )
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetryLoad).toHaveBeenCalledTimes(1)

    rerenderThread({ loadError: true })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
  })

  it('renders Arabic strings in RTL with no missing keys and mobile-safe overflow guards', async () => {
    await i18n.changeLanguage('ar')
    const onRetry = vi.fn()
    const { container } = renderThread({
      messages: [
        makeMessage({
          id: 'u1',
          seq: 1,
          kind: 'user_message',
          content: 'أضف أصلًا جديدًا',
        }),
        makeMessage({
          id: 'a1',
          seq: 2,
          kind: 'assistant_message',
          content:
            'تم إنشاء الأصل https://example.com/very/long/path?with=query&and=more',
        }),
        makeMessage({
          id: 'p1',
          seq: 3,
          kind: 'proposal',
          content: 'إنشاء أصل مضخة 7',
          pendingActionId: 'pa-1',
          metadata: { status: 'pending' },
        }),
        makeMessage({
          id: 'c1',
          seq: 4,
          kind: 'confirmation',
          content: 'User confirmed the pending action.',
          metadata: { status: 'executed' },
        }),
      ],
      liveTurn: {
        userMessage: 'رسالة فاشلة',
        streamingText: '',
        isStreaming: false,
        error: new ApiError('ASSISTANT_UNAVAILABLE', 'unavailable'),
        onRetry,
      },
    })

    expect(
      screen.getByRole('log', { name: 'المساعد الذكي' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('أنت').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('أضف أصلًا جديدًا')).toBeInTheDocument()
    expect(screen.getByText('إجراء بانتظار التأكيد')).toBeInTheDocument()
    expect(screen.getByText('إنشاء أصل مضخة 7')).toBeInTheDocument()
    expect(screen.getByText('تم')).toBeInTheDocument()
    expect(screen.getByText('تم تنفيذ هذا الإجراء.')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'المساعد غير متاح حاليًا. تم الاحتفاظ برسالتك ولم يُنفَّذ أي إجراء.',
    )
    expect(
      screen.getByRole('button', { name: 'إعادة المحاولة' }),
    ).toBeInTheDocument()

    const text = container.textContent ?? ''
    expect(text).not.toMatch(/thread\.|errors\.|pendingAction\.|composer\./)

    const thread = container.querySelector(
      '[data-slot="assistant-thread"]',
    ) as HTMLElement
    expect(thread.className).toContain('min-w-0')
    expect(thread.className).toContain('overflow-hidden')
    const scroll = container.querySelector(
      '[data-slot="thread-scroll"]',
    ) as HTMLElement
    expect(scroll.className).toContain('overflow-x-hidden')
    const textNodes = container.querySelectorAll('[data-slot="message-text"]')
    expect(textNodes.length).toBeGreaterThan(0)
    for (const node of textNodes) {
      expect((node as HTMLElement).className).toContain(
        '[overflow-wrap:anywhere]',
      )
    }
    const events = container.querySelectorAll('[data-slot="thread-event"]')
    expect(events.length).toBeGreaterThan(0)
    for (const event of events) {
      const surface = event.firstElementChild as HTMLElement
      expect(surface.className).toContain(
        'max-[640px]:max-w-[var(--assistant-bubble-max-width-mobile)]',
      )
    }
    expect(within(screen.getByRole('log')).getByText('تم')).toBeInTheDocument()
  })
})

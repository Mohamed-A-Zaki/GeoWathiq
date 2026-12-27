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
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n'
import { ApiError } from '@/shared/types/api'
import {
  cancelPendingAction,
  confirmPendingAction,
} from '../../api/assistant.api'
import { assistantKeys } from '../../api/assistant.keys'
import type { PendingActionViewModel } from '../../lib/pending-action-status'
import type {
  AssistantPendingAction,
  AssistantPendingActionStatus,
} from '../../types/assistant.types'
import {
  PendingActionCard,
  type PendingActionCardProps,
} from './PendingActionCard'

vi.mock('../../api/assistant.api', () => ({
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

const CONVERSATION_ID = '0192f0c4-0000-7000-8000-000000000501'
const PENDING_ACTION_ID = '0192f0c4-0000-7000-8000-000000000601'
const FUTURE_EXPIRY = '2099-01-01T00:00:00.000Z'

const BASE_ACTION: PendingActionViewModel = {
  id: PENDING_ACTION_ID,
  conversationId: CONVERSATION_ID,
  operation: 'asset_update',
  targetId: '0192f0c4-0000-7000-8000-000000000801',
  targetLabel: 'AST-000001 — Street light',
  summary: 'Update asset AST-000001 status to needs maintenance',
  status: 'pending',
  result: null,
  failureReason: null,
  expiresAt: FUTURE_EXPIRY,
  createdAt: '2026-12-25T11:30:00.000Z',
  messageId: '0192f0c4-0000-7000-8000-000000000901',
}

function makeAction(
  overrides: Partial<PendingActionViewModel> = {},
): PendingActionViewModel {
  return { ...BASE_ACTION, ...overrides }
}

function makeServerAction(
  overrides: Partial<AssistantPendingAction> = {},
): AssistantPendingAction {
  return {
    id: PENDING_ACTION_ID,
    conversationId: CONVERSATION_ID,
    userId: '0192f0c4-0000-7000-8000-000000000401',
    operation: 'asset_update',
    targetId: BASE_ACTION.targetId,
    payload: {},
    summary: BASE_ACTION.summary,
    status: 'executed',
    result: {
      entityType: 'asset',
      entityId: '0192f0c4-0000-7000-8000-000000000801',
      outcome: 'updated',
      assetNumber: 'AST-000001',
      name: 'Street light',
      status: 'needs_maintenance',
    },
    failureReason: null,
    expiresAt: FUTURE_EXPIRY,
    resolvedAt: '2026-12-25T11:35:00.000Z',
    createdAt: '2026-12-25T11:30:00.000Z',
    updatedAt: '2026-12-25T11:35:00.000Z',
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

type ExtraProps = Partial<
  Pick<
    PendingActionCardProps,
    'conversationId' | 'onConfirmed' | 'onCancelled' | 'onReconcile'
  >
>

function createClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
  return { queryClient, invalidateSpy }
}

function cardTree(
  queryClient: QueryClient,
  action: PendingActionViewModel,
  props: ExtraProps,
) {
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <PendingActionCard
          action={action}
          conversationId={props.conversationId ?? CONVERSATION_ID}
          onConfirmed={props.onConfirmed}
          onCancelled={props.onCancelled}
          onReconcile={props.onReconcile}
        />
      </QueryClientProvider>
    </I18nextProvider>
  )
}

function renderCard(
  overrides: Partial<PendingActionViewModel> = {},
  props: ExtraProps = {},
) {
  const client = createClient()
  const action = makeAction(overrides)
  const view = render(cardTree(client.queryClient, action, props))
  const rerenderWith = (
    nextOverrides: Partial<PendingActionViewModel>,
    nextProps: ExtraProps = {},
  ) => {
    view.rerender(
      cardTree(client.queryClient, makeAction(nextOverrides), {
        ...props,
        ...nextProps,
      }),
    )
  }
  return { ...view, action, client, rerenderWith }
}

function cardGroup() {
  return screen.getByRole('group')
}

function badgeIn(card: HTMLElement) {
  const badge = card.querySelector<HTMLElement>('[data-slot="badge"]')
  if (!badge) {
    throw new Error('Expected the card to render a status badge')
  }
  return badge
}

describe('PendingActionCard', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    document.documentElement.dir = 'ltr'
    await i18n.changeLanguage('en')
  })

  afterEach(() => {
    vi.useRealTimers()
    document.documentElement.dir = 'ltr'
  })

  it('renders a pending proposal exactly with maintenance styling and enabled Confirm/Cancel, with no automatic request', () => {
    renderCard()

    const card = cardGroup()
    expect(card).toHaveAttribute('data-status', 'pending')
    expect(card.className).toContain('--color-status-maintenance-bg')
    expect(card.className).toContain('--color-status-maintenance-border')

    expect(
      within(card).getByRole('heading', {
        level: 3,
        name: 'Action waiting for confirmation',
      }),
    ).toBeInTheDocument()
    expect(within(card).getByText('Edit asset')).toBeInTheDocument()
    expect(
      within(card).getByText(
        'Update asset AST-000001 status to needs maintenance',
      ),
    ).toBeInTheDocument()
    expect(
      within(card).getByText('AST-000001 — Street light'),
    ).toBeInTheDocument()
    expect(
      within(card).getByText('Expires 01/01/2099 03:00'),
    ).toBeInTheDocument()

    const badge = badgeIn(card)
    expect(badge).toHaveTextContent('Needs confirmation')
    expect(badge).toHaveAttribute('data-variant', 'maintenance')

    const confirm = within(card).getByRole('button', { name: 'Confirm' })
    const cancel = within(card).getByRole('button', { name: 'Cancel' })
    expect(confirm).toBeEnabled()
    expect(cancel).toBeEnabled()
    expect(confirm).toHaveAttribute('data-variant', 'primary')
    expect(cancel).toHaveAttribute('data-variant', 'secondary')

    expect(confirmPendingAction).not.toHaveBeenCalled()
    expect(cancelPendingAction).not.toHaveBeenCalled()
  })

  const TERMINAL_CASES: Array<{
    status: Exclude<AssistantPendingActionStatus, 'pending'>
    label: string
    variant: string
    description: string
    surfaceToken: string
  }> = [
    {
      status: 'executed',
      label: 'Done',
      variant: 'good',
      description: 'This action was completed.',
      surfaceToken: '--color-status-good-bg',
    },
    {
      status: 'failed',
      label: 'Failed',
      variant: 'out',
      description: 'This action failed and no change was made.',
      surfaceToken: '--color-surface-default',
    },
    {
      status: 'cancelled',
      label: 'Cancelled',
      variant: 'neutral',
      description: 'This action was cancelled and no change was made.',
      surfaceToken: '--color-surface-default',
    },
    {
      status: 'superseded',
      label: 'Replaced by a newer request',
      variant: 'neutral',
      description: 'A newer request replaced this action. It was not executed.',
      surfaceToken: '--color-surface-default',
    },
    {
      status: 'expired',
      label: 'Expired',
      variant: 'neutral',
      description:
        'This action expired before it was confirmed. Ask the assistant again to prepare it.',
      surfaceToken: '--color-surface-default',
    },
  ]

  it.each(TERMINAL_CASES)(
    'renders the read-only $status state with its approved badge and surface',
    ({ status, label, variant, description, surfaceToken }) => {
      renderCard({
        status,
        result:
          status === 'executed'
            ? { entityType: 'asset', entityId: 'asset-1', outcome: 'updated' }
            : null,
        failureReason: status === 'failed' ? 'Asset not found.' : null,
      })

      const card = cardGroup()
      expect(card).toHaveAttribute('data-status', status)
      expect(card.className).toContain(surfaceToken)
      const badge = badgeIn(card)
      expect(badge).toHaveTextContent(label)
      expect(badge).toHaveAttribute('data-variant', variant)
      expect(within(card).getByText(description)).toBeInTheDocument()
      expect(within(card).queryByRole('button')).not.toBeInTheDocument()
      expect(confirmPendingAction).not.toHaveBeenCalled()
      expect(cancelPendingAction).not.toHaveBeenCalled()
    },
  )

  it('shows the actual result of an executed action and failed reason safely', () => {
    const { rerenderWith } = renderCard({
      status: 'executed',
      result: {
        entityType: 'asset',
        entityId: '0192f0c4-0000-7000-8000-000000000801',
        outcome: 'updated',
        assetNumber: 'AST-000001',
        name: 'Street light',
      },
    })

    const executedCard = cardGroup()
    expect(within(executedCard).getByText('Result')).toBeInTheDocument()
    expect(
      within(executedCard).getByText('AST-000001 — Street light — updated'),
    ).toBeInTheDocument()

    rerenderWith({
      status: 'failed',
      result: null,
      failureReason: 'Asset is referenced by a category rule.',
    })

    const failedCard = cardGroup()
    expect(failedCard).toHaveAttribute('data-status', 'failed')
    expect(within(failedCard).getByText('Failure reason')).toBeInTheDocument()
    const alert = within(failedCard).getByRole('alert')
    expect(
      within(alert).getByText('Asset is referenced by a category rule.'),
    ).toBeInTheDocument()
    expect(within(failedCard).queryByRole('button')).not.toBeInTheDocument()
  })

  it('confirms once for the exact pending action, disables both buttons during flight, and shows the returned execution result', async () => {
    const pending = deferred<AssistantPendingAction>()
    vi.mocked(confirmPendingAction).mockReturnValue(pending.promise)
    const onConfirmed = vi.fn()
    const { client } = renderCard({}, { onConfirmed })

    const confirm = screen.getByRole('button', { name: 'Confirm' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)

    await waitFor(() => {
      expect(confirmPendingAction).toHaveBeenCalledTimes(1)
    })
    expect(confirmPendingAction).toHaveBeenCalledWith(
      CONVERSATION_ID,
      PENDING_ACTION_ID,
    )

    const busyConfirm = screen.getByRole('button', { name: 'Confirming...' })
    const busyCancel = screen.getByRole('button', { name: 'Cancel' })
    expect(busyConfirm).toBeDisabled()
    expect(busyCancel).toBeDisabled()
    expect(cardGroup()).toHaveAttribute('data-status', 'pending')
    expect(screen.queryByText('Done')).not.toBeInTheDocument()
    expect(cancelPendingAction).not.toHaveBeenCalled()

    const executed = makeServerAction()
    await act(async () => {
      pending.resolve(executed)
    })

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'executed')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Done')
    expect(badgeIn(card)).toHaveAttribute('data-variant', 'good')
    expect(
      within(card).getByText('AST-000001 — Street light — updated'),
    ).toBeInTheDocument()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(onConfirmed).toHaveBeenCalledWith(executed)
    await waitFor(() => {
      expect(client.invalidateSpy).toHaveBeenCalledWith({
        queryKey: assistantKeys.messages(CONVERSATION_ID),
      })
    })
  })

  it('sends a single cancel request and never calls confirm, then shows the cancelled state', async () => {
    const pending = deferred<AssistantPendingAction>()
    vi.mocked(cancelPendingAction).mockReturnValue(pending.promise)
    const onCancelled = vi.fn()
    renderCard({}, { onCancelled })

    const cancel = screen.getByRole('button', { name: 'Cancel' })
    fireEvent.click(cancel)
    fireEvent.click(cancel)

    await waitFor(() => {
      expect(cancelPendingAction).toHaveBeenCalledTimes(1)
    })
    expect(cancelPendingAction).toHaveBeenCalledWith(
      CONVERSATION_ID,
      PENDING_ACTION_ID,
    )
    expect(confirmPendingAction).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Cancelling...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()

    const cancelled = makeServerAction({
      status: 'cancelled',
      result: null,
      failureReason: null,
    })
    await act(async () => {
      pending.resolve(cancelled)
    })

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'cancelled')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Cancelled')
    expect(
      within(card).getByText(
        'This action was cancelled and no change was made.',
      ),
    ).toBeInTheDocument()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(onCancelled).toHaveBeenCalledWith(cancelled)
    expect(confirmPendingAction).not.toHaveBeenCalled()
  })

  it('shows the server-reported failed terminal state and failure reason after confirm', async () => {
    const failed = makeServerAction({
      status: 'failed',
      result: null,
      failureReason: 'Asset was already deleted.',
    })
    vi.mocked(confirmPendingAction).mockResolvedValue(failed)
    const user = userEvent.setup()
    renderCard()

    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'failed')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Failed')
    expect(badgeIn(card)).toHaveAttribute('data-variant', 'out')
    expect(within(card).getByRole('alert')).toHaveTextContent(
      'Asset was already deleted.',
    )
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(within(card).queryByText('Done')).not.toBeInTheDocument()
  })

  it('reconciles an expired confirm conflict to the expired state and keeps the localized message', async () => {
    vi.mocked(confirmPendingAction).mockRejectedValue(
      new ApiError(
        'PENDING_ACTION_EXPIRED',
        'Pending action has expired',
        undefined,
        409,
      ),
    )
    const onReconcile = vi.fn().mockResolvedValue(
      makeServerAction({
        status: 'expired',
        result: null,
        failureReason: null,
      }),
    )
    const user = userEvent.setup()
    const { client } = renderCard({}, { onReconcile })

    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'expired')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Expired')
    expect(within(card).getByRole('alert')).toHaveTextContent(
      'This action has expired. Ask the assistant to prepare a new request.',
    )
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(onReconcile).toHaveBeenCalledWith(PENDING_ACTION_ID, CONVERSATION_ID)
    expect(client.invalidateSpy).toHaveBeenCalledWith({
      queryKey: assistantKeys.messages(CONVERSATION_ID),
    })
  })

  it('locks actions on a not-pending conflict, reconciles the transcript, and adopts the superseded prop without a user action', async () => {
    vi.mocked(confirmPendingAction).mockRejectedValue(
      new ApiError(
        'PENDING_ACTION_NOT_PENDING',
        'Pending action is no longer pending',
        undefined,
        409,
      ),
    )
    const user = userEvent.setup()
    const { client, rerenderWith } = renderCard()

    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not confirm the action. Check its status and try again.',
      )
    })
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(client.invalidateSpy).toHaveBeenCalledWith({
      queryKey: assistantKeys.messages(CONVERSATION_ID),
    })
    expect(screen.queryByText('Done')).not.toBeInTheDocument()

    rerenderWith({ status: 'superseded' })

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'superseded')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Replaced by a newer request')
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(within(card).queryByRole('alert')).not.toBeInTheDocument()
    expect(confirmPendingAction).toHaveBeenCalledTimes(1)
  })

  it('adopts an authoritative action returned by onReconcile after a conflict', async () => {
    vi.mocked(cancelPendingAction).mockRejectedValue(
      new ApiError(
        'PENDING_ACTION_NOT_PENDING',
        'Pending action is no longer pending',
        undefined,
        409,
      ),
    )
    const authoritative = makeServerAction({
      status: 'executed',
      result: {
        entityType: 'asset',
        entityId: BASE_ACTION.targetId,
        outcome: 'updated',
        assetNumber: 'AST-000001',
        name: 'Street light',
      },
    })
    const onReconcile = vi.fn().mockResolvedValue(authoritative)
    const user = userEvent.setup()
    renderCard({}, { onReconcile })

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'executed')
    })
    const card = cardGroup()
    expect(badgeIn(card)).toHaveTextContent('Done')
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(within(card).queryByRole('alert')).not.toBeInTheDocument()
    expect(
      within(card).getByText('AST-000001 — Street light — updated'),
    ).toBeInTheDocument()
    expect(onReconcile).toHaveBeenCalledWith(PENDING_ACTION_ID, CONVERSATION_ID)
  })

  it('shows a localized error and re-enables actions after a network error, without claiming success', async () => {
    vi.mocked(confirmPendingAction).mockRejectedValue(
      new ApiError('NETWORK_ERROR', 'Network unavailable'),
    )
    const user = userEvent.setup()
    const { client } = renderCard()

    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not confirm the action. Check its status and try again.',
      )
    })
    expect(cardGroup()).toHaveAttribute('data-status', 'pending')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled()
    })
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
    expect(screen.queryByText('Done')).not.toBeInTheDocument()
    expect(client.invalidateSpy).toHaveBeenCalledWith({
      queryKey: assistantKeys.messages(CONVERSATION_ID),
    })
  })

  it('expires on its timer without auto-confirming or cancelling', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T11:59:00.000Z'))
    renderCard({ expiresAt: '2026-12-25T12:00:00.000Z' })

    expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()

    act(() => {
      vi.advanceTimersByTime(60_025)
    })

    const card = cardGroup()
    expect(card).toHaveAttribute('data-status', 'expired')
    expect(badgeIn(card)).toHaveTextContent('Expired')
    expect(
      within(card).getByText(
        'This action expired before it was confirmed. Ask the assistant again to prepare it.',
      ),
    ).toBeInTheDocument()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(confirmPendingAction).not.toHaveBeenCalled()
    expect(cancelPendingAction).not.toHaveBeenCalled()
  })

  it('does not confirm or cancel when rerendered for a newer proposal', () => {
    const { rerenderWith } = renderCard()

    rerenderWith({
      id: '0192f0c4-0000-7000-8000-000000000602',
      operation: 'category_delete',
      targetId: 'category-1',
      targetLabel: 'Lighting',
      summary: 'Delete category Lighting',
    })

    expect(confirmPendingAction).not.toHaveBeenCalled()
    expect(cancelPendingAction).not.toHaveBeenCalled()
    expect(cardGroup()).toHaveAttribute('data-status', 'pending')
    expect(screen.getByText('Delete category')).toBeInTheDocument()
    expect(screen.getByText('Delete category Lighting')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled()
  })

  it('renders hostile result, failure, and summary text as escaped text', () => {
    const markup = '<img src=x onerror="alert(1)">'
    const script = '<script>alert("summary")</script>'
    const { rerenderWith } = renderCard({
      status: 'failed',
      summary: script,
      failureReason: markup,
    })

    let card = cardGroup()
    expect(within(card).getByText(markup)).toBeInTheDocument()
    expect(within(card).getByText(script)).toBeInTheDocument()
    expect(card.querySelector('img')).toBeNull()
    expect(card.querySelector('script')).toBeNull()

    rerenderWith({
      status: 'executed',
      summary: 'Update category',
      failureReason: null,
      result: {
        entityType: 'category',
        entityId: markup,
        outcome: '<b>updated</b>',
      },
    })

    card = cardGroup()
    expect(
      within(card).getByText(`${markup} — <b>updated</b>`),
    ).toBeInTheDocument()
    expect(card.querySelector('img')).toBeNull()
    expect(card.querySelector('b')).toBeNull()
  })

  it('supports keyboard focus and Enter activation on the action buttons', async () => {
    vi.mocked(confirmPendingAction).mockResolvedValue(makeServerAction())
    const user = userEvent.setup()
    renderCard()

    await user.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.tab()
    const confirm = screen.getByRole('button', { name: 'Confirm' })
    expect(confirm).toHaveFocus()

    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(confirmPendingAction).toHaveBeenCalledWith(
        CONVERSATION_ID,
        PENDING_ACTION_ID,
      )
    })
    expect(cancelPendingAction).not.toHaveBeenCalled()
  })

  it('renders Arabic labels, RTL layout, and the Arabic result name', async () => {
    await i18n.changeLanguage('ar')
    document.documentElement.dir = 'rtl'
    vi.mocked(confirmPendingAction).mockResolvedValue(
      makeServerAction({
        operation: 'category_update',
        result: {
          entityType: 'category',
          entityId: 'category-1',
          outcome: 'updated',
          nameAr: 'إضاءة',
          nameEn: 'Lighting',
        },
      }),
    )
    const user = userEvent.setup()
    renderCard({ operation: 'category_update' })

    const card = cardGroup()
    expect(
      within(card).getByRole('heading', {
        level: 3,
        name: 'إجراء بانتظار التأكيد',
      }),
    ).toBeInTheDocument()
    expect(within(card).getByText('تعديل تصنيف')).toBeInTheDocument()
    expect(badgeIn(card)).toHaveTextContent('يحتاج إلى تأكيد')
    expect(within(card).getByText(/^تنتهي الصلاحية في /)).toBeInTheDocument()

    const buttons = within(card).getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual([
      'إلغاء',
      'تأكيد',
    ])
    const confirm = within(card).getByRole('button', { name: 'تأكيد' })
    const cancel = within(card).getByRole('button', { name: 'إلغاء' })
    expect(confirm).toBeEnabled()
    expect(cancel).toBeEnabled()

    await user.click(confirm)

    await waitFor(() => {
      expect(cardGroup()).toHaveAttribute('data-status', 'executed')
    })
    const executedCard = cardGroup()
    expect(badgeIn(executedCard)).toHaveTextContent('تم')
    expect(
      within(executedCard).getByText('category-1 — إضاءة — updated'),
    ).toBeInTheDocument()
    expect(within(executedCard).queryByText(/Lighting/)).not.toBeInTheDocument()
    expect(within(executedCard).queryByRole('button')).not.toBeInTheDocument()
  })
})

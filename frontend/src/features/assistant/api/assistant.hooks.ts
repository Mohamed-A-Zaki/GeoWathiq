import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { localizeNetworkError } from '@/shared/lib/api/error-messages'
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
} from './assistant.api'
import { assistantKeys } from './assistant.keys'
import {
  streamAssistantConversation,
  streamAssistantMessage,
  type AssistantSseOptions,
} from './assistant.sse'
import type {
  AssistantSseProposalData,
  AssistantSseResultData,
} from '../types/assistant.types'

/** Lists the signed-in user's assistant conversations, newest first. */
export function useConversationsQuery() {
  return useQuery({
    queryKey: assistantKeys.conversations(),
    queryFn: fetchConversations,
  })
}

/** Reads one owned conversation when an id is selected. */
export function useConversationQuery(
  conversationId: string | null | undefined,
) {
  return useQuery({
    queryKey: assistantKeys.conversation(conversationId ?? ''),
    queryFn: () => {
      if (!conversationId) {
        throw new Error('Conversation id is required')
      }
      return fetchConversation(conversationId)
    },
    enabled: Boolean(conversationId),
  })
}

/** Lists one owned conversation's transcript in ascending `seq` order. */
export function useConversationMessagesQuery(
  conversationId: string | null | undefined,
) {
  return useQuery({
    queryKey: assistantKeys.messages(conversationId ?? ''),
    queryFn: () => {
      if (!conversationId) {
        throw new Error('Conversation id is required')
      }
      return fetchConversationMessages(conversationId)
    },
    enabled: Boolean(conversationId),
  })
}

/** Reads the signed-in user's shared assistant memory summary. */
export function useMemoryQuery() {
  return useQuery({
    queryKey: assistantKeys.memory(),
    queryFn: fetchMemory,
  })
}

export interface RenameConversationVariables {
  conversationId: string
  title: string
}

/** Renames a conversation and refreshes its list and detail caches. */
export function useRenameConversationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conversationId, title }: RenameConversationVariables) =>
      renameConversation(conversationId, { title }),
    retry: false,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversations(),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversation(variables.conversationId),
      })
    },
  })
}

export interface ConversationActionVariables {
  conversationId: string
}

/** Deletes a conversation and invalidates its list, detail, and transcript. */
export function useDeleteConversationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conversationId }: ConversationActionVariables) =>
      deleteConversation(conversationId),
    retry: false,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversations(),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversation(variables.conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.messages(variables.conversationId),
      })
    },
  })
}

export interface PendingActionVariables {
  conversationId: string
  pendingActionId: string
}

/** Confirms a pending action and refreshes the affected conversation caches. */
export function useConfirmPendingActionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conversationId, pendingActionId }: PendingActionVariables) =>
      confirmPendingAction(conversationId, pendingActionId),
    retry: false,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversations(),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversation(variables.conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.messages(variables.conversationId),
      })
    },
  })
}

/** Cancels a pending action and refreshes the affected conversation caches. */
export function useCancelPendingActionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conversationId, pendingActionId }: PendingActionVariables) =>
      cancelPendingAction(conversationId, pendingActionId),
    retry: false,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversations(),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversation(variables.conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.messages(variables.conversationId),
      })
    },
  })
}

/** Clears the shared assistant memory and refreshes the memory query. */
export function useClearMemoryMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: clearMemory,
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: assistantKeys.memory() })
    },
  })
}

export interface AssistantTurnState {
  conversationId: string | null
  userMessage: string | null
  streamingText: string
  proposals: AssistantSseProposalData[]
  result: AssistantSseResultData | null
  error: ApiError | null
  isStreaming: boolean
}

export interface AssistantTurnVariables {
  /** Omit or pass `null` to create a new conversation with this message. */
  conversationId?: string | null
  message: string
}

export interface AssistantTurnResult {
  conversationId: string | null
  aborted: boolean
}

export interface UseAssistantTurnOptions {
  /** Called once the first turn's terminal `done` reports the new chat id. */
  onConversationCreated?: (conversationId: string) => void
  /** Called for every terminal `done` that carries a conversation id. */
  onTurnDone?: (conversationId: string) => void
}

function createInitialTurnState(): AssistantTurnState {
  return {
    conversationId: null,
    userMessage: null,
    streamingText: '',
    proposals: [],
    result: null,
    error: null,
    isStreaming: false,
  }
}

/**
 * Drives one streaming assistant turn at a time (PRD-052, PRD-053, PRD-056,
 * TDR-031). It exposes optimistic user/assistant state, passes deltas,
 * proposals, results, errors, and the terminal `done` through typed callbacks,
 * aborts the previous or active fetch on a new turn/stop/unmount, skips cache
 * invalidation for aborted or failed turns, and never retries automatically.
 * The first-turn create flow returns the new conversation id so the page URL
 * can be updated.
 */
export function useAssistantTurn(options: UseAssistantTurnOptions = {}) {
  const queryClient = useQueryClient()
  const controllerRef = useRef<AbortController | null>(null)
  const [state, setState] = useState<AssistantTurnState>(createInitialTurnState)

  useEffect(
    () => () => {
      controllerRef.current?.abort()
      controllerRef.current = null
    },
    [],
  )

  const mutation = useMutation({
    mutationFn: async ({
      conversationId,
      message,
    }: AssistantTurnVariables): Promise<AssistantTurnResult> => {
      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller
      const isActive = (): boolean =>
        controllerRef.current === controller && !controller.signal.aborted

      setState({
        conversationId: conversationId ?? null,
        userMessage: message,
        streamingText: '',
        proposals: [],
        result: null,
        error: null,
        isStreaming: true,
      })

      const callbacks: AssistantSseOptions = {
        signal: controller.signal,
        onDelta: (data) => {
          if (!isActive()) {
            return
          }
          setState((previous) => ({
            ...previous,
            streamingText: previous.streamingText + data.delta,
          }))
        },
        onProposal: (data) => {
          if (!isActive()) {
            return
          }
          setState((previous) => ({
            ...previous,
            proposals: [...previous.proposals, data],
          }))
        },
        onResult: (data) => {
          if (!isActive()) {
            return
          }
          setState((previous) => ({ ...previous, result: data }))
        },
        onError: (error) => {
          if (!isActive()) {
            return
          }
          setState((previous) => ({ ...previous, error }))
        },
        onDone: (data) => {
          if (!isActive()) {
            return
          }
          setState((previous) => ({
            ...previous,
            conversationId: data.conversationId,
          }))
          if (!conversationId) {
            options.onConversationCreated?.(data.conversationId)
          }
          options.onTurnDone?.(data.conversationId)
        },
      }

      try {
        const done = conversationId
          ? await streamAssistantMessage(conversationId, message, callbacks)
          : await streamAssistantConversation(message, callbacks)
        if (!isActive()) {
          return { conversationId: done.conversationId, aborted: true }
        }
        setState((previous) => ({
          ...previous,
          conversationId: done.conversationId,
          isStreaming: false,
        }))
        if (controllerRef.current === controller) {
          controllerRef.current = null
        }
        return { conversationId: done.conversationId, aborted: false }
      } catch (error) {
        if (
          !isActive() ||
          (error instanceof Error && error.name === 'AbortError')
        ) {
          if (controllerRef.current === controller) {
            controllerRef.current = null
          }
          return { conversationId: conversationId ?? null, aborted: true }
        }
        const apiError =
          error instanceof ApiError
            ? error
            : new ApiError('NETWORK_ERROR', localizeNetworkError())
        setState((previous) => ({
          ...previous,
          error: apiError,
          isStreaming: false,
        }))
        if (controllerRef.current === controller) {
          controllerRef.current = null
        }
        throw apiError
      }
    },
    retry: false,
    onSuccess: (result) => {
      if (result.aborted || !result.conversationId) {
        return
      }
      const conversationId = result.conversationId
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversations(),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.conversation(conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.messages(conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: assistantKeys.memory(),
      })
    },
  })

  /** Aborts the active stream and leaves the current partial state visible. */
  function stop(): void {
    if (!controllerRef.current) {
      return
    }
    controllerRef.current.abort()
    controllerRef.current = null
    setState((previous) => ({ ...previous, isStreaming: false }))
  }

  /** Aborts any active stream and returns the optimistic state to empty. */
  function reset(): void {
    controllerRef.current?.abort()
    controllerRef.current = null
    setState(createInitialTurnState())
    mutation.reset()
  }

  return {
    ...mutation,
    state,
    sendMessage: mutation.mutateAsync,
    stop,
    reset,
  }
}

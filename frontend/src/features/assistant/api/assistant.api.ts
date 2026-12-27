import { apiClient } from '@/shared/lib/api/client'
import type {
  AssistantConversationDetail,
  AssistantConversationListResponse,
  AssistantConversationSummary,
  AssistantMemory,
  AssistantMessage,
  AssistantMessageListResponse,
  AssistantPendingAction,
} from '../types/assistant.types'

export interface RenameConversationPayload {
  title: string
}

/** Lists the signed-in user's conversations, newest first (PRD-053). */
export async function fetchConversations(): Promise<
  AssistantConversationSummary[]
> {
  const { data } = await apiClient.get<AssistantConversationListResponse>(
    '/assistant/conversations',
  )

  return data.items
}

/** Reads one owned conversation or a non-disclosing not-found error. */
export async function fetchConversation(
  conversationId: string,
): Promise<AssistantConversationDetail> {
  const { data } = await apiClient.get<AssistantConversationDetail>(
    `/assistant/conversations/${conversationId}`,
  )

  return data
}

/** Renames one owned conversation (PRD-053, DB-019). */
export async function renameConversation(
  conversationId: string,
  payload: RenameConversationPayload,
): Promise<AssistantConversationDetail> {
  const { data } = await apiClient.patch<AssistantConversationDetail>(
    `/assistant/conversations/${conversationId}`,
    payload,
  )

  return data
}

/** Permanently deletes one owned conversation and its transcript. */
export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  await apiClient.delete(`/assistant/conversations/${conversationId}`)
}

/** Lists one owned conversation's transcript in ascending `seq` order. */
export async function fetchConversationMessages(
  conversationId: string,
): Promise<AssistantMessage[]> {
  const { data } = await apiClient.get<AssistantMessageListResponse>(
    `/assistant/conversations/${conversationId}/messages`,
  )

  return data.items
}

/** Confirms one owned pending action exactly once (PRD-052, TDR-028). */
export async function confirmPendingAction(
  conversationId: string,
  pendingActionId: string,
): Promise<AssistantPendingAction> {
  const { data } = await apiClient.post<AssistantPendingAction>(
    `/assistant/conversations/${conversationId}/pending-actions/${pendingActionId}/confirm`,
  )

  return data
}

/** Cancels one owned pending action (PRD-052, TDR-028). */
export async function cancelPendingAction(
  conversationId: string,
  pendingActionId: string,
): Promise<AssistantPendingAction> {
  const { data } = await apiClient.post<AssistantPendingAction>(
    `/assistant/conversations/${conversationId}/pending-actions/${pendingActionId}/cancel`,
  )

  return data
}

/** Reads the signed-in user's shared assistant memory summary (PRD-054). */
export async function fetchMemory(): Promise<AssistantMemory> {
  const { data } = await apiClient.get<AssistantMemory>('/assistant/memory')

  return data
}

/** Clears the signed-in user's memory and returns the empty state. */
export async function clearMemory(): Promise<AssistantMemory> {
  const { data } = await apiClient.delete<AssistantMemory>('/assistant/memory')

  return data
}

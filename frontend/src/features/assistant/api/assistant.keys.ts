/**
 * Assistant query keys (ARCH-030, TDR-006). Every assistant cache entry hangs
 * off the single `['assistant']` root so invalidation stays consistent.
 */
export const assistantKeys = {
  all: ['assistant'] as const,
  conversations: () => [...assistantKeys.all, 'conversations'] as const,
  conversation: (conversationId: string) =>
    [...assistantKeys.all, 'conversation', conversationId] as const,
  messages: (conversationId: string) =>
    [...assistantKeys.all, 'messages', conversationId] as const,
  memory: () => [...assistantKeys.all, 'memory'] as const,
}

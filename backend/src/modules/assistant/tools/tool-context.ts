import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { AssistantToolContext } from '../opencode/assistant-host.adapter';

/**
 * Server-derived per-turn tool context (TDR-027, TDR-032, ARCH-050).
 *
 * A context is created only from the authenticated session and the turn
 * orchestration using `createAssistantTurnToolContext`. Model-supplied
 * arguments and OpenCode session metadata are never passed to this module and
 * cannot populate, replace, or extend the acting user's identity.
 */

export const ASSISTANT_TOOL_ROLES = ['system_admin', 'viewer'] as const;

export type AssistantToolRole = (typeof ASSISTANT_TOOL_ROLES)[number];

export interface AssistantTurnToolContext extends AssistantToolContext {
  readonly userId: string;
  readonly role: AssistantToolRole;
  readonly conversationId: string;
  readonly turnId: string;
}

/**
 * The trusted server-side input used to derive a turn context. The caller
 * (session guard plus turn orchestration) supplies the authenticated user's
 * id/role and the conversation being worked on.
 */
export interface AssistantTurnContextSource {
  readonly userId: string;
  readonly role: string;
  readonly conversationId: string;
  readonly turnId?: string;
}

/** Safe fixed failure raised when a turn context is missing or malformed. */
export class AssistantToolContextError extends Error {
  readonly code = 'ASSISTANT_TOOL_CONTEXT_INVALID';

  constructor() {
    super('A valid server-side assistant turn context is required.');
    this.name = 'AssistantToolContextError';
  }
}

/** Same UUID set as the existing `IsUUID('all')` DTO validation. */
const UUID_ALL_PATTERN =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export function isAssistantToolRole(
  value: unknown,
): value is AssistantToolRole {
  return (
    typeof value === 'string' &&
    (ASSISTANT_TOOL_ROLES as readonly string[]).includes(value)
  );
}

export function isAssistantConversationId(value: unknown): value is string {
  return typeof value === 'string' && UUID_ALL_PATTERN.test(value);
}

/**
 * Validates and freezes the server-derived per-turn context. Only the
 * allowlisted identity fields are copied, so extra metadata from the host,
 * session, or model can never become part of the tool context. A `turnId` is
 * generated when the orchestrator does not supply one; each turn therefore
 * has its own immutable context object.
 */
export function createAssistantTurnToolContext(
  source: AssistantTurnContextSource,
): AssistantTurnToolContext {
  if (!isRecord(source)) {
    throw new AssistantToolContextError();
  }

  const { userId, role, conversationId, turnId } = source;
  if (
    !isNonEmptyString(userId) ||
    !isAssistantToolRole(role) ||
    !isAssistantConversationId(conversationId)
  ) {
    throw new AssistantToolContextError();
  }

  if (turnId !== undefined && !isNonEmptyString(turnId)) {
    throw new AssistantToolContextError();
  }

  return Object.freeze({
    userId: userId.trim(),
    role,
    conversationId,
    turnId: turnId === undefined ? randomUUID() : turnId.trim(),
  });
}

export function isAssistantTurnToolContext(
  value: unknown,
): value is AssistantTurnToolContext {
  if (!isRecord(value)) {
    return false;
  }
  return (
    isNonEmptyString(value.userId) &&
    isAssistantToolRole(value.role) &&
    isAssistantConversationId(value.conversationId) &&
    isNonEmptyString(value.turnId)
  );
}

/**
 * Ambient turn-context scope used while a tool handler is executing. The
 * bridge also passes the context explicitly to each handler; the scope lets
 * helpers inside a handler read the same server-derived context without
 * threading it through model arguments or shared mutable state.
 */
const turnContextStorage = new AsyncLocalStorage<AssistantTurnToolContext>();

export function runWithAssistantTurnContext<T>(
  context: AssistantTurnToolContext,
  callback: () => T,
): T {
  return turnContextStorage.run(context, callback);
}

export function getCurrentAssistantTurnContext():
  AssistantTurnToolContext | undefined {
  return turnContextStorage.getStore();
}

export function requireCurrentAssistantTurnContext(): AssistantTurnToolContext {
  const context = turnContextStorage.getStore();
  if (!context) {
    throw new AssistantToolContextError();
  }
  return context;
}

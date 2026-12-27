export const ASSISTANT_HOST_ADAPTER = Symbol('ASSISTANT_HOST_ADAPTER');

export type AssistantUnavailableReason =
  | 'not_configured'
  | 'client_import_failed'
  | 'host_start_failed'
  | 'session_create_failed'
  | 'prompt_failed'
  | 'stream_failed'
  | 'host_closed';

/**
 * Typed assistant-unavailable failure (PRD-056). The message is intentionally
 * fixed and safe: client/provider details, configuration values, and secrets
 * are never copied into it.
 */
export class AssistantUnavailableError extends Error {
  readonly code = 'ASSISTANT_UNAVAILABLE';
  readonly reason: AssistantUnavailableReason;

  constructor(reason: AssistantUnavailableReason) {
    super('The assistant is currently unavailable. No action was executed.');
    this.name = 'AssistantUnavailableError';
    this.reason = reason;
  }
}

export interface AssistantHostSession {
  readonly sessionId: string;
}

export interface AssistantSessionInput {
  readonly title?: string;
  readonly agent?: string;
  readonly model?: string;
}

export interface AssistantTranscriptEntry {
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

export interface AssistantRebuildSessionInput extends AssistantSessionInput {
  readonly transcript: readonly AssistantTranscriptEntry[];
}

export interface AssistantToolContext {
  readonly userId: string;
  readonly role: string;
  readonly conversationId: string;
  readonly turnId?: string;
}

export interface AssistantToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
  readonly handler: (input: unknown, context: AssistantToolContext) => unknown;
}

export interface AssistantPromptInput {
  readonly sessionId: string;
  readonly text: string;
  readonly tools?: readonly AssistantToolDefinition[];
  readonly context?: AssistantToolContext;
  readonly historyText?: string;
  readonly signal?: AbortSignal;
}

export interface AssistantHostEvent {
  readonly type: string;
  readonly sessionId: string;
  readonly data: Readonly<Record<string, unknown>>;
}

export interface AssistantHostAdapter {
  isConfigured(): boolean;
  start(): Promise<void>;
  createSession(input?: AssistantSessionInput): Promise<AssistantHostSession>;
  rebuildSession(
    input: AssistantRebuildSessionInput,
  ): Promise<AssistantHostSession>;
  prompt(input: AssistantPromptInput): Promise<void>;
  subscribe(
    sessionId: string,
    signal?: AbortSignal,
  ): AsyncIterable<AssistantHostEvent>;
  close(): Promise<void>;
}

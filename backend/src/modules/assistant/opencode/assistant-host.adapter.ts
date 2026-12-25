/**
 * SDK-neutral contract for the embedded OpenCode host (TDR-025, ARCH-047).
 * Only `opencode-host.adapter.ts` loads the ESM OpenCode SDK; every other
 * assistant module depends on this interface and its injection token.
 */
export const ASSISTANT_HOST_ADAPTER = Symbol('ASSISTANT_HOST_ADAPTER');
export const ASSISTANT_SDK_LOADER = Symbol('ASSISTANT_SDK_LOADER');

export type AssistantUnavailableReason =
  | 'not_configured'
  | 'sdk_import_failed'
  | 'host_start_failed'
  | 'session_create_failed'
  | 'prompt_failed'
  | 'stream_failed'
  | 'host_closed';

/**
 * Typed assistant-unavailable failure (PRD-056). The message is intentionally
 * fixed and safe: SDK/provider details, configuration values, and secrets are
 * never copied into it.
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

/** Minimal structural view of the dynamically loaded SDK module. */
export interface AssistantSdkRawEvent {
  readonly type?: unknown;
  readonly data?: unknown;
}

/** Minimal structural view of a tool entry exposed by the SDK tool editor. */
export interface AssistantSdkToolEditorEntry {
  readonly id?: unknown;
  readonly name?: unknown;
}

/** Minimal structural view of the SDK plugin tool editor used to lock tools. */
export interface AssistantSdkToolEditor {
  list(): ReadonlyArray<AssistantSdkToolEditorEntry>;
  remove(id: string): void;
  add(tool: {
    readonly name: string;
    readonly description: string;
    readonly input: Readonly<Record<string, unknown>>;
    readonly execute: (
      input: unknown,
      context: { readonly sessionID?: unknown },
    ) => Promise<{ readonly content: string }>;
  }): void;
}

/** Minimal structural view of the SDK tool domain available to a plugin. */
export interface AssistantSdkPluginToolDomain {
  transform(
    callback: (editor: AssistantSdkToolEditor) => void,
  ): Promise<unknown>;
  reload(): Promise<void>;
}

/** Minimal structural view of the context passed to an SDK plugin setup. */
export interface AssistantSdkPluginContext {
  readonly tool: AssistantSdkPluginToolDomain;
}

/** Minimal structural view of a raw in-process SDK plugin. */
export interface AssistantSdkPlugin {
  readonly id: string;
  setup(context: AssistantSdkPluginContext): unknown;
}

export interface AssistantSdkHost {
  readonly sessions: {
    create(input?: {
      readonly title?: string | null;
      readonly agent?: string | null;
      readonly model?: {
        readonly id: string;
        readonly providerID: string;
        readonly variant?: string;
      } | null;
      readonly metadata?: Readonly<Record<string, unknown>> | null;
    }): Promise<{ readonly id: string }>;
    prompt(input: {
      readonly sessionID: string;
      readonly text: string;
      readonly metadata?: Readonly<Record<string, unknown>>;
    }): Promise<unknown>;
  };
  readonly events: {
    subscribe(options?: {
      readonly signal?: AbortSignal;
    }): AsyncIterable<AssistantSdkRawEvent>;
  };
  close(): Promise<void>;
}

export interface AssistantSdkCreateOptions {
  readonly config?: {
    readonly content?: string;
  };
  readonly plugins?: ReadonlyArray<AssistantSdkPlugin>;
}

export interface AssistantSdkModule {
  readonly OpenCode: {
    create(options?: AssistantSdkCreateOptions): Promise<AssistantSdkHost>;
  };
}

export type AssistantSdkLoader = () => Promise<AssistantSdkModule>;

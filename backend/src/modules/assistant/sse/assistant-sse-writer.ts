import type { Response } from 'express';

/**
 * Named SSE events emitted by the assistant turn endpoints (ARCH-054).
 *
 * These lowercase literals are the single backend source for the event names.
 * The frontend duplicates them as constants per ARCH-019/ARCH-054, and the
 * OpenAPI contract documents them (assistant-sse.dto.ts).
 */
export const ASSISTANT_SSE_EVENTS = {
  delta: 'delta',
  proposal: 'proposal',
  result: 'result',
  error: 'error',
  done: 'done',
} as const;

/** One assistant SSE event name. */
export type AssistantSseEventName =
  (typeof ASSISTANT_SSE_EVENTS)[keyof typeof ASSISTANT_SSE_EVENTS];

/** Ordered event-name list for documentation and tests (terminal event last). */
export const ASSISTANT_SSE_EVENT_NAMES: readonly AssistantSseEventName[] = [
  ASSISTANT_SSE_EVENTS.delta,
  ASSISTANT_SSE_EVENTS.proposal,
  ASSISTANT_SSE_EVENTS.result,
  ASSISTANT_SSE_EVENTS.error,
  ASSISTANT_SSE_EVENTS.done,
];

/** Payload carried by the terminal `done` event (new conversation id on create). */
export interface AssistantSseDoneData {
  readonly conversationId: string;
}

/** Headers required for unbuffered SSE through the existing HTTP stack. */
export const ASSISTANT_SSE_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

/**
 * Serializes one named SSE frame: an `event:` line, a single-line JSON `data:`
 * payload, and the blank line separating events (TDR-031, ARCH-054).
 */
export function formatAssistantSseEvent(
  event: AssistantSseEventName,
  data: unknown,
): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Writes named JSON SSE events to an Express response (TASK-073, TDR-031).
 *
 * Headers are written only when `start()` is called, so pre-stream failures
 * keep the standard JSON error envelope. Every event is written as one frame
 * and flushed to the response stream; `done()` is idempotent, so a stream
 * always ends with exactly one terminal `done` event. Writes after the client
 * disconnects or after `done()` are ignored safely.
 */
export class AssistantSseWriter {
  private started = false;
  private doneSent = false;
  private ended = false;

  constructor(private readonly response: Response) {}

  /** True once the terminal `done` event has been written. */
  get hasSentDone(): boolean {
    return this.doneSent;
  }

  /** True when the client connection is closed or the stream has ended. */
  get isClosed(): boolean {
    return (
      this.ended ||
      this.response.writableEnded ||
      this.response.destroyed === true
    );
  }

  /** Sets the SSE headers and flushes them before the first event. */
  start(): void {
    if (this.started || this.isClosed) {
      return;
    }
    this.started = true;
    for (const [name, value] of Object.entries(ASSISTANT_SSE_HEADERS)) {
      this.response.setHeader(name, value);
    }
    this.response.flushHeaders();
  }

  /** Writes one non-terminal named event. Returns false if it was not sent. */
  send(
    event: Exclude<AssistantSseEventName, typeof ASSISTANT_SSE_EVENTS.done>,
    data: unknown,
  ): boolean {
    if (this.doneSent || this.isClosed) {
      return false;
    }
    return this.write(formatAssistantSseEvent(event, data));
  }

  /** Writes the single terminal `done` event. Repeated calls are ignored. */
  done(data: AssistantSseDoneData): boolean {
    if (this.doneSent || this.isClosed) {
      return false;
    }
    this.doneSent = true;
    return this.write(formatAssistantSseEvent(ASSISTANT_SSE_EVENTS.done, data));
  }

  /** Ends the HTTP response after the terminal `done` event. */
  end(): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    if (!this.response.writableEnded && !this.response.destroyed) {
      this.response.end();
    }
  }

  private write(frame: string): boolean {
    if (this.isClosed) {
      return false;
    }
    try {
      this.response.write(frame);
      flushResponse(this.response);
      return true;
    } catch {
      return false;
    }
  }
}

function flushResponse(response: Response): void {
  // Compression/proxy middleware may expose `flush`; the base Express
  // response flushes through `write`, so calling it when present is enough.
  const flushable = response as unknown as { flush?: () => void };
  if (typeof flushable.flush === 'function') {
    flushable.flush();
  }
}

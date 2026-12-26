import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import {
  type AppConfig,
  isAssistantConfigured,
} from '../../../config/configuration';
import { AssistantSessionLostError } from '../services/session-sync';
import {
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantHostEvent,
  type AssistantPromptInput,
  type AssistantRebuildSessionInput,
} from './assistant-host.adapter';
import { completion, type Call, type Message } from './groq-client';
import { execute } from './tool-call';

type Session = {
  history: Message[];
  active?: { controller: AbortController; stream: Readable };
};
@Injectable()
export class GroqHostAdapter implements AssistantHostAdapter, OnModuleDestroy {
  private readonly sessions = new Map<string, Session>();
  private closed = false;
  constructor(private readonly config: ConfigService) {}
  private get settings() {
    return this.config.getOrThrow<AppConfig>('app').assistant;
  }
  isConfigured() {
    return !this.closed && isAssistantConfigured(this.settings);
  }
  start(): Promise<void> {
    if (!this.isConfigured())
      return Promise.reject(new AssistantUnavailableError('not_configured'));
    return Promise.resolve();
  }
  createSession() {
    return this.rebuildSession({ transcript: [] });
  }
  async rebuildSession({ transcript }: AssistantRebuildSessionInput) {
    await this.start();
    if (this.sessions.size >= 256) {
      const spare = [...this.sessions].find(([, session]) => !session.active);
      if (!spare) throw new AssistantUnavailableError('session_create_failed');
      this.sessions.delete(spare[0]);
    }
    const sessionId = randomUUID();
    this.sessions.set(sessionId, {
      history: transcript.map(({ role, text }) => ({ role, content: text })),
    });
    return { sessionId };
  }
  async prompt(input: AssistantPromptInput) {
    await this.start();
    const session = this.sessions.get(input.sessionId);
    if (!session) throw new AssistantSessionLostError();
    if (session.active) throw new AssistantUnavailableError('prompt_failed');
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(60000),
      ...(input.signal ? [input.signal] : []),
    ]);
    if (signal.aborted) throw new AssistantUnavailableError('prompt_failed');
    const stream = Readable.from(this.turn(input, session, signal), {
      highWaterMark: 1,
    });
    session.active = { controller, stream };
    const stop = () => {
      stream.destroy();
      this.sessions.delete(input.sessionId);
    };
    signal.addEventListener('abort', stop, { once: true });
    stream.once('close', () => signal.removeEventListener('abort', stop));
    stream.read(0);
  }
  private async *turn(
    input: AssistantPromptInput,
    session: Session,
    signal: AbortSignal,
  ): AsyncGenerator<AssistantHostEvent> {
    const { sessionId } = input;
    const { model, groqApiKey } = this.settings;
    const messages: Message[] = [
      ...session.history,
      { role: 'user', content: input.text },
    ];
    const results = new Map<string, string>();
    let answer = '';
    try {
      for (let round = 0; round <= 5; round++) {
        const calls = new Map<number, Call>();
        let content = '';
        for await (const delta of completion(
          model,
          groqApiKey!,
          messages,
          signal,
          calls,
          input.historyText ?? input.text,
        )) {
          content += delta;
          answer += delta;
          yield { sessionId, type: 'session.text.delta', data: { delta } };
        }
        if (!calls.size) {
          if (!content.trim())
            throw new AssistantUnavailableError('stream_failed');
          session.history = [
            ...session.history,
            { role: 'user', content: input.historyText ?? input.text },
            { role: 'assistant', content: answer },
          ].slice(-40);
          yield { sessionId, type: 'session.idle', data: {} };
          return;
        }
        if (round === 5 || [...calls.values()].some((call) => !call.id))
          throw new AssistantUnavailableError('prompt_failed');
        messages.push({
          role: 'assistant',
          content: content || null,
          tool_calls: [...calls.values()],
        });
        for (const call of calls.values()) {
          signal.throwIfAborted();
          const result = results.get(call.id) ?? (await execute(call, input));
          results.set(call.id, result);
          messages.push({
            role: 'tool',
            tool_call_id: call.id,
            content: result,
          });
        }
      }
    } catch {
      yield { sessionId, type: 'session.execution.failed', data: {} };
    }
  }
  async *subscribe(
    sessionId: string,
    signal?: AbortSignal,
  ): AsyncGenerator<AssistantHostEvent> {
    const session = this.sessions.get(sessionId);
    const active = session?.active;
    if (!session || !active)
      throw new AssistantUnavailableError('stream_failed');
    const abort = () => active.controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    let finished = false;
    try {
      if (signal?.aborted) abort();
      for await (const event of active.stream as AsyncIterable<AssistantHostEvent>) {
        finished = event.type === 'session.idle';
        if (event.type === 'session.execution.failed') {
          this.sessions.delete(sessionId);
          yield event;
          return;
        }
        yield event;
      }
      if (!finished) throw new AssistantUnavailableError('stream_failed');
    } catch {
      throw new AssistantUnavailableError('stream_failed');
    } finally {
      signal?.removeEventListener('abort', abort);
      session.active = undefined;
      if (!finished) {
        this.sessions.delete(sessionId);
        abort();
      } else active.stream.destroy();
    }
  }
  close() {
    this.closed = true;
    for (const session of this.sessions.values())
      session.active?.controller.abort();
    this.sessions.clear();
    return Promise.resolve();
  }
  onModuleDestroy() {
    return this.close();
  }
}

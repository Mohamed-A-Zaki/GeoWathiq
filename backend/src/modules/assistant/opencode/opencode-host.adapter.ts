import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  isAssistantConfigured,
  type AppConfig,
  type AssistantConfig,
} from '../../../config/configuration';
import {
  ASSISTANT_SDK_LOADER,
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantHostEvent,
  type AssistantHostSession,
  type AssistantPromptInput,
  type AssistantRebuildSessionInput,
  type AssistantSdkHost,
  type AssistantSdkLoader,
  type AssistantSdkModule,
  type AssistantSdkRawEvent,
  type AssistantSessionInput,
  type AssistantToolContext,
  type AssistantTranscriptEntry,
  type AssistantUnavailableReason,
} from './assistant-host.adapter';

/** Dynamic import keeps the ESM-only OpenCode SDK out of the CommonJS build. */
export const loadOpenCodeSdk: AssistantSdkLoader = () =>
  import('@opencode/sdk');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeUnavailable(
  error: unknown,
  fallbackReason: AssistantUnavailableReason,
): AssistantUnavailableError {
  if (error instanceof AssistantUnavailableError) {
    return error;
  }
  return new AssistantUnavailableError(fallbackReason);
}

function parseModelSelection(
  value: string,
): { providerID: string; id: string; variant?: string } | null {
  const hashIndex = value.indexOf('#');
  const base = hashIndex === -1 ? value : value.slice(0, hashIndex);
  const variant = hashIndex === -1 ? undefined : value.slice(hashIndex + 1);
  const slashIndex = base.indexOf('/');

  if (slashIndex <= 0 || slashIndex === base.length - 1) {
    return null;
  }
  if (variant !== undefined && variant.length === 0) {
    return null;
  }

  return {
    providerID: base.slice(0, slashIndex),
    id: base.slice(slashIndex + 1),
    ...(variant ? { variant } : {}),
  };
}

function serializeToolContext(
  context: AssistantToolContext,
): Record<string, string> {
  return {
    userId: context.userId,
    role: context.role,
    conversationId: context.conversationId,
    ...(context.turnId === undefined ? {} : { turnId: context.turnId }),
  };
}

function serializeTranscript(
  transcript: readonly AssistantTranscriptEntry[],
): Array<{ role: 'user' | 'assistant'; text: string }> {
  return transcript.map((entry) => ({
    role: entry.role,
    text: entry.text,
  }));
}

/**
 * Single embedded OpenCode host owner for the backend process (TDR-025,
 * ARCH-047, ARCH-059). One provider instance lazily creates at most one host
 * (also warmed on application bootstrap when configuration is present) and
 * closes it on Nest shutdown. Missing configuration and every SDK failure are
 * mapped to the typed assistant-unavailable error (PRD-056) without retry,
 * fallback reply, or containing the configured key in messages or logs.
 */
@Injectable()
export class OpenCodeHostAdapter
  implements
    AssistantHostAdapter,
    OnApplicationBootstrap,
    OnModuleDestroy,
    OnApplicationShutdown
{
  private readonly logger = new Logger(OpenCodeHostAdapter.name);
  private readonly assistantConfig: AssistantConfig;
  private host: AssistantSdkHost | null = null;
  private startPromise: Promise<AssistantSdkHost> | null = null;
  private closePromise: Promise<void> | null = null;
  private closed = false;

  constructor(
    configService: ConfigService,
    @Inject(ASSISTANT_SDK_LOADER)
    private readonly loadSdk: AssistantSdkLoader,
  ) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.assistantConfig = config.assistant;
  }

  async onApplicationBootstrap(): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }

    try {
      await this.start();
    } catch {
      // The SDK host is optional at boot: assistant operations surface the
      // typed unavailable error while the rest of the backend stays up.
      this.logger.warn(
        'Assistant host could not start; assistant operations will report unavailable.',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.close();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.close();
  }

  isConfigured(): boolean {
    return isAssistantConfigured(this.assistantConfig);
  }

  async start(): Promise<void> {
    await this.ensureHost();
  }

  async createSession(
    input: AssistantSessionInput = {},
  ): Promise<AssistantHostSession> {
    return this.createSessionInternal(input);
  }

  async rebuildSession(
    input: AssistantRebuildSessionInput,
  ): Promise<AssistantHostSession> {
    const { transcript, ...sessionInput } = input;
    return this.createSessionInternal(sessionInput, {
      geoWathiq: { transcript: serializeTranscript(transcript) },
    });
  }

  async prompt(input: AssistantPromptInput): Promise<void> {
    const host = await this.requireHost('prompt_failed');
    const metadata = this.promptMetadata(input);

    try {
      await host.sessions.prompt({
        sessionID: input.sessionId,
        text: input.text,
        ...(metadata ? { metadata } : {}),
      });
    } catch {
      throw new AssistantUnavailableError('prompt_failed');
    }
  }

  async *subscribe(
    sessionId: string,
    signal?: AbortSignal,
  ): AsyncIterable<AssistantHostEvent> {
    let host: AssistantSdkHost;
    try {
      host = await this.ensureHost();
    } catch (error) {
      throw normalizeUnavailable(error, 'stream_failed');
    }

    try {
      const events = host.events.subscribe(signal ? { signal } : undefined);
      for await (const rawEvent of events) {
        if (signal?.aborted) {
          return;
        }

        const event = this.mapEvent(rawEvent, sessionId);
        if (event) {
          yield event;
        }
      }
    } catch (error) {
      if (signal?.aborted) {
        return;
      }
      throw normalizeUnavailable(error, 'stream_failed');
    }
  }

  async close(): Promise<void> {
    if (this.closePromise) {
      await this.closePromise;
      return;
    }

    this.closed = true;
    const pendingStart = this.startPromise;
    const host = this.host;
    this.host = null;

    const closePromise = (async () => {
      if (host) {
        await this.closeHostSafely(host);
        return;
      }

      if (pendingStart) {
        try {
          const startedHost = await pendingStart;
          await this.closeHostSafely(startedHost);
        } catch {
          // Startup failure was already mapped to AssistantUnavailableError.
        }
      }
    })();

    this.closePromise = closePromise;
    try {
      await closePromise;
    } finally {
      this.closePromise = null;
    }
  }

  private async createSessionInternal(
    input: AssistantSessionInput,
    extraMetadata?: Record<string, unknown>,
  ): Promise<AssistantHostSession> {
    const host = await this.requireHost('session_create_failed');
    const model = input.model ? parseModelSelection(input.model) : null;

    if (input.model && !model) {
      throw new AssistantUnavailableError('session_create_failed');
    }

    try {
      const created = await host.sessions.create({
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.agent === undefined ? {} : { agent: input.agent }),
        ...(model ? { model } : {}),
        ...(extraMetadata ? { metadata: extraMetadata } : {}),
      });
      return { sessionId: created.id };
    } catch {
      throw new AssistantUnavailableError('session_create_failed');
    }
  }

  private async requireHost(
    fallbackReason: AssistantUnavailableReason,
  ): Promise<AssistantSdkHost> {
    try {
      return await this.ensureHost();
    } catch (error) {
      throw normalizeUnavailable(error, fallbackReason);
    }
  }

  private ensureHost(): Promise<AssistantSdkHost> {
    if (this.closed) {
      return Promise.reject(new AssistantUnavailableError('host_closed'));
    }

    if (this.host) {
      return Promise.resolve(this.host);
    }

    if (this.startPromise) {
      return this.startPromise;
    }

    if (!this.isConfigured()) {
      return Promise.reject(new AssistantUnavailableError('not_configured'));
    }

    const startPromise = this.createHost()
      .then(
        async (host) => {
          if (this.closed) {
            await this.closeHostSafely(host);
            throw new AssistantUnavailableError('host_closed');
          }
          this.host = host;
          return host;
        },
        (error: unknown) => {
          throw normalizeUnavailable(error, 'host_start_failed');
        },
      )
      .finally(() => {
        if (this.startPromise === startPromise) {
          this.startPromise = null;
        }
      });

    this.startPromise = startPromise;
    return startPromise;
  }

  private async createHost(): Promise<AssistantSdkHost> {
    const model = this.assistantConfig.model.trim();
    const apiKey = this.assistantConfig.apiKey?.trim() ?? '';

    if (model === '' || apiKey === '') {
      throw new AssistantUnavailableError('not_configured');
    }

    let sdk: AssistantSdkModule;
    try {
      sdk = await this.loadSdk();
    } catch {
      throw new AssistantUnavailableError('sdk_import_failed');
    }

    const content = JSON.stringify({
      model,
      providers: {
        opencode: {
          settings: {
            apiKey,
          },
        },
      },
    });

    try {
      return await sdk.OpenCode.create({ config: { content } });
    } catch {
      throw new AssistantUnavailableError('host_start_failed');
    }
  }

  private promptMetadata(
    input: AssistantPromptInput,
  ): Record<string, unknown> | undefined {
    const toolNames = input.tools?.map((tool) => tool.name) ?? [];
    if (toolNames.length === 0 && !input.context) {
      return undefined;
    }

    return {
      geoWathiq: {
        ...(toolNames.length > 0 ? { toolNames } : {}),
        ...(input.context
          ? { context: serializeToolContext(input.context) }
          : {}),
      },
    };
  }

  private mapEvent(
    rawEvent: AssistantSdkRawEvent,
    sessionId: string,
  ): AssistantHostEvent | null {
    if (!isRecord(rawEvent) || typeof rawEvent.type !== 'string') {
      return null;
    }

    const data = isRecord(rawEvent.data) ? rawEvent.data : {};
    const eventSessionId =
      typeof data.sessionID === 'string' ? data.sessionID : undefined;
    if (eventSessionId !== sessionId) {
      return null;
    }

    return {
      type: rawEvent.type,
      sessionId,
      data,
    };
  }

  private async closeHostSafely(host: AssistantSdkHost): Promise<void> {
    try {
      await host.close();
    } catch {
      this.logger.warn('Assistant host shutdown did not complete cleanly.');
    }
  }
}

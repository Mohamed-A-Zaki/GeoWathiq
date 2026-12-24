import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AssistantConfig } from '../../../src/config/configuration';
import {
  AssistantUnavailableError,
  type AssistantHostEvent,
  type AssistantPromptInput,
  type AssistantSdkCreateOptions,
  type AssistantSdkHost,
  type AssistantSdkModule,
  type AssistantSdkRawEvent,
} from '../../../src/modules/assistant/opencode/assistant-host.adapter';
import {
  OpenCodeHostAdapter,
  loadOpenCodeSdk,
} from '../../../src/modules/assistant/opencode/opencode-host.adapter';

const BASE_CONFIG: AssistantConfig = {
  model: 'opencode/configured-unit-model',
  apiKey: 'unit-secret-key-value',
  pendingActionTtlMinutes: 30,
};

type SdkCreateInput = Parameters<AssistantSdkHost['sessions']['create']>[0];
type SdkPromptInput = Parameters<AssistantSdkHost['sessions']['prompt']>[0];
type SdkSubscribeOptions = Parameters<
  AssistantSdkHost['events']['subscribe']
>[0];

function configServiceFor(assistant: AssistantConfig): ConfigService {
  return {
    getOrThrow: <T>() => ({ assistant }) as unknown as T,
  } as unknown as ConfigService;
}

function createFakeHost() {
  let closeCount = 0;
  const create = jest.fn<Promise<{ id: string }>, [SdkCreateInput?]>(() =>
    Promise.resolve({ id: 'session-created' }),
  );
  const prompt = jest.fn<Promise<unknown>, [SdkPromptInput]>(() =>
    Promise.resolve(undefined),
  );
  const subscribe = jest.fn<
    AsyncIterable<AssistantSdkRawEvent>,
    [SdkSubscribeOptions?]
  >(() => ({
    [Symbol.asyncIterator]: async function* () {
      await Promise.resolve();
      yield { type: 123, data: { sessionID: 'session-created' } };
      yield {
        type: 'session.text.delta',
        data: { sessionID: 'session-created', delta: 'Hello' },
      };
      yield {
        type: 'session.idle',
        data: { sessionID: 'another-session' },
      };
      yield {
        type: 'session.idle',
        data: { sessionID: 'session-created' },
      };
    },
  }));
  const close = jest.fn<Promise<void>, []>(() => {
    closeCount += 1;
    return Promise.resolve();
  });

  const host: AssistantSdkHost = {
    sessions: { create, prompt },
    events: { subscribe },
    close,
  };

  return {
    host,
    create,
    prompt,
    subscribe,
    close,
    get closeCount() {
      return closeCount;
    },
  };
}

function createLoader(host: AssistantSdkHost) {
  const create = jest.fn<
    Promise<AssistantSdkHost>,
    [AssistantSdkCreateOptions?]
  >(() => Promise.resolve(host));
  const module: AssistantSdkModule = { OpenCode: { create } };
  const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
    Promise.resolve(module),
  );
  return { loader, create };
}

function collect(
  iterable: AsyncIterable<AssistantHostEvent>,
): Promise<AssistantHostEvent[]> {
  return (async () => {
    const events: AssistantHostEvent[] = [];
    for await (const event of iterable) {
      events.push(event);
    }
    return events;
  })();
}

function captureNestLogs(): string[] {
  const messages: string[] = [];
  const record = (...args: unknown[]): void => {
    messages.push(args.map((arg) => String(arg)).join(' '));
  };

  jest.spyOn(Logger.prototype, 'warn').mockImplementation(record);
  jest.spyOn(Logger.prototype, 'error').mockImplementation(record);
  jest.spyOn(Logger.prototype, 'log').mockImplementation(record);
  jest.spyOn(Logger.prototype, 'debug').mockImplementation(record);
  return messages;
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`;
  }
  return String(error);
}

describe('OpenCodeHostAdapter', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('passes the configured model and key into the inline SDK configuration', async () => {
    const fakeHost = createFakeHost();
    const { loader, create } = createLoader(fakeHost.host);
    const logs = captureNestLogs();
    const secret = 'configured-secret-key-12345';
    const adapter = new OpenCodeHostAdapter(
      configServiceFor({
        ...BASE_CONFIG,
        model: 'opencode/another-free-model',
        apiKey: secret,
      }),
      loader,
    );

    await adapter.start();
    await adapter.start();
    await adapter.createSession({ title: 'Chat' });
    await adapter.prompt({ sessionId: 'session-created', text: 'Hello' });
    await adapter.close();

    expect(adapter.isConfigured()).toBe(true);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);

    const options = create.mock.calls[0]?.[0];
    expect(options?.config?.content).toBeDefined();
    expect(JSON.parse(options!.config!.content!)).toEqual({
      model: 'opencode/another-free-model',
      providers: {
        opencode: {
          settings: { apiKey: secret },
        },
      },
    });
    expect(JSON.stringify(logs)).not.toContain(secret);
    expect(JSON.stringify(logs)).not.toContain(BASE_CONFIG.model);
  });

  it('rejects before loading the SDK when the key or model is missing', async () => {
    for (const assistant of [
      { ...BASE_CONFIG, apiKey: null },
      { ...BASE_CONFIG, apiKey: '   ' },
      { ...BASE_CONFIG, model: '' },
    ]) {
      const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
        Promise.reject(new Error('SDK loader must not run')),
      );
      const adapter = new OpenCodeHostAdapter(
        configServiceFor(assistant),
        loader,
      );

      expect(adapter.isConfigured()).toBe(false);
      await expect(adapter.start()).rejects.toMatchObject({
        name: AssistantUnavailableError.name,
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });
      await expect(adapter.createSession()).rejects.toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });
      await expect(
        adapter.prompt({ sessionId: 'session-1', text: 'Hello' }),
      ).rejects.toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });
      await expect(
        collect(adapter.subscribe('session-1')),
      ).rejects.toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });
      expect(loader).not.toHaveBeenCalled();
    }
  });

  it('maps SDK import and host startup failures to the safe unavailable error', async () => {
    const logs = captureNestLogs();
    const secret = 'provider-secret-error-text';

    const importFailure = jest.fn<Promise<AssistantSdkModule>, []>(() =>
      Promise.reject(new Error(`import failed for key=${secret}`)),
    );
    const importAdapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      importFailure,
    );

    let caught: unknown;
    try {
      await importAdapter.start();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AssistantUnavailableError);
    expect(caught).toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'sdk_import_failed',
    });
    expect(errorText(caught)).not.toContain(secret);
    expect(importFailure).toHaveBeenCalledTimes(1);

    const fakeHost = createFakeHost();
    const { loader, create } = createLoader(fakeHost.host);
    create.mockRejectedValueOnce(new Error(`host boot failed: ${secret}`));
    const startAdapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );

    await expect(startAdapter.start()).rejects.toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'host_start_failed',
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logs)).not.toContain(secret);
  });

  it('maps prompt and session failures to unavailable without retrying or logging secrets', async () => {
    const logs = captureNestLogs();
    const secret = 'prompt-secret-value';
    const fakeHost = createFakeHost();
    const { loader } = createLoader(fakeHost.host);
    const adapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );

    fakeHost.prompt.mockRejectedValueOnce(
      new Error(`prompt failed with key ${secret}`),
    );

    let caught: unknown;
    try {
      await adapter.prompt({ sessionId: 'session-created', text: 'Hi' });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AssistantUnavailableError);
    expect(caught).toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'prompt_failed',
    });
    expect(errorText(caught)).not.toContain(secret);
    expect(fakeHost.prompt).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logs)).not.toContain(secret);

    fakeHost.create.mockRejectedValueOnce(
      new Error(`session failed ${secret}`),
    );
    await expect(adapter.createSession()).rejects.toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'session_create_failed',
    });
    expect(fakeHost.create).toHaveBeenCalledTimes(1);
  });

  it('forwards prompt tool names and context without changing the turn boundary', async () => {
    const fakeHost = createFakeHost();
    const { loader } = createLoader(fakeHost.host);
    const adapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );
    const input: AssistantPromptInput = {
      sessionId: 'session-created',
      text: 'Check assets',
      tools: [
        {
          name: 'list_assets',
          description: 'List assets',
          inputSchema: { type: 'object' },
          handler: () => ({ ok: true }),
        },
      ],
      context: {
        userId: 'user-1',
        role: 'viewer',
        conversationId: 'conversation-1',
      },
    };

    await adapter.prompt(input);

    expect(fakeHost.prompt).toHaveBeenCalledWith({
      sessionID: 'session-created',
      text: 'Check assets',
      metadata: {
        geoWathiq: {
          toolNames: ['list_assets'],
          context: {
            userId: 'user-1',
            role: 'viewer',
            conversationId: 'conversation-1',
          },
        },
      },
    });
  });

  it('creates and rebuilds sessions with SDK model selection mapping', async () => {
    const fakeHost = createFakeHost();
    fakeHost.create.mockResolvedValueOnce({ id: 'session-a' });
    fakeHost.create.mockResolvedValueOnce({ id: 'session-b' });
    const { loader } = createLoader(fakeHost.host);
    const adapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );

    await expect(
      adapter.createSession({
        title: 'First',
        agent: 'assistant',
        model: 'opencode/model-id#fast',
      }),
    ).resolves.toEqual({ sessionId: 'session-a' });

    await expect(
      adapter.rebuildSession({
        title: 'Rebuilt',
        transcript: [
          { role: 'user', text: 'Hello' },
          { role: 'assistant', text: 'Hi' },
        ],
      }),
    ).resolves.toEqual({ sessionId: 'session-b' });

    expect(fakeHost.create).toHaveBeenNthCalledWith(1, {
      title: 'First',
      agent: 'assistant',
      model: {
        providerID: 'opencode',
        id: 'model-id',
        variant: 'fast',
      },
    });
    expect(fakeHost.create).toHaveBeenNthCalledWith(2, {
      title: 'Rebuilt',
      metadata: {
        geoWathiq: {
          transcript: [
            { role: 'user', text: 'Hello' },
            { role: 'assistant', text: 'Hi' },
          ],
        },
      },
    });
  });

  it('streams only matching session events and maps stream failures', async () => {
    const fakeHost = createFakeHost();
    const { loader } = createLoader(fakeHost.host);
    const adapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );

    await expect(
      collect(adapter.subscribe('session-created')),
    ).resolves.toEqual([
      {
        type: 'session.text.delta',
        sessionId: 'session-created',
        data: { sessionID: 'session-created', delta: 'Hello' },
      },
      {
        type: 'session.idle',
        sessionId: 'session-created',
        data: { sessionID: 'session-created' },
      },
    ]);

    fakeHost.subscribe.mockReturnValueOnce({
      [Symbol.asyncIterator]: async function* () {
        await Promise.resolve();
        yield* [];
        throw new Error('stream broke');
      },
    });
    await expect(
      collect(adapter.subscribe('session-created')),
    ).rejects.toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'stream_failed',
    });
  });

  it('closes one host once across the Nest lifecycle hooks and rejects use after close', async () => {
    const fakeHost = createFakeHost();
    const { loader, create } = createLoader(fakeHost.host);
    const adapter = new OpenCodeHostAdapter(
      configServiceFor(BASE_CONFIG),
      loader,
    );

    await adapter.onApplicationBootstrap();
    await adapter.onModuleDestroy();
    await adapter.onApplicationShutdown();
    await adapter.close();

    expect(create).toHaveBeenCalledTimes(1);
    expect(fakeHost.close).toHaveBeenCalledTimes(1);
    await expect(adapter.start()).rejects.toMatchObject({
      code: 'ASSISTANT_UNAVAILABLE',
      reason: 'host_closed',
    });
  });

  it('loads the real SDK through a dynamic import only when asked', () => {
    const loader = loadOpenCodeSdk;
    expect(typeof loader).toBe('function');
    expect(loader.toString()).toContain("import('@opencode/sdk')");
  });
});

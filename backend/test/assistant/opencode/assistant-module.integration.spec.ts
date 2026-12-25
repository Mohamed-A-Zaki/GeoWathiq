import 'reflect-metadata';

import { Logger, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import type { AppConfig } from '../../../src/config/configuration';
import { parseEnv } from '../../../src/config/env.validation';
import { configureApp } from '../../../src/main';
import {
  ASSISTANT_HOST_ADAPTER,
  ASSISTANT_SDK_LOADER,
  AssistantUnavailableError,
  type AssistantHostAdapter,
  type AssistantSdkCreateOptions,
  type AssistantSdkHost,
  type AssistantSdkModule,
} from '../../../src/modules/assistant/opencode/assistant-host.adapter';

interface FakeHost {
  host: AssistantSdkHost;
  create: jest.Mock<Promise<{ id: string }>, [SdkCreateInput?]>;
  prompt: jest.Mock<Promise<unknown>, [SdkPromptInput]>;
  close: jest.Mock<Promise<void>, []>;
}

type SdkCreateInput = Parameters<AssistantSdkHost['sessions']['create']>[0];
type SdkPromptInput = Parameters<AssistantSdkHost['sessions']['prompt']>[0];

function createFakeHost(): FakeHost {
  const create = jest.fn<Promise<{ id: string }>, [SdkCreateInput?]>(() =>
    Promise.resolve({ id: 'session-created' }),
  );
  const prompt = jest.fn<Promise<unknown>, [SdkPromptInput]>(() =>
    Promise.resolve(undefined),
  );
  const close = jest.fn<Promise<void>, []>(() => Promise.resolve());
  const subscribe = jest.fn((options?: { readonly signal?: AbortSignal }) => {
    const signal = options?.signal;
    const buffered: Array<{ type: string; data: Record<string, unknown> }> = [
      { type: 'server.connected', data: {} },
    ];
    const waiters: Array<() => void> = [];
    let ended = false;
    const wake = (): void => {
      for (const waiter of waiters.splice(0)) {
        waiter();
      }
    };
    signal?.addEventListener(
      'abort',
      () => {
        ended = true;
        wake();
      },
      { once: true },
    );
    return {
      [Symbol.asyncIterator]: () => ({
        next: async (): Promise<
          IteratorResult<{ type: string; data: Record<string, unknown> }>
        > => {
          while (true) {
            if (buffered.length > 0) {
              return { done: false, value: buffered.shift()! };
            }
            if (ended || signal?.aborted) {
              return { done: true, value: undefined };
            }
            await new Promise<void>((resolve) => {
              waiters.push(resolve);
            });
          }
        },
        return: () => {
          ended = true;
          wake();
          return Promise.resolve({ done: true as const, value: undefined });
        },
      }),
    };
  });
  const host: AssistantSdkHost = {
    sessions: { create, prompt },
    events: { subscribe },
    close,
  };
  return { host, create, prompt, close };
}

function dataSourceStub() {
  return {
    isInitialized: true,
    manager: {},
    initialize: jest.fn(() => Promise.resolve()),
    destroy: jest.fn(() => Promise.resolve()),
    query: jest.fn(() => Promise.resolve([{ '?column?': 1 }])),
  };
}

function sdkModule(host: AssistantSdkHost): {
  module: AssistantSdkModule;
  create: jest.Mock<Promise<AssistantSdkHost>, [AssistantSdkCreateOptions?]>;
} {
  const create = jest.fn<
    Promise<AssistantSdkHost>,
    [AssistantSdkCreateOptions?]
  >(() => Promise.resolve(host));
  return { module: { OpenCode: { create } }, create };
}

function configFor(
  logDir: string,
  assistant: Partial<AppConfig['assistant']> = {},
): AppConfig {
  const base = parseEnv({ ...process.env, LOG_DIR: logDir });
  return {
    ...base,
    assistant: {
      ...base.assistant,
      model: 'opencode/configured-integration-model',
      apiKey: 'integration-secret-key',
      ...assistant,
    },
  };
}

function configServiceFor(config: AppConfig): ConfigService {
  return {
    get: <T>(key: string): T | undefined =>
      key === 'app' ? (config as unknown as T) : undefined,
    getOrThrow: <T>(key: string): T => {
      if (key !== 'app') {
        throw new Error(`Unexpected config key ${key}`);
      }
      return config as unknown as T;
    },
  } as unknown as ConfigService;
}

async function createApp(options: {
  config: AppConfig;
  loader: jest.Mock<Promise<AssistantSdkModule>, []>;
}): Promise<INestApplication<App>> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(ConfigService)
    .useValue(configServiceFor(options.config))
    .overrideProvider(DataSource)
    .useValue(dataSourceStub())
    .overrideProvider(ASSISTANT_SDK_LOADER)
    .useValue(options.loader)
    .compile();
  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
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

describe('AssistantModule / OpenCode host lifecycle (integration)', () => {
  let logDir: string;

  beforeEach(() => {
    logDir = mkdtempSync(join(tmpdir(), 'geowathiq-assistant-opencode-'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    rmSync(logDir, { recursive: true, force: true });
  });

  it('creates exactly one embedded host on boot and closes it once on shutdown', async () => {
    const logs = captureNestLogs();
    const fakeHost = createFakeHost();
    const { module, create } = sdkModule(fakeHost.host);
    const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
      Promise.resolve(module),
    );
    const app = await createApp({
      config: configFor(logDir),
      loader,
    });

    try {
      const adapter = app.get<AssistantHostAdapter>(ASSISTANT_HOST_ADAPTER);
      expect(loader).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledTimes(1);
      const options = create.mock.calls[0]?.[0];
      const content = options?.config?.content ?? '';
      expect(content).toContain(
        '"model":"opencode/configured-integration-model"',
      );
      expect(content).toContain('"default_agent":"assistant"');
      expect(content).toContain('"assistant":{"description":');
      expect(content).toContain('"mode":"primary"');
      expect(content).toContain('"effect":"deny"');
      expect(content).toContain(
        '"providers":{"opencode":{"settings":{"apiKey":"integration-secret-key"}}}',
      );
      expect(content).not.toContain('"transcript"');
      expect(options?.plugins).toHaveLength(1);
      expect(options?.plugins?.[0]?.id).toBe('geowathiq-assistant-tools');

      await expect(adapter.createSession({ title: 'Chat' })).resolves.toEqual({
        sessionId: 'session-created',
      });
      await expect(
        adapter.prompt({ sessionId: 'session-created', text: 'Hello' }),
      ).resolves.toBeUndefined();
      await expect(
        request(app.getHttpServer()).get('/api/v1/health').expect(200),
      ).resolves.toMatchObject({
        body: { status: 'ok', database: 'up' },
      });

      expect(JSON.stringify(logs)).not.toContain('integration-secret-key');
    } finally {
      await app.close();
    }

    expect(fakeHost.close).toHaveBeenCalledTimes(1);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('reports unavailable before booting the host when the API key is missing, while health stays up', async () => {
    const fakeHost = createFakeHost();
    const { module } = sdkModule(fakeHost.host);
    const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
      Promise.resolve(module),
    );
    const app = await createApp({
      config: configFor(logDir, { apiKey: null }),
      loader,
    });

    try {
      const adapter = app.get<AssistantHostAdapter>(ASSISTANT_HOST_ADAPTER);
      expect(loader).not.toHaveBeenCalled();

      let caught: unknown;
      try {
        await adapter.start();
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(AssistantUnavailableError);
      expect(caught).toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });

      await expect(
        adapter.prompt({ sessionId: 'session-1', text: 'Hello' }),
      ).rejects.toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'not_configured',
      });

      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
      expect(loader).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }

    expect(fakeHost.close).not.toHaveBeenCalled();
  });

  it('reports unavailable when host startup fails and keeps /api/v1/health working', async () => {
    const logs = captureNestLogs();
    const secret = 'startup-failure-secret';
    const fakeHost = createFakeHost();
    const { module, create } = sdkModule(fakeHost.host);
    create.mockRejectedValue(new Error(`host failed with ${secret}`));
    const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
      Promise.resolve(module),
    );
    const app = await createApp({
      config: configFor(logDir, { apiKey: secret }),
      loader,
    });

    try {
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
      const adapter = app.get<AssistantHostAdapter>(ASSISTANT_HOST_ADAPTER);
      let caught: unknown;
      try {
        await adapter.start();
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(AssistantUnavailableError);
      expect(caught).toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'host_start_failed',
      });
      expect(String(caught)).not.toContain(secret);
      expect(JSON.stringify(logs)).not.toContain(secret);

      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    } finally {
      await app.close();
    }

    expect(fakeHost.close).not.toHaveBeenCalled();
  });

  it('reports unavailable when a prompt fails, produces no fallback reply, and keeps /api/v1/health working', async () => {
    const logs = captureNestLogs();
    const secret = 'prompt-failure-secret';
    const fakeHost = createFakeHost();
    fakeHost.prompt.mockRejectedValue(new Error(`quota exhausted ${secret}`));
    const { module } = sdkModule(fakeHost.host);
    const loader = jest.fn<Promise<AssistantSdkModule>, []>(() =>
      Promise.resolve(module),
    );
    const app = await createApp({
      config: configFor(logDir, { apiKey: secret }),
      loader,
    });

    try {
      const adapter = app.get<AssistantHostAdapter>(ASSISTANT_HOST_ADAPTER);
      let caught: unknown;
      try {
        await adapter.prompt({ sessionId: 'session-created', text: 'Hello' });
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(AssistantUnavailableError);
      expect(caught).toMatchObject({
        code: 'ASSISTANT_UNAVAILABLE',
        reason: 'prompt_failed',
      });
      expect(String(caught)).not.toContain(secret);
      expect(JSON.stringify(logs)).not.toContain(secret);
      expect(fakeHost.prompt).toHaveBeenCalledTimes(1);

      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    } finally {
      await app.close();
    }

    expect(fakeHost.close).toHaveBeenCalledTimes(1);
  });
});

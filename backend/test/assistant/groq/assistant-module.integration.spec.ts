import { GroqHostAdapter } from '../../../src/modules/assistant/groq/groq-host.adapter';
import 'reflect-metadata';

import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../src/app.module';
import type { AppConfig } from '../../../src/config/configuration';
import { parseEnv } from '../../../src/config/env.validation';
import { configureApp } from '../../../src/main';

function dataSourceStub() {
  return {
    isInitialized: true,
    manager: {},
    initialize: jest.fn(() => Promise.resolve()),
    destroy: jest.fn(() => Promise.resolve()),
    query: jest.fn(() => Promise.resolve([{ '?column?': 1 }])),
  };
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
      model: 'openai/gpt-oss-120b',
      groqApiKey: 'integration-secret-key',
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
}): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(ConfigService)
    .useValue(configServiceFor(options.config))
    .overrideProvider(DataSource)
    .useValue(dataSourceStub());

  const moduleFixture = await builder.compile();
  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

it.each([null, 'dummy'])(
  'keeps health available when Groq is unavailable (%s)',
  async (groqApiKey) => {
    const transport = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('private', { status: 429 }));
    const app = await createApp({
      config: configFor(process.env.LOG_DIR!, { groqApiKey }),
    });
    try {
      const host = app.get(GroqHostAdapter);
      if (groqApiKey) {
        const { sessionId } = await host.createSession();
        await host.prompt({ sessionId, text: 'hi' });
        await expect(host.subscribe(sessionId).next()).resolves.toMatchObject({
          value: { type: 'session.execution.failed' },
        });
      } else
        await expect(host.start()).rejects.toMatchObject({
          reason: 'not_configured',
        });
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    } finally {
      await app.close();
      transport.mockRestore();
    }
  },
);

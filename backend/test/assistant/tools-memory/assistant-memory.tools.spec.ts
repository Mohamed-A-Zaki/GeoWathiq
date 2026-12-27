import 'reflect-metadata';

import type { DataSource } from 'typeorm';
import {
  ASSISTANT_MEMORY_TOOL_NAMES,
  ASSISTANT_TOOL_ALLOWLIST,
} from '../../../src/modules/assistant/agent/assistant-agent.allowlist';
import type { AssistantToolContext } from '../../../src/modules/assistant/groq/assistant-host.adapter';
import {
  AssistantMemoryReadError,
  AssistantMemoryService,
  ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH,
} from '../../../src/modules/assistant/services/assistant-memory.service';
import {
  ASSISTANT_MEMORY_ITEM_MAX_LENGTH,
  createAssistantMemoryToolDefinitions,
  createAssistantMemoryToolHandlers,
  type AssistantMemoryToolDefinition,
  type AssistantMemoryToolHandlers,
  type AssistantMemoryToolService,
} from '../../../src/modules/assistant/tools/assistant-memory.tools';

const USER_A = '0192f0c4-0000-7000-8000-000000000501';
const USER_B = '0192f0c4-0000-7000-8000-000000000502';

const CONTEXT_A: AssistantToolContext = {
  userId: USER_A,
  role: 'system_admin',
  conversationId: '0192f0c4-0000-7000-8000-000000001001',
};

const CONTEXT_B: AssistantToolContext = {
  userId: USER_B,
  role: 'viewer',
  conversationId: '0192f0c4-0000-7000-8000-000000001002',
};

interface StoredMemoryRow {
  summary: string;
  updatedAt: Date;
}

/**
 * In-memory stand-in for the TypeORM repository behind the real
 * `AssistantMemoryService`, so the tests exercise the service's validation and
 * secret sanitizer without a database.
 */
class InMemoryAssistantMemoryStore {
  readonly rows = new Map<string, StoredMemoryRow>();

  readonly findOne = jest.fn(
    (options: {
      where: { userId: string };
    }): Promise<(StoredMemoryRow & { userId: string }) | null> => {
      const row = this.rows.get(options.where.userId);
      return Promise.resolve(
        row
          ? {
              userId: options.where.userId,
              summary: row.summary,
              updatedAt: row.updatedAt,
            }
          : null,
      );
    },
  );

  readonly delete = jest.fn(
    (criteria: { userId: string }): Promise<{ affected: number }> => {
      const existed = this.rows.delete(criteria.userId);
      return Promise.resolve({ affected: existed ? 1 : 0 });
    },
  );

  readonly query = jest.fn(
    (
      _sql: string,
      params: [string, string],
    ): Promise<Array<{ summary: string; updatedAt: Date }>> => {
      const [userId, summary] = params;
      const updatedAt = new Date();
      this.rows.set(userId, { summary, updatedAt });
      return Promise.resolve([{ summary, updatedAt }]);
    },
  );

  readonly lock = jest.fn((): Promise<unknown[]> => Promise.resolve([]));

  createService(): AssistantMemoryService {
    const repository = {
      findOne: this.findOne,
      delete: this.delete,
      query: this.query,
    };
    const manager = {
      query: (sql: string, params: unknown[]): Promise<unknown[]> => {
        if (sql.includes('pg_advisory_xact_lock')) {
          return this.lock();
        }
        return this.query(sql, params as [string, string]);
      },
      getRepository: () => repository,
    };
    const dataSource = {
      getRepository: () => repository,
      transaction: <T>(
        work: (entityManager: typeof manager) => Promise<T>,
      ): Promise<T> => work(manager),
    } as unknown as DataSource;
    return new AssistantMemoryService(dataSource);
  }
}

describe('assistant memory tools', () => {
  let store: InMemoryAssistantMemoryStore;
  let service: AssistantMemoryService;
  let handlers: AssistantMemoryToolHandlers;
  let definitions: readonly AssistantMemoryToolDefinition[];

  beforeEach(() => {
    store = new InMemoryAssistantMemoryStore();
    service = store.createService();
    handlers = createAssistantMemoryToolHandlers(service);
    definitions = createAssistantMemoryToolDefinitions(handlers);
  });

  it('exposes only the allowlisted memory tool names with minimal input schemas', () => {
    expect(definitions.map((definition) => definition.name)).toEqual([
      ...ASSISTANT_MEMORY_TOOL_NAMES,
    ]);
    expect(Object.keys(handlers).sort()).toEqual(
      [...ASSISTANT_MEMORY_TOOL_NAMES].sort(),
    );
    expect(definitions.map((definition) => definition.name)).toEqual([
      'remember',
      'forget',
    ]);

    for (const definition of definitions) {
      expect(ASSISTANT_TOOL_ALLOWLIST).toContain(definition.name);
      expect(definition.name).not.toMatch(
        /confirm|cancel|execute|approve|shell|bash|web|fetch/i,
      );
      expect(typeof definition.handler).toBe('function');
      expect(definition.description.length).toBeGreaterThan(0);

      const schema = definition.inputSchema as {
        type: string;
        properties: Record<string, { maxLength?: number }>;
        required: string[];
      };
      expect(schema.type).toBe('object');
      expect(Object.keys(schema.properties)).not.toContain('userId');
      expect(Object.keys(schema.properties)).not.toContain('role');
      expect(schema.required).toHaveLength(1);
      for (const property of Object.values(schema.properties)) {
        expect(property.maxLength).toBe(ASSISTANT_MEMORY_ITEM_MAX_LENGTH);
      }
    }
  });

  it('adds a durable preference to the current user memory and leaves another user unchanged', async () => {
    await service.setSummary(USER_B, 'User B likes maps.');

    const result = await handlers.remember(
      { fact: 'Prefers Arabic replies' },
      CONTEXT_A,
    );

    expect(result).toEqual({
      ok: true,
      tool: 'remember',
      status: 'remembered',
      message: 'Saved to shared assistant memory.',
    });
    expect(await service.getSummary(USER_A)).toBe('Prefers Arabic replies');
    expect(await service.getSummary(USER_B)).toBe('User B likes maps.');
    expect(JSON.stringify(result)).not.toContain('Prefers Arabic replies');

    const appended = await handlers.remember(
      { fact: 'Works in Riyadh' },
      CONTEXT_A,
    );
    expect(appended).toMatchObject({ ok: true, status: 'remembered' });
    expect(await service.getSummary(USER_A)).toBe(
      'Prefers Arabic replies\nWorks in Riyadh',
    );

    const duplicate = await handlers.remember(
      { fact: '  prefers   arabic replies ' },
      CONTEXT_A,
    );
    expect(duplicate).toMatchObject({
      ok: true,
      tool: 'remember',
      status: 'already_remembered',
    });
    expect(await service.getSummary(USER_A)).toBe(
      'Prefers Arabic replies\nWorks in Riyadh',
    );
  });

  it('forgets an unambiguous saved fact when the request omits is', async () => {
    const fact = 'preferred project nickname is Cedar123';
    await service.setSummary(USER_A, fact + '\nCedar123 is a project');
    await service.setSummary(USER_B, fact);
    expect(
      await handlers.forget(
        { item: 'My preferred project nickname Cedar123' },
        CONTEXT_A,
      ),
    ).toMatchObject({ ok: true, removed: true });
    expect(await service.getSummary(USER_A)).toBe('Cedar123 is a project');
    expect(await service.getSummary(USER_B)).toBe(fact);
  });

  it('does not guess between different facts or accept a shortened value', async () => {
    const facts = 'project is nickname Cedar123\nproject nickname is Cedar123';
    await service.setSummary(USER_A, facts);
    for (const item of [
      'project nickname Cedar123',
      'project nickname Cedar',
    ]) {
      expect(await handlers.forget({ item }, CONTEXT_A)).toMatchObject({
        removed: false,
      });
      expect(await service.getSummary(USER_A)).toBe(facts);
    }
  });

  it('forget removes only the matching item, preserves the rest, and reports no match', async () => {
    await service.setSummary(
      USER_A,
      'Prefers Arabic replies\nWorks in Riyadh\nLikes coffee',
    );

    const removed = await handlers.forget(
      { item: 'Works in Riyadh' },
      CONTEXT_A,
    );

    expect(removed).toEqual({
      ok: true,
      tool: 'forget',
      removed: true,
      message: 'Removed the matching item from shared assistant memory.',
    });
    expect(await service.getSummary(USER_A)).toBe(
      'Prefers Arabic replies\nLikes coffee',
    );
    expect(JSON.stringify(removed)).not.toContain('Prefers Arabic replies');
    expect(JSON.stringify(removed)).not.toContain('Works in Riyadh');

    const missing = await handlers.forget({ item: 'Likes tea' }, CONTEXT_A);
    expect(missing).toMatchObject({
      ok: true,
      tool: 'forget',
      removed: false,
    });
    expect(await service.getSummary(USER_A)).toBe(
      'Prefers Arabic replies\nLikes coffee',
    );

    const partial = await handlers.forget({ item: 'coffee' }, CONTEXT_A);
    expect(partial).toMatchObject({ ok: true, removed: true });
    expect(await service.getSummary(USER_A)).toBe('Prefers Arabic replies');

    const last = await handlers.forget(
      { item: 'prefers arabic replies' },
      CONTEXT_A,
    );
    expect(last).toMatchObject({ ok: true, removed: true });
    expect(await service.getSummary(USER_A)).toBe('');
    expect(store.rows.has(USER_A)).toBe(false);
  });

  it('ignores a model-supplied userId and only uses the server-injected turn user', async () => {
    await service.setSummary(USER_A, 'User A old fact');
    await service.setSummary(USER_B, 'User B private fact');

    const remembered = await handlers.remember(
      { fact: 'User A new fact', userId: USER_B, role: 'viewer' },
      CONTEXT_A,
    );
    expect(remembered).toMatchObject({ ok: true, status: 'remembered' });
    expect(await service.getSummary(USER_A)).toBe(
      'User A old fact\nUser A new fact',
    );
    expect(await service.getSummary(USER_B)).toBe('User B private fact');

    const forgotten = await handlers.forget(
      { item: 'User A old fact', userId: USER_B },
      CONTEXT_A,
    );
    expect(forgotten).toMatchObject({ ok: true, removed: true });
    expect(await service.getSummary(USER_A)).toBe('User A new fact');
    expect(await service.getSummary(USER_B)).toBe('User B private fact');

    const forgottenB = await handlers.forget(
      { item: 'User B private fact', userId: USER_A },
      CONTEXT_B,
    );
    expect(forgottenB).toMatchObject({ ok: true, removed: true });
    expect(await service.getSummary(USER_B)).toBe('');
    expect(await service.getSummary(USER_A)).toBe('User A new fact');
  });

  it('strips secret-like values before storage and never returns them to the model', async () => {
    const secrets = [
      'SuperSecretPass123',
      'oc_sk_toolsSecretKey1234567890',
      'ToolBearerToken98765',
      'AnotherSecretPass42',
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0b29scyJ9.c2lnbmF0dXJlLXRvb2xz',
      'ArabicSecretPass99',
    ];
    const facts = [
      `password=${secrets[0]}`,
      `api_key=${secrets[1]}`,
      `Authorization: Bearer ${secrets[2]}`,
      `my password is ${secrets[3]}`,
      `token=${secrets[4]}`,
      `كلمة المرور: ${secrets[5]}`,
    ];

    for (const fact of facts) {
      const result = await handlers.remember({ fact }, CONTEXT_A);
      expect(result).toMatchObject({ ok: true, status: 'remembered' });
      for (const secret of secrets) {
        expect(JSON.stringify(result)).not.toContain(secret);
      }
    }

    const stored = store.rows.get(USER_A)?.summary ?? '';
    expect(stored).toContain('[REDACTED]');
    for (const secret of secrets) {
      expect(stored).not.toContain(secret);
    }
    const exposed = await service.getSummary(USER_A);
    for (const secret of secrets) {
      expect(exposed).not.toContain(secret);
    }
  });

  it('returns clear tool errors for missing or invalid arguments without touching memory', async () => {
    const tooLong = 'x'.repeat(ASSISTANT_MEMORY_ITEM_MAX_LENGTH + 1);
    const invalidCases: Array<{
      tool: 'remember' | 'forget';
      input: unknown;
      code: string;
    }> = [
      { tool: 'remember', input: undefined, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: null, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: {}, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: { fact: '   ' }, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: { fact: 42 }, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: { fact: ['a'] }, code: 'INVALID_ARGUMENT' },
      { tool: 'remember', input: { fact: tooLong }, code: 'ARGUMENT_TOO_LONG' },
      { tool: 'forget', input: {}, code: 'INVALID_ARGUMENT' },
      { tool: 'forget', input: { item: '' }, code: 'INVALID_ARGUMENT' },
      { tool: 'forget', input: { item: tooLong }, code: 'ARGUMENT_TOO_LONG' },
    ];

    for (const { tool, input, code } of invalidCases) {
      const result = await handlers[tool](input, CONTEXT_A);
      expect(result).toMatchObject({
        ok: false,
        tool,
        error: { code },
      });
      expect(JSON.stringify(result)).not.toContain('xxxxxxxxxx');
    }

    const missingContext = await handlers.remember(
      { fact: 'Likes maps' },
      { ...CONTEXT_A, userId: '   ' },
    );
    expect(missingContext).toMatchObject({
      ok: false,
      tool: 'remember',
      error: { code: 'MEMORY_CONTEXT_MISSING' },
    });

    expect(store.findOne).not.toHaveBeenCalled();
    expect(store.query).not.toHaveBeenCalled();
    expect(store.delete).not.toHaveBeenCalled();
    expect(store.lock).not.toHaveBeenCalled();
    expect(store.rows.size).toBe(0);
  });

  it('refuses to grow memory past the summary bound and maps service failures to safe errors', async () => {
    const initialSummary = 'a'.repeat(ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH - 5);
    await service.setSummary(USER_A, initialSummary);
    const queriesBefore = store.query.mock.calls.length;

    const full = await handlers.remember({ fact: '1234567890' }, CONTEXT_A);
    expect(full).toMatchObject({
      ok: false,
      tool: 'remember',
      error: { code: 'MEMORY_FULL' },
    });
    expect(store.query.mock.calls.length).toBe(queriesBefore);
    expect(store.rows.get(USER_A)?.summary).toBe(initialSummary);

    const failingRead = {
      mutateSummary: jest
        .fn()
        .mockRejectedValue(
          new AssistantMemoryReadError('secret-connection-string'),
        ),
    } as unknown as AssistantMemoryToolService;
    const readFailure = await createAssistantMemoryToolHandlers(
      failingRead,
    ).remember({ fact: 'Likes maps' }, CONTEXT_A);
    expect(readFailure).toEqual({
      ok: false,
      tool: 'remember',
      error: {
        code: 'MEMORY_READ_FAILED',
        message: 'Assistant memory could not be read; no memory was changed.',
      },
    });
    expect(JSON.stringify(readFailure)).not.toContain(
      'secret-connection-string',
    );

    const failingWrite = {
      mutateSummary: jest
        .fn()
        .mockRejectedValue(new Error('secret-connection-string')),
    } as unknown as AssistantMemoryToolService;
    const writeFailure = await createAssistantMemoryToolHandlers(
      failingWrite,
    ).remember({ fact: 'Likes maps' }, CONTEXT_A);
    expect(writeFailure).toEqual({
      ok: false,
      tool: 'remember',
      error: {
        code: 'MEMORY_UPDATE_FAILED',
        message:
          'Assistant memory could not be updated; no memory was changed.',
      },
    });
    expect(JSON.stringify(writeFailure)).not.toContain(
      'secret-connection-string',
    );

    const failingForgetWrite = {
      mutateSummary: jest
        .fn()
        .mockRejectedValue(new Error('secret-connection-string')),
    } as unknown as AssistantMemoryToolService;
    const forgetFailure = await createAssistantMemoryToolHandlers(
      failingForgetWrite,
    ).forget({ item: 'Likes maps' }, CONTEXT_A);
    expect(forgetFailure).toEqual({
      ok: false,
      tool: 'forget',
      error: {
        code: 'MEMORY_UPDATE_FAILED',
        message:
          'Assistant memory could not be updated; no memory was changed.',
      },
    });
    expect(JSON.stringify(forgetFailure)).not.toContain(
      'secret-connection-string',
    );
  });
});

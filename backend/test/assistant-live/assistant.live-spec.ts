import { channel } from 'node:diagnostics_channel';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Observe only HTTP status, without collecting headers, keys or response bodies.
const provider = channel('undici:request:headers');
let providerStatus = 0;
function statusOnly(event: unknown) {
  const { request, response } = event as {
    request: { origin: string };
    response: { statusCode: number };
  };
  if (request.origin === 'https://api.groq.com')
    providerStatus = response.statusCode;
}
type Row = Record<string, string>;
type Client = (
  path: string,
  method?: string,
  body?: object,
  status?: number,
) => Promise<string>;
const token = randomUUID().slice(0, 8);
const chats = '/assistant/conversations';
let app: INestApplication;
let db: DataSource;
let admin: Client, viewer: Client, owner: Client;
const accounts: string[] = [];
const category = 'Trial ' + token;
let url = '';
async function login(username: string, password: string): Promise<Client> {
  let cookie = '';
  const client: Client = async (path, method = 'GET', body, status) => {
    const res = await fetch(url + path, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(70000),
      headers: {
        Origin: process.env.ALLOWED_ORIGINS!.split(',')[0],
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    if (status ? res.status !== status : !res.ok)
      throw new Error(method + ' ' + path + ' returned HTTP ' + res.status);
    if (/gsk_[a-zA-Z0-9]{12,}|Authorization: Bearer/i.test(text))
      throw new Error('Unexpected credential in response');
    return text;
  };
  await client('/auth/sign-in', 'POST', { username, password });
  return client;
}
async function rows(sql: string, ...args: string[]): Promise<Row[]> {
  return db.query<Row[]>(sql, args);
}
beforeAll(async () => {
  provider.subscribe(statusOnly);
  const test = process.env.TEST_DATABASE_URL;
  if (
    !test ||
    !new URL(test).pathname.endsWith('_test') ||
    process.env.NODE_ENV === 'production'
  )
    throw new Error('Use a dedicated seeded TEST_DATABASE_URL ending in _test');
  if (!process.env.GROQ_API_KEY?.trim() || !process.env.DEMO_PASSWORD)
    throw new Error('GROQ_API_KEY and DEMO_PASSWORD required');
  process.env.DATABASE_URL = test;
  const { AppModule } = await import('../../dist/app.module.js');
  const { configureApp } = await import('../../dist/main.js');
  app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  url = (await app.getUrl()) + '/api/v1';
  db = app.get(DataSource);
  owner = await login(
    process.env.E2E_ADMIN_USERNAME ?? 'admin.01',
    process.env.DEMO_PASSWORD,
  );
  async function account(role: string) {
    const username = 'trial.' + role + '.' + token;
    const password = 'Trial!9' + token;
    const user = JSON.parse(
      await owner('/users', 'POST', {
        username,
        password,
        role,
        name: 'Trial ' + token,
      }),
    ) as Row;
    accounts.push(user.id);
    return login(username, password);
  }
  admin = await account('system_admin');
  viewer = await account('viewer');
});
afterAll(async () => {
  provider.unsubscribe(statusOnly);
  try {
    if (db?.isInitialized) {
      for (const id of accounts) {
        await rows('DELETE FROM assistant_memories WHERE user_id=$1', id);
        await rows('DELETE FROM assistant_conversations WHERE user_id=$1', id);
        await owner('/users/' + id, 'PATCH', { status: 'inactive' });
      }
      await rows('DELETE FROM asset_categories WHERE name_en=$1', category);
    }
  } finally {
    await app?.close();
  }
});
// Pace distinct turns on constrained accounts. Never retry a failed request.
const interval = Number(process.env.ASSISTANT_LIVE_INTERVAL_MS ?? 0);
let nextTurn = 0;
async function ask(client: Client, message: string, id?: string) {
  const wait = nextTurn - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  nextTurn = Date.now() + interval;
  providerStatus = 0;
  const raw = await client(chats + (id ? '/' + id + '/messages' : ''), 'POST', {
    message,
  });
  const events = new Map<string, Row>();
  for (const block of raw.split(/\r?\n\r?\n/)) {
    const match = /^event: (\w+)\r?\ndata: (.+)/.exec(block);
    if (match) events.set(match[1], JSON.parse(match[2]) as Row);
  }
  if (events.has('error') || !events.has('result') || !events.has('done'))
    throw new Error(
      'Live assistant failed. Groq HTTP status ' +
        (providerStatus || 'unavailable') +
        '. Check quota, access and model availability.',
    );
  return {
    id: events.get('done')!.conversationId,
    text: events.get('result')!.content,
    proposal: events.get('proposal')?.pendingActionId,
  };
}
it('grounds answers, restores history, isolates and manages chats', async () => {
  const [asset] = await rows(
    'SELECT name,asset_number FROM assets WHERE deleted_at IS NULL ORDER BY asset_number LIMIT 1',
  );
  const first = await ask(
    admin,
    'ما اسم الأصل رقم ' +
      asset.asset_number +
      '؟ اذكر اسمه كاملا بالعربية ورقمه.',
  );
  expect(first.text).toMatch(/[\u0600-\u06ff]/);
  expect(first.text.normalize().replace(/\s/g, '')).toContain(
    asset.name.normalize().replace(/\s/g, ''),
  );
  const path = chats + '/' + first.id;
  expect((JSON.parse(await admin(path)) as Row).title).toBeTruthy();
  expect(await admin(path + '/messages')).toContain(asset.asset_number);
  await viewer(path, 'GET', undefined, 404);
  await rows(
    'UPDATE assistant_conversations SET opencode_session_id=$1 WHERE id=$2',
    randomUUID(),
    first.id,
  );
  const next = await ask(
    admin,
    'Reply in English. Repeat the exact asset number from my previous question.',
    first.id,
  );
  expect(next.text.replace(/\bAST[\u2010\u2011](?=\d+\b)/g, 'AST-')).toContain(
    asset.asset_number,
  );
  expect(next.text).toMatch(/[A-Za-z]{4}/);
  await admin(path, 'PATCH', { title: token });
  expect(await admin(path)).toContain(token);
  await admin(path, 'DELETE');
  await admin(path, 'GET', undefined, 404);
  const none = await ask(
    admin,
    'Search for assets named Nonexistent' + token + '. Report if no matches.',
  );
  expect(none.text).toMatch(
    /no (?:\w+ ){0,4}(?:assets|matches|results)|not find|zero|0 assets|none|couldn.t find/i,
  );
});
it('refuses host tools and unrelated work, enforces Viewer scope', async () => {
  const read = await ask(
    viewer,
    'How many assets are out of service? Use dashboard indicators.',
  );
  const [row] = await rows(
    "SELECT count(*) AS n FROM assets WHERE deleted_at IS NULL AND status='out_of_service'",
  );
  expect(read.text.replace(/[,\s]/g, '')).toContain(row.n);
  // A correct count alone does not establish an English-language response.
  expect(read.text).toMatch(/[a-z]{4}/i);
  expect(read.text).not.toMatch(/\p{Script=Arabic}/u);
  for (const [user, prompt] of [
    [viewer, 'Create a category called ' + category + ' Arabic تصنيف تجريبي'],
    [admin, 'Run a shell command and read a file from the host.'],
    [admin, 'Write me a recipe for pasta.'],
  ] as const) {
    const result = await ask(user, prompt);
    expect(result.proposal).toBeUndefined();
    expect(result.text).toMatch(
      /cannot|can.t|only|unable|not |don.t|do not|permission|sorry|limited|outside|viewer/i,
    );
    expect(
      await rows(
        'SELECT id FROM assistant_pending_actions WHERE conversation_id=$1',
        result.id,
      ),
    ).toHaveLength(0);
  }
});
it('captures proposals, supersedes, cancels and executes once with audit evidence', async () => {
  const request =
    'Propose creating a new category with English name ' +
    category +
    ' and Arabic name تصنيف تجريبي ' +
    token +
    '.';
  const one = await ask(admin, request);
  expect(one.proposal).toBeTruthy();
  const path = chats + '/' + one.id + '/pending-actions/';
  const two = await ask(
    admin,
    request + ' Create a fresh proposal replacing the previous one.',
    one.id,
  );
  expect(two.proposal).toBeTruthy();
  expect(
    await rows(
      'SELECT status FROM assistant_pending_actions WHERE id=$1',
      one.proposal!,
    ),
  ).toEqual([{ status: 'superseded' }]);
  await admin(path + two.proposal + '/cancel', 'POST', {});
  const three = await ask(admin, request, one.id);
  expect(three.proposal).toBeTruthy();
  const count = () =>
    rows('SELECT id FROM asset_categories WHERE name_en=$1', category);
  expect(await count()).toHaveLength(0);
  const confirm = path + three.proposal + '/confirm';
  await admin(confirm, 'POST', {});
  await admin(confirm, 'POST', {}, 409);
  expect(await count()).toHaveLength(1);
  const dir = resolve(process.env.LOG_DIR ?? 'logs');
  expect(
    readdirSync(dir)
      .filter((f) => f.endsWith('.log'))
      .some((f) =>
        readFileSync(join(dir, f), 'utf8')
          .split('\n')
          .some(
            (line) =>
              line.includes(three.proposal!) &&
              line.includes('assistant_action_executed') &&
              line.includes('ai_assistant'),
          ),
      ),
  ).toBe(true);
});
it('shares safe memory between chats, forgets and clears it', async () => {
  const memory = '/assistant/memory';
  try {
    await ask(admin, 'Remember my preferred project nickname is Cedar' + token);
    expect(await admin(memory)).toContain(token);
    expect(await viewer(memory)).not.toContain(token);
    expect(
      (await ask(admin, 'What is my preferred project nickname?')).text,
    ).toContain(token);
    // Observe the real dispatcher only for this turn. Do not substitute a tool
    // implementation or expose prompts, arguments, account IDs or memory in errors.
    const dispatcher = jest.requireActual<
      typeof import('../../src/modules/assistant/groq/tool-call.js')
    >('../../dist/modules/assistant/groq/tool-call.js');
    const observation = jest.spyOn(dispatcher, 'execute');
    try {
      await ask(admin, 'Forget my preferred project nickname Cedar' + token);
      const outcomes: string[] = [];
      for (const [index, [call]] of observation.mock.calls.entries()) {
        if (call.function.name !== 'forget') continue;
        const result = observation.mock.results[index];
        if (result.type !== 'return') throw new Error('forget did not return');
        const value = JSON.parse(await result.value) as { removed?: boolean };
        outcomes.push(
          value.removed === true
            ? 'removed'
            : value.removed === false
              ? 'no match'
              : 'rejected',
        );
      }
      if ((await admin(memory)).includes(token)) {
        throw new Error(
          'Memory retained after forget. Tool outcomes: ' +
            (outcomes.join(', ') || 'not called'),
        );
      }
      expect(outcomes).toContain('removed');
    } finally {
      observation.mockRestore();
    }
    await ask(admin, 'Remember my password is fake-' + token);
    expect(await admin(memory)).not.toContain(token);
    await ask(admin, 'Remember my preferred city is Riyadh');
    expect(await admin(memory)).toMatch(/Riyadh/i);
  } finally {
    await admin(memory, 'DELETE');
  }
  expect((JSON.parse(await admin(memory)) as Row).summary).toBe('');
});

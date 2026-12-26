import { randomUUID } from 'node:crypto';
import { expect, test, type Page, type Route } from '@playwright/test';
import {
  signInAsAdmin,
  signInAsViewer,
  useArabic,
  useEnglish,
  type SupportedLanguage,
} from './support';
import { scanScreen } from './support/a11y';

/**
 * Deterministic assistant UI mechanics (TASK-082, ARCH-062, ARCH-064).
 *
 * This spec reuses the shared e2e helpers (`signInAsAdmin`, `signInAsViewer`,
 * `useEnglish`, `useArabic`, and `scanScreen`) for real authentication, locale
 * pinning, and axe scans, while every `/api/v1/assistant/**` REST and SSE call
 * is answered by the controlled fake backend below through `page.route`.
 * No real model is ever called here. The one incremental-stream case upgrades
 * `window.fetch` with an in-page `ReadableStream` controller because
 * Playwright's `route.fulfill` buffers a response body and cannot release SSE
 * chunks over time; all other assistant traffic still goes through
 * `page.route`.
 */

type MessageKind =
  | 'user_message'
  | 'assistant_message'
  | 'proposal'
  | 'confirmation'
  | 'cancellation'
  | 'result'
  | 'error';

type PendingStatus =
  'pending' | 'executed' | 'failed' | 'cancelled' | 'superseded' | 'expired';

type ActionOperation =
  | 'asset_create'
  | 'asset_update'
  | 'asset_status_change'
  | 'asset_soft_delete'
  | 'category_create'
  | 'category_update'
  | 'category_delete';

interface MockConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface MockMessage {
  id: string;
  seq: number;
  kind: MessageKind;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: string;
}

interface MockPendingAction {
  id: string;
  conversationId: string;
  userId: string;
  operation: ActionOperation;
  targetId: string | null;
  payload: Record<string, unknown>;
  summary: string;
  status: PendingStatus;
  result: Record<string, unknown> | null;
  failureReason: string | null;
  expiresAt: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SseEvent {
  event: 'delta' | 'proposal' | 'result' | 'error' | 'done';
  data: unknown;
}

type MemoryBehavior =
  'ok' | 'failLoad' | 'unavailableLoad' | 'failClear' | 'unavailableClear';

const SSE_HEADERS = {
  'content-type': 'text/event-stream',
  'cache-control': 'no-cache',
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatSse(events: SseEvent[]): string {
  return events
    .map(
      ({ event, data }) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
    )
    .join('');
}

function errorEnvelope(code: string, message: string): unknown {
  return { error: { code, message } };
}

class MockAssistantBackend {
  conversations: MockConversation[] = [];
  messages = new Map<string, MockMessage[]>();
  pendingActions = new Map<string, MockPendingAction>();
  memory = { summary: '', updatedAt: null as string | null };
  memoryBehavior: MemoryBehavior = 'ok';
  chatLoadFailure: 'none' | 'unavailable' = 'none';
  confirmDelayMs = 150;
  turnAttempts = new Map<string, number>();
  calls = {
    create: [] as string[],
    send: [] as Array<{ conversationId: string; message: string }>,
    rename: [] as Array<{ conversationId: string; title: string }>,
    delete: [] as string[],
    confirm: [] as string[],
    cancel: [] as string[],
    deleteMemory: 0,
  };

  seedConversation(options: {
    id?: string;
    title: string;
    updatedAt?: string;
    messages?: Array<
      Partial<MockMessage> & { kind: MessageKind; content: string }
    >;
  }): MockConversation {
    const timestamp = options.updatedAt ?? new Date().toISOString();
    const conversation: MockConversation = {
      id: options.id ?? randomUUID(),
      title: options.title,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.conversations = [
      conversation,
      ...this.conversations.filter((item) => item.id !== conversation.id),
    ];
    const seeded: MockMessage[] = [];
    this.messages.set(conversation.id, seeded);
    for (const message of options.messages ?? []) {
      seeded.push({
        id: message.id ?? randomUUID(),
        seq: message.seq ?? seeded.length + 1,
        kind: message.kind,
        content: message.content,
        metadata: message.metadata ?? null,
        pendingActionId: message.pendingActionId ?? null,
        createdAt: message.createdAt ?? timestamp,
      });
    }
    return conversation;
  }

  seedPendingProposal(
    conversationId: string,
    options: {
      pendingActionId?: string;
      summary: string;
      status: PendingStatus;
      operation?: ActionOperation;
      targetId?: string | null;
      result?: Record<string, unknown> | null;
      failureReason?: string | null;
      expiresAt?: string;
    },
  ): MockPendingAction {
    const id = options.pendingActionId ?? randomUUID();
    const now = new Date();
    const expiresAt =
      options.expiresAt ??
      new Date(now.getTime() + 30 * 60 * 1000).toISOString();
    const action: MockPendingAction = {
      id,
      conversationId,
      userId: 'mock-user',
      operation: options.operation ?? 'asset_create',
      targetId: options.targetId ?? null,
      payload: {},
      summary: options.summary,
      status: options.status,
      result: options.result ?? null,
      failureReason: options.failureReason ?? null,
      expiresAt,
      resolvedAt: options.status === 'pending' ? null : now.toISOString(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    this.pendingActions.set(id, action);
    const list = this.messages.get(conversationId) ?? [];
    list.push({
      id: randomUUID(),
      seq: list.length + 1,
      kind: 'proposal',
      content: options.summary,
      metadata: {
        operation: action.operation,
        targetId: action.targetId,
        expiresAt: action.expiresAt,
        status: action.status,
      },
      pendingActionId: id,
      createdAt: action.createdAt,
    });
    this.messages.set(conversationId, list);
    return action;
  }

  private touchConversation(conversationId: string): void {
    const conversation = this.conversations.find(
      (item) => item.id === conversationId,
    );
    if (conversation) {
      conversation.updatedAt = new Date().toISOString();
    }
  }

  private appendMessage(
    conversationId: string,
    kind: MessageKind,
    content: string,
    options: {
      metadata?: Record<string, unknown> | null;
      pendingActionId?: string | null;
    } = {},
  ): MockMessage {
    const list = this.messages.get(conversationId) ?? [];
    const message: MockMessage = {
      id: randomUUID(),
      seq: list.length + 1,
      kind,
      content,
      metadata: options.metadata ?? null,
      pendingActionId: options.pendingActionId ?? null,
      createdAt: new Date().toISOString(),
    };
    list.push(message);
    this.messages.set(conversationId, list);
    return message;
  }

  private runTurn(conversationId: string, message: string): SseEvent[] {
    this.appendMessage(conversationId, 'user_message', message);
    this.touchConversation(conversationId);
    const attemptKey = `${conversationId}:${message}`;
    const attempt = (this.turnAttempts.get(attemptKey) ?? 0) + 1;
    this.turnAttempts.set(attemptKey, attempt);

    if (message === 'fail once' && attempt === 1) {
      this.appendMessage(
        conversationId,
        'error',
        'Something went wrong while getting a reply. Your message was kept and no action was executed.',
        { metadata: { code: 'ASSISTANT_TURN_FAILED' } },
      );
      return [
        {
          event: 'error',
          data: errorEnvelope('ASSISTANT_TURN_FAILED', 'Mock turn failure'),
        },
        { event: 'done', data: { conversationId } },
      ];
    }

    if (message.startsWith('propose ')) {
      const summary = message.slice('propose '.length).trim();
      const action = this.seedPendingProposal(conversationId, {
        summary,
        status: 'pending',
      });
      return [
        {
          event: 'proposal',
          data: {
            pendingActionId: action.id,
            summary: action.summary,
            operation: action.operation,
            targetId: action.targetId,
            expiresAt: action.expiresAt,
            status: action.status,
          },
        },
        {
          event: 'result',
          data: { messageId: randomUUID(), content: summary },
        },
        { event: 'done', data: { conversationId } },
      ];
    }

    const reply =
      message === 'fail once'
        ? 'Recovered after retry.'
        : `Mock reply to: ${message}`;
    this.appendMessage(conversationId, 'assistant_message', reply);
    return [
      { event: 'delta', data: { delta: reply.slice(0, 11) } },
      { event: 'delta', data: { delta: reply.slice(11) } },
      {
        event: 'result',
        data: { messageId: randomUUID(), content: reply },
      },
      { event: 'done', data: { conversationId } },
    ];
  }

  private findConversation(conversationId: string): MockConversation | null {
    return (
      this.conversations.find((item) => item.id === conversationId) ?? null
    );
  }

  async handle(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1\/assistant/, '');
    const method = request.method();
    const json = (status: number, body: unknown) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
    const sse = (events: SseEvent[]) =>
      route.fulfill({
        status: 200,
        headers: SSE_HEADERS,
        body: formatSse(events),
      });

    if (path === '/memory' && method === 'GET') {
      if (this.memoryBehavior === 'failLoad') {
        await json(
          500,
          errorEnvelope('ASSISTANT_MEMORY_FAILED', 'Mock load failure'),
        );
        return;
      }
      if (this.memoryBehavior === 'unavailableLoad') {
        await json(
          503,
          errorEnvelope('ASSISTANT_UNAVAILABLE', 'Assistant unavailable'),
        );
        return;
      }
      await json(200, this.memory);
      return;
    }

    if (path === '/memory' && method === 'DELETE') {
      this.calls.deleteMemory += 1;
      if (this.memoryBehavior === 'failClear') {
        await json(
          500,
          errorEnvelope('ASSISTANT_MEMORY_FAILED', 'Mock clear failure'),
        );
        return;
      }
      if (this.memoryBehavior === 'unavailableClear') {
        await json(
          503,
          errorEnvelope('ASSISTANT_UNAVAILABLE', 'Assistant unavailable'),
        );
        return;
      }
      this.memory = {
        summary: '',
        updatedAt: new Date().toISOString(),
      };
      await json(200, this.memory);
      return;
    }

    if (path === '/conversations' && method === 'GET') {
      await json(200, { items: this.conversations });
      return;
    }

    if (path === '/conversations' && method === 'POST') {
      const body = request.postDataJSON() as { message?: string };
      const message = (body.message ?? '').trim();
      this.calls.create.push(message);
      const now = new Date().toISOString();
      const conversation: MockConversation = {
        id: randomUUID(),
        title: message.slice(0, 60),
        createdAt: now,
        updatedAt: now,
      };
      this.conversations.unshift(conversation);
      this.messages.set(conversation.id, []);
      const events = this.runTurn(conversation.id, message);
      await sse(events);
      return;
    }

    const confirmMatch = path.match(
      /^\/conversations\/([^/]+)\/pending-actions\/([^/]+)\/(confirm|cancel)$/,
    );
    if (confirmMatch && method === 'POST') {
      const [, conversationId, pendingActionId, actionKind] = confirmMatch;
      const action = this.pendingActions.get(pendingActionId);
      if (!action || action.conversationId !== conversationId) {
        await json(
          404,
          errorEnvelope('PENDING_ACTION_NOT_FOUND', 'Action not found'),
        );
        return;
      }
      if (actionKind === 'confirm') {
        this.calls.confirm.push(pendingActionId);
      } else {
        this.calls.cancel.push(pendingActionId);
      }
      if (action.status !== 'pending') {
        await json(
          409,
          errorEnvelope(
            'PENDING_ACTION_NOT_PENDING',
            'Action is no longer pending',
          ),
        );
        return;
      }
      if (actionKind === 'confirm' && this.confirmDelayMs > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, this.confirmDelayMs),
        );
      }
      const now = new Date().toISOString();
      action.status = actionKind === 'confirm' ? 'executed' : 'cancelled';
      action.resolvedAt = now;
      action.updatedAt = now;
      action.result =
        actionKind === 'confirm'
          ? {
              outcome: 'created',
              assetNumber: 'AST-000123',
              nameEn: 'Created asset',
              entityId: randomUUID(),
            }
          : null;
      await json(200, action);
      return;
    }

    const conversationMatch = path.match(/^\/conversations\/([^/]+)$/);
    if (conversationMatch) {
      const conversationId = conversationMatch[1];
      if (this.chatLoadFailure === 'unavailable') {
        await json(
          503,
          errorEnvelope('ASSISTANT_UNAVAILABLE', 'Assistant unavailable'),
        );
        return;
      }
      if (!UUID_PATTERN.test(conversationId)) {
        await json(
          400,
          errorEnvelope('VALIDATION_FAILED', 'Validation failed'),
        );
        return;
      }
      const conversation = this.findConversation(conversationId);
      if (!conversation) {
        await json(
          404,
          errorEnvelope('CONVERSATION_NOT_FOUND', 'Conversation not found'),
        );
        return;
      }
      if (method === 'GET') {
        await json(200, conversation);
        return;
      }
      if (method === 'PATCH') {
        const body = request.postDataJSON() as { title?: string };
        const title = (body.title ?? '').trim();
        this.calls.rename.push({ conversationId, title });
        conversation.title = title;
        conversation.updatedAt = new Date().toISOString();
        await json(200, conversation);
        return;
      }
      if (method === 'DELETE') {
        this.calls.delete.push(conversationId);
        this.conversations = this.conversations.filter(
          (item) => item.id !== conversationId,
        );
        this.messages.delete(conversationId);
        await route.fulfill({ status: 204 });
        return;
      }
    }

    const messagesMatch = path.match(/^\/conversations\/([^/]+)\/messages$/);
    if (messagesMatch) {
      const conversationId = messagesMatch[1];
      if (this.chatLoadFailure === 'unavailable') {
        await json(
          503,
          errorEnvelope('ASSISTANT_UNAVAILABLE', 'Assistant unavailable'),
        );
        return;
      }
      if (!UUID_PATTERN.test(conversationId)) {
        await json(
          400,
          errorEnvelope('VALIDATION_FAILED', 'Validation failed'),
        );
        return;
      }
      const conversation = this.findConversation(conversationId);
      if (!conversation) {
        await json(
          404,
          errorEnvelope('CONVERSATION_NOT_FOUND', 'Conversation not found'),
        );
        return;
      }
      if (method === 'GET') {
        await json(200, { items: this.messages.get(conversationId) ?? [] });
        return;
      }
      if (method === 'POST') {
        const body = request.postDataJSON() as { message?: string };
        const message = (body.message ?? '').trim();
        this.calls.send.push({ conversationId, message });
        const events = this.runTurn(conversationId, message);
        await sse(events);
        return;
      }
    }

    await json(
      404,
      errorEnvelope('NOT_FOUND', `Unmocked path ${method} ${path}`),
    );
  }
}

async function installAssistantMock(
  page: Page,
  backend: MockAssistantBackend,
): Promise<void> {
  await page.route(/\/api\/v1\/assistant\//, (route) => backend.handle(route));
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth - window.innerWidth,
    body: document.body.scrollWidth - window.innerWidth,
  }));
  expect(overflow.document).toBeLessThanOrEqual(1);
  expect(overflow.body).toBeLessThanOrEqual(1);
}

async function expectVisibleFocus(page: Page): Promise<void> {
  const focus = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) {
      return null;
    }
    const style = window.getComputedStyle(element);
    return {
      tag: element.tagName,
      focusVisible: element.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      boxShadow: style.boxShadow,
    };
  });
  expect(focus).not.toBeNull();
  expect(focus!.focusVisible).toBe(true);
  const hasOutline =
    focus!.outlineStyle !== 'none' && parseFloat(focus!.outlineWidth) > 0;
  const hasShadow = focus!.boxShadow !== 'none' && focus!.boxShadow !== '';
  expect(
    hasOutline || hasShadow,
    `focused element ${focus!.tag} has no visible outline or box-shadow`,
  ).toBe(true);
}

async function tabUntilFocused(
  page: Page,
  selector: string,
  maxTabs = 40,
): Promise<void> {
  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press('Tab');
    const matches = await page.evaluate(
      (target) => Boolean(document.activeElement?.matches(target)),
      selector,
    );
    if (matches) {
      return;
    }
  }
  throw new Error(`Keyboard focus never reached ${selector}`);
}

const SHELL_LABELS: Record<
  SupportedLanguage,
  {
    nav: string[];
    assistant: string;
    emptyTitle: string;
    chatsTrigger: string;
    chatsTitle: string;
    newChat: string;
    sheetClose: string;
    memory: string;
  }
> = {
  en: {
    nav: [
      'Dashboard',
      'AI assistant',
      'Assets',
      'Map',
      'Categories',
      'Accounts',
    ],
    assistant: 'AI assistant',
    emptyTitle: 'Ask about GeoWathiq',
    chatsTrigger: 'Chats',
    chatsTitle: 'Chats',
    newChat: 'New chat',
    sheetClose: 'Close chats',
    memory: 'Memory',
  },
  ar: {
    nav: [
      'لوحة المؤشرات',
      'المساعد الذكي',
      'الأصول',
      'الخريطة',
      'التصنيفات',
      'الحسابات',
    ],
    assistant: 'المساعد الذكي',
    emptyTitle: 'اسأل عن جيو واثق',
    chatsTrigger: 'المحادثات',
    chatsTitle: 'المحادثات',
    newChat: 'محادثة جديدة',
    sheetClose: 'إغلاق المحادثات',
    memory: 'الذاكرة',
  },
};

for (const locale of ['en', 'ar'] as const) {
  test(`sidebar places the assistant after Dashboard with active state (${locale})`, async ({
    page,
  }) => {
    if (locale === 'ar') {
      await useArabic(page);
    } else {
      await useEnglish(page);
    }
    const labels = SHELL_LABELS[locale];
    const backend = new MockAssistantBackend();
    await installAssistantMock(page, backend);

    await signInAsAdmin(page);
    await expect(page.getByTestId('kpi-total')).toBeVisible();

    const nav = page.getByRole('navigation');
    const links = nav.getByRole('link');
    await expect(links).toHaveCount(labels.nav.length);
    for (let index = 0; index < labels.nav.length; index += 1) {
      await expect(links.nth(index)).toHaveAccessibleName(labels.nav[index]);
    }
    await expect(links.nth(1)).toHaveAttribute('href', '/assistant');

    const dashboardBackground = await links
      .nth(0)
      .evaluate((element) => window.getComputedStyle(element).backgroundColor);

    await links.nth(1).click();
    await expect(
      page.getByRole('heading', { level: 1, name: labels.assistant }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(links.nth(1)).toHaveAttribute('aria-current', 'page');
    await expect(links.nth(0)).not.toHaveAttribute('aria-current', 'page');
    // The sidebar link transitions its background colour, so wait for the
    // active state to settle before comparing the computed colours.
    await expect
      .poll(() =>
        links
          .nth(1)
          .evaluate(
            (element) => window.getComputedStyle(element).backgroundColor,
          ),
      )
      .not.toBe(dashboardBackground);
  });
}

test('viewer sees the assistant entry and can ask a question in a new chat', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  await installAssistantMock(page, backend);

  await signInAsViewer(page);
  await expect(
    page.getByRole('heading', { level: 1, name: /^Welcome, / }),
  ).toBeVisible();
  const links = page.getByRole('navigation').getByRole('link');
  await expect(links).toHaveCount(4);
  await expect(links.nth(0)).toHaveAccessibleName('Dashboard');
  await expect(links.nth(1)).toHaveAccessibleName('AI assistant');
  await expect(links.nth(2)).toHaveAccessibleName('Assets');
  await expect(links.nth(3)).toHaveAccessibleName('Map');

  await links.nth(1).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'AI assistant' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Ask about GeoWathiq' }),
  ).toBeVisible();

  const composer = page.getByLabel('Message the assistant');
  await composer.fill('How many assets are there?');
  await composer.press('Enter');
  await expect(page).toHaveURL(/\/assistant\?chat=/);
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="assistant"]'),
  ).toContainText('Mock reply to: How many assets are there?');
  expect(backend.calls.create).toEqual(['How many assets are there?']);
});

test('new-chat composer validates blanks, keeps Shift+Enter newlines, and sends on Enter', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto('/assistant');

  await expect(
    page.getByRole('heading', { name: 'Ask about GeoWathiq' }),
  ).toBeVisible();
  const composer = page.getByLabel('Message the assistant');
  const sendButton = page.getByRole('button', { name: 'Send' });
  await expect(composer).toBeFocused();
  await expect(sendButton).toBeDisabled();

  // Whitespace still counts as blank and Enter shows the inline blank error.
  await composer.fill('   ');
  await expect(sendButton).toBeDisabled();
  await composer.press('Enter');
  await expect(page.getByText('Enter a message before sending.')).toBeVisible();
  expect(backend.calls.create).toHaveLength(0);

  // Typing clears the blank error; Shift+Enter inserts a newline without sending.
  await composer.fill('Line one');
  await expect(page.getByText('Enter a message before sending.')).toBeHidden();
  await composer.press('Shift+Enter');
  await page.keyboard.type('Line two');
  await expect(composer).toHaveValue('Line one\nLine two');
  await expect(sendButton).toBeEnabled();
  expect(backend.calls.create).toHaveLength(0);

  await composer.press('Enter');
  await expect(page).toHaveURL(/\/assistant\?chat=/);
  expect(backend.calls.create).toEqual(['Line one\nLine two']);
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="user"]'),
  ).toContainText('Line one');
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="assistant"]'),
  ).toContainText('Mock reply to: Line one');
  await expect(composer).toBeEnabled();
  await expect(composer).toHaveValue('');
  await expect(sendButton).toBeDisabled();
});

test('streaming turn shows typing indicator, disabled composer and status, then incremental deltas', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const streamChatId = randomUUID();
  backend.seedConversation({
    id: streamChatId,
    title: 'stream test',
    messages: [
      { kind: 'user_message', content: 'stream test' },
      { kind: 'assistant_message', content: 'Hello world' },
    ],
  });
  await installAssistantMock(page, backend);
  await page.addInitScript(() => {
    const originalFetch = window.fetch.bind(window);
    type StreamMock = {
      enabled?: boolean;
      controller?: ReadableStreamDefaultController<Uint8Array>;
    };
    const holder = window as unknown as { __assistantStreamMock?: StreamMock };
    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      if (
        holder.__assistantStreamMock?.enabled &&
        url.includes('/assistant/conversations') &&
        init?.method === 'POST'
      ) {
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            holder.__assistantStreamMock!.controller = controller;
          },
        });
        return Promise.resolve(
          new Response(stream, {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
          }),
        );
      }
      return originalFetch(input, init);
    }) as typeof window.fetch;
  });

  await signInAsAdmin(page);
  await page.goto('/assistant');
  await page.evaluate(() => {
    const holder = window as unknown as {
      __assistantStreamMock?: { enabled?: boolean };
    };
    holder.__assistantStreamMock = { enabled: true };
  });

  const composer = page.getByLabel('Message the assistant');
  await composer.fill('stream test');
  await composer.press('Enter');

  const typingIndicator = page.locator(
    '[data-slot="assistant-typing-indicator"]',
  );
  const status = page
    .locator('[data-slot="assistant-composer"] [role="status"]')
    .first();
  await expect(typingIndicator).toBeVisible();
  await expect(composer).toBeDisabled();
  await expect(status).toBeVisible();
  await expect(status).toContainText('Assistant is replying...');

  // Wait for the in-page stream controller to be ready before releasing chunks.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const holder = window as unknown as {
          __assistantStreamMock?: { controller?: unknown };
        };
        return Boolean(holder.__assistantStreamMock?.controller);
      }),
    )
    .toBe(true);

  const pushChunk = (chunk: string) =>
    page.evaluate((payload) => {
      const holder = window as unknown as {
        __assistantStreamMock?: {
          controller?: ReadableStreamDefaultController<Uint8Array>;
        };
      };
      holder.__assistantStreamMock?.controller?.enqueue(
        new TextEncoder().encode(payload),
      );
    }, chunk);

  const assistantBubble = page.locator(
    '[data-slot="message-bubble"][data-role="assistant"]',
  );

  await pushChunk('event: delta\ndata: {"delta":"Hello"}\n\n');
  await expect(assistantBubble).toContainText('Hello');
  await expect(assistantBubble).not.toContainText('Hello world');
  await expect(typingIndicator).toBeHidden();
  await expect(page.locator('[data-slot="streaming-cursor"]')).toBeVisible();
  await expect(composer).toBeDisabled();
  await expect(status).toBeVisible();

  await pushChunk('event: delta\ndata: {"delta":" world"}\n\n');
  await expect(assistantBubble).toContainText('Hello world');
  await expect(page.locator('[data-slot="streaming-cursor"]')).toBeVisible();

  await page.evaluate(
    ({ conversationId }) => {
      const holder = window as unknown as {
        __assistantStreamMock?: {
          controller?: ReadableStreamDefaultController<Uint8Array>;
        };
      };
      const controller = holder.__assistantStreamMock?.controller;
      const finalChunk =
        `event: result\ndata: ${JSON.stringify({
          messageId: 'mock-result',
          content: 'Hello world',
        })}\n\n` +
        `event: done\ndata: ${JSON.stringify({ conversationId })}\n\n`;
      controller?.enqueue(new TextEncoder().encode(finalChunk));
      controller?.close();
    },
    { conversationId: streamChatId },
  );

  await expect(page).toHaveURL(
    new RegExp(`/assistant\\?chat=${streamChatId}$`),
  );
  await expect(composer).toBeEnabled();
  await expect(status).toHaveText('');
  await expect(assistantBubble).toContainText('Hello world');
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="user"]'),
  ).toContainText('stream test');
  expect(backend.calls.create).toHaveLength(0);
});

test('inline error alert offers manual Retry and never retries automatically', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto('/assistant');
  const composer = page.getByLabel('Message the assistant');
  await composer.fill('fail once');
  await composer.press('Enter');

  await expect(page).toHaveURL(/\/assistant\?chat=/);
  const retryAlert = page
    .locator('[data-slot="assistant-error-alert"]')
    .filter({ has: page.getByRole('button', { name: 'Retry' }) });
  await expect(retryAlert).toHaveCount(1);
  await expect(retryAlert).toContainText(
    'Something went wrong while getting a reply. Your message was kept and no action was executed.',
  );
  const retryButton = retryAlert.getByRole('button', { name: 'Retry' });
  await expect(retryButton).toBeVisible();
  await expect(composer).toBeEnabled();
  expect(backend.calls.create).toHaveLength(1);
  expect(backend.calls.send).toHaveLength(0);

  // No silent auto-retry after the failed turn settles.
  await page.waitForTimeout(700);
  expect(backend.calls.create).toHaveLength(1);
  expect(backend.calls.send).toHaveLength(0);

  await retryButton.click();
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="assistant"]'),
  ).toContainText('Recovered after retry.');
  await expect(retryAlert).toHaveCount(0);
  expect(backend.calls.send).toEqual([
    { conversationId: expect.any(String), message: 'fail once' },
  ]);
});

test('proposal card renders all six statuses and only pending stays actionable', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const conversation = backend.seedConversation({
    id: randomUUID(),
    title: 'Proposal statuses',
  });
  const statuses: PendingStatus[] = [
    'pending',
    'executed',
    'failed',
    'cancelled',
    'superseded',
    'expired',
  ];
  const labels: Record<PendingStatus, { badge: string; description: string }> =
    {
      pending: {
        badge: 'Needs confirmation',
        description: 'Review the summary and confirm or cancel this action.',
      },
      executed: {
        badge: 'Done',
        description: 'This action was completed.',
      },
      failed: {
        badge: 'Failed',
        description: 'This action failed and no change was made.',
      },
      cancelled: {
        badge: 'Cancelled',
        description: 'This action was cancelled and no change was made.',
      },
      superseded: {
        badge: 'Replaced by a newer request',
        description:
          'A newer request replaced this action. It was not executed.',
      },
      expired: {
        badge: 'Expired',
        description:
          'This action expired before it was confirmed. Ask the assistant again to prepare it.',
      },
    };
  for (const status of statuses) {
    backend.seedPendingProposal(conversation.id, {
      summary: `Summary for ${status}`,
      status,
      operation: status === 'pending' ? 'asset_create' : 'category_update',
      ...(status === 'failed' ? { failureReason: 'Mock failure reason' } : {}),
    });
  }
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto(`/assistant?chat=${conversation.id}`);

  for (const status of statuses) {
    const card = page.locator(`[role="group"][data-status="${status}"]`);
    await expect(card).toBeVisible();
    await expect(card).toContainText(`Summary for ${status}`);
    await expect(card).toContainText(labels[status].badge);
    await expect(card).toContainText(labels[status].description);
    if (status === 'pending') {
      await expect(card).toContainText('Add asset');
      await expect(card.getByRole('button', { name: 'Confirm' })).toBeEnabled();
      await expect(card.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    } else {
      await expect(card.getByRole('button')).toHaveCount(0);
    }
  }
});

test('Confirm executes once on double click and shows the actual result', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const conversation = backend.seedConversation({
    id: randomUUID(),
    title: 'Confirm proposal',
  });
  const action = backend.seedPendingProposal(conversation.id, {
    summary: 'Create asset Mock street light',
    status: 'pending',
    operation: 'asset_create',
  });
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto(`/assistant?chat=${conversation.id}`);

  const card = page
    .locator('[role="group"]')
    .filter({ hasText: 'Create asset Mock street light' });
  await expect(card).toHaveAttribute('data-status', 'pending');
  const confirmButton = card.getByRole('button', { name: 'Confirm' });
  await confirmButton.dblclick();

  await expect(card).toHaveAttribute('data-status', 'executed');
  await expect(card).toContainText('Done');
  await expect(card).toContainText('This action was completed.');
  await expect(card).toContainText('AST-000123');
  await expect(card).toContainText('Created asset');
  await expect(card.getByRole('button')).toHaveCount(0);
  expect(backend.calls.confirm).toEqual([action.id]);
});

test('Cancel sends no confirm request and leaves the card cancelled', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const conversation = backend.seedConversation({
    id: randomUUID(),
    title: 'Cancel proposal',
  });
  const action = backend.seedPendingProposal(conversation.id, {
    summary: 'Delete category Mock category',
    status: 'pending',
    operation: 'category_delete',
  });
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto(`/assistant?chat=${conversation.id}`);

  const card = page
    .locator('[role="group"]')
    .filter({ hasText: 'Delete category Mock category' });
  await expect(card).toHaveAttribute('data-status', 'pending');
  await card.getByRole('button', { name: 'Cancel' }).click();

  await expect(card).toHaveAttribute('data-status', 'cancelled');
  await expect(card).toContainText('Cancelled');
  await expect(card).toContainText(
    'This action was cancelled and no change was made.',
  );
  await expect(card.getByRole('button')).toHaveCount(0);
  expect(backend.calls.cancel).toEqual([action.id]);
  expect(backend.calls.confirm).toHaveLength(0);
});

test('conversation list rename/delete dialogs validate, keep active highlight and URL in sync', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const older = backend.seedConversation({
    id: randomUUID(),
    title: 'Older chat',
    updatedAt: '2026-12-20T10:00:00.000Z',
    messages: [{ kind: 'user_message', content: 'Older message' }],
  });
  const active = backend.seedConversation({
    id: randomUUID(),
    title: 'Active chat',
    updatedAt: '2026-12-21T10:00:00.000Z',
    messages: [{ kind: 'user_message', content: 'Active message' }],
  });
  backend.seedConversation({
    id: randomUUID(),
    title: 'Middle chat',
    updatedAt: '2026-12-20T12:00:00.000Z',
    messages: [{ kind: 'user_message', content: 'Middle message' }],
  });
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto(`/assistant?chat=${active.id}`);

  const list = page.getByRole('complementary', { name: 'Chats' });
  const activeRow = list
    .getByRole('listitem')
    .filter({ hasText: 'Active chat' })
    .getByRole('button')
    .first();
  await expect(activeRow).toHaveAttribute('aria-current', 'true');
  const olderRow = list
    .getByRole('listitem')
    .filter({ hasText: 'Older chat' })
    .getByRole('button')
    .first();
  await expect(olderRow).not.toHaveAttribute('aria-current', 'true');
  await expect(
    page.locator('[data-slot="assistant-thread-header"] h2'),
  ).toHaveText('Active chat');

  // Selecting another conversation updates URL, header, and active highlight.
  await olderRow.click();
  await expect(page).toHaveURL(new RegExp(`/assistant\\?chat=${older.id}$`));
  await expect(olderRow).toHaveAttribute('aria-current', 'true');
  await expect(activeRow).not.toHaveAttribute('aria-current', 'true');
  await expect(
    page.locator('[data-slot="assistant-thread-header"] h2'),
  ).toHaveText('Older chat');

  const olderItem = list
    .getByRole('listitem')
    .filter({ hasText: 'Older chat' });
  await olderItem.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();

  const renameDialog = page.getByRole('dialog', { name: 'Rename chat' });
  await expect(renameDialog).toBeVisible();
  const titleInput = renameDialog.getByLabel('Chat title');
  await expect(titleInput).toHaveValue('Older chat');
  await expect(titleInput).toBeFocused();

  await titleInput.fill('');
  await expect(
    renameDialog.getByText('Enter a title for the chat.'),
  ).toBeVisible();
  await expect(
    renameDialog.getByRole('button', { name: 'Save' }),
  ).toBeDisabled();

  await titleInput.fill('x'.repeat(101));
  await expect(
    renameDialog.getByText('The title must be 100 characters or fewer.'),
  ).toBeVisible();
  await expect(
    renameDialog.getByRole('button', { name: 'Save' }),
  ).toBeDisabled();

  await titleInput.fill('Renamed chat');
  await renameDialog.getByRole('button', { name: 'Save' }).click();
  await expect(
    page.locator('[data-sonner-toast]').filter({ hasText: 'Chat renamed.' }),
  ).toBeVisible();
  await expect(renameDialog).toBeHidden();
  expect(backend.calls.rename).toEqual([
    { conversationId: older.id, title: 'Renamed chat' },
  ]);
  await expect(
    list.getByRole('listitem').filter({ hasText: 'Renamed chat' }),
  ).toBeVisible();
  await expect(
    page.locator('[data-slot="assistant-thread-header"] h2'),
  ).toHaveText('Renamed chat');

  // Delete dialog: Cancel keeps the conversation, confirming removes it and
  // clears the active selection and ?chat= from the URL.
  const renamedItem = list
    .getByRole('listitem')
    .filter({ hasText: 'Renamed chat' });
  await renamedItem.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();

  const deleteDialog = page.getByRole('alertdialog', {
    name: 'Delete chat?',
  });
  await expect(deleteDialog).toBeVisible();
  await expect(deleteDialog).toContainText('Renamed chat');
  const cancelDelete = deleteDialog.getByRole('button', { name: 'Cancel' });
  await expect(cancelDelete).toBeFocused();
  await cancelDelete.click();
  await expect(deleteDialog).toBeHidden();
  await expect(
    list.getByRole('listitem').filter({ hasText: 'Renamed chat' }),
  ).toBeVisible();
  expect(backend.calls.delete).toHaveLength(0);

  await renamedItem.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page
    .getByRole('alertdialog', { name: 'Delete chat?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(
    page.locator('[data-sonner-toast]').filter({ hasText: 'Chat deleted.' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/assistant$/);
  expect(backend.calls.delete).toEqual([older.id]);
  await expect(
    list.getByRole('listitem').filter({ hasText: 'Renamed chat' }),
  ).toHaveCount(0);
  await expect(
    page.locator('[data-slot="assistant-thread-header"] h2'),
  ).toHaveText('New chat');
  await expect(
    page.getByRole('heading', { name: 'Ask about GeoWathiq' }),
  ).toBeVisible();
});

test('memory dialog shows memory, confirms clearing with success toast, and handles the empty state', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  backend.memory = {
    summary: '- Remember the reporting code ALPHA-7',
    updatedAt: '2026-12-24T08:00:00.000Z',
  };
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto('/assistant');

  await page.getByRole('button', { name: 'Memory' }).click();
  const dialog = page.getByRole('dialog', { name: 'Assistant memory' });
  await expect(dialog).toBeVisible();
  const summary = dialog.getByRole('region', { name: 'Assistant memory' });
  await expect(summary).toContainText('Remember the reporting code ALPHA-7');

  // Clear goes through a destructive confirmation; Cancel keeps memory.
  await dialog.getByRole('button', { name: 'Clear memory' }).click();
  const confirmDialog = page.getByRole('alertdialog', {
    name: 'Clear assistant memory?',
  });
  await expect(confirmDialog).toBeVisible();
  await expect(confirmDialog).toContainText(
    'Your saved chats and messages stay available.',
  );
  await confirmDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirmDialog).toBeHidden();
  expect(backend.calls.deleteMemory).toBe(0);
  await expect(summary).toContainText('Remember the reporting code ALPHA-7');

  await dialog.getByRole('button', { name: 'Clear memory' }).click();
  await page
    .getByRole('alertdialog', { name: 'Clear assistant memory?' })
    .getByRole('button', { name: 'Clear memory' })
    .click();

  await expect(
    page
      .locator('[data-sonner-toast]')
      .filter({ hasText: 'Assistant memory cleared.' }),
  ).toBeVisible();
  expect(backend.calls.deleteMemory).toBe(1);
  await expect(dialog.getByText('Nothing remembered yet')).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Clear memory' }),
  ).toBeDisabled();

  await dialog.getByRole('button', { name: 'Close' }).first().click();
  await expect(dialog).toBeHidden();
});

test('memory dialog shows empty state on first read and an inline error when clearing fails', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto('/assistant');
  await page.getByRole('button', { name: 'Memory' }).click();
  const dialog = page.getByRole('dialog', { name: 'Assistant memory' });
  await expect(dialog.getByText('Nothing remembered yet')).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Clear memory' }),
  ).toBeDisabled();
  await dialog.getByRole('button', { name: 'Close' }).first().click();
  await expect(dialog).toBeHidden();

  backend.memory = {
    summary: '- Remember the reporting code BETA-9',
    updatedAt: '2026-12-24T08:00:00.000Z',
  };
  backend.memoryBehavior = 'failClear';
  // Reload drops the cached empty memory so the dialog reads the new summary.
  await page.reload();
  await page.getByRole('button', { name: 'Memory' }).click();
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('region', { name: 'Assistant memory' }),
  ).toContainText('Remember the reporting code BETA-9');

  await dialog.getByRole('button', { name: 'Clear memory' }).click();
  await page
    .getByRole('alertdialog', { name: 'Clear assistant memory?' })
    .getByRole('button', { name: 'Clear memory' })
    .click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Could not clear memory. Nothing was removed; try again.',
  );
  await expect(
    dialog.getByRole('region', { name: 'Assistant memory' }),
  ).toContainText('Remember the reporting code BETA-9');
  await expect(
    dialog.getByRole('button', { name: 'Clear memory' }),
  ).toBeEnabled();
  expect(backend.calls.deleteMemory).toBe(1);
});

test('invalid and foreign ?chat= ids show the non-disclosing unavailable state', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const own = backend.seedConversation({
    id: randomUUID(),
    title: 'My own chat',
    messages: [{ kind: 'user_message', content: 'Own transcript' }],
  });
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);

  for (const chatId of ['not-a-uuid', randomUUID()]) {
    await page.goto(`/assistant?chat=${chatId}`);
    const unavailable = page.locator(
      '[data-slot="assistant-conversation-unavailable"]',
    );
    await expect(unavailable).toBeVisible();
    await expect(unavailable).toContainText('Chat unavailable');
    await expect(unavailable).toContainText(
      'This chat is not available for your account. It may have been deleted or the link is invalid.',
    );
    await expect(page.getByLabel('Message the assistant')).toBeDisabled();
    await expect(page.getByText('Own transcript')).toHaveCount(0);
    // The owned conversation list still loads independently.
    await expect(
      page
        .getByRole('complementary', { name: 'Chats' })
        .getByText('My own chat'),
    ).toBeVisible();
  }

  await page.goto(`/assistant?chat=${own.id}`);
  await expect(page.getByText('Own transcript')).toBeVisible();
  await expect(
    page.locator('[data-slot="assistant-conversation-unavailable"]'),
  ).toHaveCount(0);
});

test('assistant-unavailable thread state shows an alert with manual retry and disables the composer', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  const conversation = backend.seedConversation({
    id: randomUUID(),
    title: 'Unavailable chat',
    messages: [
      { kind: 'user_message', content: 'Earlier question' },
      { kind: 'assistant_message', content: 'Earlier answer' },
    ],
  });
  backend.chatLoadFailure = 'unavailable';
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto(`/assistant?chat=${conversation.id}`);

  const alert = page.locator('[data-slot="assistant-error-alert"]');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(
    'The assistant is currently unavailable. Your message was kept and no action was executed.',
  );
  await expect(page.getByLabel('Message the assistant')).toBeDisabled();
  await expect(page.getByText('Earlier answer')).toHaveCount(0);

  backend.chatLoadFailure = 'none';
  await alert.getByRole('button', { name: 'Retry' }).click();
  await expect(
    page.locator('[data-slot="message-bubble"]').filter({
      hasText: 'Earlier answer',
    }),
  ).toBeVisible();
  await expect(page.getByLabel('Message the assistant')).toBeEnabled();
});

for (const locale of ['en', 'ar'] as const) {
  test(`mobile 375px assistant list sheet and no horizontal overflow (${locale})`, async ({
    page,
  }) => {
    if (locale === 'ar') {
      await useArabic(page);
    } else {
      await useEnglish(page);
    }
    const labels = SHELL_LABELS[locale];
    await page.setViewportSize({ width: 375, height: 812 });
    const backend = new MockAssistantBackend();
    const first = backend.seedConversation({
      id: randomUUID(),
      title: locale === 'ar' ? 'محادثة أولى' : 'First chat',
      updatedAt: '2026-12-21T10:00:00.000Z',
      messages: [
        {
          kind: 'user_message',
          content: locale === 'ar' ? 'سؤال تجريبي' : 'Sample question',
        },
      ],
    });
    const second = backend.seedConversation({
      id: randomUUID(),
      title: locale === 'ar' ? 'محادثة ثانية' : 'Second chat',
      updatedAt: '2026-12-20T10:00:00.000Z',
      messages: [
        {
          kind: 'user_message',
          content: locale === 'ar' ? 'رسالة ثانية' : 'Another message',
        },
      ],
    });
    await installAssistantMock(page, backend);

    await signInAsAdmin(page);
    await page.goto(`/assistant?chat=${first.id}`);
    await expect(
      page.locator('[data-slot="assistant-thread-header"] h2'),
    ).toHaveText(locale === 'ar' ? 'محادثة أولى' : 'First chat');
    await expectNoPageOverflow(page);

    // The desktop pane is hidden at compact width; the Sheet trigger is shown.
    await expect(
      page.getByRole('complementary', { name: labels.chatsTitle }),
    ).toBeHidden();
    const trigger = page.getByRole('button', { name: labels.chatsTrigger });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const sheet = page.getByRole('dialog', { name: labels.chatsTitle });
    await expect(sheet).toBeVisible();
    await expectNoPageOverflow(page);

    await sheet
      .getByRole('button', {
        name: locale === 'ar' ? 'محادثة ثانية' : 'Second chat',
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`/assistant\\?chat=${second.id}$`));
    await expect(sheet).toBeHidden();

    await trigger.click();
    const reopened = page.getByRole('dialog', { name: labels.chatsTitle });
    await expect(reopened).toBeVisible();
    await reopened.getByRole('button', { name: labels.newChat }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByText(labels.emptyTitle)).toBeVisible();
    await expect(reopened).toBeHidden();
    await expectNoPageOverflow(page);
  });
}

test('keyboard navigation, visible focus, and memory dialog focus trap/return', async ({
  page,
}) => {
  await useEnglish(page);
  const backend = new MockAssistantBackend();
  await installAssistantMock(page, backend);

  await signInAsAdmin(page);
  await page.goto('/');
  await expect(page.getByTestId('kpi-total')).toBeVisible();

  // The assistant sidebar entry is keyboard reachable with visible focus.
  await tabUntilFocused(page, 'nav a[href="/assistant"]');
  await expectVisibleFocus(page);
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { level: 1, name: 'AI assistant' }),
  ).toBeVisible();
  await expect(page.getByLabel('Message the assistant')).toBeFocused();
  await expectVisibleFocus(page);

  // The memory dialog moves focus inside, keeps Tab inside, and returns focus
  // to its trigger on Escape.
  const memoryButton = page.getByRole('button', { name: 'Memory' });
  await memoryButton.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Assistant memory' });
  await expect(dialog).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          document.activeElement &&
          document.activeElement.closest('[role="dialog"]'),
        ),
      ),
    )
    .toBe(true);
  for (let index = 0; index < 4; index += 1) {
    await page.keyboard.press('Tab');
    const insideDialog = await page.evaluate(() =>
      Boolean(
        document.activeElement &&
        document.activeElement.closest('[role="dialog"]'),
      ),
    );
    expect(insideDialog).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(memoryButton).toBeFocused();
});

for (const locale of ['en', 'ar'] as const) {
  test(`axe-core scan on the assistant page (${locale})`, async ({ page }) => {
    if (locale === 'ar') {
      await useArabic(page);
    } else {
      await useEnglish(page);
    }
    const backend = new MockAssistantBackend();
    const emptyScanBackend = backend;
    const conversation = emptyScanBackend.seedConversation({
      id: randomUUID(),
      title: locale === 'ar' ? 'فحص الوصول' : 'Accessibility scan',
      messages: [
        {
          kind: 'user_message',
          content: locale === 'ar' ? 'كم عدد الأصول؟' : 'How many assets?',
        },
        {
          kind: 'assistant_message',
          content: locale === 'ar' ? 'يوجد ١٠ أصول.' : 'There are 10 assets.',
        },
      ],
    });
    emptyScanBackend.seedPendingProposal(conversation.id, {
      summary:
        locale === 'ar'
          ? 'إضافة أصل تجريبي للفحص'
          : 'Create a sample asset for the scan',
      status: 'pending',
      operation: 'asset_create',
    });
    await installAssistantMock(page, emptyScanBackend);

    await signInAsAdmin(page);

    await page.goto('/assistant');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: SHELL_LABELS[locale].assistant,
      }),
    ).toBeVisible();
    await expect(page.getByText(SHELL_LABELS[locale].emptyTitle)).toBeVisible();
    const newChatScan = await scanScreen(page, 'assistant-new-chat', locale);
    expect(
      newChatScan.seriousOrCritical,
      `${locale} assistant new-chat axe violations: ${JSON.stringify(
        newChatScan.violations.filter(
          (violation) =>
            violation.impact === 'serious' || violation.impact === 'critical',
        ),
      )}`,
    ).toBe(0);

    await page.goto(`/assistant?chat=${conversation.id}`);
    await expect(
      page.locator('[role="group"][data-status="pending"]'),
    ).toBeVisible();
    const conversationScan = await scanScreen(
      page,
      'assistant-conversation',
      locale,
    );
    expect(
      conversationScan.seriousOrCritical,
      `${locale} assistant conversation axe violations: ${JSON.stringify(
        conversationScan.violations.filter(
          (violation) =>
            violation.impact === 'serious' || violation.impact === 'critical',
        ),
      )}`,
    ).toBe(0);
  });
}

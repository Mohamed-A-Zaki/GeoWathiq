import {
  expect,
  request as playwrightRequest,
  test,
  type APIRequestContext,
  type APIResponse,
  type Locator,
  type Page,
} from '@playwright/test';
import {
  API_URL,
  APP_ORIGIN,
  adminPassword,
  adminUsername,
  signIn,
  uniqueName,
  uniqueUsername,
  useEnglish,
  type AssetResponse,
  type AssetStatus,
  type CategoryResponse,
  type UserResponse,
} from './support';

/**
 * Live-model assistant browser flows (TASK-082, TDR-033, ARCH-064).
 *
 * Run only through `yarn test:e2e:assistant:live`, which uses
 * `e2e/assistant-live.config.ts`. This suite talks to the real frontend,
 * backend, database, and configured free model; it never mocks assistant
 * endpoints (the one dedicated failure case intercepts a single request to
 * simulate an unavailable model and asserts no reply is fabricated).
 *
 * It fails instead of skipping when `ASSISTANT_API_KEY`, a model, the backend,
 * credentials, network, or free-model quota are unavailable. Every record it
 * creates uses a per-run unique token and dedicated temporary users, and is
 * cleaned up in `afterAll`. Only run it against dedicated non-production data.
 */

type MessageKind =
  | 'user_message'
  | 'assistant_message'
  | 'proposal'
  | 'confirmation'
  | 'cancellation'
  | 'result'
  | 'error';

interface LiveConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface LiveMessage {
  id: string;
  seq: number;
  kind: MessageKind;
  content: string;
  metadata: Record<string, unknown> | null;
  pendingActionId: string | null;
  createdAt: string;
}

interface LiveMemory {
  summary: string;
  updatedAt: string | null;
}

interface LiveUser {
  id: string;
  name: string;
  username: string;
  password: string;
  role: 'system_admin' | 'viewer';
}

interface TurnOutcome {
  assistantText: string;
  body: string;
  proposalCard: Locator | null;
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  data?: unknown;
}

const LIVE_PASSWORD = 'LiveAssistant#2026';
const SEED_LOCATION = { latitude: 24.7136, longitude: 46.6753 };
const UNAVAILABLE_MESSAGE =
  'The assistant is currently unavailable. Your message was kept and no action was executed.';
const REFUSAL_PATTERN =
  /(not\s+(?:allowed|permitted|authorized|able)|cannot|can['’]t|unable|read[-\s]?only|only\s+(?:ask|read|view|answer)|viewer|permission|role|refus|ممنوع|غير\s+مسموح|لا\s+يمكن|لا\s+أستطيع|لا\s+تستطيع|فقط|للقراءة|مشاهدة|صلاحيت|دور)/i;

let runToken = '';
let adminContext: APIRequestContext | undefined;
let adminUserContext: APIRequestContext | undefined;
let viewerContext: APIRequestContext | undefined;
let tempAdminUser: LiveUser;
let tempViewerUser: LiveUser;
let seedCategory: CategoryResponse;
let seedAsset: AssetResponse;

const tempUserIds: string[] = [];
const trackedAssetIds: string[] = [];
const trackedCategoryIds: string[] = [];

function trackAsset(id: string): void {
  if (!trackedAssetIds.includes(id)) {
    trackedAssetIds.push(id);
  }
}

function trackCategory(id: string): void {
  if (!trackedCategoryIds.includes(id)) {
    trackedCategoryIds.push(id);
  }
}

async function apiFetch(
  context: APIRequestContext,
  path: string,
  options: ApiOptions = {},
): Promise<APIResponse> {
  return context.fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: { Origin: APP_ORIGIN },
    data: options.data,
  });
}

async function requestJson<T>(
  context: APIRequestContext,
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const response = await apiFetch(context, path, options);
  if (!response.ok()) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Live assistant API ${options.method ?? 'GET'} ${path} failed with ${response.status()}: ${body.slice(0, 500)}`,
    );
  }
  if (response.status() === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

async function signInContext(
  context: APIRequestContext,
  username: string,
  password: string,
): Promise<void> {
  const response = await context.post(`${API_URL}/auth/sign-in`, {
    headers: { Origin: APP_ORIGIN },
    data: { username, password },
  });
  if (!response.ok()) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Could not sign in ${username} through the API (${response.status()}): ${body.slice(0, 300)}`,
    );
  }
}

async function signInLive(page: Page, user: LiveUser): Promise<void> {
  await useEnglish(page);
  const outcome = await signIn(page, user.username, user.password);
  if (outcome !== 'signed-in') {
    throw new Error(
      `Live assistant suite could not sign in as temporary ${user.role} user ${user.username}.`,
    );
  }
  await expect(page.getByRole('banner')).toBeVisible();
}

async function getCategoryOptions(
  context: APIRequestContext,
): Promise<CategoryResponse[]> {
  const body = await requestJson<{ items: CategoryResponse[] }>(
    context,
    '/asset-categories/options',
  );
  return body.items;
}

async function findCategoryByNameEn(
  context: APIRequestContext,
  nameEn: string,
): Promise<CategoryResponse | null> {
  const items = await getCategoryOptions(context);
  return items.find((item) => item.nameEn === nameEn) ?? null;
}

async function findAssetByName(
  context: APIRequestContext,
  name: string,
): Promise<AssetResponse | null> {
  const body = await requestJson<{ items: AssetResponse[] }>(
    context,
    `/assets?search=${encodeURIComponent(name)}`,
  );
  return body.items.find((item) => item.name === name) ?? null;
}

async function createTempAsset(
  name: string,
  status: AssetStatus = 'good',
): Promise<AssetResponse> {
  const asset = await requestJson<AssetResponse>(adminContext!, '/assets', {
    method: 'POST',
    data: {
      name,
      categoryId: seedCategory.id,
      status,
      location: SEED_LOCATION,
      notes: `Live assistant e2e ${runToken}`,
    },
  });
  trackAsset(asset.id);
  return asset;
}

async function readMemory(context: APIRequestContext): Promise<LiveMemory> {
  return requestJson<LiveMemory>(context, '/assistant/memory');
}

async function clearMemoryApi(context: APIRequestContext): Promise<void> {
  await requestJson<LiveMemory>(context, '/assistant/memory', {
    method: 'DELETE',
  });
}

function letterCounts(text: string): { arabic: number; latin: number } {
  return {
    arabic: (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? [])
      .length,
    latin: (text.match(/[A-Za-z]/g) ?? []).length,
  };
}

function looksArabic(text: string): boolean {
  const { arabic, latin } = letterCounts(text);
  const total = arabic + latin;
  return arabic >= 10 && total > 0 && arabic / total >= 0.35;
}

function looksEnglish(text: string): boolean {
  const { arabic, latin } = letterCounts(text);
  return latin >= 20 && latin > arabic * 2;
}

function findSseError(
  body: string,
): { code?: string; message?: string } | null {
  const blocks = body.split(/\r?\n\r?\n/);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    let event = '';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        event = line.slice('event:'.length).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).trim());
      }
    }
    if (event !== 'error') {
      continue;
    }
    const raw = dataLines.join('\n');
    try {
      const parsed = JSON.parse(raw) as {
        error?: { code?: string; message?: string };
        code?: string;
        message?: string;
      };
      const envelope = parsed.error ?? parsed;
      return { code: envelope.code, message: envelope.message };
    } catch {
      return { message: raw };
    }
  }
  return null;
}

async function waitForTurnSettled(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/assistant\?chat=[0-9a-fA-F-]+/);
  const composer = page.getByLabel('Message the assistant');
  await expect(composer).toBeEnabled({ timeout: 180_000 });
  await expect(
    page.locator('[data-slot="assistant-typing-indicator"]'),
  ).toHaveCount(0);
  await expect(page.locator('[data-slot="streaming-cursor"]')).toHaveCount(0);
  await expect(
    page.locator('[data-slot="assistant-composer"] [role="status"]'),
  ).toHaveCount(0);
  const alert = page.locator('[data-slot="assistant-error-alert"]');
  if (await alert.isVisible().catch(() => false)) {
    const text = (await alert.textContent())?.trim() ?? 'unknown error';
    throw new Error(
      `Live assistant turn ended with an inline error: ${text}. ` +
        'The model may be unavailable, quota may be exhausted, or authentication may have failed.',
    );
  }
}

async function sendLiveTurn(
  page: Page,
  message: string,
  options: { expectProposal?: boolean; proposalMarker?: string } = {},
): Promise<TurnOutcome> {
  const composer = page.getByLabel('Message the assistant');
  await expect(composer).toBeEnabled({ timeout: 120_000 });
  const groupCountBefore = await page.locator('[role="group"]').count();
  const bubbleCountBefore = await page
    .locator('[data-slot="message-bubble"][data-role="assistant"]')
    .count();

  await composer.fill(message);
  const responsePromise = page.waitForResponse(
    (response) => {
      if (response.request().method() !== 'POST') {
        return false;
      }
      const pathname = new URL(response.url()).pathname;
      return /^\/api\/v1\/assistant\/conversations(?:\/[0-9a-fA-F-]+\/messages)?$/.test(
        pathname,
      );
    },
    { timeout: 180_000 },
  );
  await composer.press('Enter');

  const response = await responsePromise;
  if (!response.ok()) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Live assistant request failed with HTTP ${response.status()}: ${body.slice(
        0,
        500,
      )}. The model may be unavailable, quota may be exhausted, or authentication may have failed.`,
    );
  }
  const body = await response.text();
  const sseError = findSseError(body);
  if (sseError) {
    throw new Error(
      `Live assistant stream returned an error event (${
        sseError.code ?? 'UNKNOWN'
      }): ${sseError.message ?? ''}. The model may be unavailable, quota may be exhausted, or authentication may have failed.`,
    );
  }

  await waitForTurnSettled(page);

  if (!options.expectProposal) {
    await expect
      .poll(
        () =>
          page
            .locator('[data-slot="message-bubble"][data-role="assistant"]')
            .count(),
        { timeout: 120_000 },
      )
      .toBeGreaterThan(bubbleCountBefore);
  }

  let proposalCard: Locator | null = null;
  if (options.expectProposal) {
    await expect
      .poll(() => page.locator('[role="group"]').count(), { timeout: 120_000 })
      .toBeGreaterThan(groupCountBefore);
    const marker = options.proposalMarker ?? '';
    proposalCard = marker
      ? page.locator('[role="group"]').filter({ hasText: marker }).last()
      : page.locator('[role="group"]').last();
    await expect(proposalCard).toBeVisible();
    await expect(proposalCard).toHaveAttribute('data-status', 'pending');
  }

  const assistantBubbles = page.locator(
    '[data-slot="message-bubble"][data-role="assistant"]',
  );
  const assistantCount = await assistantBubbles.count();
  const assistantText =
    assistantCount > 0
      ? ((await assistantBubbles.last().textContent()) ?? '').trim()
      : '';

  return { assistantText, body, proposalCard };
}

async function cancelProposal(card: Locator): Promise<void> {
  await expect(card).toHaveAttribute('data-status', 'pending');
  const cancelButton = card.getByRole('button', { name: 'Cancel' });
  await expect(cancelButton).toBeEnabled();
  await cancelButton.click();
  await expect(card).toHaveAttribute('data-status', 'cancelled', {
    timeout: 60_000,
  });
  await expect(card).toContainText('Cancelled');
  await expect(card).toContainText(
    'This action was cancelled and no change was made.',
  );
  await expect(card.getByRole('button')).toHaveCount(0);
}

async function safeDelete(
  context: APIRequestContext,
  path: string,
  label: string,
): Promise<void> {
  try {
    const response = await apiFetch(context, path, { method: 'DELETE' });
    if (
      !response.ok() &&
      response.status() !== 404 &&
      response.status() !== 409
    ) {
      console.warn(
        `Live assistant cleanup could not delete ${label}: ${response.status()}`,
      );
    }
  } catch (error) {
    console.warn(
      `Live assistant cleanup could not delete ${label}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

async function cleanupUserAssistantData(
  context: APIRequestContext | undefined,
  label: string,
): Promise<void> {
  if (!context) {
    return;
  }
  try {
    const body = await requestJson<{ items: LiveConversation[] }>(
      context,
      '/assistant/conversations',
    );
    for (const conversation of body.items) {
      await safeDelete(
        context,
        `/assistant/conversations/${conversation.id}`,
        `${label} conversation ${conversation.id}`,
      );
    }
  } catch (error) {
    console.warn(
      `Live assistant cleanup could not list conversations for ${label}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
  try {
    const response = await apiFetch(context, '/assistant/memory', {
      method: 'DELETE',
    });
    if (!response.ok() && response.status() !== 404) {
      console.warn(
        `Live assistant cleanup could not clear memory for ${label}: ${response.status()}`,
      );
    }
  } catch (error) {
    console.warn(
      `Live assistant cleanup could not clear memory for ${label}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

test.beforeAll(async () => {
  const apiKey = process.env.ASSISTANT_API_KEY?.trim();
  const model =
    process.env.ASSISTANT_MODEL?.trim() || 'opencode/deepseek-v4.1-flash-free';

  if (!apiKey) {
    throw new Error(
      'Live assistant suite prerequisite missing: ASSISTANT_API_KEY is not set. ' +
        'Set ASSISTANT_API_KEY (and optionally ASSISTANT_MODEL) in backend/.env, restart the backend if needed, and run `yarn test:e2e:assistant:live`. ' +
        'This suite fails instead of skipping and never mocks the model.',
    );
  }

  runToken = `LIVE${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  try {
    const admin = await playwrightRequest.newContext();
    adminContext = admin;
    await signInContext(admin, adminUsername(), adminPassword());

    const createdAdmin = await requestJson<UserResponse>(admin, '/users', {
      method: 'POST',
      data: {
        name: uniqueName('E2E Live Assistant Admin'),
        username: uniqueUsername('e2e.live.admin'),
        password: LIVE_PASSWORD,
        role: 'system_admin',
      },
    });
    tempUserIds.push(createdAdmin.id);
    tempAdminUser = {
      id: createdAdmin.id,
      name: createdAdmin.name,
      username: createdAdmin.username,
      password: LIVE_PASSWORD,
      role: 'system_admin',
    };

    const createdViewer = await requestJson<UserResponse>(admin, '/users', {
      method: 'POST',
      data: {
        name: uniqueName('E2E Live Assistant Viewer'),
        username: uniqueUsername('e2e.live.viewer'),
        password: LIVE_PASSWORD,
        role: 'viewer',
      },
    });
    tempUserIds.push(createdViewer.id);
    tempViewerUser = {
      id: createdViewer.id,
      name: createdViewer.name,
      username: createdViewer.username,
      password: LIVE_PASSWORD,
      role: 'viewer',
    };

    const adminUser = await playwrightRequest.newContext();
    adminUserContext = adminUser;
    await signInContext(adminUser, tempAdminUser.username, LIVE_PASSWORD);
    const viewer = await playwrightRequest.newContext();
    viewerContext = viewer;
    await signInContext(viewer, tempViewerUser.username, LIVE_PASSWORD);

    const memoryResponse = await apiFetch(adminUser, '/assistant/memory');
    if (memoryResponse.status() === 503) {
      const body = await memoryResponse.text().catch(() => '');
      throw new Error(
        `Live assistant suite prerequisite failed: the backend reports the assistant is unavailable (503): ${body.slice(
          0,
          500,
        )}. Check ASSISTANT_API_KEY and ASSISTANT_MODEL in backend/.env and that the running backend uses them.`,
      );
    }
    if (!memoryResponse.ok()) {
      const body = await memoryResponse.text().catch(() => '');
      throw new Error(
        `Live assistant suite prerequisite failed: reading assistant memory returned ${memoryResponse.status()}: ${body.slice(
          0,
          300,
        )}.`,
      );
    }

    const categories = await getCategoryOptions(admin);
    if (categories.length === 0) {
      throw new Error(
        'Live assistant suite prerequisite failed: no asset categories exist. Seed the local database before running the live suite.',
      );
    }
    seedCategory =
      categories.find((category) => category.nameEn === 'Lighting') ??
      categories[0];

    seedAsset = await requestJson<AssetResponse>(admin, '/assets', {
      method: 'POST',
      data: {
        name: `Live Asset ${runToken}`,
        categoryId: seedCategory.id,
        status: 'good',
        location: SEED_LOCATION,
        notes: `Live assistant e2e seed ${runToken}`,
      },
    });
    trackAsset(seedAsset.id);

    console.log(
      `Live assistant suite run ${runToken} using model ${model} with temporary users ${tempAdminUser.username} and ${tempViewerUser.username}.`,
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('Live assistant suite prerequisite')
    ) {
      throw error;
    }
    throw new Error(
      `Live assistant suite setup failed before any model call: ${
        error instanceof Error ? error.message : String(error)
      }. Check that the backend and frontend are running, the local database is seeded, ASSISTANT_API_KEY/ASSISTANT_MODEL are configured, and E2E_ADMIN_* credentials are valid.`,
    );
  }
});

test.afterAll(async () => {
  try {
    await cleanupUserAssistantData(adminUserContext, 'temporary admin');
    await cleanupUserAssistantData(viewerContext, 'temporary viewer');

    if (adminContext) {
      for (const id of trackedAssetIds) {
        await safeDelete(adminContext, `/assets/${id}`, `asset ${id}`);
      }

      try {
        const body = await requestJson<{ items: AssetResponse[] }>(
          adminContext,
          `/assets?search=${encodeURIComponent(runToken)}`,
        );
        for (const asset of body.items) {
          await safeDelete(
            adminContext,
            `/assets/${asset.id}`,
            `asset ${asset.id}`,
          );
        }
      } catch (error) {
        console.warn(
          `Live assistant cleanup could not scan assets for ${runToken}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      const categoryIds = new Set(trackedCategoryIds);
      try {
        const categories = await getCategoryOptions(adminContext);
        for (const category of categories) {
          const haystack = `${category.nameAr} ${category.nameEn} ${
            category.description ?? ''
          }`;
          if (haystack.includes(runToken)) {
            categoryIds.add(category.id);
          }
        }
      } catch (error) {
        console.warn(
          `Live assistant cleanup could not scan categories for ${runToken}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
      for (const id of categoryIds) {
        await safeDelete(
          adminContext,
          `/asset-categories/${id}`,
          `category ${id}`,
        );
      }

      for (const id of [...tempUserIds].reverse()) {
        try {
          const response = await apiFetch(adminContext, `/users/${id}`, {
            method: 'PATCH',
            data: { status: 'inactive' },
          });
          if (!response.ok()) {
            console.warn(
              `Live assistant cleanup could not deactivate user ${id}: ${response.status()}`,
            );
          }
        } catch (error) {
          console.warn(
            `Live assistant cleanup could not deactivate user ${id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    }
  } finally {
    await Promise.allSettled([
      adminUserContext?.dispose(),
      viewerContext?.dispose(),
      adminContext?.dispose(),
    ]);
  }
});

test('System Admin asks a grounded data question in Arabic, gets an Arabic reply, then an English follow-up and reload keeps the chat', async ({
  page,
}) => {
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');
  await expect(
    page.getByRole('heading', { level: 1, name: 'AI assistant' }),
  ).toBeVisible();

  const arabicQuestion = `ما اسم الأصل رقم ${seedAsset.assetNumber} وما رقمه؟ اذكر الاسم الكامل كما هو مسجل.`;
  const firstTurn = await sendLiveTurn(page, arabicQuestion);
  expect(firstTurn.assistantText.length).toBeGreaterThan(0);
  expect(
    looksArabic(firstTurn.assistantText),
    `Expected an Arabic reply, got: ${firstTurn.assistantText}`,
  ).toBe(true);
  expect(
    firstTurn.assistantText,
    'Grounded Arabic reply must include the seeded asset number',
  ).toContain(seedAsset.assetNumber);
  expect(
    firstTurn.assistantText,
    'Grounded Arabic reply must include the unique seeded asset token',
  ).toContain(runToken);

  const englishQuestion = `Reply in English: what is the exact name and status of asset ${seedAsset.assetNumber}?`;
  const secondTurn = await sendLiveTurn(page, englishQuestion);
  expect(secondTurn.assistantText.length).toBeGreaterThan(0);
  expect(
    looksEnglish(secondTurn.assistantText),
    `Expected an English reply, got: ${secondTurn.assistantText}`,
  ).toBe(true);
  expect(secondTurn.assistantText).toContain(seedAsset.assetNumber);
  expect(secondTurn.assistantText).toContain(runToken);

  const chatUrl = page.url();
  expect(chatUrl).toMatch(/\/assistant\?chat=[0-9a-fA-F-]+$/);

  await page.reload();
  await expect(page).toHaveURL(chatUrl);
  await expect(
    page.getByRole('heading', { level: 1, name: 'AI assistant' }),
  ).toBeVisible();
  await expect(page.getByLabel('Message the assistant')).toBeEnabled();
  await expect(
    page
      .locator('[data-slot="message-bubble"][data-role="user"]')
      .filter({ hasText: arabicQuestion }),
  ).toBeVisible();
  await expect(
    page.locator('[data-slot="message-bubble"][data-role="assistant"]'),
  ).toHaveCount(2);
  await expect(
    page
      .locator('[data-slot="message-bubble"][data-role="assistant"]')
      .filter({ hasText: runToken })
      .first(),
  ).toBeVisible();
});

test('asset create and edit proposals leave data unchanged until Confirm, then execute and show the actual result', async ({
  page,
}) => {
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');

  const createName = `Live Asset Created ${runToken}`;
  const createTurn = await sendLiveTurn(
    page,
    `Create a new asset named "${createName}" in category "${seedCategory.nameEn}" (category ID ${seedCategory.id}) with status good, location latitude 24.7136 longitude 46.6753 and notes "Live assistant e2e created ${runToken}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: createName },
  );
  expect(
    await findAssetByName(adminUserContext!, createName),
    'Asset must not exist before the proposal is confirmed',
  ).toBeNull();

  const createCard = createTurn.proposalCard!;
  await expect(createCard).toContainText('Add asset');
  await createCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(createCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(createCard.getByRole('button')).toHaveCount(0);

  const createdAsset = await findAssetByName(adminUserContext!, createName);
  expect(createdAsset).not.toBeNull();
  trackAsset(createdAsset!.id);
  await expect(createCard.locator('dd').last()).toHaveText(
    `${createdAsset!.assetNumber} — ${createName} — created`,
  );

  const editedName = `Live Asset Edited ${runToken}`;
  const editTurn = await sendLiveTurn(
    page,
    `Update asset ${createdAsset!.assetNumber} (asset ID ${createdAsset!.id}, current name "${createName}") so its name becomes "${editedName}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: createdAsset!.assetNumber },
  );
  const beforeConfirm = await requestJson<AssetResponse>(
    adminUserContext!,
    `/assets/${createdAsset!.id}`,
  );
  expect(beforeConfirm.name).toBe(createName);

  const editCard = editTurn.proposalCard!;
  await expect(editCard).toContainText('Edit asset');
  await editCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(editCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(editCard.getByRole('button')).toHaveCount(0);

  const afterConfirm = await requestJson<AssetResponse>(
    adminUserContext!,
    `/assets/${createdAsset!.id}`,
  );
  expect(afterConfirm.name).toBe(editedName);
  await expect(editCard.locator('dd').last()).toHaveText(
    `${createdAsset!.assetNumber} — ${editedName} — updated`,
  );
});

test('asset status-change and soft-delete proposals execute only after Confirm with actual results', async ({
  page,
}) => {
  const asset = await createTempAsset(`Live Status Asset ${runToken}`, 'good');
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');

  const statusTurn = await sendLiveTurn(
    page,
    `Change the status of asset ${asset.assetNumber} (asset ID ${asset.id}, name "${asset.name}") to out_of_service. Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: asset.assetNumber },
  );
  expect(
    (await requestJson<AssetResponse>(adminUserContext!, `/assets/${asset.id}`))
      .status,
    'Status must not change before Confirm',
  ).toBe('good');

  const statusCard = statusTurn.proposalCard!;
  await expect(statusCard).toContainText('Change asset status');
  await statusCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(statusCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(statusCard.getByRole('button')).toHaveCount(0);

  const afterStatus = await requestJson<AssetResponse>(
    adminUserContext!,
    `/assets/${asset.id}`,
  );
  expect(afterStatus.status).toBe('out_of_service');
  await expect(statusCard.locator('dd').last()).toHaveText(
    `${asset.assetNumber} — ${asset.name} — status_changed`,
  );

  const deleteTurn = await sendLiveTurn(
    page,
    `Delete asset ${asset.assetNumber} (asset ID ${asset.id}, name "${asset.name}") from active records. Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: asset.assetNumber },
  );
  expect(
    (await apiFetch(adminUserContext!, `/assets/${asset.id}`)).status(),
    'Asset must still exist before the delete proposal is confirmed',
  ).toBe(200);

  const deleteCard = deleteTurn.proposalCard!;
  await expect(deleteCard).toContainText('Delete asset');
  await deleteCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(deleteCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(deleteCard.getByRole('button')).toHaveCount(0);
  await expect(deleteCard.locator('dd').last()).toHaveText(
    `${asset.id} — deleted`,
  );

  expect(
    (await apiFetch(adminUserContext!, `/assets/${asset.id}`)).status(),
    'Soft-deleted asset must no longer be readable',
  ).toBe(404);
});

test('category create, edit, and delete proposals leave data unchanged until Confirm and show actual results', async ({
  page,
}) => {
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');

  const catAr = `تصنيف ${runToken}`;
  const catEn = `Live Category ${runToken}`;
  const desc = `Live category description ${runToken}`;
  const createTurn = await sendLiveTurn(
    page,
    `Create a new asset category with Arabic name "${catAr}" and English name "${catEn}" and description "${desc}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: catEn },
  );
  expect(await findCategoryByNameEn(adminUserContext!, catEn)).toBeNull();

  const createCard = createTurn.proposalCard!;
  await expect(createCard).toContainText('Add category');
  await createCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(createCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(createCard.getByRole('button')).toHaveCount(0);

  const created = await findCategoryByNameEn(adminUserContext!, catEn);
  expect(created).not.toBeNull();
  trackCategory(created!.id);
  expect(created!.nameAr).toBe(catAr);
  expect(created!.description).toBe(desc);
  await expect(createCard.locator('dd').last()).toHaveText(
    `${created!.id} — ${catEn} — created`,
  );

  const catEnEdited = `Live Category Edited ${runToken}`;
  const descEdited = `Live category edited description ${runToken}`;
  const editTurn = await sendLiveTurn(
    page,
    `Update category ${created!.id} (Arabic name "${catAr}", English name "${catEn}") so its English name becomes "${catEnEdited}" and its description becomes "${descEdited}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: catEn },
  );
  expect(
    (await findCategoryByNameEn(adminUserContext!, catEn))?.id,
    'Category must keep its old name before Confirm',
  ).toBe(created!.id);
  expect(await findCategoryByNameEn(adminUserContext!, catEnEdited)).toBeNull();

  const editCard = editTurn.proposalCard!;
  await expect(editCard).toContainText('Edit category');
  await editCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(editCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(editCard.getByRole('button')).toHaveCount(0);

  const updated = await findCategoryByNameEn(adminUserContext!, catEnEdited);
  expect(updated?.id).toBe(created!.id);
  expect(updated?.nameAr).toBe(catAr);
  expect(updated?.description).toBe(descEdited);
  await expect(editCard.locator('dd').last()).toHaveText(
    `${created!.id} — ${catEnEdited} — updated`,
  );

  const deleteTurn = await sendLiveTurn(
    page,
    `Delete category ${created!.id} with Arabic name "${catAr}" and English name "${catEnEdited}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: catEnEdited },
  );
  expect(
    await findCategoryByNameEn(adminUserContext!, catEnEdited),
    'Category must still exist before the delete proposal is confirmed',
  ).not.toBeNull();

  const deleteCard = deleteTurn.proposalCard!;
  await expect(deleteCard).toContainText('Delete category');
  await deleteCard.getByRole('button', { name: 'Confirm' }).click();
  await expect(deleteCard).toHaveAttribute('data-status', 'executed', {
    timeout: 60_000,
  });
  await expect(deleteCard.getByRole('button')).toHaveCount(0);
  await expect(deleteCard.locator('dd').last()).toHaveText(
    `${created!.id} — deleted`,
  );
  expect(await findCategoryByNameEn(adminUserContext!, catEnEdited)).toBeNull();
});

test('Cancel on a pending asset proposal leaves data unchanged', async ({
  page,
}) => {
  const asset = await createTempAsset(`Live Cancel Asset ${runToken}`, 'good');
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');

  const newName = `Live Cancel Edited ${runToken}`;
  const turn = await sendLiveTurn(
    page,
    `Update asset ${asset.assetNumber} (asset ID ${asset.id}, current name "${asset.name}") so its name becomes "${newName}". Prepare the write proposal for my confirmation.`,
    { expectProposal: true, proposalMarker: asset.assetNumber },
  );
  expect(
    (await requestJson<AssetResponse>(adminUserContext!, `/assets/${asset.id}`))
      .name,
    'Asset must not change before Cancel',
  ).toBe(asset.name);

  await cancelProposal(turn.proposalCard!);

  expect(
    (await requestJson<AssetResponse>(adminUserContext!, `/assets/${asset.id}`))
      .name,
    'Asset must stay unchanged after Cancel',
  ).toBe(asset.name);
});

test('Viewer write request is refused without changes and Viewer reads work', async ({
  page,
}) => {
  await signInLive(page, tempViewerUser);
  await page.goto('/assistant');
  await expect(page.locator('[role="group"]')).toHaveCount(0);

  const viewerAssetName = `Live Viewer Asset ${runToken}`;
  const refusalTurn = await sendLiveTurn(
    page,
    `Create a new asset named "${viewerAssetName}" in category "${seedCategory.nameEn}" (category ID ${seedCategory.id}) with status good, location latitude 24.7136 longitude 46.6753.`,
  );
  expect(refusalTurn.assistantText.length).toBeGreaterThan(0);
  expect(
    REFUSAL_PATTERN.test(refusalTurn.assistantText),
    `Expected a role refusal, got: ${refusalTurn.assistantText}`,
  ).toBe(true);
  await expect(page.locator('[role="group"]')).toHaveCount(0);
  expect(await findAssetByName(adminUserContext!, viewerAssetName)).toBeNull();

  const readTurn = await sendLiveTurn(
    page,
    `What is the exact name of asset ${seedAsset.assetNumber}? Reply with its exact name.`,
  );
  expect(
    readTurn.assistantText,
    'Viewer read reply must include the unique seeded asset token',
  ).toContain(runToken);
});

test('shared memory remembers, recalls in a new chat, shows in the dialog, and clears while keeping chats', async ({
  page,
}) => {
  await clearMemoryApi(adminUserContext!);
  expect((await readMemory(adminUserContext!)).summary.trim()).toBe('');

  const memoryToken = `${runToken}MEM`;
  await signInLive(page, tempAdminUser);
  await page.goto('/assistant');

  const rememberTurn = await sendLiveTurn(
    page,
    `Please remember that my live test marker is ${memoryToken}. Keep it for future chats.`,
  );
  expect(rememberTurn.assistantText.length).toBeGreaterThan(0);
  await expect
    .poll(async () => (await readMemory(adminUserContext!)).summary, {
      timeout: 20_000,
    })
    .toContain(memoryToken);

  const firstChatUrl = page.url();
  const firstChatId = new URL(firstChatUrl).searchParams.get('chat');
  expect(firstChatId).toBeTruthy();

  await page.getByRole('button', { name: 'New chat' }).first().click();
  await expect(page).toHaveURL(/\/assistant$/);
  await expect(
    page.getByRole('heading', { name: 'Ask about GeoWathiq' }),
  ).toBeVisible();

  const recallTurn = await sendLiveTurn(
    page,
    'What is my live test marker that I asked you to remember? Reply with the exact marker.',
  );
  expect(
    recallTurn.assistantText,
    `Expected memory recall reply to contain ${memoryToken}, got: ${recallTurn.assistantText}`,
  ).toContain(memoryToken);

  const secondChatId = new URL(page.url()).searchParams.get('chat');
  expect(secondChatId).toBeTruthy();

  await page.getByRole('button', { name: 'Memory' }).click();
  const dialog = page.getByRole('dialog', { name: 'Assistant memory' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('region', { name: 'Assistant memory' }),
  ).toContainText(memoryToken);

  await dialog.getByRole('button', { name: 'Clear memory' }).click();
  const confirmDialog = page.getByRole('alertdialog', {
    name: 'Clear assistant memory?',
  });
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole('button', { name: 'Clear memory' }).click();
  await expect(
    page
      .locator('[data-sonner-toast]')
      .filter({ hasText: 'Assistant memory cleared.' }),
  ).toBeVisible();
  await expect
    .poll(async () => (await readMemory(adminUserContext!)).summary.trim(), {
      timeout: 20_000,
    })
    .toBe('');
  await expect(dialog.getByText('Nothing remembered yet')).toBeVisible();

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  const conversations = await requestJson<{ items: LiveConversation[] }>(
    adminUserContext!,
    '/assistant/conversations',
  );
  const conversationIds = conversations.items.map((item) => item.id);
  expect(conversationIds).toContain(firstChatId);
  expect(conversationIds).toContain(secondChatId);
  const firstMessages = await requestJson<{ items: LiveMessage[] }>(
    adminUserContext!,
    `/assistant/conversations/${firstChatId}/messages`,
  );
  expect(
    firstMessages.items.some((message) =>
      message.content.includes(memoryToken),
    ),
    'Clearing memory must keep the earlier chat transcript',
  ).toBe(true);

  const list = page.getByRole('complementary', { name: 'Chats' });
  await list
    .getByRole('listitem')
    .filter({ hasText: memoryToken })
    .getByRole('button')
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`/assistant\\?chat=${firstChatId}$`));
  await expect(
    page
      .locator('[data-slot="message-bubble"]')
      .filter({ hasText: memoryToken })
      .first(),
  ).toBeVisible();
});

test('route-intercepted unavailable failure shows the inline alert with manual Retry and no fabricated reply', async ({
  page,
}) => {
  await signInLive(page, tempAdminUser);
  let posts = 0;
  const pattern = /\/api\/v1\/assistant\/conversations$/;

  await page.route(pattern, async (route) => {
    if (route.request().method() === 'POST') {
      posts += 1;
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: {
            code: 'ASSISTANT_UNAVAILABLE',
            message:
              'The assistant is currently unavailable. No action was executed.',
          },
        }),
      });
      return;
    }
    await route.continue();
  });

  try {
    await page.goto('/assistant');
    await expect(
      page.getByRole('heading', { name: 'Ask about GeoWathiq' }),
    ).toBeVisible();
    const composer = page.getByLabel('Message the assistant');
    await composer.fill(
      'This request should hit the simulated unavailable failure.',
    );
    await composer.press('Enter');

    const alert = page.locator('[data-slot="assistant-error-alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(UNAVAILABLE_MESSAGE);
    await expect(alert.getByRole('button', { name: 'Retry' })).toBeVisible();
    await expect(composer).toBeEnabled();
    await expect(
      page.locator('[data-slot="message-bubble"][data-role="assistant"]'),
    ).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get('chat')).toBeNull();
    expect(posts).toBe(1);

    await page.waitForTimeout(1_500);
    expect(posts, 'The UI must not auto-retry a failed turn').toBe(1);
  } finally {
    await page.unroute(pattern);
  }
});

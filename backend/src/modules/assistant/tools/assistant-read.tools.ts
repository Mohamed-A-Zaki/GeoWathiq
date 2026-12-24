import { HttpException } from '@nestjs/common';
import type { AssistantReadToolName } from '../agent/assistant-agent.allowlist';
import type {
  AssistantToolContext,
  AssistantToolDefinition,
} from '../opencode/assistant-host.adapter';
import type { AssetsSearchService } from '../../assets/assets-search.service';
import type { AssetsService } from '../../assets/assets.service';
import type { CategoriesService } from '../../categories/categories.service';
import type { DashboardService } from '../../dashboard/dashboard.service';

/**
 * Model-callable read-only assistant tools (TASK-069, TDR-027, ARCH-049).
 *
 * Every handler is a thin in-process adapter over the existing exported
 * `assets`, `categories`, and `dashboard` services. It never imports another
 * module's entities, repositories, or data-access code, never writes SQL, and
 * never calls a mutating service method. Identity always comes from the
 * server-injected per-turn context; any `userId`/`role`/permission fields
 * supplied by the model are stripped before validation and never reach a
 * service.
 */

export interface AssistantReadToolDependencies {
  readonly assetsService: Pick<AssetsService, 'getAsset'>;
  readonly assetsSearchService: Pick<AssetsSearchService, 'list' | 'map'>;
  readonly categoriesService: Pick<CategoriesService, 'listOptions'>;
  readonly dashboardService: Pick<DashboardService, 'getSummary'>;
}

export interface AssistantReadToolErrorDetail {
  readonly field: string;
  readonly code: string;
  readonly message: string;
}

export interface AssistantReadToolError {
  readonly code: string;
  readonly message: string;
  readonly details?: readonly AssistantReadToolErrorDetail[];
}

export interface AssistantReadToolSuccess<T> {
  readonly ok: true;
  readonly tool: AssistantReadToolName;
  readonly data: T;
  readonly isEmpty: boolean;
  readonly message?: string;
}

export interface AssistantReadToolFailure {
  readonly ok: false;
  readonly tool: AssistantReadToolName;
  readonly error: AssistantReadToolError;
}

export type AssistantReadToolResult<T = unknown> =
  AssistantReadToolSuccess<T> | AssistantReadToolFailure;

export type AssistantReadToolHandler = (
  input: unknown,
  context: AssistantToolContext,
) => Promise<AssistantReadToolResult>;

export type AssistantReadToolHandlers = Readonly<
  Record<AssistantReadToolName, AssistantReadToolHandler>
>;

export interface AssistantReadToolDefinition extends AssistantToolDefinition {
  readonly name: AssistantReadToolName;
  readonly handler: AssistantReadToolHandler;
}

const LIST_ASSETS_TOOL = 'list_assets' satisfies AssistantReadToolName;
const GET_ASSET_TOOL = 'get_asset' satisfies AssistantReadToolName;
const LIST_CATEGORIES_TOOL = 'list_categories' satisfies AssistantReadToolName;
const GET_DASHBOARD_INDICATORS_TOOL =
  'get_dashboard_indicators' satisfies AssistantReadToolName;
const LIST_MAP_ASSETS_TOOL = 'list_map_assets' satisfies AssistantReadToolName;

const ASSET_STATUS_VALUES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const;

const ASSET_LIST_SORT_VALUES = [
  'asset_number',
  'name',
  'created_at',
  'relevance',
] as const;

const ASSET_LIST_ORDER_VALUES = ['asc', 'desc'] as const;

const VALID_ROLES: ReadonlySet<string> = new Set(['system_admin', 'viewer']);

/**
 * Model-supplied identity/permission fields that are always ignored: the
 * server-injected turn context is the only source of the acting user. The
 * asset `status` filter is deliberately absent because it is a legitimate
 * read filter for list/map queries.
 */
const MODEL_AUTHORITY_KEYS: ReadonlySet<string> = new Set([
  'userId',
  'user_id',
  'role',
  'userRole',
  'user_role',
  'actorId',
  'actor_id',
  'actorRole',
  'actor_role',
  'permissions',
  'permission',
  'accountStatus',
  'account_status',
  'isAdmin',
  'is_admin',
  'conversationId',
  'conversation_id',
  'turnId',
  'turn_id',
  'sessionId',
  'session_id',
]);

const LIST_ASSETS_FIELDS: ReadonlySet<string> = new Set([
  'search',
  'categoryId',
  'status',
  'from',
  'to',
  'sort',
  'order',
  'page',
]);

const LIST_MAP_ASSETS_FIELDS: ReadonlySet<string> = new Set([
  'search',
  'categoryId',
  'status',
  'from',
  'to',
]);

const GET_ASSET_FIELDS: ReadonlySet<string> = new Set(['id', 'assetNumber']);
const NO_FIELDS: ReadonlySet<string> = new Set();

/** Same UUID set as the existing `IsUUID('all')` DTO validation. */
const UUID_ALL_PATTERN =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;

const DATE_FILTER_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

type AssetListQuery = Parameters<AssetsSearchService['list']>[0];
type AssetMapQuery = Parameters<AssetsSearchService['map']>[0];
type AssetStatusValue = NonNullable<AssetListQuery['status']>;
type AssetListSortValue = NonNullable<AssetListQuery['sort']>;
type AssetListOrderValue = NonNullable<AssetListQuery['order']>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorDetail(
  field: string,
  code: string,
  message: string,
): AssistantReadToolErrorDetail {
  return { field, code, message };
}

function toolFailure(
  tool: AssistantReadToolName,
  code: string,
  message: string,
  details?: readonly AssistantReadToolErrorDetail[],
): AssistantReadToolFailure {
  return {
    ok: false,
    tool,
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
  };
}

function validationFailure(
  tool: AssistantReadToolName,
  details: readonly AssistantReadToolErrorDetail[],
): AssistantReadToolFailure {
  return toolFailure(
    tool,
    'VALIDATION_FAILED',
    'Invalid tool arguments.',
    details,
  );
}

function toolSuccess<T>(
  tool: AssistantReadToolName,
  data: T,
  isEmpty: boolean,
  message?: string,
): AssistantReadToolSuccess<T> {
  return {
    ok: true,
    tool,
    data,
    isEmpty,
    ...(message ? { message } : {}),
  };
}

function hasValidContext(context: unknown): context is AssistantToolContext {
  if (!isRecord(context)) {
    return false;
  }
  return (
    typeof context.userId === 'string' &&
    context.userId.trim() !== '' &&
    typeof context.role === 'string' &&
    VALID_ROLES.has(context.role)
  );
}

function checkContext(
  tool: AssistantReadToolName,
  context: AssistantToolContext,
): AssistantReadToolFailure | null {
  if (!hasValidContext(context)) {
    return toolFailure(
      tool,
      'ASSISTANT_CONTEXT_INVALID',
      'A valid signed-in user context is required.',
    );
  }
  return null;
}

type PreparedArguments =
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | AssistantReadToolFailure;

function prepareArguments(
  tool: AssistantReadToolName,
  input: unknown,
): PreparedArguments {
  if (input === undefined) {
    return { ok: true, value: {} };
  }
  if (!isRecord(input)) {
    return validationFailure(tool, [
      errorDetail(
        'arguments',
        'INVALID_ARGUMENTS',
        'Tool arguments must be an object.',
      ),
    ]);
  }

  const value = Object.fromEntries(
    Object.entries(input).filter(([key]) => !MODEL_AUTHORITY_KEYS.has(key)),
  );
  return { ok: true, value };
}

function rejectUnknownFields(
  tool: AssistantReadToolName,
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): AssistantReadToolFailure | null {
  const details = Object.keys(value)
    .filter((key) => !allowed.has(key))
    .map((key) => errorDetail(key, 'UNKNOWN_FIELD', 'Unknown field.'));
  return details.length > 0 ? validationFailure(tool, details) : null;
}

function isUuidAll(value: unknown): value is string {
  return typeof value === 'string' && UUID_ALL_PATTERN.test(value);
}

function isGregorianDate(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  const match = DATE_FILTER_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }

  const leapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= daysInMonth[month - 1];
}

function isAssetStatus(value: unknown): value is AssetStatusValue {
  return (
    typeof value === 'string' &&
    (ASSET_STATUS_VALUES as readonly string[]).includes(value)
  );
}

function isAssetListSort(value: unknown): value is AssetListSortValue {
  return (
    typeof value === 'string' &&
    (ASSET_LIST_SORT_VALUES as readonly string[]).includes(value)
  );
}

function isAssetListOrder(value: unknown): value is AssetListOrderValue {
  return (
    typeof value === 'string' &&
    (ASSET_LIST_ORDER_VALUES as readonly string[]).includes(value)
  );
}

/**
 * Mirrors the existing `AssetListQueryDto` page transform: a safe integer >= 1
 * or a positive integer numeric string; anything else is rejected.
 */
function parsePageValue(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 1 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

interface AssetFilters {
  search?: string;
  categoryId?: string;
  status?: AssetStatusValue;
  from?: string;
  to?: string;
}

type Parsed<T> =
  { readonly ok: true; readonly value: T } | AssistantReadToolFailure;

/**
 * Validates the shared asset list/map search and filter fields with the same
 * codes and rules as the existing `AssetFilterQueryDto` contract. Search text
 * is passed unchanged so the existing service applies the approved
 * Arabic/English normalization and matching rules.
 */
function parseAssetFilters(
  tool: AssistantReadToolName,
  value: Record<string, unknown>,
): Parsed<AssetFilters> {
  const details: AssistantReadToolErrorDetail[] = [];
  const filters: AssetFilters = {};

  if (value.search !== undefined) {
    if (typeof value.search !== 'string') {
      details.push(
        errorDetail('search', 'SEARCH_INVALID', 'search must be a string.'),
      );
    } else {
      filters.search = value.search;
    }
  }

  if (value.categoryId !== undefined) {
    if (!isUuidAll(value.categoryId)) {
      details.push(
        errorDetail(
          'categoryId',
          'CATEGORY_ID_INVALID',
          'categoryId must be a valid UUID.',
        ),
      );
    } else {
      filters.categoryId = value.categoryId;
    }
  }

  if (value.status !== undefined) {
    if (!isAssetStatus(value.status)) {
      details.push(
        errorDetail('status', 'ASSET_STATUS_INVALID', 'Invalid asset status.'),
      );
    } else {
      filters.status = value.status;
    }
  }

  let fromValid = true;
  if (value.from !== undefined) {
    if (!isGregorianDate(value.from)) {
      fromValid = false;
      details.push(
        errorDetail(
          'from',
          'DATE_INVALID',
          'from must be a valid YYYY-MM-DD date.',
        ),
      );
    } else {
      filters.from = value.from;
    }
  }

  let toValid = true;
  if (value.to !== undefined) {
    if (!isGregorianDate(value.to)) {
      toValid = false;
      details.push(
        errorDetail(
          'to',
          'DATE_INVALID',
          'to must be a valid YYYY-MM-DD date.',
        ),
      );
    } else {
      filters.to = value.to;
    }
  }

  if (
    fromValid &&
    toValid &&
    filters.from !== undefined &&
    filters.to !== undefined &&
    filters.from > filters.to
  ) {
    details.push(
      errorDetail('to', 'DATE_RANGE_INVALID', 'to must not be before from.'),
    );
  }

  return details.length > 0
    ? validationFailure(tool, details)
    : { ok: true, value: filters };
}

function parseAssetListQuery(
  tool: AssistantReadToolName,
  value: Record<string, unknown>,
): Parsed<AssetListQuery> {
  const parsedFilters = parseAssetFilters(tool, value);
  if (!parsedFilters.ok) {
    return parsedFilters;
  }

  const details: AssistantReadToolErrorDetail[] = [];
  const query: AssetListQuery = { ...parsedFilters.value };

  if (value.sort !== undefined) {
    if (!isAssetListSort(value.sort)) {
      details.push(errorDetail('sort', 'SORT_INVALID', 'Invalid sort option.'));
    } else {
      query.sort = value.sort;
    }
  }

  if (value.order !== undefined) {
    if (!isAssetListOrder(value.order)) {
      details.push(
        errorDetail('order', 'ORDER_INVALID', 'Invalid sort order.'),
      );
    } else {
      query.order = value.order;
    }
  }

  if (value.page !== undefined) {
    const page = parsePageValue(value.page);
    if (page === null) {
      details.push(
        errorDetail('page', 'PAGE_INVALID', 'page must be a positive integer.'),
      );
    } else {
      query.page = page;
    }
  }

  return details.length > 0
    ? validationFailure(tool, details)
    : { ok: true, value: query };
}

function parseAssetMapQuery(
  tool: AssistantReadToolName,
  value: Record<string, unknown>,
): Parsed<AssetMapQuery> {
  const parsedFilters = parseAssetFilters(tool, value);
  if (!parsedFilters.ok) {
    return parsedFilters;
  }
  return { ok: true, value: { ...parsedFilters.value } };
}

type AssetLookup =
  | { readonly mode: 'id'; readonly id: string }
  | { readonly mode: 'assetNumber'; readonly assetNumber: string };

function parseAssetLookup(
  tool: AssistantReadToolName,
  value: Record<string, unknown>,
): Parsed<AssetLookup> {
  const hasId = value.id !== undefined;
  const hasAssetNumber = value.assetNumber !== undefined;

  if (!hasId && !hasAssetNumber) {
    return validationFailure(tool, [
      errorDetail(
        'arguments',
        'ID_OR_ASSET_NUMBER_REQUIRED',
        'Provide either id or assetNumber.',
      ),
    ]);
  }
  if (hasId && hasAssetNumber) {
    return validationFailure(tool, [
      errorDetail(
        'arguments',
        'ID_OR_ASSET_NUMBER_CONFLICT',
        'Provide only one of id or assetNumber.',
      ),
    ]);
  }

  if (hasId) {
    if (!isUuidAll(value.id)) {
      return validationFailure(tool, [
        errorDetail('id', 'ID_INVALID', 'id must be a valid UUID.'),
      ]);
    }
    return { ok: true, value: { mode: 'id', id: value.id } };
  }

  if (
    typeof value.assetNumber !== 'string' ||
    value.assetNumber.trim() === ''
  ) {
    return validationFailure(tool, [
      errorDetail(
        'assetNumber',
        'ASSET_NUMBER_INVALID',
        'assetNumber must be a non-empty string.',
      ),
    ]);
  }
  return {
    ok: true,
    value: { mode: 'assetNumber', assetNumber: value.assetNumber.trim() },
  };
}

/**
 * Maps service failures to fixed safe tool errors. No raw exception message,
 * response body, stack trace, SQL, file path, or internal identifier is ever
 * copied into a tool result.
 */
function mapServiceError(
  tool: AssistantReadToolName,
  error: unknown,
): AssistantReadToolFailure {
  if (error instanceof HttpException) {
    const status = error.getStatus();
    const response = error.getResponse();
    const rawCode =
      isRecord(response) && typeof response.code === 'string'
        ? response.code
        : undefined;

    if (rawCode === 'ASSET_NOT_FOUND') {
      return toolFailure(tool, 'ASSET_NOT_FOUND', 'Asset not found.');
    }
    if (rawCode === 'CATEGORY_NOT_FOUND') {
      return toolFailure(tool, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }
    if (status === 400) {
      return toolFailure(
        tool,
        'INVALID_REQUEST',
        'The request parameters are invalid.',
      );
    }
    if (status === 403) {
      return toolFailure(tool, 'FORBIDDEN', 'This action is not allowed.');
    }
    if (status === 404) {
      return toolFailure(
        tool,
        'NOT_FOUND',
        'The requested data was not found.',
      );
    }
    return toolFailure(
      tool,
      'TOOL_REQUEST_FAILED',
      'The requested data could not be loaded.',
    );
  }

  return toolFailure(
    tool,
    'TOOL_EXECUTION_FAILED',
    'The requested data could not be loaded.',
  );
}

type LoadedServiceResult<T> =
  { readonly ok: true; readonly value: T } | AssistantReadToolFailure;

async function callService<T>(
  tool: AssistantReadToolName,
  call: () => Promise<T>,
): Promise<LoadedServiceResult<T>> {
  try {
    return { ok: true, value: await call() };
  } catch (error) {
    return mapServiceError(tool, error);
  }
}

async function handleListAssets(
  dependencies: AssistantReadToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantReadToolResult> {
  const tool = LIST_ASSETS_TOOL;
  const contextError = checkContext(tool, context);
  if (contextError) {
    return contextError;
  }
  const prepared = prepareArguments(tool, input);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(tool, prepared.value, LIST_ASSETS_FIELDS);
  if (unknown) {
    return unknown;
  }
  const parsed = parseAssetListQuery(tool, prepared.value);
  if (!parsed.ok) {
    return parsed;
  }

  const loaded = await callService(tool, () =>
    dependencies.assetsSearchService.list(parsed.value),
  );
  if (!loaded.ok) {
    return loaded;
  }

  const isEmpty = loaded.value.meta.total === 0;
  return toolSuccess(
    tool,
    loaded.value,
    isEmpty,
    isEmpty ? 'No assets matched the criteria.' : undefined,
  );
}

async function handleGetAsset(
  dependencies: AssistantReadToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantReadToolResult> {
  const tool = GET_ASSET_TOOL;
  const contextError = checkContext(tool, context);
  if (contextError) {
    return contextError;
  }
  const prepared = prepareArguments(tool, input);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(tool, prepared.value, GET_ASSET_FIELDS);
  if (unknown) {
    return unknown;
  }
  const parsed = parseAssetLookup(tool, prepared.value);
  if (!parsed.ok) {
    return parsed;
  }

  if (parsed.value.mode === 'id') {
    const assetId = parsed.value.id;
    const loaded = await callService(tool, () =>
      dependencies.assetsService.getAsset(assetId),
    );
    if (!loaded.ok) {
      return loaded;
    }
    return toolSuccess(tool, { asset: loaded.value }, false);
  }

  const assetNumber = parsed.value.assetNumber;
  const loaded = await callService(tool, () =>
    dependencies.assetsSearchService.list({
      search: assetNumber,
      sort: 'relevance',
    }),
  );
  if (!loaded.ok) {
    return loaded;
  }
  const match = loaded.value.items.find(
    (item) => item.assetNumber.toLowerCase() === assetNumber.toLowerCase(),
  );
  if (!match) {
    return toolFailure(tool, 'ASSET_NOT_FOUND', 'Asset not found.');
  }
  return toolSuccess(tool, { asset: match }, false);
}

async function handleListCategories(
  dependencies: AssistantReadToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantReadToolResult> {
  const tool = LIST_CATEGORIES_TOOL;
  const contextError = checkContext(tool, context);
  if (contextError) {
    return contextError;
  }
  const prepared = prepareArguments(tool, input);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(tool, prepared.value, NO_FIELDS);
  if (unknown) {
    return unknown;
  }

  const loaded = await callService(tool, () =>
    dependencies.categoriesService.listOptions(),
  );
  if (!loaded.ok) {
    return loaded;
  }

  const isEmpty = loaded.value.items.length === 0;
  return toolSuccess(
    tool,
    loaded.value,
    isEmpty,
    isEmpty ? 'No categories found.' : undefined,
  );
}

async function handleGetDashboardIndicators(
  dependencies: AssistantReadToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantReadToolResult> {
  const tool = GET_DASHBOARD_INDICATORS_TOOL;
  const contextError = checkContext(tool, context);
  if (contextError) {
    return contextError;
  }
  const prepared = prepareArguments(tool, input);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(tool, prepared.value, NO_FIELDS);
  if (unknown) {
    return unknown;
  }

  const loaded = await callService(tool, () =>
    dependencies.dashboardService.getSummary(),
  );
  if (!loaded.ok) {
    return loaded;
  }

  const isEmpty = loaded.value.total === 0;
  return toolSuccess(
    tool,
    loaded.value,
    isEmpty,
    isEmpty
      ? 'No active assets exist; all indicator counts are zero.'
      : undefined,
  );
}

async function handleListMapAssets(
  dependencies: AssistantReadToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantReadToolResult> {
  const tool = LIST_MAP_ASSETS_TOOL;
  const contextError = checkContext(tool, context);
  if (contextError) {
    return contextError;
  }
  const prepared = prepareArguments(tool, input);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(
    tool,
    prepared.value,
    LIST_MAP_ASSETS_FIELDS,
  );
  if (unknown) {
    return unknown;
  }
  const parsed = parseAssetMapQuery(tool, prepared.value);
  if (!parsed.ok) {
    return parsed;
  }

  const loaded = await callService(tool, () =>
    dependencies.assetsSearchService.map(parsed.value),
  );
  if (!loaded.ok) {
    return loaded;
  }

  const isEmpty = loaded.value.items.length === 0;
  return toolSuccess(
    tool,
    loaded.value,
    isEmpty,
    isEmpty ? 'No map assets matched the criteria.' : undefined,
  );
}

export const ASSISTANT_LIST_ASSETS_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    search: {
      type: 'string',
      description:
        'Partial case-insensitive asset name or asset-number search; Arabic/English normalization and matching are applied by the existing asset service.',
    },
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Category id filter.',
    },
    status: {
      type: 'string',
      enum: [...ASSET_STATUS_VALUES],
      description: 'Asset status filter.',
    },
    from: {
      type: 'string',
      description:
        'Inclusive start registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
    },
    to: {
      type: 'string',
      description:
        'Inclusive end registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
    },
    sort: {
      type: 'string',
      enum: [...ASSET_LIST_SORT_VALUES],
      description:
        'Sort column or relevance (default created_at). Explicit column sorts override relevance; relevance matches exact, then prefix, then partial.',
    },
    order: {
      type: 'string',
      enum: [...ASSET_LIST_ORDER_VALUES],
      description: 'Sort direction (default desc); ignored for relevance.',
    },
    page: {
      type: 'integer',
      minimum: 1,
      description:
        '1-based page number; page size is fixed at 10 and an out-of-range page clamps to the last page.',
    },
  },
};

export const ASSISTANT_GET_ASSET_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
      description: 'Asset id (UUID). Provide exactly one of id or assetNumber.',
    },
    assetNumber: {
      type: 'string',
      description:
        'Exact asset number such as AST-000001. Provide exactly one of id or assetNumber.',
    },
  },
};

export const ASSISTANT_LIST_CATEGORIES_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = {
  type: 'object',
  additionalProperties: false,
  properties: {},
};

export const ASSISTANT_GET_DASHBOARD_INDICATORS_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = {
  type: 'object',
  additionalProperties: false,
  properties: {},
};

export const ASSISTANT_LIST_MAP_ASSETS_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = {
  type: 'object',
  additionalProperties: false,
  properties: {
    search: {
      type: 'string',
      description:
        'Partial case-insensitive asset name or asset-number search; Arabic/English normalization and matching are applied by the existing asset service.',
    },
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Category id filter.',
    },
    status: {
      type: 'string',
      enum: [...ASSET_STATUS_VALUES],
      description: 'Asset status filter.',
    },
    from: {
      type: 'string',
      description:
        'Inclusive start registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
    },
    to: {
      type: 'string',
      description:
        'Inclusive end registration date as YYYY-MM-DD in Asia/Riyadh time (UTC+3).',
    },
  },
};

const LIST_ASSETS_DESCRIPTION =
  'Search and list non-deleted GeoWathiq assets with the registry rules: partial case-insensitive name or asset-number search with Arabic/English normalization, category/status/inclusive Asia/Riyadh registration-date filters combined with AND, sorting, and fixed 10-row pagination. Out-of-range pages clamp to the last page; results include meta.page, meta.pageSize, meta.total, and meta.totalPages, and isEmpty with a message when zero assets match.';

const GET_ASSET_DESCRIPTION =
  'Get one non-deleted GeoWathiq asset by UUID id or exact asset number (provide exactly one). Returns the asset name, asset number, category, status, location, photo URL, notes, and timestamps.';

const LIST_CATEGORIES_DESCRIPTION =
  'List every GeoWathiq asset category with its asset count, bilingual names, description, and timestamps using the complete unpaginated category options feed. isEmpty and a message are returned when no categories exist.';

const GET_DASHBOARD_INDICATORS_DESCRIPTION =
  'Get live non-deleted GeoWathiq dashboard indicators: total assets, per-category counts for every category in deterministic order, and per-status counts for good, needs_maintenance, and out_of_service in fixed order with zeros included. isEmpty and a message are returned when the total is zero.';

const LIST_MAP_ASSETS_DESCRIPTION =
  'List every non-deleted GeoWathiq asset matching map search and category/status/inclusive Asia/Riyadh registration-date filters using the shared asset search rules, returned as minimal map marker fields (id, assetNumber, name, status, categoryId, latitude, longitude). Unpaginated; isEmpty and a message are returned when no assets match.';

/** Builds the read-tool handler map bound to the existing module services. */
export function createAssistantReadToolHandlers(
  dependencies: AssistantReadToolDependencies,
): AssistantReadToolHandlers {
  return Object.freeze({
    [LIST_ASSETS_TOOL]: (input: unknown, context: AssistantToolContext) =>
      handleListAssets(dependencies, input, context),
    [GET_ASSET_TOOL]: (input: unknown, context: AssistantToolContext) =>
      handleGetAsset(dependencies, input, context),
    [LIST_CATEGORIES_TOOL]: (input: unknown, context: AssistantToolContext) =>
      handleListCategories(dependencies, input, context),
    [GET_DASHBOARD_INDICATORS_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleGetDashboardIndicators(dependencies, input, context),
    [LIST_MAP_ASSETS_TOOL]: (input: unknown, context: AssistantToolContext) =>
      handleListMapAssets(dependencies, input, context),
  });
}

/** Builds the model-facing read tool definitions for the five handlers. */
export function createAssistantReadToolDefinitions(
  handlers: AssistantReadToolHandlers,
): readonly AssistantReadToolDefinition[] {
  return Object.freeze([
    Object.freeze({
      name: LIST_ASSETS_TOOL,
      description: LIST_ASSETS_DESCRIPTION,
      inputSchema: ASSISTANT_LIST_ASSETS_INPUT_SCHEMA,
      handler: handlers[LIST_ASSETS_TOOL],
    }),
    Object.freeze({
      name: GET_ASSET_TOOL,
      description: GET_ASSET_DESCRIPTION,
      inputSchema: ASSISTANT_GET_ASSET_INPUT_SCHEMA,
      handler: handlers[GET_ASSET_TOOL],
    }),
    Object.freeze({
      name: LIST_CATEGORIES_TOOL,
      description: LIST_CATEGORIES_DESCRIPTION,
      inputSchema: ASSISTANT_LIST_CATEGORIES_INPUT_SCHEMA,
      handler: handlers[LIST_CATEGORIES_TOOL],
    }),
    Object.freeze({
      name: GET_DASHBOARD_INDICATORS_TOOL,
      description: GET_DASHBOARD_INDICATORS_DESCRIPTION,
      inputSchema: ASSISTANT_GET_DASHBOARD_INDICATORS_INPUT_SCHEMA,
      handler: handlers[GET_DASHBOARD_INDICATORS_TOOL],
    }),
    Object.freeze({
      name: LIST_MAP_ASSETS_TOOL,
      description: LIST_MAP_ASSETS_DESCRIPTION,
      inputSchema: ASSISTANT_LIST_MAP_ASSETS_INPUT_SCHEMA,
      handler: handlers[LIST_MAP_ASSETS_TOOL],
    }),
  ]);
}

/** Convenience builder for all read definitions bound to the services. */
export function createAssistantReadTools(
  dependencies: AssistantReadToolDependencies,
): readonly AssistantReadToolDefinition[] {
  return createAssistantReadToolDefinitions(
    createAssistantReadToolHandlers(dependencies),
  );
}

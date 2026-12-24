import { HttpException } from '@nestjs/common';
import type { AssistantWriteProposalToolName } from '../agent/assistant-agent.allowlist';
import { AssistantActionType } from '../entities/assistant-pending-action.entity';
import type {
  AssistantToolContext,
  AssistantToolDefinition,
} from '../opencode/assistant-host.adapter';
import type { AssetsService } from '../../assets/assets.service';
import type { CategoriesService } from '../../categories/categories.service';
import type {
  AssistantPendingActionRecord,
  AssistantPendingActionsService,
} from '../services/assistant-pending-actions.service';
import {
  ASSET_NAME_MAX_LENGTH,
  ASSET_NAME_MIN_LENGTH,
  ASSET_NOTES_MAX_LENGTH,
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_AR_MAX_LENGTH,
  CATEGORY_NAME_AR_MIN_LENGTH,
  CATEGORY_NAME_EN_MAX_LENGTH,
  CATEGORY_NAME_EN_MIN_LENGTH,
} from '../../../common/validation/limits';
import {
  getAssetLocationError,
  getAssetNameError,
  getAssetNotesError,
  getCategoryDescriptionError,
  getCategoryNameArError,
  getCategoryNameEnError,
} from '../../../common/validation/rules';

/**
 * Model-callable write-proposal tools for the locked-down assistant
 * (TASK-070, PRD-050/051/052, TDR-027/028, ARCH-049/050).
 *
 * Every handler validates the requested asset or category operation with the
 * same shared validation rules and existing exported service reads used by the
 * screens, refuses Viewers, and creates exactly one server-side pending-action
 * proposal through `AssistantPendingActionsService.createProposal`. It never
 * mutates assets or categories, never calls confirm/cancel/execute, and never
 * trusts model-supplied identity, role, status, or pending-action state.
 */

export interface AssistantWriteProposalLocation {
  readonly latitude: number;
  readonly longitude: number;
}

export interface AssistantWriteProposalToolDependencies {
  readonly assetsService: Pick<AssetsService, 'getAsset'>;
  readonly categoriesService: Pick<CategoriesService, 'listAllCategories'>;
  readonly pendingActionsService: Pick<
    AssistantPendingActionsService,
    'createProposal'
  >;
}

export interface AssistantWriteProposalToolErrorDetail {
  readonly field: string;
  readonly code: string;
  readonly message: string;
}

export interface AssistantWriteProposalToolError {
  readonly code: string;
  readonly message: string;
  readonly details?: readonly AssistantWriteProposalToolErrorDetail[];
}

export type AssistantPendingActionView = Omit<
  AssistantPendingActionRecord,
  'userId'
>;

export interface AssistantWriteProposalToolSuccess {
  readonly ok: true;
  readonly tool: AssistantWriteProposalToolName;
  readonly requiresConfirmation: true;
  readonly pendingAction: AssistantPendingActionView;
  readonly message: string;
}

export interface AssistantWriteProposalToolFailure {
  readonly ok: false;
  readonly tool: AssistantWriteProposalToolName;
  readonly error: AssistantWriteProposalToolError;
}

export type AssistantWriteProposalToolResult =
  AssistantWriteProposalToolSuccess | AssistantWriteProposalToolFailure;

export type AssistantWriteProposalToolHandler = (
  input: unknown,
  context: AssistantToolContext,
) => Promise<AssistantWriteProposalToolResult>;

export type AssistantWriteProposalToolHandlers = Readonly<
  Record<AssistantWriteProposalToolName, AssistantWriteProposalToolHandler>
>;

export interface AssistantWriteProposalToolDefinition extends AssistantToolDefinition {
  readonly name: AssistantWriteProposalToolName;
  readonly handler: AssistantWriteProposalToolHandler;
}

type Failure = AssistantWriteProposalToolFailure;
type Parsed<T> = { readonly ok: true; readonly value: T } | Failure;
type AssetView = Awaited<ReturnType<AssetsService['getAsset']>>;
type CategoryView = Awaited<
  ReturnType<CategoriesService['listAllCategories']>
>[number];

const PROPOSE_ASSET_CREATE_TOOL =
  'propose_asset_create' satisfies AssistantWriteProposalToolName;
const PROPOSE_ASSET_UPDATE_TOOL =
  'propose_asset_update' satisfies AssistantWriteProposalToolName;
const PROPOSE_ASSET_STATUS_CHANGE_TOOL =
  'propose_asset_status_change' satisfies AssistantWriteProposalToolName;
const PROPOSE_ASSET_SOFT_DELETE_TOOL =
  'propose_asset_soft_delete' satisfies AssistantWriteProposalToolName;
const PROPOSE_CATEGORY_CREATE_TOOL =
  'propose_category_create' satisfies AssistantWriteProposalToolName;
const PROPOSE_CATEGORY_UPDATE_TOOL =
  'propose_category_update' satisfies AssistantWriteProposalToolName;
const PROPOSE_CATEGORY_DELETE_TOOL =
  'propose_category_delete' satisfies AssistantWriteProposalToolName;

const ASSET_STATUS_VALUES = [
  'good',
  'needs_maintenance',
  'out_of_service',
] as const;

type AssetStatusValue = (typeof ASSET_STATUS_VALUES)[number];

const VALID_ROLES: ReadonlySet<string> = new Set(['system_admin', 'viewer']);

const UUID_PATTERN =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;

/**
 * Identity, permission, conversation, pending-action state, and lifecycle
 * override keys are stripped from model arguments before validation. The
 * server-injected per-turn context is the only actor and conversation source.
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
  'pendingActionId',
  'pending_action_id',
  'actionId',
  'action_id',
  'proposalId',
  'proposal_id',
  'pendingStatus',
  'pending_status',
  'pendingActionStatus',
  'pending_action_status',
  'actionStatus',
  'action_status',
  'proposalStatus',
  'proposal_status',
  'approvalStatus',
  'approval_status',
  'pendingState',
  'pending_state',
  'pendingActionState',
  'pending_action_state',
  'confirmed',
  'approved',
  'executed',
  'bypass',
  'bypassConfirmation',
]);

const ASSET_CREATE_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'categoryId',
  'status',
  'location',
  'notes',
]);
const ASSET_UPDATE_FIELDS: ReadonlySet<string> = new Set([
  'assetId',
  'name',
  'categoryId',
  'status',
  'location',
  'notes',
]);
const ASSET_TARGET_ONLY_FIELDS: ReadonlySet<string> = new Set(['assetId']);
const ASSET_STATUS_FIELDS: ReadonlySet<string> = new Set(['assetId', 'status']);
const CATEGORY_CREATE_FIELDS: ReadonlySet<string> = new Set([
  'nameAr',
  'nameEn',
  'description',
]);
const CATEGORY_UPDATE_FIELDS: ReadonlySet<string> = new Set([
  'categoryId',
  'nameAr',
  'nameEn',
  'description',
]);
const CATEGORY_TARGET_ONLY_FIELDS: ReadonlySet<string> = new Set([
  'categoryId',
]);

const PROPOSAL_READY_MESSAGE =
  'Proposal prepared for confirmation. No data has been changed.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function isAssetStatus(value: unknown): value is AssetStatusValue {
  return (
    typeof value === 'string' &&
    (ASSET_STATUS_VALUES as readonly string[]).includes(value)
  );
}

function errorDetail(
  field: string,
  code: string,
  message: string,
): AssistantWriteProposalToolErrorDetail {
  return { field, code, message };
}

function toolFailure(
  tool: AssistantWriteProposalToolName,
  code: string,
  message: string,
  details?: readonly AssistantWriteProposalToolErrorDetail[],
): Failure {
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
  tool: AssistantWriteProposalToolName,
  details: readonly AssistantWriteProposalToolErrorDetail[],
): Failure {
  return toolFailure(tool, 'VALIDATION_FAILED', 'Validation failed', details);
}

function validationMessage(code: string): string {
  switch (code) {
    case 'ASSET_NAME_REQUIRED':
      return 'Asset name is required.';
    case 'ASSET_NAME_LENGTH':
      return `Asset name must be ${ASSET_NAME_MIN_LENGTH}-${ASSET_NAME_MAX_LENGTH} characters.`;
    case 'ASSET_NOTES_LENGTH':
      return `Asset notes must be at most ${ASSET_NOTES_MAX_LENGTH} characters.`;
    case 'LOCATION_REQUIRED':
      return 'Location is required and must include latitude and longitude.';
    case 'LOCATION_OUTSIDE_KSA':
      return 'Location must be inside the Saudi Arabia boundary.';
    case 'CATEGORY_NAME_AR_REQUIRED':
      return 'Arabic category name is required.';
    case 'CATEGORY_NAME_AR_LENGTH':
      return `Arabic category name must be ${CATEGORY_NAME_AR_MIN_LENGTH}-${CATEGORY_NAME_AR_MAX_LENGTH} characters.`;
    case 'CATEGORY_NAME_EN_REQUIRED':
      return 'English category name is required.';
    case 'CATEGORY_NAME_EN_LENGTH':
      return `English category name must be ${CATEGORY_NAME_EN_MIN_LENGTH}-${CATEGORY_NAME_EN_MAX_LENGTH} characters.`;
    case 'CATEGORY_DESCRIPTION_LENGTH':
      return `Category description must be at most ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters.`;
    default:
      return code;
  }
}

function pushDetail(
  details: AssistantWriteProposalToolErrorDetail[],
  field: string,
  code: string,
  message: string,
  explicitMessage?: string,
): void {
  details.push(errorDetail(field, code, explicitMessage ?? message));
}

function pushRuleError(
  details: AssistantWriteProposalToolErrorDetail[],
  field: string,
  code: string | null,
): void {
  if (code === null) {
    return;
  }
  pushDetail(details, field, code, validationMessage(code));
}

function hasValidContext(context: unknown): context is AssistantToolContext {
  if (!isRecord(context)) {
    return false;
  }
  return (
    typeof context.userId === 'string' &&
    context.userId.trim() !== '' &&
    typeof context.role === 'string' &&
    VALID_ROLES.has(context.role) &&
    isUuid(context.conversationId)
  );
}

function checkActor(
  tool: AssistantWriteProposalToolName,
  context: AssistantToolContext,
): Failure | null {
  if (!hasValidContext(context)) {
    return toolFailure(
      tool,
      'ASSISTANT_CONTEXT_INVALID',
      'A valid signed-in user context is required.',
    );
  }
  if (context.role !== 'system_admin') {
    return toolFailure(
      tool,
      'ACTION_NOT_ALLOWED_FOR_ROLE',
      'This action is not allowed for your role.',
    );
  }
  return null;
}

function prepareArguments(
  tool: AssistantWriteProposalToolName,
  input: unknown,
  acceptsStatusField: boolean,
): { readonly ok: true; readonly value: Record<string, unknown> } | Failure {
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
    Object.entries(input).filter(([key]) => {
      if (MODEL_AUTHORITY_KEYS.has(key)) {
        return false;
      }
      // Tools that do not take an asset status ignore a model-supplied
      // `status` instead of treating it as a pending-action or lifecycle state.
      if (key === 'status' && !acceptsStatusField) {
        return false;
      }
      return true;
    }),
  );
  return { ok: true, value };
}

function rejectUnknownFields(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): Failure | null {
  const details = Object.keys(value)
    .filter((key) => !allowed.has(key))
    .map((key) => errorDetail(key, 'UNKNOWN_FIELD', 'Unknown field.'));
  return details.length > 0 ? validationFailure(tool, details) : null;
}

interface PreparedToolCall {
  readonly ok: true;
  readonly value: Record<string, unknown>;
  readonly context: AssistantToolContext;
}

function prepareToolCall(
  tool: AssistantWriteProposalToolName,
  input: unknown,
  context: AssistantToolContext,
  allowedFields: ReadonlySet<string>,
  acceptsStatusField: boolean,
): PreparedToolCall | Failure {
  const actorError = checkActor(tool, context);
  if (actorError) {
    return actorError;
  }
  const prepared = prepareArguments(tool, input, acceptsStatusField);
  if (!prepared.ok) {
    return prepared;
  }
  const unknown = rejectUnknownFields(tool, prepared.value, allowedFields);
  if (unknown) {
    return unknown;
  }
  return { ok: true, value: prepared.value, context };
}

function parseUuidField(
  details: AssistantWriteProposalToolErrorDetail[],
  field: string,
  value: unknown,
  code: string,
): string | null {
  if (!isUuid(value)) {
    pushDetail(details, field, code, `${field} must be a valid UUID.`);
    return null;
  }
  return value;
}

function parseLocation(
  details: AssistantWriteProposalToolErrorDetail[],
  value: unknown,
): AssistantWriteProposalLocation | null {
  const error = getAssetLocationError(value);
  if (error) {
    pushDetail(details, 'location', error, validationMessage(error));
    return null;
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key !== 'latitude' && key !== 'longitude') {
      pushDetail(details, `location.${key}`, 'UNKNOWN_FIELD', 'Unknown field.');
    }
  }
  return {
    latitude: record.latitude as number,
    longitude: record.longitude as number,
  };
}

function parseAssetName(
  details: AssistantWriteProposalToolErrorDetail[],
  value: unknown,
): string | null {
  const error = getAssetNameError(value);
  if (error) {
    pushRuleError(details, 'name', error);
    return null;
  }
  return (value as string).trim();
}

function parseAssetStatus(
  details: AssistantWriteProposalToolErrorDetail[],
  value: unknown,
  required: boolean,
): AssetStatusValue | undefined {
  if (value === undefined) {
    if (required) {
      pushDetail(
        details,
        'status',
        'ASSET_STATUS_INVALID',
        'Invalid asset status.',
      );
    }
    return undefined;
  }
  if (!isAssetStatus(value)) {
    pushDetail(
      details,
      'status',
      'ASSET_STATUS_INVALID',
      'Invalid asset status.',
    );
    return undefined;
  }
  return value;
}

function normalizeCategoryDescription(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = (value as string).trim();
  return trimmed.length === 0 ? null : trimmed;
}

interface AssetCreatePayload {
  readonly name: string;
  readonly categoryId: string;
  readonly status: AssetStatusValue;
  readonly location: AssistantWriteProposalLocation;
  readonly notes: string | null;
}

interface AssetUpdatePayload {
  name?: string;
  categoryId?: string;
  status?: AssetStatusValue;
  location?: AssistantWriteProposalLocation;
  notes?: string | null;
}

interface AssetStatusPayload {
  readonly status: AssetStatusValue;
}

interface CategoryCreatePayload {
  readonly nameAr: string;
  readonly nameEn: string;
  readonly description: string | null;
}

interface CategoryUpdatePayload {
  nameAr?: string;
  nameEn?: string;
  description?: string | null;
}

function parseAssetCreatePayload(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
): Parsed<AssetCreatePayload> {
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const name = parseAssetName(details, value.name);
  const categoryId = parseUuidField(
    details,
    'categoryId',
    value.categoryId,
    'CATEGORY_ID_INVALID',
  );
  const status = parseAssetStatus(details, value.status, false) ?? 'good';
  const location =
    value.location === undefined
      ? null
      : parseLocation(details, value.location);
  if (value.location === undefined) {
    pushDetail(
      details,
      'location',
      'LOCATION_REQUIRED',
      validationMessage('LOCATION_REQUIRED'),
    );
  }
  const notesError =
    value.notes === undefined ? null : getAssetNotesError(value.notes);
  if (notesError) {
    pushRuleError(details, 'notes', notesError);
  }
  const notes =
    value.notes === undefined || notesError
      ? null
      : (value.notes as string | null);

  if (details.length > 0 || !name || !categoryId || !location) {
    return validationFailure(tool, details);
  }
  return {
    ok: true,
    value: {
      name,
      categoryId,
      status,
      location,
      notes,
    },
  };
}

function parseAssetUpdatePayload(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
): Parsed<{
  readonly assetId: string;
  readonly payload: AssetUpdatePayload;
}> {
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const assetId = parseUuidField(
    details,
    'assetId',
    value.assetId,
    'ID_INVALID',
  );
  const payload: AssetUpdatePayload = {};

  if (value.name !== undefined) {
    const name = parseAssetName(details, value.name);
    if (name !== null) {
      payload.name = name;
    }
  }
  if (value.categoryId !== undefined) {
    const categoryId = parseUuidField(
      details,
      'categoryId',
      value.categoryId,
      'CATEGORY_ID_INVALID',
    );
    if (categoryId !== null) {
      payload.categoryId = categoryId;
    }
  }
  if (value.status !== undefined) {
    const status = parseAssetStatus(details, value.status, false);
    if (status !== undefined) {
      payload.status = status;
    }
  }
  if (value.location !== undefined) {
    const location = parseLocation(details, value.location);
    if (location !== null) {
      payload.location = location;
    }
  }
  if (value.notes !== undefined) {
    const error = getAssetNotesError(value.notes);
    if (error) {
      pushRuleError(details, 'notes', error);
    } else {
      payload.notes = value.notes as string | null;
    }
  }

  const hasField =
    value.name !== undefined ||
    value.categoryId !== undefined ||
    value.status !== undefined ||
    value.location !== undefined ||
    value.notes !== undefined;
  if (!hasField) {
    pushDetail(
      details,
      'body',
      'AT_LEAST_ONE_FIELD_REQUIRED',
      'At least one of name, categoryId, status, location, or notes is required.',
    );
  }

  return details.length > 0 || assetId === null
    ? validationFailure(tool, details)
    : { ok: true, value: { assetId, payload } };
}

function parseAssetStatusPayload(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
): Parsed<{ readonly assetId: string; readonly payload: AssetStatusPayload }> {
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const assetId = parseUuidField(
    details,
    'assetId',
    value.assetId,
    'ID_INVALID',
  );
  const status = parseAssetStatus(details, value.status, true);
  if (details.length > 0 || assetId === null || status === undefined) {
    return validationFailure(tool, details);
  }
  return { ok: true, value: { assetId, payload: { status } } };
}

function parseCategoryCreatePayload(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
): Parsed<CategoryCreatePayload> {
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const nameArError = getCategoryNameArError(value.nameAr);
  pushRuleError(details, 'nameAr', nameArError);
  const nameEnError = getCategoryNameEnError(value.nameEn);
  pushRuleError(details, 'nameEn', nameEnError);
  const descriptionError = getCategoryDescriptionError(value.description);
  pushRuleError(details, 'description', descriptionError);

  if (details.length > 0 || nameArError || nameEnError || descriptionError) {
    return validationFailure(tool, details);
  }
  return {
    ok: true,
    value: {
      nameAr: (value.nameAr as string).trim(),
      nameEn: (value.nameEn as string).trim(),
      description: normalizeCategoryDescription(value.description),
    },
  };
}

function parseCategoryUpdatePayload(
  tool: AssistantWriteProposalToolName,
  value: Record<string, unknown>,
): Parsed<{
  readonly categoryId: string;
  readonly payload: CategoryUpdatePayload;
}> {
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const categoryId = parseUuidField(
    details,
    'categoryId',
    value.categoryId,
    'CATEGORY_ID_INVALID',
  );
  const payload: CategoryUpdatePayload = {};

  if (value.nameAr !== undefined) {
    const error = getCategoryNameArError(value.nameAr);
    if (error) {
      pushRuleError(details, 'nameAr', error);
    } else {
      payload.nameAr = (value.nameAr as string).trim();
    }
  }
  if (value.nameEn !== undefined) {
    const error = getCategoryNameEnError(value.nameEn);
    if (error) {
      pushRuleError(details, 'nameEn', error);
    } else {
      payload.nameEn = (value.nameEn as string).trim();
    }
  }
  if (value.description !== undefined) {
    const error = getCategoryDescriptionError(value.description);
    if (error) {
      pushRuleError(details, 'description', error);
    } else {
      payload.description = normalizeCategoryDescription(value.description);
    }
  }

  const hasField =
    value.nameAr !== undefined ||
    value.nameEn !== undefined ||
    value.description !== undefined;
  if (!hasField) {
    pushDetail(
      details,
      'body',
      'AT_LEAST_ONE_FIELD_REQUIRED',
      'At least one of nameAr, nameEn, or description is required.',
    );
  }

  return details.length > 0 || categoryId === null
    ? validationFailure(tool, details)
    : { ok: true, value: { categoryId, payload } };
}

function isErrorDetail(
  value: unknown,
): value is AssistantWriteProposalToolErrorDetail {
  return (
    isRecord(value) &&
    typeof value.field === 'string' &&
    typeof value.code === 'string' &&
    typeof value.message === 'string'
  );
}

/**
 * Maps fixed service error envelopes to safe tool errors while preserving
 * their real validation/business code and message. Unknown failures never
 * expose raw messages, SQL, paths, or stack traces.
 */
function mapServiceError(
  tool: AssistantWriteProposalToolName,
  error: unknown,
  fallbackMessage: string,
): Failure {
  if (error instanceof HttpException) {
    const response = error.getResponse();
    if (
      isRecord(response) &&
      typeof response.code === 'string' &&
      typeof response.message === 'string'
    ) {
      const details = Array.isArray(response.details)
        ? response.details.filter(isErrorDetail)
        : undefined;
      return toolFailure(tool, response.code, response.message, details);
    }
  }
  return toolFailure(tool, 'TOOL_EXECUTION_FAILED', fallbackMessage);
}

async function loadAsset(
  tool: AssistantWriteProposalToolName,
  dependencies: AssistantWriteProposalToolDependencies,
  assetId: string,
): Promise<{ readonly ok: true; readonly value: AssetView } | Failure> {
  try {
    return {
      ok: true,
      value: await dependencies.assetsService.getAsset(assetId),
    };
  } catch (error) {
    return mapServiceError(tool, error, 'Asset could not be loaded.');
  }
}

async function loadCategories(
  tool: AssistantWriteProposalToolName,
  dependencies: AssistantWriteProposalToolDependencies,
): Promise<
  { readonly ok: true; readonly value: readonly CategoryView[] } | Failure
> {
  try {
    return {
      ok: true,
      value: await dependencies.categoriesService.listAllCategories(),
    };
  } catch (error) {
    return mapServiceError(tool, error, 'Categories could not be loaded.');
  }
}

function findCategory(
  categories: readonly CategoryView[],
  categoryId: string,
): CategoryView | undefined {
  return categories.find((category) => category.id === categoryId);
}

function categoryNotFoundFailure(
  tool: AssistantWriteProposalToolName,
): Failure {
  return toolFailure(tool, 'CATEGORY_NOT_FOUND', 'Category not found');
}

function categoryArabicConflict(
  categories: readonly CategoryView[],
  nameAr: string,
  excludeCategoryId?: string,
): boolean {
  const target = nameAr.trim();
  return categories.some(
    (category) =>
      category.id !== excludeCategoryId && category.nameAr.trim() === target,
  );
}

function categoryEnglishConflict(
  categories: readonly CategoryView[],
  nameEn: string,
  excludeCategoryId?: string,
): boolean {
  const target = nameEn.trim().toLowerCase();
  return categories.some(
    (category) =>
      category.id !== excludeCategoryId &&
      category.nameEn.trim().toLowerCase() === target,
  );
}

function categoryNameTakenFailure(
  tool: AssistantWriteProposalToolName,
  nameAr?: string,
  nameEn?: string,
  categories?: readonly CategoryView[],
  excludeCategoryId?: string,
): Failure | null {
  if (
    nameAr !== undefined &&
    categories &&
    categoryArabicConflict(categories, nameAr, excludeCategoryId)
  ) {
    return toolFailure(
      tool,
      'CATEGORY_NAME_AR_TAKEN',
      'Arabic category name is already in use',
    );
  }
  if (
    nameEn !== undefined &&
    categories &&
    categoryEnglishConflict(categories, nameEn, excludeCategoryId)
  ) {
    return toolFailure(
      tool,
      'CATEGORY_NAME_EN_TAKEN',
      'English category name is already in use',
    );
  }
  return null;
}

function toPendingActionView(
  record: AssistantPendingActionRecord,
): AssistantPendingActionView {
  return {
    id: record.id,
    conversationId: record.conversationId,
    operation: record.operation,
    targetId: record.targetId,
    payload: record.payload,
    summary: record.summary,
    status: record.status,
    result: record.result,
    failureReason: record.failureReason,
    expiresAt: record.expiresAt,
    resolvedAt: record.resolvedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

interface ProposalInput {
  readonly userId: string;
  readonly conversationId: string;
  readonly operation: AssistantActionType;
  readonly targetId: string | null;
  readonly payload: Record<string, unknown>;
  readonly summary: string;
}

async function submitProposal(
  tool: AssistantWriteProposalToolName,
  dependencies: AssistantWriteProposalToolDependencies,
  input: ProposalInput,
): Promise<AssistantWriteProposalToolResult> {
  try {
    const record =
      await dependencies.pendingActionsService.createProposal(input);
    return {
      ok: true,
      tool,
      requiresConfirmation: true,
      pendingAction: toPendingActionView(record),
      message: PROPOSAL_READY_MESSAGE,
    };
  } catch (error) {
    return mapServiceError(
      tool,
      error,
      'The proposal could not be prepared; no data was changed.',
    );
  }
}

async function handleProposeAssetCreate(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_ASSET_CREATE_TOOL;
  const call = prepareToolCall(tool, input, context, ASSET_CREATE_FIELDS, true);
  if (!call.ok) {
    return call;
  }
  const parsed = parseAssetCreatePayload(tool, call.value);
  if (!parsed.ok) {
    return parsed;
  }

  const loadedCategories = await loadCategories(tool, dependencies);
  if (!loadedCategories.ok) {
    return loadedCategories;
  }
  const category = findCategory(
    loadedCategories.value,
    parsed.value.categoryId,
  );
  if (!category) {
    return categoryNotFoundFailure(tool);
  }

  const payload: AssetCreatePayload = parsed.value;
  const summary = `Create asset "${payload.name}" in category "${category.nameEn}" (${category.nameAr}) with status "${payload.status}" at location (${payload.location.latitude}, ${payload.location.longitude}) and notes ${
    payload.notes === null ? 'none' : `"${payload.notes}"`
  }.`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.AssetCreate,
    targetId: null,
    payload: { ...payload },
    summary,
  });
}

async function handleProposeAssetUpdate(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_ASSET_UPDATE_TOOL;
  const call = prepareToolCall(tool, input, context, ASSET_UPDATE_FIELDS, true);
  if (!call.ok) {
    return call;
  }
  const parsed = parseAssetUpdatePayload(tool, call.value);
  if (!parsed.ok) {
    return parsed;
  }
  const { assetId, payload } = parsed.value;

  const loadedAsset = await loadAsset(tool, dependencies, assetId);
  if (!loadedAsset.ok) {
    return loadedAsset;
  }
  const asset = loadedAsset.value;

  let categoryForPayload: CategoryView | undefined;
  if (payload.categoryId !== undefined) {
    const loadedCategories = await loadCategories(tool, dependencies);
    if (!loadedCategories.ok) {
      return loadedCategories;
    }
    categoryForPayload = findCategory(
      loadedCategories.value,
      payload.categoryId,
    );
    if (!categoryForPayload) {
      return categoryNotFoundFailure(tool);
    }
  }

  const changes: string[] = [];
  if (payload.name !== undefined) {
    changes.push(`name = "${payload.name}"`);
  }
  if (payload.categoryId !== undefined) {
    if (!categoryForPayload) {
      return categoryNotFoundFailure(tool);
    }
    changes.push(
      `category = "${categoryForPayload.nameEn}" (${categoryForPayload.nameAr})`,
    );
  }
  if (payload.status !== undefined) {
    changes.push(`status = "${payload.status}"`);
  }
  if (payload.location !== undefined) {
    changes.push(
      `location = (${payload.location.latitude}, ${payload.location.longitude})`,
    );
  }
  if (payload.notes !== undefined) {
    changes.push(
      `notes = ${payload.notes === null ? 'none' : `"${payload.notes}"`}`,
    );
  }
  const summary = `Update asset ${asset.assetNumber} ("${asset.name}"): ${changes.join('; ')}.`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.AssetUpdate,
    targetId: assetId,
    payload: { ...payload },
    summary,
  });
}

async function handleProposeAssetStatusChange(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_ASSET_STATUS_CHANGE_TOOL;
  const call = prepareToolCall(tool, input, context, ASSET_STATUS_FIELDS, true);
  if (!call.ok) {
    return call;
  }
  const parsed = parseAssetStatusPayload(tool, call.value);
  if (!parsed.ok) {
    return parsed;
  }

  const loadedAsset = await loadAsset(tool, dependencies, parsed.value.assetId);
  if (!loadedAsset.ok) {
    return loadedAsset;
  }
  const asset = loadedAsset.value;
  const summary = `Change asset ${asset.assetNumber} ("${asset.name}") status from "${asset.status}" to "${parsed.value.payload.status}".`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.AssetStatusChange,
    targetId: parsed.value.assetId,
    payload: { ...parsed.value.payload },
    summary,
  });
}

async function handleProposeAssetSoftDelete(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_ASSET_SOFT_DELETE_TOOL;
  const call = prepareToolCall(
    tool,
    input,
    context,
    ASSET_TARGET_ONLY_FIELDS,
    false,
  );
  if (!call.ok) {
    return call;
  }
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const assetId = parseUuidField(
    details,
    'assetId',
    call.value.assetId,
    'ID_INVALID',
  );
  if (details.length > 0 || assetId === null) {
    return validationFailure(tool, details);
  }

  const loadedAsset = await loadAsset(tool, dependencies, assetId);
  if (!loadedAsset.ok) {
    return loadedAsset;
  }
  const asset = loadedAsset.value;
  const summary = `Soft-delete asset ${asset.assetNumber} ("${asset.name}"); the record is retained but hidden from active views.`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.AssetSoftDelete,
    targetId: assetId,
    payload: {},
    summary,
  });
}

async function handleProposeCategoryCreate(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_CATEGORY_CREATE_TOOL;
  const call = prepareToolCall(
    tool,
    input,
    context,
    CATEGORY_CREATE_FIELDS,
    false,
  );
  if (!call.ok) {
    return call;
  }
  const parsed = parseCategoryCreatePayload(tool, call.value);
  if (!parsed.ok) {
    return parsed;
  }

  const loadedCategories = await loadCategories(tool, dependencies);
  if (!loadedCategories.ok) {
    return loadedCategories;
  }
  const conflict = categoryNameTakenFailure(
    tool,
    parsed.value.nameAr,
    parsed.value.nameEn,
    loadedCategories.value,
  );
  if (conflict) {
    return conflict;
  }

  const payload = parsed.value;
  const summary = `Create category "${payload.nameAr}" / "${payload.nameEn}" with description ${
    payload.description === null ? 'none' : `"${payload.description}"`
  }.`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.CategoryCreate,
    targetId: null,
    payload: { ...payload },
    summary,
  });
}

async function handleProposeCategoryUpdate(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_CATEGORY_UPDATE_TOOL;
  const call = prepareToolCall(
    tool,
    input,
    context,
    CATEGORY_UPDATE_FIELDS,
    false,
  );
  if (!call.ok) {
    return call;
  }
  const parsed = parseCategoryUpdatePayload(tool, call.value);
  if (!parsed.ok) {
    return parsed;
  }
  const { categoryId, payload } = parsed.value;

  const loadedCategories = await loadCategories(tool, dependencies);
  if (!loadedCategories.ok) {
    return loadedCategories;
  }
  const category = findCategory(loadedCategories.value, categoryId);
  if (!category) {
    return categoryNotFoundFailure(tool);
  }
  const conflict = categoryNameTakenFailure(
    tool,
    payload.nameAr,
    payload.nameEn,
    loadedCategories.value,
    categoryId,
  );
  if (conflict) {
    return conflict;
  }

  const changes: string[] = [];
  if (payload.nameAr !== undefined) {
    changes.push(`nameAr = "${payload.nameAr}"`);
  }
  if (payload.nameEn !== undefined) {
    changes.push(`nameEn = "${payload.nameEn}"`);
  }
  if (payload.description !== undefined) {
    changes.push(
      `description = ${
        payload.description === null ? 'none' : `"${payload.description}"`
      }`,
    );
  }
  const summary = `Update category "${category.nameAr}" / "${category.nameEn}": ${changes.join('; ')}.`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.CategoryUpdate,
    targetId: categoryId,
    payload: { ...payload },
    summary,
  });
}

async function handleProposeCategoryDelete(
  dependencies: AssistantWriteProposalToolDependencies,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantWriteProposalToolResult> {
  const tool = PROPOSE_CATEGORY_DELETE_TOOL;
  const call = prepareToolCall(
    tool,
    input,
    context,
    CATEGORY_TARGET_ONLY_FIELDS,
    false,
  );
  if (!call.ok) {
    return call;
  }
  const details: AssistantWriteProposalToolErrorDetail[] = [];
  const categoryId = parseUuidField(
    details,
    'categoryId',
    call.value.categoryId,
    'CATEGORY_ID_INVALID',
  );
  if (details.length > 0 || categoryId === null) {
    return validationFailure(tool, details);
  }

  const loadedCategories = await loadCategories(tool, dependencies);
  if (!loadedCategories.ok) {
    return loadedCategories;
  }
  const category = findCategory(loadedCategories.value, categoryId);
  if (!category) {
    return categoryNotFoundFailure(tool);
  }
  if (category.assetCount > 0) {
    return toolFailure(
      tool,
      'CATEGORY_IN_USE',
      'Category is in use by assets, including deleted assets, and cannot be deleted',
    );
  }

  const summary = `Delete category "${category.nameAr}" / "${category.nameEn}".`;

  return submitProposal(tool, dependencies, {
    userId: call.context.userId,
    conversationId: call.context.conversationId,
    operation: AssistantActionType.CategoryDelete,
    targetId: categoryId,
    payload: {},
    summary,
  });
}

const LOCATION_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    latitude: {
      type: 'number',
      description: 'WGS 84 latitude inside the Saudi Arabia boundary.',
    },
    longitude: {
      type: 'number',
      description: 'WGS 84 longitude inside the Saudi Arabia boundary.',
    },
  },
  required: ['latitude', 'longitude'],
});

const ASSET_STATUS_SCHEMA = Object.freeze({
  type: 'string',
  enum: [...ASSET_STATUS_VALUES],
});

const NOTES_SCHEMA = Object.freeze({
  type: ['string', 'null'],
  description:
    'Optional notes, at most 1,000 code points; null or omitted means none and null clears existing notes on update.',
});

const DESCRIPTION_SCHEMA = Object.freeze({
  type: ['string', 'null'],
  description:
    'Optional category description, at most 500 code points; null or blank clears it.',
});

export const ASSISTANT_PROPOSE_ASSET_CREATE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    name: {
      type: 'string',
      description: 'Asset name, trimmed, 1-100 code points.',
    },
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing asset category id.',
    },
    status: ASSET_STATUS_SCHEMA,
    location: LOCATION_SCHEMA,
    notes: NOTES_SCHEMA,
  },
  required: ['name', 'categoryId', 'location'],
});

export const ASSISTANT_PROPOSE_ASSET_UPDATE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    assetId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing non-deleted asset id to update.',
    },
    name: {
      type: 'string',
      description: 'New asset name, trimmed, 1-100 code points.',
    },
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing asset category id.',
    },
    status: ASSET_STATUS_SCHEMA,
    location: LOCATION_SCHEMA,
    notes: NOTES_SCHEMA,
  },
  required: ['assetId'],
});

export const ASSISTANT_PROPOSE_ASSET_STATUS_CHANGE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    assetId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing non-deleted asset id.',
    },
    status: ASSET_STATUS_SCHEMA,
  },
  required: ['assetId', 'status'],
});

export const ASSISTANT_PROPOSE_ASSET_SOFT_DELETE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    assetId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing non-deleted asset id to soft-delete.',
    },
  },
  required: ['assetId'],
});

export const ASSISTANT_PROPOSE_CATEGORY_CREATE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    nameAr: {
      type: 'string',
      description: 'Arabic category name, trimmed, 1-100 code points.',
    },
    nameEn: {
      type: 'string',
      description: 'English category name, trimmed, 1-100 code points.',
    },
    description: DESCRIPTION_SCHEMA,
  },
  required: ['nameAr', 'nameEn'],
});

export const ASSISTANT_PROPOSE_CATEGORY_UPDATE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing category id to update.',
    },
    nameAr: {
      type: 'string',
      description: 'New Arabic category name, trimmed, 1-100 code points.',
    },
    nameEn: {
      type: 'string',
      description: 'New English category name, trimmed, 1-100 code points.',
    },
    description: DESCRIPTION_SCHEMA,
  },
  required: ['categoryId'],
});

export const ASSISTANT_PROPOSE_CATEGORY_DELETE_INPUT_SCHEMA: Readonly<
  Record<string, unknown>
> = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    categoryId: {
      type: 'string',
      format: 'uuid',
      description: 'Existing unused category id to delete.',
    },
  },
  required: ['categoryId'],
});

/** Builds the handler map bound to the existing read and proposal services. */
export function createAssistantWriteProposalToolHandlers(
  dependencies: AssistantWriteProposalToolDependencies,
): AssistantWriteProposalToolHandlers {
  return Object.freeze({
    [PROPOSE_ASSET_CREATE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeAssetCreate(dependencies, input, context),
    [PROPOSE_ASSET_UPDATE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeAssetUpdate(dependencies, input, context),
    [PROPOSE_ASSET_STATUS_CHANGE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeAssetStatusChange(dependencies, input, context),
    [PROPOSE_ASSET_SOFT_DELETE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeAssetSoftDelete(dependencies, input, context),
    [PROPOSE_CATEGORY_CREATE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeCategoryCreate(dependencies, input, context),
    [PROPOSE_CATEGORY_UPDATE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeCategoryUpdate(dependencies, input, context),
    [PROPOSE_CATEGORY_DELETE_TOOL]: (
      input: unknown,
      context: AssistantToolContext,
    ) => handleProposeCategoryDelete(dependencies, input, context),
  });
}

/** Builds the model-facing write-proposal tool definitions. */
export function createAssistantWriteProposalToolDefinitions(
  handlers: AssistantWriteProposalToolHandlers,
): readonly AssistantWriteProposalToolDefinition[] {
  return Object.freeze([
    Object.freeze({
      name: PROPOSE_ASSET_CREATE_TOOL,
      description:
        'Validate a request to create an asset and prepare a pending-action proposal for explicit user confirmation. No asset is created until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_ASSET_CREATE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_ASSET_CREATE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_ASSET_UPDATE_TOOL,
      description:
        'Validate a request to edit an existing asset and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_ASSET_UPDATE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_ASSET_UPDATE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_ASSET_STATUS_CHANGE_TOOL,
      description:
        'Validate a request to change an existing asset status and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_ASSET_STATUS_CHANGE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_ASSET_STATUS_CHANGE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_ASSET_SOFT_DELETE_TOOL,
      description:
        'Validate a request to soft-delete an existing asset and prepare a pending-action proposal for explicit user confirmation. No asset data changes until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_ASSET_SOFT_DELETE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_ASSET_SOFT_DELETE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_CATEGORY_CREATE_TOOL,
      description:
        'Validate a request to create a category and prepare a pending-action proposal for explicit user confirmation. No category is created until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_CATEGORY_CREATE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_CATEGORY_CREATE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_CATEGORY_UPDATE_TOOL,
      description:
        'Validate a request to edit an existing category and prepare a pending-action proposal for explicit user confirmation. No category data changes until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_CATEGORY_UPDATE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_CATEGORY_UPDATE_TOOL],
    }),
    Object.freeze({
      name: PROPOSE_CATEGORY_DELETE_TOOL,
      description:
        'Validate a request to delete an unused category and prepare a pending-action proposal for explicit user confirmation. No category data changes until the user confirms outside the model.',
      inputSchema: ASSISTANT_PROPOSE_CATEGORY_DELETE_INPUT_SCHEMA,
      handler: handlers[PROPOSE_CATEGORY_DELETE_TOOL],
    }),
  ]);
}

/** Convenience builder for all write-proposal definitions. */
export function createAssistantWriteProposalTools(
  dependencies: AssistantWriteProposalToolDependencies,
): readonly AssistantWriteProposalToolDefinition[] {
  return createAssistantWriteProposalToolDefinitions(
    createAssistantWriteProposalToolHandlers(dependencies),
  );
}

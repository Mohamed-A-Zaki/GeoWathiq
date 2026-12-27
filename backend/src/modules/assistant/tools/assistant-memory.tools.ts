import { countCodePoints } from '../../../common/validation/rules';
import type { AssistantMemoryToolName } from '../agent/assistant-agent.allowlist';
import type {
  AssistantToolContext,
  AssistantToolDefinition,
} from '../groq/assistant-host.adapter';
import {
  ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH,
  AssistantMemoryReadError,
  type AssistantMemoryService,
} from '../services/assistant-memory.service';

/**
 * Model-callable shared-memory tools (`remember` and `forget`) for the
 * locked-down assistant (TDR-030, TDR-032, ARCH-049, ARCH-050).
 *
 * The handlers are thin adapters over `AssistantMemoryService`: the acting
 * user always comes from the server-injected per-turn tool context, never
 * from model arguments, and memory content or secrets are never logged or
 * echoed back in tool results.
 */

/** Maximum size of one remembered fact or forget query in code points. */
export const ASSISTANT_MEMORY_ITEM_MAX_LENGTH = 500;

const REMEMBER_TOOL_NAME = 'remember' satisfies AssistantMemoryToolName;
const FORGET_TOOL_NAME = 'forget' satisfies AssistantMemoryToolName;

export const ASSISTANT_REMEMBER_TOOL_INPUT_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    fact: {
      type: 'string',
      description:
        'One short durable fact or preference the user stated or confirmed.',
      minLength: 1,
      maxLength: ASSISTANT_MEMORY_ITEM_MAX_LENGTH,
    },
  },
  required: ['fact'],
});

export const ASSISTANT_FORGET_TOOL_INPUT_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    item: {
      type: 'string',
      description: 'The remembered item text to remove from shared memory.',
      minLength: 1,
      maxLength: ASSISTANT_MEMORY_ITEM_MAX_LENGTH,
    },
  },
  required: ['item'],
});

export interface AssistantMemoryToolError {
  readonly code: string;
  readonly message: string;
}

export interface AssistantMemoryToolErrorResult {
  readonly ok: false;
  readonly tool: AssistantMemoryToolName;
  readonly error: AssistantMemoryToolError;
}

export interface AssistantRememberToolSuccessResult {
  readonly ok: true;
  readonly tool: 'remember';
  readonly status: 'remembered' | 'already_remembered';
  readonly message: string;
}

export interface AssistantForgetToolSuccessResult {
  readonly ok: true;
  readonly tool: 'forget';
  readonly removed: boolean;
  readonly message: string;
}

export type AssistantMemoryToolResult =
  | AssistantRememberToolSuccessResult
  | AssistantForgetToolSuccessResult
  | AssistantMemoryToolErrorResult;

export type AssistantMemoryToolHandler = (
  input: unknown,
  context: AssistantToolContext,
) => Promise<AssistantMemoryToolResult>;

export type AssistantMemoryToolHandlers = Readonly<
  Record<AssistantMemoryToolName, AssistantMemoryToolHandler>
>;

export interface AssistantMemoryToolDefinition extends AssistantToolDefinition {
  readonly name: AssistantMemoryToolName;
  readonly handler: AssistantMemoryToolHandler;
}

/** Only the owner-scoped memory methods the tools need from the service. */
export type AssistantMemoryToolService = Pick<
  AssistantMemoryService,
  'mutateSummary'
>;

function errorResult(
  tool: AssistantMemoryToolName,
  code: string,
  message: string,
): AssistantMemoryToolErrorResult {
  return {
    ok: false,
    tool,
    error: { code, message },
  };
}

function mutationFailureResult(
  tool: AssistantMemoryToolName,
  error: unknown,
): AssistantMemoryToolErrorResult {
  if (error instanceof AssistantMemoryReadError) {
    return errorResult(
      tool,
      'MEMORY_READ_FAILED',
      'Assistant memory could not be read; no memory was changed.',
    );
  }
  return errorResult(
    tool,
    'MEMORY_UPDATE_FAILED',
    'Assistant memory could not be updated; no memory was changed.',
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeItemText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function comparisonText(line: string): string {
  return normalizeItemText(line.replace(/^\s*[-*•]\s+/, ''));
}

function summaryLines(summary: string): string[] {
  if (summary.trim() === '') {
    return [];
  }
  return summary.split(/\r?\n/);
}

function contextUserId(
  context: AssistantToolContext | null | undefined,
): string | null {
  const userId = context?.userId;
  if (typeof userId !== 'string' || userId.trim() === '') {
    return null;
  }
  return userId;
}

function readStringArgument(
  input: unknown,
  field: 'fact' | 'item',
): string | null {
  if (!isRecord(input)) {
    return null;
  }
  const value = input[field];
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = normalizeItemText(value);
  return normalized === '' ? null : normalized;
}

function tooLongResult(
  tool: AssistantMemoryToolName,
  field: 'fact' | 'item',
): AssistantMemoryToolErrorResult {
  return errorResult(
    tool,
    'ARGUMENT_TOO_LONG',
    `The "${field}" must be at most ${ASSISTANT_MEMORY_ITEM_MAX_LENGTH} characters.`,
  );
}

async function handleRemember(
  memoryService: AssistantMemoryToolService,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantMemoryToolResult> {
  const userId = contextUserId(context);
  if (!userId) {
    return errorResult(
      REMEMBER_TOOL_NAME,
      'MEMORY_CONTEXT_MISSING',
      'The signed-in user for this turn could not be determined; no memory was changed.',
    );
  }

  const fact = readStringArgument(input, 'fact');
  if (fact === null) {
    return errorResult(
      REMEMBER_TOOL_NAME,
      'INVALID_ARGUMENT',
      'remember requires a non-empty "fact" string.',
    );
  }
  if (countCodePoints(fact) > ASSISTANT_MEMORY_ITEM_MAX_LENGTH) {
    return tooLongResult(REMEMBER_TOOL_NAME, 'fact');
  }

  try {
    return await memoryService.mutateSummary<AssistantMemoryToolResult>(
      userId,
      (existing) => {
        const factComparison = comparisonText(fact).toLowerCase();
        const alreadyRemembered =
          factComparison !== '' &&
          summaryLines(existing).some(
            (line) => comparisonText(line).toLowerCase() === factComparison,
          );
        if (alreadyRemembered) {
          return {
            nextSummary: null,
            value: {
              ok: true,
              tool: REMEMBER_TOOL_NAME,
              status: 'already_remembered',
              message: 'This fact is already in shared assistant memory.',
            },
          };
        }

        const base = existing.trim();
        const nextSummary = base === '' ? fact : `${base}\n${fact}`;
        if (
          countCodePoints(nextSummary) > ASSISTANT_MEMORY_SUMMARY_MAX_LENGTH
        ) {
          return {
            nextSummary: null,
            value: errorResult(
              REMEMBER_TOOL_NAME,
              'MEMORY_FULL',
              'Shared assistant memory is full; forget an item or clear memory first.',
            ),
          };
        }

        return {
          nextSummary,
          value: {
            ok: true,
            tool: REMEMBER_TOOL_NAME,
            status: 'remembered',
            message: 'Saved to shared assistant memory.',
          },
        };
      },
    );
  } catch (error) {
    return mutationFailureResult(REMEMBER_TOOL_NAME, error);
  }
}

async function handleForget(
  memoryService: AssistantMemoryToolService,
  input: unknown,
  context: AssistantToolContext,
): Promise<AssistantMemoryToolResult> {
  const userId = contextUserId(context);
  if (!userId) {
    return errorResult(
      FORGET_TOOL_NAME,
      'MEMORY_CONTEXT_MISSING',
      'The signed-in user for this turn could not be determined; no memory was changed.',
    );
  }

  const item = readStringArgument(input, 'item');
  if (item === null) {
    return errorResult(
      FORGET_TOOL_NAME,
      'INVALID_ARGUMENT',
      'forget requires a non-empty "item" string.',
    );
  }
  if (countCodePoints(item) > ASSISTANT_MEMORY_ITEM_MAX_LENGTH) {
    return tooLongResult(FORGET_TOOL_NAME, 'item');
  }

  try {
    return await memoryService.mutateSummary<AssistantMemoryToolResult>(
      userId,
      (existing) => {
        const lines = summaryLines(existing);
        const comparisons = lines.map((line) =>
          comparisonText(line).toLowerCase(),
        );
        const query = comparisonText(item).toLowerCase();

        const matched = new Set<number>();
        if (query !== '') {
          comparisons.forEach((line, index) => {
            if (line === query) {
              matched.add(index);
            }
          });
          if (matched.size === 0) {
            comparisons.forEach((line, index) => {
              if (line !== '' && line.includes(query)) {
                matched.add(index);
              }
            });
          }
        }

        // The user may omit "is" when naming a saved fact. Only match an
        // entire, unique statement here. Do not drop words from the value.
        if (query && matched.size === 0) {
          const requested = query.replace(/^my /, '');
          const candidates: number[] = [];
          comparisons.forEach((line, index) => {
            const fact = line.replace(/^my /, '');
            const split = fact.indexOf(' is ');
            if (split <= 0 || fact.indexOf(' is ', split + 1) !== -1) return;
            const subject = fact.slice(0, split);
            const value = fact.slice(split + 4);
            if (value && requested === subject + ' ' + value) {
              candidates.push(index);
            }
          });
          if (candidates.length === 1) matched.add(candidates[0]);
        }

        if (matched.size === 0) {
          return {
            nextSummary: null,
            value: {
              ok: true,
              tool: FORGET_TOOL_NAME,
              removed: false,
              message: 'No matching remembered item was found.',
            },
          };
        }

        const remaining = lines
          .filter((_line, index) => !matched.has(index))
          .join('\n')
          .trim();

        return {
          nextSummary: remaining,
          value: {
            ok: true,
            tool: FORGET_TOOL_NAME,
            removed: true,
            message: 'Removed the matching item from shared assistant memory.',
          },
        };
      },
    );
  } catch (error) {
    return mutationFailureResult(FORGET_TOOL_NAME, error);
  }
}

/** Builds the `remember` and `forget` handler map bound to one memory service. */
export function createAssistantMemoryToolHandlers(
  memoryService: AssistantMemoryToolService,
): AssistantMemoryToolHandlers {
  return Object.freeze({
    [REMEMBER_TOOL_NAME]: (input: unknown, context: AssistantToolContext) =>
      handleRemember(memoryService, input, context),
    [FORGET_TOOL_NAME]: (input: unknown, context: AssistantToolContext) =>
      handleForget(memoryService, input, context),
  });
}

/** Builds the model-facing tool definitions for the two memory handlers. */
export function createAssistantMemoryToolDefinitions(
  handlers: AssistantMemoryToolHandlers,
): readonly AssistantMemoryToolDefinition[] {
  return Object.freeze([
    Object.freeze({
      name: REMEMBER_TOOL_NAME,
      description:
        'Save one short durable fact or preference the user explicitly asked you to remember in their shared assistant memory. Credential-like values are stripped by the server.',
      inputSchema: ASSISTANT_REMEMBER_TOOL_INPUT_SCHEMA,
      handler: handlers.remember,
    }),
    Object.freeze({
      name: FORGET_TOOL_NAME,
      description:
        "Remove one remembered item from the user's shared assistant memory by matching its text, and report whether an item was removed.",
      inputSchema: ASSISTANT_FORGET_TOOL_INPUT_SCHEMA,
      handler: handlers.forget,
    }),
  ]);
}

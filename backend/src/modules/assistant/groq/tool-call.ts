import { isUUID } from 'class-validator';
import { ASSISTANT_TOOL_CATALOG } from '../tools/assistant-tool-catalog';
import type { AssistantPromptInput } from './assistant-host.adapter';
import { type Call, record } from './groq-client';

// Validate the closed subset of JSON Schema used by the code-owned catalog.
function valid(value: unknown, schema: unknown): boolean {
  if (!record(schema)) return false;
  if (Array.isArray(schema.type))
    return schema.type.some((type: unknown) =>
      valid(value, { ...schema, type }),
    );
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return false;
  switch (schema.type) {
    case 'null':
      return value === null;
    case 'object': {
      const properties = schema.properties;
      if (!record(value) || !record(properties)) return false;
      if (
        Array.isArray(schema.required) &&
        schema.required.some((key: string) => !Object.hasOwn(value, key))
      )
        return false;
      return Object.entries(value).every(
        ([key, item]) =>
          Object.hasOwn(properties, key) && valid(item, properties[key]),
      );
    }
    case 'integer':
    case 'number':
      return (
        typeof value === 'number' &&
        Number.isFinite(value) &&
        (schema.type !== 'integer' || Number.isInteger(value)) &&
        (typeof schema.minimum !== 'number' || value >= schema.minimum)
      );
    case 'string':
      return (
        typeof value === 'string' &&
        (schema.format !== 'uuid' || isUUID(value)) &&
        (typeof schema.minLength !== 'number' ||
          value.length >= schema.minLength) &&
        (typeof schema.maxLength !== 'number' ||
          value.length <= schema.maxLength)
      );
    default:
      return false;
  }
}

export async function execute(
  call: Call,
  input: AssistantPromptInput,
): Promise<string> {
  const error = '{"error":{"code":"INVALID_TOOL_CALL"}}';
  const { name, arguments: raw } = call.function;
  const entry = ASSISTANT_TOOL_CATALOG.find((tool) => tool.name === name);
  const tool = input.tools?.find((item) => item.name === name);
  if (!entry || !tool || !input.context) return error;
  try {
    const args: unknown = JSON.parse(raw);
    if (!valid(args, entry.inputSchema)) return error;
    return JSON.stringify(await tool.handler(args, input.context)) ?? error;
  } catch {
    return error;
  }
}

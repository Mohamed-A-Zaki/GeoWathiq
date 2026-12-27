import { ASSISTANT_TOOL_CATALOG } from '../tools/assistant-tool-catalog';
import { ASSISTANT_AGENT_DEFINITION } from '../agent/assistant-agent.definition';
import { AssistantUnavailableError } from './assistant-host.adapter';

export const functions = ASSISTANT_TOOL_CATALOG.map(
  ({ name, description, inputSchema }) => ({
    type: 'function',
    function: { name, description, parameters: inputSchema },
  }),
);
export type Message = Record<string, unknown>;
export type Call = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};
export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function failed(): never {
  throw new AssistantUnavailableError('stream_failed');
}

async function* lines(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      if (buffer.length > 1024 * 1024) failed();
      let end: number;
      while ((end = buffer.indexOf('\n')) >= 0) {
        yield buffer.slice(0, end).trimEnd();
        buffer = buffer.slice(end + 1);
      }
      if (done) {
        if (buffer) yield buffer;
        return;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

// Never interpolate user text in the system message. Only an enum-like
// language label derived from the current message can cross that boundary.
function turnInstructions(message: string): string {
  const base = ASSISTANT_AGENT_DEFINITION.instructions;
  const prose = message.replace(
    /\b(?:AST[-\u2010\u2011]\d+|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\b/gi,
    '',
  );
  const letters = prose.match(/\p{Letter}/gu) ?? [];
  let balance = 0;
  for (const letter of letters) {
    if (/\p{Script=Arabic}/u.test(letter)) balance++;
    else if (/\p{Script=Latin}/u.test(letter)) balance--;
  }
  if (!balance) return base;
  const language = balance > 0 ? 'Arabic' : 'English';
  return (
    base +
    '\n\nReply language for this turn: ' +
    language +
    '. Write all explanatory text in this language, including after tool calls. Preserve record names and identifiers verbatim.'
  );
}

export async function* completion(
  model: string,
  key: string,
  messages: Message[],
  signal: AbortSignal,
  calls: Map<number, Call>,
  latestMessage: string,
) {
  try {
    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            {
              role: 'system',
              content: turnInstructions(latestMessage),
            },
            ...messages,
          ],
          tools: functions,
          tool_choice: 'auto',
        }),
      },
    );
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      failed();
    }
    let finish: unknown;
    for await (const line of lines(response.body)) {
      signal.throwIfAborted();
      if (!line || line.startsWith(':')) continue;
      if (!line.startsWith('data:')) failed();
      const data = line.slice(5).trim();
      if (data === '[DONE]') {
        if (finish !== (calls.size ? 'tool_calls' : 'stop')) failed();
        return;
      }
      const chunk: unknown = JSON.parse(data);
      if (!record(chunk) || chunk.error || !Array.isArray(chunk.choices))
        failed();
      if (!chunk.choices.length) continue;
      const choice: unknown = chunk.choices[0];
      if (finish || !record(choice) || !record(choice.delta)) failed();
      finish = choice.finish_reason;
      const { content, tool_calls: parts } = choice.delta;
      if (content != null) {
        if (typeof content !== 'string') failed();
        if (content) yield content;
      }
      if (parts == null) continue;
      if (!Array.isArray(parts)) failed();
      for (const part of parts as unknown[]) {
        if (
          !record(part) ||
          typeof part.index !== 'number' ||
          !Number.isInteger(part.index) ||
          part.index < 0 ||
          part.index >= 32
        )
          failed();
        const call: Call = calls.get(part.index) ?? {
          id: '',
          type: 'function',
          function: { name: '', arguments: '' },
        };
        if (part.id != null) {
          if (typeof part.id !== 'string' || (call.id && call.id !== part.id))
            failed();
          call.id = part.id;
        }
        if (!record(part.function)) failed();
        for (const field of ['name', 'arguments'] as const) {
          const fragment = part.function[field];
          if (fragment != null) {
            if (typeof fragment !== 'string') failed();
            call.function[field] += fragment;
          }
        }
        if (call.function.arguments.length > 65536) failed();
        calls.set(part.index, call);
      }
    }
    failed();
  } catch {
    failed();
  }
}

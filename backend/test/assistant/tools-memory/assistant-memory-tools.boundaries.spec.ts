import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const TOOLS_FILE = join(
  __dirname,
  '..',
  '..',
  '..',
  'src',
  'modules',
  'assistant',
  'tools',
  'assistant-memory.tools.ts',
);

describe('assistant memory tools boundaries', () => {
  const source = readFileSync(TOOLS_FILE, 'utf8');
  const imports = Array.from(
    source.matchAll(/from\s+['"]([^'"]+)['"]/g),
    (match) => match[1],
  );

  it('is a thin adapter over AssistantMemoryService with no repository, entity, TypeORM, or other-module imports', () => {
    expect(imports.sort()).toEqual(
      [
        '../../../common/validation/rules',
        '../agent/assistant-agent.allowlist',
        '../opencode/assistant-host.adapter',
        '../services/assistant-memory.service',
      ].sort(),
    );
    expect(source).not.toMatch(
      /\b(getRepository|DataSource|Repository|createQueryBuilder|EntityManager)\b/,
    );
    expect(source).not.toMatch(/\b(Logger|console)\b/);
    expect(source).not.toMatch(/['"]typeorm['"]/);
  });

  it('exposes no confirm, cancel, execute, approve, or non-memory tool operations', () => {
    expect(source).not.toMatch(
      /confirm_pending_action|cancel_pending_action|execute_pending_action|approve_pending_action/,
    );
    expect(source).not.toMatch(
      /list_assets|get_asset|list_categories|get_dashboard_indicators|list_map_assets|propose_/,
    );
  });
});

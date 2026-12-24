import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ASSISTANT_TOOL_ALLOWLIST } from '../../../src/modules/assistant/agent/assistant-agent.allowlist';

const TOOLS_FILE = join(
  __dirname,
  '..',
  '..',
  '..',
  'src',
  'modules',
  'assistant',
  'tools',
  'assistant-write-proposal.tools.ts',
);

describe('assistant write-proposal tools boundaries', () => {
  const source = readFileSync(TOOLS_FILE, 'utf8');
  const imports = Array.from(
    source.matchAll(/^import[\s\S]*?from\s+['"]([^'"]+)['"];/gm),
    (match) => match[1],
  );

  it('is a thin adapter over existing exported services and shared validation with no repository, entity, TypeORM, or cross-module entity imports', () => {
    expect(imports.sort()).toEqual(
      [
        '@nestjs/common',
        '../../../common/validation/limits',
        '../../../common/validation/rules',
        '../agent/assistant-agent.allowlist',
        '../entities/assistant-pending-action.entity',
        '../opencode/assistant-host.adapter',
        '../services/assistant-pending-actions.service',
        '../../assets/assets.service',
        '../../categories/categories.service',
      ].sort(),
    );

    expect(source).not.toMatch(
      /\b(getRepository|DataSource|EntityManager|Repository)\b/,
    );
    expect(source).not.toMatch(/\bcreateQueryBuilder\b/);
    expect(source).not.toMatch(/\.query\s*\(/);
    expect(source).not.toMatch(/['"]typeorm['"]/);
    expect(source).not.toMatch(
      /\b(SELECT|INSERT|UPDATE|DELETE|ALTER\s+TABLE|DROP\s+TABLE|CREATE\s+TABLE)\b/,
    );
    expect(source).not.toMatch(
      /assets\/(entities|data-access)|categories\/(entities|data-access)/,
    );
  });

  it('never calls a write method of the asset or category services or writes pending actions directly', () => {
    expect(source).not.toMatch(
      /\.(createAsset|updateAsset|deleteAsset|updateAssetPhoto|removeAssetPhoto|createCategory|updateCategory|deleteCategory)\s*\(/,
    );
    expect(source).not.toMatch(/\.(save|insert|update|delete|remove)\s*\(/);
    expect(source).not.toMatch(/pendingActionsService\.(?!createProposal\b)/);
  });

  it('exposes no confirm, cancel, execute, approve, or bypass operation and logs nothing', () => {
    expect(source).not.toMatch(
      /confirm_pending_action|cancel_pending_action|execute_pending_action|approve_pending_action/,
    );
    expect(source).not.toMatch(
      /\.(confirm|cancel|execute|approve|bypass)\s*\(/,
    );
    expect(source).not.toMatch(
      /name:\s*['"`][^'"`]*(confirm|cancel|execute|approve|bypass)/i,
    );
    expect(source).not.toMatch(/\b(Logger|console)\b/);
  });

  it('keeps confirm, cancel, execute, approve, and bypass out of every assistant tool module and the allowlist', () => {
    const toolsDirectory = dirname(TOOLS_FILE);
    const toolFiles = readdirSync(toolsDirectory).filter((file) =>
      file.endsWith('.ts'),
    );
    expect(toolFiles.length).toBeGreaterThanOrEqual(3);
    expect(toolFiles).toContain('assistant-write-proposal.tools.ts');

    for (const toolName of ASSISTANT_TOOL_ALLOWLIST) {
      expect(toolName).not.toMatch(/confirm|cancel|execute|approve|bypass/i);
    }

    for (const file of toolFiles) {
      const toolSource = readFileSync(join(toolsDirectory, file), 'utf8');
      expect(toolSource).not.toMatch(
        /name:\s*['"`][^'"`]*(confirm|cancel|execute|approve|bypass)/i,
      );
    }
  });
});

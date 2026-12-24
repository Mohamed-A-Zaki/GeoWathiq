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
  'assistant-read.tools.ts',
);

describe('assistant read tools boundaries', () => {
  const source = readFileSync(TOOLS_FILE, 'utf8');
  const imports = Array.from(
    source.matchAll(/from\s+['"]([^'"]+)['"]/g),
    (match) => match[1],
  );

  it('is a thin adapter over the existing exported module services with no repository, entity, raw SQL, or normalizer imports', () => {
    expect(imports.sort()).toEqual(
      [
        '@nestjs/common',
        '../agent/assistant-agent.allowlist',
        '../opencode/assistant-host.adapter',
        '../../assets/assets-search.service',
        '../../assets/assets.service',
        '../../categories/categories.service',
        '../../dashboard/dashboard.service',
      ].sort(),
    );

    expect(source).not.toMatch(
      /\b(getRepository|DataSource|EntityManager|Repository)\b/,
    );
    expect(source).not.toMatch(
      /\b(createQueryBuilder|normalizeAssetNameForSearch)\b/,
    );
    expect(source).not.toMatch(/\.query\s*\(/);
    expect(source).not.toMatch(/['"]typeorm['"]/);
    expect(source).not.toMatch(
      /\b(SELECT|INSERT|UPDATE|DELETE|ALTER\s+TABLE|DROP\s+TABLE|CREATE\s+TABLE)\b/,
    );
  });

  it('calls only read methods of the asset, category, and dashboard services', () => {
    expect(source).not.toMatch(
      /\.(createAsset|updateAsset|deleteAsset|updateAssetPhoto|removeAssetPhoto|createCategory|updateCategory|deleteCategory)\s*\(/,
    );
    expect(source).not.toMatch(/\.(save|insert|update|delete|remove)\s*\(/);
    expect(source).not.toMatch(
      /\b(SELECT|INSERT|UPDATE|DELETE|ALTER|DROP|GRANT|REVOKE)\b\s+/,
    );
  });

  it('exposes no confirm, cancel, execute, approve, write-proposal, or memory operations', () => {
    expect(source).not.toMatch(
      /confirm_pending_action|cancel_pending_action|execute_pending_action|approve_pending_action/,
    );
    expect(source).not.toMatch(/['"`](remember|forget|propose_[a-z_]+)['"`]/);
    expect(source).not.toMatch(
      /^\s*name:\s*['"`][^'"`]*(confirm|cancel|execute|approve|shell|bash|web|fetch)/im,
    );
  });
});

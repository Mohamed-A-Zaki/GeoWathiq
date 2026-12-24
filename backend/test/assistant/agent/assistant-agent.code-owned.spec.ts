import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SRC_ROOT = join(__dirname, '..', '..', '..', 'src');
const AGENT_DIR = join(SRC_ROOT, 'modules', 'assistant', 'agent');

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...sourceFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

function relativePosix(file: string): string {
  return relative(SRC_ROOT, file).split(sep).join('/');
}

const agentSourceFiles = sourceFiles(AGENT_DIR).map((file) => ({
  path: relativePosix(file),
  content: readFileSync(file, 'utf8'),
}));

const allSourceFiles = sourceFiles(SRC_ROOT).map((file) => ({
  path: relativePosix(file),
  content: readFileSync(file, 'utf8'),
}));

describe('assistant agent is code-owned with no runtime editing path', () => {
  it('loads the instructions and allowlist only from static source code', () => {
    expect(agentSourceFiles.length).toBeGreaterThanOrEqual(3);
    expect(agentSourceFiles.map((file) => file.path).sort()).toEqual([
      'modules/assistant/agent/assistant-agent.allowlist.ts',
      'modules/assistant/agent/assistant-agent.definition.ts',
      'modules/assistant/agent/assistant-agent.instructions.ts',
    ]);

    for (const file of agentSourceFiles) {
      expect(file.content).not.toMatch(/node:fs|from ['"]fs['"]/);
      expect(file.content).not.toMatch(/readFile(Sync)?\s*\(/);
      expect(file.content).not.toMatch(/process\.env/);
      expect(file.content).not.toMatch(/ConfigService/);
      expect(file.content).not.toMatch(
        /@Controller|@Body|@Query|@Post|@Put|@Patch|@Delete/,
      );
      expect(file.content).not.toMatch(/TypeOrmColumn|@Column|@Entity/);
    }
  });

  it('exposes no environment flag or configuration key for editing instructions or the allowlist', () => {
    const configSources = allSourceFiles.filter((file) =>
      file.path.startsWith('config/'),
    );
    expect(configSources.length).toBeGreaterThan(0);

    for (const file of configSources) {
      expect(file.content).not.toMatch(
        /ASSISTANT_(AGENT_INSTRUCTIONS|INSTRUCTIONS|PROMPT|ALLOWLIST|TOOLS)/i,
      );
      expect(file.content).not.toMatch(
        /assistant.*allowlist|allowlist.*assistant/i,
      );
    }
  });

  it('exposes no admin controller or entity field for runtime agent instructions or allowlist editing', () => {
    const controllers = allSourceFiles.filter((file) =>
      file.content.includes('@Controller'),
    );
    for (const controller of controllers) {
      expect(controller.content).not.toMatch(/instructions|allowlist/i);
    }

    const entitySources = allSourceFiles.filter((file) =>
      file.path.startsWith('modules/assistant/entities/'),
    );
    for (const entity of entitySources) {
      expect(entity.content).not.toMatch(
        /instructions|allowlist|allowedTools/i,
      );
    }
  });
});

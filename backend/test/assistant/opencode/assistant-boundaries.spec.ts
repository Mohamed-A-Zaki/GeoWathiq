import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SRC_ROOT = join(__dirname, '..', '..', '..', 'src');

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

describe('assistant module boundaries', () => {
  const files = sourceFiles(SRC_ROOT).map((file) => ({
    path: relativePosix(file),
    content: readFileSync(file, 'utf8'),
  }));

  it('imports @opencode/sdk only from the assistant OpenCode adapter directory', () => {
    const importers = files
      .filter((file) => /['"]@opencode\/sdk['"]/.test(file.content))
      .map((file) => file.path);

    expect(importers).toEqual([
      'modules/assistant/opencode/opencode-host.adapter.ts',
    ]);
  });

  it('keeps the SDK adapter free of child processes and HTTP listeners', () => {
    const adapter = files.find(
      (file) =>
        file.path === 'modules/assistant/opencode/opencode-host.adapter.ts',
    );
    expect(adapter).toBeDefined();
    expect(adapter!.content).not.toMatch(
      /from ['"](node:)?(child_process|net|http|https|dgram)['"]/,
    );
    expect(adapter!.content).not.toMatch(/\.listen\s*\(/);
    expect(adapter!.content).not.toMatch(/spawn\s*\(|exec\s*\(/);
  });

  it('wires the assistant module only from AppModule and no other feature module imports it', () => {
    const importers = files
      .filter((file) => !file.path.startsWith('modules/assistant/'))
      .filter((file) =>
        /modules\/assistant\/assistant\.module|['"]\.\.?\/assistant(\/|['"])/.test(
          file.content,
        ),
      )
      .map((file) => file.path);

    expect(importers).toEqual(['app.module.ts']);
  });

  it('keeps assistant files inside their module except config, common, and shared framework imports', () => {
    const assistantFiles = files.filter((file) =>
      file.path.startsWith('modules/assistant/'),
    );
    expect(assistantFiles.length).toBeGreaterThan(0);

    for (const file of assistantFiles) {
      const relativeImports = Array.from(
        file.content.matchAll(/from\s+['"](\.[^'"]+)['"]/g),
        (match) => match[1],
      );
      const resolvedPaths = relativeImports.map((specifier) =>
        join(file.path, '..', specifier).split(sep).join('/'),
      );
      for (const resolved of resolvedPaths) {
        expect(resolved).toMatch(/^(modules\/assistant\/|config\/|common\/)/);
      }
    }
  });
});

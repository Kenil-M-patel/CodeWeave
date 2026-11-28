import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { RepositoryScanner } from '../../src/capabilities/repository-scanner/scanner';

describe('RepositoryScanner (End-to-End)', () => {
  it('fails when repository path is invalid', async () => {
    const scanner = new RepositoryScanner();

    await expect(scanner.scan('')).rejects.toThrow(/Repository path cannot be empty/);
    await expect(scanner.scan('non-existent-folder-12345')).rejects.toThrow(/does not exist/);
  });

  it('scans a real repository: validates, discovers, prunes node_modules, collects size, and detects workspaces', async () => {
    const tmpDir = path.join(os.tmpdir(), `codeweave-scan-e2e-${Date.now()}`);

    // Create a mock monorepo structure:
    // tmpDir/
    //   pnpm-workspace.yaml
    //   .gitignore (ignores *.tmp)
    //   apps/
    //     web/
    //       package.json
    //       index.ts
    //       image.png (should be excluded)
    //   node_modules/ (should be PRUNED!)
    //     pkg/
    //       ignore-me.ts
    await fs.mkdir(path.join(tmpDir, 'apps', 'web'), { recursive: true });
    await fs.mkdir(path.join(tmpDir, 'node_modules', 'pkg'), { recursive: true });

    await fs.writeFile(
      path.join(tmpDir, 'pnpm-workspace.yaml'),
      'packages:\n  - "apps/*"\n'
    );
    await fs.writeFile(path.join(tmpDir, '.gitignore'), '*.tmp\n');
    await fs.writeFile(
      path.join(tmpDir, 'apps', 'web', 'package.json'),
      JSON.stringify({ name: '@mock/web' })
    );
    await fs.writeFile(path.join(tmpDir, 'apps', 'web', 'index.ts'), 'export const a = 1;');
    await fs.writeFile(path.join(tmpDir, 'apps', 'web', 'image.png'), 'fake image');
    await fs.writeFile(path.join(tmpDir, 'apps', 'web', 'cache.tmp'), 'fake cache');
    await fs.writeFile(path.join(tmpDir, 'node_modules', 'pkg', 'ignore-me.ts'), 'ignored');

    try {
      const scanner = new RepositoryScanner();
      const result = await scanner.scan(tmpDir);

      // 1. Repository metadata
      expect(result.repository.name).toBe(path.basename(tmpDir));
      expect(result.repository.rootPath).toBe(tmpDir);

      // 2. Workspaces detected
      expect(result.workspaces.length).toBe(1);
      expect(result.workspaces[0]?.name).toBe('@mock/web');
      expect(result.workspaces[0]?.path).toBe('apps/web');

      // 3. Files discovered & pruned:
      // - index.ts is included with real size!
      // - package.json is included!
      // - image.png is excluded (non-code extension)
      // - cache.tmp is excluded by .gitignore
      // - node_modules is pruned entirely!
      const relativeFiles = result.files.map((f) => f.relativePath).sort();
      expect(relativeFiles).toEqual(['apps/web/index.ts', 'apps/web/package.json']);

      // 4. File sizes are real (> 0)
      for (const file of result.files) {
        expect(file.sizeBytes).toBeGreaterThan(0);
      }

      // 5. Statistics
      expect(result.statistics.totalFiles).toBe(2);
      expect(result.statistics.durationMs).toBeGreaterThanOrEqual(0);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

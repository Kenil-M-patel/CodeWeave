import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { IgnoreFilter } from '../../src/capabilities/repository-scanner/ignore-filter';

describe('IgnoreFilter', () => {
  it('excludes default directories like node_modules and .git', async () => {
    const root = path.join(os.tmpdir(), `codeweave-filter-${Date.now()}`);
    const filter = new IgnoreFilter(root);
    await filter.initialize();

    expect(filter.isExcluded(path.join(root, 'node_modules'), true)).toBe(true);
    expect(filter.isExcluded(path.join(root, '.git'), true)).toBe(true);
    expect(filter.isExcluded(path.join(root, '.next'), true)).toBe(true);
    expect(filter.isExcluded(path.join(root, '.turbo'), true)).toBe(true);
    expect(filter.isExcluded(path.join(root, 'src'), true)).toBe(false);
  });

  it('filters out non-code extensions and allows supported code files', async () => {
    const root = path.join(os.tmpdir(), `codeweave-filter-ext-${Date.now()}`);
    const filter = new IgnoreFilter(root);
    await filter.initialize();

    expect(filter.isExcluded(path.join(root, 'src', 'index.ts'), false)).toBe(false);
    expect(filter.isExcluded(path.join(root, 'src', 'app.jsx'), false)).toBe(false);
    expect(filter.isExcluded(path.join(root, 'package.json'), false)).toBe(false);

    // Binaries and media are excluded
    expect(filter.isExcluded(path.join(root, 'image.png'), false)).toBe(true);
    expect(filter.isExcluded(path.join(root, 'video.mp4'), false)).toBe(true);
    expect(filter.isExcluded(path.join(root, 'binary.exe'), false)).toBe(true);
  });

  it('reads and respects .gitignore rules from repository root', async () => {
    const root = path.join(os.tmpdir(), `codeweave-filter-git-${Date.now()}`);
    await fs.mkdir(root, { recursive: true });
    await fs.writeFile(path.join(root, '.gitignore'), '# comments\n*.log\nsecret-folder/\n');

    try {
      const filter = new IgnoreFilter(root, { respectGitIgnore: true });
      await filter.initialize();

      expect(filter.isExcluded(path.join(root, 'debug.log'), false)).toBe(true);
      expect(filter.isExcluded(path.join(root, 'secret-folder'), true)).toBe(true);
      expect(filter.isExcluded(path.join(root, 'main.ts'), false)).toBe(false);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});

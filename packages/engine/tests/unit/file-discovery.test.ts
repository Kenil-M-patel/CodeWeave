import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { FileDiscovery } from '../../src/capabilities/repository-scanner/file-discovery';
import { OperationCancelledError } from '../../src/shared/cancellation';

describe('FileDiscovery (Iterative DFS)', () => {
  it('discovers all files across nested directory structures', async () => {
    const tmpRoot = path.join(os.tmpdir(), `codeweave-dfs-${Date.now()}`);

    // Create nested tree:
    // tmpRoot/
    //   file1.ts
    //   subA/
    //     file2.js
    //     subB/
    //       file3.json
    await fs.mkdir(path.join(tmpRoot, 'subA', 'subB'), { recursive: true });
    await fs.writeFile(path.join(tmpRoot, 'file1.ts'), 'content');
    await fs.writeFile(path.join(tmpRoot, 'subA', 'file2.js'), 'content');
    await fs.writeFile(path.join(tmpRoot, 'subA', 'subB', 'file3.json'), 'content');

    try {
      const discovery = new FileDiscovery();
      const result = await discovery.discover(tmpRoot);

      expect(result.files.length).toBe(3);
      expect(result.directoriesVisited).toBe(3); // root, subA, subB
      expect(result.diagnostics.length).toBe(0);

      const fileNames = result.files.map((f) => path.basename(f)).sort();
      expect(fileNames).toEqual(['file1.ts', 'file2.js', 'file3.json']);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('prunes excluded directory subtrees before descending', async () => {
    const tmpRoot = path.join(os.tmpdir(), `codeweave-dfs-prune-${Date.now()}`);

    // tmpRoot/
    //   src/
    //     index.ts
    //   node_modules/
    //     pkg/
    //       huge.js
    await fs.mkdir(path.join(tmpRoot, 'src'), { recursive: true });
    await fs.mkdir(path.join(tmpRoot, 'node_modules', 'pkg'), { recursive: true });
    await fs.writeFile(path.join(tmpRoot, 'src', 'index.ts'), 'content');
    await fs.writeFile(path.join(tmpRoot, 'node_modules', 'pkg', 'huge.js'), 'content');

    try {
      const discovery = new FileDiscovery();
      const result = await discovery.discover(tmpRoot, {
        isExcluded: (fullPath, isDir) => isDir && path.basename(fullPath) === 'node_modules'
      });

      // node_modules should be completely pruned
      expect(result.files.length).toBe(1);
      expect(path.basename(result.files[0]!)).toBe('index.ts');
      // Directories visited: root and src only (node_modules skipped!)
      expect(result.directoriesVisited).toBe(2);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('aborts traversal cleanly when AbortSignal is cancelled', async () => {
    const tmpRoot = path.join(os.tmpdir(), `codeweave-dfs-cancel-${Date.now()}`);
    await fs.mkdir(path.join(tmpRoot, 'sub1'), { recursive: true });
    await fs.writeFile(path.join(tmpRoot, 'sub1', 'a.ts'), 'content');

    const controller = new AbortController();
    controller.abort('User cancelled scan');

    try {
      const discovery = new FileDiscovery();
      await expect(
        discovery.discover(tmpRoot, undefined, controller.signal)
      ).rejects.toThrow(OperationCancelledError);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});

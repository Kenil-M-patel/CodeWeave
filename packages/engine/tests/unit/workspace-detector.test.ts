import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { WorkspaceDetector } from '../../src/capabilities/repository-scanner/workspace-detector';

describe('WorkspaceDetector', () => {
  it('detects pnpm monorepo workspace packages from pnpm-workspace.yaml', async () => {
    const root = path.join(os.tmpdir(), `codeweave-ws-${Date.now()}`);
    await fs.mkdir(path.join(root, 'apps', 'web'), { recursive: true });
    await fs.mkdir(path.join(root, 'packages', 'engine'), { recursive: true });

    await fs.writeFile(
      path.join(root, 'pnpm-workspace.yaml'),
      'packages:\n  - "apps/*"\n  - "packages/*"\n'
    );
    await fs.writeFile(
      path.join(root, 'apps', 'web', 'package.json'),
      JSON.stringify({ name: '@repo/web' })
    );
    await fs.writeFile(
      path.join(root, 'packages', 'engine', 'package.json'),
      JSON.stringify({ name: '@repo/engine' })
    );

    try {
      const detector = new WorkspaceDetector();
      const workspaces = await detector.detect(root);

      expect(workspaces.length).toBe(2);
      const names = workspaces.map((w) => w.name).sort();
      expect(names).toEqual(['@repo/engine', '@repo/web']);
      expect(workspaces[0]?.path).toBeDefined();
      expect(workspaces[0]?.packagePath).toContain('package.json');
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it('detects single package repository as root workspace', async () => {
    const root = path.join(os.tmpdir(), `codeweave-ws-single-${Date.now()}`);
    await fs.mkdir(root, { recursive: true });
    await fs.writeFile(
      path.join(root, 'package.json'),
      JSON.stringify({ name: 'single-app' })
    );

    try {
      const detector = new WorkspaceDetector();
      const workspaces = await detector.detect(root);

      expect(workspaces.length).toBe(1);
      expect(workspaces[0]?.name).toBe('single-app');
      expect(workspaces[0]?.path).toBe('.');
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});

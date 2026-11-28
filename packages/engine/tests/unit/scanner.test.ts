import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { RepositoryScanner } from '../../src/capabilities/repository-scanner/scanner';

describe('RepositoryScanner', () => {
  it('fails when repository path is invalid', async () => {
    const scanner = new RepositoryScanner();

    await expect(scanner.scan('')).rejects.toThrow(/Repository path cannot be empty/);
    await expect(scanner.scan('non-existent-folder-12345')).rejects.toThrow(/does not exist/);
  });

  it('successfully validates real directory and sets canonical metadata', async () => {
    const scanner = new RepositoryScanner();
    const tmpDir = path.join(os.tmpdir(), `codeweave-scan-test-${Date.now()}`);
    await fs.mkdir(tmpDir, { recursive: true });

    try {
      const result = await scanner.scan(tmpDir);
      expect(result.repository.rootPath.length).toBeGreaterThan(0);
      expect(path.isAbsolute(result.repository.rootPath)).toBe(true);
      expect(result.repository.name).toBe(path.basename(result.repository.rootPath));
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { RepositoryValidator } from '../../src/capabilities/repository-scanner/repository-validator';

describe('RepositoryValidator', () => {
  it('rejects empty or whitespace path', async () => {
    const validator = new RepositoryValidator();

    const res1 = await validator.validate('');
    expect(res1.valid).toBe(false);
    if (!res1.valid) {
      expect(res1.code).toBe('EMPTY_PATH');
    }

    const res2 = await validator.validate('   ');
    expect(res2.valid).toBe(false);
    if (!res2.valid) {
      expect(res2.code).toBe('EMPTY_PATH');
    }
  });

  it('rejects non-existent path', async () => {
    const validator = new RepositoryValidator();
    const nonExistent = path.join(os.tmpdir(), `codeweave-test-missing-${Date.now()}`);

    const res = await validator.validate(nonExistent);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.code).toBe('PATH_NOT_FOUND');
      expect(res.error).toContain('does not exist');
    }
  });

  it('rejects path pointing to a file instead of a directory', async () => {
    const validator = new RepositoryValidator();
    const tmpFile = path.join(os.tmpdir(), `codeweave-test-file-${Date.now()}.txt`);
    await fs.writeFile(tmpFile, 'test file content');

    try {
      const res = await validator.validate(tmpFile);
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.code).toBe('NOT_A_DIRECTORY');
        expect(res.error).toContain('not a directory');
      }
    } finally {
      await fs.unlink(tmpFile);
    }
  });

  it('accepts valid directory and normalizes canonical path', async () => {
    const validator = new RepositoryValidator();
    const tmpDir = path.join(os.tmpdir(), `codeweave-test-dir-${Date.now()}`);
    await fs.mkdir(tmpDir, { recursive: true });

    try {
      const res = await validator.validate(tmpDir);
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.normalizedPath.length).toBeGreaterThan(0);
        expect(path.isAbsolute(res.normalizedPath)).toBe(true);
      }
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

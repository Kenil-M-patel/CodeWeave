import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';
import { MetadataCollector } from '../../src/capabilities/repository-scanner/metadata-collector';

describe('MetadataCollector', () => {
  it('collects real file size in bytes and normalized relative path', async () => {
    const root = path.join(os.tmpdir(), `codeweave-meta-${Date.now()}`);
    await fs.mkdir(path.join(root, 'src'), { recursive: true });
    const filePath = path.join(root, 'src', 'app.ts');
    const content = 'console.log("Hello, CodeWeave!");';
    await fs.writeFile(filePath, content);

    try {
      const collector = new MetadataCollector();
      const res = await collector.collect(filePath, root);

      expect(res.metadata).toBeDefined();
      expect(res.metadata?.sizeBytes).toBe(Buffer.byteLength(content));
      expect(res.metadata?.relativePath).toBe('src/app.ts');
      expect(res.metadata?.extension).toBe('.ts');
      expect(res.isOverLimit).toBe(false);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it('flags files exceeding maxFileSizeBytes limit', async () => {
    const root = path.join(os.tmpdir(), `codeweave-meta-limit-${Date.now()}`);
    await fs.mkdir(root, { recursive: true });
    const filePath = path.join(root, 'big.ts');
    await fs.writeFile(filePath, '1234567890'); // 10 bytes

    try {
      const collector = new MetadataCollector({ maxFileSizeBytes: 5 }); // 5 bytes limit
      const res = await collector.collect(filePath, root);

      expect(res.isOverLimit).toBe(true);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});

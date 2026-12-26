import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { createEngine, scanRepository } from '../../src/index';

describe('Standalone Scanner API', () => {
  it('serves scanner independently via engine.scan()', async () => {
    const engine = createEngine();

    const scanResult = await engine.scan(process.cwd());

    expect(scanResult).toBeDefined();
    expect(path.resolve(scanResult.repository.rootPath)).toBe(path.resolve(process.cwd()));
    expect(scanResult.repository.isMonorepo).toBe(true);
    expect(scanResult.files.length).toBeGreaterThan(0);
    expect(scanResult.workspaces.length).toBeGreaterThan(0);
    expect(scanResult.statistics.totalFiles).toBeGreaterThan(0);

    // Verify file properties
    const sample = scanResult.files.find((f) => f.relativePath.endsWith('package.json'));
    expect(sample).toBeDefined();
    expect(sample?.extension).toBe('.json');
    expect(sample?.sizeBytes).toBeGreaterThan(0);

    // Also verify direct scanner access
    expect(engine.scanner).toBeDefined();
    expect(typeof engine.scanner.scan).toBe('function');

    await engine.dispose();
  });

  it('serves scanner independently via standalone scanRepository() helper', async () => {
    const scanResult = await scanRepository(process.cwd(), {
      respectGitIgnore: true
    });

    expect(scanResult).toBeDefined();
    expect(scanResult.repository.isMonorepo).toBe(true);
    expect(scanResult.files.length).toBeGreaterThan(0);
    expect(scanResult.statistics.durationMs).toBeGreaterThanOrEqual(0);
  });
});

import { describe, it, expect } from 'vitest';
import { createEngine } from '../../src/index';

describe('Engine Integration (Scan Stage Live)', () => {
  it('runs engine.analyze on the current workspace and collects real files and workspaces', async () => {
    const engine = createEngine();
    const events: string[] = [];

    engine.onEvent((e) => {
      events.push(e.type);
    });

    const result = await engine.analyze({
      repositoryPath: process.cwd()
    });

    expect(result.status).toBe('completed');
    expect(events).toContain('analysis:started');
    expect(events).toContain('stage:started');
    expect(events).toContain('stage:completed');
    expect(events).toContain('analysis:completed');

    // Verify Repository Scan results
    expect(result.scan).toBeDefined();
    expect(result.scan?.files.length).toBeGreaterThan(0);
    expect(result.summary.totalFilesDiscovered).toBeGreaterThan(0);

    // Verify Static Analysis capability results wired through Stage
    expect(result.staticAnalysis).toBeDefined();
    expect(result.staticAnalysis?.facts).toBeDefined();
    expect(result.summary.totalFilesAnalyzed).toBeGreaterThan(0);
    expect(result.summary.totalSymbolsIndexed).toBeGreaterThan(0);

    // Verify facts for an engine source file (e.g., scanner.ts or static-analyzer.ts)
    const analyzedPaths = Array.from(result.staticAnalysis!.facts.keys());
    expect(analyzedPaths.some((p) => p.includes('static-analyzer.ts') || p.includes('scanner.ts'))).toBe(true);

    await engine.dispose();
  });
});


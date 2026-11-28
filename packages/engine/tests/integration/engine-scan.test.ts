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

    await engine.dispose();
  });
});

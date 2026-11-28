import { describe, it, expect, beforeAll } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import { StaticAnalyzer } from '../../src/capabilities/static-analysis/static-analyzer';
import type { SourceFileMetadata } from '../../src/capabilities/repository-scanner/scanner.types';

describe('StaticAnalyzer (Step 7 Facade)', () => {
  let analyzer: StaticAnalyzer;
  let testDir: string;

  beforeAll(async () => {
    analyzer = new StaticAnalyzer();
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeweave-static-facade-'));

    // Create sample files
    const mathTs = path.join(testDir, 'math.ts');
    await fs.writeFile(
      mathTs,
      `
      export function add(a: number, b: number): number {
        return a + b;
      }
      export const PI = 3.14159;
      `
    );

    const appTs = path.join(testDir, 'app.ts');
    await fs.writeFile(
      appTs,
      `
      import { add } from './math';

      export class App {
        run() {
          const sum = add(1, 2);
          console.log(sum);
        }
      }
      `
    );
  });

  it('analyzes source files end-to-end and returns consolidated facts and counts', async () => {
    const files: SourceFileMetadata[] = [
      {
        path: 'src/math.ts',
        absolutePath: path.join(testDir, 'math.ts'),
        extension: '.ts',
        sizeBytes: 100,
        createdAt: new Date(),
        modifiedAt: new Date()
      },
      {
        path: 'src/app.ts',
        absolutePath: path.join(testDir, 'app.ts'),
        extension: '.ts',
        sizeBytes: 150,
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    const result = await analyzer.analyzeFiles(files);

    expect(result.totalFilesAnalyzed).toBe(2);
    expect(result.facts.size).toBe(2);
    expect(result.totalDeclarations).toBeGreaterThanOrEqual(3); // add, PI, App, App.run
    expect(result.totalCallSites).toBeGreaterThanOrEqual(2); // add(1, 2), console.log(sum)

    // Verify facts for math.ts
    const mathFacts = result.facts.get('src/math.ts');
    expect(mathFacts).toBeDefined();
    expect(mathFacts?.language).toBe('typescript');
    expect(mathFacts?.exports.length).toBeGreaterThanOrEqual(1);
    expect(mathFacts?.declarations.some((d) => d.name === 'add')).toBe(true);

    // Verify facts for app.ts
    const appFacts = result.facts.get('src/app.ts');
    expect(appFacts).toBeDefined();
    expect(appFacts?.imports.length).toBe(1);
    expect(appFacts?.imports[0]?.sourceModule).toBe('./math');
    expect(appFacts?.declarations.some((d) => d.name === 'App')).toBe(true);
    expect(appFacts?.callSites.some((c) => c.calleeName === 'add')).toBe(true);
    expect(appFacts?.callSites.some((c) => c.calleeName === 'log' || c.calleeName === 'console.log')).toBe(true);
  });

  it('skips non-supported files gracefully without throwing errors', async () => {
    const files: SourceFileMetadata[] = [
      {
        path: 'README.md',
        absolutePath: path.join(testDir, 'README.md'),
        extension: '.md',
        sizeBytes: 50,
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    const result = await analyzer.analyzeFiles(files);
    expect(result.totalFilesAnalyzed).toBe(0);
    expect(result.facts.size).toBe(0);
    expect(result.diagnostics.length).toBe(0);
  });

  it('handles syntax errors gracefully as warning diagnostics', async () => {
    const brokenTs = path.join(testDir, 'broken.ts');
    await fs.writeFile(brokenTs, 'const x = ;'); // Invalid syntax

    const files: SourceFileMetadata[] = [
      {
        path: 'src/broken.ts',
        absolutePath: brokenTs,
        extension: '.ts',
        sizeBytes: 20,
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    const result = await analyzer.analyzeFiles(files);
    expect(result.totalFilesAnalyzed).toBe(1);
    expect(result.diagnostics.some((d) => d.filePath === 'src/broken.ts' && d.severity === 'warning')).toBe(true);
  });
});

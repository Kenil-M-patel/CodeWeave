import type { StaticAnalysisResult } from './static-analysis.types.ts';
import type { SourceFileMetadata } from '../repository-scanner/scanner.types.ts';

export class StaticAnalyzer {
  async analyzeFiles(files: SourceFileMetadata[], signal?: AbortSignal): Promise<StaticAnalysisResult> {
    const startTime = Date.now();
    // Structure placeholder: reads source, coordinates parser adapter, normalizer, and extractors
    return {
      facts: new Map(),
      totalFilesAnalyzed: files.length,
      totalDeclarations: 0,
      totalCallSites: 0,
      diagnostics: [],
      durationMs: Date.now() - startTime
    };
  }
}

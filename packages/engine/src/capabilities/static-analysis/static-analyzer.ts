import type { StaticAnalysisResult } from './static-analysis.types';
import type { SourceFileMetadata } from '../repository-scanner/scanner.types';

export class StaticAnalyzer {
  async analyzeFiles(files: SourceFileMetadata[], signal?: AbortSignal): Promise<StaticAnalysisResult> {
    // Structure placeholder: reads source, coordinates parser adapter, normalizer, and extractors
    return {
      facts: new Map(),
      diagnostics: []
    };
  }
}

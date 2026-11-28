export type SupportedFramework = 'express' | 'nextjs';

export interface FrameworkDetectionResult {
  framework: SupportedFramework;
  confidence: number;
  evidence: string[];
}

export interface FrameworkRouteFact {
  method: string;
  path: string;
  handlerSymbolId?: string;
  middlewareSymbolIds?: string[];
  filePath: string;
}

export interface FrameworkAdapterResult {
  detectedFrameworks: FrameworkDetectionResult[];
  routes: FrameworkRouteFact[];
  diagnostics: Array<{ message: string; severity: 'warning' | 'error' }>;
}

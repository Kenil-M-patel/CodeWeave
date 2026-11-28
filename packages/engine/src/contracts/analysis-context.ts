import type { AnalysisOptions } from './analysis-request.ts';
import type { AnalysisDiagnostic } from './diagnostics.ts';
import type { ScanResult } from '../capabilities/repository-scanner/scanner.types.ts';
import type { StaticAnalysisResult } from '../capabilities/static-analysis/static-analysis.types.ts';

export interface StageState {
  stageId: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'skipped' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  durationMs?: number;
  error?: Error;
}

export interface AnalysisContext {
  runId: string;
  request: AnalysisOptions;
  startedAt: Date;
  signal?: AbortSignal;
  stageStates: Map<string, StageState>;
  diagnostics: AnalysisDiagnostic[];

  // Data artifacts produced by capabilities
  scanResult?: ScanResult;
  staticAnalysisResult?: StaticAnalysisResult;
  symbolResolutionResult?: unknown;
  frameworkAdapterResult?: unknown;
  executionFlowResult?: unknown;
  graphResult?: unknown;
  knowledgeIndexResult?: unknown;
  retrievalResult?: unknown;
}

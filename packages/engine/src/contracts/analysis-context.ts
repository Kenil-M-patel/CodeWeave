import type { AnalysisOptions } from './analysis-request';
import type { AnalysisDiagnostic } from './diagnostics';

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
  scanResult?: unknown;
  staticAnalysisResult?: unknown;
  symbolResolutionResult?: unknown;
  frameworkAdapterResult?: unknown;
  executionFlowResult?: unknown;
  graphResult?: unknown;
  knowledgeIndexResult?: unknown;
  retrievalResult?: unknown;
}

import type { AnalysisOptions } from './analysis-request';
import type { AnalysisDiagnostic } from './diagnostics';

export type AnalysisStatus = 'idle' | 'running' | 'completed' | 'partial' | 'failed' | 'cancelled';

export interface AnalysisSummary {
  runId: string;
  status: AnalysisStatus;
  startedAt: Date;
  completedAt?: Date;
  durationMs?: number;
  totalFilesDiscovered: number;
  totalFilesAnalyzed: number;
  totalSymbolsIndexed: number;
  totalGraphNodes: number;
  totalGraphEdges: number;
}

export interface AnalysisResult {
  runId: string;
  status: AnalysisStatus;
  summary: AnalysisSummary;
  request: AnalysisOptions;
  diagnostics: AnalysisDiagnostic[];
  scan?: import('../capabilities/repository-scanner/scanner.types.ts').ScanResult;
  staticAnalysis?: import('../capabilities/static-analysis/static-analysis.types.ts').StaticAnalysisResult;
}

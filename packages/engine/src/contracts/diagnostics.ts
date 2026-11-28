export type DiagnosticSeverity = 'info' | 'warning' | 'error';

export interface SourceLocation {
  filePath: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

export interface AnalysisDiagnostic {
  stageId: string;
  code: string;
  message: string;
  severity: DiagnosticSeverity;
  filePath?: string;
  location?: SourceLocation;
  details?: unknown;
}

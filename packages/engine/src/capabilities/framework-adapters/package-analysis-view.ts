import type { WorkspaceInfo } from '../repository-scanner/scanner.types';
import type { StaticAnalysisResult } from '../static-analysis/static-analysis.types';
import type { SymbolResolutionResult } from '../symbol-resolution/symbol-resolution.types';

export interface PackageAnalysisView {
  workspace: WorkspaceInfo;
  staticAnalysis: StaticAnalysisResult;
  symbols: SymbolResolutionResult;
}

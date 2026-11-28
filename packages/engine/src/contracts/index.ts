export * from './analysis-request.ts';
export * from './analysis-result.ts';
export * from './analysis-context.ts';
export * from './diagnostics.ts';
export * from './events.ts';

// Core capability result types
export type {
  ScanResult,
  SourceFileMetadata,
  WorkspaceInfo,
  RepositoryInfo
} from '../capabilities/repository-scanner/scanner.types.ts';

export type {
  StaticAnalysisResult,
  StaticAnalysisInput,
  FileSyntaxFacts,
  SyntaxDeclaration,
  SyntaxImport,
  SyntaxExport,
  SyntaxCallSite,
  SourceLocation
} from '../capabilities/static-analysis/static-analysis.types.ts';

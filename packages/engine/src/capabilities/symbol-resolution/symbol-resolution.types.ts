import type { SourceLocation } from '../static-analysis/static-analysis.types';

export interface ResolvedSymbol {
  id: string;
  name: string;
  filePath: string;
  declarationLocation: SourceLocation;
  isExported: boolean;
}

export interface ResolvedReference {
  symbolId: string;
  referencingFilePath: string;
  location: SourceLocation;
  isDirectCall: boolean;
}

export interface UnresolvedReference {
  name: string;
  referencingFilePath: string;
  location: SourceLocation;
  reason: string;
}

export interface SymbolResolutionResult {
  symbols: Map<string, ResolvedSymbol>;
  references: ResolvedReference[];
  unresolvedReferences: UnresolvedReference[];
}

export interface SourceLocation {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

export interface SyntaxImport {
  sourceModule: string;
  importedNames: Array<{ name: string; alias?: string; isDefault?: boolean }>;
  isTypeOnly?: boolean;
  location: SourceLocation;
}

export interface SyntaxExport {
  name: string;
  isDefault?: boolean;
  isTypeOnly?: boolean;
  location: SourceLocation;
}

export interface SyntaxDeclaration {
  id: string;
  name: string;
  kind: 'function' | 'class' | 'interface' | 'typeAlias' | 'enum' | 'variable';
  exported?: boolean;
  location: SourceLocation;
}

export interface SyntaxCallSite {
  callerId?: string;
  calleeName: string;
  location: SourceLocation;
}

export interface FileSyntaxFacts {
  filePath: string;
  imports: SyntaxImport[];
  exports: SyntaxExport[];
  declarations: SyntaxDeclaration[];
  callSites: SyntaxCallSite[];
}

export interface StaticAnalysisResult {
  facts: Map<string, FileSyntaxFacts>;
  diagnostics: Array<{ filePath: string; message: string; severity: 'warning' | 'error' }>;
}

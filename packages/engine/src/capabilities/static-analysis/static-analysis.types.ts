import type { SourceFileMetadata } from '../repository-scanner/scanner.types.ts';

/**
 * Exact source text range within a file.
 */
export interface SourceLocation {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  startOffset?: number;
  endOffset?: number;
}

/**
 * An imported identifier or namespace from an external or relative module.
 */
export interface ImportedSymbol {
  name: string;
  alias?: string;
  isDefault?: boolean;
  isNamespace?: boolean;
}

/**
 * Import statement details.
 */
export interface SyntaxImport {
  sourceModule: string;
  importedNames: ImportedSymbol[];
  isTypeOnly?: boolean;
  location: SourceLocation;
}

/**
 * Export declaration details.
 */
export interface SyntaxExport {
  name: string;
  alias?: string;
  isDefault?: boolean;
  isReExport?: boolean;
  reExportSourceModule?: string;
  isTypeOnly?: boolean;
  location: SourceLocation;
}

/**
 * Function or method parameter.
 */
export interface CallableParameter {
  name: string;
  typeAnnotation?: string;
  isOptional?: boolean;
  isRest?: boolean;
  defaultValue?: string;
}

export type DeclarationKind =
  | 'function'
  | 'class'
  | 'interface'
  | 'typeAlias'
  | 'enum'
  | 'variable'
  | 'method'
  | 'constructor'
  | 'property';

export type SyntaxModifier =
  | 'public'
  | 'private'
  | 'protected'
  | 'static'
  | 'readonly'
  | 'abstract'
  | 'async'
  | 'export'
  | 'default';

/**
 * Class, function, interface, variable, or method declaration fact.
 */
export interface SyntaxDeclaration {
  id: string;
  name: string;
  kind: DeclarationKind;
  isExported?: boolean;
  isDefaultExport?: boolean;
  isAsync?: boolean;
  isGenerator?: boolean;
  modifiers?: SyntaxModifier[];
  parentId?: string;
  parameters?: CallableParameter[];
  returnType?: string;
  heritage?: {
    extends?: string[];
    implements?: string[];
  };
  location: SourceLocation;
}

/**
 * Syntactic function or method invocation.
 * Note: Target resolution is NOT done here; this represents the raw call site.
 */
export interface SyntaxCallSite {
  id: string;
  enclosingDeclarationId?: string;
  calleeName: string;
  receiver?: string;
  isMethodCall: boolean;
  argumentCount: number;
  location: SourceLocation;
}

export type SupportedLanguage = 'javascript' | 'typescript' | 'jsx' | 'tsx';

/**
 * All syntactic facts extracted from a single source file.
 */
export interface FileSyntaxFacts {
  filePath: string;
  absolutePath: string;
  language: SupportedLanguage;
  imports: SyntaxImport[];
  exports: SyntaxExport[];
  declarations: SyntaxDeclaration[];
  callSites: SyntaxCallSite[];
}

export interface StaticAnalysisDiagnostic {
  filePath: string;
  message: string;
  severity: 'warning' | 'error';
  location?: SourceLocation;
}

/**
 * Complete output produced by Static Analysis capability.
 */
export interface StaticAnalysisResult {
  facts: Map<string, FileSyntaxFacts>;
  totalFilesAnalyzed: number;
  totalDeclarations: number;
  totalCallSites: number;
  diagnostics: StaticAnalysisDiagnostic[];
  durationMs: number;
}

/**
 * Input passed to the Static Analysis capability.
 */
export interface StaticAnalysisInput {
  files: SourceFileMetadata[];
  rootPath: string;
  signal?: AbortSignal;
}

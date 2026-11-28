import * as fs from 'node:fs/promises';
import type {
  StaticAnalysisInput,
  StaticAnalysisResult,
  FileSyntaxFacts,
  StaticAnalysisDiagnostic,
  SupportedLanguage
} from './static-analysis.types.ts';
import type { SourceFileMetadata } from '../repository-scanner/scanner.types.ts';
import { LanguageRegistry } from './parser/language-registry.ts';
import { TreeSitterParserAdapter } from './parser/parser-adapter.ts';
import { SyntaxNormalizer } from './normalization/syntax-normalizer.ts';
import { ImportExtractor } from './extractors/import-extractor.ts';
import { ExportExtractor } from './extractors/export-extractor.ts';
import { DeclarationExtractor } from './extractors/declaration-extractor.ts';
import { CallExtractor } from './extractors/call-extractor.ts';

export interface StaticAnalyzerOptions {
  languageRegistry?: LanguageRegistry;
  parserAdapter?: TreeSitterParserAdapter;
  normalizer?: SyntaxNormalizer;
  importExtractor?: ImportExtractor;
  exportExtractor?: ExportExtractor;
  declarationExtractor?: DeclarationExtractor;
  callExtractor?: CallExtractor;
}

/**
 * StaticAnalyzer is the facade for the Static Analysis capability (LLD-3).
 *
 * Coordinates:
 * 1. TreeSitterParserAdapter (WASM init and parsing)
 * 2. LanguageRegistry (file extension -> grammar mapping)
 * 3. SyntaxNormalizer (Tree-sitter AST -> engine NormalizedNode)
 * 4. AST Extractors (imports, exports, declarations, callsites)
 * 5. Diagnostics reporting (syntax errors, unparseable files)
 */
export class StaticAnalyzer {
  private languageRegistry: LanguageRegistry;
  private parserAdapter: TreeSitterParserAdapter;
  private normalizer: SyntaxNormalizer;
  private importExtractor: ImportExtractor;
  private exportExtractor: ExportExtractor;
  private declarationExtractor: DeclarationExtractor;
  private callExtractor: CallExtractor;

  constructor(options: StaticAnalyzerOptions = {}) {
    this.languageRegistry = options.languageRegistry ?? new LanguageRegistry();
    this.parserAdapter = options.parserAdapter ?? new TreeSitterParserAdapter(this.languageRegistry);
    this.normalizer = options.normalizer ?? new SyntaxNormalizer();
    this.importExtractor = options.importExtractor ?? new ImportExtractor();
    this.exportExtractor = options.exportExtractor ?? new ExportExtractor();
    this.declarationExtractor = options.declarationExtractor ?? new DeclarationExtractor();
    this.callExtractor = options.callExtractor ?? new CallExtractor();
  }

  /**
   * Analyzes an array of discovered source files, extracting syntax facts and reporting diagnostics.
   */
  async analyzeFiles(
    files: SourceFileMetadata[],
    signal?: AbortSignal
  ): Promise<StaticAnalysisResult> {
    const startTime = Date.now();
    const facts = new Map<string, FileSyntaxFacts>();
    const diagnostics: StaticAnalysisDiagnostic[] = [];
    let totalDeclarations = 0;
    let totalCallSites = 0;
    let totalFilesAnalyzed = 0;

    // Ensure parser adapter WASM runtime is initialized once
    await this.parserAdapter.initialize();

    for (const file of files) {
      if (signal?.aborted) {
        throw new Error('Static analysis cancelled');
      }

      const filePath = file.relativePath || (file as { path?: string }).path || file.absolutePath;

      // Check if file is in a supported language
      const language = this.languageRegistry.getLanguageForFilePath(filePath);
      if (!language) {
        continue;
      }

      try {
        const content = await fs.readFile(file.absolutePath, 'utf8');

        const parsedAst = await this.parserAdapter.parse(content, language);

        // Check for Tree-sitter syntax errors
        if (parsedAst.tree.rootNode.hasError) {
          diagnostics.push({
            filePath,
            message: `Syntax error detected in ${filePath}`,
            severity: 'warning'
          });
        }

        // Normalize raw Tree-sitter AST into clean normalized model
        const normalized = this.normalizer.normalize(parsedAst);

        // Run specialized extractors
        const imports = this.importExtractor.extract(normalized, filePath);
        const exports = this.exportExtractor.extract(normalized, filePath);
        const declarations = this.declarationExtractor.extract(normalized, filePath);
        const callSites = this.callExtractor.extract(normalized, filePath, declarations);

        facts.set(filePath, {
          filePath,
          absolutePath: file.absolutePath,
          language,
          imports,
          exports,
          declarations,
          callSites
        });

        totalDeclarations += declarations.length;
        totalCallSites += callSites.length;
        totalFilesAnalyzed++;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        diagnostics.push({
          filePath,
          message: `Failed to analyze file: ${message}`,
          severity: 'error'
        });
      }
    }

    return {
      facts,
      totalFilesAnalyzed,
      totalDeclarations,
      totalCallSites,
      diagnostics,
      durationMs: Date.now() - startTime
    };
  }

  /**
   * Convenience overload accepting StaticAnalysisInput.
   */
  async analyze(input: StaticAnalysisInput): Promise<StaticAnalysisResult> {
    return this.analyzeFiles(input.files, input.signal);
  }
}

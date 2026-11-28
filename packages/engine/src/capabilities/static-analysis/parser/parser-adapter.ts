import Parser from 'web-tree-sitter';
import type { SupportedLanguage } from '../static-analysis.types.ts';
import type { LanguageRegistry } from './language-registry.ts';

export interface ParsedAst {
  tree: Parser.Tree;
  language: SupportedLanguage;
  content: string;
}

export interface ParserAdapter {
  parse(content: string, language: SupportedLanguage): Promise<ParsedAst>;
}

/**
 * Tree-sitter WebAssembly Parser Adapter.
 * - Wraps web-tree-sitter runtime behind the engine's generic ParserAdapter interface.
 * - Ensures single initialization of web-tree-sitter WebAssembly module.
 * - Lazily loads and sets appropriate grammar per file parse request.
 */
export class TreeSitterParserAdapter implements ParserAdapter {
  private parser: Parser | null = null;
  private isInitialized = false;

  constructor(private languageRegistry: LanguageRegistry) {}

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    await Parser.init();
    this.parser = new Parser();
    this.isInitialized = true;
  }

  async parse(content: string, language: SupportedLanguage): Promise<ParsedAst> {
    if (!this.isInitialized || !this.parser) {
      await this.initialize();
    }

    const lang = await this.languageRegistry.loadLanguage(language);
    this.parser!.setLanguage(lang);
    const tree = this.parser!.parse(content);

    return {
      tree,
      language,
      content
    };
  }
}

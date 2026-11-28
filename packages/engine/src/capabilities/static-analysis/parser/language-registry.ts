import * as path from 'node:path';
import { createRequire } from 'node:module';
import Parser from 'web-tree-sitter';
import type { SupportedLanguage } from '../static-analysis.types.ts';

/**
 * Maps file extensions to supported programming languages and loads / caches Tree-sitter WASM grammars.
 */
export class LanguageRegistry {
  private extensionMap = new Map<string, SupportedLanguage>([
    ['.ts', 'typescript'],
    ['.mts', 'typescript'],
    ['.cts', 'typescript'],
    ['.d.ts', 'typescript'],
    ['.tsx', 'tsx'],
    ['.js', 'javascript'],
    ['.mjs', 'javascript'],
    ['.cjs', 'javascript'],
    ['.jsx', 'jsx']
  ]);

  private wasmDir: string;
  private languageCache = new Map<SupportedLanguage, Parser.Language>();

  constructor(customWasmDir?: string) {
    if (customWasmDir) {
      this.wasmDir = customWasmDir;
    } else {
      const req = createRequire(import.meta.url);
      const wasmsPkg = req.resolve('tree-sitter-wasms/package.json');
      this.wasmDir = path.join(path.dirname(wasmsPkg), 'out');
    }
  }

  /**
   * Resolves language name from extension (e.g. '.tsx' -> 'tsx').
   */
  getLanguageForExtension(ext: string): SupportedLanguage | undefined {
    return this.extensionMap.get(ext.toLowerCase());
  }

  /**
   * Resolves language name from a full or relative file path (handles compound extensions like .d.ts).
   */
  getLanguageForFilePath(filePath?: string): SupportedLanguage | undefined {
    if (!filePath) return undefined;
    const lower = filePath.toLowerCase();
    if (lower.endsWith('.d.ts')) {
      return 'typescript';
    }
    const ext = path.extname(lower);
    return this.getLanguageForExtension(ext);
  }

  /**
   * Loads and caches the compiled Tree-sitter WASM grammar for the requested language.
   */
  async loadLanguage(lang: SupportedLanguage): Promise<Parser.Language> {
    const cached = this.languageCache.get(lang);
    if (cached) {
      return cached;
    }

    // TSX has its own specialized grammar; JSX uses the JavaScript grammar with JSX support
    const grammarName = lang === 'jsx' ? 'javascript' : lang;
    const wasmFile = `tree-sitter-${grammarName}.wasm`;
    const wasmPath = path.join(this.wasmDir, wasmFile);

    const loadedLang = await Parser.Language.load(wasmPath);
    this.languageCache.set(lang, loadedLang);
    return loadedLang;
  }
}

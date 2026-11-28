import * as path from 'node:path';
import * as fs from 'node:fs/promises';

export interface IgnoreFilterOptions {
  respectGitIgnore?: boolean;
  customExcludes?: string[];
  allowedExtensions?: string[];
}

export const DEFAULT_IGNORED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  '.turbo',
  '.next',
  '.cache',
  'dist',
  'build',
  'out',
  'coverage',
  '.svn',
  '.hg'
]);

export const DEFAULT_ALLOWED_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.mjs',
  '.cjs',
  '.mts',
  '.cts',
  '.json'
]);

/**
 * Evaluates whether a file or directory should be excluded from analysis.
 * - Prunes default ignored directories (node_modules, .git, dist, etc.) during DFS.
 * - Reads repository root .gitignore rules when enabled.
 * - Filters out binary / non-code file extensions.
 */
export class IgnoreFilter {
  private rootPath: string;
  private respectGitIgnore: boolean;
  private customExcludes: Set<string>;
  private allowedExtensions: Set<string>;
  private gitIgnoreRegexes: RegExp[] = [];
  private isInitialized = false;

  constructor(rootPath: string, options?: IgnoreFilterOptions) {
    this.rootPath = path.resolve(rootPath);
    this.respectGitIgnore = options?.respectGitIgnore ?? true;
    this.customExcludes = new Set(options?.customExcludes ?? []);
    this.allowedExtensions = options?.allowedExtensions
      ? new Set(options.allowedExtensions.map((ext) => (ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`)))
      : DEFAULT_ALLOWED_EXTENSIONS;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    if (!this.respectGitIgnore) return;

    const gitIgnorePath = path.join(this.rootPath, '.gitignore');
    try {
      const content = await fs.readFile(gitIgnorePath, 'utf8');
      this.parseGitIgnore(content);
    } catch {
      // .gitignore does not exist or unreadable; skip safely
    }
  }

  isExcluded(fullPath: string, isDirectory: boolean): boolean {
    const normalizedFullPath = path.resolve(fullPath);
    const relPath = path.relative(this.rootPath, normalizedFullPath).replace(/\\/g, '/');
    const baseName = path.basename(normalizedFullPath);

    // 1. Directory-level prune check
    if (isDirectory) {
      if (DEFAULT_IGNORED_DIRECTORIES.has(baseName)) {
        return true;
      }
      if (this.customExcludes.has(baseName) || this.customExcludes.has(relPath)) {
        return true;
      }
      return this.matchesGitIgnore(relPath, true);
    }

    // 2. File-level check
    // Extension check: only allow supported code extensions
    const ext = path.extname(baseName).toLowerCase();
    if (!this.allowedExtensions.has(ext)) {
      return true;
    }

    if (this.customExcludes.has(baseName) || this.customExcludes.has(relPath)) {
      return true;
    }

    return this.matchesGitIgnore(relPath, false);
  }

  private parseGitIgnore(content: string): void {
    const lines = content.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      try {
        const regex = this.globToRegex(line);
        this.gitIgnoreRegexes.push(regex);
      } catch {
        // Skip malformed regex pattern
      }
    }
  }

  private matchesGitIgnore(relPath: string, isDirectory: boolean): boolean {
    const targetPath = isDirectory ? `${relPath}/` : relPath;
    for (const regex of this.gitIgnoreRegexes) {
      if (regex.test(targetPath) || regex.test(relPath)) {
        return true;
      }
    }
    return false;
  }

  private globToRegex(pattern: string): RegExp {
    let clean = pattern.replace(/\/+$/, '');
    clean = clean.replace(/([.+^$[\](){}])/g, '\\$1');
    clean = clean.replace(/\*\*/g, '.*');
    clean = clean.replace(/(?<!\.)\*/g, '[^/]*');
    clean = clean.replace(/\?/g, '[^/]');
    return new RegExp(`(^|/)${clean}($|/)`, 'i');
  }
}

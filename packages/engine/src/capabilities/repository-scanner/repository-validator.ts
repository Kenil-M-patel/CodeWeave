import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export interface ValidationSuccess {
  valid: true;
  normalizedPath: string;
}

export interface ValidationFailure {
  valid: false;
  normalizedPath?: string;
  error: string;
  code: 'EMPTY_PATH' | 'PATH_NOT_FOUND' | 'NOT_A_DIRECTORY' | 'PERMISSION_DENIED' | 'VALIDATION_FAILED';
}

export type ValidationResult = ValidationSuccess | ValidationFailure;

/**
 * Validates repository root paths before scanning.
 * - Verifies the path is non-empty.
 * - Resolves to canonical absolute path.
 * - Confirms the path exists on disk.
 * - Confirms the path is a directory (not a file).
 * - Confirms read permissions.
 */
export class RepositoryValidator {
  async validate(rootPath: string): Promise<ValidationResult> {
    if (!rootPath || typeof rootPath !== 'string' || rootPath.trim().length === 0) {
      return {
        valid: false,
        error: 'Repository path cannot be empty or whitespace',
        code: 'EMPTY_PATH'
      };
    }

    const trimmed = rootPath.trim();
    const resolvedPath = path.resolve(trimmed);

    let stats;
    try {
      stats = await fs.stat(resolvedPath);
    } catch (err: unknown) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === 'ENOENT') {
        return {
          valid: false,
          normalizedPath: resolvedPath,
          error: `Repository path does not exist: ${resolvedPath}`,
          code: 'PATH_NOT_FOUND'
        };
      }
      if (nodeErr.code === 'EACCES' || nodeErr.code === 'EPERM') {
        return {
          valid: false,
          normalizedPath: resolvedPath,
          error: `Access denied to repository path: ${resolvedPath}`,
          code: 'PERMISSION_DENIED'
        };
      }
      return {
        valid: false,
        normalizedPath: resolvedPath,
        error: `Failed to inspect repository path: ${nodeErr.message || String(err)}`,
        code: 'VALIDATION_FAILED'
      };
    }

    if (!stats.isDirectory()) {
      return {
        valid: false,
        normalizedPath: resolvedPath,
        error: `Repository path is not a directory: ${resolvedPath}`,
        code: 'NOT_A_DIRECTORY'
      };
    }

    try {
      await fs.access(resolvedPath, fs.constants.R_OK);
    } catch {
      return {
        valid: false,
        normalizedPath: resolvedPath,
        error: `Repository directory is not readable: ${resolvedPath}`,
        code: 'PERMISSION_DENIED'
      };
    }

    let canonicalPath = resolvedPath;
    try {
      canonicalPath = await fs.realpath(resolvedPath);
    } catch {
      // Fallback to resolvedPath if realpath resolution fails
    }

    return {
      valid: true,
      normalizedPath: canonicalPath
    };
  }
}

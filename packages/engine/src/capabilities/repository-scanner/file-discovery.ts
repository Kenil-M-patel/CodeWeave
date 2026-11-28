import * as fs from 'node:fs/promises';
import type { Dirent } from 'node:fs';
import * as path from 'node:path';
import { throwIfCancelled } from '../../shared/cancellation.ts';

export interface FileDiscoveryOptions {
  isExcluded?: (fullPath: string, isDirectory: boolean) => boolean;
  followSymlinks?: boolean;
}

export interface FileDiscoveryDiagnostic {
  path: string;
  error: string;
  code: string;
}

export interface FileDiscoveryResult {
  files: string[];
  directoriesVisited: number;
  diagnostics: FileDiscoveryDiagnostic[];
}

/**
 * Discovers repository files using an iterative Depth-First Search (DFS) algorithm with a stack.
 *
 * Invariants:
 * - Iterative DFS prevents call-stack exhaustion on deeply nested repos.
 * - Directory exclusions are evaluated before descending into subtrees.
 * - Symlinks are not traversed by default to prevent cycles.
 * - Individual folder read errors produce diagnostics without aborting the entire scan.
 * - Respects AbortSignal cancellation during traversal.
 */
export class FileDiscovery {
  async discover(
    rootPath: string,
    options?: FileDiscoveryOptions,
    signal?: AbortSignal
  ): Promise<FileDiscoveryResult> {
    const files: string[] = [];
    const diagnostics: FileDiscoveryDiagnostic[] = [];
    let directoriesVisited = 0;

    const stack: string[] = [path.resolve(rootPath)];
    const followSymlinks = options?.followSymlinks ?? false;

    while (stack.length > 0) {
      throwIfCancelled(signal);

      const currentDir = stack.pop()!;
      directoriesVisited++;

      let entries: Dirent[];
      try {
        entries = await fs.readdir(currentDir, { withFileTypes: true });
      } catch (err: unknown) {
        const nodeErr = err as NodeJS.ErrnoException;
        diagnostics.push({
          path: currentDir,
          error: nodeErr.message || String(err),
          code: nodeErr.code || 'DIR_READ_ERROR'
        });
        continue;
      }

      for (const entry of entries) {
        throwIfCancelled(signal);

        const fullPath = path.join(currentDir, entry.name);

        if (entry.isSymbolicLink() && !followSymlinks) {
          continue;
        }

        if (entry.isDirectory()) {
          if (options?.isExcluded && options.isExcluded(fullPath, true)) {
            continue;
          }
          stack.push(fullPath);
        } else if (entry.isFile()) {
          if (options?.isExcluded && options.isExcluded(fullPath, false)) {
            continue;
          }
          files.push(fullPath);
        }
      }
    }

    return {
      files,
      directoriesVisited,
      diagnostics
    };
  }
}

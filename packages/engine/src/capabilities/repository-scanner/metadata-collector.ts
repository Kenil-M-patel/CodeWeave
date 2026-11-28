import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { SourceFileMetadata } from './scanner.types.ts';

export interface MetadataCollectorOptions {
  maxFileSizeBytes?: number;
}

export interface MetadataResult {
  metadata?: SourceFileMetadata;
  error?: string;
  isOverLimit?: boolean;
}

/**
 * Collects filesystem metadata for discovered files without reading file contents into memory.
 */
export class MetadataCollector {
  private maxFileSizeBytes: number;

  constructor(options?: MetadataCollectorOptions) {
    this.maxFileSizeBytes = options?.maxFileSizeBytes ?? 10 * 1024 * 1024; // Default 10MB
  }

  async collect(filePath: string, rootPath: string): Promise<MetadataResult> {
    const resolvedPath = path.resolve(filePath);
    const canonicalRoot = path.resolve(rootPath);
    const relPath = path.relative(canonicalRoot, resolvedPath).replace(/\\/g, '/');
    const ext = path.extname(resolvedPath).toLowerCase();

    try {
      const stats = await fs.stat(resolvedPath);
      const isOverLimit = stats.size > this.maxFileSizeBytes;

      return {
        metadata: {
          absolutePath: resolvedPath,
          relativePath: relPath,
          extension: ext,
          sizeBytes: stats.size
        },
        isOverLimit
      };
    } catch (err: unknown) {
      return {
        error: `Failed to inspect file ${filePath}: ${err instanceof Error ? err.message : String(err)}`
      };
    }
  }
}

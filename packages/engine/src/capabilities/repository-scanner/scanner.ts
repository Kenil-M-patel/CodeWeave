import * as path from 'node:path';
import type { ScanResult, ScannerConfig } from './scanner.types.ts';
import { RepositoryValidator } from './repository-validator.ts';
import { FileDiscovery } from './file-discovery.ts';

export class RepositoryScanner {
  private config?: ScannerConfig;
  private validator: RepositoryValidator;
  private discovery: FileDiscovery;

  constructor(
    config?: ScannerConfig,
    validator?: RepositoryValidator,
    discovery?: FileDiscovery
  ) {
    this.config = config;
    this.validator = validator ?? new RepositoryValidator();
    this.discovery = discovery ?? new FileDiscovery();
  }

  async scan(repositoryPath: string, signal?: AbortSignal): Promise<ScanResult> {
    const startTime = Date.now();

    const validation = await this.validator.validate(repositoryPath);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const canonicalRoot = validation.normalizedPath;
    const repoName = path.basename(canonicalRoot);

    const discoveryResult = await this.discovery.discover(
      canonicalRoot,
      {
        followSymlinks: false
      },
      signal
    );

    return {
      repository: {
        rootPath: canonicalRoot,
        name: repoName,
        isMonorepo: false
      },
      files: discoveryResult.files.map((absPath) => ({
        absolutePath: absPath,
        relativePath: path.relative(canonicalRoot, absPath).replace(/\\/g, '/'),
        extension: path.extname(absPath),
        sizeBytes: 0
      })),
      workspaces: [],
      statistics: {
        totalFiles: discoveryResult.files.length,
        eligibleFiles: discoveryResult.files.length,
        ignoredFiles: 0,
        durationMs: Date.now() - startTime
      }
    };
  }
}

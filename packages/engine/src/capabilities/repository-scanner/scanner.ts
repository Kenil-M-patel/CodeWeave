import * as path from 'node:path';
import type { ScanResult, ScannerConfig } from './scanner.types.ts';
import { RepositoryValidator } from './repository-validator.ts';

export class RepositoryScanner {
  private config?: ScannerConfig;
  private validator: RepositoryValidator;

  constructor(
    config?: ScannerConfig,
    validator?: RepositoryValidator
  ) {
    this.config = config;
    this.validator = validator ?? new RepositoryValidator();
  }

  async scan(repositoryPath: string, signal?: AbortSignal): Promise<ScanResult> {
    const validation = await this.validator.validate(repositoryPath);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const canonicalRoot = validation.normalizedPath;
    const repoName = path.basename(canonicalRoot);

    return {
      repository: {
        rootPath: canonicalRoot,
        name: repoName,
        isMonorepo: false
      },
      files: [],
      workspaces: [],
      statistics: {
        totalFiles: 0,
        eligibleFiles: 0,
        ignoredFiles: 0,
        durationMs: 0
      }
    };
  }
}

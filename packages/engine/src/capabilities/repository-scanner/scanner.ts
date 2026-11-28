import type { ScanResult, ScannerConfig } from './scanner.types';

export class RepositoryScanner {
  constructor(private config?: ScannerConfig) {}

  async scan(repositoryPath: string, signal?: AbortSignal): Promise<ScanResult> {
    // Structure placeholder: orchestrates validator, discovery, ignore filter, metadata collector, workspace detector
    return {
      repository: {
        rootPath: repositoryPath,
        name: 'placeholder',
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
